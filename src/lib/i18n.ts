export type LangCode = "en" | "ml" | "hi" | "ar";

export const LANGS: { code: LangCode; native: string; api: string; bcp: string }[] = [
  { code: "en", native: "English", api: "English", bcp: "en-IN" },
  { code: "ml", native: "മലയാളം", api: "Malayalam", bcp: "ml-IN" },
  { code: "hi", native: "हिन्दी", api: "Hindi", bcp: "hi-IN" },
  { code: "ar", native: "العربية", api: "Arabic", bcp: "ar-SA" },
];

export const langInfo = (c: LangCode) => LANGS.find((l) => l.code === c) ?? LANGS[0];

/** Word match: whole-word for latin words, substring for other scripts. */
export function has(text: string, word: string): boolean {
  const s = text.toLowerCase();
  return /^[\x00-\x7f ]+$/.test(word) ? new RegExp(`\\b${word}\\b`).test(s) : s.includes(word);
}
export const hasAny = (text: string, words: string[]) => words.some((w) => has(text, w));

type Kind = "next" | "back" | "repeat" | "timer" | "ingredients" | "stop";

export const COMMANDS: Record<LangCode, Record<Kind, string[]>> = {
  en: {
    next: ["next", "continue", "done", "go on", "ready", "finished"],
    back: ["back", "previous"],
    repeat: ["repeat", "again", "say that"],
    timer: ["timer", "remind me"],
    ingredients: ["ingredient", "ingredients"],
    stop: ["stop listening", "pause", "be quiet", "mute"],
  },
  hi: {
    next: ["अगला", "अगली", "आगे", "हो गया", "next", "agla", "aage"],
    back: ["पीछे", "पिछला", "वापस", "back"],
    repeat: ["दोबारा", "फिर से", "दोहराओ", "repeat"],
    timer: ["टाइमर", "timer"],
    ingredients: ["सामग्री", "सामान", "ingredients"],
    stop: ["रुको", "चुप", "बंद", "stop"],
  },
  ml: {
    next: ["അടുത്തത്", "അടുത്ത", "കഴിഞ്ഞു", "next"],
    back: ["പിന്നോട്ട്", "മുമ്പത്തെ", "back"],
    repeat: ["ആവർത്തിക്ക", "വീണ്ടും", "repeat"],
    timer: ["ടൈമർ", "timer"],
    ingredients: ["ചേരുവ", "സാധനങ്ങൾ", "ingredients"],
    stop: ["നിർത്തൂ", "നിർത്തുക", "stop"],
  },
  ar: {
    next: ["التالي", "التالى", "التالية", "كمل", "استمر", "next"],
    back: ["السابق", "رجوع", "ارجع", "back"],
    repeat: ["كرر", "أعد", "اعد", "مرة أخرى", "repeat"],
    timer: ["مؤقت", "تايمر", "timer"],
    ingredients: ["المكونات", "مقادير", "ingredients"],
    stop: ["توقف", "اصمت", "stop"],
  },
};

export const MINUTES_RE = /(\d+)\s*(?:minutes?|min|मिनट|മിനിറ്റ്|دقيقة|دقائق)/i;

export const ORDINALS: Record<LangCode, string[][]> = {
  en: [["1", "one", "first"], ["2", "two", "second"], ["3", "three", "third"], ["4", "four", "fourth"]],
  hi: [["1", "एक", "ek", "पहला", "one"], ["2", "दो", "do", "दूसरा", "two"], ["3", "तीन", "teen", "तीसरा", "three"], ["4", "चार", "char", "चौथा", "four"]],
  ml: [["1", "ഒന്ന്", "ഒന്നാം", "ഒന്ന", "one"], ["2", "രണ്ട്", "രണ്ടാം", "രണ്ട", "two"], ["3", "മൂന്ന്", "മൂന്നാം", "മൂന്ന", "three"], ["4", "നാല്", "നാലാം", "നാല", "four"]],
  ar: [["1", "واحد", "الأول", "الاول", "one"], ["2", "اثنين", "اثنان", "اثنين", "الثاني", "two"], ["3", "ثلاثة", "ثلاث", "الثالث", "three"], ["4", "أربعة", "اربعة", "أربع", "الرابع", "four"]],
};

type Strings = {
  optionsIntro: (titles: string[]) => string;
  sorry: string;
  great: (t: string) => string;
  gotIt: (list: string) => string;
  noIngredients: string;
  letsCook: (title: string, ings: string) => string;
  step: (k: number, n: number, text: string, mins: number | null) => string;
  timerSet: (m: number) => string;
  timerDone: string;
  finish: (sdg: string) => string;
  connLost: string;
};

export const T: Record<LangCode, Strings> = {
  en: {
    optionsIntro: (t) => `I found ${t.length} ideas. ${t.map((x, i) => `${i + 1}, ${x}`).join(". ")}. Which one would you like to cook?`,
    sorry: "Sorry, say a number from one to four, or the dish name.",
    great: (t) => `Great choice. Preparing ${t}.`,
    gotIt: (l) => `Got it: ${l}.`,
    noIngredients: "I didn't catch any ingredients.",
    letsCook: (t, i) => `Let's cook ${t}. Gather your ingredients first. ${i}.`,
    step: (k, n, x, m) => `Step ${k} of ${n}. ${x}${m ? ` This takes about ${m} minutes. Say start timer when you're ready.` : ""}`,
    timerSet: (m) => `Timer set for ${m} minutes.`,
    timerDone: "Your timer is done. Say next when you're ready.",
    finish: (s) => `That's everything. Enjoy your meal. ${s}`,
    connLost: "I lost the connection for a moment. Say that again?",
  },
  hi: {
    optionsIntro: (t) => `मुझे ${t.length} विकल्प मिले। ${t.map((x, i) => `${i + 1}, ${x}`).join("। ")}। आप कौन सा बनाना चाहेंगे?`,
    sorry: "माफ़ कीजिए, एक से चार तक नंबर बोलिए, या व्यंजन का नाम बताइए।",
    great: (t) => `बढ़िया चुनाव। ${t} तैयार कर रही हूँ।`,
    gotIt: (l) => `ठीक है: ${l}।`,
    noIngredients: "मुझे कोई सामग्री सुनाई नहीं दी।",
    letsCook: (t, i) => `चलिए ${t} बनाते हैं। पहले सामग्री इकट्ठा कीजिए। ${i}।`,
    step: (k, n, x, m) => `चरण ${k}, कुल ${n} में से। ${x}${m ? ` इसमें लगभग ${m} मिनट लगेंगे। तैयार हों तो बोलिए टाइमर शुरू।` : ""}`,
    timerSet: (m) => `${m} मिनट का टाइमर लगा दिया।`,
    timerDone: "आपका टाइमर पूरा हुआ। तैयार हों तो बोलिए अगला।",
    finish: (s) => `बस, हो गया। भोजन का आनंद लीजिए। ${s}`,
    connLost: "कनेक्शन थोड़ी देर के लिए टूट गया। फिर से बोलिए?",
  },
  ml: {
    optionsIntro: (t) => `എനിക്ക് ${t.length} ആശയങ്ങൾ കിട്ടി. ${t.map((x, i) => `${i + 1}, ${x}`).join(". ")}. ഏതാണ് പാചകം ചെയ്യേണ്ടത്?`,
    sorry: "ക്ഷമിക്കണം, ഒന്ന് മുതൽ നാല് വരെ ഒരു നമ്പർ പറയൂ, അല്ലെങ്കിൽ വിഭവത്തിന്റെ പേര് പറയൂ.",
    great: (t) => `നല്ല തിരഞ്ഞെടുപ്പ്. ${t} തയ്യാറാക്കുന്നു.`,
    gotIt: (l) => `ശരി: ${l}.`,
    noIngredients: "ചേരുവകൾ ഒന്നും കേട്ടില്ല.",
    letsCook: (t, i) => `നമുക്ക് ${t} ഉണ്ടാക്കാം. ആദ്യം ചേരുവകൾ എടുക്കൂ. ${i}.`,
    step: (k, n, x, m) => `ഘട്ടം ${k}, ആകെ ${n}. ${x}${m ? ` ഇതിന് ഏകദേശം ${m} മിനിറ്റ് എടുക്കും. തയ്യാറാകുമ്പോൾ ടൈമർ എന്ന് പറയൂ.` : ""}`,
    timerSet: (m) => `${m} മിനിറ്റ് ടൈമർ സെറ്റ് ചെയ്തു.`,
    timerDone: "ടൈമർ കഴിഞ്ഞു. തയ്യാറാകുമ്പോൾ അടുത്തത് എന്ന് പറയൂ.",
    finish: (s) => `എല്ലാം കഴിഞ്ഞു. ഭക്ഷണം ആസ്വദിക്കൂ. ${s}`,
    connLost: "കണക്ഷൻ ഒരു നിമിഷം പോയി. ഒന്നുകൂടി പറയാമോ?",
  },
  ar: {
    optionsIntro: (t) => `وجدت ${t.length} أفكار. ${t.map((x, i) => `${i + 1}، ${x}`).join(". ")}. أيها تريد أن تطبخ؟`,
    sorry: "عذراً، قل رقماً من واحد إلى أربعة، أو اسم الطبق.",
    great: (t) => `اختيار رائع. أجهّز ${t}.`,
    gotIt: (l) => `حسناً: ${l}.`,
    noIngredients: "لم أسمع أي مكونات.",
    letsCook: (t, i) => `هيا نطبخ ${t}. جهّز المكونات أولاً. ${i}.`,
    step: (k, n, x, m) => `الخطوة ${k} من ${n}. ${x}${m ? ` تستغرق حوالي ${m} دقائق. قل ابدأ المؤقت عندما تكون جاهزاً.` : ""}`,
    timerSet: (m) => `تم ضبط المؤقت على ${m} دقائق.`,
    timerDone: "انتهى المؤقت. قل التالي عندما تكون جاهزاً.",
    finish: (s) => `هذا كل شيء. بالهناء والشفاء. ${s}`,
    connLost: "انقطع الاتصال للحظة. هل تعيد كلامك؟",
  },
};
