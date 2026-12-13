"use client";
// Forms owners use to add a property and add rooms.
import { useActionState, useRef, useState } from "react";
import { addRefundRule, createProperty, createRoom, type FormState } from "@/app/owner/actions";
import { createClient } from "@/lib/supabase/client";
import { AMENITIES } from "@/lib/rooms";

export const inputClass =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none";
export const buttonClass =
  "rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 disabled:opacity-50";

function ErrorMessage({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
      {error}
    </p>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

export function PropertyForm() {
  const [state, formAction, pending] = useActionState(createProperty, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="Name">
        <input name="name" required placeholder="e.g. Green Valley Hotel" className={inputClass} />
      </Field>
      <fieldset className="flex gap-6">
        <legend className="mb-1 text-sm font-medium">Type</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="type" value="hotel" defaultChecked /> Hotel
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="type" value="hostel" /> Hostel
        </label>
      </fieldset>
      <Field label="City">
        <input name="city" required className={inputClass} />
      </Field>
      <Field label="Address">
        <input name="address" className={inputClass} />
      </Field>
      <Field label="Description">
        <textarea name="description" rows={3} className={inputClass} />
      </Field>
      <ErrorMessage error={state.error} />
      <button disabled={pending} className={buttonClass}>
        {pending ? "Saving..." : "Add property"}
      </button>
    </form>
  );
}

export function RoomForm({ propertyId, ownerId }: { propertyId: number; ownerId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<string[]>([]);

  // Upload photos from the browser straight to Supabase Storage,
  // then send only their paths to the server with the rest of the form.
  async function submit(prev: FormState, formData: FormData): Promise<FormState> {
    const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
    formData.delete("photos");

    const supabase = createClient();
    const paths: string[] = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) return { error: `${file.name} is bigger than 5 MB.` };
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${ownerId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("room-photos").upload(path, file);
      if (error) return { error: `Photo upload failed: ${error.message}` };
      paths.push(path);
    }
    formData.set("photo_paths", JSON.stringify(paths));

    const result = await createRoom(prev, formData);
    if (!result.error) {
      formRef.current?.reset();
      setPreview([]);
    }
    return result;
  }

  const [state, formAction, pending] = useActionState(submit, {});

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="property_id" value={propertyId} />
      <Field label="Room name">
        <input name="name" required placeholder="e.g. Deluxe double or 6-bed dorm" className={inputClass} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Price per night">
          <input name="price_per_night" type="number" min="1" step="any" required className={inputClass} />
        </Field>
        <Field label="Guests (capacity)">
          <input name="capacity" type="number" min="1" defaultValue={2} required className={inputClass} />
        </Field>
      </div>
      <Field label="Description">
        <textarea name="description" rows={2} className={inputClass} />
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Amenities</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {AMENITIES.map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="amenities" value={a} /> {a}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Photos (JPG, PNG or WebP, up to 5 MB each)">
        <input
          name="photos"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="text-sm"
          onChange={(e) =>
            setPreview(Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f)))
          }
        />
      </Field>
      {preview.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {preview.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" className="h-20 w-28 rounded-lg object-cover" />
          ))}
        </div>
      )}
      <ErrorMessage error={state.error} />
      <button disabled={pending} className={buttonClass}>
        {pending ? "Saving room..." : "Add room"}
      </button>
    </form>
  );
}

export function RefundRuleForm({ propertyId }: { propertyId: number }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const result = await addRefundRule(prev, fd);
    if (!result.error) formRef.current?.reset();
    return result;
  }, {});

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="property_id" value={propertyId} />
      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span className="font-medium">Cancelled at least</span>
          <span className="flex items-center gap-2">
            <input name="days_before" type="number" min="0" step="1" required className={`${inputClass} w-20`} />
            days before check-in
          </span>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">Refund</span>
          <span className="flex items-center gap-2">
            <input name="refund_percent" type="number" min="0" max="100" required className={`${inputClass} w-20`} />%
          </span>
        </label>
        <button disabled={pending} className={buttonClass}>
          {pending ? "Adding..." : "Add rule"}
        </button>
      </div>
      <ErrorMessage error={state.error} />
    </form>
  );
}
