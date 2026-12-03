---
name: dense-ds
description: >-
  Use this skill when creating new applications/pages with DENSE//DS or
  refactoring/migrating existing projects to use actual DENSE//DS elements,
  CSS primitives, and window.DS runtime components instead of ad-hoc styles.
---

# DENSE//DS Component & Migration Guide

DENSE//DS is an ultra-condensed, zero-build vanilla HTML5, CSS3 (`light-dark()`, CSS Grid, `@container`), and ES6+ (`<dialog>`, Popover API) design system. Use its actual markup primitives and `window.DS` runtime widgets—never imitate the aesthetic with custom CSS overrides.

## Asset Loading

Every DENSE//DS HTML document must include:
1. `<html lang="en" data-preset="cobalt|emerald|amber|violet|rose|cyan">`, `<meta name="color-scheme" content="dark">`, and the anti-flash script reading `localStorage.getItem('ds-scheme')` and `localStorage.getItem('ds-preset')`.
2. Google Fonts (`Barlow Condensed`, `Inter Tight`, `JetBrains Mono`).
3. Core stylesheet `src/ds.css` (or `https://dense.vberkoz.com/src/ds.css`), plus `src/picker.css` if using standalone `src/picker.js`.
4. Lucide icons (`https://unpkg.com/lucide@latest`) and `src/ds.js` (or `https://dense.vberkoz.com/src/ds.js`).

## Non-Negotiable Rules

- **Use DS primitives, never custom CSS clones**: Never hand-style custom buttons, inputs, modals, drawers, dropdowns, tables, or toasts when a `ds.css` class or `window.DS` widget exists.
- **Tokens only**: Use `var(--*)` tokens (`--bg-0..4`, `--ln..3`, `--fg-0..2`, `--ac`, `--ok`, `--wn`, `--er`, `--in`, `--vi`); never hardcode hex or `rgb()` colors in app CSS.
- **Native overlays & declarative wiring**: Use `<dialog class="modal|drawer" closedby="any">`, `[popover].menu`, and declarative `data-action`, `data-open`, `data-close`, `data-copy`, `popovertarget`, `.seg[data-seg]`, and `data-hotkey="search"` attributes wired by `ds.js`.
- **Scroll mode**: `ds.css` owns the global reset and sets `html, body { overflow-y: hidden }` for full-viewport `.app` shells (preventing root viewport scroll). For scrolling document/landing pages, explicitly add `html, body { height: auto; min-height: 100%; overflow-y: visible; }`. For full-viewport dashboard/table views inside `.app`, put `content-fit` on `<main class="content content-fit">`, place `.bulk` inside `.main` (after `.statusbar`), and set `flex: 1 1 0; min-height: 0;` on `.tbl-shell` so `.tbl-wrap` owns vertical scrolling and `.content` never shows a spurious vertical scrollbar; never set `height: 100%` or `min-height: 100vh` on children inside a padded `.content`.
- **Sidebar nav items**: `.nav-i` natively spans `width: 100%` for both `<a>` and `<button>` items inside `.rail`; do not override its width.
- **Sidebar footer & Settings pattern**: For authenticated apps, place `Settings` above `Logout` in `.rail-foot` and move Color Scheme (`.seg[data-seg]` wired to `DS.theme`) and Visual Preset (`DS.preset.list` buttons wired to `DS.preset`) into the Settings view with `data-no-preset` on `<html>`.
- **Table clip-fade & full-height tables**: Use `.dt.clip` + `.tbl-wrap.no-x` (with explicit widths on right-aligned numeric/badge columns) to clip and fade overflowing values without horizontal scroll; omit `max-block-size` on `.tbl-wrap` (and omit `.content-fit` on `.content`) when displaying full tables without inner vertical scrollbars.
- **Uniform icons & control heights**:
  - All icons use `var(--icon-size)` (`14px`) across the entire app and all screen sizes; omit `.i12`/`.i14`/`.i16` classes and never add custom icon size overrides.
  - All control elements (inputs, buttons, selects, comboboxes, segmented controls, pager buttons) share `var(--ctl-h)` (`24px` desktop, `36px` mobile `<= 767.98px`); never override `--h` or `height` on individual controls (e.g., submit buttons), and never override `.btn.btn-ic` padding.
- **Page width**: Public pages (landing, docs, standalone demos) cap centered containers at `max-width: var(--w-public, 768px)`; dashboards (`.app` shells, analytics/telemetry views) span `width: 100%; max-width: 100%`.
- **Zero frameworks in vanilla repos**: Do not add Tailwind classes or build tools unless migrating an existing framework codebase.

## Workflow A — Creating New Projects

1. Start from [templates/starter.html](./templates/starter.html).
2. **Project Visual Preset**: Set `data-preset` on `<html>` to distinguish the project (`cobalt`, `emerald`, `amber`, `violet`, `rose`, `cyan`). Apply the preset requested by the user; if the user asks for a random preset (or does not specify one for a distinct new project), randomly select one of the 6 presets.
3. Before writing HTML/JS, map each UI region to exact DS primitives:
   - **Shell**: `.app` + `.rail` + `.topbar` + `.content` + `.statusbar`
   - **Cards / Containers**: `.panel` (`.panel-h`, `.panel-b`, `.panel-f`) or `.kpis > .tile`
   - **Tabular data**: `.tbl-shell` + `<table class="dt">` + `new DS.DataTable(...)` + `DS.columnMenu` + `DS.bulk` + `DS.toCSV`
   - **Charts / Sparklines**: `new DS.Chart(...)` / `DS.spark(...)`
   - **Selects / Autocomplete / Dates**: `<select class="inp">` (auto-upgraded to `DS.CustomSelect`), `[data-ds-combobox]` (`DS.Combobox`), `<input type="date|time|datetime-local" class="inp">` (auto-upgraded by `DS.upgradePickers()`)
   - **Overlays / Feedback**: `<dialog>` + `DS.openDialog()`, `[popover].menu` + `DS.place()`, `DS.toast()`
3. Run the audit script and resolve all errors:
   ```sh
   node .agents/skills/dense-ds/scripts/audit-dense.mjs <target>
   ```

## Workflow B — Migrating Existing Projects (Structural Replacement)

Do **not** reskin legacy markup with CSS overrides. Perform a 3-pass structural replacement:

1. **Pass 1 — Inventory & 1:1 Mapping**:
   Scan existing UI components and map each to its DENSE//DS counterpart:
   - Sidebar/Navbar → `.app` / `.rail` / `.topbar`
   - Cards/Boxes → `.panel` / `.kpis > .tile`
   - `<table>` / Grid libraries → `.tbl-shell` + `DS.DataTable`
   - `<select>` / Custom dropdowns → `<select class="inp">` (`DS.CustomSelect`) or `DS.Combobox`
   - Date/time pickers → `<input type="date|time|datetime-local" class="inp">` (`DS.upgradePickers()`)
   - Div modals / drawers → `<dialog class="modal|drawer" closedby="any">`
   - Dropdown menus → `<div class="menu" popover>` + `popovertarget`
   - Alerts / Snackbars → `DS.toast(msg, kind)`
   - Charts / Inline trends → `DS.Chart` / `DS.spark`
2. **Pass 2 — Strip & Replace (Surface by Surface)**:
   - Load `ds.css` and `ds.js` and remove conflicting global resets or CSS frameworks.
   - Replace one view/component at a time, deleting the legacy component's CSS/JS as you go.
   - **Framework apps (React/Vue/Svelte)**: Use `ds.css` classes directly in templates, and wrap imperative `window.DS` classes (`DS.DataTable`, `DS.Chart`, `DS.CustomSelect`, `DS.Combobox`) in thin mount/unmount lifecycle wrappers (see [references/runtime.md](./references/runtime.md)).
3. **Pass 3 — Verify**:
   - Run `node .agents/skills/dense-ds/scripts/audit-dense.mjs <target>`.
   - Verify both `dark` and `light` themes (`DS.theme.toggle()`) and narrow viewports (`< 800px`, where `.dt` switches to card layout via `@container tbl (width < 800px)`).

## References & Tools

- [Tokens & Type Utilities](./references/tokens.md)
- [HTML Markup Patterns](./references/markup.md)
- [Runtime API (`window.DS`)](./references/runtime.md)
- [Starter Template](./templates/starter.html)
- [Audit Linter](./scripts/audit-dense.mjs)
