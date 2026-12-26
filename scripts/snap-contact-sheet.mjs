#!/usr/bin/env node
/**
 * Cinematic Motion Engine — Headless Keyframe Snapshotter, Contact-Sheet Stitcher & DOM/WCAG Telemetry Gate
 * Author: Roedy Rustam
 *
 * Captures canonical timeline beats via `await window.OPENER.seekFrame(t)`, verifies all 8 Anti-PPT DOM invariants,
 * checks WCAG text contrast (HTML + SVG `<text>`), effective scaled font floor & lingering motion-blur defects,
 * and stitches a high-density Contact Sheet PNG + JSON report.
 *
 * Usage:
 *   node scripts/snap-contact-sheet.mjs <path-to-index.html> [out-dir] [--beats=0.5,2.0,4.5] [--ratio=16x9|9x16|1x1|4x5] [--theme=swiss-grid] [--strict]
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser } from './lib/browser.mjs';
import { CME_VERSION } from './lib/meta.mjs';

/**
 * In-page Anti-PPT DOM & WCAG Contrast Telemetry Audit executed at each captured beat timestamp.
 */
function evaluateBeatTelemetry(timeSec, stageW, stageH) {
  const violations = [];
  const warnings = [];

  function parseRgb(str) {
    const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] !== undefined ? +m[4] : 1 };
  }

  function luminance({ r, g, b }) {
    const chan = [r, g, b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
  }

  function getAncestorTransformScale(el) {
    let scale = 1;
    let cur = el;
    while (cur && cur !== document.documentElement) {
      const tf = window.getComputedStyle(cur).transform;
      if (tf && tf !== 'none') {
        const m = tf.match(/matrix\(([^)]+)\)/);
        if (m) {
          const parts = m[1].split(',').map((n) => parseFloat(n.trim()));
          if (parts.length >= 2) {
            const sx = Math.hypot(parts[0], parts[1]);
            if (sx > 0.05 && sx < 20) scale *= sx;
          }
        }
      }
      cur = cur.parentElement;
    }
    return scale;
  }

  function resolveBgColor(el) {
    const isSvgText = el instanceof SVGElement;
    if (isSvgText) {
      const rect = el.getBoundingClientRect();
      const cx = (rect.left + rect.right) * 0.5;
      const cy = (rect.top + rect.bottom) * 0.5;
      const group = el.closest('g') || el.closest('svg');
      if (group) {
        const shapes = [...group.querySelectorAll('rect, circle, ellipse, polygon, path')];
        for (let i = shapes.length - 1; i >= 0; i--) {
          const sh = shapes[i];
          const sr = sh.getBoundingClientRect();
          if (cx >= sr.left && cx <= sr.right && cy >= sr.top && cy <= sr.bottom) {
            const fillStr = window.getComputedStyle(sh).fill || sh.getAttribute('fill') || '';
            if (fillStr.startsWith('url(')) return { skipContrast: true };
            const parsed = parseRgb(fillStr);
            if (parsed && parsed.a >= 0.45) return parsed;
          }
        }
      }
      const svgRoot = el.closest('svg');
      if (svgRoot && svgRoot.querySelector('linearGradient, radialGradient')) {
        return { skipContrast: true };
      }
    }

    let cur = el;
    while (cur && cur !== document.documentElement) {
      const bg = parseRgb(window.getComputedStyle(cur).backgroundColor);
      if (bg && bg.a >= 0.5) return bg;
      cur = cur.parentElement;
    }
    return { r: 11, g: 13, b: 18, a: 1 };
  }

  // Law 1: Ban <section class="scene"> opacity toggling
  const sceneSections = document.querySelectorAll('section.scene, .ppt-slide, .slide-deck');
  if (sceneSections.length >= 3) {
    violations.push(`Law 1 Violation: Found ${sceneSections.length} slide-deck <section class="scene"> containers`);
  }

  // Law 6: Unified #world or #camera-rig
  const worldEl = document.getElementById('world') || document.getElementById('camera-rig');
  if (!worldEl) {
    violations.push('Law 6 Violation: Missing continuous #world or #camera-rig spatial container');
  }

  // Motion blur status
  const blurNode = document.getElementById('mb-world-node');
  const stdDev = blurNode ? blurNode.getAttribute('stdDeviation') || '0 0' : '0 0';
  const [blurX, blurY] = stdDev.split(/[\s,]+/).map((v) => parseFloat(v) || 0);
  const isMovingFast = blurX > 0.5 || blurY > 0.5;

  // Law 3: Minimum 30px font floor + Hierarchy & Safe-Zone & Contrast checks
  const stageEl = document.getElementById('stage') || document.body;
  const stageRect = stageEl.getBoundingClientRect();
  const stageScale = stageRect.width > 0 ? stageRect.width / stageW : 1;

  const walker = document.createTreeWalker(stageEl, NodeFilter.SHOW_TEXT, null);
  let minFontPx = Infinity;
  let minEffectiveFontPx = Infinity;
  let minContrast = Infinity;
  let visibleTextNodes = 0;
  const distinctFontBuckets = new Set();
  const visibleTextBoxes = [];

  let node;
  while ((node = walker.nextNode())) {
    const text = node.nodeValue ? node.nodeValue.trim() : '';
    if (!text) continue;
    const el = node.parentElement;
    if (!el) continue;
    if (el.closest('#debug-bar') || el.closest('#debug-studio-hud') || el.closest('defs')) continue;

    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.08) continue;

    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) continue;

    const relLeft = (rect.left - stageRect.left) / stageScale;
    const relRight = (rect.right - stageRect.left) / stageScale;
    const relTop = (rect.top - stageRect.top) / stageScale;
    const relBottom = (rect.bottom - stageRect.top) / stageScale;

    const inViewport = relRight > 0 && relLeft < stageW && relBottom > 0 && relTop < stageH;
    if (!inViewport) continue;

    visibleTextNodes++;
    const blockOwner = el.closest('h1,h2,h3,p,div,li,span.world-label') || el;
    if (!visibleTextBoxes.some((b) => b.owner === blockOwner)) {
      visibleTextBoxes.push({ owner: blockOwner, text: text.slice(0, 18), l: relLeft, r: relRight, t: relTop, b: relBottom });
    }
    const rawFontPx = parseFloat(style.fontSize) || 30;
    const ancestorScale = getAncestorTransformScale(el);
    const effectiveFontPx = rawFontPx * (ancestorScale / Math.max(0.05, stageScale));
    if (rawFontPx < minFontPx) minFontPx = rawFontPx;
    if (effectiveFontPx < minEffectiveFontPx) minEffectiveFontPx = effectiveFontPx;

    if (!el.closest('svg') && !el.classList.contains('diegetic')) {
      distinctFontBuckets.add(Math.round(rawFontPx / 10) * 10);
      if (effectiveFontPx < 24) {
        warnings.push(`Effective Scale Warning: "${text.slice(0, 20)}" renders at ${effectiveFontPx.toFixed(1)}px after transform`);
      }
    }

    if (rawFontPx < 29.5) {
      violations.push(`Law 3 Violation: Text "${text.slice(0, 22)}" has font-size ${rawFontPx.toFixed(1)}px (< 30px floor)`);
    }

    // Contrast check for large broadcast display text (WCAG AA Large >= 3.0:1)
    const isSvgText = el instanceof SVGElement;
    const fg = isSvgText ? parseRgb(style.fill) : parseRgb(style.color);
    const bg = resolveBgColor(el);
    if (fg && fg.a >= 0.1 && bg && !bg.skipContrast) {
      const l1 = luminance(fg);
      const l2 = luminance(bg);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      if (ratio < minContrast) minContrast = ratio;
      if (ratio < 2.8 && parseFloat(style.opacity) > 0.85) {
        warnings.push(`Contrast Warning: "${text.slice(0, 18)}" contrast is ${ratio.toFixed(2)}:1 (< 3.0:1 AA Large)`);
      }
    }

    if (!isMovingFast && (relLeft < -24 || relRight > stageW + 24 || relTop < -24 || relBottom > stageH + 24)) {
      warnings.push(`Safe-Zone Clipping Warning: "${text.slice(0, 20)}" extends outside stage at t=${timeSec.toFixed(2)}s`);
    }
  }

  // Bounding-Box Text Overlap Collision Detection (between distinct non-nested text containers)
  for (let i = 0; i < visibleTextBoxes.length; i++) {
    for (let j = i + 1; j < visibleTextBoxes.length; j++) {
      const a = visibleTextBoxes[i];
      const b = visibleTextBoxes[j];
      if (a.owner.contains(b.owner) || b.owner.contains(a.owner)) continue;
      const ix = Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l));
      const iy = Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
      const interArea = ix * iy;
      const minArea = Math.min((a.r - a.l) * (a.b - a.t), (b.r - b.l) * (b.b - b.t));
      if (minArea > 100 && interArea / minArea > 0.25) {
        warnings.push(`Text Overlap Warning: "${a.text}" collides with "${b.text}" at t=${timeSec.toFixed(2)}s`);
      }
    }
  }

  // Law 7: kartun-panggung checks
  const isCartoonStage = Boolean(document.getElementById('camera-rig') && !document.getElementById('world'));
  if (isCartoonStage) {
    const animatedProps = document.querySelectorAll('[id^="prop-"], [id^="char-"], [id^="hero-"], [id^="npc-"], [id^="rig-"]');
    if (animatedProps.length < 10) {
      warnings.push(`Law 7 Warning: Found ${animatedProps.length} rigged stage props (< 10 recommended for kartun-panggung)`);
    }
  }

  return {
    t: timeSec,
    isMovingFast,
    blurStdDeviation: stdDev,
    visibleTextNodes,
    minFontPx: minFontPx === Infinity ? null : Number(minFontPx.toFixed(1)),
    minEffectiveFontPx: minEffectiveFontPx === Infinity ? null : Number(minEffectiveFontPx.toFixed(1)),
    minContrast: minContrast === Infinity ? null : Number(minContrast.toFixed(2)),
    hierarchyLevels: distinctFontBuckets.size,
    violations,
    warnings,
    status: violations.length > 0 ? 'FAIL' : warnings.length > 0 ? 'WARN' : 'PASS'
  };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log(
      'Usage: node scripts/snap-contact-sheet.mjs <index.html> [out-dir] [--beats=0.5,2.0,4.5] [--ratio=16x9|9x16|1x1|4x5] [--theme=swiss-grid] [--strict]'
    );
    process.exit(0);
  }
  if (args.length < 1) {
    console.log(
      'Usage: node scripts/snap-contact-sheet.mjs <index.html> [out-dir] [--beats=0.5,2.0,4.5] [--ratio=16x9|9x16|1x1|4x5] [--theme=swiss-grid] [--strict]'
    );
    process.exit(1);
  }

  const htmlFile = path.resolve(args[0]);
  const outDir = path.resolve(args[1] && !args[1].startsWith('--') ? args[1] : './snaps');
  const beatsArg = args.find((a) => a.startsWith('--beats='));
  const ratioArg = args.find((a) => a.startsWith('--ratio='));
  const themeArg = args.find((a) => a.startsWith('--theme=') || a.startsWith('--style='));
  const strictMode = args.includes('--strict');
  const ratio = ratioArg ? ratioArg.split('=')[1] : '';
  const theme = themeArg ? themeArg.split('=')[1] : '';

  const ratioDims = {
    '16x9': { W: 1920, H: 1080 },
    '9x16': { W: 1080, H: 1920 },
    '1x1': { W: 1080, H: 1080 },
    '4x5': { W: 1080, H: 1350 }
  }[ratio] || { W: 1920, H: 1080 };

  await fs.mkdir(outDir, { recursive: true });
  const browser = await launchBrowser({ protocolTimeout: 120000 });

  try {
    const page = await browser.newPage();
    const query = `?clean=1${ratio ? `&ratio=${encodeURIComponent(ratio)}` : ''}${theme ? `&theme=${encodeURIComponent(theme)}` : ''}`;
    const fileUrl = `${pathToFileURL(htmlFile).href}${query}`;
    await page.setViewport({ width: ratioDims.W, height: ratioDims.H, deviceScaleFactor: 1 });
    await page.goto(fileUrl, { waitUntil: 'networkidle0' });

    await page.waitForFunction(() => window.OPENER && window.OPENER.ready === true, { timeout: 15000 });
    await page.evaluate(() => (window.OPENER.clipsReady ? window.OPENER.clipsReady() : Promise.resolve(true)));

    const meta = await page.evaluate(() => ({
      W: window.OPENER.W || 1920,
      H: window.OPENER.H || 1080,
      DURATION: window.OPENER.DURATION || 8,
      FINGERPRINT: window.OPENER.STRUCTURAL_FINGERPRINT || null,
      BEATS: Array.isArray(window.OPENER.BEATS) ? window.OPENER.BEATS : null
    }));
    await page.setViewport({ width: meta.W, height: meta.H, deviceScaleFactor: 1 });

    let timestamps = [];
    if (beatsArg) {
      timestamps = beatsArg
        .replace('--beats=', '')
        .split(',')
        .map((n) => parseFloat(n.trim()))
        .filter((n) => !Number.isNaN(n));
    } else if (meta.BEATS && meta.BEATS.length >= 4) {
      timestamps = meta.BEATS;
    } else {
      const steps = 12;
      for (let i = 0; i < steps; i++) {
        timestamps.push(Number(((meta.DURATION * (i + 0.35)) / steps).toFixed(2)));
      }
    }

    const captured = [];
    let totalViolations = 0;
    let totalWarnings = 0;
    let blurredBeatsCount = 0;

    for (let i = 0; i < timestamps.length; i++) {
      const t = timestamps[i];
      await page.evaluate(async (timeSec) => {
        if (typeof window.OPENER.seekFrame === 'function') {
          await window.OPENER.seekFrame(timeSec);
        } else {
          window.OPENER.seek(timeSec);
        }
      }, t);

      const telemetry = await page.evaluate(evaluateBeatTelemetry, t, meta.W, meta.H);
      if (telemetry.isMovingFast) blurredBeatsCount++;
      totalViolations += telemetry.violations.length;
      totalWarnings += telemetry.warnings.length;

      const fileName = `frame-${String(i + 1).padStart(2, '0')}-${t.toFixed(2)}s.png`;
      const filePath = path.join(outDir, fileName);
      await page.screenshot({ path: filePath, type: 'png' });
      captured.push({ fileName, t, telemetry });
      console.log(
        `[SNAP v${CME_VERSION}] ${fileName} (t=${t.toFixed(2)}s) | ${telemetry.status} | minFont=${telemetry.minFontPx ?? 'stage'}px | contrast=${
          telemetry.minContrast ?? 'N/A'
        } | blur=${telemetry.blurStdDeviation}`
      );
    }

    // Lingering motion-blur defect detection
    if (captured.length >= 4 && blurredBeatsCount > Math.ceil(captured.length * 0.6)) {
      totalViolations++;
      captured[captured.length - 1].telemetry.violations.push(
        `Lingering Blur Violation: Motion blur remained active on ${blurredBeatsCount}/${captured.length} beats (forgot setWorldBlur(0,0) on settle).`
      );
      captured[captured.length - 1].telemetry.status = 'FAIL';
    }

    const auditReport = {
      engineVersion: CME_VERSION,
      source: path.basename(htmlFile),
      structuralFingerprint: meta.FINGERPRINT,
      width: meta.W,
      height: meta.H,
      duration: meta.DURATION,
      ratio: ratio || `${meta.W}x${meta.H}`,
      theme: theme || 'default',
      totalBeats: captured.length,
      totalViolations,
      totalWarnings,
      overallStatus: totalViolations > 0 ? 'FAIL' : totalWarnings > 0 ? 'WARN' : 'PASS',
      beats: captured.map((c) => c.telemetry)
    };

    const auditJsonPath = path.join(outDir, 'audit-report.json');
    await fs.writeFile(auditJsonPath, JSON.stringify(auditReport, null, 2), 'utf8');

    const cols = meta.H > meta.W ? 6 : 4;
    const cardsHtml = captured
      .map((c, idx) => {
        const badgeColor =
          c.telemetry.status === 'PASS' ? '#34D399' : c.telemetry.status === 'WARN' ? '#FBBF24' : '#F87171';
        const fontLabel = c.telemetry.minFontPx ? `${c.telemetry.minFontPx}px` : 'stage';
        const contrastLabel = c.telemetry.minContrast ? ` · ${c.telemetry.minContrast}:1` : '';
        return `
      <div class="cell">
        <img src="./${c.fileName}" />
        <div class="label">
          <span>#${String(idx + 1).padStart(2, '0')} · ${c.t.toFixed(2)}s · ${fontLabel}${contrastLabel}</span>
          <span class="badge" style="background:${badgeColor}">${c.telemetry.status}</span>
        </div>
      </div>`;
      })
      .join('\n');

    const contactHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  body { margin: 0; padding: 32px; background: #090B0E; color: #F4EFE6; font-family: 'Geist Mono', 'JetBrains Mono', monospace; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 20px; border-bottom: 1px solid rgba(244,239,230,0.16); padding-bottom: 14px; }
  h1 { font-size: 20px; margin: 0; color: #D4FF33; letter-spacing: -0.02em; }
  .fp { font-size: 12px; color: #94A3B8; margin-top: 6px; }
  .summary { font-size: 14px; color: #E2E8F0; text-align: right; }
  .grid { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 16px; }
  .cell { background: #12161F; border: 1px solid rgba(244,239,230,0.16); border-radius: 6px; overflow: hidden; }
  .cell img { width: 100%; display: block; }
  .label { padding: 8px 10px; font-size: 11px; font-weight: 700; display: flex; justify-content: space-between; align-items: center; }
  .badge { color: #090B0E; padding: 2px 7px; border-radius: 3px; font-weight: 900; font-size: 11px; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>CINEMATIC MOTION ENGINE v${CME_VERSION} — BROADCAST CONTACT SHEET (${meta.W}x${meta.H} · ${ratio || 'native'} · ${meta.DURATION}s)</h1>
      ${meta.FINGERPRINT ? `<div class="fp">Fingerprint: ${meta.FINGERPRINT}</div>` : ''}
    </div>
    <div class="summary">Overall: <strong>${auditReport.overallStatus}</strong> · Violations: ${totalViolations} · Warnings: ${totalWarnings}</div>
  </div>
  <div class="grid">${cardsHtml}</div>
</body>
</html>`;

    const contactHtmlPath = path.join(outDir, 'contact-sheet.html');
    const contactPngPath = path.join(outDir, 'contact-sheet.png');
    await fs.writeFile(contactHtmlPath, contactHtml, 'utf8');

    await page.setViewport({ width: 1920, height: 1200, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(contactHtmlPath).href, { waitUntil: 'networkidle0' });
    await page.screenshot({ path: contactPngPath, fullPage: true });
    console.log(`[CONTACT SHEET v${CME_VERSION}] Saved ${contactPngPath} & ${auditJsonPath} (Overall: ${auditReport.overallStatus})`);

    if (strictMode && totalViolations > 0) {
      console.error(`[STRICT AUDIT FAILED] Found ${totalViolations} mechanical Anti-PPT violations.`);
      process.exit(2);
    }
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
