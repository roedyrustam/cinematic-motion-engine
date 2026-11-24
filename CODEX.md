# Cinematic Motion Engine v4.0 — OpenAI Codex Entry Point (`CODEX.md`)

Author: **Roedy Rustam** · Version: `4.0.0` · License: MIT

When generating programmatic videos, motion graphics openers, kinetic typography reels, explainer videos, or 2D cartoon animations:

1. Read `SKILL.md` and the relevant domain sub-skills in `skills/` (`cme-kinetic-typography`, `cme-camera-rigs-3d`, `cme-cartoon-puppet-rig`, `cme-audio-reactive-foley`, `cme-broadcast-renderer`).
2. Scaffold projects via `node scripts/cme.mjs init <dir> --mode=<mode> --style=<style> --ratio=<16x9|9x16|1x1|4x5> [--foley] [--whisper]`.
3. Enforce all **8 Mechanical Anti-PPT Laws** (`0` `<section class="scene">` fades, `100%` deterministic `tl.time()` math, `>= 30px` 1080p font floor, `<= 2` hierarchy levels per beat, directional SVG blur detached on `settle`).
4. Always run `node scripts/cme.mjs audit <index.html> --strict` and `node scripts/cme.mjs snap <index.html> ./snaps --strict` before `node scripts/cme.mjs export`.
