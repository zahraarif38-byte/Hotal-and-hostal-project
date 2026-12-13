import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { PropertyForm } from "@/components/OwnerForms";

export const metadata: Metadata = { title: "Add property · StayEasy" };

// Only owners may see the form.
async function OwnerOnly({ children }: { children: React.ReactNode }) {
  await requireUser(["owner"]);
  return <>{children}</>;
}

export default function NewPropertyPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-6 py-12">
      <h1 className="mb-6 text-3xl font-bold">Add a hotel or hostel</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
        <OwnerOnly>
          <PropertyForm />
        </OwnerOnly>
      </Suspense>
    </main>
  );
}
