"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState = {
  // A problem with the whole form, or a notice such as "check your email".
  message?: string;
  notice?: boolean;
  errors?: { displayName?: string; email?: string; password?: string };
  // What was typed, so a failed submit doesn't empty the form.
  values?: { displayName?: string; email?: string };
};

const MIN_PASSWORD = 8;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const field = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "");

export async function signUp(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const displayName = field(formData, "displayName").trim();
  const email = field(formData, "email").trim();
  const password = field(formData, "password");
  const values = { displayName, email };

  const errors: AuthState["errors"] = {};
  if (!displayName) errors.displayName = "Enter the name your clubs will see.";
  else if (displayName.length > 60)
    errors.displayName = "Keep your name to 60 characters or fewer.";
  if (!EMAIL.test(email)) errors.email = "Enter an email address.";
  if (password.length < MIN_PASSWORD)
    errors.password = `Use at least ${MIN_PASSWORD} characters.`;
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // The database makes the profile from this (handle_new_user).
    options: { data: { display_name: displayName } },
  });

  if (error) {
    if (error.code === "user_already_exists")
      return {
        errors: { email: "There's already an account with this email." },
        values,
      };
    if (error.code === "weak_password")
      return { errors: { password: error.message }, values };
    return {
      message: "We couldn't create your account. Try again in a moment.",
      values,
    };
  }

  // With email confirmation on, there's no session until the link is opened.
  if (!data.session)
    return {
      notice: true,
      message: `Check ${email} for a link to confirm your account.`,
    };

  redirect("/app");
}

export async function signIn(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = field(formData, "email").trim();
  const password = field(formData, "password");
  const values = { email };

  const errors: AuthState["errors"] = {};
  if (!EMAIL.test(email)) errors.email = "Enter your email address.";
  if (!password) errors.password = "Enter your password.";
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed")
      return {
        message: "Confirm your email first: we sent you a link.",
        values,
      };
    if (error.code === "invalid_credentials")
      // The same message either way, so it doesn't say which emails exist.
      return { message: "That email or password isn't right.", values };
    return { message: "We couldn't sign you in. Try again in a moment.", values };
  }

  redirect("/app");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
