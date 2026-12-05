import Image from "next/image";
import Link from "next/link";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "페이지를 찾을 수 없어요 | 씀 LOG",
};

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-primary px-5 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+24px)] text-center text-white">
      <div className="flex flex-col items-center motion-safe:animate-page-in">
        {/* TODO: 시안 캡쳐에서 잘라낸 임시 이미지. 원본 에셋으로 교체 */}
        <Image
          src="/images/pig.png"
          width={280}
          height={245}
          alt=""
          priority
          className="w-[150px] motion-safe:animate-float lg:w-[200px]"
        />
        <p className="mt-6 text-6xl font-extrabold tracking-tight lg:text-7xl">404</p>
        <h1 className="mt-3 text-xl font-bold lg:text-2xl">페이지를 찾을 수 없어요</h1>
        <p className="mt-2 text-sm leading-relaxed text-white/80">
          주소가 잘못되었거나 사라진 페이지예요.
          <br />
          홈에서 다시 시작해 주세요.
        </p>
        <Link
          href="/"
          className="mt-8 flex h-12 w-[220px] items-center justify-center rounded-full bg-white text-[15px] font-semibold text-primary transition-transform duration-150 active:scale-[0.97]"
        >
          홈으로 가기
        </Link>
      </div>
    </main>
  );
}
