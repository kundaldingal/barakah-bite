import { LogIn, LogOut, Pencil, ShieldAlert, UserPlus, Users } from "lucide-react";
import type { Profile } from "@/hooks/useProfile";

function Group({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div>
      <p className="eyebrow !text-[10px]">{title}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {items.length ? (
          items.map((i) => (
            <span key={i} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">{i}</span>
          ))
        ) : (
          <span className="text-xs text-muted-foreground">{empty}</span>
        )}
      </div>
    </div>
  );
}

type Props = {
  email?: string | null;
  profile: Profile | null;
  onEdit: () => void;
  onSignOut: () => void;
  onAuth: (mode: "signin" | "signup") => void;
};

export function ProfileScreen({ email, profile, onEdit, onSignOut, onAuth }: Props) {
  if (!email) {
    return (
      <div className="space-y-4 px-4 pb-6 pt-4">
        <div>
          <p className="eyebrow !text-[10px]">Account</p>
          <h2 className="font-serif text-[1.7rem] leading-tight">You're cooking as a guest</h2>
        </div>
        <ul className="space-y-2 rounded-3xl border border-border bg-card p-4 text-sm">
          <li className="flex gap-2"><ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" /> Recipes that avoid your allergies and suit your health</li>
          <li className="flex gap-2"><Users className="mt-0.5 size-4 shrink-0 text-primary" /> Your own account, with your own name and taste</li>
          <li className="flex gap-2"><LogIn className="mt-0.5 size-4 shrink-0 text-primary" /> Saved recipes that follow you to any device</li>
        </ul>
        <button type="button" onClick={() => onAuth("signup")} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-sm font-bold text-primary-foreground">
          <UserPlus className="size-4" /> Create an account
        </button>
        <button type="button" onClick={() => onAuth("signin")} className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-card py-3 text-sm font-semibold">
          <LogIn className="size-4" /> Log in
        </button>
      </div>
    );
  }

  const name = profile?.displayName || email.split("@")[0];
  return (
    <div className="space-y-5 px-4 pb-6 pt-4">
      <div className="flex items-center gap-3">
        <span className="grid size-16 place-items-center rounded-full bg-primary font-serif text-3xl text-accent">{name[0]?.toUpperCase()}</span>
        <div className="min-w-0">
          <h2 className="truncate font-serif text-[1.6rem] leading-tight">{name}</h2>
          <p className="truncate text-xs text-muted-foreground">{email}</p>
        </div>
      </div>

      <section className="space-y-4 rounded-3xl border border-border bg-card p-4" aria-label="Your preferences">
        <Group title="Allergies" items={profile?.allergies ?? []} empty="None added" />
        <Group title="Health conditions" items={profile?.conditions ?? []} empty="None added" />
        <Group title="Diet" items={profile?.diet ?? []} empty="No restrictions" />
        <Group title="Dislikes" items={profile?.dislikes ?? []} empty="None added" />
        <Group title="Favourite cuisines" items={profile?.cuisines ?? []} empty="Everything" />
        <Group title="Cooking style" items={profile ? [`${profile.spice} spice`, `Cooks for ${profile.servings}`] : []} empty="" />
      </section>

      <button type="button" onClick={onEdit} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-sm font-bold text-primary-foreground">
        <Pencil className="size-4" /> Edit preferences
      </button>
      <button type="button" onClick={onSignOut} className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-card py-3 text-sm font-semibold">
        <LogOut className="size-4" /> Switch account or log out
      </button>
    </div>
  );
}
