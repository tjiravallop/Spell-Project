import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateTurn } from '../src/combat.js';
import { createEnemy, createRun } from '../src/run.js';
import { getCardDescription, getCardFormula, getCardUpgradeComparison, parseSpell, WORDS } from '../src/words.js';

const deck = Object.keys(WORDS);

function cast(phrase, { slots = [0, 1, 2], target = 1, upgrades = {}, configure = () => {} } = {}) {
  const ids = phrase.split(' ');
  const state = createRun('medium-audit-regression');
  state.player.words = deck;
  state.player.hand = ids;
  state.player.maxHp = 200;
  state.player.hp = 10;
  state.player.maxMana = 100;
  state.player.mana = 70;
  Object.assign(state.player.cardUpgrades, upgrades);
  state.enemies = slots.map((slot, index) => ({
    ...createEnemy('striker', index), slot, hp: 1000, maxHp: 1000, armor: 0, ward: 0,
  }));
  configure(state);
  const turn = simulateTurn(state, ids, 'enemy-' + target);
  assert.ok(turn.ok, turn.error);
  return turn;
}

test('fire and ice qualifiers use the components of fused elements across shapes', () => {
  for (const shape of ['shot', 'spear', 'axe', 'chakram', 'wave', 'storm', 'beam', 'shot blast', 'blast shot']) {
    for (const [elem, mod] of [['scald', 'freeze'], ['frostvolt', 'freeze'], ['mist', 'burn']]) {
      assert.ok(parseSpell([...shape.split(' '), elem, mod], deck).ok, shape + ' ' + elem);
    }
  }
});

test('each barrage round produces its blast and devastation divides the storm blast once', () => {
  for (const phrase of ['grand beam fire', 'grand wave fire', 'grand storm fire', 'wave fire blast', 'storm fire blast']) {
    const { events } = cast(phrase + ' barrage');
    assert.equal(events.filter(event => event.type === 'blast').length, 5, phrase);
  }
  const { events } = cast('storm fire blast devastation');
  const centerHits = events.filter(event => event.type === 'damage' && event.target === 'enemy-1');
  assert.equal(centerHits[1].amount, Math.round(centerHits[0].amount / 2));
});

test('storm pull moves the selected enemy and a monsoon wave advances the enemy line once', () => {
  const pull = cast('storm fire pull', { slots: [1, 2, 3] });
  assert.ok(pull.events.filter(e => e.type === 'wall-slam').every(e => e.target !== 'enemy-2'));
  const wave = cast('wave monsoon', { slots: [1, 2, 3] });
  assert.deepEqual(wave.events.filter(e => e.type === 'push').map(e => e.slot), [4, 3, 2]);
  assert.ok(Object.values(wave.summary.enemyStatus).every(enemy => enemy.wetUntil > 1));
});

test('seal +10 punishes a ward even when it blocks the main projectile', () => {
  const result = cast('shot fire seal', {
    upgrades: { seal: 10 },
    configure(state) { state.enemies[1].ward = 1; },
  });
  assert.ok(result.events.some(e => e.type === 'projectile' && e.blocked));
  assert.ok(result.events.some(e => e.type === 'damage' && e.element === 'seal' && e.amount === 15));
  assert.equal(result.summary.manaRefunded, 1);
});

test('Large, fused shields, and spell buffs display and use their upgrades', () => {
  const blood = cast('fill blood large', { upgrades: { large: 10 } });
  const mana = cast('fill mana large', { upgrades: { large: 10 } });
  assert.equal(blood.summary.healed, 42);
  assert.equal(mana.summary.cost, 2);
  assert.equal(mana.summary.manaRestored, 15);
  assert.match(getCardDescription('large', 10), /42 HP.*15 MP/);
  assert.match(getCardFormula('mist', 10), /หนาว \+5/);
  assert.doesNotMatch(getCardUpgradeComparison('mana', 1), /7 →.*7/);
  assert.equal(cast('shield fire pair fire').events.find(e => e.type === 'shield').amount, 9);
  const buff = cast('empower fire pair', { upgrades: { pair: 10 } });
  assert.ok(buff.summary.buffApplied.pct > cast('empower fire pair').summary.buffApplied.pct);
});

test('secondary healing on shields avoids grand upgrade leakage and elemental summon bonuses are visible', () => {
  const shield = cast('shield', { upgrades: { shield: 7 } });
  const grand = cast('grand shield', { upgrades: { grand: 5, shield: 7 } });
  assert.equal(grand.summary.healed, shield.summary.healed);
  const summon = cast('summon dog water', { upgrades: { water: 10 } });
  assert.ok(summon.summary.healed > cast('summon dog water').summary.healed);
  const base = cast('grand summon dog').events.find(e => e.type === 'summon_invoke');
  const upgraded = cast('grand summon dog', { upgrades: { grand: 10 } }).events.find(e => e.type === 'summon_invoke');
  assert.ok(upgraded.hp > base.hp && upgraded.counter > base.counter && upgraded.strike > base.strike);
});
