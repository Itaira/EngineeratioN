import { he } from "@/i18n/he";

/** A finished section: a small check drawn in light. Labelled "הושלם" for assistive tech. */
export function DoneMark() {
  return (
    <span role="img" aria-label={he.common.done} className="relative inline-grid size-6 shrink-0 place-items-center">
      <span aria-hidden="true" className="absolute inset-0 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-levelup)_45%,transparent),transparent)]" />
      <svg viewBox="0 0 16 16" className="relative size-4 text-levelup" aria-hidden="true">
        <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
