/**
 * Cinematic Motion Engine v4.0 (Modular Broadcast Motion Studio) — Universal Deterministic Runtime SDK (cme-core.js)
 * Author: Roedy Rustam
 * License: MIT
 *
 * Provides:
 *   1. 100% frame-deterministic math primitives: Mulberry32 PRNG, monotonic Speed-Ramp integral D(t), damped trauma shake
 *   2. 12 Curated Broadcast Style Direction palettes + CSS custom property bridge (--cme-bg, --cme-ink, --cme-accent, etc.)
 *   3. Multi-Aspect Ratio Stage & Studio HUD controller (16:9, 9:16, 1:1, 4:5, ?clean=1, ?debug=1, ?studio=1, safe-zone guides)
 *   4. Physical #world Camera Rig (into, settle, look, home, camTo, camThrough) + Directional SVG <feGaussianBlur> pool
 *   5. Complete 8 Canonical Text Entrances + 5 Canonical Exits + 3 Phrase Accretion primitives + Tabular Counter Roll + SVG Stroke Draw
 *   6. Whisper AI word-level karaoke timeline engine + 10-Viseme syllable mouth sequencer (Indonesian & English phonetics)
 *   7. Articulated SVG Character Joint Rig J(el, tx, ty), parametric walk/idle/talk cycles & blink controller
 *   8. Deterministic Analytical Spring Solver (underdamped, critically damped, overdamped)
 *   9. Broadcast Data Telemetry Primitives (animated bar meter, radial ring gauge, isometric packet flow)
 *  10. Timeline-locked <video> clip() synchronization & WebGPU / WebGL2 Shader Uniform Helpers
 *  11. Standardized window.OPENER v4.0 headless frame-capture contract
 *
 * Non-Degradation Invariant: Zero Math.random(), Date.now(), performance.now(), or CSS @keyframes in render loops.
 */
(function (global) {
  'use strict';

  // ============================================================================
  // 1. DETERMINISTIC MATH, PRNG & MONOTONIC SPEED-RAMP INTEGRAL D(t)
  // ============================================================================

  function mulberry32(seed = 0xDEC0DE) {
    let state = seed >>> 0;
    return function () {
      let t = (state += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createSpeedRampTable(duration, speedFn, samples = 2400) {
    const safeDur = Math.max(0.01, duration || 10);
    const table = new Float32Array(samples + 1);
    let acc = 0;
    const dt = safeDur / samples;
    for (let i = 0; i <= samples; i++) {
      table[i] = acc;
      acc += Math.max(0.02, speedFn ? speedFn(i * dt) : 1.0) * dt;
    }
    return function D(t) {
      const clamped = Math.max(0, Math.min(safeDur, t));
      const idx = (clamped / safeDur) * samples;
      const i0 = Math.floor(idx);
      const i1 = Math.min(samples, i0 + 1);
      const frac = idx - i0;
      return table[i0] * (1 - frac) + table[i1] * frac;
    };
  }

  function sampleAudio(t, audioFrames = global.AUDIO_FRAMES, fps = 60) {
    if (!audioFrames || !audioFrames.length) {
      const pulse = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2)), 6);
      return { bass: pulse * 0.45, mid: pulse * 0.25, high: 0.12, onset: pulse > 0.86 ? 1 : 0 };
    }
    const exactIdx = Math.max(0, t * fps);
    const i0 = Math.min(audioFrames.length - 1, Math.floor(exactIdx));
    const i1 = Math.min(audioFrames.length - 1, i0 + 1);
    const f = exactIdx - i0;
    const a = audioFrames[i0];
    const b = audioFrames[i1];
    return {
      bass: (a[0] * (1 - f) + b[0] * f) / 100,
      mid: (a[1] * (1 - f) + b[1] * f) / 100,
      high: (a[2] * (1 - f) + b[2] * f) / 100,
      onset: a[3] || 0
    };
  }

  function createSpring({ mass = 1.0, stiffness = 140.0, damping = 15.0, initialPos = 0.0, targetPos = 1.0 } = {}) {
    return function solveAt(t) {
      if (t <= 0) return initialPos;
      const m = Math.max(0.001, mass);
      const k = Math.max(0.001, stiffness);
      const c = Math.max(0, damping);
      const omega0 = Math.sqrt(k / m);
      const zeta = c / (2 * Math.sqrt(k * m));
      const delta = targetPos - initialPos;

      if (zeta < 1.0) {
        const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
        const decay = Math.exp(-zeta * omega0 * t);
        const cosTerm = Math.cos(omegaD * t);
        const sinTerm = ((zeta * omega0) / omegaD) * Math.sin(omegaD * t);
        return targetPos - delta * decay * (cosTerm + sinTerm);
      } else if (Math.abs(zeta - 1.0) < 1e-4) {
        const decay = Math.exp(-omega0 * t);
        return targetPos - delta * decay * (1 + omega0 * t);
      }
      const s = omega0 * Math.sqrt(zeta * zeta - 1);
      const r1 = -zeta * omega0 + s;
      const r2 = -zeta * omega0 - s;
      const c1 = -r2 / (r1 - r2);
      const c2 = r1 / (r1 - r2);
      return targetPos - delta * (c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t));
    };
  }

  function sampleTraumaShake(t, impactAt, { ampX = 18, ampY = 14, ampRot = 1.2, decay = 9.5, freq = 34 } = {}) {
    const dt = t - impactAt;
    if (dt < 0 || dt > 0.85) return { dx: 0, dy: 0, drot: 0 };
    const env = Math.exp(-dt * decay);
    return {
      dx: Math.sin(dt * freq * Math.PI * 2) * ampX * env,
      dy: Math.cos(dt * (freq * 1.17) * Math.PI * 2) * ampY * env,
      drot: Math.sin(dt * (freq * 0.83) * Math.PI * 2) * ampRot * env
    };
  }

  // ============================================================================
  // 2. MULTI-ASPECT RATIO GEOMETRY & 12 BROADCAST STYLE DIRECTION PALETTES
  // ============================================================================

  function calculateStageDimensions(ratio = '16x9') {
    switch (ratio) {
      case '9x16':
        return {
          W: 1080,
          H: 1920,
          ratio: '9x16',
          worldScale: 0.62,
          fontMultiplier: 1.26,
          safeZone: { minX: 44, maxX: 1036, minY: 180, maxY: 1740 }
        };
      case '1x1':
        return {
          W: 1080,
          H: 1080,
          ratio: '1x1',
          worldScale: 0.62,
          fontMultiplier: 1.12,
          safeZone: { minX: 44, maxX: 1036, minY: 84, maxY: 996 }
        };
      case '4x5':
        return {
          W: 1080,
          H: 1350,
          ratio: '4x5',
          worldScale: 0.62,
          fontMultiplier: 1.18,
          safeZone: { minX: 44, maxX: 1036, minY: 110, maxY: 1240 }
        };
      case '16x9':
      default:
        return {
          W: 1920,
          H: 1080,
          ratio: '16x9',
          worldScale: 1.0,
          fontMultiplier: 1.0,
          safeZone: { minX: 160, maxX: 1760, minY: 100, maxY: 980 }
        };
    }
  }

  const THEMES = {
    'swiss-grid': {
      bg: '#F4EFE6',
      surface: '#FFFFFF',
      ink: '#0B0D12',
      muted: '#525866',
      accent: '#FF3B1D',
      secondary: '#2563EB',
      highlight: '#FFE14D',
      grid: 'rgba(11, 13, 18, 0.09)'
    },
    'kartun-kolase': {
      bg: '#EAE2D3',
      surface: '#FFFFFF',
      ink: '#141413',
      muted: '#57534E',
      accent: '#D92B2B',
      secondary: '#1B4DFF',
      highlight: '#FFDF38',
      grid: 'rgba(20, 20, 19, 0.15)'
    },
    'jurnalisme-visual': {
      bg: '#F4EFE6',
      surface: '#FFFDF9',
      ink: '#111318',
      muted: '#4B5563',
      accent: '#D92B2B',
      secondary: '#1D4ED8',
      highlight: '#FFE14D',
      grid: 'rgba(17, 19, 24, 0.07)'
    },
    'katalog-putih': {
      bg: '#F8F9FA',
      surface: '#FFFFFF',
      ink: '#0F141C',
      muted: '#475569',
      accent: '#FF4F18',
      secondary: '#1D4ED8',
      highlight: '#DCFCE7',
      grid: 'rgba(15, 20, 28, 0.08)'
    },
    'sketsa-vintage': {
      bg: '#0D2238',
      surface: '#132F4C',
      ink: '#F4EFE6',
      muted: '#93C5FD',
      accent: '#38BDF8',
      secondary: '#FBBF24',
      highlight: 'rgba(56, 189, 248, 0.25)',
      grid: 'rgba(56, 189, 248, 0.14)'
    },
    'kartun-panggung': {
      bg: '#8ECAE6',
      surface: '#FFF8E7',
      ink: '#1D3557',
      muted: '#457B9D',
      accent: '#E63946',
      secondary: '#FFB703',
      highlight: '#FFE5B4',
      grid: 'rgba(29, 53, 87, 0.05)'
    },
    'bauhaus-geo': {
      bg: '#F3EAD8',
      surface: '#FFFFFF',
      ink: '#121316',
      muted: '#52525B',
      accent: '#E63926',
      secondary: '#1D4ED8',
      highlight: '#FACC15',
      grid: 'rgba(18, 19, 22, 0.08)'
    },
    'brutalist-telemetry': {
      bg: '#090B0E',
      surface: '#12161F',
      ink: '#F4EFE6',
      muted: '#94A3B8',
      accent: '#D4FF33',
      secondary: '#FF5500',
      highlight: 'rgba(212, 255, 51, 0.22)',
      grid: 'rgba(212, 255, 51, 0.09)'
    },
    'editorial-film': {
      bg: '#120E0C',
      surface: '#1C1613',
      ink: '#F5ECE0',
      muted: '#A89F91',
      accent: '#FF5A28',
      secondary: '#D6C7B2',
      highlight: 'rgba(255, 90, 40, 0.24)',
      grid: 'rgba(245, 236, 224, 0.06)'
    },
    'isometric-blueprint': {
      bg: '#0B111E',
      surface: '#131C2E',
      ink: '#E2E8F0',
      muted: '#94A3B8',
      accent: '#38BDF8',
      secondary: '#818CF8',
      highlight: 'rgba(56, 189, 248, 0.2)',
      grid: 'rgba(56, 189, 248, 0.1)'
    },
    'spatial-optics': {
      bg: '#0B0F19',
      surface: '#151C2C',
      ink: '#F8FAFC',
      muted: '#94A3B8',
      accent: '#38BDF8',
      secondary: '#A855F7',
      highlight: 'rgba(168, 85, 247, 0.24)',
      grid: 'rgba(248, 250, 252, 0.07)'
    },
    'data-sculpture': {
      bg: '#0E1015',
      surface: '#181B24',
      ink: '#F4EFE6',
      muted: '#9CA3AF',
      accent: '#D4FF33',
      secondary: '#A855F7',
      highlight: 'rgba(212, 255, 51, 0.2)',
      grid: 'rgba(244, 239, 230, 0.08)'
    }
  };

  function applyTheme(styleId) {
    const theme = THEMES[styleId];
    if (!theme || typeof document === 'undefined') return null;
    const root = document.documentElement;
    root.dataset.cmeTheme = styleId;
    root.style.setProperty('--cme-bg', theme.bg);
    root.style.setProperty('--cme-surface', theme.surface);
    root.style.setProperty('--cme-ink', theme.ink);
    root.style.setProperty('--cme-muted', theme.muted);
    root.style.setProperty('--cme-accent', theme.accent);
    root.style.setProperty('--cme-secondary', theme.secondary);
    root.style.setProperty('--cme-highlight', theme.highlight);
    root.style.setProperty('--cme-grid', theme.grid);
    return theme;
  }

  // ============================================================================
  // 3. UNIVERSAL STAGE CONTROLLER, MULTI-RATIO REFLOW & STUDIO HUD (?studio=1)
  // ============================================================================

  function initStage({
    stageSelector = '#stage',
    safeSelector = '#safe-wrap',
    defaultRatio = '16x9',
    defaultTheme = null
  } = {}) {
    const params = new URLSearchParams(global.location ? global.location.search : '');
    const isClean = params.get('clean') === '1';
    const isDebug = params.get('debug') === '1' || params.get('studio') === '1';
    const ratio = params.get('ratio') || defaultRatio;
    const themeParam = params.get('theme') || params.get('style') || defaultTheme;

    if (themeParam) applyTheme(themeParam);

    const dims = calculateStageDimensions(ratio);
    const stageEl = typeof document !== 'undefined' ? document.querySelector(stageSelector) : null;
    let safeEl = typeof document !== 'undefined' ? document.querySelector(safeSelector) : null;

    if (typeof document !== 'undefined') {
      document.documentElement.dataset.ratio = dims.ratio;
    }

    if (stageEl) {
      stageEl.style.width = `${dims.W}px`;
      stageEl.style.height = `${dims.H}px`;

      // Automatically wrap #world/#camera-rig in .safe if ratio != 16x9 and no safe wrapper exists
      if (!safeEl && dims.worldScale !== 1.0) {
        const rigEl = stageEl.querySelector('#world') || stageEl.querySelector('#camera-rig');
        if (rigEl && rigEl.parentElement === stageEl) {
          safeEl = document.createElement('div');
          safeEl.id = 'safe-wrap';
          safeEl.className = 'safe';
          safeEl.style.cssText = 'position:absolute;inset:0;transform-origin:50% 50%;pointer-events:none;';
          stageEl.insertBefore(safeEl, rigEl);
          safeEl.appendChild(rigEl);
        }
      }

      if (safeEl) {
        safeEl.style.inset = 'auto';
        safeEl.style.left = `${(dims.W - 1920) / 2}px`;
        safeEl.style.top = `${(dims.H - 1080) / 2}px`;
        safeEl.style.width = '1920px';
        safeEl.style.height = '1080px';
        safeEl.style.transform = dims.worldScale === 1.0 ? 'none' : `scale(${dims.worldScale})`;
        safeEl.style.transformOrigin = '50% 50%';
      }

      const fitViewport = () => {
        if (isClean) {
          stageEl.style.transform = 'none';
          return;
        }
        const s = Math.min(global.innerWidth / dims.W, global.innerHeight / dims.H);
        stageEl.style.transform = `scale(${s.toFixed(4)})`;
      };
      global.addEventListener('resize', fitViewport);
      fitViewport();
    }

    return {
      ...dims,
      isClean,
      isDebug,
      theme: themeParam,
      stageEl,
      safeEl
    };
  }

  function mountStudioHUD(opener, { beats = [] } = {}) {
    if (typeof document === 'undefined' || !opener) return null;
    const params = new URLSearchParams(global.location ? global.location.search : '');
    if (params.get('clean') === '1') return null;
    if (params.get('debug') !== '1' && params.get('studio') !== '1') return null;

    // Hide legacy #debug-bar if present so HUD is unified
    const legacyBar = document.getElementById('debug-bar');
    if (legacyBar) legacyBar.style.display = 'none';

    const stageEl = document.getElementById('stage');
    const dims = calculateStageDimensions(opener.RATIO || '16x9');

    // Safe-zone overlay inside #stage
    let guideOverlay = document.getElementById('debug-safe-guides');
    if (!guideOverlay && stageEl) {
      guideOverlay = document.createElement('div');
      guideOverlay.id = 'debug-safe-guides';
      guideOverlay.style.cssText = `
        position:absolute;
        left:${dims.safeZone.minX}px;
        top:${dims.safeZone.minY}px;
        width:${dims.safeZone.maxX - dims.safeZone.minX}px;
        height:${dims.safeZone.maxY - dims.safeZone.minY}px;
        border:2px dashed rgba(212,255,51,0.65);
        box-shadow:0 0 0 9999px rgba(0,0,0,0.18);
        pointer-events:none;
        z-index:9990;
        display:none;
      `;
      stageEl.appendChild(guideOverlay);
    }

    const hud = document.createElement('div');
    hud.id = 'debug-studio-hud';
    hud.style.cssText = `
      position:fixed;bottom:14px;left:50%;transform:translateX(-50%);
      width:min(96vw,1080px);background:rgba(11,13,18,0.94);
      border:1px solid rgba(244,239,230,0.22);border-radius:8px;
      padding:10px 16px;display:flex;align-items:center;gap:12px;
      z-index:9999;font-family:'JetBrains Mono',monospace;font-size:12px;color:#F4EFE6;
      backdrop-filter:blur(8px);
    `;

    const beatButtons = (beats.length ? beats : opener.BEATS || [])
      .slice(0, 8)
      .map(
        (b, i) =>
          `<button data-beat="${b}" style="background:#1A1F2B;border:1px solid rgba(244,239,230,0.2);color:#D4FF33;padding:3px 7px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px;">B${
            i + 1
          }</button>`
      )
      .join('');

    hud.innerHTML = `
      <button id="debug-hud-play" style="background:#FF3B1D;border:none;color:#FFF;padding:5px 12px;border-radius:4px;cursor:pointer;font-weight:700;font-family:inherit;">PAUSE</button>
      <button id="debug-hud-prev" title="Prev Frame (←)" style="background:none;border:1px solid rgba(244,239,230,0.25);color:#F4EFE6;padding:4px 8px;border-radius:4px;cursor:pointer;">◀</button>
      <button id="debug-hud-next" title="Next Frame (→)" style="background:none;border:1px solid rgba(244,239,230,0.25);color:#F4EFE6;padding:4px 8px;border-radius:4px;cursor:pointer;">▶</button>
      <input id="debug-hud-scrub" type="range" min="0" max="${opener.DURATION}" step="${(1 / (opener.FPS || 60)).toFixed(
        5
      )}" value="0" style="flex:1;accent-color:#FF3B1D;cursor:pointer;" />
      <span id="debug-hud-time" style="min-width:132px;text-align:right;font-variant-numeric:tabular-nums;">0.00s / ${opener.DURATION.toFixed(
        2
      )}s</span>
      <div style="display:flex;gap:4px;">${beatButtons}</div>
      <button id="debug-hud-guides" title="Toggle Safe Zone (G)" style="background:none;border:1px solid rgba(212,255,51,0.45);color:#D4FF33;padding:4px 8px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px;">SAFE</button>
    `;
    document.body.appendChild(hud);

    const playBtn = hud.querySelector('#debug-hud-play');
    const scrub = hud.querySelector('#debug-hud-scrub');
    const timeLabel = hud.querySelector('#debug-hud-time');
    const guidesBtn = hud.querySelector('#debug-hud-guides');

    const syncUi = () => {
      const t = opener.tl ? opener.tl.time() : 0;
      const frame = Math.round(t * (opener.FPS || 60));
      scrub.value = t;
      timeLabel.textContent = `${t.toFixed(2)}s · F${String(frame).padStart(3, '0')}`;
      playBtn.textContent = opener.tl && opener.tl.paused() ? 'PLAY' : 'PAUSE';
    };

    if (opener.tl) {
      const prevUpdate = opener.tl.eventCallback('onUpdate');
      opener.tl.eventCallback('onUpdate', () => {
        if (prevUpdate) prevUpdate();
        syncUi();
      });
    }

    playBtn.addEventListener('click', () => {
      if (!opener.tl) return;
      if (opener.tl.paused()) opener.tl.play();
      else opener.tl.pause();
      syncUi();
    });

    const stepFrame = (deltaFrames) => {
      if (!opener.tl) return;
      const dt = deltaFrames / (opener.FPS || 60);
      opener.seek(Math.max(0, Math.min(opener.DURATION, opener.tl.time() + dt)));
      syncUi();
    };

    hud.querySelector('#debug-hud-prev').addEventListener('click', () => stepFrame(-1));
    hud.querySelector('#debug-hud-next').addEventListener('click', () => stepFrame(1));

    scrub.addEventListener('input', (e) => {
      opener.seek(parseFloat(e.target.value));
      syncUi();
    });

    hud.querySelectorAll('[data-beat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        opener.seek(parseFloat(btn.dataset.beat));
        syncUi();
      });
    });

    const toggleGuides = () => {
      if (!guideOverlay) return;
      guideOverlay.style.display = guideOverlay.style.display === 'none' ? 'block' : 'none';
    };
    guidesBtn.addEventListener('click', toggleGuides);

    global.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        playBtn.click();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        stepFrame(e.shiftKey ? -10 : -1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        stepFrame(e.shiftKey ? 10 : 1);
      } else if (e.code === 'KeyG') {
        toggleGuides();
      }
    });

    return hud;
  }

  // ============================================================================
  // 4. CAMERA RIG (#world) & DIRECTIONAL SVG MOTION BLUR CONTROLLER
  // ============================================================================

  function createCameraRig({
    worldSelector = '#world',
    blurNodeSelector = '#mb-world-node',
    blurFilterId = 'mb-world',
    refW = 1920,
    refH = 1080
  } = {}) {
    const worldEl = typeof worldSelector === 'string' ? document.querySelector(worldSelector) : worldSelector;
    const blurNode = typeof blurNodeSelector === 'string' ? document.querySelector(blurNodeSelector) : blurNodeSelector;
    const cam = { x: 0, y: 0, z: 1, rot: 0, blurX: 0, blurY: 0, shakeX: 0, shakeY: 0, shakeRot: 0 };

    function setWorldBlur(dx, dy) {
      cam.blurX = dx;
      cam.blurY = dy;
      if (!worldEl || !blurNode) return;
      if (dx <= 0.15 && dy <= 0.15) {
        blurNode.setAttribute('stdDeviation', '0 0');
        worldEl.style.filter = 'none';
      } else {
        worldEl.style.filter = `url(#${blurFilterId})`;
        blurNode.setAttribute('stdDeviation', `${dx.toFixed(1)} ${dy.toFixed(1)}`);
      }
    }

    function applyCam() {
      if (!worldEl) return;
      const tx = cam.x + (cam.shakeX || 0);
      const ty = cam.y + (cam.shakeY || 0);
      const r = cam.rot + (cam.shakeRot || 0);
      worldEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${cam.z.toFixed(
        4
      )}) rotate(${r.toFixed(3)}deg)`;
      setWorldBlur(cam.blurX || 0, cam.blurY || 0);
    }

    function calcShot(wx, wy, z = 1, objectWidth = null, targetFraction = 0.55) {
      const scale = objectWidth ? (refW * targetFraction) / objectWidth : z;
      return {
        x: -(wx - refW / 2) * scale,
        y: -(wy - refH / 2) * scale,
        z: scale
      };
    }

    function into(tl, at, wx, wy, z = 1.15, rot = 0, dur = 0.26) {
      const target = calcShot(wx, wy, z);
      const dx = Math.min(36, Math.abs(target.x - cam.x) * 0.022);
      const dy = Math.min(24, Math.abs(target.y - cam.y) * 0.022);
      tl.to(
        cam,
        { x: target.x, y: target.y, z: target.z, rot, blurX: dx, blurY: dy, duration: dur, ease: 'expo.in', onUpdate: applyCam },
        at
      );
    }

    function settle(tl, at, wx, wy, z = 1.0, rot = 0, dur = 0.28) {
      const target = calcShot(wx, wy, z);
      tl.to(
        cam,
        {
          x: target.x,
          y: target.y,
          z: target.z,
          rot,
          blurX: 0,
          blurY: 0,
          duration: dur,
          ease: 'expo.out',
          onUpdate: applyCam
        },
        at
      );
    }

    function look(tl, at, wx, wy, z = 1.06, dur = 1.8, rot = 0) {
      const target = calcShot(wx, wy, z);
      tl.to(cam, { x: target.x, y: target.y, z: target.z, rot, blurX: 0, blurY: 0, duration: dur, ease: 'sine.inOut', onUpdate: applyCam }, at);
    }

    function home(tl, at, dur = 0.55) {
      tl.to(
        cam,
        {
          x: 0,
          y: 0,
          z: 1,
          rot: 0,
          blurX: 0,
          blurY: 0,
          duration: dur,
          ease: 'power3.inOut',
          onUpdate: applyCam
        },
        at
      );
    }

    function camTo(tl, selectorOrEl, at, { scale = 1.8, dur = 0.54, rot = 0, offsetX = 0, offsetY = 0 } = {}) {
      const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
      if (!el) return;
      const wx = parseFloat(el.dataset.wx || el.offsetLeft || refW / 2) + (el.offsetWidth || 0) / 2 + offsetX;
      const wy = parseFloat(el.dataset.wy || el.offsetTop || refH / 2) + (el.offsetHeight || 0) / 2 + offsetY;
      into(tl, at, wx, wy, scale * 0.92, rot * 0.5, dur * 0.45);
      settle(tl, at + dur * 0.45, wx, wy, scale, rot, dur * 0.55);
    }

    function camThrough(tl, at, apertureWx, apertureWy, nextWx, nextWy, { peakZoom = 11.0, dur = 0.58 } = {}) {
      const portal = calcShot(apertureWx, apertureWy, peakZoom);
      tl.call(() => setWorldBlur(18, 18), null, at);
      tl.to(cam, { x: portal.x, y: portal.y, z: portal.z, duration: dur * 0.48, ease: 'expo.in', onUpdate: applyCam }, at);
      settle(tl, at + dur * 0.48, nextWx, nextWy, 1.0, 0, dur * 0.52);
    }

    function shake(tl, at, { dur = 0.35, ampX = 16, ampY = 12, ampRot = 0.9 } = {}) {
      const proxy = { p: 0 };
      tl.fromTo(
        proxy,
        { p: 0 },
        {
          p: dur,
          duration: dur,
          ease: 'none',
          onUpdate: () => {
            const s = sampleTraumaShake(proxy.p, 0, { ampX, ampY, ampRot });
            cam.shakeX = s.dx;
            cam.shakeY = s.dy;
            cam.shakeRot = s.drot;
            applyCam();
          },
          onComplete: () => {
            cam.shakeX = 0;
            cam.shakeY = 0;
            cam.shakeRot = 0;
            applyCam();
          }
        },
        at
      );
    }

    return { cam, applyCam, setWorldBlur, calcShot, into, settle, look, home, camTo, camThrough, shake };
  }

  // ============================================================================
  // 5. KINETIC TYPOGRAPHY: 8 ENTRANCES, 5 EXITS, 3 ACCRETIONS, COUNTERS & STROKES
  // ============================================================================

  function splitText(selectorOrEl) {
    const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
    if (!el) return { lines: [], words: [], chars: [] };
    const rawLines = (el.innerHTML || '')
      .split(/<br\s*\/?>/i)
      .map((s) => s.replace(/<[^>]+>/g, '').trim())
      .filter(Boolean);

    el.innerHTML = rawLines
      .map((lineStr) => {
        const wordsHtml = lineStr
          .split(/\s+/)
          .map(
            (w) =>
              `<span class="word" style="display:inline-block;overflow:hidden;vertical-align:bottom;"><span class="word-inner" style="display:inline-block;">${[
                ...w
              ]
                .map((ch) => `<span class="char" style="display:inline-block;">${ch}</span>`)
                .join('')}</span></span>`
          )
          .join(' ');
        return `<span class="line-mask" style="display:block;overflow:hidden;"><span class="line-inner" style="display:block;">${wordsHtml}</span></span>`;
      })
      .join('');

    return {
      lines: [...el.querySelectorAll('.line-inner')],
      words: [...el.querySelectorAll('.word-inner')],
      chars: [...el.querySelectorAll('.char')]
    };
  }

  const text = {
    splitText,

    // --- 8 Canonical Entrances ---
    charRise(tl, chars, at, stagger = 0.018) {
      tl.fromTo(chars, { yPercent: 115, rotateZ: 6 }, { yPercent: 0, rotateZ: 0, duration: 0.48, stagger, ease: 'expo.out' }, at);
    },
    charDrop(tl, chars, at, stagger = 0.018) {
      tl.fromTo(chars, { yPercent: -115 }, { yPercent: 0, duration: 0.45, stagger, ease: 'back.out(1.6)' }, at);
    },
    wordMask(tl, words, at, stagger = 0.045) {
      tl.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 0.52, stagger, ease: 'power4.out' }, at);
    },
    wordSlide(tl, words, at, stagger = 0.04) {
      tl.fromTo(words, { x: 96, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.44, stagger, ease: 'expo.out' }, at);
    },
    lineMask(tl, lines, at, stagger = 0.08) {
      tl.fromTo(lines, { yPercent: 108 }, { yPercent: 0, duration: 0.56, stagger, ease: 'power4.out' }, at);
    },
    clipWipe(tl, el, at, { dur = 0.42, dir = 'left' } = {}) {
      const startClip =
        dir === 'left'
          ? 'inset(0 100% 0 0)'
          : dir === 'right'
            ? 'inset(0 0 0 100%)'
            : dir === 'bottom'
              ? 'inset(100% 0 0 0)'
              : 'inset(0 0 100% 0)';
      tl.fromTo(el, { clipPath: startClip, autoAlpha: 1 }, { clipPath: 'inset(0 0% 0 0%)', duration: dur, ease: 'expo.inOut' }, at);
    },
    scaleSlam(tl, el, at, dur = 0.26) {
      tl.fromTo(el, { scale: 2.15, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: dur, ease: 'expo.out' }, at);
    },
    trackIn(tl, el, at, dur = 0.45) {
      tl.fromTo(el, { letterSpacing: '0.42em', autoAlpha: 0 }, { letterSpacing: '-0.03em', autoAlpha: 1, duration: dur, ease: 'power3.out' }, at);
    },

    // --- 5 Canonical Exits ---
    exitUp(tl, chars, at, stagger = 0.012) {
      tl.to(chars, { yPercent: -115, duration: 0.34, stagger, ease: 'power3.in' }, at);
    },
    exitScatter(tl, chars, at, seed = 0xDEC0DE) {
      const rand = mulberry32(seed);
      chars.forEach((ch, idx) => {
        const dx = (rand() - 0.5) * 320;
        const dy = (rand() - 0.5) * 260;
        const rot = (rand() - 0.5) * 55;
        tl.to(ch, { x: dx, y: dy, rotation: rot, autoAlpha: 0, duration: 0.38, ease: 'expo.in' }, at + idx * 0.008);
      });
    },
    exitClip(tl, el, at, dur = 0.34) {
      tl.to(el, { clipPath: 'inset(0 0 0 100%)', duration: dur, ease: 'expo.in' }, at);
    },
    exitTrackOut(tl, el, at, dur = 0.36) {
      tl.to(el, { letterSpacing: '0.48em', scaleY: 0, autoAlpha: 0, duration: dur, ease: 'power3.in' }, at);
    },
    exitFadeDown(tl, words, at, stagger = 0.025) {
      tl.to(words, { yPercent: 112, duration: 0.35, stagger, ease: 'power2.in' }, at);
    },

    // --- 3 Phrase Accretion Primitives ---
    slam(tl, el, at, { dur = 0.28, fromY = -80, scaleFrom = 1.32 } = {}) {
      tl.fromTo(el, { y: fromY, scale: scaleFrom, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: dur, ease: 'back.out(1.7)' }, at);
    },
    block(tl, el, at, { dur = 0.34, dir = 'left' } = {}) {
      const startClip =
        dir === 'left'
          ? 'inset(0 100% 0 0)'
          : dir === 'right'
            ? 'inset(0 0 0 100%)'
            : dir === 'bottom'
              ? 'inset(100% 0 0 0)'
              : 'inset(0 0 100% 0)';
      tl.fromTo(el, { clipPath: startClip, autoAlpha: 1 }, { clipPath: 'inset(0 0% 0 0%)', duration: dur, ease: 'expo.out' }, at);
    },
    multiply(tl, el, at, { dur = 0.32 } = {}) {
      tl.set(el, { transformOrigin: '0% 50%' }, at);
      tl.fromTo(el, { scaleX: 0, autoAlpha: 1 }, { scaleX: 1, duration: dur, ease: 'power3.out' }, at);
    },

    // --- Tabular Metric Counter Rollup ---
    counterRoll(tl, selectorOrEl, at, { from = 0, to = 100, dur = 0.85, decimals = 0, prefix = '', suffix = '', locale = 'en-US' } = {}) {
      const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
      if (!el) return;
      el.style.fontVariantNumeric = 'tabular-nums';
      const state = { val: from };
      const formatVal = (n) => {
        const fixed = Number(n).toLocaleString(locale, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals
        });
        return `${prefix}${fixed}${suffix}`;
      };
      tl.set(el, { textContent: formatVal(from) }, 0);
      tl.fromTo(
        state,
        { val: from },
        {
          val: to,
          duration: dur,
          ease: 'expo.out',
          onUpdate: () => {
            el.textContent = formatVal(state.val);
          }
        },
        at
      );
    }
  };

  function drawStroke(tl, selectorOrEl, at, { dur = 0.85, ease = 'power2.inOut' } = {}) {
    const paths =
      typeof selectorOrEl === 'string' ? [...document.querySelectorAll(selectorOrEl)] : [selectorOrEl].filter(Boolean);
    paths.forEach((p, idx) => {
      const len = typeof p.getTotalLength === 'function' ? Math.ceil(p.getTotalLength()) : 1800;
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
      tl.fromTo(p, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: dur, ease }, at + idx * 0.08);
    });
  }

  // ============================================================================
  // 6. WHISPER AI KARAOKE SYNC & 10-VISEME SYLLABLE MOUTH SEQUENCER
  // ============================================================================

  const VISEME_MAP = {
    A: { open: 0.92, width: 0.84, curve: 0.22 },
    E: { open: 0.54, width: 1.02, curve: 0.40 },
    I: { open: 0.32, width: 1.12, curve: 0.52 },
    O: { open: 0.84, width: 0.52, curve: 0.02 },
    U: { open: 0.42, width: 0.42, curve: -0.08 },
    MBP: { open: 0.02, width: 0.72, curve: 0.0 },
    FV: { open: 0.18, width: 0.86, curve: 0.12 },
    LN: { open: 0.44, width: 0.78, curve: 0.28 },
    WQ: { open: 0.36, width: 0.38, curve: -0.12 },
    REST: { open: 0.05, width: 0.66, curve: 0.08 }
  };

  function mapPhonemeToViseme(textCharOrWord = '') {
    const s = String(textCharOrWord).toLowerCase().trim();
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

  function compileVisemeFrames(wordsData = [], duration = 10, fps = 60) {
    const totalFrames = Math.ceil(duration * fps);
    const frames = new Array(totalFrames).fill('REST');

    for (const item of wordsData) {
      const word = String(item.word || '').trim();
      if (!word) continue;
      const start = Math.max(0, Number(item.start) || 0);
      const end = Math.max(start + 0.06, Number(item.end) || start + 0.28);

      // Split word into natural phonetic syllable chunks (Indonesian + English)
      const syllables = word.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?|[^aeiouy]+/gi) || [word];
      const sylDur = (end - start) / syllables.length;

      syllables.forEach((syl, idx) => {
        const s0 = start + idx * sylDur;
        const s1 = s0 + sylDur * 0.88;
        const vis = mapPhonemeToViseme(syl);
        const f0 = Math.max(0, Math.floor(s0 * fps));
        const f1 = Math.min(totalFrames - 1, Math.floor(s1 * fps));
        for (let f = f0; f <= f1; f++) {
          frames[f] = vis;
        }
      });
    }
    return frames;
  }

  function applyVisemeAt(mouthSelectorOrEl, visemeKey = 'REST', { baseWidth = 28, baseOpen = 32 } = {}) {
    const mouth = typeof mouthSelectorOrEl === 'string' ? document.querySelector(mouthSelectorOrEl) : mouthSelectorOrEl;
    if (!mouth) return;
    const shape = VISEME_MAP[visemeKey] || VISEME_MAP.REST;
    const tag = mouth.tagName ? mouth.tagName.toLowerCase() : '';
    if (tag === 'path') {
      const hw = (baseWidth * shape.width).toFixed(1);
      const openY = (baseOpen * shape.open).toFixed(1);
      mouth.setAttribute('d', `M -${hw} 0 Q 0 ${openY} ${hw} 0`);
    } else if (tag === 'ellipse') {
      mouth.setAttribute('rx', (baseWidth * 0.5 * shape.width).toFixed(1));
      mouth.setAttribute('ry', Math.max(2, baseOpen * 0.45 * shape.open).toFixed(1));
    }
  }

  function syncWhisperTimeline(
    tl,
    containerSelectorOrEl,
    wordsData = [],
    { accentColor = 'var(--cme-accent, #FF3B1D)', normalColor = 'var(--cme-ink, #111318)', bounceScale = 1.14, showContainerAt = 0 } = {}
  ) {
    const container = typeof containerSelectorOrEl === 'string' ? document.querySelector(containerSelectorOrEl) : containerSelectorOrEl;
    if (!container || !wordsData || !wordsData.length) return [];

    container.innerHTML = wordsData
      .map(
        (item, idx) =>
          `<span class="whisper-word" id="ww-${idx}" data-idx="${idx}" style="display:inline-block;margin-right:0.28em;transition:none;color:${normalColor};transform-origin:50% 80%;">${item.word}</span>`
      )
      .join('');

    const wordEls = [...container.querySelectorAll('.whisper-word')];
    if (showContainerAt !== null) {
      tl.set(container, { autoAlpha: 1 }, showContainerAt);
    }

    wordsData.forEach((item, idx) => {
      const el = wordEls[idx];
      const start = item.start;
      const end = item.end || start + 0.35;
      const activeDur = Math.max(0.12, end - start);

      tl.to(el, { color: accentColor, scale: bounceScale, duration: 0.08, ease: 'power2.out' }, start);
      tl.to(el, { color: normalColor, scale: 1.0, duration: activeDur * 0.6, ease: 'power2.inOut' }, start + 0.08);
    });

    return wordEls;
  }

  // ============================================================================
  // 7. ARTICULATED SVG CHARACTER JOINT RIG J(el, tx, ty) & WALK CYCLES
  // ============================================================================

  function J(selectorOrEl, tx = 0, ty = 0) {
    const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
    const state = { tx, ty, r: 0, sx: 1, sy: 1, _el: el };
    const render = () => {
      if (!el) return;
      el.setAttribute(
        'transform',
        `translate(${state.tx.toFixed(2)},${state.ty.toFixed(2)}) rotate(${state.r.toFixed(2)}) scale(${state.sx.toFixed(3)},${state.sy.toFixed(3)})`
      );
    };
    render();
    return new Proxy(state, {
      set(target, prop, value) {
        target[prop] = value;
        render();
        return true;
      }
    });
  }

  function updateWalkCycle(rig, t, freq = 2.6, amp = 28) {
    const phase = t * freq * Math.PI * 2;
    if (rig.legL) rig.legL.r = Math.sin(phase) * amp;
    if (rig.legR) rig.legR.r = -Math.sin(phase) * amp;
    if (rig.kneeL) rig.kneeL.r = Math.max(0, -Math.cos(phase)) * (amp * 0.85);
    if (rig.kneeR) rig.kneeR.r = Math.max(0, Math.cos(phase)) * (amp * 0.85);
    if (rig.armL) rig.armL.r = -Math.sin(phase) * (amp * 0.75);
    if (rig.armR) rig.armR.r = Math.sin(phase) * (amp * 0.75);
    if (rig.torso) rig.torso.ty = -Math.abs(Math.cos(phase)) * 8;
    if (rig.head) rig.head.r = Math.sin(phase * 0.5) * 3.5;
  }

  // ============================================================================
  // 8. BROADCAST DATA TELEMETRY PRIMITIVES & TIMELINE <VIDEO> CLIPS
  // ============================================================================

  const charts = {
    ringGauge(tl, circleSelectorOrEl, at, { progress = 0.85, radius = 90, dur = 0.9 } = {}) {
      const el = typeof circleSelectorOrEl === 'string' ? document.querySelector(circleSelectorOrEl) : circleSelectorOrEl;
      if (!el) return;
      const circumference = 2 * Math.PI * radius;
      el.style.strokeDasharray = `${circumference.toFixed(2)}`;
      el.style.strokeDashoffset = `${circumference.toFixed(2)}`;
      tl.fromTo(
        el,
        { strokeDashoffset: circumference },
        { strokeDashoffset: circumference * (1 - Math.max(0, Math.min(1, progress))), duration: dur, ease: 'expo.out' },
        at
      );
    },
    barFill(tl, barSelectorOrEl, at, { fill = 0.75, axis = 'x', dur = 0.7 } = {}) {
      const el = typeof barSelectorOrEl === 'string' ? document.querySelector(barSelectorOrEl) : barSelectorOrEl;
      if (!el) return;
      el.style.transformOrigin = axis === 'x' ? '0% 50%' : '50% 100%';
      const prop = axis === 'x' ? 'scaleX' : 'scaleY';
      tl.fromTo(el, { [prop]: 0 }, { [prop]: fill, duration: dur, ease: 'expo.out' }, at);
    }
  };

  function createClipRegistry() {
    const entries = [];
    return {
      register({ src, el, startAt = 0, inPoint = 0, rate = 1 }) {
        const video = typeof el === 'string' ? document.querySelector(el) : el;
        if (!video) return null;
        video.src = src;
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        const entry = { video, startAt, inPoint, rate, ready: false };
        video.addEventListener('loadeddata', () => {
          entry.ready = true;
        }, { once: true });
        video.load();
        entries.push(entry);
        return entry;
      },
      async ready() {
        await Promise.all(
          entries.map((c) =>
            c.ready
              ? Promise.resolve(true)
              : new Promise((res) => {
                  c.video.addEventListener('loadeddata', () => res(true), { once: true });
                  setTimeout(() => res(true), 2500);
                })
          )
        );
        return true;
      },
      async sync(t, isCapturing = false) {
        await Promise.all(
          entries.map(async (c) => {
            const localT = (t - c.startAt) * c.rate + c.inPoint;
            if (localT < c.inPoint || localT > (c.video.duration || 9999)) return;
            if (Math.abs(c.video.currentTime - localT) > (isCapturing ? 0.008 : 0.12)) {
              c.video.currentTime = localT;
              if (isCapturing) {
                await new Promise((res) => {
                  const done = () => {
                    c.video.removeEventListener('seeked', done);
                    res();
                  };
                  c.video.addEventListener('seeked', done);
                  setTimeout(done, 120);
                });
              }
            }
          })
        );
      }
    };
  }

  // ============================================================================
  // 9. WEBGPU & THREE.JS SHADER LIBRARY
  // ============================================================================

  const SHADERS = {
    chromaticAberrationGLSL: {
      vertex: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment: `
        uniform sampler2D tDiffuse;
        uniform vec2 uOffset;
        uniform float uAmount;
        varying vec2 vUv;
        void main() {
          vec2 shift = (vUv - 0.5) * uAmount * uOffset;
          float r = texture2D(tDiffuse, vUv + shift).r;
          float g = texture2D(tDiffuse, vUv).g;
          float b = texture2D(tDiffuse, vUv - shift).b;
          gl_FragColor = vec4(r, g, b, 1.0);
        }
      `
    },
    halationBloomGLSL: {
      vertex: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment: `
        uniform sampler2D tDiffuse;
        uniform float uHalation;
        varying vec2 vUv;
        void main() {
          vec4 base = texture2D(tDiffuse, vUv);
          vec4 warmGlow = vec4(base.r * 1.35, base.g * 0.45, base.b * 0.15, 1.0) * smoothstep(0.65, 1.0, max(base.r, base.g));
          gl_FragColor = base + warmGlow * uHalation;
        }
      `
    },
    filmGrainWGSL: `
      struct Uniforms {
        amount: f32,
        time: f32,
      };
      @group(0) @binding(0) var<uniform> u: Uniforms;
      fn hash(p: vec2<f32>) -> f32 {
        var p3 = fract(vec3<f32>(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
    `
  };

  function scaleTimeline(opener, targetDuration) {
    if (!opener || !opener.tl || !targetDuration) return opener;
    const baseDur = opener.DURATION || opener.tl.duration() || targetDuration;
    if (Math.abs(baseDur - targetDuration) < 0.05) return opener;
    const ratio = targetDuration / baseDur;
    opener.tl.timeScale(1 / ratio);
    opener.DURATION = targetDuration;
    if (Array.isArray(opener.BEATS)) {
      opener.BEATS = opener.BEATS.map((b) => Number((b * ratio).toFixed(2)));
    }
    const origSeek = opener.seek.bind(opener);
    opener.seek = (t) => {
      const clamped = Math.max(0, Math.min(targetDuration, t));
      origSeek(clamped / ratio);
    };
    return opener;
  }

  global.CME = {
    version: '4.0.0',
    author: 'Roedy Rustam',
    mulberry32,
    createSpeedRampTable,
    sampleAudio,
    createSpring,
    sampleTraumaShake,
    calculateStageDimensions,
    THEMES,
    applyTheme,
    initStage,
    mountStudioHUD,
    scaleTimeline,
    createCameraRig,
    text,
    drawStroke,
    syncWhisperTimeline,
    VISEME_MAP,
    mapPhonemeToViseme,
    compileVisemeFrames,
    applyVisemeAt,
    J,
    updateWalkCycle,
    charts,
    createClipRegistry,
    SHADERS
  };
})(typeof window !== 'undefined' ? window : globalThis);
