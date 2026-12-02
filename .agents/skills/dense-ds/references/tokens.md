# DENSE//DS Tokens & Typography Utilities

All tokens live on `:root` in `src/ds.css` and adapt automatically via `light-dark()` based on `<meta name="color-scheme" content="dark|light">`.

## CSS Custom Properties

### Fonts
| Token | Value | Use |
| --- | --- | --- |
| `--f-ui` | `"Inter Tight", ui-sans-serif, system-ui, ...` | Default UI body & controls (`12px/1.35`) |
| `--f-cond` | `"Barlow Condensed", "Inter Tight", ...` | Uppercase headings, labels, tabs, badges, table headers |
| `--f-mono` | `"JetBrains Mono", ui-monospace, ...` | Numbers, timestamps, IDs, code, statusbar |

### Surfaces (`0` canvas → `4` pressed)
| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg-0` | `#f2f3f5` | `#08090b` | Page canvas, `.inp`, `.seg`, `.code` |
| `--bg-1` | `#ffffff` | `#0e1013` | `.rail`, `.topbar`, `.panel`, `.dt`, `<dialog>` |
| `--bg-2` | `#f7f8fa` | `#13161a` | `.btn`, `.dt > thead`, `.panel-f`, `.dlg-f`, `.menu`, `.listbox` |
| `--bg-3` | `#eceef1` | `#1a1e23` | Hover states, `.bulk`, `.toast`, `.tag` |
| `--bg-4` | `#e1e4e8` | `#232830` | Active/pressed states, `.meter` track, `.sw` track |

### Lines & Text
| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--ln` | `#e3e6ea` | `#21252b` | Subtle 1px dividers, panel/table borders |
| `--ln-2` | `#cfd4da` | `#2e333b` | Control borders (`.btn`, `.inp`, `.menu`, `<dialog>`) |
| `--ln-3` | `#b4bbc4` | `#3f4650` | Hover borders, resize handles, `.bulk`, `.toast` |
| `--fg-0` | `#0d1015` | `#e8eaed` | Primary text |
| `--fg-1` | `#454d58` | `#a7aeb8` | Secondary text |
| `--fg-2` | `#6f7782` | `#737b87` | Muted labels, metadata, icons |

### Accent & Semantic Colors
| Token | Light | Dark | Background Token |
| --- | --- | --- | --- |
| `--ac` | `#1b5fd9` | `#5b97ff` | `--ac-bg` (`#e8f0fe` / `#0f1f3d`) |
| `--ac-solid` | `#1b5fd9` | `#2563eb` | `--on-ac` (`#ffffff`) |
| `--ok` | `#0f7a3a` | `#3fd986` | `--ok-bg` (`#e2f5e9` / `#0b2618`) |
| `--wn` | `#9a5800` | `#f2b13d` | `--wn-bg` (`#fcf1da` / `#2b1f08`) |
| `--er` | `#c42424` | `#ff6262` | `--er-bg` (`#fde8e8` / `#300f0f`) |
| `--in` | `#086a9e` | `#4cc2ff` | `--in-bg` (`#e2f2fb` / `#0a2331`) |
| `--vi` | `#6b3fd1` | `#a98bff` | `--vi-bg` (`#efe9fd` / `#1e1638`) |

### Chrome, Geometry & Picker Tokens
- `--sb-thumb`, `--scrim`, `--sh` (elevation shadow)
- `--r: 2px`, `--r-2: 4px`, `--h-bar: 36px`, `--ctl-h: 24px` (`36px` on `<= 767.98px`), `--icon-size: 14px` (constant across all screen sizes), `--w-public: 768px`
- `--row-py: 3px`, `--row-px: 8px`, `--row-fs: 11.5px`, `--th-h: 26px`
- Picker aliases: `--pk-bg`, `--pk-bg-subtle`, `--pk-bg-hover`, `--pk-ln`, `--pk-fg`, `--pk-fg-muted`, `--pk-ac`, `--pk-on-ac`, `--pk-ac-bg`, `--pk-r`, `--pk-sh`, `--pk-cell: 26px`

## Typography, Icons & Utility Classes

- **Icons**: `<i data-lucide="icon-name"></i>` uses uniform `var(--icon-size)` (`14px`) across all screen sizes (`.i12`/`.i14`/`.i16` are legacy aliases mapped to `var(--icon-size)`).
- **Type**: `.mono` (tabular-nums slashed-zero), `.cond` (Barlow Condensed), `.t-label` (10.5px uppercase), `.t-meta` (10px muted), `.t-h1` (15px semibold), `.t-h2` (13px condensed uppercase), `.t-dim` (`--fg-2`), `.t-mid` (`--fg-1`).
- **Text colors**: `.c-ok`, `.c-wn`, `.c-er`, `.c-in`, `.c-ac`, `.c-vi`.
- **Layout & Helpers**: `.ellip` (single-line ellipsis), `.vh` (visually hidden), `.hr` (1px horizontal rule), `.vr` (16px vertical divider), `.link` (accent inline link), `.spacer` (`flex: 1 1 auto`), `.hide-sm` (`< 768px`), `.hide-md` (`< 1024px`).
- **Theme icon swap**: `.when-dark` and `.when-light` toggle visibility automatically via `:root:has(> head > meta[name="color-scheme"][content="light"])`.

## Visual Presets (`data-preset`)

Set `<html data-preset="<id>">` (or switch live via `DS.preset.set(id)`). Non-default presets also add a `2px` `--ac-solid` top stripe on `.topbar` and `.site-header`.

| Preset | Label | Accent (`--ac-solid` L / D) | Surface Tint | Radius (`--r` / `--r-2`) |
| --- | --- | --- | --- | --- |
| `cobalt` | Default | `#1b5fd9` / `#2563eb` | Neutral slate | `2px` / `4px` |
| `emerald` | Sharp | `#047857` / `#059669` | 3–8% emerald tint | `0px` / `2px` |
| `amber` | Warm | `#b45309` / `#d97706` | 4–10% amber tint | `2px` / `4px` |
| `violet` | Soft | `#6d28d9` / `#7c3aed` | 4–10% violet tint | `4px` / `6px` |
| `rose` | Alert | `#be123c` / `#e11d48` | 3–8% rose tint | `0px` / `2px` |
| `cyan` | Radar | `#0e7490` / `#0891b2` | 4–10% cyan tint | `2px` / `4px` |
