// Pure difficulty progression & character catalog (shared by browser game and Node tests)
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.DinoProgression = api;
})(typeof window !== 'undefined' ? window : globalThis, () => {
  const INITIAL_SPEED = 470;
  const ABSOLUTE_MAX_SPEED = 1360;

  const CHARACTERS = [
    {
      id: 'dino',
      name: 'Рекс',
      subtitle: 'Изумрудный тираннозавр',
      icon: '🦖',
      accent: '#10b981',
    },
    {
      id: 'lara',
      name: 'Лара',
      subtitle: 'Искательница приключений',
      icon: '🏹',
      accent: '#0ea5e9',
    },
    {
      id: 'geralt',
      name: 'Геральт',
      subtitle: 'Ведьмак из Ривии',
      icon: '⚔️',
      accent: '#94a3b8',
    },
  ];

  const TIERS = [
    {
      level: 1,
      minScore: 0,
      name: 'Разминка',
      shortName: 'Ур. 1',
      badgeColor: '#10b981',
      baseSpeed: 470,
      endSpeed: 640,
      gravityScale: 1.0,
      birdChance: 0.24,
      swoopBirdChance: 0,
      tumbleweedChance: 0,
      comboChance: 0,
      twinBirdChance: 0,
      maxCactusCount: 2,
      gapMultiplier: 1.0,
      windIntensity: 0,
    },
    {
      level: 2,
      minScore: 1000,
      name: 'Ускорение',
      shortName: 'Ур. 2',
      badgeColor: '#0ea5e9',
      baseSpeed: 640,
      endSpeed: 790,
      gravityScale: 1.07,
      birdChance: 0.32,
      swoopBirdChance: 0.15,
      tumbleweedChance: 0.12,
      comboChance: 0.18,
      twinBirdChance: 0,
      maxCactusCount: 3,
      gapMultiplier: 0.94,
      windIntensity: 0.2,
    },
    {
      level: 3,
      minScore: 2000,
      name: 'Песчаная буря',
      shortName: 'Ур. 3',
      badgeColor: '#f59e0b',
      baseSpeed: 790,
      endSpeed: 930,
      gravityScale: 1.15,
      birdChance: 0.36,
      swoopBirdChance: 0.35,
      tumbleweedChance: 0.22,
      comboChance: 0.28,
      twinBirdChance: 0.14,
      maxCactusCount: 3,
      gapMultiplier: 0.89,
      windIntensity: 0.45,
    },
    {
      level: 4,
      minScore: 3000,
      name: 'Хищный каньон',
      shortName: 'Ур. 4',
      badgeColor: '#f97316',
      baseSpeed: 930,
      endSpeed: 1060,
      gravityScale: 1.24,
      birdChance: 0.4,
      swoopBirdChance: 0.48,
      tumbleweedChance: 0.26,
      comboChance: 0.36,
      twinBirdChance: 0.26,
      maxCactusCount: 3,
      gapMultiplier: 0.84,
      windIntensity: 0.68,
    },
    {
      level: 5,
      minScore: 4000,
      name: 'Огненный мираж',
      shortName: 'Ур. 5',
      badgeColor: '#ef4444',
      baseSpeed: 1060,
      endSpeed: 1180,
      gravityScale: 1.32,
      birdChance: 0.44,
      swoopBirdChance: 0.58,
      tumbleweedChance: 0.3,
      comboChance: 0.44,
      twinBirdChance: 0.34,
      maxCactusCount: 3,
      gapMultiplier: 0.8,
      windIntensity: 0.88,
    },
  ];

  function getCharacterById(id) {
    return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
  }

  function getDifficultyForScore(score) {
    const safeScore = Math.max(0, Number(score) || 0);
    const tierIndex = Math.floor(safeScore / 1000);
    const progressInTier = (safeScore % 1000) / 1000;

    if (tierIndex < TIERS.length) {
      const tier = TIERS[tierIndex];
      const speed = tier.baseSpeed + (tier.endSpeed - tier.baseSpeed) * progressInTier;
      return {
        ...tier,
        progressInTier,
        nextThreshold: (tierIndex + 1) * 1000,
        speed: Math.round(speed),
        speedMult: Number((speed / INITIAL_SPEED).toFixed(2)),
      };
    }

    // Endless scaling for 5000, 6000, 7000+ (Level 6, 7, 8...)
    const extraLevels = tierIndex - TIERS.length; // 0 at 5000, 1 at 6000...
    const level = TIERS.length + 1 + extraLevels;
    const baseSpeed = Math.min(ABSOLUTE_MAX_SPEED - 40, 1180 + extraLevels * 45);
    const endSpeed = Math.min(ABSOLUTE_MAX_SPEED, baseSpeed + 45);
    const speed = Math.min(ABSOLUTE_MAX_SPEED, baseSpeed + (endSpeed - baseSpeed) * progressInTier);

    return {
      level,
      minScore: tierIndex * 1000,
      name: extraLevels === 0 ? 'Легенда пустыни' : `Легенда пустыни +${extraLevels}`,
      shortName: `Ур. ${level}`,
      badgeColor: '#a855f7',
      baseSpeed,
      endSpeed,
      gravityScale: Math.min(1.52, 1.38 + extraLevels * 0.04),
      birdChance: 0.46,
      swoopBirdChance: Math.min(0.75, 0.62 + extraLevels * 0.04),
      tumbleweedChance: 0.32,
      comboChance: Math.min(0.58, 0.48 + extraLevels * 0.03),
      twinBirdChance: Math.min(0.45, 0.38 + extraLevels * 0.02),
      maxCactusCount: 3,
      gapMultiplier: Math.max(0.73, 0.78 - extraLevels * 0.015),
      windIntensity: 1.0,
      progressInTier,
      nextThreshold: (tierIndex + 1) * 1000,
      speed: Math.round(speed),
      speedMult: Number((speed / INITIAL_SPEED).toFixed(2)),
    };
  }

  /**
   * Computes a guaranteed physically passable horizontal gap after an obstacle
   * given current speed, gravity scale, and obstacle width.
   */
  function computeFairGap(speed, gravityScale, obstacleWidth, gapMultiplier) {
    const baseGravity = 2750 * gravityScale;
    const jumpVel = 930 * Math.sqrt(gravityScale);
    const fullAirTime = (2 * jumpVel) / baseGravity;
    // Ensure enough landing + reaction distance even at 1360 px/s
    const minRecoveryDist = speed * (fullAirTime * 0.72 + 0.14) * gapMultiplier;
    const minGap = Math.max(300, minRecoveryDist) + obstacleWidth;
    const variance = Math.max(150, 270 * gapMultiplier);
    return {
      minGap: Math.round(minGap),
      maxGap: Math.round(minGap + variance),
    };
  }

  /**
   * Computes fair spacing between the 1st and 2nd obstacle in a combo pair
   * (e.g. jump cactus -> land -> duck under mid-bird, or duck mid-bird -> jump low-bird).
   */
  function computeComboOffset(speed, gravityScale, firstWidth, kind) {
    const baseGravity = 2750 * gravityScale;
    const jumpVel = 930 * Math.sqrt(gravityScale);
    const fullAirTime = (2 * jumpVel) / baseGravity;

    if (kind === 'duck-then-jump') {
      // Player stays on ground ducking, then taps jump right after bird passes
      return Math.round(firstWidth + Math.max(220, speed * 0.38));
    }
    // 'jump-then-duck': player jumps over first obstacle, lands (or fast-falls), then ducks
    return Math.round(firstWidth + Math.max(290, speed * (fullAirTime * 0.62)));
  }

  return {
    INITIAL_SPEED,
    ABSOLUTE_MAX_SPEED,
    CHARACTERS,
    TIERS,
    getCharacterById,
    getDifficultyForScore,
    computeFairGap,
    computeComboOffset,
  };
});
