---
"@m2p/mermaid-pele": minor
"@m2p/core": minor
"@m2p/frontmatter": minor
"@m2p/remark-pdf": patch
"@m2p/remark-pdf-node": patch
"@m2p/code": patch
"@m2p/html": patch
"@m2p/image": patch
"@m2p/list": patch
"@m2p/mermaid-node": patch
"@m2p/table": patch
---

Add `@m2p/mermaid-pele`, `headerStyle`/`footerStyle`/`toc`/`thematicBreak` in `@m2p/core`, `preferFrontmatter` in `@m2p/frontmatter`, and cross-plugin alignments:

- `@m2p/mermaid-pele`: Introduce zero-DOM Mermaid diagram plugin powered by `pele` with `PELE_THEMES`, `autoFix`, `@m2d/cache` caching, and `AutoLayoutConfig` support.
- `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Switch default Mermaid renderer to `@m2p/mermaid-pele`.
- `@m2p/core`: Add `HeaderFooterStyleOptions` (`headerStyle`/`footerStyle`), `TocOptions` (`toc` / `<!-- toc -->`), and `ThematicBreakMode` (`thematicBreak`).
- `@m2p/frontmatter`: Add `preferFrontmatter` option and decode `\t`/`\n`/`\r` escape sequences in double-quoted scalars.
- `@m2p/code`, `@m2p/html`, `@m2p/image`, `@m2p/list`, `@m2p/mermaid-node`, `@m2p/table`: Align spacing, checklist sizing, table borders, and node/browser defaults with `md2docx`.
