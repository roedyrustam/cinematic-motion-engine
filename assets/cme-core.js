/**
 * Cinematic Motion Engine v7.0 (Pro Broadcast Motion Graphics, Storyboard IR & Studio Suite) — Universal Deterministic Runtime SDK (cme-core.js)
 * Author: Roedy Rustam
 * License: MIT
 *
 * Provides:
 *   1. 100% frame-deterministic math primitives: Mulberry32 PRNG, monotonic Speed-Ramp integral D(t), damped trauma shake, quantizeTime
 *   2. 16 Curated Broadcast Style Direction palettes + Brand Kit override + CSS custom property bridge (--cme-bg, --cme-ink, etc.)
 *   3. Multi-Aspect Ratio Stage & Studio HUD controller (16:9, 9:16, 1:1, 4:5, ?clean=1, ?studio=1, synced audio playback, safe-zones)
 *   4. Deterministic #world Camera Rig (into, settle, look, home, camTo, camThrough), 2.5D Multi-Plane Parallax & Three.js Camera Sync
 *   5. Complete 8 Canonical Text Entrances + 5 Canonical Exits + 3 Phrase Accretions + Tabular Counter Roll + SVG Stroke Draw
 *   6. Whisper AI word-level karaoke + Viral Short-Form Chunked Captions + Multi-Speaker Co-Articulated 10-Viseme Sequencer
 *   7. Pro 2D Character Rigging: J(el, tx, ty), 2-Bone Analytical IK (solveIK), Eye Look-At, Squash & Stretch, Anticipation & Follow-Through
 *   8. Cinematic Scene Transitions (shapeWipe, irisWipe, flashCut, chromaticPulse)
 *   9. Broadcast Data & Motion Graphics Library (ringGauge, barFill, splineArea, nodeFlow, calloutLine, bentoCardTilt, stampPop)
 *  10. Timeline-locked <video> clip() synchronization & WebGPU / WebGL2 Shader Uniform Helpers
 *  11. Standardized window.OPENER v7.0 headless frame-capture contract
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
  // 2. MULTI-ASPECT RATIO GEOMETRY & 16 BROADCAST STYLE DIRECTION PALETTES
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
      name: 'Kinetic Swiss Grid',
      bg: '#EFECE4',
      bgAlt: '#E6E1D5',
      surface: '#FFFFFF',
      surfaceGlass: 'rgba(255, 255, 255, 0.85)',
      ink: '#0B0D12',
      muted: '#4B5260',
      accent: '#FF3300',
      secondary: '#0047FF',
      highlight: '#FFE14D',
      grid: 'rgba(11, 13, 18, 0.11)',
      border: 'rgba(11, 13, 18, 0.22)',
      glow: 'rgba(255, 51, 0, 0.16)',
      radius: '2px',
      shadow: '0 8px 24px rgba(11, 13, 18, 0.08)',
      fontDisplay: "'Bricolage Grotesque', 'Geist', sans-serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'swiss-matte',
      motion: { stiffness: 180, damping: 22, steppedFps: 0 }
    },
    'kartun-kolase': {
      name: 'Tactile Paper Cutout',
      bg: '#E8DFCE',
      bgAlt: '#DDD1BC',
      surface: '#FFFDF8',
      surfaceGlass: 'rgba(255, 253, 248, 0.92)',
      ink: '#161513',
      muted: '#57534E',
      accent: '#DC2626',
      secondary: '#1B4DFF',
      highlight: '#FFDF38',
      grid: 'rgba(22, 21, 19, 0.16)',
      border: '#161513',
      glow: 'rgba(255, 223, 56, 0.35)',
      radius: '2px',
      shadow: '8px 10px 0 #161513',
      fontDisplay: "'Fraunces', serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'paper-halftone',
      motion: { stiffness: 210, damping: 18, steppedFps: 12 }
    },
    'jurnalisme-visual': {
      name: 'Vox Archival Documentary',
      bg: '#F6F0E4',
      bgAlt: '#ECE3D2',
      surface: '#FFFDF9',
      surfaceGlass: 'rgba(255, 253, 249, 0.9)',
      ink: '#121419',
      muted: '#4B5563',
      accent: '#C81E1E',
      secondary: '#1E40AF',
      highlight: '#FFE042',
      grid: 'rgba(18, 20, 25, 0.07)',
      border: 'rgba(18, 20, 25, 0.2)',
      glow: 'rgba(255, 224, 66, 0.3)',
      radius: '3px',
      shadow: '4px 6px 0 rgba(18, 20, 25, 0.85)',
      fontDisplay: "'Instrument Serif', Georgia, serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'newsprint',
      motion: { stiffness: 150, damping: 20, steppedFps: 0 }
    },
    'katalog-putih': {
      name: 'Industrial Studio Cyclorama',
      bg: '#F5F7FA',
      bgAlt: '#E9EEF5',
      surface: '#FFFFFF',
      surfaceGlass: 'rgba(255, 255, 255, 0.82)',
      ink: '#0D1117',
      muted: '#475569',
      accent: '#FF4500',
      secondary: '#2563EB',
      highlight: '#DCFCE7',
      grid: 'rgba(13, 17, 23, 0.06)',
      border: 'rgba(13, 17, 23, 0.14)',
      glow: 'rgba(37, 99, 235, 0.14)',
      radius: '12px',
      shadow: '0 20px 44px rgba(13, 17, 23, 0.09)',
      fontDisplay: "'Geist', 'Inter', sans-serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'studio-vignette',
      motion: { stiffness: 140, damping: 18, steppedFps: 0 }
    },
    'sketsa-vintage': {
      name: 'Cyanotype Patent Blueprint',
      bg: '#091D34',
      bgAlt: '#0E2948',
      surface: '#113052',
      surfaceGlass: 'rgba(17, 48, 82, 0.78)',
      ink: '#F2EEE4',
      muted: '#93C5FD',
      accent: '#38BDF8',
      secondary: '#FBBF24',
      highlight: 'rgba(56, 189, 248, 0.25)',
      grid: 'rgba(56, 189, 248, 0.15)',
      border: 'rgba(242, 238, 228, 0.35)',
      glow: 'rgba(56, 189, 248, 0.24)',
      radius: '2px',
      shadow: '0 10px 28px rgba(4, 12, 24, 0.45)',
      fontDisplay: "'Instrument Serif', Georgia, serif",
      fontBody: "'Shantell Sans', cursive",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'blueprint-grain',
      motion: { stiffness: 130, damping: 16, steppedFps: 15 }
    },
    'kartun-panggung': {
      name: 'Cel-Shaded Living 2.5D Stage',
      bg: '#7EC8E3',
      bgAlt: '#FFE5B4',
      surface: '#FFF9EC',
      surfaceGlass: 'rgba(255, 249, 236, 0.92)',
      ink: '#162C46',
      muted: '#3D6B8E',
      accent: '#E63946',
      secondary: '#FFB703',
      highlight: '#FFE5B4',
      grid: 'rgba(22, 44, 70, 0.05)',
      border: '#162C46',
      glow: 'rgba(255, 183, 3, 0.38)',
      radius: '14px',
      shadow: '0 10px 24px rgba(22, 44, 70, 0.18)',
      fontDisplay: "'Geist', 'Inter', sans-serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'sun-haze',
      motion: { stiffness: 190, damping: 13, steppedFps: 0 }
    },
    'bauhaus-geo': {
      name: 'Bauhaus Constructivist Print',
      bg: '#F2E7D3',
      bgAlt: '#E7D8BE',
      surface: '#FFFDF7',
      surfaceGlass: 'rgba(255, 253, 247, 0.9)',
      ink: '#111215',
      muted: '#52525B',
      accent: '#E02E24',
      secondary: '#1746D1',
      highlight: '#F5B700',
      grid: 'rgba(17, 18, 21, 0.09)',
      border: '#111215',
      glow: 'rgba(224, 46, 36, 0.2)',
      radius: '0px',
      shadow: '6px 6px 0 #111215',
      fontDisplay: "'Bricolage Grotesque', 'Geist', sans-serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'linen-grain',
      motion: { stiffness: 220, damping: 24, steppedFps: 0 }
    },
    'brutalist-telemetry': {
      name: 'Obsidian Phosphor Terminal',
      bg: '#07090C',
      bgAlt: '#0E1219',
      surface: '#11151E',
      surfaceGlass: 'rgba(17, 21, 30, 0.85)',
      ink: '#F4EFE6',
      muted: '#94A3B8',
      accent: '#D4FF33',
      secondary: '#FF5500',
      highlight: 'rgba(212, 255, 51, 0.22)',
      grid: 'rgba(212, 255, 51, 0.09)',
      border: 'rgba(212, 255, 51, 0.35)',
      glow: 'rgba(212, 255, 51, 0.28)',
      radius: '0px',
      shadow: '0 0 24px rgba(212, 255, 51, 0.14)',
      fontDisplay: "'Geist Mono', 'JetBrains Mono', monospace",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'crt-scanline',
      motion: { stiffness: 260, damping: 22, steppedFps: 0 }
    },
    'editorial-film': {
      name: '35mm Kodak Halation Cinema',
      bg: '#100C0A',
      bgAlt: '#241510',
      surface: '#1A1411',
      surfaceGlass: 'rgba(26, 20, 17, 0.78)',
      ink: '#F5ECE0',
      muted: '#B5A898',
      accent: '#FF5A28',
      secondary: '#E2C9A8',
      highlight: 'rgba(255, 90, 40, 0.26)',
      grid: 'rgba(245, 236, 224, 0.06)',
      border: 'rgba(245, 236, 224, 0.22)',
      glow: 'rgba(255, 90, 40, 0.42)',
      radius: '4px',
      shadow: '0 24px 48px rgba(0, 0, 0, 0.6)',
      fontDisplay: "'Instrument Serif', Georgia, serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'film-halation',
      motion: { stiffness: 95, damping: 18, steppedFps: 0 }
    },
    'isometric-blueprint': {
      name: 'Midnight CAD Data Rails',
      bg: '#07101F',
      bgAlt: '#0D1C36',
      surface: '#101D34',
      surfaceGlass: 'rgba(16, 29, 52, 0.82)',
      ink: '#E2E8F0',
      muted: '#94A3B8',
      accent: '#38BDF8',
      secondary: '#6366F1',
      highlight: 'rgba(56, 189, 248, 0.22)',
      grid: 'rgba(56, 189, 248, 0.12)',
      border: 'rgba(56, 189, 248, 0.36)',
      glow: 'rgba(56, 189, 248, 0.32)',
      radius: '6px',
      shadow: '0 16px 36px rgba(4, 10, 24, 0.55)',
      fontDisplay: "'Geist', 'Inter', sans-serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'iso-grid',
      motion: { stiffness: 160, damping: 20, steppedFps: 0 }
    },
    'spatial-optics': {
      name: 'Spatial Liquid Glass 2026',
      bg: '#080C18',
      bgAlt: '#1A1642',
      surface: '#141B2E',
      surfaceGlass: 'rgba(255, 255, 255, 0.08)',
      ink: '#F8FAFC',
      muted: '#94A3B8',
      accent: '#38BDF8',
      secondary: '#C084FC',
      highlight: 'rgba(192, 132, 252, 0.26)',
      grid: 'rgba(248, 250, 252, 0.06)',
      border: 'rgba(255, 255, 255, 0.28)',
      glow: 'rgba(56, 189, 248, 0.38)',
      radius: '18px',
      shadow: '0 24px 60px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.42)',
      fontDisplay: "'Geist', 'Inter', sans-serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'liquid-glass',
      motion: { stiffness: 115, damping: 16, steppedFps: 0 }
    },
    'data-sculpture': {
      name: 'Kinetic 3D Data Monoliths',
      bg: '#0A0C12',
      bgAlt: '#141724',
      surface: '#161A26',
      surfaceGlass: 'rgba(22, 26, 38, 0.85)',
      ink: '#F4EFE6',
      muted: '#9CA3AF',
      accent: '#D4FF33',
      secondary: '#A855F7',
      highlight: 'rgba(212, 255, 51, 0.22)',
      grid: 'rgba(244, 239, 230, 0.08)',
      border: 'rgba(244, 239, 230, 0.18)',
      glow: 'rgba(168, 85, 247, 0.35)',
      radius: '8px',
      shadow: '0 20px 44px rgba(0, 0, 0, 0.55)',
      fontDisplay: "'Bricolage Grotesque', 'Geist', sans-serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'monolith-glow',
      motion: { stiffness: 175, damping: 17, steppedFps: 0 }
    },
    'risograph-zine': {
      name: 'Risograph Indie Overprint',
      bg: '#F7F1E5',
      bgAlt: '#EDE4D1',
      surface: '#FFFBF2',
      surfaceGlass: 'rgba(255, 251, 242, 0.92)',
      ink: '#18171C',
      muted: '#524E5B',
      accent: '#FF3E9D',
      secondary: '#00A99D',
      highlight: '#FFD43B',
      grid: 'rgba(24, 23, 28, 0.09)',
      border: '#18171C',
      glow: 'rgba(255, 62, 157, 0.28)',
      radius: '4px',
      shadow: '6px 6px 0 #00A99D',
      fontDisplay: "'Fraunces', serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'risograph',
      motion: { stiffness: 200, damping: 16, steppedFps: 12 }
    },
    'bento-saas-pro': {
      name: 'Linear / Stripe Keynote Pro',
      bg: '#09090B',
      bgAlt: '#13131A',
      surface: '#121216',
      surfaceGlass: 'rgba(24, 24, 30, 0.72)',
      ink: '#FAFAFA',
      muted: '#A1A1AA',
      accent: '#6366F1',
      secondary: '#22D3EE',
      highlight: 'rgba(99, 102, 241, 0.24)',
      grid: 'rgba(255, 255, 255, 0.05)',
      border: 'rgba(255, 255, 255, 0.12)',
      glow: 'rgba(99, 102, 241, 0.34)',
      radius: '14px',
      shadow: '0 20px 48px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
      fontDisplay: "'Geist', 'Inter', sans-serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'spotlight',
      motion: { stiffness: 150, damping: 21, steppedFps: 0 }
    },
    'liquid-chrome': {
      name: 'Y3K Liquid Chrome Metallic',
      bg: '#06070B',
      bgAlt: '#151926',
      surface: '#11141F',
      surfaceGlass: 'rgba(255, 255, 255, 0.09)',
      ink: '#F8FAFC',
      muted: '#94A3B8',
      accent: '#E2E8F0',
      secondary: '#F472B6',
      highlight: 'rgba(56, 189, 248, 0.25)',
      grid: 'rgba(226, 232, 240, 0.07)',
      border: 'rgba(226, 232, 240, 0.32)',
      glow: 'rgba(244, 114, 182, 0.32)',
      radius: '20px',
      shadow: '0 24px 52px rgba(0, 0, 0, 0.65), inset 0 1px 1px rgba(255, 255, 255, 0.5)',
      fontDisplay: "'Bricolage Grotesque', 'Geist', sans-serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'chrome-sheen',
      motion: { stiffness: 130, damping: 14, steppedFps: 0 }
    },
    'anime-cel-cinema': {
      name: 'Golden-Hour Cel Cinema',
      bg: '#1B2845',
      bgAlt: '#4A2C40',
      surface: '#243456',
      surfaceGlass: 'rgba(36, 52, 86, 0.78)',
      ink: '#FFF9F0',
      muted: '#CBD5E1',
      accent: '#FF6B4A',
      secondary: '#FFD166',
      highlight: 'rgba(255, 209, 102, 0.28)',
      grid: 'rgba(255, 249, 240, 0.06)',
      border: 'rgba(255, 209, 102, 0.45)',
      glow: 'rgba(255, 107, 74, 0.45)',
      radius: '12px',
      shadow: '0 16px 36px rgba(10, 14, 28, 0.5)',
      fontDisplay: "'Geist', 'Inter', sans-serif",
      fontBody: "'Geist', 'Inter', sans-serif",
      fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
      texture: 'cel-cinema',
      motion: { stiffness: 165, damping: 15, steppedFps: 0 }
    }
  };

  function quantizeTime(t, steppedFps = 0) {
    const safeT = Math.max(0, Number(t) || 0);
    if (!steppedFps || steppedFps <= 0) return safeT;
    return Math.floor(safeT * steppedFps) / steppedFps;
  }

  function applyTheme(styleId) {
    const theme = THEMES[styleId];
    if (!theme || typeof document === 'undefined') return null;
    const root = document.documentElement;
    root.dataset.cmeTheme = styleId;
    root.dataset.cmeTexture = theme.texture || 'none';
    root.style.setProperty('--cme-bg', theme.bg);
    root.style.setProperty('--cme-bg-alt', theme.bgAlt || theme.bg);
    root.style.setProperty('--cme-surface', theme.surface);
    root.style.setProperty('--cme-surface-glass', theme.surfaceGlass || theme.surface);
    root.style.setProperty('--cme-ink', theme.ink);
    root.style.setProperty('--cme-muted', theme.muted);
    root.style.setProperty('--cme-accent', theme.accent);
    root.style.setProperty('--cme-secondary', theme.secondary);
    root.style.setProperty('--cme-highlight', theme.highlight);
    root.style.setProperty('--cme-grid', theme.grid);
    root.style.setProperty('--cme-border', theme.border || theme.grid);
    root.style.setProperty('--cme-glow', theme.glow || theme.highlight);
    root.style.setProperty('--cme-radius', theme.radius || '8px');
    root.style.setProperty('--cme-shadow', theme.shadow || 'none');
    root.style.setProperty('--cme-font-display', theme.fontDisplay || "'Bricolage Grotesque', 'Geist', sans-serif");
    root.style.setProperty('--cme-font-body', theme.fontBody || "'Geist', 'Inter', sans-serif");
    root.style.setProperty('--cme-font-mono', theme.fontMono || "'Geist Mono', 'JetBrains Mono', monospace");
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      global.dispatchEvent(new global.CustomEvent('cme:themechange', { detail: { styleId, theme } }));
    }
    return theme;
  }

  function getActiveTheme() {
    const id = (typeof document !== 'undefined' && document.documentElement?.dataset?.cmeTheme) || 'swiss-grid';
    return { id, ...(THEMES[id] || THEMES['swiss-grid']) };
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeSvg(svgMarkup) {
    return String(svgMarkup || '')
      .replace(/<script\b[\s\S]*?<\/script>/gi, '')
      .replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript\s*:/gi, '');
  }

  function applyBrandKit(brand = {}) {
    if (!brand || typeof document === 'undefined') return null;
    const root = document.documentElement;
    const colors = brand.colors || {};
    const colorMap = {
      bg: '--cme-bg',
      bgAlt: '--cme-bg-alt',
      surface: '--cme-surface',
      surfaceGlass: '--cme-surface-glass',
      ink: '--cme-ink',
      muted: '--cme-muted',
      accent: '--cme-accent',
      secondary: '--cme-secondary',
      highlight: '--cme-highlight',
      grid: '--cme-grid',
      border: '--cme-border'
    };
    for (const [k, cssVar] of Object.entries(colorMap)) {
      if (colors[k]) root.style.setProperty(cssVar, colors[k]);
    }
    const fonts = brand.fonts || {};
    if (fonts.display) root.style.setProperty('--cme-font-display', fonts.display);
    if (fonts.body) root.style.setProperty('--cme-font-body', fonts.body);
    if (fonts.mono) root.style.setProperty('--cme-font-mono', fonts.mono);

    if (brand.logoSvg) {
      const stageEl = document.getElementById('stage');
      if (stageEl) {
        let wm = document.getElementById('cme-brand-watermark');
        if (!wm) {
          wm = document.createElement('div');
          wm.id = 'cme-brand-watermark';
          wm.style.cssText =
            'position:absolute;top:44px;right:54px;z-index:920;pointer-events:none;opacity:0.9;display:flex;align-items:center;gap:12px;';
          stageEl.appendChild(wm);
        }
        wm.innerHTML = sanitizeSvg(brand.logoSvg);
      }
    }
    return brand;
  }

  /**
   * Deterministically mounts a style-appropriate atmospheric material overlay inside `#stage`
   * (film halation, CRT scanlines, risograph dot grain, studio spotlight, paper texture, etc.)
   */
  function mountAtmosphere(styleId, stageEl = null) {
    if (typeof document === 'undefined') return null;
    const target = stageEl || document.getElementById('stage');
    if (!target) return null;
    const theme = THEMES[styleId] || THEMES[document.documentElement.dataset.cmeTheme] || THEMES['swiss-grid'];
    let layer = target.querySelector('#cme-atmosphere-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'cme-atmosphere-layer';
      layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:900;overflow:hidden;';
      target.appendChild(layer);
    }

    const tex = theme.texture || 'none';
    if (tex === 'crt-scanline') {
      layer.style.background =
        'repeating-linear-gradient(0deg, rgba(212,255,51,0.03) 0px, rgba(212,255,51,0.03) 1px, transparent 1px, transparent 4px), radial-gradient(circle at 50% 50%, transparent 55%, rgba(0,0,0,0.45) 100%)';
    } else if (tex === 'film-halation') {
      layer.style.background =
        'radial-gradient(circle at 82% 18%, rgba(255,90,40,0.22), transparent 52%), radial-gradient(circle at 50% 50%, transparent 48%, rgba(0,0,0,0.55) 100%)';
    } else if (tex === 'liquid-glass' || tex === 'chrome-sheen') {
      layer.style.background =
        `radial-gradient(circle at 78% 22%, ${theme.glow}, transparent 48%), radial-gradient(circle at 18% 82%, rgba(56,189,248,0.16), transparent 46%)`;
    } else if (tex === 'spotlight') {
      layer.style.background =
        `radial-gradient(ellipse 70% 45% at 50% 0%, ${theme.glow}, transparent 65%)`;
    } else if (tex === 'paper-halftone' || tex === 'risograph') {
      layer.style.background =
        'radial-gradient(rgba(20,20,19,0.07) 1px, transparent 1px), radial-gradient(circle at 50% 50%, transparent 65%, rgba(20,16,10,0.08) 100%)';
      layer.style.backgroundSize = '14px 14px, 100% 100%';
    } else if (tex === 'cel-cinema' || tex === 'sun-haze') {
      layer.style.background =
        'radial-gradient(circle at 84% 16%, rgba(255,209,102,0.24), transparent 48%)';
    } else if (tex === 'studio-vignette') {
      layer.style.background =
        'radial-gradient(circle at 50% 45%, transparent 58%, rgba(13,17,23,0.06) 100%)';
    } else {
      layer.style.background = 'none';
    }
    return layer;
  }

  /**
   * Plans camera beat transition windows directly from `analyze-audio.mjs` PARA/SEG breath silences.
   */
  function planBeatsFromVO(PARA = [], SEG = [], { duration = 10 } = {}) {
    if (!Array.isArray(PARA) || PARA.length === 0) {
      return [0.2, Number((duration * 0.35).toFixed(2)), Number((duration * 0.7).toFixed(2))];
    }
    return PARA.map((p, idx) => {
      if (idx === 0) return Number(Math.max(0.15, p.start).toFixed(2));
      const prevEnd = PARA[idx - 1].end;
      const midBreath = prevEnd + Math.max(0.08, (p.start - prevEnd) * 0.45);
      return Number(midBreath.toFixed(2));
    });
  }

  // ============================================================================
  // 3. UNIVERSAL STAGE CONTROLLER, MULTI-RATIO REFLOW & STUDIO HUD (?studio=1)
  // ============================================================================

  function initStage({
    stageSelector = '#stage',
    safeSelector = '#safe-wrap',
    defaultRatio = '16x9',
    nativeRatio = '16x9',
    defaultTheme = null
  } = {}) {
    const params = new URLSearchParams(global.location ? global.location.search : '');
    const isClean = params.get('clean') === '1';
    const isDebug = params.get('debug') === '1' || params.get('studio') === '1';
    const ratio = params.get('ratio') || defaultRatio;
    const themeParam = params.get('theme') || params.get('style') || defaultTheme;

    if (themeParam) applyTheme(themeParam);

    const dims = calculateStageDimensions(ratio);
    if (ratio === nativeRatio) dims.worldScale = 1.0;
    const stageEl = typeof document !== 'undefined' ? document.querySelector(stageSelector) : null;
    if (themeParam && stageEl) mountAtmosphere(themeParam, stageEl);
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

  function mountStudioHUD(opener, { beats = [], audioSrc = null } = {}) {
    if (typeof document === 'undefined' || !opener) return null;
    const params = new URLSearchParams(global.location ? global.location.search : '');
    if (params.get('clean') === '1') return null;
    if (params.get('debug') !== '1' && params.get('studio') !== '1') return null;

    // Hide legacy #debug-bar and replace any prior HUD instance to avoid duplicates
    const legacyBar = document.getElementById('debug-bar');
    if (legacyBar) legacyBar.style.display = 'none';
    const existingHud = document.getElementById('debug-studio-hud');
    if (existingHud) {
      if (typeof existingHud._cmeCleanup === 'function') existingHud._cmeCleanup();
      existingHud.remove();
    }

    const stageEl = document.getElementById('stage');
    const dims = calculateStageDimensions(opener.RATIO || '16x9');
    const resolvedAudioSrc = audioSrc || opener.AUDIO_URL || params.get('audio') || null;
    let audioEl = null;
    if (resolvedAudioSrc) {
      audioEl = document.getElementById('debug-hud-audio');
      if (!audioEl) {
        audioEl = document.createElement('audio');
        audioEl.id = 'debug-hud-audio';
        audioEl.preload = 'auto';
        audioEl.src = resolvedAudioSrc;
        audioEl.style.display = 'none';
        document.body.appendChild(audioEl);
      }
    }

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
      z-index:9999;font-family:'Geist Mono','JetBrains Mono',monospace;font-size:12px;color:#F4EFE6;
      backdrop-filter:blur(8px);
    `;

    const beatButtons = (beats.length ? beats : opener.BEATS || [])
      .slice(0, 8)
      .map(
        (b, i) =>
          `<button data-beat="${b}" style="background:#1A1F2B;border:1px solid rgba(244,239,230,0.2);color:#D4FF33;padding:3px 7px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px;">B${i + 1
          }</button>`
      )
      .join('');

    const activeThemeId = document.documentElement.dataset.cmeTheme || 'swiss-grid';
    const themeOptions = Object.keys(THEMES)
      .map(
        (id) =>
          `<option value="${id}"${id === activeThemeId ? ' selected' : ''}>${id}</option>`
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
      <select id="debug-hud-theme" title="Live Style Switcher (16 Styles)" style="background:#1A1F2B;border:1px solid rgba(244,239,230,0.25);color:#F4EFE6;padding:4px 6px;border-radius:4px;font-family:inherit;font-size:11px;cursor:pointer;">${themeOptions}</select>
      ${audioEl ? '<button id="debug-hud-mute" title="Mute/Unmute Audio (M)" style="background:none;border:1px solid rgba(56,189,248,0.45);color:#38BDF8;padding:4px 8px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px;">VOL</button>' : ''}
      <button id="debug-hud-guides" title="Toggle Safe Zone (G)" style="background:none;border:1px solid rgba(212,255,51,0.45);color:#D4FF33;padding:4px 8px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:11px;">SAFE</button>
    `;
    document.body.appendChild(hud);

    const playBtn = hud.querySelector('#debug-hud-play');
    const scrub = hud.querySelector('#debug-hud-scrub');
    const timeLabel = hud.querySelector('#debug-hud-time');
    const guidesBtn = hud.querySelector('#debug-hud-guides');
    const muteBtn = hud.querySelector('#debug-hud-mute');
    const themeSelect = hud.querySelector('#debug-hud-theme');
    if (themeSelect) {
      themeSelect.addEventListener('change', (e) => {
        applyTheme(e.target.value);
        mountAtmosphere(e.target.value, stageEl);
      });
    }

    const syncAudioTime = (t) => {
      if (!audioEl) return;
      if (Math.abs((audioEl.currentTime || 0) - t) > 0.08) {
        try {
          audioEl.currentTime = Math.max(0, Math.min(opener.DURATION, t));
        } catch {
          // ignore unbuffered audio seek
        }
      }
    };

    if (muteBtn && audioEl) {
      muteBtn.addEventListener('click', () => {
        audioEl.muted = !audioEl.muted;
        muteBtn.textContent = audioEl.muted ? 'MUTE' : 'VOL';
      });
    }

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
      if (opener.tl.paused()) {
        opener.tl.play();
        if (audioEl) {
          syncAudioTime(opener.tl.time());
          audioEl.play().catch(() => {});
        }
      } else {
        opener.tl.pause();
        if (audioEl) audioEl.pause();
      }
      syncUi();
    });

    const stepFrame = (deltaFrames) => {
      if (!opener.tl) return;
      const dt = deltaFrames / (opener.FPS || 60);
      const nextT = Math.max(0, Math.min(opener.DURATION, opener.tl.time() + dt));
      opener.seek(nextT);
      if (audioEl) {
        audioEl.pause();
        syncAudioTime(nextT);
      }
      syncUi();
    };

    hud.querySelector('#debug-hud-prev').addEventListener('click', () => stepFrame(-1));
    hud.querySelector('#debug-hud-next').addEventListener('click', () => stepFrame(1));

    scrub.addEventListener('input', (e) => {
      const nextT = parseFloat(e.target.value);
      opener.seek(nextT);
      if (audioEl) {
        audioEl.pause();
        syncAudioTime(nextT);
      }
      syncUi();
    });

    hud.querySelectorAll('[data-beat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextT = parseFloat(btn.dataset.beat);
        opener.seek(nextT);
        if (audioEl) syncAudioTime(nextT);
        syncUi();
      });
    });

    const guideModes = ['off', 'broadcast', 'tiktok', 'shorts'];
    let guideModeIdx = 0;

    const applyGuideMode = () => {
      if (!guideOverlay) return;
      const mode = guideModes[guideModeIdx];
      guidesBtn.textContent = mode === 'off' ? 'SAFE' : `SAFE:${mode.toUpperCase()}`;
      if (mode === 'off') {
        guideOverlay.style.display = 'none';
        return;
      }
      guideOverlay.style.display = 'block';
      if (mode === 'broadcast') {
        guideOverlay.style.left = `${dims.safeZone.minX}px`;
        guideOverlay.style.top = `${dims.safeZone.minY}px`;
        guideOverlay.style.width = `${dims.safeZone.maxX - dims.safeZone.minX}px`;
        guideOverlay.style.height = `${dims.safeZone.maxY - dims.safeZone.minY}px`;
        guideOverlay.style.borderColor = 'rgba(212,255,51,0.75)';
        guideOverlay.innerHTML = '';
      } else if (mode === 'tiktok' || mode === 'shorts') {
        const rightMargin = dims.ratio === '9x16' ? 160 : 120;
        const bottomMargin = mode === 'tiktok' ? (dims.ratio === '9x16' ? 420 : 210) : (dims.ratio === '9x16' ? 360 : 180);
        const topMargin = dims.ratio === '9x16' ? 200 : 100;
        guideOverlay.style.left = '48px';
        guideOverlay.style.top = `${topMargin}px`;
        guideOverlay.style.width = `${dims.W - 48 - rightMargin}px`;
        guideOverlay.style.height = `${dims.H - topMargin - bottomMargin}px`;
        guideOverlay.style.borderColor = mode === 'tiktok' ? 'rgba(255,59,92,0.85)' : 'rgba(56,189,248,0.85)';
        guideOverlay.innerHTML = `<div style="position:absolute;top:8px;left:10px;background:rgba(0,0,0,0.75);color:#fff;font-size:16px;padding:4px 10px;border-radius:4px;">${mode.toUpperCase()} UI-FREE SAFE ZONE</div>`;
      }
    };

    const toggleGuides = () => {
      guideModeIdx = (guideModeIdx + 1) % guideModes.length;
      applyGuideMode();
    };
    guidesBtn.addEventListener('click', toggleGuides);

    const onKeyDown = (e) => {
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) {
        return;
      }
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
      } else if (e.code === 'KeyM' && muteBtn) {
        muteBtn.click();
      }
    };
    global.addEventListener('keydown', onKeyDown);
    hud._cmeCleanup = () => {
      global.removeEventListener('keydown', onKeyDown);
    };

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
    const cam = { x: 0, y: 0, z: 1, rot: 0, shakeX: 0, shakeY: 0, shakeRot: 0 };
    let lastTarget = { x: 0, y: 0, z: 1, rot: 0 };
    const blurState = { dx: 0, dy: 0 };

    function applyCam() {
      if (!worldEl) return;
      const tx = cam.x + (cam.shakeX || 0);
      const ty = cam.y + (cam.shakeY || 0);
      const r = cam.rot + (cam.shakeRot || 0);
      worldEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${cam.z.toFixed(
        4
      )}) rotate(${r.toFixed(3)}deg)`;
    }

    function setWorldBlur(dx, dy) {
      if (!worldEl || !blurNode) return;
      if (dx <= 0.1 && dy <= 0.1) {
        blurNode.setAttribute('stdDeviation', '0 0');
        worldEl.style.filter = 'none';
      } else {
        worldEl.style.filter = `url(#${blurFilterId})`;
        blurNode.setAttribute('stdDeviation', `${dx.toFixed(1)} ${dy.toFixed(1)}`);
      }
    }

    function applyBlurState() {
      setWorldBlur(blurState.dx, blurState.dy);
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
      const dx = Math.min(40, Math.abs(target.x - lastTarget.x) * 0.022);
      const dy = Math.min(28, Math.abs(target.y - lastTarget.y) * 0.022);
      lastTarget = { x: target.x, y: target.y, z: target.z, rot };
      tl.fromTo(blurState, { dx: 0, dy: 0 }, { dx, dy, duration: dur, ease: 'expo.in', onUpdate: applyBlurState }, at);
      tl.to(cam, { x: target.x, y: target.y, z: target.z, rot, duration: dur, ease: 'expo.in', onUpdate: applyCam }, at);
    }

    function settle(tl, at, wx, wy, z = 1.0, rot = 0, dur = 0.28) {
      const target = calcShot(wx, wy, z);
      lastTarget = { x: target.x, y: target.y, z: target.z, rot };
      tl.to(
        blurState,
        {
          dx: 0,
          dy: 0,
          duration: Math.min(dur * 0.65, 0.18),
          ease: 'expo.out',
          onUpdate: applyBlurState,
          onComplete: () => setWorldBlur(0, 0)
        },
        at
      );
      tl.to(
        cam,
        {
          x: target.x,
          y: target.y,
          z: target.z,
          rot,
          duration: dur,
          ease: 'expo.out',
          onUpdate: applyCam,
          onComplete: () => setWorldBlur(0, 0)
        },
        at
      );
    }

    function look(tl, at, wx, wy, z = 1.06, dur = 1.8, rot = 0) {
      const target = calcShot(wx, wy, z);
      lastTarget = { x: target.x, y: target.y, z: target.z, rot };
      tl.to(cam, { x: target.x, y: target.y, z: target.z, rot, duration: dur, ease: 'sine.inOut', onUpdate: applyCam }, at);
    }

    function home(tl, at, dur = 0.55) {
      lastTarget = { x: 0, y: 0, z: 1, rot: 0 };
      tl.to(blurState, { dx: 0, dy: 0, duration: Math.min(dur * 0.5, 0.2), ease: 'expo.out', onUpdate: applyBlurState }, at);
      tl.to(
        cam,
        {
          x: 0,
          y: 0,
          z: 1,
          rot: 0,
          duration: dur,
          ease: 'power3.inOut',
          onUpdate: applyCam,
          onComplete: () => setWorldBlur(0, 0)
        },
        at
      );
    }

    function camTo(tl, selectorOrEl, at, { scale = 1.8, dur = 0.54, rot = 0, offsetX = 0, offsetY = 0 } = {}) {
      const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
      if (!el) return;
      const wx = parseFloat(el.dataset.wx ?? el.offsetLeft ?? refW / 2) + (el.offsetWidth || 0) / 2 + offsetX;
      const wy = parseFloat(el.dataset.wy ?? el.offsetTop ?? refH / 2) + (el.offsetHeight || 0) / 2 + offsetY;
      into(tl, at, wx, wy, scale * 0.92, rot * 0.5, dur * 0.45);
      settle(tl, at + dur * 0.45, wx, wy, scale, rot, dur * 0.55);
    }

    function camThrough(tl, at, apertureWx, apertureWy, nextWx, nextWy, { peakZoom = 11.0, dur = 0.58 } = {}) {
      const portal = calcShot(apertureWx, apertureWy, peakZoom);
      lastTarget = { x: portal.x, y: portal.y, z: portal.z, rot: 0 };
      tl.fromTo(
        blurState,
        { dx: 0, dy: 0 },
        { dx: 18, dy: 18, duration: dur * 0.48, ease: 'expo.in', onUpdate: applyBlurState },
        at
      );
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
      .map((s) => {
        // Decode entities (&amp; etc.) before splitting into characters.
        const decoder = document.createElement('textarea');
        decoder.innerHTML = s.replace(/<[^>]+>/g, '');
        return decoder.value.trim();
      })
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
                .map((ch) => `<span class="char" style="display:inline-block;">${escapeHtml(ch)}</span>`)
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

  function compileVisemeFrames(wordsData = [], duration = 10, fps = 60, { speaker = null, leadInMs = 35 } = {}) {
    const totalFrames = Math.max(1, Math.ceil(duration * fps));
    const frames = new Array(totalFrames).fill('REST');
    const speakerFilter = speaker ? String(speaker).trim().toUpperCase() : null;
    const leadSec = Math.max(0, Number(leadInMs) || 0) / 1000;

    for (const item of wordsData) {
      if (speakerFilter && String(item.speaker || '').trim().toUpperCase() !== speakerFilter) {
        continue;
      }
      const word = String(item.word || '').trim();
      if (!word) continue;
      const start = Math.max(0, (Number(item.start) || 0) - leadSec);
      const end = Math.max(start + 0.06, (Number(item.end) || start + 0.28) - leadSec * 0.5);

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

  // GSAP cannot interpolate "var(--x, #hex)" strings, so resolve them to rgb() first.
  function resolveColor(value, host) {
    const probe = document.createElement('span');
    probe.style.color = value;
    host.appendChild(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved || value;
  }

  function syncWhisperTimeline(
    tl,
    containerSelectorOrEl,
    wordsData = [],
    { accentColor = 'var(--cme-accent, #FF3B1D)', normalColor = 'var(--cme-ink, #111318)', bounceScale = 1.14, showContainerAt = 0 } = {}
  ) {
    const container = typeof containerSelectorOrEl === 'string' ? document.querySelector(containerSelectorOrEl) : containerSelectorOrEl;
    if (!container || !wordsData || !wordsData.length) return [];
    accentColor = resolveColor(accentColor, container);
    normalColor = resolveColor(normalColor, container);

    container.innerHTML = wordsData
      .map(
        (item, idx) =>
          `<span class="whisper-word" id="ww-${idx}" data-idx="${idx}" style="display:inline-block;margin-right:0.28em;transition:none;color:${normalColor};transform-origin:50% 80%;">${escapeHtml(item.word)}</span>`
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
    },
    splineArea(tl, strokeSel, fillSel, at, { dur = 1.0, ease = 'power3.inOut' } = {}) {
      drawStroke(tl, strokeSel, at, { dur, ease });
      const fillEl = typeof fillSel === 'string' ? document.querySelector(fillSel) : fillSel;
      if (fillEl) {
        tl.fromTo(
          fillEl,
          { clipPath: 'inset(0 100% 0 0)', autoAlpha: 0.9 },
          { clipPath: 'inset(0 0% 0 0)', autoAlpha: 1, duration: dur, ease },
          at
        );
      }
    },
    nodeFlow(tl, packetSel, pathSel, at, { dur = 1.1, repeat = 0 } = {}) {
      const packet = typeof packetSel === 'string' ? document.querySelector(packetSel) : packetSel;
      const pathEl = typeof pathSel === 'string' ? document.querySelector(pathSel) : pathSel;
      if (!packet || !pathEl || typeof pathEl.getTotalLength !== 'function') return;
      const totalLen = pathEl.getTotalLength();
      const proxy = { p: 0 };
      const updatePos = () => {
        const pt = pathEl.getPointAtLength(Math.max(0, Math.min(totalLen, proxy.p * totalLen)));
        packet.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
      };
      tl.fromTo(
        proxy,
        { p: 0 },
        { p: 1, duration: dur, repeat, ease: 'power1.inOut', onUpdate: updatePos },
        at
      );
      tl.fromTo(packet, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12 }, at);
    }
  };

  // ============================================================================
  // 8B. v5.0 PRO 2D CHARACTER RIGGING (2-BONE IK, LOOK-AT, LAYERED VISEME, 12 PRINCIPLES)
  // ============================================================================

  const rig = {
    solveIK(rootX, rootY, targetX, targetY, L1, L2, bendDir = 1) {
      const dx = targetX - rootX;
      const dy = targetY - rootY;
      const rawDist = Math.hypot(dx, dy);
      const minDist = Math.abs(L1 - L2) + 0.001;
      const maxDist = L1 + L2 - 0.001;
      const dist = Math.max(minDist, Math.min(maxDist, rawDist));

      const baseAngle = Math.atan2(dy, dx);
      const cosA = (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist);
      const angleA = Math.acos(Math.max(-1, Math.min(1, cosA)));
      const cosB = (L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2);
      const angleB = Math.acos(Math.max(-1, Math.min(1, cosB)));

      const theta1 = baseAngle + bendDir * angleA;
      const theta2 = bendDir * (angleB - Math.PI);

      const elbowX = rootX + Math.cos(theta1) * L1;
      const elbowY = rootY + Math.sin(theta1) * L1;
      const endX = elbowX + Math.cos(theta1 + theta2) * L2;
      const endY = elbowY + Math.sin(theta1 + theta2) * L2;

      return {
        angle1: (theta1 * 180) / Math.PI - 90,
        angle2: (theta2 * 180) / Math.PI,
        elbowX,
        elbowY,
        endX,
        endY
      };
    },

    lookAt(pupilSelectorOrEl, dx = 0, dy = 0, maxRadius = 4.5) {
      const els =
        typeof pupilSelectorOrEl === 'string'
          ? [...document.querySelectorAll(pupilSelectorOrEl)]
          : [pupilSelectorOrEl].filter(Boolean);
      const dist = Math.hypot(dx, dy);
      const scale = dist > maxRadius ? maxRadius / dist : 1;
      const ox = (dx * scale).toFixed(2);
      const oy = (dy * scale).toFixed(2);
      els.forEach((el) => el.setAttribute('transform', `translate(${ox}, ${oy})`));
    },

    sampleVisemePose(visemeFrames = [], t = 0, { fps = 60, blendFrames = 2, rmsBoost = 0 } = {}) {
      if (!Array.isArray(visemeFrames) || visemeFrames.length === 0) {
        return { ...VISEME_MAP.REST };
      }
      const exactIdx = Math.max(0, Math.min(visemeFrames.length - 1, Math.floor(t * fps)));
      const radius = Math.max(0, Math.min(4, blendFrames));
      let wSum = 0;
      let open = 0;
      let width = 0;
      let curve = 0;

      for (let d = -radius; d <= radius; d++) {
        const idx = Math.max(0, Math.min(visemeFrames.length - 1, exactIdx + d));
        const key = visemeFrames[idx];
        const shape = VISEME_MAP[key] || VISEME_MAP.REST;
        const w = radius + 1 - Math.abs(d);
        open += shape.open * w;
        width += shape.width * w;
        curve += shape.curve * w;
        wSum += w;
      }

      const boost = Math.max(0, Math.min(1, Number(rmsBoost) || 0)) * 0.18;
      return {
        open: Math.max(0.02, Math.min(1.15, open / wSum + boost)),
        width: width / wSum,
        curve: curve / wSum
      };
    },

    renderVisemeMouth(mouthSelectorOrEl, visemeKeyOrPose = 'REST', { baseWidth = 28, baseOpen = 30 } = {}) {
      const container = typeof mouthSelectorOrEl === 'string' ? document.querySelector(mouthSelectorOrEl) : mouthSelectorOrEl;
      if (!container) return;
      const shape =
        visemeKeyOrPose && typeof visemeKeyOrPose === 'object'
          ? {
              open: Number(visemeKeyOrPose.open ?? VISEME_MAP.REST.open),
              width: Number(visemeKeyOrPose.width ?? VISEME_MAP.REST.width),
              curve: Number(visemeKeyOrPose.curve ?? VISEME_MAP.REST.curve)
            }
          : VISEME_MAP[visemeKeyOrPose] || VISEME_MAP.REST;

      const tag = container.tagName ? container.tagName.toLowerCase() : '';
      if (tag === 'path' || tag === 'ellipse') {
        const hw = (baseWidth * shape.width).toFixed(1);
        const openY = (baseOpen * shape.open).toFixed(1);
        if (tag === 'path') {
          container.setAttribute('d', `M -${hw} 0 Q 0 ${openY} ${hw} 0`);
        } else {
          container.setAttribute('rx', (baseWidth * 0.5 * shape.width).toFixed(1));
          container.setAttribute('ry', Math.max(2, baseOpen * 0.45 * shape.open).toFixed(1));
        }
        return;
      }
      const hw = +(baseWidth * shape.width).toFixed(1);
      const openY = +(baseOpen * shape.open).toFixed(1);
      const cavity = container.querySelector('.viseme-cavity');
      const teeth = container.querySelector('.viseme-teeth');
      const tongue = container.querySelector('.viseme-tongue');

      if (cavity) {
        if (openY < 4) {
          cavity.setAttribute('d', `M ${-hw} 0 Q 0 ${(openY + 3).toFixed(1)} ${hw} 0 Q 0 ${(openY + 1).toFixed(1)} ${-hw} 0 Z`);
        } else {
          cavity.setAttribute('d', `M ${-hw} 0 Q 0 ${(-openY * 0.22).toFixed(1)} ${hw} 0 Q 0 ${(openY * 1.15).toFixed(1)} ${-hw} 0 Z`);
        }
      }
      if (teeth) {
        teeth.style.display = openY > 6 ? 'block' : 'none';
        teeth.setAttribute('x', (-hw * 0.72).toFixed(1));
        teeth.setAttribute('y', (-openY * 0.08).toFixed(1));
        teeth.setAttribute('width', (hw * 1.44).toFixed(1));
        teeth.setAttribute('height', Math.min(7.5, openY * 0.34).toFixed(1));
      }
      if (tongue) {
        tongue.style.display = openY > 11 ? 'block' : 'none';
        tongue.setAttribute('cx', '0');
        tongue.setAttribute('cy', (openY * 0.62).toFixed(1));
        tongue.setAttribute('rx', (hw * 0.56).toFixed(1));
        tongue.setAttribute('ry', Math.min(7, openY * 0.28).toFixed(1));
      }
    }
  };

  const physics = {
    followThrough(t, driverFn, { lag = 0.09, amp = 1.0, freq = 6.5, damping = 4.2 } = {}) {
      const delayed = driverFn(Math.max(0, t - lag));
      const prev = driverFn(Math.max(0, t - lag - 0.03));
      const vel = (delayed - prev) / 0.03;
      const ring = Math.sin(t * freq * Math.PI * 2) * Math.exp(-Math.min(1.5, Math.abs(vel) * 0.01) * damping) * 0.08;
      return (delayed + vel * 0.025 + ring) * amp;
    }
  };

  const anim = {
    squashStretch(tl, selectorOrEl, at, { sx = 1.18, sy = 0.84, dur = 0.28 } = {}) {
      tl.to(selectorOrEl, { scaleX: sx, scaleY: sy, duration: dur * 0.36, ease: 'power2.out' }, at);
      tl.to(selectorOrEl, { scaleX: 1, scaleY: 1, duration: dur * 0.64, ease: 'elastic.out(1, 0.45)' }, at + dur * 0.36);
    },
    anticipate(tl, selectorOrEl, at, { pullX = 0, pullY = 18, targetX = 0, targetY = -40, dur = 0.45 } = {}) {
      tl.to(selectorOrEl, { x: pullX, y: pullY, scaleX: 1.08, scaleY: 0.92, duration: dur * 0.3, ease: 'power2.in' }, at);
      tl.to(selectorOrEl, { x: targetX, y: targetY, scaleX: 0.94, scaleY: 1.08, duration: dur * 0.45, ease: 'expo.out' }, at + dur * 0.3);
      tl.to(selectorOrEl, { scaleX: 1, scaleY: 1, duration: dur * 0.25, ease: 'power2.out' }, at + dur * 0.75);
    },
    bounceLand(tl, selectorOrEl, at, { dropY = -120, dur = 0.52 } = {}) {
      tl.fromTo(selectorOrEl, { y: dropY, autoAlpha: 0, scaleY: 1.15, scaleX: 0.9 }, { y: 0, autoAlpha: 1, scaleY: 0.85, scaleX: 1.16, duration: dur * 0.45, ease: 'power3.in' }, at);
      tl.to(selectorOrEl, { scaleY: 1.05, scaleX: 0.96, duration: dur * 0.22, ease: 'power2.out' }, at + dur * 0.45);
      tl.to(selectorOrEl, { scaleY: 1, scaleX: 1, duration: dur * 0.33, ease: 'elastic.out(1, 0.5)' }, at + dur * 0.67);
    }
  };

  // ============================================================================
  // 8C. v5.0 2.5D PARALLAX, THREE.JS CAMERA SYNC, TRANSITIONS & PRO MOTION UI
  // ============================================================================

  function createParallaxRig(layerSpecs = []) {
    const layers = layerSpecs
      .map((spec) => ({
        el: typeof spec.selector === 'string' ? document.querySelector(spec.selector) : spec.el,
        depth: spec.depth ?? 1.0,
        baseX: spec.baseX || 0,
        baseY: spec.baseY || 0
      }))
      .filter((l) => l.el);

    return {
      update(cam) {
        const cx = (cam.x || 0) + (cam.shakeX || 0);
        const cy = (cam.y || 0) + (cam.shakeY || 0);
        const cz = cam.z || 1;
        layers.forEach((l) => {
          const px = l.baseX + cx * l.depth;
          const py = l.baseY + cy * l.depth;
          const pz = 1 + (cz - 1) * Math.max(0.25, l.depth);
          l.el.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) scale(${pz.toFixed(4)})`;
        });
      }
    };
  }

  function syncThreeCamera(camera3D, cam, { baseZ = 12, parallax = 0.0045, zoomStrength = 3.5 } = {}) {
    if (!camera3D || !cam) return;
    const tx = (cam.x || 0) + (cam.shakeX || 0);
    const ty = (cam.y || 0) + (cam.shakeY || 0);
    const z = cam.z || 1;
    const rot = ((cam.rot || 0) + (cam.shakeRot || 0)) * (Math.PI / 180);
    camera3D.position.x = -tx * parallax;
    camera3D.position.y = ty * parallax;
    camera3D.position.z = Math.max(3.5, baseZ - (z - 1) * zoomStrength);
    camera3D.rotation.z = -rot * 0.45;
  }

  const transitions = {
    shapeWipe(tl, overlaySel, at, { dur = 0.48, dir = 'left' } = {}) {
      const el = typeof overlaySel === 'string' ? document.querySelector(overlaySel) : overlaySel;
      if (!el) return;
      const inClip = dir === 'left' ? 'inset(0 100% 0 0)' : dir === 'right' ? 'inset(0 0 0 100%)' : 'inset(100% 0 0 0)';
      const outClip = dir === 'left' ? 'inset(0 0 0 100%)' : dir === 'right' ? 'inset(0 100% 0 0)' : 'inset(0 0 100% 0)';
      tl.fromTo(
        el,
        { clipPath: inClip, autoAlpha: 1 },
        { clipPath: 'inset(0 0% 0 0%)', duration: dur * 0.48, ease: 'expo.inOut', immediateRender: false },
        at
      );
      tl.to(el, { clipPath: outClip, duration: dur * 0.52, ease: 'expo.inOut' }, at + dur * 0.48);
    },
    irisWipe(tl, overlaySel, at, { dur = 0.55, cx = '50%', cy = '50%', open = true } = {}) {
      const el = typeof overlaySel === 'string' ? document.querySelector(overlaySel) : overlaySel;
      if (!el) return;
      const fromClip = open ? `circle(0% at ${cx} ${cy})` : `circle(150% at ${cx} ${cy})`;
      const toClip = open ? `circle(150% at ${cx} ${cy})` : `circle(0% at ${cx} ${cy})`;
      tl.fromTo(
        el,
        { clipPath: fromClip, autoAlpha: 1 },
        { clipPath: toClip, duration: dur, ease: 'expo.inOut', immediateRender: false },
        at
      );
    },
    flashCut(tl, flashSel, at, { dur = 0.24, peakOpacity = 0.85 } = {}) {
      tl.fromTo(flashSel, { opacity: 0 }, { opacity: peakOpacity, duration: dur * 0.45, ease: 'power2.out' }, at);
      tl.to(flashSel, { opacity: 0, duration: dur * 0.55, ease: 'power3.in' }, at + dur * 0.45);
    },
    chromaticPulse(tl, targetSel, at, { dur = 0.26, peakPx = 6 } = {}) {
      const el = typeof targetSel === 'string' ? document.querySelector(targetSel) : targetSel;
      if (!el) return;
      const proxy = { p: 0 };
      const apply = () => {
        const px = proxy.p.toFixed(1);
        el.style.textShadow = proxy.p > 0.2 ? `${px}px 0 rgba(255,40,40,0.75), -${px}px 0 rgba(40,220,255,0.75)` : 'none';
      };
      tl.fromTo(proxy, { p: 0 }, { p: peakPx, duration: dur * 0.35, ease: 'power2.out', onUpdate: apply }, at);
      tl.to(proxy, { p: 0, duration: dur * 0.65, ease: 'expo.out', onUpdate: apply }, at + dur * 0.35);
    }
  };

  const ui = {
    calloutLine(tl, lineSel, dotSel, labelSel, at, { dur = 0.48 } = {}) {
      tl.fromTo(dotSel, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.2, ease: 'back.out(2.2)' }, at);
      drawStroke(tl, lineSel, at + 0.08, { dur: dur * 0.72, ease: 'expo.out' });
      tl.fromTo(labelSel, { x: -24, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: dur * 0.55, ease: 'power3.out' }, at + dur * 0.42);
    },
    bentoCardTilt(tl, cardSel, at, { fromY = 64, rotX = 14, rotY = -10, dur = 0.65 } = {}) {
      tl.fromTo(
        cardSel,
        { y: fromY, rotationX: rotX, rotationY: rotY, scale: 0.92, autoAlpha: 0, transformPerspective: 1200 },
        { y: 0, rotationX: 0, rotationY: 0, scale: 1, autoAlpha: 1, duration: dur, ease: 'expo.out' },
        at
      );
    },
    stampPop(tl, elSel, at, { angle = -6, dur = 0.32 } = {}) {
      tl.fromTo(
        elSel,
        { scale: 2.3, rotation: angle * 2.5, autoAlpha: 0 },
        { scale: 1, rotation: angle, autoAlpha: 1, duration: dur, ease: 'back.out(1.7)' },
        at
      );
    },
    viralCaptions(tl, containerSel, wordsData = [], { chunkSize = 3, accentColor = 'var(--cme-secondary, #D4FF33)', normalColor = 'var(--cme-ink, #F4EFE6)' } = {}) {
      const container = typeof containerSel === 'string' ? document.querySelector(containerSel) : containerSel;
      if (!container || !wordsData || !wordsData.length) return [];
      const chunks = [];
      for (let i = 0; i < wordsData.length; i += chunkSize) {
        chunks.push(wordsData.slice(i, i + chunkSize));
      }
      accentColor = resolveColor(accentColor, container);
      normalColor = resolveColor(normalColor, container);
      container.innerHTML = '';
      const chunkEls = chunks.map((chunk, cIdx) => {
        const div = document.createElement('div');
        div.className = 'viral-caption-chunk';
        div.style.cssText = 'position:absolute;inset:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:14px;opacity:0;visibility:hidden;';
        div.innerHTML = chunk
          .map((w, wIdx) => `<span class="vc-word" data-c="${cIdx}" data-w="${wIdx}" style="display:inline-block;color:${normalColor};transform-origin:50% 80%;">${escapeHtml(w.word)}</span>`)
          .join('');
        container.appendChild(div);

        const cStart = chunk[0].start;
        const cEnd = chunk[chunk.length - 1].end || cStart + 0.9;
        const nextChunkStart = chunks[cIdx + 1] ? chunks[cIdx + 1][0].start : Infinity;
        const exitDur = Math.min(0.12, Math.max(0.03, (nextChunkStart - cEnd) * 0.6 || 0.12));
        const exitAt = Number.isFinite(nextChunkStart)
          ? Math.max(cStart + 0.14, Math.min(cEnd + 0.05, nextChunkStart - exitDur - 0.01))
          : cEnd + 0.05;
        tl.fromTo(div, { autoAlpha: 0, scale: 0.88, y: 20 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.14, ease: 'back.out(1.8)' }, cStart);
        tl.to(div, { autoAlpha: 0, y: -14, duration: exitDur, ease: 'power2.in' }, exitAt);

        const spans = [...div.querySelectorAll('.vc-word')];
        chunk.forEach((w, wIdx) => {
          const span = spans[wIdx];
          const wDur = Math.max(0.1, (w.end || w.start + 0.3) - w.start);
          tl.to(span, { color: accentColor, scale: 1.18, duration: 0.07, ease: 'power2.out' }, w.start);
          tl.to(span, { color: normalColor, scale: 1.0, duration: Math.min(0.16, wDur * 0.5), ease: 'power2.inOut' }, w.start + Math.max(0.08, wDur * 0.65));
        });
        return div;
      });
      return chunkEls;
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
                let timer = null;
                const finish = () => {
                  if (timer !== null) clearTimeout(timer);
                  c.video.removeEventListener('loadeddata', finish);
                  res(true);
                };
                timer = setTimeout(finish, 2500);
                c.video.addEventListener('loadeddata', finish, { once: true });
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
                  let timer = null;
                  const done = () => {
                    if (timer !== null) clearTimeout(timer);
                    c.video.removeEventListener('seeked', done);
                    res();
                  };
                  timer = setTimeout(done, 120);
                  c.video.addEventListener('seeked', done);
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

  global.CME = {
    version: '7.0.0',
    author: 'Roedy Rustam',
    mulberry32,
    createSpeedRampTable,
    sampleAudio,
    createSpring,
    sampleTraumaShake,
    quantizeTime,
    calculateStageDimensions,
    THEMES,
    THEME_IDS: Object.keys(THEMES),
    applyTheme,
    getActiveTheme,
    applyBrandKit,
    mountAtmosphere,
    planBeatsFromVO,
    initStage,
    mountStudioHUD,
    createCameraRig,
    createParallaxRig,
    syncThreeCamera,
    text,
    drawStroke,
    syncWhisperTimeline,
    VISEME_MAP,
    mapPhonemeToViseme,
    compileVisemeFrames,
    applyVisemeAt,
    J,
    updateWalkCycle,
    rig,
    physics,
    anim,
    transitions,
    charts,
    ui,
    createClipRegistry,
    SHADERS
  };
})(typeof window !== 'undefined' ? window : globalThis);
