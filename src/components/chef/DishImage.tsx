import { useEffect, useState } from "react";
import { ChefHat } from "lucide-react";
import { getDishImage } from "@/lib/chef-api";

export function DishImage({ title, cuisine, className = "" }: { title: string; cuisine: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setUrl(null);
    setFailed(false);
    getDishImage(title, cuisine)
      .then((u) => live && setUrl(u))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [title, cuisine]);

  return (
    <div className={`relative overflow-hidden bg-secondary ${className}`}>
      {url ? (
        <img src={url} alt={title} className="size-full object-cover" />
      ) : (
        <div className={`grid size-full place-items-center text-muted-foreground ${failed ? "" : "animate-pulse"}`}>
          <div className="text-center">
            <ChefHat className="mx-auto size-6" />
            {!failed && <p className="mt-1 text-[10px] font-semibold uppercase tracking-widest">Plating…</p>}
          </div>
        </div>
      )}
    </div>
  );
}
