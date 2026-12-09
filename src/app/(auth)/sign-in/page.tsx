import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Sign in · Usuals" };

export default function SignInPage() {
  // The form reads the address (where to go after signing in), which is
  // only known in the browser.
  return (
    <Suspense>
      <AuthForm mode="sign-in" />
    </Suspense>
  );
}
