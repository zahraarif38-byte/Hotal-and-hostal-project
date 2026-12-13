-- Test: the database blocks double booking.
-- Run in Supabase: SQL Editor -> New query -> paste -> Run.
-- It makes test data, tries the bookings, prints the results, then removes
-- everything again (ROLLBACK), so your real data is not touched.
-- Results appear under "Messages" / as NOTICE lines.

begin;

do $$
declare
  v_user  uuid := gen_random_uuid();
  v_prop  bigint;
  v_room  bigint;
  v_price numeric;
begin
  -- A test user (the sign-up trigger creates their profile).
  insert into auth.users (id, email, raw_user_meta_data)
  values (v_user, 'test-' || v_user || '@example.com', '{"role": "owner"}');

  insert into public.properties (owner_id, name, type, city)
  values (v_user, 'Test Hotel', 'hotel', 'Test City')
  returning id into v_prop;

  insert into public.rooms (property_id, name, price_per_night)
  values (v_prop, 'Test Room', 100)
  returning id into v_room;

  -- 1. First booking: 10th to 13th. Should work.
  insert into public.bookings (room_id, guest_id, check_in, check_out)
  values (v_room, v_user, '2030-01-10', '2030-01-13')
  returning total_price into v_price;
  raise notice 'PASS 1: first booking saved, price % (3 nights x 100)', v_price;

  -- 2. Overlapping booking: 12th to 15th. Must be blocked.
  begin
    insert into public.bookings (room_id, guest_id, check_in, check_out)
    values (v_room, v_user, '2030-01-12', '2030-01-15');
    raise notice 'FAIL 2: overlapping booking was saved!';
  exception when exclusion_violation then
    raise notice 'PASS 2: overlapping booking blocked by the database';
  end;

  -- 3. Back-to-back booking: 13th to 15th (arrives the day the first guest leaves). Should work.
  insert into public.bookings (room_id, guest_id, check_in, check_out)
  values (v_room, v_user, '2030-01-13', '2030-01-15');
  raise notice 'PASS 3: back-to-back booking allowed';

  -- 4. Cancel the first booking, then book those dates again. Should work.
  update public.bookings set status = 'cancelled'
   where room_id = v_room and check_in = '2030-01-10';
  insert into public.bookings (room_id, guest_id, check_in, check_out)
  values (v_room, v_user, '2030-01-10', '2030-01-12');
  raise notice 'PASS 4: cancelled dates can be booked again';
end;
$$;

rollback;
