# Inspiration research: ten reference products

Phase 2 of the redesign, 2026-11-26. Back to the [brief](../brief.md) and [main](../main.md). Method: `research-protocol.md` and `motion-and-3d.md` from the building-client-websites skill, adapted for an app as the brief describes.

The client's words that every choice below answers to: **"premium, modern, Gadget/tech"**, **"black background, don't like the deep dark navy one"**, **"hype me to study electrical engineering"**, **not "boring" or "text heavy"**. Motion: **Expressive, level 3**, fast on a phone.

## Starting point

Seen in the current screenshots (`scratchpad/screens/1-today.jpg` … `7-passcode-pad.jpg`): navy `#0B0F1A` page with faint yellow and violet corner glows; rounded tiles, each with its section's coloured radial glow and coloured ring; emoji in rounded square badges (lightning bolt, globe, satellite dish, rocket, hammer and wrench); Space Grotesk headings, Inter body; a yellow pill "Next" button; KaTeX formula in a dark inset box under a paragraph; widget plots in yellow on a grid with two yellow sliders under them; the map as a 395-dot grid in a glowing violet card; the passcode pad is a faithful iOS grey-circle keypad. Every screen uses the same look: tile, glow, emoji, kicker, title. Each part is competent, but together they look like a template, and the navy is what he rejected.

## How each product was studied

All ten were opened in Chrome with the claude-in-chrome tools (desktop viewport about 1008 to 1148 px wide). For each I took screenshots of the top of the page and ran a console check for the motion stack: `window.gsap`, `ScrollTrigger`, Lenis, `THREE`, `<canvas>`, `<video>`, Lottie, Rive, Framer, Next.js, CSS `animation-timeline` rules, and computed font families. The five most relevant (Apple, Nothing, Opal, Teenage Engineering, Brilliant) were scrolled through with frames captured at each step. The browser tool could not resize its window (the viewport stayed at desktop width), so I made the narrow captures with headless Chrome at 390 × 844 with an iPhone user agent. Those headless shots crop a little of the right edge, because the page laid out slightly wider than 390. Nothing's mobile capture was blocked by its cookie wall. I logged in to nothing, downloaded nothing, submitted no forms, declined non-essential cookies where asked and closed one discount popup on Opal.

- **App UI vs marketing:** none of these apps was used. Everything said about Brilliant's, Duolingo's, Family's, Opal's and Imprint's app UI is **inferred from marketing screenshots, illustrations and looping videos on their sites** and is marked *(inferred)*.
- **Dropped:** rabbit.tech was checked and dropped. It is now a light grey page with an orange bar, a video hero and a cookie banner, so it is neither black nor a motion reference. Opal replaced it.

Screenshots are in [`shots/`](shots/) (19 files).

---

## Per-site notes

### 1. Apple, iPhone 18 Pro page — https://www.apple.com/iphone-18-pro/
*Global leader. Studied in the browser and scrolled; mobile via headless.*

Shots: [hero](shots/01-apple-hero.jpg), [stats + product](shots/02-apple-stats.jpg), [mobile hero](shots/03-apple-mobile.jpg)

- **Feeling in 3 words:** cinematic, confident, expensive.
- **Typography:** SF Pro (Display for headlines, Text for body; computed family "SF Pro Text"). Headlines are huge, semibold and tightly set ("Pro further.", "Most wanted.", "Our finest unibody of work."), each with a small grey eyebrow above ("The ultimate upgrade", "Design"). Very strong scale contrast: an eyebrow around 17px against a headline around 80px.
- **Color:** body background `rgb(0,0,0)`. Bands alternate between pure black and a near-black grey (about #1d1d1f). Text is white and greys. The only chromatic colour is the product's own finish (a burgundy aluminium) plus a blue "Buy" button.
- **Imagery:** product renders and video only (14 `<video>` elements, `hls.js`). No people in the top sections.
- **Layout & grid:** one idea per screen. Long dark pauses between claims. A three-column stats row: "Up to / 22 more hours / video playback…", "Up to / 50% faster / 6-core CPU", "Up to / 2.1x faster / 7-core GPU", with a big number, a small label above and a smaller grey label below.
- **Navigation & conversion path:** global nav, then a floating rounded pill "iPhone 18 Pro · Explore · Buy" that appears after the hero. Buy is always one tap away.
- **Hero layout:** full-bleed video. The first frame is an extreme close-up of a camera lens. About three seconds later the frame shows the phone lying across giant chrome "PRO" letters. The headline sits bottom-left, with a price pill and Buy button bottom-right. On mobile the composition is rebuilt rather than shrunk: the headline moves to the top and "PRO" stacks vertically with the phone standing upright through the letters.
- **Motion:**
  - Level: 3 to 4.
  - Scroll: headlines fade from near-black to white as they enter ("Most wanted." was caught mid-fade). The product moves from small, dim and distant to large and lit as you scroll. A "Get the highlights" gallery autoplays with progress dots and a pause button.
  - Moving parts: the sticky pill nav and the autoplaying gallery.
  - Transitions & loaders: the hero video starts without a loader.
  - 3D/WebGL: one `<canvas>`. The product motion looks like pre-rendered video or image sequences, not live 3D *(inferred from the asset types)*.
  - Tempo & easing: slow, long ease-outs, cinematic.
  - Detected tech: Apple's own `ac-*` and `*.built.js` bundles, `hls.js`, CSS `animation-timeline` rules present. No GSAP, Lenis or Three.js.
- **Signature moment:** hardware emerging from darkness, lit like a jewel, then one enormous sentence.
- **Steal:** one claim per screen; numbers as the proof, set huge with tiny labels; light shapes objects on black, rather than coloured boxes.
- **Avoid:** heavy video (performance on a phone), marketing length, the blue commerce button.

### 2. Nothing — https://nothing.tech/
*Global leader. Studied in the browser and scrolled; mobile blocked by the cookie wall.*

Shots: [hero](shots/04-nothing-hero.jpg), [headphone reveal](shots/05-nothing-reveal.jpg)

- **Feeling in 3 words:** transparent, engineered, quirky.
- **Typography:** three voices. **NType82** (a sharp serif) for headlines ("The tech you want. The prices you've waited for."); **Ndot** (dot-matrix) for the logo and product labels ("HEADPHONE (1) PRO", "BLACK FRIDAY"); **Lattera Mono** for nav and button labels in small caps ("SHOP NOW >"). Geist and Geist Mono are also loaded.
- **Color:** the page body is light grey (`#f4f4f4`). The hero and feature bands are black with a faint dot grid. Hardware is white, grey and transparent, with a single red square on the product and a yellow promo bar. Mixed light and dark, not all black.
- **Imagery:** studio renders of transparent and metal hardware, often cropped and partly in shadow.
- **Layout & grid:** a centred floating nav card under the yellow bar; a hero carousel with neighbouring products cropped at the edges; small sharp square buttons; a dot grid behind everything.
- **Navigation & conversion path:** AUDIO / PHONES / WATCHES / CMF / COMMUNITY, cart and account icons; one "SHOP NOW" or "DISCOVER" per band.
- **Hero layout:** full-bleed product carousel, headline bottom-left.
- **Motion:**
  - Level: 3.
  - Scroll: Lenis smooth scroll. The headphone band starts as a dark silhouette and becomes fully lit as it scrolls into place (two frames show it). CSS scroll-timeline rules present.
  - Moving parts: hero carousel.
  - Transitions & loaders: cookie wall, then a region chooser before content.
  - 3D/WebGL: none detected (no canvas).
  - Tempo & easing: smooth and medium.
  - Detected tech: Lenis, Shopify storefront scripts, CSS `animation-timeline`.
- **Signature moment:** the dot-matrix label above a lit product on a dot grid. It reads as an instrument.
- **Steal:** a "machine voice" typeface (dot or segment) for labels and numbers next to a human headline face; reveal objects from darkness; a dot grid as a quiet technical texture.
- **Avoid:** Ndot itself (proprietary, and recognisably Nothing's); the light grey sections.

### 3. Linear — https://linear.app/
*Global leader. Studied in the browser, top plus two scroll frames.*

Shot: [hero](shots/06-linear-hero.jpg)

- **Feeling in 3 words:** precise, calm, fast.
- **Typography:** Inter Variable at an unusual weight of 510, 56px headline, tight. **Berkeley Mono** for small uppercase labels ("POWERING THE COMPANIES BUILDING THE FUTURE"). Body copy uses a two-tone trick: the first sentence is white and the rest of the paragraph grey.
- **Color:** background `rgb(8,9,10)`, near-black. White, three greys, and tiny status colours (a yellow in-progress dot, red and blue labels).
- **Imagery:** the product's own UI as the hero image; thin-line isometric wireframe drawings (stacked plates, cubes, bar fins) on feature cards.
- **Layout & grid:** generous, left-aligned; three equal feature cards with hairline borders; a logo wall.
- **Navigation & conversion path:** Product / Resources / Customers / Pricing / Contact, Log in, white "Sign up" pill.
- **Hero layout:** headline top-left, app window below in slight shadow with a light-catching bottom edge.
- **Motion:**
  - Level: 2.
  - Scroll: section reveals.
  - Moving parts: a live demo where a Slack-style thread composer types "@Linear create issues and assign to me" with a blinking caret, and a kanban board fades in behind it.
  - 3D/WebGL: none.
  - Tempo & easing: quick and subtle.
  - Detected tech: Next.js, CSS `animation-timeline`. No GSAP or Lenis.
- **Signature moment:** the restraint. Everything is grey on black except what matters.
- **Steal:** the two-tone sentence (white claim, grey support) as a way to cut reading load; mono micro-labels; hairline wireframe illustration instead of emoji.
- **Avoid:** enterprise density and calm. On its own this is too quiet to "hype".

### 4. Raycast — https://www.raycast.com/
*Global leader. Studied in the browser, top plus one scroll frame.*

Shot: [hero](shots/07-raycast-hero.jpg)

- **Feeling in 3 words:** energetic, keyboard-sharp, glowing.
- **Typography:** Inter 600, 64px, centred. **Geist Mono** and **JetBrains Mono** for small technical lines ("macOS Tahoe and Apple Silicon required"). SF Pro inside the product mock.
- **Color:** background `rgb(7,8,10)`. One saturated red used as *light* (grainy diagonal glowing bars), white, greys.
- **Imagery:** an abstract canvas light effect, then a full macOS desktop mock.
- **Layout & grid:** centred hero; a glass nav bar with an outlined edge; then a desktop-sized product demo.
- **Navigation & conversion path:** Store / Pro / AI / iOS / Windows / Teams / Enterprise / Blog / Pricing; "Download for Mac" white button with a soft glow; a red-outlined "Introducing Raycast MCP" pill.
- **Hero layout:** centred oversized type over a generative light field.
- **Motion:**
  - Level: 3.
  - Scroll: the hero light bars are drawn in after load (the first capture shows plain black, the second the full red bars). "Take shortcuts, not detours." sits over a horizon glow with a starfield.
  - Moving parts: an interactive product demo. A dock of feature icons with a tooltip switches the Raycast window between features (Clipboard History shown, with keyboard-hint chips "⌘ K").
  - 3D/WebGL: one `<canvas>` for the light bars.
  - Tempo & easing: snappy.
  - Detected tech: Next.js, canvas. No GSAP, Lenis or Three globals.
- **Signature moment:** the grainy red light streaks behind the headline.
- **Steal:** colour as emitted light (glow and grain) rather than filled tiles; keyboard-chip vocabulary (small bordered key caps) for hints; the demo itself as the hero.
- **Avoid:** a live canvas behind everything on a phone (battery and performance). A static grain texture gets most of the effect.

### 5. Brilliant — https://brilliant.org/
*Learning product. Studied in the browser and scrolled; mobile via headless.*

Shots: [hero with lesson-card fan](shots/08-brilliant-hero.jpg), [mobile](shots/09-brilliant-mobile.jpg)

- **Feeling in 3 words:** clever, warm, hands-on.
- **Typography:** **CoFo Robert** serif headline at 54px, weight 500, with words set in italic for emphasis ("*math* and *coding*"); **CoFo Brilliant** sans for body.
- **Color:** light. White and warm grey bands, a bright green primary button, a blue interaction dot, and pastel feature panels. Not black.
- **Imagery:** lesson cards as the hero image; a green blob mascot ("Koji"); app screens with progress charts ("Overall accuracy 94.5%" and a bar chart of problems solved).
- **Layout & grid:** centred hero, then alternating text and app-screen rows, with a Math / Coding segmented toggle.
- **Navigation & conversion path:** a floating pill nav (Sign in, black "Get started"); green "I'm a learner" and white "I'm a parent or teacher" buttons. Both have a darker bottom lip, so they look pressable.
- **Hero layout:** a **fan of seven tilted lesson cards** in perspective, rising to the right. Each card holds **one prompt line, one visual and one blue drag handle**: an area model of (x+2)(x+1); a scatter plot next to a beaker of marbles; a grid robot with code; sin(θ) = cos(θ) drawn as a wave beside a unit circle with a draggable point; a triangle with angles. On mobile the fan sits above the headline.
- **Motion:**
  - Level: 2.
  - Scroll: feature text fades from grey to black as it enters (caught mid-fade).
  - Moving parts: the mascot animates; one `<canvas>` and one `<video>` are on the page.
  - 3D/WebGL: none detected.
  - Tempo & easing: gentle.
  - Detected tech: Next.js, CSS `animation-timeline`. No Rive or Lottie script found, so what drives the mascot is unknown.
- **App UI** *(inferred from the hero cards and feature screenshots)*: one question per screen, maths embedded in the picture, manipulation by dragging a handle directly on the diagram.
- **Signature moment:** the lesson-card fan. Each card is a toy, not a page.
- **Steal:** **one prompt + one visual + one handle** per card; maths drawn as part of the picture; a single consistent "touch me" affordance (the blue dot) across every interactive.
- **Avoid:** the paper-light palette, the mascot, the kid-friendly tone.

### 6. Duolingo — https://www.duolingo.com/
*Learning product. Studied in the browser, top plus three scroll frames.*

Shot: [hero](shots/10-duolingo-hero.jpg)

- **Feeling in 3 words:** loud, playful, habit-forming.
- **Typography:** **duolingo-sans** (their custom rounded bold, "feather"), with big lowercase green headings ("free. fun. effective.", "stay motivated").
- **Color:** white and pale blue bands, signature bright green, a multicolour illustration palette.
- **Imagery:** flat cartoon characters and the owl mascot; isometric phones and tiles with coins.
- **Layout & grid:** one centred column, a course-flag strip (English / Chess / Math / Spanish…) with arrows, alternating headline and illustration.
- **Navigation & conversion path:** "GET STARTED" (chunky green with a darker bottom lip) and "I ALREADY HAVE AN ACCOUNT".
- **Hero layout:** a centred illustration cluster above the headline.
- **Motion:**
  - Level: 2.
  - Scroll: illustrations play small loops (dots in the "backed by science" scene moved between frames).
  - 3D/WebGL: none. No Rive or Lottie found in scripts or loaded resources.
  - Tempo & easing: bouncy.
  - Detected tech: none of the checked libraries.
- **App UI** *(inferred from the illustration of a lesson screen: a progress bar on top and a 2 × 2 picture choice; streaks, XP and the lesson path are well-known product conventions, not observed in this session)*.
- **Signature moment:** the button that visibly sinks into its lip when pressed.
- **Steal:** tactile press depth on the primary action; a lesson-top progress bar; making completion a celebration; the streak as the daily reason to return.
- **Avoid:** cartoons, white, childish copy, a guilt-tripping mascot.

### 7. Imprint — https://www.imprintapp.com/
*Learning product. Studied in the browser, top plus one scroll frame.*

Shot: [hero](shots/11-imprint-hero.jpg)

- **Feeling in 3 words:** literate, illustrated, calm.
- **Typography:** **boogyBrut** serif display, large; **Theinhardt** sans body.
- **Color:** off-white (`#fafafa`) and deep green bands. The rotating topic word changes colour per topic (green "Leadership", violet "Astrophysics", teal "Economics" across three loads).
- **Imagery:** rich engraved-line plus flat-colour illustrations (a butterfly in a magnifier); phone mocks showing a diagram inside the reading flow; a Venn diagram tile on black.
- **Layout & grid:** left-aligned hero; full-width illustrated green band; a strip of topic covers.
- **Navigation & conversion path:** "Get Started" (green pill), "Get Imprint" in the sticky header.
- **Hero layout:** an oversized serif headline with a **rotating topic word** ("See ___ in a whole new way.").
- **Motion:**
  - Level: 2.
  - Moving parts: the rotating word; illustrations on scroll.
  - 3D/WebGL: none.
  - Detected tech: no GSAP, Lenis, Rive or Lottie.
- **App UI** *(inferred from phone mocks)*: short text with one illustration per idea, and saved key ideas for review.
- **Signature moment:** the headline whose subject keeps changing, each with its own colour.
- **Steal:** one picture per idea is the rule, not a decoration; a rotating subject word (here it could be the day's course name).
- **Avoid:** the book-summary register and the light page.

### 8. Family — https://family.co/
*Design-forward challenger, motion on mobile. Studied in the browser, three frames.*

Shots: [bento of live micro-interactions](shots/12-family-tiles.jpg), [app screens](shots/13-family-phones.jpg)

- **Feeling in 3 words:** fluid, friendly, polished.
- **Typography:** a custom **Family** face for headlines (68px), **LFE Sans** and Inter for UI.
- **Color:** a light page; the app screens shown are black with white type and small coloured action icons (blue, grey, green, pink).
- **Imagery:** glossy 3D stickers (stars, coins, a cat) scattered around the hero; nine product `<video>` loops.
- **Layout & grid:** a **bento of feature tiles, each playing a tiny state-change story**, then a row of three phones (Send, Receive, Swap).
- **Navigation & conversion path:** Developers / Resources / X, Log In, black "Get Started"; hero buttons "Download on iOS" and "Watch the Video".
- **Hero layout:** centred headline with an asymmetric sticker cloud.
- **Motion:**
  - Level: 3 (at micro scale).
  - Moving parts, all seen across frames: a **"Back Up Now" pill morphs into "Backing Up" with a spinner and a pulsing ring**; a status stepper fills Submitted → Pending → Completed; **"Normal ~58 secs" swaps to "Fast ~30 secs" with the digits rolling**; a row of avatar badges slides with the centre one scaled up; a highlight moves down an action list.
  - Phone screens: a Swap screen with a big **"$20" over a numeric keypad**, and a confirm-transaction sheet.
  - 3D/WebGL: none.
  - Tempo & easing: springy and quick.
  - Detected tech: Next.js, video.
- **App UI** *(inferred from the loops and phone frames)*: sheets and buttons that morph into their next state rather than cutting.
- **Signature moment:** a button that becomes its own progress indicator.
- **Steal:** state changes as morphs (Next → Done, option → result, button → progress); rolling digits for any changing number; a keypad screen that feels premium on black.
- **Avoid:** stickers, crypto vocabulary, the light page.

### 9. Opal — https://opalapp.com/ (opal.so redirects here)
*Design-forward challenger and habit app; black and motion-heavy. Studied in the browser and scrolled; mobile via headless.*

Shots: [scroll-lit text + live counter](shots/14-opal-scrolltext.jpg), [app screens](shots/15-opal-app.jpg), [gem rewards](shots/16-opal-gems.jpg)

- **Feeling in 3 words:** premium, calm, rewarding.
- **Typography:** system UI (SF Pro on Apple devices), bold headline around 77px; tabular digits in the counter.
- **Color:** background `rgb(4,4,4)`. White and greys; colour arrives only as **light around objects**: a teal glow pool behind each tilted phone, and iridescent gem renders each with its own coloured halo.
- **Imagery:** a photographic cave with light falling from above (hero); tilted iPhone renders of the dark app; 3D opal "gems" on small plinths.
- **Layout & grid:** a centred hero; alternating text and tilted-phone rows with pill labels ("Opal Score ®", "Focus Rules ®"); two rows of tall dark gem cards.
- **Navigation & conversion path:** a rounded pill nav with a white "Try for free"; store badges in the hero. A discount quiz modal appears on load (on mobile it is a bottom sheet with a grabber).
- **Hero layout:** full-bleed photo, centred headline "Attention on autopilot." with two lines of support.
- **Motion:**
  - Level: 3.
  - Scroll: **a paragraph lights up word by word from grey to white as you scroll** (three frames show the progression); phones are revealed with their glow.
  - Moving parts: a fixed bottom pill, **"684,859,6xx hours saved with Opal", whose last digits roll upward continuously**; the **two gem rows drift horizontally in opposite directions**.
  - Transitions & loaders: the modal on load (segmented progress dashes, 2 × 2 answer buttons).
  - 3D/WebGL: none (no canvas); the gems are pre-rendered images or video.
  - Tempo & easing: smooth and medium.
  - Detected tech: **GSAP + ScrollTrigger**, Webflow, four videos.
- **App UI** *(inferred from the renders)*: a large glowing gem as the daily status object, a score ("94") and screen time ("2h 56m") as big numbers, and rules as a grid of dark rounded tiles.
- **Signature moment:** progress rewarded as a precious, lit object on black.
- **Steal:** rewards as collectible objects; scroll-lit text so reading feels like discovery; a live counter as a heartbeat; glow placed behind objects, never around boxes.
- **Avoid:** the popup, the photographic cave, generic system type.

### 10. Teenage Engineering — https://teenage.engineering/
*Adjacent wildcard (instrument/synth maker). Studied in the browser and scrolled; mobile via headless.*

Shots: [hero](shots/17-te-hero.jpg), [LED readouts + product](shots/18-te-led.jpg), [mobile](shots/19-te-mobile.jpg)

- **Feeling in 3 words:** instrument, witty, exact.
- **Typography:** custom **te-20** and **TechnoType**. Uppercase label stacks separated by **hairline rules** ("EP/BC / BROADCAST / SERIES™ / PROFESSIONAL / CD PLAYER") with tiny spec text and Japanese katakana beside them; **red seven-segment LED numerals** for numbers and even for "BUY NOW".
- **Color:** `rgb(0,0,0)`, white, grey hardware, a single LED red, plus one blue "PLAY" key on the product.
- **Imagery:** dramatic spotlit product shots from low angles; a motion-blurred spinning disc behind an outlined "CD" logotype; lifestyle photos in pale studio tones.
- **Layout & grid:** a top bar of panel-legend nav items (icon + word + tiny sublabels: products, store, latest, finder); a centred product with a label stack; a **numbered spec list "01 VARISPEED … 12 DATA DISC READ" with red LED numerals**; a sticky bottom bar "EP/BC — 1 disc · ONLY 299 USD · BUY NOW".
- **Navigation & conversion path:** the sticky buy bar is always present.
- **Hero layout:** a centred product object under an editorial label stack.
- **Motion:**
  - Level: 2 to 3.
  - Moving parts: a **running "TRACK INDEX MIN SEC 004 001 000 041" segment readout** that counts.
  - Scroll: the product reappears at new angles further down (whether it is scroll-scrubbed could not be told from frames).
  - 3D/WebGL: none detected (no canvas or video).
  - Tempo & easing: crisp.
  - Detected tech: none of the checked libraries.
- **Signature moment:** numbers shown as live LED instrument readouts.
- **Steal:** treat every number (streak, readouts, card count, passcode dots) as an instrument display; hairline-ruled label stacks; numbered lists as hardware legends.
- **Avoid:** tiny illegible type and the retro kitsch.

---

## Synthesis

### 1. Category conventions (what 7+ of 10 do; keep most of them)

1. **The product or object is the hero, not stock imagery** (9 of 10: all but Raycast's top screen, which shows its demo one scroll down). For us, the hero is the day's concept drawn live, not an emoji.
2. **One short headline (3–6 words) and one supporting line** (9 of 10; Teenage Engineering uses a label stack instead). Matches the app's word caps.
3. **One saturated accent on a neutral field** (8 of 10). Apple blue, Nothing red, Raycast red, Brilliant green, Duolingo green, Imprint green, Teenage Engineering LED red, and Opal's white with gem colours. Many equal accents (the current app's five glows) is the exception, not the rule.
4. **A floating pill or sticky action bar** (8 of 10: Apple, Nothing, Raycast, Brilliant, Opal, Linear, Duolingo, Teenage Engineering). The one next action is always reachable.
5. **Scroll or entry motion at level 2 or more** (8 of 10). Fades and reveals are the baseline, not a feature.
6. **Big number, small label** (6 of 10: Apple, Opal, Brilliant, Family, Teenage Engineering, Duolingo's "#1"). Not quite a convention, but every "gadget" reference does it.
7. **Learning and habit conventions** (all of Brilliant, Duolingo and Opal): a progress bar across the top of a lesson, a chunky pressable primary button, a reward at completion (celebration, gem), and a daily score or streak.

### 2. Category clichés (avoid)

- **Navy or blue-black with purple and teal corner glows.** This is the current app, plus a thousand AI templates. The client has already rejected it.
- **Identical rounded tiles, each in its own coloured glow and ring** (a bento of glassy cards). It makes every section look equally important.
- **Emoji as icons** (⚡🌍📡🚀🛠). They read as casual chat, not hardware.
- **Lightning bolts, circuit-board traces and neon "electric" cyberpunk** for an EE theme. Too literal.
- **Gradient text, sparkle "AI" glyphs, laurel badges, mascots** (Brilliant, Duolingo and Opal all use one of these).
- **Default type pairings** (Inter alone, Space Grotesk + Inter). Linear makes Inter work only through extreme restraint and an unusual weight.
- **Formula in a grey box under a paragraph.** The textbook pattern (the current Idea card).

### 3. Gap / opportunity

- **What the references split between them:**
  - The hardware brands (Apple, Nothing, Teenage Engineering) make objects feel desirable but carry no content.
  - The learning products (Brilliant, Duolingo, Imprint) make maths interactive but on paper-light, child-friendly surfaces.
  - The habit app (Opal) makes progress precious on black, but its rewards have nothing to do with a subject.
- **The gap:** **no one makes the subject itself the gadget.** For an electrical engineering student, the native objects of the field already are premium hardware: oscilloscope traces, LED and segment readouts, faders and knobs, waveforms, components.
- **The opportunity:**
  - Render each day's concept as a live instrument he holds.
  - Show numbers the way a bench meter shows them.
  - Reward progress with things from his own field (components, lit channels, a degree that lights up like a panel).
  - Do all of this on true black with one light source at a time.
- **The second opportunity:** maths on a phone that does not read as a textbook. Brilliant shows the pattern (one prompt, one picture, one handle), but nobody shows it in a premium, black, gadget register.

### 4. Motion inventory (best moments, ranked by fit with level 3, "gadget/tech" and phone performance)

| # | Moment | Seen on | Technique there | How it adapts here (transform and opacity only) |
|---|---|---|---|---|
| 1 | **Lit from darkness**: an object enters as a silhouette and becomes fully lit | Apple (product sections), Nothing (headphone band) | Video or image sequences; Lenis-smoothed scroll on Nothing | Two stacked SVG layers (dim and lit) cross-fading on `whileInView` or `useScroll`; the Spark hero plot "powers on" when Today opens |
| 2 | **Rolling digits**: each digit slides vertically into the next | Opal (live hours counter), Family ("58 → 30 secs") | Per-digit translate (Opal's page loads GSAP) | A `RollingNumber` component (one span per digit, `motion` `y` spring) for streak, "topics lit", card N/M and every widget readout |
| 3 | **Word-by-word lighting**: grey words turn white in reading order | Opal (scroll-scrubbed with GSAP ScrollTrigger), Apple and Brilliant (whole-line fades) | ScrollTrigger scrub | On card entry the words light up over about 500ms (stagger on opacity), not on scroll, since cards are paged; skipped under reduced motion |
| 4 | **Segment readouts that count** | Teenage Engineering (TRACK/INDEX/MIN/SEC, LED spec numerals) | DOM text updates in a segment font | Widget readouts, the streak and the passcode dots as segment displays; values change by rolling (moment 2) |
| 5 | **State morph**: a control becomes its next state | Family ("Back Up Now" → "Backing Up", stepper fill) | Video of app UI *(inferred spring layout animation)* | `motion` `layout` and `layoutId`: Next → Done, quiz option → verdict row, Today tile → lesson card (shared element) |
| 6 | **Tactile press depth**: a button sinks into its lip | Duolingo, Brilliant (CTA buttons) | Box-shadow lip, translate on `:active` | Keys and primary buttons translate 2–4px down on press with the lip "absorbing" it (a lip element, translate only) |
| 7 | **Opposing marquee rows** of collectibles | Opal (gem rows) | CSS or JS translate loop | Map or Quests: rows of earned items drifting slowly; paused off-screen and under reduced motion |
| 8 | **Fanned card deck** in perspective | Brilliant (hero) | Static 3D transforms | Today: tomorrow's or the remaining cards peek as a fan; the lesson deck shows the next card under the current one |
| — | Also noted, lower fit | Raycast's grain-light canvas (too costly live on a phone; a static grain image does most of it); Linear's typing caret (good for Ask and Founder); Apple's sticky pill (a "Resume Spark" pill) | | |

At least 3 of the 10 are strong motion references: **Apple, Opal, Nothing and Family**, with Raycast's canvas as a fifth.

---

### 5. Three style directions

All three:

- **Surface:** true black `#000` as the page, never navy.
- **Stack:** Next.js + React 19 + Tailwind 4 + `motion` + SVG plots + KaTeX, with no WebGL.
- **Motion:** level 3, animating only `transform` and `opacity`. Plot reveals use a masking rect scaled with `transform: scaleX`, not `stroke-dashoffset`. A reduced-motion fallback keeps instant state changes.
- **Accessibility:** AA contrast on black and 44px targets.

They differ in **type, composition and tempo**, not just colour.

#### Direction A — "Bench Instrument"

*The app is a piece of lab hardware: an oscilloscope, a meter and a fader bank in your pocket.*

- **Draws on:** Teenage Engineering (segment readouts, hairline label stacks, numbered legends), Nothing (machine-voice labels, dot grid, single red), Linear (hairline wireframe drawing, mono micro-labels), Raycast (key-cap chips), Duolingo (key press depth).
- **Typography:**
  - A condensed technical grotesk for titles, in uppercase for labels and sentence case for lesson titles (e.g. **Archivo** at condensed widths, OFL).
  - **IBM Plex Mono** (OFL) for labels and units.
  - **DSEG7** seven-segment (OFL) for every number: streak, readouts, N/M, passcode.
  - Body in **IBM Plex Sans**.
  - Hierarchy comes from scale and the label/value split, not from colour.
- **Colour:**
  - `#000` page, panel `#0A0A0A`, hairlines `#262626`, white ink, grey `#8A8A8A` for labels.
  - **One "signal" colour for anything live** (a hot phosphor green or an LED orange-red; pick one in the build).
  - The five section colours shrink to **status LEDs** (a 6px dot per channel), not glows.
- **Composition:** modular, ruled, dense-but-ordered; everything sits on a 4px grid inside hairline boxes, like a front panel. A faint dot grid on the page.
- **Today screen:** a front panel.
  - The top strip holds a segment date `THU 26 NOV`, a segment streak `07` with a flame-free label `STREAK/DAYS`, and a settings key.
  - The **Spark module** is a big "scope screen": the day's concept drawn as a live trace on a graticule (for harmonic analysis, the square wave building from sines on loop), labelled `CH1 SPARK · HARMONIC ANALYSIS`, title below in condensed caps, and a `▶ 04:00 · 08 CARDS` key.
  - Below, **four channel modules** in a 2 × 2 grid, each with a channel number (`CH2 WIDER`, `CH3 SIGNAL`, `CH4 FOUNDER`, `CH5 LEVEL UP`), a status LED (off / on / blinking for new), a one-line title and a tiny live readout ("05 STORIES", "WK 48 QUEST").
  - Map summary as a segment counter `012/395 LIT`.
- **Lesson card:**
  - The card is a device face. The top 55% is a **screen** (black glass inset with graticule); the lower part is the **control deck**.
  - **Idea card:** the formula is the screen content, large and centred, in white KaTeX. Each variable that has a control is tinted in the signal colour, and the matching fader below carries the same symbol (`R`, `C`), so moving `C` lights `C` in the formula. One sentence of text maximum sits under a hairline as a "legend".
  - **Plots** draw as phosphor traces (signal colour with a soft bloom) on the graticule, with minimal tick labels in mono at the screen edge, like a scope's volts/div readout.
  - **Sliders become faders:** a long track with tick marks every decade on log scales, a rectangular cap and the value above it in a **segment readout** that rolls.
  - Card progress is a row of numbered segments `01 02 03 …` lit in turn.
  - **Quiz options** are hardware keys with A/B/C legends. A right answer turns the key's LED on and the readout prints `PASS`; a wrong answer flashes `FAIL` once.
- **Passcode pad:** a keypad of square-ish keys with mono numerals and a tiny letter legend under each. Six LEDs replace the dots and light in sequence. A press moves the key down 3px with a short click, with haptic where available. A wrong code flashes all six LEDs red twice and shakes the row 6px. Success turns all LEDs on, then the panel "powers on" (lit from darkness, moment 1) into Today.
- **Motion moments:**
  1. Scope trace draws on (masked rect `scaleX`, 600ms) when Today opens.
  2. Rolling segment digits everywhere (moment 2 and 4).
  3. Key press depth (moment 6).
  4. Channel LED blink for new content (opacity loop, 1.2s, stops after three cycles).
  5. Card change as a hard horizontal slide with a 1-frame "flicker" fade.
- **Tempo:** **snappy and mechanical**: stiff springs (about stiffness 600, damping 40), 120–220ms, no overshoot.
- **Map:** the 395 topics as an LED matrix, with lit topics glowing in the signal colour.
- **Risk to manage:** it can turn cold or retro. Keep lesson text in a humane sans, and keep the segment font for numbers only.

#### Direction B — "Keynote"

*Every morning is a product launch, and today's concept is the product.*

- **Draws on:** Apple (lit-from-darkness reveals, one claim per screen, big numbers with small labels, sticky pill), Opal (word-by-word lighting, glow pools behind objects, live counter, collectible reward), Raycast (colour as emitted light, grain), Linear (two-tone sentences).
- **Typography:**
  - One family, used at extremes: **Geist** (OFL) at 700–800 for display, set very large and tight (−3% tracking).
  - 400 for body; **Geist Mono** for small numerals and units.
  - The contrast is **size**: 56–72px statements against 13px grey eyebrows.
  - Lesson text uses the two-tone trick: the key phrase in white, the rest in grey.
- **Colour:**
  - `#000` with **light as the only colour**. Each section owns a light hue that appears as a soft glow pool *behind* its object (never as a tile ring): Spark warm gold, Wider soft violet, Signal ice cyan, Founder ember orange, Level Up green.
  - A static fine grain overlay (a 2–4% PNG) gives a filmic black.
  - Surfaces are borderless; cards are separated by darkness, not boxes.
- **Composition:** full-bleed and vertical, one idea per viewport, generous darkness, centred or bottom-left anchored type like a keynote slide.
- **Today screen:** a short vertical "launch".
  - **Screen 1 (full height):** the eyebrow `THURSDAY · SPARK · HARMONIC ANALYSIS`, then the day's concept as a **glowing object** (the summed sine wave as a filament of gold light, built as an SVG with blur layers) and a huge headline "Every wave is a stack of sines." bottom-left. A pill at the bottom, "Start · 4 min", stays sticky as you scroll.
  - **Screen 2:** a stats row like Apple's, "Up to / **07** / day streak", "**12** / topics lit", "**4** / min today", with rolling digits.
  - **Screens 3–6:** four shorter "chapters" (Wider World, Signal, Founder, Level Up), each a one-line headline over its own glow pool and a small object (a globe line drawing, a radio-wave arc, a spark, a ring), entering **lit from darkness** as it scrolls into view.
- **Lesson card:**
  - Full-bleed black, no card edges.
  - **Hook:** one sentence, huge, lighting word by word (moment 3).
  - **Idea card:** the formula is a **hero object**, large and centred, with nothing else at first. Tapping steps through **annotations**: each term dims the rest and gets a short grey caption with a hairline leader ("4/π: the height of the first harmonic", "2k+1: odd harmonics only"). Text arrives in pieces, not as a paragraph.
  - **Plots** are light traces on pure black with no frame and only two or three tick labels, the curve glowing in the section hue. The key point is marked by a small bright dot with a label.
  - **Slider:** one long luminous rail at the bottom edge of the card with a glowing thumb; the parameter value sits above it at display size and rolls. Two parameters become two rails, never a form.
  - **Quiz:** borderless option lines; the chosen one brightens, the others fall to 30%, and the verdict replaces the question with a light flare behind it.
  - **Completion:** a reward object (a lit component, Opal-style) rotates in.
- **Passcode pad:** closest to the iOS lock screen he asked for: frosted circular keys on black, thin numerals with letter legends. Six dots sit over a slow breathing glow. A press briefly brightens the key. Success floods the glow outward (scale on a radial gradient) and Today rises in from below with the Spark object powering on.
- **Motion moments:**
  1. Lit from darkness on every chapter and on the Spark object (moment 1).
  2. Word-by-word lighting on hooks (moment 3).
  3. Rolling stats (moment 2).
  4. Shared-element transition: the Spark object on Today grows into the lesson's first card (`layoutId`).
  5. A sticky "Start" pill that morphs into the lesson progress bar (moment 5).
- **Tempo:** **cinematic but quick to act**: 400–700ms expo-out on reveals, but taps answer in under 100ms. Scroll-linked reveals via `useScroll`.
- **Map:** a dark starfield where lit topics glow by course, with a counter.
- **Risk to manage:** "Apple clone" and scroll length. Keep Today to two thumb-scrolls, put all actions in the first screen, and make the objects EE-specific.

#### Direction C — "Playable Lab"

*A lab bench full of toys: every card is something you can grab, and every win drops a part into your collection.*

- **Draws on:** Brilliant (one prompt + one visual + one handle, maths inside the picture, the fan of cards), Duolingo (press depth, celebration, streak), Family (bento of live micro-stories, morphing controls, keypad on black), Opal (collectible rewards lit on black, opposing marquee rows), Imprint (one picture per idea, a rotating subject word).
- **Typography:**
  - **Bricolage Grotesque** (OFL, variable) at heavy weights and slightly condensed widths for headlines: characterful and confident, not childish.
  - **Instrument Serif** italic (OFL) for the single emphasised word in a title ("Every wave is a stack of *sines*"), as Brilliant does.
  - **Inter** for body.
  - **JetBrains Mono** (OFL) for numbers on handles.
- **Colour:**
  - `#000` page with **solid, saturated section colours used as material** on objects: keycap-like tiles with a coloured top face and a darker lip, not glows.
  - Five colours retuned for AA on black and made more saturated (an electric yellow, violet, cyan, orange and green).
  - Large areas stay black; colour sits only on what you can touch.
- **Composition:** a playful bento with varied sizes, stacked cards with visible depth, physical layering (things sit *on* things), and slightly rotated elements.
- **Today screen:** a bento where **each tile plays a tiny loop of its content** (Family):
  - The **Spark** tile is the tallest, with a looping animation of the concept (sines adding up to a square) and a big "Play" keycap.
  - **Wider World** shows its subject word rotating in (Imprint).
  - **Signal** has five story dots ticking like a feed.
  - **Founder** shows a typing caret.
  - **Level Up** has a progress ring filling to this week's state.
  - Above the bento, a **parts shelf**: the streak as a row of collected components (resistor, capacitor, inductor, op-amp…), one per day, with today's slot empty and pulsing.
- **Lesson card:**
  - A **physical deck**: the current card sits on top of the next two, which peek out rotated ±2° (the Brilliant fan). A swipe throws the card off with spin and velocity.
  - **Idea card:** title with one italic serif word, one sentence, and the formula sitting *inside* a small picture. **Tapping a term highlights the part of the picture it controls** (tap "2k+1" and the odd harmonics glow on a mini spectrum).
  - **Plots carry the handle directly on the curve** (Brilliant's blue dot): drag the cutoff point along the frequency axis instead of using a separate slider, with the value in a mono chip riding the handle. Where a slider is still needed, it is a chunky track with a keycap thumb.
  - **Quiz:** options are keycaps that press down. A correct answer bursts a few particles and drops a **component** into the parts shelf (Opal's gem logic, in EE terms); a wrong answer wobbles and greys.
  - **Completion screen:** the earned component spins in, lit on black, with "+1 topic lit" rolling.
- **Passcode pad:** chunky keycaps (a coloured top face on a darker lip, mono numerals) in a 3 × 4 grid like Family's keypad. A press sinks 4px into the lip with a springy rebound. The dots are six small sockets that each pop in a component. Wrong: the sockets eject and the row wobbles. Right: the keys cascade down and away, revealing Today.
- **Motion moments:**
  1. Looping micro-stories in every Today tile (Family), paused off-screen.
  2. Deck physics on swipe (drag with velocity, rotation, spring back).
  3. Keycap press depth everywhere (moment 6).
  4. Linked highlight between formula term and picture.
  5. A reward drop with a small particle burst and rolling counters (moments 2 and 7).
- **Tempo:** **bouncy and quick**: springs with visible overshoot (about stiffness 420, damping 24), 200–350ms, with celebration capped at 900ms.
- **Map:** the degree as shelves of components, with opposing marquee rows of the courses he is in.
- **Risk to manage:** tipping into kids' app. Keep black dominant, typography grown-up, particles few, no mascot and no exclamation marks.

#### How the three differ at a glance

| | A · Bench Instrument | B · Keynote | C · Playable Lab |
|---|---|---|---|
| Type | Condensed grotesk + mono + seven-segment numerals | One family (Geist) at extreme sizes | Expressive grotesk + italic serif accent + mono |
| Colour on black | One signal colour; sections as LED dots | Light only: section glow pools behind objects | Solid saturated section colours as touchable material |
| Composition | Ruled panel modules, dense and ordered | Full-bleed, one idea per screen, lots of darkness | Bento, stacked deck, physical layering |
| Today | Front panel: scope screen + four channels | A keynote: hero object, stats, four chapters | Live bento + parts shelf |
| Maths and plots | Formula on a "screen", variables tied to faders, phosphor traces | Formula as hero object with tap-through annotations; light traces; one luminous rail | Formula inside a picture with linked highlights; handle on the curve |
| Passcode | Hardware keys + six LEDs | iOS-faithful frosted keys + breathing glow | Keycaps + component sockets |
| Tempo | Snappy, mechanical, no overshoot | Cinematic reveals, instant taps | Bouncy springs, celebratory |
