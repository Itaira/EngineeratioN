# Direction C — Playable Lab

Back to [main](../main.md). Brief: [brief.md](../brief.md). Research: [inspiration.md](../research/inspiration.md).

**Style name:** Playable Lab

**Target feeling:** tactile, playful, rewarding

**Why:** Itai wants to be "hype[d] to study" and wants it "not boring". The learning references that make studying feel like a treat (Brilliant, Duolingo, Family's keypad, Opal's collectibles) do it by letting you grab things and by paying you back when you finish. "Gadget/tech" is read here as the pleasure of pressing real keys and collecting real parts. "Premium" and "a black background" keep it adult: black dominates, colour sits only on what can be touched, and there is no mascot.

**Hero layout (Today):** a bento of live tiles under a parts shelf.

```
┌──────────────────────────────┐
│ Thursday            ⚙        │
│ ▢▢▢▢▢▢▣  7-day shelf        │  parts shelf: one component per day,
│ R  C  L  D  Q  ⏚  ·         │  today's socket empty and pulsing
│ ┌──────────────┐┌──────────┐ │
│ │ SPARK        ││ WIDER    │ │
│ │ ~looping     ││ History  │ │  every tile plays a tiny loop
│ │  sines add~  ││ rotating │ │  of its own content
│ │ Every wave   │├──────────┤ │
│ │ is a stack   ││ SIGNAL   │ │
│ │ of *sines*   ││ ● ● ● ● ●│ │
│ │ [ ▶ Play ]   │├────┬─────┤ │
│ └──────────────┘│FOUN│LEVEL│ │
│                 │ ▍  │ ◔   │ │
│                 └────┴─────┘ │
│  Today   Map   Quests  Ideas │
└──────────────────────────────┘
```

**Motion level:** 3 (Expressive) · **Libraries:** `motion` (drag, springs, `layout`), CSS keyframes, SVG. No new animation library.

**Motion plan:**

1. **Live tiles.** Each Today tile loops a small animation of its content: sines summing to a square in Spark, the subject word rotating in Wider World, five dots ticking in Signal, a typing caret in Founder, a ring filling in Level Up. Loops pause off-screen. From Family.
2. **Deck physics.** The lesson is a physical deck: the next two cards peek out rotated ±2°, and a swipe throws the top card off with its velocity and a little spin, or springs it back. From Brilliant's fanned cards.
3. **Keycap press.** Keys and primary buttons sink 4px into a darker lip and rebound with a spring. From Duolingo.
4. **Linked highlight.** Tapping a term in a formula highlights the part of the picture it controls, and the reverse.
5. **Reward drop.** A correct quiz answer bursts a few particles; finishing the lesson spins today's component into the empty shelf socket while "+1 topic lit" rolls. From Opal's gems.
6. **Key cascade.** After a correct passcode the keys drop away in a short stagger and Today's tiles rise in.

**Reduced-motion fallback:** tiles show a still frame of their loop; cards cross-fade with no throw; keys change shade instead of sinking; the highlight still switches, instantly; the component appears in its socket with no spin or particles; the passcode success is a cross-fade.

**Concept line:** A lab bench of toys on a black mat: everything on it can be pressed, dragged or collected, and every finished lesson leaves a part behind.

**Levers:**

- **Motion:** bouncy and quick. Springs about stiffness 420, damping 24 with visible overshoot; 200–350ms; celebration capped at 900ms.
- **Density:** medium. Tiles of varied sizes with clear gaps of black.
- **Shape:** chunky. 20–28px radii, a 4px darker lip under anything pressable, slight rotations on stacked things.
- **Color:** solid saturated section colours used as material on touchable objects; large areas stay black.
- **Type:** an expressive heavy grotesk with one italic serif word per title; mono on handles.
- **Rhythm:** asymmetric bento, stacked layers, things sitting on things.
- **Imagery:** drawn electronic components (resistor, capacitor, inductor, diode, transistor, ground, op-amp) as the collectibles, and small diagrams inside cards.
- **Voice:** direct and warm, verbs on buttons ("Play", "Check it", "Next card"). No exclamation marks.

**Type pairing (OFL, self-hosted, licences recorded):**

- **Bricolage Grotesque** (Google Fonts, variable): 700–800 at slightly condensed widths for headlines.
- **Instrument Serif** italic (Google Fonts): the single emphasised word in a title, such as "Every wave is a stack of *sines*".
- **Inter** (Google Fonts): body text only.
- **JetBrains Mono** (Google Fonts): numbers on handles and chips.

**Palette (ink on a coloured face is always black; contrast figures are black on the colour, and the colour on `#000`):**

| Token | Hex | Use | Black on it | On `#000` |
|---|---|---|---|---|
| `page` | `#000000` | background | — | — |
| `mat` | `#111111` | tile base, sockets | — | — |
| `ink` | `#FAFAFA` | text on black | — | 20.1:1 |
| `mute` | `#8E8E93` | secondary text | — | 6.5:1 |
| Spark | `#FFD400` face, `#B39500` lip | Spark tile, primary keys | 14.6:1 | 14.6:1 |
| Wider | `#A78BFA` face, `#6D4FD1` lip | Wider World | 7.6:1 | 7.6:1 |
| Signal | `#22D3EE` face, `#0E94A8` lip | Signal | 11.6:1 | 11.6:1 |
| Founder | `#FF7A45` face, `#B84E22` lip | Founder | 8.0:1 | 8.0:1 |
| Level Up | `#34D399` face, `#1F8F66` lip | Level Up | 10.9:1 | 10.9:1 |

**Signature moment:** the handle is on the curve. Instead of a slider under a plot, the plot itself carries a round handle (dragging the cutoff point along the frequency axis of the RC filter, or the harmonic count along the wave), with the value in a mono chip riding the handle.

**How the three required screens look:**

- **Today:** as sketched above.
- **Lesson card:** the top card of a visible deck. An Idea card has its title with one italic word, one sentence, and the formula sitting inside a small picture with the linked highlight. Quiz options are keycaps; a right answer bursts particles, a wrong one wobbles and greys. The completion screen spins in the earned component.
- **Passcode pad:** chunky keycaps with a coloured top face on a darker lip and mono numerals. The six dots are sockets that each pop in a small component as digits are entered; a wrong code ejects them and wobbles the row.

**Psychology (advisory, dashboard and onboarding types):**

- **Zeigarnik effect:** the empty, pulsing socket on the shelf is an unfinished task he can see at a glance.
- **Chunking:** five tiles, each one thing; the tallest is the one to do first.
- **Satisficing:** only the Spark tile has a filled Play key.
- **Commitment and consistency:** the shelf shows the days already earned, which makes today's part worth collecting. A missed day leaves a gap but removes nothing, in line with the product's forgiving streak; there is no loss framing or guilt copy.

**Borrowed from research:** Brilliant (one prompt, one visual, one handle; maths inside the picture; fanned cards), Duolingo (press depth, celebration), Family (live bento tiles, morphing controls, keypad on black), Opal (collectibles lit on black), Imprint (one picture per idea, rotating subject word).

**Deliberately avoiding:** navy and glows; mascots, exclamation marks and confetti storms; emoji; pastel "kids' app" colours; uniform card grids; the formula in a grey box.

**Anti-generic audit of this brief:** one tell is kept with a reason. Rounded cards are the list's "everything rounded with a soft shadow"; here the roundness is the keycap material and comes with a hard lip, not a soft shadow, and tile sizes are deliberately uneven. Inter is used for body text only, never as the display face. No other tell is kept.

**Risk to manage:** tipping into a children's app. Black stays dominant, typography stays grown-up, particles are few and brief, and rewards are engineering parts rather than stars or gems.
