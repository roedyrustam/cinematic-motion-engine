# 🎬 Cinematic Motion Engine v6.0

> **Natural Voice Studio & 16-Style Broadcast Programmatic Motion Graphics Suite — Multi-Provider Ultra-Natural TTS (ElevenLabs / Gemini 2.5 / OpenAI / Edge-TTS Multilingual + `-16 LUFS` Mastering), 16 Material Styles, 2-Bone IK & 2.5D Parallax Cartoon Stage, 9:16 Viral Shorts, 180° Shutter Motion Blur & 60fps/4K GPU Video Engine for AI Agents**  
> *(Antigravity · Claude Code · Cursor · OpenAI Codex · Gemini CLI · Windsurf)*

[![Version](https://img.shields.io/badge/version-6.0.0-FF3B1D)](https://github.com/roedyrustam/cinematic-motion-engine)
[![Author](https://img.shields.io/badge/Author-Roedy_Rustam-2563EB)](https://github.com/roedyrustam)
[![Engine](https://img.shields.io/badge/Runtime-cme--core_v6.0_%2B_GSAP_%2B_Three.js_%2B_WebGPU-34D399)](https://github.com/roedyrustam/cinematic-motion-engine)
[![Output](https://img.shields.io/badge/Render-1080p_%2F_4K_%40_60fps_NVENC_QSV_AMF_VideoToolbox_ProRes-D4FF33)](https://github.com/roedyrustam/cinematic-motion-engine)

![Cinematic Motion Engine — 16 Broadcast Style Directions](./docs/gallery/style-gallery-overview.png)

[English](#english) | [Modular Suite (v6.0)](#-modular-6-skill--director-suite-v60) | [Style Gallery](#-visual-style-gallery--7-official-starters) | [Unified CLI](#-unified-studio-cli-cmemjs) | [Bahasa Indonesia](#bahasa-indonesia) | [Panduan Prompting (ID)](#-panduan-prompting-ai--resep-produksi)

---

<a name="english"></a>
## English

**Cinematic Motion Engine v6.0** by **Roedy Rustam** turns AI coding agents into an end-to-end broadcast motion graphics & animated short studio. It combines a **Natural Voice Studio** (ElevenLabs, Gemini 2.5 TTS, OpenAI `gpt-4o-mini-tts`, Edge-TTS Multilingual, Piper + `-16 LUFS` FFmpeg Broadcast Vocal Chain + multi-speaker `[SPEAKER:preset]` & `[pause:450ms]` markup), **16 Material Style Directions** with live Studio HUD switching, **8 Mechanical Anti-PPT Laws**, a unified `#world` spatial camera rig, **2-Bone Analytical IK & 2.5D Parallax** cartoon rigging, **180° shutter-angle motion blur**, **True 3-Band FFT audio + 12 procedural foley SFX + auto-ducking mixer**, and **60fps / 4K GPU-accelerated video export**.

---

## 🧩 Modular 6-Skill + Director Suite (v6.0)

| Component | Role & Core Capabilities | Primary Assets & Scripts |
| :--- | :--- | :--- |
| **`cinematic-motion-engine`** *(Master)* | 5-Gate workflow governance, 24 Opener Concepts, **16 Material Style Directions**, 5-Part Structural Fingerprint, unified `cme.mjs` CLI. | `SKILL.md`, `scripts/cme.mjs`, `scripts/scaffold-video.mjs` |
| **`cme-motion-director`** *(Agent)* | Specialist autonomous Motion Director subagent (`agents/cme-motion-director.md`) for multi-step production & QA. | `agents/cme-motion-director.md` |
| **`cme-kinetic-typography`** | **8 entrances**, **5 exits**, **3 phrase accretions** (`slam`, `block`, `multiply`), localized `counterRoll`, `CME.ui.viralCaptions`, Whisper karaoke, 1080p legibility floor (`>= 30px`). | `cme-core.js` (`CME.text.*`), `scripts/sync-whisper.mjs` |
| **`cme-camera-rigs-3d`** | Continuous `#world` (`4720x3880`), `CME.mountAtmosphere`, `CME.syncThreeCamera`, `CME.createParallaxRig`, 4-phase flight, `camThrough`, trauma `shake`, SVG directional blur, $D(t)$ shaders. | `cme-core.js` (`CME.createCameraRig`), `starter-opener.html` |
| **`cme-cartoon-puppet-rig`** | Articulated SVG joint proxies `J(el, tx, ty)`, **2-Bone Analytical IK (`solveIK`)**, follow-through physics, golden-hour rim light, Anti-Miniature zoom `[1.08, 1.95]`, **10-viseme layered mouth lip-sync**. | `scripts/kepala-ekspresi.py`, `starter-explainer-panggung.html` |
| **`cme-audio-reactive-foley`** | **Natural Voice Studio (`cme.mjs vo`)** with ElevenLabs/Gemini/OpenAI/Edge-TTS + `-16 LUFS` mastering, 7-mood True 3-Band FFT soundtrack, **12 procedural foley SFX**, **auto-ducking VO/music/foley mixer**, `PARA`/`SEG` analyzer. | `generate-vo.mjs`, `generate-audio.mjs`, `generate-foley.mjs`, `analyze-audio.mjs` |
| **`cme-broadcast-renderer`** | Parallel worker & zero-disk `--pipe` **60fps / 4K UHD** exporter with **180° shutter motion blur**, GPU codecs (`NVENC`, `VideoToolbox`, `QSV`, `AMF`, `ProRes 4444`, `WebM Alpha`, `GIF`), 8-Law AST & WCAG/overlap contact sheet. | `export-video.mjs`, `audit-anti-ppt.mjs`, `snap-contact-sheet.mjs` |

---

## 🎨 Visual Style Gallery & 7 Official Starters

### 1. The 7 Official Production Starters (`assets/starter-*.html`)
Every starter natively supports all **16 `--cme-*` Material Style Themes**, all **4 Aspect Ratios (`16:9`, `9:16`, `1:1`, `4:5`)**, interactive **Studio HUD (`?studio=1`)** with Live Theme Switcher, and headless `?clean=1` capture:

| 1. Launch Opener & 3D Shader Rig (`starter-opener.html`) | 2. Aksi Kontinu & Phrase Accretion (`starter-explainer.html`) |
| :---: | :---: |
| ![Starter Opener](./docs/gallery/starter-opener.png) | ![Starter Explainer](./docs/gallery/starter-explainer.png) |
| **Camera-synced `D(t)` 3D lattice + rolling counter + trauma shake** | **VO `SEG`/`PARA` sync + `slam` / `block` / `multiply` accretion** |

| 3. Living Cartoon Stage (`starter-explainer-panggung.html`) | 4. Paper Collage & Visual Journalism (`starter-explainer-kolase.html`) |
| :---: | :---: |
| ![Starter Panggung](./docs/gallery/starter-explainer-panggung.png) | ![Starter Kolase](./docs/gallery/starter-explainer-kolase.png) |
| **2-Bone IK + Golden-Hour Sun Shafts + Rim Light + 10-viseme lip-sync** | **Tactile paper cutout rims + `steps(5)` stop-motion + red yarn map** |

| 5. Clean White Studio Catalog (`starter-explainer-katalog.html`) | 6. Vintage Blueprint & Sketch (`starter-explainer-sketsa.html`) |
| :---: | :---: |
| ![Starter Katalog](./docs/gallery/starter-explainer-katalog.png) | ![Starter Sketsa](./docs/gallery/starter-explainer-sketsa.png) |
| **Pure cyclorama + 3D Isometric Exploded-View stack + RPS counter** | **Cyanotype `#091D34` grid + exact `drawStroke` patent schematics** |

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

## ⚡ Unified Studio CLI (`cme.mjs`)

```bash
# 0. Verify Chrome/Edge, FFmpeg GPU encoders, Natural Voice TTS providers, Python Pillow & SHA-256 parity
node scripts/cme.mjs doctor

# 1. Synthesize ultra-natural multi-speaker voiceover with -16 LUFS Broadcast Vocal Mastering + 10-viseme sync
node scripts/cme.mjs vo "[NARATOR:doc-warm] Every frame matters. [pause:400ms] [HOST:shorts-punchy] Rendered at 60fps." --master=broadcast --out=./vo.wav --whisper=./whisper-words.js

# 2. One-command scaffold with auto-VO, auto-duration, auto-ducking (-12dB), foley & 16-style theme
node scripts/cme.mjs init ./my-reel --mode=shorts --style=bento-saas-pro --ratio=9x16 --vo="Selamat datang di era video terprogram." --vo-preset=id-narrator --foley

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
