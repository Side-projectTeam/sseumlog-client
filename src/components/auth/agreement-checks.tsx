"use client";

import { useState } from "react";

import { ChevronRightIcon } from "@/components/icons/chevron-icons";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PRIVACY_COLLECTION, TERMS_OF_SERVICE, type TermsDocument } from "@/features/auth/terms";
import { cn } from "@/lib/cn";

export type Agreements = {
  termsAgreed: boolean;
  privacyCollectionAgreed: boolean;
};

const items: { key: keyof Agreements; label: string; document: TermsDocument }[] = [
  { key: "termsAgreed", label: "[필수] 이용약관 동의", document: TERMS_OF_SERVICE },
  {
    key: "privacyCollectionAgreed",
    label: "[필수] 개인정보 수집·이용 동의",
    document: PRIVACY_COLLECTION,
  },
];

type Props = {
  value: Agreements;
  onChange: (value: Agreements) => void;
  error?: string;
};

export function AgreementChecks({ value, onChange, error }: Props) {
  const all = items.every(({ key }) => value[key]);
  const [opened, setOpened] = useState<(typeof items)[number]>();

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="sr-only">약관 동의</legend>
      {/* 시안에서 "전체 동의"는 체크 표시 없이 제목처럼 보인다. 누르면 전부 체크·해제된다. */}
      <label className="mb-1 flex cursor-pointer items-center text-[15px] font-medium">
        <input
          type="checkbox"
          checked={all}
          onChange={(e) =>
            onChange({ termsAgreed: e.target.checked, privacyCollectionAgreed: e.target.checked })
          }
          className="peer sr-only"
        />
        <span
          className={cn(
            "rounded peer-focus-visible:ring-2 peer-focus-visible:ring-primary",
            all && "text-primary",
          )}
        >
          전체 동의
        </span>
      </label>
      {items.map((item) => (
        <div
          key={item.key}
          className="flex h-[38px] items-center justify-between gap-2 rounded-lg bg-field pr-2 pl-3"
        >
          <Check
            checked={value[item.key]}
            onChange={(checked) => onChange({ ...value, [item.key]: checked })}
          >
            {item.label}
          </Check>
          <button
            type="button"
            onClick={() => setOpened(item)}
            aria-label={`${item.document.title} 보기`}
            className="-mr-1 shrink-0 p-1 text-muted"
          >
            <ChevronRightIcon className="size-5" />
          </button>
        </div>
      ))}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      {opened && (
        <TermsSheet
          document={opened.document}
          agreed={value[opened.key]}
          onAgree={() => {
            onChange({ ...value, [opened.key]: true });
            setOpened(undefined);
          }}
          onClose={() => setOpened(undefined)}
        />
      )}
    </fieldset>
  );
}

function TermsSheet({
  document,
  agreed,
  onAgree,
  onClose,
}: {
  document: TermsDocument;
  agreed: boolean;
  onAgree: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet title={document.title} onClose={onClose}>
      <div className="flex flex-col gap-5 text-[13px] leading-[1.7] text-ink/80">
        {document.sections.map((section) => (
          <section key={section.heading}>
            <h3 className="font-semibold text-ink">{section.heading}</h3>
            <ul className="mt-1 flex flex-col gap-1">
              {section.body.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <button
        type="button"
        onClick={agreed ? onClose : onAgree}
        className="mt-6 h-12 w-full rounded-xl bg-primary text-[15px] font-semibold text-white"
      >
        {agreed ? "확인" : "동의하기"}
      </button>
    </BottomSheet>
  );
}

function Check({
  checked,
  onChange,
  className,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-2 text-xs", className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "flex size-3.5 shrink-0 items-center justify-center rounded-full border bg-white transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary",
          checked ? "border-primary bg-primary text-white" : "border-[#c4c4c4] text-transparent",
        )}
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-2.5">
          <path
            d="m5 12 5 5 9-10"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {children}
    </label>
  );
}
