# Cinematic Motion Engine v8.0 — Declarative Studio, Natural Voice & 16-Style Broadcast Motion Rules (AGENTS.md)
Author: Roedy Rustam

Whenever the user asks to create, animate, audit, or render a promotional video, SaaS launch opener, viral 9:16 Reels/TikTok/Shorts, kinetic typography reel, narrative explainer video, animated infographic, cel-shaded 2.5D animated short, or procedural motion sound design:

1. **Activate the Modular CME v8.0 Suite (`cinematic-motion-engine`) or Delegate to `cme-motion-director`**:
   - Master Orchestrator: `cinematic-motion-engine` (`SKILL.md`) | Specialist Agent: `agents/cme-motion-director.md`
   - Specialized Sub-Skills:
     - `cme-storyboard-director`: brief, mode, style, structural fingerprint, `storyboard.json` validate & compile.
     - `cme-kinetic-typography`: 8 entrances, 5 exits, 3 phrase accretions, rolling tabular counters, Whisper JSON/SRT/VTT karaoke, & `CME.ui.viralCaptions` (9:16 Shorts).
     - `cme-camera-rigs-3d`: Unified `#world` spatial canvas, 16 Material Styles + `CME.mountAtmosphere` + `CME.applyBrandKit`, camera-synced 3D (`CME.syncThreeCamera`), 2.5D multi-plane parallax (`CME.createParallaxRig`), transitions (`shapeWipe`, `irisWipe`, `chromaticPulse`), trauma shake, deterministic SVG blur, $D(t)$ shaders.
     - `cme-cartoon-puppet-rig`: Cel-shaded layered SVG characters, `J(el, tx, ty)`, **2-Bone Analytical IK (`CME.rig.solveIK`)**, `CME.physics.followThrough`, `CME.anim.squashStretch/anticipate/bounceLand`, `CME.rig.lookAt`, & co-articulated multi-speaker 10-viseme mouth (`CME.rig.sampleVisemePose` + `CME.rig.renderVisemeMouth`).
     - `cme-audio-reactive-foley`: True 3-Band / Radix-2 FFT soundtracks (7 moods), 12 foley SFX, custom `--bgm` loop + 25ms lookahead auto-ducking mixer, plus **Natural Voice Studio (`cme.mjs vo`)** supporting ElevenLabs / Gemini 2.5 TTS / OpenAI `gpt-4o-mini-tts` / Edge-TTS Multilingual / Piper + 2-pass `-16 LUFS` FFmpeg mastering + `[SPEAKER:preset]` & `[pause:450ms]` markup.
     - `cme-broadcast-renderer`: Multi-tab single-browser & `--pipe` 60fps/4K GPU export (runtime CPU auto-fallback), **180° shutter motion blur (`--shutter=180 --subframes=3`)**, Multi-Ratio `cme.mjs batch`, After Effects `cme.mjs export-ae`, Live Studio Server `cme.mjs studio`, Native Stdio MCP `cme.mjs mcp`, Anti-PPT static auditor, and 12-beat WCAG + effective-scale + overlap telemetry contact sheet.
   - Unified Studio CLI (`scripts/cme.mjs`):
     `node scripts/cme.mjs init <dir> --mode=<opener|shorts|explainer|panggung|kolase|katalog|sketsa> --style=<16 styles> --ratio=<16x9|9x16|1x1|4x5> [--vo="<script|file.txt>" --vo-preset=doc-warm] [--bgm=track.mp3] [--brand=brand.json] [--offline] [--foley] [--whisper]`
     `node scripts/cme.mjs compile <storyboard.json> --audit`
     `node scripts/cme.mjs studio <dir>` | `node scripts/cme.mjs mcp`

2. **Enforce the 8 Mechanical Anti-PPT Laws**:
   - Ban `<section class="scene">` opacity/autoAlpha toggling (`0` slide-deck fades allowed).
   - Use a single continuous `#world` rig wrapping both `<canvas id="gl">` and `<div id="dom">` (or `#camera-rig` with `J()` joints for `kartun-panggung`).
   - Keep 100% of animations frame-deterministic as pure functions of `tl.time()`, `CME.mulberry32`, `CME.createSpring`, `CME.quantizeTime`, and `CME.createSpeedRampTable` (`0` calls to `Math.random`, `Date.now`, `performance.now`, `new Date`, `setInterval`, or CSS `@keyframes`).
   - Attach directional SVG `<feGaussianBlur>` (`#mb-world`) during fast whip-pans (`into`) via deterministic tweened `blurState` and detach it (`0 0`, `filter: none`) immediately upon `settle`.
   - Enforce the 1080p legibility floor (`>= 100px` hero claims, `>= 30px` minimum text floor across CSS/inline/SVG, max 2 hierarchy levels per beat, WCAG AA Large contrast `>= 3.0:1`).

3. **Mandatory Dual Verification Gate & GPU Export**:
   - Static 8-Law static Audit: `node scripts/cme.mjs audit <index.html> --strict`.
   - 12-Beat Contact Sheet & WCAG/Overlap/Scale/Blur Telemetry: `node scripts/cme.mjs snap <index.html> ./snaps --ratio=<ratio> --strict` (inspect `snaps/contact-sheet.png`).
   - 60fps/4K Hardware GPU Render: `node scripts/cme.mjs export <index.html> output.mp4 --fps=60 --gpu=auto --ratio=<ratio> --audio=audio.wav` (or `cme.mjs batch` for all ratios).
