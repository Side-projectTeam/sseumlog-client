import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type Session = {
  userId: number;
  email: string;
  accessToken: string;
  /** 이전 버전에서 저장된 세션에는 없을 수 있다. */
  refreshToken?: string;
};

type AuthState = {
  session: Session | null;
  setSession: (session: Session) => void;
  setTokens: (tokens: { accessToken: string; refreshToken?: string }) => void;
  clearSession: () => void;
};

// 서버가 토큰을 응답 body로만 줘서 로그인 상태(access·refresh 토큰)를 localStorage에 둔다.
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
      setTokens: (tokens) =>
        set(({ session }) => (session ? { session: { ...session, ...tokens } } : {})),
      clearSession: () => set({ session: null }),
    }),
    { name: "sseumlog-auth", storage: createJSONStorage(() => localStorage) },
  ),
);
