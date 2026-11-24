---
name: cme-kinetic-typography
description: "Broadcast kinetic typography v4.0 — 8 canonical entrances, 5 exits, 3 phrase accretions (slam, block, multiply), tabular rolling metric counters, Whisper JSON/SRT/VTT word-level karaoke sync, 4-ratio responsive reflow, and 1080p legibility floor enforcement / Tipografi kinetik broadcast v4.0, 8 entrance, 5 exit, akresi frasa, counter angka tabular, karaoke Whisper JSON/SRT/VTT, dan penegakan keterbacaan 1080p."
author: "Roedy Rustam"
version: "4.0.0"
license: MIT
---

# CME Kinetic Typography & Phrase Accretion Director (v4.0)

[English](#english) | [Bahasa Indonesia](#bahasa-indonesia) | [Orchestration & Integration](#orchestration--integration)

---

<a name="english"></a>
## English

### Overview & Core Mandate
`cme-kinetic-typography` governs broadcast typographic hierarchy, masked character/word/line entrances and exits, progressive phrase accretion, tabular numeric rollups, and millisecond-accurate Whisper karaoke highlighting inside the **Cinematic Motion Engine v4.0**.

### 1. The 4 Iron Laws of Broadcast Kinetic Typography
1. **The 1080p Legibility Scale Contract (`0` Nodes `< 30px`)**:
   - **Hero Number / Primary Claim**: `>= 100px` (`110px–220px` recommended, `font-weight: 800–900`, `letter-spacing: -0.04em`, `font-variant-numeric: tabular-nums`).
   - **Handwritten / Editorial Callout**: `>= 48px`.
   - **Secondary Body Claim / Subtitle**: `>= 44px` (`line-height: 1.08`).
   - **World Coordinate / Category Tag**: `>= 34px` (`letter-spacing: 0.06em–0.08em`).
   - **Corner Metadata / Micro-Credit**: `>= 30px` strict floor. Anything `< 30px` fails `audit-anti-ppt.mjs --strict`.
2. **Strict 2-Level Hierarchy Cap per Beat**:
   - Never display more than **2 distinct typographic hierarchy tiers** simultaneously in the viewport (e.g., `[World Tag 34px]` + `[Hero Claim 136px]`, or `[Hero Number 164px]` + `[Accreted Clause 52px]`). Diegetic prop text (`class="diegetic"`, `<= 3` words) is exempt.
3. **Progressive Phrase Accretion (Zero Paragraph Dumping)**:
   - Break spoken or musical beats into **3 to 5 discrete blocks** that build the visual argument sequentially via `slam`, `block`, `multiply`, and `counterRoll`, holding together cleanly before the camera whip-pans away.
4. **WCAG Broadcast Contrast (`>= 3.0:1` Minimum, `>= 4.5:1` Target)**:
   - Use `--cme-ink`, `--cme-accent`, and `--cme-secondary` tokens verified by `snap-contact-sheet.mjs` luminance telemetry.

---

### 2. Complete `CME.text` v4.0 Choreography Recipes

#### A. Splitting Text + 8 Canonical Entrances & 5 Canonical Exits
```javascript
const { lines, words, chars } = CME.text.splitText('#hero-claim');

// Choose across 8 Entrances (never plain opacity fade):
CME.text.charRise(tl, chars, 0.15, 0.018);               // 1. Skewed upward character cascade
CME.text.charDrop(tl, chars, 0.90, 0.018);               // 2. Ceiling drop with back.out(1.6) bounce
CME.text.wordMask(tl, words, 1.60, 0.045);               // 3. Masked baseline word rise
CME.text.wordSlide(tl, words, 2.20, 0.040);              // 4. Horizontal velocity whip-in
CME.text.lineMask(tl, lines, 2.80, 0.080);               // 5. Full masked editorial line reveal
CME.text.clipWipe(tl, '#badge', 3.30, { dir: 'left' });  // 6. Crisp inset clip-path wipe
CME.text.scaleSlam(tl, '#metric', 3.70, 0.26);           // 7. High-impact scale 2.15 -> 1.0 slam
CME.text.trackIn(tl, '#kicker', 4.10, 0.45);             // 8. Wide 0.42em tracking compression

// Choose across 5 Exits:
CME.text.exitUp(tl, chars, 5.20);                        // 1. Upward baseline acceleration
CME.text.exitScatter(tl, chars, 5.60, 0xDEC0DE);         // 2. Deterministic mulberry32 radial scatter
CME.text.exitClip(tl, '#badge', 6.00);                   // 3. Rightward inset collapse
CME.text.exitTrackOut(tl, '#kicker', 6.30);              // 4. Tracking expansion + vertical crush
CME.text.exitFadeDown(tl, words, 6.60);                  // 5. Baseline drop-out
```

#### B. Phrase Accretion & Tabular Rolling Counters
```javascript
CME.text.block(tl, '#p1-tag', 0.15, { dur: 0.30, dir: 'left' });
CME.text.slam(tl, '#p1-metric', 0.50, { dur: 0.30, fromY: -80, scaleFrom: 1.32 });
CME.text.counterRoll(tl, '#p1-metric', 0.50, {
  from: 0,
  to: 480000,
  dur: 0.75,
  decimals: 0,
  suffix: ' RPS'
});
CME.text.block(tl, '#p1-clause', 1.15, { dur: 0.36 });
CME.text.multiply(tl, '#p1-highlight-bar', 1.65, { dur: 0.34 });
```

#### C. Whisper AI JSON / SRT / VTT Word-Level Karaoke Sync
Compile any `.json`, `.srt`, `.vtt`, or `.txt` transcript deterministically:
```bash
node scripts/cme.mjs whisper ./narration.srt --out=./whisper-words.js
```
Bind in client timeline:
```javascript
CME.syncWhisperTimeline(tl, '#karaoke-line', window.WHISPER_WORDS, {
  accentColor: 'var(--cme-accent)',
  normalColor: 'var(--cme-ink)',
  bounceScale: 1.15,
  showContainerAt: 0.2
});
```

---

<a name="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ikhtisar & Aturan Inti Tipografi Siaran
`cme-kinetic-typography` mengatur standar tipografi broadcast di **Cinematic Motion Engine v4.0** agar setiap klaim tajam, terbaca di layar ponsel maupun 4K, dan bebas dari gaya teks paragraf statis ala PowerPoint:
1. **Batas Ukuran Huruf 1080p Wajib**: Klaim utama/angka hero `>= 100px` (`tabular-nums`), tulisan tangan/aksen `>= 48px`, klaim pendukung `>= 44px`, label koordinat `>= 34px`, dan metadata sudut minimal `>= 30px` (nol toleransi untuk teks `< 30px`).
2. **Maksimal 2 Hierarki Teks per Beat**: Jangan pernah menumpuk kicker + judul + subjudul + paragraf + poin bullet sekaligus.
3. **8 Entrance, 5 Exit & 3 Akresi Frasa**: Bangun kalimat bertahap seiring irama musik atau jeda narasi menggunakan `slam` (hentakan vertikal), `block` (bukaan `clip-path`), `multiply` (sapuan stabilo), dan `counterRoll` (angka bergulir presisi).
4. **Sinkronisasi Karaoke Whisper Multi-Format**: Kompilasi berkas `.json`, `.srt`, `.vtt`, atau `.txt` melalui `node scripts/cme.mjs whisper` lalu jalankan `CME.syncWhisperTimeline()` agar kata yang sedang diucapkan menyala tepat pada milidetiknya.

---

## Orchestration & Integration

- **Receives Routing From**: `cinematic-motion-engine` (Master Orchestrator) and `cme-motion-director` agent.
- **Pairs With**:
  - `cme-audio-reactive-foley`: Locks `slam` / `counterRoll` entrances to `SEG`/`PARA` voiceover timestamps and `impact` / `click` foley stems.
  - `cme-camera-rigs-3d`: Ensures SVG directional blur (`#mb-world`) is detached (`0 0`) before text settles for reading.
  - `cme-broadcast-renderer`: Verified mechanically by `audit-anti-ppt.mjs` (Law 3 font floor) and `snap-contact-sheet.mjs` (WCAG luminance contrast & hierarchy bucket telemetry).
  - `design-system-architect` & `anti-slop`: Enforces tabular numerals, crisp editorial pairing (`Syne` / `Space Grotesk` / `Fraunces` + `Instrument Serif` + `JetBrains Mono`), and zero generic gradient text.
