import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Progression = require('../js/progression.js');

test('characters catalog includes default dino plus lara and geralt', () => {
  const ids = Progression.CHARACTERS.map((c) => c.id);
  assert.deepEqual(ids, ['dino', 'lara', 'geralt']);
  assert.equal(Progression.getCharacterById(null).id, 'dino');
  assert.equal(Progression.getCharacterById('unknown').id, 'dino');
  assert.equal(Progression.getCharacterById('lara').name, 'Лара');
  assert.equal(Progression.getCharacterById('geralt').name, 'Ґеральт');
});

test('all difficulty tier labels use Ukrainian localization', () => {
  assert.equal(Progression.getDifficultyForScore(0).name, 'Розминка');
  assert.equal(Progression.getDifficultyForScore(0).shortName, 'Рів. 1');
  assert.equal(Progression.getDifficultyForScore(1000).name, 'Прискорення');
  assert.equal(Progression.getDifficultyForScore(2000).name, 'Піщана буря');
  assert.equal(Progression.getDifficultyForScore(3000).name, 'Хижий каньйон');
  assert.equal(Progression.getDifficultyForScore(4000).name, 'Вогняний міраж');
  assert.equal(Progression.getDifficultyForScore(5000).name, 'Легенда пустелі');
});

test('difficulty level increments every 1000 points and never plateaus early', () => {
  const checkpoints = [0, 500, 1000, 1500, 2000, 3000, 4000, 5000, 6000, 7000];
  const results = checkpoints.map((score) => Progression.getDifficultyForScore(score));

  // Verify exact level numbers at each 1000-pt boundary
  assert.equal(results[0].level, 1);
  assert.equal(results[2].level, 2);
  assert.equal(results[4].level, 3);
  assert.equal(results[5].level, 4);
  assert.equal(results[6].level, 5);
  assert.equal(results[7].level, 6);
  assert.equal(results[8].level, 7);
  assert.equal(results[9].level, 8);

  // Speed must strictly increase across 0 -> 1000 -> 2000 -> 3000 -> 4000 -> 5000 -> 6000
  for (let i = 1; i < results.length; i++) {
    assert.ok(
      results[i].speed > results[i - 1].speed,
      `Expected speed at ${checkpoints[i]} (${results[i].speed}) > speed at ${checkpoints[i - 1]} (${results[i - 1].speed})`
    );
  }
});

test('new mechanics unlock progressively at higher 1000-pt tiers', () => {
  const l1 = Progression.getDifficultyForScore(300);
  const l2 = Progression.getDifficultyForScore(1200);
  const l3 = Progression.getDifficultyForScore(2200);
  const l4 = Progression.getDifficultyForScore(3200);
  const l5 = Progression.getDifficultyForScore(4200);
  const l6 = Progression.getDifficultyForScore(5500);

  // Level 1: no tumbleweeds, no combos, no twin birds
  assert.equal(l1.tumbleweedChance, 0);
  assert.equal(l1.comboChance, 0);
  assert.equal(l1.twinBirdChance, 0);
  assert.equal(l1.maxCactusCount, 2);

  // Level 2 (1000+): unlocks 3-cactus clusters, tumbleweeds, swooping birds, combos
  assert.equal(l2.maxCactusCount, 3);
  assert.ok(l2.tumbleweedChance > 0);
  assert.ok(l2.comboChance > 0);
  assert.ok(l2.swoopBirdChance > 0);

  // Level 3 (2000+): unlocks twin bird formations & stronger wind
  assert.ok(l3.twinBirdChance > 0);
  assert.ok(l3.windIntensity > l2.windIntensity);

  // Level 4 & 5 & 6: tighter gaps and higher combo/swoop frequency
  assert.ok(l4.gapMultiplier < l3.gapMultiplier);
  assert.ok(l5.comboChance > l4.comboChance);
  assert.ok(l6.speed > l5.speed);
});

test('jump height stays constant and obstacle gaps remain physically passable up to 10000+', () => {
  const BASE_G = 2750;
  const BASE_V = 930;

  for (const score of [0, 1000, 2000, 3000, 4000, 5000, 8000, 10000]) {
    const diff = Progression.getDifficultyForScore(score);
    const g = BASE_G * diff.gravityScale;
    const v = BASE_V * Math.sqrt(diff.gravityScale);
    const maxJumpHeight = (v * v) / (2 * g);

    // Jump height stays invariant (~157.25 px), easily clearing 78px tall cacti
    assert.ok(
      Math.abs(maxJumpHeight - 157.25) < 0.2,
      `Jump height drifted at score ${score}: ${maxJumpHeight}`
    );

    // Fair gap always exceeds obstacle width + minimum reaction runway
    const gap = Progression.computeFairGap(diff.speed, diff.gravityScale, 110, diff.gapMultiplier);
    assert.ok(gap.minGap >= 410, `Gap too narrow at score ${score}: ${gap.minGap}`);
    assert.ok(gap.maxGap > gap.minGap);

    // Combo offsets remain well-spaced for human reaction
    const jumpThenDuck = Progression.computeComboOffset(diff.speed, diff.gravityScale, 80, 'jump-then-duck');
    const duckThenJump = Progression.computeComboOffset(diff.speed, diff.gravityScale, 66, 'duck-then-jump');
    assert.ok(jumpThenDuck >= 370, `jump-then-duck too tight at ${score}: ${jumpThenDuck}`);
    assert.ok(duckThenJump >= 280, `duck-then-jump too tight at ${score}: ${duckThenJump}`);
  }
});
