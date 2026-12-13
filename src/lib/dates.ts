// Date helpers that work on "YYYY-MM-DD" strings.
// They use UTC so the user's time zone can't shift a day by mistake.

// The app runs on Pakistan time (UTC+5): "today", check-in midnight and
// times shown on screen all use it, matching the database (007_pakistan_time.sql).
export const TIME_ZONE = "Asia/Karachi";

// Today's date in Pakistan, e.g. "2026-12-14".
export function todayInPakistan() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

export function addDays(date: string, days: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// The nights of a stay: check-in up to (not including) check-out.
export function nightsOf(checkIn: string, checkOut: string) {
  const nights: string[] = [];
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) nights.push(d);
  return nights;
}

// Every booked night, from a list of bookings.
export function busyNightsOf(bookings: { check_in: string; check_out: string }[]) {
  const set = new Set<string>();
  for (const b of bookings) for (const n of nightsOf(b.check_in, b.check_out)) set.add(n);
  return set;
}
