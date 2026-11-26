import type { Story } from "@/lib/content/schema";
import { Bidi } from "./cards/Bidi";
import { SECTIONS, accentStyle } from "./sections";

const isWebUrl = (u: string) => /^https?:\/\//i.test(u);

/** One news story: tag chip, a bold title, what happened, why it matters to an EE student, and the source link. */
export function StoryCard({ story, index }: { story: Story; index: number }) {
  return (
    <article className="tile p-5" style={accentStyle(SECTIONS.signal.accent)}>
      <div className="flex items-center justify-between gap-3">
        <span className="chip rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase">{story.tag}</span>
        <span aria-hidden="true" className="font-display text-sm font-bold text-ink/30 tabular-nums">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>
      <h2 dir="auto" className="mt-3 font-display text-[22px] leading-tight font-bold tracking-tight">
        <Bidi text={story.title} />
      </h2>
      <p dir="auto" className="mt-3 text-[15px] leading-snug text-ink/80">
        <Bidi text={story.what} />
      </p>
      <div className="mt-4 rounded-2xl bg-black/25 p-3.5 ring-1 ring-white/10">
        <p className="accent-text text-[11px] font-bold tracking-[0.16em] uppercase">Why it matters</p>
        <p dir="auto" className="mt-1 text-[15px] leading-snug font-semibold">
          <Bidi text={story.why} />
        </p>
      </div>
      {isWebUrl(story.url) && (
        <a
          href={story.url}
          target="_blank"
          rel="noopener noreferrer"
          className="press accent-text mt-4 flex min-h-11 items-center justify-between gap-2 text-sm font-bold"
        >
          <span className="truncate">Read at {story.source}</span>
          <span aria-hidden="true">↗</span>
        </a>
      )}
    </article>
  );
}
