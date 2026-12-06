"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { findEmail, type FindEmailResponse } from "@/features/auth/api";
import {
  findEmailSchema,
  type FindEmailForm as FindEmailFormValues,
} from "@/features/auth/schemas";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api/client";

import { AlertDialog } from "../../_components/alert-dialog";
import { AuthHeader } from "../../_components/auth-header";
import { PhoneField } from "../../_components/phone-field";
import { PrimaryButton } from "../../_components/primary-button";

const NOT_FOUND_MESSAGE = "가입된 계정이 없습니다.";

export function FindEmailForm() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<FindEmailFormValues>({
    resolver: zodResolver(findEmailSchema),
    defaultValues: { phoneNumber: "" },
  });

  const findMutation = useMutation({ mutationFn: findEmail });

  const onSubmit = handleSubmit((values) => findMutation.mutate(values));

  if (findMutation.isSuccess) {
    return (
      <>
        <AuthHeader title="이메일 찾기" onBack={() => findMutation.reset()} />
        <FoundAccount
          phoneNumber={getValues("phoneNumber")}
          account={findMutation.data.data}
          onLogin={() => router.push("/login")}
        />
      </>
    );
  }

  return (
    <>
      <AuthHeader title="이메일 찾기" backHref="/login" />

      <form onSubmit={onSubmit} noValidate className="mt-5 flex flex-col">
        <h2 className="text-xl leading-[1.4] font-bold">
          가입 당시 입력한
          <br />
          휴대폰 번호를 입력해주세요
        </h2>

        <div className="mt-[30px] flex flex-col gap-[17px]">
          <PhoneField
            id="phoneNumber"
            label="휴대폰 번호"
            error={errors.phoneNumber?.message}
            {...register("phoneNumber")}
          />
        </div>

        <PrimaryButton type="submit" disabled={findMutation.isPending} className="mt-[17px]">
          이메일 찾기
        </PrimaryButton>
      </form>

      {findMutation.isError && (
        <AlertDialog
          message={
            // 서버 문구("존재하지 않는 회원입니다.") 대신 시안 문구를 쓴다.
            getApiErrorCode(findMutation.error) === "USER_NOT_FOUND"
              ? NOT_FOUND_MESSAGE
              : getApiErrorMessage(findMutation.error, NOT_FOUND_MESSAGE)
          }
          onClose={() => findMutation.reset()}
        />
      )}
    </>
  );
}

function FoundAccount({
  phoneNumber,
  account,
  onLogin,
}: {
  phoneNumber: string;
  account: FindEmailResponse;
  onLogin: () => void;
}) {
  return (
    <section className="mt-5 flex flex-col">
      <h2 className="text-xl font-bold">이미 계정이 있습니다</h2>
      <p className="mt-2 text-xs leading-[1.6] text-ink/80">
        +82 {formatPhoneNumber(phoneNumber)}로 가입한 계정이 있습니다.
        <br />이 계정으로 로그인 해주세요.
      </p>

      {/* 서버가 이메일을 가려서(a***@gmail.com) 보내 준다. */}
      <div className="mt-[30px] flex items-center justify-between gap-3 rounded-lg bg-field px-3 py-2">
        <p className="min-w-0 truncate text-sm">{account.email}</p>
        {account.createdAt && (
          <p className="shrink-0 text-xs text-muted">가입일 {formatDate(account.createdAt)}</p>
        )}
      </div>

      <PrimaryButton type="button" onClick={onLogin} className="mt-[17px]">
        로그인 하기
      </PrimaryButton>
    </section>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
}

function formatPhoneNumber(value: string) {
  return value.replace(/^(\d{3})(\d{4})(\d{4})$/, "$1 $2 $3");
}
