import {
  type CacheConfigType,
  createPersistentCache,
  simpleCleanup,
} from "@m2d/cache";
import {
  type AutoLayoutConfig,
  collectCodeNodesByLang,
  createConcurrencyLimiter,
  type IInputMDAST,
  type IPlugin,
} from "@m2p/core";
import {
  type RenderOptions as PeleRenderOptions,
  render as renderPele,
} from "pele";

export type { PeleRenderOptions };

/** Token overrides mapped to `pele` `--pele-*` CSS custom properties. */
export interface PeleThemeColors {
  bg?: string;
  fg?: string;
  muted?: string;
  line?: string;
  surface?: string;
  surfaceAlt?: string;
  border?: string;
  accent?: string;
  radius?: string;
  font?: string;
  fontMono?: string;
}

/** Built-in `pele` diagram theme presets. */
export const PELE_THEMES = {
  default: {},
  light: {
    bg: "#ffffff",
    fg: "#1f2328",
    muted: "#59636e",
    line: "#1f2328",
    surface: "#f6f8fa",
    surfaceAlt: "#eaeef2",
    border: "#d0d7de",
    accent: "#0969da",
  },
  dark: {
    bg: "#0d1117",
    fg: "#e6edf3",
    muted: "#8b949e",
    line: "#c9d1d9",
    surface: "#161b22",
    surfaceAlt: "#21262d",
    border: "#30363d",
    accent: "#58a6ff",
  },
  forest: {
    bg: "#f4faf5",
    fg: "#1b3b24",
    muted: "#4d7057",
    line: "#2f6b3f",
    surface: "#e4f2e7",
    surfaceAlt: "#cde6d2",
    border: "#7db88b",
    accent: "#16a34a",
  },
  neutral: {
    bg: "#ffffff",
    fg: "#262626",
    muted: "#737373",
    line: "#404040",
    surface: "#f5f5f5",
    surfaceAlt: "#e5e5e5",
    border: "#a3a3a3",
    accent: "#525252",
  },
  ocean: {
    bg: "#f0f9ff",
    fg: "#0c4a6e",
    muted: "#0369a1",
    line: "#0284c7",
    surface: "#e0f2fe",
    surfaceAlt: "#bae6fd",
    border: "#38bdf8",
    accent: "#0284c7",
  },
  dracula: {
    bg: "#282a36",
    fg: "#f8f8f2",
    muted: "#6272a4",
    line: "#bd93f9",
    surface: "#44475a",
    surfaceAlt: "#343746",
    border: "#6272a4",
    accent: "#ff79c6",
  },
} as const satisfies Record<string, PeleThemeColors>;

export type PeleThemeName = keyof typeof PELE_THEMES;
export type PeleTheme = PeleThemeName | PeleThemeColors;

export interface PeleRenderResult {
  svg: string;
  diagramType: string;
}

export interface IMermaidPelePluginOptions {
  /** Optional fixer function to repair invalid Mermaid code before retrying render. */
  fixMermaid?: (mermaidCode: string, error: Error) => string;

  /** Whether to automatically attempt best-effort repair of common Mermaid syntax errors. @default true */
  autoFix?: boolean;

  /** In-memory cache object, useful for cache sharing across plugins/tabs. */
  cache?: Record<string, Promise<unknown>>;

  /** Configure caching. */
  cacheConfig?: CacheConfigType<PeleRenderResult | undefined>;

  /** Clean up entries older than `maxAgeMinutes`. @default 43200 (30 days) */
  maxAgeMinutes?: number;

  /** Maximum number of Mermaid diagrams rendered concurrently. @default 4 */
  concurrency?: number;

  /** Enable verbose warning logs during Mermaid syntax recovery attempts. @default false */
  debug?: boolean;

  /** Horizontal alignment of the rendered diagram. @default "center" */
  align?: "center" | "left" | "right";

  /** Maximum rendered width forwarded to `@m2p/image` / `@m2p/image-node`. */
  maxWidth?: string | number;

  /** Maximum rendered height forwarded to `@m2p/image` / `@m2p/image-node`. */
  maxHeight?: string | number;

  /** Auto-rotate wide diagrams to landscape. */
  autoRotate?: boolean;

  /** Adaptive layout / auto-rotation configuration forwarded to `@m2p/image`. */
  autoLayout?: AutoLayoutConfig;

  /** Fallback behavior when Mermaid syntax is invalid. @default "code" */
  fallbackMode?: "code" | "error" | "empty";

  /** Built-in theme preset or custom `PeleThemeColors` object mapped to `--pele-*` CSS variables. */
  theme?: PeleTheme;

  /** Additional CSS custom property overrides (e.g. `{ "--pele-accent": "#2563eb" }`). */
  themeVariables?: Record<string, string>;

  /** Additional render options forwarded to `pele.render()`. */
  renderOptions?: PeleRenderOptions;
}

const NAMESPACE = "m2p-mmd-pele";
const MERMAID_LANG_RE = /^(?:mermaid|mmd|mindmap)$/i;

const parseCodeFenceMeta = (meta?: string | null): Record<string, unknown> => {
  const result: Record<string, unknown> = {};
  if (!meta) return result;
  for (const match of meta.matchAll(
    /([a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g,
  )) {
    const key = match[1];
    const rawVal = match[2] ?? match[3] ?? match[4];
    if (rawVal === undefined || rawVal === "true") {
      result[key] = true;
    } else if (rawVal === "false") {
      result[key] = false;
    } else if (/^-?\d+(\.\d+)?$/.test(rawVal)) {
      result[key] = Number(rawVal);
    } else {
      result[key] = rawVal;
    }
  }
  return result;
};

const defaultCacheConfig = {
  cacheMode: "both",
  ignoreKeys: ["type", "lang"],
  parallel: true,
};

const quoteLabel = (text: string): string => {
  const trimmed = text.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed;
  }
  return `"${trimmed.replace(/"/g, "'")}"`;
};

/**
 * Best-effort auto-fixer for Mermaid diagrams.
 * Quotes unquoted flowchart node labels and edge labels containing special characters.
 */
export const defaultMermaidFixer = (value: string, _error?: Error): string =>
  value
    .replace(
      /\b([a-zA-Z0-9_-]+)\(\[([^"\r\n\]]+?)\]\)/g,
      (_match, id, text) => `${id}([${quoteLabel(text)}])`,
    )
    .replace(
      /\b([a-zA-Z0-9_-]+)\[\(([^"\r\n)]+?)\)\]/g,
      (_match, id, text) => `${id}[(${quoteLabel(text)})]`,
    )
    .replace(
      /\b([a-zA-Z0-9_-]+)\[\[([^"\r\n\]]+?)\]\]/g,
      (_match, id, text) => `${id}[[${quoteLabel(text)}]]`,
    )
    .replace(
      /\b([a-zA-Z0-9_-]+)\(\(([^"\r\n)]+?)\)\)/g,
      (_match, id, text) => `${id}((${quoteLabel(text)}))`,
    )
    .replace(
      /\b([a-zA-Z0-9_-]+)\{([^"\r\n}]+?)\}/g,
      (_match, id, text) => `${id}{${quoteLabel(text)}}`,
    )
    .replace(
      /\b([a-zA-Z0-9_-]+)\(([^"\r\n()]+?)\)/g,
      (_match, id, text) => `${id}(${quoteLabel(text)})`,
    )
    .replace(
      /\b([a-zA-Z0-9_-]+)\[([^"\r\n[\]]+?)\]/g,
      (_match, id, text) => `${id}[${quoteLabel(text)}]`,
    )
    .replace(/\|([^"\r\n|]+?)\|/g, (_match, text) => `|${quoteLabel(text)}|`);

const THEME_KEY_TO_CSS_VAR: Record<keyof PeleThemeColors, string> = {
  bg: "--pele-bg",
  fg: "--pele-fg",
  muted: "--pele-muted",
  line: "--pele-line",
  surface: "--pele-surface",
  surfaceAlt: "--pele-surface-alt",
  border: "--pele-border",
  accent: "--pele-accent",
  radius: "--pele-radius",
  font: "--pele-font",
  fontMono: "--pele-font-mono",
};

/** Resolves a theme preset or object plus custom variables into `--pele-*` CSS custom properties. */
export const resolvePeleThemeVariables = (
  theme?: PeleTheme | string,
  themeVariables?: Record<string, string>,
): Record<string, string> => {
  const resolved: Record<string, string> = {};
  const colors: PeleThemeColors | undefined =
    typeof theme === "string" ? PELE_THEMES[theme as PeleThemeName] : theme;

  if (colors) {
    for (const [key, cssVar] of Object.entries(THEME_KEY_TO_CSS_VAR)) {
      const value = colors[key as keyof PeleThemeColors];
      if (value) resolved[cssVar] = value;
    }
  }

  if (themeVariables) {
    for (const [key, value] of Object.entries(themeVariables)) {
      const cssVar = key.startsWith("--") ? key : `--pele-${key}`;
      resolved[cssVar] = value;
    }
  }

  return resolved;
};

/**
 * Resolves CSS custom properties (`var(--name, fallback)`) inside SVG tag attributes
 * for `pele` output so Typst, `sharp`, and `OffscreenCanvas` render colors accurately.
 */
export const resolvePeleCssVariables = (
  svg: string,
  cssVariables?: Record<string, string>,
): string => {
  const properties = new Map<string, string>(
    cssVariables ? Object.entries(cssVariables) : [],
  );
  const substitute = (text: string): string =>
    text.replace(
      /var\((--[\w-]+)(?:,([^()]*))?\)/g,
      (match, name: string, fallback?: string) =>
        properties.get(name) ?? fallback ?? match,
    );

  for (const [, style] of svg.matchAll(/\sstyle="([^"]*)"/g)) {
    if (!style) continue;
    for (const declaration of style.split(";")) {
      const colonIndex = declaration.indexOf(":");
      if (colonIndex === -1) continue;
      const name = declaration.slice(0, colonIndex).trim();
      if (!name.startsWith("--")) continue;
      const value = declaration.slice(colonIndex + 1);
      properties.set(name, substitute(value));
    }
  }

  return svg.replace(/<[^<>]*>/g, substitute);
};

const renderWithPele = (
  code: string,
  options?: IMermaidPelePluginOptions,
  themeOverride?: string,
): PeleRenderResult => {
  const rawSvg = renderPele(code, options?.renderOptions).svg;
  if (!rawSvg || /viewBox="0\s+0\s+0\s+0"/.test(rawSvg)) {
    throw new Error("Empty diagram rendered by pele");
  }
  const cssVariables = resolvePeleThemeVariables(
    themeOverride ?? options?.theme,
    options?.themeVariables,
  );
  let resolvedSvg = resolvePeleCssVariables(rawSvg, cssVariables);
  const background = cssVariables["--pele-bg"];
  if (background) {
    resolvedSvg = resolvedSvg.replace(
      /(<svg\b[^>]*>)/,
      `$1<rect width="100%" height="100%" fill="${background}"/>`,
    );
  }
  return {
    svg: resolvedSvg,
    diagramType: "mermaid",
  };
};

const renderPeleDiagram = (
  value: string,
  options?: IMermaidPelePluginOptions,
  themeOverride?: string,
): Promise<PeleRenderResult | undefined> => {
  try {
    return Promise.resolve(renderWithPele(value, options, themeOverride));
  } catch (error) {
    if (options?.debug) {
      console.warn(
        "[m2p/mermaid-pele] Initial render failed, attempting recovery:",
        error,
      );
    }

    if (options?.fixMermaid) {
      try {
        return Promise.resolve(
          renderWithPele(
            options.fixMermaid(value, error as Error),
            options,
            themeOverride,
          ),
        );
      } catch (fixErr) {
        if (options.debug) {
          console.warn(
            "[m2p/mermaid-pele] Custom fixMermaid attempt failed:",
            fixErr,
          );
        }
      }
    }

    if (options?.autoFix ?? true) {
      try {
        const autoFixed = defaultMermaidFixer(value, error as Error);
        if (autoFixed !== value) {
          return Promise.resolve(
            renderWithPele(autoFixed, options, themeOverride),
          );
        }
      } catch (autoErr) {
        if (options?.debug) {
          console.warn(
            "[m2p/mermaid-pele] Built-in auto-fixer attempt failed:",
            autoErr,
          );
        }
      }
    }

    if (options?.debug) {
      console.warn("[m2p/mermaid-pele] Failed to render diagram:", error);
    }
    return Promise.resolve(undefined);
  }
};

/**
 * Isomorphic zero-DOM Mermaid plugin for `@m2p/core` powered by `pele`.
 * Works identically in browsers, Web Workers, edge runtimes, and Node.js.
 */
export const mermaidPelePlugin = (
  options: IMermaidPelePluginOptions = {},
): IPlugin => {
  const cacheConfig = {
    cache: options.cache ?? undefined,
    ...defaultCacheConfig,
    ...options.cacheConfig,
  } as CacheConfigType<PeleRenderResult | undefined>;

  const maxAgeMinutes = options.maxAgeMinutes ?? 30 * 24 * 60;
  let cleanupDone = false;

  const cachedRenderer = createPersistentCache(
    (value: string, themeOverride?: string) =>
      renderPeleDiagram(value, options, themeOverride),
    NAMESPACE,
    {
      ...cacheConfig,
      shouldCache: (res) => Boolean(res?.svg?.length),
    },
  );
  const limit = createConcurrencyLimiter(options.concurrency ?? 4);

  const preprocess = async (astInputs: IInputMDAST): Promise<void> => {
    const codeNodes = collectCodeNodesByLang(astInputs, MERMAID_LANG_RE);
    const parentMap = new Map<unknown, { children: unknown[] }>();
    const indexParents = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const container = node as { children?: unknown[] };
      if (!Array.isArray(container.children)) return;
      for (const child of container.children) {
        parentMap.set(child, container as { children: unknown[] });
        indexParents(child);
      }
    };
    indexParents(astInputs);

    await Promise.all(
      codeNodes.map((node) =>
        limit(async () => {
          const applyFailureFallback = () => {
            if (options.fallbackMode === "error") {
              Object.assign(node, {
                type: "paragraph",
                children: [
                  {
                    type: "text",
                    value: "[⚠️ Mermaid diagram could not be rendered]",
                  },
                ],
              });
            } else if (options.fallbackMode === "empty") {
              Object.assign(node, { type: "paragraph", children: [] });
            } else {
              const parent = parentMap.get(node);
              if (parent) {
                const idx = parent.children.indexOf(node);
                const alreadyHasBanner =
                  idx > 0 &&
                  (parent.children[idx - 1] as { type?: string })?.type ===
                    "mermaidFallbackBanner";
                if (idx !== -1 && !alreadyHasBanner) {
                  parent.children.splice(idx, 0, {
                    type: "mermaidFallbackBanner",
                    value: "⚠ Mermaid Diagram Source (Render Fallback)",
                  });
                }
              }
            }
          };

          let value = node.value || "";
          if (
            node.lang?.toLowerCase() === "mindmap" &&
            !/^\s*mindmap\b/i.test(value)
          ) {
            value = `mindmap\n${value}`;
          }
          if (!/^mindmap|gantt|gitGraph|timeline/i.test(value.trimStart())) {
            value = value
              .split("\n")
              .map((line) => line.trim())
              .join("\n");
          }

          const meta = parseCodeFenceMeta(node.meta);
          const metaAlign =
            typeof meta["align"] === "string"
              ? (meta["align"] as "center" | "left" | "right")
              : undefined;
          const metaTheme =
            typeof meta["theme"] === "string" ? meta["theme"] : undefined;

          try {
            const rendered = await cachedRenderer(value, metaTheme);
            if (rendered?.svg?.trim()) {
              Object.assign(node, {
                type: "paragraph",
                children: [
                  {
                    type: "svg",
                    value: rendered.svg,
                    data: {
                      ...(node.data as Record<string, unknown> | undefined),
                      ...meta,
                      mermaid: value,
                      isDiagram: true,
                      format: "svg",
                      align: metaAlign ?? options.align ?? "center",
                      maxWidth: meta["maxWidth"] ?? options.maxWidth,
                      maxHeight: meta["maxHeight"] ?? options.maxHeight,
                      autoRotate:
                        typeof meta["autoRotate"] === "boolean"
                          ? meta["autoRotate"]
                          : options.autoRotate,
                      autoLayout: options.autoLayout,
                      theme: metaTheme ?? options.theme,
                    },
                  },
                ],
              });
              return;
            }
            applyFailureFallback();
          } catch {
            applyFailureFallback();
          }
        }),
      ),
    );
  };

  const postprocess = (typstSource: string): string => {
    if (
      (options.cacheConfig?.cacheMode
        ? options.cacheConfig.cacheMode !== "memory"
        : true) &&
      !cleanupDone
    ) {
      cleanupDone = true;
      simpleCleanup(maxAgeMinutes, NAMESPACE);
    }
    return typstSource;
  };

  const block: IPlugin["block"] = (node) => {
    if ((node as { type?: string }).type === "mermaidFallbackBanner") {
      const value = (node as { value?: string }).value;
      return `#block(sticky: true, below: 4pt)[#text(fill: rgb("#2F5496"), size: 10.5pt)[${value ?? "⚠ Mermaid Diagram Source (Render Fallback)"}]]\n\n`;
    }
    return undefined;
  };

  return {
    name: "@m2p/mermaid-pele",
    preprocess,
    block,
    postprocess,
  };
};

/** Drop-in alias for {@link mermaidPelePlugin}. */
export const mermaidPlugin = mermaidPelePlugin;
