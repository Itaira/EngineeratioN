# Direction B — Keynote

Back to [main](../main.md). Brief: [brief.md](../brief.md). Research: [inspiration.md](../research/inspiration.md).

**Style name:** Keynote

**Target feeling:** cinematic, confident, desirable

**Why:** Itai's words are "premium, modern, Gadget/tech" and "hype me to study electrical engineering". Nothing hypes a piece of technology like a product launch, and the research's strongest motion references (Apple, Opal, Nothing) all reveal one object from darkness with one claim beside it. Here the product being launched each morning is the day's concept. "Not boring text heavy" is met by one idea per screen and by text that arrives in pieces. "A black background" is the stage.

**Hero layout (Today):** a short vertical launch, two thumb-scrolls long, with every action available in the first screen.

```
┌──────────────────────────────┐
│ THURSDAY · SPARK             │  13px grey eyebrow
│ HARMONIC ANALYSIS         ⚙  │
│                              │
│      ╭─ glowing wave ─╮      │  today's concept as an object of light
│   ~~~╯   on pure black ╰~~~  │
│                              │
│ Every wave                   │  56–64px, tight, bottom-left
│ is a stack                   │
│ of sines.                    │
│                              │
│   ( Start · 4 min )          │  sticky pill
├──────────────────────────────┤
│  07          12        4     │  rolling stats, small labels
│  day streak  lit       min   │
├──────────────────────────────┤
│ Wider World ·  glow + object │  four short chapters,
│ Signal      ·  glow + object │  each lit from darkness
│ Founder     ·  glow + object │
│ Level Up    ·  glow + object │
│  Today   Map   Quests  Ideas │
└──────────────────────────────┘
```

**Motion level:** 3 (Expressive) · **Libraries:** `motion` (`useScroll`, `whileInView`, `layoutId`), CSS, SVG with blur layers. No new animation library, no WebGL.

**Motion plan:**

1. **Lit from darkness.** The Spark object and each chapter's object start as a dim silhouette and brighten as they enter (two stacked SVG layers cross-fading, 500–700ms expo-out; chapters tied to scroll position). From Apple and Nothing.
2. **Word-by-word lighting.** Hook sentences and the Today headline light up word by word from 35% grey to white over about 500ms. From Opal.
3. **Rolling stats.** The three numbers roll into place when the stats row enters. From Opal and Family.
4. **Shared element.** Tapping Start grows the Spark object from Today into the lesson's first card (`layoutId`).
5. **Pill morph.** The sticky "Start · 4 min" pill becomes the lesson's progress bar, then "Next", then "Done". From Family.
6. **Glow flood.** After a correct passcode the glow behind the dots scales outward and Today rises in from below.

**Reduced-motion fallback:** objects are shown fully lit; text appears at full brightness; numbers show their final value; the Spark object cross-fades instead of travelling; the pill changes label without morphing; the passcode success is a plain cross-fade.

**Concept line:** Every morning is a launch event for one idea: a single lit object on a black stage, one sentence, one button.

**Levers:**

- **Motion:** cinematic reveals (400–700ms, expo-out) but taps answer in under 100ms.
- **Density:** very low. One idea per viewport, most of the screen is darkness.
- **Shape:** borderless. No card edges; separation by darkness and light. Pills are fully round.
- **Color:** light is the only colour. Each section has a hue that appears as a soft glow pool behind its object, never as a ring or fill.
- **Type:** one family at extremes: very large and tight against very small and grey.
- **Rhythm:** full-bleed vertical sections of different heights; type anchored bottom-left.
- **Imagery:** line-drawn, self-luminous objects specific to EE (a wave filament, a globe of field lines, a radio arc, a spark gap, a ring), plus a fine static grain.
- **Voice:** short declarative statements with a full stop, as on a launch slide.

**Type pairing (OFL, self-hosted, licences recorded):**

- **Geist** (Vercel, OFL): 700–800 for display at 56–72px with −3% tracking; 400 for body.
- **Geist Mono** (OFL): small numerals and units.

Geist is the one case here of a well-known face. It is kept because the direction's contrast comes from size, not from a characterful face, and a neutral grotesk at extreme scale is what the Apple, Linear and Raycast references do. The two-tone sentence (key phrase white, the rest grey) carries the emphasis instead of a second face.

**Palette (contrast against `#000`):**

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `page` | `#000000` | background | — |
| `ink` | `#F5F5F7` | statements, key phrases | 19.3:1 |
| `mute` | `#86868B` | eyebrows, the quiet half of two-tone sentences | 5.8:1 |
| `dim` | `#3A3A3C` | unlit silhouettes, inactive rails | decorative |
| Spark light | `#FFD60A` | glow and trace | 14.6:1 |
| Wider light | `#B79CFF` | glow | 9.0:1 |
| Signal light | `#5EE6FF` | glow | 14.0:1 |
| Founder light | `#FF8A4C` | glow | 9.1:1 |
| Level Up light | `#4ADE80` | glow | 11.9:1 |

A static grain image at 3% opacity sits over the page so large black areas look filmic rather than flat.

**Signature moment:** the formula as a hero object. An Idea card first shows only the formula, large and centred. Each tap dims the rest and lights one term, with a short grey caption on a hairline leader ("4/π: the height of the first harmonic", then "2k+1: odd harmonics only"). The explanation arrives term by term instead of as a paragraph.

**How the three required screens look:**

- **Today:** as sketched above.
- **Lesson card:** full-bleed black with no card edges. Plots are light traces with two or three tick labels and one bright labelled dot at the key point. A slider is one luminous rail along the bottom with the value above it at display size. Quiz options are borderless lines: the chosen one brightens, the others fall to 30%, and the verdict replaces the question over a flare of light.
- **Passcode pad:** the closest of the three to the iPhone lock screen he asked for: frosted circular keys, thin numerals with letter legends, six dots over a slowly breathing glow.

**Psychology (advisory, homepage type):**

- **First impressions:** the first screen says what today is about in one sentence and shows one object.
- **Anchoring:** the first number he sees is his streak, set large.
- **Information scent:** the Start pill is always on screen and says how long it takes.
- **Aesthetic-usability:** the polish is the point; a beautiful first screen makes the lesson feel easy to start.

**Borrowed from research:** Apple (lit-from-darkness reveals, one claim per screen, big number with small label, sticky pill), Opal (word-by-word lighting, glow pools, counter), Raycast (colour as emitted light, grain), Linear (two-tone sentences), Family (state-morphing control).

**Deliberately avoiding:** navy; coloured rings and tiles; emoji; gradient text; glass cards; an "Apple clone" made of generic product shots. The objects are from electrical engineering, and nothing is centred over a gradient blob.

**Anti-generic audit of this brief:** two tells are present and kept with reasons. The small grey eyebrow above the headline is kept on the first screen only, because it carries real information (day, section, course) and 9 of 10 references pair a short headline with one supporting line. Glow pools are kept because here they are the lighting of an object, as in Opal and Apple, not blobs behind a centred headline; they never appear without an object. No third tell is kept.

**Risk to manage:** scroll length and sameness. Today stays within two thumb-scrolls, the four chapters are short and tappable anywhere, and each has its own object and hue.
