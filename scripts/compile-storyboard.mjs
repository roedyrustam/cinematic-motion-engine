#!/usr/bin/env node
/**
 * Cinematic Motion Engine v8.0 — Declarative Storyboard IR Validator & HTML Compiler
 * Author: Roedy Rustam
 *
 * Compiles a declarative `storyboard.json` into a 100% deterministic, 8-Law Anti-PPT compliant
 * broadcast HTML production (`index.html`) wired to `cme-core.js`, `CME.createCameraRig`,
 * `CME.text.*`, `CME.transitions.*`, and `window.OPENER`.
 *
 * Usage:
 *   node scripts/compile-storyboard.mjs <storyboard.json> [--out=index.html] [--validate] [--audit]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { auditSourceFile } from './audit-anti-ppt.mjs';
import { CME_VERSION, ROOT_DIR } from './lib/meta.mjs';

const VALID_RATIOS = new Set(['16x9', '9x16', '1x1', '4x5']);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function validateStoryboard(sb) {
  const errors = [];
  if (!sb || typeof sb !== 'object' || Array.isArray(sb)) {
    return { valid: false, errors: ['Storyboard root must be a JSON object.'], normalized: null };
  }
  if (!sb.title || typeof sb.title !== 'string') {
    errors.push('Missing required string field: title');
  }
  if (typeof sb.duration !== 'number' || Number.isNaN(sb.duration) || sb.duration < 1) {
    errors.push('Missing or invalid numeric field: duration (>= 1)');
  }
  for (const key of ['duration', 'fps', 'bpm']) {
    const value = sb[key];
    if ((key === 'duration' || value !== undefined) && !(Number.isFinite(value) && value > 0)) {
      errors.push(`"${key}" must be a positive number.`);
    }
  }
  const ratio = sb.ratio || '16x9';
  if (!VALID_RATIOS.has(ratio)) {
    errors.push(`Invalid ratio "${ratio}". Allowed: 16x9, 9x16, 1x1, 4x5`);
  }
  if (!Array.isArray(sb.beats) || sb.beats.length === 0) {
    errors.push('Storyboard must include a non-empty beats[] array.');
  } else {
    const seenIds = new Set();
    sb.beats.forEach((b, idx) => {
      if (!b || typeof b !== 'object') {
        errors.push(`beats[${idx}] must be an object.`);
        return;
      }
      if (!b.id || typeof b.id !== 'string' || !/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(b.id)) {
        errors.push(`beats[${idx}] missing or invalid id "${b.id}" (must match /^[a-zA-Z][a-zA-Z0-9_-]*$/).`);
      }
      if (seenIds.has(b.id)) errors.push(`beats[${idx}] duplicate id "${b.id}".`);
      seenIds.add(b.id);
      for (const key of ['zoom', 'rot', 'duration']) {
        if (b[key] !== undefined && !Number.isFinite(b[key])) errors.push(`beats[${idx}] "${key}" must be a number.`);
      }
      if (typeof b.at !== 'number' || b.at < 0) errors.push(`beats[${idx}] invalid "at" timestamp.`);
      if (typeof b.wx !== 'number' || typeof b.wy !== 'number') errors.push(`beats[${idx}] requires numeric wx and wy.`);
      if (!b.headline && !b.kicker && !b.sub && !b.metric && !b.card) {
        errors.push(`beats[${idx}] must define at least one content field (headline, kicker, sub, metric, card).`);
      }
    });
  }

  const normalized =
    errors.length === 0
      ? {
          engine: 'cinematic-motion-engine',
          version: CME_VERSION,
          title: sb.title,
          mode: sb.mode || 'opener',
          style: sb.style || 'swiss-grid',
          ratio,
          duration: sb.duration,
          fps: sb.fps || 60,
          bpm: sb.bpm || 125,
          mood: sb.mood || 'warm',
          structuralFingerprint:
            sb.structuralFingerprint ||
            `${sb.title} · ${sb.beats.length} Beats · [${sb.beats.map((b) => b.headline || b.id).join(' -> ')}] · Declarative IR · Whip-pan return`,
          brand: sb.brand || null,
          foleyEvents: Array.isArray(sb.foleyEvents) ? sb.foleyEvents : [],
          beats: [...sb.beats].sort((a, b) => a.at - b.at)
        }
      : null;

  return { valid: errors.length === 0, errors, normalized };
}

// JSON that is safe to embed inside an inline <script> block.
const scriptJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

const GENERATED_MARKER = '<meta name="generator" content="cme-compile" />';

// Writes the compiled page. A page the compiler did not generate (a starter or a
// hand-edited file) is first copied aside so it is never lost.
export function writeCompiledHtml(outHtml, html) {
  let backupPath = null;
  if (fs.existsSync(outHtml) && !fs.readFileSync(outHtml, 'utf8').includes(GENERATED_MARKER)) {
    backupPath = `${outHtml}.bak`;
    for (let n = 2; fs.existsSync(backupPath); n++) backupPath = `${outHtml}.bak${n}`;
    fs.copyFileSync(outHtml, backupPath);
  }
  fs.writeFileSync(outHtml, html, 'utf8');
  return backupPath;
}

export function compileStoryboardToHtml(sb, { hasAudioFrames = false, hasWhisper = false, hasAudio = false, offlineVendor = false } = {}) {
  const { valid, errors, normalized } = validateStoryboard(sb);
  if (!valid) {
    throw new Error(`Invalid storyboard: ${errors.join(' | ')}`);
  }

  const isVertical = normalized.ratio === '9x16';
  const refW = isVertical ? 1080 : 1920;
  const refH = isVertical ? 1920 : 1080;
  const insetPx = isVertical ? 1200 : 1400;

  // Expand #world bounds safely to contain all beats
  const maxWx = Math.max(refW, ...normalized.beats.map((b) => b.wx + 1200));
  const maxWy = Math.max(refH, ...normalized.beats.map((b) => b.wy + 1200));
  const worldW = maxWx + insetPx * 2;
  const worldH = maxWy + insetPx * 2;

  const beatNodesHtml = normalized.beats
    .map((b, idx) => {
      const boxW = isVertical ? 900 : 1380;
      const leftPx = Math.round(b.wx - boxW / 2);
      const topPx = Math.round(b.wy - 220);
      const kickerHtml = b.kicker ? `<div class="cme-kicker" id="${escapeHtml(b.id)}-kicker">${escapeHtml(b.kicker)}</div>` : '';
      const headlineText = b.metric
        ? `${b.metric.prefix || ''}${Number(b.metric.to ?? 0).toLocaleString('en-US', {
            minimumFractionDigits: b.metric.decimals || 0,
            maximumFractionDigits: b.metric.decimals || 0
          })}${b.metric.suffix || ''}`
        : b.headline || '';
      const headlineHtml = headlineText
        ? `<h1 class="cme-hero" id="${escapeHtml(b.id)}-hero">${escapeHtml(headlineText)}</h1>`
        : '';
      const subHtml = b.sub ? `<div class="cme-sub" id="${escapeHtml(b.id)}-sub">${escapeHtml(b.sub)}</div>` : '';
      const cardHtml = b.card ? `<div class="cme-card" id="${escapeHtml(b.id)}-card">${escapeHtml(b.card)}</div>` : '';

      return `
        <div id="${escapeHtml(b.id)}" class="cme-landmark" style="left:${leftPx}px;top:${topPx}px;width:${boxW}px;">
          ${kickerHtml}
          ${headlineHtml}
          ${subHtml}
          ${cardHtml}
        </div>`;
    })
    .join('\n');

  const railPathPoints = normalized.beats.map((b, i) => `${i === 0 ? 'M' : 'L'} ${b.wx} ${b.wy}`).join(' ');
  const inspectionBeats = normalized.beats.map((b) => Number((b.at + 0.45).toFixed(2)));
  const gsapSrc = offlineVendor ? './vendor/gsap.min.js' : 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js';

  const choreoLines = normalized.beats
    .map((b, idx) => {
      const id = b.id;
      const lines = [];
      if (idx === 0) {
        lines.push(`    camera.settle(tl, ${b.at.toFixed(2)}, ${b.wx}, ${b.wy}, ${b.zoom ?? 1.04}, ${b.rot ?? 0}, 0.28);`);
      } else {
        const panStart = Math.max(0, Number((b.at - 0.26).toFixed(2)));
        if (b.transition === 'flashCut') {
          lines.push(`    CME.transitions.flashCut(tl, '#cme-flash', ${panStart.toFixed(2)}, { dur: 0.28, peakOpacity: 0.78 });`);
        } else if (b.transition === 'shapeWipe') {
          lines.push(`    CME.transitions.shapeWipe(tl, '#cme-wipe', ${panStart.toFixed(2)}, { dur: 0.46, dir: 'left' });`);
        } else if (b.transition === 'irisWipe') {
          lines.push(`    CME.transitions.irisWipe(tl, '#cme-wipe', ${panStart.toFixed(2)}, { dur: 0.26, open: true });`);
          lines.push(`    CME.transitions.irisWipe(tl, '#cme-wipe', ${b.at.toFixed(2)}, { dur: 0.36, open: false });`);
        }
        lines.push(`    camera.into(tl, ${panStart.toFixed(2)}, ${b.wx}, ${b.wy}, ${(b.zoom ?? 1.04) + 0.16}, ${(b.rot ?? 0) + 2.2}, 0.26);`);
        lines.push(`    camera.settle(tl, ${b.at.toFixed(2)}, ${b.wx}, ${b.wy}, ${b.zoom ?? 1.04}, ${b.rot ?? 0}, 0.28);`);
      }
      if (b.kicker) {
        lines.push(`    CME.text.block(tl, '#${id}-kicker', ${(b.at + 0.04).toFixed(2)}, { dur: 0.3 });`);
      }
      if (b.metric) {
        lines.push(`    CME.text.scaleSlam(tl, '#${id}-hero', ${(b.at + 0.08).toFixed(2)}, 0.28);`);
        lines.push(
          `    CME.text.counterRoll(tl, '#${id}-hero', ${(b.at + 0.08).toFixed(2)}, ${scriptJson({
            from: b.metric.from ?? 0,
            to: b.metric.to ?? 100,
            dur: 0.65,
            decimals: b.metric.decimals || 0,
            prefix: b.metric.prefix || '',
            suffix: b.metric.suffix || ''
          })});`
        );
      } else if (b.headline) {
        lines.push(`    CME.text.slam(tl, '#${id}-hero', ${(b.at + 0.08).toFixed(2)}, { dur: 0.34 });`);
      }
      if (b.transition === 'chromaticPulse' && (b.headline || b.metric)) {
        lines.push(`    CME.transitions.chromaticPulse(tl, '#${id}-hero', ${(b.at + 0.12).toFixed(2)}, { dur: 0.28, peakPx: 6 });`);
      }
      if (b.sub) {
        lines.push(`    CME.text.block(tl, '#${id}-sub', ${(b.at + 0.26).toFixed(2)}, { dur: 0.36 });`);
      }
      if (b.card) {
        lines.push(`    CME.ui.bentoCardTilt(tl, '#${id}-card', ${(b.at + 0.34).toFixed(2)}, { dur: 0.55 });`);
      }
      if (b.shake) {
        lines.push(`    camera.shake(tl, ${(b.at + 0.12).toFixed(2)}, { dur: 0.26, ampX: 12, ampY: 10, ampRot: 0.6 });`);
      }
      const driftDur = Math.max(0.5, (b.duration || 2.0) - 0.55);
      lines.push(`    camera.look(tl, ${(b.at + 0.3).toFixed(2)}, ${b.wx + 24}, ${b.wy - 12}, ${(b.zoom ?? 1.04) + 0.04}, ${driftDur.toFixed(2)}, ${((b.rot ?? 0) * 0.5).toFixed(2)});`);
      return lines.join('\n');
    })
    .join('\n\n');

  const extraScripts = [
    hasAudioFrames ? '  <script src="./audio-frames.js"></script>' : '',
    `  <script src="./cme-core.js"></script>`,
    hasWhisper ? '  <script src="./whisper-words.js"></script>' : ''
  ]
    .filter(Boolean)
    .join('\n');

  const fontLinks = offlineVendor
    ? ''
    : `  <link rel="preconnect" href="https://fonts.googleapis.com" />\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Geist+Mono:wght@500;700&family=Geist:wght@500;700;800&display=swap" rel="stylesheet" />`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  ${GENERATED_MARKER}
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(normalized.title)}</title>
${fontLinks}
  <script src="${gsapSrc}"></script>
${extraScripts}
  <style>
    :root {
      --cme-bg: #090B0E;
      --cme-surface: #12161F;
      --cme-ink: #F4EFE6;
      --cme-muted: #94A3B8;
      --cme-accent: #FF3B1D;
      --cme-secondary: #D4FF33;
      --cme-grid: rgba(244, 239, 230, 0.09);
      --cme-border: rgba(244, 239, 230, 0.22);
      --cme-font-display: 'Bricolage Grotesque', 'Geist', system-ui, sans-serif;
      --cme-font-body: 'Geist', 'Inter', system-ui, sans-serif;
      --cme-font-mono: 'Geist Mono', 'JetBrains Mono', ui-monospace, monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100vw; height: 100vh; overflow: hidden;
      background: #050608; display: flex; align-items: center; justify-content: center; user-select: none;
    }
    #stage {
      position: relative; width: ${refW}px; height: ${refH}px;
      background: var(--cme-bg); overflow: hidden; transform-origin: 50% 50%;
    }
    #world {
      position: absolute; inset: -${insetPx}px; width: ${worldW}px; height: ${worldH}px;
      transform-origin: 50% 50%; will-change: transform, filter;
    }
    #world-grid {
      position: absolute; inset: 0;
      background-image:
        linear-gradient(to right, var(--cme-grid) 1px, transparent 1px),
        linear-gradient(to bottom, var(--cme-grid) 1px, transparent 1px);
      background-size: 120px 120px; pointer-events: none;
    }
    #world-rails {
      position: absolute; left: ${insetPx}px; top: ${insetPx}px;
      width: ${maxWx}px; height: ${maxWy}px; pointer-events: none; overflow: visible;
    }
    #dom {
      position: absolute; left: ${insetPx}px; top: ${insetPx}px;
      width: ${refW}px; height: ${refH}px; pointer-events: none;
    }
    .cme-landmark { position: absolute; }
    .cme-kicker {
      font-family: var(--cme-font-mono); font-size: 36px; font-weight: 700;
      color: var(--cme-accent); letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 16px;
    }
    .cme-hero {
      font-family: var(--cme-font-display); font-size: ${isVertical ? 96 : 116}px; font-weight: 800;
      line-height: 0.96; letter-spacing: -0.03em; color: var(--cme-ink); font-variant-numeric: tabular-nums;
    }
    .cme-sub {
      font-family: var(--cme-font-body); font-size: 44px; font-weight: 700;
      line-height: 1.18; color: var(--cme-ink); margin-top: 22px;
    }
    .cme-card {
      margin-top: 28px; padding: 28px 36px; background: var(--cme-surface);
      border: 2px solid var(--cme-border); border-radius: var(--cme-radius, 10px);
      font-family: var(--cme-font-mono); font-size: 36px; font-weight: 700; color: var(--cme-ink);
    }
    #cme-flash {
      position: absolute; inset: 0; background: #FFFFFF; opacity: 0; pointer-events: none; z-index: 950;
    }
    #cme-wipe {
      position: absolute; inset: 0; background: var(--cme-accent); clip-path: inset(0 100% 0 0);
      pointer-events: none; z-index: 940;
    }
    #cme-captions {
      position: absolute; left: ${isVertical ? 60 : 160}px; right: ${isVertical ? 60 : 160}px;
      bottom: ${isVertical ? 280 : 68}px; min-height: 92px;
      display: flex; align-items: center; justify-content: center; text-align: center;
      font-family: var(--cme-font-display); font-size: ${isVertical ? 54 : 42}px; font-weight: 800;
      line-height: 1.15; letter-spacing: -0.02em; color: var(--cme-ink);
      pointer-events: none; z-index: 930;
    }
  </style>
</head>
<body>
  <svg width="0" height="0" style="position:absolute">
    <defs>
      <filter id="mb-world" x="-8%" y="-8%" width="116%" height="116%">
        <feGaussianBlur id="mb-world-node" in="SourceGraphic" stdDeviation="0 0" />
      </filter>
    </defs>
  </svg>
  <div id="stage">
    <div id="world">
      <div id="world-grid"></div>
      <svg id="world-rails" viewBox="0 0 ${maxWx} ${maxWy}">
        <path id="rail-spine" d="${railPathPoints}" fill="none" stroke="var(--cme-border)" stroke-width="3" stroke-dasharray="12 10" />
      </svg>
      <div id="dom">
${beatNodesHtml}
      </div>
    </div>
    <div id="cme-wipe"></div>
    <div id="cme-flash"></div>
    ${hasWhisper ? '<div id="cme-captions"></div>' : ''}
  </div>
  <script>
    const DURATION = ${normalized.duration.toFixed(2)};
    const FPS = ${normalized.fps};
    const BEATS = ${scriptJson(inspectionBeats)};
    const STRUCTURAL_FINGERPRINT = ${scriptJson(normalized.structuralFingerprint)};

    const stageCfg = CME.initStage({
      defaultRatio: '${normalized.ratio}',
      nativeRatio: '${normalized.ratio}',
      defaultTheme: ${scriptJson(normalized.style)}
    });
    const { W, H, ratio, isClean } = stageCfg;
    ${normalized.brand ? `CME.applyBrandKit(${scriptJson(normalized.brand)});` : ''}

    const camera = CME.createCameraRig({ refW: ${refW}, refH: ${refH} });
    const tl = gsap.timeline({ paused: isClean, repeat: isClean ? 0 : -1 });

    CME.drawStroke(tl, '#rail-spine', 0.1, { dur: Math.min(2.5, DURATION * 0.45) });

${choreoLines}
${
  hasWhisper
    ? isVertical
      ? `\n    if (typeof WHISPER_WORDS !== 'undefined' && Array.isArray(WHISPER_WORDS)) {\n      CME.ui.viralCaptions(tl, '#cme-captions', WHISPER_WORDS, { chunkSize: 3 });\n    }`
      : `\n    if (typeof WHISPER_WORDS !== 'undefined' && Array.isArray(WHISPER_WORDS)) {\n      CME.syncWhisperTimeline(tl, '#cme-captions', WHISPER_WORDS);\n    }`
    : ''
}

    window.OPENER = {
      W,
      H,
      DURATION,
      FPS,
      BPM: ${normalized.bpm},
      MOOD: ${scriptJson(normalized.mood)},
      RATIO: ratio,
      BEATS,
      STRUCTURAL_FINGERPRINT,
      AUDIO_URL: ${hasAudio ? "'./audio.wav'" : 'null'},
      tl,
      ready: true,
      clipsReady: () => Promise.resolve(true),
      seek(t) {
        tl.pause();
        tl.time(Math.max(0, Math.min(DURATION, t)));
        camera.applyCam();
      },
      async seekFrame(t) {
        this.seek(t);
        await new Promise((r) => requestAnimationFrame(r));
      },
      play() {
        tl.play(0);
      }
    };
    window.OPENER.seek(0);
    CME.mountStudioHUD(window.OPENER, { beats: BEATS });
  </script>
</body>
</html>
`;
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h') || args.length < 1) {
    console.log(
      `Cinematic Motion Engine v${CME_VERSION} — Declarative Storyboard Compiler\n` +
        'Usage: node scripts/compile-storyboard.mjs <storyboard.json> [--out=index.html] [--validate] [--audit]'
    );
    process.exit(args.includes('--help') || args.includes('-h') ? 0 : 1);
  }

  const sbPath = path.resolve(args.find((a) => !a.startsWith('--')));
  if (!fs.existsSync(sbPath)) {
    console.error(`[CME v${CME_VERSION} COMPILE] Storyboard not found: ${sbPath}`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(sbPath, 'utf8').replace(/^\uFEFF/, ''));
  const { valid, errors } = validateStoryboard(raw);
  if (!valid) {
    console.error(`[CME v${CME_VERSION} VALIDATE FAILED]`);
    errors.forEach((e) => console.error(`  ✗ ${e}`));
    process.exit(2);
  }
  console.log(`[CME v${CME_VERSION} VALIDATE] Storyboard schema valid (${raw.beats.length} beats).`);

  if (args.includes('--validate')) {
    process.exit(0);
  }

  const outArg = args.find((a) => a.startsWith('--out='));
  const projDir = path.dirname(sbPath);
  const outHtml = path.resolve(outArg ? outArg.slice(6) : path.join(projDir, 'index.html'));
  const outDir = path.dirname(outHtml);
  fs.mkdirSync(outDir, { recursive: true });

  const coreSrc = path.join(ROOT_DIR, 'assets', 'cme-core.js');
  const coreDst = path.join(outDir, 'cme-core.js');
  if (fs.existsSync(coreSrc)) {
    fs.copyFileSync(coreSrc, coreDst);
  }

  const html = compileStoryboardToHtml(raw, {
    hasAudioFrames: fs.existsSync(path.join(outDir, 'audio-frames.js')),
    hasWhisper: fs.existsSync(path.join(outDir, 'whisper-words.js')),
    hasAudio: fs.existsSync(path.join(outDir, 'audio.wav')),
    offlineVendor: fs.existsSync(path.join(outDir, 'vendor', 'gsap.min.js'))
  });

  const backupPath = writeCompiledHtml(outHtml, html);
  if (backupPath) console.warn(`[CME v${CME_VERSION} COMPILE] Existing hand-authored page saved to ${backupPath}`);
  console.log(`[CME v${CME_VERSION} COMPILE] Built ${outHtml}`);

  if (Array.isArray(raw.foleyEvents) && raw.foleyEvents.length > 0) {
    const foleyPath = path.join(outDir, 'foley-events.json');
    fs.writeFileSync(foleyPath, JSON.stringify({ version: CME_VERSION, events: raw.foleyEvents }, null, 2), 'utf8');
    console.log(`[CME v${CME_VERSION} COMPILE] Exported ${raw.foleyEvents.length} foley event(s) -> ${foleyPath}`);
  }

  if (args.includes('--audit')) {
    const audit = auditSourceFile(outHtml);
    console.log(`[CME v${CME_VERSION} AUDIT] ${audit.file} -> ${audit.status}`);
    if (audit.violations.length > 0) {
      audit.violations.forEach((v) => console.error(`  ✗ ${v}`));
      process.exit(2);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
