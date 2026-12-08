#!/usr/bin/env node
/**
 * Cinematic Motion Engine — Automated Broadcast Style Gallery & Starter Preview Generator
 * Author: Roedy Rustam
 *
 * Automatically captures high-resolution visual previews into `docs/gallery/`:
 *   1. `style-gallery-overview.png` (1920x1320 master 16-style grid showcase)
 *   2. 7 Official Starter Previews (`starter-opener.png`, `starter-shorts-viral.png`, etc.)
 *   3. 16 Individual Broadcast Style Cards (`style-01-swiss-grid.png` .. `style-16-anime-cel-cinema.png`)
 *
 * Usage:
 *   node scripts/generate-gallery.mjs
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser } from './lib/browser.mjs';
import { ROOT_DIR } from './lib/meta.mjs';

const OUT_DIR = path.join(ROOT_DIR, 'docs', 'gallery');

async function waitForFonts(page) {
  await Promise.race([
    page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve())),
    new Promise((r) => setTimeout(r, 2500))
  ]);
}

const STARTERS = [
  { file: 'starter-opener.html', out: 'starter-opener.png', beat: 3.35, width: 1920, height: 1080, title: 'Launch Opener & 3D Shader Rig' },
  { file: 'starter-shorts-viral.html', out: 'starter-shorts-viral.png', beat: 4.5, width: 1080, height: 1920, title: '9:16 Viral Shorts & Chunked Captions' },
  { file: 'starter-explainer.html', out: 'starter-explainer.png', beat: 2.35, width: 1920, height: 1080, title: 'Aksi Kontinu & Phrase Accretion' },
  { file: 'starter-explainer-panggung.html', out: 'starter-explainer-panggung.png', beat: 4.2, width: 1920, height: 1080, title: 'Kartun Panggung Hidup (2-Bone IK & 2.5D Rig)' },
  { file: 'starter-explainer-kolase.html', out: 'starter-explainer-kolase.png', beat: 4.3, width: 1920, height: 1080, title: 'Kartun Kolase & Jurnalisme Visual' },
  { file: 'starter-explainer-katalog.html', out: 'starter-explainer-katalog.png', beat: 1.4, width: 1920, height: 1080, title: 'Katalog Putih (3D Isometric Stack)' },
  { file: 'starter-explainer-sketsa.html', out: 'starter-explainer-sketsa.png', beat: 1.8, width: 1920, height: 1080, title: 'Sketsa Vintage & Cyanotype Blueprint' }
];

const STYLE_IDS = [
  'style-01-swiss-grid',
  'style-02-kartun-kolase',
  'style-03-jurnalisme-visual',
  'style-04-katalog-putih',
  'style-05-sketsa-vintage',
  'style-06-kartun-panggung',
  'style-07-bauhaus-geo',
  'style-08-brutalist-telemetry',
  'style-09-editorial-film',
  'style-10-isometric-blueprint',
  'style-11-spatial-optics',
  'style-12-data-sculpture',
  'style-13-risograph-zine',
  'style-14-bento-saas-pro',
  'style-15-liquid-chrome',
  'style-16-anime-cel-cinema'
];

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await launchBrowser({ protocolTimeout: 120000 });

  try {
    const page = await browser.newPage();
    const galleryHtml = path.join(ROOT_DIR, 'assets', 'style-gallery.html');

    await page.setViewport({ width: 1920, height: 1320, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(galleryHtml).href, { waitUntil: 'domcontentloaded' });
    await waitForFonts(page);
    const overviewPath = path.join(OUT_DIR, 'style-gallery-overview.png');
    await page.screenshot({ path: overviewPath, type: 'png' });
    console.log(`[GALLERY] Captured Master 16-Style Overview -> ${overviewPath}`);

    await page.setViewport({ width: 960, height: 540, deviceScaleFactor: 1 });
    for (const styleId of STYLE_IDS) {
      const url = `${pathToFileURL(galleryHtml).href}?card=${styleId}`;
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await waitForFonts(page);
      const outPath = path.join(OUT_DIR, `${styleId}.png`);
      await page.screenshot({ path: outPath, type: 'png' });
      console.log(`[GALLERY] Captured Style Card -> ${styleId}.png`);
    }

    for (const item of STARTERS) {
      await page.setViewport({ width: item.width, height: item.height, deviceScaleFactor: 1 });
      const starterPath = path.join(ROOT_DIR, 'assets', item.file);
      const url = `${pathToFileURL(starterPath).href}?clean=1`;
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.OPENER && window.OPENER.ready === true, { timeout: 15000 });
      await waitForFonts(page);
      await page.evaluate(async (t) => {
        if (typeof window.OPENER.seekFrame === 'function') {
          await window.OPENER.seekFrame(t);
        } else {
          window.OPENER.seek(t);
        }
      }, item.beat);
      const outPath = path.join(OUT_DIR, item.out);
      await page.screenshot({ path: outPath, type: 'png' });
      console.log(`[GALLERY] Captured Starter Hero Beat -> ${item.out} (t=${item.beat}s, ${item.width}x${item.height})`);
    }

    console.log(`[DONE] Generated ${1 + STYLE_IDS.length + STARTERS.length} gallery assets in ${OUT_DIR}`);
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
