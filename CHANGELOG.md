# Changelog — Cinematic Motion Engine

All notable changes to `cinematic-motion-engine` by **Roedy Rustam** are documented in this file.

## [Unreleased]

### Added
- **`cme-storyboard-director` sub-skill**: brief, mode and style selection, structural fingerprint, and a compilable `storyboard.json` example.
- **Skill consistency tests (`tests/skills.test.mjs`)**: frontmatter, version parity, links, documented `CME.*` APIs, CLI commands and flags, and the storyboard example.

### Changed
- All skills share one structure (when to use, engine location, done criteria, handoffs). `author` and `version` moved under `metadata`, so the skills pass the skill frontmatter validator.
- Sub-skill commands resolve the engine from the sibling `cinematic-motion-engine` skill instead of assuming the repository root.

### Fixed
- `export` and `snap` report blocked requests and page errors instead of a bare timeout.
- `vendor` falls back to locally installed `gsap`/`three` when the CDN is unreachable.
- `foley` prints a one-line error for missing inputs; installed skill copies ship `package.json` and no longer report false parity drift.
- The director agent also lists Claude Code tool names; `generate-vo` prints the current version.

## [8.0.0] - 2026-12-27 — Hardening, Storyboard IR Parity & Live Inspector

### Changed (breaking)
- **Node.js `>= 22.12.0` is now required**, following `puppeteer-core` 24 → 26 (clears 10 high-severity `npm audit` findings). CI runs Node 22 and 24.
- `scaffold`/`init` now fails on an unknown `--mode`/`--ratio` or a missing `--bgm`/`--brand` file; `foley` fails on a missing timeline or mix input.
- `export` and `snap` without `--ratio` now use the composition's own ratio instead of 16x9.

### Fixed
- **Export**: `--shutter` motion blur no longer aborts FFmpeg and now blends the correct subframes; WebM with audio uses Opus; `batch --codec` is honoured.
- **Scaffold**: `--mode=shorts` produces a 9x16, 8 s project; `--offline` strips web-font links and warns when `assets/vendor` is empty; `--brand` colours apply before timelines are built.
- **Studio & compiler security**: cross-origin writes and foreign `Host` headers are rejected, malformed URLs no longer crash the server, and storyboard values can no longer break out of `<script>`. Duplicate beat ids and non-numeric fields are rejected.
- **Runtime**: karaoke highlight fades correctly with CSS-variable colours; `splitText` decodes HTML entities; `camTo` handles elements at offset 0.
- **Audio & text**: 24/32-bit extensible WAV decoding, mixer resampling and `--totalDuration`, foley timelines written by `compile`, VTT inline tags, speaker-tagged TXT scripts, analysis frame drift.
- **Compiler & Studio**: a hand-authored or starter `index.html` is copied to `index.html.bak` before the first compile replaces it.
- **Auditor**: inline styles with nested quotes, inline CSS animations, and regex literals are handled.
- **Other**: MCP tools resolve relative paths from the caller's directory; `export-ae` cannot overwrite its input and keeps zero coordinates.

### Added
- **Live Storyboard Inspector (`scripts/studio-server.mjs`)**: Added `GET`/`POST /__cme_storyboard` endpoints with schema validation, automatic `index.html` + `foley-events.json` recompilation, SSE live-reload, and a floating `IR` editor drawer in studio preview mode.
- **Storyboard IR Parity (`scripts/compile-storyboard.mjs`)**: Added `#cme-wipe` overlay with `shapeWipe` & `irisWipe` transitions, automatic `whisper-words.js` wiring (`CME.ui.viralCaptions` for `9x16`, `CME.syncWhisperTimeline` for other ratios), `BPM`/`MOOD` exports on `window.OPENER`, `foley-events.json` auto-export, and Google Fonts links when not `--offline`.
- **Hardware-Aware Worker Sizing (`scripts/export-video.mjs`)**: Added `calculateSafeWorkers()` to cap default parallel Chromium tabs by resolution (`1080p`/`1440p`/`4k`), free RAM, and CPU threads.
- **MCP Progress Notifications (`scripts/cme-mcp.mjs`)**: Added streaming `notifications/progress` support when `_meta.progressToken` is provided on `tools/call`.

### Fixed & Hardened
- **Security (`scripts/studio-server.mjs` & `assets/cme-core.js`)**: Closed path traversal sibling-prefix bypass using `path.relative`, hardened HTTP `Range` parsing (including suffix ranges & `416` responses), escaped Whisper/viral caption text via `escapeHtml()`, and sanitized `brand.logoSvg` via `sanitizeSvg()`.
- **Export & Runtime Reliability (`scripts/export-video.mjs`, `assets/cme-core.js`, `scripts/cme-mcp.mjs`, `scripts/export-ae.mjs`)**: Added `drain`/`close`/`error` race + GPU-to-CPU fallback in `--pipe` mode, `--burn-srt` GIF warning, HUD cleanup & form-input keyboard guard, `createClipRegistry` timer cleanup, non-blocking async MCP execution + cached `THEMES`, strict `beat.id` validation, and newline escaping + `metric`/`card` export in ExtendScript `.jsx`.

## [7.0.0] - 2026-12-08

### Added
- **Declarative Storyboard IR & Compiler (`references/storyboard.schema.json` & `scripts/compile-storyboard.mjs`)**:
  - Formal JSON Schema for declarative motion compositions (`beats[]`, `metric`, `card`, `transition`, `shake`, `brand`) and `cme compile <storyboard.json> [--validate] [--audit]`.
- **Live Broadcast Studio HTTP Server (`scripts/studio-server.mjs` / `cme studio`)**:
  - Serves projects over localhost HTTP with HTTP Range audio/video seeking, automatic `./audio.wav` HUD wiring, and SSE live-reload (`/__cme_reload`).
  - Upgraded `CME.mountStudioHUD` in `assets/cme-core.js` v7.0 with synchronized `<audio>` playback and `M` mute toggle.
- **Native Zero-Dependency Stdio MCP Server (`scripts/cme-mcp.mjs` / `cme mcp`)**:
  - Exposes 11 typed JSON-RPC 2.0 tools (`cme_doctor`, `cme_list_styles`, `cme_list_presets`, `cme_init`, `cme_compile`, `cme_vo_generate`, `cme_audit`, `cme_snap`, `cme_export`, `cme_batch`, `cme_export_ae`) supporting both newline-delimited and `Content-Length` framing.
- **Shared Core Infrastructure (`scripts/lib/`)**:
  - `meta.mjs` (single-source `CME_VERSION` from `package.json`), `browser.mjs` (dynamic `ms-playwright/chromium-*` scanning), and `wav.mjs` (unified WAV I/O + in-place Cooley-Tukey Radix-2 FFT).
- **Enterprise Distribution & Brand Workflows**:
  - Multi-Ratio Batch Exporter (`scripts/batch-export.mjs` / `cme batch`), Adobe After Effects ExtendScript Bridge (`scripts/export-ae.mjs` / `cme export-ae`), Offline Vendor Cache (`scripts/vendor-sync.mjs` / `cme vendor` + `init --offline`), `CME.applyBrandKit()`, `CME.quantizeTime()`, custom `--bgm` loop + 25ms lookahead auto-ducking in `generate-foley.mjs`, and `.github/workflows/ci.yml`.
- **Automated Test Suite (`tests/*.test.mjs`)**:
  - 16 zero-dependency `node --test` tests covering `cme-core.js`, WAV/Radix-2 FFT DSP, Whisper/VO parsers, foley mixer, comment-aware AST auditor, storyboard compiler, After Effects export, and the stdio MCP server.

### Fixed & Hardened
- **Deterministic Motion Blur in `CME.createCameraRig` (`assets/cme-core.js`)**: Replaced `tl.call()` blur triggers and build-time `cam.x` delta math with `lastTarget` tracking and GSAP-tweened `blurState` across `into`, `settle`, `home`, and `camThrough`.
- **Co-Articulated Multi-Speaker Lip-Sync (`assets/cme-core.js`)**: Added `{ speaker, leadInMs }` filtering to `compileVisemeFrames` and smooth triangular pose interpolation (`CME.rig.sampleVisemePose`) with RMS boost.
- **HTML & SVG `<text>` WCAG Contrast + Effective Scale Telemetry (`scripts/snap-contact-sheet.mjs`)**: Fixed false-positive SVG contrast warnings (`1.44:1`) by inspecting SVG `fill` and containing shapes/gradients, and added ancestor-transform effective font-size verification.
- **Single-Browser Multi-Tab Exporter & GIF Shutter Fix (`scripts/export-video.mjs`)**: Pooled worker pages in one Chromium instance, combined `tmix` with GIF `palettegen/paletteuse`, defaulted to lossless PNG frames (`--frame-format=png|jpeg`), added `--from`/`--to` and `--burn-srt`, added `stdin` `EPIPE` guards, and added automatic runtime GPU-to-CPU `libx264` fallback.
- **Hardened `generate-vo.mjs` & `audit-anti-ppt.mjs`**: Added 30s `AbortSignal.timeout`, fallback error logging, file-based Windows SAPI input, 2-pass FFmpeg `loudnorm`, comment-stripping in `audit-anti-ppt.mjs`, inline/SVG font checks, orphan cleanup & version parity checks in `sync-plugin.mjs`, and cleaned tracked `output/` artifacts from git.

## [6.0.0] - 2026-12-02

### Added
- **Natural Voice Studio (`scripts/generate-vo.mjs` v6.0)**:
  - **Multi-Provider Hybrid TTS Cascade (`--provider=auto`)**: Supports **ElevenLabs** (`eleven_multilingual_v2` / `eleven_v3` with native `/with-timestamps` word alignment), **Google Gemini 2.5 TTS** (`gemini-2.5-flash-preview-tts` with natural style prompting), **OpenAI `gpt-4o-mini-tts`** (`instructions`), **Microsoft Edge-TTS Pro** (MultilingualNeural & `id-ID` Neural voices with safe `--rate`/`--pitch` tuning), **Piper** offline neural TTS, and OS fallbacks.
  - **7 Curated Natural Voice Persona Presets (`--preset=...`)**: `doc-warm`, `id-narrator`, `id-female`, `shorts-punchy`, `cartoon-cheerful`, `tech-keynote`, `cinematic-trailer` (`--list-presets`).
  - **Natural Prosody & Multi-Speaker Script Preprocessor**: Supports `[pause:450ms]`, `[breath]`, paragraph breath gaps, and `[SPEAKER:preset]` multi-character dialogue with speaker-tagged `whisper-words.js` for multi-character lip-sync.
  - **FFmpeg Broadcast Vocal Chain (`--master=broadcast|podcast|raw`)**: High-pass `80Hz`, studio warmth/presence EQ, `2.8:1` vocal compressor, and EBU R128 loudness normalization (`-16 LUFS` / `-1.5 dBTP`).
  - **One-Command VO Project Scaffolding (`cme init --vo="..."`)**: Automatically synthesizes mastered VO, extracts `PARA`/`SEG` breath windows, auto-sizes video `DURATION` & music bed, and mixes auto-ducked (`-12 dB`) master `audio.wav`.
- **16-Style Broadcast Visual & Material Token System (`assets/cme-core.js` v6.0)**:
  - Upgraded all **12 existing visual styles** with full material, typography, shadow, glow, and motion tokens (`--cme-bg-alt`, `--cme-surface-glass`, `--cme-border`, `--cme-glow`, `--cme-radius`, `--cme-shadow`, `--cme-font-display/body/mono`).
  - Added **4 new 2026 Visual Styles**: `13 · risograph-zine`, `14 · bento-saas-pro`, `15 · liquid-chrome`, and `16 · anime-cel-cinema`.
  - Added `CME.mountAtmosphere(styleId)` for deterministic style-specific material overlays, `CME.planBeatsFromVO(PARA, SEG)` for VO breath-locked camera pacing, and a **Live 16-Style Theme Switcher** directly inside the Studio HUD (`?studio=1`).
- **Expanded 16-Style & 7-Starter Visual Gallery (`assets/style-gallery.html` & `scripts/generate-gallery.mjs`)**:
  - Redesigned `style-gallery.html` into a 4x4 16-style showcase and added native 9:16 `starter-shorts-viral.png` capture.

## [5.0.0] - 2026-12-01

### Added
- **Pro 2D Animated Short Engine (`cme-core.js` v5.0)**:
  - **2-Bone Analytical IK Solver (`CME.rig.solveIK`)** for foot-locked walks & natural arm gestures.
  - **12 Principles Physics & Secondary Motion (`CME.physics.followThrough`, `CME.anim.squashStretch`, `CME.anim.anticipate`, `CME.anim.bounceLand`)** for deterministic trailing scarves, hair, and elastic impacts.
  - **Expressive Character Rig (`CME.rig.lookAt`, `CME.rig.renderVisemeMouth`)**: Sclera + pupil look-at tracking and layered 10-viseme vector mouths (cavity + upper teeth + tongue).
  - **2.5D Multi-Plane Parallax Rig (`CME.createParallaxRig`)** separating sky (`0.25x`), midground (`0.55x`), stage (`1.0x`), and foreground silhouettes (`1.28x`).
- **Pro Motion Graphics & Viral 9:16 Shorts Suite**:
  - **Camera-Synced 3D Backdrop (`CME.syncThreeCamera`)**: Synchronizes Three.js camera with `#world` so 3D particles & geometry stay alive across all beats.
  - **Cinematic Scene Transitions (`CME.transitions`)**: `shapeWipe`, `irisWipe`, `flashCut`, `chromaticPulse`.
  - **Rich Motion Components (`CME.charts.splineArea`, `CME.charts.nodeFlow`, `CME.ui.calloutLine`, `CME.ui.bentoCardTilt`, `CME.ui.stampPop`, `CME.ui.viralCaptions`)**.
  - **New Starter `assets/starter-shorts-viral.html` (`--mode=shorts`)** natively built for 9:16 TikTok / IG Reels / YouTube Shorts + Platform Safe-Zone Overlay cycling (`BROADCAST`, `TIKTOK`, `SHORTS`) in Studio HUD.
- **180° Shutter-Angle Temporal Motion Blur (`export-video.mjs --shutter=180 --subframes=3`)**: Deterministic sub-frame rendering blended via FFmpeg `tmix` for cinema-grade optical motion blur on fast text & character motion.
- **True 3-Band FFT Audio (7 Moods), 12 Foley SFX & One-Command Auto-VO (`cme.mjs vo`)**:
  - Upgraded `generate-audio.mjs` with true Low/Mid/High biquad separation, BPM-synced arpeggiator, stereo Schroeder reverb, and 3 new moods (`story-lofi`, `cartoon-playful`, `cinematic-epic`).
  - Expanded `generate-foley.mjs` to 12 SFX (`footstep`, `pop`, `page-flip`, `swoosh-soft`, `chime`, `boing`).
  - Added `scripts/generate-vo.mjs` (`cme.mjs vo`) for zero-friction TTS WAV + auto-compiled 10-viseme `whisper-words.js` (`edge-tts` / Windows SAPI / macOS `say`).
- **Bounding-Box Text Overlap Collision Gate (`snap-contact-sheet.mjs`)**: Automatically detects colliding text containers across beats.

### Fixed
- Fixed `<canvas id="gl">` disappearing in Beat 2/3 of `starter-opener.html` by switching to viewport-locked `CME.syncThreeCamera` + live telemetry spline.
- Upgraded `starter-explainer-panggung.html` from flat primitive circles to a cel-shaded layered 2.5D animated stage with 2-bone IK, scarf follow-through, ground shadows, and layered viseme mouth.
- Fixed `12 · DATA-SCULPTURE` & `07 · BAUHAUS-GEO` text/graphic overlap and stale version string in `assets/style-gallery.html`.
- Added `nativeRatio` support in `CME.initStage()` so native 9:16 templates do not shrink under 16:9 `.safe` wrappers.

## [4.0.0] - 2026-11-25

### Added
- **Unified Broadcast Studio CLI (`scripts/cme.mjs`)**: Single-entry CLI (`doctor`, `init`, `audit`, `snap`, `export`, `audio`, `foley`, `whisper`, `analyze`, `gallery`, `sync`) + npm `bin` entry (`cme`).
- **Native Specialist Agent (`agents/cme-motion-director.md`)**: Dedicated mainAgent/subagent Motion Graphics Director orchestrating the 5-Gate workflow.
- **Universal Multi-IDE Plugin Manifests**: Full support across Antigravity (`plugin.json`), Claude Code (`.claude-plugin/plugin.json`), OpenAI Codex (`.codex-plugin/plugin.json` + `CODEX.md`), and Gemini CLI (`gemini-extension.json`), plus vector logo `assets/logo.svg`.
- **`cme-core.js` v4.0 Studio Runtime SDK**:
  - Complete **8 Canonical Entrances** (`charRise`, `charDrop`, `wordMask`, `wordSlide`, `lineMask`, `clipWipe`, `scaleSlam`, `trackIn`) and **5 Canonical Exits** (`exitUp`, `exitScatter`, `exitClip`, `exitTrackOut`, `exitFadeDown`).
  - `CME.text.counterRoll` for tabular localized rolling metric numbers and `CME.drawStroke` for exact `getTotalLength()` SVG schematic drawing.
  - `CME.initStage` & `CME.mountStudioHUD` (`?studio=1` / `?debug=1` interactive timeline scrubber, frame-stepper `←/→`, beat jump buttons, and safe-zone overlay `G`).
  - `camera.camThrough` (Z-axis portal punch) & `camera.shake` (deterministic damped harmonic impact trauma shake).
  - **10-Viseme Multi-Syllable Lip-Sync (`CME.compileVisemeFrames` & `CME.applyVisemeAt`)** for Indonesian & English character animation at 60fps.
  - `CME.charts` (`ringGauge`, `barFill`), `CME.createClipRegistry` for frame-accurate `<video>` plate seeking, and `CME.SHADERS` (`halationBloomGLSL`, `chromaticAberrationGLSL`, `filmGrainWGSL`).
- **Auto-Ducking Broadcast Stem Mixer (`generate-foley.mjs --mix`)**: Pure Node.js stereo mixer combining Voiceover + Auto-Ducked Music Bed (`-11dB` during speech) + 6 Procedural Foley classes (`whoosh`, `impact`, `click`, `riser`, `shutter`, `typewriter`) with `-1.0 dBTP` soft-clipping protection.
- **Multi-Format Whisper Parser (`sync-whisper.mjs`)**: Full native parsers for `.json`, SubRip `.srt`, WebVTT `.vtt` (including inline word cues), and plain narration `.txt` scripts with deterministic output headers.
- **4K UHD, Multi-Vendor GPU & GIF Export (`export-video.mjs`)**: Added `--scale=1080p|1440p|4k` supersampling, `h264_qsv` (Intel QuickSync), `h264_amf` (AMD AMF), `hevc_nvenc` / `hevc_videotoolbox`, and 2-pass Lanczos palettegen `gif` export.
- **Complete 8-Law AST Linter & WCAG Contact Sheet Gate**: `audit-anti-ppt.mjs` now verifies all 8 laws + `--json` CI reporting; `snap-contact-sheet.mjs` adds WCAG relative luminance contrast checks and lingering motion-blur defect detection.

### Fixed
- Wired `--cme-*` CSS custom properties and 4-ratio reflow (`16:9`, `9:16`, `1:1`, `4:5`) across all 6 official `starter-*.html` templates so `--style` and `--ratio` work identically everywhere.
- Fixed `?clean=1` viewport scaling in headless capture across all starters (`stageEl.style.transform = 'none'`).
- Unified version numbering (`4.0.0`) and full bilingual documentation + `## Orchestration & Integration` matrices across all 6 skills.

## [3.0.0] - 2026-11-11
- Decomposed engine into 1 Master Orchestrator + 5 Specialized Sub-Skills, initial `cme-core.js`, `generate-foley.mjs`, `sync-whisper.mjs`, and NVENC/VideoToolbox GPU export.
