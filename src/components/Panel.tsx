import type { ReactNode } from "react";
import { accentStyle } from "./sections";

/**
 * A Settings section: borderless, separated from the next by darkness and one hairline, its title set
 * plainly. The accent only colours its small lights (LEDs, rails, the switch).
 */
export function Panel({ id, title, accent, children }: { id: string; title: string; accent: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="relative py-8 shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]" style={accentStyle(accent)}>
      <h2 id={id} className="text-[21px] leading-tight font-semibold tracking-[-0.025em]">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}
