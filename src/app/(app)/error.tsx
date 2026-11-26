"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
import { useEffect } from "react";
import { accentStyle } from "@/components/sections";

/**
 * Any signed-in screen that throws while rendering (the store unreachable, say) lands here instead
 * of a blank page. `retry` re-fetches and re-renders the segment. The error's own message is not
 * shown: in production it is a generic one anyway.
 */
export default function AppError({ error, retry }: { error: unknown; retry: () => void; reset?: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="tile mt-6 flex flex-col items-center gap-3 px-6 py-10 text-center" style={accentStyle("var(--color-founder)")}>
      <span aria-hidden="true" className="accent-badge grid size-16 place-items-center rounded-3xl text-3xl">
        🔧
      </span>
      <h1 className="font-display text-2xl leading-tight font-bold">Something went wrong</h1>
      <p className="text-sm text-ink/70">This screen didn&apos;t load. Your drops and progress are safe; try again in a moment.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="press accent-solid mt-2 inline-flex h-13 items-center justify-center rounded-full px-7 font-display text-base font-bold"
      >
        Try again
      </button>
      <Link href="/" className="press inline-flex min-h-11 items-center px-4 text-sm font-semibold text-ink/70 hover:text-ink">
        Back to Today
      </Link>
    </section>
  );
}
