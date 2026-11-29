import { createFileRoute } from "@tanstack/react-router";
import { Camera, Mic, Recycle, Globe2 } from "lucide-react";
import { ChefApp } from "@/components/chef/ChefApp";
import logo from "@/assets/barakah-bite-logo.png";

export const Route = createFileRoute("/")({
  component: HomePage,
});

const points = [
  { icon: Camera, t: "Snap your fridge", d: "AI vision spots what's inside, no typing." },
  { icon: Mic, t: "A voice that cooks with you", d: "Pick a dish by voice, then say next, repeat or ask anything mid-step." },
  { icon: Globe2, t: "Kerala to Cairo", d: "Kerala, Indian, Chinese and Middle Eastern recipes, with full nutrition." },
  { icon: Recycle, t: "Built for SDG 12", d: "Every recipe shows how it cuts food waste." },
];

function HomePage() {
  return (
    <main className="min-h-[100svh] grid-bg bg-background lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-8 lg:px-16">
      <section className="hidden px-2 lg:block">
        <img src={logo} alt="Barakah Bite" className="-ml-6 -mt-6 size-56 object-contain mix-blend-multiply" />
        <h1 className="display -mt-4 text-[clamp(3rem,6vw,5.5rem)] font-bold leading-[0.95]">
          Every leftover
          <br />
          <span className="text-[oklch(0.5_0.1_80)]">deserves a second life.</span>
        </h1>
        <p className="lede mt-6 max-w-md">
          Barakah Bite is an AI voice kitchen guide that turns what's left in your fridge into healthy meals, then talks you through every step.
        </p>
        <ul className="mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
          {points.map((p) => (
            <li key={p.t} className="flex items-start gap-3 rounded-3xl border border-border bg-card/60 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-accent">
                <p.icon className="size-5" />
              </span>
              <div>
                <p className="font-semibold leading-tight">{p.t}</p>
                <p className="text-sm text-muted-foreground">{p.d}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex justify-center lg:py-10">
        <div className="h-[100svh] w-full overflow-hidden bg-background lg:h-[800px] lg:max-h-[94svh] lg:w-[390px] lg:rounded-[2.75rem] lg:border-[10px] lg:border-foreground lg:shadow-[0_40px_90px_-30px_oklch(0.29_0.045_125/0.55)]">
          <ChefApp />
        </div>
      </section>
    </main>
  );
}
