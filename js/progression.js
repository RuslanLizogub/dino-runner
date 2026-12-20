// Pure difficulty progression, hero catalog & asymmetric weapon configs (shared by game and Node tests)
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.DinoProgression = api;
})(typeof window !== 'undefined' ? window : globalThis, () => {
  const GAME_VERSION = '4.1';
  const INITIAL_SPEED = 470;
  const ABSOLUTE_MAX_SPEED = 1360;

  const CHARACTERS = [
    {
      id: 'dino',
      name: 'Рекс',
      subtitle: 'Смарагдовий тиранозавр',
      icon: '🦖',
      accent: '#10b981',
      weapon: {
        id: 'fireball',
        name: 'Вогняна куля',
        icon: '🔥',
        speed: 680,
        range: 440,
        cooldown: 1.45,
        radius: 15,
        splashRadius: 64,
        pierce: false,
        boomerang: false,
        summary: 'Сплеш-вибух по площі · середня дальність · КД 1.45с',
      },
    },
    {
      id: 'lara',
      name: 'Лара',
      subtitle: 'Шукачка пригод',
      icon: '🏹',
      accent: '#0ea5e9',
      weapon: {
        id: 'crossbow',
        name: 'Арбалет',
        icon: '🏹',
        speed: 1280,
        range: 1080,
        cooldown: 0.85,
        radius: 7,
        splashRadius: 0,
        pierce: false,
        boomerang: false,
        summary: 'Миттєвий болт на весь екран · швидкий КД 0.85с · без пробиття',
      },
    },
    {
      id: 'geralt',
      name: 'Ґеральт',
      subtitle: 'Відьмак із Рівії',
      icon: '⚔️',
      accent: '#94a3b8',
      weapon: {
        id: 'sword',
        name: 'Меч-бумеранг',
        icon: '⚔️',
        speed: 780,
        range: 540,
        cooldown: 1.75,
        radius: 13,
        splashRadius: 0,
        pierce: true,
        boomerang: true,
        summary: 'Пробиває наскрізь і повертається бумерангом · КД 1.75с',
      },
    },
  ];

  const MIXED_CHARACTER = {
    id: 'mixed',
    name: 'Змішаний',
    subtitle: 'Зміна героя під час забігу',
    icon: '🔀',
    accent: '#a855f7',
    isMixed: true,
  };

  const TIERS = [
    {
      level: 1,
      minScore: 0,
      name: 'Розминка',
      shortName: 'Рів. 1',
      badgeColor: '#10b981',
      baseSpeed: 470,
      endSpeed: 640,
      gravityScale: 1.0,
      birdChance: 0.25,
      targetChance: 0.2,
      swoopBirdChance: 0,
      tumbleweedChance: 0.08,
      comboChance: 0,
      twinBirdChance: 0,
      maxCactusCount: 2,
      gapMultiplier: 1.0,
      windIntensity: 0,
    },
    {
      level: 2,
      minScore: 1000,
      name: 'Прискорення',
      shortName: 'Рів. 2',
      badgeColor: '#0ea5e9',
      baseSpeed: 640,
      endSpeed: 790,
      gravityScale: 1.07,
      birdChance: 0.32,
      targetChance: 0.18,
      swoopBirdChance: 0.16,
      tumbleweedChance: 0.16,
      comboChance: 0.2,
      twinBirdChance: 0,
      maxCactusCount: 3,
      gapMultiplier: 0.94,
      windIntensity: 0.2,
    },
    {
      level: 3,
      minScore: 2000,
      name: 'Піщана буря',
      shortName: 'Рів. 3',
      badgeColor: '#f59e0b',
      baseSpeed: 790,
      endSpeed: 930,
      gravityScale: 1.15,
      birdChance: 0.36,
      targetChance: 0.16,
      swoopBirdChance: 0.35,
      tumbleweedChance: 0.22,
      comboChance: 0.28,
      twinBirdChance: 0.16,
      maxCactusCount: 3,
      gapMultiplier: 0.89,
      windIntensity: 0.45,
    },
    {
      level: 4,
      minScore: 3000,
      name: 'Хижий каньйон',
      shortName: 'Рів. 4',
      badgeColor: '#f97316',
      baseSpeed: 930,
      endSpeed: 1060,
      gravityScale: 1.24,
      birdChance: 0.4,
      targetChance: 0.15,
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
      name: 'Вогняний міраж',
      shortName: 'Рів. 5',
      badgeColor: '#ef4444',
      baseSpeed: 1060,
      endSpeed: 1180,
      gravityScale: 1.32,
      birdChance: 0.44,
      targetChance: 0.14,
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

  function getRunCharacterMeta(id) {
    if (typeof id === 'string' && id.trim().toLowerCase() === MIXED_CHARACTER.id) {
      return MIXED_CHARACTER;
    }
    return getCharacterById(id);
  }

  function resolveRunCharacter(usedCharacters) {
    if (!usedCharacters) return CHARACTERS[0].id;
    const unique = new Set();
    for (const id of usedCharacters) {
      if (typeof id === 'string' && id.trim().toLowerCase() === MIXED_CHARACTER.id) {
        return MIXED_CHARACTER.id;
      }
      if (id != null && id !== '') {
        unique.add(getCharacterById(id).id);
      }
    }
    if (unique.size === 0) return CHARACTERS[0].id;
    if (unique.size === 1) return [...unique][0];
    return MIXED_CHARACTER.id;
  }

  function getWeaponForCharacter(id) {
    return getCharacterById(id).weapon;
  }

  function isObstacleDestructible(type) {
    return type === 'bird' || type === 'tumbleweed' || type === 'target';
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

    const extraLevels = tierIndex - TIERS.length;
    const level = TIERS.length + 1 + extraLevels;
    const baseSpeed = Math.min(ABSOLUTE_MAX_SPEED - 40, 1180 + extraLevels * 45);
    const endSpeed = Math.min(ABSOLUTE_MAX_SPEED, baseSpeed + 45);
    const speed = Math.min(ABSOLUTE_MAX_SPEED, baseSpeed + (endSpeed - baseSpeed) * progressInTier);

    return {
      level,
      minScore: tierIndex * 1000,
      name: extraLevels === 0 ? 'Легенда пустелі' : `Легенда пустелі +${extraLevels}`,
      shortName: `Рів. ${level}`,
      badgeColor: '#a855f7',
      baseSpeed,
      endSpeed,
      gravityScale: Math.min(1.52, 1.38 + extraLevels * 0.04),
      birdChance: 0.46,
      targetChance: 0.14,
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

  function computeFairGap(speed, gravityScale, obstacleWidth, gapMultiplier) {
    const baseGravity = 2750 * gravityScale;
    const jumpVel = 930 * Math.sqrt(gravityScale);
    const fullAirTime = (2 * jumpVel) / baseGravity;
    const minRecoveryDist = speed * (fullAirTime * 0.72 + 0.14) * gapMultiplier;
    const minGap = Math.max(300, minRecoveryDist) + obstacleWidth;
    const variance = Math.max(150, 270 * gapMultiplier);
    return {
      minGap: Math.round(minGap),
      maxGap: Math.round(minGap + variance),
    };
  }

  function computeComboOffset(speed, gravityScale, firstWidth, kind) {
    const baseGravity = 2750 * gravityScale;
    const jumpVel = 930 * Math.sqrt(gravityScale);
    const fullAirTime = (2 * jumpVel) / baseGravity;

    if (kind === 'duck-then-jump') {
      return Math.round(firstWidth + Math.max(220, speed * 0.38));
    }
    return Math.round(firstWidth + Math.max(290, speed * (fullAirTime * 0.62)));
  }

  return {
    GAME_VERSION,
    INITIAL_SPEED,
    ABSOLUTE_MAX_SPEED,
    CHARACTERS,
    MIXED_CHARACTER,
    TIERS,
    getCharacterById,
    getRunCharacterMeta,
    resolveRunCharacter,
    getWeaponForCharacter,
    isObstacleDestructible,
    getDifficultyForScore,
    computeFairGap,
    computeComboOffset,
  };
});
