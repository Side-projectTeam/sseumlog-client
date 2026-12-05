import { AuthShell } from "../_components/auth-shell";
import { SignupForm } from "./_components/signup-form";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "회원가입 | 씀 LOG",
};

export default function SignupPage() {
  return (
    <AuthShell>
      <SignupForm />
    </AuthShell>
  );
}
