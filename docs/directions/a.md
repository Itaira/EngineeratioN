# Direction A — Bench Instrument

Back to [main](../main.md). Brief: [brief.md](../brief.md). Research: [inspiration.md](../research/inspiration.md).

**Style name:** Bench Instrument

**Target feeling:** precise, tactile, switched-on

**Why:** Itai asked for "premium, modern, Gadget/tech" on "a black background". He is an electrical engineering student, and the research found that nobody "makes the subject itself the gadget" (inspiration.md, Gap). The most desirable hardware in his own field is test equipment, so the app becomes one: a scope, a meter and a fader bank. That answers "hype me to study electrical engineering" with objects from the field itself, and "not boring text heavy" by turning text into labels and readouts.

**Hero layout (Today):** a front panel that fits one phone screen without scrolling.

```
┌──────────────────────────────┐
│ THU 26 NOV      STREAK  07 ⚙ │  segment date, segment streak, settings key
│ ┌──────────────────────────┐ │
│ │ CH1 SPARK · HARMONIC AN. │ │
│ │  ~~ live trace on a ~~~  │ │  scope screen: today's concept drawn live
│ │  ~~ graticule ~~~~~~~~~  │ │
│ │ EVERY WAVE IS A STACK    │ │
│ │ OF SINES      ▶ 04:00·08 │ │  run key
│ └──────────────────────────┘ │
│ ┌────────────┐┌────────────┐ │
│ │● CH2 WIDER ││● CH3 SIGNAL│ │  four channel modules, status LED each
│ │ title      ││ 05 STORIES │ │
│ ├────────────┤├────────────┤ │
│ │○ CH4 FOUND.││● CH5 LEVEL │ │
│ └────────────┘└────────────┘ │
│  012/395 LIT       PAST DROPS│
│  TODAY   MAP   QUESTS  IDEAS │
└──────────────────────────────┘
```

**Motion level:** 3 (Expressive) · **Libraries:** `motion` (already installed), CSS keyframes, SVG. No new animation library.

**Motion plan:**

1. **Trace draws on.** When Today opens, the scope trace is revealed left to right by a masking rect (`scaleX`, 600ms, ease-out), then loops slowly. Inspired by Apple's and Nothing's "lit from darkness".
2. **Rolling segment digits.** Streak, date, `012/395`, card `03/08` and every widget readout change by each digit sliding vertically (spring, about 160ms). Inspired by Opal's counter and Teenage Engineering's readouts.
3. **Key press depth.** Every key (passcode, run key, quiz keys, tab bar) moves down 3px into its lip on press and returns in 120ms. Inspired by Duolingo's buttons.
4. **Channel LED.** A channel with unread content blinks its LED three times (opacity, 1.2s cycle) and then stays lit.
5. **Card change.** A hard horizontal slide (stiff spring, no overshoot) with a one-frame brightness flicker on the incoming screen, like a display switching input.
6. **Power on.** After a correct passcode all six LEDs light, then Today's panel fades up from 0 to 1 with the trace drawing on.

**Reduced-motion fallback:** the trace is shown complete and still; digits change instantly; keys change shade instead of moving; LEDs go straight to lit; cards cross-fade in 100ms; power-on is an instant cut.

**Concept line:** A pocket test instrument: every number is a readout, every control is a key or a fader, and today's lesson is the signal on the screen.

**Levers:**

- **Motion:** snappy and mechanical. Springs about stiffness 600, damping 40; durations 120–220ms; no overshoot.
- **Density:** high but ordered. Everything sits on a 4px grid inside hairline modules.
- **Shape:** near-square. 4px radius on modules, 6px on keys; hairline borders 1px `#262626`.
- **Color:** black, white, grey and one signal colour. Section identity is a 6px LED, not a fill.
- **Type:** condensed caps for labels and titles; mono for units; seven-segment for numbers; a humane sans for lesson sentences.
- **Rhythm:** ruled and modular; label above value throughout.
- **Imagery:** none photographic. Graticules, traces, tick marks, a faint dot grid.
- **Voice:** terse instrument labels (`CH1 SPARK`, `RUN`, `PASS`), with lesson sentences left in plain language.

**Type pairing (all OFL, self-hosted through `next/font` or local files, licences recorded per [compliance](../compliance.md)):**

- **Archivo** (Google Fonts, variable width): condensed widths at 600–700 for titles and labels.
- **IBM Plex Mono** (Google Fonts): labels, units, legends.
- **DSEG7 Classic** (keshikan/DSEG, OFL): numbers only.
- **IBM Plex Sans** (Google Fonts): lesson sentences.

**Palette (contrast against `#000`):**

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `page` | `#000000` | background | — |
| `panel` | `#0A0A0A` | module fill | — |
| `line` | `#262626` | hairlines, graticule | decorative |
| `ink` | `#F2F2F2` | text | 18.9:1 |
| `label` | `#8A8A8A` | labels, units | 6.1:1 |
| `signal` | `#FFB000` | anything live: traces, lit digits, active key | 11.5:1 |
| `fail` | `#FF453A` | wrong answer, wrong passcode | 6.0:1 |
| LEDs | Spark `#FFB000`, Wider `#B79CFF`, Signal `#5EE6FF`, Founder `#FF8A4C`, Level Up `#4ADE80` | 6px status dots only | n/a |

The signal colour is amber phosphor, not green: it keeps a link to the old Spark yellow and avoids the green-on-black "terminal" cliché.

**Signature moment:** the lesson card is a device face. The formula sits on the screen, and each variable that has a fader is tinted amber; moving the `C` fader lights `C` in the formula while the trace and the segment readout update together.

**How the three required screens look:**

- **Today:** as sketched above.
- **Lesson card:** top 55% is a black glass screen with a graticule; below it a control deck. Progress is a row of numbered segments `01 02 03 …`. Hook cards put the sentence on the screen in condensed type. Quiz options are keys with A/B/C legends; a right answer lights the key's LED and the readout prints `PASS`, a wrong one flashes `FAIL` once.
- **Passcode pad:** square-ish keys with mono numerals and letter legends; six LEDs instead of dots; wrong code flashes them red twice and shakes the row 6px.

**Psychology (advisory, from the ux-psychology skill, dashboard type):**

- **Satisficing:** one module is clearly the main one. The scope screen takes about half the panel and holds the only amber key.
- **Spatial memory:** channel positions never move from day to day.
- **Zeigarnik effect:** the numbered card segments and `012/395 LIT` show unfinished progress without nagging copy.
- **Recognition over recall:** every readout has its label printed next to it.

**Borrowed from research:** Teenage Engineering (segment readouts, label stacks), Nothing (dot grid, machine labels, single accent), Linear (hairline drawing), Raycast (key-cap chips), Duolingo (press depth).

**Deliberately avoiding:** navy and corner glows; identical glowing tiles; emoji icons; circuit-board traces and neon cyberpunk; green terminal text; gradient text; Inter or Space Grotesk as the display face; the formula in a grey box under a paragraph.

**Anti-generic audit of this brief:** uppercase letter-spaced labels are on the list of tells. They are kept here on purpose because they are the instrument-panel idiom the whole direction rests on (Teenage Engineering and Nothing both use them), and they are functional labels, not decorative eyebrows. No other tell is kept.

**Risk to manage:** turning cold or retro. Lesson sentences stay in IBM Plex Sans at a comfortable size, the segment font is for numbers only, and amber stays warm.
