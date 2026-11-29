import { motion } from "motion/react";
import { ArrowRight, BookHeart, LogIn, UserPlus } from "lucide-react";
import logo from "@/assets/barakah-bite-logo.png";
import biryani from "@/assets/dish-biryani.png";
import noodles from "@/assets/dish-noodles.png";
import mezze from "@/assets/dish-mezze.png";

type Props = {
  signedIn: boolean;
  name?: string;
  onStart: () => void;
  onSaved: () => void;
  onAuth: (mode: "signin" | "signup") => void;
};

export function WelcomeScreen({ signedIn, name, onStart, onSaved, onAuth }: Props) {
  return (
    <div className="grid-bg relative flex h-full flex-col overflow-hidden bg-background px-5 pb-6 pt-6 text-center">
      <span aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-primary/25 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-24 -right-20 size-72 rounded-full bg-accent/40 blur-3xl" />

      <div className="relative mx-auto h-[285px] w-full max-w-[340px] shrink-0">
        <div className="absolute inset-x-0 top-0 mx-auto grid size-[150px] place-items-center">
          {[150, 118].map((s, i) => (
            <motion.span
              key={s}
              className="absolute rounded-full border border-dashed"
              style={{ width: s, height: s, borderColor: i ? "var(--primary)" : "var(--accent)", opacity: 0.6 }}
              animate={{ rotate: i ? -360 : 360 }}
              transition={{ repeat: Infinity, duration: 40 + i * 14, ease: "linear" }}
            />
          ))}
          <motion.img
            src={logo}
            alt="Barakah Bite logo"
            className="relative size-[140px] object-contain mix-blend-multiply"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 80, damping: 14 }}
          />
        </div>

        {[
          { src: biryani, alt: "Kerala chicken biryani on a plate", cls: "bottom-0 left-0 size-[150px]", rot: -8, delay: 0.1 },
          { src: noodles, alt: "Stir-fry noodles in a bowl", cls: "bottom-0 right-0 size-[150px]", rot: 8, delay: 0.25 },
          { src: mezze, alt: "Hummus and falafel plate", cls: "bottom-[-14px] left-1/2 z-10 size-[130px] -translate-x-1/2", rot: 0, delay: 0.4 },
        ].map((d, i) => (
          <motion.img
            key={d.alt}
            src={d.src}
            alt={d.alt}
            className={`absolute object-contain drop-shadow-[0_14px_14px_rgba(60,70,20,0.35)] ${d.cls}`}
            initial={{ opacity: 0, y: 40, rotate: d.rot - 20, scale: 0.8 }}
            animate={{ opacity: 1, y: [0, -6, 0], rotate: d.rot, scale: 1 }}
            transition={{
              opacity: { delay: d.delay, duration: 0.5 },
              scale: { delay: d.delay, type: "spring", stiffness: 90, damping: 14 },
              rotate: { delay: d.delay, type: "spring", stiffness: 90, damping: 14 },
              y: { delay: d.delay + 0.6, repeat: Infinity, duration: 3.4 + i * 0.5, ease: "easeInOut" },
            }}
          />
        ))}
      </div>

      <div className="relative mt-3">
        {signedIn && name && <p className="mb-2 text-sm font-bold text-primary">Welcome back, {name}</p>}
        <h1 className="font-serif text-[2.1rem] leading-[1.02]">
          Transform Leftovers into Culinary Masterpieces
        </h1>
        <p className="mx-auto mt-3 max-w-[300px] text-[13px] leading-relaxed text-muted-foreground">
          Snap what's left in your fridge. Pick a cuisine. Then let a voice guide you through every step.
        </p>
      </div>

      <div className="relative mt-5 space-y-2.5">
        <button type="button" onClick={onStart} className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-sm font-bold text-primary-foreground">
          {signedIn ? "Enter my kitchen" : "Enter as a guest"}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </button>
        {signedIn ? (
          <button type="button" onClick={onSaved} className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-card/60 py-3 text-sm font-semibold">
            <BookHeart className="size-4" /> My saved recipes
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => onAuth("signin")} className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card/60 py-3 text-sm font-semibold">
              <LogIn className="size-4" /> Log in
            </button>
            <button type="button" onClick={() => onAuth("signup")} className="inline-flex items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground">
              <UserPlus className="size-4" /> Create account
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
