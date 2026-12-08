import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ASSETS_DIR } from '../scripts/lib/meta.mjs';

function loadCmeCore() {
  const code = fs.readFileSync(path.join(ASSETS_DIR, 'cme-core.js'), 'utf8');
  const sandbox = { globalThis: {} };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox);
  return sandbox.CME;
}

test('CME v7.0.0 metadata & 16 complete broadcast style palettes', () => {
  const CME = loadCmeCore();
  assert.equal(CME.version, '7.0.0');
  assert.equal(CME.THEME_IDS.length, 16);
  for (const id of CME.THEME_IDS) {
    const t = CME.THEMES[id];
    assert.ok(t.bg && t.ink && t.accent && t.secondary, `Theme ${id} missing required color tokens`);
    assert.ok(t.motion && typeof t.motion.stiffness === 'number', `Theme ${id} missing motion config`);
  }
});

test('mulberry32 determinism & createSpeedRampTable strict monotonicity', () => {
  const CME = loadCmeCore();
  const r1 = CME.mulberry32(12345);
  const r2 = CME.mulberry32(12345);
  for (let i = 0; i < 10; i++) {
    assert.equal(r1(), r2());
  }

  const D = CME.createSpeedRampTable(8.0, (t) => (t > 2 && t < 3 ? 5.0 : 0.7));
  let prev = -1;
  for (let t = 0; t <= 8.0; t += 0.25) {
    const val = D(t);
    assert.ok(val > prev, `D(${t})=${val} must be strictly greater than ${prev}`);
    prev = val;
  }
});

test('createSpring converges to targetPos & quantizeTime steps deterministically', () => {
  const CME = loadCmeCore();
  const spring = CME.createSpring({ stiffness: 180, damping: 18, initialPos: 0, targetPos: 1 });
  assert.equal(spring(0), 0);
  assert.ok(Math.abs(spring(4.0) - 1.0) < 0.005);
  assert.equal(CME.quantizeTime(1.29, 12), 15 / 12);
  assert.equal(CME.quantizeTime(1.29, 0), 1.29);
});

test('rig.solveIK reaches target within arm length constraints', () => {
  const CME = loadCmeCore();
  const res = CME.rig.solveIK(0, 0, 70, 40, 56, 56, -1);
  assert.ok(Math.abs(res.endX - 70) < 0.05);
  assert.ok(Math.abs(res.endY - 40) < 0.05);
});

test('compileVisemeFrames filters by speaker, applies lead-in, and sampleVisemePose interpolates smoothly', () => {
  const CME = loadCmeCore();
  const words = [
    { word: 'Halo', start: 0.5, end: 0.9, speaker: 'ALICE' },
    { word: 'Dunia', start: 1.5, end: 2.0, speaker: 'BOB' }
  ];
  const aliceFrames = CME.compileVisemeFrames(words, 3.0, 60, { speaker: 'ALICE', leadInMs: 35 });
  const bobFrames = CME.compileVisemeFrames(words, 3.0, 60, { speaker: 'BOB', leadInMs: 35 });

  assert.notEqual(aliceFrames[Math.floor(0.5 * 60)], 'REST');
  assert.equal(aliceFrames[Math.floor(1.6 * 60)], 'REST');
  assert.equal(bobFrames[Math.floor(0.6 * 60)], 'REST');
  assert.notEqual(bobFrames[Math.floor(1.6 * 60)], 'REST');

  const pose = CME.rig.sampleVisemePose(aliceFrames, 0.55, { fps: 60, blendFrames: 2, rmsBoost: 0.5 });
  assert.ok(pose.open >= 0.02 && pose.open <= 1.15);
  assert.ok(pose.width > 0);
});

test('planBeatsFromVO maps PARA breath gaps cleanly', () => {
  const CME = loadCmeCore();
  const beats = CME.planBeatsFromVO(
    [
      { id: 'p1', start: 0.2, end: 2.4 },
      { id: 'p2', start: 3.0, end: 5.5 }
    ],
    [],
    { duration: 6.0 }
  );
  assert.deepEqual(beats, [0.2, 2.67]);
});
