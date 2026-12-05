"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Controller, useForm, useWatch, type Control, type UseFormSetValue } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { useBudget, useSaveBudget } from "@/features/budget/queries";
import { budgetFormSchema, toAmount, type BudgetFormValues } from "@/features/budget/schemas";
import type { Budget } from "@/features/budget/types";
import { CATEGORIES } from "@/features/home/categories";
import { CATEGORY_IDS } from "@/features/home/types";
import { REPORT_CATEGORY_ORDER } from "@/features/report/api";
import { toYearMonth, useCurrentMonth } from "@/hooks/use-current-month";
import { getApiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/cn";

export function BudgetScreen() {
  const currentMonth = useCurrentMonth();
  const month = currentMonth === null ? null : toYearMonth(currentMonth);
  const { data: budget } = useBudget(month?.key);

  return (
    <main className="flex flex-1 flex-col bg-field motion-safe:animate-page-in">
      <header className="relative z-[1] flex h-12 items-center bg-white px-4 pt-[env(safe-area-inset-top)] shadow-[0_2px_4px_rgba(0,0,0,0.06)]">
        <Link href="/spending" aria-label="뒤로 가기" className="-ml-1 p-1">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden className="size-6">
            <path d="m15 5-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </Link>
        <h1 className="ml-1 text-lg font-bold">예산 설정</h1>
      </header>

      <div className="flex flex-1 flex-col px-4 pt-5 lg:mx-auto lg:w-full lg:max-w-[640px] lg:pt-10 lg:pb-12">
        <h2 className="text-lg font-bold">
          <span className="text-primary">{month ? `${month.month}월` : ""}</span> 예산 설정
        </h2>
        {budget && month ? (
          <BudgetForm key={month.key} yearMonth={month.key} budget={budget} />
        ) : (
          <div aria-hidden className="mt-3 h-[300px] animate-pulse rounded-xl bg-white" />
        )}
      </div>
    </main>
  );
}

const format = (value: number) => value.toLocaleString("ko-KR");

// 필수 금액이 0이면(아직 설정 안 한 달) 빈칸으로 두어, 직접 채워야 저장 버튼이 켜지게 한다.
const formatRequired = (value: number) => (value ? format(value) : "");

function toFormValues(budget: Budget): BudgetFormValues {
  return {
    income: formatRequired(budget.income),
    plannedExpense: formatRequired(budget.plannedExpense),
    targetBudget: formatRequired(budget.targetBudget),
    targetSaving: formatRequired(budget.targetSaving),
    resolution: budget.resolution,
    categories: Object.fromEntries(
      CATEGORY_IDS.map((id) => [id, format(budget.categories[id])]),
    ) as BudgetFormValues["categories"],
  };
}

type CategoryId = (typeof CATEGORY_IDS)[number];

function BudgetForm({ yearMonth, budget }: { yearMonth: string; budget: Budget }) {
  const router = useRouter();
  const saveMutation = useSaveBudget(yearMonth);
  // 합계가 목표 예산을 넘었을 때 방금 고친 카테고리에 안내를 띄운다.
  const [lastEdited, setLastEdited] = useState<CategoryId>();
  const {
    control,
    register,
    setValue,
    getValues,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: toFormValues(budget),
    // 입력할 때마다 검사해서, 다 맞게 채워야 저장 버튼이 켜진다.
    mode: "onChange",
  });

  const [targetBudget, categories] = useWatch({ control, name: ["targetBudget", "categories"] });
  const overAmount =
    CATEGORY_IDS.reduce((sum, id) => sum + toAmount(categories[id]), 0) - toAmount(targetBudget);
  const overMessage =
    overAmount > 0 ? `목표 예산을 ${format(overAmount)}원 초과했어요.` : undefined;

  // 카테고리 예산은 퍼센트로 정하므로, 목표 예산이 바뀌면 같은 비율로 금액을 다시 계산한다.
  const rescaleCategories = (nextTarget: string) => {
    const prev = toAmount(getValues("targetBudget"));
    const next = toAmount(nextTarget);
    if (!prev) return;
    for (const id of CATEGORY_IDS) {
      const amount = toAmount(getValues(`categories.${id}`));
      setValue(`categories.${id}`, format(Math.round((amount * next) / prev)), {
        shouldDirty: true,
      });
    }
  };

  const submit = handleSubmit((values) =>
    saveMutation.mutate(
      {
        income: toAmount(values.income),
        plannedExpense: toAmount(values.plannedExpense),
        targetBudget: toAmount(values.targetBudget),
        targetSaving: toAmount(values.targetSaving),
        resolution: values.resolution.trim(),
        categories: Object.fromEntries(
          CATEGORY_IDS.map((id) => [id, toAmount(values.categories[id])]),
        ) as Budget["categories"],
      },
      { onSuccess: () => router.push("/spending") },
    ),
  );

  const amountFields = [
    { name: "income", label: "수입" },
    { name: "plannedExpense", label: "예정 지출" },
    { name: "targetBudget", label: "목표 예산" },
    { name: "targetSaving", label: "목표 저축액" },
  ] as const;

  return (
    <form onSubmit={submit} noValidate className="mt-3 flex flex-1 flex-col gap-3">
      <section className="flex flex-col gap-3 rounded-xl bg-white p-4">
        {amountFields.map(({ name, label }) => (
          <Row key={name} label={label} htmlFor={name} error={errors[name]?.message}>
            <AmountInput
              control={control}
              name={name}
              id={name}
              onValueChange={name === "targetBudget" ? rescaleCategories : undefined}
            />
          </Row>
        ))}
        <Row label="다짐" htmlFor="resolution" error={errors.resolution?.message}>
          <input
            id="resolution"
            maxLength={30}
            placeholder="이번 달 다짐"
            className={inputClass}
            {...register("resolution")}
          />
        </Row>
      </section>

      <section className="rounded-xl bg-white p-4">
        <h3 className="text-[13px] font-bold">카테고리별 예산</h3>
        <p className="mt-0.5 text-[10px] text-muted">
          ※ 카테고리별 예산은 목표 예산 내에서 퍼센트로 설정하면 금액이 자동으로 계산됩니다.
        </p>
        <ul className="mt-3 flex flex-col gap-2">
          {REPORT_CATEGORY_ORDER.map((id) => {
            const showOver = !!overMessage && lastEdited === id;
            return (
              <li key={id} className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <label htmlFor={`category-${id}-percent`} className="flex-1 text-[13px]">
                    {CATEGORIES[id].name}
                  </label>
                  <div className="w-[104px]">
                    <AmountInput
                      control={control}
                      name={`categories.${id}`}
                      id={`category-${id}`}
                      align="right"
                      // 금액은 퍼센트에서 자동으로 계산된다.
                      readOnly
                      tabIndex={-1}
                      aria-label={`${CATEGORIES[id].name} 금액`}
                      invalid={showOver}
                      describedBy={showOver ? `category-${id}-over` : undefined}
                    />
                  </div>
                  <CategoryPercent
                    control={control}
                    setValue={setValue}
                    id={id}
                    invalid={showOver}
                    onEdit={() => setLastEdited(id)}
                  />
                </div>
                {showOver && (
                  <p
                    id={`category-${id}-over`}
                    role="alert"
                    className="text-right text-[11px] text-danger"
                  >
                    {overMessage}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        {/* 목표 예산을 줄여서 넘은 경우처럼 어느 카테고리 때문인지 모를 때 */}
        {overMessage && !lastEdited && (
          <p role="alert" className="mt-2 text-[11px] text-danger">
            {overMessage}
          </p>
        )}
      </section>

      {saveMutation.isError && (
        <p role="alert" className="text-center text-sm text-danger">
          {getApiErrorMessage(saveMutation.error)}
        </p>
      )}

      {/* 하단 탭 위에 떠 있는 저장 버튼 */}
      <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom)+12px)] mt-auto pt-2 pb-3">
        <Button
          type="submit"
          disabled={!isValid || saveMutation.isPending}
          className="w-full rounded-xl"
        >
          저장
        </Button>
      </div>
    </form>
  );
}

/**
 * 목표 예산 대비 카테고리 예산 비율.
 * 퍼센트를 고치면 금액을 목표 예산 × 퍼센트로 채운다.
 */
function CategoryPercent({
  control,
  setValue,
  id,
  invalid,
  onEdit,
}: {
  control: Control<BudgetFormValues>;
  setValue: UseFormSetValue<BudgetFormValues>;
  id: CategoryId;
  invalid: boolean;
  onEdit: () => void;
}) {
  const [target, value] = useWatch({ control, name: ["targetBudget", `categories.${id}`] });
  const targetAmount = toAmount(target);
  const percent = targetAmount ? Math.round((toAmount(value) / targetAmount) * 100) : 0;
  // 입력 중에는 친 그대로 보여주고, 칸을 벗어나면 금액에서 다시 계산한 값을 보여준다.
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div className="relative w-[52px]">
      <input
        id={`category-${id}-percent`}
        inputMode="numeric"
        aria-label={`${CATEGORIES[id].name} 퍼센트`}
        aria-invalid={invalid}
        disabled={!targetAmount}
        title={targetAmount ? undefined : "목표 예산을 먼저 입력해 주세요."}
        value={draft ?? String(percent)}
        onFocus={() => setDraft(String(percent))}
        onBlur={() => setDraft(null)}
        onChange={(e) => {
          const digits = e.target.value
            .replace(/\D/g, "")
            .replace(/^0+(?=\d)/, "")
            .slice(0, 3);
          setDraft(digits);
          onEdit();
          const amount = Math.round((targetAmount * Number(digits || 0)) / 100);
          setValue(`categories.${id}`, format(amount), {
            shouldDirty: true,
            shouldValidate: true,
          });
        }}
        className={cn(inputClass, "pr-5 pl-1.5 text-right disabled:opacity-60")}
      />
      <span className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 text-[13px]">
        %
      </span>
    </div>
  );
}

type AmountName =
  | "income"
  | "plannedExpense"
  | "targetBudget"
  | "targetSaving"
  | `categories.${(typeof CATEGORY_IDS)[number]}`;

function AmountInput({
  control,
  name,
  id,
  align = "left",
  readOnly = false,
  invalid = false,
  describedBy,
  tabIndex,
  "aria-label": ariaLabel,
  onValueChange,
}: {
  control: Control<BudgetFormValues>;
  name: AmountName;
  id: string;
  align?: "left" | "right";
  readOnly?: boolean;
  invalid?: boolean;
  describedBy?: string;
  tabIndex?: number;
  "aria-label"?: string;
  /** 값이 바뀌기 직전에 새 값으로 불린다. (이전 값은 아직 폼에 남아 있다) */
  onValueChange?: (next: string) => void;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="relative">
          <input
            id={id}
            inputMode="numeric"
            placeholder="0"
            readOnly={readOnly}
            aria-invalid={invalid || !!fieldState.error}
            aria-describedby={describedBy}
            aria-label={ariaLabel}
            tabIndex={tabIndex}
            className={cn(
              inputClass,
              "pr-7",
              align === "right" && "text-right",
              readOnly && "text-ink/60 focus:ring-0",
            )}
            {...field}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
              const next = digits ? Number(digits).toLocaleString("ko-KR") : "";
              onValueChange?.(next);
              field.onChange(next);
            }}
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px]">
            원
          </span>
        </div>
      )}
    />
  );
}

const inputClass =
  "h-10 w-full rounded-md bg-field px-3 text-[13px] outline-none ring-primary focus:ring-1 aria-invalid:ring-1 aria-invalid:ring-danger";

function Row({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start">
      <label htmlFor={htmlFor} className="w-[82px] shrink-0 pt-2.5 text-[13px]">
        {label}
      </label>
      <div className="min-w-0 flex-1">
        {children}
        {error && <p className="mt-1 text-[11px] text-danger">{error}</p>}
      </div>
    </div>
  );
}
