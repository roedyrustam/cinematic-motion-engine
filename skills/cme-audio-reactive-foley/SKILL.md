---
name: cme-audio-reactive-foley
description: "Natural Voice Studio & Procedural broadcast sound design v6.0 — Multi-Provider Neural TTS (ElevenLabs, Gemini 2.5 TTS, OpenAI gpt-4o-mini-tts, Edge-TTS Multilingual, Piper) with -16 LUFS FFmpeg broadcast vocal mastering & multi-speaker 10-viseme sync, deterministic stereo soundtracks (7 moods), 12 tactile motion foley generators, auto-ducking VO + music + foley stem mixer (-1.0 dBTP), VO silence (PARA/SEG) analyzer, and True 3-Band 60fps FFT envelopes / Studio Suara Narasi Natural & Desain Suara Broadcast v6.0."
author: "Roedy Rustam"
version: "6.0.0"
license: MIT
---

# CME Natural Voice Studio & Audio-Reactive Foley (v6.0)

[English](#english) | [Bahasa Indonesia](#bahasa-indonesia) | [Orchestration & Integration](#orchestration--integration)

---

<a name="english"></a>
## English

### Overview & Zero-Dependency Audio Architecture
`cme-audio-reactive-foley` eliminates silent code animations and external audio library bloat. Using pure Node.js 44.1kHz 16-bit Stereo PCM synthesis with `-1.0 dBTP` soft-clipping true-peak protection, it generates BPM-locked soundtracks, 6 physical motion foley SFX classes, auto-ducked voiceover + music + foley master mixes, speech silence maps (`PARA`/`SEG`), and frame-quantized 60fps `AUDIO_FRAMES` `[bass, mid, high, onset]`.

### 1. Complete Audio Studio Pipeline (`cme.mjs`)

| Tool / Subcommand | Purpose & Output |
| :--- | :--- |
| **`cme.mjs audio`** (`generate-audio.mjs`) | Synthesizes stereo harmonic soundtrack `.wav` (`warm`, `cyber`, `editorial`, `corporate`) + `audio-frames.js` (`window.AUDIO_FRAMES` @ 60fps). |
| **`cme.mjs foley`** (`generate-foley.mjs`) | Synthesizes 6 procedural SFX (`whoosh`, `impact`, `click`, `riser`, `shutter`, `typewriter`), batch `--timeline=events.json` stems, AND `--mix` auto-ducking master tracks. |
| **`cme.mjs analyze`** (`analyze-audio.mjs`) | Decodes `.wav` natively (or `.mp3`/`.m4a`/`.ogg` via FFmpeg) to extract natural speech breath windows (`PARA`, `SEG`) + 60fps 3-band FFT & onset markers. |
| **`cme.mjs whisper`** (`sync-whisper.mjs`) | Parses `.json`, `.srt`, `.vtt`, or `.txt` into millisecond word timestamps + 10-viseme syllable arrays. |

---

### 2. Production Audio Recipes

#### A. Synthesizing Music Bed + Timeline Foley + Auto-Ducked VO Master Mix
```bash
# 1. Generate 12s Cyber Phrygian soundtrack at 128 BPM + 60fps FFT frames
node scripts/cme.mjs audio --out=./music-bed.wav --js=./audio-frames.js --duration=12 --bpm=128 --mood=cyber --drops=0.1,2.65,5.65

# 2. Render synchronized multi-event foley stem from JSON beat cues
# foley-events.json: [{ "at": 0.12, "type": "impact" }, { "at": 2.65, "type": "whoosh" }, { "at": 2.92, "type": "shutter" }]
node scripts/cme.mjs foley --timeline=./foley-events.json --out=./foley-stem.wav --totalDuration=12

# 3. Mix Voiceover + Auto-Ducked Music Bed (-11dB during speech) + Crisp Foley into -1.0 dBTP master WAV
node scripts/cme.mjs foley --mix=./music-bed.wav,./foley-stem.wav --vo=./vo.wav --out=./audio-master.wav --duckDb=-11
```

#### B. Extracting Voiceover Silence Windows (`PARA` & `SEG`) for Explainers
```bash
node scripts/cme.mjs analyze ./narration.mp3 --out=./vo-data.js --json=./vo-data.json --db=-38 --min-silence=180
```
Schedule `camera.into` + `camera.settle` transitions inside the natural breath silence between `PARA[i].end` and `PARA[i+1].start`, and trigger `CME.text.slam` / `block` / `multiply` at each `SEG[k].start`.

#### C. Driving Deterministic 60fps Audio-Reactive Visuals
Never use live Web Audio `AnalyserNode` during headless rendering (headless Chrome mutes real-time audio clocks). Always sample offline `window.AUDIO_FRAMES` via `CME.sampleAudio(t)`:
```javascript
tl.eventCallback('onUpdate', () => {
  const t = tl.time();
  const { bass, mid, high, onset } = CME.sampleAudio(t);
  wireMesh.scale.setScalar(1.0 + bass * 0.18);
  if (onset === 1) {
    lightPulseEl.style.opacity = '0.85';
  } else {
    lightPulseEl.style.opacity = String((mid * 0.25).toFixed(2));
  }
});
```

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Pipeline Desain Suara Prosedural
`cme-audio-reactive-foley` menghadirkan studio desain suara lengkap dalam Node.js murni (WAV Stereo 44.1kHz 16-bit dengan proteksi puncak `-1.0 dBTP`) tanpa ketergantungan pustaka audio eksternal:
1. **6 Jenis Foley Taktil**:
   - `whoosh`: Sapuan derau terfilter stereo kiri-ke-kanan untuk akselerasi kamera `camera.into()`.
   - `impact`: Dentuman sub-bass `144Hz -> 42Hz` untuk teks `slam` dan `scaleSlam`.
   - `click`: Klik mekanis harmonik ganda untuk akresi klausa dan `counterRoll`.
   - `riser`: Tanjakan frekuensi eksponensial untuk membangun klimaks.
   - `shutter`: Bunyi bilah rana kamera mekanis untuk potongan gambar/kartu.
   - `typewriter`: Ketukan kertas arsip untuk gaya `jurnalisme-visual` dan `kartun-kolase`.
2. **Pencampur Multi-Stem Auto-Ducking (`--mix`)**: Menggabungkan trek musik latar, efek foley, dan suara narator (`--vo`), secara otomatis menurunkan volume musik sebesar `-11 dB` saat narator berbicara dan menaikkannya kembali di sela jeda napas.
3. **Visual Audio-Reaktif Deterministik**: Gunakan `CME.sampleAudio(tl.time())` yang membaca `window.AUDIO_FRAMES` 60fps sehingga getaran visual 100% presisi saat dirender paralel oleh banyak worker browser.

---

## Orchestration & Integration

- **Receives Routing From**: `cinematic-motion-engine` (Master Orchestrator) and `scaffold-video.mjs` (`--foley`, `--mood`, `--bpm`).
- **Pairs With**:
  - `cme-kinetic-typography` & `cme-cartoon-puppet-rig`: Feeds `PARA`/`SEG` breath timing, `WHISPER_WORDS` timestamps, and 10-viseme syllable cues.
  - `cme-camera-rigs-3d`: Pairs `whoosh` and `impact` foley events with `camera.into()` and `camera.shake()` timestamps, plus `sampleAudio(t)` shader uniforms.
  - `cme-broadcast-renderer`: Supplies the mastered `audio.wav` track muxed into AAC `192kbps` (MP4) or lossless PCM `s16le` (ProRes 4444 MOV) by `export-video.mjs`.
