"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth/next";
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

// Where to go once signed in: the page they were sent here from.
const destination = (formData: FormData) => safeNext(field(formData, "next"));

// This site's own address, for the links in the emails it asks for.
async function siteOrigin() {
  const list = await headers();
  return list.get("origin") ?? `https://${list.get("host")}`;
}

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
    options: {
      // The database makes the profile from this (handle_new_user).
      data: { display_name: displayName },
      // With email confirmation on, the link in the email comes back here
      // and carries on to where they were going (an invite link, say).
      emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=${encodeURIComponent(destination(formData))}`,
    },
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

  redirect(destination(formData));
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
    return {
      message: "We couldn't sign you in. Try again in a moment.",
      values,
    };
  }

  redirect(destination(formData));
}

// Emails a link to choose a new password. It says the same thing whether
// or not the email has an account, so it can't be used to find out.
export async function requestReset(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = field(formData, "email").trim();
  if (!EMAIL.test(email))
    return {
      errors: { email: "Enter your email address." },
      values: { email },
    };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/confirm?next=/reset-password`,
  });

  if (error?.code === "over_email_send_rate_limit")
    return {
      message: "Too many emails just now. Wait a few minutes and try again.",
      values: { email },
    };
  if (error && error.status !== 400 && error.status !== 422)
    return {
      message: "We couldn't send the email. Try again in a moment.",
      values: { email },
    };

  return {
    notice: true,
    message: `If ${email} has an account, we've sent it a link to choose a new password. It works once, in this browser, for an hour.`,
  };
}

// Sets a new password for whoever the emailed link signed in.
export async function resetPassword(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const password = field(formData, "password");
  if (password.length < MIN_PASSWORD)
    return { errors: { password: `Use at least ${MIN_PASSWORD} characters.` } };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub)
    return {
      message:
        "This link has expired or was already used. Ask for a new one from the sign-in page.",
    };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password")
      return {
        errors: { password: "That's your current password. Choose a new one." },
      };
    if (error.code === "weak_password")
      return { errors: { password: error.message } };
    return {
      message: "We couldn't save your password. Try again in a moment.",
    };
  }

  redirect("/app");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
