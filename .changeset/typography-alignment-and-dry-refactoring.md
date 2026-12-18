---
"@m2p/core": patch
"typst-dsl": patch
"@m2p/remark-pdf": patch
"@m2p/remark-pdf-node": patch
---

Align `@m2p/core` typography/spacing defaults with `md2docx` and eliminate duplicated helpers:

- `@m2p/core`: Align default `fontSize` (`12pt`), `lineHeight` (`0.65em`), `paragraphSpacing` (`1em`), `headingAbove` (`1.45em`), `headingBelow` (`0.5em`), and `margin` (`2.54cm`) with `md2docx`, and export `resolveRemarkSectionProps` + `HeaderFooterMarkdownOptions`/`HeaderMarkdown`/`FooterMarkdown`/`RemarkSectionProps` types (with leading `SectionNode` unwrapping).
- `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Reuse `resolveRemarkSectionProps` and shared header/footer types from `@m2p/core`.
- `typst-dsl`: Extract `formatListTypst` helper shared by `BulletList` and `NumberedList`.
