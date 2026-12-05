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

type Step = "account" | "profile";

const DUPLICATE_EMAIL_MESSAGE = "이미 가입된 이메일이에요.";

/**
 * 1단계: 이메일 인증 → 비밀번호 → 약관 동의
 * 2단계: 이름·휴대폰 번호 입력 후 가입
 * 서버는 가입 요청 때 이메일 인증 완료 여부(인증 후 10분 이내)와 이메일 중복을 확인한다.
 */
export function SignupForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("account");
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
        setStep("account");
        setError("email", { message: DUPLICATE_EMAIL_MESSAGE });
      } else if (errorCode === "EMAIL_NOT_VERIFIED" || errorCode === "EXPIRED_EMAIL_CODE") {
        resetVerification();
        setStep("account");
        setError("email", { message: "이메일 인증이 만료됐어요. 다시 인증해 주세요." });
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

  const goToProfile = async () => {
    const valid = await trigger([
      "email",
      "password",
      "passwordConfirm",
      "termsAgreed",
      "privacyCollectionAgreed",
    ]);
    if (!emailVerified) {
      if (!getFieldState("email").invalid) {
        setError("email", { message: "이메일 인증을 완료해 주세요." });
      }
      return;
    }
    if (valid) setStep("profile");
  };

  const onSubmit = handleSubmit((values) => signupMutation.mutate(values));

  const codeSent = countdown.started && !emailVerified;
  const codeError = countdown.expired
    ? "제한 시간이 지나 인증코드를 재전송해주세요."
    : verifyMutation.isError
      ? getApiErrorMessage(verifyMutation.error)
      : sendCodeMutation.isError && !errors.email
        ? getApiErrorMessage(sendCodeMutation.error)
        : undefined;
  const signupError =
    signupMutation.isError && step === "profile"
      ? getApiErrorMessage(signupMutation.error)
      : undefined;

  return (
    <>
      {step === "account" ? (
        <AuthHeader title="회원가입" backHref="/login" />
      ) : (
        <AuthHeader title="회원가입" onBack={() => setStep("account")} />
      )}

      <form onSubmit={onSubmit} noValidate className="mt-10 flex flex-col">
        {step === "account" ? (
          <>
            <div className="flex flex-col gap-[17px]">
              <div className="flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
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
                      hint={emailVerified ? "이메일 인증이 완료됐어요." : undefined}
                      {...register("email", {
                        onChange: () => {
                          // 중복·인증 안내는 이메일을 고치면 지운다.
                          if (errors.email) clearErrors("email");
                          if (countdown.started) resetVerification();
                        },
                      })}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={emailVerified ? resetVerification : requestCode}
                    disabled={sendCodeMutation.isPending}
                    className="mt-[30px] h-[50px] shrink-0 rounded-lg border border-primary px-3.5 text-sm font-semibold text-primary transition-opacity disabled:opacity-60"
                  >
                    {emailVerified ? "변경" : countdown.started ? "재전송" : "인증 요청"}
                  </button>
                </div>

                {codeSent && (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <div className="relative min-w-0 flex-1">
                        <input
                          aria-label="이메일 인증코드"
                          autoComplete="one-time-code"
                          placeholder="메일로 받은 인증코드 입력"
                          value={code}
                          maxLength={6}
                          onChange={(e) => {
                            setCode(e.target.value.replace(/\s/g, ""));
                            verifyMutation.reset();
                          }}
                          aria-invalid={!!codeError}
                          aria-describedby="code-message"
                          className={cn(
                            "h-[50px] w-full rounded-lg bg-field pr-16 pl-[15px] text-[15px] outline-none",
                            "ring-1 ring-primary placeholder:text-muted",
                            "aria-invalid:bg-white aria-invalid:ring-danger",
                          )}
                        />
                        {!countdown.expired && (
                          <span className="absolute top-1/2 right-[15px] -translate-y-1/2 text-xs text-danger tabular-nums">
                            {formatCountdown(countdown.remaining)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => verifyMutation.mutate()}
                        disabled={!code || countdown.expired || verifyMutation.isPending}
                        className="h-[50px] shrink-0 rounded-lg bg-primary px-[18px] text-sm font-semibold text-white transition-opacity disabled:opacity-60"
                      >
                        확인
                      </button>
                    </div>
                    <p
                      id="code-message"
                      role={codeError ? "alert" : undefined}
                      className={cn("text-xs", codeError ? "text-danger" : "text-muted")}
                    >
                      {codeError ?? `${email}로 인증코드를 보냈어요. 메일함을 확인해 주세요.`}
                    </p>
                  </div>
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
            </div>
            <div className="mt-[30px]">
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
            <PrimaryButton type="button" onClick={goToProfile} className="mt-[30px]">
              다음
            </PrimaryButton>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-[17px]">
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
            </div>

            {signupError && (
              <p role="alert" className="mt-4 text-center text-sm text-danger">
                {signupError}
              </p>
            )}

            <PrimaryButton type="submit" disabled={signupMutation.isPending} className="mt-[30px]">
              가입하기
            </PrimaryButton>
          </>
        )}
      </form>
    </>
  );
}
