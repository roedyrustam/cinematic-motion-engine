---
name: cme-kinetic-typography
description: "Broadcast kinetic typography for Cinematic Motion Engine: text entrances, exits, phrase accretion, rolling counters, 9:16 viral captions, Whisper JSON/SRT/VTT word-level karaoke and the 1080p legibility floor. Use when animating headlines, captions, subtitles or numbers in a CME composition. Gunakan untuk tipografi kinetik, caption, subtitle karaoke, dan angka bergerak."
license: MIT
metadata:
  author: "Roedy Rustam"
  version: "8.0.0"
---

# CME Kinetic Typography & Phrase Accretion Director (v8.0)

## When to Use / Kapan Dipakai
- Animating headlines, kickers, metrics, captions or karaoke subtitles.
- Fixing text that is too small, low-contrast, colliding, or dumped on screen all at once.

| Not this skill | Use instead |
| :--- | :--- |
| Camera moves, layout on `#world`, styles | `cme-camera-rigs-3d` |
| Producing the voiceover itself | `cme-audio-reactive-foley` |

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

### Overview & Core Mandate
`cme-kinetic-typography` governs broadcast typographic hierarchy, masked character/word/line entrances and exits, progressive phrase accretion, tabular numeric rollups, chunked short-form `viralCaptions`, and millisecond-accurate Whisper karaoke highlighting inside **Cinematic Motion Engine v8.0**.

### 1. The 4 Iron Laws of Broadcast Kinetic Typography
1. **The 1080p Legibility Scale Contract (`0` Nodes `< 30px`)**:
   - **Hero Number / Primary Claim**: `>= 100px` (`110px–220px` recommended, `font-weight: 800–900`, `letter-spacing: -0.04em`, `font-variant-numeric: tabular-nums`).
   - **Handwritten / Editorial Callout**: `>= 48px`.
   - **Secondary Body Claim / Subtitle**: `>= 44px` (`line-height: 1.08`).
   - **World Coordinate / Category Tag**: `>= 34px` (`letter-spacing: 0.06em–0.08em`).
   - **Corner Metadata / Micro-Credit**: `>= 30px` strict floor across CSS, inline `style`, and SVG `<text font-size>`. Anything `< 30px` fails `audit-anti-ppt.mjs --strict`.
2. **Strict 2-Level Hierarchy Cap per Beat**:
   - Never display more than **2 distinct typographic hierarchy tiers** simultaneously in the viewport. Diegetic prop text (`class="diegetic"`, `<= 3` words) is exempt.
3. **Progressive Phrase Accretion (Zero Paragraph Dumping)**:
   - Break spoken or musical beats into **3 to 5 discrete blocks** via `slam`, `block`, `multiply`, and `counterRoll`.
4. **WCAG Broadcast Contrast (`>= 3.0:1` Minimum, `>= 4.5:1` Target) & Zero Text Collision**:
   - Verified across HTML and SVG `<text>` nodes (plus bounding-box overlap detection) by `snap-contact-sheet.mjs --strict`.

---

### 2. Complete `CME.text` & `CME.ui.viralCaptions` Recipes

#### A. Splitting Text + 8 Canonical Entrances & 5 Canonical Exits
```javascript
const { lines, words, chars } = CME.text.splitText('#hero-claim');

CME.text.charRise(tl, chars, 0.15, 0.018);               // 1. Skewed upward character cascade
CME.text.charDrop(tl, chars, 0.90, 0.018);               // 2. Ceiling drop with back.out(1.6) bounce
CME.text.wordMask(tl, words, 1.60, 0.045);               // 3. Masked baseline word rise
CME.text.wordSlide(tl, words, 2.20, 0.040);              // 4. Horizontal velocity whip-in
CME.text.lineMask(tl, lines, 2.80, 0.080);               // 5. Full masked editorial line reveal
CME.text.clipWipe(tl, '#badge', 3.30, { dir: 'left' });  // 6. Crisp inset clip-path wipe
CME.text.scaleSlam(tl, '#metric', 3.70, 0.26);           // 7. High-impact scale 2.15 -> 1.0 slam
CME.text.trackIn(tl, '#kicker', 4.10, 0.45);             // 8. Wide 0.42em tracking compression

CME.text.exitUp(tl, chars, 5.20);                        // 1. Upward baseline acceleration
CME.text.exitScatter(tl, chars, 5.60, 0xDEC0DE);         // 2. Deterministic mulberry32 radial scatter
CME.text.exitClip(tl, '#badge', 6.00);                   // 3. Rightward inset collapse
CME.text.exitTrackOut(tl, '#kicker', 6.30);              // 4. Tracking expansion + vertical crush
CME.text.exitFadeDown(tl, words, 6.60);                  // 5. Baseline drop-out
```

#### B. Phrase Accretion, Tabular Counters & 9:16 Viral Chunked Captions
```javascript
CME.text.block(tl, '#p1-tag', 0.15, { dur: 0.30, dir: 'left' });
CME.text.slam(tl, '#p1-metric', 0.50, { dur: 0.30, fromY: -80, scaleFrom: 1.32 });
CME.text.counterRoll(tl, '#p1-metric', 0.50, { from: 0, to: 480000, dur: 0.75, suffix: ' RPS' });
CME.text.multiply(tl, '#p1-highlight-bar', 1.65, { dur: 0.34 });

// For 9:16 Reels / TikTok / Shorts:
CME.ui.viralCaptions(tl, '#viral-captions', window.WHISPER_WORDS, { chunkSize: 3 });
```

#### C. Whisper AI JSON / SRT / VTT Word-Level Karaoke Sync
```bash
node "$CME/scripts/cme.mjs" whisper ./narration.srt --out=./whisper-words.js
```
```javascript
CME.syncWhisperTimeline(tl, '#karaoke-line', window.WHISPER_WORDS, {
  accentColor: 'var(--cme-accent)',
  normalColor: 'var(--cme-ink)',
  bounceScale: 1.15,
  showContainerAt: 0.2
});
```

---

## Done When / Selesai Jika
- [ ] `audit --strict` passes (no font below `30px`).
- [ ] `snap --strict` exits 0, and contrast or overlap warnings in `audit-report.json` are fixed or explained.

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Aturan Inti Tipografi Siaran
`cme-kinetic-typography` mengatur standar tipografi broadcast di **Cinematic Motion Engine v8.0** agar setiap klaim tajam, terbaca di layar ponsel maupun 4K, dan bebas dari gaya teks paragraf statis ala PowerPoint:
1. **Batas Ukuran Huruf 1080p Wajib**: Klaim utama/angka hero `>= 100px` (`tabular-nums`), tulisan tangan/aksen `>= 48px`, klaim pendukung `>= 44px`, label koordinat `>= 34px`, dan metadata sudut minimal `>= 30px` (baik CSS, inline style, maupun SVG `<text>`).
2. **Maksimal 2 Hierarki Teks per Beat**: Jangan menumpuk terlalu banyak level tipografi sekaligus dalam satu frame.
3. **8 Entrance, 5 Exit, 3 Akresi Frasa & `viralCaptions`**: Bangun kalimat bertahap seiring irama musik/VO memakai `slam`, `block`, `multiply`, `counterRoll`, dan caption pop 3-kata `CME.ui.viralCaptions` untuk format vertikal 9:16.
4. **Sinkronisasi Karaoke Whisper Multi-Format**: Kompilasi `.json`, `.srt`, `.vtt`, atau `.txt` melalui `node "$CME/scripts/cme.mjs" whisper`.

---

## Orchestration & Integration

- **Receives Routing From**: `cinematic-motion-engine` (Master Orchestrator) and `cme-motion-director` agent.
- **Pairs With**: `cme-audio-reactive-foley`, `cme-camera-rigs-3d`, `cme-broadcast-renderer`, `design-system-architect`, and `anti-slop`.
