(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const soundToggle = document.getElementById('soundToggle');
  const soundIcon = document.getElementById('soundIcon');
  const pauseToggle = document.getElementById('pauseToggle');
  const pauseIcon = document.getElementById('pauseIcon');
  const pauseLabel = document.getElementById('pauseLabel');
  const jumpBtn = document.getElementById('jumpBtn');
  const duckBtn = document.getElementById('duckBtn');

  const Sprites = window.DinoSprites;
  const Audio = window.DinoAudio;

  // Logical game dimensions
  const WIDTH = 800;
  const HEIGHT = 260;
  const GROUND_Y = 216;
  const DINO_X = 64;

  // Physics constants
  const GRAVITY = 2250;
  const FAST_FALL_GRAVITY = 5600;
  const JUMP_VELOCITY = -750;
  const SHORT_HOP_CUTOFF = -310;

  // Progression constants
  const INITIAL_SPEED = 390;
  const MAX_SPEED = 860;
  const SPEED_ACCEL = 11; // px/s per second
  const SCORE_RATE = 11.5; // points per second at initial speed
  const BIRD_UNLOCK_SCORE = 150;
  const NIGHT_CYCLE_SCORE = 700;
  const HIGH_SCORE_KEY = 'dino_runner_high_score_v1';

  const STAND_SIZE = Sprites.getSize('dinoIdle');
  const DUCK_SIZE = Sprites.getSize('dinoDuck1');
  const BIRD_SIZE = Sprites.getSize('birdUp');
  const CACTUS_SMALL_SIZE = Sprites.getSize('cactusSmall');
  const CACTUS_LARGE_SIZE = Sprites.getSize('cactusLarge');

  const PALETTES = {
    day: {
      bg: '#ffffff',
      ink: '#535353',
      muted: '#9b9b9b',
      cloud: '#dadada',
      dust: '#b8b8b8',
      hitbox: 'rgba(220, 38, 38, 0.85)',
    },
    night: {
      bg: '#202327',
      ink: '#e8eaed',
      muted: '#8b9198',
      cloud: '#383d45',
      dust: '#5f6670',
      hitbox: 'rgba(248, 113, 113, 0.9)',
    },
  };

  // High-DPI canvas scaling for razor-sharp pixels
  function setupCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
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
      // Ignore storage errors in private mode
    }
  }

  // Input state
  const keys = {
    jumpHeld: false,
    duckHeld: false,
  };

  let showHitboxes = false;
  let lastTimestamp = 0;

  // Core game state
  const state = {
    mode: 'idle', // 'idle' | 'playing' | 'paused' | 'gameover'
    speed: INITIAL_SPEED,
    score: 0,
    highScore: loadHighScore(),
    lastMilestone: 0,
    milestoneFlashTimer: 0,
    milestoneScoreShown: 0,
    isNight: false,
    nightTimer: 0,
    shakeTimer: 0,
    gameOverCooldown: 0,
    blinkTimer: 2.2,
    isBlinking: false,

    dino: {
      x: DINO_X,
      y: GROUND_Y - STAND_SIZE.height,
      vy: 0,
      onGround: true,
      ducking: false,
      animTimer: 0,
      frame: 0,
      jumpBufferTimer: 0,
    },

    obstacles: [],
    nextObstacleDist: 360,
    groundPebbles: [],
    clouds: [],
    stars: [],
    particles: [],
  };

  function initScenery() {
    state.groundPebbles = [];
    for (let x = 0; x < WIDTH + 120; x += 26 + Math.random() * 44) {
      state.groundPebbles.push({
        x,
        y: GROUND_Y + 6 + Math.floor(Math.random() * 14),
        w: 2 + Math.floor(Math.random() * 8),
        h: Math.random() < 0.7 ? 2 : 3,
      });
    }

    state.clouds = [
      { x: 180, y: 52, speedFactor: 0.16 },
      { x: 460, y: 34, speedFactor: 0.12 },
      { x: 710, y: 66, speedFactor: 0.2 },
    ];

    state.stars = [];
    for (let i = 0; i < 16; i++) {
      state.stars.push({
        x: Math.random() * WIDTH,
        y: 22 + Math.random() * 95,
        phase: Math.random() * Math.PI * 2,
        size: Math.random() < 0.65 ? 2 : 3,
      });
    }
  }

  function setNightMode(enabled) {
    if (state.isNight === enabled) return;
    state.isNight = enabled;
    document.body.classList.toggle('night-mode', enabled);
  }

  function resetGame(startImmediately = true) {
    state.mode = startImmediately ? 'playing' : 'idle';
    state.speed = INITIAL_SPEED;
    state.score = 0;
    state.lastMilestone = 0;
    state.milestoneFlashTimer = 0;
    state.shakeTimer = 0;
    state.gameOverCooldown = 0;

    state.dino.y = GROUND_Y - STAND_SIZE.height;
    state.dino.vy = 0;
    state.dino.onGround = true;
    state.dino.ducking = false;
    state.dino.animTimer = 0;
    state.dino.frame = 0;
    state.dino.jumpBufferTimer = 0;

    state.obstacles = [];
    state.particles = [];
    state.nextObstacleDist = 340;
    setNightMode(false);
    updatePauseUI();
  }

  function spawnDust(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y - Math.random() * 4,
        vx: -state.speed * (0.25 + Math.random() * 0.25) - Math.random() * 35,
        vy: -25 - Math.random() * 55,
        life: 0.22 + Math.random() * 0.2,
        maxLife: 0.42,
        size: Math.random() < 0.5 ? 2 : 3,
      });
    }
  }

  function triggerJump() {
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
      // Small jump buffer so pressing Space right before landing feels responsive
      state.dino.jumpBufferTimer = 0.11;
    }
  }

  function performJump() {
    state.dino.vy = JUMP_VELOCITY;
    state.dino.onGround = false;
    state.dino.ducking = false;
    state.dino.jumpBufferTimer = 0;
    spawnDust(state.dino.x + 14, GROUND_Y, 6);
    Audio.playJump();
  }

  function releaseJump() {
    if (state.mode === 'playing' && !state.dino.onGround && state.dino.vy < SHORT_HOP_CUTOFF) {
      state.dino.vy = SHORT_HOP_CUTOFF;
    }
  }

  function spawnObstacle() {
    const canSpawnBird = state.score >= BIRD_UNLOCK_SCORE;
    const birdChance = state.score >= 500 ? 0.34 : 0.26;
    const isBird = canSpawnBird && Math.random() < birdChance;

    if (isBird) {
      // Three classic Chrome Dino bird lanes:
      // 0 = low (jump over), 1 = mid (duck under!), 2 = high (stay on ground)
      const lanes = [
        { y: GROUND_Y - 34, label: 'low' },
        { y: GROUND_Y - 56, label: 'mid' },
        { y: GROUND_Y - 94, label: 'high' },
      ];
      // Favor mid & low lanes so ducking/jumping stays engaging
      const roll = Math.random();
      const lane = roll < 0.48 ? lanes[1] : roll < 0.82 ? lanes[0] : lanes[2];

      state.obstacles.push({
        type: 'bird',
        x: WIDTH + 24,
        y: lane.y,
        width: BIRD_SIZE.width,
        height: BIRD_SIZE.height,
        animTimer: 0,
        frame: 0,
        speedOffset: (Math.random() - 0.35) * 45,
      });

      const minGap = Math.max(270, state.speed * 0.66);
      state.nextObstacleDist = minGap + Math.random() * 220;
      return;
    }

    // Cactus cluster (1 to 3 cacti, unlocked gradually by speed/score)
    const maxCount = state.score > 300 ? 3 : state.score > 80 ? 2 : 1;
    const count = 1 + Math.floor(Math.random() * maxCount);
    const parts = [];
    let totalWidth = 0;
    let maxHeight = 0;

    for (let i = 0; i < count; i++) {
      const useLarge = state.score > 60 && Math.random() < 0.5;
      const sprite = useLarge ? 'cactusLarge' : 'cactusSmall';
      const size = useLarge ? CACTUS_LARGE_SIZE : CACTUS_SMALL_SIZE;
      const offsetX = totalWidth;
      parts.push({ sprite, offsetX, width: size.width, height: size.height });
      totalWidth += size.width - 2; // Slight overlap looks tight and cohesive
      maxHeight = Math.max(maxHeight, size.height);
    }

    totalWidth += 2;

    state.obstacles.push({
      type: 'cactus',
      x: WIDTH + 24,
      y: GROUND_Y - maxHeight,
      width: totalWidth,
      height: maxHeight,
      parts,
    });

    const minGap = Math.max(240, state.speed * 0.58) + totalWidth;
    state.nextObstacleDist = minGap + Math.random() * 230;
  }

  function getDinoHitbox() {
    if (state.dino.ducking && state.dino.onGround) {
      return {
        x: state.dino.x + 8,
        y: GROUND_Y - DUCK_SIZE.height + 6,
        w: DUCK_SIZE.width - 14,
        h: DUCK_SIZE.height - 8,
      };
    }
    return {
      x: state.dino.x + 10,
      y: state.dino.y + 6,
      w: STAND_SIZE.width - 18,
      h: STAND_SIZE.height - 10,
    };
  }

  function getObstacleHitbox(obs) {
    if (obs.type === 'bird') {
      return {
        x: obs.x + 6,
        y: obs.y + 6,
        w: obs.width - 12,
        h: obs.height - 14,
      };
    }
    return {
      x: obs.x + 5,
      y: obs.y + 5,
      w: obs.width - 10,
      h: obs.height - 6,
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

  function update(dt) {
    if (state.mode === 'idle') {
      state.blinkTimer -= dt;
      if (state.blinkTimer <= 0) {
        state.isBlinking = !state.isBlinking;
        state.blinkTimer = state.isBlinking ? 0.14 : 2.0 + Math.random() * 2.5;
      }
      return;
    }

    if (state.mode === 'paused') {
      return;
    }

    if (state.mode === 'gameover') {
      if (state.gameOverCooldown > 0) state.gameOverCooldown -= dt;
      if (state.shakeTimer > 0) state.shakeTimer -= dt;
      updateParticles(dt);
      return;
    }

    // Playing state
    state.speed = Math.min(MAX_SPEED, state.speed + SPEED_ACCEL * dt);

    // Score progression
    const prevScoreInt = Math.floor(state.score);
    state.score += SCORE_RATE * (state.speed / INITIAL_SPEED) * dt;
    const scoreInt = Math.floor(state.score);

    if (scoreInt > state.highScore) {
      state.highScore = scoreInt;
    }

    // 100-point milestone chime & flash
    const milestone = Math.floor(scoreInt / 100) * 100;
    if (milestone >= 100 && milestone > state.lastMilestone && prevScoreInt < milestone) {
      state.lastMilestone = milestone;
      state.milestoneScoreShown = milestone;
      state.milestoneFlashTimer = 1.2;
      Audio.playMilestone();
    }

    if (state.milestoneFlashTimer > 0) {
      state.milestoneFlashTimer -= dt;
    }

    // Day / Night cycle every 700 points
    const cyclePhase = Math.floor(scoreInt / NIGHT_CYCLE_SCORE) % 2;
    setNightMode(cyclePhase === 1);

    // Dino physics
    const dino = state.dino;
    dino.ducking = keys.duckHeld && dino.onGround;

    if (dino.jumpBufferTimer > 0) {
      dino.jumpBufferTimer -= dt;
    }

    if (!dino.onGround) {
      const gravity = keys.duckHeld ? FAST_FALL_GRAVITY : GRAVITY;
      dino.vy += gravity * dt;
      dino.y += dino.vy * dt;

      const standTop = GROUND_Y - STAND_SIZE.height;
      if (dino.y >= standTop) {
        dino.y = standTop;
        dino.vy = 0;
        dino.onGround = true;
        spawnDust(dino.x + 14, GROUND_Y, 5);

        if (dino.jumpBufferTimer > 0 && !keys.duckHeld) {
          performJump();
        } else {
          dino.ducking = keys.duckHeld;
        }
      }
    } else {
      // Running leg animation speed scales with run speed
      const stepInterval = Math.max(0.055, 0.115 * (INITIAL_SPEED / state.speed));
      dino.animTimer += dt;
      if (dino.animTimer >= stepInterval) {
        dino.animTimer = 0;
        dino.frame = 1 - dino.frame;
        if (Math.random() < 0.35) {
          spawnDust(dino.x + 12, GROUND_Y, 1);
        }
      }
    }

    // Move ground pebbles
    for (const pebble of state.groundPebbles) {
      pebble.x -= state.speed * dt;
      if (pebble.x + pebble.w < 0) {
        pebble.x = WIDTH + 10 + Math.random() * 60;
        pebble.y = GROUND_Y + 6 + Math.floor(Math.random() * 14);
        pebble.w = 2 + Math.floor(Math.random() * 8);
      }
    }

    // Move clouds
    for (const cloud of state.clouds) {
      cloud.x -= state.speed * cloud.speedFactor * dt;
      if (cloud.x < -70) {
        cloud.x = WIDTH + 30 + Math.random() * 120;
        cloud.y = 26 + Math.random() * 74;
      }
    }

    // Twinkle stars
    for (const star of state.stars) {
      star.phase += dt * 2.4;
      star.x -= state.speed * 0.03 * dt;
      if (star.x < 0) star.x = WIDTH;
    }

    // Spawn & move obstacles
    state.nextObstacleDist -= state.speed * dt;
    if (state.nextObstacleDist <= 0) {
      spawnObstacle();
    }

    const dinoBox = getDinoHitbox();

    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obs = state.obstacles[i];
      const moveSpeed = state.speed + (obs.speedOffset || 0);
      obs.x -= moveSpeed * dt;

      if (obs.type === 'bird') {
        obs.animTimer += dt;
        if (obs.animTimer >= 0.16) {
          obs.animTimer = 0;
          obs.frame = 1 - obs.frame;
        }
      }

      if (rectsOverlap(dinoBox, getObstacleHitbox(obs))) {
        handleGameOver();
        return;
      }

      if (obs.x + obs.width < -40) {
        state.obstacles.splice(i, 1);
      }
    }

    updateParticles(dt);
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
  }

  function handleGameOver() {
    state.mode = 'gameover';
    state.shakeTimer = 0.18;
    state.gameOverCooldown = 0.3;
    saveHighScore(state.highScore);
    spawnDust(state.dino.x + 20, state.dino.y + 20, 10);
    Audio.playGameOver();
  }

  function formatScore(num) {
    return String(Math.min(99999, Math.floor(num))).padStart(5, '0');
  }

  function render() {
    const palette = state.isNight ? PALETTES.night : PALETTES.day;

    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = (state.shakeTimer / 0.18) * 5;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Background
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Night sky: stars & moon
    if (state.isNight) {
      for (const star of state.stars) {
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(star.phase));
        ctx.fillStyle = `rgba(232, 234, 237, ${alpha.toFixed(2)})`;
        ctx.fillRect(Math.round(star.x), Math.round(star.y), star.size, star.size);
      }
      Sprites.draw(ctx, 'moon', WIDTH - 140, 38, palette.muted, 2);
    }

    // Clouds
    for (const cloud of state.clouds) {
      Sprites.draw(ctx, 'cloud', cloud.x, cloud.y, palette.cloud, 2);
    }

    // Ground horizon line
    ctx.fillStyle = palette.ink;
    ctx.fillRect(0, GROUND_Y, WIDTH, 2);

    // Ground pebbles
    ctx.fillStyle = palette.muted;
    for (const pebble of state.groundPebbles) {
      ctx.fillRect(Math.round(pebble.x), pebble.y, pebble.w, pebble.h);
    }

    // Dust particles
    ctx.fillStyle = palette.dust;
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Obstacles
    for (const obs of state.obstacles) {
      if (obs.type === 'bird') {
        const sprite = obs.frame === 0 ? 'birdUp' : 'birdDown';
        Sprites.draw(ctx, sprite, obs.x, obs.y, palette.ink);
      } else {
        for (const part of obs.parts) {
          Sprites.draw(
            ctx,
            part.sprite,
            obs.x + part.offsetX,
            GROUND_Y - part.height,
            palette.ink
          );
        }
      }

      if (showHitboxes) {
        const box = getObstacleHitbox(obs);
        ctx.strokeStyle = palette.hitbox;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(box.x, box.y, box.w, box.h);
      }
    }

    // Dino sprite
    const dino = state.dino;
    let dinoSprite = 'dinoIdle';
    let drawY = dino.y;

    if (state.mode === 'gameover') {
      dinoSprite = 'dinoDead';
      drawY = dino.ducking && dino.onGround ? GROUND_Y - STAND_SIZE.height : dino.y;
    } else if (state.mode === 'idle') {
      dinoSprite = state.isBlinking ? 'dinoBlink' : 'dinoIdle';
    } else if (!dino.onGround) {
      dinoSprite = 'dinoIdle';
    } else if (dino.ducking) {
      dinoSprite = dino.frame === 0 ? 'dinoDuck1' : 'dinoDuck2';
      drawY = GROUND_Y - DUCK_SIZE.height;
    } else {
      dinoSprite = dino.frame === 0 ? 'dinoRun1' : 'dinoRun2';
    }

    Sprites.draw(ctx, dinoSprite, dino.x, drawY, palette.ink);

    if (showHitboxes) {
      const box = getDinoHitbox();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(box.x, box.y, box.w, box.h);
    }

    // Score HUD (top-right)
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

    if (state.highScore > 0) {
      ctx.fillStyle = palette.muted;
      ctx.fillText(`HI ${formatScore(state.highScore)}`, WIDTH - 94, 18);
    }

    const hideScoreForBlink =
      state.milestoneFlashTimer > 0 && Math.floor(state.milestoneFlashTimer * 8) % 2 === 0;

    if (!hideScoreForBlink) {
      const displayedScore =
        state.milestoneFlashTimer > 0 ? state.milestoneScoreShown : state.score;
      ctx.fillStyle = palette.ink;
      ctx.fillText(formatScore(displayedScore), WIDTH - 20, 18);
    }

    // Idle overlay
    if (state.mode === 'idle') {
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.ink;
      ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText('НАЖМИ SPACE ИЛИ КЛИКНИ, ЧТОБЫ НАЧАТЬ', WIDTH / 2, 102);

      ctx.fillStyle = palette.muted;
      ctx.font = '400 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText('Прыгай через кактусы и приседай под птицами', WIDTH / 2, 130);
    }

    // Pause overlay
    if (state.mode === 'paused') {
      ctx.fillStyle = state.isNight ? 'rgba(24, 26, 29, 0.55)' : 'rgba(255, 255, 255, 0.65)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.textAlign = 'center';
      ctx.fillStyle = palette.ink;
      ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText('ПАУЗА', WIDTH / 2, 102);

      ctx.fillStyle = palette.muted;
      ctx.font = '400 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText('Нажми P или Space, чтобы продолжить', WIDTH / 2, 134);
    }

    // Game Over overlay
    if (state.mode === 'gameover') {
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.ink;
      ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText('G A M E   O V E R', WIDTH / 2, 82);

      const iconSize = Sprites.getSize('restartIcon', 2);
      Sprites.draw(
        ctx,
        'restartIcon',
        WIDTH / 2 - iconSize.width / 2,
        118,
        palette.ink,
        2
      );

      ctx.fillStyle = palette.muted;
      ctx.font = '400 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText('Space или клик — сыграть снова', WIDTH / 2, 156);
    }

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
    }
    updatePauseUI();
  }

  function updatePauseUI() {
    const paused = state.mode === 'paused';
    pauseIcon.textContent = paused ? '▶' : '⏸';
    pauseLabel.textContent = paused ? 'Продолжить' : 'Пауза';
    pauseToggle.setAttribute('aria-pressed', String(paused));
  }

  function updateSoundUI() {
    const muted = Audio.isMuted();
    soundIcon.textContent = muted ? '🔇' : '🔊';
    soundToggle.setAttribute('aria-pressed', String(muted));
  }

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    const code = e.code;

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
      e.preventDefault();
      if (state.mode === 'playing' || state.mode === 'paused') {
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

  // Auto-pause if user switches tabs mid-run
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.mode === 'playing') {
      state.mode = 'paused';
      updatePauseUI();
    }
  });

  // Mouse / tap directly on canvas
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    keys.jumpHeld = true;
    triggerJump();
  });

  window.addEventListener('pointerup', () => {
    if (keys.jumpHeld) {
      keys.jumpHeld = false;
      releaseJump();
    }
  });

  // Dedicated mobile buttons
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

  // Toolbar buttons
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

  window.addEventListener('resize', setupCanvasResolution);

  // Boot
  setupCanvasResolution();
  initScenery();
  updateSoundUI();
  updatePauseUI();
  requestAnimationFrame(loop);
})();
