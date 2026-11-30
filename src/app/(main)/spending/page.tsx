import { SpendingScreen } from "./_components/spending-screen";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "소비 | 픽 LOG",
};

export default function SpendingPage() {
  return <SpendingScreen />;
}
