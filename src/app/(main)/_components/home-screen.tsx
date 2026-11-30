"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useState } from "react";

import { BellIcon } from "@/components/icons/nav-icons";
import { getHomeSummary } from "@/features/home/api";
import { toYearMonth, useCurrentMonth } from "@/hooks/use-current-month";

import { BudgetCard } from "./budget-card";
import { CategoryShelves } from "./category-shelves";
import { MonthPickerDialog } from "./month-picker-dialog";
import { RecordSheets, type SheetRoute } from "./record/record-sheets";

export function HomeScreen() {
  const currentMonth = useCurrentMonth();
  // 이번 달 기준 몇 달 전을 보고 있는지 (0 = 이번 달)
  const [monthsAgo, setMonthsAgo] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sheets, setSheets] = useState<SheetRoute[]>([]);

  const selected = currentMonth === null ? null : toYearMonth(currentMonth - monthsAgo);

  const { data } = useQuery({
    queryKey: ["home", selected?.key],
    queryFn: () => getHomeSummary(selected!.key),
    enabled: selected !== null,
  });

  return (
    // 브라우저 주소창·툴바가 있는 웹에서도 한 화면에 들어오도록 하단 탭(60px)을 뺀 화면 높이에 맞춘다.
    // 그보다 작은 화면에서는 선반이 겹치지 않게 최소 높이를 두고 스크롤한다.
    // 넓은 화면(lg)에서는 하단 탭이 없고, 왼쪽에 요약 패널·오른쪽에 소비방을 둔다.
    <main className="flex h-[calc(100dvh-60px-env(safe-area-inset-bottom))] min-h-[calc(620px+env(safe-area-inset-top))] flex-col bg-room motion-safe:animate-page-in lg:h-dvh lg:min-h-[640px] lg:flex-row">
      <div className="lg:flex lg:w-[400px] lg:shrink-0 lg:flex-col lg:bg-primary lg:pt-6">
        <section className="bg-primary px-5 pt-[env(safe-area-inset-top)] pb-[79px] text-white lg:px-8 lg:pb-6">
          <header className="flex h-12 items-center justify-between">
            <div className="flex items-center gap-2.5">
              {/* TODO: 프로필 이미지 정해지면 교체 (시안 캡쳐에서 잘라낸 임시 이미지) */}
              <Image
                src="/images/home/profile.png"
                width={44}
                height={44}
                alt=""
                className="size-6 rounded-md"
              />
              <h1 className="text-xl font-bold">{data ? `${data.nickname}의 소비방` : ""}</h1>
            </div>
            {/* TODO: 알림 화면이 생기면 연결 */}
            <button type="button" aria-label="알림" className="relative -mr-1 p-1">
              <BellIcon className="size-6" />
              {data?.hasUnreadNotification && (
                <span className="absolute top-1 right-0.5 size-1.5 rounded-full bg-[#ea3323]" />
              )}
            </button>
          </header>

          <nav aria-label="월 선택" className="mt-[23px] flex h-[30px] items-center gap-1">
            <MonthButton
              direction="prev"
              onClick={() => setMonthsAgo((n) => n + 1)}
              disabled={!selected}
            />
            <button
              type="button"
              aria-live="polite"
              aria-haspopup="dialog"
              aria-label={selected ? `${selected.year}년 ${selected.month}월, 월 선택` : "월 선택"}
              disabled={!selected}
              onClick={() => setPickerOpen(true)}
              className="min-w-[46px] text-center text-lg font-bold"
            >
              {selected ? `${selected.month}월` : ""}
            </button>
            <MonthButton
              direction="next"
              onClick={() => setMonthsAgo((n) => n - 1)}
              disabled={monthsAgo === 0}
            />
          </nav>
        </section>

        <div className="relative -mt-[67px] px-5 lg:mt-0 lg:px-8">
          <BudgetCard summary={data} isCurrentMonth={monthsAgo === 0} month={selected?.month} />
        </div>
      </div>

      <CategoryShelves
        categories={data?.categories ?? []}
        onOpenRecords={() => setSheets([{ type: "list" }])}
        onAdd={() => setSheets([{ type: "decorate" }])}
      />

      <RecordSheets nickname={data?.nickname ?? ""} stack={sheets} onChange={setSheets} />
      {pickerOpen && currentMonth !== null && (
        <MonthPickerDialog
          value={currentMonth - monthsAgo}
          max={currentMonth}
          onApply={(monthIndex) => setMonthsAgo(currentMonth - monthIndex)}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </main>
  );
}

function MonthButton({
  direction,
  ...props
}: { direction: "prev" | "next" } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={direction === "prev" ? "이전 달" : "다음 달"}
      className="p-0.5 transition-opacity disabled:opacity-40"
      {...props}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden className="size-6">
        <path
          d={direction === "prev" ? "m15 4-8 8 8 8" : "m9 4 8 8-8 8"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
