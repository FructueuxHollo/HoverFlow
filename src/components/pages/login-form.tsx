"use client";

import { LoaderCircle, MailCheck } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Logo } from "../layout/logo";
import { Button } from "../ui/button";
import { Input, Label } from "../ui/input";
import { PasswordInput } from "../ui/password-input";
import { Segmented } from "../ui/segmented";

type Mode = "signin" | "signup";

const ERRORS: Record<string, string> = {
  "Invalid login credentials": "E-mail ou mot de passe incorrect.",
  "Email not confirmed": "Confirme d'abord ton adresse e-mail grâce au lien reçu.",
  "User already registered": "Un compte existe déjà avec cette adresse.",
};

export function LoginForm() {
  const [mode, setMode] = React.useState<Mode>("signin");
  const [firstName, setFirstName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState<string | null>(null);

  if (!isSupabaseConfigured) {
    return (
      <Shell>
        <h1 className="text-xl font-semibold tracking-tight">Mode local</h1>
        <p className="mt-2 text-sm text-muted">
          Supabase n&apos;est pas encore configuré : HoverFlow fonctionne sans compte et garde tes données dans ce
          navigateur.
        </p>
        <Button asChild variant="primary" className="mt-6 w-full" size="lg">
          <Link href="/">Ouvrir HoverFlow</Link>
        </Button>
      </Shell>
    );
  }

  const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = getSupabaseBrowserClient();
    const result =
      mode === "signin"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: redirectTo, data: { first_name: firstName.trim() } },
          });
    setBusy(false);
    if (result.error) return setError(ERRORS[result.error.message] ?? result.error.message);
    if (mode === "signup" && !result.data.session) return setSent("Un e-mail de confirmation vient de t'être envoyé.");
    window.location.replace("/");
  };

  const magicLink = async () => {
    if (!email) return setError("Saisis ton adresse e-mail.");
    setBusy(true);
    setError(null);
    const { error: err } = await getSupabaseBrowserClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });
    setBusy(false);
    if (err) return setError(err.message);
    setSent("Un lien de connexion vient de t'être envoyé.");
  };

  if (sent) {
    return (
      <Shell>
        <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
          <MailCheck className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Vérifie ta boîte mail</h1>
        <p className="mt-2 text-sm text-muted">
          {sent} Ouvre-le sur cet appareil pour te connecter ({email}).
        </p>
        <Button variant="ghost" className="mt-6" onClick={() => setSent(null)}>
          Retour
        </Button>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="text-xl font-semibold tracking-tight">{mode === "signin" ? "Bon retour !" : "Crée ton compte"}</h1>
      <p className="mt-1 text-sm text-muted">Retrouve tes tâches sur ton PC et ton téléphone.</p>
      <Segmented
        className="mt-6"
        value={mode}
        onChange={(m) => {
          setMode(m);
          setError(null);
        }}
        ariaLabel="Connexion ou inscription"
        options={[
          { value: "signin", label: "Connexion" },
          { value: "signup", label: "Inscription" },
        ]}
      />
      <form className="mt-5 space-y-4" onSubmit={submit}>
        {mode === "signup" ? (
          <div className="space-y-1.5">
            <Label htmlFor="first-name">Prénom</Label>
            <Input
              id="first-name"
              autoComplete="given-name"
              required
              maxLength={60}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="h-10"
            />
          </div>
        ) : null}
        <div className="space-y-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Mot de passe</Label>
          <PasswordInput
            id="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10"
          />
          {mode === "signup" ? <p className="text-xs text-subtle">8 caractères minimum.</p> : null}
        </div>
        {error ? (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
          {busy ? <LoaderCircle className="animate-spin" /> : null}
          {mode === "signin" ? "Se connecter" : "Créer mon compte"}
        </Button>
      </form>
      {mode === "signin" ? (
        <Button variant="ghost" className="mt-2 w-full" onClick={magicLink} disabled={busy}>
          Recevoir un lien de connexion par e-mail
        </Button>
      ) : null}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-accent/15 blur-3xl"
      />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex items-center justify-center gap-2.5">
          <Logo className="size-9" />
          <span className="text-lg font-semibold tracking-tight">HoverFlow</span>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-lift">{children}</div>
      </div>
    </main>
  );
}
