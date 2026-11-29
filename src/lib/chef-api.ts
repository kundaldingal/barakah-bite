import { invokeFn } from "@/lib/edge";

export type Idea = {
  title: string;
  cuisine: string;
  blurb: string;
  timeMinutes: number;
  calories: number;
  difficulty: string;
  usesPantry: string[];
};

export type Recipe = {
  title: string;
  cuisine: string;
  servings: number;
  timeMinutes: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  ingredients: { name: string; qty: string; fromPantry: boolean }[];
  steps: { text: string; timerMinutes: number | null }[];
  healthNote: string;
  sdg12: string;
};

export const CUISINES: { name: string; hint: string }[] = [
  { name: "Any", hint: "Surprise me" },
  { name: "Kerala", hint: "Coconut, curry leaf, mustard" },
  { name: "Indian", hint: "Dals, sabzis, masalas" },
  { name: "Chinese", hint: "Stir-fry, steam, broth" },
  { name: "Middle Eastern", hint: "Za'atar, tahini, sumac" },
];

export const DIETS = ["Vegetarian", "Vegan", "High-protein", "Low-carb", "Gluten-free"];

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const d = await invokeFn<T & { error?: string }>("chef", body);
  if (!d || d.error) throw new Error(d?.error ?? "No reply");
  return d;
}

export type ProfilePayload = { name: string; allergies: string[]; conditions: string[]; dislikes: string[]; spice: string };

export const getIdeas = (ingredients: string[], cuisine: string, diet: string[], language: string, profile?: ProfilePayload) =>
  call<{ ideas: Idea[] }>({ action: "ideas", ingredients, cuisine, diet, language, profile });

export const getRecipe = (idea: Idea, ingredients: string[], cuisine: string, diet: string[], language: string, servings: number, profile?: ProfilePayload) =>
  call<Recipe>({ action: "recipe", idea, ingredients, cuisine, diet, language, servings, profile });

export const askCook = (
  recipe: Recipe,
  stepIndex: number,
  question: string,
  history: { role: "user" | "assistant"; content: string }[],
  language: string,
  profile?: ProfilePayload,
) => call<{ reply: string }>({ action: "ask", recipe, stepIndex, question, history, language, profile });

export const extractFromSpeech = (text: string, language: string) =>
  call<{ ingredients: string[]; cuisine: string | null }>({ action: "extract", text, language });

const imageCache = new Map<string, Promise<string>>();

/** AI-generated dish photo (cached in storage, so repeat dishes load instantly). */
export function getDishImage(title: string, cuisine: string): Promise<string> {
  const key = title.toLowerCase();
  let p = imageCache.get(key);
  if (!p) {
    p = invokeFn<{ url?: string; error?: string }>("dish-image", { title, cuisine }).then((d) => {
      if (!d?.url) throw new Error(d?.error ?? "No image");
      return d.url;
    });
    p.catch(() => imageCache.delete(key));
    imageCache.set(key, p);
  }
  return p;
}

export const scanFridge = (image: string) => call<{ ingredients: string[] }>({ action: "scan", image });

/** Downscale a photo to a small JPEG data URL before sending it. */
export function photoToDataUrl(file: File, max = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => reject(new Error("Could not read photo"));
    img.src = url;
  });
}
