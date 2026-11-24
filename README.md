# 🎬 Cinematic Motion Engine v4.0

> **Modular Broadcast Programmatic Motion Graphics Studio Suite — Kinetic Typography, Continuous `#world` 3D/WebGPU Rigs, Living 2D Cartoon Stage, Whisper 10-Viseme Lip-Sync, Auto-Ducking Foley Mixer & 60fps/4K GPU Video Engine for AI Agents**  
> *(Antigravity · Claude Code · Cursor · OpenAI Codex · Gemini CLI · Windsurf)*

[![Version](https://img.shields.io/badge/version-4.0.0-FF3B1D)](https://github.com/roedyrustam/cinematic-motion-engine)
[![Author](https://img.shields.io/badge/Author-Roedy_Rustam-2563EB)](https://github.com/roedyrustam)
[![Engine](https://img.shields.io/badge/Runtime-cme--core_v4.0_%2B_GSAP_%2B_Three.js_%2B_WebGPU-34D399)](https://github.com/roedyrustam/cinematic-motion-engine)
[![Output](https://img.shields.io/badge/Render-1080p_%2F_4K_%40_60fps_NVENC_QSV_AMF_VideoToolbox_ProRes-D4FF33)](https://github.com/roedyrustam/cinematic-motion-engine)

![Cinematic Motion Engine — 12 Broadcast Style Directions](./docs/gallery/style-gallery-overview.png)

[English](#english) | [Modular Suite (v4.0)](#-modular-6-skill--director-suite-v40) | [Style Gallery](#-visual-style-gallery--6-official-starters) | [Unified CLI](#-unified-studio-cli-cmemjs) | [Bahasa Indonesia](#bahasa-indonesia) | [Panduan Prompting (ID)](#-panduan-prompting-ai--resep-produksi)

---

<a name="english"></a>
## English

**Cinematic Motion Engine v4.0** by **Roedy Rustam** turns AI coding agents into an end-to-end broadcast motion graphics studio. Instead of producing slide-deck `<section class="scene">` opacity fades, it enforces **8 Mechanical Anti-PPT Laws**, a unified `#world` spatial camera rig (`into -> settle -> look -> home`, `camThrough`, trauma shake), directional SVG `<feGaussianBlur>` motion blur, monotonic $D(t)$ speed-ramped 3D/WebGPU shaders, articulated SVG puppet rigs (`J(el, tx, ty)`), multi-format Whisper (`.json`, `.srt`, `.vtt`, `.txt`) karaoke & **10-viseme syllable lip-sync**, **6 procedural foley synthesizers + auto-ducking VO/music stem mixer**, interactive **Broadcast Studio HUD (`?studio=1`)**, **WCAG contrast & blur telemetry gates**, and **60fps / 4K GPU-accelerated video export**.

---

## 🧩 Modular 6-Skill + Director Suite (v4.0)

| Component | Role & Core Capabilities | Primary Assets & Scripts |
| :--- | :--- | :--- |
| **`cinematic-motion-engine`** *(Master)* | 5-Gate workflow governance, 24 Opener Concepts, 12 Style Palettes, 5-Part Structural Fingerprint, unified `cme.mjs` CLI. | `SKILL.md`, `scripts/cme.mjs`, `scripts/scaffold-video.mjs` |
| **`cme-motion-director`** *(Agent)* | Specialist autonomous Motion Director subagent (`agents/cme-motion-director.md`) for multi-step production & QA. | `agents/cme-motion-director.md` |
| **`cme-kinetic-typography`** | **8 entrances**, **5 exits**, **3 phrase accretions** (`slam`, `block`, `multiply`), localized `counterRoll`, Whisper karaoke, 1080p legibility floor (`>= 30px`). | `cme-core.js` (`CME.text.*`), `scripts/sync-whisper.mjs` |
| **`cme-camera-rigs-3d`** | Continuous `#world` (`4720x3880`), 4-phase flight, Z-axis portal `camThrough`, damped trauma `shake`, SVG directional blur, $D(t)$ Three.js/WebGPU shaders & `<video>` plates. | `cme-core.js` (`CME.createCameraRig`), `starter-opener.html` |
| **`cme-cartoon-puppet-rig`** | Articulated SVG joint proxies `J(el, tx, ty)`, parametric walk cycles, Anti-Miniature zoom `[1.08, 1.95]`, `>= 10` stage props, 8-sprite head generator & **10-viseme syllable lip-sync**. | `scripts/kepala-ekspresi.py`, `starter-explainer-panggung.html` |
| **`cme-audio-reactive-foley`** | 4-mood stereo soundtrack synthesizer, **6 procedural foley SFX** (`whoosh`, `impact`, `click`, `riser`, `shutter`, `typewriter`), **auto-ducking VO + music + foley mixer (`-1.0 dBTP`)**, VO `PARA`/`SEG` analyzer. | `generate-audio.mjs`, `generate-foley.mjs`, `analyze-audio.mjs` |
| **`cme-broadcast-renderer`** | Parallel worker & zero-disk `--pipe` **60fps / 4K UHD** exporter (`NVENC`, `VideoToolbox`, `QSV`, `AMF`, `ProRes 4444`, `WebM Alpha`, `GIF`), 8-Law AST linter & 12-beat WCAG contact sheet. | `export-video.mjs`, `audit-anti-ppt.mjs`, `snap-contact-sheet.mjs` |

---

## 🎨 Visual Style Gallery & 6 Official Starters

### 1. The 6 Official Production Starters (`assets/starter-*.html`)
Every starter natively supports all **12 `--cme-*` Style Themes**, all **4 Aspect Ratios (`16:9`, `9:16`, `1:1`, `4:5`)**, interactive **Studio HUD (`?studio=1`)**, and headless `?clean=1` capture:

| 1. Launch Opener & 3D Shader Rig (`starter-opener.html`) | 2. Aksi Kontinu & Phrase Accretion (`starter-explainer.html`) |
| :---: | :---: |
| ![Starter Opener](./docs/gallery/starter-opener.png) | ![Starter Explainer](./docs/gallery/starter-explainer.png) |
| **Speed-ramped `D(t)` 3D lattice + rolling counter + trauma shake** | **VO `SEG`/`PARA` sync + `slam` / `block` / `multiply` accretion** |

| 3. Living Cartoon Stage (`starter-explainer-panggung.html`) | 4. Paper Collage & Visual Journalism (`starter-explainer-kolase.html`) |
| :---: | :---: |
| ![Starter Panggung](./docs/gallery/starter-explainer-panggung.png) | ![Starter Kolase](./docs/gallery/starter-explainer-kolase.png) |
| **Articulated SVG Joint Rig `J()` + 10-viseme lip-sync + 12 living props** | **Tactile paper cutout rims + `steps(5)` stop-motion + red yarn map** |

| 5. Clean White Studio Catalog (`starter-explainer-katalog.html`) | 6. Vintage Blueprint & Sketch (`starter-explainer-sketsa.html`) |
| :---: | :---: |
| ![Starter Katalog](./docs/gallery/starter-explainer-katalog.png) | ![Starter Sketsa](./docs/gallery/starter-explainer-sketsa.png) |
| **Pure cyclorama + 3D Isometric Exploded-View stack + RPS counter** | **Cyanotype `#0D2238` grid + exact `drawStroke` patent schematics** |

### 2. The 12 Curated Broadcast Style Directions (`assets/style-gallery.html`)

| `01 · swiss-grid` | `02 · kartun-kolase` | `03 · jurnalisme-visual` |
| :---: | :---: | :---: |
| ![Swiss Grid](./docs/gallery/style-01-swiss-grid.png) | ![Kartun Kolase](./docs/gallery/style-02-kartun-kolase.png) | ![Jurnalisme Visual](./docs/gallery/style-03-jurnalisme-visual.png) |
| **Stark `1px` hairlines, vermilion & ivory** | **Cutout paper rims & `steps(5)` jitter** | **Archival newsprint & multiply marker** |

| `04 · katalog-putih` | `05 · sketsa-vintage` | `06 · kartun-panggung` |
| :---: | :---: | :---: |
| ![Katalog Putih](./docs/gallery/style-04-katalog-putih.png) | ![Sketsa Vintage](./docs/gallery/style-05-sketsa-vintage.png) | ![Kartun Panggung](./docs/gallery/style-06-kartun-panggung.png) |
| **Studio cyclorama & exploded 3D cards** | **Cyanotype blueprint & live stroke draw** | **2.5D theatrical stage & `J()` joint rigs** |

| `07 · bauhaus-geo` | `08 · brutalist-telemetry` | `09 · editorial-film` |
| :---: | :---: | :---: |
| ![Bauhaus Geo](./docs/gallery/style-07-bauhaus-geo.png) | ![Brutalist Telemetry](./docs/gallery/style-08-brutalist-telemetry.png) | ![Editorial Film](./docs/gallery/style-09-editorial-film.png) |
| **Primary geometric constructivism** | **Acid lime `#D4FF33` oscilloscope matrix** | **35mm halation glow & italic editorial serif** |

| `10 · isometric-blueprint` | `11 · spatial-optics` | `12 · data-sculpture` |
| :---: | :---: | :---: |
| ![Isometric Blueprint](./docs/gallery/style-10-isometric-blueprint.png) | ![Spatial Optics](./docs/gallery/style-11-spatial-optics.png) | ![Data Sculpture](./docs/gallery/style-12-data-sculpture.png) |
| **3D data pipes & payload capsules** | **Chromatic dispersion & rack focus** | **Monolithic 3D data architecture** |

---

## ⚡ Unified Studio CLI (`cme.mjs`)

```bash
# 0. Verify Chrome/Edge, FFmpeg hardware GPU encoders (NVENC/VideoToolbox/QSV/AMF), Python Pillow & SHA-256 parity
node scripts/cme.mjs doctor

# 1. Scaffold a 9:16 vertical opener with Brutalist Telemetry palette, auto-mixed procedural foley & Whisper sync
node scripts/cme.mjs init ./my-reel --mode=opener --style=brutalist-telemetry --ratio=9x16 --duration=10 --bpm=128 --mood=cyber --foley --whisper

# 2. Run 8-Law Mechanical Anti-PPT static linter + 12-beat WCAG contrast & blur contact-sheet telemetry
node scripts/cme.mjs audit ./my-reel/index.html --strict
node scripts/cme.mjs snap ./my-reel/index.html ./my-reel/snaps --ratio=9x16 --strict

# 3. Export 60fps MP4 (or --scale=4k / --codec=prores / --codec=webm-alpha / --codec=gif)
node scripts/cme.mjs export ./my-reel/index.html ./my-reel/reel.mp4 --ratio=9x16 --fps=60 --gpu=auto --audio=./my-reel/audio.wav
```

### Interactive Broadcast Studio HUD (`?studio=1`)
Open any project or starter with `?studio=1` (e.g. `my-reel/index.html?studio=1&ratio=9x16`) to inspect frame-by-frame with:
- **`Space`**: Play / Pause master timeline
- **`←` / `→`** (`Shift` for `±10` frames): Exact 1/60s frame-stepping
- **`B1..B8`**: Instant jump to canonical beat markers
- **`G` / `SAFE`**: Toggle broadcast Safe-Zone action boundary overlay

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

**Cinematic Motion Engine v4.0** adalah suite studio motion graphics broadcast modular karya **Roedy Rustam** untuk berbagai platform AI coding agent (*Antigravity, Claude Code, Cursor, OpenAI Codex, Gemini CLI*). Versi 4.0 menghadirkan arsitektur **5-Gerbang Produksi**, agen spesialis **`cme-motion-director`**, CLI tunggal **`scripts/cme.mjs`**, runtime deterministik **`assets/cme-core.js` v4.0**, kompilator subtitle Whisper multi-format (`.json`, `.srt`, `.vtt`, `.txt`) + **lip-sync 10-viseme per suku kata**, **6 generator foley prosedural + mixer auto-ducking `-1.0 dBTP`**, serta perender **60fps / 4K UHD multi-GPU**.

### Struktur Direktori Plugin Multi-Platform (v4.0)

```text
cinematic-motion-engine/
├── plugin.json                               # Manifest Plugin Antigravity v4.0
├── .claude-plugin/plugin.json                # Manifest Plugin Claude Code
├── .codex-plugin/plugin.json                 # Manifest Plugin OpenAI Codex (+ CODEX.md)
├── gemini-extension.json                     # Manifest Ekstensi Gemini CLI
├── agents/
│   └── cme-motion-director.md                # Subagent Spesialis Sutradara Motion Broadcast
├── rules/
│   └── AGENTS.md                             # Aturan Aktif 8 Hukum Anti-PPT & 5 Gerbang
├── SKILL.md                                  # Master Orchestrator Skill v4.0
├── skills/
│   ├── cinematic-motion-engine/              # Mirror Master Skill (100% SHA-256 Parity)
│   ├── cme-kinetic-typography/SKILL.md       # Sub-Skill: 8 Entrance, 5 Exit, Counter & Whisper
│   ├── cme-camera-rigs-3d/SKILL.md           # Sub-Skill: Kamera #world, Portal, Shake & Shader D(t)
│   ├── cme-cartoon-puppet-rig/SKILL.md       # Sub-Skill: Rigging J() & Lip-Sync 10-Viseme
│   ├── cme-audio-reactive-foley/SKILL.md     # Sub-Skill: Musik, 6 Foley & Auto-Ducking Mixer
│   └── cme-broadcast-renderer/SKILL.md       # Sub-Skill: Render 60fps/4K GPU & Gerbang WCAG QA
├── assets/
│   ├── logo.svg                              # Emblem Vektor Resmi CME v4.0
│   ├── cme-core.js                           # Universal Deterministic Studio Runtime v4.0
│   ├── starter-*.html                        # 6 Starter Resmi (4-Rasio & 12-Tema Siap Pakai)
│   └── style-gallery.html                    # Galeri Referensi 12 Arah Gaya Visual
└── scripts/
    ├── cme.mjs                               # Unified Broadcast Studio CLI (NEW v4.0)
    ├── scaffold-video.mjs                    # Perancah Proyek + Storyboard + Auto-Mix Foley
    ├── generate-foley.mjs                    # 6 Foley SFX + Auto-Ducking Stem Mixer (-1.0 dBTP)
    ├── sync-whisper.mjs                      # Parser JSON/SRT/VTT/TXT & Suku Kata 10-Viseme
    ├── export-video.mjs                      # Perender 60fps/4K (NVENC/VideoToolbox/QSV/AMF/ProRes/GIF)
    ├── audit-anti-ppt.mjs                    # Linter Statis Lengkap 8 Hukum Anti-PPT (--json)
    ├── snap-contact-sheet.mjs                # Contact Sheet 12-Beat + Telemetri Kontras WCAG & Blur
    ├── generate-audio.mjs                    # Sintesis Soundtrack WAV Stereo & AUDIO_FRAMES
    ├── analyze-audio.mjs                     # Ekstraktor Jeda VO (PARA/SEG) & FFT 60fps
    ├── kepala-ekspresi.py                    # Generator 8 Sprite Kepala + Viseme SVG
    └── sync-plugin.mjs                       # Verifikator & Sinkronisator SHA-256
```

---

<a name="panduan-prompting-ai--resep-produksi"></a>
## 💬 Panduan Prompting AI & Resep Produksi

> **📐 Formula Prompt Broadcast v4.0:**  
> `[Mode Starter (opener | explainer | panggung | kolase | katalog | sketsa)]` + `[Gaya Visual (01–12)]` + `[Rasio (16x9 | 9x16 | 1x1 | 4x5)]` + `[Alur Beat & Klaim Utama]` + `[Audio / Whisper SRT / Foley Mix]`

### 1. Reels / TikTok Vertikal `9:16` dengan Karaoke Whisper & Auto-Ducking Foley
```text
Gunakan cinematic-motion-engine untuk membuat video Reels 9:16 berdurasi 12 detik tentang "Arsitektur Edge Zero-Latency".
- Mode=katalog, style=brutalist-telemetry, ratio=9x16, foley aktif, mood=cyber.
- Gunakan counterRoll untuk menggulir angka dari 0 ke 480,000 RPS dan syncWhisperTimeline untuk teks narasi.
- Jalankan cme.mjs audit --strict dan cme.mjs snap --ratio=9x16 --strict, lalu ekspor MP4 60fps dengan akselerasi GPU.
```

### 2. Opener Peluncuran Produk `16:9` 4K UHD
```text
Buat opener peluncuran produk "ANTIGRAVITY ENGINE 4.0" berdurasi 10 detik menggunakan cinematic-motion-engine (mode=opener, style=swiss-grid, scale=4k).
- Deklarasikan 5-Part Structural Fingerprint, gunakan whip-pan camera.into + settle dengan trauma shake pada klaim metrik utama, lalu ekspor ke master-4k.mp4.
```

---

## 📜 License
MIT © [Roedy Rustam](https://github.com/roedyrustam)
