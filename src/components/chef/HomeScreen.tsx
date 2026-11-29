import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, Mic, Sparkles, Carrot, Loader2, ShieldCheck, Minus, Plus, Users } from "lucide-react";
import { CUISINES, DIETS, extractFromSpeech, photoToDataUrl, scanFridge } from "@/lib/chef-api";
import { canListen, listen, speak, stopSpeaking } from "@/lib/voice";
import { T, langInfo, type LangCode } from "@/lib/i18n";
import { VoiceWave } from "./shared";
import { IngredientSearch } from "./IngredientSearch";

type Props = {
  name?: string;
  avoiding?: string[];
  servings: number;
  onServings: (n: number) => void;
  lang: LangCode;
  onLang: (l: LangCode) => void;
  pantry: string[];
  setPantry: (f: (p: string[]) => string[]) => void;
  cuisine: string;
  setCuisine: (c: string) => void;
  diet: string[];
  setDiet: (f: (d: string[]) => string[]) => void;
  onFind: () => void;
  finding: boolean;
  error: string | null;
};

export function HomeScreen({ name, avoiding = [], servings, onServings, lang, onLang, pantry, setPantry, cuisine, setCuisine, diet, setDiet, onFind, finding, error }: Props) {
  const [scanImg, setScanImg] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const merge = (items: string[]) =>
    setPantry((p) => {
      const lower = new Set(p.map((x) => x.toLowerCase()));
      const add = items.map((x) => x.trim()).filter((x) => x && !lower.has(x.toLowerCase()));
      return [...p, ...add.map((x) => x[0].toUpperCase() + x.slice(1))];
    });

  const onPhoto = async (file?: File | null) => {
    if (!file) return;
    setNote(null);
    setScanning(true);
    try {
      const data = await photoToDataUrl(file);
      setScanImg(data);
      const res = await scanFridge(data);
      merge(res.ingredients);
      setNote(res.ingredients.length ? `Spotted ${res.ingredients.length} ingredients in your photo.` : "I couldn't spot food in that photo. Try a closer shot.");
    } catch {
      setNote("The scan didn't work. Please try another photo.");
    } finally {
      setScanning(false);
    }
  };

  const onMic = () => {
    if (listening) return;
    if (!canListen()) {
      setNote("Voice input needs Chrome or Safari. You can still type or tap ingredients.");
      return;
    }
    stopSpeaking();
    setNote(null);
    setListening(true);
    let got = false;
    let errCode = "";
    listen(
      async (txt) => {
        got = true;
        setListening(false);
        setThinking(true);
        try {
          const r = await extractFromSpeech(txt, langInfo(lang).api);
          merge(r.ingredients);
          if (r.cuisine && CUISINES.some((c) => c.name === r.cuisine)) setCuisine(r.cuisine);
          const msg = r.ingredients.length ? T[lang].gotIt(r.ingredients.join(", ")) : T[lang].noIngredients;
          setNote(msg);
          speak(msg);
        } catch {
          setNote("I couldn't process that. Try again.");
        } finally {
          setThinking(false);
        }
      },
      () => {
        setListening(false);
        if (got) return;
        if (errCode === "not-allowed" || errCode === "service-not-allowed")
          setNote("Microphone is blocked. Allow mic access in your browser (and open the published link in its own tab), or type ingredients below.");
        else if (errCode === "audio-capture") setNote("No microphone found. You can type ingredients below.");
        else if (errCode === "network") setNote("Voice needs an internet connection. Try again or type ingredients below.");
        else setNote("I didn't hear anything. Tap the mic, wait a moment, then speak.");
      },
      (c) => {
        errCode = c;
      },
    );
  };

  const toggleDiet = (d: string) => setDiet((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]));

  return (
    <div className="space-y-5 px-4 pb-6 pt-4">
      <div>
        <h2 className="font-serif text-[1.7rem] font-bold leading-tight">{name ? `Hi ${name}, what's left in your kitchen?` : "What's left in your kitchen?"}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Scan it, say it or tap it. We'll do the rest.</p>
        {avoiding.length > 0 && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-medium">
            <ShieldCheck className="size-3 text-primary" /> Keeping in mind: {avoiding.slice(0, 3).join(", ")}{avoiding.length > 3 ? ` +${avoiding.length - 3}` : ""}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={scanning}
          className="relative flex min-h-[158px] flex-col overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-primary to-[color-mix(in_oklab,var(--primary)_82%,var(--accent))] p-4 text-left text-primary-foreground shadow-md disabled:opacity-80"
        >
          <span className="grid size-11 place-items-center rounded-full bg-white/15 ring-1 ring-white/25">
            <Camera className="size-5" />
          </span>
          <span aria-hidden className="absolute right-4 top-4 flex items-end gap-[3px] opacity-70">
            <span className="h-3 w-[2px] -rotate-[25deg] rounded bg-accent" />
            <span className="h-4 w-[2px] rounded bg-accent" />
            <span className="h-3 w-[2px] rotate-[25deg] rounded bg-accent" />
          </span>
          <Carrot aria-hidden className="absolute -bottom-2 -right-1 size-16 rotate-[-20deg] text-white/15" />
          <p className="mt-auto pt-5 text-[1.15rem] font-extrabold leading-[1.1] tracking-tight">Snap your fridge</p>
          <p className="mt-1 text-[11px] opacity-80">AI spots the ingredients</p>
          {scanning && (
            <motion.span
              className="absolute inset-x-0 h-0.5 bg-accent"
              initial={{ top: 0 }}
              animate={{ top: "100%" }}
              transition={{ repeat: Infinity, duration: 1.1, ease: "linear" }}
            />
          )}
        </button>
        <button
          type="button"
          onClick={onMic}
          className="relative flex min-h-[158px] flex-col overflow-hidden rounded-3xl border border-accent/40 bg-gradient-to-br from-[color-mix(in_oklab,var(--accent)_55%,white)] to-accent p-4 text-left text-accent-foreground shadow-md"
          aria-label="Say your ingredients"
        >
          <span className="grid size-11 place-items-center rounded-full bg-primary text-accent">
            {thinking ? <Loader2 className="size-5 animate-spin" /> : <Mic className="size-5" />}
          </span>
          <span aria-hidden className="absolute right-4 top-5 flex items-center gap-[3px]">
            {[10, 18, 26, 16, 22, 12, 8].map((h, i) => (
              <span
                key={i}
                className={`w-[2.5px] rounded-full bg-primary/40 ${listening ? "animate-pulse" : ""}`}
                style={{ height: h, animationDelay: `${i * 90}ms` }}
              />
            ))}
          </span>
          <p className="mt-auto pt-5 text-[1.15rem] font-extrabold leading-[1.1] tracking-tight">{listening ? "Listening…" : "Tell me by voice"}</p>
          <p className="mt-1 text-[11px] italic opacity-80">"Rice, eggs, curry leaves"</p>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            onPhoto(f);
          }}
        />
      </div>

      {listening && <VoiceWave active tone="accent" />}

      <AnimatePresence>
        {(scanImg || note) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-3 rounded-2xl border border-border bg-secondary p-2.5 text-xs"
          >
            {scanImg && <img src={scanImg} alt="Your scanned photo" className="size-12 rounded-xl object-cover" />}
            <p className="flex-1">{scanning ? "Reading your photo…" : note}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <IngredientSearch pantry={pantry} onAdd={(n) => merge([n])} onRemove={(n) => setPantry((x) => x.filter((y) => y !== n))} />

      <section aria-label="Cuisine">
        <p className="eyebrow !text-[10px]">Cuisine</p>
        <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {CUISINES.map((c) => {
            const on = cuisine === c.name;
            return (
              <button
                key={c.name}
                type="button"
                aria-pressed={on}
                onClick={() => setCuisine(c.name)}
                className={`w-[132px] shrink-0 rounded-2xl border p-3 text-left transition-colors ${
                  on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"
                }`}
              >
                <p className="font-serif text-base font-bold">{c.name}</p>
                <p className={`text-[11px] leading-tight ${on ? "opacity-80" : "text-muted-foreground"}`}>{c.hint}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="Diet">
        <p className="eyebrow !text-[10px]">Diet</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DIETS.map((d) => {
            const on = diet.includes(d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                onClick={() => toggleDiet(d)}
                className={`rounded-full border px-3 py-1 text-xs ${
                  on ? "border-accent bg-accent font-semibold text-accent-foreground" : "border-border bg-card"
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="Servings" className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
        <div>
          <p className="eyebrow flex items-center gap-1.5 !text-[10px]"><Users className="size-3" /> Servings</p>
          <p className="text-xs text-muted-foreground">Quantities scale to your table</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => onServings(Math.max(1, servings - 1))} disabled={servings <= 1} aria-label="Fewer servings" className="grid size-9 place-items-center rounded-full border border-border disabled:opacity-30">
            <Minus className="size-4" />
          </button>
          <span className="w-6 text-center font-serif text-2xl font-bold" aria-live="polite">{servings}</span>
          <button type="button" onClick={() => onServings(Math.min(12, servings + 1))} disabled={servings >= 12} aria-label="More servings" className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-30">
            <Plus className="size-4" />
          </button>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl border border-destructive/40 bg-card px-3 py-2 text-xs">{error}</p>}

      <button
        type="button"
        onClick={onFind}
        disabled={!pantry.length || finding}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 font-semibold text-primary-foreground disabled:opacity-40"
      >
        {finding ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4 text-accent" />}
        {finding ? "Cooking up ideas…" : "Show me 4 ideas"}
      </button>
    </div>
  );
}
