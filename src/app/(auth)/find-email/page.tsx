import { AuthShell } from "../_components/auth-shell";
import { FindEmailForm } from "./_components/find-email-form";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "이메일 찾기 | 씀로그",
};

export default function FindEmailPage() {
  return (
    <AuthShell>
      <FindEmailForm />
    </AuthShell>
  );
}
