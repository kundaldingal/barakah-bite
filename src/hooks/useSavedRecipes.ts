import { useCallback, useEffect, useState } from "react";
import type { Recipe } from "@/lib/chef-api";
import { getSupabase } from "@/lib/supabase-client";

const KEY = "barakah-bite-saved";

/** userId: string = signed-in (saved in the account), null = guest (this browser), undefined = not known yet. */
export function useSavedRecipes(userId: string | null | undefined) {
  const [saved, setSaved] = useState<Recipe[]>([]);

  useEffect(() => {
    if (userId === undefined) return;
    if (userId) {
      let live = true;
      getSupabase()
        ?.from("saved_recipes")
        .select("recipe")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .then(({ data }) => live && setSaved((data ?? []).map((r) => r.recipe as Recipe)));
      return () => {
        live = false;
      };
    }
    try {
      setSaved(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
    } catch {
      setSaved([]);
    }
  }, [userId]);

  const isSaved = useCallback((r: Recipe) => saved.some((s) => s.title === r.title), [saved]);

  const toggle = (r: Recipe) => {
    const removing = isSaved(r);
    const next = removing ? saved.filter((s) => s.title !== r.title) : [r, ...saved];
    setSaved(next);
    if (userId) {
      const sb = getSupabase();
      if (!sb) return;
      if (removing) void sb.from("saved_recipes").delete().eq("user_id", userId).eq("title", r.title);
      else void sb.from("saved_recipes").upsert({ user_id: userId, title: r.title, recipe: r }, { onConflict: "user_id,title" });
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage full or blocked */
    }
  };

  return { saved, isSaved, toggle };
}
