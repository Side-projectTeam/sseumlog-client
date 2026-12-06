"use client";

import { useEffect, useId, type ReactNode } from "react";

import { useAnimatedClose } from "@/hooks/use-animated-close";
import { cn } from "@/lib/cn";

type Props = {
  title: ReactNode;
  description?: ReactNode;
  /** primary: 보라색 헤더 (소비 기록 모아보기) */
  variant?: "default" | "primary";
  titleAlign?: "start" | "center";
  /** 작은 제목 + 닫기(X) 없음 (정렬 선택 같은 목록 시트) */
  compact?: boolean;
  onClose: () => void;
  children: ReactNode;
};

export function BottomSheet({
  title,
  description,
  variant = "default",
  titleAlign = "start",
  compact = false,
  onClose,
  children,
}: Props) {
  const titleId = useId();
  // 닫기 버튼·바깥·Esc로 닫을 때는 내려가는 애니메이션 뒤에 닫는다.
  const [closing, requestClose] = useAnimatedClose(onClose);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [requestClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:p-6">
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 bg-black/40",
          closing ? "animate-fade-out" : "motion-safe:animate-fade-in",
        )}
        onClick={requestClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative flex max-h-[92dvh] w-full max-w-[500px] flex-col overflow-hidden rounded-t-[20px] bg-white lg:max-h-[85dvh] lg:rounded-[20px]",
          closing
            ? "animate-sheet-down lg:animate-pop-out"
            : "motion-safe:animate-sheet-up lg:motion-safe:animate-pop-in",
        )}
      >
        <header
          className={cn(
            "relative shrink-0 px-5",
            compact ? "pt-3 pb-1" : "pt-6 pb-4",
            variant === "primary" && "bg-primary text-white",
            titleAlign === "center" && "text-center",
          )}
        >
          <h2 id={titleId} className={compact ? "text-[13px] font-medium" : "text-lg font-bold"}>
            {title}
          </h2>
          {description && (
            <p
              className={cn(
                "mt-1 text-xs",
                variant === "primary" ? "text-white/90" : "text-ink/70",
              )}
            >
              {description}
            </p>
          )}
          {!compact && (
            <button
              type="button"
              aria-label="닫기"
              onClick={requestClose}
              className="absolute top-6 right-4 p-1"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden className="size-5">
                <path
                  d="M6 6l12 12M18 6 6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </header>

        {/* 스크롤 영역 맨 위 입력칸의 포커스 테두리(ring)가 잘리지 않게 위로 여백을 조금 둔다. */}
        <div
          className={cn(
            "-mt-1 overflow-y-auto pt-1 pb-[calc(env(safe-area-inset-bottom)+20px)]",
            !compact && "px-5",
          )}
        >
          {children}
        </div>
      </section>
    </div>
  );
}
