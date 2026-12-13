-- Reviews as visitors see them on a room's page.
-- Bookings are private, so this view exposes only what a review needs:
-- the room, the rating, the comment, the date and the guest's first name.

create view public.room_reviews
with (security_invoker = false) as
  select rv.id,
         b.room_id,
         rv.rating,
         rv.comment,
         rv.created_at,
         split_part(p.full_name, ' ', 1) as guest_first_name
    from public.reviews rv
    join public.bookings b on b.id = rv.booking_id
    join public.profiles p on p.id = b.guest_id;

grant select on public.room_reviews to anon, authenticated;
