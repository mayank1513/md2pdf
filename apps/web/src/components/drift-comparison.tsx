import { ArrowRight, Check, Gauge } from "lucide-react";
import Link from "next/link";

const matrix = [
  {
    feature: "Runs 100% in Browser",
    md2pdf: "Yes (Typst WASM, full privacy)",
    puppeteer: "No (requires Chromium)",
    pandoc: "No (native binary required)",
    pdfkit: "Partial (manual layout)",
  },
  {
    feature: "Architecture & Tree-Shaking",
    md2pdf: "Modular @m2p/* plugins + umbrella",
    puppeteer: "Headless browser + CSS hacks",
    pandoc: "Monolithic CLI binary",
    pdfkit: "Manual imperative API",
  },
  {
    feature: "LaTeX Equations",
    md2pdf: "Native Typst / MiTeX WASM math",
    puppeteer: "Requires KaTeX/MathJax JS",
    pandoc: "Requires LaTeX engine",
    pdfkit: "None built-in",
  },
  {
    feature: "Mermaid & Diagrams",
    md2pdf: "pele / beautiful-mermaid + auto-rotate",
    puppeteer: "Runtime mermaid.js in DOM",
    pandoc: "Requires external filter / CLI",
    pdfkit: "Manual image buffers",
  },
  {
    feature: "Pagination & TOC",
    md2pdf: "True Typst #outline + internal links",
    puppeteer: "Fragile CSS @media print",
    pandoc: "LaTeX TOC pass",
    pdfkit: "Manual page tracking",
  },
  {
    feature: "Persistent Caching & AutoLayout",
    md2pdf: "@m2d/cache + wide-table auto-rotate",
    puppeteer: "None built-in",
    pandoc: "None",
    pdfkit: "None",
  },
  {
    feature: "Serverless & Edge Ready",
    md2pdf: "Lightweight WASM (0 Chromium)",
    puppeteer: "300MB+ Chromium binary",
    pandoc: "Heavy container footprint",
    pdfkit: "Lightweight",
  },
];

export const DriftComparison = () => {
  return (
    <section className="py-24 bg-background">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-4">
            Feature Comparison
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-4">
            How Md2Pdf Compares
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            See how Md2Pdf stacks up against headless Chrome (Puppeteer /
            Playwright), traditional CLI binaries, and imperative PDF libraries.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border/60 shadow-sm bg-card">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="py-4 px-6 font-semibold text-foreground text-sm">
                  Feature / Capability
                </th>
                <th className="py-4 px-6 font-bold text-primary text-sm bg-primary/5">
                  Md2Pdf (@m2p/*)
                </th>
                <th className="py-4 px-6 font-medium text-muted-foreground text-sm">
                  Puppeteer / Chrome
                </th>
                <th className="py-4 px-6 font-medium text-muted-foreground text-sm">
                  Pandoc
                </th>
                <th className="py-4 px-6 font-medium text-muted-foreground text-sm">
                  PDFKit alone
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 text-sm">
              {matrix.map((row) => (
                <tr
                  key={row.feature}
                  className="hover:bg-muted/20 transition-colors"
                >
                  <td className="py-4 px-6 font-medium text-foreground">
                    {row.feature}
                  </td>
                  <td className="py-4 px-6 font-semibold text-primary bg-primary/5 flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{row.md2pdf}</span>
                  </td>
                  <td className="py-4 px-6 text-muted-foreground">
                    {row.puppeteer}
                  </td>
                  <td className="py-4 px-6 text-muted-foreground">
                    {row.pandoc}
                  </td>
                  <td className="py-4 px-6 text-muted-foreground">
                    {row.pdfkit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Verified In-Browser Benchmark Highlights */}
        <div className="mt-10 rounded-2xl border border-primary/20 bg-primary/5 p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary mb-1">
                <Gauge className="w-3.5 h-3.5" />
                <span>Verified In-Browser Benchmarks</span>
              </div>
              <h3 className="text-xl font-bold text-foreground">
                Full-Fidelity Compilation Without Blocking the UI
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Measured directly in-browser on the full{" "}
                <code className="text-xs font-mono">sample.md</code> showcase
                with all plugins enabled (Mermaid, Code, Math, Images, Tables).
              </p>
            </div>
            <Link
              href="/benchmarks"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors shrink-0 w-fit"
            >
              <span>Run Live Benchmarks</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border/60 bg-card p-4">
              <div className="text-2xl font-extrabold text-primary">0 MB</div>
              <div className="text-sm font-semibold text-foreground mt-0.5">
                Headless Browser Overhead
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Runs 100% via Typst WebAssembly inside a Web Worker with zero
                Chromium binary or cold-start server containers.
              </p>
            </div>
            <div className="rounded-xl border border-border/60 bg-card p-4">
              <div className="text-2xl font-extrabold text-primary">~1.5s</div>
              <div className="text-sm font-semibold text-foreground mt-0.5">
                Full Showcase Compile
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Compiles the entire 35-page{" "}
                <code className="text-[11px] font-mono">sample.md</code> with
                diagrams, math, code gutters &amp; outline TOC.
              </p>
            </div>
            <div className="rounded-xl border border-border/60 bg-card p-4">
              <div className="text-2xl font-extrabold text-primary">143 ms</div>
              <div className="text-sm font-semibold text-foreground mt-0.5">
                Minimal Main-Thread TBT
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Web Worker offloading and{" "}
                <code className="text-[11px] font-mono">@m2d/cache</code> keep
                editing responsive on repeat exports.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
