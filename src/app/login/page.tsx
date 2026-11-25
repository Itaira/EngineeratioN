import type { Metadata } from "next";
import { accentStyle } from "@/components/sections";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Engineeration" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-10 px-4 py-[max(env(safe-area-inset-top),2rem)]">
      <div className="flex flex-col items-center gap-5 text-center" style={accentStyle("var(--color-spark)")}>
        <span aria-hidden="true" className="accent-badge grid size-20 place-items-center rounded-[28px] text-4xl">
          ⚡
        </span>
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight">Engineeration</h1>
          <p className="mt-2 text-sm text-ink/60">Your daily drop of engineering.</p>
        </div>
      </div>
      <div className="w-full max-w-sm">
        <LoginForm />
      </div>
    </main>
  );
}
