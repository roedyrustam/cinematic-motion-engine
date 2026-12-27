# 🎬 Cinematic Motion Engine v8.0

> **Declarative Storyboard IR, Live Studio Server, Native MCP Server, Natural Voice Studio (2-Pass `-16 LUFS` + Co-Articulated Multi-Speaker Visemes), 16 Broadcast Material Styles, 2-Bone IK & 2.5D Parallax Cartoon Stage, 9:16 Viral Shorts, Multi-Ratio Batch & After Effects Export, 180° Shutter Motion Blur & 60fps/4K GPU Video Engine for AI Agents**  
> *(Antigravity · Claude Code · Cursor · OpenAI Codex · Gemini CLI · Windsurf)*

[![Version](https://img.shields.io/badge/version-8.0.0-FF3B1D)](https://github.com/roedyrustam/cinematic-motion-engine)
[![Author](https://img.shields.io/badge/Author-Roedy_Rustam-2563EB)](https://github.com/roedyrustam)
[![Engine](https://img.shields.io/badge/Runtime-cme--core_v8.0_%2B_GSAP_%2B_Three.js_%2B_WebGPU-34D399)](https://github.com/roedyrustam/cinematic-motion-engine)
[![Output](https://img.shields.io/badge/Render-1080p_%2F_4K_%40_60fps_NVENC_QSV_AMF_VideoToolbox_ProRes-D4FF33)](https://github.com/roedyrustam/cinematic-motion-engine)

![Cinematic Motion Engine — 16 Broadcast Style Directions](./docs/gallery/style-gallery-overview.png)

[English](#english) | [Modular Suite (v8.0)](#-modular-6-skill--director-suite-v80) | [Style Gallery](#-visual-style-gallery--7-official-starters) | [Unified CLI](#-unified-studio-cli-cmemjs) | [Bahasa Indonesia](#bahasa-indonesia) | [Panduan Prompting (ID)](#-panduan-prompting-ai--resep-produksi)

---

<a name="english"></a>
## English

**Cinematic Motion Engine v8.0** by **Roedy Rustam** turns AI coding agents into an end-to-end broadcast motion graphics & animated short studio. It combines a **Declarative Storyboard IR & Compiler (`cme compile`)**, a **Live Studio HTTP Server (`cme studio`)** with synced audio playback & SSE live-reload, a **Native Stdio MCP Server (`cme mcp`)**, **Natural Voice Studio (`cme vo`)** with 2-pass `-16 LUFS` FFmpeg mastering and multi-speaker co-articulated 10-viseme lip-sync, **16 Material Style Directions + Brand Kit support**, **8 Mechanical Anti-PPT Laws**, deterministic tweened SVG motion blur, **2-Bone Analytical IK & 2.5D Parallax**, **180° shutter-angle motion blur**, **Radix-2 FFT audio + 12 procedural foley SFX + custom `--bgm` lookahead auto-ducking**, **Multi-Ratio Batch & After Effects `.jsx` Export**, and **60fps / 4K GPU-accelerated rendering**.

---

## 🧩 Modular 7-Skill + Director Suite (v8.0)

| Component | Role & Core Capabilities | Primary Assets & Scripts |
| :--- | :--- | :--- |
| **`cinematic-motion-engine`** *(Master)* | 5-Gate workflow, 24 Opener Concepts, **16 Material Style Directions**, Declarative Storyboard IR, Live Studio Server, Native Stdio MCP Server, unified `cme.mjs` CLI. | `SKILL.md`, `scripts/cme.mjs`, `scripts/compile-storyboard.mjs`, `scripts/studio-server.mjs`, `scripts/cme-mcp.mjs` |
| **`cme-motion-director`** *(Agent)* | Specialist autonomous Motion Director subagent (`agents/cme-motion-director.md`) for multi-step production & QA. | `agents/cme-motion-director.md` |
| **`cme-storyboard-director`** | Brief to plan: mode, style, 5-part fingerprint, `storyboard.json` validate & compile. | `scripts/compile-storyboard.mjs`, `references/storyboard.schema.json` |
| **`cme-kinetic-typography`** | **8 entrances**, **5 exits**, **3 phrase accretions**, localized `counterRoll`, `CME.ui.viralCaptions`, Whisper karaoke, 1080p legibility floor (`>= 30px`). | `cme-core.js` (`CME.text.*`), `scripts/sync-whisper.mjs` |
| **`cme-camera-rigs-3d`** | Continuous `#world`, `CME.mountAtmosphere`, `CME.applyBrandKit`, deterministic tweened blur, `CME.syncThreeCamera`, `CME.createParallaxRig`, `camThrough`, trauma `shake`, $D(t)$ shaders. | `cme-core.js` (`CME.createCameraRig`), `starter-opener.html` |
| **`cme-cartoon-puppet-rig`** | Articulated SVG joints `J(el, tx, ty)`, **2-Bone Analytical IK (`solveIK`)**, follow-through physics, Anti-Miniature zoom `[1.08, 1.95]`, **co-articulated multi-speaker 10-viseme lip-sync (`sampleVisemePose`)**. | `scripts/kepala-ekspresi.py`, `starter-explainer-panggung.html` |
| **`cme-audio-reactive-foley`** | **Natural Voice Studio (`cme.mjs vo`)** with 2-pass `-16 LUFS` mastering, 7-mood music, **12 procedural foley SFX**, custom `--bgm` + 25ms lookahead auto-ducking mixer, Radix-2 FFT `PARA`/`SEG` analyzer. | `generate-vo.mjs`, `generate-audio.mjs`, `generate-foley.mjs`, `analyze-audio.mjs` |
| **`cme-broadcast-renderer`** | Single-browser multi-tab & `--pipe` **60fps / 4K UHD** exporter with runtime CPU fallback, **180° shutter motion blur**, `--burn-srt`, `batch` & `export-ae`, comment-aware 8-Law static & HTML/SVG WCAG contact sheet. | `export-video.mjs`, `batch-export.mjs`, `export-ae.mjs`, `audit-anti-ppt.mjs`, `snap-contact-sheet.mjs` |

---

## 🎨 Visual Style Gallery & 7 Official Starters

### 1. The 7 Official Production Starters (`assets/starter-*.html`)
Every starter natively supports all **16 `--cme-*` Material Style Themes**, all **4 Aspect Ratios (`16:9`, `9:16`, `1:1`, `4:5`)**, interactive **Studio HUD (`?studio=1`)** with synced audio & Live Theme Switcher, and headless `?clean=1` capture:

| 1. Launch Opener & 3D Shader Rig (`starter-opener.html`) | 2. Aksi Kontinu & Phrase Accretion (`starter-explainer.html`) |
| :---: | :---: |
| ![Starter Opener](./docs/gallery/starter-opener.png) | ![Starter Explainer](./docs/gallery/starter-explainer.png) |
| **Theme-synced `D(t)` 3D lattice + rolling counter + trauma shake** | **VO `SEG`/`PARA` sync + `slam` / `block` / `multiply` accretion** |

| 3. Living Cartoon Stage (`starter-explainer-panggung.html`) | 4. Paper Collage & Visual Journalism (`starter-explainer-kolase.html`) |
| :---: | :---: |
| ![Starter Panggung](./docs/gallery/starter-explainer-panggung.png) | ![Starter Kolase](./docs/gallery/starter-explainer-kolase.png) |
| **2-Bone IK + Golden-Hour Sun Shafts + Co-Articulated Visemes** | **Tactile paper cutout rims + `quantizeTime` stepped motion + red yarn** |

| 5. Clean White Studio Catalog (`starter-explainer-katalog.html`) | 6. Vintage Blueprint & Sketch (`starter-explainer-sketsa.html`) |
| :---: | :---: |
| ![Starter Katalog](./docs/gallery/starter-explainer-katalog.png) | ![Starter Sketsa](./docs/gallery/starter-explainer-sketsa.png) |
| **Pure cyclorama + 3D Isometric Exploded-View stack + RPS counter** | **Cyanotype `#091D34` grid + exact `drawStroke` patent schematics** |

| 7. Viral 9:16 Shorts (`starter-shorts-viral.html`) |
| :---: |
| ![Starter Shorts Viral](./docs/gallery/starter-shorts-viral.png) |
| **Native 1080x1920 + 3D particles + 3-word `viralCaptions` + Platform Safe Zones** |

### 2. The 16 Curated Broadcast Material Style Directions (`assets/style-gallery.html`)

| `01 · swiss-grid` | `02 · kartun-kolase` | `03 · jurnalisme-visual` | `04 · katalog-putih` |
| :---: | :---: | :---: | :---: |
| ![Swiss Grid](./docs/gallery/style-01-swiss-grid.png) | ![Kartun Kolase](./docs/gallery/style-02-kartun-kolase.png) | ![Jurnalisme Visual](./docs/gallery/style-03-jurnalisme-visual.png) | ![Katalog Putih](./docs/gallery/style-04-katalog-putih.png) |

| `05 · sketsa-vintage` | `06 · kartun-panggung` | `07 · bauhaus-geo` | `08 · brutalist-telemetry` |
| :---: | :---: | :---: | :---: |
| ![Sketsa Vintage](./docs/gallery/style-05-sketsa-vintage.png) | ![Kartun Panggung](./docs/gallery/style-06-kartun-panggung.png) | ![Bauhaus Geo](./docs/gallery/style-07-bauhaus-geo.png) | ![Brutalist Telemetry](./docs/gallery/style-08-brutalist-telemetry.png) |

| `09 · editorial-film` | `10 · isometric-blueprint` | `11 · spatial-optics` | `12 · data-sculpture` |
| :---: | :---: | :---: | :---: |
| ![Editorial Film](./docs/gallery/style-09-editorial-film.png) | ![Isometric Blueprint](./docs/gallery/style-10-isometric-blueprint.png) | ![Spatial Optics](./docs/gallery/style-11-spatial-optics.png) | ![Data Sculpture](./docs/gallery/style-12-data-sculpture.png) |

| `13 · risograph-zine` | `14 · bento-saas-pro` | `15 · liquid-chrome` | `16 · anime-cel-cinema` |
| :---: | :---: | :---: | :---: |
| ![Risograph Zine](./docs/gallery/style-13-risograph-zine.png) | ![Bento SaaS Pro](./docs/gallery/style-14-bento-saas-pro.png) | ![Liquid Chrome](./docs/gallery/style-15-liquid-chrome.png) | ![Anime Cel Cinema](./docs/gallery/style-16-anime-cel-cinema.png) |

---

> **Requires Node.js 22.12 or newer.** / Membutuhkan Node.js 22.12 atau lebih baru.

## ⚡ Unified Studio CLI (`cme.mjs`)

```bash
# 0. Verify Chrome/Edge, FFmpeg GPU encoders, Natural Voice TTS providers, Python Pillow & parity
node scripts/cme.mjs doctor

# 1. Synthesize multi-speaker VO with 2-pass -16 LUFS Broadcast Vocal Mastering + 10-viseme sync
node scripts/cme.mjs vo "[NARATOR:doc-warm] Every frame matters. [pause:400ms] [HOST:shorts-punchy] Rendered at 60fps." --master=broadcast --out=./vo.wav --whisper=./whisper-words.js

# 2. One-command scaffold with auto-VO, custom BGM, Brand Kit, foley & 16-style theme
node scripts/cme.mjs init ./my-reel --mode=shorts --style=bento-saas-pro --ratio=9x16 --vo="Selamat datang di era video terprogram." --vo-preset=id-narrator --foley

# 3. Or compile declarative Storyboard IR -> index.html & launch Live Studio Server
node scripts/cme.mjs compile ./my-reel/storyboard.json --audit
node scripts/cme.mjs studio ./my-reel

# 4. Run 8-Law Mechanical Anti-PPT static linter + 12-beat WCAG contrast & blur telemetry
node scripts/cme.mjs audit ./my-reel/index.html --strict
node scripts/cme.mjs snap ./my-reel/index.html ./my-reel/snaps --ratio=9x16 --strict

# 5. Export 60fps MP4 (or batch all 4 ratios / export After Effects .jsx)
node scripts/cme.mjs export ./my-reel/index.html ./my-reel/reel.mp4 --ratio=9x16 --fps=60 --shutter=180 --gpu=auto --audio=./my-reel/audio.wav
node scripts/cme.mjs batch ./my-reel/index.html ./my-reel/dist --ratios=16x9,9x16,1x1,4x5 --audio=./my-reel/audio.wav
node scripts/cme.mjs export-ae ./my-reel/storyboard.json --out=./my-reel/comp.jsx
```

### Interactive Broadcast Studio HUD (`?studio=1`) & `cme studio`
Open any project via `node scripts/cme.mjs studio ./my-reel` (or `index.html?studio=1&audio=./audio.wav`):
- **`Space`**: Play / Pause master timeline + synced audio track
- **`←` / `→`** (`Shift` for `±10` frames): Exact 1/60s frame-stepping
- **`M` / `VOL`**: Mute / unmute synced audio playback
- **`B1..B8`**: Instant jump to canonical beat markers
- **Live 16-Style Switcher**: Preview all 16 material styles & 3D theme colors in real time
- **`G` / `SAFE`**: Cycle Broadcast, TikTok, and YouTube Shorts safe-zone overlays

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

**Cinematic Motion Engine v8.0** adalah suite studio motion graphics broadcast modular karya **Roedy Rustam** untuk platform AI coding agent (*Antigravity, Claude Code, Cursor, OpenAI Codex, Gemini CLI*). Versi 7.0 menghadirkan **Storyboard IR deklaratif (`storyboard.json` + `cme compile`)**, **Live Studio HTTP Server (`cme studio`)**, **Native Stdio MCP Server (`cme mcp`)**, **Natural Voice Studio** dengan **2-pass `-16 LUFS` mastering** & **lip-sync 10-viseme ko-artikulasi multi-pembicara**, **16 gaya visual material + Brand Kit**, **12 foley SFX + custom `--bgm` lookahead auto-ducking**, **Multi-Ratio Batch Export**, **After Effects `.jsx` bridge**, serta perender **60fps / 4K UHD** terakselerasi GPU dengan fallback CPU otomatis.

### Struktur Direktori Plugin Multi-Platform (v8.0)

```text
cinematic-motion-engine/
├── plugin.json                               # Manifest Plugin Antigravity v8.0
├── .claude-plugin/plugin.json                # Manifest Plugin Claude Code
├── .codex-plugin/plugin.json                 # Manifest Plugin OpenAI Codex (+ CODEX.md)
├── gemini-extension.json                     # Manifest Ekstensi Gemini CLI
├── agents/cme-motion-director.md             # Subagent Spesialis Sutradara Motion Broadcast
├── rules/AGENTS.md                           # Aturan Aktif 8 Hukum Anti-PPT & 5 Gerbang
├── SKILL.md                                  # Master Orchestrator Skill v8.0
├── references/storyboard.schema.json         # Skema Storyboard IR Deklaratif v8.0
├── skills/                                   # Mirror Master + 5 Domain Sub-Skills
├── assets/
│   ├── logo.svg                              # Emblem Vektor Resmi CME
│   ├── cme-core.js                           # Universal Deterministic Studio Runtime v8.0
│   ├── starter-*.html                        # 7 Starter Resmi (4-Rasio & 16-Tema Siap Pakai)
│   └── style-gallery.html                    # Galeri Referensi 16 Arah Gaya Visual
├── tests/                                    # Suite Automated Unit & Integration Tests
└── scripts/
    ├── lib/                                  # Shared meta.mjs, browser.mjs, wav.mjs (Radix-2 FFT)
    ├── cme.mjs                               # Unified Broadcast Studio CLI v8.0
    ├── cme-mcp.mjs                           # Native Zero-Dependency Stdio MCP Server
    ├── compile-storyboard.mjs                # Validator & Compiler Storyboard IR -> HTML
    ├── studio-server.mjs                     # Localhost Live Studio Server (Audio Sync + SSE)
    ├── batch-export.mjs                      # Multi-Ratio Batch Exporter (16x9/9x16/1x1/4x5)
    ├── export-ae.mjs                         # Adobe After Effects ExtendScript (.jsx) Bridge
    ├── vendor-sync.mjs                       # Offline Vendor Cache (GSAP / Three.js)
    ├── scaffold-video.mjs                    # Perancah Proyek + BGM/Brand/VO/Foley
    ├── generate-vo.mjs                       # Natural Voice Studio (2-Pass -16 LUFS + Viseme)
    ├── generate-foley.mjs                    # 12 Foley SFX + Custom BGM Lookahead Mixer
    ├── sync-whisper.mjs                      # Parser JSON/SRT/VTT/TXT & Suku Kata 10-Viseme
    ├── export-video.mjs                      # Perender 60fps/4K (Multi-Tab GPU + Fallback + SRT)
    ├── audit-anti-ppt.mjs                    # Linter Statis Comment-Aware 8 Hukum Anti-PPT
    ├── snap-contact-sheet.mjs                # Contact Sheet 12-Beat + Telemetri WCAG HTML/SVG
    ├── generate-audio.mjs                    # Sintesis Soundtrack WAV Stereo (7 Mood)
    ├── analyze-audio.mjs                     # Ekstraktor Jeda VO (PARA/SEG) & Radix-2 FFT
    ├── kepala-ekspresi.py                    # Generator 8 Sprite Kepala + Viseme SVG
    └── sync-plugin.mjs                       # Verifikator SHA-256, Orphan & Version Parity
```

---

<a name="panduan-prompting-ai--resep-produksi"></a>
## 💬 Panduan Prompting AI & Resep Produksi

> **📐 Formula Prompt Broadcast v8.0:**  
> `[Mode Starter (opener | shorts | explainer | panggung | kolase | katalog | sketsa)]` + `[Gaya Visual (01–16)]` + `[Rasio (16x9 | 9x16 | 1x1 | 4x5)]` + `[Alur Beat & Klaim Utama]` + `[Natural VO / Custom BGM / Whisper / Foley]`

### 1. Reels / TikTok Vertikal `9:16` dengan Natural VO & Viral Captions
```text
Gunakan cinematic-motion-engine untuk membuat video Reels 9:16 berdurasi 12 detik tentang "Arsitektur Edge Zero-Latency".
- Mode=shorts, style=bento-saas-pro, ratio=9x16, foley aktif, mood=cyber, vo-preset=id-narrator.
- Gunakan counterRoll untuk menggulir angka dari 0 ke 480,000 RPS dan CME.ui.viralCaptions untuk subtitle 3 kata.
- Jalankan cme.mjs audit --strict dan cme.mjs snap --ratio=9x16 --strict, lalu ekspor MP4 60fps dengan --shutter=180.
```

### 2. Produksi Deklaratif via `storyboard.json` + Multi-Ratio Batch
```text
Susun storyboard.json (mengikuti references/storyboard.schema.json) untuk peluncuran produk "ANTIGRAVITY ENGINE 8.0",
kompilasi dengan `cme compile storyboard.json --audit`, uji lewat `cme snap --strict`,
lalu ekspor paket 16x9, 9x16, 1x1, dan 4x5 sekaligus menggunakan `cme batch`.
```

---

## 📜 License
MIT © [Roedy Rustam](https://github.com/roedyrustam)
