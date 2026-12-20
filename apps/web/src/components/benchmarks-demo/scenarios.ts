import { chartjsPlugin } from "@m2p/chartjs";
import { type Root, toPdf, toTypst } from "@m2p/core";
import { frontmatterPlugin } from "@m2p/frontmatter";
import { imagePlugin } from "@m2p/image";
import { mathPlugin as mathJsPlugin } from "@m2p/math";
import { mathWasmPlugin } from "@m2p/math-wasm";
import { md2pdf } from "@m2p/md2pdf";
import { mermaidPlugin } from "@m2p/mermaid";
import { remarkPdf, resolvePlugins } from "@m2p/remark-pdf";
import { remarkSection } from "@m2p/remark-section";
import { tiptapToPdf } from "@m2p/tiptap";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { clearCacheStore } from "@/components/cache-pill";
import {
  ARCHITECTURE_PRESET,
  MATH_PRESET,
  MULTI_SECTION_PRESET,
} from "@/components/presets";
import { compileTypstInWorker } from "@/lib/typst-worker-client";

export type BenchmarkSuiteId =
  | "sample-showcase"
  | "targets"
  | "math-code"
  | "graphics"
  | "layout-edge"
  | "cache-worker";

export const GRAPHICS_IMAGE_COUNTS = [5, 12, 25, 50] as const;

export interface BenchmarkCaseDef {
  id: string;
  suiteId: BenchmarkSuiteId;
  name: string;
  pkg: string;
  description: string;
  fidelityNote?: string;
  fileExt?: "pdf" | "typ";
  singleShot?: boolean;
  prepare?: () => Promise<void>;
  run: () => Promise<{ bytes: Uint8Array; note?: string }>;
}

export interface BenchmarkSuiteDef {
  id: BenchmarkSuiteId;
  badge: string;
  title: string;
  subtitle: string;
  cases: BenchmarkCaseDef[];
}

export interface BenchmarkCaseResult {
  id: string;
  suiteId: BenchmarkSuiteId;
  name: string;
  pkg: string;
  description: string;
  status: "idle" | "running" | "passed" | "error";
  wallTimeMs?: number;
  blockingTimeMs?: number | null;
  longTaskCount?: number | null;
  outputSizeKb?: number;
  heapDeltaMb?: number | null;
  blob?: Blob;
  fileExt?: "pdf" | "typ";
  note?: string;
  error?: string;
}

export interface BenchmarkOptions {
  graphicsImageCount?: number;
}

export interface PluginDecisionRow {
  category: string;
  recommended: string;
  alternative: string;
  tradeoff: string;
}

export const PLUGIN_DECISION_MATRIX: PluginDecisionRow[] = [
  {
    category: "Quickest Integration",
    recommended: "@m2p/md2pdf",
    alternative: "@m2p/remark-pdf",
    tradeoff:
      "md2pdf ships zero-config defaults; remark-pdf fits custom Unified/Remark pipelines.",
  },
  {
    category: "LaTeX Math",
    recommended: "@m2p/math (tex2typst)",
    alternative: "@m2p/math-wasm (mitex-wasm)",
    tradeoff:
      "Pure JS tex2typst has zero WASM overhead; mitex-wasm handles exotic TeX macros.",
  },
  {
    category: "Mermaid Diagrams",
    recommended: '@m2p/mermaid (format: "png")',
    alternative: '@m2p/mermaid (format: "svg")',
    tradeoff:
      "PNG rasterizes once and caches cleanly; Vector SVG scales infinitely at slightly higher Typst cost.",
  },
  {
    category: "Main-Thread Responsiveness",
    recommended: "toTypst + compileTypstInWorker",
    alternative: "toPdf (Main Thread)",
    tradeoff:
      "Offloading Typst WASM to a Web Worker keeps UI interactions at 0ms blocking time.",
  },
  {
    category: "Code Blocks",
    recommended: "@m2p/code (lineNumbers: false)",
    alternative: "@m2p/code (lineNumbers: true + diff)",
    tradeoff:
      "Shaded line-number gutters and diff row highlights add per-line Typst grid layout work.",
  },
];

let cachedSampleMdPromise: Promise<string> | null = null;

/**
 * Generates a deterministic inline SVG data URI to avoid network/CDN jitter during benchmarks.
 */
const buildSvgDataUri = (seed: number, width = 160, height = 96): string => {
  const hue = (seed * 47) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" rx="8" fill="hsl(${hue},70%,92%)"/><circle cx="${Math.round(width / 2)}" cy="${Math.round(height / 2)}" r="${Math.round(Math.min(width, height) / 4)}" fill="hsl(${hue},65%,48%)"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

/**
 * Fetches `sample.md` once from `/api/sample` and replaces external image URLs
 * with deterministic inline SVG data URIs so benchmark timing excludes network/404 jitter.
 */
const loadSampleMarkdown = (): Promise<string> => {
  if (!cachedSampleMdPromise) {
    cachedSampleMdPromise = fetch("/api/sample")
      .then((res) => res.json())
      .then((data: { markdown?: string }) => {
        if (!data?.markdown) {
          throw new Error("Failed to load sample.md from /api/sample");
        }
        return data.markdown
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
      });
  }
  return cachedSampleMdPromise;
};

const stripTocDirectives = (md: string): string =>
  // promptshield-ignore
  md.replace(/<!--\s*toc(?:\s*:\s*\{[\s\S]*?\})?\s*-->/gi, "");

const ensureTocDirective = (md: string): string => {
  // promptshield-ignore
  if (/<!--\s*toc(?:\s*:\s*\{[\s\S]*?\})?\s*-->/i.test(md)) {
    return md;
  }
  const fmMatch = md.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  if (fmMatch) {
    const idx = fmMatch[0].length;
    // promptshield-ignore
    return `${md.slice(0, idx)}\n<!-- toc: {"title": "Table of Contents", "depth": 3} -->\n\n${md.slice(idx)}`;
  }
  // promptshield-ignore
  return `<!-- toc: {"title": "Table of Contents", "depth": 3} -->\n\n${md}`;
};

const parseMdast = (md: string): Root =>
  unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkFrontmatter, ["yaml", "toml"])
    .use(remarkSection)
    .parse(md) as Root;

const buildProseMarkdown = (sections = 20): string =>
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

const buildCodeMarkdown = (blocks = 12, withLineNumbers = false): string =>
  Array.from({ length: blocks }, (_, idx) => {
    const num = idx + 1;
    const meta = withLineNumbers ? " showLineNumbers" : "";
    const lang = withLineNumbers && num % 3 === 0 ? "diff" : `ts${meta}`;
    const body =
      withLineNumbers && num % 3 === 0
        ? `+export const v${num} = true;\n-export const v${num} = false;\n export const keep = ${num};`
        : `export const compute_${num} = (input: number): number => {\n  return input + ${num} * 2;\n};`;
    return `\`\`\`${lang}\n${body}\n\`\`\`\n`;
  }).join("\n");

const buildImagesMarkdown = (count: number): string =>
  Array.from(
    { length: count },
    (_, idx) => `![Graphic ${idx + 1}](${buildSvgDataUri(idx + 1, 140, 84)})`,
  ).join("\n\n");

const buildWideTableMarkdown = (): string => {
  const headers = Array.from({ length: 12 }, (_, i) => `Col ${i + 1}`);
  const align = Array.from({ length: 12 }, () => ":---");
  const rows = Array.from({ length: 10 }, (_, r) =>
    Array.from({ length: 12 }, (_, c) =>
      c === 0 ? `pkg-module-${r + 1}` : `${(r + 1) * (c + 2)}ms`,
    ),
  );
  return [
    `| ${headers.join(" | ")} |`,
    `| ${align.join(" | ")} |`,
    ...rows.map((row) => `| ${row.join(" | ")} |`),
  ].join("\n");
};

const FONT_OPTS = { assets: ["text"] as ("text" | "emoji")[] };

export function getBenchmarkSuites(
  options: BenchmarkOptions = {},
): BenchmarkSuiteDef[] {
  const graphicsImageCount = options.graphicsImageCount ?? 12;
  const proseMd = buildProseMarkdown(20);
  const proseAst = parseMdast(proseMd);
  const mathAst = parseMdast(MATH_PRESET);
  const codeMd = buildCodeMarkdown(12, false);
  const codeGutterMd = buildCodeMarkdown(12, true);
  const wideTableAst = parseMdast(buildWideTableMarkdown());
  const imagesAst = parseMdast(buildImagesMarkdown(graphicsImageCount));

  return [
    {
      id: "sample-showcase",
      badge: "Showcase",
      title: "1. Full Showcase (sample.md): With vs Without TOC",
      subtitle:
        "Benchmarks the full ~3,200-word showcase document (with inline SVG assets to eliminate network jitter) comparing no-TOC vs #outline TOC multi-pass layout.",
      cases: [
        {
          id: "sample-no-toc",
          suiteId: "sample-showcase",
          name: "sample.md (Without TOC)",
          pkg: "@m2p/md2pdf",
          description:
            // promptshield-ignore
            "Compiles full sample.md with <!-- toc --> stripped (single-pass heading layout).",
          run: async () => {
            const sample = stripTocDirectives(await loadSampleMarkdown());
            const bytes = (await md2pdf(
              sample,
              { font: FONT_OPTS },
              {},
              "uint8array",
            )) as Uint8Array;
            return { bytes, note: "TOC stripped" };
          },
        },
        {
          id: "sample-with-toc",
          suiteId: "sample-showcase",
          name: "sample.md (With #outline TOC)",
          pkg: "@m2p/md2pdf + #outline",
          description:
            // promptshield-ignore
            "Compiles full sample.md with <!-- toc --> enabled (multi-pass Typst #outline page-number resolution).",
          run: async () => {
            const sample = ensureTocDirective(await loadSampleMarkdown());
            const bytes = (await md2pdf(
              sample,
              { font: FONT_OPTS },
              {},
              "uint8array",
            )) as Uint8Array;
            return { bytes, note: "Includes #outline TOC" };
          },
        },
        {
          id: "sample-typst-only",
          suiteId: "sample-showcase",
          name: "sample.md -> Typst String (No WASM)",
          pkg: "@m2p/core (toTypst)",
          fileExt: "typ",
          description:
            "Measures pure MDAST-to-Typst codegen speed on sample.md without WASM compilation.",
          run: async () => {
            const sample = ensureTocDirective(await loadSampleMarkdown());
            const tree = parseMdast(sample);
            const typst = await toTypst(
              tree,
              {},
              { plugins: resolvePlugins() },
            );
            return {
              bytes: new TextEncoder().encode(typst),
              note: `${typst.length.toLocaleString()} chars`,
            };
          },
        },
      ],
    },
    {
      id: "targets",
      badge: "Architecture",
      title: "2. Compilation Targets & Entry Points",
      subtitle:
        "Compares @m2p/md2pdf, @m2p/remark-pdf, mdast2pdf (toPdf), and @m2p/tiptap on identical 20-section prose.",
      cases: [
        {
          id: "target-md2pdf",
          suiteId: "targets",
          name: "Zero-Config Wrapper",
          pkg: "@m2p/md2pdf",
          description: "Full Markdown -> PDF pipeline via md2pdf().",
          run: async () => ({
            bytes: (await md2pdf(
              proseMd,
              { font: FONT_OPTS },
              {},
              "uint8array",
            )) as Uint8Array,
          }),
        },
        {
          id: "target-remark-pdf",
          suiteId: "targets",
          name: "Unified / Remark Pipeline",
          pkg: "@m2p/remark-pdf",
          description: "unified().use(remarkParse).use(remarkPdf).",
          run: async () => {
            const file = await unified()
              .use(remarkParse)
              .use(remarkGfm)
              .use(remarkPdf, "uint8array", { font: FONT_OPTS })
              .process(proseMd);
            return { bytes: (await file.result) as Uint8Array };
          },
        },
        {
          id: "target-mdast2pdf",
          suiteId: "targets",
          name: "Direct MDAST Compiler",
          pkg: "@m2p/core (toPdf)",
          description: "Skips Markdown parsing; compiles pre-parsed MDAST.",
          run: async () => ({
            bytes: (await toPdf(
              proseAst,
              { font: FONT_OPTS },
              {},
              "uint8array",
            )) as Uint8Array,
          }),
        },
        {
          id: "target-tiptap",
          suiteId: "targets",
          name: "Tiptap JSON -> PDF",
          pkg: "@m2p/tiptap",
          description: "Compiles a structured ProseMirror/Tiptap document.",
          run: async () => {
            const doc = {
              type: "doc",
              content: Array.from({ length: 15 }, (_, idx) => ({
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: `Tiptap paragraph ${idx + 1} compiled directly to Typst PDF.`,
                  },
                ],
              })),
            };
            return {
              bytes: (await tiptapToPdf(doc, {
                outputType: "uint8array",
                pdfProps: { font: FONT_OPTS },
              })) as Uint8Array,
            };
          },
        },
      ],
    },
    {
      id: "math-code",
      badge: "Plugins",
      title: "3. Math & Code Plugins",
      subtitle:
        "Compares pure-JS vs WASM LaTeX math and plain vs gutter+diff code blocks.",
      cases: [
        {
          id: "math-tex2typst",
          suiteId: "math-code",
          name: "LaTeX Math (tex2typst)",
          pkg: "@m2p/math",
          description: "Pure-JS LaTeX-to-Typst math conversion (default).",
          run: async () => ({
            bytes: (await toPdf(
              mathAst,
              { font: FONT_OPTS },
              { plugins: [mathJsPlugin()] },
              "uint8array",
            )) as Uint8Array,
          }),
        },
        {
          id: "math-wasm",
          suiteId: "math-code",
          name: "LaTeX Math (mitex-wasm)",
          pkg: "@m2p/math-wasm",
          description: "Rust/WASM MiTeX parser for complex TeX macros.",
          run: async () => ({
            bytes: (await toPdf(
              mathAst,
              { font: FONT_OPTS },
              { plugins: [mathWasmPlugin()] },
              "uint8array",
            )) as Uint8Array,
          }),
        },
        {
          id: "code-plain",
          suiteId: "math-code",
          name: "Code Blocks (Standard)",
          pkg: "@m2p/code",
          description: "12 TypeScript blocks without line-number gutters.",
          run: async () => ({
            bytes: (await md2pdf(
              codeMd,
              { font: FONT_OPTS },
              {},
              "uint8array",
              { code: { lineNumbers: false } },
            )) as Uint8Array,
          }),
        },
        {
          id: "code-gutter-diff",
          suiteId: "math-code",
          name: "Code Blocks (Gutter + Diff Shading)",
          pkg: "@m2p/code",
          description:
            "12 blocks with shaded line-number gutters and diff row highlights.",
          run: async () => ({
            bytes: (await md2pdf(
              codeGutterMd,
              { font: FONT_OPTS },
              {},
              "uint8array",
              { code: { lineNumbers: true } },
            )) as Uint8Array,
          }),
        },
      ],
    },
    {
      id: "graphics",
      badge: "Graphics",
      title: "4. Graphics, Diagrams & Charts",
      subtitle:
        "Measures SVG/PNG image batches, Mermaid PNG vs Vector SVG, and Chart.js canvas rendering.",
      cases: [
        {
          id: "graphics-images-batch",
          suiteId: "graphics",
          name: `Image Batch (${graphicsImageCount} SVG Assets)`,
          pkg: "@m2p/image",
          description: `Decodes and embeds ${graphicsImageCount} inline SVG images into Typst.`,
          run: async () => ({
            bytes: (await toPdf(
              imagesAst,
              { font: FONT_OPTS },
              { plugins: [imagePlugin()] },
              "uint8array",
            )) as Uint8Array,
          }),
        },
        {
          id: "graphics-mermaid-png",
          suiteId: "graphics",
          name: "Mermaid Diagrams (Legacy PNG)",
          pkg: "@m2p/mermaid",
          description:
            "Compiles ARCHITECTURE_PRESET with legacy Mermaid PNG raster.",
          run: async () => {
            const archAst = parseMdast(ARCHITECTURE_PRESET);
            return {
              bytes: (await toPdf(
                archAst,
                { font: FONT_OPTS },
                { plugins: [mermaidPlugin({ format: "png" }), imagePlugin()] },
                "uint8array",
              )) as Uint8Array,
            };
          },
        },
        {
          id: "graphics-mermaid-svg",
          suiteId: "graphics",
          name: "Mermaid Diagrams (Pele Vector SVG)",
          pkg: "@m2p/mermaid-pele",
          description:
            "Compiles ARCHITECTURE_PRESET with zero-DOM @m2p/mermaid-pele SVG.",
          run: async () => ({
            bytes: (await md2pdf(
              ARCHITECTURE_PRESET,
              { font: FONT_OPTS },
              {},
              "uint8array",
            )) as Uint8Array,
          }),
        },
        {
          id: "graphics-chartjs",
          suiteId: "graphics",
          name: "Chart.js Canvas Bar Chart",
          pkg: "@m2p/chartjs",
          description: "Renders a JSON Chart.js configuration to PNG in PDF.",
          run: async () => {
            const chartMd = [
              "```chartjs",
              JSON.stringify({
                type: "bar",
                data: {
                  labels: ["Q1", "Q2", "Q3", "Q4"],
                  datasets: [
                    { label: "Revenue", data: [42, 58, 71, 89] },
                    { label: "Target", data: [40, 55, 68, 82] },
                  ],
                },
              }),
              "```",
            ].join("\n");
            const chartAst = parseMdast(chartMd);
            return {
              bytes: (await toPdf(
                chartAst,
                { font: FONT_OPTS },
                { plugins: [chartjsPlugin(), imagePlugin()] },
                "uint8array",
              )) as Uint8Array,
            };
          },
        },
      ],
    },
    {
      id: "layout-edge",
      badge: "Layout",
      title: "5. Multi-Section, Wide Tables & Frontmatter",
      subtitle:
        "Tests multi-section resizing, 12-column auto-layout tables, and coverPage + infoBox + TOC.",
      cases: [
        {
          id: "layout-multi-section",
          suiteId: "layout-edge",
          name: "Multi-Section & Page Resizing",
          pkg: "@m2p/remark-section",
          description:
            "A4 portrait + 1200x720pt landscape + US-Letter 2-column sections.",
          run: async () => ({
            bytes: (await md2pdf(
              MULTI_SECTION_PRESET,
              { font: FONT_OPTS },
              {},
              "uint8array",
            )) as Uint8Array,
          }),
        },
        {
          id: "layout-wide-table",
          suiteId: "layout-edge",
          name: "Wide 12-Column Auto-Layout Table",
          pkg: "@m2p/table",
          description: "Triggers autoLayout: 'fit' with auto column widths.",
          run: async () => ({
            bytes: (await toPdf(
              wideTableAst,
              { font: FONT_OPTS },
              {
                plugins: resolvePlugins({
                  table: { autoLayout: "fit" },
                }),
              },
              "uint8array",
            )) as Uint8Array,
          }),
        },
        {
          id: "layout-toc-frontmatter",
          suiteId: "layout-edge",
          name: "Cover Page + Info Box + #outline TOC",
          pkg: "@m2p/frontmatter",
          description:
            "Generates cover page, metadata info box, and dotted-leader TOC.",
          run: async () => {
            const md = [
              "---",
              "title: Spec Benchmark",
              "author: md2pdf",
              "date: 2026-12-18",
              "---",
              "",
              // promptshield-ignore
              "<!-- toc -->",
              "",
              "# Section 1",
              "Body content.",
            ].join("\n");
            const ast = parseMdast(md);
            return {
              bytes: (await toPdf(
                ast,
                { font: FONT_OPTS },
                {
                  plugins: [
                    frontmatterPlugin({ coverPage: true, infoBox: true }),
                  ],
                },
                "uint8array",
              )) as Uint8Array,
            };
          },
        },
      ],
    },
    {
      id: "cache-worker",
      badge: "Performance",
      title: "6. Cache & Web Worker Offloading",
      subtitle:
        "Compares cold IndexedDB cache vs warm cache and off-main-thread Typst Web Worker execution.",
      cases: [
        {
          id: "cache-cold",
          suiteId: "cache-worker",
          name: "Cold Cache (Cleared IDB)",
          pkg: "@m2p/md2pdf",
          description:
            "Clears IndexedDB cache first, then compiles ARCHITECTURE_PRESET.",
          singleShot: true,
          prepare: async () => {
            await clearCacheStore();
          },
          run: async () => ({
            bytes: (await md2pdf(
              ARCHITECTURE_PRESET,
              { font: FONT_OPTS },
              {},
              "uint8array",
            )) as Uint8Array,
            note: "Cold IDB cache",
          }),
        },
        {
          id: "cache-warm",
          suiteId: "cache-worker",
          name: "Warm Cache (IDB + WASM Hit)",
          pkg: "@m2p/md2pdf",
          description: "Immediate re-compilation with warm IndexedDB + WASM.",
          run: async () => ({
            bytes: (await md2pdf(
              ARCHITECTURE_PRESET,
              { font: FONT_OPTS },
              {},
              "uint8array",
            )) as Uint8Array,
            note: "Warm cache hit",
          }),
        },
        {
          id: "worker-compile",
          suiteId: "cache-worker",
          name: "Typst Web Worker Compile",
          pkg: "@m2p/core + Worker",
          description:
            "Compiles 20-section Typst markup off the main thread in a Web Worker.",
          run: async () => {
            const typst = await toTypst(proseAst, {}, {});
            const bytes = await compileTypstInWorker(typst, {
              fontAssets: ["text"],
            });
            return { bytes, note: "Zero main-thread WASM block" };
          },
        },
      ],
    },
  ];
}

interface SingleSample {
  wallTimeMs: number;
  blockingTimeMs: number | null;
  longTaskCount: number | null;
  outputSizeKb: number;
  heapDeltaMb: number | null;
  blob: Blob;
  fileExt: "pdf" | "typ";
  note?: string;
}

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

async function measureSingleRun(
  benchCase: BenchmarkCaseDef,
): Promise<SingleSample> {
  let blockingTimeMs: number | null = null;
  let longTaskCount: number | null = null;
  let observer: PerformanceObserver | null = null;

  if (
    typeof PerformanceObserver !== "undefined" &&
    PerformanceObserver.supportedEntryTypes?.includes("longtask")
  ) {
    blockingTimeMs = 0;
    longTaskCount = 0;
    observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        longTaskCount = (longTaskCount ?? 0) + 1;
        blockingTimeMs =
          (blockingTimeMs ?? 0) + Math.max(0, entry.duration - 50);
      }
    });
    try {
      observer.observe({ entryTypes: ["longtask"] });
    } catch {
      observer = null;
      blockingTimeMs = null;
      longTaskCount = null;
    }
  }

  const perfMem = (
    performance as unknown as { memory?: { usedJSHeapSize?: number } }
  ).memory;
  const heapBefore = perfMem?.usedJSHeapSize ?? null;
  const start = performance.now();

  try {
    const { bytes, note } = await benchCase.run();
    const wallTimeMs = Math.round(performance.now() - start);
    await nextFrame();
    observer?.disconnect();

    const heapAfter = perfMem?.usedJSHeapSize ?? null;
    const heapDeltaMb =
      heapBefore !== null && heapAfter !== null
        ? Number(((heapAfter - heapBefore) / (1024 * 1024)).toFixed(2))
        : null;

    const fileExt = benchCase.fileExt ?? "pdf";
    const blob = new Blob([bytes as BlobPart], {
      type: fileExt === "typ" ? "text/plain;charset=utf-8" : "application/pdf",
    });

    return {
      wallTimeMs,
      blockingTimeMs:
        blockingTimeMs !== null ? Math.round(blockingTimeMs) : null,
      longTaskCount,
      outputSizeKb: Number((bytes.byteLength / 1024).toFixed(1)),
      heapDeltaMb,
      blob,
      fileExt,
      note,
    };
  } catch (err) {
    observer?.disconnect();
    throw err;
  }
}

/**
 * Executes a benchmark case (optionally `iterations` times with 1 warmup and median selection),
 * capturing wall time, long-task main-thread blocking, heap delta, and PDF output size.
 */
export async function executeBenchmarkCase(
  benchCase: BenchmarkCaseDef,
  iterations = 1,
): Promise<BenchmarkCaseResult> {
  const effectiveIterations =
    benchCase.singleShot || iterations <= 1 ? 1 : iterations;
  const start = performance.now();

  try {
    if (benchCase.prepare) {
      await benchCase.prepare();
    }

    if (effectiveIterations === 1) {
      const sample = await measureSingleRun(benchCase);
      return {
        id: benchCase.id,
        suiteId: benchCase.suiteId,
        name: benchCase.name,
        pkg: benchCase.pkg,
        description: benchCase.description,
        status: "passed",
        ...sample,
      };
    }

    // 1 untimed warmup pass so JIT/Worker/WASM paths stabilize before measuring median
    await benchCase.run();

    const samples: SingleSample[] = [];
    for (let i = 0; i < effectiveIterations; i++) {
      samples.push(await measureSingleRun(benchCase));
    }
    samples.sort((a, b) => a.wallTimeMs - b.wallTimeMs);
    const median = samples[Math.floor(samples.length / 2)];

    return {
      id: benchCase.id,
      suiteId: benchCase.suiteId,
      name: benchCase.name,
      pkg: benchCase.pkg,
      description: benchCase.description,
      status: "passed",
      ...median,
      note: median.note
        ? `${median.note} (median of ${effectiveIterations} runs)`
        : `Median of ${effectiveIterations} runs`,
    };
  } catch (err) {
    return {
      id: benchCase.id,
      suiteId: benchCase.suiteId,
      name: benchCase.name,
      pkg: benchCase.pkg,
      description: benchCase.description,
      status: "error",
      wallTimeMs: Math.round(performance.now() - start),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Formats completed benchmark results as a copyable GitHub-flavored Markdown report.
 */
export function formatBenchmarkMarkdownReport(
  results: Record<string, BenchmarkCaseResult>,
  suites: BenchmarkSuiteDef[] = getBenchmarkSuites(),
): string {
  const lines: string[] = [
    "# md2pdf In-Browser Benchmark Report",
    "",
    `- Generated: ${new Date().toISOString()}`,
    `- User Agent: ${typeof navigator !== "undefined" ? navigator.userAgent : "Unknown"}`,
    `- CPU Cores: ${typeof navigator !== "undefined" ? navigator.hardwareConcurrency || "N/A" : "N/A"}`,
    "",
  ];

  for (const suite of suites) {
    lines.push(`## ${suite.title}`, "");
    lines.push(
      "| Case | Package | Wall Time (ms) | Main-Thread Blocking (ms) | Output (KB) | Heap Delta (MB) | Status |",
    );
    lines.push("| :--- | :--- | ---: | ---: | ---: | ---: | :---: |");
    for (const benchCase of suite.cases) {
      const result = results[benchCase.id];
      if (!result || result.status === "idle") {
        lines.push(
          `| ${benchCase.name} | \`${benchCase.pkg}\` | - | - | - | - | Pending |`,
        );
      } else if (result.status === "error") {
        lines.push(
          `| ${benchCase.name} | \`${benchCase.pkg}\` | ${result.wallTimeMs ?? "-"} | - | - | - | Error: ${result.error ?? "Failed"} |`,
        );
      } else {
        lines.push(
          `| ${benchCase.name} | \`${benchCase.pkg}\` | ${result.wallTimeMs} | ${result.blockingTimeMs ?? "N/A"} | ${result.outputSizeKb} | ${result.heapDeltaMb ?? "N/A"} | Pass |`,
        );
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}
