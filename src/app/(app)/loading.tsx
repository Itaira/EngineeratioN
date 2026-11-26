import { accentStyle } from "@/components/sections";

/** A light skeleton in Today's shape while a signed-in screen streams in. No motion under reduced motion. */
export default function Loading() {
  const block = "tile animate-pulse motion-reduce:animate-none";
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-3">
      <span className="sr-only">Loading</span>
      <div aria-hidden="true" className="mb-3 h-11 w-28 rounded-full bg-white/[0.06]" />
      <div aria-hidden="true" className="mb-2 h-10 w-44 rounded-xl bg-white/[0.06]" />
      <div aria-hidden="true" className={`${block} h-44`} style={accentStyle("var(--color-spark)")} />
      <div aria-hidden="true" className="grid grid-cols-2 gap-3">
        <div className={`${block} h-32`} style={accentStyle("var(--color-wider)")} />
        <div className={`${block} h-32`} style={accentStyle("var(--color-signal)")} />
        <div className={`${block} h-32`} style={accentStyle("var(--color-founder)")} />
        <div className={`${block} h-32`} style={accentStyle("var(--color-levelup)")} />
      </div>
    </div>
  );
}
