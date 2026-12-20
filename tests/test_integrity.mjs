import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const gameJs = fs.readFileSync(path.join(rootDir, 'js/game.js'), 'utf8');

test('every DOM id referenced in js/game.js exists in index.html', () => {
  const idMatches = [...gameJs.matchAll(/document\.getElementById\(['"]([^'"]+)['"]\)/g)];
  assert.ok(idMatches.length >= 15, 'Expected game.js to bind UI elements');

  for (const [, id] of idMatches) {
    assert.ok(
      html.includes(`id="${id}"`),
      `Missing id="${id}" in index.html (referenced by js/game.js)`
    );
  }
});

test('all CSS and JS assets in index.html exist and use matching cache-busting query versions', () => {
  const assetRefs = [
    ...[...html.matchAll(/href="(style\.css[^"]*)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/src="(js\/[^"]+)"/g)].map((m) => m[1]),
  ];

  assert.equal(assetRefs.length, 6, `Expected 6 assets (1 CSS + 5 JS), got ${assetRefs.length}`);

  const versions = new Set();
  for (const ref of assetRefs) {
    const [filePath, query] = ref.split('?');
    assert.ok(fs.existsSync(path.join(rootDir, filePath)), `Asset file missing: ${filePath}`);
    assert.ok(query && /^v=\d+\.\d+\.\d+$/.test(query), `Asset ${ref} must have ?v=X.Y.Z cache-buster`);
    versions.add(query);
  }

  assert.equal(versions.size, 1, `All assets should share the same cache-busting version, found: ${[...versions]}`);
});

test('frontend GAME_VERSION matches backend CURRENT_VERSION and index.html version badge', () => {
  const progressionJs = fs.readFileSync(path.join(rootDir, 'js/progression.js'), 'utf8');
  const backendPy = fs.readFileSync(path.join(rootDir, 'backend/modal_leaderboard.py'), 'utf8');

  const jsMatch = progressionJs.match(/const GAME_VERSION = ['"]([^'"]+)['"]/);
  const pyMatch = backendPy.match(/CURRENT_VERSION = ["']([^"']+)["']/);
  const badgeMatch = html.match(/class="version-pill">v([^<]+)</);

  assert.ok(jsMatch, 'Expected GAME_VERSION in js/progression.js');
  assert.ok(pyMatch, 'Expected CURRENT_VERSION in backend/modal_leaderboard.py');
  assert.ok(badgeMatch, 'Expected version-pill badge in index.html');

  assert.equal(jsMatch[1], pyMatch[1], 'Frontend GAME_VERSION must match backend CURRENT_VERSION');
  assert.equal(badgeMatch[1], jsMatch[1], 'index.html version-pill must match GAME_VERSION');
});
