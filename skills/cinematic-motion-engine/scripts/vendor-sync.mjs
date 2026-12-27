#!/usr/bin/env node
/**
 * Cinematic Motion Engine v8.0 — Offline Vendor Cache Synchronizer (`cme vendor`)
 * Author: Roedy Rustam
 *
 * Downloads pinned GSAP 3.12.5 and Three.js r128 UMD bundles into `assets/vendor/`
 * so scaffolded projects with `--offline` render cleanly without external internet access.
 *
 * Usage:
 *   node scripts/vendor-sync.mjs [--dir=./assets/vendor]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ASSETS_DIR, CME_VERSION } from './lib/meta.mjs';

const VENDOR_ASSETS = [
  {
    name: 'gsap.min.js',
    local: 'gsap/dist/gsap.min.js',
    url: 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js'
  },
  {
    name: 'three.min.js',
    local: 'three/build/three.min.js',
    url: 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
  }
];

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`Cinematic Motion Engine v${CME_VERSION} — Offline Vendor Cache\nUsage: node scripts/vendor-sync.mjs [--dir=./assets/vendor]`);
    process.exit(0);
  }
  const dirArg = args.find((a) => a.startsWith('--dir='));
  const targetDir = path.resolve(dirArg ? dirArg.slice(6) : path.join(ASSETS_DIR, 'vendor'));
  fs.mkdirSync(targetDir, { recursive: true });

  for (const item of VENDOR_ASSETS) {
    const outFile = path.join(targetDir, item.name);
    let text;
    try {
      const res = await fetch(item.url, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      text = await res.text();
    } catch (err) {
      // CDN blocked or offline: fall back to the same pinned release installed from npm.
      const local = path.resolve('node_modules', item.local);
      if (!fs.existsSync(local)) {
        throw new Error(`Failed downloading ${item.url}: ${err.message}. Run "npm i --no-save gsap@3.12.5 three@0.128.0" here, then retry.`);
      }
      text = fs.readFileSync(local, 'utf8');
    }
    fs.writeFileSync(outFile, text, 'utf8');
    console.log(`[CME v${CME_VERSION} VENDOR] Cached ${item.name} (${(text.length / 1024).toFixed(1)} KB) -> ${outFile}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`[CME v${CME_VERSION} VENDOR ERROR]`, err.message || err);
    process.exit(1);
  });
}
