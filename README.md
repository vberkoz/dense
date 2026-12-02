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
- **Migrate existing project**: *"Use the `dense-ds` skill to migrate this app to real DENSE//DS components (structural replacement, not CSS reskinning). Map each existing widget to DS primitives, strip legacy resets/CSS, refactor surface by surface, and verify with `audit-dense.mjs --strict`."*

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
