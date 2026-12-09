import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Choose a new password · Usuals" };

export default function Page() {
  // The form reads the address, which is only known in the browser.
  return (
    <Suspense>
      <AuthForm mode="reset-password" />
    </Suspense>
  );
}
