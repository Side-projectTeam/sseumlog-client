import { EmailLinkScreen } from "./_components/email-link-screen";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "이메일 인증 | 씀 LOG",
};

export default function EmailLinkPage() {
  return <EmailLinkScreen />;
}
