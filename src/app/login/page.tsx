import type { Metadata } from "next";
import { LogInForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Log in · Hotel and Hostel Booking" };

export default function LogInPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-6 py-16">
      <h1 className="mb-6 text-3xl font-bold">Log in</h1>
      <LogInForm />
    </main>
  );
}
