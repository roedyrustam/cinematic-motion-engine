---
name: cme-broadcast-renderer
description: "Parallel 60fps & 4K broadcast video renderer and quality gate v4.0 — hardware GPU encoding (NVIDIA NVENC H.264/HEVC, Apple VideoToolbox, Intel QSV, AMD AMF), ProRes 4444 10-bit Alpha, WebM VP9 Alpha, 2-pass GIF, 8-Law Anti-PPT AST auditor, and 12-beat WCAG/blur telemetry contact sheet / Perender video broadcast 60fps/4K terakselerasi GPU & gerbang QA v4.0."
author: "Roedy Rustam"
version: "4.0.0"
license: MIT
---

# CME Broadcast Renderer & Zero-Tolerance Visual QA Gate (v4.0)

[English](#english) | [Bahasa Indonesia](#bahasa-indonesia) | [Orchestration & Integration](#orchestration--integration)

---

<a name="english"></a>
## English

### Overview & Zero-Defect Delivery Pipeline
`cme-broadcast-renderer` is the final verification and rendering engine of **Cinematic Motion Engine v4.0**. It enforces a two-stage automated Anti-PPT Quality Gate (static 8-law AST inspection + headless 12-beat WCAG contrast & motion-blur DOM telemetry) before capturing deterministic 60fps/4K frames via multi-worker Chromium instances or zero-disk FFmpeg `image2pipe` streams.

### 1. Rendering & QA Architecture

```mermaid
flowchart LR
    AUD["1. audit-anti-ppt.mjs\n(8-Law Static AST Gate)"] --> SNAP["2. snap-contact-sheet.mjs\n(12-Beat PNG + WCAG & Blur Check)"]
    SNAP --> WORK["3. Headless Workers / --pipe\n(await OPENER.seekFrame(t))"]
    WORK --> GPU["4. FFmpeg GPU Encoder\n(NVENC / VideoToolbox / QSV / AMF)"]
    GPU --> OUT["5. Master Deliverable\n(MP4 / HEVC / ProRes 4444 / WebM / GIF)"]
```

---

### 2. Mandatory Two-Stage Quality Gate (Run Before Every Export)

1. **Stage A — Static 8-Law Mechanical Auditor (`cme.mjs audit`)**:
   Verifies zero slide-deck `<section class="scene">` containers, zero `Math.random()` / `Date.now()` / `performance.now()` / `setInterval()` / `@keyframes`, CSS font floor `>= 30px`, `>= 2` living surface layers, unified `#world`/`#camera-rig`, `J()` rig discipline, and `window.OPENER.seekFrame`:
   ```bash
   node scripts/cme.mjs audit ./index.html --strict
   # Optional machine-readable JSON output for CI pipelines:
   node scripts/cme.mjs audit ./index.html --strict --json
   ```

2. **Stage B — 12-Beat Headless Contact Sheet & DOM Telemetry (`cme.mjs snap`)**:
   Loads `?clean=1&ratio=<ratio>`, seeks across `window.OPENER.BEATS` (or 12 evenly spaced timestamps), computes live WCAG relative luminance contrast (`>= 3.0:1`), checks safe-zone clipping, detects lingering SVG motion-blur bugs on settled beats, and outputs `contact-sheet.png` + `audit-report.json`:
   ```bash
   node scripts/cme.mjs snap ./index.html ./snaps --ratio=16x9 --strict
   ```
   **Mandatory Visual Check**: Always inspect `snaps/contact-sheet.png` using `read_file` to confirm visual composition balance, zero overlapping text, and clean beat progression before final video export.

---

### 3. Production Export Matrix (`cme.mjs export`)

| Deliverable Target | Command Recipe |
| :--- | :--- |
| **1080p60 Broadcast MP4 (Auto GPU)** | `node scripts/cme.mjs export index.html output.mp4 --fps=60 --gpu=auto --audio=audio.wav` |
| **4K UHD (3840x2160 @ 60fps Supersampled)** | `node scripts/cme.mjs export index.html master-4k.mp4 --fps=60 --scale=4k --codec=hevc --gpu=auto --audio=audio.wav` |
| **9:16 Vertical Reels / TikTok / Shorts** | `node scripts/cme.mjs export index.html reel-9x16.mp4 --ratio=9x16 --fps=60 --gpu=auto --audio=audio.wav` |
| **Zero-Disk Streaming Mode (`--pipe`)** | `node scripts/cme.mjs export index.html fast.mp4 --pipe --gpu=auto --audio=audio.wav` |
| **Apple ProRes 4444 (10-bit + Alpha + PCM)** | `node scripts/cme.mjs export index.html overlay.mov --codec=prores --fps=60 --audio=audio.wav` |
| **WebM VP9 Transparent Overlay** | `node scripts/cme.mjs export index.html overlay.webm --codec=webm-alpha --fps=60` |
| **Crisp 2-Pass Palette Preview GIF** | `node scripts/cme.mjs export index.html preview.gif --codec=gif` |

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Gerbang Kualitas Tanpa Kompromi
`cme-broadcast-renderer` menjamin setiap proyek **Cinematic Motion Engine v4.0** teruji secara mekanis dan visual sebelum dirender menjadi berkas video siaran:
1. **Gerbang A — Linter Statis 8 Hukum Anti-PPT (`cme.mjs audit --strict`)**: Menolak kode yang mengandung container slide-deck, fungsi acak/waktu nyata (`Math.random`, `Date.now`, `performance.now`, `setInterval`, `@keyframes`), ukuran huruf `< 30px`, atau kehilangan `window.OPENER.seekFrame`.
2. **Gerbang B — Contact Sheet 12-Beat & Telemetri WCAG (`cme.mjs snap --strict`)**: Memotret seluruh beat penting, menghitung rasio kontras keterbacaan WCAG secara langsung di DOM, mendeteksi kebocoran filter motion blur yang lupa dicopot saat kamera berhenti, dan menyusun `contact-sheet.png` + `audit-report.json`.
3. **Akselerasi Perangkat Keras GPU Multi-Vendor & Multi-Codec**: Mendeteksi otomatis **NVIDIA NVENC** (`h264_nvenc` / `hevc_nvenc`), **Apple Silicon VideoToolbox**, **Intel QuickSync (`qsv`)**, dan **AMD AMF (`amf`)** dengan fallback otomatis ke `libx264` kualitas tinggi (`CRF 12`), mendukung resolusi hingga **4K UHD (`--scale=4k`)**, transparansi **ProRes 4444** (`.mov`) & **WebM VP9** (`.webm`), serta **GIF 2-pass palettegen**.

---

## Orchestration & Integration

- **Receives Routing From**: `cinematic-motion-engine` (Master Orchestrator) and `cme-motion-director` agent at Gate 4.
- **Validates Outputs Of**: `cme-kinetic-typography` (font floor & contrast), `cme-camera-rigs-3d` (safe-zone bounds & blur detachment), `cme-cartoon-puppet-rig` (`J()` rig & `>= 10` stage props), and muxes master audio from `cme-audio-reactive-foley`.
- **Connects To**: `visual-ui-auditor` and `quality-guardian` for automated multimodal inspection of `snaps/contact-sheet.png`.
