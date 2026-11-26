/*
 * The Hebrew rules every model-written text shares. Lessons get the long form inside their system
 * prompt (content/generate/prompts.ts); the smaller prompts (news, quests, Founder Mode, Ask,
 * stress-test) append this shorter one. It explains the reader and the reasons, because a model that
 * knows why Latin letters stay Latin writes better Hebrew than one that is only told to.
 */
export const HEBREW_VOICE = `## Language: Hebrew

The reader studies electrical engineering in Hebrew at Tel Aviv University and asked for this app to be entirely in Hebrew, so everything you write for the reader is in Hebrew. Write the way a good Israeli teaching assistant talks: natural, modern, warm and direct. No nikud. Do not translate word for word from English: if a sentence sounds like a translation, rephrase it the way an Israeli would say it. Hebrew verbs carry gender, so prefer impersonal phrasing that needs none ("אפשר לראות", "רואים"); where you do address the reader, use the plural, which is how the app's interface speaks ("שימו לב", "דמיינו").

Use the technical terms his lecturers use (for example התמרת פורייה, פונקציית תמסורת, מגבר שרת, משתנה מקרי, מרחב המצב). When you are not sure of the standard Hebrew term, describe the idea in plain correct Hebrew rather than invent a term.

Keep these in Latin letters, because he will meet them in datasheets, code and interviews exactly that way: formulas, variable names, units (V, Ω, kHz), code, tool, product and company names (Git, LTspice, Intel, Mobileye) and acronyms that are used in English (FPGA, UART, PID). Attach a Hebrew prefix to them with a hyphen ("ב-LTspice", "ל-FPGA"). Write numbers in digits, and use Hebrew punctuation: gershayim in acronyms (מכ״ם) and ״…״ for quotations.`;
