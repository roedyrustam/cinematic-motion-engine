# Cinematic Motion Engine v4.0 — Architecture Blueprint & MADR Log (`BLUEPRINT.md`)

> **Author**: Roedy Rustam  
> **Version**: `4.0.0`  
> **Status**: Accepted & Verified

---

## 1. System Topology & 5-Gate Production Flow

```mermaid
flowchart TD
    subgraph Gate0_1["Gates 0–1: Direction & Blueprint (cinematic-motion-engine / cme-motion-director)"]
        DOC["cme.mjs doctor\n(Browser, FFmpeg GPU, Parity)"]
        SBF["Style Brief + 5-Part Fingerprint\n(24 Concepts × 12 Palettes × 4 Ratios)"]
        SCF["cme.mjs init\n(storyboard.json + Starter Wiring)"]
    end

    subgraph Gate2["Gate 2: Audio & Speech Intelligence (cme-audio-reactive-foley)"]
        ANA["analyze-audio.mjs\n(VO PARA/SEG + 60fps FFT)"]
        WHS["sync-whisper.mjs\n(JSON/SRT/VTT -> 10-Viseme Syllables)"]
        MIX["generate-audio + generate-foley --mix\n(Auto-Ducked -1.0 dBTP Master WAV)"]
    end

    subgraph Gate3["Gate 3: Continuous #world Choreography (assets/cme-core.js v4.0)"]
        TYP["cme-kinetic-typography\n(8 Entrances, 5 Exits, CounterRoll)"]
        CAM["cme-camera-rigs-3d\n(#world Flight, camThrough, Shake, D(t))"]
        PUP["cme-cartoon-puppet-rig\n(SVG J() Proxies + 60fps Visemes)"]
    end

    subgraph Gate4["Gate 4: Zero-Tolerance QA & GPU Export (cme-broadcast-renderer)"]
        AUD["audit-anti-ppt.mjs --strict\n(8-Law Static AST Verifier)"]
        SNP["snap-contact-sheet.mjs --strict\n(12-Beat WCAG Contrast & Blur Gate)"]
        EXP["export-video.mjs\n(NVENC / VideoToolbox / QSV / AMF / 4K / ProRes)"]
    end

    Gate0_1 --> Gate2
    Gate2 --> Gate3
    Gate3 --> Gate4
```

---

## 2. Architectural Decision Records (MADR)

| # | Decision | Status | Context & Problem | Solution & Engineering Rationale |
| :- | :--- | :--- | :--- | :--- |
| **01** | **6-Skill + Specialist Subagent Topology** | Accepted | Monolithic motion prompts overload LLM context windows when only one sub-domain (e.g., cartoon rigging or GPU export) is needed. | Decompose into 1 Master Orchestrator, 5 focused sub-skills, and `agents/cme-motion-director.md`, all backed by `assets/cme-core.js`. |
| **02** | **Unified CSS Token Bridge (`--cme-*`) & `CME.initStage`** | Accepted | Earlier starters hardcoded hex colors and `1920x1080` dimensions, causing `--style` and `--ratio` flags to be ignored on 4 of 6 starters. | Standardize `--cme-bg`, `--cme-surface`, `--cme-ink`, `--cme-accent`, `--cme-secondary`, `--cme-highlight`, `--cme-grid` + `CME.initStage()` across all 6 starters. |
| **03** | **Multi-Format Whisper + 10-Viseme Syllable Compiler** | Accepted | Users supply `.srt` and `.vtt` subtitles as often as Whisper `.json`, and 1-viseme-per-word mouth movement looks robotic on multi-syllable words. | Add native SRT/VTT/TXT parsers in `sync-whisper.mjs` and phonetic syllable splitting across 10 mouth visemes at 60fps. |
| **04** | **Pure Node.js Auto-Ducking Broadcast Stem Mixer** | Accepted | Combining voiceover, music bed, and procedural foley previously required manual DAW or complex FFmpeg filtergraphs. | Implement envelope-following `-11 dB` music ducking + `-1.0 dBTP` soft-clipping stereo mixer directly in `generate-foley.mjs --mix`. |
| **05** | **WCAG Contrast & Lingering Motion-Blur Telemetry** | Accepted | Static regex checks cannot catch low-contrast text over dynamic surfaces or SVG `<feGaussianBlur>` left active after a camera whip-pan. | Execute in-browser luminance contrast math and blurred-beat ratio checks inside `snap-contact-sheet.mjs`. |

---

## 3. `window.OPENER` v4.0 Automation Contract

```ts
interface OpenerContractV4 {
  W: number;                        // Active stage width (1920, 1080)
  H: number;                        // Active stage height (1080, 1920, 1350)
  DURATION: number;                 // Total timeline duration in seconds
  FPS: number;                      // Target framerate (default 60)
  RATIO: '16x9' | '9x16' | '1x1' | '4x5';
  BEATS: number[];                  // Canonical inspection timestamps for snap-contact-sheet.mjs
  STRUCTURAL_FINGERPRINT: string;   // 5-part concept signature
  tl: GSAPTimeline;                 // Deterministic master GSAP timeline
  ready: boolean;                   // True when fonts, DOM, and 3D scene are initialized
  clipsReady(): Promise<boolean>;   // Resolves when all timeline <video> plates finish preloading
  seek(t: number): void;            // Synchronous deterministic state jump to time t
  seekFrame(t: number): Promise<void>; // Async frame-settled jump (awaits video seeked + rAF)
  play(): void;                     // Plays timeline from t = 0
}
```
