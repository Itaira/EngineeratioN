import type { Visual } from "@/lib/content/schema";
import { he } from "@/i18n/he";
import { Bidi } from "../cards/Bidi";

type BlocksVisual = Extract<Visual, { kind: "blocks" }>;

/** More nodes than this do not fit side by side on a phone, so the chain turns to run top to bottom. */
const MAX_ACROSS = 4;

function Arrow({ label, down }: { label: string | null; down: boolean }) {
  return (
    <li
      aria-hidden={label ? undefined : true}
      className={`flex shrink-0 items-center justify-center gap-1 ${down ? "h-10 flex-row" : "w-9 flex-col"}`}
    >
      <svg viewBox="0 0 24 12" className={`w-6 text-[var(--accent)] drop-shadow-[0_0_4px_var(--accent)] ${down ? "rotate-90" : "rtl:-scale-x-100"}`} aria-hidden="true">
        <path d="M1 6h19M15 1.5L21 6l-6 4.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label && (
        <span className="text-center font-mono text-[10px] leading-tight tracking-tight text-mute">
          <Bidi text={label} />
        </span>
      )}
    </li>
  );
}

/**
 * A block diagram: nodes in order with arrows between neighbours; any other edge is listed underneath.
 * Across, the chain runs in the reading direction (right to left in Hebrew) and its arrows point that way.
 */
export function Blocks({ nodes, edges }: Pick<BlocksVisual, "nodes" | "edges">) {
  const down = nodes.length > MAX_ACROSS;
  const label = (id: string) => nodes.find((n) => n.id === id)?.label ?? id;
  const between = (a: string, b: string) => edges.find((e) => e.from === a && e.to === b);
  const chained = new Set(nodes.slice(1).map((n, i) => between(nodes[i].id, n.id)).filter((e) => e !== undefined));
  const others = edges.filter((e) => !chained.has(e));

  return (
    <div>
      <ol className={`flex items-stretch ${down ? "flex-col" : "flex-row"}`}>
        {nodes.map((node, i) => {
          const edge = i > 0 ? between(nodes[i - 1].id, node.id) : undefined;
          return [
            i > 0 && <Arrow key={`a-${node.id}`} label={edge?.label ?? null} down={down} />,
            <li
              key={node.id}
              className={`grid min-w-0 place-items-center rounded-2xl bg-white/[0.05] px-2 py-3 text-center text-[13px] leading-snug font-medium break-words shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_0_24px_-10px_var(--accent)] ${down ? "" : "flex-1"}`}
            >
              <Bidi text={node.label} />
            </li>,
          ];
        })}
      </ol>
      {others.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm text-mute">
          {others.map((e, i) => (
            <li key={i}>
              <Bidi text={label(e.from)} /> <span aria-hidden="true">←</span>
              <span className="sr-only">{he.widget.to}</span> <Bidi text={label(e.to)} />
              {e.label && (
                <>
                  : <Bidi text={e.label} />
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
