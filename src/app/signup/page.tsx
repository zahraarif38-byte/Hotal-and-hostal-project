import type { Metadata } from "next";
import { SignUpForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Sign up · Hotel and Hostel Booking" };

export default function SignUpPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-6 py-16">
      <h1 className="mb-6 text-3xl font-bold">Create an account</h1>
      <SignUpForm />
    </main>
  );
}
