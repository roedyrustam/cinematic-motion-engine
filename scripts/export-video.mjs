#!/usr/bin/env node
/**
 * Cinematic Motion Engine — Multi-Tab 60fps Broadcast Video Exporter & Hardware GPU FFmpeg Pipeline
 * Author: Roedy Rustam
 *
 * Features:
 *   - Frame-accurate `await window.OPENER.seekFrame(t)` synchronization (supports <video> plates, Three.js & WebGPU)
 *   - Single-Browser Multi-Tab parallel capture pool + Zero-Disk FFmpeg `image2pipe` streaming (`--pipe`)
 *   - Hardware GPU acceleration auto-detection + automatic runtime fallback to `libx264` CPU if driver init fails
 *   - 180-degree shutter-angle temporal motion blur (`--shutter=180 --subframes=3`) including GIF palettegen combination
 *   - Broadcast PNG capture by default (`--frame-format=png|jpeg`), partial beat ranges (`--from`, `--to`), & SRT burn-in (`--burn-srt`)
 *
 * Usage:
 *   node scripts/export-video.mjs <index.html> <output.mp4|mov|webm|gif> [--fps=60] [--workers=4] [--audio=audio.wav]
 *     [--ratio=16x9|9x16|1x1|4x5] [--scale=1080p|1440p|4k] [--theme=swiss-grid] [--codec=h264|hevc|prores|webm-alpha|gif]
 *     [--gpu=auto|nvenc|videotoolbox|qsv|amf|cpu] [--shutter=180 --subframes=3] [--frame-format=png|jpeg]
 *     [--from=0 --to=5] [--burn-srt=subs.srt] [--pipe]
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn, execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { launchBrowser } from './lib/browser.mjs';
import { CME_VERSION } from './lib/meta.mjs';

export function calculateSafeWorkers({
  requestedWorkers = null,
  scalePreset = '1080p',
  freeMemBytes = os.freemem(),
  cpuCount = os.cpus().length
} = {}) {
  const cpuCap = Math.max(1, cpuCount);
  if (requestedWorkers !== null && Number.isFinite(requestedWorkers) && requestedWorkers > 0) {
    return Math.max(1, Math.min(Math.floor(requestedWorkers), cpuCap * 2));
  }
  const perTabMb = scalePreset === '4k' ? 1200 : scalePreset === '1440p' ? 750 : 450;
  const freeMb = Math.max(512, Math.floor(freeMemBytes / (1024 * 1024)));
  const memCap = Math.max(1, Math.floor((freeMb * 0.65) / perTabMb));
  const presetCap = scalePreset === '4k' ? 2 : scalePreset === '1440p' ? 3 : 4;
  return Math.max(1, Math.min(cpuCap, memCap, presetCap));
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

function escapeSrtFilterPath(srtPath) {
  return srtPath.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function buildVideoFilterChain({ tmixFilter, fps, codec, burnSrt }) {
  const filters = [];
  if (tmixFilter) filters.push(tmixFilter);
  if (burnSrt && codec !== 'gif') {
    filters.push(`subtitles='${escapeSrtFilterPath(burnSrt)}'`);
  } else if (burnSrt && codec === 'gif') {
    console.warn(`[CME v${CME_VERSION} EXPORT] Ignoring --burn-srt for GIF output (not supported with palettegen filtergraph).`);
  }
  if (codec === 'gif') {
    filters.push(
      'fps=24,scale=960:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=256[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5'
    );
  }
  if (filters.length === 0) return null;
  // Note: paletteuse has two inputs ([s1][p]) so it stays at the tail of the filtergraph
  return filters.join(',');
}

function buildCodecArgs(codec, outputFile, gpuMode = 'cpu') {
  if (codec === 'prores') {
    return ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', outputFile];
  }
  if (codec === 'webm-alpha') {
    return ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '18', outputFile];
  }
  if (codec === 'gif') {
    return [outputFile];
  }

  const isHevc = codec === 'hevc';
  const prefix = isHevc ? 'hevc' : 'h264';

  if (gpuMode === 'nvenc') {
    console.log(`[CME v${CME_VERSION}] Hardware GPU Encoder: NVIDIA NVENC (${prefix}_nvenc)`);
    return ['-c:v', `${prefix}_nvenc`, '-preset', 'p6', '-tune', 'hq', '-cq', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outputFile];
  }
  if (gpuMode === 'videotoolbox') {
    console.log(`[CME v${CME_VERSION}] Hardware GPU Encoder: Apple VideoToolbox (${prefix}_videotoolbox)`);
    return ['-c:v', `${prefix}_videotoolbox`, '-q:v', '74', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outputFile];
  }
  if (gpuMode === 'qsv') {
    console.log(`[CME v${CME_VERSION}] Hardware GPU Encoder: Intel QuickSync (${prefix}_qsv)`);
    return ['-c:v', `${prefix}_qsv`, '-global_quality', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outputFile];
  }
  if (gpuMode === 'amf') {
    console.log(`[CME v${CME_VERSION}] Hardware GPU Encoder: AMD AMF (${prefix}_amf)`);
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
      `Cinematic Motion Engine v${CME_VERSION} — Video Exporter\n` +
        'Usage: node scripts/export-video.mjs <index.html> <output.mp4|mov|webm|gif> [--fps=60] [--workers=4] [--audio=audio.wav] [--ratio=16x9|9x16|1x1|4x5] [--scale=1080p|1440p|4k] [--theme=swiss-grid] [--codec=h264|hevc|prores|webm-alpha|gif] [--gpu=auto|nvenc|videotoolbox|qsv|amf|cpu] [--shutter=180] [--subframes=3] [--frame-format=png|jpeg] [--from=0] [--to=5] [--burn-srt=subs.srt] [--pipe]'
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
  const audioRaw = getOpt('--audio=');
  const audioFile = audioRaw ? path.resolve(audioRaw) : null;
  const ratio = getOpt('--ratio=');
  const theme = getOpt('--theme=') || getOpt('--style=');
  const scalePreset = getOpt('--scale=', '1080p').toLowerCase();
  const workersRaw = getOpt('--workers=');
  const workers = calculateSafeWorkers({
    requestedWorkers: workersRaw !== null ? parseInt(workersRaw, 10) : null,
    scalePreset
  });
  const codec = getOpt('--codec=', inferredCodec).toLowerCase();
  const requestedGpu = getOpt('--gpu=', 'auto').toLowerCase();
  const usePipe = args.includes('--pipe');
  const shutterAngle = Math.max(0, Math.min(360, parseFloat(getOpt('--shutter=', '0')) || 0));
  const subframes = shutterAngle > 0 ? Math.max(2, Math.min(6, parseInt(getOpt('--subframes=', '3'), 10) || 3)) : 1;
  const shutterFrac = shutterAngle / 360;
  const burnSrtRaw = getOpt('--burn-srt=');
  const burnSrt = burnSrtRaw ? path.resolve(burnSrtRaw) : null;

  const needsAlpha = codec === 'prores' || codec === 'webm-alpha';
  const requestedFrameFormat = (getOpt('--frame-format=', 'png') || 'png').toLowerCase();
  const frameFormat = needsAlpha ? 'png' : requestedFrameFormat === 'jpg' || requestedFrameFormat === 'jpeg' ? 'jpeg' : 'png';

  const dpr = scalePreset === '4k' ? 2 : scalePreset === '1440p' ? 1.3333 : 1;
  let gpuMode = detectGpuEncoder(requestedGpu, codec);

  const ratioDims = {
    '16x9': { W: 1920, H: 1080 },
    '9x16': { W: 1080, H: 1920 },
    '1x1': { W: 1080, H: 1080 },
    '4x5': { W: 1080, H: 1350 }
  }[ratio] || { W: 1920, H: 1080 };

  // Without --ratio the composition keeps its own native ratio.
  const fileUrl = `${pathToFileURL(htmlPath).href}?clean=1${ratio ? `&ratio=${encodeURIComponent(ratio)}` : ''}${
    theme ? `&theme=${encodeURIComponent(theme)}` : ''
  }`;

  const browser = await launchBrowser();
  try {
    const probePage = await browser.newPage();
    let meta;
    try {
      await probePage.setViewport({ width: ratioDims.W, height: ratioDims.H, deviceScaleFactor: dpr });
      await probePage.goto(fileUrl, { waitUntil: 'networkidle0' });
      await probePage.waitForFunction(() => window.OPENER && window.OPENER.ready === true, { timeout: 15000 });
      meta = await probePage.evaluate(() => ({
        W: window.OPENER.W || 1920,
        H: window.OPENER.H || 1080,
        DURATION: window.OPENER.DURATION || 8
      }));
    } finally {
      await probePage.close();
    }

    const fromSec = Math.max(0, Math.min(meta.DURATION, parseFloat(getOpt('--from=', '0')) || 0));
    const toRaw = getOpt('--to=');
    const toSec = toRaw !== null ? Math.max(fromSec + 0.05, Math.min(meta.DURATION, parseFloat(toRaw) || meta.DURATION)) : meta.DURATION;
    const renderDuration = toSec - fromSec;

    const totalFrames = Math.max(1, Math.ceil(renderDuration * fps));
    const captureFrames = totalFrames * subframes;
    const outW = Math.round(meta.W * dpr);
    const outH = Math.round(meta.H * dpr);
    const tmixFilter =
      subframes > 1
        ? `tmix=frames=${subframes}:weights='${Array.from({ length: subframes }, (_, i) => (i === Math.floor(subframes / 2) ? 2 : 1)).join(' ')}',select='eq(mod(n\\,${subframes})\\,${subframes - 1})',setpts=N/(${fps}*TB)`
        : null;
    const vfChain = buildVideoFilterChain({ tmixFilter, fps, codec, burnSrt });

    console.log(
      `[CME v${CME_VERSION} EXPORT] Rendering ${totalFrames} frames${subframes > 1 ? ` (${captureFrames} subframes @ ${shutterAngle}° shutter)` : ''} (${outW}x${outH} @ ${fps}fps, range=${fromSec.toFixed(2)}s..${toSec.toFixed(2)}s, ratio=${ratio || 'native'}, fmt=${frameFormat}, codec=${codec}, gpu=${gpuMode}) ${
        usePipe ? 'via Zero-Disk FFmpeg stdin pipe' : `across ${workers} browser tabs`
      }...`
    );

    await fs.mkdir(path.dirname(outputVideo), { recursive: true });

    const sampleTimeForCaptureIndex = (idx) => {
      if (subframes <= 1) return Math.min(meta.DURATION, fromSec + idx / fps);
      const baseFrame = Math.floor(idx / subframes);
      const sub = idx % subframes;
      const offset = ((sub / (subframes - 1)) - 0.5) * shutterFrac;
      return Math.max(fromSec, Math.min(meta.DURATION, fromSec + (baseFrame + offset) / fps));
    };

    if (usePipe) {
      const imgCodec = frameFormat === 'png' ? 'png' : 'mjpeg';
      const buildPipeArgs = (activeGpu) => {
        const ffArgs = ['-y', '-f', 'image2pipe', '-vcodec', imgCodec, '-framerate', String(fps * subframes), '-i', '-'];
        if (audioFile && codec !== 'gif') {
          if (fromSec > 0) ffArgs.push('-ss', String(fromSec));
          ffArgs.push('-i', audioFile, '-c:a', codec === 'prores' ? 'pcm_s16le' : codec === 'webm-alpha' ? 'libopus' : 'aac', '-b:a', '192k', '-shortest');
        }
        if (vfChain) {
          ffArgs.push('-vf', vfChain);
          if (tmixFilter && codec !== 'gif') ffArgs.push('-r', String(fps));
        }
        ffArgs.push(...buildCodecArgs(codec, outputVideo, activeGpu));
        return ffArgs;
      };

      const runPipeAttempt = async (activeGpu) => {
        const ffmpegProc = spawn('ffmpeg', buildPipeArgs(activeGpu), { stdio: ['pipe', 'inherit', 'inherit'] });
        let pipeBroken = false;
        let procClosed = false;
        let exitCode = null;
        let spawnErr = null;
        const waitDrainOrExit = () =>
          new Promise((resolve) => {
            if (pipeBroken || procClosed) return resolve();
            const done = () => {
              ffmpegProc.stdin.off('drain', done);
              ffmpegProc.off('close', done);
              ffmpegProc.off('error', done);
              resolve();
            };
            ffmpegProc.stdin.once('drain', done);
            ffmpegProc.once('close', done);
            ffmpegProc.once('error', done);
          });

        ffmpegProc.stdin.on('error', () => {
          pipeBroken = true;
        });
        const closePromise = new Promise((resolve) => {
          ffmpegProc.once('error', (err) => {
            spawnErr = err;
            pipeBroken = true;
            procClosed = true;
            resolve(-1);
          });
          ffmpegProc.once('close', (code) => {
            exitCode = code;
            procClosed = true;
            resolve(code ?? 1);
          });
        });

        const page = await browser.newPage();
        try {
          await page.setViewport({ width: meta.W, height: meta.H, deviceScaleFactor: dpr });
          await page.goto(fileUrl, { waitUntil: 'networkidle0' });
          await page.waitForFunction(() => window.OPENER && window.OPENER.ready === true, { timeout: 20000 });
          await page.evaluate(() => (window.OPENER.clipsReady ? window.OPENER.clipsReady() : Promise.resolve(true)));

          for (let f = 0; f < captureFrames && !pipeBroken && !procClosed; f++) {
            const t = sampleTimeForCaptureIndex(f);
            await page.evaluate(async (timeSec) => {
              if (typeof window.OPENER.seekFrame === 'function') await window.OPENER.seekFrame(timeSec);
              else window.OPENER.seek(timeSec);
            }, t);

            const buf = await page.screenshot(
              frameFormat === 'png'
                ? { type: 'png', omitBackground: needsAlpha }
                : { type: 'jpeg', quality: 98, optimizeForSpeed: true }
            );
            if (!pipeBroken && !procClosed && !ffmpegProc.stdin.write(buf)) {
              await waitDrainOrExit();
            }
          }
          if (!pipeBroken && !procClosed) ffmpegProc.stdin.end();
          const finalCode = await closePromise;
          if (spawnErr) throw spawnErr;
          if (finalCode !== 0) throw new Error(`FFmpeg exited ${finalCode}`);
        } finally {
          await page.close();
        }
      };

      try {
        await runPipeAttempt(gpuMode);
      } catch (err) {
        if (requestedGpu === 'auto' && gpuMode !== 'cpu') {
          console.warn(`[CME v${CME_VERSION} EXPORT] Hardware encoder (${gpuMode}) failed in pipe mode (${err.message}); falling back to libx264 CPU...`);
          gpuMode = 'cpu';
          await runPipeAttempt('cpu');
        } else {
          throw err;
        }
      }
      console.log(`[CME v${CME_VERSION} DONE] Saved broadcast video -> ${outputVideo}`);
      return;
    }

    const tmpFramesDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cme-v8-frames-'));
    const ext = frameFormat === 'png' ? 'png' : 'jpg';
    const chunkSize = Math.ceil(captureFrames / workers);
    const workerPromises = [];

    try {
      for (let w = 0; w < workers; w++) {
        const startFrame = w * chunkSize;
        const endFrame = Math.min(captureFrames, startFrame + chunkSize);
        if (startFrame >= endFrame) continue;

        workerPromises.push(
          (async () => {
            const page = await browser.newPage();
            try {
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
                  frameFormat === 'png'
                    ? { path: framePath, type: 'png', omitBackground: needsAlpha }
                    : { path: framePath, type: 'jpeg', quality: 98, optimizeForSpeed: true }
                );
              }
            } finally {
              await page.close();
            }
          })()
        );
      }

      await Promise.all(workerPromises);
      console.log(`[CME v${CME_VERSION} EXPORT] Frame capture complete. Encoding ${codec.toUpperCase()} (${gpuMode})...`);

      const buildFfmpegInvocation = (activeGpu) => {
        const ffArgs = ['-y', '-framerate', String(fps * subframes), '-i', path.join(tmpFramesDir, `frame_%06d.${ext}`)];
        if (audioFile && codec !== 'gif') {
          if (fromSec > 0) ffArgs.push('-ss', String(fromSec));
          ffArgs.push('-i', audioFile, '-c:a', codec === 'prores' ? 'pcm_s16le' : codec === 'webm-alpha' ? 'libopus' : 'aac', '-b:a', '192k', '-shortest');
        }
        if (vfChain) {
          ffArgs.push('-vf', vfChain);
          if (tmixFilter && codec !== 'gif') ffArgs.push('-r', String(fps));
        }
        ffArgs.push(...buildCodecArgs(codec, outputVideo, activeGpu));
        return ffArgs;
      };

      try {
        await runFfmpeg(buildFfmpegInvocation(gpuMode));
      } catch (err) {
        if (requestedGpu === 'auto' && gpuMode !== 'cpu') {
          console.warn(`[CME v${CME_VERSION} EXPORT] Hardware encoder (${gpuMode}) failed at runtime (${err.message}); falling back to libx264 CPU...`);
          gpuMode = 'cpu';
          await runFfmpeg(buildFfmpegInvocation('cpu'));
        } else {
          throw err;
        }
      }
      console.log(`[CME v${CME_VERSION} DONE] Saved broadcast video -> ${outputVideo}`);
    } finally {
      await fs.rm(tmpFramesDir, { recursive: true, force: true });
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
