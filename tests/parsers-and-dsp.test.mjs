import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  writeStereoWav,
  readWavStereo,
  readWavMono,
  getWavDurationSec,
  computeRadix2FftBands
} from '../scripts/lib/wav.mjs';
import { parseTranscriptInput } from '../scripts/sync-whisper.mjs';
import { parseScriptBlocks } from '../scripts/generate-vo.mjs';
import { synthesizeByType, mixStems, FOLEY_TYPES } from '../scripts/generate-foley.mjs';
import { analyzeSamples } from '../scripts/analyze-audio.mjs';

test('WAV write/read stereo & mono roundtrip + duration', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cme-wav-test-'));
  try {
    const sr = 44100;
    const len = 4410; // 0.1s
    const left = new Float32Array(len);
    const right = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      left[i] = Math.sin((2 * Math.PI * 440 * i) / sr) * 0.5;
      right[i] = Math.cos((2 * Math.PI * 440 * i) / sr) * 0.5;
    }
    const wavPath = path.join(tmpDir, 'test.wav');
    writeStereoWav(wavPath, left, right, sr);
    const dur = getWavDurationSec(wavPath);
    assert.ok(Math.abs(dur - 0.1) < 0.002);

    const st = readWavStereo(wavPath);
    assert.equal(st.left.length, len);
    const mn = readWavMono(wavPath);
    assert.equal(mn.samples.length, len);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Radix-2 FFT separates bass (100Hz), mid (1000Hz), and high (5000Hz) accurately', () => {
  const sr = 44100;
  const N = 1024;
  const makeSine = (freq) => Float32Array.from({ length: N }, (_, i) => Math.sin((2 * Math.PI * freq * i) / sr) * 0.6);

  const bassRes = computeRadix2FftBands(makeSine(100), 0, N, sr);
  assert.ok(bassRes.bass > bassRes.mid && bassRes.bass > bassRes.high);

  const midRes = computeRadix2FftBands(makeSine(1000), 0, N, sr);
  assert.ok(midRes.mid > midRes.bass && midRes.mid > midRes.high);

  const highRes = computeRadix2FftBands(makeSine(5000), 0, N, sr);
  assert.ok(highRes.high > highRes.bass && highRes.high > highRes.mid);
});

test('sync-whisper parses JSON, SRT, WebVTT inline cues, and plain TXT', () => {
  const jsonWords = parseTranscriptInput(
    'a.json',
    JSON.stringify({ words: [{ word: 'Halo', start: 0.2, end: 0.6, speaker: 'HOST' }] })
  );
  assert.equal(jsonWords.length, 1);
  assert.equal(jsonWords[0].speaker, 'HOST');
  assert.ok(jsonWords[0].syllables.length >= 2);

  const srtWords = parseTranscriptInput(
    'a.srt',
    '1\n00:00:00,500 --> 00:00:01,500\nBroadcast video\n'
  );
  assert.equal(srtWords.length, 2);
  assert.ok(srtWords[0].start >= 0.5 && srtWords[1].end <= 1.55);

  const vttWords = parseTranscriptInput(
    'a.vtt',
    'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\n<00:00:01.000>Fast <00:00:01.450>motion\n'
  );
  assert.equal(vttWords.length, 2);
  assert.equal(vttWords[1].start, 1.45);

  const txtWords = parseTranscriptInput('a.txt', 'Cinematic Motion Engine');
  assert.equal(txtWords.length, 3);
});

test('generate-vo parseScriptBlocks parses speakers, pauses, breath, and paragraph gaps', () => {
  const actions = parseScriptBlocks(
    '[HOST:shorts-punchy] Hello world! [pause:450ms] Watch this. [breath]\n\n[GUEST:doc-warm] Ready.',
    'doc-warm'
  );
  assert.equal(actions[0].type, 'speak');
  assert.equal(actions[0].speaker, 'HOST');
  assert.equal(actions[0].preset, 'shorts-punchy');
  assert.equal(actions[1].type, 'pause');
  assert.equal(actions[1].durationSec, 0.45);
  assert.equal(actions[3].type, 'pause');
  assert.equal(actions[3].durationSec, 0.26);
  assert.equal(actions[4].type, 'pause');
  assert.equal(actions[4].durationSec, 0.38);
  assert.equal(actions[5].speaker, 'GUEST');
});

test('generate-foley synthesizes all 12 SFX types and auto-ducking mixer stays <= -1 dBTP', () => {
  for (const type of FOLEY_TYPES) {
    const { left, right } = synthesizeByType(type, 0.15, 42, 44100);
    assert.ok(left.length > 0 && right.length === left.length, `Failed generating SFX ${type}`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cme-mix-test-'));
  try {
    const sr = 44100;
    const n = sr; // 1s
    const music = new Float32Array(n).fill(0.5);
    const vo = new Float32Array(n).fill(0.6);
    const musicPath = path.join(tmpDir, 'music.wav');
    const voPath = path.join(tmpDir, 'vo.wav');
    const outPath = path.join(tmpDir, 'master.wav');
    writeStereoWav(musicPath, music, music, sr);
    writeStereoWav(voPath, vo, vo, sr);

    mixStems({ stemPaths: [musicPath], voPath, outPath, duckDb: -12 });
    const mixed = readWavStereo(outPath);
    let maxPeak = 0;
    for (let i = 0; i < mixed.left.length; i++) {
      maxPeak = Math.max(maxPeak, Math.abs(mixed.left[i]), Math.abs(mixed.right[i]));
    }
    assert.ok(maxPeak <= 0.892, `Peak ${maxPeak} exceeded -1.0 dBTP ceiling`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('analyzeSamples extracts PARA/SEG silence windows & AUDIO_FRAMES', () => {
  const sr = 44100;
  const total = sr * 2;
  const samples = new Float32Array(total);
  for (let i = Math.floor(0.2 * sr); i < Math.floor(0.8 * sr); i++) {
    samples[i] = Math.sin((2 * Math.PI * 220 * i) / sr) * 0.4;
  }
  const res = analyzeSamples(samples, sr, { fps: 60 });
  assert.equal(res.SEG.length, 1);
  assert.equal(res.PARA.length, 1);
  assert.equal(res.AUDIO_FRAMES.length, 120);
});
