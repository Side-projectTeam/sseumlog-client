"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { AgreementChecks } from "@/components/auth/agreement-checks";
import { sendEmailCode, signup, verifyEmailCode } from "@/features/auth/api";
import { signupSchema, type SignupForm as SignupFormValues } from "@/features/auth/schemas";
import { formatCountdown, useCountdown } from "@/hooks/use-countdown";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/cn";

import { AuthHeader } from "../../_components/auth-header";
import { PhoneField } from "../../_components/phone-field";
import { PrimaryButton } from "../../_components/primary-button";
import { TextField } from "../../_components/text-field";

const CODE_TTL_SECONDS = 180;

const DUPLICATE_EMAIL_MESSAGE = "이미 가입된 이메일이에요.";

/** 시안의 회색 "인증하기"·"인증완료" 버튼 */
const grayButtonClass =
  "h-[50px] w-full rounded-lg bg-[#6f6f6f] text-[15px] font-semibold text-white transition-opacity disabled:opacity-60";

/**
 * 한 화면에서 이메일 인증 → 비밀번호 → 이름·휴대폰 번호 → 약관 동의 후 가입한다.
 * 서버는 가입 요청 때 이메일 인증 완료 여부(인증 후 10분 이내)와 이메일 중복을 확인한다.
 */
export function SignupForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  /** 인증을 마친 이메일. 입력칸의 이메일이 이것과 다르면 인증 전 상태로 본다. */
  const [verifiedEmail, setVerifiedEmail] = useState<string>();
  const countdown = useCountdown();

  const {
    register,
    control,
    setValue,
    setError,
    clearErrors,
    trigger,
    getValues,
    getFieldState,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: "",
      password: "",
      passwordConfirm: "",
      name: "",
      phoneNumber: "",
      termsAgreed: false,
      privacyCollectionAgreed: false,
    },
  });

  const [email, termsAgreed, privacyCollectionAgreed] = useWatch({
    control,
    name: ["email", "termsAgreed", "privacyCollectionAgreed"],
  });
  const emailVerified = !!verifiedEmail && verifiedEmail === email;

  const sendCodeMutation = useMutation({
    mutationFn: (target: string) => sendEmailCode({ email: target, purpose: "SIGNUP" }),
    onError: (error) => {
      // 서버가 발송 단계에서 중복을 막으면 바로 알려준다.
      if (getApiErrorCode(error) === "DUPLICATE_EMAIL") {
        countdown.reset();
        setError("email", { message: DUPLICATE_EMAIL_MESSAGE });
      }
    },
  });

  const verifyMutation = useMutation({
    mutationFn: () => verifyEmailCode({ email: getValues("email"), purpose: "SIGNUP", code }),
    onSuccess: () => {
      setVerifiedEmail(getValues("email"));
      countdown.reset();
      clearErrors("email");
    },
  });

  const resetVerification = () => {
    setVerifiedEmail(undefined);
    setCode("");
    countdown.reset();
    sendCodeMutation.reset();
    verifyMutation.reset();
  };

  const signupMutation = useMutation({
    mutationFn: signup,
    onSuccess: () => router.replace("/login"),
    onError: (error) => {
      const errorCode = getApiErrorCode(error);
      if (errorCode === "DUPLICATE_EMAIL") {
        resetVerification();
        setError("email", { message: DUPLICATE_EMAIL_MESSAGE }, { shouldFocus: true });
      } else if (errorCode === "EMAIL_NOT_VERIFIED" || errorCode === "EXPIRED_EMAIL_CODE") {
        resetVerification();
        setError(
          "email",
          { message: "이메일 인증이 만료됐어요. 다시 인증해 주세요." },
          { shouldFocus: true },
        );
      }
    },
  });

  // 발송 응답이 몇 초 걸려서, 누르자마자 인증코드 입력칸과 타이머를 띄우고 발송은 뒤에서 진행한다.
  const requestCode = async () => {
    if (!(await trigger("email"))) return;
    setCode("");
    verifyMutation.reset();
    countdown.start(CODE_TTL_SECONDS);
    sendCodeMutation.mutate(getValues("email"));
  };

  const onSubmit = handleSubmit(
    (values) => {
      if (!emailVerified) {
        setError("email", { message: "이메일 인증을 완료해 주세요." }, { shouldFocus: true });
        return;
      }
      signupMutation.mutate(values);
    },
    () => {
      // 다른 칸이 틀렸어도 이메일 인증을 안 했으면 같이 알려준다.
      if (!emailVerified && !getFieldState("email").invalid) {
        setError("email", { message: "이메일 인증을 완료해 주세요." });
      }
    },
  );

  const codeSent = countdown.started && !emailVerified;
  const codeError = countdown.expired
    ? "제한 시간이 지나 인증코드를 재전송해주세요."
    : verifyMutation.isError
      ? getApiErrorMessage(verifyMutation.error)
      : sendCodeMutation.isError && !errors.email
        ? getApiErrorMessage(sendCodeMutation.error)
        : undefined;

  return (
    <>
      <AuthHeader title="회원가입" backHref="/login" />

      <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-1 flex-col">
        <div className="flex flex-col gap-[17px]">
          <div className="flex flex-col gap-2">
            <TextField
              id="email"
              label="이메일"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="이메일 주소 입력"
              readOnly={emailVerified}
              className={cn(emailVerified && "text-muted")}
              error={errors.email?.message}
              {...register("email", {
                onChange: () => {
                  // 중복·인증 안내는 이메일을 고치면 지운다.
                  if (errors.email) clearErrors("email");
                  if (countdown.started || verifiedEmail) resetVerification();
                },
              })}
            />

            {emailVerified ? (
              <div className="flex items-center justify-between text-xs">
                <p className="text-muted">이메일 인증이 완료됐어요.</p>
                <button type="button" onClick={resetVerification} className="text-primary">
                  이메일 변경
                </button>
              </div>
            ) : codeSent ? (
              <>
                <div className="relative">
                  <input
                    aria-label="이메일 인증코드"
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
                    className={cn(
                      "h-[50px] w-full rounded-lg bg-field pr-16 pl-[15px] text-[15px] outline-none",
                      "ring-1 ring-primary placeholder:text-muted",
                      // 시간이 지나거나 틀리면 테두리와 글자를 빨갛게 바꾼다.
                      "aria-invalid:bg-white aria-invalid:text-danger aria-invalid:ring-danger aria-invalid:placeholder:text-danger",
                    )}
                  />
                  {!countdown.expired && (
                    <span className="absolute top-1/2 right-[15px] -translate-y-1/2 text-xs text-danger tabular-nums">
                      {formatCountdown(countdown.remaining)}
                    </span>
                  )}
                </div>
                {codeError && (
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <p id="code-message" role="alert" className="text-danger">
                      {codeError}
                    </p>
                    <button
                      type="button"
                      onClick={requestCode}
                      disabled={sendCodeMutation.isPending}
                      className="shrink-0 text-primary disabled:opacity-60"
                    >
                      재전송
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => verifyMutation.mutate()}
                  disabled={!code || countdown.expired || verifyMutation.isPending}
                  className={grayButtonClass}
                >
                  인증완료
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={requestCode}
                disabled={sendCodeMutation.isPending}
                className={grayButtonClass}
              >
                인증하기
              </button>
            )}
          </div>

          <TextField
            id="password"
            label="비밀번호"
            type="password"
            autoComplete="new-password"
            placeholder="비밀번호 입력"
            hint="8자 이상 ~ 16자 이하의 영문, 숫자, 특수문자를 포함해 주세요."
            error={errors.password?.message}
            {...register("password", {
              onChange: () => {
                if (errors.passwordConfirm) void trigger("passwordConfirm");
              },
            })}
          />
          {/* 시안에는 없지만 테스트 피드백(비밀번호 일치 확인)으로 넣은 칸 */}
          <TextField
            id="passwordConfirm"
            label="비밀번호 확인"
            type="password"
            autoComplete="new-password"
            placeholder="비밀번호 다시 입력"
            error={errors.passwordConfirm?.message}
            {...register("passwordConfirm", {
              // 다 입력한 뒤 칸을 벗어나면 바로 일치 여부를 알려준다.
              onBlur: (e) => {
                if (e.target.value) void trigger("passwordConfirm");
              },
              onChange: () => {
                if (errors.passwordConfirm) void trigger("passwordConfirm");
              },
            })}
          />
          <TextField
            id="name"
            label="이름"
            autoComplete="name"
            placeholder="이름 입력"
            error={errors.name?.message}
            {...register("name")}
          />
          <PhoneField
            id="phoneNumber"
            label="휴대폰 번호"
            error={errors.phoneNumber?.message}
            {...register("phoneNumber", {
              onChange: (e) => {
                e.target.value = e.target.value.replace(/\D/g, "");
              },
            })}
          />
          <AgreementChecks
            value={{ termsAgreed, privacyCollectionAgreed }}
            onChange={(next) => {
              // 이미 오류가 떠 있을 때만 바로 다시 검사한다. (하나만 체크했을 때 다른 쪽 오류가 먼저 뜨지 않게)
              const shouldValidate = !!(errors.termsAgreed || errors.privacyCollectionAgreed);
              setValue("termsAgreed", next.termsAgreed, { shouldValidate });
              setValue("privacyCollectionAgreed", next.privacyCollectionAgreed, {
                shouldValidate,
              });
            }}
            error={errors.termsAgreed?.message ?? errors.privacyCollectionAgreed?.message}
          />
        </div>

        {signupMutation.isError && !errors.email && (
          <p role="alert" className="mt-4 text-center text-sm text-danger">
            {getApiErrorMessage(signupMutation.error)}
          </p>
        )}

        {/* 시안처럼 화면 아래에 붙어 있는 가입 버튼 */}
        <div className="sticky bottom-0 mt-auto bg-white pt-6 pb-[calc(env(safe-area-inset-bottom)+8px)] lg:static lg:bg-transparent">
          <PrimaryButton type="submit" disabled={signupMutation.isPending} className="w-full">
            회원가입
          </PrimaryButton>
        </div>
      </form>
    </>
  );
}
