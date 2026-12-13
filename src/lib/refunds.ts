// Refund rules: "cancel at least X hours before check-in, get Y% back".
// The real refund is worked out by cancel_booking() in the database;
// this copy of the same logic is only for showing the guest a preview.

export type RefundRule = { id?: number; min_hours_before: number; refund_percent: number };

// Default rules every new property starts with. Owners can change them.
export const DEFAULT_REFUND_RULES = [
  { min_hours_before: 48, refund_percent: 100 },
  { min_hours_before: 24, refund_percent: 50 },
];

// Hours left until check-in (check-in counted from midnight Pakistan time, like the database).
export function hoursUntil(checkIn: string, now = Date.now()) {
  return (Date.parse(checkIn + "T00:00:00+05:00") - now) / 3_600_000;
}

// The best rule the guest still qualifies for, or 0% if none.
export function refundPercent(rules: RefundRule[], hoursBefore: number) {
  const match = [...rules]
    .sort((a, b) => b.min_hours_before - a.min_hours_before)
    .find((r) => r.min_hours_before <= hoursBefore);
  return match?.refund_percent ?? 0;
}

// "48 hours" reads better as "2 days".
export function describeHours(hours: number) {
  if (hours === 0) return "any time before check-in";
  if (hours % 24 === 0) return `${hours / 24} day${hours === 24 ? "" : "s"} or more before check-in`;
  return `${hours} hours or more before check-in`;
}

// Rules as plain sentences, strictest first.
export function describePolicy(rules: RefundRule[]) {
  if (!rules.length) return ["No refunds on cancellation."];
  const lines = [...rules]
    .sort((a, b) => b.min_hours_before - a.min_hours_before)
    .map((r) => `Cancel ${describeHours(r.min_hours_before)}: ${r.refund_percent}% refund`);
  if (!rules.some((r) => r.min_hours_before === 0)) lines.push("Later than that: no refund");
  return lines;
}
