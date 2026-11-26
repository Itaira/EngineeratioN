"use client";

import { useActionState } from "react";
import { login } from "./actions";
import { PasscodePad } from "./passcode-pad";

/** A number pad when the passcode is all digits (`keypadLength` set), otherwise a text field. */
export function LoginForm({ keypadLength }: { keypadLength: number | null }) {
  return keypadLength ? <PasscodePad length={keypadLength} /> : <PasscodeField />;
}

function PasscodeField() {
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
        className="h-14 w-full rounded-2xl border border-white/10 bg-surface px-5 text-lg text-ink placeholder:text-ink/40 focus:border-spark/70 focus:outline-none"
      />
      <button
        type="submit"
        disabled={pending}
        className="h-14 w-full rounded-full bg-spark font-display text-lg font-bold text-bg shadow-[0_0_28px_-6px_var(--color-spark)] transition-transform active:scale-[0.97] disabled:opacity-60 motion-reduce:transition-none"
      >
        {pending ? "Checking..." : "Enter"}
      </button>
      <p role="alert" className="min-h-6 text-center text-base text-red-300">
        {state?.error}
      </p>
    </form>
  );
}
