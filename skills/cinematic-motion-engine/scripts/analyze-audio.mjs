#!/usr/bin/env node
/**
 * Cinematic Motion Engine — Headless CLI Voiceover Silence (SEG/PARA) & Radix-2 FFT Compiler
 * Author: Roedy Rustam
 *
 * Replaces manual browser uploads in vo-fft-analyzer.html for autonomous AI agent workflows.
 * Decodes .wav natively via lib/wav.mjs or uses FFmpeg for .mp3/.m4a/.ogg/.flac,
 * and computes true Cooley-Tukey Radix-2 FFT 3-band energy (Bass, Mid, High, Onset).
 *
 * Usage:
 *   node scripts/analyze-audio.mjs <input-audio.mp3|wav> [--out=vo-data.js] [--json=vo-data.json] [--fps=60] [--db=-38] [--min-silence=180]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { readWavMono, computeRadix2FftBands } from './lib/wav.mjs';
import { CME_VERSION } from './lib/meta.mjs';

function parseArgs(argv) {
  const opts = {
    input: null,
    outJs: null,
    outJson: null,
    fps: 60,
    dbThresh: -38,
    minSilenceMs: 180
  };
  for (const arg of argv) {
    if (!arg.startsWith('--') && !opts.input) opts.input = arg;
    else if (arg.startsWith('--out=')) opts.outJs = arg.slice(6);
    else if (arg.startsWith('--json=')) opts.outJson = arg.slice(7);
    else if (arg.startsWith('--fps=')) opts.fps = Math.max(24, Math.min(120, parseInt(arg.slice(6), 10) || 60));
    else if (arg.startsWith('--db=')) opts.dbThresh = parseFloat(arg.slice(5)) || -38;
    else if (arg.startsWith('--min-silence=')) opts.minSilenceMs = parseInt(arg.slice(14), 10) || 180;
  }
  return opts;
}

function decodeWithFfmpeg(filePath, targetSr = 44100) {
  const res = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', filePath, '-ac', '1', '-ar', String(targetSr), '-f', 'f32le', 'pipe:1'],
    { maxBuffer: 256 * 1024 * 1024 }
  );
  if (res.error || res.status !== 0) {
    throw new Error(`FFmpeg decode failed: ${res.stderr ? res.stderr.toString() : res.error?.message}`);
  }
  const raw = res.stdout;
  const samples = new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.byteLength / 4));
  return { samples, sampleRate: targetSr };
}

function loadMonoSamples(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.wav') {
    try {
      return readWavMono(filePath);
    } catch {
      return decodeWithFfmpeg(filePath);
    }
  }
  return decodeWithFfmpeg(filePath);
}

export function analyzeSamples(samples, sr, opts = {}) {
  const duration = samples.length / sr;
  const fps = opts.fps || 60;
  const dbThresh = opts.dbThresh ?? -38;
  const minSilenceMs = opts.minSilenceMs ?? 180;
  const ampThresh = Math.pow(10, dbThresh / 20);
  const minSilenceSec = minSilenceMs / 1000;

  // 1. Speech Segments (SEG) & Paragraph Windows (PARA)
  const winSamples = Math.max(1, Math.floor(sr * 0.02));
  const SEG = [];
  let inSpeech = false;
  let segStart = 0;
  let silenceRun = 0;

  for (let i = 0; i < samples.length; i += winSamples) {
    let sumSq = 0;
    const end = Math.min(samples.length, i + winSamples);
    for (let j = i; j < end; j++) sumSq += samples[j] * samples[j];
    const rms = Math.sqrt(sumSq / (end - i));
    const t = i / sr;

    if (rms >= ampThresh) {
      if (!inSpeech) {
        inSpeech = true;
        segStart = t;
      }
      silenceRun = 0;
    } else if (inSpeech) {
      silenceRun += 0.02;
      if (silenceRun >= minSilenceSec) {
        inSpeech = false;
        const endSec = Math.max(segStart + 0.02, t - silenceRun);
        SEG.push({
          start: Number(segStart.toFixed(2)),
          end: Number(endSec.toFixed(2)),
          dur: Number((endSec - segStart).toFixed(2))
        });
      }
    }
  }
  if (inSpeech) {
    SEG.push({
      start: Number(segStart.toFixed(2)),
      end: Number(duration.toFixed(2)),
      dur: Number((duration - segStart).toFixed(2))
    });
  }

  const PARA = [];
  for (const seg of SEG) {
    const prev = PARA[PARA.length - 1];
    if (!prev || seg.start - prev.end >= 0.48) {
      PARA.push({ id: `p${PARA.length + 1}`, start: seg.start, end: seg.end });
    } else {
      prev.end = seg.end;
    }
  }

  // 2. Deterministic 60fps True Radix-2 FFT Multi-Band Energy & Onset Table (AUDIO_FRAMES)
  const totalFrames = Math.ceil(duration * fps);
  const samplesPerFrame = Math.floor(sr / fps);
  const AUDIO_FRAMES = [];
  let prevBass = 0;

  for (let f = 0; f < totalFrames; f++) {
    const s0 = f * samplesPerFrame;
    const { bass, mid, high } = computeRadix2FftBands(samples, s0, 1024, sr);
    const onset = bass - prevBass > 22 && bass > 40 ? 1 : 0;
    prevBass = bass;
    AUDIO_FRAMES.push([bass, mid, high, onset]);
  }

  return {
    duration: Number(duration.toFixed(2)),
    fps,
    PARA,
    SEG,
    AUDIO_FRAMES
  };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.input) {
    console.log(
      'Usage: node scripts/analyze-audio.mjs <input-audio.mp3|wav> [--out=vo-data.js] [--json=vo-data.json] [--fps=60] [--db=-38] [--min-silence=180]'
    );
    process.exit(1);
  }

  const inputPath = path.resolve(opts.input);
  if (!fs.existsSync(inputPath)) {
    console.error(`[ERROR] Input audio file not found: ${inputPath}`);
    process.exit(1);
  }

  const { samples, sampleRate } = loadMonoSamples(inputPath);
  const result = analyzeSamples(samples, sampleRate, opts);

  const jsSnippet = [
    `// Generated by Cinematic Motion Engine v${CME_VERSION} (Radix-2 FFT) — Source: ${path.basename(inputPath)} (${result.duration}s @ ${result.fps}fps)`,
    `const DURATION = ${result.duration};`,
    `const PARA = ${JSON.stringify(result.PARA, null, 2)};`,
    `const SEG = ${JSON.stringify(result.SEG, null, 2)};`,
    `window.AUDIO_FRAMES = ${JSON.stringify(result.AUDIO_FRAMES)};`
  ].join('\n\n');

  if (opts.outJs) {
    const outJsPath = path.resolve(opts.outJs);
    fs.mkdirSync(path.dirname(outJsPath), { recursive: true });
    fs.writeFileSync(outJsPath, `${jsSnippet}\n`, 'utf8');
    console.log(`[ANALYZE] Wrote JS timing & FFT constants -> ${outJsPath}`);
  }

  if (opts.outJson) {
    const outJsonPath = path.resolve(opts.outJson);
    fs.mkdirSync(path.dirname(outJsonPath), { recursive: true });
    fs.writeFileSync(outJsonPath, JSON.stringify(result, null, 2), 'utf8');
    console.log(`[ANALYZE] Wrote JSON report -> ${outJsonPath}`);
  }

  if (!opts.outJs && !opts.outJson) {
    console.log(jsSnippet);
  } else {
    console.log(
      `[SUMMARY] Duration=${result.duration}s | Paragraphs=${result.PARA.length} | Segments=${result.SEG.length} | AudioFrames=${result.AUDIO_FRAMES.length}`
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
