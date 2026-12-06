import { apiClient, type ApiResponse } from "@/lib/api/client";

import type { FindEmailForm, LoginForm, SignupForm } from "./schemas";

export type EmailAuthPurpose = "SIGNUP" | "PASSWORD_RESET" | "PROFILE_EMAIL_LINK";

export type SignupResponse = {
  id: number;
  email: string;
  name: string;
};

export async function sendEmailCode(body: { email: string; purpose: EmailAuthPurpose }) {
  const { data } = await apiClient.post<ApiResponse<null>>("/api/email-auth/send", body);
  return data;
}

export async function verifyEmailCode(body: {
  email: string;
  purpose: EmailAuthPurpose;
  code: string;
}) {
  const { data } = await apiClient.post<ApiResponse<null>>("/api/email-auth/verify", body);
  return data;
}

export async function signup({ passwordConfirm: _, ...body }: SignupForm) {
  const { data } = await apiClient.post<ApiResponse<SignupResponse>>("/api/users/signup", body);
  return data;
}

export type LoginResponse = {
  userId: number;
  email: string;
  accessToken: string;
  refreshToken: string;
  tokenType: string;
};

export async function login(body: LoginForm) {
  const { data } = await apiClient.post<ApiResponse<LoginResponse>>("/api/auth/login", body);
  return data;
}

export type FindEmailResponse = {
  /** 서버에서 마스킹된 이메일 (예: a***@gmail.com) */
  email: string;
  /** 가입 시각 (ISO 8601) */
  createdAt: string | null;
};

// 계정이 없으면 404 USER_NOT_FOUND로 응답한다.
export async function findEmail(body: FindEmailForm) {
  const { data } = await apiClient.post<ApiResponse<FindEmailResponse>>(
    "/api/users/find-email",
    body,
  );
  return data;
}

// 이메일 인증(PASSWORD_RESET)에 쓴 인증코드를 같이 보낸다.
export async function resetPassword(body: {
  email: string;
  verificationCode: string;
  newPassword: string;
}) {
  const { data } = await apiClient.post<ApiResponse<null>>("/api/users/password/reset", body);
  return data;
}

// 카카오 로그인 후 백엔드가 프론트로 돌려준 일회용 code를 로그인 토큰으로 바꾼다.
// 응답은 Map<String, String>이라 키를 하나씩 꺼낸다.
export async function exchangeKakaoCode(code: string) {
  const { data } = await apiClient.post<ApiResponse<Record<string, string>>>(
    "/api/auth/kakao/exchange",
    { code },
  );
  const result = data.data;
  if (!result.accessToken) throw new Error("카카오 로그인에 실패했어요. 다시 시도해 주세요.");
  return {
    userId: Number(result.userId ?? 0),
    email: result.email ?? "",
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  };
}

/**
 * 처음 카카오로 로그인한 사용자의 필수 약관 동의를 마치고 가입을 완료한다.
 * 돌려받은 loginCode는 exchangeKakaoCode로 로그인 토큰으로 바꾼다.
 */
export async function completeKakaoSignup(body: {
  signupToken: string;
  termsAgreed: boolean;
  privacyCollectionAgreed: boolean;
}) {
  const { data } = await apiClient.post<ApiResponse<{ loginCode: string }>>(
    "/api/auth/kakao/signup/complete",
    body,
  );
  return data.data.loginCode;
}

/** 서버에서 refresh 토큰을 폐기한다. 실패해도 프론트 로그아웃은 진행한다. */
export async function logout(refreshToken: string) {
  await apiClient.post<ApiResponse<null>>("/api/auth/logout", { refreshToken });
}
