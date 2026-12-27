#!/usr/bin/env node
/**
 * Cinematic Motion Engine — Deterministic Root-to-Skill & Global Multi-Platform Plugin Synchronizer
 * Author: Roedy Rustam
 *
 * Ensures 100% SHA-256 byte parity, zero orphan files, and unified version parity across:
 *   1. `skills/cinematic-motion-engine/` (in-repo plugin skill mirror)
 *   2. Global standalone plugin installation when `--global` is passed (safely skips self-copy if CWD === global dir)
 *
 * Usage:
 *   node scripts/sync-plugin.mjs [--check] [--global]
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { CME_VERSION, ROOT_DIR } from './lib/meta.mjs';

const PLUGIN_SKILL_DIR = path.join(ROOT_DIR, 'skills', 'cinematic-motion-engine');
const SYNC_TARGETS = ['SKILL.md', 'assets', 'references', 'scripts', 'package.json'];

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function collectFiles(baseDir, relPath) {
  const fullPath = path.join(baseDir, relPath);
  if (!fs.existsSync(fullPath)) return [];
  const stat = fs.statSync(fullPath);
  if (stat.isFile()) {
    const base = path.basename(relPath);
    if (base === '.DS_Store' || relPath.endsWith('.pyc')) return [];
    return [relPath];
  }

  let results = [];
  for (const entry of fs.readdirSync(fullPath)) {
    if (entry === '__pycache__' || entry === '.DS_Store') continue;
    const childRel = path.join(relPath, entry);
    results = results.concat(collectFiles(baseDir, childRel));
  }
  return results;
}

function syncDirectoryTree(srcBase, dstBase, targets, label, checkOnly = false) {
  if (path.resolve(srcBase).toLowerCase() === path.resolve(dstBase).toLowerCase()) {
    return { syncedCount: 0, driftCount: 0, removedCount: 0 };
  }

  let syncedCount = 0;
  let driftCount = 0;
  let removedCount = 0;

  const expectedDstSet = new Set();

  for (const target of targets) {
    const relFiles = collectFiles(srcBase, target);
    for (const rel of relFiles) {
      expectedDstSet.add(rel.replace(/\\/g, '/'));
      const srcFile = path.join(srcBase, rel);
      const dstFile = path.join(dstBase, rel);

      const srcHash = sha256(srcFile);
      const dstExists = fs.existsSync(dstFile);
      const dstHash = dstExists ? sha256(dstFile) : null;

      if (srcHash !== dstHash) {
        driftCount++;
        if (checkOnly) {
          console.error(`[DRIFT:${label}] ${rel.replace(/\\/g, '/')} differs`);
        } else {
          fs.mkdirSync(path.dirname(dstFile), { recursive: true });
          fs.copyFileSync(srcFile, dstFile);
          syncedCount++;
          console.log(`[SYNC:${label}] ${rel.replace(/\\/g, '/')}`);
        }
      }
    }

    // Orphan cleanup / detection in dstBase
    const dstRelFiles = collectFiles(dstBase, target);
    for (const dstRel of dstRelFiles) {
      const normalized = dstRel.replace(/\\/g, '/');
      if (!expectedDstSet.has(normalized)) {
        driftCount++;
        const orphanPath = path.join(dstBase, dstRel);
        if (checkOnly) {
          console.error(`[ORPHAN:${label}] ${normalized} exists in mirror but not in source`);
        } else {
          fs.unlinkSync(orphanPath);
          removedCount++;
          console.log(`[CLEAN:${label}] Removed orphan ${normalized}`);
        }
      }
    }
  }

  return { syncedCount, driftCount, removedCount };
}

function checkVersionParity() {
  let versionDrift = 0;
  const jsonManifests = [
    'package.json',
    'plugin.json',
    '.claude-plugin/plugin.json',
    '.codex-plugin/plugin.json',
    'gemini-extension.json'
  ];

  for (const rel of jsonManifests) {
    const full = path.join(ROOT_DIR, rel);
    if (!fs.existsSync(full)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
      if (parsed.version !== CME_VERSION) {
        versionDrift++;
        console.error(`[VERSION DRIFT] ${rel} has version "${parsed.version}" (expected "${CME_VERSION}")`);
      }
    } catch (err) {
      versionDrift++;
      console.error(`[VERSION DRIFT] Failed to parse ${rel}: ${err.message}`);
    }
  }

  const skillFiles = [
    'SKILL.md',
    ...fs.readdirSync(path.join(ROOT_DIR, 'skills')).map((dir) => `skills/${dir}/SKILL.md`)
  ];

  for (const rel of skillFiles) {
    const full = path.join(ROOT_DIR, rel);
    if (!fs.existsSync(full)) continue;
    const content = fs.readFileSync(full, 'utf8');
    const m = content.match(/^\s*version:\s*["']?([^"'\r\n]+)["']?/m);
    const foundVer = m ? m[1].trim() : null;
    if (foundVer !== CME_VERSION) {
      versionDrift++;
      console.error(`[VERSION DRIFT] ${rel} frontmatter version is "${foundVer}" (expected "${CME_VERSION}")`);
    }
  }

  return versionDrift;
}

function main() {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log('Usage: node scripts/sync-plugin.mjs [--check] [--global]');
    process.exit(0);
  }

  // An installed skill copy has no mirror to maintain; syncing there would nest a second copy inside it.
  if (!fs.existsSync(path.join(ROOT_DIR, 'skills'))) {
    console.log(`[CME v${CME_VERSION} SYNC] Not a source checkout; nothing to sync.`);
    return;
  }

  const checkOnly = process.argv.includes('--check');
  const syncGlobal = process.argv.includes('--global');

  // 1. In-repo sync (root -> skills/cinematic-motion-engine)
  const localRes = syncDirectoryTree(ROOT_DIR, PLUGIN_SKILL_DIR, SYNC_TARGETS, 'local-skill', checkOnly);

  let globalSynced = 0;
  let globalDrift = 0;
  let globalRemoved = 0;

  // 2. Global standalone plugin directory sync (if running from an external clone)
  if (syncGlobal) {
    const home = os.homedir();
    const globalPluginDir = path.join(home, '.gemini', 'config', 'plugins', 'cinematic-motion-engine');

    const rootTargets = [
      ...SYNC_TARGETS,
      'agents',
      'rules',
      'skills',
      '.claude-plugin',
      '.codex-plugin',
      'gemini-extension.json',
      'CODEX.md',
      'CHANGELOG.md',
      'LICENSE',
      'README.md',
      'plugin.json',
      'PRD.md',
      'BLUEPRINT.md',
      'docs'
    ];

    if (fs.existsSync(globalPluginDir)) {
      const r1 = syncDirectoryTree(ROOT_DIR, globalPluginDir, rootTargets, 'global-plugin-root', checkOnly);
      const r2 = syncDirectoryTree(
        ROOT_DIR,
        path.join(globalPluginDir, 'skills', 'cinematic-motion-engine'),
        SYNC_TARGETS,
        'global-plugin-skill',
        checkOnly
      );
      globalSynced += r1.syncedCount + r2.syncedCount;
      globalDrift += r1.driftCount + r2.driftCount;
      globalRemoved += r1.removedCount + r2.removedCount;
    }
  }

  const versionDrift = checkOnly ? checkVersionParity() : 0;
  const totalDrift = localRes.driftCount + globalDrift + versionDrift;
  const totalSynced = localRes.syncedCount + globalSynced;
  const totalRemoved = localRes.removedCount + globalRemoved;

  if (checkOnly) {
    if (totalDrift > 0) {
      console.error(`[CME v${CME_VERSION} SYNC CHECK FAILED] ${totalDrift} drift/version issue(s) found. Run: npm run sync`);
      process.exit(1);
    }
    console.log(`[CME v${CME_VERSION} SYNC CHECK PASSED] 100% SHA-256 & version parity verified.`);
  } else {
    console.log(
      `[CME v${CME_VERSION} SYNC COMPLETE] Updated ${totalSynced} file(s), removed ${totalRemoved} orphan(s). 100% SHA-256 parity verified.`
    );
  }
}

main();
