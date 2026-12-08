import assert from 'node:assert/strict';
import test from 'node:test';

import { drawEnemyV2, getEnemyV2Profile, getEnemyV2Ward } from '../src/enemy-art-v2.js';
import { ENEMIES, GEAR_RIFT_BOSS_BY_TIER, getGearRiftStage3Kinds } from '../src/run.js';

const towerBosses = [
  'sentinel', 'boss', 'mirror_mage', 'frost_lich', 'storm_titan', 'arch_codex',
  'astral_sentinel', 'elder_grimoire', 'eclipse_mage', 'glacial_sovereign',
  'thunder_colossus', 'nexus_codex', 'seal_curator',
];
const gearRiftEnemies = new Set(
  Object.keys(GEAR_RIFT_BOSS_BY_TIER).flatMap(tier => getGearRiftStage3Kinds(Number(tier))),
);

test('expanded V2 roster draws tower and Gear Rift enemies with fitted wards', () => {
  for (const id of [...towerBosses, ...gearRiftEnemies]) {
    const profile = getEnemyV2Profile(id);
    assert.ok(ENEMIES[id] && profile, id);
    for (const pose of ['idle', 'attack', 'hurt']) {
      const pixels = [];
      const ctx = { fillRect: (...rect) => pixels.push(rect) };
      assert.equal(drawEnemyV2(ctx, id, 160, 146, { pose, progress: 0.5 }), true, id);
      assert.ok(pixels.length > 0, id + ' ' + pose);
    }
    const ward = getEnemyV2Ward(id);
    assert.equal(ward.height, profile.height + 5, id);
    assert.ok(ward.width >= 26, id);
  }
  assert.ok(getEnemyV2Ward('void_rift_tentacle').width < 41);
  assert.ok(getEnemyV2Ward('nether_forge_pillar').width < 41);
  assert.equal(getEnemyV2Ward('elite'), null);
  assert.equal(getEnemyV2Ward('eternity_overlord'), null);
});
