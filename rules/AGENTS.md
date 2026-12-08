# Cinematic Motion Engine v6.0 — Natural Voice Studio & 16-Style Broadcast Motion Rules (AGENTS.md)
Author: Roedy Rustam

Whenever the user asks to create, animate, audit, or render a promotional video, SaaS launch opener, viral 9:16 Reels/TikTok/Shorts, kinetic typography reel, narrative explainer video, animated infographic, cel-shaded 2.5D animated short, or procedural motion sound design:

1. **Activate the Modular CME v6.0 Suite (`cinematic-motion-engine`) or Delegate to `cme-motion-director`**:
   - Master Orchestrator: `cinematic-motion-engine` (`SKILL.md`) | Specialist Agent: `agents/cme-motion-director.md`
   - Specialized Sub-Skills:
     - `cme-kinetic-typography`: 8 entrances, 5 exits, 3 phrase accretions, rolling tabular counters, Whisper JSON/SRT/VTT karaoke, & `CME.ui.viralCaptions` (9:16 Shorts).
     - `cme-camera-rigs-3d`: Unified `#world` spatial canvas, 16 Material Styles + `CME.mountAtmosphere`, camera-synced 3D (`CME.syncThreeCamera`), 2.5D multi-plane parallax (`CME.createParallaxRig`), transitions (`shapeWipe`, `irisWipe`, `chromaticPulse`), trauma shake, SVG blur, $D(t)$ shaders.
     - `cme-cartoon-puppet-rig`: Cel-shaded layered SVG characters, `J(el, tx, ty)`, **2-Bone Analytical IK (`CME.rig.solveIK`)**, `CME.physics.followThrough`, `CME.anim.squashStretch/anticipate/bounceLand`, `CME.rig.lookAt`, & layered 10-viseme mouth (`CME.rig.renderVisemeMouth`).
     - `cme-audio-reactive-foley`: True 3-Band FFT procedural soundtracks (7 moods), 12 foley SFX & auto-ducking stem mixer, plus **Natural Voice Studio (`cme.mjs vo`)** supporting ElevenLabs / Gemini 2.5 TTS / OpenAI `gpt-4o-mini-tts` / Edge-TTS Multilingual + `-16 LUFS` FFmpeg Broadcast Vocal Chain + multi-speaker `[SPEAKER:preset]` & `[pause:450ms]` markup.
     - `cme-broadcast-renderer`: Multi-worker & `--pipe` 60fps/4K GPU export with **180° shutter-angle temporal motion blur (`--shutter=180 --subframes=3`)**, Anti-PPT AST auditor, and 12-beat WCAG + bounding-box overlap telemetry contact sheet.
   - Unified Studio CLI (`scripts/cme.mjs`):
     `node scripts/cme.mjs init <dir> --mode=<opener|shorts|explainer|panggung|kolase|katalog|sketsa> --style=<16 styles> --ratio=<16x9|9x16|1x1|4x5> [--vo="<script|file.txt>" --vo-preset=doc-warm] [--foley] [--whisper]`
     `node scripts/cme.mjs vo "<script|file.txt>" --preset=doc-warm|id-narrator|id-female|shorts-punchy|cartoon-cheerful --master=broadcast --out=./vo.wav --whisper=./whisper-words.js`

2. **Enforce the 8 Mechanical Anti-PPT Laws**:
   - Ban `<section class="scene">` opacity/autoAlpha toggling (`0` slide-deck fades allowed).
   - Use a single continuous `#world` rig wrapping both `<canvas id="gl">` and `<div id="dom">` (or `#camera-rig` with `J()` joints for `kartun-panggung`).
   - Keep 100% of animations frame-deterministic as pure functions of `tl.time()`, `CME.mulberry32`, `CME.createSpring`, and `CME.createSpeedRampTable` (`0` calls to `Math.random`, `Date.now`, `performance.now`, `setInterval`, or CSS `@keyframes`).
   - Attach directional SVG `<feGaussianBlur>` (`#mb-world`) during fast whip-pans (`into`) and detach it (`0 0`, `filter: none`) immediately upon `settle`.
   - Enforce the 1080p legibility floor (`>= 100px` hero claims, `>= 30px` minimum text floor, max 2 hierarchy levels per beat, WCAG AA Large contrast `>= 3.0:1`).

3. **Mandatory Dual Verification Gate & GPU Export**:
   - Static 8-Law AST Audit: `node scripts/cme.mjs audit <index.html> --strict`.
   - 12-Beat Contact Sheet & WCAG/Blur Telemetry: `node scripts/cme.mjs snap <index.html> ./snaps --ratio=<ratio> --strict` (inspect `snaps/contact-sheet.png`).
   - 60fps/4K Hardware GPU Render: `node scripts/cme.mjs export <index.html> output.mp4 --fps=60 --gpu=auto --ratio=<ratio> --audio=audio.wav`.
