// Global Leaderboard client for Dino Runner (Modal FastAPI backend)
// To switch backend later (e.g. Cloudflare D1), just update API_BASE below.
window.DinoLeaderboard = (() => {
  const API_BASE = 'https://ruslanlizogub0201--dino-runner-leaderboard-api.us-east.modal.run';
  const PLAYER_NAME_KEY = 'dino_runner_player_name_v1';

  let cachedData = {
    best: null,
    top: [],
    totalRuns: 0,
    totalPlayers: 0,
    loaded: false,
    error: null,
  };

  const listeners = new Set();

  function notify() {
    for (const fn of listeners) {
      try {
        fn(cachedData);
      } catch {
        // Ignore subscriber errors
      }
    }
  }

  function subscribe(fn) {
    listeners.add(fn);
    fn(cachedData);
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

  async function fetchLeaderboard(limit = 10) {
    try {
      const res = await fetch(`${API_BASE}/leaderboard?limit=${limit}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      cachedData = {
        best: data.best || null,
        top: Array.isArray(data.top) ? data.top : [],
        totalRuns: Number(data.totalRuns || 0),
        totalPlayers: Number(data.totalPlayers || 0),
        loaded: true,
        error: null,
      };
      notify();
      return cachedData;
    } catch (err) {
      cachedData = {
        ...cachedData,
        loaded: true,
        error: err instanceof Error ? err.message : 'Network error',
      };
      notify();
      return cachedData;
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
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}`);
    }

    cachedData = {
      best: data.best || null,
      top: Array.isArray(data.top) ? data.top : [],
      totalRuns: Number(data.totalRuns || 0),
      totalPlayers: Number(data.totalPlayers || 0),
      loaded: true,
      error: null,
    };
    notify();
    return data;
  }

  function getCached() {
    return cachedData;
  }

  return {
    API_BASE,
    subscribe,
    getSavedName,
    saveName,
    fetchLeaderboard,
    submitScore,
    getCached,
  };
})();
