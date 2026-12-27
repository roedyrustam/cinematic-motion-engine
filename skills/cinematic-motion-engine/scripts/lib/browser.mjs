/**
 * Cinematic Motion Engine — Shared Headless Chromium Discovery & Launcher
 * Author: Roedy Rustam
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

function scanPlaywrightChromium() {
  const roots = [
    path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright'),
    path.join(os.homedir(), '.cache', 'ms-playwright'),
    path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright')
  ];

  const found = [];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    let entries = [];
    try {
      entries = fs.readdirSync(root);
    } catch {
      continue;
    }

    const dirs = entries
      .filter((name) => /^chromium-\d+/i.test(name))
      .sort((a, b) => {
        const na = parseInt(a.replace(/\D+/g, ''), 10) || 0;
        const nb = parseInt(b.replace(/\D+/g, ''), 10) || 0;
        return nb - na;
      });

    for (const d of dirs) {
      const base = path.join(root, d);
      const binCandidates = [
        path.join(base, 'chrome-win64', 'chrome.exe'),
        path.join(base, 'chrome-win', 'chrome.exe'),
        path.join(base, 'chrome-linux', 'chrome'),
        path.join(base, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
        path.join(base, 'chrome-mac-arm64', 'Chromium.app', 'Contents', 'MacOS', 'Chromium')
      ];
      for (const bin of binCandidates) {
        if (fs.existsSync(bin)) found.push(bin);
      }
    }
  }
  return found;
}

export function findLocalChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    ...scanPlaywrightChromium(),
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);

  return candidates.find((p) => fs.existsSync(p)) || null;
}

export async function launchBrowser({ extraArgs = [], protocolTimeout = 180000 } = {}) {
  const args = [
    '--allow-file-access-from-files',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--disable-dev-shm-usage',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    ...extraArgs
  ];

  try {
    const puppeteer = await import('puppeteer');
    return await puppeteer.default.launch({ headless: true, protocolTimeout, args });
  } catch {
    const puppeteerCore = await import('puppeteer-core');
    const executablePath = findLocalChrome();
    if (!executablePath) {
      throw new Error('No local Chrome/Edge/Playwright Chromium found. Set CHROME_PATH or run: npm i -D puppeteer');
    }
    return await puppeteerCore.default.launch({ executablePath, headless: true, protocolTimeout, args });
  }
}

// Loads a composition and waits for window.OPENER.ready. A bare puppeteer timeout hides the cause
// (usually a blocked CDN script), so report what failed to load and what the page threw.
export async function openComposition(page, url, { timeout = 15000 } = {}) {
  const problems = new Set();
  const onFailed = (req) => problems.add(`Request failed: ${req.url().slice(0, 160)} (${req.failure()?.errorText || 'unknown'})`);
  const onError = (err) => problems.add(`Page error: ${err.message}`);
  page.on('requestfailed', onFailed);
  page.on('pageerror', onError);
  try {
    await page.goto(url, { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => window.OPENER && window.OPENER.ready === true, { timeout });
  } catch (err) {
    if (!problems.size) throw err;
    throw new Error(
      `Composition never became ready (window.OPENER.ready).\n  ${[...problems].slice(0, 8).join('\n  ')}\n` +
        '  If CDN scripts are blocked or you are offline, run "cme vendor" and scaffold with --offline.',
      { cause: err }
    );
  } finally {
    page.off('requestfailed', onFailed);
    page.off('pageerror', onError);
  }
}
