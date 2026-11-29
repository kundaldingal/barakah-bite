import { useId, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Plus, Search, X } from "lucide-react";
import { INGREDIENTS } from "@/lib/ingredients";

type Props = { pantry: string[]; onAdd: (name: string) => void; onRemove: (name: string) => void };

export function IngredientSearch({ pantry, onAdd, onRemove }: Props) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const term = q.trim().toLowerCase();
  const taken = useMemo(() => new Set(pantry.map((p) => p.toLowerCase())), [pantry]);
  const results = useMemo(() => {
    if (!term) return [];
    const pool = INGREDIENTS.filter((i) => !taken.has(i.toLowerCase()) && i.toLowerCase().includes(term));
    pool.sort((a, b) => Number(b.toLowerCase().startsWith(term)) - Number(a.toLowerCase().startsWith(term)));
    return pool.slice(0, 7);
  }, [term, taken]);
  const exact = INGREDIENTS.some((i) => i.toLowerCase() === term) || taken.has(term);
  const options = term && !exact ? [...results, `__custom__${q.trim()}`] : results;

  const choose = (v: string) => {
    onAdd(v.startsWith("__custom__") ? v.slice(10) : v);
    setQ("");
    setActive(0);
  };

  return (
    <section aria-label="Ingredients">
      <p className="eyebrow !text-[10px]">Your ingredients{pantry.length ? ` · ${pantry.length}` : ""}</p>

      <div className="relative mt-2">
        <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 focus-within:border-primary">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            role="combobox"
            aria-expanded={open && options.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            value={q}
            onChange={(e) => {
              setQ(e.currentTarget.value);
              setActive(0);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 120)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, options.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (options[active]) choose(options[active]);
              } else if (e.key === "Escape") setOpen(false);
            }}
            placeholder="Search ingredients: paneer, curry leaves…"
            aria-label="Search ingredients"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {q && (
            <button type="button" aria-label="Clear search" onClick={() => setQ("")}>
              <X className="size-4 text-muted-foreground" />
            </button>
          )}
        </div>

        {open && options.length > 0 && (
          <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
            {options.map((o, i) => {
              const custom = o.startsWith("__custom__");
              const label = custom ? o.slice(10) : o;
              return (
                <li key={o} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(o)}
                    onMouseEnter={() => setActive(i)}
                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm ${i === active ? "bg-secondary" : ""}`}
                  >
                    <span>
                      {custom ? <>Add “<strong>{label}</strong>”</> : label}
                    </span>
                    <Plus className="size-4 text-primary" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {pantry.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {pantry.map((p) => (
            <motion.button
              layout
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              key={p}
              type="button"
              onClick={() => onRemove(p)}
              aria-label={`Remove ${p}`}
              className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground"
            >
              {p} <X className="size-3" />
            </motion.button>
          ))}
        </div>
      )}
    </section>
  );
}
