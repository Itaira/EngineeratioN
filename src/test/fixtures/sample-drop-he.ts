import type { Drop, Lesson } from "@/lib/content/schema";
import { sampleDrop } from "./sample-drop";

/*
 * The sample drop in Hebrew: the English fixture (`sample-drop.ts`) translated, with the same lessons,
 * structure, formulas, plot points, widget and gloss pairs. `npm run seed` stores this one, so the app
 * can be judged in Hebrew without an API key. Tests that depend on the English wording keep using the
 * English fixture, which also stands for a drop stored before the app went Hebrew.
 */

if (sampleDrop.spark.status !== "ok" || sampleDrop.wider.status !== "ok") throw new Error("fixture");
const en = { spark: sampleDrop.spark.data, wider: sampleDrop.wider.data };
const plot = en.spark.cards[3];
if (plot.type !== "visual" || plot.visual.kind !== "plot") throw new Error("fixture");
const ideaEn = en.spark.cards[1];
if (ideaEn.type !== "idea") throw new Error("fixture");

const spark: Lesson = {
  section: "spark",
  label: "אנליזה הרמונית",
  topicId: "signals-fourier-series",
  corrections: 0,
  title: "כל גל הוא סכום של סינוסים",
  teaser: "גם פולס ריבועי חד בנוי כולו מגלי סינוס חלקים.",
  minutes: 4,
  cards: [
    {
      type: "hook",
      emoji: "🌊",
      text: "כל צליל, כל אות וכל פולס ריבועי במעגלים שלך הוא בעצם ערימה של גלי סינוס חלקים.",
    },
    {
      type: "idea",
      title: "טור פורייה",
      text: "כל אות מחזורי הוא סכום של סינוסים, בכפולות של התדר הבסיסי שלו. לכל הרמוניה יש גובה משלה. מחברים מספיק מהן ובונים את האות מחדש.",
      formula: ideaEn.formula,
      hebrew: { en: "Fourier series", he: "טור פורייה" },
    },
    {
      type: "analogy",
      emoji: "🎹",
      text: "אקורד בפסנתר הוא דוגמה טובה. האוזן שומעת צליל אחד, אבל הוא בנוי מכמה תווים נפרדים שמתחברים יחד. טור פורייה מפרק את הצליל בחזרה לתווים שלו.",
    },
    {
      type: "visual",
      caption: "ארבע הרמוניות בלבד כבר נותנות גל ריבועי, עם פינות רועדות.",
      visual: { ...plot.visual, xLabel: "t (רדיאנים)", yLabel: "f(t)" },
    },
    {
      type: "visual",
      caption: "גררו את המחוון של ההרמוניות ותראו איך הפינות מתחדדות.",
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
      question: "אילו הרמוניות יש בגל ריבועי?",
      options: ["רק כפולות אי־זוגיות של התדר הבסיסי", "כל הכפולות השלמות של התדר הבסיסי", "רק כפולות זוגיות של התדר הבסיסי"],
      answerIndex: 0,
      explanation:
        "הזזה של גל ריבועי בחצי מחזור נותנת בדיוק את המינוס שלו, וסימטריית חצי הגל הזאת מבטלת כל הרמוניה זוגית. נשארות רק 1, 3, 5 וכן הלאה, וכל אחת קטנה כמו 1/k.",
    },
    {
      type: "realworld",
      title: "למה המגבר צריך רוחב פס",
      text: "מעבר של אות שעון דיגיטלי הוא בעצם גל ריבועי. כדי שיישאר חד, המעגל חייב להעביר את ההרמוניות הגבוהות שלו. מגבר איטי מקהה את הפינות, והנתונים מיטשטשים.",
    },
    {
      type: "deeper",
      links: [
        { label: "טור פורייה, הסבר ויזואלי", query: "Fourier series visual introduction", site: "youtube" },
        { label: "תופעת גיבס", query: "תופעת גיבס גל ריבועי", site: "web" },
      ],
    },
  ],
};

const wider: Lesson = {
  section: "wider",
  label: "היסטוריה",
  topicId: null,
  corrections: 0,
  title: "האוויר שמאכיל חצי מאיתנו",
  teaser: "כימאי למד להפוך אוויר לדשן, וזה שינה את כדור הארץ.",
  minutes: 4,
  cards: [
    {
      type: "hook",
      emoji: "🌾",
      text: "בערך מחצית מהחנקן שבגוף שלך נשלפה מהאוויר במפעל.",
    },
    {
      type: "idea",
      title: "תהליך הבר־בוש",
      text: "האוויר הוא 78 אחוז חנקן, אבל צמחים לא יכולים להשתמש בו, כי האטומים שלו נעולים בקשר משולש חזק מאוד. תהליך הבר־בוש מכריח חנקן ומימן להגיב ולהפוך לאמוניה, בעזרת חום, לחץ גבוה וזרז מברזל.",
      formula: null,
      hebrew: null,
    },
    {
      type: "analogy",
      emoji: "🔒",
      text: "החנקן שבאוויר הוא כמו מזומנים נעולים בכספת. ברקים וחיידקים באדמה פותחים את המנעול לאט. הבר־בוש הוא פורץ מנעולים תעשייתי שאף פעם לא הולך הביתה.",
    },
    {
      type: "visual",
      caption: "משולחן מעבדה לתעשייה בקנה מידה עולמי.",
      visual: {
        kind: "timeline",
        events: [
          { when: "1909", what: "פריץ הבר מפיק אמוניה מאוויר במעבדה" },
          { when: "1913", what: "קרל בוש מגדיל את התהליך במפעל באופאו" },
          { when: "שנות ה-50", what: "דשן זול מניע את המהפכה הירוקה" },
          { when: "היום", what: "מפעלי אמוניה צורכים בערך 1 עד 2 אחוזים מהאנרגיה בעולם" },
        ],
      },
    },
    {
      type: "visual",
      caption: "מצוין למזון, יקר לאקלים.",
      visual: {
        kind: "compare",
        left: { title: "היתרון", points: ["מאכיל עוד מיליארדי אנשים", "יבול גבוה יותר מכל שטח"] },
        right: { title: "החיסרון", points: ["שורף הרבה גז טבעי", "נגר מזהם נהרות וימים"] },
      },
    },
    {
      type: "quiz",
      question: "למה צמחים לא יכולים להשתמש בחנקן ישירות מהאוויר?",
      options: ["האטומים שלו מוחזקים יחד בקשר משולש חזק מאוד", "אין מספיק חנקן באוויר", "חנקן הוא נוזל בטמפרטורת החדר"],
      answerIndex: 0,
      explanation: "האוויר הוא ברובו חנקן, אבל מולקולת N2 יציבה מאוד. קודם צריך לפרק אותה ולקשור אותה למימן, וזה בדיוק מה שהבר־בוש עושה.",
    },
    {
      type: "realworld",
      title: "חידה של אנרגיה ירוקה",
      text: "מהנדסים בודקים היום אמוניה שמיוצרת בעזרת אנרגיה סולארית ומים במקום גז טבעי. היא יכולה גם לדשן שדות וגם לשאת אנרגיה נקייה, כדלק שאפשר לשנע באוניות.",
    },
    {
      type: "deeper",
      links: [
        { label: "איך עובד תהליך הבר־בוש", query: "Haber-Bosch process explained", site: "youtube" },
        { label: "אמוניה ירוקה", query: "אמוניה ירוקה אלקטרוליזה דשן", site: "web" },
      ],
    },
  ],
};

export const sampleDropHe: Drop = {
  date: sampleDrop.date,
  generatedAt: sampleDrop.generatedAt,
  spark: { status: "ok", data: spark },
  wider: { status: "ok", data: wider },
  signal: {
    status: "ok",
    data: {
      stories: [
        {
          title: "מאיץ AI חדש מכפיל את היעילות לכל ואט",
          url: "https://example.com/news/ai-accelerator-efficiency",
          source: "Sample Wire",
          what: "יצרנית שבבים חשפה מאיץ שעושה בערך פי שניים עבודה באותו הספק.",
          why: "ההספק הוא המגבלה של מרכזי הנתונים, ולכן שיפורי יעילות קובעים כמה מהר AI יכול לגדול.",
          tag: "Chips",
        },
        {
          title: "מודל פתוח משתווה למודלים המובילים של שנה שעברה במשימות קוד",
          url: "https://example.com/news/open-model-coding",
          source: "Sample Wire",
          what: "מודל שאפשר להוריד בחינם הגיע קרוב למערכות המסחריות המובילות במבחן תכנות.",
          why: "מודלים פתוחים וחזקים מאפשרים לצוותים קטנים לבנות מוצרים בלי לשלם על כל קריאה.",
          tag: "AI",
        },
        {
          title: "פרויקט סוללות לרשת החשמל עובר גיגה־ואט־שעה",
          url: "https://example.com/news/grid-battery",
          source: "Sample Wire",
          what: "חברת חשמל הפעילה אתר סוללות שיכול לאגור גיגה־ואט־שעה של חשמל.",
          why: "אגירה מאפשרת לאנרגיה סולארית לספק את שיא הערב, וזה החלק הקשה ברשת נקייה.",
          tag: "Energy",
        },
        {
          title: "רקטה קטנה מחזירה קפסולת דגימה של גשושית",
          url: "https://example.com/news/sample-return",
          source: "Sample Wire",
          what: "קפסולת דגימה חזרה לכדור הארץ ונאספה שלמה.",
          why: "משימות להחזרת דגימות דורשות הנחיה מדויקת ומגיני חום, דוגמה מצוינת להנדסת מערכות.",
          tag: "Space",
        },
        {
          title: "סטארטאפ של שני אנשים כבר רווחי עם כלי לקושחה",
          url: "https://example.com/news/firmware-startup",
          source: "Sample Wire",
          what: "צוות קטנטן מוכר כלי דיבאג לקושחה משובצת, וכבר מרוויח.",
          why: "כלים ממוקדים למהנדסים יכולים להיות עסק אמיתי, גם בלי הון סיכון.",
          tag: "Startups",
        },
      ],
    },
  },
  founder: {
    status: "ok",
    data: {
      kind: "problem",
      title: "החממה הצמאה",
      scenario:
        "חקלאית מפעילה 12 חממות ומשקה אותן לפי טיימר. בקיץ הצמחים מתייבשים עד הצהריים, ובחורף הם עומדים באדמה ספוגה. היא מבקשת ממך פתרון שהיא יכולה להרשות לעצמה.",
      question: "מה היית מודד, מה היית בונה קודם, ואיך היית יודע תוך שבועיים שזה עובד?",
    },
  },
  quest: {
    id: "quest-sample-logic-analyzer",
    title: "פענחו אות עם לוגיק אנלייזר זול",
    why: "לקרוא באס אמיתי על לוח אמיתי זו מיומנות שמגייסים שמים לב אליה, והיא גם הופכת את רעיונות פורייה למוחשיים.",
    steps: [
      "קנו או שאלו לוגיק אנלייזר USB עם 8 ערוצים, והתקינו את sigrok PulseView.",
      "הקליטו את קווי ה-I2C או ה-UART של לוח פיתוח כלשהו שיש לכם.",
      "פענחו את הבתים והשוו אותם לקוד שלכם.",
      "כתבו מה גיליתם, עם צילום מסך אחד.",
    ],
    resumeBullet: "הקלטה ופענוח של תעבורת I2C ו-UART בעזרת לוגיק אנלייזר לצורך דיבוג של קושחה משובצת",
    category: "tool",
    source: "seed",
  },
};
