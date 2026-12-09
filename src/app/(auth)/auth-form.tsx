"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { signIn, signUp, type AuthState } from "./actions";

const copy = {
  "sign-up": {
    title: "Start with an account",
    submit: "Sign up",
    pending: "Signing up…",
    other: {
      text: "Already have an account?",
      link: "Sign in",
      href: "/sign-in",
    },
  },
  "sign-in": {
    title: "Welcome back",
    submit: "Sign in",
    pending: "Signing in…",
    other: { text: "New to Usuals?", link: "Sign up", href: "/sign-up" },
  },
} as const;

const initialState: AuthState = {};

export function AuthForm({ mode }: { mode: keyof typeof copy }) {
  const [state, formAction, pending] = useActionState(
    mode === "sign-up" ? signUp : signIn,
    initialState,
  );
  const { title, submit, pending: pendingLabel, other } = copy[mode];
  // Where they were headed when they were asked to sign in, if anywhere.
  const next = useSearchParams().get("next");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-display-lg text-ink">{title}</h1>

      {/* Always in the page, so a screen reader hears what arrives in it. */}
      <div role="alert">
        {state.message && (
          <p
            className={
              state.notice
                ? "rounded-md bg-card p-3 text-sm text-ink"
                : "rounded-md bg-danger-tint p-3 text-sm text-danger"
            }
          >
            {state.message}
          </p>
        )}
      </div>

      <form action={formAction} noValidate className="flex flex-col gap-5">
        {next && <input type="hidden" name="next" value={next} />}
        {mode === "sign-up" && (
          <TextField
            label="Your name"
            name="displayName"
            autoComplete="name"
            maxLength={60}
            required
            defaultValue={state.values?.displayName}
            error={state.errors?.displayName}
            hint="What your clubs will see."
          />
        )}
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          error={state.errors?.email}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete={
            mode === "sign-up" ? "new-password" : "current-password"
          }
          required
          error={state.errors?.password}
          hint={mode === "sign-up" ? "At least 8 characters." : undefined}
        />
        <Button type="submit" disabled={pending}>
          {pending ? pendingLabel : submit}
        </Button>
      </form>

      <p className="text-sm text-ink-2">
        {other.text}{" "}
        <Link
          href={
            next ? `${other.href}?next=${encodeURIComponent(next)}` : other.href
          }
          className="font-semibold text-club-ink underline underline-offset-2 outline-offset-2 outline-club-ink focus-visible:outline-2"
        >
          {other.link}
        </Link>
      </p>
    </div>
  );
}
