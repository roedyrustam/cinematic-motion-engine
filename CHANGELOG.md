# Changelog — Cinematic Motion Engine

All notable changes to `cinematic-motion-engine` by **Roedy Rustam** are documented in this file.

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
