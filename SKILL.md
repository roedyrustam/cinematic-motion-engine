---
name: cinematic-motion-engine
description: "Pro Broadcast Motion Graphics & Animated Short Studio Suite v6.0 — Natural Voice Studio (ElevenLabs/Gemini 2.5/OpenAI/Edge-TTS Multilingual + -16 LUFS mastering + multi-speaker 10-viseme lip-sync), 16 Broadcast Material Styles, kinetic typography, camera-synced 3D/WebGPU rigs, 2-Bone IK + cel-shaded 2.5D parallax cartoon stages, 9:16 viral shorts, True 3-Band FFT audio (7 moods) + 12 procedural foley SFX + auto-ducking mixer, 180° shutter motion blur, and 60fps/4K GPU video rendering. Use whenever the user asks for a promo video, SaaS launch opener, kinetic typography reel, viral Reels/TikTok/Shorts, explainer video, animated infographic, or 2D animated short film / Suite studio motion graphics & video pendek animasi profesional v6.0."
author: "Roedy Rustam"
version: "6.0.0"
license: MIT
---

# Cinematic Motion Engine v6.0 — Natural Voice Studio & 16-Style Broadcast Motion Engine

**v6.0.0 · Authored by [Roedy Rustam](https://github.com/roedyrustam) · MIT License**

[English](#english) | [Bahasa Indonesia](#bahasa-indonesia) | [Orchestration & Integration](#orchestration--integration)

---

<a name="english"></a>
## English

### Overview & Modular 6-Skill Studio Architecture
**Cinematic Motion Engine v4.0** transforms AI coding agents into an autonomous broadcast motion graphics studio. Most code-generated videos fail because they behave like **animated PowerPoint slide decks** (`<section class="scene">` fading in and out over a static background). CME v4.0 eradicates slide-deck motion mechanically through **1 Master Orchestrator + 1 Native Director Agent (`cme-motion-director`) + 5 Specialized Sub-Skills + Universal Runtime SDK (`assets/cme-core.js`)**:

| Module / Skill | Primary Responsibility | Key Scripts, Runtime & References |
| :--- | :--- | :--- |
| **`cinematic-motion-engine`** *(Master)* | 5-Gate production workflow, Style Brief & 5-Part Structural Fingerprint, 8 Anti-PPT Laws governance, unified `cme.mjs` CLI. | [cme.mjs](./scripts/cme.mjs), [scaffold-video.mjs](./scripts/scaffold-video.mjs), [opener-concepts.md](./references/opener-concepts.md) |
| **`cme-kinetic-typography`** | 8 canonical entrances, 5 exits, 3 phrase accretions (`slam`, `block`, `multiply`), rolling tabular counters, Whisper JSON/SRT/VTT karaoke, 1080p legibility floor. | `CME.text.*`, `CME.syncWhisperTimeline`, [sync-whisper.mjs](./scripts/sync-whisper.mjs) |
| **`cme-camera-rigs-3d`** | Unified `#world` spatial canvas (`4720x3880`), 4-phase physical flight (`into -> settle -> look -> home`), portal zoom (`camThrough`), trauma shake, SVG directional blur, $D(t)$ speed-ramp shaders. | `CME.createCameraRig`, `CME.createSpeedRampTable`, [techniques-and-shaders.md](./references/techniques-and-shaders.md) |
| **`cme-cartoon-puppet-rig`** | Articulated SVG character joint proxies `J(el, tx, ty)`, parametric walk/idle cycles, 8-sprite head generator, 10-viseme syllable lip-sync (`A, E, I, O, U, MBP, FV, LN, WQ, REST`). | `CME.J`, `CME.compileVisemeFrames`, [kepala-ekspresi.py](./scripts/kepala-ekspresi.py), [kartun-panggung-and-ae-bridge.md](./references/kartun-panggung-and-ae-bridge.md) |
| **`cme-audio-reactive-foley`** | Procedural stereo soundtrack synthesis (`warm`, `cyber`, `editorial`, `corporate`), 6 tactile foley generators, auto-ducking VO + music + foley stem mixer (`-1.0 dBTP`), 60fps FFT envelopes. | [generate-audio.mjs](./scripts/generate-audio.mjs), [generate-foley.mjs](./scripts/generate-foley.mjs), [analyze-audio.mjs](./scripts/analyze-audio.mjs) |
| **`cme-broadcast-renderer`** | Multi-worker & zero-disk `--pipe` 60fps/4K renderer, GPU hardware encoders (`NVENC`, `VideoToolbox`, `QSV`, `AMF`), ProRes 4444 Alpha, WebM Alpha, 2-pass GIF, 8-Law AST & WCAG DOM telemetry gates. | [export-video.mjs](./scripts/export-video.mjs), [audit-anti-ppt.mjs](./scripts/audit-anti-ppt.mjs), [snap-contact-sheet.mjs](./scripts/snap-contact-sheet.mjs) |

---

### 1. The 5-Gate Broadcast Production Workflow (Mandatory Execution Order)

#### Gate 0 — Environment Check & Mode Classification
Classify the request into one of **3 Production Architectures** and verify local studio tooling if needed (`node scripts/cme.mjs doctor`):

| Production Mode | Trigger Signals | Official Starter(s) | Typical Duration & Audio Strategy |
| :--- | :--- | :--- | :--- |
| **1. Launch Opener / Brand Sizzle** | "opener", "launch video", "brand intro", "kinetic reel", "product teaser", "sizzle" | `assets/starter-opener.html` | **8s – 45s**. Beat-locked procedural soundtrack + timeline foley (`whoosh`, `impact`, `riser`). |
| **2. Narrative Explainer (5 Visual Modes)** | "explainer", "how it works", "infographic", "data story", "journalism", "blueprint", "architecture" | `starter-explainer.html` (`aksi-kontinu`), `kolase`, `katalog`, `sketsa` | **15s – 180s**. Locked to VO `PARA`/`SEG` silence windows + Whisper word karaoke + auto-ducked music bed. |
| **3. Living Cartoon Stage (`kartun-panggung`)** | "cartoon", "character animation", "2D story", "kids explainer", "puppet dialogue" | `assets/starter-explainer-panggung.html` | **15s – 180s**. Zero stage captions (diegetic text only), zoom `[1.08, 1.95]`, `>= 10` living props, 10-viseme lip-sync. |

#### Gate 1 — Style Brief & 5-Part Structural Fingerprint
Never reuse generic SaaS layouts. Select from the **24 Opener Concepts** ([references/opener-concepts.md](./references/opener-concepts.md)) and **16 Broadcast Material Style Directions** (`swiss-grid`, `kartun-kolase`, `jurnalisme-visual`, `katalog-putih`, `sketsa-vintage`, `kartun-panggung`, `bauhaus-geo`, `brutalist-telemetry`, `editorial-film`, `isometric-blueprint`, `spatial-optics`, `data-sculpture`, `risograph-zine`, `bento-saas-pro`, `liquid-chrome`, `anime-cel-cinema`), and declare the **5-Part Structural Fingerprint** in `window.OPENER.STRUCTURAL_FINGERPRINT` and `storyboard.json`:
```text
[Concept Name] · [Beat Count] · [Primary Object per Beat] · [Opening Mechanism] · [Closing Mechanism]
```

#### Gate 2 — One-Command Scaffolding & Audio/Whisper Compilation
Scaffold the workspace cleanly using the unified CLI:
```bash
# Scaffold project with soundtrack, auto-mixed procedural foley, Whisper sync & static 8-law audit
node scripts/cme.mjs init ./my-video --mode=opener --style=swiss-grid --ratio=16x9 --duration=12 --bpm=128 --mood=cyber --foley --whisper

# If custom voiceover (vo.mp3/wav) and transcript (.srt/.vtt/.json) are provided:
node scripts/cme.mjs analyze ./vo.mp3 --out=./my-video/vo-data.js --json=./my-video/vo-data.json
node scripts/cme.mjs whisper ./vo.srt --out=./my-video/whisper-words.js
node scripts/cme.mjs foley --mix=./my-video/music-bed.wav,./my-video/foley-stem.wav --vo=./vo.wav --out=./my-video/audio.wav --duckDb=-11
```

#### Gate 3 — Continuous `#world` Choreography & The 8 Mechanical Anti-PPT Laws
Author the composition in `index.html` using `CME.*` (`assets/cme-core.js`), strictly obeying all **8 Mechanical Anti-PPT Laws** ([references/anti-ppt-laws.md](./references/anti-ppt-laws.md)):
1. **Law 1 — Zero Slide-Deck Containers**: Never stack `<section class="scene">` blocks toggled via `opacity` / `autoAlpha`. Place landmarks at real `(wx, wy)` coordinates inside `#world` (`inset: -1400px`) or morph a continuous central hero.
2. **Law 2 — 100% Frame-Deterministic Time Math**: Ban `Math.random()`, `Date.now()`, `performance.now()`, `setInterval()`, and CSS `@keyframes`. Every visual state must be a pure function of `tl.time()`, `CME.mulberry32(seed)`, `CME.createSpring()`, and `CME.createSpeedRampTable(DURATION, speedFn)`.
3. **Law 3 — 1080p Legibility Floor & 2-Level Hierarchy Cap**: Maximum **2 text hierarchy levels** per beat; strict minimum font floors at 1080p: Hero `>= 100px`, Handwriting `>= 48px`, Body `>= 44px`, Label `>= 34px`, Corner Micro-Metadata `>= 30px` (`0` text nodes `< 30px`). Enforce `tabular-nums` on numbers and WCAG AA Large contrast (`>= 3.0:1`).
4. **Law 4 — Phrase Accretion (`3–5` Elements per Beat)**: Build claims progressively via `CME.text.slam`, `CME.text.block`, `CME.text.multiply`, `CME.text.counterRoll`, and `CME.drawStroke` instead of dumping static paragraphs.
5. **Law 5 — Living Multi-Layer Background (`>= 2` Surface Layers)**: Combine `>= 2` depth layers (architectural grid, SVG `feTurbulence` film grain, live `stroke-dashoffset` schematics, Three.js/WebGPU `D(t)` field, or parallax cutouts).
6. **Law 6 — Unified `#world` + Physical Camera & Directional Blur**: `<div id="world">` wraps both `<canvas id="gl">` and `<div id="dom">`. Fast whip-pans (`camera.into`) attach `<feGaussianBlur id="mb-world-node">` (`x="-8%" y="-8%" width="116%" height="116%"` — keeps offscreen filter texture under the `8192px` GPU ceiling) and immediately detach (`filter: none`, `stdDeviation="0 0"`) on `camera.settle`.
7. **Law 7 — Cartoon Stage Rig & Anti-Miniature Discipline**: In `kartun-panggung`, separate static placement `<g transform="translate(X,Y)">` from animated joint `<g id="limb">` driven by `CME.J()`, lock camera zoom within `[1.08, 1.95]`, and animate `>= 10` stage props simultaneously with zero floating text captions.
8. **Law 8 — Player-Free Stage & `window.OPENER` v4.0 Contract**: Zero visible `<video controls>` on stage; `?studio=1` mounts `CME.mountStudioHUD(window.OPENER)` for interactive scrubbing/safe-zones, while `?clean=1` locks exact dimensions (`transform: none`) and exposes `window.OPENER = { W, H, DURATION, FPS, RATIO, BEATS, STRUCTURAL_FINGERPRINT, tl, ready, clipsReady, seek, seekFrame, play }`.

#### Gate 4 — Mandatory Dual QA Verification & 60fps/4K GPU Export
Never deliver unverified code. Execute static linting, visual contact-sheet telemetry, and hardware-accelerated export:
```bash
# 1. Static 8-Law AST & Structural Audit (must exit 0 with PASS)
node scripts/cme.mjs audit ./my-video/index.html --strict

# 2. 12-Beat Headless Snapshot, WCAG Contrast & Lingering-Blur Telemetry Gate
node scripts/cme.mjs snap ./my-video/index.html ./my-video/snaps --ratio=16x9 --strict

# 3. 60fps Hardware GPU Export (auto-detects NVENC / VideoToolbox / QSV / AMF -> libx264 fallback)
node scripts/cme.mjs export ./my-video/index.html ./my-video/output.mp4 --fps=60 --gpu=auto --scale=1080p --ratio=16x9 --audio=./my-video/audio.wav
```

---

### 2. Quick Reference: `cme-core.js` v5.0 Runtime API (`window.CME`)

| Namespace / Method | Signature & Purpose |
| :--- | :--- |
| `CME.initStage(opts)` | Initializes `?ratio=16x9\|9x16\|1x1\|4x5`, `nativeRatio`, `?theme=<id>`, `?clean=1` viewport lock, and `.safe` scaling. |
| `CME.mountStudioHUD(opener, opts)` | Mounts Broadcast Scrubbing Bar, Frame-Stepper (`←/→`), Beat Jumpers, & cycling Safe-Zone Overlays (`G`: Broadcast / TikTok / Shorts). |
| `CME.applyTheme(styleId)` | Applies any of the 12 curated palettes to `:root` (`--cme-bg`, `--cme-surface`, `--cme-ink`, `--cme-accent`, `--cme-secondary`, `--cme-highlight`, `--cme-grid`). |
| `CME.createCameraRig(opts)` | Returns `{ cam, applyCam, setWorldBlur, calcShot, into, settle, look, home, camTo, camThrough, shake }`. |
| `CME.createParallaxRig` & `syncThreeCamera` | Drives 2.5D multi-plane depth layers (`0.25x..1.28x`) and syncs Three.js `camera3D` to `#world` across every beat. |
| `CME.text.*` | **8 Entrances** (`charRise`, `charDrop`, `wordMask`, `wordSlide`, `lineMask`, `clipWipe`, `scaleSlam`, `trackIn`), **5 Exits** (`exitUp`, `exitScatter`, `exitClip`, `exitTrackOut`, `exitFadeDown`), **3 Accretions** (`slam`, `block`, `multiply`), `counterRoll`, `splitText`. |
| `CME.transitions.*` | Cinematic deterministic transitions: `shapeWipe`, `irisWipe`, `flashCut`, `chromaticPulse`. |
| `CME.ui.*` & `CME.charts.*` | Pro components: `viralCaptions` (9:16 chunked pop captions), `bentoCardTilt`, `calloutLine`, `stampPop`, `splineArea`, `nodeFlow`, `ringGauge`, `barFill`. |
| `CME.rig.*`, `CME.physics.*`, `CME.anim.*` | Pro 2D animation: `solveIK` (2-bone analytical IK), `lookAt` (pupil tracking), `renderVisemeMouth` (cavity+teeth+tongue), `followThrough` (scarf/hair physics), `squashStretch`, `anticipate`, `bounceLand`. |
| `CME.drawStroke` & `createClipRegistry` | Deterministic `getTotalLength()` SVG drawing and frame-accurate `<video>` plate synchronization (`sync(t, true)`). |

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Arsitektur Studio Modular v4.0
**Cinematic Motion Engine v4.0** karya **Roedy Rustam** adalah suite studio motion graphics broadcast modular untuk AI coding agents. Alih-alih menghasilkan animasi ala slide PowerPoint yang hanya berganti `opacity`, CME v4.0 menegakkan **8 Hukum Mekanis Anti-PPT**, kanvas dunia spasial kontinu `#world`, rig kamera fisik ber-inersia dengan motion blur arah SVG, tipografi kinetik ber-akresi, lip-sync 10-viseme per suku kata dari transkrip Whisper (`.json`, `.srt`, `.vtt`, `.txt`), foley prosedural + pencampur audio *auto-ducking*, hingga perender video 60fps/4K terakselerasi GPU (`NVENC`, `VideoToolbox`, `QuickSync`, `AMF`, `ProRes 4444`, `WebM Alpha`, `GIF`).

### Lima Gerbang Produksi Wajib (5-Gate Workflow)
1. **Gerbang 0 — Klasifikasi Mode & Diagnostik**: Jalankan `node scripts/cme.mjs doctor` bila perlu, lalu tentukan arsitektur produksi: **Opener Peluncuran** (`starter-opener.html`), **Explainer Naratif** (`starter-explainer.html`, `kolase`, `katalog`, `sketsa`), atau **Kartun Panggung Hidup** (`starter-explainer-panggung.html`).
2. **Gerbang 1 — Style Brief & Sidik Jari Struktural 5-Bagian**: Pilih konsep dari **24 Konsep Opener** dan **12 Arah Gaya Visual**, lalu deklarasikan `STRUCTURAL_FINGERPRINT` (`Konsep · Jumlah Beat · Objek Utama per Beat · Mekanisme Pembuka · Mekanisme Penutup`).
3. **Gerbang 2 — Perancah Proyek & Kompilasi Audio/Whisper**:
   - Gunakan `node scripts/cme.mjs init <folder> --mode=... --style=... --ratio=16x9|9x16|1x1|4x5 --foley --whisper`.
   - Jika ada narasi suara (`vo.mp3`/`vo.wav`), ekstrak jeda kalimat (`PARA`/`SEG`) memakai `cme.mjs analyze`, kompilasi subtitle kata/viseme memakai `cme.mjs whisper`, dan campurkan musik + foley + auto-ducking VO memakai `cme.mjs foley --mix=... --vo=...`.
4. **Gerbang 3 — Koreografi Kanvas `#world` & Penegakan 8 Hukum Anti-PPT**:
   - Dilarang keras memakai `<section class="scene">` fade bergantian, `Math.random()`, `Date.now()`, `performance.now()`, `setInterval()`, CSS `@keyframes`, atau ukuran huruf `< 30px` pada kanvas 1080p.
   - Pastikan maksimal **2 level hierarki teks** per beat, klaim utama `>= 100px`, rasio kontras WCAG AA Large `>= 3.0:1`, serta pencopotan motion blur (`setWorldBlur(0,0)`) tepat saat kamera mendarat (`settle`).
5. **Gerbang 4 — Verifikasi Ganda & Ekspor 60fps/4K GPU**:
   - Wajib menjalankan `node scripts/cme.mjs audit <index.html> --strict` dan `node scripts/cme.mjs snap <index.html> <snaps-dir> --strict`, memeriksa lembar `contact-sheet.png` + `audit-report.json` hingga bebas pelanggaran (`PASS`), lalu mengekspor video akhir dengan `node scripts/cme.mjs export`.

---

## Orchestration & Integration

- **Internal CME Sub-Skill Mesh**:
  - Delegates typographic choreography, rolling counters, and Whisper karaoke sync to `cme-kinetic-typography`.
  - Delegates `#world` spatial layout, camera flight, trauma shake, and Three.js/WebGPU `D(t)` shaders to `cme-camera-rigs-3d`.
  - Delegates 2D character rigging `J()`, walk cycles, and 10-viseme syllable lip-sync to `cme-cartoon-puppet-rig`.
  - Delegates procedural music, motion foley SFX, VO silence extraction, and auto-ducking stem mixing to `cme-audio-reactive-foley`.
  - Delegates 8-Law AST auditing, 12-beat WCAG contact-sheet telemetry, and 60fps/4K GPU rendering to `cme-broadcast-renderer`.
- **Cross-Ecosystem Skill Synergy**:
  - Connects to `app-promo-media-expert` for SaaS product launch trailers and App Store preview reels.
  - Connects to `web-3d-graphics-expert` and `glsl-shader-expert` for complex Three.js / WebGPU WGSL custom geometries inside `<canvas id="gl">`.
  - Connects to `svg-animation-motion-expert` and `design-system-architect` for precision vector iconography and brand token alignment.
  - Connects to `visual-ui-auditor` and `anti-slop` for visual hierarchy, crisp border craft, and zero-placeholder verification.
  - Complements `microdrama` (which plans live-action AI video prompts), whereas `cinematic-motion-engine` renders deterministic programmatic motion graphics directly to 60fps broadcast video files.
