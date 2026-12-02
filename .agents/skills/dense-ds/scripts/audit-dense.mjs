#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const EXTS = new Set(['.html', '.css', '.js', '.jsx', '.tsx', '.vue', '.svelte']);
const IGNORE_DIRS = new Set(['node_modules', '.git', '.agents']);
const IGNORE_FILES = new Set(['ds.css', 'ds.js', 'picker.css', 'picker.js']);
const CORE_SELECTORS = /\.(btn|inp|panel|dt|modal|drawer|toast)\b\s*\{/;

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const targets = args.filter((a) => a !== '--strict');

if (!targets.length) {
  console.error('Usage: node audit-dense.mjs [--strict] <file-or-dir> [...]');
  process.exit(2);
}

function collectFiles(p, out = []) {
  const st = fs.statSync(p);
  if (st.isDirectory()) {
    for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!IGNORE_DIRS.has(entry.name)) collectFiles(path.join(p, entry.name), out);
      } else if (!IGNORE_FILES.has(entry.name) && EXTS.has(path.extname(entry.name))) {
        out.push(path.join(p, entry.name));
      }
    }
  } else if (EXTS.has(path.extname(p))) {
    out.push(p);
  }
  return out;
}

const lineAt = (text, idx) => text.slice(0, idx).split('\n').length;
const findings = [];
const push = (file, line, level, msg) => findings.push({ file, line, level, msg });

function auditCSS(file, css, baseLine = 1) {
  // Strip :root { ... } blocks and url(...) data URIs before scanning for hex colors
  const stripped = css
    .replace(/:root\s*\{[^}]*\}/gs, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/url\([^)]*\)/gi, (m) => m.replace(/[^\n]/g, ' '));

  const lines = stripped.split('\n');
  lines.forEach((ln, i) => {
    const lineNo = baseLine + i;
    if (/^\s*\/\*/.test(ln)) return;
    if (/:[^;]*#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/.test(ln)) {
      push(file, lineNo, 'WARN', 'Hardcoded hex color in CSS; use var(--*) token');
    }
    if (CORE_SELECTORS.test(ln)) {
      push(file, lineNo, 'WARN', 'Redefines core DENSE//DS selector; use DS classes directly');
    }
    if (/--h\s*:/.test(ln)) {
      push(file, lineNo, 'WARN', 'Overrides control height (--h); controls must share var(--ctl-h)');
    }
    if (/\.(?:lucide|i12|i14|i16)\b\s*\{/.test(ln)) {
      push(file, lineNo, 'WARN', 'Overrides icon size; icons must share var(--icon-size)');
    }
  });
}

function auditFile(file) {
  const text = fs.readFileSync(file, 'utf8');
  const ext = path.extname(file);

  if (ext === '.css') {
    auditCSS(file, text, 1);
    return;
  }

  if (ext === '.html') {
    if (/<html\b/i.test(text)) {
      if (!/<meta\s[^>]*name=["']color-scheme["']/i.test(text)) {
        push(file, 1, 'ERR', 'Missing <meta name="color-scheme" content="dark|light">');
      }
      if (!/ds\.css/i.test(text)) {
        push(file, 1, 'ERR', 'Missing ds.css stylesheet link');
      }
      if (!/ds\.js/i.test(text)) {
        push(file, 1, 'WARN', 'Missing ds.js runtime script');
      }
    }

    for (const m of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      auditCSS(file, m[1], lineAt(text, m.index));
    }
  }

  if (ext === '.html' || ext === '.jsx' || ext === '.tsx' || ext === '.vue' || ext === '.svelte') {
    for (const m of text.matchAll(/<table\b([^>]*)>/gi)) {
      const attrs = m[1];
      if (!/(?:class|className)=["'][^"']*\bdt\b[^"']*["']/i.test(attrs)) {
        push(file, lineAt(text, m.index), 'ERR', 'Raw <table> without DENSE//DS .dt class');
      }
    }

    for (const m of text.matchAll(/<([a-z0-9-]+)\b([^>]*)>/gi)) {
      const tag = m[1].toLowerCase();
      const attrs = m[2];
      if (tag === 'dialog') continue;
      if (/role=["']dialog["']/i.test(attrs) || /(?:class|className)=["'][^"']*\b(?:modal|drawer)\b[^"']*["']/i.test(attrs)) {
        push(file, lineAt(text, m.index), 'ERR', `Non-<dialog> element <${tag}> used as modal/drawer`);
      }
    }
  }
}

const files = targets.flatMap((t) => collectFiles(t));
for (const f of files) auditFile(f);

for (const f of findings) {
  console.log(`${f.file}:${f.line} [${f.level}] ${f.msg}`);
}

const errs = findings.filter((f) => f.level === 'ERR').length;
const warns = findings.filter((f) => f.level === 'WARN').length;
console.log(`\nAudited ${files.length} file(s): ${errs} error(s), ${warns} warning(s)`);

if (errs > 0 || (strict && warns > 0)) process.exit(1);
