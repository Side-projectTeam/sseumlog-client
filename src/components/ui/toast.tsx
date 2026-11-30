"use client";

import { create } from "zustand";

import { cn } from "@/lib/cn";

const VISIBLE_MS = 2600;
const LEAVE_MS = 220;

type ToastItem = { id: number; message: string; leaving: boolean };

const useToastStore = create<{ current: ToastItem | null }>(() => ({ current: null }));

let leaveTimer: ReturnType<typeof setTimeout> | undefined;
let removeTimer: ReturnType<typeof setTimeout> | undefined;
let nextId = 0;

/** 화면 아래에 짧은 안내를 띄운다. 새 토스트가 오면 이전 것을 바로 바꾼다. */
export function toast(message: string) {
  clearTimeout(leaveTimer);
  clearTimeout(removeTimer);
  useToastStore.setState({ current: { id: ++nextId, message, leaving: false } });

  leaveTimer = setTimeout(() => {
    useToastStore.setState((s) => (s.current ? { current: { ...s.current, leaving: true } } : s));
    removeTimer = setTimeout(() => useToastStore.setState({ current: null }), LEAVE_MS);
  }, VISIBLE_MS);
}

export function Toaster() {
  const current = useToastStore((s) => s.current);

  return (
    // 휴대폰에서는 하단 탭(60px) 위, 넓은 화면(lg)에서는 화면 아래 가운데.
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+76px)] z-[60] flex justify-center px-5 lg:bottom-10"
    >
      {current && (
        <p
          key={current.id}
          className={cn(
            "max-w-[400px] rounded-full bg-ink/90 px-5 py-3 text-center text-sm font-medium text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)] backdrop-blur-sm",
            current.leaving ? "animate-pop-out" : "motion-safe:animate-pop-in",
          )}
        >
          {current.message}
        </p>
      )}
    </div>
  );
}
