import axios, { isAxiosError, type InternalAxiosRequestConfig } from "axios";

import { useAuthStore } from "@/features/auth/store";
import { DISABLE_AUTH_REDIRECT } from "@/lib/dev-flags";

export type ApiResponse<T> = {
  success: boolean;
  code: string;
  message: string;
  data: T;
};

type TokenResponse = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
};

// 같은 origin의 /api/* 로 요청하고, next.config.ts의 rewrites가 백엔드로 전달한다.
export const apiClient = axios.create({
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().session?.accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 동시에 여러 요청이 401을 받아도 refresh는 한 번만 보낸다.
let refreshing: Promise<string | null> | null = null;

function refreshAccessToken() {
  refreshing ??= (async () => {
    const refreshToken = useAuthStore.getState().session?.refreshToken;
    if (!refreshToken) return null;
    try {
      // 인터셉터를 거치지 않도록 apiClient 대신 axios로 보낸다.
      const { data } = await axios.post<ApiResponse<TokenResponse>>("/api/auth/refresh", {
        refreshToken,
      });
      const { accessToken, refreshToken: nextRefreshToken } = data.data;
      useAuthStore.getState().setTokens({ accessToken, refreshToken: nextRefreshToken });
      return accessToken;
    } catch {
      return null;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

function logoutAndRedirect() {
  useAuthStore.getState().clearSession();
  if (DISABLE_AUTH_REDIRECT) return;
  if (typeof window !== "undefined") window.location.replace("/login");
}

apiClient.interceptors.response.use(undefined, async (error) => {
  // 토큰을 보냈는데 401이면 access 토큰이 만료된 것으로 보고 refresh 후 한 번 다시 보낸다.
  // (로그인 실패도 401이라 토큰을 보낸 요청만 처리한다)
  if (
    !isAxiosError(error) ||
    error.response?.status !== 401 ||
    !error.config?.headers.Authorization ||
    typeof window === "undefined"
  ) {
    return Promise.reject(error);
  }

  const config = error.config as InternalAxiosRequestConfig & { _retried?: boolean };
  if (config._retried) {
    logoutAndRedirect();
    return Promise.reject(error);
  }

  const accessToken = await refreshAccessToken();
  if (!accessToken) {
    logoutAndRedirect();
    return Promise.reject(error);
  }
  config._retried = true;
  config.headers.Authorization = `Bearer ${accessToken}`;
  return apiClient(config);
});

export function getApiErrorMessage(error: unknown, fallback = "잠시 후 다시 시도해 주세요.") {
  if (isAxiosError<ApiResponse<unknown>>(error)) {
    return error.response?.data?.message ?? fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}
