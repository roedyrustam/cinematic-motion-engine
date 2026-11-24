---
name: cme-camera-rigs-3d
description: "Continuous spatial #world camera rigs v4.0 — 4-phase physical flight (into, settle, look, home), Z-axis portal zoom (camThrough), damped trauma shake, directional SVG motion blur, monotonic speed-ramp D(t), timeline <video> plates, and Three.js/WebGPU shaders / Rig kamera spasial #world v4.0, penerbangan 4-fase, portal zoom, trauma shake, blur arah SVG, kurva kecepatan monoton D(t), dan shader Three.js/WebGPU."
author: "Roedy Rustam"
version: "4.0.0"
license: MIT
---

# CME Camera Rigs & 3D WebGPU Spatial Director (v4.0)

[English](#english) | [Bahasa Indonesia](#bahasa-indonesia) | [Orchestration & Integration](#orchestration--integration)

---

<a name="english"></a>
## English

### Overview & Spatial Philosophy
`cme-camera-rigs-3d` eliminates slide-deck fades by anchoring every visual landmark at physical 2D/3D coordinates inside a unified `#world` canvas (`4720x3880`, `inset: -1400px`) and flying a single inertial camera rig across them with directional SVG motion blur, damped impact trauma shake, and monotonic $D(t)$ shader integration.

### 1. Canonical `#world` DOM + WebGL/WebGPU Topology
`<div id="world">` MUST wrap **both** `<canvas id="gl">` and `<div id="dom">` inside `<div class="safe" id="safe-wrap">`, while lens effects (`#light-leak`, `#grain-overlay`) sit outside `#world` inside `#stage`:
```html
<svg width="0" height="0" style="position:absolute">
  <defs>
    <filter id="mb-world" x="-8%" y="-8%" width="116%" height="116%">
      <feGaussianBlur id="mb-world-node" in="SourceGraphic" stdDeviation="0 0" />
    </filter>
  </defs>
</svg>

<div id="stage">
  <div class="safe" id="safe-wrap">
    <div id="world">
      <div id="world-grid"></div>
      <canvas id="gl" width="1920" height="1080"></canvas>
      <div id="dom">
        <div class="landmark" style="left: 180px; top: 260px;" data-wx="960" data-wy="540">Beat 1</div>
        <div class="landmark" style="left: 2180px; top: 220px;" data-wx="2880" data-wy="520">Beat 2</div>
      </div>
    </div>
  </div>
  <div id="light-leak"></div>
</div>
```

### 2. Physical Camera Flight, Portal Zoom & Trauma Shake (`CME.createCameraRig`)
Every spatial transition obeys a physical 4-beat cadence so typography never blurs while being read:
1. **`into(tl, at, wx, wy, z, rot, dur)`**: Exponential whip-pan departure (`expo.in`, `0.26s`), automatically attaching proportional `stdDeviation="dx dy"` directional blur.
2. **`settle(tl, at, wx, wy, z, rot, dur)`**: Elastic arrival (`expo.out`, `0.28s`), automatically resetting `stdDeviation="0 0"` and `filter: none` upon completion.
3. **`look(tl, at, wx, wy, z, dur, rot)`**: Subtle handheld/rostrum drift (`sine.inOut`, `1.8s–3.0s`) while viewers read the beat.
4. **`home(tl, at, dur)`**: Smooth wide pullback (`power3.inOut`) to `(0, 0, z=1)` for loop closure or overview.
5. **`camTo(tl, el, at, opts)`**: Auto-computes bounding center of any UI card/button and executes `into + settle`.
6. **`camThrough(tl, at, apertureWx, apertureWy, nextWx, nextWy, opts)`**: Punches `scale: 1 -> 11` straight through a letter counter (`O`, `0`) or window frame into the next landmark.
7. **`shake(tl, at, opts)`**: Deterministic damped harmonic impact shake (`CME.sampleTraumaShake`) on heavy slams.

```javascript
const { W, H, ratio, isClean } = CME.initStage({ defaultRatio: '16x9' });
const camera = CME.createCameraRig({ refW: 1920, refH: 1080 });

camera.look(tl, 0.10, 990, 520, 1.06, 2.4, -0.8);
camera.into(tl, 2.65, 2880, 520, 1.22, -3.2, 0.26);
camera.settle(tl, 2.91, 2880, 520, 1.04, 0, 0.28);
camera.shake(tl, 2.93, { dur: 0.28, ampX: 14, ampY: 10, ampRot: 0.7 });
camera.look(tl, 3.20, 2920, 500, 1.08, 2.2, 0.8);
```

### 3. Monotonic Speed-Ramp Integral $D(t)$ & Video Plate Registry
Never pass `t * speed(t)` to Three.js/WebGPU uniforms (deceleration makes `t * speed(t)` decrease and run backward!). Always precompute `D(t)`:
```javascript
const D = CME.createSpeedRampTable(DURATION, (t) => (t > 2.6 && t < 3.2 ? 4.5 : 0.7));
const clips = CME.createClipRegistry();
// Optional video plate: clips.register({ src: './plate.mp4', el: '#bg-video', startAt: 0 });

function render3D(t) {
  const d = D(t);
  const audio = CME.sampleAudio(t);
  mesh.rotation.y = d * 0.55;
  mesh.scale.setScalar(1 + audio.bass * 0.16);
  renderer.render(scene, camera3D);
}
```
And inside `window.OPENER.seekFrame(t)`:
```javascript
async seekFrame(t) {
  this.seek(t);
  await clips.sync(t, true);
  await new Promise((r) => requestAnimationFrame(r));
}
```

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Geometri Spasial `#world`
`cme-camera-rigs-3d` menggantikan perpindahan slide statis dengan kanvas dunia kontinu `#world` (`4720x3880`, `inset: -1400px`) yang membungkus `<canvas id="gl">` sekaligus `<div id="dom">`. Seluruh perpindahan antar-landmark dikendalikan oleh kamera fisik ber-inersia:
1. **Pola Terbang 4-Fase**: `into` (akselerasi cepat `expo.in` + aktivasi blur arah SVG `#mb-world`) $\rightarrow$ `settle` (pendaratan `expo.out` + pencopotan wajib `setWorldBlur(0,0)` agar teks tajam sempurna) $\rightarrow$ `look` (ayunan halus saat teks dibaca) $\rightarrow$ `home` (kembali ke koordinat awal).
2. **Transisi Portal & Getaran Fisik**: Gunakan `camera.camThrough()` untuk menembus lubang huruf (`0`, `O`) atau jendela UI, serta `camera.shake()` untuk getaran harmonik teredam saat angka besar menghantam panggung.
3. **Integral Kecepatan Monoton $D(t)$**: Gunakan `CME.createSpeedRampTable()` untuk menggerakkan partikel Three.js dan shader WebGPU (`CME.SHADERS`) agar gerakan tidak pernah melompat mundur saat kamera melambat.
4. **Sinkronisasi Video Plate**: Gunakan `CME.createClipRegistry()` saat memadukan rekaman layar atau latar video AI loop sehingga setiap frame terkunci presisi selama rendering `export-video.mjs`.

---

## Orchestration & Integration

- **Receives Routing From**: `cinematic-motion-engine` (Master Orchestrator) and `cme-motion-director` agent.
- **Pairs With**:
  - `cme-kinetic-typography`: Coordinates `settle()` blur removal with typographic `slam` / `wordMask` arrivals.
  - `cme-audio-reactive-foley`: Syncs `camera.into()` whip-pans with procedural `whoosh` SFX and `sampleAudio(t)` bass pulses.
  - `cme-broadcast-renderer`: Verified by `snap-contact-sheet.mjs` lingering-blur detector (fails if blur stays active on settled beats) and `CME.initStage()` 4-ratio reflow (`16:9`, `9:16`, `1:1`, `4:5`).
  - `web-3d-graphics-expert` & `glsl-shader-expert`: Extends `<canvas id="gl">` with custom WGSL/GLSL raymarching, signed-distance fields, and Three.js post-processing.
