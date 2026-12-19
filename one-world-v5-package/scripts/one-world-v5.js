#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const CATALOG_TARGETS = [
  'app/js/services.js',
  'app/js/service-options-v2.js',
  'app/js/service-translations.js',
  'app/data/service-expansion-175.json',
  'app/data/services.js',
];

const PROTECTED_DIR_NAMES = new Set([
  'node_modules', '.git', '.cache', 'cache', 'recovery', 'quarantine',
  'vendor', 'dist-backup', 'build-backup'
]);

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif']);
const SERVICE_IMAGE_DIR_RE = /(?:^|[-_])(service|services)[-_ ]?(images?|visuals?|photos?|pictures?|media)$/i;
const SERVICE_IMAGE_NAME_RE = /(?:^|[-_])(service|services)[-_].*(images?|visuals?|photos?|pictures?)(?:[-_.]|$)/i;

function nowStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function statInfo(file) {
  if (!fs.existsSync(file)) return { exists: false, bytes: 0, sha256: null, lines: 0 };
  const buf = fs.readFileSync(file);
  const text = buf.toString('utf8');
  return {
    exists: true,
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    lines: text ? text.split(/\n/).length : 0,
  };
}

function walk(dir, cb, maxDepth = 6, depth = 0) {
  if (!fs.existsSync(dir) || depth > maxDepth) return;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (e.name.startsWith('.') && depth === 0) { /* keep hidden root files traversable only when named explicitly */ }
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (PROTECTED_DIR_NAMES.has(e.name)) continue;
      cb(p, true);
      walk(p, cb, maxDepth, depth + 1);
    } else if (e.isFile()) {
      cb(p, false);
    }
  }
}

function isBackupPath(p) {
  const s = p.toLowerCase();
  return /(?:backup|\.bak(?:\.|$)|\.before[-_]|pre[-_]fix|quarantine)/i.test(s);
}

function markerScore(file, kind) {
  if (!fs.existsSync(file)) return 0;
  const text = fs.readFileSync(file, 'utf8');
  if (kind === 'service-options-v2.js') {
    return [
      /ServiceOptionCatalogV2/i,
      /service.?options/i,
      /options\s*[:=]/i,
      /option/i,
      /serviceId/i,
    ].filter((r) => r.test(text)).length;
  }
  if (kind === 'services.js') {
    return [
      /services?/i,
      /serviceId|service_id/i,
      /\bid\b/i,
      /\bname\b/i,
      /\[/,
    ].filter((r) => r.test(text)).length;
  }
  if (kind === 'service-translations.js') {
    return [ /translation/i, /service/i, /locale|language/i ].filter((r) => r.test(text)).length;
  }
  if (kind.endsWith('.json')) {
    try {
      const x = JSON.parse(text);
      if (Array.isArray(x)) return Math.min(5, x.length > 0 ? 5 : 1);
      if (x && typeof x === 'object') {
        return Object.keys(x).length ? 5 : 1;
      }
    } catch {}
  }
  return 0;
}

function candidateBackups(root, rel) {
  const base = path.basename(rel);
  const out = [];
  walk(root, (p, isDir) => {
    if (isDir) return;
    if (path.basename(p) !== base) return;
    if (!isBackupPath(p)) return;
    const relCandidate = path.relative(root, p);
    const info = statInfo(p);
    const score = markerScore(p, base);
    if (info.bytes > 0 && score > 0) out.push({ p, rel: relCandidate, info, score });
  }, 7);
  out.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.info.bytes - a.info.bytes;
  });
  return out;
}

function suspiciousCatalog(current, candidates, rel) {
  if (!current.exists) return { yes: true, reason: 'missing' };
  if (!candidates.length) return { yes: false, reason: 'no-usable-backup' };
  const best = candidates[0];
  const ratio = best.info.bytes ? current.bytes / best.info.bytes : 1;
  if (rel.endsWith('service-options-v2.js') && ratio < 0.60) return { yes: true, reason: `size-ratio-${ratio.toFixed(2)}` };
  if (rel.endsWith('service-expansion-175.json') && ratio < 0.60) return { yes: true, reason: `size-ratio-${ratio.toFixed(2)}` };
  if (!current.exists) return { yes: true, reason: 'missing' };
  return { yes: false, reason: 'not-suspicious' };
}

function safeCopy(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function snapshotTargets(root, recoveryDir) {
  const snapshotDir = path.join(recoveryDir, 'catalog-before');
  for (const rel of CATALOG_TARGETS) {
    const abs = path.join(root, rel);
    if (fs.existsSync(abs)) {
      safeCopy(abs, path.join(snapshotDir, rel));
    }
  }
}

function quarantineServiceImageDirs(root, recoveryDir) {
  const qroot = path.join(recoveryDir, 'quarantine', 'service-image-dirs');
  const targets = [];
  walk(path.join(root, 'app'), (p, isDir) => {
    if (!isDir) return;
    const name = path.basename(p);
    const low = name.toLowerCase();
    if (low.includes('v5') || low.includes('canonical')) return;
    if (SERVICE_IMAGE_DIR_RE.test(name) || (/(service|services)/i.test(name) && /(image|visual|photo|picture|media)/i.test(name))) {
      targets.push(p);
    }
  }, 5);
  // deepest first, and never move a parent after a child was selected
  targets.sort((a,b) => b.length - a.length);
  const selected = [];
  for (const p of targets) {
    if (selected.some((x) => p.startsWith(x + path.sep))) continue;
    selected.push(p);
  }
  const moved = [];
  for (const p of selected) {
    const rel = path.relative(root, p);
    const dest = path.join(qroot, rel);
    if (!fs.existsSync(p)) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.renameSync(p, dest);
    moved.push({ from: rel, to: path.relative(recoveryDir, dest) });
  }
  return moved;
}

function quarantineLooseServiceRasterFiles(root, recoveryDir) {
  const qroot = path.join(recoveryDir, 'quarantine', 'service-raster-files');
  const moved = [];
  walk(path.join(root, 'app'), (p, isDir) => {
    if (isDir) return;
    const ext = path.extname(p).toLowerCase();
    if (!IMAGE_EXTS.has(ext)) return;
    const rel = path.relative(root, p);
    const low = rel.toLowerCase();
    const base = path.basename(p).toLowerCase();
    if (!/(?:^|[\\/])service(?:s)?(?:[\\/]|[-_])/.test(low)) return;
    if (/icons?|logos?|branding|pwa|favicon/.test(low)) return;
    if (!(SERVICE_IMAGE_NAME_RE.test(base) || /[\\/]service(?:s)?[\\/]/.test(low))) return;
    const dest = path.join(qroot, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.renameSync(p, dest);
    moved.push({ from: rel, to: path.relative(recoveryDir, dest) });
  }, 7);
  return moved;
}

function patchIndex(root, recoveryDir) {
  const candidates = [
    'app/index.html',
    'index.html',
    'app/public/index.html',
    'public/index.html',
  ].map((x) => path.join(root, x));
  const index = candidates.find((p) => fs.existsSync(p));
  if (!index) return { ok: false, reason: 'index.html-not-found' };

  const text = fs.readFileSync(index, 'utf8');
  const marker = '/js/one-world-service-visual-guard-v5.js';
  if (text.includes(marker)) return { ok: true, changed: false, path: path.relative(root, index) };

  safeCopy(path.join(__dirname, '..', 'app/js/one-world-service-visual-guard-v5.js'), path.join(root, 'app/js/one-world-service-visual-guard-v5.js'));
  const version = `5.0.0-${nowStamp()}`;
  const tag = `    <script src="${marker}?v=${version}" defer></script>\n`;
  let patched = text;
  if (/<\/body>/i.test(text)) patched = text.replace(/<\/body>/i, `${tag}  </body>`);
  else patched = `${text}\n${tag}`;
  safeCopy(index, path.join(recoveryDir, 'index-before-v5.html'));
  fs.writeFileSync(index, patched, 'utf8');
  return { ok: true, changed: true, path: path.relative(root, index) };
}

function syntaxCheck(file) {
  if (!fs.existsSync(file)) return { ok: false, error: 'missing' };
  const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  return { ok: r.status === 0, error: r.stderr || r.stdout || '' };
}

function verifyRuntimeGuard(root) {
  const file = path.join(root, 'app/js/one-world-service-visual-guard-v5.js');
  return syntaxCheck(file);
}

function assertNoLiteralBackslashNRuntime(file) {
  if (!fs.existsSync(file)) return false;
  const text = fs.readFileSync(file, 'utf8');
  return !text.includes('\\n(function');
}

function run(root, apply = true) {
  const stamp = nowStamp();
  const recoveryDir = path.join(root, `one-world-v5-recovery-${stamp}`);
  fs.mkdirSync(recoveryDir, { recursive: true });
  const report = {
    version: 'OW-V5-SAFE-RECOVERY-1',
    root,
    recoveryDir,
    mode: apply ? 'apply' : 'verify',
    startedAt: new Date().toISOString(),
    catalog: [],
    quarantine: { dirs: [], files: [] },
    index: null,
    checks: [],
  };

  if (!fs.existsSync(path.join(root, 'app'))) {
    throw new Error(`Project app/ directory not found: ${path.join(root,'app')}`);
  }

  if (apply) snapshotTargets(root, recoveryDir);

  for (const rel of CATALOG_TARGETS) {
    const abs = path.join(root, rel);
    const before = statInfo(abs);
    const cands = candidateBackups(root, rel);
    const suspicious = suspiciousCatalog(before, cands, rel);
    let restored = false;
    let source = null;
    if (apply && suspicious.yes && cands.length) {
      const chosen = cands[0];
      if (!before.exists || chosen.info.bytes > before.bytes) {
        safeCopy(chosen.p, abs);
        restored = true;
        source = chosen.rel;
      }
    }
    const after = statInfo(abs);
    report.catalog.push({ rel, before, suspicious, restored, source, after });
  }

  if (apply) {
    report.quarantine.dirs = quarantineServiceImageDirs(root, recoveryDir);
    report.quarantine.files = quarantineLooseServiceRasterFiles(root, recoveryDir);
    report.index = patchIndex(root, recoveryDir);
  } else {
    report.index = { ok: fs.existsSync(path.join(root, 'app/js/one-world-service-visual-guard-v5.js')), changed: false };
  }

  const guard = verifyRuntimeGuard(root);
  report.checks.push({ check: 'runtime-guard-syntax', ...guard });
  report.checks.push({ check: 'runtime-literal-backslash-n', ok: assertNoLiteralBackslashNRuntime(path.join(root, 'app/js/one-world-service-visual-guard-v5.js')) });
  report.checks.push({ check: 'catalog-options-file-present', ok: fs.existsSync(path.join(root, 'app/js/service-options-v2.js')) });
  report.checks.push({ check: 'catalog-services-file-present', ok: fs.existsSync(path.join(root, 'app/js/services.js')) });
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(recoveryDir, 'v5-report.json'), JSON.stringify(report, null, 2));
  return report;
}

function parseArgs(argv) {
  const args = { root: process.env.ONE_WORLD_ROOT || path.join(process.env.HOME || '.', 'one-world'), apply: true };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--root') args.root = path.resolve(argv[++i]);
    else if (argv[i] === '--verify-only') args.apply = false;
    else if (argv[i] === '--apply') args.apply = true;
  }
  return args;
}

if (require.main === module) {
  try {
    const args = parseArgs(process.argv);
    const report = run(args.root, args.apply);
    const restored = report.catalog.filter((x) => x.restored).map((x) => x.rel);
    const checksOk = report.checks.every((x) => x.ok !== false);
    console.log(`ONE_WORLD_V5=${checksOk ? 'PASS' : 'FAIL'}`);
    console.log(`ROOT=${report.root}`);
    console.log(`RECOVERY=${report.recoveryDir}`);
    console.log(`RESTORED=${restored.length}`);
    if (restored.length) console.log(`RESTORED_FILES=${restored.join(',')}`);
    console.log(`QUARANTINED_DIRS=${report.quarantine.dirs.length}`);
    console.log(`QUARANTINED_RASTER_FILES=${report.quarantine.files.length}`);
    console.log(`INDEX=${report.index && report.index.ok ? 'OK' : 'NOT_FOUND'}`);
    if (!checksOk) process.exitCode = 2;
  } catch (err) {
    console.error(`ONE_WORLD_V5=FAIL`);
    console.error(err && err.stack ? err.stack : err);
    process.exitCode = 1;
  }
}

module.exports = { run, statInfo, markerScore, suspiciousCatalog, candidateBackups };
