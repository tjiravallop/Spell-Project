import assert from 'node:assert/strict';
import test from 'node:test';

import { drawEnemyV2, getEnemyV2Profile, getEnemyV2Ward } from '../src/enemy-art-v2.js';
import { resolveContextBossArt } from '../src/boss-art-v2.js';
import { Battlefield } from '../src/render.js';
import { createEnemy, ENEMIES, FLOOR100_BOSS_ROOM, GEAR_RIFT_BOSS_BY_TIER, getGearRiftStage3Kinds, intent } from '../src/run.js';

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

test('the furnace ram keeps its V2 sprite while charging and ready', () => {
  let legacyDraws = 0;
  const stage = Object.assign(Object.create(Battlefield.prototype), {
    enemyArtV2: true,
    spriteArt: { charger: { complete: true, naturalWidth: 96 } },
  });

  for (const reducedMotion of [false, true]) {
    stage.settings = { reducedMotion };
    const draw = (pose, progress = 0) => {
      const pixels = [];
      stage.ctx = {
        drawImage: () => legacyDraws++,
        fillRect(...rect) { pixels.push([this.fillStyle, ...rect]); },
      };
      stage.sprite('charger', 160, 146, 0, pose, null, progress, false, null, 0);
      assert.ok(pixels.length > 0, pose);
      return pixels;
    };

    const idle = draw('idle');
    if (!reducedMotion) assert.notDeepEqual(draw('charge', 0), draw('charge', 1));
    assert.notDeepEqual(idle, draw('charge', 1));
    assert.deepEqual(draw('charge', 1), draw('ready'));
    draw('attack', 0.5);
    draw('hurt', 0.5);
    assert.equal(legacyDraws, 0);
  }
});

test('all charging enemies keep their V2 renderer through battle poses', () => {
  const room = FLOOR100_BOSS_ROOM;
  const bossVisuals = { v2: true };
  const stage = Object.assign(Object.create(Battlefield.prototype), {
    enemyArtV2: true,
    bossVisuals,
    state: { room },
    settings: {},
    spriteArt: new Proxy({}, { get: () => ({ complete: true, naturalWidth: 96 }) }),
  });

  for (const id of Object.keys(ENEMIES)) {
    const enemy = createEnemy(id, 0, 0);
    const canCharge = [1, 2, 3, 4].some(turn => intent(enemy, turn, [enemy], room).type === 'charge');
    if (!canCharge) continue;

    const bossArt = resolveContextBossArt(id, stage.state, bossVisuals, room);
    assert.ok(bossArt || getEnemyV2Profile(id), id);
    const poses = ['idle', 'charge', 'ready', 'attack', 'hurt'];
    if (id === 'prism_crab') poses.push('exposed');
    for (const reducedMotion of [false, true]) {
      stage.settings.reducedMotion = reducedMotion;
      for (const pose of poses) {
        const label = `${id} ${pose} reducedMotion=${reducedMotion}`;
        let draws = 0;
        stage.ctx = {
          fillRect: () => draws++,
          drawImage: () => assert.fail(`Legacy image used for ${label}`),
        };
        if (!bossArt) assert.equal(drawEnemyV2(stage.ctx, id, 160, 146, { pose, progress: 0.5, reducedMotion }), true, label);
        draws = 0;
        stage.sprite(id, 160, 146, 0, pose, null, 0.5, false, null, 0);
        assert.ok(draws > 0, label);
      }
    }
  }
});

test('all enemies with V2 art keep it in every living battle pose', () => {
  const room = FLOOR100_BOSS_ROOM;
  const bossVisuals = { v2: true };
  const stage = Object.assign(Object.create(Battlefield.prototype), {
    enemyArtV2: true,
    bossVisuals,
    state: { room },
    settings: { reducedMotion: false },
    spriteArt: new Proxy({}, { get: () => ({ complete: true, naturalWidth: 96 }) }),
  });
  const poses = ['idle', 'attack', 'hurt', 'charge', 'ready', 'exposed', 'reflect', 'ward', 'break'];
  const withoutV2 = [];

  for (const id of Object.keys(ENEMIES)) {
    if (!getEnemyV2Profile(id) && !resolveContextBossArt(id, stage.state, bossVisuals, room)) {
      withoutV2.push(id);
      continue;
    }
    for (const pose of poses) {
      const label = `${id} ${pose}`;
      let draws = 0;
      stage.ctx = {
        fillRect: () => draws++,
        drawImage: () => assert.fail(`Legacy image used for ${label}`),
      };
      stage.sprite(id, 160, 146, 0, pose, null, 0.5, false, null, 0);
      assert.ok(draws > 0, label);
    }
  }
  assert.deepEqual(withoutV2, ['elite']);
});
