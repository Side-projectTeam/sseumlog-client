import type { TermsBlock, TermsDocument } from "@/features/auth/terms";

/** 약관·정책 본문. 회원가입 약관 시트와 마이 > 개인정보 처리 방침 화면이 같이 쓴다. */
export function TermsBody({ document }: { document: TermsDocument }) {
  return (
    <div className="flex flex-col gap-5 text-[13px] leading-[1.7] text-ink/80">
      {document.sections.map((section, i) => (
        <section key={section.heading ?? i} className="flex flex-col gap-1.5">
          {section.heading && <h3 className="font-semibold text-ink">{section.heading}</h3>}
          {section.blocks.map((block, j) => (
            <Block key={j} block={block} />
          ))}
        </section>
      ))}
    </div>
  );
}

function Block({ block }: { block: TermsBlock }) {
  switch (block.type) {
    case "p":
      return <p>{block.text}</p>;
    case "subheading":
      return <h4 className="mt-1 font-medium text-ink">{block.text}</h4>;
    case "ol":
      return (
        <ol className="list-decimal pl-5">
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      );
    case "ul":
      return (
        <ul className="list-disc pl-5">
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case "table":
      return (
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-field">
              {block.head.map((cell) => (
                <th
                  key={cell}
                  className="border border-[#e5e5e5] px-2 py-1.5 text-left font-medium text-ink"
                >
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td
                    key={j}
                    className={
                      j === 0
                        ? "w-[34%] border border-[#e5e5e5] px-2 py-1.5 align-top"
                        : "border border-[#e5e5e5] px-2 py-1.5 align-top"
                    }
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
  }
}
