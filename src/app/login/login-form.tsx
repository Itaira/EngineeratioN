"use client";

import { useActionState } from "react";
import { he } from "@/i18n/he";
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
        aria-label={he.login.passcode}
        placeholder={he.login.passcode}
        required
        autoFocus
        className="frost h-14 w-full rounded-2xl px-5 text-lg text-ink placeholder:text-mute focus:outline-2 focus:outline-ink/60"
      />
      <button
        type="submit"
        disabled={pending}
        className="press h-14 w-full rounded-full bg-ink text-lg font-semibold text-black shadow-[0_10px_40px_-8px_rgb(255_214_10/0.45)] disabled:opacity-60"
      >
        {pending ? he.login.checking : he.login.submit}
      </button>
      <p role="alert" className="min-h-6 text-center text-base text-wrong">
        {state?.error}
      </p>
    </form>
  );
}
