"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";

import { isTabActive, TABS } from "./tabs";

// 하단 탭 둥근 모서리 뒤로 보이는 색을 화면 배경에 맞춘다.
// (cacheComponents가 이전 화면을 숨긴 채 DOM에 남겨서 CSS :has()로는 판단할 수 없다)
function cornerBackground(pathname: string) {
  if (pathname === "/") return "bg-room";
  if (pathname === "/spending/report" || pathname === "/spending/budget") return "bg-field";
  if (pathname.startsWith("/my")) return "bg-field";
  return "bg-white";
}

const HIDDEN_PATHS = new Set(["/my/verify-password"]);

export function BottomNav() {
  const pathname = usePathname();

  // 비밀번호 확인 화면은 시안에 하단 탭이 없다.
  if (HIDDEN_PATHS.has(pathname)) return null;

  return (
    // 넓은 화면(lg)에서는 왼쪽 SideNav가 대신한다.
    <nav
      aria-label="주요 메뉴"
      className={cn("sticky bottom-0 z-10 lg:hidden", cornerBackground(pathname))}
    >
      <div className="rounded-t-[20px] bg-white pb-[env(safe-area-inset-bottom)]">
        <ul className="flex h-[60px] items-center">
          {TABS.map(({ href, label, Icon }) => {
            const active = isTabActive(href, pathname);
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center gap-1 text-[11px]",
                    active ? "text-primary" : "text-muted",
                  )}
                >
                  <Icon className="size-6" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
