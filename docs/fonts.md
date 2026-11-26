# Fonts (Keynote, in Hebrew)

Back to [main](main.md). See [Keynote](design-system.md) for how they are used, and [the Hebrew interface](design-system.md#hebrew-right-to-left) for the type retune.

| Font | Use | Source | Licence |
|---|---|---|---|
| **Noto Sans Hebrew** (variable, 100–900) | Every Hebrew letter: the display statements at 800, body at 400–500, labels at 500. | Google, via `next/font/google` (`Noto_Sans_Hebrew` in `src/app/layout.tsx`, Hebrew subset only, so its `unicode-range` covers Hebrew and nothing else). Downloaded at build time and served from this app; the browser never calls a font server. Preloaded, since every screen is Hebrew. | SIL Open Font License 1.1 (https://github.com/notofonts/hebrew, `OFL.txt`). |
| **Geist** (variable) | Latin letters and digits wherever they appear: the brand, Latin terms inside Hebrew sentences (LTspice, AI, Fourier series), units, and the large figures (the stats row, the Map count, the meters). | Vercel, via `next/font/google` (`Geist`). Self-hosted the same way. | SIL Open Font License 1.1 (https://github.com/vercel/geist-font, `OFL.txt`). |
| **Geist Mono** (variable) | Small numerals and units: `01/08`, the card count, the stats' zeros, day numbers, widget readouts and tick labels. | Vercel, via `next/font/google` (`Geist_Mono`). Self-hosted. | SIL Open Font License 1.1 (same repository). |

KaTeX formulas use KaTeX's own bundled fonts (MIT), as before. **IBM Plex Sans Hebrew is no longer loaded**: it was the gloss face while Hebrew was the exception; now one Hebrew face carries everything, as one Latin face did.

## How the stacks work

`src/app/globals.css`: `--font-sans` and `--font-display` are `Geist, Noto Sans Hebrew, system`. Geist's file covers only Latin, so the browser takes every Hebrew letter from Noto Sans Hebrew and every Latin letter and digit from Geist, inside the same line. `--font-mono` is `Geist Mono, Noto Sans Hebrew, …`, so a Hebrew word in a mono line ("4 דק׳ · 8 כרטיסים") is set in proportional Hebrew instead of a wide, spaced-out fallback. The old `:lang(he) { font-size: 1.04em }` rule is gone: with `lang="he"` on `<html>` it would have matched every element and compounded.

## Why Noto Sans Hebrew

Chosen on screenshots of Today's real headline, "כל גל הוא סכום של סינוסים.", at the display size, over the eyebrow, the stats row and a 13px line, on black (a throwaway trial page rendered with Puppeteer, kept outside the repository). Candidates: Noto Sans Hebrew 800, IBM Plex Sans Hebrew 700, Heebo 800, Assistant 800, Rubik 700, Google Sans 700, each at three trackings.

- **Noto Sans Hebrew 800** has the mass the Keynote statement needs: wide, even strokes, open counters, letters that stay distinct at 13px, and a true heavy weight. Beside Geist's Latin it reads as one family.
- **IBM Plex Sans Hebrew** stops at 700 and is noticeably lighter and smaller at display size: the headline lost its weight against the glowing object. Good for text, too quiet for a launch slide.
- **Heebo** was the closest second: heavy and clean, but narrower and more mechanical (it is drawn to match Roboto), so it read more like an interface label than a statement.
- **Assistant** feels compact and light even at 800; **Rubik**'s rounded corners fight the hard light of the objects; **Google Sans** is geometric and friendly, but its round letters sit loosely at large sizes.

## What was retuned for Hebrew

Hebrew has no capitals and its letters sit between the baseline and a cap-like height, so the same size reads smaller and denser, and negative tracking tuned for Latin crowds it.

- **Weight:** display statements from Geist 700 to Noto 800 (`font-extrabold`); mid statements (26–31px) to 700.
- **Scale:** Today's headline from `clamp(46px,14.6vw,62px)` to `clamp(46px,min(18.4vw,8.6svh),74px)` (the height term only bites on short phones, so the object keeps its room; desktop `clamp(70px,7vw,96px)`), so the sentence breaks into three lines as the English one did; the other display sizes up by 2–4px.
- **Tracking:** display from −0.045em to −0.022em; 26–35px statements from −0.025/−0.04em to −0.012/−0.02em; body and labels from −0.01em to 0. Latin figures (stats, Map and Quests counts, meters) keep Geist's −0.04 to −0.05em.
- **Line height:** display from 0.94–0.95 to 0.98–1.0 (a tall ל never touches the line above); statements from 1.02–1.08 to 1.1–1.18; body from 1.42–1.45 to 1.5–1.55.
- **Small labels** that were Geist Mono at 11px (the flag, "AI-written", the formula hint, the Map legend, the quests' CV label) are now 12–13px sans, since Hebrew at 11px is hard to read.
