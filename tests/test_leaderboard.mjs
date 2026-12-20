import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leaderboardSrc = fs.readFileSync(path.join(rootDir, 'js/leaderboard.js'), 'utf8');
const gameJsSrc = fs.readFileSync(path.join(rootDir, 'js/game.js'), 'utf8');

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function loadLeaderboardWithMockFetch(fetchImpl) {
  const windowObj = {
    DinoProgression: { GAME_VERSION: '4.1' },
  };
  const sandbox = {
    window: windowObj,
    fetch: fetchImpl,
    URLSearchParams,
    localStorage: {
      getItem: () => '',
      setItem: () => {},
    },
  };
  vm.runInNewContext(leaderboardSrc, sandbox, { filename: 'js/leaderboard.js' });
  return windowObj.DinoLeaderboard;
}

function makeResponse(payload, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => payload,
  };
}

test('switching hero filter clears stale modal best while loading and updates atomically on resolve', async () => {
  const pending = new Map();
  const Leaderboard = loadLeaderboardWithMockFetch((url) => {
    const u = new URL(url);
    const key = `${u.searchParams.get('version')}:${u.searchParams.get('character')}`;
    const d = createDeferred();
    pending.set(key, d);
    return d.promise;
  });

  const snapshots = [];
  Leaderboard.subscribe((snap) => {
    snapshots.push({
      seasonBest: snap.season.best ? { ...snap.season.best } : null,
      modal: {
        version: snap.modal.version,
        characterFilter: snap.modal.characterFilter,
        loaded: snap.modal.loaded,
        error: snap.modal.error,
        best: snap.modal.best ? { ...snap.modal.best } : null,
        topLen: snap.modal.top.length,
        totalRuns: snap.modal.totalRuns,
        totalPlayers: snap.modal.totalPlayers,
      },
    });
  });

  // 1. Load "all" tab -> Lara 875
  const allPromise = Leaderboard.fetchLeaderboard(10, { version: '4.1', character: 'all' });
  pending.get('4.1:all').resolve(
    makeResponse({
      version: '4.1',
      currentVersion: '4.1',
      characterFilter: 'all',
      availableVersions: ['4.1', 'legacy'],
      best: { name: 'PlayerA', score: 875, character: 'lara' },
      top: [{ rank: 1, name: 'PlayerA', score: 875, character: 'lara' }],
      totalRuns: 5,
      totalPlayers: 2,
    })
  );
  await allPromise;

  assert.equal(Leaderboard.getModalData().best.score, 875);
  assert.equal(Leaderboard.getModalData().best.character, 'lara');

  // 2. Switch to "geralt" -> immediately enters loading state with NO stale Lara score
  const geraltPromise = Leaderboard.fetchLeaderboard(10, { version: '4.1', character: 'geralt' });
  const whileLoading = snapshots[snapshots.length - 1];

  assert.equal(whileLoading.modal.characterFilter, 'geralt');
  assert.equal(whileLoading.modal.loaded, false);
  assert.equal(whileLoading.modal.best, null, 'Stale Lara record must not remain while Geralt is loading');
  assert.equal(whileLoading.modal.topLen, 0);
  assert.equal(whileLoading.modal.totalRuns, 0);
  assert.equal(whileLoading.modal.totalPlayers, 0);
  // Topbar overall season cache must stay intact
  assert.equal(whileLoading.seasonBest.score, 875);

  // 3. Resolve "geralt" -> Geralt 468 appears with loaded=true
  pending.get('4.1:geralt').resolve(
    makeResponse({
      version: '4.1',
      currentVersion: '4.1',
      characterFilter: 'geralt',
      availableVersions: ['4.1', 'legacy'],
      best: { name: 'PlayerB', score: 468, character: 'geralt' },
      top: [{ rank: 1, name: 'PlayerB', score: 468, character: 'geralt' }],
      totalRuns: 2,
      totalPlayers: 1,
    })
  );
  await geraltPromise;

  const afterLoad = Leaderboard.getModalData();
  assert.equal(afterLoad.loaded, true);
  assert.equal(afterLoad.characterFilter, 'geralt');
  assert.equal(afterLoad.best.score, 468);
  assert.equal(afterLoad.best.character, 'geralt');
});

test('rapid filter switches ignore out-of-order responses and errors never show stale best', async () => {
  const pending = new Map();
  const Leaderboard = loadLeaderboardWithMockFetch((url) => {
    const u = new URL(url);
    const key = `${u.searchParams.get('version')}:${u.searchParams.get('character')}`;
    const d = createDeferred();
    pending.set(key, d);
    return d.promise;
  });

  // Start geralt, then immediately switch to dino before geralt returns
  const geraltPromise = Leaderboard.fetchLeaderboard(10, { version: '4.1', character: 'geralt' });
  const dinoPromise = Leaderboard.fetchLeaderboard(10, { version: '4.1', character: 'dino' });

  // Stale geralt response arrives first
  pending.get('4.1:geralt').resolve(
    makeResponse({
      version: '4.1',
      currentVersion: '4.1',
      characterFilter: 'geralt',
      availableVersions: ['4.1'],
      best: { name: 'PlayerB', score: 468, character: 'geralt' },
      top: [{ rank: 1, name: 'PlayerB', score: 468, character: 'geralt' }],
      totalRuns: 2,
      totalPlayers: 1,
    })
  );
  await geraltPromise;

  // Modal must still be loading dino with no stale geralt best
  assert.equal(Leaderboard.getModalData().characterFilter, 'dino');
  assert.equal(Leaderboard.getModalData().loaded, false);
  assert.equal(Leaderboard.getModalData().best, null);

  // Dino request fails -> error shown with no stale best
  pending.get('4.1:dino').resolve(makeResponse({}, false, 503));
  await dinoPromise;

  assert.equal(Leaderboard.getModalData().characterFilter, 'dino');
  assert.equal(Leaderboard.getModalData().loaded, true);
  assert.equal(Leaderboard.getModalData().error, 'HTTP 503');
  assert.equal(Leaderboard.getModalData().best, null);
});

test('renderLeaderboardUI hides worldRecordSpotlight before checking modal.best when loading or errored', () => {
  const fnStart = gameJsSrc.indexOf('function renderLeaderboardUI(');
  const fnEnd = gameJsSrc.indexOf('function refreshModalLeaderboard(');
  assert.ok(fnStart !== -1 && fnEnd > fnStart, 'Expected renderLeaderboardUI function in js/game.js');

  const body = gameJsSrc.slice(fnStart, fnEnd);
  const loadingIdx = body.indexOf('if (!modal.loaded)');
  const errorIdx = body.indexOf('if (modal.error)');
  const bestIdx = body.indexOf('if (modal.best)');

  assert.ok(loadingIdx !== -1 && errorIdx !== -1 && bestIdx !== -1);
  assert.ok(
    loadingIdx < bestIdx && errorIdx < bestIdx,
    'worldRecordSpotlight must only render after !modal.loaded and modal.error guards'
  );
  assert.ok(
    body.slice(loadingIdx, errorIdx).includes("worldRecordSpotlight.classList.add('hidden')"),
    'worldRecordSpotlight must be hidden while loading'
  );
  assert.ok(
    body.slice(errorIdx, bestIdx).includes("worldRecordSpotlight.classList.add('hidden')"),
    'worldRecordSpotlight must be hidden on error'
  );
});
