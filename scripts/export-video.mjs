#!/usr/bin/env node
/**
 * Cinematic Motion Engine v4.0 — Multi-Worker 60fps Broadcast Video Exporter & Hardware GPU FFmpeg Pipeline
 * Author: Roedy Rustam
 *
 * Features:
 *   - Frame-accurate `await window.OPENER.seekFrame(t)` synchronization (supports <video> plates, Three.js & WebGPU)
 *   - Zero-Disk FFmpeg `image2pipe` streaming mode (`--pipe`) or parallel multi-worker chunk capture
 *   - Hardware GPU acceleration auto-detection:
 *       NVIDIA NVENC (`h264_nvenc` / `hevc_nvenc`), Apple Silicon (`h264_videotoolbox`),
 *       Intel QuickSync (`h264_qsv`), AMD AMF (`h264_amf`), with visually lossless `libx264` CPU fallback
 *   - Resolution Supersampling (`--scale=1080p|1440p|4k` via crisp deviceScaleFactor)
 *   - Multi-Aspect Ratio (`--ratio=16x9|9x16|1x1|4x5`) & Runtime Theme Override (`--theme=...`)
 *   - Multi-Codec Broadcast Output (`--codec=h264|hevc|prores|webm-alpha|gif`)
 *
 * Usage:
 *   node scripts/export-video.mjs <index.html> <output.mp4|mov|webm|gif> [--fps=60] [--workers=4] [--audio=audio.wav] [--ratio=16x9|9x16|1x1|4x5] [--scale=1080p|1440p|4k] [--codec=h264|hevc|prores|webm-alpha|gif] [--gpu=auto|nvenc|videotoolbox|qsv|amf|cpu] [--pipe]
 */
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

function findLocalChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe'),
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  return candidates.find((p) => fsSync.existsSync(p)) || null;
}

async function launchBrowser() {
  const args = [
    '--allow-file-access-from-files',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--disable-dev-shm-usage',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding'
  ];
  try {
    const puppeteer = await import('puppeteer');
    return await puppeteer.default.launch({ headless: 'new', protocolTimeout: 180000, args });
  } catch {
    const puppeteerCore = await import('puppeteer-core');
    const executablePath = findLocalChrome();
    if (!executablePath) {
      throw new Error('No local Chrome/Edge/Playwright Chromium found. Set CHROME_PATH or run: npm i -D puppeteer');
    }
    return await puppeteerCore.default.launch({ executablePath, headless: 'new', protocolTimeout: 180000, args });
  }
}

export function detectGpuEncoder(requestedGpu = 'auto', codec = 'h264') {
  if (requestedGpu === 'cpu') return 'cpu';
  try {
    const encoders = execSync('ffmpeg -encoders', { stdio: ['pipe', 'pipe', 'ignore'], encoding: 'utf8' });
    const prefix = codec === 'hevc' ? 'hevc' : 'h264';
    const check = (mode, encName) => (requestedGpu === mode || requestedGpu === 'auto') && encoders.includes(encName);

    if (check('nvenc', `${prefix}_nvenc`)) return 'nvenc';
    if (check('videotoolbox', `${prefix}_videotoolbox`)) return 'videotoolbox';
    if (check('qsv', `${prefix}_qsv`)) return 'qsv';
    if (check('amf', `${prefix}_amf`)) return 'amf';
  } catch {
    // FFmpeg not available or query failed
  }
  return 'cpu';
}

function buildCodecArgs(codec, outputFile, gpuMode = 'cpu') {
  if (codec === 'prores') {
    return ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', outputFile];
  }
  if (codec === 'webm-alpha') {
    return ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '18', outputFile];
  }
  if (codec === 'gif') {
    return [
      '-vf',
      'fps=24,scale=960:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=256[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5',
      outputFile
    ];
  }

  const isHevc = codec === 'hevc';
  const prefix = isHevc ? 'hevc' : 'h264';

  if (gpuMode === 'nvenc') {
    console.log(`[CME v4.0] Hardware GPU Encoder: NVIDIA NVENC (${prefix}_nvenc)`);
    return ['-c:v', `${prefix}_nvenc`, '-preset', 'p6', '-tune', 'hq', '-cq', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outputFile];
  }
  if (gpuMode === 'videotoolbox') {
    console.log(`[CME v4.0] Hardware GPU Encoder: Apple VideoToolbox (${prefix}_videotoolbox)`);
    return ['-c:v', `${prefix}_videotoolbox`, '-q:v', '74', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outputFile];
  }
  if (gpuMode === 'qsv') {
    console.log(`[CME v4.0] Hardware GPU Encoder: Intel QuickSync (${prefix}_qsv)`);
    return ['-c:v', `${prefix}_qsv`, '-global_quality', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outputFile];
  }
  if (gpuMode === 'amf') {
    console.log(`[CME v4.0] Hardware GPU Encoder: AMD AMF (${prefix}_amf)`);
    return ['-c:v', `${prefix}_amf`, '-quality', 'quality', '-rc', 'cqp', '-qp_i', '16', '-qp_p', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outputFile];
  }

  return [
    '-c:v',
    isHevc ? 'libx265' : 'libx264',
    '-crf',
    isHevc ? '16' : '12',
    '-preset',
    'slow',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    outputFile
  ];
}

function runFfmpeg(ffmpegArgs) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', ffmpegArgs, { stdio: 'inherit' });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}`));
    });
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h') || args.length < 2) {
    console.log(
      'Usage: node scripts/export-video.mjs <index.html> <output.mp4|mov|webm|gif> [--fps=60] [--workers=4] [--audio=audio.wav] [--ratio=16x9|9x16|1x1|4x5] [--scale=1080p|1440p|4k] [--theme=swiss-grid] [--codec=h264|hevc|prores|webm-alpha|gif] [--gpu=auto|nvenc|videotoolbox|qsv|amf|cpu] [--pipe]'
    );
    process.exit(args.includes('--help') || args.includes('-h') ? 0 : 1);
  }

  const htmlPath = path.resolve(args[0]);
  const outputVideo = path.resolve(args[1]);
  const getOpt = (prefix, fallback = null) => {
    const found = args.find((a) => a.startsWith(prefix));
    return found ? found.slice(prefix.length) : fallback;
  };

  const extOut = path.extname(outputVideo).toLowerCase();
  const inferredCodec = extOut === '.mov' ? 'prores' : extOut === '.webm' ? 'webm-alpha' : extOut === '.gif' ? 'gif' : 'h264';

  const fps = parseInt(getOpt('--fps=', '60'), 10) || 60;
  const workers = Math.max(1, parseInt(getOpt('--workers=', String(Math.min(4, os.cpus().length))), 10));
  const audioRaw = getOpt('--audio=');
  const audioFile = audioRaw ? path.resolve(audioRaw) : null;
  const ratio = getOpt('--ratio=', '16x9');
  const theme = getOpt('--theme=') || getOpt('--style=');
  const scalePreset = getOpt('--scale=', '1080p').toLowerCase();
  const codec = getOpt('--codec=', inferredCodec).toLowerCase();
  const requestedGpu = getOpt('--gpu=', 'auto').toLowerCase();
  const usePipe = args.includes('--pipe');
  const shutterAngle = Math.max(0, Math.min(360, parseFloat(getOpt('--shutter=', '0')) || 0));
  const subframes = shutterAngle > 0 ? Math.max(2, Math.min(6, parseInt(getOpt('--subframes=', '3'), 10) || 3)) : 1;
  const shutterFrac = shutterAngle / 360;

  const dpr = scalePreset === '4k' ? 2 : scalePreset === '1440p' ? 1.3333 : 1;
  const gpuMode = detectGpuEncoder(requestedGpu, codec);
  const needsAlpha = codec === 'prores' || codec === 'webm-alpha';

  const ratioDims = {
    '16x9': { W: 1920, H: 1080 },
    '9x16': { W: 1080, H: 1920 },
    '1x1': { W: 1080, H: 1080 },
    '4x5': { W: 1080, H: 1350 }
  }[ratio] || { W: 1920, H: 1080 };

  const fileUrl = `${pathToFileURL(htmlPath).href}?clean=1&ratio=${encodeURIComponent(ratio)}${
    theme ? `&theme=${encodeURIComponent(theme)}` : ''
  }`;

  const probeBrowser = await launchBrowser();
  let meta;
  try {
    const probePage = await probeBrowser.newPage();
    await probePage.setViewport({ width: ratioDims.W, height: ratioDims.H, deviceScaleFactor: dpr });
    await probePage.goto(fileUrl, { waitUntil: 'networkidle0' });
    await probePage.waitForFunction(() => window.OPENER && window.OPENER.ready === true, { timeout: 15000 });
    meta = await probePage.evaluate(() => ({
      W: window.OPENER.W || 1920,
      H: window.OPENER.H || 1080,
      DURATION: window.OPENER.DURATION || 8
    }));
  } finally {
    await probeBrowser.close();
  }

  const totalFrames = Math.ceil(meta.DURATION * fps);
  const captureFrames = totalFrames * subframes;
  const outW = Math.round(meta.W * dpr);
  const outH = Math.round(meta.H * dpr);
  const tmixFilter =
    subframes > 1
      ? `tmix=frames=${subframes}:weights="${Array.from({ length: subframes }, (_, i) => (i === Math.floor(subframes / 2) ? 2 : 1)).join(' ')}",select='not(mod(n\\,${subframes}))',setpts=N/(${fps}*TB)`
      : null;

  console.log(
    `[CME v5.0 EXPORT] Rendering ${totalFrames} frames${subframes > 1 ? ` (${captureFrames} subframes @ ${shutterAngle}° shutter motion blur)` : ''} (${outW}x${outH} @ ${fps}fps, ratio=${ratio}, codec=${codec}, gpu=${gpuMode}) ${
      usePipe ? 'via Zero-Disk FFmpeg stdin pipe' : `across ${workers} browser workers`
    }...`
  );

  await fs.mkdir(path.dirname(outputVideo), { recursive: true });

  const sampleTimeForCaptureIndex = (idx) => {
    if (subframes <= 1) return idx / fps;
    const baseFrame = Math.floor(idx / subframes);
    const sub = idx % subframes;
    const offset = ((sub / (subframes - 1)) - 0.5) * shutterFrac;
    return Math.max(0, Math.min(meta.DURATION, (baseFrame + offset) / fps));
  };

  if (usePipe) {
    const imgCodec = needsAlpha ? 'png' : 'mjpeg';
    const ffmpegArgs = ['-y', '-f', 'image2pipe', '-vcodec', imgCodec, '-framerate', String(fps * subframes), '-i', '-'];
    if (audioFile && codec !== 'gif') {
      ffmpegArgs.push('-i', audioFile, '-c:a', codec === 'prores' ? 'pcm_s16le' : 'aac', '-b:a', '192k', '-shortest');
    }
    if (tmixFilter && codec !== 'gif') {
      ffmpegArgs.push('-vf', tmixFilter, '-r', String(fps));
    }
    ffmpegArgs.push(...buildCodecArgs(codec, outputVideo, gpuMode));

    const ffmpegProc = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
    const browser = await launchBrowser();
    try {
      const page = await browser.newPage();
      await page.setViewport({ width: meta.W, height: meta.H, deviceScaleFactor: dpr });
      await page.goto(fileUrl, { waitUntil: 'networkidle0' });
      await page.waitForFunction(() => window.OPENER && window.OPENER.ready === true, { timeout: 20000 });
      await page.evaluate(() => (window.OPENER.clipsReady ? window.OPENER.clipsReady() : Promise.resolve(true)));

      for (let f = 0; f < captureFrames; f++) {
        const t = sampleTimeForCaptureIndex(f);
        await page.evaluate(async (timeSec) => {
          if (typeof window.OPENER.seekFrame === 'function') await window.OPENER.seekFrame(timeSec);
          else window.OPENER.seek(timeSec);
        }, t);

        const buf = await page.screenshot(
          needsAlpha ? { type: 'png', omitBackground: true } : { type: 'jpeg', quality: 98, optimizeForSpeed: true }
        );
        if (!ffmpegProc.stdin.write(buf)) {
          await new Promise((r) => ffmpegProc.stdin.once('drain', r));
        }
      }
      ffmpegProc.stdin.end();
      await new Promise((resolve, reject) => {
        ffmpegProc.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg exited ${code}`))));
      });
      console.log(`[CME v5.0 DONE] Saved broadcast video -> ${outputVideo}`);
    } finally {
      await browser.close();
    }
    return;
  }

  const tmpFramesDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cme-v5-frames-'));
  const ext = needsAlpha ? 'png' : 'jpg';
  const chunkSize = Math.ceil(captureFrames / workers);
  const workerPromises = [];

  try {
    for (let w = 0; w < workers; w++) {
      const startFrame = w * chunkSize;
      const endFrame = Math.min(captureFrames, startFrame + chunkSize);
      if (startFrame >= endFrame) continue;

      workerPromises.push(
        (async () => {
          const browser = await launchBrowser();
          try {
            const page = await browser.newPage();
            await page.setViewport({ width: meta.W, height: meta.H, deviceScaleFactor: dpr });
            await page.goto(fileUrl, { waitUntil: 'networkidle0' });
            await page.waitForFunction(() => window.OPENER && window.OPENER.ready === true, { timeout: 20000 });
            await page.evaluate(() => (window.OPENER.clipsReady ? window.OPENER.clipsReady() : Promise.resolve(true)));

            for (let f = startFrame; f < endFrame; f++) {
              const t = sampleTimeForCaptureIndex(f);
              await page.evaluate(async (timeSec) => {
                if (typeof window.OPENER.seekFrame === 'function') await window.OPENER.seekFrame(timeSec);
                else window.OPENER.seek(timeSec);
              }, t);
              const framePath = path.join(tmpFramesDir, `frame_${String(f).padStart(6, '0')}.${ext}`);
              await page.screenshot(
                needsAlpha
                  ? { path: framePath, type: 'png', omitBackground: true }
                  : { path: framePath, type: 'jpeg', quality: 98, optimizeForSpeed: true }
              );
            }
          } finally {
            await browser.close();
          }
        })()
      );
    }

    await Promise.all(workerPromises);
    console.log(`[CME v5.0 EXPORT] Frame capture complete. Encoding ${codec.toUpperCase()} (${gpuMode})...`);

    const ffmpegArgs = ['-y', '-framerate', String(fps * subframes), '-i', path.join(tmpFramesDir, `frame_%06d.${ext}`)];
    if (audioFile && codec !== 'gif') {
      ffmpegArgs.push('-i', audioFile, '-c:a', codec === 'prores' ? 'pcm_s16le' : 'aac', '-b:a', '192k', '-shortest');
    }
    if (tmixFilter && codec !== 'gif') {
      ffmpegArgs.push('-vf', tmixFilter, '-r', String(fps));
    }
    ffmpegArgs.push(...buildCodecArgs(codec, outputVideo, gpuMode));

    await runFfmpeg(ffmpegArgs);
    console.log(`[CME v5.0 DONE] Saved broadcast video -> ${outputVideo}`);
  } finally {
    await fs.rm(tmpFramesDir, { recursive: true, force: true });
  }
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('export-video.mjs')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
