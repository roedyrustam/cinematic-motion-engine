---
name: cme-cartoon-puppet-rig
description: "Articulated 2D SVG cartoon puppet rigging v4.0 — nested pivot proxies J(el, tx, ty), parametric walk/idle/gesture cycles, Anti-Miniature living stage laws (zoom 1.08–1.95, >=10 props, zero stage captions), 8-sprite head generator, and 10-viseme syllable lip-sync / Rigging karakter kartun 2D SVG v4.0, sendi J(el, tx, ty), siklus jalan matematis, panggung hidup >=10 prop, dan lip-sync 10-viseme per suku kata."
author: "Roedy Rustam"
version: "4.0.0"
license: MIT
---

# CME Cartoon Puppet Rig & Living 2D Stage Animator (v4.0)

[English](#english) | [Bahasa Indonesia](#bahasa-indonesia) | [Orchestration & Integration](#orchestration--integration)

---

<a name="english"></a>
## English

### Overview & Theatrical Stage Mandate
`cme-cartoon-puppet-rig` powers **Mode 3 (`kartun-panggung`)** of the **Cinematic Motion Engine v4.0**, turning pure vector SVG illustrations and optional character sprites into living 2D/2.5D theatrical animations with hierarchical limb rigs, mathematical walk/idle cycles, periodic blinks, and multi-syllable 10-viseme lip-sync.

### 1. The 5 Non-Negotiable Laws of `kartun-panggung`
1. **Zero Floating Captions on Stage**: Never render subtitle boxes, headline banners, or bullet points in the sky. Any text inside a cartoon stage must be **100% diegetic** (`class="diegetic"`, `<= 3` words printed on a market stall, chalkboard, crate, or road sign).
2. **Anti-Miniature Camera Framing (`zoom 1.08 .. 1.95`)**:
   - Clamp `#camera-rig` scale strictly within `[1.08, 1.95]` so characters occupy `35%–65%` of stage height. Tiny stick figures at `zoom < 1.0` are forbidden.
3. **Minimum 10 Simultaneous Motion Loops (`>= 10` Living Props)**:
   - Every stage must drive at least **10 deterministic functions of `tl.time()`** simultaneously (character breathing, arm gestures, blink cycle, mouth visemes, drifting clouds, swaying tree canopies, swinging lanterns, rising steam, foreground grass, ambient birds/particles).
4. **Strict Separation of Static Placement `<g>` and Animated Joint `<g>`**:
   - Never animate `transform` directly on a `<g>` that also holds its initial `(x, y)` parent offset. Wrap every limb in a static coordinate placement group:
   ```xml
   <!-- Static shoulder placement at (52, -132) -->
   <g transform="translate(52, -132)">
     <!-- Animated joint pivoting cleanly around (0, 0) via CME.J() -->
     <g id="char-arm-r">
       <rect x="-14" y="0" width="28" height="112" rx="14" fill="#F4A261" />
       <g transform="translate(0, 100)">
         <g id="char-forearm-r">
           <rect x="-11" y="0" width="22" height="92" rx="11" fill="#F4A261" />
         </g>
       </g>
     </g>
   </g>
   ```
5. **100% Frame-Deterministic Cycles**: Blink intervals (`(t % 2.8) > 2.66`), walk phases, and mouth visemes must be pure functions of `t` so `window.OPENER.seekFrame(t)` renders identically across parallel workers.

---

### 2. Implementation Recipes (`cme-core.js` v4.0 + `kepala-ekspresi.py`)

#### A. Articulated Joint Proxies & Parametric Walk Cycle
```javascript
const rig = {
  root: CME.J('#char-root', 0, 0),
  torso: CME.J('#char-torso', 0, 0),
  head: CME.J('#char-head', 0, 0),
  armL: CME.J('#char-arm-l', 0, 0),
  armR: CME.J('#char-arm-r', 0, 0),
  legL: CME.J('#char-leg-l', 0, 0),
  legR: CME.J('#char-leg-r', 0, 0),
  kneeL: CME.J('#char-knee-l', 0, 0),
  kneeR: CME.J('#char-knee-r', 0, 0)
};

function updateCharacter(t) {
  if (t < 3.5) {
    rig.root.tx = t * 78;
    CME.updateWalkCycle(rig, t, 2.6, 26); // Drives legs, knees, arms, torso bob & head nod
  } else {
    rig.root.tx = 3.5 * 78;
    rig.legL.r = 0;
    rig.legR.r = 0;
    rig.torso.ty = Math.sin(t * 3.2) * 3;
    rig.armR.r = -52 + Math.sin(t * 6.4) * 18; // Expressive dialogue gesture
  }
}
```

#### B. 60fps Multi-Syllable 10-Viseme Lip-Sync (`A, E, I, O, U, MBP, FV, LN, WQ, REST`)
Unlike naive 1-shape-per-word lip-sync, `CME.compileVisemeFrames` breaks Indonesian and English words into phonetic syllables and compiles a frame-indexed 60fps lookup table:
```javascript
const visemeFrames = CME.compileVisemeFrames(window.WHISPER_WORDS, DURATION, FPS);

// Inside timeline onUpdate(t) & seek(t):
const frameIdx = Math.min(visemeFrames.length - 1, Math.floor(t * FPS));
CME.applyVisemeAt('#char-mouth', visemeFrames[frameIdx], { baseWidth: 28, baseOpen: 32 });
```

#### C. Generating 8 Raster Expression Sprites + Vector Viseme Rig
When given a transparent character head PNG (`tokoh.png`), generate 8 alpha-aligned sprites (`neutral`, `blink`, `talk-small`, `talk-wide`, `talk-o`, `happy`, `surprised`, `focused`) plus `viseme-rig.svg`:
```bash
python scripts/kepala-ekspresi.py ./tokoh.png ./heads
```

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Lima Hukum Panggung Kartun Hidup
`cme-cartoon-puppet-rig` menggerakkan panggung cerita 2D penuh warna (`starter-explainer-panggung.html`) tanpa kotak teks melayang:
1. **Nol Teks Subtitle di Langit/Layar**: Semua tulisan wajib bersifat **diegetik** (`class="diegetic"`, maksimal 3 kata tercetak pada papan warung, rambu, atau kotak properti).
2. **Hukum Anti-Miniatur (`zoom 1.08 .. 1.95`)**: Kamera `#camera-rig` dikunci pada rentang zoom `1.08x` hingga `1.95x` agar ekspresi wajah dan gestur tangan karakter terbaca jelas.
3. **Minimal 10 Elemen Hidup Bergerak Serentak**: Gabungkan napas tubuh, ayunan tangan, kedipan mata periodik, bentuk mulut berbicara, awan bergerak, pohon melambai, lentera berayun, uap kopi, hingga rumput latar depan.
4. **Pemisahan Grup Posisi Statis & Grup Sendi `CME.J()`**: Bungkus setiap anggota tubuh di dalam `<g transform="translate(X,Y)">` statis, lalu gerakkan elemen anak `<g id="char-arm-r">` menggunakan `CME.J()` agar titik poros (*pivot*) tidak pernah bergeser liar.
5. **Lip-Sync 10-Viseme per Suku Kata**: Gunakan `CME.compileVisemeFrames()` bersama output `cme.mjs whisper` untuk memecah kata Bahasa Indonesia maupun Inggris menjadi suku kata fonetik (`A, E, I, O, U, MBP, FV, LN, WQ, REST`) yang halus di 60fps.

---

## Orchestration & Integration

- **Receives Routing From**: `cinematic-motion-engine` (Master Orchestrator) when Mode 3 (`panggung`) is selected.
- **Pairs With**:
  - `cme-audio-reactive-foley`: Uses voiceover `SEG` intervals, Whisper syllable visemes, and procedural ambient/foley stems.
  - `cme-broadcast-renderer`: Audited by `audit-anti-ppt.mjs` (Law 7 `J()` rig check) and `snap-contact-sheet.mjs` (`>= 10` rigged props check & multi-ratio stage scaling).
  - `svg-animation-motion-expert`: Shares clean vector topology and After Effects MCP shape-layer bridging ([references/kartun-panggung-and-ae-bridge.md](../../references/kartun-panggung-and-ae-bridge.md)).
