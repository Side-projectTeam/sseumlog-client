import { cn } from "@/lib/cn";

export type Agreements = {
  termsAgreed: boolean;
  privacyCollectionAgreed: boolean;
};

const items: { key: keyof Agreements; label: string }[] = [
  { key: "termsAgreed", label: "[필수] 이용약관 동의" },
  { key: "privacyCollectionAgreed", label: "[필수] 개인정보 수집·이용 동의" },
];

type Props = {
  value: Agreements;
  onChange: (value: Agreements) => void;
  error?: string;
};

// TODO: 약관 시안·본문 링크가 나오면 맞추기
export function AgreementChecks({ value, onChange, error }: Props) {
  const all = items.every(({ key }) => value[key]);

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
      {items.map(({ key, label }) => (
        <Check
          key={key}
          checked={value[key]}
          onChange={(checked) => onChange({ ...value, [key]: checked })}
        >
          {label}
        </Check>
      ))}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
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
