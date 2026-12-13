-- Check-in and check-out.
-- A booking may only move forward one step at a time:
--   confirmed  -> checked_in  (on or after the check-in date)
--   confirmed  -> cancelled
--   checked_in -> checked_out
-- The database enforces this, so the website can't skip or undo a step.

alter table public.bookings
  add column checked_in_at  timestamptz,
  add column checked_out_at timestamptz;

create function public.booking_status_flow()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  if old.status = 'confirmed' and new.status = 'checked_in' then
    if current_date < old.check_in then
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

create trigger booking_status_flow
  before update of status on public.bookings
  for each row execute function public.booking_status_flow();
