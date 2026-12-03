# DENSE//DS Runtime API (`window.DS`)

`src/ds.js` exposes `window.DS` and automatically wires shell behaviors on `DOMContentLoaded`.

## 1. Auto-Wired Declarative Attributes

- `[data-action="theme"]`: Toggles `dark`/`light` via `DS.theme.toggle()`.
- `[data-action="nav"]` / `[data-action="nav-close"]`: Toggles desktop rail (persisted in `localStorage['ds-nav']`) or mobile drawer (`data-mnav="open"`), and resets `aria-expanded="false"` on close; `.rail-scroll a.nav-i[href^="#"]` closes the mobile drawer and scrolls `.content` directly without shifting `.topbar`/`.statusbar`.
- `[data-open="dialogId"]`: Calls `DS.openDialog(dialogId)`.
- `[data-close]`: Closes ancestor `<dialog>` with `button.value`.
- `[data-copy="text"]`: Copies text to clipboard and shows a toast.
- `.seg[data-seg] > button`: Toggles exclusive `aria-pressed` and bubbles `CustomEvent('seg', { detail: button.value })`.
- `[popovertarget]`: Auto-positions `.menu[popover]` on open via `DS.place()`. Use `data-align="end"` on the menu to right-align.
- `[data-hotkey="search"]`: Focused on `/` (when outside inputs) or `Ctrl/Cmd+K`; blurred on `Escape`.
- `[data-sb-clock]`, `[data-sb-vp]`, `[data-sb-scheme]`, `[data-sb-preset]`: Live UTC clock, viewport dimensions, active scheme, and active preset readout in `.statusbar`.
- **Auto-mounted preset switcher**: `src/ds.js` automatically inserts a `.ds-preset-btn` popover button (opening `#ds-preset-menu` with all 6 presets + Random roll) immediately before every `.btn[data-action="theme"]`. Add `data-no-preset` to `<html>` or a specific theme button to opt out.
- **Auto-upgrades**: `<select class="inp">` (unless `[data-no-custom]`) upgrades to `DS.CustomSelect`; `<input type="date|time|datetime-local">` (unless `[data-no-custom]`) upgrades via `DS.upgradePickers()`; `[data-ds-combobox]` upgrades to `DS.Combobox`. A `MutationObserver` on `document.body` upgrades dynamically added selects and pickers.

## 2. Core Utilities & Formatting

- `DS.$(selector, root?)`, `DS.$$(selector, root?)`
- `DS.esc(str)`, `DS.clamp(v, min, max)`, `DS.debounce(fn, ms = 120)`, `DS.uniq(arr)`, `DS.pad(n, len = 2)`
- `DS.icons(root?)`: Runs `lucide.createIcons({ attrs: { 'stroke-width': 1.5 }, root })`.
- `DS.fmt`:
  - `int(v)`, `n(v, d = 0)`, `money(v, d = 2)`, `signed(v, d = 2)`, `compact(v)`, `pct(v, d = 1)`
  - `bytes(b)`, `dur(seconds)`, `ts(ms)`, `date(ms)`, `time(ms, showMs = false)`, `ago(ms)`
- `DS.rng(seed = 1)`: Deterministic PRNG returning `r()` plus `.int(min, max)`, `.float(min, max)`, `.pick(arr)`, `.wpick([[val, weight], ...])`, `.hex(n)`, `.gauss()`.

## 3. Theme, Toasts, Clipboard & Overlays

- `DS.theme.get()` → `'dark' | 'light'`
- `DS.theme.set(scheme)`, `DS.theme.toggle()` (updates `meta[name="color-scheme"]`, persists `localStorage['ds-scheme']`, dispatches `ds:theme` event).
- `DS.preset.list`: Array of preset descriptors (`{ id, label, tag, swatch }`).
- `DS.preset.get()` → `'cobalt' | 'emerald' | 'amber' | 'violet' | 'rose' | 'cyan'`
- `DS.preset.set(id, { persist = true }?)`, `DS.preset.random()`, `DS.preset.cycle()` (updates `html[data-preset]`, persists `localStorage['ds-preset']`, syncs `#ds-preset-menu`, dispatches `ds:preset` event).
- `DS.toast(msg, kind = '', icon?)`: `kind` is `'' | 'ok' | 'wn' | 'er'`. Uses a top-layer `[popover="manual"]` host so toasts appear above `<dialog>`.
- `DS.copy(text)`: Async clipboard write + toast feedback.
- `DS.openDialog(idOrEl)` / `DS.closeDialog(el, returnValue = '')`: Opens `<dialog>` via `.showModal()` and upgrades any `<select>` inside it.
- `DS.place(popoverEl, anchorEl)`: Positions a `[popover]` near its invoker, respecting viewport edges.

## 4. Charts & Sparklines

- `DS.spark(values, { w = 64, h = 16, area = true, cls = '', min, max } = {})`: Returns an inline `<svg class="spk">` string.
- `new DS.Chart(el, { series, ticks = 4, fmt = DS.fmt.n, area = true, threshold, min, max, label })`:
  - `series`: `[{ name: 'P99', color: 'var(--ac)', values: [...] }, ...]`
  - `label`: `(index) => string` for hover tooltip header.
  - `.set(series)`: Updates data and redraws.
  - `.setLoading(on = true)`: Toggles `.is-loading` / `aria-busy="true"` on the chart host.

## 5. `DS.DataTable` & Table Helpers

```js
const tbl = new DS.DataTable('#main-tbl', {
  key: 'id',
  data: rows,
  pageSize: 50,
  select: true,          // renders checkbox column
  sticky: true,          // sticky selection + first sticky column
  filterRow: true,       // renders per-column filter row
  sort: { key: 'ts', dir: 'descending' },
  hidden: ['colKey'],
  cols: [
    {
      key: 'host',
      label: 'Host',
      head: true,        // renders <th scope="row"> + card header on mobile
      sticky: true,
      mono: true,
      filter: 'text',    // 'text' | 'select' | 'min'
      render: (r) => `<span class="mono">${DS.esc(r.host)}</span>`,
    },
    { key: 'cpu', label: 'CPU %', align: 'r', type: 'num', mono: true, filter: 'min' },
    { key: 'act', label: 'Actions', act: true, sort: false, render: (r) => '...' },
  ],
  onSelect: (selectedRows, table) => DS.bulk(DS.$('#bulk-bar'), selectedRows.length),
  onRowClick: (row, tr, event) => { ... },
});
```

- **Methods**: `.setData(rows)`, `.refresh()`, `.search(q)`, `.setColFilter(key, val)`, `.clearFilters()`, `.sortBy(key, dir?)`, `.density('ultra' | 'compact' | 'standard')`, `.setLoading(on = true, rows = 8)`, `.selected()`, `.clearSel()`, `.selectAllFiltered()`, `.setHidden(key, hide)`, `.resizable(bool)`, `.updateRow(row, keys?)`, `.flash(id)`.
- **Helpers**:
  - `DS.columnMenu(menuEl, table)`: Populates a `[popover].menu` with column visibility checkboxes.
  - `DS.bulk(barEl, count)`: Shows/hides `.bulk` bar and updates `[data-bulk-n]`.
  - `DS.toCSV(rows, cols)` + `DS.download(filename, text, mime = 'text/plain')`.

## 6. Select, Combobox & Standalone Picker

- `DS.select(el, opts)` / `new DS.CustomSelect(el, opts)`: W3C ARIA listbox select.
- `DS.combobox(el, { options: [{ value, label, description?, disabled? }], value, placeholder, name, size, onChange })`: Filterable ARIA combobox.
- `DS.upgradeSelects(root?)` / `DS.upgradePickers(root?)`: Manually upgrade dynamically injected controls.
- Standalone ES module picker (`src/picker.js` + `src/picker.css`): `import { initPickers } from './src/picker.js'; initPickers();` (use when `ds.js` is not loaded).

## 7. Loading Skeletons

- `DS.loading(el, on = true)`: Toggles `.is-loading` and `aria-busy="true"` on `el` (selector or Element); returns boolean state.
- `DS.skeleton(kind, opts?)`: Returns HTML placeholder strings for `'text'` (`lines`, `widths`), `'tiles'` (`count`), `'kv'` (`rows`), `'list'` (`rows`), `'chart'` (`h`), and `'rows'` (`rows`, `cols`).
- `DS.btnState(el, state = 'idle', { label, resetMs, status, announce }?)`: Transitions a `.btn` through `'idle' | 'loading' | 'ok' | 'err'`, preserving original markup on reset and optionally announcing to a polite `role="status"` element.
- `DS.progress(el, value, { label, status, announce }?)`: Sets `<progress class="prog">` value (`null` removes `value` for indeterminate mode), updates `[data-prog-val]` in `.prog-row`, and optionally updates a polite status element.
- `chart.setLoading(on = true)` and `table.setLoading(on = true, rows = 8)`: Toggle skeleton states without losing data, selection, or chart instances.

## 7. Framework Wrapper Pattern (React / Vue / Svelte)

When migrating a framework app, keep `ds.css` classes in JSX/templates and mount imperative `DS.*` classes in a ref/effect lifecycle:

```jsx
useEffect(() => {
  const table = new DS.DataTable(rootRef.current, config);
  return () => table.hideStyle?.remove();
}, []);
```
