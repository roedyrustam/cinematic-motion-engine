#!/usr/bin/env node
/**
 * Cinematic Motion Engine v4.0 — Unified Broadcast Motion Studio CLI (`cme.mjs`)
 * Author: Roedy Rustam
 *
 * Single-entry studio command dispatcher for AI Agents & Motion Engineers:
 *   node scripts/cme.mjs doctor                   # Check Node, Chrome/Edge, FFmpeg, GPU encoders, Python/Pillow, SHA-256 sync
 *   node scripts/cme.mjs init <dir> [options]     # Scaffold broadcast project (opener, explainer, panggung, kolase, katalog, sketsa)
 *   node scripts/cme.mjs audit <target> [--strict]# Run 8-Law Mechanical Anti-PPT static auditor
 *   node scripts/cme.mjs snap <htmlFile> [outDir] # Capture 12-beat keyframes + WCAG contrast & blur telemetry contact sheet
 *   node scripts/cme.mjs export <html> <out.mp4>  # Render 60fps broadcast video (NVENC/VideoToolbox/QSV/AMF/ProRes/WebM/GIF)
 *   node scripts/cme.mjs audio [options]          # Generate deterministic soundtrack WAV + 60fps AUDIO_FRAMES
 *   node scripts/cme.mjs foley [options]          # Synthesize foley SFX or auto-ducking multi-stem audio mix
 *   node scripts/cme.mjs whisper <file> [options] # Compile Whisper JSON/SRT/VTT/TXT into word karaoke + 10-viseme syllables
 *   node scripts/cme.mjs analyze <audio> [options]# Extract VO silence (PARA/SEG) & 60fps multi-band FFT energy
 *   node scripts/cme.mjs sync [--check] [--global]# Verify or enforce 100% SHA-256 plugin parity
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SUBCOMMANDS = {
  init: 'scaffold-video.mjs',
  scaffold: 'scaffold-video.mjs',
  audit: 'audit-anti-ppt.mjs',
  snap: 'snap-contact-sheet.mjs',
  export: 'export-video.mjs',
  audio: 'generate-audio.mjs',
  foley: 'generate-foley.mjs',
  mix: 'generate-foley.mjs',
  vo: 'generate-vo.mjs',
  whisper: 'sync-whisper.mjs',
  analyze: 'analyze-audio.mjs',
  gallery: 'generate-gallery.mjs',
  sync: 'sync-plugin.mjs'
};

function findBrowserPath() {
  const candidates = [
    process.env.CHROME_PATH,
    path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe'),
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function runDoctor() {
  console.log('=== CINEMATIC MOTION ENGINE v6.0 — ENVIRONMENT & STUDIO DOCTOR ===\n');

  // 1. Node.js
  console.log(`  ✓ Node.js Runtime       : ${process.version} (${os.platform()} ${os.arch()}, ${os.cpus().length} CPU threads)`);

  // 2. Headless Browser
  const browserPath = findBrowserPath();
  if (browserPath) {
    console.log(`  ✓ Headless Browser      : ${browserPath}`);
  } else {
    console.log('  ⚠ Headless Browser      : Not found in standard paths (set CHROME_PATH)');
  }

  // 3. FFmpeg & Hardware GPU Encoders
  const ff = spawnSync('ffmpeg', ['-encoders'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  if (ff.status === 0 && ff.stdout) {
    const hw = ['h264_nvenc', 'hevc_nvenc', 'h264_videotoolbox', 'h264_qsv', 'h264_amf', 'prores_ks', 'libvpx-vp9'].filter(
      (enc) => ff.stdout.includes(enc)
    );
    console.log(`  ✓ FFmpeg Pipeline       : Available (Codecs: ${hw.join(', ') || 'libx264'})`);
  } else {
    console.log('  ⚠ FFmpeg Pipeline       : Not found in PATH (required for final MP4/MOV/WebM encoding & VO mastering)');
  }

  // 4. Natural Voice Studio (TTS Providers)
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

  // 5. Python & Pillow (for kepala-ekspresi.py)
  const py = spawnSync('python', ['-c', 'import PIL; print(PIL.__version__)'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore']
  });
  if (py.status === 0) {
    console.log(`  ✓ Python + Pillow       : Pillow v${py.stdout.trim()} (8-sprite head & viseme generator ready)`);
  } else {
    console.log('  ℹ Python + Pillow       : Optional (install pillow for raster head sprite generation)');
  }

  // 6. Plugin SHA-256 Parity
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
  console.log(`Cinematic Motion Engine v6.0 — Natural Voice Studio & 16-Style Broadcast Motion CLI
Author: Roedy Rustam

Usage:
  node scripts/cme.mjs <command> [arguments]

Commands:
  doctor                        Verify Node, Chrome, FFmpeg GPU encoders, TTS providers, Pillow & skill parity
  init <dir> [options]          Scaffold a motion project (--mode=..., --style=01..16, --vo="script.txt", --foley)
  audit <html|dir> [--strict]   Run 8-Law Mechanical Anti-PPT static linter (--json supported)
  snap <html> [outDir]          Capture 12-beat contact sheet + WCAG contrast, overlap & blur telemetry
  export <html> <out> [options] Render 60fps MP4/MOV/WebM/GIF (--gpu=auto, --scale=4k, --shutter=180, --ratio=9x16)
  audio [options]               Synthesize deterministic WAV (7 moods) + True 3-Band FFT AUDIO_FRAMES
  foley [options]               Synthesize 12 foley SFX or auto-ducking stem mix (--mix=... --vo=...)
  vo "<text|file>" [options]    Natural Voice Studio: ElevenLabs/Gemini/OpenAI/Edge-TTS + -16 LUFS mastering + visemes
  whisper <file|--demo>         Compile Whisper JSON/SRT/VTT/TXT into word karaoke + 10-viseme syllables
  analyze <audio.mp3|wav>       Extract speech segments (PARA/SEG) & 60fps multi-band FFT energy
  gallery                       Regenerate all 16 style & 7 starter PNG previews in docs/gallery/
  sync [--check] [--global]     Synchronize root assets/scripts/references into skill mirrors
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
  console.error(`[CME v4.0] Unknown command: "${cmd}". Run "node scripts/cme.mjs --help" for usage.`);
  process.exit(1);
}

const res = spawnSync(process.execPath, [path.join(__dirname, scriptFile), ...rest], { stdio: 'inherit' });
process.exit(res.status ?? 0);
