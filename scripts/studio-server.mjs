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
import { CME_VERSION } from './lib/meta.mjs';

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

    const safeRel = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '') || 'index.html';
    const filePath = path.resolve(root, safeRel);
    if (!filePath.startsWith(root) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';

    if (ext === '.html' && reqUrl.searchParams.get('clean') !== '1') {
      let html = fs.readFileSync(filePath, 'utf8');
      const hasAudio = fs.existsSync(path.join(root, 'audio.wav'));
      const reloadSnippet = `<script>(function(){try{${
        hasAudio ? "if(window.OPENER && !window.OPENER.AUDIO_URL){window.OPENER.AUDIO_URL='./audio.wav';}" : ''
      }var es=new EventSource('/__cme_reload');es.onmessage=function(){location.reload();};}catch(e){}})();</script>`;
      html = html.replace('</body>', `${reloadSnippet}\n</body>`);
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    const stat = fs.statSync(filePath);
    const range = req.headers.range;
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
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

  return new Promise((resolve) => {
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
