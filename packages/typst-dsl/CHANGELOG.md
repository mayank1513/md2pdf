# typst-dsl

## 0.1.1

### Patch Changes

- [`01dc313`](https://github.com/md2pdf/md2pdf/commit/01dc3135459449bfce5cfb95ca399999511ff4a3) Thanks [@mayank1513](https://github.com/mayank1513)! - Align `@m2p/core` typography/spacing defaults with `md2docx` and eliminate duplicated helpers:
  
  - `@m2p/core`: Align default `fontSize` (`12pt`), `lineHeight` (`0.65em`), `paragraphSpacing` (`1em`), `headingAbove` (`1.45em`), `headingBelow` (`0.5em`), and `margin` (`2.54cm`) with `md2docx`, and export `resolveRemarkSectionProps` + `HeaderFooterMarkdownOptions`/`HeaderMarkdown`/`FooterMarkdown`/`RemarkSectionProps` types (with leading `SectionNode` unwrapping).
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Reuse `resolveRemarkSectionProps` and shared header/footer types from `@m2p/core`.
  - `typst-dsl`: Extract `formatListTypst` helper shared by `BulletList` and `NumberedList`.

## 0.1.0

### Minor Changes

- [#9](https://github.com/md2pdf/md2pdf/pull/9) [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Introduce `typst-dsl` as a declarative, strongly typed TypeScript DSL for building Typst documents (`Document`, `Section`, `Table`, `Block`, `Callout`, `Place`, `Figure`, and inline primitives).
  - Integrate `typst-dsl` into `@m2p/core` (re-exporting `typstDsl` and `escapeTypst*` helpers, and replacing duplicate color, length, and image formatting), `@m2p/table`, and `@m2p/code`.
  - Run plugin `preprocess` hooks sequentially in user-provided order in `@m2p/core` and document plugin ordering in `@m2p/core` and `@m2p/html`.
