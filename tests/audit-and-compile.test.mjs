import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { auditSourceFile, stripJsComments } from '../scripts/audit-anti-ppt.mjs';
import { validateStoryboard, compileStoryboardToHtml } from '../scripts/compile-storyboard.mjs';
import { generateAeExtendScript } from '../scripts/export-ae.mjs';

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
});
