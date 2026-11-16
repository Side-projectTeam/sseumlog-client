import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { useReauthStore } from "@/features/user/store";

import { logout } from "./api";
import { useAuthStore } from "./store";

/** 서버에 refresh 토큰 폐기를 요청하고(실패해도 진행) 로그인 상태·캐시를 지운 뒤 로그인 화면으로 보낸다. */
export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return async ({ callServer = true }: { callServer?: boolean } = {}) => {
    const refreshToken = useAuthStore.getState().session?.refreshToken;
    if (callServer && refreshToken) await logout(refreshToken).catch(() => {});
    useAuthStore.getState().clearSession();
    useReauthStore.getState().setReauthToken(null);
    queryClient.clear();
    router.replace("/login");
  };
}
