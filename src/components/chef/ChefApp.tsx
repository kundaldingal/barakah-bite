import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BookHeart, Home, Loader2, UserRound } from "lucide-react";
import { getIdeas, getRecipe, type Idea, type ProfilePayload, type Recipe } from "@/lib/chef-api";
import { useSavedRecipes } from "@/hooks/useSavedRecipes";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { authUrl } from "@/lib/auth-return";
import { setVoiceLang } from "@/lib/voice";
import { langInfo, type LangCode } from "@/lib/i18n";
import { Wordmark } from "./shared";
import { WelcomeScreen } from "./WelcomeScreen";
import { HomeScreen } from "./HomeScreen";
import { OptionsScreen } from "./OptionsScreen";
import { CookScreen } from "./CookScreen";
import { SavedScreen } from "./SavedScreen";
import { ProfileScreen } from "./ProfileScreen";
import { Onboarding } from "./Onboarding";

type Screen = "welcome" | "home" | "options" | "loading" | "cook" | "saved" | "me" | "edit";

export function ChefApp() {
  const { user, ready, signOut } = useAuth();
  const { profile, loading: profLoading, save } = useProfile(user?.id);
  const { saved, isSaved, toggle } = useSavedRecipes(ready ? (user?.id ?? null) : undefined);

  const [screen, setScreen] = useState<Screen>("welcome");
  const [pantry, setPantry] = useState<string[]>([]);
  const [cuisine, setCuisine] = useState("Any");
  const [diet, setDiet] = useState<string[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [finding, setFinding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dish, setDish] = useState("");
  const [servings, setServings] = useState(2);
  const [lang] = useState<LangCode>("en");

  useEffect(() => setVoiceLang(langInfo(lang).bcp), [lang]);

  // Returning from the sign-in page: skip the welcome screen.
  useEffect(() => {
    if (sessionStorage.getItem("bb-from-auth")) {
      sessionStorage.removeItem("bb-from-auth");
      setScreen("home");
    }
  }, []);

  // Start from this cook's own defaults.
  useEffect(() => {
    if (!profile) return;
    setServings(profile.servings);
    if (profile.cuisines.length === 1) setCuisine(profile.cuisines[0]);
  }, [profile]);

  const goAuth = (mode: "signin" | "signup") => {
    sessionStorage.setItem("bb-from-auth", "1");
    window.location.assign(authUrl("/", undefined, mode === "signup" ? { mode: "signup" } : undefined));
  };

  const payload: ProfilePayload | undefined = useMemo(
    () =>
      profile
        ? { name: profile.displayName, allergies: profile.allergies, conditions: profile.conditions, dislikes: profile.dislikes, spice: profile.spice }
        : undefined,
    [profile],
  );
  const effectiveDiet = useMemo(() => [...new Set([...diet, ...(profile?.diet ?? [])])], [diet, profile]);
  const needsOnboarding = ready && !!user && !profLoading && (!profile || !profile.onboarded);

  const find = async () => {
    setFinding(true);
    setError(null);
    try {
      const r = await getIdeas(pantry, cuisine, effectiveDiet, langInfo(lang).api, payload);
      setIdeas(r.ideas);
      setScreen("options");
    } catch {
      setError("Couldn't fetch ideas right now. Please try again.");
    } finally {
      setFinding(false);
    }
  };

  const pick = async (idea: Idea) => {
    setDish(idea.title);
    setScreen("loading");
    try {
      const r = await getRecipe(idea, pantry, cuisine, effectiveDiet, langInfo(lang).api, servings, payload);
      // Keep the idea's title so its dish photo is already cached.
      setRecipe({ ...r, title: idea.title });
      setScreen("cook");
    } catch {
      setError("Couldn't write that recipe. Please pick again.");
      setScreen("options");
    }
  };

  if (screen === "welcome") {
    return (
      <WelcomeScreen
        signedIn={!!user}
        name={profile?.displayName}
        onStart={() => setScreen("home")}
        onSaved={() => setScreen("saved")}
        onAuth={goAuth}
      />
    );
  }

  if (!ready || (!!user && profLoading)) {
    return (
      <div className="grid h-full place-items-center bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (needsOnboarding || screen === "edit") {
    return (
      <Onboarding
        initial={profile}
        onSave={async (p) => {
          await save(p);
          setScreen("home");
        }}
        onCancel={screen === "edit" ? () => setScreen("me") : undefined}
      />
    );
  }

  const tab = screen === "saved" ? "saved" : screen === "me" ? "me" : "home";
  return (
    <div className="grid-bg flex h-full flex-col bg-background text-foreground">
      <header className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <button type="button" onClick={() => setScreen("home")} aria-label="Barakah Bite home">
          <Wordmark />
        </button>
        <button type="button" onClick={() => setScreen("home")} aria-label="Go to home" className="grid size-9 place-items-center rounded-full border border-border bg-card">
          <Home className="size-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div key={screen} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="min-h-full">
            {screen === "home" && (
              <HomeScreen
                name={profile?.displayName}
                avoiding={[...(profile?.allergies ?? []), ...(profile?.conditions ?? [])]}
                servings={servings}
                onServings={setServings}
                lang={lang}
                onLang={() => {}}
                pantry={pantry}
                setPantry={setPantry}
                cuisine={cuisine}
                setCuisine={setCuisine}
                diet={diet}
                setDiet={setDiet}
                onFind={find}
                finding={finding}
                error={error}
              />
            )}
            {screen === "options" && (
              <>
                <OptionsScreen ideas={ideas} onPick={pick} lang={lang} name={profile?.displayName} />
                {error && <p role="alert" className="mx-4 mb-4 rounded-xl border border-destructive/40 bg-card px-3 py-2 text-xs">{error}</p>}
              </>
            )}
            {screen === "loading" && (
              <div className="grid min-h-[60vh] place-items-center px-8 text-center">
                <div>
                  <Loader2 className="mx-auto size-10 animate-spin text-accent" />
                  <p className="mt-4 font-serif text-2xl">Writing {dish}…</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {profile && (profile.allergies.length || profile.conditions.length)
                      ? "Checking it against your allergies and health needs."
                      : "Measuring, seasoning and counting calories."}
                  </p>
                </div>
              </div>
            )}
            {screen === "cook" && recipe && (
              <CookScreen key={recipe.title} lang={lang} profile={payload} recipe={recipe} saved={isSaved(recipe)} onToggleSave={() => toggle(recipe)} />
            )}
            {screen === "saved" && (
              <SavedScreen
                saved={saved}
                onHome={() => setScreen("home")}
                onRemove={toggle}
                onOpen={(r) => {
                  setRecipe(r);
                  setScreen("cook");
                }}
              />
            )}
            {screen === "me" && (
              <ProfileScreen
                email={user?.email ?? null}
                profile={profile}
                onEdit={() => setScreen("edit")}
                onAuth={goAuth}
                onSignOut={async () => {
                  await signOut();
                  setPantry([]);
                  setRecipe(null);
                  setScreen("welcome");
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <nav className="grid grid-cols-3 border-t border-border bg-card" aria-label="Main">
        {[
          { id: "home", label: "Home", Icon: Home },
          { id: "saved", label: `Saved${saved.length ? ` (${saved.length})` : ""}`, Icon: BookHeart },
          { id: "me", label: user ? "Me" : "Log in", Icon: UserRound },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setScreen(t.id as Screen)}
            aria-current={tab === t.id ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${tab === t.id ? "text-primary" : "text-muted-foreground"}`}
          >
            <t.Icon className={`size-5 ${tab === t.id ? "text-primary" : ""}`} />
            {t.label}
            <span className={`h-0.5 w-6 rounded-full ${tab === t.id ? "bg-accent" : "bg-transparent"}`} />
          </button>
        ))}
      </nav>
    </div>
  );
}
