import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-client";

export type Spice = "mild" | "medium" | "hot";

export type Profile = {
  displayName: string;
  allergies: string[];
  conditions: string[];
  diet: string[];
  dislikes: string[];
  cuisines: string[];
  spice: Spice;
  servings: number;
  onboarded: boolean;
};

export const emptyProfile: Profile = {
  displayName: "",
  allergies: [],
  conditions: [],
  diet: [],
  dislikes: [],
  cuisines: [],
  spice: "medium",
  servings: 2,
  onboarded: false,
};

const fromRow = (r: any): Profile => ({
  displayName: r.display_name ?? "",
  allergies: r.allergies ?? [],
  conditions: r.conditions ?? [],
  diet: r.diet ?? [],
  dislikes: r.dislikes ?? [],
  cuisines: r.cuisines ?? [],
  spice: (r.spice as Spice) ?? "medium",
  servings: r.servings ?? 2,
  onboarded: !!r.onboarded,
});

const toRow = (userId: string, p: Profile) => ({
  user_id: userId,
  display_name: p.displayName,
  allergies: p.allergies,
  conditions: p.conditions,
  diet: p.diet,
  dislikes: p.dislikes,
  cuisines: p.cuisines,
  spice: p.spice,
  servings: p.servings,
  onboarded: p.onboarded,
  updated_at: new Date().toISOString(),
});

/** Loads and saves the signed-in cook's private preferences. */
export function useProfile(userId?: string | null) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setLoadedFor(null);
      return;
    }
    let live = true;
    const sb = getSupabase();
    if (!sb) {
      setLoadedFor(userId);
      return;
    }
    sb.from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!live) return;
        setProfile(data ? fromRow(data) : null);
        setLoadedFor(userId);
      });
    return () => {
      live = false;
    };
  }, [userId]);

  const save = useCallback(
    async (p: Profile) => {
      const sb = getSupabase();
      if (!sb || !userId) throw new Error("Not signed in");
      const { error } = await sb.from("profiles").upsert(toRow(userId, p));
      if (error) throw error;
      setProfile(p);
    },
    [userId],
  );

  return { profile, loading: !!userId && loadedFor !== userId, save };
}
