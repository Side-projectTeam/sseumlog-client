import { BudgetScreen } from "./_components/budget-screen";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "예산 설정 | 씀 LOG",
};

export default function BudgetPage() {
  return <BudgetScreen />;
}
