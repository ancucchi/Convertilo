export type InlineToken =
  | { type: "text"; text: string }
  | { type: "bold"; children: InlineToken[] }
  | { type: "italic"; children: InlineToken[] }
  | { type: "code"; text: string };

export interface MarkdownListItem {
  text: string;
  children: string[];
}

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "hr" }
  | { type: "paragraph"; text: string }
  | { type: "image"; alt: string; src: string }
  | { type: "code"; language: string; code: string }
  | { type: "list"; ordered: boolean; items: MarkdownListItem[] }
  | { type: "table"; headers: string[]; rows: string[][] };

function parseInlineCodeAndStyles(input: string, allowEmphasis = true): InlineToken[] {
  const tokens: InlineToken[] = [];
  let i = 0;

  const pushText = (text: string) => {
    if (!text) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === "text") {
      prev.text += text;
    } else {
      tokens.push({ type: "text", text });
    }
  };

  while (i < input.length) {
    if (input[i] === "`") {
      const end = input.indexOf("`", i + 1);
      if (end !== -1) {
        tokens.push({ type: "code", text: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    if (allowEmphasis && input.startsWith("**", i)) {
      const end = input.indexOf("**", i + 2);
      if (end !== -1) {
        const inner = input.slice(i + 2, end);
        tokens.push({
          type: "bold",
          children: parseInlineCodeAndStyles(inner, false),
        });
        i = end + 2;
        continue;
      }
    }

    if (allowEmphasis && input[i] === "*" && !input.startsWith("**", i)) {
      const end = input.indexOf("*", i + 1);
      if (end !== -1 && end > i + 1) {
        const inner = input.slice(i + 1, end);
        tokens.push({
          type: "italic",
          children: parseInlineCodeAndStyles(inner, false),
        });
        i = end + 1;
        continue;
      }
    }

    pushText(input[i]);
    i += 1;
  }

  return tokens;
}

export function parseInlineMarkdown(input: string): InlineToken[] {
  return parseInlineCodeAndStyles(input, true);
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.startsWith("|")) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function parseMarkdown(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed === "---") {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        i += 1;
      }
      blocks.push({ type: "code", language, code: codeLines.join("\n") });
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length as 1 | 2 | 3,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    const imageMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(trimmed);
    if (imageMatch) {
      blocks.push({
        type: "image",
        alt: imageMatch[1],
        src: imageMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    if (
      trimmed.startsWith("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    const orderedMatch = /^\d+\.\s+(.+)$/.exec(rawLine);
    const unorderedMatch = /^-\s+(.+)$/.exec(rawLine);
    if (orderedMatch || unorderedMatch) {
      const ordered = Boolean(orderedMatch);
      const items: MarkdownListItem[] = [];
      while (i < lines.length) {
        const line = lines[i];
        const match = ordered ? /^\d+\.\s+(.+)$/.exec(line) : /^-\s+(.+)$/.exec(line);
        if (!match) {
          const nestedMatch = /^\s{2,}-\s+(.+)$/.exec(line);
          if (nestedMatch && items.length > 0) {
            items[items.length - 1].children.push(nestedMatch[1]);
            i += 1;
            continue;
          }
          break;
        }
        items.push({ text: match[1], children: [] });
        i += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const paraLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const nextTrimmed = lines[i].trim();
      if (
        !nextTrimmed ||
        nextTrimmed === "---" ||
        nextTrimmed.startsWith("```") ||
        /^#{1,3}\s+/.test(nextTrimmed) ||
        /^!\[([^\]]*)\]\(([^)]+)\)$/.test(nextTrimmed) ||
        nextTrimmed.startsWith("|") ||
        /^-\s+/.test(lines[i]) ||
        /^\d+\.\s+/.test(lines[i])
      ) {
        break;
      }
      paraLines.push(nextTrimmed);
      i += 1;
    }
    blocks.push({ type: "paragraph", text: paraLines.join(" ") });
  }

  return blocks;
}
