import { sparkDrawing } from "@/components/keynote/geometry";
import { he } from "@/i18n/he";

/**
 * While a signed-in screen streams in: the stage before the lights come up. The object is there as
 * its own dim silhouette (the unlit state every object has), with the shapes of the eyebrow and of a
 * statement in the dark beneath it, breathing very slowly (still under reduced motion). No grey boxes.
 */
export default function Loading() {
  // Drawn here as plain SVG, not through the client Luminous, so it shows before any script arrives.
  const { strokes, viewBox } = sparkDrawing(null);
  const shade = "block rounded-full bg-white/[0.07]";
  return (
    <div role="status" aria-busy="true" className="flex flex-col pt-2 lg:max-w-[560px]">
      <span className="sr-only">{he.system.loading}</span>
      <div aria-hidden="true" className="breathe-slow flex flex-col">
        <span data-silhouette className={`${shade} h-3 w-44`} />
        <div data-silhouette className="relative -mx-4 my-10 h-[200px]">
          <svg viewBox={viewBox} className="absolute inset-x-2 inset-y-0 h-full w-[calc(100%-1rem)] overflow-visible" fill="none" stroke="var(--color-dim)" strokeLinecap="round">
            {strokes.map((st, i) => (
              <path key={i} d={st.d} strokeWidth={1.5} />
            ))}
          </svg>
        </div>
        <span data-silhouette className={`${shade} h-11 w-[82%]`} />
        <span data-silhouette className={`${shade} mt-3 h-11 w-[64%]`} />
        <span data-silhouette className={`${shade} mt-3 h-11 w-[40%]`} />
      </div>
    </div>
  );
}
