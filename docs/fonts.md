# Fonts (variation B, Keynote)

Back to [main](main.md). See [Keynote](design-system.md) for how they are used.

| Font | Use | Source | Licence |
|---|---|---|---|
| **Geist** (variable) | Every word: display at 44–88px, weight 600–700, tracking −3% to −5%; body at 400–500. | Vercel, via `next/font/google` (`Geist` in `src/app/layout.tsx`). Downloaded at build time and served from this app; the browser never calls a font server. | SIL Open Font License 1.1 (https://github.com/vercel/geist-font, `OFL.txt`). |
| **Geist Mono** (variable) | Small numerals and units: the stats row, counters, `01/08`, dates, widget readouts, tick labels, "AI-written". | Vercel, via `next/font/google` (`Geist_Mono`). Self-hosted the same way. | SIL Open Font License 1.1 (same repository). |
| **IBM Plex Sans Hebrew** (400, 500, 600) | Hebrew: the lesson glosses (`טור פורייה`), inline Hebrew terms, and the Hebrew course names on the Map. | IBM, via `next/font/google` (`IBM_Plex_Sans_Hebrew`, Hebrew subset only, not preloaded), self-hosted. | SIL Open Font License 1.1 (https://github.com/IBM/plex, `LICENSE.txt`). |

## Why IBM Plex Sans Hebrew

Geist has no Hebrew, so until now Hebrew fell back to whatever the system had (Arial Hebrew on a Mac, a different face on Android), which sat badly beside Geist's tight grotesk shapes. Plex Sans Hebrew was drawn as part of a technical, engineered family: rational, low-contrast strokes, open counters and a large x-height, which match Geist's neutral, engineered tone without imitating it. It is a step away from the usual Heebo/Assistant/Rubik choices, and its IBM pedigree suits an engineering app. Only the Hebrew subset is loaded, and only on a page that shows Hebrew (`preload: false`, a `unicode-range` font).

How it is applied (`src/app/globals.css`): it sits second in the sans stack (`Geist, Plex Sans Hebrew, …`), so any Hebrew run falls through to it, and every element with `lang="he"` (the `Bidi` runs, the gloss, the Map's course names) uses it first, nudged to 1.04em because its letters read a little small next to Geist's capitals. Direction is unchanged: `dir="rtl" lang="he"` and `Bidi` as before.

KaTeX formulas use KaTeX's own bundled fonts (MIT), as before. Space Grotesk and Inter, the base app's faces, are no longer loaded.
