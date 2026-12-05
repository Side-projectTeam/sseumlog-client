"use client";

import { useState } from "react";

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
    <fieldset className="flex flex-col gap-3">
      <legend className="sr-only">약관 동의</legend>
      <Check
        checked={all}
        onChange={(checked) => onChange({ termsAgreed: checked, privacyCollectionAgreed: checked })}
        className="border-b border-[#ececec] pb-3 font-semibold"
      >
        전체 동의
      </Check>
      {items.map((item) => (
        <div key={item.key} className="flex items-center justify-between gap-2">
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
            className="shrink-0 px-1 text-xs text-muted underline underline-offset-2"
          >
            보기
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
    <label className={cn("flex cursor-pointer items-center gap-2.5 text-sm", className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary",
          checked ? "border-primary bg-primary text-white" : "border-[#d0d0d0] text-transparent",
        )}
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-3.5">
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
