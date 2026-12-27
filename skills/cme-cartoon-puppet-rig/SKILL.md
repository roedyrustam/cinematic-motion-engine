---
name: cme-cartoon-puppet-rig
description: "Articulated 2D SVG cartoon puppet rigging for Cinematic Motion Engine: J() joint proxies, two-bone IK, follow-through and squash-stretch, eye tracking, head sprite generator and multi-speaker 10-viseme lip-sync on a living 2.5D stage. Use for cartoon, character animation, puppet dialogue or kids explainer requests. Gunakan untuk animasi kartun, karakter, dialog boneka, dan lip-sync."
license: MIT
metadata:
  author: "Roedy Rustam"
  version: "8.0.0"
---

# CME Cartoon Puppet Rig & Living 2D Stage Animator (v8.0)

## When to Use / Kapan Dipakai
- Cartoon or character-driven stories (`--mode=panggung`).
- Rigging limbs, eyes and mouths, or syncing dialogue to speakers.

| Not this skill | Use instead |
| :--- | :--- |
| Typography-led videos | `cme-kinetic-typography` |
| Generating dialogue audio | `cme-audio-reactive-foley` |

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

### Overview & Theatrical Stage Mandate
`cme-cartoon-puppet-rig` powers **Mode 4 (`kartun-panggung`)** of **Cinematic Motion Engine v8.0**, turning layered cel-shaded SVG characters and 2.5D parallax stages (`0.25x..1.28x`) into expressive animated shorts with 2-Bone Analytical IK, follow-through secondary motion, eye pupil tracking, and co-articulated multi-speaker 10-viseme lip-sync.

### 1. The 5 Non-Negotiable Laws of `kartun-panggung`
1. **Zero Floating Captions on Stage**: All text inside a cartoon stage must be **100% diegetic** (`class="diegetic"`, `<= 3` words printed on a sign, crate, or newspaper).
2. **Anti-Miniature Camera Framing (`zoom 1.08 .. 1.95`)**: Clamp `#camera-rig` scale within `[1.08, 1.95]` so characters fill `35%–65%` of stage height.
3. **Minimum 10 Simultaneous Motion Loops (`>= 10` Living Props)**: Drive at least **10 deterministic functions of `tl.time()`** simultaneously.
4. **Strict Separation of Static Placement `<g>` and Animated Joint `<g>`**: Wrap every limb in a static `<g transform="translate(x, y)">` placement group before binding `CME.J()`.
5. **100% Frame-Deterministic Cycles**: Blink intervals, walk cycles, IK targets, follow-through lag, and visemes must be pure functions of `t`.

---

### 2. Implementation Recipes (`cme-core.js` v8.0 + `kepala-ekspresi.py`)

#### A. Articulated Joint Proxies, 2-Bone Analytical IK & Follow-Through Physics
```javascript
const ikR = CME.rig.solveIK(0, 0, gestureX, gestureY, 56, 56, -1);
joints.armR.r = ikR.angle1;
joints.forearmR.r = ikR.angle2;

// Trailing scarf / hair secondary motion:
joints.scarf.r = CME.physics.followThrough(t, (tt) => Math.sin(tt * 14) * 6, { lag: 0.1, amp: 1.0 });

// Pupil eye tracking:
CME.rig.lookAt('.char-pupil', 3.2, -0.5, 4.5);
```

#### B. Multi-Speaker Co-Articulated 10-Viseme Lip-Sync (`sampleVisemePose` + `renderVisemeMouth`)
```javascript
// Filter speaker tracks with 35ms natural visual lead-in:
const heroFrames = CME.compileVisemeFrames(window.WHISPER_WORDS, DURATION, FPS, {
  speaker: 'HERO',
  leadInMs: 35
});

// Inside updateLivingStage(t):
const audio = CME.sampleAudio(t);
const pose = CME.rig.sampleVisemePose(heroFrames, t, {
  fps: FPS,
  blendFrames: 2,
  rmsBoost: audio.mid
});
CME.rig.renderVisemeMouth('#hero-mouth', pose, { baseWidth: 20, baseOpen: 22 });
```

#### C. Generating 8 Raster Expression Sprites + Vector Viseme Rig
```bash
python "$CME/scripts/kepala-ekspresi.py" ./tokoh.png ./heads
```

---

## Done When / Selesai Jika
- [ ] `audit --strict` passes.
- [ ] `snap --strict` exits 0 with at least 10 moving props and no floating captions on the contact sheet.

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Lima Hukum Panggung Kartun Hidup (v8.0)
`cme-cartoon-puppet-rig` menggerakkan panggung cerita 2.5D (`starter-explainer-panggung.html`):
1. **Nol Teks Subtitle Melayang**: Semua tulisan wajib **diegetik** (`class="diegetic"`).
2. **Hukum Anti-Miniatur (`zoom 1.08 .. 1.95`)** & **Minimal 10 Elemen Hidup Bergerak Serentak**.
3. **2-Bone Analytical IK (`CME.rig.solveIK`) & Fisika Sekunder (`CME.physics.followThrough`, `squashStretch`, `anticipate`, `bounceLand`)**: Memberi bobot fisik alami pada tangan, syal, rambut, dan gerakan karakter.
4. **Lip-Sync 10-Viseme Ko-Artikulasi Multi-Pembicara**: Gunakan `CME.compileVisemeFrames(..., { speaker, leadInMs: 35 })` dan `CME.rig.sampleVisemePose()` bersama `CME.rig.renderVisemeMouth()` agar transisi mulut (rongga, gigi, lidah) menyatu mulus pada 60fps.

---

## Orchestration & Integration

- **Receives Routing From**: `cinematic-motion-engine` and `cme-motion-director`.
- **Pairs With**: `cme-audio-reactive-foley`, `cme-broadcast-renderer`, and `svg-animation-motion-expert`.
