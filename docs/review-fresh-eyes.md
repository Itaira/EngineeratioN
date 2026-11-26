# Fresh-eyes critique of the Keynote build, and what to do about it

Phase 8 of the redesign, 2026-11-26. A reviewer who saw only the screenshots and the [direction brief](directions/b.md) was asked what looks generic, what is specific, whether it is impressive, and where it stops looking like one designer's work. This file records the findings and the decision on each. Back to [main](main.md).

## What the critic said holds up

- Today's first screen (the square wave built from glowing harmonics) stands next to the Apple and Raycast references. It is the best thing in the app.
- The formula with one term lit and a leader line to its caption.
- The live widgets, the Hebrew course names on the Map, the antenna and spark-gap objects.

## The overall verdict

Past the first screen it "drops to a tidy dark text app". He would remember the glowing wave and perhaps the lit-topics count. The fixes below are aimed at that gap.

## Changes to make

Ranked by the critic; the decision is the controller's.

1. **Fix the collisions.**
   - Widget card: the sharp yellow focus rectangle cuts through the "Harmonics" label and the base of the large value. Replace it with a soft round glow on the slider thumb (still a clearly visible focus indicator), and lift the value clear of the rail.
   - Lesson cards: the yellow progress playhead cuts through the word "Next". Draw progress as a thin rail above the pill, not through its label.
   - Quests: the "done" toast covers text and a button. Dock it 16px above the tab bar, inside the safe area.
   - Desktop Today: the Level Up text runs under the floating tab pill. Give the page enough bottom padding that the last chapter clears the pill.
2. **One plot renderer.** The lesson plot is a jagged polyline while Today's hero is a smooth multi-layer filament. Draw lesson plots as the same filament: a smooth curve through the stored points (a spline in the view; the stored data does not change) with the same glow layers. In widgets, lighten the boxed chart: no frame, minimal tick labels, the same trace style. Axis values that carry information (dB, Hz, units) stay.
3. **Less text on screen at once.**
   - Quiz explanation: set it as a two-tone pair (the first sentence white, the rest grey) at a comfortable size. Do not hide it behind an expander: it is the teaching.
   - Quests: collapsed by default to the title and a one-line summary ("4 steps · CV line"); steps open on tap.
   - Founder: the scenario in two tones, then the question large.
4. **One left margin.** 32px everywhere at phone size (lessons currently use 80px). Give the lesson header the same left-aligned eyebrow the other screens use, in place of the centred two-line header.
5. **Hue discipline.** Purple belongs to Wider World only. Settings sliders and the Map tab's glow become neutral or Spark gold; the active tab uses one hue on every tab. On the Map, either explain the purple stars in the legend or stop using purple there.
6. **A lit object for Quests and Ideas,** from electrical engineering, in place of the outline lightbulb and the object-less Quests header. Shrink the utility screens' titles (Settings to about 34px) and drop the one-word-and-full-stop headline habit ("Five stories.", "Two ideas.", "Settings.") everywhere except Today and the not-found screen, where it earns its place.
7. **Map.**
   - Every course's constellation is currently the same two-row snake of dots. Give each course its own shape, generated deterministically from the course id so it never changes between visits. Do not invent prerequisite links; the shape is decorative.
   - Unlit stars are near-invisible: make them about 3px in a mid grey (`#6E6E73` or lighter if contrast needs it).
   - Show "14", not "014".
8. **Today's stats.** A zero is shown as a dim "00" that looks disabled. Show real zeros in white like the other figures, with consistent noun labels ("day streak", "topics lit", "min today"); the invitation to start belongs in one quiet line, not inside a stat label. End the first viewport cleanly at the Start pill so no chapter title is cut off under the tab bar.

Also from the critique:

- **Idea card:** three progress indicators at once (card `02/08`, "3 of 5" with dots, and ticks on the pill). Keep the card count and the step dots; remove the third.
- **Idea card formula:** "f(t) =" wraps onto its own line and the fraction crowds the left edge. Fit the formula to the width with even side margins.
- **Small or faint text:** plot tick labels and axis labels, the quiz option letters, and unlit map stars. Bring each to a readable size and contrast.
- **Go-deeper card:** "Keep pulling the thread." over link rows and two stacked full-width pills reads as stock. Make the links the content (large, two-tone, an arrow), and keep one primary action.
- **Full-page captures showing the tab bar mid-page:** check whether this is only a screenshot artifact of a fixed element. If the tab bar can really sit over content mid-page, fix it.

## Not changed, and why

- **The passcode pad looks like the iPhone lock screen.** That is what Itai asked for ("make is like an iphone lockscreen passcode press"). It stays.
- **Constellations from a real prerequisite graph.** The app has no prerequisite data and must not invent it. Unique decorative shapes instead (item 7).
- **A "Why?" expander on the quiz.** Rejected: hiding the explanation trades learning for tidiness (item 3).
