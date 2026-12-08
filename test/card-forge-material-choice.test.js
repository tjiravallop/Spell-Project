import assert from 'node:assert/strict';
import test from 'node:test';
import { createRun, enterSanctuary, getCardUpgradeCost, upgradeWordCard } from '../src/run.js';

test('card forge uses only the selected material and charges it on a failed attempt', () => {
  const state = enterSanctuary(createRun('forge-choice'), { force: true });
  state.player.cardUpgrades.fire = 5;
  state.player.gold = 400;
  state.player.stash = ['smithing_stone', 'godly_smithing_essence'];
  const cost = getCardUpgradeCost(5, 'fire');

  const held = upgradeWordCard(state, 'fire', 'stat', { materialId: null, roll: 60 });
  assert.equal(held.chancePercent, 50);
  assert.equal(held.failed, true);
  assert.equal(held.usedStone, false);
  assert.deepEqual(held.state.player.stash, state.player.stash);
  assert.equal(held.state.player.gold, 400 - cost);

  const used = upgradeWordCard(state, 'fire', 'stat', { materialId: 'smithing_stone', roll: 70 });
  assert.equal(used.chancePercent, 65);
  assert.equal(used.failed, true);
  assert.equal(used.materialId, 'smithing_stone');
  assert.deepEqual(used.state.player.stash, ['godly_smithing_essence']);
  assert.equal(used.state.player.gold, 400 - cost);

  assert.throws(
    () => upgradeWordCard(state, 'fire', 'stat', { materialId: 'smithing_crystal' }),
    /ไม่มีไอเทมช่วยตีบวกที่เลือกแล้ว/,
  );
  assert.equal(state.player.gold, 400);
  assert.deepEqual(state.player.stash, ['smithing_stone', 'godly_smithing_essence']);
});
