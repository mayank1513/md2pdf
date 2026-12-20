"use client";

import {
  ArrowRight,
  BarChart3,
  Calculator,
  Code,
  Cpu,
  FileCheck,
  FileCode,
  FileDown,
  FileImage,
  FileText,
  GitBranch,
  Globe,
  Globe2,
  Image as ImageIcon,
  LibraryBig,
  ListOrdered,
  Package,
  Search,
  Server,
  Smile,
  Sparkles,
  Table,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "./ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";

type CategoryId =
  "all" | "entry" | "frameworks" | "compilers" | "plugins" | "core";
type RuntimeType = "universal" | "browser" | "node";

interface PackageDefinition {
  pkgId: string;
  title: string;
  tagLine: string;
  icon: React.ElementType;
  category: CategoryId;
  runtime: RuntimeType;
  featured?: boolean;
}

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "all", label: "All Packages" },
  { id: "entry", label: "Entry Points & CLI" },
  { id: "frameworks", label: "Frameworks & Editors" },
  { id: "compilers", label: "Unified Compilers" },
  { id: "plugins", label: "Syntax & Plugins" },
  { id: "core", label: "Core & Engine" },
];

const PACKAGES: PackageDefinition[] = [
  // 1. Entry Points & CLI
  {
    pkgId: "md2pdf",
    title: "@m2p/md2pdf",
    tagLine:
      "All-in-one batteries-included Markdown to PDF converter powered by Typst WebAssembly.",
    icon: LibraryBig,
    category: "entry",
    runtime: "universal",
    featured: true,
  },
  {
    pkgId: "cli",
    title: "@m2p/cli",
    tagLine:
      "Zero-config terminal CLI and headless batch PDF document generation engine.",
    icon: Terminal,
    category: "entry",
    runtime: "node",
    featured: true,
  },
  {
    pkgId: "mdast2pdf",
    title: "mdast2pdf",
    tagLine:
      "Umbrella MDAST-to-PDF distribution bundle pre-wired with all official plugins.",
    icon: Package,
    category: "entry",
    runtime: "universal",
  },

  // 2. Frameworks & Editors
  {
    pkgId: "tiptap",
    title: "@m2p/tiptap",
    tagLine:
      "Tiptap 3 extension and converter to export rich-text editor content or JSON directly to PDF.",
    icon: FileDown,
    category: "frameworks",
    runtime: "browser",
    featured: true,
  },

  // 3. Unified / Remark Compilers
  {
    pkgId: "remark-pdf",
    title: "@m2p/remark-pdf",
    tagLine:
      "Official Unified/Remark compiler plugin for direct in-browser Typst PDF generation.",
    icon: FileText,
    category: "compilers",
    runtime: "browser",
    featured: true,
  },
  {
    pkgId: "remark-pdf-node",
    title: "@m2p/remark-pdf-node",
    tagLine:
      "Server-side Remark compiler plugin with native Sharp and headless Mermaid rasterization.",
    icon: FileCheck,
    category: "compilers",
    runtime: "node",
  },
  {
    pkgId: "remark-section",
    title: "@m2p/remark-section",
    tagLine:
      "Remark plugin to split MDAST into PDF sections via ~~~section fences and layout rules.",
    icon: FileCode,
    category: "compilers",
    runtime: "universal",
  },

  // 4. Official Syntax & Content Plugins
  {
    pkgId: "frontmatter",
    title: "@m2p/frontmatter",
    tagLine:
      "Parses YAML/TOML front-matter metadata into PDF properties, cover pages, and info-boxes.",
    icon: FileCode,
    category: "plugins",
    runtime: "universal",
  },
  {
    pkgId: "code",
    title: "@m2p/code",
    tagLine:
      "Styled code block and inline code formatting with shaded line-number gutters and diff rows.",
    icon: Code,
    category: "plugins",
    runtime: "universal",
  },
  {
    pkgId: "table",
    title: "@m2p/table",
    tagLine:
      "Markdown table (MDAST) formatting plugin with auto-layout column scaling and borders.",
    icon: Table,
    category: "plugins",
    runtime: "universal",
  },
  {
    pkgId: "math",
    title: "@m2p/math",
    tagLine:
      "Zero-WASM LaTeX-to-Typst math plugin using tex2typst for fast native equation rendering.",
    icon: Calculator,
    category: "plugins",
    runtime: "universal",
  },
  {
    pkgId: "math-wasm",
    title: "@m2p/math-wasm",
    tagLine:
      "WebAssembly-powered LaTeX-to-Typst math plugin using MiTeX for complex TeX macros.",
    icon: Calculator,
    category: "plugins",
    runtime: "universal",
  },
  {
    pkgId: "mermaid",
    title: "@m2p/mermaid",
    tagLine:
      "Browser Mermaid diagram conversion with vector SVG extraction and auto-rotation.",
    icon: GitBranch,
    category: "plugins",
    runtime: "browser",
  },
  {
    pkgId: "mermaid-node",
    title: "@m2p/mermaid-node",
    tagLine:
      "Headless server-side Mermaid renderer powered by beautiful-mermaid with zero browser deps.",
    icon: Server,
    category: "plugins",
    runtime: "node",
  },
  {
    pkgId: "mermaid-pele",
    title: "@m2p/mermaid-pele",
    tagLine:
      "Isomorphic zero-DOM Mermaid plugin powered by pele for browsers, Workers, edge, and Node.",
    icon: GitBranch,
    category: "plugins",
    runtime: "universal",
    featured: true,
  },
  {
    pkgId: "chartjs",
    title: "@m2p/chartjs",
    tagLine:
      "Browser Chart.js plugin rendering JSON and TOML chart configs into high-DPI PNG images.",
    icon: BarChart3,
    category: "plugins",
    runtime: "browser",
  },
  {
    pkgId: "chartjs-node",
    title: "@m2p/chartjs-node",
    tagLine:
      "Server-side Node.js Chart.js plugin powered by @napi-rs/canvas with zero DOM overhead.",
    icon: Server,
    category: "plugins",
    runtime: "node",
  },
  {
    pkgId: "html",
    title: "@m2p/html",
    tagLine:
      "Converts embedded HTML blocks, inline styles, and semantic tags into native Typst markup.",
    icon: Globe,
    category: "plugins",
    runtime: "browser",
  },
  {
    pkgId: "html-node",
    title: "@m2p/html-node",
    tagLine:
      "Lightweight server-side HTML-to-Typst parser powered by LinkeDOM without heavy JSDOM.",
    icon: Globe2,
    category: "plugins",
    runtime: "node",
  },
  {
    pkgId: "image",
    title: "@m2p/image",
    tagLine:
      "MDAST-to-PDF image plugin with remote caching, data URIs, and auto-rotation support.",
    icon: ImageIcon,
    category: "plugins",
    runtime: "browser",
  },
  {
    pkgId: "image-node",
    title: "@m2p/image-node",
    tagLine:
      "Node.js image resolution and Sharp format-normalization plugin for server PDF pipelines.",
    icon: FileImage,
    category: "plugins",
    runtime: "node",
  },
  {
    pkgId: "list",
    title: "@m2p/list",
    tagLine:
      "Ordered, nested (1.1.), multi-paragraph, and GFM task lists with matched vector checkboxes.",
    icon: ListOrdered,
    category: "plugins",
    runtime: "universal",
  },
  {
    pkgId: "emoji",
    title: "@m2p/emoji",
    tagLine:
      "Parses GitHub :emoji: shortcodes and replaces them with crisp PDF-safe glyphs.",
    icon: Smile,
    category: "plugins",
    runtime: "universal",
  },

  // 5. Core Engine & Foundation
  {
    pkgId: "core",
    title: "@m2p/core",
    tagLine:
      "Foundational MDAST-to-Typst compiler, plugin pipeline, and WebAssembly PDF runner.",
    icon: Cpu,
    category: "core",
    runtime: "universal",
  },
  {
    pkgId: "typst-dsl",
    title: "typst-dsl",
    tagLine:
      "Declarative, strongly typed TypeScript DSL for building Typst documents programmatically.",
    icon: Code,
    category: "core",
    runtime: "universal",
  },
];

const RUNTIME_BADGES: Record<
  RuntimeType,
  { label: string; className: string }
> = {
  universal: {
    label: "Universal",
    className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  browser: {
    label: "Browser",
    className:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  },
  node: {
    label: "Node.js",
    className:
      "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  },
};

const CATEGORY_NAMES: Record<CategoryId, string> = {
  all: "Package",
  entry: "Quickstart Entry",
  frameworks: "Framework Extension",
  compilers: "Unified Compiler",
  plugins: "Content Plugin",
  core: "Core Engine",
};

export const PackageGrid = () => {
  const [activeCategory, setActiveCategory] = useState<CategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredPackages = useMemo(() => {
    return PACKAGES.filter((pkg) => {
      const matchesCategory =
        activeCategory === "all" || pkg.category === activeCategory;
      const matchesQuery =
        !searchQuery.trim() ||
        pkg.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.tagLine.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.pkgId.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [activeCategory, searchQuery]);

  // Handle smooth scroll when navigating to #ecosystem or #modular-ecosystem
  useEffect(() => {
    if (typeof window === "undefined") return;

    const scrollToHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash === "ecosystem" || hash === "modular-ecosystem") {
        const el =
          document.getElementById(hash) || document.getElementById("ecosystem");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    };

    if (window.location.hash) {
      const timer = setTimeout(scrollToHash, 100);
      return () => clearTimeout(timer);
    }

    window.addEventListener("hashchange", scrollToHash);
    return () => window.removeEventListener("hashchange", scrollToHash);
  }, []);

  return (
    <section
      id="ecosystem"
      className="py-24 bg-background border-t border-border/40 scroll-mt-16 md:scroll-mt-20 relative"
    >
      <div id="modular-ecosystem" className="absolute -top-20" />
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Section Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-4 shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            {PACKAGES.length} Purpose-Built Packages
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4 text-foreground">
            The Md2Pdf Modular Ecosystem
          </h2>
          <p className="text-muted-foreground text-lg max-w-3xl mx-auto leading-relaxed">
            Organized into clear architectural layers — start with high-level
            batteries-included entry points, or cherry-pick lightweight scoped
            plugins for microservices and edge runtimes.
          </p>
        </div>

        {/* Filter Toolbar: Categories & Search */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-10 pb-6 border-b border-border/60">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 justify-center md:justify-start w-full md:w-auto">
            {CATEGORIES.map((cat) => {
              const count =
                cat.id === "all"
                  ? PACKAGES.length
                  : PACKAGES.filter((p) => p.category === cat.id).length;
              const isActive = activeCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                    isActive
                      ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-background text-muted-foreground"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Search */}
          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${PACKAGES.length} packages...`}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-muted/40 border border-border/80 rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary focus:border-primary transition-all"
            />
          </div>
        </div>

        {/* Package Cards Grid */}
        {filteredPackages.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">
            No packages match your search filter "{searchQuery}".
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPackages.map((pkg) => {
              const IconComponent = pkg.icon;
              const runtimeInfo = RUNTIME_BADGES[pkg.runtime];

              return (
                <Link
                  key={pkg.pkgId}
                  href={`/docs/${pkg.pkgId}`}
                  className="group block focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent rounded-2xl"
                >
                  <Card
                    className={`h-full border bg-card transition-all duration-300 hover:border-primary/50 hover:shadow-xl group-hover:-translate-y-1 rounded-2xl flex flex-col justify-between ${
                      pkg.featured
                        ? "border-primary/30 ring-1 ring-primary/10 shadow-xs"
                        : "border-border/60"
                    }`}
                  >
                    <CardHeader className="pb-3">
                      {/* Top Badges: Category & Runtime */}
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <Badge
                          variant="outline"
                          className="text-[10px] font-semibold tracking-wide uppercase px-2 py-0.5 border-border/80 text-muted-foreground"
                        >
                          {CATEGORY_NAMES[pkg.category]}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-mono px-2 py-0.5 border ${runtimeInfo.className}`}
                        >
                          {runtimeInfo.label}
                        </Badge>
                      </div>

                      {/* Icon & Title */}
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300 shrink-0">
                          <IconComponent className="w-5 h-5" />
                        </div>
                        <CardTitle className="text-base font-bold font-mono group-hover:text-primary transition-colors">
                          {pkg.title}
                        </CardTitle>
                      </div>

                      {/* TagLine */}
                      <CardDescription className="text-xs mt-2 line-clamp-3 leading-relaxed text-muted-foreground">
                        {pkg.tagLine}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="pt-0">
                      <div className="flex items-center text-xs font-semibold text-primary pt-3 border-t border-border/40 group-hover:text-primary transition-colors">
                        Explore Documentation
                        <ArrowRight className="w-3.5 h-3.5 ml-1 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
