"use client";

import { useEffect, useState } from "react";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/hooks/use-hydrated";

// Chrome 계열 전용 이벤트라 DOM 타입에 없다
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISSED_KEY = "install-prompt-dismissed-at";
// "다음에 할게요"를 누르면 이 기간 동안 다시 띄우지 않는다
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

type Mode = "prompt" | "ios" | "kakao";

/** 모바일 브라우저로 들어왔을 때 홈 화면에 앱으로 설치하라고 안내한다. 이미 설치한 앱에서는 띄우지 않는다. */
export function InstallPrompt() {
  const hydrated = useHydrated();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      // 브라우저 기본 설치 배너 대신 우리 시트에서 설치 버튼으로 띄운다
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setClosed(true);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!hydrated || closed || isStandalone() || !isMobile() || isSnoozed()) return null;

  const mode: Mode | null = isKakaoInApp()
    ? "kakao"
    : installEvent
      ? "prompt"
      : isIOS()
        ? "ios"
        : null;
  if (!mode) return null;

  const snooze = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {}
    setClosed(true);
  };

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    // 이 이벤트는 한 번만 쓸 수 있다
    setInstallEvent(null);
    if (outcome === "accepted") setClosed(true);
    else snooze();
  };

  const openExternal = () => {
    window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(window.location.href)}`;
  };

  return (
    <BottomSheet
      title="씀 LOG 앱으로 설치하기"
      description="홈 화면에 추가하면 앱처럼 바로 열고, 화면도 더 넓게 쓸 수 있어요."
      titleAlign="center"
      onClose={snooze}
    >
      {mode === "ios" && (
        <ol className="mt-1 flex flex-col gap-2 rounded-xl bg-surface p-4 text-sm text-ink">
          <li className="flex items-center gap-2">
            <Step n={1} />
            <span>
              Safari 아래(또는 위)의 <ShareIcon /> <b>공유</b> 버튼을 눌러요.
            </span>
          </li>
          <li className="flex items-center gap-2">
            <Step n={2} />
            <span>
              <b>홈 화면에 추가</b>를 눌러요.
            </span>
          </li>
        </ol>
      )}
      {mode === "kakao" && (
        <p className="mt-1 rounded-xl bg-surface p-4 text-center text-sm text-ink">
          카카오톡 안에서는 설치할 수 없어요.
          <br />
          기본 브라우저로 열어서 설치해 주세요.
        </p>
      )}

      <div className="flex flex-col gap-2.5 pt-4">
        {mode === "prompt" && (
          <Button size="md" onClick={install}>
            앱으로 설치하기
          </Button>
        )}
        {mode === "kakao" && (
          <Button size="md" onClick={openExternal}>
            다른 브라우저로 열기
          </Button>
        )}
        <Button size="md" variant="outline" onClick={snooze}>
          {mode === "ios" ? "확인했어요" : "다음에 할게요"}
        </Button>
      </div>
    </BottomSheet>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
      {n}
    </span>
  );
}

function ShareIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="inline size-4 align-[-2px] text-primary"
    >
      <path
        d="M12 15V3m0 0L8 7m4-4 4 4M7 11H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isMobile() {
  return window.matchMedia("(pointer: coarse)").matches;
}

function isIOS() {
  const ua = navigator.userAgent;
  // iPadOS는 Mac처럼 보이므로 터치 지원 여부로 구분한다
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function isKakaoInApp() {
  return /KAKAOTALK/i.test(navigator.userAgent);
}

function isSnoozed() {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY));
    return at > 0 && Date.now() - at < SNOOZE_MS;
  } catch {
    return false;
  }
}
