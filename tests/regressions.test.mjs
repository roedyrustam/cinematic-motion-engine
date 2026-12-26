import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { auditSourceFile } from '../scripts/audit-anti-ppt.mjs';
import { validateStoryboard, compileStoryboardToHtml, writeCompiledHtml } from '../scripts/compile-storyboard.mjs';
import { parseTranscriptInput } from '../scripts/sync-whisper.mjs';
import { mixStems } from '../scripts/generate-foley.mjs';
import { readWavMono, writeStereoWav } from '../scripts/lib/wav.mjs';
import { startStudioServer } from '../scripts/studio-server.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cme-reg-'));
const storyboard = (beat = {}, extra = {}) => ({
  title: 'T',
  duration: 4,
  beats: [{ id: 'a', at: 0, wx: 0, wy: 0, headline: 'H', ...beat }],
  ...extra
});

test('auditor catches inline styles with nested quotes and code after regex literals', () => {
  const file = path.join(tmp(), 'a.html');
  fs.writeFileSync(
    file,
    `<div style="font-family:'Geist'; font-size:12px; animation: spin 1s"></div>` +
      `<script>const r = /\\/*$/; const x = Math.random();</script>`
  );
  const text = auditSourceFile(file).violations.join('\n');
  assert.match(text, /12px/);
  assert.match(text, /CSS animation/);
  assert.match(text, /Math\.random/);
});

test('storyboard rejects duplicate ids and non-numeric values, and escapes </script>', () => {
  const dup = storyboard();
  dup.beats.push({ ...dup.beats[0] });
  assert.equal(validateStoryboard(dup).valid, false);
  assert.equal(validateStoryboard(storyboard({ zoom: '1);alert(1' })).valid, false);
  assert.equal(validateStoryboard(storyboard({}, { duration: undefined })).valid, false);
  const html = compileStoryboardToHtml(storyboard({ metric: { to: 1, suffix: '</script><script>bad()' } }));
  assert.ok(!html.includes('<script>bad()'));
});

test('transcript parsing strips VTT tags and TXT speaker labels', () => {
  const vtt = 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nhello<00:00:01.500><c> big</c>\n';
  assert.deepEqual(parseTranscriptInput('a.vtt', vtt).map((w) => w.word), ['hello', 'big']);
  assert.deepEqual(parseTranscriptInput('a.txt', '[NARRATOR] Hello world.').map((w) => w.word), ['Hello', 'world.']);
});

test('WAV extensible 32-bit decodes correctly; mixer resamples and rejects missing inputs', () => {
  const dir = tmp();
  const frames = 480;
  const buf = Buffer.alloc(68 + frames * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(40, 16);
  buf.writeUInt16LE(0xfffe, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(48000, 24);
  buf.writeUInt32LE(192000, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(32, 34);
  buf.writeUInt16LE(1, 44); // SubFormat: integer PCM
  buf.write('data', 60);
  buf.writeUInt32LE(frames * 4, 64);
  for (let i = 0; i < frames; i++) buf.writeInt32LE(2 ** 30, 68 + i * 4);
  const src = path.join(dir, 'v48.wav');
  fs.writeFileSync(src, buf);
  assert.ok(Math.abs(readWavMono(src).samples[10] - 0.5) < 1e-6);

  const stem = path.join(dir, 's44.wav');
  writeStereoWav(stem, new Float32Array(441), new Float32Array(441));
  const out = path.join(dir, 'm.wav');
  mixStems({ stemPaths: [stem], voPath: src, outPath: out });
  const mixed = readWavMono(out);
  assert.equal(mixed.sampleRate, 44100);
  assert.equal(mixed.samples.length, 441);
  assert.throws(() => mixStems({ stemPaths: [path.join(dir, 'nope.wav')], outPath: out }), /not found/);
});

test('studio survives bad URLs and rejects cross-origin writes', async () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'index.html'), '<body></body>');
  const { server, port } = await startStudioServer(dir, { port: 0 });
  const request = (pathname, { method = 'GET', headers = {}, body } = {}) =>
    new Promise((resolve, reject) => {
      const req = http.request({ host: '127.0.0.1', port, path: pathname, method, headers, agent: false }, (res) => {
        res.resume();
        resolve(res.statusCode);
      });
      req.on('error', reject);
      req.end(body);
    });
  try {
    assert.equal(await request('/%E0%A4%A'), 400);
    assert.equal(await request('/', { headers: { Host: 'evil.example' } }), 403);
    const body = JSON.stringify(storyboard());
    const post = (headers) => request('/__cme_storyboard', { method: 'POST', headers, body });
    assert.equal(await post({ 'Content-Type': 'text/plain' }), 403);
    assert.equal(await post({ 'Content-Type': 'application/json', Origin: 'http://evil.example' }), 403);
    assert.equal(await post({ 'Content-Type': 'application/json' }), 200);
    await assert.rejects(startStudioServer(dir, { port }), /already in use/);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

test('compile backs up a hand-authored page before replacing it', () => {
  const out = path.join(tmp(), 'index.html');
  fs.writeFileSync(out, '<p>mine</p>');
  const html = compileStoryboardToHtml(storyboard());
  const backup = writeCompiledHtml(out, html);
  assert.equal(fs.readFileSync(backup, 'utf8'), '<p>mine</p>');
  assert.equal(writeCompiledHtml(out, html), null);
});
