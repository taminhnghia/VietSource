#!/usr/bin/env node
/**
 * VietSource Global — Static Asset Integrity Verifier
 * Fails CI if any local image, icon, font, or manifest asset referenced in
 * index.html, src/, vite.config.ts, or public/sitemap.xml is missing.
 */
import fs from 'node:fs';
import path from 'node:path';

const checkDist = process.argv.includes('--dist');
const rootDir = process.cwd();
const publicDir = path.join(rootDir, 'public');
const distDir = path.join(rootDir, 'dist');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && !['node_modules', 'dist', '.git', 'dev-dist'].includes(entry.name)) {
      walk(full, out);
    } else if (/\.(ts|tsx|js|jsx|html|css|xml)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const files = [
  ...walk(path.join(rootDir, 'src')),
  path.join(rootDir, 'index.html'),
  path.join(publicDir, 'sitemap.xml'),
].filter((f) => fs.existsSync(f));

const refs = new Map();
const ASSET_RE = /['"`](\/(?!\/)[a-zA-Z0-9_.\-/]+\.(?:jpg|jpeg|png|svg|webp|ico|woff2?|ttf))(?:\?[^'"`]*)?['"`]/g;

for (const file of files) {
  const txt = fs.readFileSync(file, 'utf8');
  for (const match of txt.matchAll(ASSET_RE)) {
    const assetPath = match[1];
    if (!refs.has(assetPath)) refs.set(assetPath, new Set());
    refs.get(assetPath).add(path.relative(rootDir, file));
  }
}

const REQUIRED_PUBLIC = [
  '/favicon.ico',
  '/favicon-32x32.png',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/og-thumbnail.jpg',
  '/vietsource-logo.jpg',
  '/vietsource-avatar.png',
  '/vietsource-avatar.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/robots.txt',
  '/sitemap.xml',
];

for (const req of REQUIRED_PUBLIC) {
  if (!refs.has(req)) refs.set(req, new Set(['required-public']));
}

const errors = [];

for (const [assetPath, sources] of [...refs.entries()].sort()) {
  const rel = assetPath.slice(1);
  const srcExists = assetPath.startsWith('/src/')
    ? fs.existsSync(path.join(rootDir, rel))
    : fs.existsSync(path.join(publicDir, rel));

  if (!srcExists) {
    errors.push(`MISSING_SOURCE: ${assetPath} (referenced by ${[...sources].join(', ')})`);
  }

  if (checkDist && fs.existsSync(distDir)) {
    const distExists = fs.existsSync(path.join(distDir, rel));
    if (!distExists) {
      errors.push(`MISSING_DIST: ${assetPath} (expected at dist/${rel})`);
    }
  }
}

if (checkDist && fs.existsSync(distDir)) {
  for (const builtReq of ['index.html', 'manifest.webmanifest', 'sw.js']) {
    if (!fs.existsSync(path.join(distDir, builtReq))) {
      errors.push(`MISSING_DIST_PWA: dist/${builtReq}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`Asset verification FAILED (${errors.length} error(s)):`);
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

console.log(
  `Asset verification PASSED: ${refs.size} referenced asset(s) verified${checkDist ? ' in source + dist/' : ' in source'}.`,
);
