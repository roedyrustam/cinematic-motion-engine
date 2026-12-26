#!/usr/bin/env node
/**
 * Cinematic Motion Engine v8.0 — Native Zero-Dependency Stdio MCP Server (`cme mcp`)
 * Author: Roedy Rustam
 *
 * Exposes the full CME Studio pipeline as type-safe Model Context Protocol (MCP) tools
 * over stdin/stdout JSON-RPC 2.0 (supports both newline-delimited JSON and Content-Length LSP framing).
 *
 * Tools:
 *   cme_doctor, cme_list_styles, cme_list_presets, cme_init, cme_compile,
 *   cme_vo_generate, cme_audit, cme_snap, cme_export, cme_batch, cme_export_ae
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { ASSETS_DIR, CME_VERSION, ROOT_DIR, SCRIPTS_DIR } from './lib/meta.mjs';
import { findLocalChrome } from './lib/browser.mjs';
import { auditSourceFile } from './audit-anti-ppt.mjs';
import { VOICE_PRESETS } from './generate-vo.mjs';

let cachedThemes = null;

function loadThemesFromCore() {
  if (cachedThemes) return cachedThemes;
  try {
    const coreCode = fs.readFileSync(path.join(ASSETS_DIR, 'cme-core.js'), 'utf8');
    const sandbox = { globalThis: {} };
    sandbox.globalThis = sandbox;
    vm.runInNewContext(coreCode, sandbox);
    cachedThemes = sandbox.CME?.THEMES || {};
    return cachedThemes;
  } catch {
    return {};
  }
}

function runScriptAsync(scriptName, args = [], { onOutput = null } = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(SCRIPTS_DIR, scriptName), ...args], {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const maxBytes = 16 * 1024 * 1024;
    let stdout = '';
    let stderr = '';
    const emitLines = (chunk) => {
      if (!onOutput) return;
      const lines = chunk
        .toString('utf8')
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const line of lines) onOutput(line);
    };
    child.stdout.on('data', (chunk) => {
      if (stdout.length < maxBytes) stdout += chunk.toString('utf8');
      emitLines(chunk);
    });
    child.stderr.on('data', (chunk) => {
      if (stderr.length < maxBytes) stderr += chunk.toString('utf8');
      emitLines(chunk);
    });
    child.on('error', (err) => {
      resolve({ exitCode: 1, stdout: stdout.trim(), stderr: (stderr || err.message).trim() });
    });
    child.on('close', (code) => {
      resolve({ exitCode: code ?? 1, stdout: stdout.trim(), stderr: stderr.trim() });
    });
  });
}

async function buildDoctorReport() {
  const browserPath = findLocalChrome();
  const ff = spawnSync('ffmpeg', ['-encoders'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const encoders =
    ff.status === 0 && ff.stdout
      ? ['h264_nvenc', 'hevc_nvenc', 'h264_videotoolbox', 'h264_qsv', 'h264_amf', 'prores_ks', 'libvpx-vp9'].filter(
          (e) => ff.stdout.includes(e)
        )
      : [];
  const syncRes = await runScriptAsync('sync-plugin.mjs', ['--check']);
  return {
    version: CME_VERSION,
    node: process.version,
    platform: `${os.platform()} ${os.arch()}`,
    cpuThreads: os.cpus().length,
    browserPath,
    ffmpegAvailable: ff.status === 0,
    gpuEncoders: encoders,
    skillParityOk: syncRes.exitCode === 0
  };
}

const TOOLS = [
  {
    name: 'cme_doctor',
    description: 'Check Node, Chromium, FFmpeg GPU encoders, TTS providers, and SHA-256 parity.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'cme_list_styles',
    description: 'List all 16 curated broadcast material style directions with colors, fonts, and motion tokens.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'cme_list_presets',
    description: 'List all 7 Natural Voice Studio TTS presets and voice mappings.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'cme_init',
    description: 'Scaffold a complete CME broadcast video project directory.',
    inputSchema: {
      type: 'object',
      required: ['targetDir'],
      properties: {
        targetDir: { type: 'string' },
        mode: { type: 'string', enum: ['opener', 'shorts', 'explainer', 'panggung', 'kolase', 'katalog', 'sketsa'] },
        style: { type: 'string' },
        ratio: { type: 'string', enum: ['16x9', '9x16', '1x1', '4x5'] },
        title: { type: 'string' },
        duration: { type: 'number' },
        mood: { type: 'string' },
        foley: { type: 'boolean' },
        whisper: { type: 'boolean' },
        vo: { type: 'string' },
        voPreset: { type: 'string' },
        bgm: { type: 'string' }
      }
    }
  },
  {
    name: 'cme_compile',
    description: 'Validate and compile a declarative storyboard.json into a deterministic 8-Law-compliant HTML production.',
    inputSchema: {
      type: 'object',
      required: ['storyboardPath'],
      properties: {
        storyboardPath: { type: 'string' },
        outHtml: { type: 'string' },
        validateOnly: { type: 'boolean' },
        audit: { type: 'boolean' }
      }
    }
  },
  {
    name: 'cme_vo_generate',
    description: 'Synthesize mastered (-16 LUFS) multi-provider voiceover WAV + 10-viseme whisper-words.js.',
    inputSchema: {
      type: 'object',
      required: ['script'],
      properties: {
        script: { type: 'string' },
        outWav: { type: 'string' },
        outWhisper: { type: 'string' },
        preset: { type: 'string' },
        provider: { type: 'string' },
        master: { type: 'string', enum: ['broadcast', 'podcast', 'raw'] }
      }
    }
  },
  {
    name: 'cme_audit',
    description: 'Run the 8-Law Mechanical Anti-PPT static & structural auditor on an HTML file.',
    inputSchema: {
      type: 'object',
      required: ['htmlPath'],
      properties: { htmlPath: { type: 'string' } }
    }
  },
  {
    name: 'cme_snap',
    description: 'Capture headless keyframe contact sheet, WCAG contrast, font floor, overlap & blur telemetry.',
    inputSchema: {
      type: 'object',
      required: ['htmlPath'],
      properties: {
        htmlPath: { type: 'string' },
        outDir: { type: 'string' },
        ratio: { type: 'string' },
        theme: { type: 'string' },
        strict: { type: 'boolean' }
      }
    }
  },
  {
    name: 'cme_export',
    description: 'Render 60fps/4K broadcast video (MP4/ProRes/WebM/GIF) with optional GPU & 180-deg shutter motion blur.',
    inputSchema: {
      type: 'object',
      required: ['htmlPath', 'outVideo'],
      properties: {
        htmlPath: { type: 'string' },
        outVideo: { type: 'string' },
        fps: { type: 'integer' },
        ratio: { type: 'string' },
        scale: { type: 'string', enum: ['1080p', '1440p', '4k'] },
        codec: { type: 'string', enum: ['h264', 'hevc', 'prores', 'webm-alpha', 'gif'] },
        gpu: { type: 'string' },
        shutter: { type: 'number' },
        audio: { type: 'string' }
      }
    }
  },
  {
    name: 'cme_batch',
    description: 'Batch-export a single composition across multiple aspect ratios (16x9, 9x16, 1x1, 4x5).',
    inputSchema: {
      type: 'object',
      required: ['htmlPath', 'outDir'],
      properties: {
        htmlPath: { type: 'string' },
        outDir: { type: 'string' },
        ratios: { type: 'string' },
        fps: { type: 'integer' },
        audio: { type: 'string' }
      }
    }
  },
  {
    name: 'cme_export_ae',
    description: 'Export a declarative storyboard.json to an Adobe After Effects ExtendScript (.jsx) file.',
    inputSchema: {
      type: 'object',
      required: ['storyboardPath'],
      properties: {
        storyboardPath: { type: 'string' },
        outJsx: { type: 'string' }
      }
    }
  }
];

async function handleToolCall(name, args = {}, { progressToken = null } = {}) {
  let stepCounter = 0;
  const runOpts =
    progressToken !== null && progressToken !== undefined
      ? {
          onOutput: (line) => {
            stepCounter++;
            sendMessage({
              jsonrpc: '2.0',
              method: 'notifications/progress',
              params: {
                progressToken,
                progress: stepCounter,
                message: line.slice(0, 240)
              }
            });
          }
        }
      : {};

  switch (name) {
    case 'cme_doctor':
      return { content: [{ type: 'text', text: JSON.stringify(await buildDoctorReport(), null, 2) }] };

    case 'cme_list_styles':
      return { content: [{ type: 'text', text: JSON.stringify(loadThemesFromCore(), null, 2) }] };

    case 'cme_list_presets':
      return { content: [{ type: 'text', text: JSON.stringify(VOICE_PRESETS, null, 2) }] };

    case 'cme_init': {
      const cliArgs = [args.targetDir];
      if (args.mode) cliArgs.push(`--mode=${args.mode}`);
      if (args.style) cliArgs.push(`--style=${args.style}`);
      if (args.ratio) cliArgs.push(`--ratio=${args.ratio}`);
      if (args.title) cliArgs.push(`--title=${args.title}`);
      if (args.duration) cliArgs.push(`--duration=${args.duration}`);
      if (args.mood) cliArgs.push(`--mood=${args.mood}`);
      if (args.foley) cliArgs.push('--foley');
      if (args.whisper) cliArgs.push('--whisper');
      if (args.vo) cliArgs.push(`--vo=${args.vo}`);
      if (args.voPreset) cliArgs.push(`--vo-preset=${args.voPreset}`);
      if (args.bgm) cliArgs.push(`--bgm=${args.bgm}`);
      const r = await runScriptAsync('scaffold-video.mjs', cliArgs, runOpts);
      return { isError: r.exitCode !== 0, content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
    }

    case 'cme_compile': {
      const cliArgs = [args.storyboardPath];
      if (args.outHtml) cliArgs.push(`--out=${args.outHtml}`);
      if (args.validateOnly) cliArgs.push('--validate');
      if (args.audit !== false && !args.validateOnly) cliArgs.push('--audit');
      const r = await runScriptAsync('compile-storyboard.mjs', cliArgs, runOpts);
      return { isError: r.exitCode !== 0, content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
    }

    case 'cme_vo_generate': {
      const cliArgs = [args.script];
      if (args.outWav) cliArgs.push(`--out=${args.outWav}`);
      if (args.outWhisper) cliArgs.push(`--whisper=${args.outWhisper}`);
      if (args.preset) cliArgs.push(`--preset=${args.preset}`);
      if (args.provider) cliArgs.push(`--provider=${args.provider}`);
      if (args.master) cliArgs.push(`--master=${args.master}`);
      const r = await runScriptAsync('generate-vo.mjs', cliArgs, runOpts);
      return { isError: r.exitCode !== 0, content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
    }

    case 'cme_audit': {
      const res = auditSourceFile(path.resolve(args.htmlPath));
      return { isError: res.violations.length > 0, content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
    }

    case 'cme_snap': {
      const outDir = path.resolve(args.outDir || path.join(path.dirname(args.htmlPath), 'snaps'));
      const cliArgs = [args.htmlPath, outDir];
      if (args.ratio) cliArgs.push(`--ratio=${args.ratio}`);
      if (args.theme) cliArgs.push(`--theme=${args.theme}`);
      if (args.strict) cliArgs.push('--strict');
      const r = await runScriptAsync('snap-contact-sheet.mjs', cliArgs, runOpts);
      const reportPath = path.join(outDir, 'audit-report.json');
      const report = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, 'utf8')) : null;
      return {
        isError: r.exitCode !== 0,
        content: [{ type: 'text', text: JSON.stringify({ ...r, contactSheet: path.join(outDir, 'contact-sheet.png'), report }, null, 2) }]
      };
    }

    case 'cme_export': {
      const cliArgs = [args.htmlPath, args.outVideo];
      if (args.fps) cliArgs.push(`--fps=${args.fps}`);
      if (args.ratio) cliArgs.push(`--ratio=${args.ratio}`);
      if (args.scale) cliArgs.push(`--scale=${args.scale}`);
      if (args.codec) cliArgs.push(`--codec=${args.codec}`);
      if (args.gpu) cliArgs.push(`--gpu=${args.gpu}`);
      if (args.shutter !== undefined) cliArgs.push(`--shutter=${args.shutter}`);
      if (args.audio) cliArgs.push(`--audio=${args.audio}`);
      const r = await runScriptAsync('export-video.mjs', cliArgs, runOpts);
      return { isError: r.exitCode !== 0, content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
    }

    case 'cme_batch': {
      const cliArgs = [args.htmlPath, args.outDir];
      if (args.ratios) cliArgs.push(`--ratios=${args.ratios}`);
      if (args.fps) cliArgs.push(`--fps=${args.fps}`);
      if (args.audio) cliArgs.push(`--audio=${args.audio}`);
      const r = await runScriptAsync('batch-export.mjs', cliArgs, runOpts);
      return { isError: r.exitCode !== 0, content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
    }

    case 'cme_export_ae': {
      const cliArgs = [args.storyboardPath];
      if (args.outJsx) cliArgs.push(`--out=${args.outJsx}`);
      const r = await runScriptAsync('export-ae.mjs', cliArgs, runOpts);
      return { isError: r.exitCode !== 0, content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
    }

    default:
      return { isError: true, content: [{ type: 'text', text: `Unknown tool: ${name}` }] };
  }
}

let useContentLengthFraming = false;

function sendMessage(msg) {
  const payload = JSON.stringify(msg);
  if (useContentLengthFraming) {
    const byteLen = Buffer.byteLength(payload, 'utf8');
    process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${payload}`);
  } else {
    process.stdout.write(`${payload}\n`);
  }
}

async function dispatchJsonRpc(req) {
  if (!req || typeof req !== 'object') return;
  const { id, method, params } = req;

  // Notifications have no id
  if (id === undefined || id === null) {
    return;
  }

  try {
    if (method === 'initialize') {
      sendMessage({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'cinematic-motion-engine', version: CME_VERSION }
        }
      });
    } else if (method === 'ping') {
      sendMessage({ jsonrpc: '2.0', id, result: {} });
    } else if (method === 'tools/list') {
      sendMessage({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const progressToken = params?._meta?.progressToken ?? null;
      const result = await handleToolCall(params?.name, params?.arguments || {}, { progressToken });
      sendMessage({ jsonrpc: '2.0', id, result });
    } else {
      sendMessage({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` }
      });
    }
  } catch (err) {
    sendMessage({
      jsonrpc: '2.0',
      id,
      error: { code: -32603, message: err?.message || String(err) }
    });
  }
}

function startMcpServer() {
  let buffer = Buffer.alloc(0);

  const enqueue = (msgText) => {
    Promise.resolve().then(async () => {
      try {
        const parsed = JSON.parse(msgText);
        await dispatchJsonRpc(parsed);
      } catch (err) {
        sendMessage({ jsonrpc: '2.0', id: null, error: { code: -32700, message: `Parse error: ${err.message}` } });
      }
    });
  };

  process.stdin.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);

    while (buffer.length > 0) {
      const str = buffer.toString('utf8');
      if (str.startsWith('Content-Length:')) {
        useContentLengthFraming = true;
        const headerEnd = buffer.indexOf('\r\n\r\n');
        if (headerEnd === -1) break;
        const header = buffer.slice(0, headerEnd).toString('utf8');
        const m = header.match(/Content-Length:\s*(\d+)/i);
        if (!m) {
          buffer = buffer.slice(headerEnd + 4);
          continue;
        }
        const len = parseInt(m[1], 10);
        const total = headerEnd + 4 + len;
        if (buffer.length < total) break;
        const body = buffer.slice(headerEnd + 4, total).toString('utf8');
        buffer = buffer.slice(total);
        enqueue(body);
      } else {
        const nlIdx = buffer.indexOf('\n');
        if (nlIdx === -1) break;
        const line = buffer.slice(0, nlIdx).toString('utf8').trim();
        buffer = buffer.slice(nlIdx + 1);
        if (line) enqueue(line);
      }
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  startMcpServer();
}
