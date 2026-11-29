import { motion } from "motion/react";
import logo from "@/assets/barakah-bite-logo.png";
import type { Recipe } from "@/lib/chef-api";
import { Leaf } from "lucide-react";

export function LogoMark({ size = 44 }: { size?: number }) {
  return (
    <span
      className="relative block shrink-0 overflow-hidden rounded-full bg-background isolate"
      style={{ width: size, height: size }}
    >
      <img
        src={logo}
        alt=""
        className="absolute inset-0 size-full object-cover mix-blend-multiply"
        style={{ transform: "scale(2.1)", transformOrigin: "50% 43%" }}
      />
    </span>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark size={40} />
      <span className="text-[17px] font-semibold tracking-tight">
        Barakah <span className="text-[oklch(0.55_0.1_80)]">Bite</span>
      </span>
    </span>
  );
}

export function VoiceWave({ active, tone = "primary" }: { active: boolean; tone?: "primary" | "accent" }) {
  return (
    <div className="flex h-8 items-center justify-center gap-[3px]" aria-hidden>
      {Array.from({ length: 19 }).map((_, i) => (
        <motion.span
          key={i}
          className={`w-[3px] origin-center rounded-full ${tone === "accent" ? "bg-accent" : "bg-primary"}`}
          style={{ height: 28 }}
          animate={active ? { scaleY: [0.2, 0.4 + ((i * 37) % 60) / 100, 0.2] } : { scaleY: 0.15 }}
          transition={active ? { repeat: Infinity, duration: 0.7 + (i % 5) * 0.12, delay: i * 0.04 } : { duration: 0.3 }}
        />
      ))}
    </div>
  );
}

export function NutritionRing({ r }: { r: Recipe }) {
  const p = r.proteinG * 4;
  const c = r.carbsG * 4;
  const f = r.fatG * 9;
  const total = Math.max(1, p + c + f);
  const R = 42;
  const C = 2 * Math.PI * R;
  const segs = [
    { v: p, color: "var(--primary)" },
    { v: c, color: "var(--accent)" },
    { v: f, color: "var(--muted-foreground)" },
  ];
  let offset = 0;
  return (
    <svg viewBox="0 0 100 100" className="size-28 -rotate-90" role="img" aria-label="Macro split">
      <circle cx="50" cy="50" r={R} fill="none" stroke="var(--border)" strokeWidth="10" />
      {segs.map((s, i) => {
        const len = (s.v / total) * C;
        const el = (
          <motion.circle
            key={i}
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke={s.color}
            strokeWidth="10"
            strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`}
            strokeDashoffset={-offset}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 * i }}
          />
        );
        offset += len;
        return el;
      })}
    </svg>
  );
}

export function SdgCard({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-primary/30 bg-primary p-4 text-primary-foreground">
      <div className="flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-full bg-accent text-accent-foreground">
          <Leaf className="size-4" />
        </span>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] opacity-80">
          SDG 12 · Responsible consumption
        </p>
      </div>
      <p className="mt-2 font-serif text-[15px] leading-snug">{text}</p>
    </div>
  );
}
