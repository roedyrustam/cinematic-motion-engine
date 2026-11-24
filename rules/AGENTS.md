# Cinematic Motion Engine v4.0 — Modular Broadcast Studio Rules (AGENTS.md)
Author: Roedy Rustam

Whenever the user asks to create, animate, audit, or render a promotional video, SaaS launch opener, kinetic typography reel, narrative explainer video, animated infographic, living 2D cartoon stage, or procedural motion sound design:

1. **Activate the Modular CME v4.0 Suite (`cinematic-motion-engine`) or Delegate to `cme-motion-director`**:
   - Master Orchestrator: `cinematic-motion-engine` (`SKILL.md`) | Specialist Agent: `agents/cme-motion-director.md`
   - Specialized Sub-Skills:
     - `cme-kinetic-typography`: 8 entrances, 5 exits, 3 phrase accretions (`slam`, `block`, `multiply`), rolling tabular counters, Whisper JSON/SRT/VTT karaoke.
     - `cme-camera-rigs-3d`: Unified `#world` spatial canvas, 4-phase flight (`into -> settle -> look -> home`), `camThrough`, trauma shake, SVG blur, $D(t)$ shaders.
     - `cme-cartoon-puppet-rig`: Articulated SVG joint rigs `J(el, tx, ty)`, walk cycles, zoom `[1.08, 1.95]`, `>= 10` props, 10-viseme syllable lip-sync.
     - `cme-audio-reactive-foley`: Procedural soundtracks (`generate-audio.mjs`), 6 foley SFX & auto-ducking stem mixer (`generate-foley.mjs --mix`), 60fps FFT envelopes.
     - `cme-broadcast-renderer`: Multi-worker & `--pipe` 60fps/4K GPU video export (`NVENC`, `VideoToolbox`, `QSV`, `AMF`, `ProRes 4444`, `WebM`, `GIF`), Anti-PPT & WCAG QA gates.
   - Unified Studio CLI (`scripts/cme.mjs`):
     `node scripts/cme.mjs init <dir> --mode=<opener|explainer|panggung|kolase|katalog|sketsa> --style=<style> --ratio=<16x9|9x16|1x1|4x5> [--foley] [--whisper]`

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
