import { WithdrawScreen } from "./_components/withdraw-screen";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "회원탈퇴 | 씀 LOG",
};

export default function WithdrawPage() {
  return <WithdrawScreen />;
}
