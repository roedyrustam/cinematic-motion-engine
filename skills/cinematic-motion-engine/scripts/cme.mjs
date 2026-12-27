#!/usr/bin/env node
/**
 * Cinematic Motion Engine v8.0 — Unified Broadcast Motion Studio CLI (`cme.mjs`)
 * Author: Roedy Rustam
 *
 * Single-entry studio command dispatcher for AI Agents & Motion Engineers:
 *   doctor, init, compile, studio, mcp, audit, snap, export, batch, export-ae,
 *   audio, foley, vo, whisper, analyze, gallery, vendor, sync
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findLocalChrome } from './lib/browser.mjs';
import { CME_VERSION } from './lib/meta.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SUBCOMMANDS = {
  init: 'scaffold-video.mjs',
  scaffold: 'scaffold-video.mjs',
  compile: 'compile-storyboard.mjs',
  studio: 'studio-server.mjs',
  mcp: 'cme-mcp.mjs',
  audit: 'audit-anti-ppt.mjs',
  snap: 'snap-contact-sheet.mjs',
  export: 'export-video.mjs',
  batch: 'batch-export.mjs',
  'export-ae': 'export-ae.mjs',
  audio: 'generate-audio.mjs',
  foley: 'generate-foley.mjs',
  mix: 'generate-foley.mjs',
  vo: 'generate-vo.mjs',
  whisper: 'sync-whisper.mjs',
  analyze: 'analyze-audio.mjs',
  gallery: 'generate-gallery.mjs',
  vendor: 'vendor-sync.mjs',
  sync: 'sync-plugin.mjs'
};

function runDoctor() {
  console.log(`=== CINEMATIC MOTION ENGINE v${CME_VERSION} — ENVIRONMENT & STUDIO DOCTOR ===\n`);

  console.log(`  ✓ Node.js Runtime       : ${process.version} (${os.platform()} ${os.arch()}, ${os.cpus().length} CPU threads)`);

  const browserPath = findLocalChrome();
  if (browserPath) {
    console.log(`  ✓ Headless Browser      : ${browserPath}`);
  } else {
    console.log('  ⚠ Headless Browser      : Not found in standard paths (set CHROME_PATH)');
  }

  const ff = spawnSync('ffmpeg', ['-encoders'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  if (ff.status === 0 && ff.stdout) {
    const hw = ['h264_nvenc', 'hevc_nvenc', 'h264_videotoolbox', 'h264_qsv', 'h264_amf', 'prores_ks', 'libvpx-vp9'].filter(
      (enc) => ff.stdout.includes(enc)
    );
    console.log(`  ✓ FFmpeg Pipeline       : Available (Codecs: ${hw.join(', ') || 'libx264'})`);
  } else {
    console.log('  ⚠ FFmpeg Pipeline       : Not found in PATH (required for final MP4/MOV/WebM encoding & VO mastering)');
  }

  const ttsReady = [];
  if (process.env.ELEVENLABS_API_KEY) ttsReady.push('ElevenLabs (API)');
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) ttsReady.push('Gemini 2.5 TTS (API)');
  if (process.env.OPENAI_API_KEY) ttsReady.push('OpenAI gpt-4o-mini-tts (API)');
  const pyEdgeCheck = spawnSync('python', ['-m', 'edge_tts', '--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  if (pyEdgeCheck.status === 0) {
    ttsReady.push(`Edge Neural TTS (${pyEdgeCheck.stdout.trim() || 'Python'} + WordBoundary)`);
  } else {
    const edgeCheck = spawnSync('edge-tts', ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    if (edgeCheck.status === 0) ttsReady.push(`edge-tts (${edgeCheck.stdout.trim() || 'Neural'})`);
  }
  const piperCheck = spawnSync('piper', ['--help'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  if (piperCheck.status === 0) ttsReady.push('Piper (Offline Neural)');
  if (ttsReady.length > 0) {
    console.log(`  ✓ Natural Voice TTS     : ${ttsReady.join(', ')}`);
  } else {
    console.log('  ⚠ Natural Voice TTS     : Fallback only (install `pip install edge-tts` or set ELEVENLABS_API_KEY / GEMINI_API_KEY)');
  }

  const py = spawnSync('python', ['-c', 'import PIL; print(PIL.__version__)'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore']
  });
  if (py.status === 0) {
    console.log(`  ✓ Python + Pillow       : Pillow v${py.stdout.trim()} (8-sprite head & viseme generator ready)`);
  } else {
    console.log('  ℹ Python + Pillow       : Optional (install pillow for raster head sprite generation)');
  }

  if (!fs.existsSync(path.join(__dirname, '..', 'skills'))) {
    console.log('\n[DOCTOR COMPLETE] Studio ready.');
    return;
  }

  const syncRes = spawnSync(process.execPath, [path.join(__dirname, 'sync-plugin.mjs'), '--check'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  if (syncRes.status === 0) {
    console.log('  ✓ SHA-256 Skill Parity  : 100% Synchronized');
  } else {
    console.log('  ⚠ SHA-256 Skill Parity  : Drift detected (run `npm run sync`)');
  }

  console.log('\n[DOCTOR COMPLETE] Studio ready.');
}

function printHelp() {
  console.log(`Cinematic Motion Engine v${CME_VERSION} — Declarative Storyboard IR, Studio Server, MCP & Broadcast CLI
Author: Roedy Rustam

Usage:
  node scripts/cme.mjs <command> [arguments]

Commands:
  doctor                        Verify Node, Chrome, FFmpeg GPU encoders, TTS providers, Pillow & parity
  init <dir> [options]          Scaffold project (--mode=..., --style=<theme-name>, --vo="...", --bgm="...", --brand="...", --offline)
  compile <storyboard.json>     Validate & compile declarative Storyboard IR -> index.html (--validate, --audit)
  studio <project-dir>          Launch localhost Live Studio Server with audio sync & SSE live-reload
  mcp                           Start native zero-dependency stdio MCP Server (JSON-RPC 2.0)
  audit <html|dir> [--strict]   Run 8-Law Mechanical Anti-PPT static linter (--json supported)
  snap <html> [outDir]          Capture 12-beat contact sheet + WCAG contrast, scale & blur telemetry
  export <html> <out> [options] Render 60fps MP4/MOV/WebM/GIF (--gpu=auto, --scale=4k, --shutter=180, --burn-srt)
  batch <html> <outDir>         Batch export across 16x9, 9x16, 1x1, 4x5 ratios + batch-manifest.json
  export-ae <storyboard.json>   Generate Adobe After Effects ExtendScript (.jsx) camera & text rig
  audio [options]               Synthesize deterministic WAV (7 moods) + True 3-Band FFT AUDIO_FRAMES
  foley [options]               Synthesize 12 foley SFX or auto-ducking stem mix (--mix=... --bgm=... --vo=...)
  vo "<text|file>" [options]    Natural Voice Studio: ElevenLabs/Gemini/OpenAI/Edge-TTS + 2-pass -16 LUFS + visemes
  whisper <file|--demo>         Compile Whisper JSON/SRT/VTT/TXT into word karaoke + 10-viseme syllables
  analyze <audio.mp3|wav>       Extract speech segments (PARA/SEG) & Radix-2 FFT 3-band energy
  gallery                       Regenerate all 16 style & 7 starter PNG previews in docs/gallery/
  vendor                        Cache local GSAP/Three.js vendor scripts in assets/vendor/ for offline use
  sync [--check] [--global]     Enforce 100% SHA-256, orphan & version parity across skill mirrors
`);
}

const [cmd, ...rest] = process.argv.slice(2);
if (!cmd || cmd === '--help' || cmd === '-h' || cmd === 'help') {
  printHelp();
  process.exit(0);
}

if (cmd === 'doctor') {
  runDoctor();
  process.exit(0);
}

const scriptFile = SUBCOMMANDS[cmd.toLowerCase()];
if (!scriptFile) {
  console.error(`[CME v${CME_VERSION}] Unknown command: "${cmd}". Run "node scripts/cme.mjs --help" for usage.`);
  process.exit(1);
}

const res = spawnSync(process.execPath, [path.join(__dirname, scriptFile), ...rest], { stdio: 'inherit' });
process.exit(res.status ?? 1);
