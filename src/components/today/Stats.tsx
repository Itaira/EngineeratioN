import { he } from "@/i18n/he";
import { RollingNumber } from "../keynote/RollingNumber";
import { streakText } from "../StreakBadge";
import { accentStyle } from "../sections";

type StatProps = {
  value: number;
  pad: number;
  /** The small grey line under the number. */
  label: string;
  /** What assistive tech reads instead of the digits and the label, when it differs from the label. */
  spoken?: string;
  delay?: number;
};

/**
 * One number set large with a small grey noun under it (Apple's stats row). A zero is a real figure,
 * shown in white like the others; the invitation to start lives in one quiet line under the row.
 */
function Stat({ value, pad, label, spoken, delay = 0 }: StatProps) {
  return (
    <div className="relative min-w-0">
      {value > 0 && <span aria-hidden="true" className="glow-pool -top-4 -start-2 h-16 w-20 opacity-50" />}
      <p aria-hidden="true" dir="ltr" className="relative flex h-11 items-end justify-end text-[44px] leading-none font-medium tracking-[-0.04em] text-ink">
        {value > 0 ? <RollingNumber value={value} pad={pad} delay={delay} /> : <span className="font-mono tabular-nums">{"0".repeat(pad)}</span>}
      </p>
      <p className="relative mt-2 text-[12px] leading-tight text-mute">
        {spoken ? (
          <>
            <span aria-hidden="true">{label}</span>
            <span className="sr-only">{spoken}</span>
          </>
        ) : (
          label
        )}
      </p>
    </div>
  );
}

/**
 * Today's numbers, under the launch: the streak first (the anchor), topics lit, and how long today
 * takes, each with the same kind of noun label. All in Spark light, the first screen's one hue. When
 * he has not started yet, one quiet line under the row says what the first step does.
 */
export function Stats({ streak, lit, minutes }: { streak: number; lit: number; minutes: number | null }) {
  const invite = streak <= 0 ? (lit > 0 ? he.today.inviteStreak : he.today.inviteFirst) : null;
  return (
    <section aria-label={he.today.numbers} style={accentStyle("var(--color-spark)")}>
      <div className="grid grid-cols-3 gap-4">
        <Stat value={streak} pad={2} label={he.today.streakLabel} spoken={streakText(streak)} />
        <Stat value={lit} pad={2} label={he.today.litLabel} spoken={he.today.litSpoken(lit)} delay={0.12} />
        {minutes !== null && <Stat value={minutes} pad={1} label={he.today.minutesLabel} spoken={he.today.minutesSpoken(minutes)} delay={0.24} />}
      </div>
      {invite && <p className="mt-3 text-[13px] leading-snug text-mute">{invite}</p>}
    </section>
  );
}
