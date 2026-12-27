# Cinematic Motion Engine v8.0 — OpenAI Codex Entry Point (`CODEX.md`)

Author: **Roedy Rustam** · Version: `8.0.0` · License: MIT

When generating programmatic videos, motion graphics openers, 9:16 viral Shorts, kinetic typography reels, explainer videos, or 2D cartoon animations:

1. Read `SKILL.md` and the relevant domain sub-skills in `skills/` (`cme-storyboard-director`, `cme-kinetic-typography`, `cme-camera-rigs-3d`, `cme-cartoon-puppet-rig`, `cme-audio-reactive-foley`, `cme-broadcast-renderer`).
2. Scaffold projects via `node scripts/cme.mjs init <dir> --mode=<opener|shorts|explainer|panggung|kolase|katalog|sketsa> --style=<16 styles> --ratio=<16x9|9x16|1x1|4x5> [--vo="..."] [--bgm="..."] [--brand=brand.json] [--foley] [--whisper]` — or compile declarative IR with `node scripts/cme.mjs compile storyboard.json --audit`.
3. Enforce all **8 Mechanical Anti-PPT Laws** (`0` `<section class="scene">` fades, `100%` deterministic `tl.time()` math, `>= 30px` 1080p font floor, `<= 2` hierarchy levels per beat, deterministic directional SVG blur detached on `settle`).
4. Always run `node scripts/cme.mjs audit <index.html> --strict` and `node scripts/cme.mjs snap <index.html> ./snaps --strict` before `node scripts/cme.mjs export` or `cme.mjs batch`.
