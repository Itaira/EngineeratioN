import type { Metadata } from "next";
import { accentStyle } from "@/components/sections";
import { keypadLength } from "@/lib/auth/keypad";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Engineeration" };

// Read APP_PASSCODE's length on each request, so a changed passcode needs no rebuild.
export const dynamic = "force-dynamic";

export default function LoginPage() {
  const pad = keypadLength(process.env.APP_PASSCODE);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-8 px-4 py-[max(env(safe-area-inset-top),2rem)]">
      <div className="flex flex-col items-center gap-4 text-center" style={accentStyle("var(--color-spark)")}>
        <span
          aria-hidden="true"
          className={`accent-badge grid place-items-center ${pad ? "size-14 rounded-[20px] text-2xl" : "size-20 rounded-[28px] text-4xl"}`}
        >
          ⚡
        </span>
        <div>
          <h1 className={`font-display font-bold tracking-tight ${pad ? "text-2xl" : "text-4xl"}`}>Engineeration</h1>
          {pad ? null : <p className="mt-2 text-sm text-ink/60">Your daily drop of engineering.</p>}
        </div>
      </div>
      <div className="w-full max-w-sm">
        <LoginForm keypadLength={pad} />
      </div>
    </main>
  );
}
