#!/usr/bin/env node
/**
 * Cinematic Motion Engine — Procedural Motion Foley Synthesizer, Custom BGM Loop & Auto-Ducking Stem Mixer
 * Author: Roedy Rustam
 *
 * Generates 44.1kHz 16-bit Stereo PCM .wav foley effects (12 SFX) AND mixes multi-stem broadcast audio
 * (Voiceover + Auto-Ducked Music Bed / Custom BGM + Foley SFX) in pure Node.js:
 *   12 Foley Types: whoosh, impact, click, riser, shutter, typewriter, footstep, pop, page-flip, swoosh-soft, chime, boing
 *
 * Usage:
 *   node scripts/generate-foley.mjs --type=whoosh|impact|click|riser|shutter|typewriter|footstep|pop|page-flip|swoosh-soft|chime|boing [--out=foley.wav] [--duration=0.4]
 *   node scripts/generate-foley.mjs --timeline=foley-events.json --out=foley-track.wav [--totalDuration=12.0]
 *   node scripts/generate-foley.mjs --mix=music.wav,foley.wav [--bgm=custom.mp3] [--bgm-fade=1.5] [--vo=vo.wav] --out=master.wav [--duckDb=-11]
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { readWavStereo, writeStereoWav } from './lib/wav.mjs';
import { CME_VERSION } from './lib/meta.mjs';

function mulberry32(seed = 0xDEC0DE) {
  let state = seed >>> 0;
  return function () {
    let t = (state += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateWhoosh(duration = 0.38, seed = 0xDEC0DE, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const rand = mulberry32(seed);
  let b0 = 0, b1 = 0, b2 = 0;

  for (let i = 0; i < n; i++) {
    const t = i / n;
    const env = Math.pow(Math.sin(t * Math.PI), 2.1);
    const cutoff = 160 + Math.sin(t * Math.PI) * 2900;
    const rc = 1.0 / (2 * Math.PI * cutoff);
    const dt = 1.0 / sampleRate;
    const alpha = dt / (rc + dt);

    const white = rand() * 2.0 - 1.0;
    b0 += alpha * (white - b0);
    b1 += alpha * (b0 - b1);
    b2 += alpha * (b1 - b2);

    const pan = 0.25 + 0.5 * t;
    const sig = b2 * env * 1.85;
    left[i] = sig * Math.cos(pan * Math.PI * 0.5);
    right[i] = sig * Math.sin(pan * Math.PI * 0.5);
  }
  return { left, right };
}

function generateImpact(duration = 0.65, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  let phase = 0;

  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t * 7.2);
    const freq = 42 + 102 * Math.exp(-t * 19);
    phase += (2 * Math.PI * freq) / sampleRate;
    const transient = i < sampleRate * 0.012 ? Math.sin(i * 0.45) * Math.exp(-t * 160) * 0.35 : 0;
    const val = Math.tanh((Math.sin(phase) * 0.86 + Math.sin(phase * 2) * 0.16 + transient) * 1.55) * env;
    left[i] = val;
    right[i] = val;
  }
  return { left, right };
}

function generateClick(duration = 0.055, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t * 92);
    const val = (Math.sin(2 * Math.PI * 2350 * t) * 0.7 + Math.sin(2 * Math.PI * 4700 * t) * 0.3) * env * 0.85;
    left[i] = val;
    right[i] = val;
  }
  return { left, right };
}

function generateRiser(duration = 2.4, seed = 0xDEC0DE, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const rand = mulberry32(seed);
  let phase = 0;
  let lp = 0;

  for (let i = 0; i < n; i++) {
    const t = i / n;
    const env = Math.pow(t, 1.9);
    const freq = 65 + Math.pow(t, 2.3) * 1350;
    phase += (2 * Math.PI * freq) / sampleRate;
    lp = lp * 0.88 + (rand() * 2 - 1) * 0.12;
    const val = (Math.sin(phase) * 0.72 + lp * 0.35 * t) * env * 0.78;
    left[i] = val * 0.98;
    right[i] = val * 1.02;
  }
  return { left, right };
}

function generateShutter(duration = 0.14, seed = 0xDEC0DE, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const rand = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const blade1 = Math.exp(-t * 140) * (Math.sin(2 * Math.PI * 1600 * t) + (rand() * 2 - 1) * 0.6);
    const dt2 = t - 0.052;
    const blade2 = dt2 >= 0 ? Math.exp(-dt2 * 155) * (Math.sin(2 * Math.PI * 2100 * dt2) + (rand() * 2 - 1) * 0.5) : 0;
    const val = (blade1 + blade2 * 0.85) * 0.65;
    left[i] = val;
    right[i] = val;
  }
  return { left, right };
}

function generateTypewriter(duration = 0.075, seed = 0xDEC0DE, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const rand = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const strike = Math.exp(-t * 115) * ((rand() * 2 - 1) * 0.75 + Math.sin(2 * Math.PI * 1180 * t) * 0.55);
    left[i] = strike * 0.8;
    right[i] = strike * 0.8;
  }
  return { left, right };
}

function generateFootstep(duration = 0.14, seed = 0xDEC0DE, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const rand = mulberry32(seed);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t * 36);
    const thud = Math.sin(2 * Math.PI * (92 + 55 * Math.exp(-t * 45)) * t) * 0.65;
    lp = lp * 0.76 + (rand() * 2 - 1) * 0.24;
    const val = (thud + lp * 0.55) * env * 0.82;
    left[i] = val;
    right[i] = val;
  }
  return { left, right };
}

function generatePop(duration = 0.12, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t * 42);
    const freq = 280 + 780 * (1 - Math.exp(-t * 48));
    phase += (2 * Math.PI * freq) / sampleRate;
    const val = Math.sin(phase) * env * 0.82;
    left[i] = val;
    right[i] = val;
  }
  return { left, right };
}

function generatePageFlip(duration = 0.24, seed = 0xDEC0DE, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const rand = mulberry32(seed);
  let hp = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    const p = i / n;
    const env = Math.pow(Math.sin(p * Math.PI), 1.4) * (1 + 0.35 * Math.sin(p * Math.PI * 6));
    const white = rand() * 2 - 1;
    hp = 0.82 * (hp + white - prev);
    prev = white;
    const val = hp * env * 0.62;
    left[i] = val * (1 - p * 0.4);
    right[i] = val * (0.6 + p * 0.4);
  }
  return { left, right };
}

function generateSwooshSoft(duration = 0.32, seed = 0xDEC0DE, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const rand = mulberry32(seed);
  let b0 = 0, b1 = 0;
  for (let i = 0; i < n; i++) {
    const p = i / n;
    const env = Math.pow(Math.sin(p * Math.PI), 2.4);
    const alpha = 0.03 + Math.sin(p * Math.PI) * 0.16;
    const w = rand() * 2 - 1;
    b0 += alpha * (w - b0);
    b1 += alpha * (b0 - b1);
    const val = b1 * env * 1.45;
    left[i] = val * (0.85 - 0.35 * p);
    right[i] = val * (0.5 + 0.35 * p);
  }
  return { left, right };
}

function generateChime(duration = 0.55, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t * 7.5);
    const c1 = Math.sin(2 * Math.PI * 1046.5 * t) * 0.45;
    const c2 = Math.sin(2 * Math.PI * 1567.98 * t) * 0.32;
    const c3 = Math.sin(2 * Math.PI * 2093.0 * t) * 0.18 * Math.exp(-t * 11);
    left[i] = (c1 + c2 + c3) * env;
    right[i] = (c1 * 0.96 + c2 * 1.04 + c3) * env;
  }
  return { left, right };
}

function generateBoing(duration = 0.42, sampleRate = 44100) {
  const n = Math.floor(duration * sampleRate);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t * 6.2);
    const freq = 180 + 160 * Math.sin(t * 28) * Math.exp(-t * 4) + t * 240;
    phase += (2 * Math.PI * freq) / sampleRate;
    const val = Math.tanh(Math.sin(phase) * 1.35) * env * 0.72;
    left[i] = val;
    right[i] = val;
  }
  return { left, right };
}

export const FOLEY_TYPES = [
  'whoosh', 'impact', 'click', 'riser', 'shutter', 'typewriter',
  'footstep', 'pop', 'page-flip', 'swoosh-soft', 'chime', 'boing'
];

export function synthesizeByType(type, dur, seed = 0xDEC0DE, sampleRate = 44100) {
  switch (type) {
    case 'impact':
    case 'slam':
      return generateImpact(dur || 0.62, sampleRate);
    case 'click':
      return generateClick(dur || 0.055, sampleRate);
    case 'riser':
      return generateRiser(dur || 2.4, seed, sampleRate);
    case 'shutter':
      return generateShutter(dur || 0.14, seed, sampleRate);
    case 'typewriter':
      return generateTypewriter(dur || 0.075, seed, sampleRate);
    case 'footstep':
      return generateFootstep(dur || 0.14, seed, sampleRate);
    case 'pop':
    case 'pop-bubble':
      return generatePop(dur || 0.12, sampleRate);
    case 'page-flip':
      return generatePageFlip(dur || 0.24, seed, sampleRate);
    case 'swoosh-soft':
      return generateSwooshSoft(dur || 0.32, seed, sampleRate);
    case 'chime':
    case 'chime-success':
      return generateChime(dur || 0.55, sampleRate);
    case 'boing':
    case 'boing-elastic':
      return generateBoing(dur || 0.42, sampleRate);
    case 'whoosh':
    default:
      return generateWhoosh(dur || 0.38, seed, sampleRate);
  }
}

function decodeBgmToStem(bgmPath, targetDurationSec, fadeSec = 1.5, bgmGain = 0.45) {
  const tmpWav = path.join(os.tmpdir(), `cme-bgm-${process.pid}-${Date.now()}.wav`);
  try {
    const ff = spawnSync(
      'ffmpeg',
      ['-y', '-stream_loop', '-1', '-i', path.resolve(bgmPath), '-t', String(targetDurationSec), '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', tmpWav],
      { stdio: 'pipe' }
    );
    if (ff.status !== 0 || !fs.existsSync(tmpWav)) {
      throw new Error(`FFmpeg failed decoding BGM: ${bgmPath}`);
    }
    const stem = readWavStereo(tmpWav);
    const fadeSamples = Math.min(stem.left.length, Math.floor(fadeSec * stem.sampleRate));
    const fadeStart = stem.left.length - fadeSamples;
    for (let i = 0; i < stem.left.length; i++) {
      let g = bgmGain;
      if (fadeSamples > 0 && i >= fadeStart) {
        g *= Math.max(0, (stem.left.length - i) / fadeSamples);
      }
      stem.left[i] *= g;
      stem.right[i] *= g;
    }
    return stem;
  } finally {
    try {
      if (fs.existsSync(tmpWav)) fs.unlinkSync(tmpWav);
    } catch {
      // ignore
    }
  }
}

function readStemAt(filePath, targetSr = 44100) {
  const stem = readWavStereo(filePath);
  if (stem.sampleRate === targetSr) return stem;
  const step = stem.sampleRate / targetSr;
  const length = Math.round(stem.left.length / step);
  const resample = (src) => {
    const out = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      const pos = i * step;
      const i0 = Math.min(src.length - 1, Math.floor(pos));
      const i1 = Math.min(src.length - 1, i0 + 1);
      out[i] = src[i0] + (src[i1] - src[i0]) * (pos - i0);
    }
    return out;
  };
  return { left: resample(stem.left), right: resample(stem.right), sampleRate: targetSr };
}

export function mixStems({ stemPaths = [], voPath = null, bgmPath = null, bgmFade = 1.5, totalDuration = null, outPath, duckDb = -11 }) {
  for (const p of [...stemPaths, voPath, bgmPath].filter(Boolean)) {
    if (!fs.existsSync(p)) throw new Error(`Mix input not found: ${p}`);
  }
  const stems = stemPaths.map((p) => readStemAt(p));
  const vo = voPath ? readStemAt(voPath) : null;

  const baseSr = 44100;
  const maxExisting = Math.max(vo ? vo.left.length : 0, ...stems.map((s) => s.left.length));
  const targetDurSec = totalDuration || (maxExisting > 0 ? maxExisting / baseSr : 10.0);

  if (bgmPath) {
    const bgmStem = decodeBgmToStem(bgmPath, targetDurSec, bgmFade);
    stems.unshift(bgmStem);
  }

  if (!stems.length && !vo) {
    throw new Error('No valid WAV stems or BGM found to mix.');
  }

  const sr = baseSr;
  const maxLen = totalDuration
    ? Math.round(totalDuration * sr)
    : Math.max(vo ? vo.left.length : 0, ...stems.map((s) => s.left.length));
  const outL = new Float32Array(maxLen);
  const outR = new Float32Array(maxLen);

  // 25ms lookahead smoothed envelope follower for auto-ducking music bed under VO
  const duckLinear = Math.pow(10, duckDb / 20);
  const lookaheadSamples = Math.floor(sr * 0.025);
  let duckEnv = 1.0;
  const attack = Math.exp(-1 / (sr * 0.015));
  const release = Math.exp(-1 / (sr * 0.24));

  for (let i = 0; i < maxLen; i++) {
    let voLookAbs = 0;
    if (vo) {
      if (i < vo.left.length) {
        outL[i] += vo.left[i];
        outR[i] += vo.right[i];
      }
      const probeIdx = Math.min(vo.left.length - 1, i + lookaheadSamples);
      if (probeIdx >= 0 && probeIdx < vo.left.length) {
        voLookAbs = Math.max(
          i < vo.left.length ? Math.max(Math.abs(vo.left[i]), Math.abs(vo.right[i])) : 0,
          Math.abs(vo.left[probeIdx]),
          Math.abs(vo.right[probeIdx])
        );
      }
    }

    const targetGain = voLookAbs > 0.022 ? duckLinear : 1.0;
    duckEnv = targetGain < duckEnv ? attack * duckEnv + (1 - attack) * targetGain : release * duckEnv + (1 - release) * targetGain;

    stems.forEach((stem, idx) => {
      if (i >= stem.left.length) return;
      const gain = idx === 0 && vo ? duckEnv : 1.0;
      outL[i] += stem.left[i] * gain;
      outR[i] += stem.right[i] * gain;
    });
  }

  writeStereoWav(outPath, outL, outR, sr);
  console.log(`[CME v${CME_VERSION} MIXER] Mixed ${stems.length} stem(s)${vo ? ' + auto-ducked VO' : ''} -> ${outPath}`);
}

function parseArgs(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(
      `Cinematic Motion Engine v${CME_VERSION} — Procedural Foley & Auto-Ducking Mixer\n` +
        'Usage:\n' +
        `  node scripts/generate-foley.mjs --type=${FOLEY_TYPES.join('|')} [--out=foley.wav] [--duration=sec]\n` +
        '  node scripts/generate-foley.mjs --timeline=events.json --out=track.wav [--totalDuration=12.0]\n' +
        '  node scripts/generate-foley.mjs --mix=music.wav,foley.wav [--bgm=track.mp3] [--bgm-fade=1.5] [--vo=vo.wav] --out=master.wav [--duckDb=-11]'
    );
    process.exit(0);
  }

  const opts = {
    type: 'whoosh',
    out: null,
    duration: null,
    seed: 0xDEC0DE,
    timeline: null,
    totalDuration: null,
    mix: null,
    bgm: null,
    bgmFade: 1.5,
    vo: null,
    duckDb: -11
  };
  for (const arg of argv) {
    if (arg.startsWith('--type=')) opts.type = arg.slice(7).toLowerCase();
    else if (arg.startsWith('--out=')) opts.out = arg.slice(6);
    else if (arg.startsWith('--duration=')) opts.duration = parseFloat(arg.slice(11));
    else if (arg.startsWith('--seed=')) opts.seed = parseInt(arg.slice(7), 10) || 0xDEC0DE;
    else if (arg.startsWith('--timeline=')) opts.timeline = arg.slice(11);
    else if (arg.startsWith('--totalDuration=')) opts.totalDuration = parseFloat(arg.slice(16)) || 12.0;
    else if (arg.startsWith('--mix=')) opts.mix = arg.slice(6).split(',').map((s) => s.trim()).filter(Boolean);
    else if (arg.startsWith('--bgm=')) opts.bgm = arg.slice(6);
    else if (arg.startsWith('--bgm-fade=')) opts.bgmFade = Number.isFinite(parseFloat(arg.slice(11))) ? parseFloat(arg.slice(11)) : 1.5;
    else if (arg.startsWith('--vo=')) opts.vo = arg.slice(5);
    else if (arg.startsWith('--duckDb=')) opts.duckDb = Number.isFinite(parseFloat(arg.slice(9))) ? parseFloat(arg.slice(9)) : -11;
  }
  if (!opts.out) {
    opts.out = path.resolve(process.cwd(), opts.mix || opts.bgm ? 'audio-master.wav' : `foley-${opts.type}.wav`);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const sampleRate = 44100;

  if ((opts.mix && opts.mix.length > 0) || opts.bgm) {
    mixStems({
      stemPaths: opts.mix || [],
      voPath: opts.vo,
      bgmPath: opts.bgm,
      bgmFade: opts.bgmFade,
      totalDuration: opts.totalDuration,
      outPath: opts.out,
      duckDb: opts.duckDb
    });
  } else if (opts.timeline) {
    if (!fs.existsSync(opts.timeline)) {
      console.error(`[CME v${CME_VERSION} FOLEY] Timeline not found: ${opts.timeline}`);
      process.exit(1);
    }
    const parsed = JSON.parse(fs.readFileSync(opts.timeline, 'utf8').replace(/^\uFEFF/, ''));
    // `compile` and `studio` write { version, events }, scaffold writes a bare array.
    const events = Array.isArray(parsed) ? parsed : parsed.events || [];
    const dur = opts.totalDuration || 12.0;
    const totalSamples = Math.floor(dur * sampleRate);
    const masterL = new Float32Array(totalSamples);
    const masterR = new Float32Array(totalSamples);

    events.forEach((ev, idx) => {
      const at = ev.at || 0;
      const type = ev.type || 'click';
      const vol = ev.volume ?? 0.85;
      const { left, right } = synthesizeByType(type, ev.duration, opts.seed + idx * 97, sampleRate);
      const startSample = Math.floor(at * sampleRate);
      for (let i = 0; i < left.length && startSample + i < totalSamples; i++) {
        masterL[startSample + i] += left[i] * vol;
        masterR[startSample + i] += right[i] * vol;
      }
    });

    writeStereoWav(opts.out, masterL, masterR, sampleRate);
    console.log(`[CME v${CME_VERSION} FOLEY] Rendered ${events.length}-event stereo foley stem -> ${opts.out} (${dur}s)`);
  } else {
    const { left, right } = synthesizeByType(opts.type, opts.duration, opts.seed, sampleRate);
    writeStereoWav(opts.out, left, right, sampleRate);
    console.log(`[CME v${CME_VERSION} FOLEY] Generated procedural ${opts.type} SFX -> ${opts.out} (${(left.length / sampleRate).toFixed(2)}s)`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch (err) {
    console.error(`[CME v${CME_VERSION} FOLEY] ${err.message || err}`);
    process.exit(1);
  }
}
