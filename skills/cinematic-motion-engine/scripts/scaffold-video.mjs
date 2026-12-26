#!/usr/bin/env node
/**
 * Cinematic Motion Engine — Autonomous One-Command Broadcast Project Scaffolder
 * Author: Roedy Rustam
 *
 * Scaffolds a complete broadcast motion graphics project directory from one of the 7 official starters,
 * copies `cme-core.js`, writes declarative v7 `storyboard.json` (with 5-part Structural Fingerprint & beats[]),
 * synthesizes or mixes BGM + deterministic audio + procedural foley + Natural Voiceover (-16 LUFS),
 * compiles Whisper word/viseme arrays, wires theme, aspect ratio, brand kit & offline vendor cache into `index.html`,
 * and runs the 8-Law Anti-PPT mechanical linter automatically.
 *
 * Usage:
 *   node scripts/scaffold-video.mjs <target-dir> [options]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { CME_VERSION, ROOT_DIR } from './lib/meta.mjs';

const MODE_TO_STARTER = {
  opener: { file: 'starter-opener.html', defaultStyle: 'swiss-grid', defaultDur: 9.0, concept: 'The Giant Desk' },
  shorts: { file: 'starter-shorts-viral.html', defaultStyle: 'brutalist-telemetry', defaultDur: 8.0, defaultRatio: '9x16', concept: 'Viral 9:16 Kinetic Hook' },
  explainer: { file: 'starter-explainer.html', defaultStyle: 'jurnalisme-visual', defaultDur: 9.0, concept: 'Aksi Kontinu Accretion' },
  panggung: { file: 'starter-explainer-panggung.html', defaultStyle: 'kartun-panggung', defaultDur: 8.0, concept: 'Theatrical Living 2.5D Stage' },
  kolase: { file: 'starter-explainer-kolase.html', defaultStyle: 'kartun-kolase', defaultDur: 7.5, concept: 'The Detective Evidence Board' },
  katalog: { file: 'starter-explainer-katalog.html', defaultStyle: 'katalog-putih', defaultDur: 8.0, concept: 'Surgical Exploded Dissection' },
  sketsa: { file: 'starter-explainer-sketsa.html', defaultStyle: 'sketsa-vintage', defaultDur: 8.0, concept: 'Cyanotype Patent Schematic' }
};

function parseArgs(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(
      `Cinematic Motion Engine v${CME_VERSION} — Project Scaffolder\n` +
        'Usage: node scripts/scaffold-video.mjs <target-dir> [options]\n\n' +
        'Options:\n' +
        '  --mode=<opener|shorts|explainer|panggung|kolase|katalog|sketsa>\n' +
        '  --style=<16 styles: swiss-grid, bento-saas-pro, liquid-chrome, risograph-zine, anime-cel-cinema, ...>\n' +
        '  --ratio=<16x9|9x16|1x1|4x5>  (default: 16x9)\n' +
        '  --title="<Project Title>"\n' +
        '  --duration=<seconds>\n' +
        '  --bpm=<number>                (default: 125)\n' +
        '  --mood=<warm|cyber|editorial|corporate|story-lofi|cartoon-playful|cinematic-epic>\n' +
        '  --bgm=<audio.mp3|wav>         (use custom BGM track with auto-ducking & loop)\n' +
        '  --brand=<brand.json>          (apply custom brand colors/fonts/logoSvg)\n' +
        '  --offline                     (copy cached local GSAP/Three.js vendor scripts if present)\n' +
        '  --foley                       (generate timeline foley stem & mix)\n' +
        '  --whisper[=file]              (compile Whisper JSON/SRT/VTT or demo word karaoke)\n' +
        '  --vo="<script|file.txt>"      (Natural Voice Studio TTS + -16 LUFS mastering + visemes)\n' +
        '  --vo-preset=<doc-warm|id-narrator|id-female|shorts-punchy|cartoon-cheerful|tech-keynote|cinematic-trailer>\n' +
        '  --vo-provider=<auto|elevenlabs|gemini|openai|edge|piper|sapi|say>\n' +
        '  --voice=<voiceId>'
    );
    process.exit(0);
  }

  const opts = {
    targetDir: null,
    mode: 'opener',
    style: null,
    ratio: null,
    title: `Cinematic Motion Engine v${CME_VERSION} Production`,
    duration: null,
    bpm: 125,
    mood: 'warm',
    bgm: null,
    brand: null,
    offline: false,
    foley: false,
    whisper: false,
    whisperInput: null,
    vo: null,
    voPreset: 'doc-warm',
    voProvider: 'auto',
    voice: null
  };
  for (const arg of argv) {
    if (!arg.startsWith('--') && !opts.targetDir) opts.targetDir = arg;
    else if (arg.startsWith('--out=')) opts.targetDir = arg.slice(6);
    else if (arg.startsWith('--mode=')) opts.mode = arg.slice(7).toLowerCase();
    else if (arg.startsWith('--type=')) opts.mode = arg.slice(7).toLowerCase();
    else if (arg.startsWith('--style=')) opts.style = arg.slice(8).toLowerCase();
    else if (arg.startsWith('--theme=')) opts.style = arg.slice(8).toLowerCase();
    else if (arg.startsWith('--ratio=')) opts.ratio = arg.slice(8).toLowerCase();
    else if (arg.startsWith('--title=')) opts.title = arg.slice(8);
    else if (arg.startsWith('--duration=')) opts.duration = parseFloat(arg.slice(11));
    else if (arg.startsWith('--bpm=')) opts.bpm = parseFloat(arg.slice(6)) || 125;
    else if (arg.startsWith('--mood=')) opts.mood = arg.slice(7).toLowerCase();
    else if (arg.startsWith('--bgm=')) opts.bgm = arg.slice(6);
    else if (arg.startsWith('--brand=')) opts.brand = arg.slice(8);
    else if (arg === '--offline') opts.offline = true;
    else if (arg === '--foley') opts.foley = true;
    else if (arg === '--whisper') opts.whisper = true;
    else if (arg.startsWith('--whisper=')) {
      opts.whisper = true;
      opts.whisperInput = arg.slice(10);
    } else if (arg.startsWith('--vo=')) {
      opts.vo = arg.slice(5);
      opts.whisper = true;
    } else if (arg.startsWith('--vo-preset=')) {
      opts.voPreset = arg.slice(12).toLowerCase();
    } else if (arg.startsWith('--vo-provider=')) {
      opts.voProvider = arg.slice(14).toLowerCase();
    } else if (arg.startsWith('--voice=')) {
      opts.voice = arg.slice(8);
    }
  }
  return opts;
}

function buildDefaultStoryboardBeats(duration, ratio) {
  const isVertical = ratio === '9x16';
  const b2x = isVertical ? 540 : 2920;
  const b2y = isVertical ? 2240 : 520;
  const b3x = isVertical ? 540 : 910;
  const b3y = isVertical ? 3600 : 1780;
  const b1x = isVertical ? 540 : 960;
  const b1y = isVertical ? 820 : 540;

  return [
    {
      id: 'beat-1',
      at: 0.1,
      duration: Number((duration * 0.32).toFixed(2)),
      wx: b1x,
      wy: b1y,
      zoom: 1.06,
      rot: -0.6,
      kicker: '[01 // CORE THESIS]',
      headline: 'ENGINEERED FOR MOTION',
      sub: 'Zero slide-deck fades. 100% deterministic.',
      transition: 'none'
    },
    {
      id: 'beat-2',
      at: Number((duration * 0.34).toFixed(2)),
      duration: Number((duration * 0.34).toFixed(2)),
      wx: b2x,
      wy: b2y,
      zoom: 1.04,
      rot: 0,
      kicker: '[02 // TELEMETRY PROOF]',
      headline: '60 FPS',
      metric: { from: 12, to: 60, decimals: 0, prefix: '', suffix: ' FPS' },
      card: '180° SHUTTER · 4K GPU PIPELINE',
      transition: 'flashCut',
      shake: true
    },
    {
      id: 'beat-3',
      at: Number((duration * 0.68).toFixed(2)),
      duration: Number((duration * 0.3).toFixed(2)),
      wx: b3x,
      wy: b3y,
      zoom: 1.02,
      rot: 0,
      kicker: '[03 // BROADCAST DELIVERY]',
      headline: 'READY TO SHIP',
      sub: 'Audited by 8 Anti-PPT Mechanical Laws.',
      transition: 'chromaticPulse'
    }
  ];
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.targetDir) {
    console.log(
      'Usage: node scripts/scaffold-video.mjs <target-dir> [--mode=opener|shorts|explainer|panggung|kolase|katalog|sketsa] [--style=swiss-grid] [--ratio=16x9|9x16|1x1|4x5] [--title="..."] [--duration=9] [--bpm=125] [--mood=warm] [--bgm=track.mp3] [--brand=brand.json] [--offline] [--foley] [--whisper]'
    );
    process.exit(1);
  }

  if (!Object.hasOwn(MODE_TO_STARTER, opts.mode)) {
    console.error(`[CME v${CME_VERSION} SCAFFOLD] Unknown --mode "${opts.mode}". Allowed: ${Object.keys(MODE_TO_STARTER).join(', ')}`);
    process.exit(1);
  }
  opts.ratio = opts.ratio || MODE_TO_STARTER[opts.mode].defaultRatio || '16x9';
  if (!['16x9', '9x16', '1x1', '4x5'].includes(opts.ratio)) {
    console.error(`[CME v${CME_VERSION} SCAFFOLD] Unknown --ratio "${opts.ratio}". Allowed: 16x9, 9x16, 1x1, 4x5`);
    process.exit(1);
  }
  for (const [flag, file] of [['--bgm', opts.bgm], ['--brand', opts.brand]]) {
    if (file && !fs.existsSync(path.resolve(file))) {
      console.error(`[CME v${CME_VERSION} SCAFFOLD] ${flag} file not found: ${file}`);
      process.exit(1);
    }
  }

  const outDir = path.resolve(opts.targetDir);
  fs.mkdirSync(outDir, { recursive: true });

  const preset = MODE_TO_STARTER[opts.mode];
  const activeStyle = opts.style || preset.defaultStyle;
  let activeDuration = opts.duration || preset.defaultDur;
  const starterPath = path.join(ROOT_DIR, 'assets', preset.file);
  const coreJsPath = path.join(ROOT_DIR, 'assets', 'cme-core.js');

  // 1. Copy cme-core.js runtime SDK
  fs.copyFileSync(coreJsPath, path.join(outDir, 'cme-core.js'));

  // 1B. Optional Brand Kit
  let brandData = null;
  if (opts.brand && fs.existsSync(path.resolve(opts.brand))) {
    const resolvedBrand = path.resolve(opts.brand);
    brandData = JSON.parse(fs.readFileSync(resolvedBrand, 'utf8'));
    fs.copyFileSync(resolvedBrand, path.join(outDir, 'brand.json'));
  }

  // 1C. Optional Natural Voiceover (TTS) + Broadcast Mastering + PARA/SEG extraction
  const voWavPath = path.join(outDir, 'vo.wav');
  const whisperJsPath = path.join(outDir, 'whisper-words.js');
  const voDataJsPath = path.join(outDir, 'vo-data.js');
  const voDataJsonPath = path.join(outDir, 'vo-data.json');
  let hasVo = false;

  if (opts.vo) {
    const voArgs = [
      path.join(ROOT_DIR, 'scripts', 'generate-vo.mjs'),
      opts.vo,
      `--out=${voWavPath}`,
      `--whisper=${whisperJsPath}`,
      `--preset=${opts.voPreset}`,
      `--provider=${opts.voProvider}`
    ];
    if (opts.voice) voArgs.push(`--voice=${opts.voice}`);
    const voRes = spawnSync(process.execPath, voArgs, { stdio: 'inherit' });
    if (voRes.status === 0 && fs.existsSync(voWavPath)) {
      hasVo = true;
      spawnSync(
        process.execPath,
        [path.join(ROOT_DIR, 'scripts', 'analyze-audio.mjs'), voWavPath, `--out=${voDataJsPath}`, `--json=${voDataJsonPath}`],
        { stdio: 'inherit' }
      );
      if (!opts.duration && fs.existsSync(voDataJsonPath)) {
        try {
          const voMeta = JSON.parse(fs.readFileSync(voDataJsonPath, 'utf8'));
          if (voMeta.duration > 0) {
            activeDuration = Number((voMeta.duration + 1.2).toFixed(1));
          }
        } catch {
          // keep default duration
        }
      }
    }
  }

  // 2. Write declarative v7.0 storyboard.json
  const storyboard = {
    engine: 'cinematic-motion-engine',
    version: CME_VERSION,
    title: opts.title,
    mode: opts.mode,
    style: activeStyle,
    ratio: opts.ratio,
    duration: activeDuration,
    fps: 60,
    bpm: opts.bpm,
    mood: opts.mood,
    hasVo,
    voPreset: hasVo ? opts.voPreset : null,
    bgm: opts.bgm ? path.basename(opts.bgm) : null,
    brand: brandData,
    structuralFingerprint: `${preset.concept} · 3 Beats · [Hero Claim -> Metric Landmark -> Architecture Proof] · Masked entrance + camera drift · Whip-pan return to origin`,
    beats: buildDefaultStoryboardBeats(activeDuration, opts.ratio),
    foleyEvents: [
      { at: 0.12, type: 'impact', volume: 0.75 },
      { at: Number((activeDuration * 0.32).toFixed(2)), type: 'whoosh', volume: 0.85 },
      { at: Number((activeDuration * 0.35).toFixed(2)), type: 'impact', volume: 0.8 },
      { at: Number((activeDuration * 0.65).toFixed(2)), type: 'whoosh', volume: 0.85 },
      { at: Number((activeDuration * 0.68).toFixed(2)), type: 'click', volume: 0.7 }
    ]
  };
  const storyboardPath = path.join(outDir, 'storyboard.json');
  fs.writeFileSync(storyboardPath, JSON.stringify(storyboard, null, 2), 'utf8');

  // 3. Audio generation / Custom BGM mixing + 60fps AUDIO_FRAMES
  const hasBgm = Boolean(opts.bgm && fs.existsSync(path.resolve(opts.bgm)));
  const needsMix = opts.foley || hasVo || hasBgm;
  const musicWavPath = path.join(outDir, needsMix ? 'music-bed.wav' : 'audio.wav');
  const finalWavPath = path.join(outDir, 'audio.wav');
  const framesJsonPath = path.join(outDir, 'audio-frames.json');
  const framesJsPath = path.join(outDir, 'audio-frames.js');

  if (!hasBgm) {
    spawnSync(
      process.execPath,
      [
        path.join(ROOT_DIR, 'scripts', 'generate-audio.mjs'),
        `--out=${musicWavPath}`,
        `--frames=${framesJsonPath}`,
        `--js=${framesJsPath}`,
        `--duration=${activeDuration}`,
        `--bpm=${opts.bpm}`,
        `--mood=${opts.mood}`
      ],
      { stdio: 'inherit' }
    );
  }

  if (needsMix) {
    const mixStems = hasBgm ? [] : [musicWavPath];
    if (opts.foley) {
      const foleyEventsPath = path.join(outDir, 'foley-events.json');
      const foleyStemPath = path.join(outDir, 'foley-stem.wav');
      fs.writeFileSync(foleyEventsPath, JSON.stringify(storyboard.foleyEvents, null, 2), 'utf8');

      spawnSync(
        process.execPath,
        [
          path.join(ROOT_DIR, 'scripts', 'generate-foley.mjs'),
          `--timeline=${foleyEventsPath}`,
          `--out=${foleyStemPath}`,
          `--totalDuration=${activeDuration}`
        ],
        { stdio: 'inherit' }
      );
      mixStems.push(foleyStemPath);
    }

    const mixArgs = [
      path.join(ROOT_DIR, 'scripts', 'generate-foley.mjs'),
      `--out=${finalWavPath}`,
      `--totalDuration=${activeDuration}`
    ];
    if (mixStems.length > 0) mixArgs.push(`--mix=${mixStems.join(',')}`);
    if (hasBgm) mixArgs.push(`--bgm=${path.resolve(opts.bgm)}`, '--bgm-fade=1.5');
    if (hasVo) mixArgs.push(`--vo=${voWavPath}`, '--duckDb=-12');
    spawnSync(process.execPath, mixArgs, { stdio: 'inherit' });

    if (hasBgm && fs.existsSync(finalWavPath)) {
      spawnSync(
        process.execPath,
        [path.join(ROOT_DIR, 'scripts', 'analyze-audio.mjs'), finalWavPath, `--out=${framesJsPath}`, `--json=${framesJsonPath}`],
        { stdio: 'inherit' }
      );
    }
  }

  // 4. Optional Whisper compilation
  if (opts.whisper && !hasVo) {
    const whisperArgs = [path.join(ROOT_DIR, 'scripts', 'sync-whisper.mjs'), `--out=${whisperJsPath}`];
    if (opts.whisperInput) whisperArgs.splice(1, 0, path.resolve(opts.whisperInput));
    else whisperArgs.push('--demo');
    spawnSync(process.execPath, whisperArgs, { stdio: 'inherit' });
  }

  // 5. Customize starter HTML
  let html = fs.readFileSync(starterPath, 'utf8');
  const safeTitle = opts.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${safeTitle}</title>`);

  if (opts.offline) {
    const vendorSrcDir = path.join(ROOT_DIR, 'assets', 'vendor');
    const vendorDstDir = path.join(outDir, 'vendor');
    if (!fs.existsSync(path.join(vendorSrcDir, 'gsap.min.js'))) {
      console.warn(`[CME v${CME_VERSION} SCAFFOLD] WARNING: --offline requested but assets/vendor is empty; CDN links are kept. Run "node scripts/cme.mjs vendor" first.`);
    }
    // Web fonts need the network; offline projects fall back to system fonts.
    html = html.replace(/[ \t]*<link\b[^>]*fonts\.(?:googleapis|gstatic)\.com[^>]*>\r?\n?/gi, '');
    if (fs.existsSync(path.join(vendorSrcDir, 'gsap.min.js'))) {
      fs.mkdirSync(vendorDstDir, { recursive: true });
      fs.copyFileSync(path.join(vendorSrcDir, 'gsap.min.js'), path.join(vendorDstDir, 'gsap.min.js'));
      html = html.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/gsap\/[^"']+\/gsap\.min\.js/gi, './vendor/gsap.min.js');
    }
    if (fs.existsSync(path.join(vendorSrcDir, 'three.min.js'))) {
      fs.mkdirSync(vendorDstDir, { recursive: true });
      fs.copyFileSync(path.join(vendorSrcDir, 'three.min.js'), path.join(vendorDstDir, 'three.min.js'));
      html = html.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/[^"']+\/three\.min\.js/gi, './vendor/three.min.js');
    }
  }

  html = html.replace(/<script\s+src=["'][^"']*cme-core\.js["']><\/script>\s*/gi, '');
  let injectedScripts = `  <script src="./audio-frames.js"></script>\n  <script src="./cme-core.js"></script>`;
  if (opts.whisper || hasVo) {
    injectedScripts += `\n  <script src="./whisper-words.js"></script>`;
  }
  html = html.replace('</head>', `${injectedScripts}\n</head>`);

  html = html.replace(/defaultRatio:\s*['"][^'"]+['"]/g, `defaultRatio: '${opts.ratio}'`);
  html = html.replace(/defaultTheme:\s*(?:['"][^'"]*['"]|null)/g, `defaultTheme: '${activeStyle}'`);
  if (opts.duration || hasVo) {
    html = html.replace(/const\s+DURATION\s*=\s*[\d.]+/g, `const DURATION = ${activeDuration.toFixed(1)}`);
  }
  if (brandData) {
    // Apply right after initStage so timelines built afterwards see the brand colors.
    const brandJson = JSON.stringify(brandData).replace(/</g, '\\u003c');
    html = html.replace(/CME\.initStage\([\s\S]*?\);/, (m) => `${m}\n    CME.applyBrandKit(${brandJson});`);
  }

  const indexHtmlPath = path.join(outDir, 'index.html');
  fs.writeFileSync(indexHtmlPath, html, 'utf8');

  // 6. Run 8-Law Anti-PPT static audit
  spawnSync(process.execPath, [path.join(ROOT_DIR, 'scripts', 'audit-anti-ppt.mjs'), indexHtmlPath, '--strict'], {
    stdio: 'inherit'
  });

  console.log(`\n[CME v${CME_VERSION} SCAFFOLD COMPLETE] Broadcast project ready at: ${outDir}`);
  console.log(`  Mode: ${opts.mode} | Style: ${activeStyle} | Ratio: ${opts.ratio} | Duration: ${activeDuration}s${hasVo ? ` | VO: ${opts.voPreset}` : ''}`);
  console.log(`  1. Studio Server  : node scripts/cme.mjs studio "${outDir}"`);
  console.log(`  2. Contact Sheet  : node scripts/cme.mjs snap "${indexHtmlPath}" "${path.join(outDir, 'snaps')}" --ratio=${opts.ratio} --strict`);
  console.log(`  3. 60fps Export   : node scripts/cme.mjs export "${indexHtmlPath}" "${path.join(outDir, 'output.mp4')}" --audio="${finalWavPath}" --ratio=${opts.ratio} --gpu=auto`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
