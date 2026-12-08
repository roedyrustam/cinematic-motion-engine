#!/usr/bin/env node
/**
 * Cinematic Motion Engine v4.0 — Procedural Motion Foley Synthesizer & Auto-Ducking Stem Mixer
 * Author: Roedy Rustam
 *
 * Generates 44.1kHz 16-bit Stereo PCM .wav foley effects AND mixes multi-stem broadcast audio
 * (Voiceover + Auto-Ducked Music Bed + Foley SFX) in pure Node.js with zero external dependencies:
 *   - whoosh     : Exponential frequency-swept stereo filtered noise for camera whip-pans
 *   - impact     : 42Hz-135Hz sub-bass drop with soft-clip saturation for hero slams
 *   - click      : Crisp dual-harmonic mechanical tick for phrase accretion & rolling counters
 *   - riser      : Monotonic pitch-accelerating tension swell for climax builds
 *   - shutter    : Dual-blade mechanical camera aperture snap
 *   - typewriter : Tactile paper-strike transient for editorial / dossier modes
 *   - timeline   : Batch multi-event timeline foley track from JSON
 *   - mix        : Auto-ducking broadcast stem mixer (--mix=music.wav,foley.wav --vo=vo.wav --out=master.wav)
 *
 * Usage:
 *   node scripts/generate-foley.mjs --type=whoosh|impact|click|riser|shutter|typewriter --out=sfx.wav [--duration=0.4]
 *   node scripts/generate-foley.mjs --timeline=foley-events.json --out=foley-track.wav [--totalDuration=12.0]
 *   node scripts/generate-foley.mjs --mix=music.wav,foley.wav [--vo=vo.wav] --out=master.wav [--duckDb=-11]
 */
import fs from 'node:fs';
import path from 'node:path';

function mulberry32(seed = 0xDEC0DE) {
  let state = seed >>> 0;
  return function () {
    let t = (state += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createWavHeader(numSamples, sampleRate = 44100, numChannels = 2, bitsPerSample = 16) {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const subChunk2Size = numSamples * numChannels * (bitsPerSample / 8);
  const chunkSize = 36 + subChunk2Size;

  const buffer = Buffer.alloc(44);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(chunkSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(subChunk2Size, 40);
  return buffer;
}

function readWavStereo(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error(`Unsupported WAV container: ${filePath}`);
  }
  let offset = 12;
  let numChannels = 2;
  let sampleRate = 44100;
  let bitsPerSample = 16;
  let audioFormat = 1;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const sz = buf.readUInt32LE(offset + 4);
    if (id === 'fmt ') {
      audioFormat = buf.readUInt16LE(offset + 8);
      numChannels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
      bitsPerSample = buf.readUInt16LE(offset + 22);
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = sz;
      break;
    }
    offset += 8 + sz + (sz % 2);
  }
  if (dataOffset < 0) throw new Error(`Missing data chunk in ${filePath}`);

  const bytesPerSample = bitsPerSample / 8;
  const frameSize = bytesPerSample * numChannels;
  const frames = Math.floor(Math.min(dataSize, buf.length - dataOffset) / frameSize);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);

  const readSample = (pos) => {
    if (audioFormat === 3 && bitsPerSample === 32) return buf.readFloatLE(pos);
    if (bitsPerSample === 16) return buf.readInt16LE(pos) / 32768;
    if (bitsPerSample === 24) {
      const val = (buf.readInt8(pos + 2) << 16) | (buf[pos + 1] << 8) | buf[pos];
      return val / 8388608;
    }
    return (buf.readUInt8(pos) - 128) / 128;
  };

  for (let i = 0; i < frames; i++) {
    const base = dataOffset + i * frameSize;
    const sL = readSample(base);
    const sR = numChannels > 1 ? readSample(base + bytesPerSample) : sL;
    left[i] = sL;
    right[i] = sR;
  }
  return { left, right, sampleRate };
}

function writeStereoWav(outPath, left, right, sampleRate = 44100) {
  const numSamples = left.length;
  const header = createWavHeader(numSamples, sampleRate, 2, 16);
  const data = Buffer.alloc(numSamples * 4);
  const ceiling = 0.891; // -1.0 dBTP broadcast true-peak safety

  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-ceiling, Math.min(ceiling, Math.tanh(left[i] * 1.05)));
    const r = Math.max(-ceiling, Math.min(ceiling, Math.tanh(right[i] * 1.05)));
    data.writeInt16LE(Math.round(l * 32767), i * 4);
    data.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
  }

  const resolved = path.resolve(outPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, Buffer.concat([header, data]));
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

    const pan = 0.25 + 0.5 * t; // Subtle left-to-right stereo sweep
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

function synthesizeByType(type, dur, seed, sampleRate = 44100) {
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

function mixStems({ stemPaths = [], voPath = null, outPath, duckDb = -11 }) {
  const stems = stemPaths.filter((p) => fs.existsSync(p)).map((p) => readWavStereo(p));
  const vo = voPath && fs.existsSync(voPath) ? readWavStereo(voPath) : null;
  if (!stems.length && !vo) {
    throw new Error('No valid WAV stems found to mix.');
  }

  const sr = (vo && vo.sampleRate) || stems[0].sampleRate || 44100;
  const maxLen = Math.max(vo ? vo.left.length : 0, ...stems.map((s) => s.left.length));
  const outL = new Float32Array(maxLen);
  const outR = new Float32Array(maxLen);

  // Build smoothed envelope follower for auto-ducking music bed under VO
  const duckLinear = Math.pow(10, duckDb / 20);
  let duckEnv = 1.0;
  const attack = Math.exp(-1 / (sr * 0.018));
  const release = Math.exp(-1 / (sr * 0.24));

  for (let i = 0; i < maxLen; i++) {
    let voAbs = 0;
    if (vo && i < vo.left.length) {
      voAbs = Math.max(Math.abs(vo.left[i]), Math.abs(vo.right[i]));
      outL[i] += vo.left[i];
      outR[i] += vo.right[i];
    }

    const targetGain = voAbs > 0.025 ? duckLinear : 1.0;
    duckEnv = targetGain < duckEnv ? attack * duckEnv + (1 - attack) * targetGain : release * duckEnv + (1 - release) * targetGain;

    stems.forEach((stem, idx) => {
      if (i >= stem.left.length) return;
      // Duck primary music bed (stem 0) when VO speaks; keep foley stems crisp
      const gain = idx === 0 && vo ? duckEnv : 1.0;
      outL[i] += stem.left[i] * gain;
      outR[i] += stem.right[i] * gain;
    });
  }

  writeStereoWav(outPath, outL, outR, sr);
  console.log(`[CME v4.0 MIXER] Mixed ${stems.length} stem(s)${vo ? ' + auto-ducked VO' : ''} -> ${outPath}`);
}

function parseArgs(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(
      'Usage:\n' +
        '  node scripts/generate-foley.mjs --type=whoosh|impact|click|riser|shutter|typewriter [--out=foley.wav] [--duration=sec]\n' +
        '  node scripts/generate-foley.mjs --timeline=events.json --out=track.wav [--totalDuration=12.0]\n' +
        '  node scripts/generate-foley.mjs --mix=music.wav,foley.wav [--vo=vo.wav] --out=master.wav [--duckDb=-11]'
    );
    process.exit(0);
  }

  const opts = {
    type: 'whoosh',
    out: null,
    duration: null,
    seed: 0xDEC0DE,
    timeline: null,
    totalDuration: 12.0,
    mix: null,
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
    else if (arg.startsWith('--vo=')) opts.vo = arg.slice(5);
    else if (arg.startsWith('--duckDb=')) opts.duckDb = parseFloat(arg.slice(9)) || -11;
  }
  if (!opts.out) {
    opts.out = path.resolve(process.cwd(), opts.mix ? 'audio-master.wav' : `foley-${opts.type}.wav`);
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const sampleRate = 44100;

if (opts.mix && opts.mix.length > 0) {
  mixStems({ stemPaths: opts.mix, voPath: opts.vo, outPath: opts.out, duckDb: opts.duckDb });
} else if (opts.timeline && fs.existsSync(opts.timeline)) {
  const events = JSON.parse(fs.readFileSync(opts.timeline, 'utf8').replace(/^\uFEFF/, ''));
  const totalSamples = Math.floor(opts.totalDuration * sampleRate);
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
  console.log(`[CME v4.0 FOLEY] Rendered ${events.length}-event stereo foley stem -> ${opts.out} (${opts.totalDuration}s)`);
} else {
  const { left, right } = synthesizeByType(opts.type, opts.duration, opts.seed, sampleRate);
  writeStereoWav(opts.out, left, right, sampleRate);
  console.log(`[CME v4.0 FOLEY] Generated procedural ${opts.type} SFX -> ${opts.out} (${(left.length / sampleRate).toFixed(2)}s)`);
}
