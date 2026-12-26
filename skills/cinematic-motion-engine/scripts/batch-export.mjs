#!/usr/bin/env node
/**
 * Cinematic Motion Engine v7.0 — Multi-Ratio Batch Exporter (`cme batch`)
 * Author: Roedy Rustam
 *
 * Exports a composition across multiple aspect ratios (`16x9`, `9x16`, `1x1`, `4x5`)
 * in a single command and emits `batch-manifest.json`.
 *
 * Usage:
 *   node scripts/batch-export.mjs <index.html> <out-dir> [--ratios=16x9,9x16,1x1,4x5] [--fps=60] [--gpu=auto] [--audio=audio.wav] [--scale=1080p] [--shutter=0]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { CME_VERSION, SCRIPTS_DIR } from './lib/meta.mjs';

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h') || args.length < 2) {
    console.log(
      `Cinematic Motion Engine v${CME_VERSION} — Multi-Ratio Batch Exporter\n` +
        'Usage: node scripts/batch-export.mjs <index.html> <out-dir> [--ratios=16x9,9x16,1x1,4x5] [--fps=60] [--gpu=auto] [--audio=audio.wav] [--scale=1080p] [--shutter=0]'
    );
    process.exit(args.includes('--help') || args.includes('-h') ? 0 : 1);
  }

  const positionals = args.filter((a) => !a.startsWith('--'));
  const htmlPath = path.resolve(positionals[0]);
  const outDir = path.resolve(positionals[1]);
  const getOpt = (prefix, fallback = null) => {
    const f = args.find((a) => a.startsWith(prefix));
    return f ? f.slice(prefix.length) : fallback;
  };

  const ratios = getOpt('--ratios=', '16x9,9x16,1x1,4x5')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const fps = getOpt('--fps=', '60');
  const gpu = getOpt('--gpu=', 'auto');
  const scale = getOpt('--scale=', '1080p');
  const shutter = getOpt('--shutter=', '0');
  const audio = getOpt('--audio=');
  const theme = getOpt('--theme=') || getOpt('--style=');
  const codec = getOpt('--codec=');
  const ext = { prores: 'mov', 'webm-alpha': 'webm', gif: 'gif' }[codec] || 'mp4';

  fs.mkdirSync(outDir, { recursive: true });
  const baseName = path.basename(htmlPath, path.extname(htmlPath));
  const manifest = { engineVersion: CME_VERSION, source: htmlPath, exports: [] };

  for (const ratio of ratios) {
    const outFile = path.join(outDir, `${baseName}-${ratio}.${ext}`);
    const expArgs = [
      path.join(SCRIPTS_DIR, 'export-video.mjs'),
      htmlPath,
      outFile,
      `--ratio=${ratio}`,
      `--fps=${fps}`,
      `--gpu=${gpu}`,
      `--scale=${scale}`,
      `--shutter=${shutter}`
    ];
    if (audio) expArgs.push(`--audio=${path.resolve(audio)}`);
    if (theme) expArgs.push(`--theme=${theme}`);
    if (codec) expArgs.push(`--codec=${codec}`);

    const t0 = Date.now();
    const res = spawnSync(process.execPath, expArgs, { stdio: 'inherit' });
    const elapsedSec = Number(((Date.now() - t0) / 1000).toFixed(2));
    const ok = res.status === 0 && fs.existsSync(outFile);
    const bytes = ok ? fs.statSync(outFile).size : 0;
    manifest.exports.push({ ratio, file: outFile, status: ok ? 'PASS' : 'FAIL', bytes, elapsedSec });
    if (!ok) {
      console.error(`[CME v${CME_VERSION} BATCH] Failed exporting ratio=${ratio}`);
      process.exit(res.status || 1);
    }
  }

  const manifestPath = path.join(outDir, 'batch-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`[CME v${CME_VERSION} BATCH COMPLETE] Exported ${manifest.exports.length} ratios -> ${manifestPath}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
