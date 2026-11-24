# Changelog — Cinematic Motion Engine

All notable changes to `cinematic-motion-engine` by **Roedy Rustam** are documented in this file.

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
