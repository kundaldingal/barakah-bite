import { BookmarkX, Clock, Flame } from "lucide-react";
import type { Recipe } from "@/lib/chef-api";
import { DishImage } from "./DishImage";

export function SavedScreen({ saved, onOpen, onRemove, onHome }: { saved: Recipe[]; onOpen: (r: Recipe) => void; onRemove: (r: Recipe) => void; onHome: () => void }) {
  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      <div>
        <p className="eyebrow !text-[10px]">Your cookbook</p>
        <h2 className="font-serif text-[1.7rem] font-bold leading-tight">Saved recipes</h2>
      </div>
      {saved.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-secondary p-8 text-center">
          <p className="font-serif text-xl font-bold">Nothing saved yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Tap the bookmark on any recipe to keep it here.</p>
          <button type="button" onClick={onHome} className="mt-4 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
            Find a recipe
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {saved.map((r) => (
            <li key={r.title} className="flex items-stretch gap-2">
              <button type="button" onClick={() => onOpen(r)} className="flex flex-1 gap-3 rounded-2xl border border-border bg-card p-2.5 text-left hover:border-primary">
                <DishImage title={r.title} cuisine={r.cuisine} className="size-20 shrink-0 rounded-xl" />
                <span className="min-w-0 flex-1">
                <span className="rounded-full bg-accent/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">{r.cuisine}</span>
                <span className="mt-1 block font-serif text-lg font-bold leading-tight">{r.title}</span>
                <span className="mt-1 flex gap-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Clock className="size-3" /> {r.timeMinutes} min</span>
                  <span className="inline-flex items-center gap-1"><Flame className="size-3" /> {r.calories} kcal</span>
                </span>
                </span>
              </button>
              <button type="button" onClick={() => onRemove(r)} aria-label={`Remove ${r.title}`} className="grid w-11 place-items-center rounded-2xl border border-border bg-card">
                <BookmarkX className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
