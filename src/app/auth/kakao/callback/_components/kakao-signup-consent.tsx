"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AgreementChecks, type Agreements } from "@/components/auth/agreement-checks";
import { completeKakaoSignup, exchangeKakaoCode } from "@/features/auth/api";
import { useAuthStore } from "@/features/auth/store";
import { getApiErrorMessage } from "@/lib/api/client";

/** 처음 카카오로 로그인한 사용자에게 필수 약관 동의를 받고 가입을 마친다. */
export function KakaoSignupConsent({ signupToken }: { signupToken: string }) {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [agreements, setAgreements] = useState<Agreements>({
    termsAgreed: false,
    privacyCollectionAgreed: false,
  });
  const [checkError, setCheckError] = useState<string>();

  const completeMutation = useMutation({
    mutationFn: async () => {
      const loginCode = await completeKakaoSignup({ signupToken, ...agreements });
      return exchangeKakaoCode(loginCode);
    },
    onSuccess: (session) => {
      setSession(session);
      router.replace("/");
    },
  });

  const allAgreed = agreements.termsAgreed && agreements.privacyCollectionAgreed;

  return (
    <div className="flex w-full max-w-[400px] flex-col text-left">
      <h1 className="text-xl font-bold">픽 LOG 시작하기</h1>
      <p className="mt-2 text-sm text-muted">서비스 이용을 위해 약관에 동의해 주세요.</p>

      <div className="mt-8">
        <AgreementChecks
          value={agreements}
          onChange={(next) => {
            setAgreements(next);
            setCheckError(undefined);
          }}
          error={checkError}
        />
      </div>

      {completeMutation.isError && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {getApiErrorMessage(completeMutation.error)}
        </p>
      )}

      <button
        type="button"
        disabled={completeMutation.isPending}
        onClick={() => {
          if (!allAgreed) {
            setCheckError("필수 약관에 모두 동의해 주세요.");
            return;
          }
          completeMutation.mutate();
        }}
        className="mt-8 h-[50px] rounded-lg bg-primary text-base font-semibold text-white transition-opacity disabled:opacity-60"
      >
        동의하고 시작하기
      </button>
      {/* 가입 정보가 만료(401)됐으면 처음부터 다시 */}
      <Link href="/login" className="mt-4 text-center text-xs text-muted">
        로그인으로 돌아가기
      </Link>
    </div>
  );
}
