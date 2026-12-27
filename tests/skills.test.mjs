// Keeps the skill suite consistent with itself and with the engine it documents.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, CME_VERSION } from '../scripts/lib/meta.mjs';
import { compileStoryboardToHtml } from '../scripts/compile-storyboard.mjs';

const read = (rel) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8').replace(/\r\n/g, '\n');
const skillDirs = fs.readdirSync(path.join(ROOT_DIR, 'skills'));
const skillFiles = ['SKILL.md', ...skillDirs.map((d) => `skills/${d}/SKILL.md`)];
const subSkills = skillDirs.filter((d) => d !== 'cinematic-motion-engine');
const docs = [...skillFiles, 'rules/AGENTS.md', 'CODEX.md', 'README.md', 'agents/cme-motion-director.md'];
const frontmatter = (text) => text.match(/^---\n([\s\S]*?)\n---/)[1];

test('every skill has portable frontmatter and the current version', () => {
  for (const rel of skillFiles) {
    const fm = frontmatter(read(rel));
    const keys = [...fm.matchAll(/^([a-z-]+):/gm)].map((m) => m[1]);
    assert.deepEqual(keys, ['name', 'description', 'license', 'metadata'], rel);
    const name = fm.match(/^name: (.+)$/m)[1];
    const expected = rel === 'SKILL.md' ? 'cinematic-motion-engine' : rel.split('/')[1];
    assert.equal(name, expected, rel);
    const description = fm.match(/^description: "(.*)"$/m)[1];
    assert.ok(description.length <= 1024 && !/[<>]/.test(description), `${rel}: description`);
    assert.match(description, /Use /, `${rel}: description must say when to use it`);
    assert.match(description, /Gunakan /, `${rel}: description needs Indonesian triggers`);
    assert.equal(fm.match(/^\s+version: "(.+)"$/m)[1], CME_VERSION, rel);
  }
});

test('every sub-skill follows the shared structure and reaches the engine from its own folder', () => {
  for (const dir of subSkills) {
    const rel = `skills/${dir}/SKILL.md`;
    const text = read(rel);
    for (const heading of ['## When to Use', '## Engine Location', '## Done When', '## Bahasa Indonesia', '## Orchestration & Integration']) {
      assert.ok(text.includes(heading), `${rel} is missing "${heading}"`);
    }
    assert.doesNotMatch(text, /(?:node|python) scripts\//, `${rel}: script paths must start with $CME`);
    assert.ok(read('SKILL.md').includes(`\`${dir}\``), `master skill does not list ${dir}`);
  }
});

test('relative links in skills resolve', () => {
  for (const rel of skillFiles) {
    for (const [, link] of read(rel).matchAll(/\]\((\.{1,2}\/[^)#]+)\)/g)) {
      assert.ok(fs.existsSync(path.join(ROOT_DIR, path.dirname(rel), link)), `${rel} -> ${link}`);
    }
  }
});

test('documented CME runtime APIs exist', () => {
  const scope = {};
  new Function('window', 'module', read('assets/cme-core.js')).call(scope, scope, { exports: {} });
  const CME = scope.CME;
  assert.ok(CME, 'runtime did not load');
  for (const rel of docs) {
    for (const [api] of read(rel).matchAll(/\bCME\.[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*/g)) {
      if (/\.(js|mjs)$/.test(api)) continue;
      const value = api.split('.').slice(1).reduce((obj, key) => obj?.[key], CME);
      assert.notEqual(value, undefined, `${rel} mentions ${api}`);
    }
  }
});

test('documented CLI commands and flags exist', () => {
  const commands = Object.fromEntries(
    [...read('scripts/cme.mjs').matchAll(/^\s+'?([a-z-]+)'?: '([\w-]+\.mjs)'/gm)].map((m) => [m[1], m[2]])
  );
  commands.doctor = 'cme.mjs';
  for (const rel of docs) {
    // Arguments are only the command-like tokens right after the command, so flags named later in prose are ignored.
    const invocation = /cme\.mjs"? ([a-z][a-z-]*)((?: +(?:\[[^\]\n]*\]|"[^"\n]*"|<[^>\n]*>|--[\w-]+(?:=(?:"[^"\n]*"|<[^>\n]*>|[^\s`|\]]+))?|\.{0,2}\/[^\s`|]*|[\w.\/-]+\.(?:json|html|mp4|srt|vtt|txt|wav|mp3)))*)/g;
    for (const [, command, args] of read(rel).matchAll(invocation)) {
      assert.ok(commands[command], `${rel}: unknown command "${command}"`);
      const source = read(`scripts/${commands[command]}`);
      for (const [flag] of args.matchAll(/--[a-zA-Z][\w-]*/g)) {
        assert.ok(source.includes(flag), `${rel}: "${command}" has no flag ${flag}`);
      }
    }
  }
});

test('the storyboard example in cme-storyboard-director compiles', () => {
  const example = JSON.parse(read('skills/cme-storyboard-director/SKILL.md').match(/```json\n([\s\S]*?)```/)[1]);
  assert.match(compileStoryboardToHtml(example), /window\.OPENER/);
});
