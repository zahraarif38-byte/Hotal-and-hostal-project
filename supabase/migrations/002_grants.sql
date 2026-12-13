-- Let the website reach the tables.
-- New Supabase projects give the website no access to new tables by default.
-- These grants open the door; the Row Level Security rules in 001_schema.sql
-- still decide which rows each user may see or change.
--
--   anon          = visitor who is not logged in
--   authenticated = logged-in user (guest, owner or admin)

-- Visitors can browse hotels, rooms, refund rules, reviews and names.
grant select on public.profiles, public.properties, public.rooms,
                public.refund_rules, public.reviews
  to anon, authenticated;

-- Logged-in users. What they may actually do is limited by the RLS rules.
grant insert, update, delete on public.properties, public.rooms, public.refund_rules
  to authenticated;
grant select, insert, update on public.bookings to authenticated;
grant insert, delete on public.reviews to authenticated;
-- profiles: only the name can be edited (set in 001_schema.sql), never the role.

-- Functions used by the rules and by the app.
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.owns_property(bigint) to anon, authenticated;
revoke execute on function public.cancel_booking(bigint) from public, anon;
grant execute on function public.cancel_booking(bigint) to authenticated;
