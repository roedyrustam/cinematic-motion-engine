/**
 * Cinematic Motion Engine — Shared Zero-Dependency RIFF WAV I/O & Radix-2 FFT DSP
 * Author: Roedy Rustam
 */
import fs from 'node:fs';
import path from 'node:path';

export function createWavHeader(numSamples, sampleRate = 44100, numChannels = 2, bitsPerSample = 16) {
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

function parseWavChunks(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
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
      // WAVE_FORMAT_EXTENSIBLE keeps the real format tag at the start of the SubFormat GUID.
      if (audioFormat === 0xfffe && sz >= 40) audioFormat = buf.readUInt16LE(offset + 32);
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = sz;
      break;
    }
    offset += 8 + sz + (sz % 2);
  }
  if (dataOffset < 0) throw new Error(`Missing data chunk in ${filePath}`);
  const supported = (audioFormat === 1 && [8, 16, 24, 32].includes(bitsPerSample)) || (audioFormat === 3 && [32, 64].includes(bitsPerSample));
  if (!supported) throw new Error(`Unsupported WAV encoding (format ${audioFormat}, ${bitsPerSample}-bit): ${filePath}`);
  return { buf, audioFormat, numChannels, sampleRate, bitsPerSample, dataOffset, dataSize };
}

function readWavSample(buf, pos, audioFormat, bitsPerSample) {
  if (audioFormat === 3 && bitsPerSample === 32) return buf.readFloatLE(pos);
  if (audioFormat === 3 && bitsPerSample === 64) return buf.readDoubleLE(pos);
  if (bitsPerSample === 32) return buf.readInt32LE(pos) / 2147483648;
  if (bitsPerSample === 16) return buf.readInt16LE(pos) / 32768;
  if (bitsPerSample === 24) {
    const val = (buf.readInt8(pos + 2) << 16) | (buf[pos + 1] << 8) | buf[pos];
    return val / 8388608;
  }
  return (buf.readUInt8(pos) - 128) / 128;
}

export function readWavStereo(filePath) {
  const { buf, audioFormat, numChannels, sampleRate, bitsPerSample, dataOffset, dataSize } = parseWavChunks(filePath);
  const bytesPerSample = bitsPerSample / 8;
  const frameSize = bytesPerSample * numChannels;
  const frames = Math.floor(Math.min(dataSize, buf.length - dataOffset) / frameSize);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);

  for (let i = 0; i < frames; i++) {
    const base = dataOffset + i * frameSize;
    const sL = readWavSample(buf, base, audioFormat, bitsPerSample);
    const sR = numChannels > 1 ? readWavSample(buf, base + bytesPerSample, audioFormat, bitsPerSample) : sL;
    left[i] = sL;
    right[i] = sR;
  }
  return { left, right, sampleRate };
}

export function readWavMono(filePath) {
  const { buf, audioFormat, numChannels, sampleRate, bitsPerSample, dataOffset, dataSize } = parseWavChunks(filePath);
  const bytesPerSample = bitsPerSample / 8;
  const frameSize = bytesPerSample * numChannels;
  const totalFrames = Math.floor(Math.min(dataSize, buf.length - dataOffset) / frameSize);
  const mono = new Float32Array(totalFrames);

  for (let i = 0; i < totalFrames; i++) {
    let sum = 0;
    for (let ch = 0; ch < numChannels; ch++) {
      const pos = dataOffset + i * frameSize + ch * bytesPerSample;
      sum += readWavSample(buf, pos, audioFormat, bitsPerSample);
    }
    mono[i] = sum / numChannels;
  }
  return { samples: mono, sampleRate };
}

export function getWavDurationSec(wavPath) {
  try {
    const { numChannels, sampleRate, bitsPerSample, dataSize } = parseWavChunks(wavPath);
    const bytesPerSec = sampleRate * numChannels * (bitsPerSample / 8);
    return bytesPerSec > 0 ? dataSize / bytesPerSec : 0;
  } catch {
    return 0;
  }
}

export function writeStereoWav(outPath, left, right, sampleRate = 44100, { ceiling = 0.891, softClipGain = 1.05 } = {}) {
  const numSamples = left.length;
  const header = createWavHeader(numSamples, sampleRate, 2, 16);
  const data = Buffer.alloc(numSamples * 4);

  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-ceiling, Math.min(ceiling, Math.tanh(left[i] * softClipGain)));
    const r = Math.max(-ceiling, Math.min(ceiling, Math.tanh(right[i] * softClipGain)));
    data.writeInt16LE(Math.round(l * 32767), i * 4);
    data.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
  }

  const resolved = path.resolve(outPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, Buffer.concat([header, data]));
}

export function writeSilenceWav(outWav, durationSec, sampleRate = 44100) {
  const numSamples = Math.max(1, Math.round(durationSec * sampleRate));
  const dataBytes = numSamples * 4;
  const header = createWavHeader(numSamples, sampleRate, 2, 16);
  const resolved = path.resolve(outWav);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, Buffer.concat([header, Buffer.alloc(dataBytes)]));
}

/**
 * In-place Cooley-Tukey Radix-2 FFT returning normalized { bass, mid, high } band energies (0..100).
 * Bands: bass < 180Hz, mid 180..2400Hz, high > 2400Hz.
 */
export function computeRadix2FftBands(samples, startIdx = 0, fftSize = 1024, sampleRate = 44100) {
  const N = fftSize;
  const re = new Float32Array(N);
  const im = new Float32Array(N);

  for (let i = 0; i < N; i++) {
    const idx = startIdx + i;
    const x = idx >= 0 && idx < samples.length ? samples[idx] : 0;
    const hann = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));
    re[i] = x * hann;
  }

  // Bit-reversal permutation
  let j = 0;
  for (let i = 0; i < N; i++) {
    if (i < j) {
      const tr = re[i];
      const ti = im[i];
      re[i] = re[j];
      im[i] = im[j];
      re[j] = tr;
      im[j] = ti;
    }
    let m = N >> 1;
    while (m >= 1 && j >= m) {
      j -= m;
      m >>= 1;
    }
    j += m;
  }

  // Butterfly stages
  for (let size = 2; size <= N; size <<= 1) {
    const half = size >> 1;
    const stepAngle = (-2 * Math.PI) / size;
    for (let i = 0; i < N; i += size) {
      for (let k = 0; k < half; k++) {
        const angle = stepAngle * k;
        const wr = Math.cos(angle);
        const wi = Math.sin(angle);
        const idx1 = i + k;
        const idx2 = idx1 + half;
        const tr = wr * re[idx2] - wi * im[idx2];
        const ti = wr * im[idx2] + wi * re[idx2];
        re[idx2] = re[idx1] - tr;
        im[idx2] = im[idx1] - ti;
        re[idx1] += tr;
        im[idx1] += ti;
      }
    }
  }

  const binHz = sampleRate / N;
  const halfBins = N >> 1;
  let bassSum = 0, bassCount = 0;
  let midSum = 0, midCount = 0;
  let highSum = 0, highCount = 0;

  for (let k = 1; k < halfBins; k++) {
    const freq = k * binHz;
    const mag = Math.hypot(re[k], im[k]) / (N * 0.25);
    const pwr = mag * mag;
    if (freq < 180) {
      bassSum += pwr;
      bassCount++;
    } else if (freq <= 2400) {
      midSum += pwr;
      midCount++;
    } else if (freq <= 12000) {
      highSum += pwr;
      highCount++;
    }
  }

  const bassRms = Math.sqrt(bassSum / Math.max(1, bassCount));
  const midRms = Math.sqrt(midSum / Math.max(1, midCount));
  const highRms = Math.sqrt(highSum / Math.max(1, highCount));

  return {
    bass: Math.min(100, Math.round(bassRms * 260)),
    mid: Math.min(100, Math.round(midRms * 520)),
    high: Math.min(100, Math.round(highRms * 950))
  };
}
