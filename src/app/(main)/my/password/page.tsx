import { ChangePasswordScreen } from "./_components/change-password-screen";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "비밀번호 변경 | 씀 LOG",
};

export default function ChangePasswordPage() {
  return <ChangePasswordScreen />;
}
