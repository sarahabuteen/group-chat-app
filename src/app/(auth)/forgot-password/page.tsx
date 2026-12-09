import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Forgot your password · Usuals" };

export default function Page() {
  // The form reads the address, which is only known in the browser.
  return (
    <Suspense>
      <AuthForm mode="forgot-password" />
    </Suspense>
  );
}
