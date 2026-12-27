# Cinematic Motion Engine v8.0 — Architecture Blueprint & MADR Log (`BLUEPRINT.md`)

> **Author**: Roedy Rustam  
> **Version**: `8.0.0`  
> **Status**: Accepted & Verified

---

## 1. System Topology & 5-Gate Production Flow

```mermaid
flowchart TD
    subgraph Gate0_1["Gates 0–1: Direction, Storyboard IR & MCP (cinematic-motion-engine / cme-mcp.mjs)"]
        DOC["cme.mjs doctor\n(Browser, FFmpeg GPU, TTS, Parity)"]
        SBF["Style Brief + 5-Part Fingerprint\n(24 Concepts × 16 Styles × 4 Ratios)"]
        SCF["cme.mjs init / cme.mjs compile\n(storyboard.json <-> index.html)"]
    end

    subgraph Gate2["Gate 2: Natural Voice Studio & Radix-2 Audio DSP (cme-audio-reactive-foley)"]
        VO["generate-vo.mjs\n(ElevenLabs/Gemini/OpenAI/Edge-TTS + 2-Pass -16 LUFS)"]
        ANA["analyze-audio.mjs\n(VO PARA/SEG + Radix-2 FFT)"]
        WHS["sync-whisper.mjs\n(JSON/SRT/VTT -> Co-Articulated 10-Viseme)"]
        MIX["generate-audio + generate-foley --mix\n(Custom BGM + 25ms Lookahead Auto-Ducking)"]
    end

    subgraph Gate3["Gate 3: Continuous #world Choreography (assets/cme-core.js v8.0)"]
        STB["cme-storyboard-director\n(Brief, Fingerprint, Storyboard IR)"]
        TYP["cme-kinetic-typography\n(8 Entrances, 5 Exits, CounterRoll, ViralCaptions)"]
        CAM["cme-camera-rigs-3d\n(#world Flight, Deterministic Blur, Shake, D(t))"]
        PUP["cme-cartoon-puppet-rig\n(2-Bone IK, J() Proxies, sampleVisemePose)"]
        SRV["studio-server.mjs\n(HTTP Range Audio Sync + SSE Live-Reload)"]
    end

    subgraph Gate4["Gate 4: Zero-Tolerance QA, Batch & GPU Export (cme-broadcast-renderer)"]
        AUD["audit-anti-ppt.mjs --strict\n(Comment-Aware 8-Law Static Verifier)"]
        SNP["snap-contact-sheet.mjs --strict\n(12-Beat HTML/SVG WCAG, Scale & Overlap Gate)"]
        EXP["export-video.mjs / batch-export.mjs / export-ae.mjs\n(Multi-Tab GPU + Fallback / 4-Ratio Batch / AE .jsx)"]
    end

    Gate0_1 --> Gate2
    Gate2 --> Gate3
    Gate3 --> Gate4
```

---

## 2. Architectural Decision Records (MADR)

| # | Decision | Status | Context & Problem | Solution & Engineering Rationale |
| :- | :--- | :--- | :--- | :--- |
| **01** | **7-Skill + Director + Native Stdio MCP Topology** | Accepted | Monolithic prompts bloat context and shell-only orchestration lacks typed schemas. | Decompose into 1 Master Orchestrator, 6 sub-skills, `cme-motion-director`, and zero-dep `scripts/cme-mcp.mjs` (11 JSON-RPC 2.0 tools). |
| **02** | **Shared `scripts/lib/` (`meta`, `browser`, `wav`)** | Accepted | 4 scripts duplicated Chromium discovery (with hardcoded `chromium-1248`) and RIFF WAV parsers. | Centralize dynamic Playwright scanning, single-source `CME_VERSION`, WAV I/O, and Cooley-Tukey Radix-2 FFT in `scripts/lib/`. |
| **03** | **Deterministic Tweened Blur in `createCameraRig`** | Accepted | `tl.call()` blur attachment broke on random `seek(t)` or multi-tab jumps, and `cam.x` at build time skewed vectors. | Track `lastTarget` and tween `blurState` via GSAP `into`/`settle`/`camThrough` so blur state is 100% pure at any `t`. |
| **04** | **Declarative Storyboard IR + Live Studio Server** | Accepted | Editing raw 400-line HTML files is error-prone; `file:///` breaks audio seeking & WebGPU modules. | Introduce `storyboard.schema.json` + `compile-storyboard.mjs` and `studio-server.mjs` with HTTP Range audio sync & SSE reload. |
| **05** | **HTML+SVG WCAG Telemetry & Single-Browser Multi-Tab Export** | Accepted | SVG `<text>` contrast produced false-positives (`1.44:1`); spawning N Chromium processes wasted RAM and lacked GPU fallback. | Inspect SVG `fill` + bounding shapes, compute effective transform scale, pool pages in 1 Chromium instance, and fall back to `libx264` on runtime GPU errors. |

---

## 3. `window.OPENER` v8.0 Automation Contract

```ts
interface OpenerContractV7 {
  W: number;                        // Active stage width (1920, 1080)
  H: number;                        // Active stage height (1080, 1920, 1350)
  DURATION: number;                 // Total timeline duration in seconds
  FPS: number;                      // Target framerate (default 60)
  RATIO: '16x9' | '9x16' | '1x1' | '4x5';
  BEATS: number[];                  // Canonical inspection timestamps for snap-contact-sheet.mjs
  STRUCTURAL_FINGERPRINT: string;   // 5-part concept signature
  AUDIO_URL?: string | null;        // Optional synced audio file for Studio HUD
  tl: GSAPTimeline;                 // Deterministic master GSAP timeline
  ready: boolean;                   // True when fonts, DOM, and 3D scene are initialized
  clipsReady(): Promise<boolean>;   // Resolves when all timeline <video> plates finish preloading
  seek(t: number): void;            // Synchronous deterministic state jump to time t
  seekFrame(t: number): Promise<void>; // Async frame-settled jump (awaits video seeked + rAF)
  play(): void;                     // Plays timeline from t = 0
}
```
