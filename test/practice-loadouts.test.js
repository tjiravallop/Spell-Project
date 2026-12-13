import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, enterSanctuary, saveSanctuaryDeckPreset, applySanctuaryDeckPreset, buyGearItem, sellGearItem, unequipGearItem, RELIC_DRAFT_CATALOG } from '../src/run.js';
import { validateRun } from '../src/save.js';
import { practiceBattle, practiceTurn } from '../src/ui/spell-desk.js';
import { battleStats } from '../src/ui/combat-log.js';

test('practice upgrade overrides use actual battle damage without writing to the run', () => {
  const real = createRun('test');
  const saved = structuredClone(real);
  const sample = level => practiceTurn(practiceBattle('',real.player,level),['shot','fire']);
  assert.ok(sample(10).summary.damage > sample(0).summary.damage);
  assert.ok(sample(10).events.some(e=>e.type==='projectile'));
  assert.deepEqual(real,saved);
});

test('full presets restore owned gear and relics and never resurrect sold items', () => {
  const base = createRun('outfit');
  base.player.gold = 1000;
  const id = 'staff_apprentice_oak';
  const relic = RELIC_DRAFT_CATALOG[0].id;
  base.player.relics = [relic];
  base.player.equippedRelics = [relic];
  let s = enterSanctuary(base,{floor:5,force:true});
  s = buyGearItem(s,id).state;
  s = saveSanctuaryDeckPreset(s,0,s.player.words,'นักเวท');
  s = unequipGearItem(s,'weapon');
  s.player.equippedRelics = [];
  const restored = applySanctuaryDeckPreset(s,0);
  assert.equal(restored.player.equippedGear.weapon,id);
  assert.deepEqual(restored.player.equippedRelics,[relic]);
  assert.equal(s.player.equippedGear.weapon,null);
  const sold = sellGearItem(s,id).state;
  assert.throws(()=>applySanctuaryDeckPreset(sold,0),/ในคลัง/);
  assert.doesNotThrow(()=>validateRun(structuredClone(sold)));
  sold.player.deckPresets[0].gear.weapon = 'not-real';
  assert.throws(()=>validateRun(sold));
  delete s.player.deckPresets[0].gear;
  delete s.player.deckPresets[0].relics;
  assert.deepEqual(applySanctuaryDeckPreset(s,0).player.equippedRelics,[]);
});

test('combat totals and recent records have separate time windows', () => {
  const logs = Array.from({length:31},(_,i)=>({damage:i+1,incoming:2,healed:1}));
  const stats = battleStats({turns:40,damage:500},logs);
  assert.deepEqual([stats.average,stats.count,stats.incoming,stats.healing,stats.best.damage],[12.5,30,60,30,30]);
  assert.equal(battleStats({turns:0,damage:0},[]).average,0);
});
