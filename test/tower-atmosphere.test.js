import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { drawTowerAmbient, towerBackgroundKey } from '../src/tower-backgrounds.js';
import { createRun, enterRoom, getFloorInfo } from '../src/run.js';
import { bossEntrance } from '../src/ui/encounters.js';

function render(key, time, intro = false) {
  const commands = [];
  const g = {
    save() { commands.push('save'); },
    restore() { commands.push('restore'); },
    createRadialGradient() { return { addColorStop() {} }; },
    fillRect(x, y, w, h) {
      assert.ok([x, y, w, h].every(Number.isInteger));
      assert.ok(w > 0 && h > 0);
      assert.ok(this.globalAlpha >= 0 && this.globalAlpha <= 1);
      commands.push([x, y, w, h, this.globalAlpha]);
    },
  };
  drawTowerAmbient(g, key, time, intro);
  return commands;
}

test('each introduction shares its battlefield art and has a distinct location', () => {
  const state = createRun('gallery');
  const locations = new Set();
  for (let i = 0; i < 10; i++) {
    state.room = i * 25 + 24;
    enterRoom(state);
    const before = structuredClone(state);
    const entry = bossEntrance(state);
    assert.equal(entry.key, towerBackgroundKey(getFloorInfo(state.room, state.rooms.length)));
    assert.equal(entry.key, 'boss-' + (i + 1) * 10);
    locations.add(entry.room);
    assert.deepEqual(state, before);
  }
  assert.equal(locations.size, 10);
  assert.equal(bossEntrance(createRun('normal')), null);
});

test('every arena has reproducible animated frames, bounded paint work and a matching asset', () => {
  const keys = new Set();
  for (let i = 0; i < 250; i++) keys.add(towerBackgroundKey(getFloorInfo(i)));
  assert.equal(keys.size, 20);
  for (const key of keys) {
    assert.ok(existsSync(new URL('../assets/tower-rooms/' + key + '.webp', import.meta.url)));
    const frame = render(key, 750);
    assert.equal(frame[0], 'save');
    assert.equal(frame.at(-1), 'restore');
    assert.ok(frame.length < 500, key);
    assert.deepEqual(render(key, 750), frame);
    assert.notDeepEqual(render(key, 1900), frame);
    if (key.startsWith('boss-')) assert.notDeepEqual(render(key, 750, true), frame);
  }
});

test('a rift uses its own artwork and skips tower weather', () => {
  const rift = { type: 'gear', tier: 100, stage: 2 };
  const key = towerBackgroundKey(getFloorInfo(249), rift);
  assert.equal(key, null);
  assert.deepEqual(render(key, 1000), []);
});
