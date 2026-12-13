"use client";
// The sign-up and login forms. They run in the browser so they can show errors.
import Link from "next/link";
import { useActionState } from "react";
import { logIn, signUp, type AuthState } from "@/app/auth/actions";

const input =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none";
const button =
  "w-full rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 disabled:opacity-50";

function Messages({ state }: { state: AuthState }) {
  return (
    <>
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {state.message}
        </p>
      )}
    </>
  );
}

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUp, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Full name</span>
        <input name="full_name" required autoComplete="name" className={input} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="email" className={input} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          className={input}
        />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">I want to</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="role" value="guest" defaultChecked />
          Book rooms (guest)
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="role" value="owner" />
          List my hotel or hostel (owner)
        </label>
      </fieldset>

      <Messages state={state} />
      <button disabled={pending} className={button}>
        {pending ? "Creating account..." : "Sign up"}
      </button>
      <p className="text-center text-sm text-zinc-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-zinc-900 underline">
          Log in
        </Link>
      </p>
    </form>
  );
}

export function LogInForm() {
  const [state, formAction, pending] = useActionState(logIn, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="email" className={input} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Password</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={input}
        />
      </label>

      <Messages state={state} />
      <button disabled={pending} className={button}>
        {pending ? "Logging in..." : "Log in"}
      </button>
      <p className="text-center text-sm text-zinc-600">
        New here?{" "}
        <Link href="/signup" className="font-medium text-zinc-900 underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
