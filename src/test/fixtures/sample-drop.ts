import type { Drop, Lesson } from "@/lib/content/schema";

/** Partial Fourier sum of a square wave, sampled the way samplePlot will (60 points, rounded). */
const SQUARE_EXPR = "4/pi*(sin(x)+sin(3*x)/3+sin(5*x)/5+sin(7*x)/7)";
const X_MIN = -2 * Math.PI;
const X_MAX = 2 * Math.PI;
const squarePoints: [number, number][] = Array.from({ length: 60 }, (_, i) => {
  const x = X_MIN + ((X_MAX - X_MIN) * i) / 59;
  const y = (4 / Math.PI) * (Math.sin(x) + Math.sin(3 * x) / 3 + Math.sin(5 * x) / 5 + Math.sin(7 * x) / 7);
  return [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
});

const spark: Lesson = {
  section: "spark",
  label: "Harmonic Analysis",
  topicId: "signals-fourier-series",
  corrections: 0,
  title: "Every wave is a stack of sines",
  teaser: "A sharp square pulse is built entirely from smooth sine waves.",
  minutes: 4,
  cards: [
    {
      type: "hook",
      emoji: "🌊",
      text: "Every sound, signal and square pulse in your circuits is secretly a stack of smooth sine waves.",
    },
    {
      type: "idea",
      title: "Fourier series",
      text: "Any repeating signal is a sum of sines at multiples of its base frequency. Each harmonic has its own height. Add enough of them and you rebuild the signal.",
      formula: "f(t)=\\frac{4}{\\pi}\\sum_{k=0}^{\\infty}\\frac{\\sin\\big((2k+1)t\\big)}{2k+1}",
      hebrew: { en: "Fourier series", he: "טור פורייה" },
    },
    {
      type: "analogy",
      emoji: "🎹",
      text: "Think of a chord on a piano. Your ear hears one sound, yet it is separate notes added together. A Fourier series reads the notes back out of the sound.",
    },
    {
      type: "visual",
      caption: "Four harmonics already make a wobbly square wave.",
      visual: {
        kind: "plot",
        expr: SQUARE_EXPR,
        xMin: X_MIN,
        xMax: X_MAX,
        xLabel: "t (radians)",
        yLabel: "f(t)",
        points: squarePoints,
      },
    },
    {
      type: "visual",
      caption: "Drag the harmonics slider and watch the corners sharpen.",
      visual: {
        kind: "widget",
        widgetId: "fourier-series",
        params: [
          { name: "wave", value: 0 },
          { name: "harmonics", value: 7 },
        ],
      },
    },
    {
      type: "quiz",
      question: "Which harmonics does a square wave contain?",
      options: [
        "Only odd multiples of the base frequency",
        "Every whole multiple of the base frequency",
        "Only even multiples of the base frequency",
      ],
      answerIndex: 0,
      explanation:
        "Shifting a square wave by half a period gives its negative, and that half-wave symmetry cancels every even harmonic. Only 1, 3, 5 and so on survive, each shrinking as 1/k.",
    },
    {
      type: "realworld",
      title: "Why your amplifier needs bandwidth",
      text: "A digital clock edge is a square wave. To keep it crisp, a circuit must pass its high harmonics. A slow amplifier rounds the corners and the data gets blurry.",
    },
    {
      type: "deeper",
      links: [
        { label: "Fourier series, visual intro", query: "Fourier series visual introduction", site: "youtube" },
        { label: "Gibbs phenomenon", query: "Gibbs phenomenon square wave overshoot", site: "web" },
      ],
    },
  ],
};

const wider: Lesson = {
  section: "wider",
  label: "History",
  topicId: null,
  corrections: 0,
  title: "The air that feeds half of us",
  teaser: "A chemist learned to turn air into fertilizer, and it changed the planet.",
  minutes: 4,
  cards: [
    {
      type: "hook",
      emoji: "🌾",
      text: "Roughly half the nitrogen in your body was pulled out of thin air by a factory.",
    },
    {
      type: "idea",
      title: "The Haber-Bosch process",
      text: "Air is 78 percent nitrogen, but plants cannot use it because its atoms are locked in a very strong triple bond. Haber-Bosch forces nitrogen and hydrogen to react into ammonia, using heat, high pressure and an iron catalyst.",
      formula: null,
      hebrew: null,
    },
    {
      type: "analogy",
      emoji: "🔒",
      text: "Air nitrogen is like cash locked in a vault. Lightning and soil bacteria pick the lock slowly. Haber-Bosch is an industrial locksmith that never clocks out.",
    },
    {
      type: "visual",
      caption: "From a lab bench to a world-scale industry.",
      visual: {
        kind: "timeline",
        events: [
          { when: "1909", what: "Fritz Haber makes ammonia from air in the lab" },
          { when: "1913", what: "Carl Bosch scales it up at the Oppau plant" },
          { when: "1950s", what: "Cheap fertilizer fuels the Green Revolution" },
          { when: "Today", what: "Ammonia plants use about 1 to 2 percent of world energy" },
        ],
      },
    },
    {
      type: "visual",
      caption: "Great for food, costly for the climate.",
      visual: {
        kind: "compare",
        left: { title: "Upside", points: ["Feeds billions more people", "Higher crop yields per acre"] },
        right: { title: "Downside", points: ["Burns lots of natural gas", "Runoff pollutes rivers and seas"] },
      },
    },
    {
      type: "quiz",
      question: "Why can plants not use nitrogen straight from the air?",
      options: [
        "Its atoms are held together by a very strong triple bond",
        "There is too little nitrogen in the air",
        "Nitrogen is a liquid at room temperature",
      ],
      answerIndex: 0,
      explanation:
        "Air is mostly nitrogen, but the N2 molecule is extremely stable. It must be split and bonded to hydrogen first, which is what Haber-Bosch does.",
    },
    {
      type: "realworld",
      title: "A green-energy puzzle",
      text: "Engineers now explore ammonia made with solar power and water instead of natural gas. It could feed crops and also carry clean energy as a shippable fuel.",
    },
    {
      type: "deeper",
      links: [
        { label: "How Haber-Bosch works", query: "Haber-Bosch process explained", site: "youtube" },
        { label: "Green ammonia", query: "green ammonia electrolysis fertilizer", site: "web" },
      ],
    },
  ],
};

export const sampleDrop: Drop = {
  date: "2026-11-26",
  generatedAt: "2026-11-26T04:30:00.000Z",
  spark: { status: "ok", data: spark },
  wider: { status: "ok", data: wider },
  signal: {
    status: "ok",
    data: {
      stories: [
        {
          title: "New AI accelerator doubles efficiency per watt",
          url: "https://example.com/news/ai-accelerator-efficiency",
          source: "Sample Wire",
          what: "A chipmaker unveiled an accelerator that does about twice the work for the same power.",
          why: "Power is the limit on data centers, so efficiency gains decide how fast AI can grow.",
          tag: "Chips",
        },
        {
          title: "Open-weight model matches last year's frontier on coding tasks",
          url: "https://example.com/news/open-model-coding",
          source: "Sample Wire",
          what: "A freely downloadable model scored close to top commercial systems on a coding benchmark.",
          why: "Strong open models let small teams build products without paying per call.",
          tag: "AI",
        },
        {
          title: "Grid battery project passes one gigawatt-hour",
          url: "https://example.com/news/grid-battery",
          source: "Sample Wire",
          what: "A utility switched on a battery site able to store a gigawatt-hour of electricity.",
          why: "Storage lets solar power serve the evening peak, which is the hard part of a clean grid.",
          tag: "Energy",
        },
        {
          title: "Small rocket lands a probe sample capsule",
          url: "https://example.com/news/sample-return",
          source: "Sample Wire",
          what: "A sample capsule returned to Earth and was recovered intact.",
          why: "Sample-return missions need precise guidance and heat shields, a showcase of systems engineering.",
          tag: "Space",
        },
        {
          title: "Two-person startup reaches profit with a firmware tool",
          url: "https://example.com/news/firmware-startup",
          source: "Sample Wire",
          what: "A tiny team sells a debugging tool for embedded firmware and is already profitable.",
          why: "Narrow tools for engineers can be real businesses without any venture funding.",
          tag: "Startups",
        },
      ],
    },
  },
  founder: {
    status: "ok",
    data: {
      kind: "problem",
      title: "The thirsty greenhouse",
      scenario:
        "A farmer runs twelve greenhouses and waters them on a timer. In summer the plants dry out by noon, and in winter they sit in soggy soil. She asks you for a fix she can afford.",
      question:
        "What would you measure, what would you build first, and how would you know in two weeks that it works?",
    },
  },
  quest: {
    id: "quest-sample-logic-analyzer",
    title: "Decode a signal with a cheap logic analyzer",
    why: "Reading a real bus on a real board is a skill hiring managers notice, and it makes Fourier ideas concrete.",
    steps: [
      "Buy or borrow an 8-channel USB logic analyzer and install sigrok PulseView.",
      "Capture the I2C or UART lines of any dev board you own.",
      "Decode the bytes and compare them with your code.",
      "Write up what you found with one screenshot.",
    ],
    resumeBullet:
      "Captured and decoded I2C and UART traffic with a logic analyzer to debug embedded firmware.",
    category: "tool",
    source: "seed",
  },
};
