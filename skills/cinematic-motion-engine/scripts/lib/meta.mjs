/**
 * Cinematic Motion Engine — Shared Package Metadata & Path Constants
 * Author: Roedy Rustam
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const SCRIPTS_DIR = path.resolve(__dirname, '..');
export const ROOT_DIR = path.resolve(SCRIPTS_DIR, '..');
export const ASSETS_DIR = path.join(ROOT_DIR, 'assets');
export const REFERENCES_DIR = path.join(ROOT_DIR, 'references');
export const SKILLS_DIR = path.join(ROOT_DIR, 'skills');

let pkg = { version: '7.0.0', name: 'cinematic-motion-engine' };
try {
  pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
} catch {
  // fallback to default metadata
}

export const CME_VERSION = pkg.version || '7.0.0';
export const CME_NAME = pkg.name || 'cinematic-motion-engine';
