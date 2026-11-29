import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Loader2, Minus, Plus, ShieldCheck, X } from "lucide-react";
import { CUISINES } from "@/lib/chef-api";
import { emptyProfile, type Profile, type Spice } from "@/hooks/useProfile";
import { LogoMark } from "./shared";

const ALLERGIES = ["Peanuts", "Tree nuts", "Milk / dairy", "Eggs", "Gluten / wheat", "Soy", "Fish", "Shellfish", "Sesame", "Mustard"];
const CONDITIONS = ["Diabetes", "High blood pressure", "High cholesterol", "Heart condition", "Kidney issues", "Thyroid / PCOS", "Pregnancy", "Acid reflux / IBS", "Gout", "Coeliac disease"];
const DIETS = ["Vegetarian", "Vegan", "Halal", "Jain", "Pescatarian", "High-protein", "Low-carb", "Gluten-free"];
const SPICES: { v: Spice; l: string }[] = [
  { v: "mild", l: "Mild" },
  { v: "medium", l: "Medium" },
  { v: "hot", l: "Hot" },
];

function ChipPicker({ options, value, onChange, placeholder }: { options: string[]; value: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [custom, setCustom] = useState("");
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]);
  const extras = value.filter((v) => !options.includes(v));
  const add = () => {
    const v = custom.trim();
    if (v && !value.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...value, v]);
    setCustom("");
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {[...options, ...extras].map((o) => {
          const on = value.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(o)}
              className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"
              }`}
            >
              {on && (extras.includes(o) ? <X className="size-3.5" /> : <Check className="size-3.5" />)}
              {o}
            </button>
          );
        })}
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          value={custom}
          onChange={(e) => setCustom(e.currentTarget.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          maxLength={40}
          className="min-w-0 flex-1 rounded-full border border-border bg-card px-4 py-2.5 text-sm outline-none focus:border-primary"
        />
        <button type="submit" aria-label="Add" className="grid size-10 place-items-center rounded-full bg-accent text-accent-foreground">
          <Plus className="size-4" />
        </button>
      </form>
    </div>
  );
}

type Props = { initial?: Profile | null; onSave: (p: Profile) => Promise<void>; onCancel?: () => void };

export function Onboarding({ initial, onSave, onCancel }: Props) {
  const editing = !!initial?.onboarded;
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(initial ?? emptyProfile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));
  const LAST = 4;

  const canNext = step !== 0 || p.displayName.trim().length > 0;

  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave({ ...p, displayName: p.displayName.trim(), onboarded: true });
    } catch {
      setError("Couldn't save just now. Please try again.");
      setSaving(false);
    }
  };

  const titles = [
    ["What should I call you?", "I'll greet you by name and use it when I guide you through a recipe."],
    ["Any food allergies?", "I'll keep these out of every recipe, including hidden sources like ghee or soy sauce."],
    ["Health conditions I should know about?", "I'll adapt salt, sugar and fat in your recipes."],
    ["How do you like to eat?", "Pick any diets, name foods you dislike, and set your spice level."],
    ["Almost there", "Your favourite cuisines and how many you usually cook for."],
  ];

  return (
    <div className="grid-bg flex h-full flex-col bg-background text-foreground">
      <header className="flex items-center justify-between px-5 pb-2 pt-5">
        <span className="flex items-center gap-2 text-sm font-bold">
          <LogoMark size={34} /> {editing ? "Edit preferences" : "Set up your kitchen"}
        </span>
        {onCancel && (
          <button type="button" onClick={onCancel} aria-label="Cancel" className="grid size-9 place-items-center rounded-full border border-border bg-card">
            <X className="size-4" />
          </button>
        )}
      </header>

      <div className="flex gap-1 px-5" aria-label={`Step ${step + 1} of ${LAST + 1}`}>
        {Array.from({ length: LAST + 1 }).map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />
        ))}
      </div>

      <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex-1 overflow-y-auto px-5 pb-4 pt-6">
        <h2 className="font-serif text-[1.9rem] leading-[1.05]">{titles[step][0]}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{titles[step][1]}</p>

        <div className="mt-6">
          {step === 0 && (
            <input
              autoFocus
              value={p.displayName}
              onChange={(e) => set("displayName", e.currentTarget.value)}
              maxLength={30}
              placeholder="Your first name or nickname"
              aria-label="What should I call you?"
              className="w-full rounded-2xl border border-border bg-card px-4 py-3.5 text-lg font-semibold outline-none focus:border-primary"
            />
          )}
          {step === 1 && (
            <ChipPicker options={ALLERGIES} value={p.allergies} onChange={(v) => set("allergies", v)} placeholder="Another allergy, e.g. kiwi" />
          )}
          {step === 2 && (
            <>
              <ChipPicker options={CONDITIONS} value={p.conditions} onChange={(v) => set("conditions", v)} placeholder="Another condition" />
              <p className="mt-4 flex items-start gap-2 rounded-2xl border border-border bg-card p-3 text-xs leading-snug text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                Only you can see this. Recipes are general guidance, not medical advice, so please follow your doctor's plan.
              </p>
            </>
          )}
          {step === 3 && (
            <div className="space-y-5">
              <ChipPicker options={DIETS} value={p.diet} onChange={(v) => set("diet", v)} placeholder="Another diet" />
              <div>
                <p className="eyebrow !text-[10px]">Foods you dislike</p>
                <div className="mt-2">
                  <ChipPicker options={[]} value={p.dislikes} onChange={(v) => set("dislikes", v)} placeholder="e.g. bitter gourd" />
                </div>
              </div>
              <div>
                <p className="eyebrow !text-[10px]">Spice level</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {SPICES.map((s) => (
                    <button
                      key={s.v}
                      type="button"
                      aria-pressed={p.spice === s.v}
                      onClick={() => set("spice", s.v)}
                      className={`rounded-full border py-2 text-sm font-semibold ${p.spice === s.v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
                    >
                      {s.l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {step === 4 && (
            <div className="space-y-6">
              <ChipPicker options={CUISINES.map((c) => c.name).filter((c) => c !== "Any")} value={p.cuisines} onChange={(v) => set("cuisines", v)} placeholder="Another cuisine" />
              <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
                <div>
                  <p className="text-sm font-bold">Usually cooking for</p>
                  <p className="text-xs text-muted-foreground">people</p>
                </div>
                <div className="flex items-center gap-3">
                  <button type="button" aria-label="Fewer" disabled={p.servings <= 1} onClick={() => set("servings", p.servings - 1)} className="grid size-9 place-items-center rounded-full border border-border disabled:opacity-30">
                    <Minus className="size-4" />
                  </button>
                  <span className="w-6 text-center font-serif text-2xl">{p.servings}</span>
                  <button type="button" aria-label="More" disabled={p.servings >= 12} onClick={() => set("servings", p.servings + 1)} className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-30">
                    <Plus className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl border border-destructive/40 bg-card px-3 py-2 text-xs">{error}</p>}
      </motion.div>

      <div className="flex items-center gap-3 border-t border-border bg-card px-5 py-3">
        <button type="button" onClick={() => setStep((s) => s - 1)} disabled={step === 0} aria-label="Back" className="grid size-12 place-items-center rounded-full border border-border disabled:opacity-30">
          <ArrowLeft className="size-5" />
        </button>
        {step < LAST ? (
          <button type="button" onClick={() => setStep((s) => s + 1)} disabled={!canNext} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-sm font-bold text-primary-foreground disabled:opacity-40">
            {step > 0 && step < 3 && !(step === 1 ? p.allergies.length : p.conditions.length) ? "None, continue" : "Continue"} <ArrowRight className="size-4" />
          </button>
        ) : (
          <button type="button" onClick={finish} disabled={saving} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-sm font-bold text-accent-foreground disabled:opacity-60">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {editing ? "Save changes" : "Finish setup"}
          </button>
        )}
      </div>
    </div>
  );
}
