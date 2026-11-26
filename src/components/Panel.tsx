import type { ReactNode } from "react";
import { accentStyle } from "./sections";

/** A Settings section: an emoji badge and title over its content, tinted with the accent. */
export function Panel({ id, title, emoji, accent, children }: { id: string; title: string; emoji: string; accent: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="tile p-5" style={accentStyle(accent)}>
      <h2 id={id} className="flex items-center gap-3 font-display text-[20px] font-bold">
        <span aria-hidden="true" className="accent-badge grid size-10 place-items-center rounded-xl text-xl">
          {emoji}
        </span>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
