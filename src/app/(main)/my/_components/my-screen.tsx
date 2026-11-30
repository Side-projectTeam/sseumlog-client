"use client";

import Link from "next/link";
import { useState } from "react";

import { useLogout } from "@/features/auth/use-logout";
import { useMyProfile } from "@/features/user/queries";

import { FeedbackSheet } from "./feedback-sheet";
import { MyHeader } from "./my-header";
import { ProfileAvatar } from "./profile-avatar";
import { WithdrawSheet } from "./withdraw-sheet";

export function MyScreen() {
  const { data: profile } = useMyProfile();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const logout = useLogout();

  // TODO: 개인정보 처리 방침 페이지가 정해지면 연결
  const menus = [
    { label: "개인정보 처리 방침", onClick: undefined },
    { label: "피드백 보내기", onClick: () => setFeedbackOpen(true) },
  ];

  return (
    <main className="flex flex-1 flex-col bg-field motion-safe:animate-page-in">
      <MyHeader backHref="/" title="마이" />

      <div className="flex flex-col gap-3 px-4 pt-5 lg:mx-auto lg:w-full lg:max-w-[640px] lg:pt-10">
        <section
          aria-label="내 정보"
          className="relative flex h-[100px] items-center gap-5 rounded-xl bg-primary px-4 text-white"
        >
          {profile ? (
            <>
              <ProfileAvatar imageUrl={profile.imageUrl} size={68} />
              <p className="text-xl font-bold">{profile.nickname}</p>
            </>
          ) : (
            <span aria-hidden className="size-[68px] animate-pulse rounded-full bg-white/30" />
          )}
          <Link
            href="/my/verify-password"
            className="absolute right-4 bottom-3 flex items-center text-xs"
          >
            회원 정보 관리
            <span aria-hidden className="ml-1">
              &gt;
            </span>
          </Link>
        </section>

        <ul className="flex flex-col gap-3">
          {menus.map(({ label, onClick }) => (
            <li key={label}>
              <button
                type="button"
                onClick={onClick}
                className="flex h-[52px] w-full items-center justify-between rounded-lg bg-white px-4 text-left text-sm"
              >
                {label}
                <span aria-hidden className="text-muted">
                  &gt;
                </span>
              </button>
            </li>
          ))}
        </ul>

        {/* TODO: 시안에 없는 메뉴. 시안이 나오면 위치·모양 맞추기 */}
        <div className="mt-3 flex items-center justify-center text-xs text-muted">
          <button type="button" onClick={() => logout()} className="px-3 py-2">
            로그아웃
          </button>
          <span aria-hidden className="text-[#d9d9d9]">
            |
          </span>
          <button
            type="button"
            onClick={() => setWithdrawOpen(true)}
            disabled={!profile}
            className="px-3 py-2"
          >
            회원 탈퇴
          </button>
        </div>
      </div>

      {feedbackOpen && <FeedbackSheet onClose={() => setFeedbackOpen(false)} />}
      {withdrawOpen && profile && (
        <WithdrawSheet profile={profile} onClose={() => setWithdrawOpen(false)} />
      )}
    </main>
  );
}
