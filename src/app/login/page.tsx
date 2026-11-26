import type { Metadata } from "next";
import { he } from "@/i18n/he";
import { accentStyle } from "@/components/sections";
import { Luminous } from "@/components/keynote/Luminous";
import { sectionDrawing } from "@/components/keynote/objects";
import { keypadLength } from "@/lib/auth/keypad";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: he.brand };

// Read APP_PASSCODE's length on each request, so a changed passcode needs no rebuild.
export const dynamic = "force-dynamic";

export default function LoginPage() {
  const pad = keypadLength(process.env.APP_PASSCODE);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-10 px-4 py-[max(env(safe-area-inset-top),2rem)]">
      <div className="flex flex-col items-center gap-3 text-center" style={accentStyle("var(--color-spark)")}>
        {/* A small filament of light as the mark: the same summed wave Today opens with. */}
        <Luminous drawing={sectionDrawing("spark")} className="h-7 w-14" />
        <h1 dir="ltr" lang="en" className={`font-semibold tracking-[-0.03em] ${pad ? "text-[15px] text-mute" : "text-4xl"}`}>{he.brand}</h1>
        {pad ? null : <p className="text-sm text-mute">{he.login.tagline}</p>}
      </div>
      <div className="w-full max-w-sm">
        <LoginForm keypadLength={pad} />
      </div>
    </main>
  );
}
