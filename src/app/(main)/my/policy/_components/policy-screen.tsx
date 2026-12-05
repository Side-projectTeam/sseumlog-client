"use client";

import { useState } from "react";

import { TermsBody } from "@/components/auth/terms-body";
import { PRIVACY_POLICY, TERMS_OF_SERVICE } from "@/features/auth/terms";
import { cn } from "@/lib/cn";

import { MyHeader } from "../../_components/my-header";

const TABS = [PRIVACY_POLICY, TERMS_OF_SERVICE];

export function PolicyScreen() {
  const [index, setIndex] = useState(0);
  const document = TABS[index];

  return (
    <main className="flex flex-1 flex-col bg-field motion-safe:animate-page-in">
      <MyHeader backHref="/my" title="개인정보 처리 방침" centerTitle />

      <div className="flex flex-col gap-3 px-4 pt-5 pb-10 lg:mx-auto lg:w-full lg:max-w-[640px] lg:pt-10">
        <div role="tablist" aria-label="약관 종류" className="flex rounded-lg bg-white p-1">
          {TABS.map((tab, i) => (
            <button
              key={tab.title}
              type="button"
              role="tab"
              aria-selected={i === index}
              onClick={() => setIndex(i)}
              className={cn(
                "h-9 flex-1 rounded-md text-sm transition-colors",
                i === index ? "bg-primary font-semibold text-white" : "text-muted",
              )}
            >
              {tab.title}
            </button>
          ))}
        </div>

        <article role="tabpanel" className="rounded-xl bg-white px-4 py-5">
          <h2 className="mb-4 text-base font-bold">씀 LOG {document.title}</h2>
          <TermsBody document={document} />
        </article>
      </div>
    </main>
  );
}
