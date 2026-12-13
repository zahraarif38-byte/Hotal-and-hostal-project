-- Use Pakistan time (Asia/Karachi, UTC+5) for "today" and for midnight.
-- Before this, the database used UTC, so between midnight and 5 am in
-- Pakistan it still thought it was yesterday.

-- Default for every new database connection (dates and times shown in PKT).
alter database postgres set timezone to 'Asia/Karachi';

-- The two functions that depend on "today" now say Pakistan time explicitly,
-- so they are right whatever the connection's time zone is.

create or replace function public.cancel_booking(p_booking_id bigint)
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

  -- Hours left until check-in (check-in counted from midnight Pakistan time).
  v_hours_before := extract(epoch from ((b.check_in::timestamp at time zone 'Asia/Karachi') - now())) / 3600;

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

create or replace function public.booking_status_flow()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
begin
  if new.status = old.status then
    return new;
  end if;

  if old.status = 'confirmed' and new.status = 'checked_in' then
    if v_today < old.check_in then
      raise exception 'Guest can''t check in before %', old.check_in;
    end if;
    new.checked_in_at := now();
  elsif old.status = 'checked_in' and new.status = 'checked_out' then
    new.checked_out_at := now();
  elsif old.status = 'confirmed' and new.status = 'cancelled' then
    null; -- handled by cancel_booking()
  else
    raise exception 'A booking can''t go from % to %', old.status, new.status;
  end if;

  return new;
end;
$$;
