import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Clock, Flame, Mic, MicOff, ChefHat } from "lucide-react";
import type { Idea } from "@/lib/chef-api";
import { canListen, listen, speak, stopSpeaking } from "@/lib/voice";
import { ORDINALS, T, has, hasAny, type LangCode } from "@/lib/i18n";
import { VoiceWave } from "./shared";
import { DishImage } from "./DishImage";

function match(ideas: Idea[], said: string, lang: LangCode): number {
  const s = said.toLowerCase();
  const byTitle = ideas.findIndex((d) => d.title.toLowerCase().split(/\s+/).some((w) => w.length > 3 && s.includes(w)));
  if (byTitle >= 0) return byTitle;
  const ord = [...ORDINALS[lang]];
  return ord.findIndex((o, i) => i < ideas.length && (hasAny(said, o) || has(said, String(i + 1))));
}

export function OptionsScreen({ ideas, onPick, lang, name }: { ideas: Idea[]; onPick: (i: Idea) => void; lang: LangCode; name?: string }) {
  const [voiceOn, setVoiceOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [heard, setHeard] = useState("");
  const tok = useRef(0);
  const stopRef = useRef<(() => void) | null>(null);
  const tries = useRef(0);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    if (!voiceOn) return;
    const t = ++tok.current;
    tries.current = 0;

    const startListen = () => {
      if (t !== tok.current || !canListen()) return;
      setListening(true);
      let handled = false;
      stopRef.current = listen(
        (txt) => {
          handled = true;
          setHeard(txt);
          const i = match(ideas, txt, lang);
          if (i >= 0) {
            speak(T[lang].great(ideas[i].title));
            pick.current(ideas[i]);
          } else say(T[lang].sorry);
        },
        () => {
          setListening(false);
          if (!handled && t === tok.current && tries.current++ < 3) setTimeout(startListen, 300);
        },
      );
    };
    const say = (text: string) => {
      setSpeaking(true);
      speak(text, () => {
        if (t !== tok.current) return;
        setSpeaking(false);
        startListen();
      });
    };
    say(`${name ? `${name}, ` : ""}${T[lang].optionsIntro(ideas.map((d) => d.title))}`);

    return () => {
      tok.current++;
      stopSpeaking();
      stopRef.current?.();
      setListening(false);
      setSpeaking(false);
    };
  }, [ideas, voiceOn, lang]);

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      <div>
        <p className="eyebrow !text-[10px]">Pick your dish</p>
        <h2 className="font-serif text-[1.6rem] font-bold leading-tight">Four ways to rescue dinner</h2>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-border bg-secondary p-3">
        <button
          type="button"
          onClick={() => setVoiceOn((v) => !v)}
          aria-pressed={voiceOn}
          aria-label={voiceOn ? "Turn voice guide off" : "Turn voice guide on"}
          className={`grid size-10 shrink-0 place-items-center rounded-full ${voiceOn ? "bg-accent text-accent-foreground" : "bg-card"}`}
        >
          {voiceOn ? <Mic className="size-5" /> : <MicOff className="size-5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold">
            {!voiceOn ? "Voice guide is off" : speaking ? "Reading your options…" : listening ? "Listening: say 1 to 4" : "Voice guide ready"}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">{heard ? `Heard: "${heard}"` : "Say a number or the dish name"}</p>
        </div>
        <div className="w-16">
          <VoiceWave active={listening || speaking} tone="accent" />
        </div>
      </div>

      <ul className="space-y-3">
        {ideas.map((d, i) => (
          <motion.li key={d.title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <button
              type="button"
              onClick={() => pick.current(d)}
              className="block w-full overflow-hidden rounded-3xl border border-border bg-card text-left transition-colors hover:border-primary"
            >
              <span className="relative block">
                <DishImage title={d.title} cuisine={d.cuisine} className="h-40 w-full" />
                <span className="absolute left-3 top-3 grid size-9 place-items-center rounded-full bg-primary font-serif text-lg text-accent">
                  {i + 1}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-card/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">{d.cuisine}</span>
              </span>
              <span className="block p-3.5">
                <span dir="auto" className="block font-serif text-lg leading-tight">{d.title}</span>
                <span dir="auto" className="mt-0.5 block text-xs leading-snug text-muted-foreground">{d.blurb}</span>
                <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                  <span className="inline-flex items-center gap-1"><Clock className="size-3" /> {d.timeMinutes} min</span>
                  <span className="inline-flex items-center gap-1"><Flame className="size-3" /> {d.calories} kcal</span>
                  <span className="inline-flex items-center gap-1"><ChefHat className="size-3" /> {d.usesPantry.slice(0, 3).join(", ")}</span>
                </span>
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
