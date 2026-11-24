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
  const events = JSON.parse(fs.readFileSync(opts.timeline, 'utf8'));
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
