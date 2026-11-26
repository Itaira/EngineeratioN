"use client";

import { useActionState } from "react";
import type { GenerateResult } from "@/app/actions/drop";
import { he } from "@/i18n/he";

/**
 * Runs the "Generate now" action. The action arrives as a prop (the page passes the Server Action),
 * so this component and TodayView import nothing from the server.
 */
export function GenerateNowButton({
  generate,
  label = he.today.generate,
}: {
  generate: () => Promise<GenerateResult>;
  /** The idle label; "לנסות שוב" when it repairs failed sections. */
  label?: string;
}) {
  const [result, run, pending] = useActionState<GenerateResult>(() => generate(), null);
  return (
    <form action={run} className="flex flex-col gap-3">
      <button
        type="submit"
        disabled={pending}
        className="press inline-flex h-[54px] items-center justify-center gap-2.5 self-start rounded-full bg-ink px-6 text-[16px] font-semibold tracking-[-0.01em] text-black shadow-[0_10px_40px_-8px_rgb(255_214_10/0.4)] disabled:opacity-80"
      >
        {pending ? (
          <>
            <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
            {he.common.building}
          </>
        ) : (
          <>
            <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
              <path d="M4 2.5v11l9.5-5.5z" fill="currentColor" />
            </svg>
            {label}
          </>
        )}
      </button>
      <p role="status" className="min-h-5 text-[14px] text-mute">
        {pending ? he.common.takesAMinute : result?.message}
      </p>
    </form>
  );
}
