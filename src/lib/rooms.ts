// Shared helpers for properties and rooms.

// Amenities an owner can tick for a room.
export const AMENITIES = [
  "WiFi",
  "Air conditioning",
  "Heating",
  "Private bathroom",
  "Hot water",
  "TV",
  "Breakfast",
  "Parking",
  "Kitchen",
  "Laundry",
  "Lockers",
  "Workspace",
] as const;

export const CURRENCY = "Rs";

export function formatPrice(amount: number | string) {
  return `${CURRENCY} ${Number(amount).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

// Photos are stored in Supabase Storage; this turns a stored path into a web address.
export function photoUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/room-photos/${path}`;
}

export type PropertyType = "hotel" | "hostel";
