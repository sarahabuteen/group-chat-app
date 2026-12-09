"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import {
  requestReset,
  resetPassword,
  signIn,
  signUp,
  type AuthState,
} from "./actions";

type Field = "displayName" | "email" | "password";

// The four forms of an account: each is a title, some of the same three
// fields, and a link to the form you might have wanted instead.
const forms = {
  "sign-up": {
    title: "Start with an account",
    intro: undefined,
    action: signUp,
    fields: ["displayName", "email", "password"] as Field[],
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
    intro: undefined,
    action: signIn,
    fields: ["email", "password"] as Field[],
    submit: "Sign in",
    pending: "Signing in…",
    other: { text: "New to Usuals?", link: "Sign up", href: "/sign-up" },
  },
  "forgot-password": {
    title: "Forgot your password?",
    intro: "Enter your email and we'll send you a link to choose a new one.",
    action: requestReset,
    fields: ["email"] as Field[],
    submit: "Email me a link",
    pending: "Sending…",
    other: { text: "Remembered it?", link: "Sign in", href: "/sign-in" },
  },
  "reset-password": {
    title: "Choose a new password",
    intro: undefined,
    action: resetPassword,
    fields: ["password"] as Field[],
    submit: "Save password",
    pending: "Saving…",
    other: {
      text: "Link not working?",
      link: "Ask for a new one",
      href: "/forgot-password",
    },
  },
} as const;

const initialState: AuthState = {};

export function AuthForm({ mode }: { mode: keyof typeof forms }) {
  const form = forms[mode];
  const [state, formAction, pending] = useActionState(
    form.action,
    initialState,
  );
  const params = useSearchParams();
  // Where they were headed when they were asked to sign in, if anywhere.
  const next = params.get("next");
  const choosing = mode === "sign-up" || mode === "reset-password";
  // Sent back here by an emailed link that didn't work.
  const message =
    state.message ??
    (mode === "forgot-password" && params.get("expired")
      ? "That link has expired, was already used, or was opened in a different browser. Ask for a new one."
      : undefined);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-display-lg text-ink">{form.title}</h1>
      {form.intro && <p className="text-base text-ink-2">{form.intro}</p>}

      {/* Always in the page, so a screen reader hears what arrives in it. */}
      <div role="alert">
        {message && (
          <p
            className={
              state.notice
                ? "rounded-md bg-card p-3 text-sm text-ink"
                : "rounded-md bg-danger-tint p-3 text-sm text-danger"
            }
          >
            {message}
          </p>
        )}
      </div>

      <form action={formAction} noValidate className="flex flex-col gap-5">
        {next && <input type="hidden" name="next" value={next} />}
        {form.fields.includes("displayName") && (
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
        {form.fields.includes("email") && (
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.values?.email}
            error={state.errors?.email}
          />
        )}
        {form.fields.includes("password") && (
          <TextField
            label={mode === "reset-password" ? "New password" : "Password"}
            name="password"
            type="password"
            autoComplete={choosing ? "new-password" : "current-password"}
            required
            error={state.errors?.password}
            hint={choosing ? "At least 8 characters." : undefined}
          />
        )}
        <Button type="submit" disabled={pending}>
          {pending ? form.pending : form.submit}
        </Button>
      </form>

      <div className="flex flex-col gap-2 text-sm text-ink-2">
        {mode === "sign-in" && (
          <p>
            <Link href="/forgot-password" className={link}>
              Forgot your password?
            </Link>
          </p>
        )}
        <p>
          {form.other.text}{" "}
          <Link
            href={
              next && mode !== "reset-password"
                ? `${form.other.href}?next=${encodeURIComponent(next)}`
                : form.other.href
            }
            className={link}
          >
            {form.other.link}
          </Link>
        </p>
      </div>
    </div>
  );
}

const link =
  "font-semibold text-club-ink underline underline-offset-2 outline-offset-2 outline-club-ink focus-visible:outline-2";
