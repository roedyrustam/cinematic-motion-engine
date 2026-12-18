import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { auditSourceFile, stripJsComments } from '../scripts/audit-anti-ppt.mjs';
import { validateStoryboard, compileStoryboardToHtml } from '../scripts/compile-storyboard.mjs';
import { generateAeExtendScript } from '../scripts/export-ae.mjs';
import { startStudioServer } from '../scripts/studio-server.mjs';
import { calculateSafeWorkers } from '../scripts/export-video.mjs';

test('stripJsComments removes comments without breaking URLs in strings', () => {
  const src = `const u = "https://example.com"; // Math.random()\n/* Date.now() */\nconst ok = 1;`;
  const stripped = stripJsComments(src);
  assert.ok(stripped.includes('https://example.com'));
  assert.ok(!stripped.includes('Math.random()'));
  assert.ok(!stripped.includes('Date.now()'));
});

test('auditSourceFile catches real violations and ignores comments', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cme-audit-test-'));
  try {
    const cleanFile = path.join(tmpDir, 'clean.html');
    fs.writeFileSync(
      cleanFile,
      `<!DOCTYPE html><html><head><style>.h{font-size:100px;}</style></head><body>
      <div id="stage"><div id="world"><svg><circle cx="10" cy="10" r="5"/></svg><div id="dom" style="background-image:linear-gradient(#000,#111)"></div></div></div>
      <script>
        // Math.random() inside a comment must be ignored!
        /* new Date() inside block comment must be ignored! */
        const tl = gsap.timeline();
        window.OPENER = { seek(t){}, async seekFrame(t){} };
      </script></body></html>`,
      'utf8'
    );
    const cleanRes = auditSourceFile(cleanFile);
    assert.equal(cleanRes.status, 'PASS');

    const badFile = path.join(tmpDir, 'bad.html');
    fs.writeFileSync(
      badFile,
      `<!DOCTYPE html><html><head><style>@keyframes spin { from{} to{} }</style></head><body>
      <section class="scene"></section><section class="scene"></section><section class="scene"></section>
      <div style="font-size:14px">Too small</div>
      <script>const x = Math.random(); const d = new Date();</script></body></html>`,
      'utf8'
    );
    const badRes = auditSourceFile(badFile);
    assert.equal(badRes.status, 'FAIL');
    assert.ok(badRes.violations.some((v) => v.includes('Law 1')));
    assert.ok(badRes.violations.some((v) => v.includes('Law 2')));
    assert.ok(badRes.violations.some((v) => v.includes('Law 3')));
    assert.ok(badRes.violations.some((v) => v.includes('Law 6')));
    assert.ok(badRes.violations.some((v) => v.includes('Law 8')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('compileStoryboardToHtml produces 8-Law PASS HTML and export-ae produces valid ExtendScript', () => {
  const sb = {
    title: 'Unit Test Launch',
    style: 'bento-saas-pro',
    ratio: '16x9',
    duration: 9.0,
    fps: 60,
    beats: [
      { id: 'b1', at: 0.1, duration: 2.8, wx: 960, wy: 540, kicker: '[01]', headline: 'HERO ONE', sub: 'Fast and clean.' },
      { id: 'b2', at: 3.2, duration: 2.8, wx: 2920, wy: 540, kicker: '[02]', metric: { from: 0, to: 60, suffix: ' FPS' }, card: 'GPU READY', transition: 'flashCut', shake: true },
      { id: 'b3', at: 6.2, duration: 2.8, wx: 4880, wy: 540, kicker: '[03]', headline: 'SHIPPED', transition: 'chromaticPulse' }
    ]
  };
  const check = validateStoryboard(sb);
  assert.equal(check.valid, true);

  const html = compileStoryboardToHtml(sb, { hasAudioFrames: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cme-compile-test-'));
  try {
    const outHtml = path.join(tmpDir, 'index.html');
    fs.writeFileSync(outHtml, html, 'utf8');
    const audit = auditSourceFile(outHtml);
    assert.equal(audit.status, 'PASS', `Compiled HTML audit failed: ${audit.violations.join('; ')}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const jsx = generateAeExtendScript(sb);
  assert.ok(jsx.includes('app.project.items.addComp'));
  assert.ok(jsx.includes('Cam_Controller'));
  assert.ok(jsx.includes('60 FPS'));
  assert.ok(jsx.includes('GPU READY'));
});

test('compileStoryboardToHtml wires shapeWipe, irisWipe, whisper captions, BPM and MOOD', () => {
  const sb = {
    title: 'IR Parity Shorts',
    style: 'bento-saas-pro',
    ratio: '9x16',
    duration: 9.0,
    fps: 60,
    bpm: 132,
    mood: 'cyber',
    beats: [
      { id: 'b1', at: 0.1, duration: 2.8, wx: 540, wy: 960, headline: 'HOOK' },
      { id: 'b2', at: 3.1, duration: 2.8, wx: 1800, wy: 960, headline: 'WIPE', transition: 'shapeWipe' },
      { id: 'b3', at: 6.1, duration: 2.8, wx: 3060, wy: 960, headline: 'IRIS', transition: 'irisWipe' }
    ]
  };
  const html = compileStoryboardToHtml(sb, { hasWhisper: true, hasAudio: true });
  assert.ok(html.includes('CME.transitions.shapeWipe'));
  assert.ok(html.includes('CME.transitions.irisWipe'));
  const irisInIdx = html.indexOf('open: true');
  const irisOutIdx = html.indexOf('open: false');
  assert.ok(irisInIdx > 0 && irisOutIdx > irisInIdx, 'irisWipe overlay must expand (open: true) before revealing (open: false)');
  assert.ok(html.includes('id="cme-wipe"'));
  assert.ok(html.includes('id="cme-captions"'));
  assert.ok(html.includes('CME.ui.viralCaptions'));
  assert.ok(html.includes('BPM: 132'));
  assert.ok(html.includes('MOOD: "cyber"'));
  assert.ok(html.includes("AUDIO_URL: './audio.wav'"));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cme-ir-parity-'));
  try {
    const outHtml = path.join(tmpDir, 'index.html');
    fs.writeFileSync(outHtml, html, 'utf8');
    const audit = auditSourceFile(outHtml);
    assert.equal(audit.status, 'PASS', `IR parity HTML failed audit: ${audit.violations.join('; ')}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('validateStoryboard rejects unsafe beat IDs and export-ae escapes newlines', () => {
  const bad = {
    title: 'Bad ID',
    duration: 5,
    beats: [{ id: "b1');alert(1)//", at: 0, wx: 100, wy: 100, headline: 'NO' }]
  };
  const check = validateStoryboard(bad);
  assert.equal(check.valid, false);
  assert.ok(check.errors.some((e) => e.includes('invalid id')));

  const jsx = generateAeExtendScript({
    title: 'Multiline',
    duration: 5,
    beats: [{ id: 'b1', at: 0, wx: 960, wy: 540, headline: 'LINE ONE\nLINE TWO' }]
  });
  assert.ok(jsx.includes('LINE ONE\\rLINE TWO'));
  assert.ok(!jsx.includes('LINE ONE\nLINE TWO'));
});

test('startStudioServer blocks path traversal and validates HTTP Range headers', async () => {
  const tmpParent = fs.mkdtempSync(path.join(os.tmpdir(), 'cme-studio-test-'));
  const appDir = path.join(tmpParent, 'app');
  const siblingDir = path.join(tmpParent, 'app-secret');
  fs.mkdirSync(appDir, { recursive: true });
  fs.mkdirSync(siblingDir, { recursive: true });
  fs.writeFileSync(path.join(appDir, 'sample.txt'), '0123456789', 'utf8');
  fs.writeFileSync(path.join(siblingDir, 'secret.txt'), 'TOP_SECRET', 'utf8');

  const { server, port } = await startStudioServer(appDir, { port: 0 });
  try {
    const travRes = await fetch(`http://127.0.0.1:${port}/../app-secret/secret.txt`);
    assert.equal(travRes.status, 404);

    const okRange = await fetch(`http://127.0.0.1:${port}/sample.txt`, { headers: { Range: 'bytes=2-5' } });
    assert.equal(okRange.status, 206);
    assert.equal(await okRange.text(), '2345');

    const suffixRange = await fetch(`http://127.0.0.1:${port}/sample.txt`, { headers: { Range: 'bytes=-3' } });
    assert.equal(suffixRange.status, 206);
    assert.equal(await suffixRange.text(), '789');

    const badRange = await fetch(`http://127.0.0.1:${port}/sample.txt`, { headers: { Range: 'bytes=999-1000' } });
    assert.equal(badRange.status, 416);

    const nanRange = await fetch(`http://127.0.0.1:${port}/sample.txt`, { headers: { Range: 'bytes=abc-def' } });
    assert.equal(nanRange.status, 416);
  } finally {
    await new Promise((r) => server.close(r));
    fs.rmSync(tmpParent, { recursive: true, force: true });
  }
});

test('calculateSafeWorkers caps tabs by resolution and available memory', () => {
  const gb = 1024 * 1024 * 1024;
  assert.equal(calculateSafeWorkers({ scalePreset: '1080p', freeMemBytes: 16 * gb, cpuCount: 8 }), 4);
  assert.equal(calculateSafeWorkers({ scalePreset: '1440p', freeMemBytes: 16 * gb, cpuCount: 8 }), 3);
  assert.equal(calculateSafeWorkers({ scalePreset: '4k', freeMemBytes: 16 * gb, cpuCount: 8 }), 2);
  assert.equal(calculateSafeWorkers({ scalePreset: '4k', freeMemBytes: 1 * gb, cpuCount: 8 }), 1);
  assert.equal(calculateSafeWorkers({ requestedWorkers: 3, scalePreset: '4k', freeMemBytes: 1 * gb, cpuCount: 8 }), 3);
});

test('startStudioServer serves and recompiles storyboard.json via /__cme_storyboard', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cme-inspector-test-'));
  const sb = {
    title: 'Inspector Test',
    duration: 6,
    ratio: '16x9',
    beats: [{ id: 'b1', at: 0.1, duration: 2.5, wx: 960, wy: 540, headline: 'HELLO IR' }]
  };
  fs.writeFileSync(path.join(tmpDir, 'storyboard.json'), JSON.stringify(sb, null, 2), 'utf8');

  const { server, port } = await startStudioServer(tmpDir, { port: 0 });
  try {
    const getRes = await fetch(`http://127.0.0.1:${port}/__cme_storyboard`);
    assert.equal(getRes.status, 200);
    const loaded = await getRes.json();
    assert.equal(loaded.title, 'Inspector Test');

    const badRes = await fetch(`http://127.0.0.1:${port}/__cme_storyboard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Broken', duration: 0, beats: [] })
    });
    assert.equal(badRes.status, 400);

    const updated = {
      ...sb,
      title: 'Inspector Updated',
      foleyEvents: [{ at: 0.5, type: 'whoosh' }]
    };
    const postRes = await fetch(`http://127.0.0.1:${port}/__cme_storyboard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });
    assert.equal(postRes.status, 200);
    const postJson = await postRes.json();
    assert.equal(postJson.ok, true);
    assert.ok(fs.existsSync(path.join(tmpDir, 'index.html')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'foley-events.json')));
    assert.ok(fs.readFileSync(path.join(tmpDir, 'index.html'), 'utf8').includes('Inspector Updated'));
  } finally {
    await new Promise((r) => server.close(r));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
