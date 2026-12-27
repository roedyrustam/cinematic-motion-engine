---
name: cme-camera-rigs-3d
description: "Spatial #world camera rigs for Cinematic Motion Engine: 16 material styles and brand kit, into/settle/look/home flights, deterministic motion blur, portal zoom, trauma shake, 2.5D parallax, camera-synced Three.js/WebGPU, speed ramps and video plates. Use when choreographing camera movement, layout, visual style or 3D backgrounds. Gunakan untuk gerak kamera, gaya visual, parallax, dan latar 3D."
license: MIT
metadata:
  author: "Roedy Rustam"
  version: "8.0.0"
---

# CME Camera Rigs & 3D WebGPU Spatial Director (v8.0)

## When to Use / Kapan Dipakai
- Placing landmarks on `#world` and flying the camera between beats.
- Choosing or switching a material style, brand kit, parallax layers or a Three.js/WebGPU backdrop.

| Not this skill | Use instead |
| :--- | :--- |
| Text animation | `cme-kinetic-typography` |
| Character rigs and lip-sync | `cme-cartoon-puppet-rig` |

## Engine Location / Lokasi Engine
All commands need the engine that ships in the sibling skill `cinematic-motion-engine`. Set `CME` once, replacing `<this-skill-dir>` with the folder that holds this `SKILL.md`:
```bash
CME="<this-skill-dir>/../cinematic-motion-engine"
node "$CME/scripts/cme.mjs" doctor
```
Run `npm install` inside `$CME` (or the repository root) once if `doctor` or `snap` cannot load `puppeteer-core`.

---

<a name="english"></a>
## English

### Overview & Spatial Philosophy
`cme-camera-rigs-3d` eliminates slide-deck fades by anchoring every visual landmark at physical 2D/3D coordinates inside a unified `#world` canvas (`4720x3880`, `inset: -1400px`) and flying a single inertial camera rig across them with deterministic tweened SVG motion blur, damped impact trauma shake, 2.5D multi-plane parallax, 16 material atmosphere overlays, and monotonic $D(t)$ shader integration.

### 1. Canonical `#world` DOM + WebGL/WebGPU Topology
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
    <canvas id="gl" width="1920" height="1080"></canvas>
    <div id="world">
      <div id="world-grid"></div>
      <div id="dom">
        <div class="landmark" style="left: 180px; top: 260px;" data-wx="960" data-wy="540">Beat 1</div>
        <div class="landmark" style="left: 2180px; top: 220px;" data-wx="2880" data-wy="520">Beat 2</div>
      </div>
    </div>
  </div>
  <div id="light-leak"></div>
</div>
```

### 2. Physical Camera Flight, Deterministic Blur & 16 Material Styles
`CME.createCameraRig` tracks `lastTarget` and drives `#mb-world-node` via GSAP-tweened `blurState` instead of `tl.call()`, guaranteeing 100% deterministic motion blur during multi-worker headless capture and random `seek(t)` scrubbing:
1. **`into(tl, at, wx, wy, z, rot, dur)`**: Exponential whip-pan (`expo.in`), proportional blur calculated from `target - lastTarget`.
2. **`settle(tl, at, wx, wy, z, rot, dur)`**: Elastic arrival (`expo.out`), deterministically tweening blur back to `0 0` (`filter: none`).
3. **`look(tl, at, wx, wy, z, dur, rot)`**: Subtle rostrum drift (`sine.inOut`).
4. **`home(tl, at, dur)`**: Smooth wide pullback (`power3.inOut`) to origin.
5. **`camTo` / `camThrough` / `shake`**: Element zoom, Z-portal punch, and damped harmonic impact shake.
6. **`CME.mountAtmosphere(styleId)` & `CME.applyBrandKit(brand)`**: Mounts atmospheric textures for all 16 styles, emits `cme:themechange` on live switches, and applies custom brand kits.
7. **`CME.syncThreeCamera` & `CME.createParallaxRig`**: Keeps Three.js 3D backdrops and multi-depth layers (`0.25x..1.28x`) synchronized with `#world` across every beat.

### 3. Monotonic Speed-Ramp Integral $D(t)$, Quantized Time & Video Plates
```javascript
const D = CME.createSpeedRampTable(DURATION, (t) => (t > 2.6 && t < 3.2 ? 4.5 : 0.7));
const clips = CME.createClipRegistry();

function render3D(t) {
  const theme = CME.getActiveTheme();
  const qt = CME.quantizeTime(t, theme.motion.steppedFps);
  const d = D(qt);
  const audio = CME.sampleAudio(t);
  CME.syncThreeCamera(camera3D, camera.cam, { baseZ: 12, parallax: 0.0042, zoomStrength: 3.2 });
  mesh.rotation.y = d * 0.55;
  mesh.scale.setScalar(1 + audio.bass * 0.16);
  renderer.render(scene, camera3D);
}
```

---

## Done When / Selesai Jika
- [ ] `audit --strict` passes.
- [ ] `snap --strict` exits 0 and settled frames report `blur=0 0`.

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Geometri Spasial `#world` v8.0
`cme-camera-rigs-3d` menggantikan perpindahan slide statis dengan kanvas dunia kontinu `#world` dan rig kamera fisik ber-inersia:
1. **Pola Terbang 4-Fase Deterministik**: `into` $\rightarrow$ `settle` $\rightarrow$ `look` $\rightarrow$ `home`. Blur arah SVG (`#mb-world`) digerakkan lewat tween GSAP `blurState` berbasis `lastTarget` sehingga aman saat *random seek* atau render multi-tab.
2. **16 Gaya Material + `Brand Kit` + Sinkronisasi 3D**: Gunakan `CME.applyTheme()`, `CME.mountAtmosphere()`, `CME.applyBrandKit()`, `CME.syncThreeCamera()`, dan `CME.createParallaxRig()` agar latar 3D, lapisan 2.5D, dan DOM bergerak menyatu di seluruh beat.
3. **Integral Kecepatan Monoton $D(t)$ & Video Plate**: Gunakan `CME.createSpeedRampTable()`, `CME.quantizeTime()`, dan `CME.createClipRegistry()` untuk pergerakan shader WebGL/WebGPU serta sinkronisasi video plate frame-akurat.

---

## Orchestration & Integration

- **Receives Routing From**: `cinematic-motion-engine` and `cme-motion-director`.
- **Pairs With**: `cme-kinetic-typography`, `cme-audio-reactive-foley`, `cme-broadcast-renderer`, `web-3d-graphics-expert`, and `glsl-shader-expert`.
