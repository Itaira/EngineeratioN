"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="flex w-full flex-col gap-4">
      <input
        name="passcode"
        type="password"
        autoComplete="current-password"
        aria-label="Passcode"
        placeholder="Passcode"
        required
        autoFocus
        className="h-14 w-full rounded-xl border border-white/20 bg-white/5 px-4 text-lg text-[#F5F7FA] placeholder:text-[#F5F7FA]/50 focus:border-white/60 focus:outline-none"
      />
      <button
        type="submit"
        disabled={pending}
        className="h-14 w-full rounded-xl bg-[#F5F7FA] text-lg font-semibold text-[#0B0F1A] disabled:opacity-60"
      >
        {pending ? "Checking..." : "Enter"}
      </button>
      <p role="alert" className="min-h-6 text-center text-base text-red-300">
        {state?.error}
      </p>
    </form>
  );
}
