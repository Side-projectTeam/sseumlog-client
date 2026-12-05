"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { toast } from "@/components/ui/toast";
import { sendEmailCode, verifyEmailCode } from "@/features/auth/api";
import { linkEmail } from "@/features/user/api";
import { useMyProfile, useSetMyProfile } from "@/features/user/queries";
import { emailLinkFormSchema, type EmailLinkForm } from "@/features/user/schemas";
import { useReauthStore } from "@/features/user/store";
import type { Profile } from "@/features/user/types";
import { formatCountdown, useCountdown } from "@/hooks/use-countdown";
import { useHydrated } from "@/hooks/use-hydrated";
import { getApiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/cn";

import { MyTextField, PASSWORD_HINT } from "../../_components/fields";
import { MyHeader } from "../../_components/my-header";

const CODE_TTL_SECONDS = 180;

/** 카카오로만 가입한 계정에 이메일·비밀번호 로그인을 추가한다. (회원정보 수정 → 이메일 계정 연결) */
export function EmailLinkScreen() {
  const router = useRouter();
  const hydrated = useHydrated();
  const storedToken = useReauthStore((s) => s.reauthToken);
  const reauthToken = hydrated ? storedToken : null;
  const { data: profile } = useMyProfile();

  // 재인증을 거치지 않고 들어오면 확인 화면으로 보낸다.
  useEffect(() => {
    if (hydrated && !reauthToken) router.replace("/my/verify-password");
  }, [hydrated, reauthToken, router]);

  return (
    <main className="flex flex-1 flex-col bg-field motion-safe:animate-page-in">
      <MyHeader backHref="/my/profile" />

      <div className="flex flex-col px-4 pt-6 lg:mx-auto lg:w-full lg:max-w-[480px] lg:pt-10">
        <h1 className="text-center text-lg font-semibold">이메일 인증</h1>
        <p className="mt-4 text-center text-[13px] leading-5 text-[#555]">
          이메일 주소 인증을 요청하셨습니다.
          <br />
          이메일 주소 인증을 위해 인증을 완료해 주세요.
        </p>
        {reauthToken && profile ? (
          <EmailLinkForm profile={profile} reauthToken={reauthToken} />
        ) : (
          <div aria-hidden className="mt-8 h-40 animate-pulse rounded-lg bg-white" />
        )}
      </div>
    </main>
  );
}

function EmailLinkForm({ profile, reauthToken }: { profile: Profile; reauthToken: string }) {
  const router = useRouter();
  const setProfile = useSetMyProfile();
  const countdown = useCountdown();
  const [code, setCode] = useState("");
  /** 인증을 마친 이메일. 입력칸의 이메일이 이것과 다르면 인증 전 상태로 본다. */
  const [verifiedEmail, setVerifiedEmail] = useState<string>();

  const {
    register,
    control,
    trigger,
    getValues,
    handleSubmit,
    formState: { errors },
  } = useForm<EmailLinkForm>({
    resolver: zodResolver(emailLinkFormSchema),
    defaultValues: { email: "", password: "", passwordConfirm: "" },
  });
  const email = useWatch({ control, name: "email" });
  const verified = !!verifiedEmail && verifiedEmail === email;

  const sendMutation = useMutation({
    mutationFn: (target: string) => sendEmailCode({ email: target, purpose: "PROFILE_EMAIL_LINK" }),
  });

  const verifyMutation = useMutation({
    mutationFn: () =>
      verifyEmailCode({ email: getValues("email"), purpose: "PROFILE_EMAIL_LINK", code }),
    onSuccess: () => {
      setVerifiedEmail(getValues("email"));
      countdown.reset();
    },
  });

  const linkMutation = useMutation({
    mutationFn: ({ email, password }: EmailLinkForm) =>
      linkEmail(
        { email, password, name: profile.name, phoneNumber: profile.phoneNumber },
        reauthToken,
      ),
    onSuccess: async (updated) => {
      await setProfile(updated);
      toast("이메일 계정을 연결했어요.");
      router.push("/my/profile");
    },
  });

  // 발송 응답이 몇 초 걸려서, 누르자마자 인증코드 입력칸과 타이머를 띄우고 발송은 뒤에서 진행한다.
  const requestCode = async () => {
    if (!(await trigger("email"))) return;
    setCode("");
    verifyMutation.reset();
    countdown.start(CODE_TTL_SECONDS);
    sendMutation.mutate(getValues("email"));
  };

  const resetVerification = () => {
    setVerifiedEmail(undefined);
    setCode("");
    countdown.reset();
    sendMutation.reset();
    verifyMutation.reset();
  };

  const submit = handleSubmit((values) => linkMutation.mutate(values));

  const codeSent = countdown.started && !verified;
  const codeError = countdown.expired
    ? "제한 시간이 지나 인증코드를 재전송해 주세요."
    : verifyMutation.isError
      ? getApiErrorMessage(verifyMutation.error)
      : sendMutation.isError
        ? getApiErrorMessage(sendMutation.error)
        : undefined;

  return (
    <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-[13px] font-semibold">
          이메일
        </label>
        <div className="flex gap-2">
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="이메일 입력"
            readOnly={verified}
            aria-invalid={!!errors.email}
            aria-describedby="email-message"
            className={cn(fieldClass, "flex-1", verified && "text-muted")}
            {...register("email", {
              onChange: () => {
                if (countdown.started) resetVerification();
              },
            })}
          />
          <button
            type="button"
            onClick={verified ? resetVerification : requestCode}
            disabled={sendMutation.isPending}
            className={cn(
              "h-[46px] shrink-0 rounded-lg px-3.5 text-[13px] font-semibold transition-opacity disabled:opacity-60",
              // 코드를 보낸 뒤에는 회색 "다시 전송" 버튼이 된다.
              codeSent ? "bg-[#d9d9d9] text-white" : "bg-primary text-white",
            )}
          >
            {verified ? "변경" : codeSent ? "다시 전송" : "이메일 인증"}
          </button>
        </div>
        {(errors.email || verified) && (
          <p
            id="email-message"
            className={cn("text-[11px]", errors.email ? "text-danger" : "text-muted")}
          >
            {errors.email?.message ?? "이메일 인증이 완료됐어요."}
          </p>
        )}

        {codeSent && (
          <>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <input
                  aria-label="인증코드"
                  autoComplete="one-time-code"
                  placeholder="인증코드 입력"
                  value={code}
                  maxLength={6}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\s/g, ""));
                    verifyMutation.reset();
                  }}
                  aria-invalid={!!codeError}
                  aria-describedby={codeError ? "code-message" : undefined}
                  className={cn(fieldClass, "pr-16 ring-1 ring-primary")}
                />
                {!countdown.expired && (
                  <span className="absolute top-1/2 right-4 -translate-y-1/2 text-xs text-danger tabular-nums">
                    {formatCountdown(countdown.remaining)}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => verifyMutation.mutate()}
                disabled={!code || countdown.expired || verifyMutation.isPending}
                className="h-[46px] shrink-0 rounded-lg bg-primary px-3.5 text-[13px] font-semibold text-white transition-opacity disabled:opacity-60"
              >
                인증 완료
              </button>
            </div>
            {codeError && (
              <p id="code-message" role="alert" className="text-[11px] text-danger">
                {codeError}
              </p>
            )}
          </>
        )}
      </div>

      {/* 시안에는 없지만 이메일 연결 API가 비밀번호를 함께 받아서, 인증을 마치면 비밀번호를 정한다. */}
      {verified && (
        <>
          <MyTextField
            id="password"
            label="비밀번호"
            type="password"
            autoComplete="new-password"
            placeholder="비밀번호 입력"
            hint={PASSWORD_HINT}
            error={errors.password?.message}
            {...register("password")}
          />
          <MyTextField
            id="passwordConfirm"
            label="비밀번호 확인"
            type="password"
            autoComplete="new-password"
            placeholder="비밀번호 다시 입력"
            error={errors.passwordConfirm?.message}
            {...register("passwordConfirm")}
          />
          {linkMutation.isError && (
            <p role="alert" className="text-center text-sm text-danger">
              {getApiErrorMessage(linkMutation.error)}
            </p>
          )}
          <button
            type="submit"
            disabled={linkMutation.isPending}
            className="h-[50px] rounded-lg bg-primary text-[15px] font-semibold text-white transition-opacity disabled:opacity-60"
          >
            연결하기
          </button>
        </>
      )}
    </form>
  );
}

const fieldClass =
  "h-[46px] min-w-0 rounded-lg bg-white px-4 text-sm outline-none placeholder:text-[#b5b5b5] ring-primary focus:ring-2 aria-invalid:ring-2 aria-invalid:ring-danger";
