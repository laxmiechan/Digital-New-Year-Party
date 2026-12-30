import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceFinaleCharge,
  applyBasteAction,
  applyFanAction,
  applyFlipAction,
  calculateComboMultiplier,
  calculateCookVisualColor,
  calculateDishStars,
  calculateFireworkScore,
  createInitialBbqState,
  evaluateCookProgress,
  formatCountdown,
  stepBbqSimulation,
} from './rules';

test('combo multiplier scales monotonically and clamps', () => {
  assert.equal(calculateComboMultiplier(1), 1);
  assert.equal(calculateComboMultiplier(3), 1.5);
  assert.equal(calculateComboMultiplier(100), calculateComboMultiplier(12));
});

test('firework score respects type, combo, and finale bonus', () => {
  const normalRocket = calculateFireworkScore('skyrocket', 1, false);
  const comboRocket = calculateFireworkScore('skyrocket', 5, false);
  const finaleRocket = calculateFireworkScore('skyrocket', 5, true);
  assert.ok(comboRocket > normalRocket);
  assert.ok(finaleRocket > comboRocket);
  assert.ok(calculateFireworkScore('petasan', 1) > calculateFireworkScore('sparkler', 1));
});

test('finale charge clamps cleanly between 0 and 100', () => {
  assert.equal(advanceFinaleCharge(95, 20), 100);
  assert.equal(advanceFinaleCharge(10, -30), 0);
});

test('countdown formats mm:ss with leading zeroes', () => {
  assert.equal(formatCountdown(65), '01:05');
  assert.equal(formatCountdown(9.1), '00:10');
  assert.equal(formatCountdown(0), '00:00');
});

test('bbq flow progresses from fan -> baste -> grill -> serve', () => {
  let state = createInitialBbqState('sate');
  assert.equal(state.phase, 'fan');

  // Fan until coals are ready
  for (let i = 0; i < 6; i++) {
    state = applyFanAction(state);
  }
  assert.equal(state.phase, 'baste');
  assert.equal(state.tool, 'kuas');

  // Baste across all skewers
  for (let i = 0; i < 4; i++) {
    state = applyBasteAction(state, null, 30);
  }
  assert.equal(state.phase, 'grill');
  assert.equal(state.tool, 'capit');

  // Simulate until golden window
  for (let i = 0; i < 60; i++) {
    state = stepBbqSimulation(state, 0.1);
  }
  assert.ok(state.items[0].sideA > 30);

  // Force all items into perfect window and flip twice
  state = {
    ...state,
    burnedCount: 0,
    items: state.items.map((item) => ({ ...item, sideA: 78, sideB: 0 })),
  };
  for (let i = 0; i < state.items.length; i++) {
    state = applyFlipAction(state, i);
  }
  assert.ok(state.items.every((item) => item.flipped && !item.done));

  state = {
    ...state,
    items: state.items.map((item) => ({ ...item, sideB: 78 })),
  };
  for (let i = 0; i < state.items.length; i++) {
    state = applyFlipAction(state, i);
  }
  assert.equal(state.phase, 'serve');
  assert.equal(calculateDishStars(state), 3);
});

test('cook grading and visual color transition from raw to golden to charred', () => {
  assert.equal(evaluateCookProgress(30, 'ikan'), 'kurang');
  assert.equal(evaluateCookProgress(78, 'ikan'), 'sempurna');
  assert.equal(evaluateCookProgress(99, 'ikan'), 'gosong');

  const raw = calculateCookVisualColor(0, 0);
  const golden = calculateCookVisualColor(72, 100);
  const burnt = calculateCookVisualColor(100, 50);
  assert.ok(raw.r > golden.r);
  assert.ok(golden.r > burnt.r);
});
