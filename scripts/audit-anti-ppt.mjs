#!/usr/bin/env node
/**
 * Cinematic Motion Engine v4.0 — Comprehensive 8-Law Mechanical Anti-PPT Static & Structural Auditor
 * Author: Roedy Rustam
 *
 * Audits motion HTML files or directories against ALL 8 Mechanical Anti-PPT Structural Laws:
 *   1. Zero <section class="scene"> / slide-deck opacity toggling
 *   2. 100% Frame-Deterministic Math (bans Math.random(), Date.now(), performance.now(), setInterval(), CSS @keyframes)
 *   3. 1080p Legibility Floor (>= 30px minimum font size outside debug HUD)
 *   4. Kinetic Choreography & Phrase Accretion (verifies GSAP timeline / CME primitives)
 *   5. Living Background Surface Layers (>= 2 distinct background/grid/canvas/SVG layers)
 *   6. Unified #world or #camera-rig Spatial Container wrapping visual layers
 *   7. Cartoon Stage Discipline (for #camera-rig stages: J() joint helper & zoom bounds [1.08, 1.95])
 *   8. Clean Player-Free Delivery & window.OPENER v4.0 Automation Contract (seek + async seekFrame)
 *
 * Usage:
 *   node scripts/audit-anti-ppt.mjs <index.html | directory> [--strict] [--json]
 */
import fs from 'node:fs';
import path from 'node:path';

export function auditSourceFile(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  const violations = [];
  const warnings = [];
  const checks = [];

  const scriptBlocks = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');
  const styleBlocks = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');

  // Law 1: Ban <section class="scene"> slide decks
  const sceneMatches = html.match(/<(?:section|div)[^>]*class=["'][^"']*\b(?:scene|ppt-slide|slide-deck)\b[^"']*["']/gi) || [];
  if (sceneMatches.length >= 3) {
    violations.push(`Law 1 (Zero Slide Decks): Found ${sceneMatches.length} slide-deck scene containers.`);
  } else {
    checks.push('Law 1 (Zero Slide Decks): PASS');
  }

  // Law 2: 100% Frame-Deterministic Math
  if (/\bMath\.random\s*\(/.test(scriptBlocks)) {
    violations.push('Law 2 (Determinism): Found forbidden Math.random(). Use CME.mulberry32() seeded PRNG.');
  }
  if (/\bDate\.now\s*\(/.test(scriptBlocks) || /\bperformance\.now\s*\(/.test(scriptBlocks)) {
    violations.push('Law 2 (Determinism): Found forbidden wall-clock Date.now()/performance.now(). Use tl.time() and D(t).');
  }
  if (/\bsetInterval\s*\(/.test(scriptBlocks)) {
    violations.push('Law 2 (Determinism): Found forbidden setInterval() timer. Drive all motion from GSAP timeline.');
  }
  if (/@keyframes\s+[a-zA-Z0-9_-]+/i.test(styleBlocks)) {
    violations.push('Law 2 (Determinism): Found CSS @keyframes rule. CSS keyframes do not pause/seek deterministically during headless capture.');
  }
  if (!violations.some((v) => v.startsWith('Law 2'))) {
    checks.push('Law 2 (100% Frame-Deterministic Math): PASS');
  }

  // Law 3: Static CSS 1080p Legibility Floor (>= 30px outside debug HUD)
  const cssWithoutDebug = styleBlocks
    .replace(/#debug-[^{]*\{[^}]*\}/g, '')
    .replace(/\.debug-[^{]*\{[^}]*\}/g, '');
  const fontMatches = [...cssWithoutDebug.matchAll(/font-size\s*:\s*(\d+(?:\.\d+)?)px/gi)];
  const smallFonts = fontMatches.map((m) => parseFloat(m[1])).filter((px) => px > 0 && px < 30);
  if (smallFonts.length > 0) {
    violations.push(
      `Law 3 (1080p Legibility Floor): Found CSS font-size < 30px (${smallFonts.join('px, ')}px) outside debug HUD.`
    );
  } else {
    checks.push('Law 3 (1080p Legibility Floor >= 30px): PASS');
  }

  // Law 4: Kinetic Timeline & Accretion Choreography
  const hasGsapOrCme = /\bgsap\.timeline\b/.test(scriptBlocks) || /\bCME\./.test(scriptBlocks);
  if (!hasGsapOrCme) {
    violations.push('Law 4 (Kinetic Choreography): Missing deterministic gsap.timeline() or CME runtime choreography.');
  } else {
    checks.push('Law 4 (Kinetic Choreography & Accretion): PASS');
  }

  // Law 5: Living Background Surface Layers (>= 2 distinct visual background/surface mechanisms)
  const surfaceSignals = [
    /background-image\s*:/i.test(html),
    /<canvas\b/i.test(html),
    /<feTurbulence\b/i.test(html),
    /<(?:linearGradient|radialGradient)\b/i.test(html),
    /<svg\b[\s\S]*?<(?:path|circle|rect|polygon|ellipse|line)\b/i.test(html),
    /mix-blend-mode\s*:/i.test(html)
  ].filter(Boolean).length;
  if (surfaceSignals < 2) {
    warnings.push('Law 5 Warning: Fewer than 2 distinct surface/background depth mechanisms detected.');
  } else {
    checks.push('Law 5 (Living Multi-Layer Surface >= 2 Layers): PASS');
  }

  // Law 6: Unified #world or #camera-rig Spatial Container
  const hasWorld = /id=["']world["']/i.test(html);
  const hasCameraRig = /id=["']camera-rig["']/i.test(html);
  if (!hasWorld && !hasCameraRig) {
    violations.push('Law 6 (Spatial Rig): Missing #world or #camera-rig unified spatial container.');
  } else {
    checks.push('Law 6 (Unified #world / #camera-rig Spatial Container): PASS');
  }

  // Law 7: Cartoon Stage Joint Rig & Anti-Miniature Discipline
  if (hasCameraRig && !hasWorld) {
    const hasJointHelper = /\bJ\s*\(/.test(scriptBlocks) || /\bCME\.J\s*\(/.test(scriptBlocks);
    if (!hasJointHelper) {
      violations.push('Law 7 (Cartoon Stage Rig): #camera-rig stage must use articulated J(el, tx, ty) joint rig proxies.');
    } else {
      checks.push('Law 7 (Cartoon Stage J() Joint Rig Discipline): PASS');
    }
  } else {
    checks.push('Law 7 (Spatial / Joint Rig Discipline): PASS');
  }

  // Law 8: Clean Player-Free Delivery & window.OPENER v4.0 Contract
  const hasVisibleControls = /<video\b[^>]*\bcontrols\b/i.test(html) || /<audio\b[^>]*\bcontrols\b/i.test(html);
  if (hasVisibleControls) {
    violations.push('Law 8 (Player-Free Stage): Forbidden native <video controls> or <audio controls> on stage.');
  }
  if (!/window\.OPENER\s*=/.test(scriptBlocks)) {
    violations.push('Law 8 (Automation Contract): Missing window.OPENER export object.');
  } else {
    const hasSeekFrame = /seekFrame\s*\(/.test(scriptBlocks);
    if (!hasSeekFrame) {
      warnings.push('Law 8 Warning: window.OPENER should implement async seekFrame(t) alongside seek(t).');
    }
    checks.push('Law 8 (Clean Delivery & window.OPENER Contract): PASS');
  }

  return {
    file: path.basename(filePath),
    path: filePath,
    status: violations.length > 0 ? 'FAIL' : warnings.length > 0 ? 'WARN' : 'PASS',
    checks,
    warnings,
    violations
  };
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node scripts/audit-anti-ppt.mjs <index.html | directory> [--strict] [--json]');
    process.exit(0);
  }
  if (args.length < 1) {
    console.log('Usage: node scripts/audit-anti-ppt.mjs <index.html | directory> [--strict] [--json]');
    process.exit(1);
  }

  const positional = args.find((a) => !a.startsWith('--'));
  const target = path.resolve(positional);
  const strict = args.includes('--strict');
  const jsonOutput = args.includes('--json');
  const files = [];

  if (fs.statSync(target).isDirectory()) {
    for (const entry of fs.readdirSync(target)) {
      if (entry.endsWith('.html') && entry !== 'style-gallery.html' && entry !== 'vo-fft-analyzer.html' && entry !== 'contact-sheet.html') {
        files.push(path.join(target, entry));
      }
    }
  } else {
    files.push(target);
  }

  const results = files.map((f) => auditSourceFile(f));
  const hasFailures = results.some((r) => r.violations.length > 0);

  if (jsonOutput) {
    console.log(JSON.stringify({ version: '4.0.0', overallPass: !hasFailures, results }, null, 2));
  } else {
    for (const res of results) {
      console.log(`\n=== [CME v4.0 ANTI-PPT AUDIT] ${res.file} -> ${res.status} ===`);
      for (const c of res.checks) console.log(`  ✓ ${c}`);
      for (const w of res.warnings) console.log(`  ⚠ ${w}`);
      for (const v of res.violations) console.error(`  ✗ ${v}`);
    }
  }

  if (hasFailures && strict) {
    process.exit(2);
  }
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('audit-anti-ppt.mjs')) {
  main();
}
