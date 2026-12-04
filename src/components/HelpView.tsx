import type { ReactNode } from "react";
import readmeContent from "../../README.md?raw";
import { resolveLocalAssetUrl } from "../utils/baseUrl";
import { parseInlineMarkdown, parseMarkdown, type InlineToken } from "../utils/markdownParser";

function renderInlineTokens(tokens: InlineToken[], keyPrefix: string): ReactNode[] {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case "text":
        return <span key={key}>{token.text}</span>;
      case "code":
        return (
          <code
            key={key}
            className="rounded border border-[#2C3444] bg-[#171B24] px-1.5 py-0.5 font-mono text-[0.9em] text-amber-300"
          >
            {token.text}
          </code>
        );
      case "bold":
        return (
          <strong key={key} className="font-bold text-slate-100">
            {renderInlineTokens(token.children, key)}
          </strong>
        );
      case "italic":
        return (
          <em key={key} className="italic text-slate-300">
            {renderInlineTokens(token.children, key)}
          </em>
        );
    }
  });
}

export function HelpView() {
  const blocks = parseMarkdown(readmeContent);
  const baseHref = typeof document !== "undefined" ? document.baseURI || window.location.href : "http://localhost/";

  return (
    <article className="mx-auto w-full max-w-4xl rounded-xl border border-[#262C38] bg-[#13161D] px-6 py-8 sm:px-10 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#262C38] pb-4">
        <span className="text-xs font-medium uppercase tracking-wider text-amber-400">
          Documentazione offline · README.md
        </span>
        <a
          href="./"
          className="inline-flex items-center rounded-md border border-[#323A4A] bg-[#1A1F29] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-400/50 hover:text-white"
        >
          Torna all&apos;editor
        </a>
      </div>

      <div className="space-y-4 text-sm leading-relaxed text-slate-300">
        {blocks.map((block, index) => {
          const key = `md-block-${index}`;

          switch (block.type) {
            case "heading":
              if (block.level === 1) {
                return (
                  <h1 key={key} className="text-3xl font-bold tracking-tight text-slate-100">
                    {renderInlineTokens(parseInlineMarkdown(block.text), key)}
                  </h1>
                );
              }
              if (block.level === 2) {
                return (
                  <h2 key={key} className="pt-3 text-xl font-bold tracking-tight text-slate-100">
                    {renderInlineTokens(parseInlineMarkdown(block.text), key)}
                  </h2>
                );
              }
              return (
                <h3 key={key} className="pt-2 text-base font-semibold text-slate-200">
                  {renderInlineTokens(parseInlineMarkdown(block.text), key)}
                </h3>
              );

            case "hr":
              return <hr key={key} className="my-5 border-[#262C38]" />;

            case "paragraph":
              return (
                <p key={key} className="leading-relaxed text-slate-300">
                  {renderInlineTokens(parseInlineMarkdown(block.text), key)}
                </p>
              );

            case "image": {
              const imgUrl = resolveLocalAssetUrl(block.src, baseHref);
              return (
                <figure key={key} className="overflow-hidden rounded-lg border border-[#262C38] bg-[#0B0D11]">
                  <img
                    src={imgUrl}
                    alt={block.alt}
                    loading="lazy"
                    className="block h-auto w-full"
                  />
                  {block.alt && (
                    <figcaption className="border-t border-[#1E2430] px-3 py-2 text-xs text-slate-400">
                      {block.alt}
                    </figcaption>
                  )}
                </figure>
              );
            }

            case "code":
              return (
                <pre
                  key={key}
                  className="overflow-x-auto rounded-lg border border-[#262C38] bg-[#0B0D11] p-4 font-mono text-xs leading-relaxed text-slate-200"
                >
                  <code>{block.code}</code>
                </pre>
              );

            case "list": {
              const ListTag = block.ordered ? "ol" : "ul";
              const listClass = block.ordered
                ? "list-decimal space-y-2 pl-5 text-slate-300"
                : "list-disc space-y-2 pl-5 text-slate-300";

              return (
                <ListTag key={key} className={listClass}>
                  {block.items.map((item, itemIdx) => {
                    const itemKey = `${key}-item-${itemIdx}`;
                    return (
                      <li key={itemKey}>
                        <span>{renderInlineTokens(parseInlineMarkdown(item.text), itemKey)}</span>
                        {item.children.length > 0 && (
                          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-300">
                            {item.children.map((child, childIdx) => {
                              const childKey = `${itemKey}-child-${childIdx}`;
                              return (
                                <li key={childKey}>
                                  {renderInlineTokens(parseInlineMarkdown(child), childKey)}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ListTag>
              );
            }

            case "table":
              return (
                <div key={key} className="overflow-x-auto rounded-lg border border-[#262C38]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-[#191E28] text-slate-200">
                      <tr>
                        {block.headers.map((header, hIdx) => (
                          <th key={`${key}-h-${hIdx}`} className="border-b border-[#262C38] px-3.5 py-2.5 font-semibold">
                            {renderInlineTokens(parseInlineMarkdown(header), `${key}-h-${hIdx}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E2430] bg-[#0E1117] text-slate-300">
                      {block.rows.map((row, rIdx) => (
                        <tr key={`${key}-r-${rIdx}`}>
                          {row.map((cell, cIdx) => (
                            <td key={`${key}-r-${rIdx}-c-${cIdx}`} className="px-3.5 py-2.5">
                              {renderInlineTokens(parseInlineMarkdown(cell), `${key}-r-${rIdx}-c-${cIdx}`)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
          }
        })}
      </div>
    </article>
  );
}
