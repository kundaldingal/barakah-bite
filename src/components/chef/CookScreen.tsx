import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Clock, Flame, Leaf, Mic, MicOff, Play, Timer, Loader2 } from "lucide-react";
import { askCook, type ProfilePayload, type Recipe } from "@/lib/chef-api";
import { canListen, listen, speak, stopSpeaking } from "@/lib/voice";
import { NutritionRing, SdgCard, VoiceWave } from "./shared";
import { DishImage } from "./DishImage";
import { COMMANDS, MINUTES_RE, T, hasAny, langInfo, type LangCode } from "@/lib/i18n";

type Phase = "overview" | "cooking" | "done";
type Caption = { who: "you" | "chef"; text: string };

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function CookScreen({ recipe, saved, onToggleSave, lang, profile }: { recipe: Recipe; saved: boolean; onToggleSave: () => void; lang: LangCode; profile?: ProfilePayload }) {
  const L = T[lang];
  const C = COMMANDS[lang];
  const n = recipe.steps.length;
  const [phase, setPhase] = useState<Phase>("overview");
  const [step, setStep] = useState(0);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [handsFree, setHandsFree] = useState(true);
  const [caption, setCaption] = useState<Caption | null>(null);
  const [timer, setTimer] = useState<number | null>(null);

  const tok = useRef(0);
  const stopRef = useRef<(() => void) | null>(null);
  const hf = useRef(true);
  const phaseRef = useRef<Phase>("overview");
  const stepRef = useRef(0);
  const speakingRef = useRef(false);
  const thinkingRef = useRef(false);
  const listeningRef = useRef(false);
  const history = useRef<{ role: "user" | "assistant"; content: string }[]>([]);

  const say = (text: string, after?: () => void) => {
    const t = ++tok.current;
    speakingRef.current = true;
    setSpeaking(true);
    speak(text, () => {
      if (t !== tok.current) return;
      speakingRef.current = false;
      setSpeaking(false);
      after?.();
    });
  };

  const relisten = () => {
    if (hf.current && phaseRef.current === "cooking") listenNow();
  };

  const listenNow = () => {
    if (!canListen() || listeningRef.current || speakingRef.current || thinkingRef.current) return;
    listeningRef.current = true;
    setListening(true);
    let got = false;
    stopRef.current = listen(
      (txt) => {
        got = true;
        handleHeard(txt);
      },
      () => {
        listeningRef.current = false;
        setListening(false);
        if (!got) setTimeout(relisten, 350);
      },
    );
  };

  const go = (i: number) => {
    if (i >= n) return finish();
    const k = Math.max(0, i);
    stepRef.current = k;
    setStep(k);
    setTimer(null);
    const s = recipe.steps[k];
    setCaption(null);
    say(L.step(k + 1, n, s.text, s.timerMinutes), relisten);
  };

  const finish = () => {
    phaseRef.current = "done";
    setPhase("done");
    setTimer(null);
    say(L.finish(recipe.sdg12));
  };

  const startTimer = (mins: number) => {
    setTimer(mins * 60);
    say(L.timerSet(mins), relisten);
  };

  const handleHeard = (txt: string) => {
    const s = txt.toLowerCase();
    setCaption({ who: "you", text: txt });
    const mins = s.match(MINUTES_RE);
    if (hasAny(s, C.stop)) {
      hf.current = false;
      setHandsFree(false);
      stopSpeaking();
      return;
    }
    if (hasAny(s, C.next)) return go(stepRef.current + 1);
    if (hasAny(s, C.back)) return go(stepRef.current - 1);
    if (hasAny(s, C.repeat)) return go(stepRef.current);
    if (hasAny(s, C.timer)) {
      const m = mins ? Number(mins[1]) : recipe.steps[stepRef.current].timerMinutes;
      if (m) return startTimer(m);
    }
    if (hasAny(s, C.ingredients)) {
      return say(recipe.ingredients.map((i) => `${i.qty} ${i.name}`).join(", "), relisten);
    }
    thinkingRef.current = true;
    setThinking(true);
    askCook(recipe, stepRef.current, txt, history.current, langInfo(lang).api, profile)
      .then((r) => {
        history.current.push({ role: "user", content: txt }, { role: "assistant", content: r.reply });
        setCaption({ who: "chef", text: r.reply });
        thinkingRef.current = false;
        setThinking(false);
        say(r.reply, relisten);
      })
      .catch(() => {
        thinkingRef.current = false;
        setThinking(false);
        setCaption({ who: "chef", text: L.connLost });
        say(L.connLost, relisten);
      });
  };

  const begin = () => {
    phaseRef.current = "cooking";
    setPhase("cooking");
    hf.current = true;
    setHandsFree(true);
    say(`${profile?.name ? `Okay ${profile.name}. ` : ""}${L.letsCook(recipe.title, recipe.ingredients.map((i) => `${i.qty} ${i.name}`).join(", "))}`, () => go(0));
  };

  const toggleHandsFree = () => {
    const next = !hf.current;
    hf.current = next;
    setHandsFree(next);
    if (next) listenNow();
    else {
      stopRef.current?.();
      stopSpeaking();
    }
  };

  const micTap = () => {
    if (listeningRef.current) return stopRef.current?.();
    stopSpeaking();
    tok.current++;
    speakingRef.current = false;
    setSpeaking(false);
    listenNow();
  };

  useEffect(() => {
    if (timer === null) return;
    if (timer <= 0) {
      setTimer(null);
      say(L.timerDone, relisten);
      return;
    }
    const id = setTimeout(() => setTimer((x) => (x === null ? null : x - 1)), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer]);

  useEffect(
    () => () => {
      tok.current++;
      stopSpeaking();
      stopRef.current?.();
    },
    [],
  );

  if (phase === "overview") return <div className="contents"><Overview recipe={recipe} saved={saved} onToggleSave={onToggleSave} onBegin={begin} /></div>;

  if (phase === "done") {
    return (
      <div className="space-y-4 px-4 pb-6 pt-6 text-center">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto grid size-20 place-items-center rounded-full bg-primary text-accent">
          <Leaf className="size-10" />
        </motion.div>
        <h2 className="font-serif text-3xl font-bold">Bon appétit!</h2>
        <p className="text-sm text-muted-foreground">You turned leftovers into {recipe.title}.</p>
        <div className="text-left"><SdgCard text={recipe.sdg12} /></div>
        <button type="button" onClick={onToggleSave} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 font-semibold text-accent-foreground">
          {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />} {saved ? "Saved to your recipes" : "Save this recipe"}
        </button>
      </div>
    );
  }

  const cur = recipe.steps[step];
  return (
    <div className="flex min-h-full flex-col px-4 pb-4 pt-3">
      <div className="flex gap-1" aria-label={`Step ${step + 1} of ${n}`}>
        {recipe.steps.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />
        ))}
      </div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{recipe.title}</p>

      <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} className="mt-3 flex-1 rounded-3xl bg-primary p-5 text-primary-foreground">
        <p className="font-serif text-6xl font-bold leading-none text-accent">{step + 1}</p>
        <p dir="auto" className="mt-3 font-serif text-[1.35rem] leading-snug">{cur.text}</p>
        {cur.timerMinutes && (
          <div className="mt-4">
            {timer === null ? (
              <button type="button" onClick={() => startTimer(cur.timerMinutes!)} className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
                <Timer className="size-4" /> Start {cur.timerMinutes} min timer
              </button>
            ) : (
              <p className="inline-flex items-center gap-2 rounded-full bg-background px-4 py-2 font-mono text-lg text-foreground">
                <Clock className="size-4" /> {fmt(timer)}
              </p>
            )}
          </div>
        )}
      </motion.div>

      <div className="mt-3 min-h-[3.25rem] rounded-2xl border border-border bg-secondary px-3 py-2 text-xs leading-snug" aria-live="polite">
        {thinking ? (
          <span className="inline-flex items-center gap-2"><Loader2 className="size-3.5 animate-spin" /> Thinking…</span>
        ) : caption ? (
          <><strong>{caption.who === "you" ? "You" : "Guide"}:</strong> {caption.text}</>
        ) : (
          <span className="text-muted-foreground">Say "next", "repeat", "back", or ask me anything about this step.</span>
        )}
      </div>

      <VoiceWave active={listening || speaking} tone={speaking ? "primary" : "accent"} />

      <div className="flex items-center justify-between">
        <button type="button" onClick={() => go(step - 1)} disabled={step === 0} aria-label="Previous step" className="grid size-12 place-items-center rounded-full border border-border disabled:opacity-30">
          <ChevronLeft className="size-5" />
        </button>
        <button type="button" onClick={micTap} aria-label={listening ? "Stop listening" : "Talk to your guide"} className="relative grid size-16 place-items-center rounded-full bg-accent text-accent-foreground">
          {listening && <span className="absolute inset-0 animate-ping rounded-full bg-accent/60" />}
          <Mic className="relative size-7" />
        </button>
        <button type="button" onClick={() => go(step + 1)} aria-label={step === n - 1 ? "Finish" : "Next step"} className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground">
          <ChevronRight className="size-5" />
        </button>
      </div>
      <button type="button" onClick={toggleHandsFree} aria-pressed={handsFree} className="mx-auto mt-3 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
        {handsFree ? <Mic className="size-3" /> : <MicOff className="size-3" />} Hands-free {handsFree ? "on" : "off"}
      </button>
    </div>
  );
}

function Overview({ recipe, saved, onToggleSave, onBegin }: { recipe: Recipe; saved: boolean; onToggleSave: () => void; onBegin: () => void }) {
  const macros = [
    { l: "Protein", v: recipe.proteinG, u: "g", c: "bg-primary" },
    { l: "Carbs", v: recipe.carbsG, u: "g", c: "bg-accent" },
    { l: "Fat", v: recipe.fatG, u: "g", c: "bg-muted-foreground" },
    { l: "Fibre", v: recipe.fibreG, u: "g", c: "bg-border" },
  ];
  return (
    <div className="space-y-4 px-4 pb-28 pt-4">
      <DishImage title={recipe.title} cuisine={recipe.cuisine} className="h-48 w-full rounded-3xl" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="rounded-full bg-accent/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">{recipe.cuisine}</span>
          <h2 dir="auto" className="mt-1 font-serif text-[1.7rem] font-bold leading-tight">{recipe.title}</h2>
          <p className="mt-1 flex gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><Clock className="size-3" /> {recipe.timeMinutes} min</span>
            <span>Serves {recipe.servings}</span>
          </p>
        </div>
        <button type="button" onClick={onToggleSave} aria-label={saved ? "Remove from saved" : "Save recipe"} aria-pressed={saved} className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card">
          {saved ? <BookmarkCheck className="size-5 text-primary" /> : <Bookmark className="size-5" />}
        </button>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4" aria-label="Nutrition per serving">
        <p className="eyebrow !text-[10px]">Nutrition per serving</p>
        <div className="mt-2 flex items-center gap-4">
          <div className="relative">
            <NutritionRing r={recipe} />
            <div className="absolute inset-0 grid place-items-center text-center">
              <div><p className="font-serif text-xl font-bold leading-none">{recipe.calories}</p><p className="text-[10px] text-muted-foreground">kcal</p></div>
            </div>
          </div>
          <ul className="flex-1 space-y-1.5 text-xs">
            {macros.map((m) => (
              <li key={m.l} className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2"><span className={`size-2.5 rounded-full ${m.c}`} />{m.l}</span>
                <strong>{m.v}{m.u}</strong>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground"><Flame className="mt-0.5 size-3 shrink-0 text-accent" /> {recipe.healthNote} Values are estimates.</p>
      </section>

      <SdgCard text={recipe.sdg12} />

      <section aria-label="Ingredients">
        <p className="eyebrow !text-[10px]">Ingredients</p>
        <ul className="mt-2 divide-y divide-border rounded-2xl border border-border bg-card text-sm">
          {recipe.ingredients.map((i) => (
            <li key={i.name} className="flex items-center justify-between gap-2 px-3 py-2">
              <span className="flex items-center gap-2">
                {i.fromPantry && <Leaf className="size-3.5 text-primary" aria-label="From your leftovers" />}
                {i.name}
              </span>
              <span className="text-xs text-muted-foreground">{i.qty}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Method">
        <p className="eyebrow !text-[10px]">Method · {recipe.steps.length} steps</p>
        <ol className="mt-2 space-y-2 text-sm">
          {recipe.steps.map((s, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-bold text-accent-foreground">{i + 1}</span>
              <span dir="auto" className="leading-snug">{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="sticky bottom-3 z-10">
        <button type="button" onClick={onBegin} className="inline-flex w-full items-center justify-between rounded-full bg-primary py-2 pl-6 pr-2 text-primary-foreground shadow-lg">
          <span className="font-semibold">Cook with voice guide</span>
          <span className="grid size-11 place-items-center rounded-full bg-accent text-accent-foreground"><Play className="size-5" /></span>
        </button>
      </div>
    </div>
  );
}
