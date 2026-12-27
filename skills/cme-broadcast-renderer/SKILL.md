---
name: cme-broadcast-renderer
description: "Quality gate and video renderer for Cinematic Motion Engine: static anti-PPT audit, headless contact sheet with contrast and overlap checks, GPU/CPU MP4, MOV, WebM and GIF export, motion blur, burned subtitles, multi-ratio batch and After Effects script. Use to verify, preview, render or export a CME composition. Gunakan untuk verifikasi, render, dan ekspor video."
license: MIT
metadata:
  author: "Roedy Rustam"
  version: "8.0.0"
---

# CME Broadcast Renderer & Zero-Tolerance Visual QA Gate (v8.0)

## When to Use / Kapan Dipakai
- Before any delivery: audit, snapshot, then export.
- Producing multi-ratio packs, ProRes/WebM/GIF, burned subtitles or an After Effects `.jsx`.

| Not this skill | Use instead |
| :--- | :--- |
| Authoring or redesigning beats | `cme-storyboard-director` |
| Creating audio | `cme-audio-reactive-foley` |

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

### Overview & Zero-Defect Delivery Pipeline
`cme-broadcast-renderer` is the verification and rendering engine of **Cinematic Motion Engine v8.0**. It enforces a two-stage automated Anti-PPT Quality Gate (comment-aware 8-Law static inspection + headless 12-beat WCAG HTML/SVG contrast, effective font scale, text overlap & motion-blur DOM telemetry) before capturing deterministic 60fps/4K frames via a single-browser multi-tab pool or zero-disk FFmpeg `image2pipe` stream.

### 1. Mandatory Two-Stage Quality Gate (Run Before Every Export)

1. **Stage A — Static 8-Law Mechanical Auditor (`cme.mjs audit`)**:
   Strips JS/CSS comments cleanly and checks all 8 laws across CSS, inline styles, and SVG attributes (`font-size >= 30px`), banning `Math.random()`, `Date.now()`, `performance.now()`, `new Date()`, `setInterval()`, `@keyframes`, and CSS `animation:`:
   ```bash
   node "$CME/scripts/cme.mjs" audit ./index.html --strict
   node "$CME/scripts/cme.mjs" audit ./index.html --strict --json
   ```

2. **Stage B — 12-Beat Headless Contact Sheet & DOM Telemetry (`cme.mjs snap`)**:
   Loads `?clean=1&ratio=<ratio>`, computes WCAG contrast for both HTML and SVG `<text>` (`fill`), checks effective scaled font sizes, detects bounding-box text overlaps, and flags lingering SVG motion blur:
   ```bash
   node "$CME/scripts/cme.mjs" snap ./index.html ./snaps --ratio=16x9 --strict
   ```

---

### 2. Production Export Matrix (`cme.mjs export`, `batch`, `export-ae`)

| Deliverable Target | Command Recipe |
| :--- | :--- |
| **1080p60 Broadcast MP4 (Auto GPU + CPU Fallback)** | `node "$CME/scripts/cme.mjs" export index.html output.mp4 --fps=60 --gpu=auto --audio=audio.wav` |
| **180° Shutter Motion Blur** | `node "$CME/scripts/cme.mjs" export index.html cinema.mp4 --fps=60 --shutter=180 --subframes=3 --audio=audio.wav` |
| **4K UHD (3840x2160 @ 60fps)** | `node "$CME/scripts/cme.mjs" export index.html master-4k.mp4 --fps=60 --scale=4k --codec=hevc --gpu=auto --audio=audio.wav` |
| **Multi-Ratio Batch Pack (`batch`)** | `node "$CME/scripts/cme.mjs" batch index.html ./dist --ratios=16x9,9x16,1x1,4x5 --audio=audio.wav` |
| **Partial Range + Burned Subtitles** | `node "$CME/scripts/cme.mjs" export index.html clip.mp4 --from=2.5 --to=6.0 --burn-srt=subs.srt` |
| **Zero-Disk Pipe / ProRes 4444 / WebM Alpha / GIF** | `--pipe` / `--codec=prores` / `--codec=webm-alpha` / `--codec=gif` |
| **After Effects ExtendScript Bridge** | `node "$CME/scripts/cme.mjs" export-ae storyboard.json --out=comp.jsx` |

---

## Done When / Selesai Jika
- [ ] `audit --strict` and `snap --strict` both exit 0, and you have looked at `contact-sheet.png`.
- [ ] The exported file exists and its duration and ratio match the request.

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Gerbang Kualitas Tanpa Kompromi (v8.0)
`cme-broadcast-renderer` menjamin setiap proyek **Cinematic Motion Engine v8.0** lolos uji mekanis dan visual sebelum dirender:
1. **Gerbang A — Linter Statis 8 Hukum Anti-PPT (`cme.mjs audit --strict`)**: Mengabaikan komentar JS/CSS, mendeteksi `new Date()`, CSS `animation:`, serta inline/SVG `font-size < 30px`.
2. **Gerbang B — Contact Sheet & Telemetri WCAG HTML+SVG (`cme.mjs snap --strict`)**: Menghitung kontras teks HTML maupun SVG `<text>` (`fill`), ukuran efektif setelah scaling `.safe`, tabrakan teks, dan kebocoran blur.
3. **Render Multi-Tab Single-Browser, `batch`, & `export-ae`**: Mendukung `--shutter=180` (termasuk di GIF), `--frame-format=png|jpeg`, `--from`/`--to`, `--burn-srt`, auto-fallback `libx264` jika driver GPU gagal saat runtime, ekspor batch 4 rasio sekaligus, dan ekspor `.jsx` Adobe After Effects.

---

## Orchestration & Integration

- **Receives Routing From**: `cinematic-motion-engine` and `cme-motion-director` at Gate 4.
- **Pairs With**: `cme-kinetic-typography`, `cme-camera-rigs-3d`, `cme-cartoon-puppet-rig`, `cme-audio-reactive-foley`, `visual-ui-auditor`, and `quality-guardian`.
