"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Image from "next/image";
import { useEffect, useId } from "react";
import { useForm } from "react-hook-form";

import { useLogout } from "@/features/auth/use-logout";
import { sendFeedback, withdraw } from "@/features/user/api";
import { verifyPasswordSchema, type VerifyPasswordForm } from "@/features/user/schemas";
import type { Profile } from "@/features/user/types";
import { getApiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/cn";

import { OutlineButton } from "./outline-button";

type Props = {
  profile: Profile;
  reason: string;
  onClose: () => void;
};

export function WithdrawConfirmDialog({ profile, reason, onClose }: Props) {
  const titleId = useId();
  const logout = useLogout();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const withdrawMutation = useMutation({
    mutationFn: async (password: string) => {
      // 탈퇴 API에 사유를 받는 칸이 없어서 피드백으로 남긴다. 실패해도 탈퇴는 진행한다.
      await sendFeedback(`[회원 탈퇴 사유] ${reason}`).catch(() => undefined);
      await withdraw(password);
    },
    // 탈퇴하면 토큰도 무효라 서버 로그아웃은 보내지 않는다.
    onSuccess: () => logout({ callServer: false }),
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<VerifyPasswordForm>({
    resolver: zodResolver(verifyPasswordSchema),
    defaultValues: { password: "" },
  });

  const submit = handleSubmit(({ password }) => withdrawMutation.mutate(password));
  const passwordError =
    errors.password?.message ??
    (withdrawMutation.isError ? getApiErrorMessage(withdrawMutation.error) : undefined);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <div
        aria-hidden
        className="absolute inset-0 bg-black/30 motion-safe:animate-fade-in"
        onClick={onClose}
      />
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-[335px] rounded-[10px] bg-white px-5 pt-6 pb-6 text-center shadow-[0_0_12px_rgba(93,94,247,0.25)] motion-safe:animate-pop-in"
      >
        <h2 id={titleId} className="text-xl font-bold text-primary">
          회원탈퇴
        </h2>
        <Image
          src="/images/pig-face.png"
          alt=""
          width={82}
          height={82}
          className="mx-auto mt-5 size-[82px]"
        />

        {profile.emailLinked ? (
          <form onSubmit={submit} noValidate>
            <p className="mt-5 text-sm leading-[1.7]">
              회원 탈퇴 시, 저장된 소비 기록은 모두 삭제되며
              <br />
              복구가 불가능합니다. 정말로 탈퇴하시겠어요?
            </p>

            {/* 서버 탈퇴 API가 현재 비밀번호를 받는다. */}
            <div className="mt-4 text-left">
              <input
                aria-label="비밀번호 확인"
                type="password"
                autoComplete="current-password"
                placeholder="비밀번호를 입력해 주세요"
                aria-invalid={!!passwordError}
                aria-describedby={passwordError ? "withdraw-password-error" : undefined}
                className={cn(
                  "h-10 w-full rounded-md bg-field px-3 text-[13px] outline-none placeholder:text-[#b5b5b5]",
                  "ring-primary focus:ring-1 aria-invalid:ring-1 aria-invalid:ring-danger",
                )}
                {...register("password", { onChange: () => withdrawMutation.reset() })}
              />
              {passwordError && (
                <p
                  id="withdraw-password-error"
                  role="alert"
                  className="mt-1 text-[11px] text-danger"
                >
                  {passwordError}
                </p>
              )}
            </div>

            <div className="mt-5 flex justify-center gap-2">
              <OutlineButton onClick={onClose}>계속 이용하기</OutlineButton>
              <OutlineButton type="submit" disabled={withdrawMutation.isPending}>
                탈퇴하기
              </OutlineButton>
            </div>
          </form>
        ) : (
          // 탈퇴 API가 현재 비밀번호를 받아서, 비밀번호가 없는 카카오 전용 계정은 아직 탈퇴할 수 없다.
          <>
            <p className="mt-5 text-sm leading-[1.7]">
              카카오로 가입한 계정은 아직 앱에서
              <br />
              탈퇴할 수 없어요. 피드백 보내기로 요청해 주세요.
            </p>
            <div className="mt-5 flex justify-center">
              <OutlineButton onClick={onClose}>닫기</OutlineButton>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
