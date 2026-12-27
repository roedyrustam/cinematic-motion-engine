#!/usr/bin/env node
/**
 * Cinematic Motion Engine — Natural Voice Studio (Multi-Provider TTS + Prosody + Broadcast Mastering + 10-Viseme Sync)
 * Author: Roedy Rustam
 *
 * Synthesizes ultra-natural spoken voiceover WAV (`vo.wav`) + exact 10-viseme `whisper-words.js`
 * with multi-speaker tags, natural pause injection, and FFmpeg Broadcast Vocal Chain mastering (-16 LUFS).
 *
 * Provider Cascade (`--provider=auto`):
 *   1. ElevenLabs API (`ELEVENLABS_API_KEY`, `eleven_multilingual_v2` / `eleven_v3`) with native exact word timestamps
 *   2. Google Gemini 2.5 TTS (`GEMINI_API_KEY`, `gemini-2.5-flash-preview-tts`) with natural director style prompts
 *   3. OpenAI TTS (`OPENAI_API_KEY`, `gpt-4o-mini-tts`) with tone/cadence instructions
 *   4. Microsoft Edge-TTS Pro (`edge-tts` CLI — MultilingualNeural & id-ID Neural voices + rate/pitch tuning)
 *   5. Piper Offline Neural TTS (`piper` CLI if installed with --piper-model)
 *   6. OS Fallback (Windows SAPI / macOS `say`)
 *
 * Script Markup Supported:
 *   - `[pause:450ms]` or `[pause:0.5s]` : exact natural silence gap
 *   - `[breath]`                         : 260ms organic breath pause
 *   - `[SPEAKER:preset] Dialogue...`     : multi-speaker dialogue with per-speaker voice & viseme tagging
 *
 * Usage:
 *   node scripts/generate-vo.mjs "<script | script.txt>" [--out=./vo.wav] [--whisper=./whisper-words.js]
 *     [--provider=auto|elevenlabs|gemini|openai|edge|piper|sapi|say]
 *     [--preset=doc-warm|id-narrator|id-female|shorts-punchy|cartoon-cheerful|tech-keynote|cinematic-trailer]
 *     [--voice=<voiceId>] [--rate=-3%] [--pitch=-2Hz] [--master=broadcast|podcast|raw] [--list-presets]
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getWavDurationSec, writeSilenceWav } from './lib/wav.mjs';
import { CME_VERSION } from './lib/meta.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const VOICE_PRESETS = {
  'doc-warm': {
    label: 'Warm Documentary Narrator (Multilingual — ID/EN natural)',
    edgeVoice: 'en-US-AndrewMultilingualNeural',
    rate: '-4%',
    pitch: '-2Hz',
    elevenVoiceId: 'pNInz6obpgDQGcFmaJgB', // Adam / warm narrator
    geminiVoice: 'Charon',
    openaiVoice: 'echo',
    stylePrompt:
      'Speak like a warm, intimate documentary narrator with natural human breath pauses, calm authority, and organic conversational cadence.'
  },
  'id-narrator': {
    label: 'Narator Bahasa Indonesia Pria (Ardi Neural — Dokumenter/Explainer)',
    edgeVoice: 'id-ID-ArdiNeural',
    rate: '-3%',
    pitch: '-2Hz',
    elevenVoiceId: 'pNInz6obpgDQGcFmaJgB',
    geminiVoice: 'Charon',
    openaiVoice: 'onyx',
    stylePrompt:
      'Berbicaralah seperti narator dokumenter Indonesia yang hangat, jernih, natural, dengan jeda napas organik dan intonasi yang tidak kaku.'
  },
  'id-female': {
    label: 'Narator Bahasa Indonesia Wanita (Gadis Neural — Ramah & Jernih)',
    edgeVoice: 'id-ID-GadisNeural',
    rate: '-2%',
    pitch: '-1Hz',
    elevenVoiceId: '21m00Tcm4TlvDq8ikWAM', // Rachel
    geminiVoice: 'Aoede',
    openaiVoice: 'nova',
    stylePrompt:
      'Berbicaralah seperti presenter explainer Indonesia wanita yang ramah, artikulatif, hangat, dan sangat natural.'
  },
  'shorts-punchy': {
    label: 'Viral 9:16 Shorts / Reels Creator (Multilingual — Enerjik)',
    edgeVoice: 'en-US-AvaMultilingualNeural',
    rate: '+7%',
    pitch: '+1Hz',
    elevenVoiceId: 'EXAVITQu4vr4xnSDxMaL', // Bella / Sarah
    geminiVoice: 'Puck',
    openaiVoice: 'alloy',
    stylePrompt:
      'Speak like an engaging, crisp short-form video creator with energetic hooks, tight natural rhythm, and authentic enthusiasm.'
  },
  'cartoon-cheerful': {
    label: 'Animated Storyteller / Character (Multilingual — Ekspresif)',
    edgeVoice: 'en-US-EmmaMultilingualNeural',
    rate: '+3%',
    pitch: '+4Hz',
    elevenVoiceId: 'XB0fDUnXU5powFXDhCwa', // Charlotte
    geminiVoice: 'Leda',
    openaiVoice: 'shimmer',
    stylePrompt:
      'Speak like a cheerful, expressive animated short storyteller with lively inflection, warmth, and playful timing.'
  },
  'tech-keynote': {
    label: 'Product Keynote Presenter (Multilingual — Presisi & Tenang)',
    edgeVoice: 'en-US-BrianMultilingualNeural',
    rate: '-2%',
    pitch: '-1Hz',
    elevenVoiceId: 'ErXwobaYiN019PkySvjV', // Antoni
    geminiVoice: 'Fenrir',
    openaiVoice: 'ash',
    stylePrompt:
      'Speak like a confident, calm product keynote presenter with crisp diction, subtle pauses before key metrics, and executive clarity.'
  },
  'cinematic-trailer': {
    label: 'Cinematic Trailer Narrator (Multilingual — Dalam & Dramatis)',
    edgeVoice: 'en-US-AndrewMultilingualNeural',
    rate: '-10%',
    pitch: '-5Hz',
    elevenVoiceId: 'VR6AewLTigWG4xSOukaG', // Arnold / deep
    geminiVoice: 'Orus',
    openaiVoice: 'onyx',
    stylePrompt:
      'Speak like a deep, cinematic film trailer narrator with dramatic weight, resonant chest tone, and deliberate pauses.'
  }
};

const MASTER_FILTERS = {
  broadcast:
    'highpass=f=80,equalizer=f=180:t=q:w=1.2:g=2.2,equalizer=f=420:t=q:w=1.4:g=-1.8,equalizer=f=3200:t=q:w=1.1:g=2.4,equalizer=f=7500:t=q:w=1.5:g=-1.2,acompressor=threshold=-18dB:ratio=2.8:attack=10:release=120:makeup=2',
  podcast:
    'highpass=f=75,equalizer=f=150:t=q:w=1.1:g=3.0,equalizer=f=380:t=q:w=1.3:g=-2.2,equalizer=f=3000:t=q:w=1.1:g=2.0,acompressor=threshold=-16dB:ratio=3.2:attack=8:release=100:makeup=2.5',
  raw: ''
};

function printHelp() {
  console.log(`Cinematic Motion Engine v${CME_VERSION} — Natural Voice Studio (generate-vo.mjs)

Usage:
  node scripts/generate-vo.mjs "<script text | script.txt>" [options]

Options:
  --out=<path>          Output stereo 44.1kHz WAV path (default: ./vo.wav)
  --whisper=<path>      Output 10-viseme whisper-words.js path (default: ./whisper-words.js)
  --provider=<name>     auto | elevenlabs | gemini | openai | edge | piper | sapi | say (default: auto)
  --preset=<name>       doc-warm | id-narrator | id-female | shorts-punchy | cartoon-cheerful | tech-keynote | cinematic-trailer
  --voice=<voiceId>     Override provider-specific voice name/ID
  --rate=<val>          Override speech rate (e.g. -4%, +6%)
  --pitch=<val>         Override speech pitch (e.g. -2Hz, +3Hz)
  --master=<mode>       broadcast | podcast | raw (default: broadcast, FFmpeg -16 LUFS vocal chain)
  --model=<id>          Override cloud TTS model (e.g. eleven_v3, gemini-2.5-flash-preview-tts, gpt-4o-mini-tts)
  --piper-model=<onnx>  Path to local Piper .onnx voice model (when using --provider=piper)
  --list-presets        List all curated natural voice presets and exit`);
}

function parseArgs(argv) {
  if (argv.includes('--list-presets')) {
    console.log(`=== CME v${CME_VERSION} NATURAL VOICE PRESETS ===\n`);
    for (const [key, p] of Object.entries(VOICE_PRESETS)) {
      console.log(`  ${key.padEnd(18)} | Edge: ${p.edgeVoice.padEnd(32)} | Rate: ${p.rate.padEnd(5)} | Pitch: ${p.pitch.padEnd(5)} | ${p.label}`);
    }
    process.exit(0);
  }
  if (argv.includes('--help') || argv.includes('-h') || argv.length < 1) {
    printHelp();
    process.exit(argv.includes('--help') || argv.includes('-h') ? 0 : 1);
  }
  const opts = {
    input: null,
    out: './vo.wav',
    whisper: './whisper-words.js',
    provider: 'auto',
    preset: 'doc-warm',
    voice: null,
    rate: null,
    pitch: null,
    master: 'broadcast',
    model: null,
    piperModel: null
  };
  for (const arg of argv) {
    if (!arg.startsWith('--') && !opts.input) opts.input = arg;
    else if (arg.startsWith('--out=')) opts.out = arg.slice(6);
    else if (arg.startsWith('--whisper=')) opts.whisper = arg.slice(10);
    else if (arg.startsWith('--provider=')) opts.provider = arg.slice(11).toLowerCase();
    else if (arg.startsWith('--preset=')) opts.preset = arg.slice(9).toLowerCase();
    else if (arg.startsWith('--voice=')) opts.voice = arg.slice(8);
    else if (arg.startsWith('--rate=')) opts.rate = arg.slice(7);
    else if (arg.startsWith('--pitch=')) opts.pitch = arg.slice(8);
    else if (arg.startsWith('--master=')) opts.master = arg.slice(9).toLowerCase();
    else if (arg.startsWith('--model=')) opts.model = arg.slice(8);
    else if (arg.startsWith('--piper-model=')) opts.piperModel = arg.slice(14);
  }
  return opts;
}

/**
 * Parses script text into ordered timeline actions:
 *   { type: 'speak', speaker, preset, text } | { type: 'pause', durationSec }
 */
export function parseScriptBlocks(rawText, defaultPreset = 'doc-warm') {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  const paragraphs = normalized.split(/\n{2,}/);
  const actions = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const lines = paragraphs[pIdx]
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    for (const line of lines) {
      let speaker = 'NARRATOR';
      let preset = defaultPreset;
      let content = line;

      const spMatch = line.match(/^\[([A-Za-z0-9_\- ]+)(?::([a-z0-9\-]+))?\]\s*(.+)$/);
      if (spMatch && !/^pause$/i.test(spMatch[1]) && !/^breath$/i.test(spMatch[1])) {
        speaker = spMatch[1].trim().toUpperCase();
        if (spMatch[2] && VOICE_PRESETS[spMatch[2].toLowerCase()]) {
          preset = spMatch[2].toLowerCase();
        }
        content = spMatch[3].trim();
      }

      // Split inline [pause:450ms] / [pause:0.5s] / [breath] tags
      const parts = content.split(/(\[(?:pause:[\d.]+(?:ms|s)?|breath)\])/gi).filter(Boolean);
      for (const part of parts) {
        const pauseMatch = part.match(/^\[pause:([\d.]+)(ms|s)?\]$/i);
        if (pauseMatch) {
          const val = parseFloat(pauseMatch[1]);
          const unit = (pauseMatch[2] || 'ms').toLowerCase();
          const sec = unit === 's' ? val : val / 1000;
          if (sec > 0.02) actions.push({ type: 'pause', durationSec: Math.min(5.0, sec) });
          continue;
        }
        if (/^\[breath\]$/i.test(part)) {
          actions.push({ type: 'pause', durationSec: 0.26 });
          continue;
        }
        // Strip markdown emphasis stars while preserving natural phrasing
        const cleanText = part.replace(/\*+/g, '').trim();
        if (cleanText) {
          actions.push({ type: 'speak', speaker, preset, text: cleanText });
        }
      }
    }

    if (pIdx < paragraphs.length - 1) {
      actions.push({ type: 'pause', durationSec: 0.38 });
    }
  }
  return actions;
}

function convertToStandardWav(inputPath, outWav, rawPcmArgs = []) {
  const args = ['-y', ...rawPcmArgs, '-i', inputPath, '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', outWav];
  const ff = spawnSync('ffmpeg', args, { stdio: 'pipe' });
  return ff.status === 0 && fs.existsSync(outWav);
}

function applyBroadcastMastering(inWav, outWav, masterMode) {
  const preFilter = MASTER_FILTERS[masterMode] || '';
  if (!preFilter) {
    if (inWav !== outWav) fs.copyFileSync(inWav, outWav);
    return true;
  }

  const lra = masterMode === 'podcast' ? '7' : '9';
  const pass1Filter = `${preFilter},loudnorm=I=-16:TP=-1.5:LRA=${lra}:print_format=json`;
  const p1 = spawnSync('ffmpeg', ['-y', '-i', inWav, '-af', pass1Filter, '-f', 'null', '-'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let finalFilter = `${preFilter},loudnorm=I=-16:TP=-1.5:LRA=${lra}`;
  if (p1.status === 0 && p1.stderr) {
    const jsonMatch = p1.stderr.match(/\{[\s\S]*"input_i"[\s\S]*?\}/);
    if (jsonMatch) {
      try {
        const m = JSON.parse(jsonMatch[0]);
        if (m.input_i !== undefined && m.input_tp !== undefined && m.input_lra !== undefined && m.input_thresh !== undefined) {
          finalFilter = `${preFilter},loudnorm=I=-16:TP=-1.5:LRA=${lra}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset || 0}:linear=true`;
        }
      } catch {
        // fallback to 1-pass loudnorm
      }
    }
  }

  const ff = spawnSync(
    'ffmpeg',
    ['-y', '-i', inWav, '-af', finalFilter, '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', outWav],
    { stdio: 'pipe' }
  );
  if (ff.status === 0 && fs.existsSync(outWav)) return true;
  if (inWav !== outWav) fs.copyFileSync(inWav, outWav);
  return false;
}

function concatWavs(wavPaths, outWav) {
  if (wavPaths.length === 1) {
    fs.copyFileSync(wavPaths[0], outWav);
    return true;
  }
  const listPath = outWav.replace(/\.wav$/i, '.concat.txt');
  const content = wavPaths.map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n');
  fs.writeFileSync(listPath, content, 'utf8');
  const ff = spawnSync(
    'ffmpeg',
    ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', outWav],
    { stdio: 'pipe' }
  );
  try {
    fs.unlinkSync(listPath);
  } catch {
    // ignore
  }
  return ff.status === 0 && fs.existsSync(outWav);
}

/**
 * Parses SRT/VTT into raw word objects { word, start, end } relative to segment start.
 */
export function parseSrtWordsRelative(srtContent, fallbackDuration, fallbackText, speaker) {
  const lines = srtContent.replace(/\r\n/g, '\n').split('\n');
  const words = [];
  const parseTs = (ts) => {
    const m = String(ts)
      .trim()
      .match(/(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})/);
    if (!m) return 0;
    return parseInt(m[1] || '0', 10) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10) + parseInt(m[4].padEnd(3, '0'), 10) / 1000;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    const tm = line.match(/([0-9:,.]+)\s*-->\s*([0-9:,.]+)/);
    if (tm) {
      const s = parseTs(tm[1]);
      const e = Math.max(s + 0.08, parseTs(tm[2]));
      i++;
      const textLines = [];
      while (i < lines.length && lines[i].trim() !== '') {
        textLines.push(lines[i].trim());
        i++;
      }
      const tokens = textLines
        .join(' ')
        .replace(/<[^>]+>/g, '')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      if (tokens.length === 1) {
        words.push({ word: tokens[0], start: s, end: e, speaker });
      } else if (tokens.length > 1) {
        const totalWeight = tokens.reduce((acc, w) => acc + Math.max(2, w.length), 0);
        let cur = s;
        for (const tok of tokens) {
          const d = (e - s) * (Math.max(2, tok.length) / totalWeight);
          words.push({ word: tok, start: cur, end: cur + d, speaker });
          cur += d;
        }
      }
    } else {
      i++;
    }
  }

  if (words.length === 0 && fallbackText) {
    const tokens = fallbackText.trim().split(/\s+/).filter(Boolean);
    const totalWeight = tokens.reduce((acc, w) => acc + Math.max(2, w.length), 0) || 1;
    let cur = 0.04;
    const usable = Math.max(0.2, fallbackDuration - 0.08);
    for (const tok of tokens) {
      const d = usable * (Math.max(2, tok.length) / totalWeight);
      words.push({ word: tok, start: cur, end: cur + d, speaker });
      cur += d;
    }
  }
  return words;
}

// ============================================================================
// TTS PROVIDERS
// ============================================================================

async function tryElevenLabs(text, outWav, presetCfg, opts, speaker) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return null;
  const voiceId = opts.voice || presetCfg.elevenVoiceId;
  const modelId = opts.model || 'eleven_multilingual_v2';
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps`;

  const res = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(30000),
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      text,
      model_id: modelId,
      voice_settings: {
        stability: 0.45,
        similarity_boost: 0.82,
        style: 0.35,
        use_speaker_boost: true
      }
    })
  });
  if (!res.ok) {
    console.warn(`[CME VO] ElevenLabs HTTP ${res.status}; falling back...`);
    return null;
  }
  const data = await res.json();
  if (!data.audio_base64) return null;

  const mp3Tmp = outWav.replace(/\.wav$/i, '.el.mp3');
  fs.writeFileSync(mp3Tmp, Buffer.from(data.audio_base64, 'base64'));
  const ok = convertToStandardWav(mp3Tmp, outWav);
  try {
    fs.unlinkSync(mp3Tmp);
  } catch {
    // ignore
  }
  if (!ok) return null;

  // Build exact word-level timestamps from ElevenLabs character alignment
  const words = [];
  const align = data.alignment;
  if (align && Array.isArray(align.characters)) {
    let curWord = '';
    let wStart = null;
    let wEnd = 0;
    for (let i = 0; i < align.characters.length; i++) {
      const ch = align.characters[i];
      const st = align.character_start_times_seconds[i];
      const en = align.character_end_times_seconds[i];
      if (/\s/.test(ch)) {
        if (curWord) {
          words.push({ word: curWord, start: wStart, end: wEnd, speaker });
          curWord = '';
          wStart = null;
        }
      } else {
        if (wStart === null) wStart = st;
        curWord += ch;
        wEnd = en;
      }
    }
    if (curWord) words.push({ word: curWord, start: wStart, end: wEnd, speaker });
  }
  return { engine: `ElevenLabs (${modelId} / ${voiceId})`, words };
}

async function tryGeminiTts(text, outWav, presetCfg, opts, speaker) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) return null;
  const modelId = opts.model || 'gemini-2.5-flash-preview-tts';
  const voiceName = opts.voice || presetCfg.geminiVoice;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const promptText = `${presetCfg.stylePrompt}\n\nRead the following script naturally:\n${text}`;
  const res = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(30000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    })
  });
  if (!res.ok) {
    console.warn(`[CME VO] Gemini TTS HTTP ${res.status}; falling back...`);
    return null;
  }
  const data = await res.json();
  const inlineData = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inlineData?.data) return null;

  const pcmTmp = outWav.replace(/\.wav$/i, '.gemini.pcm');
  fs.writeFileSync(pcmTmp, Buffer.from(inlineData.data, 'base64'));
  // Gemini TTS returns 24kHz 16-bit mono signed PCM (audio/L16;rate=24000)
  const ok = convertToStandardWav(pcmTmp, outWav, ['-f', 's16le', '-ar', '24000', '-ac', '1']);
  try {
    fs.unlinkSync(pcmTmp);
  } catch {
    // ignore
  }
  if (!ok) return null;

  const dur = getWavDurationSec(outWav);
  return {
    engine: `Gemini TTS (${modelId} / ${voiceName})`,
    words: parseSrtWordsRelative('', dur, text, speaker)
  };
}

async function tryOpenAiTts(text, outWav, presetCfg, opts, speaker) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const modelId = opts.model || 'gpt-4o-mini-tts';
  const voice = opts.voice || presetCfg.openaiVoice;

  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    signal: AbortSignal.timeout(30000),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: modelId,
      voice,
      input: text,
      instructions: presetCfg.stylePrompt,
      response_format: 'wav'
    })
  });
  if (!res.ok) {
    console.warn(`[CME VO] OpenAI TTS HTTP ${res.status}; falling back...`);
    return null;
  }
  const wavTmp = outWav.replace(/\.wav$/i, '.oai.wav');
  fs.writeFileSync(wavTmp, Buffer.from(await res.arrayBuffer()));
  const ok = convertToStandardWav(wavTmp, outWav);
  try {
    fs.unlinkSync(wavTmp);
  } catch {
    // ignore
  }
  if (!ok) return null;

  const dur = getWavDurationSec(outWav);
  return {
    engine: `OpenAI TTS (${modelId} / ${voice})`,
    words: parseSrtWordsRelative('', dur, text, speaker)
  };
}

function tryEdgeTts(text, outWav, presetCfg, opts, speaker) {
  const voice = opts.voice || presetCfg.edgeVoice;
  const rate = opts.rate || presetCfg.rate || '+0%';
  const pitch = opts.pitch || presetCfg.pitch || '+0Hz';
  const mp3Tmp = outWav.replace(/\.wav$/i, '.edge.mp3');
  const srtTmp = outWav.replace(/\.wav$/i, '.edge.srt');
  const wordsTmp = outWav.replace(/\.wav$/i, '.edge.words.json');
  const txtTmp = outWav.replace(/\.wav$/i, '.edge.txt');
  fs.writeFileSync(txtTmp, text, 'utf8');

  // 1. Prefer Python `edge_tts` with exact WordBoundary millisecond timestamps!
  const pyRunner = [
    'import asyncio, json, sys, edge_tts',
    'text = open(sys.argv[1], "r", encoding="utf-8").read().strip()',
    'voice, rate, pitch, mp3_out, json_out = sys.argv[2:7]',
    'async def run():',
    '    comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")',
    '    words = []',
    '    with open(mp3_out, "wb") as f:',
    '        async for chunk in comm.stream():',
    '            if chunk["type"] == "audio":',
    '                f.write(chunk["data"])',
    '            elif chunk["type"] == "WordBoundary":',
    '                st = chunk["offset"] / 10_000_000.0',
    '                dur = chunk["duration"] / 10_000_000.0',
    '                words.append({"word": chunk["text"], "start": round(st, 3), "end": round(st + max(0.06, dur), 3)})',
    '    with open(json_out, "w", encoding="utf-8") as jf:',
    '        json.dump(words, jf, ensure_ascii=False)',
    'asyncio.run(run())'
  ].join('\n');

  let exactWords = null;
  const pyRes = spawnSync('python', ['-c', pyRunner, txtTmp, voice, rate, pitch, mp3Tmp, wordsTmp], {
    encoding: 'utf8',
    stdio: 'pipe'
  });

  if (pyRes.status === 0 && fs.existsSync(mp3Tmp) && fs.statSync(mp3Tmp).size > 200) {
    if (fs.existsSync(wordsTmp)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(wordsTmp, 'utf8'));
        if (Array.isArray(parsed) && parsed.length > 0) {
          exactWords = parsed.map((w) => ({ ...w, speaker }));
        }
      } catch {
        exactWords = null;
      }
      try {
        fs.unlinkSync(wordsTmp);
      } catch {
        // ignore
      }
    }
  } else {
    // 2. Fallback to `edge-tts` CLI binary
    const args = [
      `--voice=${voice}`,
      `--rate=${rate}`,
      `--pitch=${pitch}`,
      `--file=${txtTmp}`,
      `--write-media=${mp3Tmp}`,
      `--write-subtitles=${srtTmp}`
    ];
    const cliRes = spawnSync('edge-tts', args, { encoding: 'utf8', stdio: 'pipe' });
    if (cliRes.status !== 0 || !fs.existsSync(mp3Tmp) || fs.statSync(mp3Tmp).size < 200) {
      try {
        fs.unlinkSync(txtTmp);
      } catch {
        // ignore
      }
      return null;
    }
  }

  try {
    fs.unlinkSync(txtTmp);
  } catch {
    // ignore
  }

  const ok = convertToStandardWav(mp3Tmp, outWav);
  let srtContent = '';
  if (fs.existsSync(srtTmp)) {
    srtContent = fs.readFileSync(srtTmp, 'utf8');
    try {
      fs.unlinkSync(srtTmp);
    } catch {
      // ignore
    }
  }
  try {
    fs.unlinkSync(mp3Tmp);
  } catch {
    // ignore
  }
  if (!ok) return null;

  const dur = getWavDurationSec(outWav);
  return {
    engine: `Edge Neural TTS (${voice}, rate=${rate}, pitch=${pitch}${exactWords ? ', exact-word-sync' : ''})`,
    words: exactWords || parseSrtWordsRelative(srtContent, dur, text, speaker)
  };
}

function tryGtts(text, outWav, presetCfg, speaker) {
  const mp3Tmp = outWav.replace(/\.wav$/i, '.gtts.mp3');
  const txtTmp = outWav.replace(/\.wav$/i, '.gtts.txt');
  fs.writeFileSync(txtTmp, text, 'utf8');
  const lang = presetCfg.edgeVoice?.startsWith('id-') ? 'id' : 'en';
  const pyCode = [
    'import sys',
    'from gtts import gTTS',
    'txt = open(sys.argv[1], "r", encoding="utf-8").read().strip()',
    'gTTS(text=txt, lang=sys.argv[2]).save(sys.argv[3])'
  ].join('\n');
  const res = spawnSync('python', ['-c', pyCode, txtTmp, lang, mp3Tmp], { stdio: 'pipe' });
  try {
    fs.unlinkSync(txtTmp);
  } catch {
    // ignore
  }
  if (res.status !== 0 || !fs.existsSync(mp3Tmp)) return null;
  const ok = convertToStandardWav(mp3Tmp, outWav);
  try {
    fs.unlinkSync(mp3Tmp);
  } catch {
    // ignore
  }
  if (!ok) return null;
  const dur = getWavDurationSec(outWav);
  return {
    engine: `Google gTTS (${lang})`,
    words: parseSrtWordsRelative('', dur, text, speaker)
  };
}

function tryPiperTts(text, outWav, opts, speaker) {
  if (!opts.piperModel || !fs.existsSync(opts.piperModel)) return null;
  const rawWav = outWav.replace(/\.wav$/i, '.piper.wav');
  const res = spawnSync('piper', ['--model', opts.piperModel, '--output_file', rawWav], {
    input: text,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  });
  if (res.status !== 0 || !fs.existsSync(rawWav)) return null;
  const ok = convertToStandardWav(rawWav, outWav);
  try {
    fs.unlinkSync(rawWav);
  } catch {
    // ignore
  }
  if (!ok) return null;
  const dur = getWavDurationSec(outWav);
  return {
    engine: `Piper Offline Neural (${path.basename(opts.piperModel)})`,
    words: parseSrtWordsRelative('', dur, text, speaker)
  };
}

function tryWindowsSapi(text, outWav, speaker) {
  if (os.platform() !== 'win32') return null;
  const rawWav = outWav.replace(/\.wav$/i, '.sapi.wav');
  const txtTmp = outWav.replace(/\.wav$/i, '.sapi.txt');
  fs.writeFileSync(txtTmp, text, 'utf8');
  const escapedTxt = txtTmp.replace(/'/g, "''");
  const escapedOut = rawWav.replace(/'/g, "''");
  const psScript = [
    'Add-Type -AssemblyName System.Speech;',
    '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer;',
    `$t = Get-Content -LiteralPath '${escapedTxt}' -Raw -Encoding UTF8;`,
    `$s.SetOutputToWaveFile('${escapedOut}');`,
    '$s.Speak($t);',
    '$s.Dispose();'
  ].join(' ');
  const res = spawnSync('powershell', ['-NoProfile', '-Command', psScript], { stdio: 'pipe' });
  try {
    fs.unlinkSync(txtTmp);
  } catch {
    // ignore
  }
  if (res.status !== 0 || !fs.existsSync(rawWav)) return null;
  const ok = convertToStandardWav(rawWav, outWav);
  try {
    fs.unlinkSync(rawWav);
  } catch {
    // ignore
  }
  if (!ok) return null;
  const dur = getWavDurationSec(outWav);
  return {
    engine: 'Windows SAPI (fallback — install edge-tts or set ELEVENLABS_API_KEY/GEMINI_API_KEY for natural voices)',
    words: parseSrtWordsRelative('', dur, text, speaker)
  };
}

function tryMacSay(text, outWav, speaker) {
  if (os.platform() !== 'darwin') return null;
  const aiffTmp = outWav.replace(/\.wav$/i, '.say.aiff');
  const res = spawnSync('say', ['-o', aiffTmp, text], { stdio: 'pipe' });
  if (res.status !== 0 || !fs.existsSync(aiffTmp)) return null;
  const ok = convertToStandardWav(aiffTmp, outWav);
  try {
    fs.unlinkSync(aiffTmp);
  } catch {
    // ignore
  }
  if (!ok) return null;
  const dur = getWavDurationSec(outWav);
  return {
    engine: 'macOS say (fallback)',
    words: parseSrtWordsRelative('', dur, text, speaker)
  };
}

async function synthesizeSegment(action, outWav, opts) {
  const presetCfg = VOICE_PRESETS[action.preset] || VOICE_PRESETS['doc-warm'];
  const p = opts.provider;

  const tryOrder =
    p === 'auto'
      ? ['elevenlabs', 'gemini', 'openai', 'edge', 'gtts', 'piper', 'sapi', 'say']
      : [p];

  for (const name of tryOrder) {
    let result = null;
    try {
      if (name === 'elevenlabs') result = await tryElevenLabs(action.text, outWav, presetCfg, opts, action.speaker);
      else if (name === 'gemini') result = await tryGeminiTts(action.text, outWav, presetCfg, opts, action.speaker);
      else if (name === 'openai') result = await tryOpenAiTts(action.text, outWav, presetCfg, opts, action.speaker);
      else if (name === 'edge') result = tryEdgeTts(action.text, outWav, presetCfg, opts, action.speaker);
      else if (name === 'gtts') result = tryGtts(action.text, outWav, presetCfg, action.speaker);
      else if (name === 'piper') result = tryPiperTts(action.text, outWav, opts, action.speaker);
      else if (name === 'sapi') result = tryWindowsSapi(action.text, outWav, action.speaker);
      else if (name === 'say') result = tryMacSay(action.text, outWav, action.speaker);
    } catch (err) {
      console.warn(`[CME VO] Provider "${name}" threw error: ${err?.message || err}`);
      result = null;
    }
    if (result) return result;
  }
  return null;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const rawText = fs.existsSync(opts.input)
    ? fs.readFileSync(opts.input, 'utf8').trim()
    : String(opts.input || '').trim();

  if (!rawText) {
    console.error(`[CME v${CME_VERSION} VO] Empty script text.`);
    process.exit(1);
  }

  const outWav = path.resolve(opts.out);
  const outWhisper = path.resolve(opts.whisper);
  fs.mkdirSync(path.dirname(outWav), { recursive: true });
  fs.mkdirSync(path.dirname(outWhisper), { recursive: true });

  const actions = parseScriptBlocks(rawText, opts.preset);
  if (actions.length === 0) {
    console.error(`[CME v${CME_VERSION} VO] No speakable content found.`);
    process.exit(1);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cme-vo-'));
  const segmentWavs = [];
  const allWords = [];
  const enginesUsed = new Set();
  let timeCursor = 0;

  try {
    for (let i = 0; i < actions.length; i++) {
      const act = actions[i];
      const segWav = path.join(tmpDir, `seg-${String(i).padStart(3, '0')}.wav`);

      if (act.type === 'pause') {
        writeSilenceWav(segWav, act.durationSec);
        segmentWavs.push(segWav);
        timeCursor += act.durationSec;
        continue;
      }

      const res = await synthesizeSegment(act, segWav, opts);
      if (!res) {
        console.error(
          `[CME v${CME_VERSION} VO] Failed to synthesize segment ${i + 1} with provider "${opts.provider}". Install edge-tts (\`pip install edge-tts\`) or configure ELEVENLABS_API_KEY / GEMINI_API_KEY / OPENAI_API_KEY.`
        );
        process.exit(1);
      }
      enginesUsed.add(res.engine);
      const segDur = getWavDurationSec(segWav);
      for (const w of res.words) {
        allWords.push({
          word: w.word,
          start: Number((timeCursor + w.start).toFixed(3)),
          end: Number((timeCursor + w.end).toFixed(3)),
          speaker: w.speaker || act.speaker
        });
      }
      segmentWavs.push(segWav);
      timeCursor += segDur;
    }

    const rawJoinedWav = path.join(tmpDir, 'joined-raw.wav');
    if (!concatWavs(segmentWavs, rawJoinedWav)) {
      console.error(`[CME v${CME_VERSION} VO] Failed to concatenate audio segments.`);
      process.exit(1);
    }

    const mastered = applyBroadcastMastering(rawJoinedWav, outWav, opts.master);
    const finalDur = getWavDurationSec(outWav);

    // Compile 10-viseme syllable timeline via sync-whisper.mjs using our exact segment-aligned JSON
    const tmpJson = path.join(tmpDir, 'aligned-words.json');
    fs.writeFileSync(tmpJson, JSON.stringify({ words: allWords }, null, 2), 'utf8');
    spawnSync(process.execPath, [path.join(__dirname, 'sync-whisper.mjs'), tmpJson, `--out=${outWhisper}`], {
      stdio: 'inherit'
    });

    console.log(`[CME v${CME_VERSION} VO] Engine(s)    : ${[...enginesUsed].join(' + ')}`);
    console.log(`[CME v${CME_VERSION} VO] Mastering    : ${opts.master}${mastered && opts.master !== 'raw' ? ' (Broadcast EQ + Compressor + -16 LUFS)' : ''}`);
    console.log(`[CME v${CME_VERSION} VO] Output WAV   : ${outWav} (${finalDur.toFixed(2)}s, ${allWords.length} words)`);
    console.log(`[CME v${CME_VERSION} VO] Viseme Sync  : ${outWhisper}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`[CME v${CME_VERSION} VO] Fatal error:`, err);
    process.exit(1);
  });
}
