#!/usr/bin/env node
/**
 * Cinematic Motion Engine v7.0 — Live Broadcast Studio HTTP Server (`cme studio`)
 * Author: Roedy Rustam
 *
 * Serves a CME project directory over localhost HTTP with:
 *   - Proper MIME types & HTTP Range streaming (fixes file:/// CORS, WebGPU, <video> & <audio> seeking)
 *   - Automatic ?studio=1 & ?audio=./audio.wav wiring when audio.wav exists
 *   - SSE Live-Reload (`/__cme_reload`) watching index.html, storyboard.json, cme-core.js
 *
 * Usage:
 *   node scripts/studio-server.mjs <project-dir> [--port=4173] [--no-open]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { CME_VERSION, ROOT_DIR } from './lib/meta.mjs';
import { validateStoryboard, compileStoryboardToHtml, writeCompiledHtml } from './compile-storyboard.mjs';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2'
};

function openUrlInBrowser(url) {
  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
  } else if (process.platform === 'darwin') {
    spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
  } else {
    spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
  }
}

export function startStudioServer(projectDir, { port = 4173 } = {}) {
  const root = path.resolve(projectDir);
  if (!fs.existsSync(root)) {
    throw new Error(`Project directory not found: ${root}`);
  }

  const sseClients = new Set();
  const watcher = fs.watch(root, { recursive: false }, (eventType, filename) => {
    if (!filename) return;
    if (/\.(html|js|json|css)$/i.test(filename)) {
      for (const res of sseClients) {
        res.write(`data: reload:${filename}\n\n`);
      }
    }
  });

  const server = http.createServer((req, res) => {
    // Reject other hostnames (DNS rebinding) even though we only listen on loopback.
    if (!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(req.headers.host || '')) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }
    const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    if (reqUrl.pathname === '/__cme_reload') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive'
      });
      res.write('retry: 1000\n\n');
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return;
    }

    if (reqUrl.pathname === '/__cme_storyboard') {
      const sbPath = path.join(root, 'storyboard.json');
      if (req.method === 'GET') {
        if (!fs.existsSync(sbPath)) {
          res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'storyboard.json not found in project directory' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(fs.readFileSync(sbPath, 'utf8'));
        return;
      }
      if (req.method === 'POST') {
        const origin = req.headers.origin;
        const isJson = /^application\/json\b/i.test(req.headers['content-type'] || '');
        if (!isJson || (origin && origin !== `http://${req.headers.host}`)) {
          res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, errors: ['Cross-origin or non-JSON write rejected'] }));
          return;
        }
        let body = '';
        let tooLarge = false;
        req.on('data', (chunk) => {
          body += chunk.toString('utf8');
          if (body.length > 1024 * 1024) {
            tooLarge = true;
            req.destroy();
          }
        });
        req.on('end', () => {
          if (tooLarge) return;
          try {
            const parsed = JSON.parse(body);
            const { valid, errors } = validateStoryboard(parsed);
            if (!valid) {
              res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ ok: false, errors }));
              return;
            }
            fs.writeFileSync(sbPath, JSON.stringify(parsed, null, 2), 'utf8');
            const coreSrc = path.join(ROOT_DIR, 'assets', 'cme-core.js');
            const coreDst = path.join(root, 'cme-core.js');
            if (!fs.existsSync(coreDst) && fs.existsSync(coreSrc)) {
              fs.copyFileSync(coreSrc, coreDst);
            }
            const html = compileStoryboardToHtml(parsed, {
              hasAudioFrames: fs.existsSync(path.join(root, 'audio-frames.js')),
              hasWhisper: fs.existsSync(path.join(root, 'whisper-words.js')),
              hasAudio: fs.existsSync(path.join(root, 'audio.wav')),
              offlineVendor: fs.existsSync(path.join(root, 'vendor', 'gsap.min.js'))
            });
            writeCompiledHtml(path.join(root, 'index.html'), html);
            if (Array.isArray(parsed.foleyEvents) && parsed.foleyEvents.length > 0) {
              fs.writeFileSync(
                path.join(root, 'foley-events.json'),
                JSON.stringify({ version: CME_VERSION, events: parsed.foleyEvents }, null, 2),
                'utf8'
              );
            }
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: true, beats: parsed.beats.length }));
            for (const client of sseClients) client.write('data: reload:index.html\n\n');
          } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, errors: [err.message || 'Invalid JSON'] }));
          }
        });
        return;
      }
      res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Method Not Allowed' }));
      return;
    }

    let safeRel;
    try {
      safeRel = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '') || 'index.html';
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }
    const filePath = path.resolve(root, safeRel);
    const relFromRoot = path.relative(root, filePath);
    if (
      relFromRoot.startsWith('..') ||
      path.isAbsolute(relFromRoot) ||
      !fs.existsSync(filePath) ||
      fs.statSync(filePath).isDirectory()
    ) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';

    if (ext === '.html' && reqUrl.searchParams.get('clean') !== '1') {
      let html = fs.readFileSync(filePath, 'utf8');
      const hasAudio = fs.existsSync(path.join(root, 'audio.wav'));
      const hasStoryboard = fs.existsSync(path.join(root, 'storyboard.json'));
      const inspectorSnippet = hasStoryboard
        ? `var btn=document.createElement('button');btn.textContent='IR';btn.title='Live Storyboard Inspector';btn.style.cssText='position:fixed;top:14px;right:14px;z-index:10000;background:#11151E;color:#D4FF33;border:1px solid rgba(212,255,51,0.45);border-radius:6px;padding:6px 12px;font:700 12px monospace;cursor:pointer;';document.body.appendChild(btn);var pnl=document.createElement('div');pnl.style.cssText='position:fixed;top:52px;right:14px;width:min(440px,92vw);height:min(72vh,640px);z-index:10000;background:rgba(11,13,18,0.96);border:1px solid rgba(244,239,230,0.22);border-radius:8px;padding:10px;display:none;flex-direction:column;gap:8px;font:12px monospace;color:#F4EFE6;';var ta=document.createElement('textarea');ta.style.cssText='flex:1;background:#07090C;color:#F4EFE6;border:1px solid rgba(244,239,230,0.18);border-radius:6px;padding:8px;font:12px/1.4 monospace;resize:none;';var row=document.createElement('div');row.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;';var st=document.createElement('span');st.style.cssText='font-size:11px;color:#94A3B8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';var sv=document.createElement('button');sv.textContent='Save & Compile';sv.style.cssText='background:#FF3B1D;color:#FFF;border:none;border-radius:5px;padding:6px 12px;font:700 11px monospace;cursor:pointer;';row.appendChild(st);row.appendChild(sv);pnl.appendChild(ta);pnl.appendChild(row);document.body.appendChild(pnl);btn.onclick=function(){var open=pnl.style.display==='flex';pnl.style.display=open?'none':'flex';if(!open){fetch('/__cme_storyboard').then(function(r){return r.text();}).then(function(t){ta.value=t;st.textContent='storyboard.json loaded';}).catch(function(err){st.textContent=err.message;});}};sv.onclick=function(){st.textContent='Compiling...';fetch('/__cme_storyboard',{method:'POST',headers:{'Content-Type':'application/json'},body:ta.value}).then(function(r){return r.json();}).then(function(j){st.textContent=j.ok?'Saved & reloading...':(j.errors||['Error']).join('; ');}).catch(function(err){st.textContent=err.message;});};`
        : '';
      const reloadSnippet = `<script>(function(){try{${
        hasAudio ? "if(window.OPENER && !window.OPENER.AUDIO_URL){window.OPENER.AUDIO_URL='./audio.wav';}" : ''
      }var es=new EventSource('/__cme_reload');es.onmessage=function(){location.reload();};${inspectorSnippet}}catch(e){}})();</script>`;
      html = html.replace('</body>', `${reloadSnippet}\n</body>`);
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    const stat = fs.statSync(filePath);
    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
      if (!m || (!m[1] && !m[2])) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      let start;
      let end;
      if (!m[1]) {
        const suffixLen = parseInt(m[2], 10);
        if (!Number.isFinite(suffixLen) || suffixLen <= 0) {
          res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
          res.end();
          return;
        }
        start = Math.max(0, stat.size - suffixLen);
        end = stat.size - 1;
      } else {
        start = parseInt(m[1], 10);
        end = m[2] ? parseInt(m[2], 10) : stat.size - 1;
      }
      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        start >= stat.size ||
        end < start
      ) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      end = Math.min(end, stat.size - 1);
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': mime
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Length': stat.size,
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store'
    });
    fs.createReadStream(filePath).pipe(res);
  });

  server.on('close', () => {
    try {
      watcher.close();
    } catch {
      // ignore
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', (err) => {
      watcher.close();
      reject(err.code === 'EADDRINUSE' ? new Error(`Port ${port} is already in use; pass --port=<other>.`) : err);
    });
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port, root });
    });
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log(
      `Cinematic Motion Engine v${CME_VERSION} — Live Studio Server\n` +
        'Usage: node scripts/studio-server.mjs <project-dir> [--port=4173] [--no-open]'
    );
    process.exit(0);
  }

  const targetDir = path.resolve(args.find((a) => !a.startsWith('--')) || process.cwd());
  const portArg = args.find((a) => a.startsWith('--port='));
  const port = portArg ? parseInt(portArg.slice(7), 10) || 4173 : 4173;
  const noOpen = args.includes('--no-open');

  const { port: boundPort } = await startStudioServer(targetDir, { port });
  const hasAudio = fs.existsSync(path.join(targetDir, 'audio.wav'));
  const url = `http://127.0.0.1:${boundPort}/index.html?studio=1${hasAudio ? '&audio=./audio.wav' : ''}`;
  console.log(`[CME v${CME_VERSION} STUDIO] Serving ${targetDir}`);
  console.log(`  Preview URL : ${url}`);
  console.log('  Live-Reload : Enabled (watching .html, .js, .json, .css). Press Ctrl+C to stop.');
  if (!noOpen) openUrlInBrowser(url);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
