import test from "node:test";
import assert from "node:assert/strict";
import { parseInlineMarkdown, parseMarkdown } from "./markdownParser";

test("parseMarkdown parses headings, paragraphs, images, code blocks, lists, and tables", () => {
  const sample = [
    "# Convertilo",
    "",
    "**Convertilo** (Versione `1.8`) locale.",
    "",
    "---",
    "",
    "### Screenshot",
    "![Schermata iniziale](docs/screenshots/01-schermata-iniziale.png)",
    "",
    "| Tasto | Azione |",
    "| :--- | :--- |",
    "| `Spazio` | Play / Pausa |",
    "",
    "- Voce uno",
    "  - Sottovoce",
    "",
    "```bash",
    "npm run build",
    "```",
  ].join("\n");

  const blocks = parseMarkdown(sample);
  assert.deepEqual(blocks[0], { type: "heading", level: 1, text: "Convertilo" });
  assert.deepEqual(blocks[1], {
    type: "paragraph",
    text: "**Convertilo** (Versione `1.8`) locale.",
  });
  assert.deepEqual(blocks[2], { type: "hr" });
  assert.deepEqual(blocks[3], { type: "heading", level: 3, text: "Screenshot" });
  assert.deepEqual(blocks[4], {
    type: "image",
    alt: "Schermata iniziale",
    src: "docs/screenshots/01-schermata-iniziale.png",
  });
  assert.deepEqual(blocks[5], {
    type: "table",
    headers: ["Tasto", "Azione"],
    rows: [["`Spazio`", "Play / Pausa"]],
  });
  assert.deepEqual(blocks[6], {
    type: "list",
    ordered: false,
    items: [{ text: "Voce uno", children: ["Sottovoce"] }],
  });
  assert.deepEqual(blocks[7], {
    type: "code",
    language: "bash",
    code: "npm run build",
  });
});

test("parseInlineMarkdown handles bold, italic, and inline code", () => {
  const tokens = parseInlineMarkdown("Test **grassetto `v1.8`** e *corsivo*");
  assert.deepEqual(tokens, [
    { type: "text", text: "Test " },
    {
      type: "bold",
      children: [
        { type: "text", text: "grassetto " },
        { type: "code", text: "v1.8" },
      ],
    },
    { type: "text", text: " e " },
    { type: "italic", children: [{ type: "text", text: "corsivo" }] },
  ]);
});
