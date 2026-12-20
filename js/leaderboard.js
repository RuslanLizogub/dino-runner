// Global Leaderboard client for Dino Runner (Modal FastAPI backend)
// Version-scoped seasons + fair per-hero leaderboards.
// To switch backend later (e.g. Cloudflare D1), just update API_BASE below.
window.DinoLeaderboard = (() => {
  const API_BASE = 'https://ruslanlizogub0201--dino-runner-leaderboard-api.us-east.modal.run';
  const PLAYER_NAME_KEY = 'dino_runner_player_name_v1';
  const GAME_VERSION = (window.DinoProgression && window.DinoProgression.GAME_VERSION) || '4.1';

  function createEmptyBoard(version = GAME_VERSION, characterFilter = 'all') {
    return {
      version,
      currentVersion: GAME_VERSION,
      isCurrentVersion: version === GAME_VERSION,
      characterFilter,
      availableVersions: [GAME_VERSION],
      best: null,
      top: [],
      totalRuns: 0,
      totalPlayers: 0,
      loaded: false,
      error: null,
    };
  }

  // Always holds the live current-version overall board for HUD / Game Over / Submit bar
  let currentSeasonData = createEmptyBoard(GAME_VERSION, 'all');
  // Holds whatever version + hero filter the user is viewing inside the Leaderboard Modal
  let modalViewData = createEmptyBoard(GAME_VERSION, 'all');
  let activeModalRequestSeq = 0;

  const listeners = new Set();

  function getSnapshot() {
    return {
      season: currentSeasonData,
      modal: modalViewData,
    };
  }

  function notify() {
    const snap = getSnapshot();
    for (const fn of listeners) {
      try {
        fn(snap);
      } catch {
        // Ignore subscriber errors
      }
    }
  }

  function subscribe(fn) {
    listeners.add(fn);
    fn(getSnapshot());
    return () => listeners.delete(fn);
  }

  function getSavedName() {
    try {
      return localStorage.getItem(PLAYER_NAME_KEY) || '';
    } catch {
      return '';
    }
  }

  function saveName(name) {
    try {
      const cleaned = (name || '').trim().slice(0, 16);
      if (cleaned) {
        localStorage.setItem(PLAYER_NAME_KEY, cleaned);
      }
    } catch {
      // Ignore storage errors
    }
  }

  function parseBoardPayload(data, fallbackVersion, fallbackChar) {
    const ver = data.version || fallbackVersion || GAME_VERSION;
    const currentVer = data.currentVersion || GAME_VERSION;
    const versions =
      Array.isArray(data.availableVersions) && data.availableVersions.length
        ? data.availableVersions
        : [currentVer];

    return {
      version: ver,
      currentVersion: currentVer,
      isCurrentVersion: ver === currentVer,
      characterFilter: data.characterFilter || fallbackChar || 'all',
      availableVersions: versions,
      best: data.best || null,
      top: Array.isArray(data.top) ? data.top : [],
      totalRuns: Number(data.totalRuns || 0),
      totalPlayers: Number(data.totalPlayers || 0),
      loaded: true,
      error: null,
    };
  }

  async function fetchLeaderboard(limit = 10, options = {}) {
    const version = options.version || GAME_VERSION;
    const character = options.character || 'all';
    const isSeasonOverall = version === GAME_VERSION && character === 'all';
    const updateModal = options.updateModal !== false;
    const reqSeq = updateModal ? ++activeModalRequestSeq : activeModalRequestSeq;

    if (updateModal) {
      modalViewData = {
        ...modalViewData,
        version,
        characterFilter: character,
        isCurrentVersion: version === GAME_VERSION,
        best: null,
        top: [],
        totalRuns: 0,
        totalPlayers: 0,
        loaded: false,
        error: null,
      };
      notify();
    }

    try {
      const params = new URLSearchParams({
        limit: String(limit),
        version,
        character,
      });
      const res = await fetch(`${API_BASE}/leaderboard?${params.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const parsed = parseBoardPayload(data, version, character);

      if (isSeasonOverall) {
        currentSeasonData = parsed;
      }
      if (updateModal && reqSeq === activeModalRequestSeq) {
        modalViewData = parsed;
      }
      notify();
      return parsed;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Network error';
      if (isSeasonOverall) {
        currentSeasonData = {
          ...currentSeasonData,
          loaded: true,
          error: errMsg,
        };
      }
      if (updateModal && reqSeq === activeModalRequestSeq) {
        modalViewData = {
          ...modalViewData,
          version,
          characterFilter: character,
          isCurrentVersion: version === GAME_VERSION,
          best: null,
          top: [],
          totalRuns: 0,
          totalPlayers: 0,
          loaded: true,
          error: errMsg,
        };
      }
      notify();
      return updateModal ? modalViewData : currentSeasonData;
    }
  }

  async function submitScore({ name, score, durationSec, maxSpeed, character = 'dino', kills = 0 }) {
    const trimmed = (name || '').trim().slice(0, 16) || 'Анонім';
    saveName(trimmed);

    const res = await fetch(`${API_BASE}/scores`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        name: trimmed,
        score: Math.floor(score),
        durationSec: Math.max(0.5, Number(durationSec) || 1),
        maxSpeed: Number(maxSpeed) || 1.0,
        character: character || 'dino',
        kills: Math.max(0, Math.floor(Number(kills) || 0)),
        version: GAME_VERSION,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}`);
    }

    const parsed = parseBoardPayload(data, GAME_VERSION, 'all');
    currentSeasonData = parsed;
    if (modalViewData.version === GAME_VERSION && modalViewData.characterFilter === 'all') {
      modalViewData = parsed;
    }
    notify();
    return data;
  }

  function getCached() {
    return currentSeasonData;
  }

  function getModalData() {
    return modalViewData;
  }

  return {
    API_BASE,
    GAME_VERSION,
    subscribe,
    getSavedName,
    saveName,
    fetchLeaderboard,
    submitScore,
    getCached,
    getModalData,
  };
})();
