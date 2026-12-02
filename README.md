# DENSE//DS

Ultra-condensed, zero-build vanilla HTML5, CSS3, and ES6+ design system for telemetry consoles, ledgers, and data-dense operational UIs.

- **Live site**: https://dense.vberkoz.com
- **Stack**: Vanilla HTML5, CSS3 (`light-dark()`, CSS Grid, `@container`), ES6+ (`<dialog>`, Popover API, Invoker Commands) — zero frameworks, bundlers, or npm dependencies.

## Surfaces

| File | Surface |
| --- | --- |
| `index.html` | Landing page & interactive mini-workbench |
| `catalog.html` | Living component catalog & style guide |
| `demo-telemetry.html` | System telemetry & 80-node fleet operations |
| `demo-ledger.html` | Double-entry financial ledger & audit log |
| `demo-inventory.html` | Supply chain SKU catalog & reorder matrix |
| `demo-picker.html` | Custom popover date/time/datetime-local pickers |
| `vberkoz/` | DENSE//DS personal portfolio &amp; blog demo (7 pages) |
| `stats.html` | Live traffic telemetry dashboard |
| `src/` | Core stylesheets (`ds.css`, `picker.css`) & runtime (`ds.js`, `picker.js`, `stats.js`) |

## AI Agents (`dense-ds` Skill)

The repository includes an Agent Skill at `.agents/skills/dense-ds/` so AI coding agents use real DENSE//DS HTML primitives and `window.DS` runtime widgets instead of imitating the look with ad-hoc CSS:

- `SKILL.md` — rules, asset-loading contract, and new/migration workflows
- `references/tokens.md`, `references/markup.md`, `references/runtime.md` — CSS tokens, HTML patterns, and `window.DS` APIs
- `templates/starter.html` — minimal compliant `.app` + `DS.DataTable` + `<dialog>` starter
- `scripts/audit-dense.mjs` — zero-dependency linter for DS compliance

### Use Across Other Repositories

Register the skill globally in `~/.gemini/config/skills.json` (or per-repo in `.agents/skills.json`, or symlink into `~/.gemini/config/skills/dense-ds`):

```json
{
  "entries": [
    { "path": "~/projects/dense/.agents/skills" }
  ]
}
```

### Example Prompts

- **New project**: *"Use the `dense-ds` skill to build a Kubernetes pod monitor in `index.html`. Start from `templates/starter.html`, use `.app`/`.rail`/`.topbar`, `.kpis`, `DS.Chart`, `DS.DataTable`, and `<dialog class="drawer" closedby="any">`, and verify with `audit-dense.mjs --strict`."*

#### Two-Step Migration (Audit → Implement)

1. **Step 1 — Audit & Generate Project-Specific Prompt (Read-Only)**:

```text
Use the `dense-ds` skill in READ-ONLY mode to audit this project and output a self-contained, token-efficient plain-text implementation prompt. Do not modify any files.

Audit steps:
1. Read `dense-ds` SKILL.md.
2. Inspect this repo: stack (vanilla or React/Vue/Svelte), entry HTML, existing CSS/resets/frameworks, routes/views, and all interactive features/state that must be preserved.
3. Map every UI surface 1:1 to real DENSE//DS primitives and `window.DS` widgets (never CSS-override reskins). Identify required scroll mode (`.app` + `.content-fit` vs scrolling page) and page width (`--w-public` vs full-width dashboard).

Output ONLY a single plain-text prompt (no preamble or summary) with these exact sections:
- Context: stack, entry files, scroll mode, width rule, and non-negotiable invariants to preserve (data flow, auth, routes, hotkeys, state).
- Assets & Cleanup: exact files to inject `ds.css`, `ds.js`, fonts, Lucide, anti-flash `ds-scheme` script (`picker.css`/`picker.js` only if date/time inputs exist), and exact legacy CSS/resets/deps to remove.
- Surface Map: compact list of `file/component | existing feature to preserve | target DS primitive / window.DS widget`.
- Framework Wrappers (omit if vanilla): exact `window.DS` widgets needing mount/unmount lifecycle wrappers.
- Execution Order: numbered surface-by-surface refactor sequence.
- Verification: exact `audit-dense.mjs --strict <targets>` command plus critical dark/light and `<800px` checks for this app.
```

2. **Step 2 — Implement Generated Prompt** (paste Step 1 output into `<PASTE_STEP_1_OUTPUT>`):

```text
Use the `dense-ds` skill to execute the project-specific migration spec below. Zero fluff, minimal tokens.

Rules:
- Read `dense-ds` SKILL.md and only the `references/*.md` files needed for widgets listed in the spec.
- Follow the spec directly; do not re-audit the whole repo.
- Enforce DENSE//DS invariants: tokens only (`var(--*)`), uniform `--ctl-h` and `--icon-size`, native `<dialog>` / `[popover]`, no overrides of core DS selectors, and zero regressions to existing app behavior/state.
- Refactor surface by surface in the listed order using surgical diffs; delete dead legacy CSS/JS immediately as each surface is replaced.
- Run the exact `audit-dense.mjs --strict` command from the spec and fix all errors/warnings. Verify dark/light themes and `<800px` layout.

Output only: files changed, audit result, and critical caveats (if any).

--- SPEC ---
<PASTE_STEP_1_OUTPUT>
```

### Audit Compliance

```sh
node .agents/skills/dense-ds/scripts/audit-dense.mjs --strict <target>
```

## Traffic Stats

Zero-PII serverless analytics (`src/stats.js` -> CloudFront `/api/*` -> API Gateway HTTP API -> `lambda/stats.mjs` -> DynamoDB `StatsTable`):

- No cookies, client IDs, raw IPs, or raw User-Agent storage; daily unique counts use salted `SHA-256(day|salt|ip|ua)[:16]` hashes with 48h TTL.
- Window-queryable daily rollups, top pages, top referrers, countries, device/scheme splits, and latest 25 events served via `GET /api/stats?days=14` with zero DynamoDB table scans.

## Local Preview

Open `index.html` directly via `file://`, or serve locally for ES module demos (`demo-picker.html`):

```sh
python -m http.server 8080
```

## AWS Deployment (`us-east-1`)

Run `./deploy.sh` (uses `--profile basil` by default) to package, validate, and deploy the S3 + CloudFront (OAC) + ACM + Route 53 + API Gateway + Lambda + DynamoDB stack, sync static assets, and invalidate CloudFront:

```sh
aws cloudformation package \
  --template-file cloudformation.yaml \
  --s3-bucket <BUCKET_NAME> \
  --s3-prefix _cfn-artifacts \
  --output-template-file .cfn-packaged.yaml \
  --profile basil \
  --region us-east-1

aws cloudformation validate-template --template-body file://.cfn-packaged.yaml --profile basil --region us-east-1

aws cloudformation deploy \
  --template-file .cfn-packaged.yaml \
  --stack-name dense-site \
  --region us-east-1 \
  --profile basil \
  --capabilities CAPABILITY_IAM \
  --no-fail-on-empty-changeset \
  --parameter-overrides DomainName=dense.vberkoz.com HostedZoneId=<HOSTED_ZONE_ID>

rm -f .cfn-packaged.yaml
```

Sync static site assets (never upload `.git/`, `cloudformation.yaml`, `lambda/`, or repo docs, and never delete `_cfn-artifacts/`) and invalidate CloudFront via `./deploy.sh`:

```sh
./deploy.sh
```

`deploy.sh` syncs `*.html`, `src/*.css`, `src/*.js`, and `vberkoz/*.{css,js,jpg,svg}`, applies explicit `Cache-Control` / `Content-Type` metadata, and invalidates CloudFront.
