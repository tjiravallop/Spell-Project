import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateTurn } from '../src/combat.js';
import {
  createEnemy, createRun, enterRoom, getRiftTierBossRoom,
  startGearRiftRun, startRiftRun, useBattleItem, useInventoryItem,
} from '../src/run.js';
import { renderEnemies } from '../src/ui/battle-render.js';
import { parseSpell, WORDS } from '../src/words.js';
import { castAchievements, victoryAchievement } from '../src/ui/storage-discovery.js';

function bossBattle(floor) {
  const state = createRun('boss-victory');
  state.room = getRiftTierBossRoom(floor);
  return enterRoom(state);
}

function useItem(state, item) {
  state.player.items = [item];
  return useBattleItem(state, 0);
}

test('tower achievements require beating the final form, including with an item', () => {
  for (const floor of [10, 20, 50, 80, 90, 100]) {
    let state = bossBattle(floor);
    state.player.hp = 1;
    const loss = simulateTurn(state, 'guard');
    assert.equal(loss.summary.fellToFloor, `pre${floor}`);
    assert.equal(victoryAchievement(loss.summary), null);

    state.player.hp = state.player.maxHp;
    if (floor === 100) state.eternityPhase = 2;
    if (floor === 80 || floor === 100) {
      for (const enemy of state.enemies) enemy.hp = 1;
      const transition = useItem(state, 'zenith_blade_sigil');
      assert.equal(transition.state.phase, 'battle');
      assert.equal(victoryAchievement(transition.summary), null);
      state = transition.state;
    }
    for (const enemy of state.enemies) enemy.hp = 1;
    const win = useItem(state, 'zenith_blade_sigil');
    assert.ok(win.state.clearedRooms.includes(state.room));
    assert.equal(victoryAchievement(win.summary), `boss_${floor}`);
    assert.equal(win.state.phase, floor === 100 ? 'won' : 'sanctuary');
  }
});

test('spell forecasts and committed casts agree on the tower boss victory', () => {
  const state = bossBattle(10);
  state.enemies[0].hp = 1;
  state.enemies[0].ward = 0;
  state.player.hand = ['shot', 'ice'];
  const cast = allowFizzle => simulateTurn(state, state.player.hand, 'enemy-0', 'enemy-0', { allowFizzle });
  const forecast = cast(false);
  const result = cast(true);
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(forecast.summary, result.summary);
  assert.equal(victoryAchievement(result.summary), 'boss_10');
  assert.equal(result.summary.relicDropped, 'ember_core_10');
});

function riftBoss(tier, start = startGearRiftRun) {
  const state = bossBattle(tier);
  state.phase = 'sanctuary';
  state.sanctuaryUnlocked = true;
  state.sanctuaryFloor = `post${tier}`;
  state.clearedRooms = Array.from({ length: state.room + 1 }, (_, index) => index);
  const battle = start(state, tier);
  battle.rift.stage = 2;
  battle.room = battle.rift.stageRooms[2];
  return enterRoom(battle);
}

test('Rift battles sharing tower room numbers award only the Rift achievement and only on victory', () => {
  for (const start of [startRiftRun, startGearRiftRun]) {
    const state = riftBoss(20, start);
    state.player.hp = 1;
    const defeat = simulateTurn(state, 'guard');
    assert.ok(defeat.summary.riftFailed);
    assert.equal(victoryAchievement(defeat.summary), null);
    for (const enemy of state.enemies) enemy.hp = 1;
    state.player.stash = ['zenith_blade_sigil'];
    const win = useInventoryItem(state, 'stash', 0);
    assert.equal(victoryAchievement(win.summary), 'rift_clear');
    assert.equal(win.summary.defeatedBossFloor, undefined);
  }
});

test('targeted items pay the same bounty as area damage and count only HP removed', () => {
  for (const item of ['pure_lightning_rod', 'sea_serpent_fang', 'chain_lightning_orb', 'pyro_core_extract', 'ember_scroll']) {
    const state = createRun('item-bounty');
    state.player.blessings = ['blessing_fortune'];
    state.enemies = [createEnemy('striker', 0), createEnemy('striker', 1)];
    state.enemies[0].hp = 1;
    state.enemies[1].hp = state.enemies[1].maxHp = 50;
    const result = useItem(state, item);
    assert.equal(result.state.player.gold - state.player.gold, 10, item);
    assert.equal(result.state.player.exp - state.player.exp, 13, item);
    assert.equal(result.state.stats.damage, 51 - result.state.enemies[1].hp, item);
  }
});

test('damage items respect Kraken protection, expose the forge and trigger both Armory God transitions', () => {
  const kraken = riftBoss(80);
  const boss = kraken.enemies.find(enemy => enemy.kind === 'void_kraken_leviathan');
  const hit = useItem(kraken, 'zenith_blade_sigil');
  assert.equal(hit.state.enemies.find(enemy => enemy.id === boss.id).hp, boss.hp);

  const forge = riftBoss(90);
  for (const enemy of forge.enemies) {
    if (enemy.kind === 'nether_forge_pillar') enemy.hp = 1;
  }
  const exposed = useItem(forge, 'zenith_blade_sigil');
  assert.equal(exposed.state.netherPhase, 2);
  assert.equal(exposed.state.enemies.find(enemy => enemy.kind === 'nether_forge_overlord').netherExposedTurn, forge.turn + 1);

  let battle = riftBoss(100);
  for (const [hp, phase] of [[5000, 2], [2500, 3]]) {
    battle.enemies[0].hp = hp + 1;
    const next = useItem(battle, 'sea_serpent_fang');
    assert.equal(next.state.enemies[0].hp, hp);
    assert.equal(next.state.armoryGodPhase, phase);
    assert.equal(victoryAchievement(next.summary), null);
    battle = next.state;
  }
});

test('enemy badges forecast armor and ward after the next turn starts', () => {
  const state = bossBattle(10);
  state.player.hand = ['shield'];
  const forecast = simulateTurn(state, ['shield'], 'enemy-0');
  const committed = simulateTurn(state, ['shield'], 'enemy-0', 'enemy-0', { allowFizzle: true });
  assert.equal(committed.ok, true);
  const enemy = state.enemies[0];
  const next = committed.state.enemies[0];
  assert.notEqual(enemy.armor, next.armor);
  assert.notEqual(enemy.ward, next.ward);
  const list = { innerHTML: '' };
  const previous = globalThis.document;
  globalThis.document = { getElementById: id => id === 'enemy-list' ? list : null };
  try {
    const battlefield = { positions: () => [160] };
    renderEnemies({ state, battlefield, targetId: enemy.id, busy: false }, forecast);
    assert.ok(list.innerHTML.includes(`เกราะ ${enemy.armor} → ${next.armor}`));
    assert.ok(list.innerHTML.includes(`ม่าน ${enemy.ward} → ${next.ward}`));
  } finally {
    globalThis.document = previous;
  }
});

test('spell achievements follow successful casts even when damage comes from another source', () => {
  const parse = phrase => parseSpell(phrase.split(' '), Object.keys(WORDS));
  assert.deepEqual(castAchievements(parse('grand heal'), { damage: 0 }), ['grand_spell']);
  assert.deepEqual(castAchievements(parse('shield'), { damage: 8 }), []);
  assert.deepEqual(castAchievements(parse('blast shield fire'), { fizzled: true, damage: 8 }), []);
  assert.deepEqual(castAchievements(parse('shot plasma'), { damage: 0 }), ['first_spell', 'dual_fusion']);
  assert.deepEqual(castAchievements(null, {}), []);
});
