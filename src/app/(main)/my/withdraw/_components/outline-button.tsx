import { type ComponentProps } from "react";

import { cn } from "@/lib/cn";

/** 회원탈퇴 시안의 작은 회색 테두리 버튼 */
export function OutlineButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "h-7 min-w-[86px] rounded-[4px] border border-[#8a8a8a] bg-white px-2 text-[13px] text-ink/70 transition-opacity disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}
