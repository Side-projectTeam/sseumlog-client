"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";

import { isTabActive, TABS } from "./tabs";

/** 넓은 화면(lg)에서 하단 탭 대신 보여주는 왼쪽 메뉴 */
export function SideNav() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-[#e8e9f3] bg-white px-4 py-8 lg:flex">
      {/* TODO: 로고 이미지로 교체 */}
      <Link href="/" className="px-3 text-2xl font-extrabold text-primary">
        픽 LOG
      </Link>
      <nav aria-label="주요 메뉴" className="mt-10">
        <ul className="flex flex-col gap-1">
          {TABS.map(({ href, label, Icon }) => {
            const active = isTabActive(href, pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors",
                    active ? "bg-surface text-primary" : "text-muted hover:bg-field hover:text-ink",
                  )}
                >
                  <Icon className="size-6" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
