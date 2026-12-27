---
name: cinematic-motion-engine
description: "Master orchestrator for Cinematic Motion Engine, a deterministic HTML-to-video motion graphics studio: storyboard compiler, kinetic typography, 16 material styles, camera rigs, cartoon rigging, voiceover, music and foley, quality gate and 60fps/4K export. Use whenever the user asks for a promo video, launch opener, kinetic typography reel, Reels/TikTok/Shorts, explainer video, animated infographic or 2D animated short. Gunakan untuk membuat video promo, opener, explainer, shorts, infografis animasi, atau kartun 2D."
license: MIT
metadata:
  author: "Roedy Rustam"
  version: "8.0.0"
---

# Cinematic Motion Engine v8.0 — Declarative Studio, Natural Voice & 16-Style Broadcast Motion Engine

**v8.0.0 · Authored by [Roedy Rustam](https://github.com/roedyrustam) · MIT License**

[English](#english) | [Bahasa Indonesia](#bahasa-indonesia) | [Orchestration & Integration](#orchestration--integration)

---

<a name="english"></a>
## English

### Overview & Modular 7-Skill Studio Architecture
**Cinematic Motion Engine v8.0** transforms AI coding agents into an autonomous broadcast motion graphics studio. Most code-generated videos fail because they behave like **animated PowerPoint slide decks** (`<section class="scene">` fading in and out over a static background). CME v8.0 eradicates slide-deck motion mechanically through **1 Master Orchestrator + 1 Native Director Agent (`cme-motion-director`) + 6 Specialized Sub-Skills + Universal Runtime SDK (`assets/cme-core.js` v8.0) + Native Stdio MCP Server (`cme-mcp.mjs`)**:

| Module / Skill | Primary Responsibility | Key Scripts, Runtime & References |
| :--- | :--- | :--- |
| **`cinematic-motion-engine`** *(Master)* | 5-Gate production workflow, Style Brief & 5-Part Structural Fingerprint, 8 Anti-PPT Laws governance, Declarative Storyboard IR compiler, Live Studio HTTP Server, Native Stdio MCP Server, unified `cme.mjs` CLI. | [cme.mjs](./scripts/cme.mjs), [compile-storyboard.mjs](./scripts/compile-storyboard.mjs), [studio-server.mjs](./scripts/studio-server.mjs), [cme-mcp.mjs](./scripts/cme-mcp.mjs), [scaffold-video.mjs](./scripts/scaffold-video.mjs), [opener-concepts.md](./references/opener-concepts.md) |
| **`cme-storyboard-director`** | Brief to production plan: mode, style, 5-part fingerprint, `storyboard.json` authoring, validation and compile. | [compile-storyboard.mjs](./scripts/compile-storyboard.mjs), [storyboard.schema.json](./references/storyboard.schema.json) |
| **`cme-kinetic-typography`** | 8 canonical entrances, 5 exits, 3 phrase accretions (`slam`, `block`, `multiply`), rolling tabular counters, `CME.ui.viralCaptions`, Whisper JSON/SRT/VTT karaoke, 1080p legibility floor. | `CME.text.*`, `CME.syncWhisperTimeline`, `CME.ui.viralCaptions`, [sync-whisper.mjs](./scripts/sync-whisper.mjs) |
| **`cme-camera-rigs-3d`** | Unified `#world` spatial canvas (`4720x3880`), 16 Material Styles + `CME.mountAtmosphere` + `CME.applyBrandKit`, 4-phase flight (`into -> settle -> look -> home`), deterministic tweened blur, portal zoom (`camThrough`), trauma shake, `CME.syncThreeCamera`, `CME.createParallaxRig`, $D(t)$ shaders. | `CME.createCameraRig`, `CME.createSpeedRampTable`, [techniques-and-shaders.md](./references/techniques-and-shaders.md) |
| **`cme-cartoon-puppet-rig`** | Articulated SVG character joint proxies `J(el, tx, ty)`, **2-Bone Analytical IK (`CME.rig.solveIK`)**, follow-through physics, pupil `lookAt`, Anti-Miniature zoom `[1.08, 1.95]`, 8-sprite head generator, co-articulated multi-speaker 10-viseme lip-sync (`sampleVisemePose`). | `CME.J`, `CME.rig.*`, `CME.compileVisemeFrames`, [kepala-ekspresi.py](./scripts/kepala-ekspresi.py), [kartun-panggung-and-ae-bridge.md](./references/kartun-panggung-and-ae-bridge.md) |
| **`cme-audio-reactive-foley`** | **Natural Voice Studio (`cme.mjs vo`)** (ElevenLabs/Gemini 2.5/OpenAI/Edge-TTS/Piper + 2-pass `-16 LUFS` mastering), 7-mood stereo soundtrack synthesis, 12 tactile foley generators, custom `--bgm` loop + 25ms lookahead auto-ducking mixer (`-1.0 dBTP`), Radix-2 FFT `PARA`/`SEG` analyzer. | [generate-vo.mjs](./scripts/generate-vo.mjs), [generate-audio.mjs](./scripts/generate-audio.mjs), [generate-foley.mjs](./scripts/generate-foley.mjs), [analyze-audio.mjs](./scripts/analyze-audio.mjs) |
| **`cme-broadcast-renderer`** | Single-browser multi-tab & `--pipe` 60fps/4K renderer, GPU hardware encoders (`NVENC`, `VideoToolbox`, `QSV`, `AMF`) with runtime CPU fallback, 180° shutter motion blur, `--burn-srt`, Multi-Ratio `batch`, After Effects `export-ae`, 8-Law static & WCAG/SVG/overlap/scale DOM telemetry gates. | [export-video.mjs](./scripts/export-video.mjs), [batch-export.mjs](./scripts/batch-export.mjs), [export-ae.mjs](./scripts/export-ae.mjs), [audit-anti-ppt.mjs](./scripts/audit-anti-ppt.mjs), [snap-contact-sheet.mjs](./scripts/snap-contact-sheet.mjs) |

---

### 1. The 5-Gate Broadcast Production Workflow (Mandatory Execution Order)

#### Gate 0 — Environment Check & Mode Classification
Classify the request into one of **4 Production Architectures** and verify local studio tooling (`node scripts/cme.mjs doctor`):

| Production Mode | Trigger Signals | Official Starter(s) | Typical Duration & Audio Strategy |
| :--- | :--- | :--- | :--- |
| **1. Launch Opener / Brand Sizzle** | "opener", "launch video", "brand intro", "kinetic reel", "product teaser" | `assets/starter-opener.html` | **8s – 45s**. Beat-locked soundtrack + timeline foley (`whoosh`, `impact`, `riser`). |
| **2. Viral 9:16 Shorts / Reels / TikTok** | "shorts", "reels", "tiktok", "vertical video", "scroll-stopper" | `assets/starter-shorts-viral.html` | **8s – 60s**. Native `1080x1920`, chunked `CME.ui.viralCaptions`, platform safe-zone HUD. |
| **3. Narrative Explainer (4 Visual Modes)** | "explainer", "how it works", "infographic", "journalism", "blueprint", "catalog" | `starter-explainer.html` (`aksi-kontinu`), `kolase`, `katalog`, `sketsa` | **15s – 180s**. Locked to VO `PARA`/`SEG` silence windows + Whisper karaoke + auto-ducked music/BGM. |
| **4. Living Cartoon Stage (`kartun-panggung`)** | "cartoon", "character animation", "2D story", "kids explainer", "puppet dialogue" | `assets/starter-explainer-panggung.html` | **15s – 180s**. Zero stage captions (diegetic text only), zoom `[1.08, 1.95]`, `>= 10` props, co-articulated 10-viseme lip-sync. |

**Handoff per gate:** Gate 0–1 → `cme-storyboard-director` · Gate 2 → `cme-storyboard-director` + `cme-audio-reactive-foley` · Gate 3 → `cme-camera-rigs-3d`, `cme-kinetic-typography`, `cme-cartoon-puppet-rig` · Gate 4 → `cme-broadcast-renderer`.

Run the commands below from the folder that holds this `SKILL.md`, or prefix `scripts/` with that folder's path.

#### Gate 1 — Style Brief & 5-Part Structural Fingerprint
Select from the **24 Opener Concepts** ([references/opener-concepts.md](./references/opener-concepts.md)) and **16 Broadcast Material Style Directions** (`swiss-grid`, `kartun-kolase`, `jurnalisme-visual`, `katalog-putih`, `sketsa-vintage`, `kartun-panggung`, `bauhaus-geo`, `brutalist-telemetry`, `editorial-film`, `isometric-blueprint`, `spatial-optics`, `data-sculpture`, `risograph-zine`, `bento-saas-pro`, `liquid-chrome`, `anime-cel-cinema`), optionally supply a `brand.json`, and declare the **5-Part Structural Fingerprint** in `window.OPENER.STRUCTURAL_FINGERPRINT` and `storyboard.json`:
```text
[Concept Name] · [Beat Count] · [Primary Object per Beat] · [Opening Mechanism] · [Closing Mechanism]
```

#### Gate 2 — Scaffolding, Declarative Storyboard IR & Audio/VO Compilation
```bash
# Option A: One-command scaffold with Natural VO, custom BGM/brand, foley & 8-law audit
node scripts/cme.mjs init ./my-video --mode=opener --style=bento-saas-pro --ratio=16x9 --vo="script.txt" --vo-preset=tech-keynote --foley

# Option B: Compile declarative Storyboard IR (references/storyboard.schema.json) -> index.html
node scripts/cme.mjs compile ./my-video/storyboard.json --audit

# Preview interactively with live-reload & synced audio playback
node scripts/cme.mjs studio ./my-video
```

#### Gate 3 — Continuous `#world` Choreography & The 8 Mechanical Anti-PPT Laws
Author or compile into `index.html` using `CME.*` (`assets/cme-core.js` v8.0), strictly obeying all **8 Mechanical Anti-PPT Laws** ([references/anti-ppt-laws.md](./references/anti-ppt-laws.md)):
1. **Law 1 — Zero Slide-Deck Containers**: Never stack `<section class="scene">` blocks toggled via `opacity` / `autoAlpha`.
2. **Law 2 — 100% Frame-Deterministic Time Math**: Ban `Math.random()`, `Date.now()`, `performance.now()`, `new Date()`, `setInterval()`, and CSS `@keyframes` / `animation`.
3. **Law 3 — 1080p Legibility Floor & 2-Level Hierarchy Cap**: Maximum **2 text hierarchy levels** per beat; strict `>= 30px` floor across CSS, inline `style`, and SVG attributes (`>= 100px` hero claims); WCAG AA Large contrast `>= 3.0:1`.
4. **Law 4 — Phrase Accretion (`3–5` Elements per Beat)**: Build claims progressively via `CME.text.slam`, `CME.text.block`, `CME.text.multiply`, `CME.text.counterRoll`, and `CME.drawStroke`.
5. **Law 5 — Living Multi-Layer Background (`>= 2` Surface Layers)**: Combine `>= 2` depth layers (grid, SVG `feTurbulence`, live `stroke-dashoffset` schematics, Three.js/WebGPU `D(t)` field, `CME.mountAtmosphere`).
6. **Law 6 — Unified `#world` + Physical Camera & Deterministic Blur**: `<div id="world">` wraps `<canvas id="gl">` and `<div id="dom">`. Fast whip-pans (`camera.into`) drive `#mb-world-node` via deterministic tweened `blurState` and detach cleanly on `camera.settle`.
7. **Law 7 — Cartoon Stage Rig & Anti-Miniature Discipline**: In `kartun-panggung`, separate static placement `<g transform="translate(X,Y)">` from animated joint `<g id="limb">` driven by `CME.J()` / `CME.rig.solveIK`, lock zoom `[1.08, 1.95]`, and animate `>= 10` stage props simultaneously.
8. **Law 8 — Player-Free Stage & `window.OPENER` Contract**: Zero visible `<video controls>` on stage; `?studio=1` mounts `CME.mountStudioHUD(window.OPENER)` (with synced audio & live 16-style switcher), while `?clean=1` locks exact dimensions (`transform: none`) and exposes `window.OPENER = { W, H, DURATION, FPS, RATIO, BEATS, STRUCTURAL_FINGERPRINT, tl, ready, clipsReady, seek, seekFrame, play }`.

#### Gate 4 — Mandatory Dual QA Verification & 60fps/4K GPU Export
```bash
# 1. Static 8-Law Static & Structural Audit (must exit 0 with PASS)
node scripts/cme.mjs audit ./my-video/index.html --strict

# 2. 12-Beat Headless Snapshot, WCAG (HTML + SVG) & Scale Telemetry Gate
node scripts/cme.mjs snap ./my-video/index.html ./my-video/snaps --ratio=16x9 --strict

# 3. 60fps Hardware GPU Export (auto-detects NVENC/VideoToolbox/QSV/AMF with runtime CPU fallback)
node scripts/cme.mjs export ./my-video/index.html ./my-video/output.mp4 --fps=60 --gpu=auto --shutter=180 --ratio=16x9 --audio=./my-video/audio.wav

# 4. Multi-Ratio Batch Distribution Pack (16:9, 9:16, 1:1, 4:5)
node scripts/cme.mjs batch ./my-video/index.html ./my-video/dist --ratios=16x9,9x16,1x1,4x5 --audio=./my-video/audio.wav
```

---

### 2. Quick Reference: `cme-core.js` v8.0 Runtime API (`window.CME`)

| Namespace / Method | Signature & Purpose |
| :--- | :--- |
| `CME.initStage(opts)` | Initializes `?ratio=16x9\|9x16\|1x1\|4x5`, `nativeRatio`, `?theme=<id>`, `?clean=1` viewport lock, and `.safe` scaling. |
| `CME.mountStudioHUD(opener, opts)` | Mounts Broadcast Scrubbing Bar, Frame-Stepper (`←/→`), Beat Jumpers, synced `<audio>` playback (`M`), Live 16-Style Switcher, & Safe-Zone Overlays (`G`). |
| `CME.applyTheme` / `getActiveTheme` / `applyBrandKit` | Applies any of the 16 curated palettes (emitting `cme:themechange`) or custom `brand.json` overrides (`colors`, `fonts`, `logoSvg`). |
| `CME.quantizeTime(t, steppedFps)` | Quantizes continuous time `t` to discrete stop-motion frame steps (`theme.motion.steppedFps`). |
| `CME.createCameraRig(opts)` | Returns `{ cam, applyCam, setWorldBlur, calcShot, into, settle, look, home, camTo, camThrough, shake }` with deterministic tweened motion blur. |
| `CME.createParallaxRig` & `syncThreeCamera` | Drives 2.5D multi-plane depth layers (`0.25x..1.28x`) and syncs Three.js `camera3D` to `#world` across every beat. |
| `CME.text.*` | **8 Entrances**, **5 Exits**, **3 Accretions** (`slam`, `block`, `multiply`), `counterRoll`, `splitText`. |
| `CME.transitions.*` | Cinematic deterministic transitions: `shapeWipe`, `irisWipe`, `flashCut`, `chromaticPulse`. |
| `CME.ui.*` & `CME.charts.*` | Pro components: `viralCaptions`, `bentoCardTilt`, `calloutLine`, `stampPop`, `splineArea`, `nodeFlow`, `ringGauge`, `barFill`. |
| `CME.rig.*`, `CME.physics.*`, `CME.anim.*` | `solveIK`, `lookAt`, `sampleVisemePose` (co-articulated blending), `renderVisemeMouth`, `followThrough`, `squashStretch`, `anticipate`, `bounceLand`. |
| `CME.compileVisemeFrames` & `createClipRegistry` | Multi-speaker syllable viseme table (`{ speaker, leadInMs }`) and frame-accurate `<video>` plate synchronization. |

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Arsitektur Studio Modular v8.0
**Cinematic Motion Engine v8.0** karya **Roedy Rustam** adalah suite studio motion graphics broadcast modular untuk AI coding agents. Alih-alih menghasilkan animasi ala slide PowerPoint yang hanya berganti `opacity`, CME v8.0 menegakkan **8 Hukum Mekanis Anti-PPT**, kanvas dunia spasial kontinu `#world`, **Storyboard IR deklaratif (`storyboard.json` + `cme compile`)**, **Live Studio HTTP Server (`cme studio`)**, **Native Stdio MCP Server (`cme mcp`)**, **Natural Voice Studio** multi-provider dengan mastering **2-pass `-16 LUFS`**, **16 Gaya Visual Material**, **lip-sync 10-viseme ko-artikulasi multi-pembicara**, **12 foley prosedural + custom `--bgm` lookahead auto-ducking**, **Multi-Ratio Batch Export**, **Bridge After Effects `.jsx`**, hingga perender **60fps/4K UHD** berakselerasi GPU dengan *180° shutter motion blur*.

### Lima Gerbang Produksi Wajib (5-Gate Workflow)
1. **Gerbang 0 — Klasifikasi Mode & Diagnostik**: Jalankan `node scripts/cme.mjs doctor` bila perlu, lalu tentukan arsitektur: **Opener Peluncuran** (`starter-opener.html`), **Shorts/Reels Vertikal 9:16** (`starter-shorts-viral.html`), **Explainer Naratif** (`starter-explainer.html`, `kolase`, `katalog`, `sketsa`), atau **Kartun Panggung Hidup** (`starter-explainer-panggung.html`).
2. **Gerbang 1 — Style Brief & Sidik Jari Struktural 5-Bagian**: Pilih konsep dari **24 Konsep Opener** dan **16 Gaya Material Visual**, lalu deklarasikan `STRUCTURAL_FINGERPRINT` (`Konsep · Jumlah Beat · Objek Utama per Beat · Mekanisme Pembuka · Mekanisme Penutup`).
3. **Gerbang 2 — Perancah Proyek, Storyboard IR & Audio/VO**:
   - Gunakan `node scripts/cme.mjs init <folder> --mode=... --style=... --ratio=16x9|9x16|1x1|4x5 [--vo="..."] [--bgm=...] [--brand=...] --foley [--whisper]`, atau kompilasi langsung dari JSON via `node scripts/cme.mjs compile storyboard.json --audit`.
   - Pratinjau interaktif dengan audio tersinkron dan *live-reload* via `node scripts/cme.mjs studio <folder>`.
4. **Gerbang 3 — Koreografi Kanvas `#world` & Penegakan 8 Hukum Anti-PPT**:
   - Dilarang memakai `<section class="scene">` fade bergantian, `Math.random()`, `Date.now()`, `performance.now()`, `new Date()`, `setInterval()`, CSS `@keyframes`/`animation`, atau ukuran huruf `< 30px`.
   - Pastikan maksimal **2 level hierarki teks** per beat, klaim utama `>= 100px`, kontras WCAG AA Large `>= 3.0:1`, dan gunakan `CME.createCameraRig` yang melepaskan motion blur secara deterministik saat `settle`.
5. **Gerbang 4 — Verifikasi Ganda & Ekspor 60fps/4K GPU**:
   - Wajib menjalankan `node scripts/cme.mjs audit <index.html> --strict` dan `node scripts/cme.mjs snap <index.html> <snaps-dir> --strict`, memeriksa `contact-sheet.png` + `audit-report.json` hingga `PASS`, lalu mengekspor video dengan `node scripts/cme.mjs export` atau `cme.mjs batch`.

---

## Orchestration & Integration

- **Internal CME Sub-Skill Mesh**:
  - `cme-storyboard-director`: Brief, gaya, sidik jari struktural, dan `storyboard.json`.
  - `cme-kinetic-typography`: Tipografi kinetik, counter tabular, Whisper karaoke, dan `viralCaptions`.
  - `cme-camera-rigs-3d`: Tata letak spasial `#world`, 16 Material Styles, rig kamera deterministik, trauma shake, 2.5D parallax, dan shader Three.js/WebGPU $D(t)$.
  - `cme-cartoon-puppet-rig`: Rigging `J()`, 2-Bone Analytical IK, fisika *follow-through*, dan lip-sync 10-viseme ko-artikulasi multi-pembicara.
  - `cme-audio-reactive-foley`: Natural Voice Studio (`-16 LUFS` 2-pass), musik 7 mood, 12 foley SFX, custom `--bgm` loop + lookahead auto-ducking, dan Radix-2 FFT.
  - `cme-broadcast-renderer`: static auditor, contact sheet WCAG/SVG/skala, exporter GPU multi-tab & `--pipe`, Multi-Ratio Batch, dan After Effects `.jsx` bridge.
- **Cross-Ecosystem Skill Synergy**:
  - Connects to `app-promo-media-expert`, `web-3d-graphics-expert`, `glsl-shader-expert`, `svg-animation-motion-expert`, `design-system-architect`, `visual-ui-auditor`, and `anti-slop`.
  - Complements `microdrama` (live-action AI video prompts), whereas `cinematic-motion-engine` renders deterministic programmatic motion graphics directly to 60fps broadcast video files.
