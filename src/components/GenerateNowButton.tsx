"use client";

import { useActionState } from "react";
import type { GenerateResult } from "@/app/actions/drop";

/**
 * Runs the "Generate now" action. The action arrives as a prop (the page passes the Server Action),
 * so this component and TodayView import nothing from the server.
 */
export function GenerateNowButton({
  generate,
  label = "Generate now",
}: {
  generate: () => Promise<GenerateResult>;
  /** The idle label; "Try again" when it repairs failed sections. */
  label?: string;
}) {
  const [result, run, pending] = useActionState<GenerateResult>(() => generate(), null);
  return (
    <form action={run} className="flex flex-col gap-3">
      <button
        type="submit"
        disabled={pending}
        className="accent-solid inline-flex h-13 items-center justify-center gap-2 rounded-full px-6 font-display text-base font-bold transition-transform active:scale-[0.97] disabled:opacity-80 motion-reduce:transition-none"
      >
        {pending ? (
          <>
            <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
            Building your drop…
          </>
        ) : (
          <>
            <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
              <path d="M13 2.5L4.5 13.5h6.5L10 21.5l8.5-11h-6.5z" fill="currentColor" />
            </svg>
            {label}
          </>
        )}
      </button>
      <p role="status" className="min-h-5 text-sm text-ink/80">
        {pending ? "This takes a minute or two." : result?.message}
      </p>
    </form>
  );
}
