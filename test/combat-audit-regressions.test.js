import test from 'node:test';
import assert from 'node:assert/strict';
import { describeFormulaEffect, MASTER_FORMULAS } from '../src/combos.js';
import { estimateWordCost, openingBlock, simulateTurn } from '../src/combat.js';
import { createEnemy, createRun, getCardSecondaryEffect, prepareEnemies } from '../src/run.js';
import { WORDS } from '../src/words.js';

function fight() {
  const state = createRun('combat-audit', false);
  state.player.words = Object.keys(WORDS);
  state.player.mana = state.player.maxMana = 100;
  state.enemies = [createEnemy('striker', 0), createEnemy('striker', 1)];
  for (const enemy of state.enemies) {
    enemy.hp = enemy.maxHp = 200;
    enemy.ward = 0;
  }
  prepareEnemies(state);
  return state;
}

function cast(state, phrase) {
  state.player.hand = phrase;
  const result = simulateTurn(state, phrase, 'enemy-0');
  assert.equal(result.ok, true, result.error);
  return result;
}

test('Meteor recipes display a single total for Pair and Barrage', () => {
  for (const [key, count] of [['meteor pair', 6], ['meteor barrage', 15]]) {
    const description = describeFormulaEffect(MASTER_FORMULAS.find(entry => entry.key === key));
    assert.match(description, new RegExp(`สุ่มตก ${count} ลูก`));
    assert.doesNotMatch(description, /สุ่มตก 3 ครั้ง/);
  }
});

test('Plasma gets a wet-target bonus and a killing Chakram splash respects the adjacent ward', () => {
  const dry = fight();
  const wet = fight();
  wet.enemies[0].wetUntil = wet.turn + 1;
  const primaryDamage = simulation => simulation.events.find(event => event.type === 'damage' && event.target === 'enemy-0').amount;
  assert.equal(primaryDamage(cast(wet, ['shot', 'plasma'])) - primaryDamage(cast(dry, ['shot', 'plasma'])), 2);

  const state = fight();
  state.player.cardUpgrades.chakram = 10;
  state.player.cardSecondaryUpgrades.chakram = [getCardSecondaryEffect('chakram', 10).id];
  state.enemies[0].hp = 1;
  state.enemies[1].ward = 1;
  const result = cast(state, ['chakram', 'fire']);
  assert.equal(result.summary.wards, 1);
  assert.equal(result.summary.enemyWardAfterTurn['enemy-1'], 0);
  assert.equal(result.summary.finalEnemyHp['enemy-1'], 200);
  assert.ok(result.events.some(event => event.type === 'projectile' && event.target === 'enemy-1' && event.blocked));
});

test('Elemental summon counters obey wet and chill conditions and count intercepted damage', () => {
  const dry = cast(fight(), ['summon', 'dog', 'heman']);
  assert.equal(dry.state.enemies[0].freeze, 0);
  assert.ok(dry.events.some(event => event.type === 'status' && event.source === 'summon' && event.status === 'chill'));
  assert.ok(dry.summary.blocked > 0);
  assert.ok(dry.summary.sequence.some(text => text.includes(WORDS.heman.label)));

  const wet = fight();
  wet.enemies[0].wetUntil = wet.turn + 1;
  const lightning = cast(wet, ['summon', 'dog', 'lightning']);
  assert.ok(lightning.events.some(event => event.type === 'chain-lightning' && event.element === 'lightning'));
  assert.ok(!lightning.events.some(event => event.type === 'chain-lightning' && event.element === 'asani'));
});

test('Failed phrases use modifier costs while valid Delay retains its parsed cost', () => {
  assert.equal(estimateWordCost(['delay']), 2);
  assert.equal(estimateWordCost(['delay', 'shield']), 2);
  assert.equal(estimateWordCost(['fire', 'light']), 1);
  const state = fight();
  const guard = simulateTurn(state, 'guard', 'enemy-0');
  assert.equal(guard.events.find(event => event.shieldKind === 'guard').amount, openingBlock(state.player, state.turn, true));
});
