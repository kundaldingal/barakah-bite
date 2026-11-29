import { createFileRoute } from "@tanstack/react-router";
import AuthPage from "@/components/auth/AuthPage";
import logo from "@/assets/barakah-bite-logo.png";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — Barakah Bite" }] }),
  component: () => (
    <AuthPage
      logo={logo}
      tagline="Your kitchen, your rules. Recipes that avoid your allergies and respect your health, guided by voice."
    />
  ),
});
