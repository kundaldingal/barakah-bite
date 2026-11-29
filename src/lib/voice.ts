import { invokeFn } from "@/lib/edge";

type RecCtor = new () => {
  lang: string;
  interimResults: boolean;
  onresult: ((e: any) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: any) => void) | null;
  start: () => void;
  stop: () => void;
};

let voiceLang = "en-IN";
export const setVoiceLang = (bcp: string) => {
  voiceLang = bcp;
};

const getCtor = (): RecCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
};

export const canListen = () => !!getCtor();

let token = 0;
let audio: HTMLAudioElement | null = null;
const cache = new Map<string, string>();

function stopAudio() {
  if (!audio) return;
  audio.onended = null;
  audio.onerror = null;
  audio.pause();
  audio = null;
}

/** Speaks with a server voice for ml/hi/ar (browsers often lack them), browser voice otherwise. */
export function speak(text: string, onEnd?: () => void) {
  const t = ++token;
  stopAudio();
  const l = voiceLang.slice(0, 2);
  if (l === "en") return browserSpeak(text, onEnd);
  const play = (url: string) => {
    if (t !== token) return;
    const a = new Audio(url);
    audio = a;
    a.onended = () => onEnd?.();
    a.onerror = () => browserSpeak(text, onEnd);
    a.play().catch(() => browserSpeak(text, onEnd));
  };
  const key = l + text;
  const hit = cache.get(key);
  if (hit) return play(hit);
  invokeFn<{ audio: string; mediaType: string }>("tts", { text: text.slice(0, 1500), language: l })
    .then((r) => {
      const url = `data:${r.mediaType};base64,${r.audio}`;
      cache.set(key, url);
      play(url);
    })
    .catch(() => {
      if (t === token) browserSpeak(text, onEnd);
    });
}

function browserSpeak(text: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  const s = window.speechSynthesis;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  u.lang = voiceLang;
  const base = voiceLang.slice(0, 2);
  const v = s.getVoices().find((x) => x.lang === voiceLang) ?? s.getVoices().find((x) => x.lang.startsWith(base));
  if (v) u.voice = v;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  s.speak(u);
}

export function stopSpeaking() {
  token++;
  stopAudio();
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

/** Listens for one phrase. Returns a stop function, or null when unsupported. */
export function listen(onText: (t: string) => void, onEnd: () => void, onError?: (code: string) => void): (() => void) | null {
  const C = getCtor();
  if (!C) {
    onEnd();
    return null;
  }
  const r = new C();
  r.lang = voiceLang;
  r.interimResults = true;
  let latest = "";
  let delivered = false;
  const deliver = () => {
    if (delivered || !latest.trim()) return;
    delivered = true;
    onText(latest.trim());
  };
  r.onresult = (e) => {
    let txt = "";
    for (let i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
    latest = txt;
    if (e.results[e.results.length - 1].isFinal) deliver();
  };
  r.onend = () => {
    deliver();
    onEnd();
  };
  r.onerror = (e: any) => {
    onError?.(String(e?.error ?? "error"));
    deliver();
    onEnd();
  };
  try {
    r.start();
  } catch {
    onEnd();
    return null;
  }
  return () => {
    try {
      r.stop();
    } catch {
      /* already stopped */
    }
  };
}
