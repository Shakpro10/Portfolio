#!/usr/bin/env node
/**
 * Static-site integrity checks for the portfolio. Zero dependencies (Node >= 20).
 *
 * Usage:  node .github/scripts/check-site.mjs [siteDir]      (default: SITE_DIR env or "website")
 *
 * Errors fail the build; warnings are surfaced as GitHub annotations only.
 *   1. vercel.json is valid JSON
 *   2. Every local file reference in HTML / CSS / JS exists (src, href, poster, srcset, url(), "assets/...")
 *   3. Every in-page #anchor points at an existing id; no duplicate ids; every <img> has alt text
 *   4. Required <head> metadata is present (title, description, viewport, lang)
 *   5. config.js: the production TWIN_API_BASE is a valid https origin. The untouched placeholder only warns
 *      (so CI stays green until the Digital Twin is deployed); any real value is validated strictly.
 *   6. No credentials committed (known key formats, private keys, tracked .env files)
 *   7. Oversized files that GitHub will warn about or reject (see LARGE_FILE_ALLOWLIST for deliberate exceptions)
 */
import { readFileSync, existsSync, statSync, readdirSync, appendFileSync } from 'node:fs';
import { join, dirname, resolve, relative, extname, posix } from 'node:path';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

const SITE_DIR = process.argv[2] || process.env.SITE_DIR || 'website';
const REPO_ROOT = process.cwd();
const SITE = resolve(REPO_ROOT, SITE_DIR);

const errors = [];
const warnings = [];
const rel = (p) => relative(REPO_ROOT, p).split('\\').join('/');
const reported = new Set();
const annotate = (kind, file, msg) => {
  const key = `${kind}|${file}|${msg}`;
  if (reported.has(key)) return; // the same missing file is often referenced several times
  reported.add(key);
  const list = kind === 'error' ? errors : warnings;
  list.push({ file, msg });
  console.log(`::${kind} file=${file}::${msg.replace(/\r?\n/g, ' ')}`);
};
const error = (file, msg) => annotate('error', file, msg);
const warn = (file, msg) => annotate('warning', file, msg);
const read = (p) => readFileSync(p, 'utf8');

if (!existsSync(SITE)) {
  error(SITE_DIR, `Site directory "${SITE_DIR}" does not exist.`);
  finish();
}

/* ---------- 1. vercel.json ---------- */
const vercelPath = join(SITE, 'vercel.json');
if (!existsSync(vercelPath)) {
  warn(rel(vercelPath), 'No vercel.json found: security headers and clean URLs will not be applied.');
} else {
  try {
    const cfg = JSON.parse(read(vercelPath));
    for (const h of cfg.headers ?? []) {
      if (!h.source?.startsWith('/')) error(rel(vercelPath), `Header rule source "${h.source}" must start with "/".`);
    }
  } catch (e) {
    error(rel(vercelPath), `Invalid JSON: ${e.message}`);
  }
}

/* ---------- 2 & 3. References, anchors, ids, alt text ---------- */
const htmlPath = join(SITE, 'index.html');
if (!existsSync(htmlPath)) {
  error(rel(htmlPath), 'index.html is missing.');
  finish();
}
const html = read(htmlPath);

const isExternal = (u) => /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(u); // http:, mailto:, tel:, data:, javascript:, //cdn...
const resolveLocal = (ref, fromFile) => {
  const clean = ref.split('#')[0].split('?')[0];
  if (!clean) return null;
  const base = clean.startsWith('/') ? SITE : dirname(fromFile);
  return resolve(base, clean.startsWith('/') ? clean.slice(1) : clean);
};
const checkRef = (ref, fromFile) => {
  ref = ref.trim();
  if (!ref || ref.startsWith('#') || isExternal(ref) || ref.includes('${') || ref.includes('{{')) return;
  const target = resolveLocal(ref, fromFile);
  if (!target) return;
  if (!target.startsWith(SITE)) return error(rel(fromFile), `Reference "${ref}" resolves outside the site directory.`);
  if (!existsSync(target)) error(rel(fromFile), `Missing file: "${ref}" (expected at ${rel(target)}).`);
};

// HTML attributes
for (const m of html.matchAll(/\s(?:src|href|poster|data-src|data-poster)\s*=\s*"([^"]*)"/gi)) checkRef(m[1], htmlPath);
for (const m of html.matchAll(/\ssrcset\s*=\s*"([^"]*)"/gi)) {
  for (const part of m[1].split(',')) checkRef(part.trim().split(/\s+/)[0] ?? '', htmlPath);
}
// CSS url(...) in HTML inline styles and in .css files
const checkCssUrls = (text, file) => {
  for (const m of text.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)) checkRef(m[2], file);
};
checkCssUrls(html, htmlPath);
for (const f of readdirSync(SITE).filter((n) => n.endsWith('.css'))) checkCssUrls(read(join(SITE, f)), join(SITE, f));
// JS string literals that point into /assets
for (const f of readdirSync(SITE).filter((n) => n.endsWith('.js'))) {
  const p = join(SITE, f);
  for (const m of read(p).matchAll(/['"`](\/?assets\/[^'"`\s)]+)['"`]/g)) checkRef(m[1], p);
}

// Anchors and ids
const ids = [...html.matchAll(/\sid\s*=\s*"([^"]+)"/g)].map((m) => m[1]);
const seen = new Set();
for (const id of ids) {
  if (seen.has(id)) error(rel(htmlPath), `Duplicate id="${id}".`);
  seen.add(id);
}
for (const m of html.matchAll(/\shref\s*=\s*"#([^"]+)"/g)) {
  if (!seen.has(m[1])) error(rel(htmlPath), `In-page link "#${m[1]}" has no matching id.`);
}
for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
  if (!/\salt\s*=/.test(m[0])) error(rel(htmlPath), `<img> without alt attribute: ${m[0].slice(0, 90)}`);
}

/* ---------- 4. Head metadata ---------- */
const head = html.match(/<head[\s\S]*?<\/head>/i)?.[0] ?? '';
if (!/<html[^>]*\slang\s*=/i.test(html)) error(rel(htmlPath), '<html> is missing the lang attribute.');
if (!/<title>\s*\S[\s\S]*?<\/title>/i.test(head)) error(rel(htmlPath), 'Missing or empty <title>.');
if (!/<meta[^>]+name="description"[^>]+content="[^"]{20,}"/i.test(head)) error(rel(htmlPath), 'Missing meta description (or it is too short).');
if (!/<meta[^>]+name="viewport"/i.test(head)) error(rel(htmlPath), 'Missing viewport meta tag.');
if (!/property="og:image"/i.test(head)) warn(rel(htmlPath), 'No og:image: shared links (LinkedIn, X, Slack) will have no preview image.');
if (!/rel="canonical"/i.test(head)) warn(rel(htmlPath), 'No canonical <link>: add one once the final domain is chosen.');

/* ---------- 5. config.js production API URL ---------- */
// Template values only: example.com/.org/.net hosts, or a host that starts with "your-" / "your_".
// A real host that merely contains the word "your" (e.g. yourname-api.onrender.com) is NOT a placeholder.
const isPlaceholderHost = (host) => /(^|\.)example\.(com|org|net)$/i.test(host) || /^your[-_]/i.test(host);
const configPath = join(SITE, 'config.js');
if (!existsSync(configPath)) {
  error(rel(configPath), 'config.js is missing: the chat widget has no API base URL.');
} else {
  // Evaluate config.js in a sandbox as if served from a public host, so we see the production branch.
  const sandbox = { window: {}, location: { hostname: 'portfolio.example-visitor.com' } };
  try {
    vm.runInNewContext(read(configPath), sandbox, { timeout: 1000 });
    const api = String(sandbox.window.TWIN_API_BASE ?? '').trim();
    if (!api) {
      error(rel(configPath), 'TWIN_API_BASE is empty in production: the chat widget would be disabled.');
    } else {
      let url;
      try { url = new URL(api); } catch { error(rel(configPath), `TWIN_API_BASE "${api}" is not a valid URL.`); }
      if (url) {
        if (url.protocol !== 'https:') error(rel(configPath), `Production TWIN_API_BASE must use https (got "${api}"); browsers block mixed content.`);
        // The untouched template value only warns, so CI can pass while deployment is still being prepared.
        // Any other value (including a malformed one) falls through to the strict checks around this line.
        if (isPlaceholderHost(url.hostname)) warn(rel(configPath), `TWIN_API_BASE is still the placeholder "${api}": the Digital Twin chat will not work in production until you set the deployed API origin.`);
        if (api.endsWith('/') || url.pathname !== '/') error(rel(configPath), `TWIN_API_BASE must be an origin only (no path, no trailing slash): "${api}".`);
      }
    }
  } catch (e) {
    error(rel(configPath), `config.js failed to evaluate: ${e.message}`);
  }
}

/* ---------- 6. Secrets ---------- */
// Files (paths relative to the site directory) that are deliberately kept above GitHub's 50 MB advisory
// threshold. They are reported as a notice instead of a warning, but the hard 100 MB limit still fails the build.
const LARGE_FILE_ALLOWLIST = new Set(['assets/video_demo.mp4']);
const SECRET_PATTERNS = [
  ['NVIDIA API key', /nvapi-[A-Za-z0-9_-]{20,}/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ['AWS access key id', /\bAKIA[0-9A-Z]{16}\b/],
  ['OpenAI-style secret key', /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Private key block', /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/],
];
const SKIP_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.pdf', '.mp4', '.webm', '.woff', '.woff2', '.ttf', '.otf', '.zip', '.lock']);
let tracked;
try {
  tracked = execFileSync('git', ['ls-files', '-z'], { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean);
} catch {
  tracked = null; // not a git checkout: fall back to a directory walk
}
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  if (['.git', 'node_modules', '.vercel'].includes(d.name)) return [];
  const p = join(dir, d.name);
  return d.isDirectory() ? walk(p) : [rel(p)];
});
const files = tracked ?? walk(REPO_ROOT);

for (const f of files) {
  const base = posix.basename(f);
  if (/^\.env(\..+)?$/.test(base) && !/\.example$/.test(base)) {
    error(f, 'An environment file is tracked by git. Remove it (git rm --cached) and rotate any key it contained.');
    continue;
  }
  const abs = join(REPO_ROOT, f);
  if (!existsSync(abs)) continue;
  const size = statSync(abs).size;
  if (size > 100 * 1024 * 1024) error(f, `File is ${(size / 1048576).toFixed(0)} MB: GitHub rejects files over 100 MB. Compress it or host it externally.`);
  else if (size > 50 * 1024 * 1024) {
    const mb = (size / 1048576).toFixed(0);
    if (LARGE_FILE_ALLOWLIST.has(relative(SITE, abs).split('\\').join('/'))) console.log(`::notice file=${f}::File is ${mb} MB: above GitHub's 50 MB advisory but allowlisted in check-site.mjs (the hard limit is 100 MB).`);
    else warn(f, `File is ${mb} MB: GitHub warns above 50 MB. Consider compressing it.`);
  }
  if (SKIP_EXT.has(extname(f).toLowerCase()) || size > 2 * 1024 * 1024) continue;
  const text = read(abs);
  for (const [label, re] of SECRET_PATTERNS) {
    if (re.test(text)) error(f, `Possible ${label} committed. Remove it from history and rotate the credential.`);
  }
}

finish();

function finish() {
  const lines = [
    '## Site integrity check',
    '',
    `Checked \`${SITE_DIR}/\`: **${errors.length}** error(s), **${warnings.length}** warning(s).`,
    '',
    ...errors.map((e) => `- ❌ \`${e.file}\`: ${e.msg}`),
    ...warnings.map((w) => `- ⚠️ \`${w.file}\`: ${w.msg}`),
  ];
  console.log('\n' + lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
  process.exit(errors.length ? 1 : 0);
}
