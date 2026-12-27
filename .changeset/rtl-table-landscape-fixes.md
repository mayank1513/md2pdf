---
"@m2p/core": patch
"@m2p/table": patch
---

- `@m2p/core`: Add `rtl?: boolean` on `ISectionProps` and emit `#set text(dir: rtl)` (or scoped `#[#set text(dir: rtl) ...]` for continuous sections), resetting to `ltr` on subsequent non-RTL sections.
- `@m2p/table`: Keep `1fr` column widths and normal cell padding for wide tables in landscape sections instead of collapsing to `auto`.
