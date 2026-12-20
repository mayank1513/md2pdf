import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { md2pdf } from "../../packages/cli/src/shared";

const buildSvgDataUri = (seed: number, width = 160, height = 96): string => {
  const hue = (seed * 47) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" rx="8" fill="hsl(${hue},70%,92%)"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const loadSampleMarkdown = (): string => {
  const samplePath = resolve(import.meta.dirname, "../../sample.md");
  return readFileSync(samplePath, "utf-8")
    .replace(
      "https://upload.wikimedia.org/wikipedia/commons/4/48/Markdown-mark.svg",
      buildSvgDataUri(101, 208, 128),
    )
    .replace(
      "https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png",
      buildSvgDataUri(102, 128, 128),
    )
    .replace(
      "https://example.com/non-existent-broken-image-404.png",
      buildSvgDataUri(103, 160, 96),
    );
};

const stripToc = (md: string): string =>
  //  promptshield-ignore
  md.replace(/<!--\s*toc(?:\s*:\s*\{[\s\S]*?\})?\s*-->/gi, "");

const ensureToc = (md: string): string => {
  //  promptshield-ignore
  if (/<!--\s*toc(?:\s*:\s*\{[\s\S]*?\})?\s*-->/i.test(md)) return md;
  const fmMatch = md.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  if (fmMatch) {
    const idx = fmMatch[0].length;
    //  promptshield-ignore
    return `${md.slice(0, idx)}\n<!-- toc: {"title": "Table of Contents", "depth": 3} -->\n\n${md.slice(idx)}`;
  }
  //  promptshield-ignore
  return `<!-- toc: {"title": "Table of Contents", "depth": 3} -->\n\n${md}`;
};

const buildProseInput = (sections = 25): string =>
  Array.from({ length: sections }, (_, idx) => {
    const num = idx + 1;
    return [
      `## Section ${num}: Architecture Overview`,
      "",
      `Paragraph ${num} with **bold**, *italic*, \`inlineCode()\`, and a [reference link](https://example.com/${num}).`,
      "",
      `> Key insight ${num}: AST compilation preserves structural semantics cleanly.`,
      "",
    ].join("\n");
  }).join("\n");

const buildTablesAndListsInput = (blocks = 15): string =>
  Array.from({ length: blocks }, (_, idx) => {
    const num = idx + 1;
    return [
      `### Dataset ${num}`,
      "",
      "| Service | Latency | Throughput | Status |",
      "| :--- | :---: | ---: | :--- |",
      `| api-${num} | 12ms | 4,200 rps | Healthy |`,
      `| worker-${num} | 28ms | 1,850 rps | Healthy |`,
      "",
      `1. Primary step ${num}`,
      `   - Nested bullet ${num}.a`,
      `   - [x] Verified item ${num}.b`,
      `2. Secondary step ${num}`,
      "",
    ].join("\n");
  }).join("\n");

const buildMathInput = (equations = 20): string =>
  Array.from({ length: equations }, (_, idx) => {
    const num = idx + 1;
    return [
      `Equation ${num}: inline $E_${num} = m c^2 + \\frac{${num}}{x}$ and display:`,
      "",
      "$$",
      `\\int_0^${num} \\frac{x^2 + ${num}}{\\sqrt{x + 1}}\\,dx = \\sum_{k=1}^{${num}} \\alpha_k`,
      "$$",
      "",
    ].join("\n");
  }).join("\n");

const buildCodeInput = (blocks = 20): string =>
  Array.from({ length: blocks }, (_, idx) => {
    const num = idx + 1;
    return [
      "```ts",
      `export const compute_${num} = (input: number): number => {`,
      `  const factor = ${num} * 2;`,
      "  return input + factor;",
      "};",
      "```",
      "",
    ].join("\n");
  }).join("\n");

const buildMermaidInput = (): string =>
  [
    "```mermaid\nflowchart LR\n  Client --> Gateway --> ServiceA --> DB[(Postgres)]\n```",
    "```mermaid\nsequenceDiagram\n  User->>API: POST /compile\n  API-->>User: 200 OK\n```",
    "```mermaid\nstateDiagram-v2\n  [*] --> Idle\n  Idle --> Running: start\n  Running --> Done: finish\n```",
    '```mermaid\npie title Output Share\n  "DOCX" : 65\n  "PDF" : 25\n  "HTML" : 10\n```',
    "```mermaid\nerDiagram\n  USER ||--o{ ORDER : places\n  ORDER ||--|{ LINE_ITEM : contains\n```",
  ].join("\n\n");

const loadOfflineFonts = (): {
  data?: Uint8Array[];
  family?: string;
  monoFamily?: string;
  hasCambriaMath?: boolean;
} => {
  const fontData: Uint8Array[] = [];
  for (const p of [
    "C:\\Windows\\Fonts\\arial.ttf",
    "C:\\Windows\\Fonts\\arialbd.ttf",
    "C:\\Windows\\Fonts\\ariali.ttf",
    "C:\\Windows\\Fonts\\consola.ttf",
    "C:\\Windows\\Fonts\\consolab.ttf",
  ]) {
    if (existsSync(p)) {
      fontData.push(new Uint8Array(readFileSync(p)));
    }
  }
  const hasCambriaMath = existsSync("C:\\Windows\\Fonts\\cambria.ttc");
  if (hasCambriaMath) {
    fontData.push(
      new Uint8Array(readFileSync("C:\\Windows\\Fonts\\cambria.ttc")),
    );
  }
  if (fontData.length > 0) {
    return {
      data: fontData,
      family: "Arial",
      monoFamily: "Consolas",
      hasCambriaMath,
    };
  }
  return {};
};

const OFFLINE_FONTS = loadOfflineFonts();

const compilePdf = async (md: string): Promise<Uint8Array> =>
  (await md2pdf(
    md,
    {
      font: {
        data: OFFLINE_FONTS.data,
        family: OFFLINE_FONTS.family,
        monoFamily: OFFLINE_FONTS.monoFamily,
        assets: OFFLINE_FONTS.data ? false : ["text"],
      },
    },
    {
      plugins: OFFLINE_FONTS.hasCambriaMath
        ? [
            {
              name: "offline-math-font",
              postprocess: (typstSource) =>
                `#show math.equation: set text(font: "Cambria Math")\n${typstSource}`,
            },
          ]
        : [],
    },
    "uint8array",
  )) as Uint8Array;

const measureMedian = async (
  fn: () => Promise<Uint8Array>,
  iterations = 3,
): Promise<{ medianMs: number; bytes: number }> => {
  const warm = await fn();
  const times: number[] = [];
  let bytes = warm.byteLength;
  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    const out = await fn();
    times.push(performance.now() - start);
    bytes = out.byteLength;
  }
  times.sort((a, b) => a - b);
  return {
    medianMs: Math.round(times[Math.floor(times.length / 2)] * 10) / 10,
    bytes,
  };
};

describe("md2pdf Node benchmarks (including sample.md with & without TOC)", () => {
  it("benchmarks prose, tables+lists, math, code, mermaid, and sample.md (with vs without TOC)", async () => {
    const sampleRaw = loadSampleMarkdown();
    const scenarios: Array<{ name: string; md: string }> = [
      { name: "Prose (25 sections)", md: buildProseInput(25) },
      { name: "Tables & Lists (15 blocks)", md: buildTablesAndListsInput(15) },
      { name: "Math (20 equations)", md: buildMathInput(20) },
      { name: "Code (20 TS blocks)", md: buildCodeInput(20) },
      { name: "Mermaid (5 diagrams)", md: buildMermaidInput() },
      { name: "sample.md (Without TOC)", md: stripToc(sampleRaw) },
      { name: "sample.md (With #outline TOC)", md: ensureToc(sampleRaw) },
    ];

    const rows: Array<{ scenario: string; medianMs: number; sizeKb: number }> =
      [];

    for (const sc of scenarios) {
      const { medianMs, bytes } = await measureMedian(
        () => compilePdf(sc.md),
        3,
      );
      expect(bytes).toBeGreaterThan(500);
      rows.push({
        scenario: sc.name,
        medianMs,
        sizeKb: Math.round((bytes / 1024) * 10) / 10,
      });
    }

    console.table(rows);
  });
});
