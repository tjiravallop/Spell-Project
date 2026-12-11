import test from 'node:test';
import assert from 'node:assert/strict';
import { computePlayableCombos, MASTER_FORMULAS } from '../src/combos.js';
import { createRun, getBattleCardUpgradeLevel } from '../src/run.js';
import { makeShield } from '../src/shields.js';
import { getKnownCastableInHand } from '../src/ui/battle-render.js';
import { formatTurnLogCard } from '../src/ui/combat-log.js';
import { playingCardFace } from '../src/ui/dom.js';

test('temporary and permanent ascension show the effective upgrade on battle cards', () => {
  const state = createRun('ascension-ui');
  state.player.cardUpgrades.shot = 2;
  const card = () => playingCardFace(state, 'shot', { battle: true });
  assert.equal(getBattleCardUpgradeLevel(state, 'shot'), 2);
  assert.match(card(), /\+2/);
  state.turn = 2;
  state.legendaryTurns = { ascension: 1 };
  assert.equal(getBattleCardUpgradeLevel(state, 'shot'), 10);
  assert.match(card(), /\+10 จุติ/);
  state.turn++;
  state.permanentAscension = true;
  assert.equal(getBattleCardUpgradeLevel(state, 'shot'), 10);
  assert.match(card(), /\+10 จุติ/);
  state.phase = 'sanctuary';
  assert.equal(getBattleCardUpgradeLevel(state, 'shot'), 2);
});

test('tome and both formula shortcut paths share classifications', () => {
  for (const [key, category] of Object.entries({
    'summon dog': 'อัญเชิญ',
    'empower fire': 'บัพ',
    'bless fire': 'บัพ',
    'timestop': 'บัพ',
    'ascension': 'บัพ',
    'fill mana': 'มานา',
    'blast shield fire': 'โจมตี',
  })) {
    const phrase = key.split(' ');
    const state = createRun(key);
    state.player.words = phrase;
    state.player.hand = phrase;
    state.player.mana = 30;
    state.player.shield = makeShield([{ hp: 10, expires: 3, effect: 'fire' }]);
    const entries = [
      MASTER_FORMULAS,
      getKnownCastableInHand(state, [key]).castable,
      computePlayableCombos(state, phrase, [key]),
    ];
    for (const list of entries) assert.equal(list.find(entry => entry.key === key)?.category, category, key);
  }
});

test('combat log localizes wet, compound elements and summoned attacks in existing turn logs', () => {
  const html = formatTurnLogCard({
    actionType: 'cast', expression: 'ทดสอบ', room: 1, cost: 3, damage: 5, incoming: 0, hpAfter: 15, turn: 1,
    events: [
      { type: 'status', status: 'wet' },
      { type: 'damage', amount: 2, element: 'physical' },
      { type: 'damage', amount: 2, element: 'fire,ice' },
      { type: 'damage', amount: 1, element: 'true' },
      { type: 'summon_counter', creature: 'dog' },
      { type: 'timestop' },
      { type: 'seal' },
      { type: 'armory-phase', phase: 2 },
      { type: 'fall', targetFloor: 'pre20' },
    ],
  }, 0);
  assert.doesNotMatch(html, /undefined|fire,ice|physical|ธาตุtrue|สิ่งอัญเชิญ/);
  for (const label of ['เปียก', 'กายภาพ', 'ไฟ + น้ำแข็ง', 'ดาเมจแท้', 'สุนัข', 'หยุดเวลา', 'ผนึก', 'เฟส 2', 'จุดพักก่อนบอสชั้น 20']) {
    assert.ok(html.includes(label), label);
  }
});
