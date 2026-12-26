# Product Requirements Document (PRD) — Cinematic Motion Engine v7.0

| Metadata | Detail |
| :--- | :--- |
| **Product Name** | Cinematic Motion Engine (Declarative Broadcast Motion & Studio Suite v7.0) |
| **Author** | Roedy Rustam (`https://github.com/roedyrustam`) |
| **Version** | `7.0.0` |
| **License** | MIT |
| **Status** | Production Ready & Verified |
| **Target Platforms** | Antigravity (AGY), Claude Code, Cursor IDE, OpenAI Codex, Gemini CLI, Windsurf |

---

## 1. Executive Summary & Vision
**Cinematic Motion Engine v7.0** transforms AI coding agents into an autonomous, deterministic broadcast motion graphics and animated short film studio. Traditional LLM-generated HTML animations suffer from five slide-deck defects: isolated `<section class="scene">` opacity fades, wall-clock non-determinism, tiny unreadable `< 20px` SaaS text, unmixed silent timelines, and broken aspect-ratio scaling.

Version `7.0.0` delivers an end-to-end **5-Gate Broadcast Studio Architecture**:
1. **6-Skill + Specialist Director + Native Stdio MCP Topology**: 1 Master Orchestrator (`cinematic-motion-engine`), 1 Native Subagent (`cme-motion-director`), 5 Domain Sub-Skills, and `cme-mcp.mjs` (11 JSON-RPC 2.0 MCP tools).
2. **Declarative Storyboard IR & Compiler (`storyboard.json` + `compile-storyboard.mjs`)**: Validates and compiles compact JSON storyboards (`references/storyboard.schema.json`) into 8-Law-compliant HTML compositions.
3. **Universal Deterministic Studio SDK (`assets/cme-core.js` v7.0)**: 16 curated Material Styles + `Brand Kit` overrides, 8 entrances, 5 exits, 3 phrase accretions, rolling tabular counters, `viralCaptions`, deterministic tweened SVG motion blur (`createCameraRig`), 2-Bone Analytical IK (`solveIK`), co-articulated multi-speaker 10-viseme lip-sync (`sampleVisemePose`), `quantizeTime`, and synced-audio Studio HUD (`?studio=1` + `studio-server.mjs`).
4. **Natural Voice Studio & Audio DSP (`generate-vo.mjs`, `generate-audio.mjs`, `generate-foley.mjs`, `analyze-audio.mjs`)**: Multi-provider neural TTS with 2-pass `-16 LUFS` FFmpeg mastering, 7-mood music, 12 procedural foley SFX, custom `--bgm` loop + 25ms lookahead auto-ducking mixer (`-1.0 dBTP`), and Cooley-Tukey Radix-2 FFT analysis.
5. **Two-Stage Mechanical QA Gate & Multi-GPU Exporter**: Comment-aware 8-Law static linter (`audit-anti-ppt.mjs`) + 12-beat headless Contact Sheet with HTML/SVG WCAG luminance contrast, effective scaled font floor, bounding-box overlap & blur detection (`snap-contact-sheet.mjs`), single-browser multi-tab / `--pipe` GPU rendering (`export-video.mjs` with runtime CPU fallback, 180° shutter motion blur, `--burn-srt`, partial `--from`/`--to`), Multi-Ratio Batch Export (`batch-export.mjs`), and Adobe After Effects ExtendScript export (`export-ae.mjs`).

---

## 2. Functional Requirements (FR)

| ID | Module | Requirement Specification |
| :--- | :--- | :--- |
| **FR-01** | **Unified Studio CLI (`cme.mjs`) & MCP (`cme-mcp.mjs`)** | Single CLI & zero-dependency stdio MCP server exposing `doctor`, `init`, `compile`, `studio`, `mcp`, `audit`, `snap`, `export`, `batch`, `export-ae`, `audio`, `foley`, `vo`, `whisper`, `analyze`, `gallery`, `vendor`, `sync`. |
| **FR-02** | **7 Official Starters, 16 Styles & Brand Kits** | All 7 `assets/starter-*.html` templates bind `--cme-*` tokens across 16 styles (`cme:themechange` synced with Three.js), 4 ratios (`16x9`, `9x16`, `1x1`, `4x5`), and optional `brand.json`. |
| **FR-03** | **Natural Voice Studio & Co-Articulated 10-Viseme Sync** | `generate-vo.mjs` & `sync-whisper.mjs` support multi-speaker `[SPEAKER:preset]`, `[pause:...]`, `[breath]`, 2-pass `-16 LUFS` mastering, JSON/SRT/VTT/TXT parsing, speaker-filtered visemes with 35ms lead-in & co-articulation blending. |
| **FR-04** | **Procedural Foley, Custom BGM & Lookahead Mixer** | `generate-foley.mjs` synthesizes 12 SFX types and mixes music/custom `--bgm` + foley + 25ms lookahead auto-ducked VO at 44.1kHz 16-bit Stereo PCM. |
| **FR-05** | **8-Law Anti-PPT & HTML/SVG WCAG Telemetry Gate** | `audit-anti-ppt.mjs` strips comments and validates CSS/inline/SVG font floors; `snap-contact-sheet.mjs` checks HTML + SVG `<text>` contrast, effective transform scale, text overlaps, and lingering blur. |
| **FR-06** | **60fps / 4K Multi-GPU, Batch & AE Export** | `export-video.mjs`, `batch-export.mjs`, and `export-ae.mjs` support single-browser multi-tab capture, `--pipe`, 180° shutter blur (including GIF), runtime GPU-to-CPU fallback, 4-ratio batch packs, and AE `.jsx` export. |

---

## 3. Non-Functional Budgets (NFR)
- **Frame Determinism**: `100%` reproducible frame output (including `#mb-world` motion blur state) at any arbitrary `t` across parallel tabs and random `seek(t)`.
- **Zero Native Build Dependencies**: Core audio synthesis, WAV I/O, Radix-2 FFT, SRT/VTT parsing, lookahead stem ducking, MCP server, HTTP Studio server, and static auditing execute on standard Node.js `>= 22.12.0`.
- **Repository-to-Skill Parity & Automated Verification**: `100%` SHA-256 identity, orphan-free mirrors, unified `7.0.0` version parity, and `node --test tests/*.test.mjs` verified via `npm test`.
