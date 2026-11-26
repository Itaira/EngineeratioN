import type { ReactNode } from "react";

/**
 * The app's one icon set: thin line drawings on a 24px grid, 1.5px stroke, round caps, drawn in
 * `currentColor`. No emoji anywhere stands in for an icon. Decorative by default (aria-hidden);
 * the control around an icon carries the name.
 */
type IconProps = { className?: string; strokeWidth?: number };

/**
 * `mirror`: the icon points along the reading direction (back, forward, an arrow on a link, leaving),
 * so in a right-to-left page it is flipped. Icons that do not imply direction (play, gear, check,
 * share, the objects) never are.
 */
function Svg({ children, className = "size-5", strokeWidth = 1.5, mirror = false }: IconProps & { children: ReactNode; mirror?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={mirror ? `${className} rtl:-scale-x-100` : className}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const IconBack = (p: IconProps) => (
  <Svg {...p} mirror>
    <path d="M15 5l-7 7 7 7" />
  </Svg>
);

export const IconClose = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const IconChevronDown = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 9l6 6 6-6" />
  </Svg>
);

export const IconArrowRight = (p: IconProps) => (
  <Svg {...p} mirror>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </Svg>
);

/** Leaves the app: an external source. */
export const IconExternal = (p: IconProps) => (
  <Svg {...p} mirror>
    <path d="M7 17L17 7M9 7h8v8" />
  </Svg>
);

export const IconCheck = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);

export const IconPlus = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const IconCopy = (p: IconProps) => (
  <Svg {...p}>
    <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
    <path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
  </Svg>
);

export const IconEdit = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.5 19.5l1-4L15.8 5.2a2 2 0 0 1 2.9 0l.1.1a2 2 0 0 1 0 2.9L8.5 18.5z" />
  </Svg>
);

/** Stress-test: a gauge with its needle pushed into the red. */
export const IconGauge = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 17a8 8 0 1 1 16 0" />
    <path d="M12 17l4.5-5.5" />
    <path d="M6.2 12.6l1.2.7M12 7v1.4M17.8 12.6l-1.2.7" />
  </Svg>
);

export const IconLogout = (p: IconProps) => (
  <Svg {...p} mirror>
    <path d="M14.5 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3M10 16.5l4.5-4.5L10 7.5M14.5 12H4" />
  </Svg>
);

/** iOS Share: a box with an arrow leaving it. */
export const IconShare = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5v11M8 7.5l4-4 4 4" />
    <path d="M8.5 11H7a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1.5" />
  </Svg>
);

export const IconPlay = ({ className = "size-3.5" }: { className?: string }) => (
  <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
    <path d="M4 2.5v11l9.5-5.5z" fill="currentColor" />
  </svg>
);

export const IconGear = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2L5.5 5.5" />
    <circle cx="12" cy="12" r="6.6" />
  </Svg>
);

/** A small busy mark: a ring with a gap that turns. Still under reduced motion. */
export function Spinner({ className = "size-4" }: { className?: string }) {
  return <span aria-hidden="true" className={`${className} inline-block animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none`} />;
}

/** Quest categories as line drawings (they replace the emoji the base app used). */
export const IconTool = (p: IconProps) => (
  <Svg {...p}>
    <path d="M14.5 6.5a4 4 0 0 0 5 5l-8.8 8.8a2.1 2.1 0 0 1-3-3z" />
    <path d="M14.5 6.5L17 4" />
  </Svg>
);

export const IconChip = (p: IconProps) => (
  <Svg {...p}>
    <rect x="7" y="7" width="10" height="10" rx="1.5" />
    <path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5" />
  </Svg>
);

export const IconFlag = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11" />
  </Svg>
);

export const IconFolder = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
  </Svg>
);

export const IconBriefcase = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
    <path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17" />
  </Svg>
);

/** "Made for you": a four-point glint, the one mark for AI-made items. */
export const IconGlint = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5z" />
  </Svg>
);

/** Ask about this: a speech bubble with a question in it. */
export const IconAsk = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.5 12a7.5 7.5 0 1 1 3.4 6.3L4.5 19.5l1.1-3.3A7.4 7.4 0 0 1 4.5 12z" />
    <path d="M10.2 10a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1v.4M12 15.6v.1" />
  </Svg>
);
