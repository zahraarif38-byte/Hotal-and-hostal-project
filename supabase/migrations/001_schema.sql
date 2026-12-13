-- Hotel and Hostel Booking: database schema
-- Run once in Supabase: SQL Editor -> New query -> paste this file -> Run.
--
-- Tables:
--   profiles      one row per user, with their role (guest, owner, admin)
--   properties    a hotel or hostel, owned by an owner
--   rooms         rooms inside a property, with price, amenities and photos
--   refund_rules  how much money a guest gets back when they cancel
--   bookings      a guest's stay in a room; double booking is blocked here
--   reviews       a guest's rating after they have checked out

-- Needed so one rule can compare a room id (=) and a date range (&&) together.
create extension if not exists btree_gist;


-- ============================================================
-- profiles
-- ============================================================
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null default '',
  role       text not null default 'guest' check (role in ('guest', 'owner', 'admin')),
  created_at timestamptz not null default now()
);

-- When someone signs up, create their profile automatically.
-- They may pick 'guest' or 'owner' at sign-up; 'admin' is only set by hand.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'owner' then 'owner' else 'guest' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper used by the security rules below.
create function public.is_admin()
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;


-- ============================================================
-- properties and rooms
-- ============================================================
create table public.properties (
  id          bigint generated always as identity primary key,
  owner_id    uuid not null references public.profiles (id) on delete cascade,
  name        text not null,
  type        text not null check (type in ('hotel', 'hostel')),
  city        text not null,
  address     text not null default '',
  description text not null default '',
  created_at  timestamptz not null default now()
);

-- Helper used by the security rules below: does the logged-in user own this property?
create function public.owns_property(p_property_id bigint)
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select exists (select 1 from public.properties where id = p_property_id and owner_id = auth.uid());
$$;

create table public.rooms (
  id              bigint generated always as identity primary key,
  property_id     bigint not null references public.properties (id) on delete cascade,
  name            text not null,                       -- e.g. "Deluxe double" or "6-bed dorm"
  description     text not null default '',
  price_per_night numeric(10, 2) not null check (price_per_night > 0),
  capacity        int not null default 1 check (capacity > 0),
  amenities       text[] not null default '{}',        -- e.g. {wifi, ac, breakfast}
  photos          text[] not null default '{}',        -- file paths in Supabase Storage
  is_active       boolean not null default true,
  created_at      timestamptz not null default now()
);


-- ============================================================
-- refund rules
-- Example for one property:
--   cancel 48+ hours before check-in -> 100% back
--   cancel 24+ hours before          ->  50% back
--   later than that                  ->   0% (no matching rule)
-- ============================================================
create table public.refund_rules (
  id                 bigint generated always as identity primary key,
  property_id        bigint not null references public.properties (id) on delete cascade,
  min_hours_before   int not null check (min_hours_before >= 0),
  refund_percent     int not null check (refund_percent between 0 and 100),
  unique (property_id, min_hours_before)
);


-- ============================================================
-- bookings
-- ============================================================
create table public.bookings (
  id            bigint generated always as identity primary key,
  room_id       bigint not null references public.rooms (id) on delete restrict,
  guest_id      uuid not null references public.profiles (id) on delete cascade,
  check_in      date not null,
  check_out     date not null,
  guests        int not null default 1 check (guests > 0),
  total_price   numeric(10, 2) not null default 0,     -- filled in by the trigger below
  status        text not null default 'confirmed'
                check (status in ('confirmed', 'checked_in', 'checked_out', 'cancelled')),
  cancelled_at  timestamptz,
  refund_amount numeric(10, 2),
  created_at    timestamptz not null default now(),

  check (check_out > check_in),

  -- THE DOUBLE-BOOKING RULE.
  -- Two bookings for the same room may not have overlapping dates.
  -- '[)' means check-out day is free, so one guest can leave the morning
  -- another arrives. Cancelled bookings don't count.
  -- The database itself enforces this, so even two people clicking "Book"
  -- at the same moment cannot both get the room.
  constraint no_double_booking exclude using gist (
    room_id with =,
    daterange(check_in, check_out, '[)') with &&
  ) where (status <> 'cancelled')
);

-- Work out the price on the server so a guest can't change it.
create function public.set_booking_price()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select r.price_per_night * (new.check_out - new.check_in)
    into new.total_price
    from public.rooms r
   where r.id = new.room_id;
  return new;
end;
$$;

create trigger booking_price
  before insert or update of room_id, check_in, check_out on public.bookings
  for each row execute function public.set_booking_price();

-- Cancel a booking and work out the refund from the property's rules.
-- The app calls it with: supabase.rpc('cancel_booking', { p_booking_id: 123 })
create function public.cancel_booking(p_booking_id bigint)
returns numeric
language plpgsql
security definer set search_path = ''
as $$
declare
  b              public.bookings;
  v_property_id  bigint;
  v_hours_before numeric;
  v_percent      int;
  v_refund       numeric(10, 2);
begin
  select * into b from public.bookings where id = p_booking_id for update;

  if b.id is null then
    raise exception 'Booking not found';
  end if;
  if b.guest_id <> auth.uid() and not public.is_admin() then
    raise exception 'You can only cancel your own bookings';
  end if;
  if b.status <> 'confirmed' then
    raise exception 'Only confirmed bookings can be cancelled (this one is %)', b.status;
  end if;

  select property_id into v_property_id from public.rooms where id = b.room_id;

  -- Hours left until check-in (check-in counted from midnight).
  v_hours_before := extract(epoch from (b.check_in::timestamptz - now())) / 3600;

  -- Use the strictest rule the guest still qualifies for.
  select refund_percent into v_percent
    from public.refund_rules
   where property_id = v_property_id
     and min_hours_before <= v_hours_before
   order by min_hours_before desc
   limit 1;

  v_refund := round(b.total_price * coalesce(v_percent, 0) / 100.0, 2);

  update public.bookings
     set status = 'cancelled', cancelled_at = now(), refund_amount = v_refund
   where id = p_booking_id;

  return v_refund;
end;
$$;


-- ============================================================
-- reviews
-- ============================================================
create table public.reviews (
  id         bigint generated always as identity primary key,
  booking_id bigint not null unique references public.bookings (id) on delete cascade,  -- one review per stay
  rating     int not null check (rating between 1 and 5),
  comment    text not null default '',
  created_at timestamptz not null default now()
);


-- ============================================================
-- Security rules (Row Level Security)
-- The website talks to the database with a public key, so these rules
-- decide who may read or change each row.
-- ============================================================
alter table public.profiles     enable row level security;
alter table public.properties   enable row level security;
alter table public.rooms        enable row level security;
alter table public.refund_rules enable row level security;
alter table public.bookings     enable row level security;
alter table public.reviews      enable row level security;

-- profiles: anyone can see names (for reviews); you edit only your own name.
-- Nobody can change their own role from the website.
create policy "profiles are public" on public.profiles
  for select using (true);
create policy "edit own profile" on public.profiles
  for update using (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (full_name) on public.profiles to authenticated;

-- properties: anyone can browse; owners manage their own.
create policy "properties are public" on public.properties
  for select using (true);
create policy "owners add properties" on public.properties
  for insert with check (
    owner_id = auth.uid()
    and exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );
create policy "owners edit own properties" on public.properties
  for update using (owner_id = auth.uid() or public.is_admin());
create policy "owners delete own properties" on public.properties
  for delete using (owner_id = auth.uid() or public.is_admin());

-- rooms: anyone can browse; the property's owner manages them.
create policy "rooms are public" on public.rooms
  for select using (true);
create policy "owners add rooms" on public.rooms
  for insert with check (public.owns_property(property_id));
create policy "owners edit rooms" on public.rooms
  for update using (public.owns_property(property_id) or public.is_admin());
create policy "owners delete rooms" on public.rooms
  for delete using (public.owns_property(property_id) or public.is_admin());

-- refund rules: anyone can read (shown before booking); owners manage.
create policy "refund rules are public" on public.refund_rules
  for select using (true);
create policy "owners manage refund rules" on public.refund_rules
  for all using (public.owns_property(property_id))
  with check (public.owns_property(property_id));

-- bookings: guests see their own; owners see bookings for their rooms; admin sees all.
create policy "see bookings" on public.bookings
  for select using (
    guest_id = auth.uid()
    or public.is_admin()
    or public.owns_property((select property_id from public.rooms where id = room_id))
  );
create policy "guests book for themselves" on public.bookings
  for insert with check (guest_id = auth.uid() and status = 'confirmed');
-- Owners do check-in / check-out. Guests cancel through cancel_booking().
create policy "owners update bookings" on public.bookings
  for update using (
    public.is_admin()
    or public.owns_property((select property_id from public.rooms where id = room_id))
  );

-- Public room availability for the calendar: dates only, no guest details.
create view public.room_busy_dates
with (security_invoker = false) as
  select room_id, check_in, check_out
    from public.bookings
   where status <> 'cancelled';
grant select on public.room_busy_dates to anon, authenticated;

-- reviews: anyone can read; only the guest, after checking out, can write one.
create policy "reviews are public" on public.reviews
  for select using (true);
create policy "review after checkout" on public.reviews
  for insert with check (
    exists (
      select 1 from public.bookings b
       where b.id = booking_id
         and b.guest_id = auth.uid()
         and b.status = 'checked_out'
    )
  );
create policy "admin deletes reviews" on public.reviews
  for delete using (public.is_admin());
