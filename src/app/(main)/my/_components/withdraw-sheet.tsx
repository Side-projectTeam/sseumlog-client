"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useLogout } from "@/features/auth/use-logout";
import { withdraw } from "@/features/user/api";
import { verifyPasswordSchema, type VerifyPasswordForm } from "@/features/user/schemas";
import type { Profile } from "@/features/user/types";
import { getApiErrorMessage } from "@/lib/api/client";

import { MyTextField } from "./fields";

// TODO: 회원 탈퇴 시안이 나오면 맞추기
export function WithdrawSheet({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const logout = useLogout();
  const withdrawMutation = useMutation({
    mutationFn: withdraw,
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

  return (
    <BottomSheet
      title="회원 탈퇴"
      description="탈퇴하면 소비 기록과 예산 등 모든 정보가 삭제되고 되돌릴 수 없어요."
      onClose={onClose}
    >
      {profile.emailLinked ? (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4 [&_input]:bg-field">
          <MyTextField
            id="withdraw-password"
            label="비밀번호 확인"
            type="password"
            autoComplete="current-password"
            placeholder="비밀번호 입력"
            error={
              errors.password?.message ??
              (withdrawMutation.isError ? getApiErrorMessage(withdrawMutation.error) : undefined)
            }
            {...register("password", { onChange: () => withdrawMutation.reset() })}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-12 flex-1 rounded-xl bg-field text-[15px] font-semibold"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={withdrawMutation.isPending}
              className="h-12 flex-1 rounded-xl bg-danger text-[15px] font-semibold text-white transition-opacity disabled:opacity-60"
            >
              탈퇴하기
            </button>
          </div>
        </form>
      ) : (
        // 탈퇴 API가 현재 비밀번호를 받아서, 비밀번호가 없는 카카오 전용 계정은 아직 탈퇴할 수 없다.
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ink/80">
            카카오로 가입한 계정은 아직 앱에서 탈퇴할 수 없어요. 피드백 보내기로 요청해 주세요.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-xl bg-field text-[15px] font-semibold"
          >
            닫기
          </button>
        </div>
      )}
    </BottomSheet>
  );
}
