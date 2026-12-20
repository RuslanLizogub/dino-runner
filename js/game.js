(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const stageCard = document.getElementById('stageCard');
  const brandLogo = document.getElementById('brandLogo');
  const soundToggle = document.getElementById('soundToggle');
  const soundIcon = document.getElementById('soundIcon');
  const pauseToggle = document.getElementById('pauseToggle');
  const pauseIcon = document.getElementById('pauseIcon');
  const pauseLabel = document.getElementById('pauseLabel');
  const fullscreenToggle = document.getElementById('fullscreenToggle');
  const leaderboardToggle = document.getElementById('leaderboardToggle');
  const worldBestPill = document.getElementById('worldBestPill');
  const worldBestLabel = document.getElementById('worldBestLabel');
  const biomeIconEl = document.getElementById('biomeIcon');
  const biomeLabelEl = document.getElementById('biomeLabel');
  const speedLabelEl = document.getElementById('speedLabel');
  const killsLabelEl = document.getElementById('killsLabel');
  const hiScoreLabelEl = document.getElementById('hiScoreLabel');
  const tierBadgeEl = document.getElementById('tierBadge');
  const tierProgressFillEl = document.getElementById('tierProgressFill');
  const tierNextLabelEl = document.getElementById('tierNextLabel');
  const weaponInfoBadgeEl = document.getElementById('weaponInfoBadge');
  const weaponInfoDescEl = document.getElementById('weaponInfoDesc');
  const heroButtons = Array.from(document.querySelectorAll('.hero-btn'));
  const jumpBtn = document.getElementById('jumpBtn');
  const duckBtn = document.getElementById('duckBtn');
  const attackBtn = document.getElementById('attackBtn');

  // Post-run submit bar & leaderboard modal
  const submitBar = document.getElementById('submitBar');
  const submitHeadline = document.getElementById('submitHeadline');
  const submitSubtext = document.getElementById('submitSubtext');
  const playerNameInput = document.getElementById('playerNameInput');
  const submitScoreBtn = document.getElementById('submitScoreBtn');
  const openBoardFromBarBtn = document.getElementById('openBoardFromBarBtn');
  const leaderboardModal = document.getElementById('leaderboardModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalMeta = document.getElementById('modalMeta');
  const boardHeroTabs = document.getElementById('boardHeroTabs');
  const boardVersionTabs = document.getElementById('boardVersionTabs');
  const modalCurrentScore = document.getElementById('modalCurrentScore');
  const modalLocalBest = document.getElementById('modalLocalBest');
  const worldRecordSpotlight = document.getElementById('worldRecordSpotlight');
  const spotlightKicker = document.getElementById('spotlightKicker');
  const spotlightDate = document.getElementById('spotlightDate');
  const spotlightScore = document.getElementById('spotlightScore');
  const spotlightPlayer = document.getElementById('spotlightPlayer');
  const spotlightMeta = document.getElementById('spotlightMeta');
  const leaderboardBody = document.getElementById('leaderboardBody');
  const refreshBoardBtn = document.getElementById('refreshBoardBtn');
  const closeBoardBtn = document.getElementById('closeBoardBtn');

  const Progression = window.DinoProgression;
  const Art = window.DinoArt;
  const Audio = window.DinoAudio;
  const Leaderboard = window.DinoLeaderboard;

  // Widescreen logical viewport
  const WIDTH = 1100;
  const HEIGHT = 400;
  const GROUND_Y = 330;
  const DINO_X = 96;

  // Base physics constants
  const BASE_GRAVITY = 2750;
  const BASE_FAST_FALL_GRAVITY = 6800;
  const BASE_JUMP_VELOCITY = -930;
  const BASE_SHORT_HOP_CUTOFF = -380;

  // Performance caps to keep frame times crisp at 60-144 FPS
  const MAX_PARTICLES = 70;
  const MAX_SPEED_LINES = 18;
  const MAX_IMPACTS = 12;
  const MAX_POPUPS = 10;

  const INITIAL_SPEED = Progression.INITIAL_SPEED;
  const GAME_VERSION = Progression.GAME_VERSION;
  const SCORE_RATE = 12;
  const BIRD_UNLOCK_SCORE = 110;
  const TARGET_UNLOCK_SCORE = 30;
  const BIOME_CYCLE_SCORE = 450;
  const HIGH_SCORE_KEY = `dino_runner_high_score_v${GAME_VERSION}`;
  const CHARACTER_KEY = 'dino_runner_character_v1';

  const FLOWER_COLORS = ['#fb7185', '#f472b6', '#fbbf24', '#fb923c', null];
  const LEVEL_HINTS = {
    2: 'Перекотиполе, потрійні кактуси та комбо!',
    3: 'Штормові птеродактилі та піщана буря!',
    4: 'Парні атаки птахів і хижий ритм!',
    5: 'Вогняний темп і щільні ланцюжки перешкод!',
    6: 'Нескінченне прискорення кожні +1000 очок!',
  };

  function setupCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loadHighScore() {
    try {
      const saved = parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10);
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  }

  function saveHighScore(value) {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(Math.floor(value)));
    } catch {
      // Ignore storage errors
    }
  }

  function loadCharacter() {
    try {
      const saved = localStorage.getItem(CHARACTER_KEY);
      return Progression.getCharacterById(saved).id;
    } catch {
      return 'dino';
    }
  }

  function saveCharacter(id) {
    try {
      localStorage.setItem(CHARACTER_KEY, id);
    } catch {
      // Ignore storage errors
    }
  }

  function formatScore(num) {
    return String(Math.min(99999, Math.floor(num))).padStart(5, '0');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('uk-UA', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatDuration(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return null;
    const total = Math.round(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m > 0 ? `${m}хв ${String(s).padStart(2, '0')}с` : `${s}с`;
  }

  const keys = {
    jumpHeld: false,
    duckHeld: false,
  };

  let showHitboxes = false;
  let lastTimestamp = 0;
  let elapsed = 0;
  let activeBodyTheme = 'day';
  let modalOpen = false;
  let modalVersion = GAME_VERSION;
  let modalCharacterFilter = 'all';
  let renderedVersionsKey = '';
  let scoreSubmittedForRun = false;
  let nextObstacleId = 1;

  // Cache last rendered DOM HUD values to avoid redundant DOM writes at 60-144 FPS
  const lastHud = {
    biome: '',
    speed: '',
    kills: -1,
    hi: '',
    tier: '',
    pct: -1,
    next: '',
  };

  const initialCharacter = loadCharacter();

  const state = {
    mode: 'idle', // 'idle' | 'playing' | 'paused' | 'gameover'
    character: initialCharacter,
    runCharacters: [],
    runCharacterId: initialCharacter,
    speed: INITIAL_SPEED,
    gravityScale: 1.0,
    currentLevel: 1,
    levelBanner: null,
    score: 0,
    highScore: loadHighScore(),
    kills: 0,
    streak: 0,
    streakTimer: 0,
    weaponCooldown: 0,
    weaponCooldownMax: 1.45,
    runDurationSec: 0,
    maxSpeedMult: 1.0,
    newRecordBroken: false,
    lastMilestone: 0,
    milestoneFlashTimer: 0,
    milestoneScoreShown: 0,
    shakeTimer: 0,
    gameOverCooldown: 0,
    blinkTimer: 2.2,

    dino: {
      x: DINO_X,
      y: GROUND_Y - 68,
      standW: 64,
      standH: 68,
      duckW: 86,
      duckH: 38,
      vy: 0,
      onGround: true,
      ducking: false,
      isBlinking: false,
      attackAnimTimer: 0,
      swordInFlight: false,
      runCycle: 0,
      scaleX: 1,
      scaleY: 1,
      jumpBufferTimer: 0,
    },

    scenery: {
      farOffset: 0,
      midOffset: 0,
      nearOffset: 0,
      clouds: [],
      pebbles: [],
      stars: [],
      shootingStar: null,
      shootingStarTimer: 3.5,
    },

    obstacles: [],
    projectiles: [],
    impacts: [],
    nextObstacleDist: 440,
    particles: [],
    popups: [],
    speedLines: [],
  };

  function initScenery() {
    state.scenery.clouds = [
      { x: 180, y: 74, scale: 1.05, speedFactor: 0.08 },
      { x: 470, y: 50, scale: 1.35, speedFactor: 0.055 },
      { x: 760, y: 92, scale: 0.85, speedFactor: 0.1 },
      { x: 1020, y: 62, scale: 1.15, speedFactor: 0.07 },
    ];

    state.scenery.pebbles = [];
    for (let x = 20; x < WIDTH + 120; x += 26 + Math.random() * 45) {
      const isTuft = Math.random() < 0.24;
      state.scenery.pebbles.push({
        x,
        y: GROUND_Y + 12 + Math.floor(Math.random() * 44),
        w: 6 + Math.floor(Math.random() * 16),
        h: 3 + Math.floor(Math.random() * 3),
        kind: isTuft ? 'tuft' : 'pebble',
      });
    }

    state.scenery.stars = [];
    for (let i = 0; i < 42; i++) {
      state.scenery.stars.push({
        x: Math.random() * WIDTH,
        y: 16 + Math.random() * 175,
        r: 0.9 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function updateHeroPickerUI() {
    const hero = Progression.getCharacterById(state.character);
    const weapon = hero.weapon;
    brandLogo.textContent = hero.icon;
    weaponInfoBadgeEl.textContent = `${weapon.icon} ${weapon.name}`;
    weaponInfoDescEl.textContent = weapon.summary;
    attackBtn.textContent = `${weapon.icon} Атака`;

    const locked = state.mode === 'playing';
    for (const btn of heroButtons) {
      const active = btn.dataset.character === state.character;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', String(active));
      btn.disabled = locked;
    }
  }

  function recordRunCharacter(charId) {
    const normalized = Progression.getCharacterById(charId).id;
    if (!state.runCharacters.includes(normalized)) {
      state.runCharacters.push(normalized);
    }
    state.runCharacterId = Progression.resolveRunCharacter(state.runCharacters);
  }

  function formatRunHeroesTrail() {
    return state.runCharacters
      .map((id) => {
        const h = Progression.getCharacterById(id);
        return `${h.icon} ${h.name}`;
      })
      .join(' → ');
  }

  function selectCharacter(id) {
    if (state.mode === 'playing') return;
    const hero = Progression.getCharacterById(id);
    if (state.character === hero.id) return;
    state.character = hero.id;
    if (state.mode === 'paused') {
      // Preserve remaining cooldown so switching on pause cannot reset weapon reload
      state.weaponCooldownMax = Math.max(hero.weapon.cooldown, state.weaponCooldown);
    } else {
      state.weaponCooldown = 0;
      state.weaponCooldownMax = hero.weapon.cooldown;
    }
    if (state.mode === 'idle') {
      state.runCharacterId = hero.id;
    }
    state.dino.swordInFlight = false;
    state.projectiles = [];
    saveCharacter(hero.id);
    updateHeroPickerUI();
    state.dino.scaleX = 1.12;
    state.dino.scaleY = 0.9;
    spawnDust(state.dino.x + 30, GROUND_Y, 6, [hero.accent, '#fde047', '#ffffff']);
  }

  function syncOuterTheme(themeName) {
    const next = themeName === 'Ніч' ? 'night' : themeName === 'Захід' ? 'sunset' : 'day';
    if (next === activeBodyTheme) return;
    activeBodyTheme = next;
    document.body.classList.toggle('theme-sunset', next === 'sunset');
    document.body.classList.toggle('theme-night', next === 'night');
  }

  function updateHUD(theme, diff) {
    if (lastHud.biome !== theme.name) {
      lastHud.biome = theme.name;
      biomeIconEl.textContent = theme.icon;
      biomeLabelEl.textContent = theme.name;
      syncOuterTheme(theme.name);
    }

    const mult = `${(state.speed / INITIAL_SPEED).toFixed(1)}x`;
    if (lastHud.speed !== mult) {
      lastHud.speed = mult;
      speedLabelEl.textContent = mult;
    }

    if (lastHud.kills !== state.kills) {
      lastHud.kills = state.kills;
      killsLabelEl.textContent = String(state.kills);
    }

    const hiStr = formatScore(state.highScore);
    if (lastHud.hi !== hiStr) {
      lastHud.hi = hiStr;
      hiScoreLabelEl.textContent = hiStr;
    }

    const tierText = `🔥 ${diff.shortName} · ${diff.name}`;
    if (lastHud.tier !== tierText) {
      lastHud.tier = tierText;
      tierBadgeEl.textContent = tierText;
      tierProgressFillEl.style.backgroundColor = diff.badgeColor;
    }

    const pct = Math.round(diff.progressInTier * 100);
    if (lastHud.pct !== pct) {
      lastHud.pct = pct;
      tierProgressFillEl.style.width = `${pct}%`;
    }

    const nextText = `до ${diff.nextThreshold}`;
    if (lastHud.next !== nextText) {
      lastHud.next = nextText;
      tierNextLabelEl.textContent = nextText;
    }
  }

  function formatVersionLabel(ver, isCurrent) {
    if (ver === 'legacy') return `Архів (до v${GAME_VERSION})`;
    return isCurrent ? `v${ver} · актуальна` : `v${ver}`;
  }

  function formatVersionShort(ver) {
    return ver === 'legacy' ? `архів до v${GAME_VERSION}` : `v${ver}`;
  }

  function syncModalFilterButtons(modal) {
    const heroButtonsList = boardHeroTabs.querySelectorAll('.filter-tab');
    for (const btn of heroButtonsList) {
      const active = btn.dataset.boardCharacter === modal.characterFilter;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    }

    const versions = Array.isArray(modal.availableVersions) && modal.availableVersions.length
      ? modal.availableVersions
      : [GAME_VERSION];
    const key = `${versions.join(',')}|${modal.version}`;
    if (key !== renderedVersionsKey) {
      renderedVersionsKey = key;
      boardVersionTabs.innerHTML = versions
        .map((ver) => {
          const isCur = ver === modal.currentVersion;
          const active = ver === modal.version;
          const label = formatVersionLabel(ver, isCur);
          return `<button class="filter-tab${active ? ' active' : ''}" type="button" role="tab" aria-selected="${active}" data-board-version="${escapeHtml(ver)}">${escapeHtml(label)}</button>`;
        })
        .join('');
    }
  }

  function renderLeaderboardUI(snapshot) {
    const season = snapshot && snapshot.season ? snapshot.season : Leaderboard.getCached();
    const modal = snapshot && snapshot.modal ? snapshot.modal : Leaderboard.getModalData();

    // 1. Topbar world best pill ALWAYS reflects the active game version overall board
    if (season.best) {
      const seasonHero = Progression.getRunCharacterMeta(season.best.character);
      const seasonWhen = formatDateTime(season.best.createdAt);
      worldBestLabel.textContent = `${seasonHero.icon} ${formatScore(season.best.score)} · ${season.best.name}`;
      worldBestPill.title = `Світовий рекорд v${GAME_VERSION}: ${formatScore(season.best.score)} · ${season.best.name} (${seasonHero.icon} ${seasonHero.name}) · ${seasonWhen}`;
    } else if (!season.loaded) {
      worldBestLabel.textContent = '...';
    } else if (season.error) {
      worldBestLabel.textContent = 'офлайн';
    } else {
      worldBestLabel.textContent = `v${GAME_VERSION} · старт`;
      worldBestPill.title = `Новий рейтинг v${GAME_VERSION} ще порожній — стань #1!`;
    }

    // 2. Modal reflects selected version + hero filter
    syncModalFilterButtons(modal);
    const verShort = formatVersionShort(modal.version);
    const filterHero =
      modal.characterFilter && modal.characterFilter !== 'all'
        ? Progression.getRunCharacterMeta(modal.characterFilter)
        : null;

    modalTitle.textContent = filterHero
      ? `🌍 Рейтинг · ${filterHero.icon} ${filterHero.name} (${verShort})`
      : `🌍 Світовий рейтинг · ${verShort}`;

    modalCurrentScore.textContent = formatScore(state.score);
    modalLocalBest.textContent = formatScore(state.highScore);

    if (!modal.loaded) {
      worldRecordSpotlight.classList.add('hidden');
      modalMeta.textContent = filterHero
        ? `Завантаження рейтингу (${filterHero.icon} ${filterHero.name} · ${verShort})...`
        : `Завантаження рейтингу (${verShort})...`;
      leaderboardBody.innerHTML = '<div class="board-empty">Підключаємося до бази рекордів...</div>';
      return;
    }

    if (modal.error) {
      worldRecordSpotlight.classList.add('hidden');
      modalMeta.textContent = 'Не вдалося завантажити рейтинг (локальний рекорд працює)';
      leaderboardBody.innerHTML = `<div class="board-empty">Сервер тимчасово недоступний (${escapeHtml(modal.error)}). Натисни ↻, щоб спробувати знову.</div>`;
      return;
    }

    if (modal.best) {
      const bestHero = Progression.getRunCharacterMeta(modal.best.character);
      const bestLevel = modal.best.level || Math.floor(modal.best.score / 1000) + 1;
      const bestWhen = formatDateTime(modal.best.createdAt);
      const bestDur = formatDuration(modal.best.durationSec);

      spotlightKicker.textContent = filterHero
        ? `👑 РЕКОРД ГЕРОЯ (${filterHero.icon} ${filterHero.name.toUpperCase()}) · ${verShort.toUpperCase()}`
        : `👑 СВІТОВИЙ РЕКОРД · ${verShort.toUpperCase()}`;
      spotlightScore.textContent = formatScore(modal.best.score);
      spotlightDate.textContent = `Коли: ${bestWhen}`;
      spotlightPlayer.textContent = `${modal.best.name} · ${bestHero.icon} ${bestHero.name}`;
      const metaParts = [`Рів. ${bestLevel}`, `макс. ${Number(modal.best.maxSpeed || 1).toFixed(1)}x`];
      if (bestDur) metaParts.push(`час ${bestDur}`);
      if (typeof modal.best.kills === 'number' && modal.best.kills > 0) {
        metaParts.push(`🎯 ${modal.best.kills}`);
      }
      spotlightMeta.textContent = metaParts.join(' · ');
      worldRecordSpotlight.classList.remove('hidden');
    } else {
      worldRecordSpotlight.classList.add('hidden');
    }

    const filterNote = filterHero
      ? ` · Лише чисті забіги (${filterHero.icon} ${filterHero.name})`
      : ' · Нова версія = чистий рейтинг';
    modalMeta.textContent = `Забігів: ${modal.totalRuns} · Гравців: ${modal.totalPlayers}${filterNote}`;

    const archiveNotice = !modal.isCurrentVersion
      ? `<div class="archive-banner">📦 Архів попередньої версії (${escapeHtml(verShort)}) — лише для перегляду. Нові результати записуються в окремий рейтинг v${escapeHtml(GAME_VERSION)}.</div>`
      : '';

    if (!modal.top.length) {
      const emptyMsg = filterHero
        ? `Для героя ${filterHero.icon} ${filterHero.name} у версії ${verShort} ще немає чистих забігів. Змішані забіги сюди не зараховуються!`
        : modal.isCurrentVersion
        ? `Сезон v${GAME_VERSION} відкрито з чистого аркуша — зіграй перший забіг і стань #1! 🏆`
        : 'У цьому архіві немає збережених забігів.';
      leaderboardBody.innerHTML = `${archiveNotice}<div class="board-empty">${escapeHtml(emptyMsg)}</div>`;
      return;
    }

    const myName = (Leaderboard.getSavedName() || '').trim().toLowerCase();
    const medals = ['🥇', '🥈', '🥉'];

    const rows = modal.top
      .map((entry, i) => {
        const rankLabel = medals[i] || `#${entry.rank}`;
        const hero = Progression.getRunCharacterMeta(entry.character);
        const entryLevel = entry.level || Math.floor(entry.score / 1000) + 1;
        const isMe = myName && entry.name.toLowerCase() === myName;
        const dur = formatDuration(entry.durationSec);
        const killsTag = typeof entry.kills === 'number' && entry.kills > 0 ? ` · 🎯 ${entry.kills}` : '';
        const speedTitle = dur
          ? `Макс. швидкість ${Number(entry.maxSpeed || 1).toFixed(1)}x · тривалість ${dur}${killsTag}`
          : `Макс. швидкість ${Number(entry.maxSpeed || 1).toFixed(1)}x${killsTag}`;
        return `
          <tr class="${isMe ? 'is-me' : ''}">
            <td class="rank-cell">${rankLabel}</td>
            <td>${escapeHtml(entry.name)}${isMe ? ' <span style="opacity:0.65">(ти)</span>' : ''}</td>
            <td><span class="hero-tag${hero.isMixed ? ' hero-tag-mixed' : ''}">${hero.icon} ${hero.name}</span></td>
            <td class="num score-cell" title="${speedTitle}">${formatScore(entry.score)}<span class="level-sub">Рів.${entryLevel}</span></td>
            <td class="num date-cell">${formatDateTime(entry.createdAt)}</td>
          </tr>
        `;
      })
      .join('');

    leaderboardBody.innerHTML = `
      ${archiveNotice}
      <table class="board-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Гравець</th>
            <th>Герой</th>
            <th class="num">Скільки</th>
            <th class="num">Коли</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function refreshModalLeaderboard() {
    Leaderboard.fetchLeaderboard(10, {
      version: modalVersion,
      character: modalCharacterFilter,
      updateModal: true,
    });
  }

  function openLeaderboardModal() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      updatePauseUI();
      updateHeroPickerUI();
    }
    modalOpen = true;
    modalVersion = GAME_VERSION;
    modalCharacterFilter = 'all';
    leaderboardModal.classList.remove('hidden');
    refreshModalLeaderboard();
  }

  function closeLeaderboardModal() {
    modalOpen = false;
    leaderboardModal.classList.add('hidden');
    canvas.focus();
  }

  function showSubmitBar() {
    const scoreInt = Math.floor(state.score);
    if (scoreInt < 5) {
      submitBar.classList.add('hidden');
      return;
    }

    scoreSubmittedForRun = false;
    submitScoreBtn.disabled = false;
    submitScoreBtn.textContent = 'Надіслати';

    const cached = Leaderboard.getCached();
    const worldBest = cached.best ? cached.best.score : 0;
    const runHero = Progression.getRunCharacterMeta(state.runCharacterId);
    const isMixed = Boolean(runHero.isMixed);
    const mixedTrail = isMixed ? formatRunHeroesTrail() : '';

    if (scoreInt > worldBest && cached.loaded && !cached.error) {
      submitHeadline.textContent = `🎉 Новий світовий рекорд v${GAME_VERSION} (${runHero.icon} ${runHero.name}): ${formatScore(scoreInt)}!`;
      if (isMixed) {
        submitSubtext.textContent = `Герої: ${mixedTrail} · не йде в залік окремого героя · 🎯 Збито: ${state.kills}`;
      } else {
        submitSubtext.textContent = worldBest > 0
          ? `Ти побив рекорд v${GAME_VERSION} (${formatScore(worldBest)} · ${cached.best.name}) · 🎯 Збито: ${state.kills}`
          : `Стань першим чемпіоном у рейтингу v${GAME_VERSION}! · 🎯 Збито: ${state.kills}`;
      }
    } else {
      submitHeadline.textContent = `Забіг (${runHero.icon} ${runHero.name}): ${formatScore(scoreInt)} · Рів. ${state.currentLevel} · 🎯 ${state.kills}`;
      if (isMixed) {
        submitSubtext.textContent = `Герої забігу: ${mixedTrail} · не йде в залік окремого героя`;
      } else {
        submitSubtext.textContent = worldBest > 0
          ? `Рекорд v${GAME_VERSION} зараз: ${formatScore(worldBest)} (${cached.best.name})`
          : `Надішли результат у чистий рейтинг v${GAME_VERSION}`;
      }
    }

    if (!playerNameInput.value) {
      playerNameInput.value = Leaderboard.getSavedName();
    }
    submitBar.classList.remove('hidden');
  }

  function hideSubmitBar() {
    submitBar.classList.add('hidden');
    if (document.activeElement === playerNameInput) {
      playerNameInput.blur();
    }
  }

  function resetGame(startImmediately = true) {
    const weapon = Progression.getWeaponForCharacter(state.character);
    state.mode = startImmediately ? 'playing' : 'idle';
    state.runCharacters = startImmediately ? [state.character] : [];
    state.runCharacterId = state.character;
    state.speed = INITIAL_SPEED;
    state.gravityScale = 1.0;
    state.currentLevel = 1;
    state.levelBanner = null;
    state.score = 0;
    state.kills = 0;
    state.streak = 0;
    state.streakTimer = 0;
    state.weaponCooldown = 0;
    state.weaponCooldownMax = weapon.cooldown;
    state.runDurationSec = 0;
    state.maxSpeedMult = 1.0;
    state.newRecordBroken = false;
    state.lastMilestone = 0;
    state.milestoneFlashTimer = 0;
    state.shakeTimer = 0;
    state.gameOverCooldown = 0;

    const d = state.dino;
    d.y = GROUND_Y - d.standH;
    d.vy = 0;
    d.onGround = true;
    d.ducking = false;
    d.attackAnimTimer = 0;
    d.swordInFlight = false;
    d.runCycle = 0;
    d.scaleX = 1;
    d.scaleY = 1;
    d.jumpBufferTimer = 0;

    state.obstacles = [];
    state.projectiles = [];
    state.impacts = [];
    state.particles = [];
    state.popups = [];
    state.speedLines = [];
    state.nextObstacleDist = 420;
    hideSubmitBar();
    updatePauseUI();
    updateHeroPickerUI();
  }

  function pushParticle(p) {
    if (state.particles.length >= MAX_PARTICLES) {
      state.particles.shift();
    }
    state.particles.push(p);
  }

  function spawnDust(x, y, count = 6, colors = ['#f59e0b', '#fcd34d', '#d97706']) {
    for (let i = 0; i < count; i++) {
      pushParticle({
        x: x + (Math.random() - 0.5) * 20,
        y: y - Math.random() * 6,
        vx: -state.speed * (0.18 + Math.random() * 0.24) - Math.random() * 40,
        vy: -35 - Math.random() * 85,
        life: 0.28 + Math.random() * 0.24,
        maxLife: 0.52,
        r: 2.5 + Math.random() * 3.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        gravity: 280,
      });
    }
  }

  function spawnCelebrationBurst(x, y, count = 16, palette = ['#fde047', '#34d399', '#fb7185', '#38bdf8', '#a78bfa']) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 190;
      pushParticle({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 65,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        r: 2.8 + Math.random() * 3.2,
        color: palette[i % palette.length],
        gravity: 340,
      });
    }
  }

  function addImpact(kind, x, y, startR, endR, duration = 0.26, color = '#fde047') {
    if (state.impacts.length >= MAX_IMPACTS) state.impacts.shift();
    state.impacts.push({ kind, x, y, startR, endR, life: duration, maxLife: duration, color });
  }

  function addFloatingPopup(text, x, y, color = '#fde047') {
    if (state.popups.length >= MAX_POPUPS) state.popups.shift();
    state.popups.push({
      text,
      x,
      y,
      vy: -58,
      life: 1.0,
      maxLife: 1.0,
      color,
    });
  }

  function triggerJump() {
    if (modalOpen) return;

    if (state.mode === 'idle') {
      resetGame(true);
      performJump();
      return;
    }

    if (state.mode === 'gameover') {
      if (state.gameOverCooldown <= 0) {
        resetGame(true);
      }
      return;
    }

    if (state.mode === 'paused') {
      togglePause();
      return;
    }

    if (state.dino.onGround) {
      performJump();
    } else {
      state.dino.jumpBufferTimer = 0.12;
    }
  }

  function triggerAttack() {
    if (modalOpen || state.mode !== 'playing') return;

    const weapon = Progression.getWeaponForCharacter(state.character);
    if (state.weaponCooldown > 0) return;
    if (weapon.boomerang && state.dino.swordInFlight) return;

    const d = state.dino;
    const isDucking = d.ducking && d.onGround;
    const spawnX = d.x + (isDucking ? 74 : 56);
    const spawnY = isDucking ? GROUND_Y - 22 : d.y + 26;

    state.weaponCooldown = weapon.cooldown;
    state.weaponCooldownMax = weapon.cooldown;
    d.attackAnimTimer = 0.22;

    const proj = {
      kind: weapon.id,
      x: spawnX,
      y: spawnY,
      startX: spawnX,
      vx: weapon.speed,
      radius: weapon.radius,
      range: weapon.range,
      splashRadius: weapon.splashRadius,
      pierce: weapon.pierce,
      boomerang: weapon.boomerang,
      returning: false,
      rotation: 0,
      hitIds: new Set(),
    };

    if (weapon.boomerang) {
      d.swordInFlight = true;
    }

    state.projectiles.push(proj);

    // Subtle recoil squash + muzzle flash particles
    d.scaleX = 0.94;
    d.scaleY = 1.05;
    const muzzleColors =
      weapon.id === 'fireball'
        ? ['#fde047', '#f97316', '#ef4444']
        : weapon.id === 'crossbow'
        ? ['#38bdf8', '#bae6fd', '#ffffff']
        : ['#e2e8f0', '#fbbf24', '#38bdf8'];
    spawnDust(spawnX + 4, spawnY + 4, 4, muzzleColors);
    Audio.playAttack(weapon.id);
  }

  function performJump() {
    const d = state.dino;
    const sqrtScale = Math.sqrt(state.gravityScale);
    d.vy = BASE_JUMP_VELOCITY * sqrtScale;
    d.onGround = false;
    d.ducking = false;
    d.jumpBufferTimer = 0;
    d.scaleX = 0.86;
    d.scaleY = 1.16;

    const dustPalette =
      state.character === 'geralt'
        ? ['#fbbf24', '#94a3b8', '#e2e8f0']
        : state.character === 'lara'
        ? ['#38bdf8', '#fcd34d', '#f59e0b']
        : ['#f59e0b', '#fcd34d', '#d97706'];
    spawnDust(d.x + 28, GROUND_Y, 8, dustPalette);
    Audio.playJump();
  }

  function releaseJump() {
    const cutoff = BASE_SHORT_HOP_CUTOFF * Math.sqrt(state.gravityScale);
    if (state.mode === 'playing' && !state.dino.onGround && state.dino.vy < cutoff) {
      state.dino.vy = cutoff;
    }
  }

  function createCactusObstacle(x, diff) {
    const maxCount =
      state.score < 70 ? 1 : Math.min(diff.maxCactusCount, state.score < 260 ? 2 : 3);
    const count = 1 + Math.floor(Math.random() * maxCount);
    const parts = [];
    let totalWidth = 0;
    let maxHeight = 0;
    const armored = diff.level >= 4;

    for (let i = 0; i < count; i++) {
      const largeChance = diff.level >= 3 ? 0.65 : state.score > 50 ? 0.5 : 0;
      const large = Math.random() < largeChance;
      const w = large ? 36 + Math.floor(Math.random() * 6) : 28 + Math.floor(Math.random() * 5);
      const h = large ? 64 + Math.floor(Math.random() * 14) : 46 + Math.floor(Math.random() * 10);
      const flower = FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)];

      parts.push({
        offsetX: totalWidth,
        width: w,
        height: h,
        flowerColor: flower,
        leftArmY: 0.34 + Math.random() * 0.16,
        rightArmY: 0.44 + Math.random() * 0.18,
      });

      totalWidth += w - 4;
      maxHeight = Math.max(maxHeight, h);
    }

    totalWidth += 4;
    return {
      id: nextObstacleId++,
      type: 'cactus',
      x,
      y: GROUND_Y - maxHeight,
      width: totalWidth,
      height: maxHeight,
      armored,
      parts,
    };
  }

  function createTargetObstacle(x) {
    const w = 44;
    const h = 64;
    return {
      id: nextObstacleId++,
      type: 'target',
      x,
      y: GROUND_Y - h,
      width: w,
      height: h,
    };
  }

  function createBirdObstacle(x, laneKind, diff, forceSwoop = null) {
    const laneY =
      laneKind === 'low'
        ? GROUND_Y - 46
        : laneKind === 'high'
        ? GROUND_Y - 126
        : GROUND_Y - 76;

    const swooping =
      forceSwoop !== null
        ? forceSwoop
        : laneKind === 'mid' && Math.random() < diff.swoopBirdChance;

    const swoopAmp = swooping ? (laneKind === 'mid' ? 11 : 16) : 0;

    return {
      id: nextObstacleId++,
      type: 'bird',
      x,
      baseY: laneY,
      y: laneY,
      width: 66,
      height: 38,
      wingPhase: Math.random() * Math.PI * 2,
      swooping,
      swoopAmp,
      swoopPhase: Math.random() * Math.PI * 2,
      speedOffset: (swooping ? 55 : 25) + Math.random() * (35 + diff.level * 10),
    };
  }

  function createTumbleweedObstacle(x, diff) {
    const size = 40 + Math.floor(Math.random() * 8);
    return {
      id: nextObstacleId++,
      type: 'tumbleweed',
      x,
      y: GROUND_Y - size,
      width: size,
      height: size,
      rotation: 0,
      bouncePhase: Math.random() * Math.PI * 2,
      speedOffset: 95 + diff.level * 22,
    };
  }

  function spawnObstacle(diff) {
    const startX = WIDTH + 60;
    const canSpawnBird = state.score >= BIRD_UNLOCK_SCORE;

    // Level 3+: Twin Pterodactyl Formation (perfect for Geralt pierce or Rex splash!)
    if (canSpawnBird && diff.twinBirdChance > 0 && Math.random() < diff.twinBirdChance * 0.45) {
      const bird1 = createBirdObstacle(startX, 'mid', diff, false);
      const offset = Progression.computeComboOffset(
        state.speed,
        state.gravityScale,
        bird1.width,
        'duck-then-jump'
      );
      const bird2 = createBirdObstacle(startX + offset, 'low', diff, false);
      bird2.speedOffset = bird1.speedOffset;

      state.obstacles.push(bird1, bird2);
      const gap = Progression.computeFairGap(
        state.speed,
        state.gravityScale,
        offset + bird2.width,
        diff.gapMultiplier
      );
      state.nextObstacleDist = gap.minGap + Math.random() * (gap.maxGap - gap.minGap);
      return;
    }

    // Level 2+: Combo Pair (jump cactus/tumbleweed -> duck or shoot mid-bird!)
    if (canSpawnBird && diff.comboChance > 0 && Math.random() < diff.comboChance * 0.5) {
      const first =
        diff.tumbleweedChance > 0 && Math.random() < 0.35
          ? createTumbleweedObstacle(startX, diff)
          : createCactusObstacle(startX, diff);
      if (first.type === 'tumbleweed') first.speedOffset = 40;

      const offset = Progression.computeComboOffset(
        state.speed,
        state.gravityScale,
        first.width,
        'jump-then-duck'
      );
      const bird = createBirdObstacle(startX + offset, 'mid', diff, false);
      bird.speedOffset = 20;

      state.obstacles.push(first, bird);
      const gap = Progression.computeFairGap(
        state.speed,
        state.gravityScale,
        offset + bird.width,
        diff.gapMultiplier
      );
      state.nextObstacleDist = gap.minGap + Math.random() * (gap.maxGap - gap.minGap);
      return;
    }

    // Destructible Target Totem (available from early Level 1!)
    if (state.score >= TARGET_UNLOCK_SCORE && Math.random() < diff.targetChance) {
      const target = createTargetObstacle(startX);
      state.obstacles.push(target);
      const gap = Progression.computeFairGap(
        state.speed,
        state.gravityScale,
        target.width,
        diff.gapMultiplier
      );
      state.nextObstacleDist = gap.minGap + Math.random() * (gap.maxGap - gap.minGap);
      return;
    }

    // Fast Rolling Tumbleweed (destructible!)
    if (state.score >= 80 && diff.tumbleweedChance > 0 && Math.random() < diff.tumbleweedChance) {
      const tw = createTumbleweedObstacle(startX, diff);
      state.obstacles.push(tw);
      const gap = Progression.computeFairGap(
        state.speed + tw.speedOffset * 0.5,
        state.gravityScale,
        tw.width,
        diff.gapMultiplier
      );
      state.nextObstacleDist = gap.minGap + Math.random() * (gap.maxGap - gap.minGap);
      return;
    }

    // Single Pterodactyl (destructible!)
    if (canSpawnBird && Math.random() < diff.birdChance) {
      const roll = Math.random();
      const lane = roll < 0.52 ? 'mid' : roll < 0.86 ? 'low' : 'high';
      const bird = createBirdObstacle(startX, lane, diff);
      state.obstacles.push(bird);
      const gap = Progression.computeFairGap(
        state.speed,
        state.gravityScale,
        bird.width,
        diff.gapMultiplier
      );
      state.nextObstacleDist = gap.minGap + Math.random() * (gap.maxGap - gap.minGap);
      return;
    }

    // Indestructible Cactus cluster
    const cactus = createCactusObstacle(startX, diff);
    state.obstacles.push(cactus);
    const gap = Progression.computeFairGap(
      state.speed,
      state.gravityScale,
      cactus.width,
      diff.gapMultiplier
    );
    state.nextObstacleDist = gap.minGap + Math.random() * (gap.maxGap - gap.minGap);
  }

  function getDinoHitbox() {
    const d = state.dino;
    if (d.ducking && d.onGround) {
      return {
        x: d.x + 10,
        y: GROUND_Y - 33,
        w: 68,
        h: 30,
      };
    }
    return {
      x: d.x + 12,
      y: d.y + 10,
      w: 40,
      h: 54,
    };
  }

  function getObstacleHitbox(obs) {
    if (obs.type === 'bird') {
      return {
        x: obs.x + 6,
        y: obs.y + 9,
        w: 50,
        h: 20,
      };
    }
    if (obs.type === 'tumbleweed') {
      const bounce = Math.abs(Math.sin(obs.bouncePhase || 0)) * 10;
      return {
        x: obs.x + 7,
        y: GROUND_Y - obs.height - bounce + 7,
        w: obs.width - 14,
        h: obs.height - 14,
      };
    }
    if (obs.type === 'target') {
      return {
        x: obs.x + 6,
        y: obs.y + 4,
        w: obs.width - 12,
        h: obs.height - 6,
      };
    }
    return {
      x: obs.x + 8,
      y: obs.y + 8,
      w: Math.max(14, obs.width - 16),
      h: obs.height - 10,
    };
  }

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function circleIntersectsRect(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= r * r;
  }

  function destroyObstacleAt(index) {
    const obs = state.obstacles[index];
    if (!obs) return;
    const box = getObstacleHitbox(obs);
    const cx = box.x + box.w * 0.5;
    const cy = box.y + box.h * 0.5;

    state.obstacles.splice(index, 1);
    state.kills += 1;

    // Combo streak gamification (kills within 4.5s build a streak bonus!)
    if (state.streakTimer > 0) {
      state.streak = Math.min(5, state.streak + 1);
    } else {
      state.streak = 1;
    }
    state.streakTimer = 4.5;

    const basePts = obs.type === 'bird' ? 35 : 25;
    const bonusPts = basePts + (state.streak > 1 ? (state.streak - 1) * 15 : 0);
    state.score += bonusPts;

    const burstColors =
      obs.type === 'bird'
        ? obs.swooping
          ? ['#c084fc', '#a855f7', '#fbbf24', '#ffffff']
          : ['#fb7185', '#f43f5e', '#fbbf24', '#ffffff']
        : obs.type === 'target'
        ? ['#ef4444', '#fef2f2', '#d97706', '#fde047']
        : ['#f59e0b', '#b45309', '#fde68a'];

    spawnCelebrationBurst(cx, cy, 14, burstColors);
    addImpact('shatter', cx, cy, 8, 42, 0.25, burstColors[0]);

    const label =
      state.streak > 1 ? `🔥 СЕРІЯ x${state.streak} +${bonusPts}!` : `🎯 +${bonusPts}`;
    addFloatingPopup(label, cx, cy - 16, state.streak > 1 ? '#fde047' : '#38bdf8');
    Audio.playTargetDestroy();
  }

  function triggerFireballSplash(x, y, splashRadius) {
    addImpact('explosion', x, y, 12, splashRadius, 0.32);
    spawnCelebrationBurst(x, y, 14, ['#fde047', '#f97316', '#ef4444', '#ffffff']);
    for (let j = state.obstacles.length - 1; j >= 0; j--) {
      const target = state.obstacles[j];
      if (!Progression.isObstacleDestructible(target.type)) continue;
      if (circleIntersectsRect(x, y, splashRadius, getObstacleHitbox(target))) {
        destroyObstacleAt(j);
      }
    }
  }

  function updateProjectiles(dt) {
    const d = state.dino;
    const returnTargetX = d.x + 34;
    const returnTargetY = d.ducking && d.onGround ? GROUND_Y - 22 : d.y + 28;

    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];

      if (p.boomerang && p.returning) {
        const dx = returnTargetX - p.x;
        const dy = returnTargetY - p.y;
        const dist = Math.hypot(dx, dy);
        const retSpeed = 860;
        if (dist <= 26 || p.x < d.x - 10) {
          d.swordInFlight = false;
          state.projectiles.splice(i, 1);
          continue;
        }
        p.x += (dx / dist) * retSpeed * dt;
        p.y += (dy / dist) * retSpeed * dt;
        p.rotation -= 26 * dt;
      } else {
        p.x += p.vx * dt;
        if (p.kind === 'sword') {
          p.rotation += 24 * dt;
        } else if (p.kind === 'fireball' && Math.random() < 0.45) {
          pushParticle({
            x: p.x - 10,
            y: p.y + (Math.random() - 0.5) * 10,
            vx: -140 - Math.random() * 60,
            vy: (Math.random() - 0.5) * 40,
            life: 0.2,
            maxLife: 0.2,
            r: 3 + Math.random() * 2,
            color: Math.random() < 0.5 ? '#fde047' : '#f97316',
            gravity: -40,
          });
        }

        // Check max travel range
        if (p.x - p.startX >= p.range || p.x > WIDTH + 40) {
          if (p.boomerang) {
            p.returning = true;
          } else {
            if (p.splashRadius > 0) {
              triggerFireballSplash(p.x, p.y, p.splashRadius * 0.75);
            }
            state.projectiles.splice(i, 1);
            continue;
          }
        }
      }

      // Check collision against obstacles
      let removed = false;
      for (let j = state.obstacles.length - 1; j >= 0; j--) {
        const obs = state.obstacles[j];
        if (p.hitIds.has(obs.id)) continue;

        const box = getObstacleHitbox(obs);
        if (!circleIntersectsRect(p.x, p.y, p.radius, box)) continue;

        p.hitIds.add(obs.id);

        if (Progression.isObstacleDestructible(obs.type)) {
          if (p.splashRadius > 0) {
            // Rex Fireball: destroys target + triggers wide area splash!
            destroyObstacleAt(j);
            triggerFireballSplash(p.x, p.y, p.splashRadius);
            state.projectiles.splice(i, 1);
            removed = true;
            break;
          }

          destroyObstacleAt(j);
          if (!p.pierce) {
            state.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        } else {
          // Indestructible obstacle (cactus): metallic shield ricochet!
          addImpact('ricochet', p.x, p.y, 6, 30, 0.24);
          spawnDust(p.x, p.y, 6, ['#e2e8f0', '#94a3b8', '#fde047']);
          addFloatingPopup('🛡️ Броня!', p.x, p.y - 16, '#e2e8f0');
          Audio.playRicochet();

          if (p.boomerang && !p.returning) {
            p.returning = true;
          } else if (!p.boomerang) {
            state.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }

      if (removed) continue;
    }
  }

  function update(dt) {
    elapsed += dt;

    const d = state.dino;
    d.scaleX += (1 - d.scaleX) * Math.min(1, dt * 14);
    d.scaleY += (1 - d.scaleY) * Math.min(1, dt * 14);
    if (d.attackAnimTimer > 0) d.attackAnimTimer = Math.max(0, d.attackAnimTimer - dt);

    const driftSpeed = state.mode === 'playing' ? state.speed : 55;
    for (const c of state.scenery.clouds) {
      c.x -= driftSpeed * c.speedFactor * dt;
      if (c.x < -120) {
        c.x = WIDTH + 100 + Math.random() * 140;
        c.y = 40 + Math.random() * 78;
      }
    }
    for (const s of state.scenery.stars) {
      s.phase += dt * 2.2;
    }

    if (state.mode === 'idle') {
      state.blinkTimer -= dt;
      if (state.blinkTimer <= 0) {
        state.dino.isBlinking = !state.dino.isBlinking;
        state.blinkTimer = state.dino.isBlinking ? 0.14 : 2.1 + Math.random() * 2.4;
      }
      updateParticlesAndPopups(dt);
      return;
    }

    if (state.mode === 'paused') {
      return;
    }

    if (state.mode === 'gameover') {
      if (state.gameOverCooldown > 0) state.gameOverCooldown -= dt;
      if (state.shakeTimer > 0) state.shakeTimer -= dt;
      updateParticlesAndPopups(dt);
      return;
    }

    // Playing state
    const diff = Progression.getDifficultyForScore(state.score);
    state.speed = diff.speed;
    state.gravityScale = diff.gravityScale;
    state.runDurationSec += dt;
    state.maxSpeedMult = Math.max(state.maxSpeedMult, state.speed / INITIAL_SPEED);

    if (state.weaponCooldown > 0) {
      state.weaponCooldown = Math.max(0, state.weaponCooldown - dt);
    }
    if (state.streakTimer > 0) {
      state.streakTimer = Math.max(0, state.streakTimer - dt);
      if (state.streakTimer === 0) state.streak = 0;
    }

    const prevScoreInt = Math.floor(state.score);
    state.score += SCORE_RATE * (state.speed / INITIAL_SPEED) * dt;

    // Update projectiles & combat hits BEFORE hero collision so last-millisecond shots save you!
    updateProjectiles(dt);

    const scoreInt = Math.floor(state.score);
    const nextDiff = Progression.getDifficultyForScore(state.score);
    if (nextDiff.level > state.currentLevel) {
      state.currentLevel = nextDiff.level;
      state.levelBanner = {
        level: nextDiff.level,
        name: nextDiff.name,
        hint: LEVEL_HINTS[Math.min(6, nextDiff.level)],
        color: nextDiff.badgeColor,
        timer: 2.6,
        maxTimer: 2.6,
      };
      spawnCelebrationBurst(d.x + 36, d.y + 10, 22);
      Audio.playLevelUp();
    }

    if (state.levelBanner) {
      state.levelBanner.timer -= dt;
      if (state.levelBanner.timer <= 0) state.levelBanner = null;
    }

    if (scoreInt > state.highScore) {
      if (!state.newRecordBroken && state.highScore > 20) {
        state.newRecordBroken = true;
        addFloatingPopup('НОВИЙ РЕКОРД!', d.x + 80, d.y - 26, '#fde047');
        spawnCelebrationBurst(d.x + 36, d.y + 16);
      }
      state.highScore = scoreInt;
    }

    const milestone = Math.floor(scoreInt / 100) * 100;
    if (milestone >= 100 && milestone > state.lastMilestone && prevScoreInt < milestone) {
      state.lastMilestone = milestone;
      state.milestoneScoreShown = milestone;
      state.milestoneFlashTimer = 1.25;
      if (milestone % 1000 !== 0) {
        addFloatingPopup(`+${milestone}!`, d.x + 48, d.y - 18, '#fef08a');
        spawnCelebrationBurst(d.x + 36, d.y + 10, 12);
        Audio.playMilestone();
      }
    }

    if (state.milestoneFlashTimer > 0) {
      state.milestoneFlashTimer -= dt;
    }

    state.scenery.farOffset += state.speed * 0.08 * dt;
    state.scenery.midOffset += state.speed * 0.2 * dt;
    state.scenery.nearOffset += state.speed * 0.42 * dt;

    state.scenery.shootingStarTimer -= dt;
    if (state.scenery.shootingStarTimer <= 0) {
      state.scenery.shootingStarTimer = 4 + Math.random() * 5;
      state.scenery.shootingStar = {
        x: 260 + Math.random() * (WIDTH - 300),
        y: 30 + Math.random() * 90,
        len: 70 + Math.random() * 45,
        alpha: 0.95,
      };
    }
    if (state.scenery.shootingStar) {
      const st = state.scenery.shootingStar;
      st.x += 480 * dt;
      st.y += 170 * dt;
      st.alpha -= 1.6 * dt;
      if (st.alpha <= 0) state.scenery.shootingStar = null;
    }

    d.ducking = keys.duckHeld && d.onGround;

    if (d.jumpBufferTimer > 0) {
      d.jumpBufferTimer -= dt;
    }

    if (!d.onGround) {
      const gravity = (keys.duckHeld ? BASE_FAST_FALL_GRAVITY : BASE_GRAVITY) * state.gravityScale;
      d.vy += gravity * dt;
      d.y += d.vy * dt;

      const standTop = GROUND_Y - d.standH;
      if (d.y >= standTop) {
        d.y = standTop;
        d.vy = 0;
        d.onGround = true;
        d.scaleX = 1.15;
        d.scaleY = 0.85;
        spawnDust(d.x + 28, GROUND_Y, 6);
        Audio.playLand();

        if (d.jumpBufferTimer > 0 && !keys.duckHeld) {
          performJump();
        } else {
          d.ducking = keys.duckHeld;
        }
      }
    } else {
      d.runCycle += dt * (11 + (state.speed - INITIAL_SPEED) * 0.014);
      if (Math.random() < (d.ducking ? 0.3 : 0.14)) {
        spawnDust(d.x + 14, GROUND_Y, 1);
      }
    }

    for (const p of state.scenery.pebbles) {
      p.x -= state.speed * dt;
      if (p.x + p.w < -20) {
        p.x = WIDTH + 20 + Math.random() * 80;
        p.y = GROUND_Y + 12 + Math.floor(Math.random() * 44);
        p.w = 6 + Math.floor(Math.random() * 16);
        p.kind = Math.random() < 0.24 ? 'tuft' : 'pebble';
      }
    }

    const windChance = state.speed > 600 ? 0.18 + nextDiff.windIntensity * 0.5 : 0;
    if (windChance > 0 && state.speedLines.length < MAX_SPEED_LINES && Math.random() < windChance) {
      const sandy = nextDiff.windIntensity > 0.35 && Math.random() < 0.45;
      state.speedLines.push({
        x: WIDTH + 30,
        y: 35 + Math.random() * (GROUND_Y - 65),
        len: 45 + Math.random() * (75 + nextDiff.level * 12),
        alpha: 0.18 + Math.random() * (0.18 + nextDiff.windIntensity * 0.18),
        color: sandy ? '253, 224, 71' : '255, 255, 255',
      });
    }
    for (let i = state.speedLines.length - 1; i >= 0; i--) {
      const sl = state.speedLines[i];
      sl.x -= state.speed * 1.55 * dt;
      if (sl.x + sl.len < 0) state.speedLines.splice(i, 1);
    }

    state.nextObstacleDist -= state.speed * dt;
    if (state.nextObstacleDist <= 0) {
      spawnObstacle(nextDiff);
    }

    const dinoBox = getDinoHitbox();

    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obs = state.obstacles[i];
      const moveSpeed = state.speed + (obs.speedOffset || 0);
      obs.x -= moveSpeed * dt;

      if (obs.type === 'bird') {
        obs.wingPhase += dt * (11.5 + nextDiff.level * 0.6);
        if (obs.swooping && obs.swoopAmp > 0) {
          obs.swoopPhase += dt * 4.4;
          obs.y = obs.baseY + Math.sin(obs.swoopPhase) * obs.swoopAmp;
        }
      } else if (obs.type === 'tumbleweed') {
        obs.rotation -= (moveSpeed / (obs.width * 0.5)) * dt;
        obs.bouncePhase += dt * 7.5;
      }

      if (rectsOverlap(dinoBox, getObstacleHitbox(obs))) {
        handleGameOver();
        return;
      }

      if (obs.x + obs.width < -100) {
        state.obstacles.splice(i, 1);
      }
    }

    updateParticlesAndPopups(dt);
  }

  function updateParticlesAndPopups(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }

    for (let i = state.impacts.length - 1; i >= 0; i--) {
      const fx = state.impacts[i];
      fx.life -= dt;
      if (fx.life <= 0) state.impacts.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        state.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }
  }

  function handleGameOver() {
    state.mode = 'gameover';
    state.shakeTimer = 0.24;
    state.gameOverCooldown = 0.32;
    saveHighScore(state.highScore);
    spawnDust(state.dino.x + 30, state.dino.y + 30, 14, ['#fb7185', '#fde047', '#34d399', '#f59e0b']);
    Audio.playGameOver();
    updateHeroPickerUI();
    showSubmitBar();
  }

  function render() {
    const diff = Progression.getDifficultyForScore(state.score);
    const biomePhase = state.score / BIOME_CYCLE_SCORE;
    const theme = Art.getBlendedTheme(biomePhase);
    updateHUD(theme, diff);

    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = (state.shakeTimer / 0.24) * 7;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    Art.drawSkyAndBackdrop(ctx, WIDTH, HEIGHT, GROUND_Y, theme, state.scenery, diff.windIntensity);

    for (const sl of state.speedLines) {
      ctx.strokeStyle = `rgba(${sl.color || '255, 255, 255'}, ${sl.alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.lineTo(sl.x + sl.len, sl.y);
      ctx.stroke();
    }

    for (const obs of state.obstacles) {
      if (obs.type === 'bird') {
        Art.drawPterodactyl(ctx, obs, GROUND_Y);
      } else if (obs.type === 'tumbleweed') {
        Art.drawTumbleweed(ctx, obs, GROUND_Y);
      } else if (obs.type === 'target') {
        Art.drawTargetTotem(ctx, obs, GROUND_Y, elapsed);
      } else {
        Art.drawCactusCluster(ctx, obs, GROUND_Y);
      }

      if (showHitboxes) {
        const box = getObstacleHitbox(obs);
        ctx.strokeStyle = Progression.isObstacleDestructible(obs.type) ? '#f59e0b' : '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(box.x, box.y, box.w, box.h);
      }
    }

    // Impact shockwaves (explosions / shatters / ricochets)
    for (const fx of state.impacts) {
      Art.drawImpactEffect(ctx, fx);
    }

    // Active projectiles (fireball, crossbow bolt, spinning silver sword)
    for (const proj of state.projectiles) {
      Art.drawProjectile(ctx, proj, elapsed);
    }

    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    Art.drawCharacter(ctx, state.dino, GROUND_Y, state.mode, elapsed, state.character);

    if (showHitboxes) {
      const box = getDinoHitbox();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.strokeRect(box.x, box.y, box.w, box.h);
    }

    for (const pop of state.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.font = '800 19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    drawWeaponOverlay();
    drawScoreOverlay(diff);

    if (state.levelBanner && state.mode === 'playing') {
      drawLevelUpBanner(state.levelBanner);
    }

    if (state.mode === 'idle') {
      const hero = Progression.getCharacterById(state.character);
      const readyWord = hero.id === 'lara' ? 'ГОТОВА' : 'ГОТОВИЙ';
      drawCenterCard(
        `${hero.icon}  ${hero.name.toUpperCase()} ${readyWord} ДО ЗАБІГУ!`,
        'Space — стрибок · ↓ — присісти · E / Shift — постріл зброєю',
        `${hero.weapon.icon} ${hero.weapon.name}: ${hero.weapon.summary}`,
        hero.accent
      );
    } else if (state.mode === 'paused') {
      drawDimBackdrop();
      const willBeMixed =
        Progression.resolveRunCharacter([...state.runCharacters, state.character]) ===
        Progression.MIXED_CHARACTER.id;
      const pauseHint = willBeMixed
        ? '⚠️ Забіг буде позначено як «🔀 Змішаний» (не в залік окремого героя)'
        : 'Зміна героя на паузі позначить забіг як «🔀 Змішаний»';
      drawCenterCard(
        'ПАУЗА',
        'Натисни P або Space, щоб продовжити',
        pauseHint,
        willBeMixed ? '#a855f7' : '#38bdf8'
      );
    } else if (state.mode === 'gameover') {
      drawDimBackdrop();
      drawGameOverCard();
    }

    ctx.restore();
  }

  function drawWeaponOverlay() {
    const hero = Progression.getCharacterById(state.character);
    const weapon = hero.weapon;
    const ready = state.weaponCooldown <= 0 && !(weapon.boomerang && state.dino.swordInFlight);
    const ratio = ready
      ? 1
      : weapon.boomerang && state.dino.swordInFlight
      ? 0.35
      : Math.max(0, 1 - state.weaponCooldown / state.weaponCooldownMax);

    const x = 20;
    const y = 18;
    const pillW = 216;
    const pillH = 44;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
    ctx.beginPath();
    ctx.roundRect(x, y, pillW, pillH, 14);
    ctx.fill();

    ctx.strokeStyle = ready ? hero.accent : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = ready ? 1.8 : 1.2;
    ctx.stroke();

    // Keycap badge [E]
    ctx.fillStyle = ready ? hero.accent : 'rgba(148, 163, 184, 0.35)';
    ctx.beginPath();
    ctx.roundRect(x + 10, y + 10, 24, 24, 7);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText('E', x + 22, y + 22.5);

    // Weapon name & status
    ctx.textAlign = 'left';
    ctx.font = '700 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffffff';
    const statusText = ready
      ? `${weapon.icon} ${weapon.name}`
      : weapon.boomerang && state.dino.swordInFlight
      ? `${weapon.icon} У польоті...`
      : `${weapon.icon} Перезарядка...`;
    ctx.fillText(statusText, x + 42, y + 16);

    // Cooldown bar
    const barX = x + 42;
    const barY = y + 28;
    const barW = pillW - 56;
    const barH = 6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 3);
    ctx.fill();

    ctx.fillStyle = ready ? hero.accent : '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(4, barW * ratio), barH, 3);
    ctx.fill();

    ctx.restore();
  }

  function drawScoreOverlay(diff) {
    const hideBlink =
      state.milestoneFlashTimer > 0 && Math.floor(state.milestoneFlashTimer * 8) % 2 === 0;
    const shown = state.milestoneFlashTimer > 0 ? state.milestoneScoreShown : state.score;
    const worldBest = Leaderboard.getCached().best;

    const pillW = worldBest ? 286 : 168;
    const pillH = 44;
    const x = WIDTH - pillW - 20;
    const y = 18;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
    ctx.beginPath();
    ctx.roundRect(x, y, pillW, pillH, 14);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textBaseline = 'middle';

    if (worldBest) {
      ctx.textAlign = 'left';
      ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText(`ТОП ${formatScore(worldBest.score)}`, x + 14, y + pillH * 0.5 + 1);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.fillRect(x + 126, y + 10, 1, pillH - 20);
    } else {
      ctx.textAlign = 'left';
      ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = diff.badgeColor;
      ctx.fillText(`РІВ.${diff.level}`, x + 14, y + pillH * 0.5 + 1);
    }

    if (!hideBlink) {
      ctx.textAlign = 'right';
      ctx.font = '800 24px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = state.milestoneFlashTimer > 0 ? '#fde047' : '#ffffff';
      ctx.fillText(formatScore(shown), x + pillW - 16, y + pillH * 0.5 + 1);
    }
    ctx.restore();
  }

  function drawLevelUpBanner(banner) {
    const progress = 1 - banner.timer / banner.maxTimer;
    const alpha = progress < 0.12 ? progress / 0.12 : progress > 0.8 ? (1 - progress) / 0.2 : 1;
    const ySlide = progress < 0.15 ? (1 - progress / 0.15) * -18 : 0;

    const w = 440;
    const h = 76;
    const cx = WIDTH * 0.5;
    const x = cx - w * 0.5;
    const y = 24 + ySlide;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();

    ctx.strokeStyle = banner.color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = banner.color;
    ctx.font = '800 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`🔥 РІВЕНЬ ${banner.level} — ${banner.name.toUpperCase()}`, cx, y + 14);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(banner.hint, cx, y + 44);
    ctx.restore();
  }

  function drawDimBackdrop() {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawCenterCard(title, subtitle, hint, accentColor) {
    const cardW = 580;
    const cardH = hint ? 132 : 106;
    const cx = WIDTH * 0.5;
    const x = cx - cardW * 0.5;
    const y = 84;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 20);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(cx - 46, y + 12, 92, 4, 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(title, cx, y + 28);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 14.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(subtitle, cx, y + 64);

    if (hint) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(hint, cx, y + 95);
    }
    ctx.restore();
  }

  function drawGameOverCard() {
    const worldBest = Leaderboard.getCached().best;
    const runHero = Progression.getRunCharacterMeta(state.runCharacterId);
    const cardW = 520;
    const cardH = 186;
    const cx = WIDTH * 0.5;
    const x = cx - cardW * 0.5;
    const y = 62;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 22);
    ctx.fill();

    ctx.strokeStyle = 'rgba(251, 113, 133, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    ctx.fillStyle = '#fb7185';
    ctx.font = '800 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('ГРУ ЗАВЕРШЕНО', cx, y + 16);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 14.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(
      `${runHero.icon} ${runHero.name.toUpperCase()} · ${formatScore(state.score)} · РІВ.${state.currentLevel} · 🎯 ${state.kills} · ТВІЙ: ${formatScore(state.highScore)}`,
      cx,
      y + 56
    );

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    let worldLine = `РЕКОРД v${GAME_VERSION}: збережи свій результат нижче!`;
    if (worldBest) {
      const bestHero = Progression.getRunCharacterMeta(worldBest.character);
      worldLine = `РЕКОРД v${GAME_VERSION}: ${formatScore(worldBest.score)} · ${worldBest.name} (${bestHero.icon} ${bestHero.name})`;
    }
    ctx.fillText(worldLine, cx, y + 86);

    const btnW = 232;
    const btnH = 42;
    const bx = cx - btnW * 0.5;
    const by = y + 122;
    const btnGrad = ctx.createLinearGradient(bx, by, bx + btnW, by + btnH);
    btnGrad.addColorStop(0, '#10b981');
    btnGrad.addColorStop(1, '#059669');
    ctx.fillStyle = btnGrad;
    ctx.beginPath();
    ctx.roundRect(bx, by, btnW, btnH, 12);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('↻  Зіграти знову (Space)', cx, by + btnH * 0.5 + 1);

    ctx.restore();
  }

  function loop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      recordRunCharacter(state.character);
    }
    updatePauseUI();
    updateHeroPickerUI();
  }

  function updatePauseUI() {
    const paused = state.mode === 'paused';
    pauseIcon.textContent = paused ? '▶' : '⏸';
    pauseLabel.textContent = paused ? 'Продовжити' : 'Пауза';
    pauseToggle.setAttribute('aria-pressed', String(paused));
  }

  function updateSoundUI() {
    const muted = Audio.isMuted();
    soundIcon.textContent = muted ? '🔇' : '🔊';
    soundToggle.setAttribute('aria-pressed', String(muted));
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      stageCard.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function isTypingInField() {
    const el = document.activeElement;
    return Boolean(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'));
  }

  for (const btn of heroButtons) {
    btn.addEventListener('click', () => {
      selectCharacter(btn.dataset.character);
      canvas.focus();
    });
  }

  submitBar.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (scoreSubmittedForRun) return;

    const scoreInt = Math.floor(state.score);
    if (scoreInt < 1) return;

    submitScoreBtn.disabled = true;
    submitScoreBtn.textContent = 'Зберігаю...';
    submitSubtext.textContent = 'Надсилаємо забіг на сервер...';

    try {
      const res = await Leaderboard.submitScore({
        name: playerNameInput.value,
        score: scoreInt,
        durationSec: Math.max(0.6, state.runDurationSec),
        maxSpeed: Number(state.maxSpeedMult.toFixed(1)),
        character: state.runCharacterId,
        kills: state.kills,
      });

      scoreSubmittedForRun = true;
      submitScoreBtn.textContent = 'Збережено ✓';

      const submittedHero = Progression.getRunCharacterMeta(res.character || state.runCharacterId);
      const heroRankText =
        !submittedHero.isMixed && res.heroRank
          ? ` · ${submittedHero.icon} ${submittedHero.name}: #${res.heroRank}`
          : submittedHero.isMixed
          ? ' · Не йде в залік окремого героя'
          : '';

      if (res.isNewWorldRecord) {
        submitHeadline.textContent = `🏆 Ти #1 у версії v${GAME_VERSION}! (${formatScore(scoreInt)})`;
        submitSubtext.textContent = `Нік: ${res.playerName}${heroRankText}`;
      } else if (res.isNewPersonalBest && res.rank) {
        submitHeadline.textContent = `Збережено в v${GAME_VERSION}! Загальне місце: #${res.rank}`;
        submitSubtext.textContent = `Особистий рекорд оновлено (${res.playerName})${heroRankText}`;
      } else if (res.isNewHeroBest && !submittedHero.isMixed && res.heroRank) {
        submitHeadline.textContent = `Оновлено рекорд героя (${submittedHero.icon} ${submittedHero.name}): #${res.heroRank}`;
        submitSubtext.textContent = `Загальне місце у v${GAME_VERSION}: #${res.rank || '—'}`;
      } else if (res.rank) {
        submitHeadline.textContent = `Забіг враховано · Загальне місце v${GAME_VERSION}: #${res.rank}`;
        submitSubtext.textContent = `Твій найкращий результат у v${GAME_VERSION} вищий за поточний${heroRankText}`;
      } else {
        submitHeadline.textContent = `Забіг надіслано до рейтингу v${GAME_VERSION}!`;
        submitSubtext.textContent = 'Спробуй побити поріг Топ-100';
      }

      playerNameInput.blur();
    } catch (err) {
      submitScoreBtn.disabled = false;
      submitScoreBtn.textContent = 'Повторити';
      submitSubtext.textContent = `Не вдалося надіслати: ${err instanceof Error ? err.message : 'помилка мережі'}`;
    }
  });

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    const code = e.code;

    if (modalOpen) {
      if (code === 'Escape') {
        e.preventDefault();
        closeLeaderboardModal();
      }
      return;
    }

    if (isTypingInField()) {
      if (code === 'Escape') {
        playerNameInput.blur();
      }
      return;
    }

    if (code === 'Digit1' && state.mode !== 'playing') {
      e.preventDefault();
      selectCharacter('dino');
      return;
    }
    if (code === 'Digit2' && state.mode !== 'playing') {
      e.preventDefault();
      selectCharacter('lara');
      return;
    }
    if (code === 'Digit3' && state.mode !== 'playing') {
      e.preventDefault();
      selectCharacter('geralt');
      return;
    }

    if (code === 'KeyE' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'Enter') {
      if (state.mode === 'playing') {
        e.preventDefault();
        triggerAttack();
        return;
      }
    }

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      e.preventDefault();
      if (!keys.jumpHeld) {
        keys.jumpHeld = true;
        triggerJump();
      }
      return;
    }

    if (code === 'ArrowDown' || code === 'KeyS') {
      e.preventDefault();
      keys.duckHeld = true;
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (state.mode === 'playing' || state.mode === 'paused') {
        e.preventDefault();
        togglePause();
      }
      return;
    }

    if (code === 'KeyM') {
      e.preventDefault();
      Audio.toggleMute();
      updateSoundUI();
      return;
    }

    if (code === 'KeyF') {
      e.preventDefault();
      toggleFullscreen();
      return;
    }

    if (code === 'KeyL') {
      e.preventDefault();
      openLeaderboardModal();
      return;
    }

    if (code === 'KeyH') {
      e.preventDefault();
      showHitboxes = !showHitboxes;
    }
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      keys.jumpHeld = false;
      releaseJump();
      return;
    }

    if (code === 'ArrowDown' || code === 'KeyS') {
      keys.duckHeld = false;
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.mode === 'playing') {
      state.mode = 'paused';
      updatePauseUI();
      updateHeroPickerUI();
    }
  });

  // Left click = jump/start, Right click = fire weapon!
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (e.button === 2) {
      triggerAttack();
      return;
    }
    keys.jumpHeld = true;
    triggerJump();
  });

  window.addEventListener('pointerup', () => {
    if (keys.jumpHeld) {
      keys.jumpHeld = false;
      releaseJump();
    }
  });

  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    keys.jumpHeld = true;
    triggerJump();
  });
  jumpBtn.addEventListener('pointerup', () => {
    keys.jumpHeld = false;
    releaseJump();
  });
  jumpBtn.addEventListener('pointercancel', () => {
    keys.jumpHeld = false;
    releaseJump();
  });

  attackBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    triggerAttack();
  });

  duckBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    keys.duckHeld = true;
  });
  duckBtn.addEventListener('pointerup', () => {
    keys.duckHeld = false;
  });
  duckBtn.addEventListener('pointerleave', () => {
    keys.duckHeld = false;
  });
  duckBtn.addEventListener('pointercancel', () => {
    keys.duckHeld = false;
  });

  soundToggle.addEventListener('click', () => {
    Audio.toggleMute();
    updateSoundUI();
    canvas.focus();
  });

  pauseToggle.addEventListener('click', () => {
    if (state.mode === 'playing' || state.mode === 'paused') {
      togglePause();
    }
    canvas.focus();
  });

  fullscreenToggle.addEventListener('click', () => {
    toggleFullscreen();
    canvas.focus();
  });

  leaderboardToggle.addEventListener('click', openLeaderboardModal);
  worldBestPill.addEventListener('click', openLeaderboardModal);
  openBoardFromBarBtn.addEventListener('click', openLeaderboardModal);
  closeBoardBtn.addEventListener('click', closeLeaderboardModal);
  refreshBoardBtn.addEventListener('click', refreshModalLeaderboard);

  boardHeroTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-board-character]');
    if (!btn) return;
    const nextChar = btn.dataset.boardCharacter || 'all';
    if (nextChar === modalCharacterFilter) return;
    modalCharacterFilter = nextChar;
    refreshModalLeaderboard();
  });

  boardVersionTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-board-version]');
    if (!btn) return;
    const nextVer = btn.dataset.boardVersion || GAME_VERSION;
    if (nextVer === modalVersion) return;
    modalVersion = nextVer;
    refreshModalLeaderboard();
  });

  leaderboardModal.addEventListener('click', (e) => {
    if (e.target === leaderboardModal) {
      closeLeaderboardModal();
    }
  });

  window.addEventListener('resize', setupCanvasResolution);

  // Boot
  setupCanvasResolution();
  initScenery();
  updateSoundUI();
  updatePauseUI();
  updateHeroPickerUI();
  Leaderboard.subscribe(renderLeaderboardUI);
  Leaderboard.fetchLeaderboard(10);
  requestAnimationFrame(loop);
})();
