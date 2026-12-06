"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { toast } from "@/components/ui/toast";
import { changePassword } from "@/features/user/api";
import { changePasswordSchema, type ChangePasswordForm } from "@/features/user/schemas";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api/client";

import { MyTextField, PASSWORD_HINT } from "../../_components/fields";
import { MyHeader } from "../../_components/my-header";

/** 로그인 상태에서 현재 비밀번호를 확인하고 새 비밀번호로 바꾼다. (회원정보 수정 → 비밀번호 변경) */
export function ChangePasswordScreen() {
  const router = useRouter();

  const {
    register,
    trigger,
    setError,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", newPasswordConfirm: "" },
  });

  const changeMutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }: ChangePasswordForm) =>
      changePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      toast("비밀번호를 변경했어요.");
      router.push("/my/profile");
    },
    onError: (error) => {
      if (getApiErrorCode(error) === "INVALID_REAUTH_PASSWORD") {
        setError(
          "currentPassword",
          { message: "현재 비밀번호가 올바르지 않아요." },
          { shouldFocus: true },
        );
      }
    },
  });

  const submit = handleSubmit((values) => changeMutation.mutate(values));
  const showServerError =
    changeMutation.isError && getApiErrorCode(changeMutation.error) !== "INVALID_REAUTH_PASSWORD";

  return (
    <main className="flex flex-1 flex-col bg-field motion-safe:animate-page-in">
      <MyHeader backHref="/my/profile" />

      <div className="flex flex-1 flex-col px-4 pt-6 lg:mx-auto lg:w-full lg:max-w-[480px] lg:pt-10 lg:pb-12">
        <h1 className="text-center text-lg font-semibold">비밀번호 변경</h1>

        <form onSubmit={submit} noValidate className="mt-8 flex flex-1 flex-col">
          <div className="flex flex-col gap-5">
            <MyTextField
              id="currentPassword"
              label="현재 비밀번호"
              type="password"
              autoComplete="current-password"
              placeholder="현재 비밀번호 입력"
              error={errors.currentPassword?.message}
              {...register("currentPassword")}
            />
            <MyTextField
              id="newPassword"
              label="새 비밀번호"
              type="password"
              autoComplete="new-password"
              placeholder="새 비밀번호 입력"
              hint={PASSWORD_HINT}
              error={errors.newPassword?.message}
              {...register("newPassword", {
                onChange: () => {
                  if (errors.newPasswordConfirm) void trigger("newPasswordConfirm");
                },
              })}
            />
            <MyTextField
              id="newPasswordConfirm"
              label="새 비밀번호 확인"
              type="password"
              autoComplete="new-password"
              placeholder="새 비밀번호 다시 입력"
              error={errors.newPasswordConfirm?.message}
              {...register("newPasswordConfirm", {
                onBlur: (e) => {
                  if (e.target.value) void trigger("newPasswordConfirm");
                },
                onChange: () => {
                  if (errors.newPasswordConfirm) void trigger("newPasswordConfirm");
                },
              })}
            />
          </div>

          {showServerError && (
            <p role="alert" className="mt-4 text-center text-sm text-danger">
              {getApiErrorMessage(changeMutation.error)}
            </p>
          )}

          {/* 하단 탭 위에 떠 있는 버튼 (회원정보 수정의 저장 버튼과 같은 위치) */}
          <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom)+12px)] mt-auto pt-6 pb-3">
            <button
              type="submit"
              disabled={changeMutation.isPending}
              className="h-[50px] w-full rounded-lg bg-primary text-[15px] font-semibold text-white transition-opacity disabled:opacity-60"
            >
              변경하기
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
