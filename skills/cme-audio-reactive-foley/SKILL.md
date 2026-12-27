---
name: cme-audio-reactive-foley
description: "Voiceover and sound design for Cinematic Motion Engine: multi-provider neural TTS with -16 LUFS mastering and viseme timing, deterministic stereo music in 7 moods, 12 procedural foley SFX, custom BGM with auto-ducking, silence-window and FFT analysis. Use for narration, music, sound effects, mixing or audio-reactive motion. Gunakan untuk narasi, musik, efek suara, mixing, dan visual reaktif audio."
license: MIT
metadata:
  author: "Roedy Rustam"
  version: "8.0.0"
---

# CME Natural Voice Studio & Audio-Reactive Foley (v8.0)

## When to Use / Kapan Dipakai
- Creating voiceover, music, foley or the final mix.
- Driving visuals from audio energy or locking beats to speech pauses.

| Not this skill | Use instead |
| :--- | :--- |
| Caption animation | `cme-kinetic-typography` |
| Muxing audio into the video | `cme-broadcast-renderer` |

## Engine Location / Lokasi Engine
All commands need the engine that ships in the sibling skill `cinematic-motion-engine`. Set `CME` once, replacing `<this-skill-dir>` with the folder that holds this `SKILL.md`:
```bash
CME="<this-skill-dir>/../cinematic-motion-engine"
node "$CME/scripts/cme.mjs" doctor
```
Run `npm install` inside `$CME` (or the repository root) once if `doctor` or `snap` cannot load `puppeteer-core`.

---

<a name="english"></a>
## English

### Overview & Zero-Dependency Audio Architecture
`cme-audio-reactive-foley` combines **Natural Voice Studio** multi-provider neural TTS + 2-pass `-16 LUFS` FFmpeg vocal mastering with pure Node.js 44.1kHz 16-bit Stereo PCM music synthesis, 12 motion foley SFX, custom `--bgm` loop mixing with **25ms lookahead auto-ducking** (`-1.0 dBTP`), and **Cooley-Tukey Radix-2 FFT** `AUDIO_FRAMES` `[bass, mid, high, onset]`.

### 1. Complete Audio Studio Pipeline (`cme.mjs`)

| Tool / Subcommand | Purpose & Output |
| :--- | :--- |
| **`cme.mjs vo`** (`generate-vo.mjs`) | Multi-provider TTS (`elevenlabs`, `gemini`, `openai`, `edge`, `gtts`, `piper`, `sapi`, `say`), 7 natural presets, `[SPEAKER:preset]`, `[pause:450ms]`, `[breath]`, 2-pass `-16 LUFS` mastering, & multi-speaker `whisper-words.js`. |
| **`cme.mjs audio`** (`generate-audio.mjs`) | Synthesizes stereo harmonic soundtrack `.wav` across **7 moods** (`warm`, `cyber`, `editorial`, `corporate`, `story-lofi`, `cartoon-playful`, `cinematic-epic`) + `audio-frames.json` (add `--js=audio-frames.js` for a script-tag build). |
| **`cme.mjs foley`** (`generate-foley.mjs`) | Synthesizes **12 procedural SFX** (`whoosh`, `impact`, `click`, `riser`, `shutter`, `typewriter`, `footstep`, `pop`, `page-flip`, `swoosh-soft`, `chime`, `boing`), timeline stems, AND `--mix` / `--bgm` auto-ducking master tracks. |
| **`cme.mjs analyze`** (`analyze-audio.mjs`) | Decodes `.wav`/`.mp3`/`.m4a` to extract speech breath windows (`PARA`, `SEG`) + Radix-2 FFT 60fps 3-band energy. |
| **`cme.mjs whisper`** (`sync-whisper.mjs`) | Parses `.json`, `.srt`, `.vtt`, or `.txt` into word timestamps + 10-viseme syllable arrays. |

---

### 2. Production Audio Recipes

#### A. Multi-Speaker Natural VO + Custom BGM + Timeline Foley Mix
```bash
# 1. Synthesize multi-speaker VO with 2-pass -16 LUFS broadcast mastering
node "$CME/scripts/cme.mjs" vo "[HOST:id-narrator] Selamat datang. [pause:350ms] [COHOST:id-female] Mari mulai!" --master=broadcast --out=./vo.wav --whisper=./whisper-words.js

# 2. Mix custom licensed BGM (auto-looped + faded) + foley stem + 25ms lookahead auto-ducked VO
node "$CME/scripts/cme.mjs" foley --mix=./foley-stem.wav --bgm=./track.mp3 --bgm-fade=1.5 --vo=./vo.wav --out=./audio.wav --totalDuration=15 --duckDb=-12
```

#### B. Extracting Silence Windows (`PARA`/`SEG`) & Radix-2 FFT
```bash
node "$CME/scripts/cme.mjs" analyze ./vo.wav --out=./vo-data.js --json=./vo-data.json --db=-38 --min-silence=180
```
Drive audio-reactive visuals deterministically via `CME.sampleAudio(tl.time())` reading `window.AUDIO_FRAMES`.

---

## Done When / Selesai Jika
- [ ] The final `audio.wav` exists and its length covers the composition duration.
- [ ] You have told the user which TTS engine was used (the `vo` log names it).

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Pipeline Suara Broadcast v8.0
`cme-audio-reactive-foley` menghadirkan studio suara lengkap tanpa dependensi native C++:
1. **Natural Voice Studio (`cme.mjs vo`)**: Mendukung ElevenLabs, Gemini 2.5 TTS, OpenAI `gpt-4o-mini-tts`, Edge-TTS Multilingual (`id-ID-ArdiNeural`, `id-ID-GadisNeural`, dll.), Piper, dan OS fallback dengan mastering **2-pass `loudnorm` `-16 LUFS`** serta markup `[SPEAKER:preset]`, `[pause:450ms]`, dan `[breath]`.
2. **12 Foley SFX Taktil & 7 Mood Musik**: Mencakup `whoosh`, `impact`, `click`, `riser`, `shutter`, `typewriter`, `footstep`, `pop`, `page-flip`, `swoosh-soft`, `chime`, dan `boing`.
3. **Custom `--bgm` + Pencampur *Lookahead Auto-Ducking***: Mendukung trek BGM eksternal (`.mp3`/`.wav`) yang otomatis di-loop, di-*fade-out*, dan diturunkan volumenya dengan *25ms lookahead* saat narator berbicara.
4. **Analisis Radix-2 FFT**: Menghasilkan `PARA`/`SEG` dan `AUDIO_FRAMES` 60fps secara akurat.

---

## Orchestration & Integration

- **Receives Routing From**: `cinematic-motion-engine`, `cme-storyboard-director` and `scaffold-video.mjs`.
- **Pairs With**: `cme-kinetic-typography`, `cme-cartoon-puppet-rig`, `cme-camera-rigs-3d`, and `cme-broadcast-renderer`.
