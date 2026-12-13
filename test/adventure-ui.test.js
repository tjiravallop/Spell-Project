import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRun, ENEMIES, enterRoom, getRiftTierBossRoom } from '../src/run.js';
import { getKnownCastableInHand } from '../src/ui/battle-render.js';
import { loadFavorites, practiceBattle, practiceTurn } from '../src/ui/spell-desk.js';
import { bossEntrance, loadDefeats, recordDefeats } from '../src/ui/encounters.js';

test('the battle slots and grimoire editor have independent controls', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes('spell-desk') && ids.includes('tome-editor'));
});

test('practice leaves the original run, preview input, and normal turn resources intact', () => {
  const real = createRun('real');
  real.player.cardUpgrades = { shot: 3 };
  real.player.mana = 0;
  const saved = structuredClone(real);
  const dummy = practiceBattle('', real.player);
  const snapshot = structuredClone(dummy);
  const cast = practiceTurn(dummy, ['shot', 'fire']);
  assert.ok(cast.ok);
  assert.equal(cast.summary.incoming, 0);
  assert.equal(cast.summary.enemyActions['enemy-0'].type, 'idle');
  assert.equal(cast.state.enemies[0].freeze, 0);
  assert.equal(cast.state.enemies[0].hp, 10000 - cast.summary.damage);
  assert.deepEqual(dummy, snapshot);
  assert.deepEqual(practiceTurn(dummy, ['shot', 'fire']).summary, cast.summary);
  const next = practiceTurn(cast.state, ['shield']);
  assert.ok(next.ok);
  assert.equal(next.state.turn, 3);
  assert.equal(next.summary.incoming, 0);
  assert.notEqual(dummy.player.cardUpgrades, real.player.cardUpgrades);
  assert.deepEqual(real, saved);
});

test('all enemy practice targets accept a real cast and normal enemies retaliate', () => {
  for (const kind of Object.keys(ENEMIES)) {
    const trial = practiceBattle(kind);
    const turn = practiceTurn(trial, ['shot', 'fire']);
    assert.ok(turn.ok, kind);
    assert.equal(trial.enemies[0].kind, kind);
    if (kind === 'striker') assert.ok(turn.summary.incoming > 0);
  }
});

test('a saved favorite checks actual hand and mana without crediting discovery', () => {
  const state = createRun('book');
  const keys = new Set(['shot fire']);
  state.player.hand = ['shot'];
  assert.equal(getKnownCastableInHand(state, keys).castable.length, 0);
  state.player.hand.push('fire');
  state.player.mana = 0;
  assert.equal(getKnownCastableInHand(state, keys).shortMana.length, 1);
  state.player.mana = 10;
  assert.equal(getKnownCastableInHand(state, keys).castable[0].key, 'shot fire');
  assert.deepEqual(state.stats.discovered, []);
});

test('defeats track separate enemies once per turn and invalid saved data is ignored', () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storage = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    setItem: (key, value) => storage.set(key, value),
    getItem: key => storage.get(key),
  } });
  try {
    storage.set('spell-foundry.defeats.v1', '{"striker":2,"bogus":5,"boss":-1}');
    storage.set('spell-foundry.favorites.v1', '["shot ice","invalid","shot ice"]');
    assert.deepEqual([...loadFavorites()], ['shot ice']);
    const enemies = ['a', 'b', 'c'].map(id => ({ id, kind: 'striker' }));
    const events = ['a', 'a', 'b', 'unknown'].map(target => ({ type: 'damage', target, killed: true }));
    events.push({ type: 'damage', target: 'c', killed: false });
    recordDefeats(loadDefeats(), enemies, events);
    assert.deepEqual(loadDefeats(), { striker: 4 });
    storage.set('spell-foundry.defeats.v1', '{');
    assert.deepEqual(loadDefeats(), {});
  } finally {
    if (old) Object.defineProperty(globalThis, 'localStorage', old);
    else delete globalThis.localStorage;
  }
});

test('only the ten tower milestones introduce a boss, including the hidden body on floor 80', () => {
  const state = createRun('entrances');
  const actors = new Set();
  for (let room = 0; room < state.rooms.length; room++) {
    state.room = room;
    enterRoom(state);
    const entry = bossEntrance(state);
    if (!entry) continue;
    assert.equal(getRiftTierBossRoom(entry.floor), room);
    assert.ok(entry.color);
    assert.ok(ENEMIES[entry.actor].isBoss);
    if (entry.floor === 80) assert.equal(entry.actor, 'abyssal_cthulhu');
    assert.equal(bossEntrance({ ...state, turn: 2 }), null);
    assert.equal(bossEntrance({ ...state, rift: { type: 'gear' } }), null);
    actors.add(entry.actor);
  }
  assert.equal(actors.size, 10);
});
