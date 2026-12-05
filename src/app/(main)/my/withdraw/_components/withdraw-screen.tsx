"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useMyProfile } from "@/features/user/queries";
import { cn } from "@/lib/cn";

import { OutlineButton } from "./outline-button";
import { WithdrawConfirmDialog } from "./withdraw-confirm-dialog";
import { MyHeader } from "../../_components/my-header";

const REASONS = [
  "사이트 방문을 잘 하지 않아요",
  "소비 기록 과정이 불편해요",
  "새로운 계정으로 가입하고 싶어요",
  "내가 찾는 기능이 없어요",
  "기타",
] as const;

export function WithdrawScreen() {
  const router = useRouter();
  const { data: profile } = useMyProfile();
  const [reason, setReason] = useState<string>();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <main className="flex flex-1 flex-col bg-field motion-safe:animate-page-in">
      <MyHeader backHref="/my" title="회원탈퇴" centerTitle />

      <div className="px-4 pt-6 lg:mx-auto lg:w-full lg:max-w-[480px] lg:pt-10">
        <section className="rounded-[10px] bg-white px-4 pt-6 pb-6">
          <h2 className="text-center text-xl font-bold">
            왜 떠나시는지 <span className="text-primary">이유</span>가 있을까요?
          </h2>
          <p className="mx-auto mt-4 max-w-[290px] text-center text-[10px] leading-[1.6] text-ink/70">
            서비스를 사용해주셔서 감사합니다. 고객님이 느끼셨던 점을 저희에게 솔직하게 공유해주시면
            더욱 건강한 서비스를 제공할 수 있도록 하겠습니다.
          </p>

          <fieldset className="mt-8 flex flex-col gap-[14px]">
            <legend className="sr-only">탈퇴 사유</legend>
            {REASONS.map((item) => (
              <label key={item} className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="radio"
                  name="withdraw-reason"
                  value={item}
                  checked={reason === item}
                  onChange={() => setReason(item)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "size-[9px] shrink-0 rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2",
                    reason === item ? "border-primary bg-primary" : "border-[#d0d0d0]",
                  )}
                />
                {item}
              </label>
            ))}
          </fieldset>

          <div className="mt-10 flex justify-center gap-2">
            <OutlineButton onClick={() => router.push("/my")}>계속 이용하기</OutlineButton>
            <OutlineButton
              onClick={() => setConfirmOpen(true)}
              // 사유를 고르고 프로필을 불러온 뒤에 누를 수 있다.
              disabled={!reason || !profile}
            >
              탈퇴하기
            </OutlineButton>
          </div>
        </section>
      </div>

      {confirmOpen && profile && reason && (
        <WithdrawConfirmDialog
          profile={profile}
          reason={reason}
          onClose={() => setConfirmOpen(false)}
        />
      )}
    </main>
  );
}
