#!/usr/bin/env node
/**
 * Cinematic Motion Engine v4.0 — Autonomous One-Command Broadcast Project Scaffolder
 * Author: Roedy Rustam
 *
 * Scaffolds a complete broadcast motion graphics project directory from one of the 6 official starters,
 * copies `cme-core.js`, writes `storyboard.json` (with 5-part Structural Fingerprint),
 * synthesizes a deterministic WAV soundtrack + 60fps `AUDIO_FRAMES`, generates & auto-mixes procedural foley SFX,
 * compiles Whisper word/viseme arrays, wires theme & aspect ratio into `index.html`,
 * and runs the 8-Law Anti-PPT mechanical linter automatically.
 *
 * Usage:
 *   node scripts/scaffold-video.mjs <target-dir> [options]
 *
 * Options:
 *   --mode=<opener|explainer|panggung|kolase|katalog|sketsa> (default: opener)
 *   --style=<swiss-grid|kartun-kolase|jurnalisme-visual|katalog-putih|sketsa-vintage|kartun-panggung|bauhaus-geo|brutalist-telemetry|editorial-film|isometric-blueprint|spatial-optics|data-sculpture>
 *   --ratio=<16x9|9x16|1x1|4x5> (default: 16x9)
 *   --title="<Project Title>"
 *   --duration=<seconds>
 *   --bpm=<number>       (default: 125)
 *   --mood=<warm|cyber|editorial|corporate> (default: warm)
 *   --foley              (generate timeline foley stem and mix into audio.wav)
 *   --whisper[=file]     (compile Whisper JSON/SRT/VTT or demo word karaoke array)
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const MODE_TO_STARTER = {
  opener: { file: 'starter-opener.html', defaultStyle: 'swiss-grid', defaultDur: 9.0, concept: 'The Giant Desk' },
  shorts: { file: 'starter-shorts-viral.html', defaultStyle: 'brutalist-telemetry', defaultDur: 9.0, concept: 'Viral 9:16 Kinetic Hook' },
  explainer: { file: 'starter-explainer.html', defaultStyle: 'jurnalisme-visual', defaultDur: 9.0, concept: 'Aksi Kontinu Accretion' },
  panggung: { file: 'starter-explainer-panggung.html', defaultStyle: 'kartun-panggung', defaultDur: 8.0, concept: 'Theatrical Living 2.5D Stage' },
  kolase: { file: 'starter-explainer-kolase.html', defaultStyle: 'kartun-kolase', defaultDur: 7.5, concept: 'The Detective Evidence Board' },
  katalog: { file: 'starter-explainer-katalog.html', defaultStyle: 'katalog-putih', defaultDur: 8.0, concept: 'Surgical Exploded Dissection' },
  sketsa: { file: 'starter-explainer-sketsa.html', defaultStyle: 'sketsa-vintage', defaultDur: 8.0, concept: 'Cyanotype Patent Schematic' }
};

function parseArgs(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(
      'Usage: node scripts/scaffold-video.mjs <target-dir> [--mode=opener|explainer|panggung|kolase|katalog|sketsa] [--style=swiss-grid] [--ratio=16x9|9x16|1x1|4x5] [--title="..."] [--duration=9] [--bpm=125] [--mood=warm] [--foley] [--whisper[=path.srt]]'
    );
    process.exit(0);
  }

  const opts = {
    targetDir: null,
    mode: 'opener',
    style: null,
    ratio: '16x9',
    title: 'Cinematic Motion Engine v6.0 Production',
    duration: null,
    bpm: 125,
    mood: 'warm',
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

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.targetDir) {
    console.log(
      'Usage: node scripts/scaffold-video.mjs <target-dir> [--mode=opener|explainer|panggung|kolase|katalog|sketsa] [--style=swiss-grid] [--ratio=16x9|9x16|1x1|4x5] [--duration=9] [--bpm=125] [--mood=warm] [--foley] [--whisper]'
    );
    process.exit(1);
  }

  const outDir = path.resolve(opts.targetDir);
  fs.mkdirSync(outDir, { recursive: true });

  const preset = MODE_TO_STARTER[opts.mode] || MODE_TO_STARTER.opener;
  const activeStyle = opts.style || preset.defaultStyle;
  let activeDuration = opts.duration || preset.defaultDur;
  const starterPath = path.join(ROOT_DIR, 'assets', preset.file);
  const coreJsPath = path.join(ROOT_DIR, 'assets', 'cme-core.js');

  // 1. Copy cme-core.js runtime SDK
  fs.copyFileSync(coreJsPath, path.join(outDir, 'cme-core.js'));

  // 1B. Optional Natural Voiceover (TTS) + Broadcast Mastering + PARA/SEG extraction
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

  // 2. Write declarative storyboard.json with 5-Part Structural Fingerprint
  const storyboard = {
    engine: 'cinematic-motion-engine',
    version: '6.0.0',
    title: opts.title,
    mode: opts.mode,
    style: activeStyle,
    ratio: opts.ratio,
    duration: activeDuration,
    bpm: opts.bpm,
    mood: opts.mood,
    hasVo,
    voPreset: hasVo ? opts.voPreset : null,
    structuralFingerprint: `${preset.concept} · 3 Beats · [Hero Claim -> Metric Landmark -> Architecture Proof] · Masked entrance + camera drift · Whip-pan return to origin`,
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

  // 3. Generate deterministic music soundtrack + 60fps AUDIO_FRAMES
  const needsMix = opts.foley || hasVo;
  const musicWavPath = path.join(outDir, needsMix ? 'music-bed.wav' : 'audio.wav');
  const finalWavPath = path.join(outDir, 'audio.wav');
  const framesJsonPath = path.join(outDir, 'audio-frames.json');
  const framesJsPath = path.join(outDir, 'audio-frames.js');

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

  // 4. Optional Foley timeline synthesis + auto-ducking VO/music/foley stem mix into audio.wav
  if (needsMix) {
    const mixStems = [musicWavPath];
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
      `--mix=${mixStems.join(',')}`,
      `--out=${finalWavPath}`
    ];
    if (hasVo) {
      mixArgs.push(`--vo=${voWavPath}`, '--duckDb=-12');
    }
    spawnSync(process.execPath, mixArgs, { stdio: 'inherit' });
  }

  // 5. Optional Whisper compilation (skip if already generated by --vo)
  if (opts.whisper && !hasVo) {
    const whisperArgs = [path.join(ROOT_DIR, 'scripts', 'sync-whisper.mjs'), `--out=${whisperJsPath}`];
    if (opts.whisperInput) whisperArgs.splice(1, 0, path.resolve(opts.whisperInput));
    else whisperArgs.push('--demo');
    spawnSync(process.execPath, whisperArgs, { stdio: 'inherit' });
  }

  // 6. Customize starter HTML (title, scripts, default ratio, default theme, custom duration)
  let html = fs.readFileSync(starterPath, 'utf8');
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${opts.title}</title>`);

  // Replace relative ../assets/cme-core.js or ./cme-core.js cleanly and inject audio-frames + whisper
  html = html.replace(/<script\s+src=["'][^"']*cme-core\.js["']><\/script>\s*/gi, '');
  let injectedScripts = `  <script src="./audio-frames.js"></script>\n  <script src="./cme-core.js"></script>`;
  if (opts.whisper || hasVo) {
    injectedScripts += `\n  <script src="./whisper-words.js"></script>`;
  }
  html = html.replace('</head>', `${injectedScripts}\n</head>`);

  // Wire defaultRatio, defaultTheme, and DURATION in starter script
  html = html.replace(/defaultRatio:\s*['"][^'"]+['"]/g, `defaultRatio: '${opts.ratio}'`);
  html = html.replace(/defaultTheme:\s*(?:['"][^'"]*['"]|null)/g, `defaultTheme: '${activeStyle}'`);
  if (opts.duration || hasVo) {
    html = html.replace(/const\s+DURATION\s*=\s*[\d.]+/g, `const DURATION = ${activeDuration.toFixed(1)}`);
  }

  const indexHtmlPath = path.join(outDir, 'index.html');
  fs.writeFileSync(indexHtmlPath, html, 'utf8');

  // 7. Run 8-Law Anti-PPT static audit on scaffolded project
  spawnSync(process.execPath, [path.join(ROOT_DIR, 'scripts', 'audit-anti-ppt.mjs'), indexHtmlPath, '--strict'], {
    stdio: 'inherit'
  });

  console.log(`\n[CME v6.0 SCAFFOLD COMPLETE] Broadcast project ready at: ${outDir}`);
  console.log(`  Mode: ${opts.mode} | Style: ${activeStyle} | Ratio: ${opts.ratio} | Duration: ${activeDuration}s${hasVo ? ` | VO: ${opts.voPreset}` : ''}`);
  console.log(`  1. Studio Preview : Open "${indexHtmlPath}?studio=1" in Chrome`);
  console.log(`  2. Contact Sheet  : node "${path.join(ROOT_DIR, 'scripts', 'snap-contact-sheet.mjs')}" "${indexHtmlPath}" "${path.join(outDir, 'snaps')}" --ratio=${opts.ratio} --strict`);
  console.log(`  3. 60fps Export   : node "${path.join(ROOT_DIR, 'scripts', 'export-video.mjs')}" "${indexHtmlPath}" "${path.join(outDir, 'output.mp4')}" --audio="${finalWavPath}" --ratio=${opts.ratio} --gpu=auto`);
}

main();
