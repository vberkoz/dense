# DENSE//DS HTML Markup Patterns

Pure vanilla HTML5 primitives matching `src/ds.css` and `src/ds.js` (no Tailwind or framework utility classes).

## 1. App Shell

```html
<div class="app" id="app">
  <div class="scrim" data-action="nav-close" aria-hidden="true"></div>
  <aside class="rail" aria-label="Primary Navigation">
    <div class="rail-brand">
      <div class="rail-logo">DS</div>
      <div class="rail-name">APP<span>//SYS</span></div>
    </div>
    <nav class="rail-scroll">
      <div class="rail-h">Section</div>
      <a href="#overview" class="nav-i" aria-current="page">
        <i data-lucide="activity"></i><span class="nav-t">Overview</span><span class="nav-c">12</span>
      </a>
    </nav>
    <div class="rail-foot">
      <button type="button" class="nav-i" data-action="theme">
        <i data-lucide="sun" class="when-dark"></i>
        <i data-lucide="moon" class="when-light"></i>
        <span class="nav-t">Toggle Scheme</span>
      </button>
    </div>
  </aside>

<!-- Authenticated app alternative (add data-no-preset on <html> and render scheme + preset controls in a Settings view):
    <div class="rail-foot">
      <button type="button" class="nav-i" id="nav-settings">
        <i data-lucide="settings"></i><span class="nav-t">Settings</span>
      </button>
      <button type="button" class="nav-i" id="btn-logout" hidden>
        <i data-lucide="log-out"></i><span class="nav-t">Logout</span>
      </button>
    </div>
-->

  <div class="main">
    <header class="topbar">
      <button type="button" class="btn btn-ghost btn-ic" data-action="nav" aria-label="Toggle navigation" aria-expanded="false">
        <i data-lucide="panel-left"></i>
      </button>
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="index.html" class="cond">APP</a>
        <i data-lucide="chevron-right"></i>
        <span aria-current="page">Overview</span>
      </nav>
      <div class="spacer"></div>
      <div class="inp-ic has-end hide-sm" style="width:200px">
        <i data-lucide="search"></i>
        <input type="search" id="q" class="inp mono" placeholder="Search…" data-hotkey="search" aria-label="Search">
        <span class="kbd">/</span>
      </div>
      <button type="button" class="btn btn-ic" data-action="theme" aria-label="Toggle color theme">
        <i data-lucide="sun" class="when-dark"></i>
        <i data-lucide="moon" class="when-light"></i>
      </button>
    </header>

    <main class="content content-fit">
      <!-- Single-viewport table/dashboard shell (keeps .tbl-wrap as sole vertical scroller on desktop); omit .content-fit for scrolling content -->
    </main>

    <footer class="statusbar">
      <span><span class="dot ok pulse"></span> READY</span>
      <span class="spacer"></span>
      <span class="hide-sm" data-sb-vp></span>
      <span data-sb-scheme></span>
      <span data-sb-clock></span>
    </footer>
  </div>
</div>
```

## 2. Panels & Toolbar

```html
<section class="panel">
  <div class="panel-h">
    <div class="panel-t"><i data-lucide="cpu"></i> Panel Title</div>
    <div class="spacer"></div>
    <button type="button" class="btn btn-sm">Action</button>
  </div>
  <div class="panel-b">Body content</div>
  <div class="panel-f"><span class="t-meta">Footer metadata</span></div>
</section>
```

## 3. Buttons & Groups

- Variants: `.btn`, `.btn-pri`, `.btn-ghost`, `.btn-dng`, `.btn-dng.btn-solid`
- Sizes: all buttons, inputs, selects, comboboxes, segmented controls, and pager buttons share `var(--ctl-h)` (`24px` desktop, `36px` mobile); `.btn-sm` and `.btn-xs` only adjust horizontal padding and font size, and `.btn.btn-ic` is a square icon button with `padding: 0`
- Toggle state: `aria-pressed="true"` or `.btn-tog` with `aria-expanded="true"`
- Joined group: `<div class="btn-grp"><button class="btn">A</button><button class="btn">B</button></div>`
- Keycap: `<span class="kbd">⌘K</span>`

## 4. Inputs, Selects, Steppers & Segmented Controls

```html
<!-- Field with label & error help -->
<div class="field">
  <label for="host">Hostname</label>
  <input id="host" class="inp mono" placeholder="node-01" aria-invalid="false">
  <span class="help">FQDN or short host</span>
</div>

<!-- Affix -->
<div class="affix">
  <span class="ax">https://</span>
  <input class="inp" value="api.internal">
  <span class="ax">:8443</span>
</div>

<!-- Native select (auto-upgraded to DS.CustomSelect unless data-no-custom is set) -->
<select class="inp inp-sm" name="region">
  <option value="us-east">us-east-1</option>
  <option value="eu-west">eu-west-1</option>
</select>

<!-- Combobox placeholder (upgraded via data-ds-combobox or new DS.Combobox()) -->
<div id="env-cb" data-ds-combobox data-name="env" placeholder="Filter…"></div>

<!-- Date / Time / Datetime (auto-upgraded by DS.upgradePickers()) -->
<input type="date" class="inp" value="2026-12-02">

<!-- Inline table cell input & stepper -->
<input type="number" class="cell-inp is-dirty" value="42">
<div class="step">
  <button type="button" aria-label="Decrease">−</button>
  <input type="number" value="10">
  <button type="button" aria-label="Increase">+</button>
</div>

<!-- Segmented control (dispatches 'seg' CustomEvent with detail = button.value) -->
<div class="seg seg-sm" data-seg role="group" aria-label="Density">
  <button type="button" value="ultra" aria-pressed="false">Ultra</button>
  <button type="button" value="compact" aria-pressed="true">Compact</button>
  <button type="button" value="standard" aria-pressed="false">Std</button>
</div>

<!-- Checkbox & Switch -->
<label class="check"><input type="checkbox" class="cb" checked> Enabled</label>
<input type="checkbox" class="sw" aria-label="Auto-refresh" checked>
<input type="range" class="rng" min="0" max="100" value="50">
```

## 5. Data Primitives

- **Badges**: `<span class="badge b-ok b-dot">ONLINE</span>` — colors: `b-ok`, `b-wn`, `b-er`, `b-in`, `b-ac`, `b-vi`, `b-mu`; styles: `b-solid`, `b-out`, `b-dot`.
- **Status & Dots**: `<span class="status"><span class="dot ok pulse"></span>Healthy</span>` (`ok|wn|er|in|ac|mu`).
- **Tags & Chips**: `<span class="tag" style="--c:var(--ac)">prod</span>`, `<span class="chip"><span class="k">env:</span><b>prod</b><button type="button" aria-label="Remove">×</button></span>`.
- **Trends & Deltas**: `<span class="trend up"><i data-lucide="trending-up"></i>+4.2%</span>` (`up|down|warn`), `<span class="delta pos">+12.40</span>` (`pos|neg|zero`).
- **KPI Strip**:
  ```html
  <section class="kpis">
    <div class="tile">
      <div class="tile-k"><i data-lucide="server"></i> Nodes</div>
      <div class="tile-v">74<small>/ 80</small></div>
      <div class="tile-f"><span class="badge b-ok">92.5%</span><span class="t-meta mono">4 AZs</span></div>
    </div>
  </section>
  ```
- **Key-Value List**: `<dl class="kv"><dt>Region</dt><dd class="mono">us-east-1</dd></dl>`
- **Meters**:
  ```html
  <div class="meter-l">
    <div class="meter ok"><span style="--v:64%"></span></div>
    <span class="mono">64%</span>
  </div>
  ```
- **Tabs**:
  ```html
  <div class="tabs" role="tablist">
    <button type="button" class="tab" aria-selected="true">Fleet <span class="cnt">80</span></button>
    <button type="button" class="tab" aria-selected="false">Logs <span class="cnt">100</span></button>
  </div>
  ```

## 6. DataTable Shell & Bulk Bar

```html
<div class="tbl-shell" id="main-tbl">
  <div class="toolbar">
    <div class="panel-t">Records</div>
    <div class="spacer"></div>
    <button type="button" class="btn btn-sm" popovertarget="cols-menu">
      <i data-lucide="columns-3"></i> Columns
    </button>
  </div>
  <div class="tbl-wrap" data-density="compact">
    <table class="dt"></table>
  </div>
  <!-- Add .no-x on .tbl-wrap and .clip on table.dt (with explicit widths on right-aligned numeric/badge columns) to clip and fade overflowing cell text without horizontal scroll -->
  <div class="tbl-foot">
    <span data-tf="range"></span>
    <div class="spacer"></div>
    <select class="inp inp-sm" data-tf="size" aria-label="Rows per page">
      <option value="25">25 / pg</option>
      <option value="50" selected>50 / pg</option>
      <option value="100">100 / pg</option>
    </select>
    <div class="pg" data-tf="pager"></div>
  </div>
</div>

<!-- Place inside .main (after .statusbar) so .main clips the hidden transform -->
<div class="bulk" id="bulk-bar" inert>
  <span class="bulk-n"><span data-bulk-n>0</span> selected</span>
  <button type="button" class="btn btn-sm" id="bulk-export">Export</button>
  <button type="button" class="btn btn-sm btn-ghost" id="bulk-clear">Clear</button>
</div>
```

## 7. Overlays (`<dialog>` & `[popover]`)

```html
<!-- Modal or Drawer (use .modal, .modal-sm, .modal-lg, .drawer, .drawer-wide) -->
<dialog id="detail-dlg" class="drawer" closedby="any" aria-labelledby="dlg-title">
  <div class="dlg-h">
    <h2 class="dlg-t" id="dlg-title">Inspector</h2>
    <div class="spacer"></div>
    <button type="button" class="btn btn-ghost btn-ic btn-sm" data-close aria-label="Close">
      <i data-lucide="x"></i>
    </button>
  </div>
  <div class="dlg-b">...</div>
  <div class="dlg-f">
    <button type="button" class="btn" data-close>Cancel</button>
    <button type="button" class="btn btn-pri" data-close value="save">Save</button>
  </div>
</dialog>

<!-- Popover Menu (auto-positioned by DS.place on toggle) -->
<div id="cols-menu" class="menu" popover data-align="end"></div>
```

## 8. Loading Skeletons

- **Standalone placeholders**: `.skel` (base bar, customizable via `--w`, `--h`), `.skel-t` (text line), `.skel-h` (heading), `.skel-c` (circle, `--s`), `.skel-ctl` (`var(--ctl-h)`), `.skel-badge`, `.skel-spark`, `.skel-box`, `.skel-stack`, plus `.w-25`, `.w-50`, `.w-75`, `.w-100`.
- **In-place masking**: Add `.is-loading`, `[data-loading]`, or `[aria-busy="true"]` on any DS element or container (`.panel`, `.tile`, `.field`, `.btn`, `.inp`, `.chart`, etc.) to mask leaf elements in place with zero layout shift. Add `data-no-loading` to exempt interactive controls (such as a cancel or toggle button) inside a loading container.

## 9. Micro-Interactions, Spinners & Progress Bars

```html
<!-- Stateful action button (loading -> ok/err via DS.btnState) -->
<button type="button" class="btn btn-pri" data-state="loading" data-no-loading aria-busy="true">Deploying…</button>

<!-- Interactive tile/panel -->
<div class="tile" data-interactive tabindex="0">...</div>

<!-- Native indeterminate spinner (sizes: .spin-sm, default 14px, .spin-md, .spin-lg; tones: .ok, .wn, .er, .in, .mu) -->
<progress class="spin" aria-label="Loading"></progress>

<!-- Determinate & indeterminate progress bars -->
<div class="prog-row">
  <progress class="prog prog-md ok" value="65" max="100" aria-label="Upload"></progress>
  <span class="mono" data-prog-val>65%</span>
</div>
<progress class="prog" aria-label="Waiting for stream"></progress>
```
