import { PolicyScreen } from "./_components/policy-screen";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "개인정보 처리 방침 | 씀 LOG",
};

export default function PolicyPage() {
  return <PolicyScreen />;
}
