# Product Requirements Document (PRD) — Cinematic Motion Engine v4.0

| Metadata | Detail |
| :--- | :--- |
| **Product Name** | Cinematic Motion Engine (Modular Broadcast Motion Studio v4.0) |
| **Author** | Roedy Rustam (`https://github.com/roedyrustam`) |
| **Version** | `4.0.0` |
| **License** | MIT |
| **Status** | Production Ready & Verified |
| **Target Platforms** | Antigravity (AGY), Claude Code, Cursor IDE, OpenAI Codex, Gemini CLI, Windsurf |

---

## 1. Executive Summary & Vision
**Cinematic Motion Engine v4.0** transforms AI coding agents into a zero-compromise broadcast motion graphics studio. Traditional LLM-generated HTML animations suffer from five slide-deck defects: isolated `<section class="scene">` opacity fades, wall-clock non-determinism, tiny unreadable `< 20px` SaaS text, unmixed silent timelines, and broken aspect-ratio scaling.

Version `4.0.0` solves all five layers through an end-to-end **5-Gate Broadcast Studio Architecture**:
1. **6-Skill + Specialist Director Topology**: 1 Master Orchestrator (`cinematic-motion-engine`), 1 Native Subagent (`cme-motion-director`), and 5 Domain Sub-Skills (`cme-kinetic-typography`, `cme-camera-rigs-3d`, `cme-cartoon-puppet-rig`, `cme-audio-reactive-foley`, `cme-broadcast-renderer`).
2. **Universal Deterministic Studio SDK (`assets/cme-core.js` v4.0)**: 8 canonical entrances, 5 canonical exits, 3 phrase accretions, localized tabular rolling counters, SVG `getTotalLength()` stroke drawing, `initStage` 4-ratio reflow, interactive `?studio=1` HUD, 10-viseme syllable lip-sync, damped camera trauma shake, and timeline `<video>` clip synchronization.
3. **Multi-Format Whisper & Auto-Ducking Audio Suite**: Native `.json`, `.srt`, `.vtt`, and `.txt` transcript compilation, 6 procedural stereo foley generators, and an automatic `-11 dB` voiceover-ducking stem mixer (`-1.0 dBTP` true-peak ceiling) in pure Node.js.
4. **Two-Stage Mechanical QA Gate**: Static 8-Law AST linter (`audit-anti-ppt.mjs --strict --json`) + 12-beat headless Contact Sheet with live WCAG luminance contrast (`>= 3.0:1`) and lingering motion-blur defect detection (`snap-contact-sheet.mjs --strict`).
5. **Multi-Vendor Hardware GPU 60fps & 4K Export**: Auto-detected NVIDIA `NVENC` (H.264/HEVC), Apple `VideoToolbox`, Intel `QuickSync`, AMD `AMF`, `ProRes 4444` 10-bit Alpha, `WebM VP9` Alpha, and 2-pass Lanczos `GIF`.

---

## 2. Functional Requirements (FR)

| ID | Module | Requirement Specification |
| :--- | :--- | :--- |
| **FR-01** | **Unified Studio CLI (`cme.mjs`)** | Single-entry dispatcher supporting `doctor`, `init`, `audit`, `snap`, `export`, `audio`, `foley`, `whisper`, `analyze`, `gallery`, and `sync`. |
| **FR-02** | **6 Official Starters & 12 Themes** | All 6 `assets/starter-*.html` templates bind CSS variables (`--cme-bg`, `--cme-ink`, `--cme-accent`, `--cme-secondary`, `--cme-grid`) and adapt seamlessly across `16:9`, `9:16`, `1:1`, and `4:5`. |
| **FR-03** | **Whisper Multi-Format & 10-Viseme Sync** | `sync-whisper.mjs` parses JSON, SRT, WebVTT, and TXT into word karaoke spans + Indonesian/English syllable visemes (`A, E, I, O, U, MBP, FV, LN, WQ, REST`). |
| **FR-04** | **Procedural Foley & Auto-Ducking Mixer** | `generate-foley.mjs` synthesizes `whoosh`, `impact`, `click`, `riser`, `shutter`, `typewriter` stems and mixes music + foley + auto-ducked VO at 44.1kHz 16-bit Stereo PCM. |
| **FR-05** | **8-Law Anti-PPT & WCAG Gate** | `audit-anti-ppt.mjs` enforces all 8 structural laws statically; `snap-contact-sheet.mjs` verifies runtime font sizes (`>= 30px`), WCAG contrast (`>= 3.0:1`), safe zones, and blur detachment. |
| **FR-06** | **60fps / 4K Multi-GPU Video Export** | `export-video.mjs` supports multi-worker chunk capture and zero-disk `--pipe` streaming across `1080p`, `1440p`, and `4k` (`deviceScaleFactor: 2`). |

---

## 3. Non-Functional Budgets (NFR)
- **Frame Determinism**: `100%` reproducible frame output at any arbitrary `t = frame / 60` across independent Chromium workers (`0` tolerance for wall-clock or unseeded PRNG functions).
- **Zero Native Build Dependencies**: Core audio synthesis, WAV decoding, SRT/VTT parsing, stem ducking, and static AST auditing execute on standard Node.js `>= 18.0.0` with zero native C++ addons.
- **Repository-to-Skill Parity**: `100%` SHA-256 byte identity between root `SKILL.md`/`assets/`/`references/`/`scripts/` and `skills/cinematic-motion-engine/`, verified via `npm test`.
