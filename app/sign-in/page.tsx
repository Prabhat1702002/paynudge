"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    setBusy(true);
    setError("");
    setNotice("");

    const supabase = createClient();
    const { data, error: authError } =
      mode === "signin"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { full_name: String(form.get("name")).trim() },
              emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/auth/confirm`,
            },
          });

    if (authError) {
      setError(authError.message);
      setBusy(false);
      return;
    }
    if (!data.session) {
      setNotice("Check your inbox to confirm your email, then sign in.");
      setMode("signin");
      setBusy(false);
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-4">
      <div className="pointer-events-none absolute -top-40 h-96 w-[40rem] rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/50 p-6">
          <h1 className="text-lg font-semibold tracking-tight">
            {mode === "signin" ? "Sign in to your account" : "Create your account"}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">Get paid without the awkward follow-ups.</p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <label className="label">
                Your name or agency
                <input name="name" required maxLength={80} autoComplete="name" className="field" />
              </label>
            )}
            <label className="label">
              Email
              <input name="email" type="email" required autoComplete="email" className="field" />
            </label>
            <label className="label">
              Password
              <input
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                className="field"
              />
            </label>
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            {notice && <p role="status" className="text-sm text-emerald-400">{notice}</p>}
            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy && <LoaderCircle className="size-4 animate-spin" />}
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
        </div>
        <p className="mt-4 text-center text-sm text-zinc-500">
          {mode === "signin" ? "New to PayNudge?" : "Already have an account?"}{" "}
          <button
            type="button"
            className="font-medium text-emerald-400 hover:text-emerald-300"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError("");
            }}
          >
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </main>
  );
}
