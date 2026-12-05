import Image from "next/image";
import { type ReactNode } from "react";

import { cn } from "@/lib/cn";

type Props = {
  /** 폼 영역 배경 (기본 흰색) */
  className?: string;
  children: ReactNode;
};

/**
 * 로그인 외 인증 화면(회원가입·계정 찾기) 틀.
 * 휴대폰에서는 폼만 한 열로, 넓은 화면(lg)에서는 로그인 화면처럼 왼쪽 브랜드 영역 + 오른쪽 폼으로 보여준다.
 */
export function AuthShell({ className = "bg-white", children }: Props) {
  return (
    <main className="flex min-h-dvh flex-col lg:flex-row lg:bg-primary">
      <section
        aria-hidden
        className="relative hidden flex-1 flex-col justify-center px-20 py-16 lg:flex"
      >
        {/* 보라 배경에서는 흰 바탕 로고를 쓴다. (흰 배경에서는 logo.png) */}
        <Image
          src="/images/logo-on-primary.png"
          alt=""
          width={36}
          height={36}
          className="absolute top-10 left-20 size-9"
        />
        <p className="text-5xl leading-[1.3] font-bold text-white">
          내 소비를 기록하고
          <br />
          좋은 소비를 발견해요
        </p>
        {/* TODO: 시안 캡쳐에서 잘라낸 임시 이미지. 원본 에셋으로 교체 */}
        <Image src="/images/pig.png" width={280} height={245} alt="" className="mt-16 w-[340px]" />
      </section>

      <div
        className={cn(
          "flex flex-1 flex-col px-5 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+16px)] lg:w-[520px] lg:flex-none lg:px-16 lg:py-12",
          className,
        )}
      >
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col">{children}</div>
      </div>
    </main>
  );
}
