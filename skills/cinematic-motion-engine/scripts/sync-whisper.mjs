#!/usr/bin/env node
/**
 * Cinematic Motion Engine — Whisper AI Word-Level Subtitle (JSON / SRT / VTT / TXT) & 10-Viseme Synchronizer
 * Author: Roedy Rustam
 *
 * Ingests Whisper JSON, SubRip (.srt), WebVTT (.vtt), or plain narration script (.txt) files
 * and compiles deterministic millisecond-accurate word & syllable viseme arrays.
 *
 * Usage:
 *   node scripts/sync-whisper.mjs <transcript.json|srt|vtt|txt> [--out=whisper-words.js] [--json=whisper-words.json]
 *   node scripts/sync-whisper.mjs --demo [--out=whisper-words.js]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CME_VERSION } from './lib/meta.mjs';

export function mapPhonemeToViseme(text = '') {
  const s = String(text).toLowerCase().trim();
  if (!s || /^[\s.,!?;:—\-]+$/.test(s)) return 'REST';
  if (/^[bmp]/.test(s)) return 'MBP';
  if (/^[fv]/.test(s)) return 'FV';
  if (/^(w|qu|kw)/.test(s)) return 'WQ';
  if (/^[lntdsr]/.test(s) && !/[aeiou]/.test(s)) return 'LN';
  if (/[aáàäâã]/.test(s)) return 'A';
  if (/[oóòöôõ]/.test(s)) return 'O';
  if (/[eéèëê]/.test(s)) return 'E';
  if (/[iíìïîy]/.test(s)) return 'I';
  if (/[uúùüû]/.test(s)) return 'U';
  if (/[bmp]/.test(s)) return 'MBP';
  if (/[ln]/.test(s)) return 'LN';
  return 'REST';
}

export function splitSyllableVisemes(word, start, end) {
  const clean = String(word || '').trim();
  if (!clean) return [];
  const syllables = clean.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?|[^aeiouy]+/gi) || [clean];
  const dur = Math.max(0.06, end - start) / syllables.length;
  return syllables.map((syl, idx) => ({
    syllable: syl,
    viseme: mapPhonemeToViseme(syl),
    start: Number((start + idx * dur).toFixed(3)),
    end: Number((start + (idx + 1) * dur).toFixed(3))
  }));
}

function enrichWordEntry(word, start, end, speaker = null) {
  const s = Number(parseFloat(start || 0).toFixed(3));
  const e = Number(Math.max(s + 0.08, parseFloat(end || s + 0.3)).toFixed(3));
  const cleanWord = String(word || '').trim();
  const entry = {
    word: cleanWord,
    start: s,
    end: e,
    phoneme: mapPhonemeToViseme(cleanWord),
    syllables: splitSyllableVisemes(cleanWord, s, e)
  };
  if (speaker) entry.speaker = String(speaker);
  return entry;
}

function parseTimestampSec(ts) {
  const m = String(ts)
    .trim()
    .match(/(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})/);
  if (!m) return 0;
  const hrs = parseInt(m[1] || '0', 10);
  const mins = parseInt(m[2] || '0', 10);
  const secs = parseInt(m[3] || '0', 10);
  const ms = parseInt(m[4].padEnd(3, '0'), 10);
  return hrs * 3600 + mins * 60 + secs + ms / 1000;
}

function parseSrtOrVtt(rawContent) {
  const lines = rawContent.replace(/\r\n/g, '\n').split('\n');
  const words = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line || line === 'WEBVTT' || /^\d+$/.test(line) || line.startsWith('NOTE')) {
      i++;
      continue;
    }

    const timeMatch = line.match(/([0-9:,.]+)\s*-->\s*([0-9:,.]+)/);
    if (timeMatch) {
      const cueStart = parseTimestampSec(timeMatch[1]);
      const cueEnd = Math.max(cueStart + 0.15, parseTimestampSec(timeMatch[2]));
      i++;
      const textLines = [];
      while (i < lines.length && lines[i].trim() !== '') {
        textLines.push(lines[i].trim());
        i++;
      }
      // Drop markup such as <c> or <v Name> but keep inline <00:00:01.500> timestamps.
      const rawCue = textLines
        .join(' ')
        .replace(/<\/?[a-zA-Z][^>]*>/g, '')
        .replace(/(<[0-9:,.]+>)\s+/g, '$1');

      const inlineMatches = [...rawCue.matchAll(/(?:<([0-9:,.]+)>)?([^<\s]+)/g)].filter((m) => m[2]);
      const hasInlineTimestamps = rawCue.includes('<0') || rawCue.includes('<1');

      if (hasInlineTimestamps && inlineMatches.length > 0) {
        let currentStart = cueStart;
        inlineMatches.forEach((m, idx) => {
          if (m[1]) currentStart = parseTimestampSec(m[1]);
          const clean = m[2].replace(/<[^>]+>/g, '').trim();
          if (!clean) return;
          const nextMatch = inlineMatches[idx + 1];
          const nextStart = nextMatch && nextMatch[1] ? parseTimestampSec(nextMatch[1]) : cueEnd;
          words.push(enrichWordEntry(clean, currentStart, Math.max(currentStart + 0.08, nextStart)));
          currentStart = nextStart;
        });
      } else {
        const cleanCue = rawCue.replace(/<[^>]+>/g, '').trim();
        const tokens = cleanCue.split(/\s+/).filter(Boolean);
        if (tokens.length > 0) {
          const totalChars = tokens.reduce((acc, w) => acc + Math.max(2, w.length), 0);
          let cursor = cueStart;
          const totalDur = cueEnd - cueStart;
          for (const tok of tokens) {
            const wDur = totalDur * (Math.max(2, tok.length) / totalChars);
            words.push(enrichWordEntry(tok, cursor, cursor + wDur));
            cursor += wDur;
          }
        }
      }
    } else {
      i++;
    }
  }
  return words;
}

function parsePlainScript(rawContent, wpm = 145) {
  const secPerWord = 60 / wpm;
  const tokens = rawContent.trim().split(/\s+/).filter(Boolean);
  let cursor = 0.25;
  const words = [];
  for (const tok of tokens) {
    const dur = Math.max(0.18, secPerWord * (Math.max(3, tok.length) / 5.2));
    words.push(enrichWordEntry(tok, cursor, cursor + dur));
    cursor += dur + (/[.!?;:]$/.test(tok) ? 0.28 : /,$/.test(tok) ? 0.14 : 0.03);
  }
  return words;
}

function parseWhisperJson(rawContent) {
  const parsed = JSON.parse(rawContent);
  const words = [];

  if (Array.isArray(parsed.words)) {
    for (const w of parsed.words) {
      words.push(enrichWordEntry(w.word, w.start, w.end, w.speaker || null));
    }
    return words;
  }

  if (Array.isArray(parsed.segments)) {
    for (const seg of parsed.segments) {
      if (Array.isArray(seg.words) && seg.words.length > 0) {
        for (const w of seg.words) {
          words.push(enrichWordEntry(w.word, w.start, w.end, w.speaker || seg.speaker || null));
        }
      } else {
        const segWords = (seg.text || '').trim().split(/\s+/).filter(Boolean);
        const dur = (seg.end - seg.start) / Math.max(1, segWords.length);
        segWords.forEach((word, idx) => {
          words.push(enrichWordEntry(word, seg.start + idx * dur, seg.start + (idx + 1) * dur, seg.speaker || null));
        });
      }
    }
    return words;
  }

  if (Array.isArray(parsed)) {
    return parsed.map((item) => enrichWordEntry(item.word || item.text, item.start, item.end, item.speaker || null));
  }

  return [];
}

export function parseTranscriptInput(filePath, rawContent) {
  const ext = path.extname(filePath).toLowerCase();
  const trimmed = rawContent.trim();
  if (ext === '.json' || (ext !== '.txt' && (trimmed.startsWith('{') || trimmed.startsWith('[')))) {
    return parseWhisperJson(rawContent);
  }
  if (ext === '.srt' || ext === '.vtt' || trimmed.includes('-->')) {
    return parseSrtOrVtt(rawContent);
  }
  // Speaker tags such as [NARRATOR] are directions, not spoken words.
  return parsePlainScript(rawContent.replace(/\[[^\]\r\n]*\]/g, ' '));
}

function generateDemoWords() {
  const raw = [
    ['Cinematic', 0.55, 1.12],
    ['Motion', 1.16, 1.62],
    ['Engine', 1.66, 2.12],
    ['delivers', 2.32, 2.82],
    ['broadcast', 2.86, 3.42],
    ['quality', 3.46, 3.98],
    ['programmatic', 4.15, 4.92],
    ['video', 4.96, 5.44],
    ['at', 5.48, 5.68],
    ['60fps.', 5.72, 6.45]
  ];
  return raw.map(([w, s, e]) => enrichWordEntry(w, s, e));
}

function parseArgs(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(
      `Cinematic Motion Engine v${CME_VERSION} — Whisper & Viseme Synchronizer\n` +
        'Usage:\n' +
        '  node scripts/sync-whisper.mjs <transcript.json|srt|vtt|txt> [--out=whisper-words.js] [--json=whisper-words.json]\n' +
        '  node scripts/sync-whisper.mjs --demo [--out=whisper-words.js]'
    );
    process.exit(0);
  }

  const opts = {
    input: null,
    outJs: 'whisper-words.js',
    outJson: null,
    demo: false
  };
  for (const arg of argv) {
    if (!arg.startsWith('--') && !opts.input) opts.input = arg;
    else if (arg === '--demo') opts.demo = true;
    else if (arg.startsWith('--out=')) opts.outJs = arg.slice(6);
    else if (arg.startsWith('--json=')) opts.outJson = arg.slice(7);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));

  let words = [];
  let sourceLabel = 'broadcast-demo';
  if (opts.demo || !opts.input) {
    console.log(`[CME v${CME_VERSION} WHISPER] Synthesizing deterministic broadcast Whisper & 10-viseme syllable array...`);
    words = generateDemoWords();
  } else if (fs.existsSync(opts.input)) {
    sourceLabel = path.basename(opts.input);
    const raw = fs.readFileSync(opts.input, 'utf8');
    words = parseTranscriptInput(opts.input, raw);
  } else {
    console.error(`[CME v${CME_VERSION} Error] Input file not found: ${opts.input}`);
    process.exit(1);
  }

  const jsOutPath = path.resolve(opts.outJs);
  fs.mkdirSync(path.dirname(jsOutPath), { recursive: true });

  const jsContent = `/**
 * Cinematic Motion Engine v${CME_VERSION} — Deterministic Whisper Word & Syllable Viseme Array
 * Author: Roedy Rustam
 * Source: ${sourceLabel} (${words.length} words)
 */
(function (global) {
  const WHISPER_WORDS = ${JSON.stringify(words, null, 2)};
  global.WHISPER_WORDS = WHISPER_WORDS;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WHISPER_WORDS };
  }
})(typeof window !== 'undefined' ? window : globalThis);
`;
  fs.writeFileSync(jsOutPath, jsContent, 'utf8');
  console.log(`[CME v${CME_VERSION} WHISPER] Compiled ${words.length} words with syllable visemes -> ${jsOutPath}`);

  if (opts.outJson) {
    const jsonOutPath = path.resolve(opts.outJson);
    fs.mkdirSync(path.dirname(jsonOutPath), { recursive: true });
    fs.writeFileSync(jsonOutPath, JSON.stringify(words, null, 2), 'utf8');
    console.log(`[CME v${CME_VERSION} WHISPER] Saved JSON word timestamps -> ${jsonOutPath}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
