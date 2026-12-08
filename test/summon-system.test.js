import test from 'node:test';
import assert from 'node:assert/strict';
import { WORDS, CREATURE_WORDS, CREATURE_STATS, FUSION_COMPONENTS, SECOND_TIER_ELEMENTS, parseSpell } from '../src/words.js';
import { createRun, createEnemy, enterRoom, enterSanctuary, updateSanctuaryLoadout, revisitRoom, FLOOR5_START_ROOM, FLOOR100_BOSS_ROOM, makeRewards, chooseReward, equipWords, getRewardPoolForRoom, getCardSecondaryEffect, hasCardSecondaryUpgrade, battleSpellCost, drawCards } from '../src/run.js';
import { simulateTurn } from '../src/combat.js';
import { validateRun, saveRun, loadRun, SAVE_KEY } from '../src/save.js';
import { Battlefield } from '../src/render.js';
import { ATTACK_PROFILES, mapSummonAttackMark, prepareSummonAttackPose, summonAttackClock, summonAttackDelivery, summonAttackFxProgress } from '../src/summon-attack-v2.js';
import { elementVariantFor, resolveSummonArt } from '../src/summon-art.js';
import { SUMMON_BODY_PALETTES } from '../src/summon-palettes.js';
import { IDLE_PROFILES, mapSummonIdleMark, prepareSummonIdlePose } from '../src/summon-idle-v2.js';
import { REACTION_PROFILES, drawSummonReactionFx, mapSummonReactionMark, prepareSummonReactionPose, summonReactionKind } from '../src/summon-reaction-v2.js';

function representativeSummonMark(art, palette) {
  const mark = elementVariantFor(art, palette).mark;
  if (mark.length) return mark;
  for (let y = 0; y < art.height; y++) {
    for (let x = 0; x < art.width; x++) {
      if (art.pixels[y][x] && !['ink', 'spark', 'core'].includes(art.pixels[y][x])) {
        return [[x, y, palette.highlight ?? '#ffffff']];
      }
    }
  }
  return [];
}

test('Summon System: Grammar, Syntax, and Parsing', () => {
  // 1. Verify summon card and all 27 creatures exist in WORDS
  assert.equal(WORDS.summon.label, 'อัญเชิญ');
  assert.equal(WORDS.summon.cost, 3);
  assert.equal(CREATURE_WORDS.length, 27);
  for (const cid of CREATURE_WORDS) {
    assert.ok(WORDS[cid], `Creature ${cid} must exist in WORDS`);
    assert.ok(CREATURE_STATS[cid], `Creature ${cid} stats must exist`);
  }

  // 2. 2-word formula: summon + creature
  const p2 = parseSpell(['summon', 'dog']);
  assert.ok(p2.ok);
  assert.equal(p2.spell.form, 'summon');
  assert.equal(p2.spell.creature, 'dog');
  assert.equal(p2.spell.cost, WORDS.summon.cost + WORDS.dog.cost); // 3 + 1 = 4

  // 3. 3-word formula: summon + creature + element
  const p3 = parseSpell(['summon', 'golem', 'fire']);
  assert.ok(p3.ok);
  assert.equal(p3.spell.form, 'summon');
  assert.equal(p3.spell.creature, 'golem');
  assert.equal(p3.spell.element, 'fire');
  assert.equal(p3.spell.cost, WORDS.summon.cost + WORDS.golem.cost + WORDS.fire.cost); // 3 + 4 + 2 = 9

  // 4. 4-word formula: grand + summon + creature + element
  const p4 = parseSpell(['grand', 'summon', 'golem', 'fire']);
  assert.ok(p4.ok);
  assert.equal(p4.spell.form, 'summon');
  assert.equal(p4.spell.creature, 'golem');
  assert.equal(p4.spell.element, 'fire');
  assert.equal(p4.spell.grand, true);
  const baseCost = WORDS.summon.cost + WORDS.golem.cost + WORDS.fire.cost;
  assert.equal(p4.spell.cost, Math.ceil(baseCost * 1.5)); // Math.ceil(9 * 1.5) = 14

  // 5. Invalid sequences should fail
  assert.ok(!parseSpell(['summon']).ok);
  assert.ok(!parseSpell(['dog']).ok);
  assert.ok(!parseSpell(['summon', 'fire']).ok);
  assert.ok(!parseSpell(['dog', 'summon']).ok);
});

test('E6.1 routes species attacks and keeps posed marks on source pixels', () => {
  const routes = {};
  for (const creatureId of Object.keys(ATTACK_PROFILES)) {
    const delivery = summonAttackDelivery(creatureId);
    routes[delivery] = (routes[delivery] ?? 0) + 1;
  }
  assert.deepEqual(routes, { projectile: 5, ground: 1, tether: 2, melee: 18, sonic: 1 });

  const art = resolveSummonArt('dragon', { dragonV2: true, sizeV2: true });
  const palette = SUMMON_BODY_PALETTES.fire;
  const mark = representativeSummonMark(art, palette);
  const options = {
    creatureId: 'dragon', art, left: 58, top: 87, scale: 1.5,
    groundX: 88, groundY: 147, targetX: 206, targetY: 124,
  };
  const pose = prepareSummonAttackPose({ ...options, progress: 0.5 });
  const idle = prepareSummonAttackPose({ ...options, progress: 1 });
  const reduced = prepareSummonAttackPose({ ...options, progress: 0.5, reducedMotion: true });
  const posedMark = mapSummonAttackMark(pose.art, mark);
  assert.equal(pose.delivery, 'projectile');
  assert.ok(posedMark.length > 0);
  assert.ok(posedMark.every(([x, y]) => x >= 0 && x < pose.art.width && y >= 0 && y < pose.art.height));
  assert.equal(idle.art, art, 'attack ends on the original idle art');
  assert.equal(idle.left, options.left, 'attack returns to its original position');
  assert.equal(reduced.art, art, 'reduced motion skips body deformation');
  assert.equal(reduced.left, options.left);
  const renderer = {
    summonVisuals: { summonAttackV2: true, dragonV2: true, sizeV2: true },
    settings: { reducedMotion: false },
    state: { enemies: [{ id: 'target' }] },
    ctx: { canvas: { width: 320 } },
  };
  const routedPose = Battlefield.prototype.prepareSummonAttackPoseForEvent.call(
    renderer,
    { creatureId: 'dragon', element: 'fire', isGrand: false },
    88, 147, 2,
    { type: 'summon_strike', creature: 'dragon', target: 'target', amount: 5 },
    0.5, 206,
  );
  assert.equal(routedPose.delivery, 'projectile');
  assert.equal(routedPose.targetX, 206, 'pose receives the live target position');
  assert.equal(summonAttackClock(0.43, 'strike'), 0.43);
  assert.equal(summonAttackClock(0.32, 'counter'), 0.43);
  assert.equal(summonAttackFxProgress(0, 'strike'), null);
  assert.equal(summonAttackFxProgress(0.43, 'strike'), 0.43);
});

test('E6.1 summon attack timings scale once, preserve relay handoff, and keep full long turns', () => {
  const makeBattlefield = (combatSpeed, reducedMotion = false, isGrand = false, enabled = true) => {
    const battlefield = Object.create(Battlefield.prototype);
    battlefield.settings = { combatSpeed, reducedMotion };
    battlefield.summonVisuals = { summonAttackV2: enabled };
    battlefield.state = {
      player: { hp: 36, shield: null, summon: { creatureId: 'dog', isGrand, hp: 20, maxHp: 20 } },
      enemies: [], magmaPuddles: [],
    };
    return battlefield;
  };
  const run = (battlefield, events) => battlefield.animate(events, () => {}, () => {});
  const attackEvents = [
    { type: 'summon_strike', creature: 'dog', target: 'target', amount: 5 },
    { type: 'summon_counter', target: 'target', amount: 5 },
    { type: 'summon_strike', creature: 'dog', target: 'target', amount: 5, relay: true },
  ];
  for (const [speed, normal, grand] of [[1, 1100, 1500], [2, 550, 750], [3, 367, 500]]) {
    for (const event of attackEvents) {
      const normalBattlefield = makeBattlefield(speed, false, false);
      run(normalBattlefield, [event]);
      assert.equal(normalBattlefield.duration, normal, `Normal ${event.type} at ${speed}x`);
      const grandBattlefield = makeBattlefield(speed, false, true);
      run(grandBattlefield, [event]);
      assert.equal(grandBattlefield.duration, grand, `Grand ${event.type} at ${speed}x`);
      assert.equal(normalBattlefield.eventEnds[0], normal);
      assert.equal(grandBattlefield.eventEnds[0], grand);
    }
  }

  const normalSummon = { type: 'summon_invoke', creature: 'dog', hp: 20, isGrand: false };
  const grandSummon = { type: 'summon_invoke', creature: 'wolf', hp: 20, isGrand: true };
  const handoff = makeBattlefield(1);
  run(handoff, [{ type: 'summon_relay', oldCreature: 'dog', newCreature: 'wolf' }]);
  assert.equal(handoff.duration, 520, 'non-damaging relay handoff keeps its old segment');
  const invocation = makeBattlefield(1);
  run(invocation, [normalSummon]);
  assert.equal(invocation.duration, 520, 'summon invocation keeps its old segment');
  const unrelated = makeBattlefield(1);
  run(unrelated, [{ type: 'shield' }]);
  assert.equal(unrelated.duration, 520, 'unrelated action keeps its old segment');

  const followedGrand = makeBattlefield(1);
  run(followedGrand, [grandSummon, { type: 'summon_counter', target: 'target', amount: 5 }]);
  assert.deepEqual(followedGrand.eventEnds, [520, 2020], 'counter duration follows the invoked Grand summon');

  const longTurn = makeBattlefield(1, false, true);
  run(longTurn, [...Array.from({ length: 3 }, () => ({ ...attackEvents[0] })), { type: 'shield' }]);
  assert.equal(longTurn.duration, 5020, 'normal-motion turn exceeds the removed 3400 ms cap');
  assert.deepEqual(longTurn.eventEnds, [1500, 3000, 4500, 5020]);

  const victory = makeBattlefield(1);
  run(victory, [attackEvents[0], { type: 'room-clear' }]);
  assert.equal(victory.duration, 2000);
  assert.deepEqual(victory.eventEnds, [1100, 2000], 'victory hold follows the actual event timeline');

  const reducedMin = makeBattlefield(1, true);
  run(reducedMin, [attackEvents[0]]);
  assert.equal(reducedMin.duration, 500, 'reduced motion keeps its prior minimum');
  const reducedCap = makeBattlefield(1, true);
  run(reducedCap, Array.from({ length: 7 }, () => ({ ...attackEvents[0] })));
  assert.equal(reducedCap.duration, 1200, 'reduced motion keeps its prior duration cap');

  const rollback = makeBattlefield(1, false, false, false);
  run(rollback, [attackEvents[0]]);
  assert.equal(rollback.duration, 520, 'legacy timing remains available behind the feature flag');
});

test('E6.2 routes idle poses, maps marks, pins grounded art, and respects active animation priority', () => {
  assert.equal(Object.keys(IDLE_PROFILES).length, CREATURE_WORDS.length);
  const art = resolveSummonArt('dog', { dogV2: true, sizeV2: true });
  const palette = SUMMON_BODY_PALETTES.fire;
  const mark = representativeSummonMark(art, palette);
  const options = {
    creatureId: 'dog', art, left: 73, top: 99, scale: 1.5,
    groundX: 88, groundY: 147, grand: false, canvasWidth: 320, canvasHeight: 180,
  };
  const a = prepareSummonIdlePose({ ...options, timeMs: 300 });
  const b = prepareSummonIdlePose({ ...options, timeMs: 700 });
  assert.equal(a.art.idlePoseSource, art);
  assert.notEqual(a.art, art, 'idle pose deforms cached art');
  assert.notDeepEqual(a.art.pixels, b.art.pixels, 'continuous time selects changing idle frames');
  const posedMark = mapSummonIdleMark(a.art, mark);
  assert.ok(posedMark.length > 0);
  assert.ok(posedMark.every(([x, y]) => x >= 0 && x < a.art.width && y >= 0 && y < a.art.height));
  const bottomRow = value => value.rows.reduce((bottom, row, y) => row.length ? y + 1 : bottom, 0);
  const originalBottom = bottomRow(art);
  const posedBottom = bottomRow(a.art);
  assert.equal(a.top + Math.round(posedBottom * a.scale), options.top + Math.round(originalBottom * options.scale), 'ground contact remains pinned');

  const renderer = {
    summonVisuals: { summonIdleV2: true, dogV2: true, sizeV2: true },
    settings: { reducedMotion: false }, ctx: { canvas: { width: 320, height: 180 } },
  };
  const route = (event = null, progress = 0) => Battlefield.prototype.prepareSummonIdlePoseForEvent.call(
    renderer, { creatureId: 'dog', isGrand: false }, art,
    { left: options.left, top: options.top, scale: options.scale, groundX: options.groundX, groundY: options.groundY },
    event, progress, 700,
  );
  assert.ok(route(), 'idle is active with no summon-specific event');
  for (const event of [
    { type: 'summon_invoke' }, { type: 'summon_strike' }, { type: 'summon_counter' },
    { type: 'summon_relay' }, { type: 'summon_hit' }, { type: 'summon_rebirth' },
    { type: 'summon_break' }, { type: 'ward_absorb', target: 'summon' }, { type: 'dodge', target: 'summon' },
  ]) assert.equal(route(event, 0.8), null, `${event.type} has priority over idle`);
  renderer.settings.reducedMotion = true;
  assert.equal(route().art, art, 'reduced motion returns the original art');
  renderer.summonVisuals.summonIdleV2 = false;
  assert.equal(route(), null, 'independent legacy flag disables idle V2');
});

test('E6.2 airborne idle keeps hover geometry and attack transitions return to idle', () => {
  const art = resolveSummonArt('phoenix', { phoenixV2: true, sizeV2: true });
  assert.ok(art.lift > 0);
  const options = {
    creatureId: 'phoenix', art, left: 50, top: 54, scale: 1.3,
    groundX: 88, groundY: 147, grand: true, canvasWidth: 320, canvasHeight: 180,
  };
  const pose = prepareSummonIdlePose({ ...options, timeMs: 420 });
  assert.equal(pose.groundX, options.groundX);
  assert.equal(pose.groundY, options.groundY);
  assert.ok(pose.top < options.groundY, 'airborne body remains above the ground anchor');
  const idleAgain = prepareSummonIdlePose({ ...options, timeMs: 840 });
  assert.ok(idleAgain, 'idle routing resumes after an attack event ends');
  assert.equal(prepareSummonIdlePose({ ...options, timeMs: 420, reducedMotion: true }).art, art);
});

test('E6.3 routes authoritative summon outcomes without stacking idle or legacy contact effects', () => {
  assert.equal(Object.keys(REACTION_PROFILES).length, CREATURE_WORDS.length);
  const art = resolveSummonArt('dog', { dogV2: true, sizeV2: true });
  const palette = SUMMON_BODY_PALETTES.fire;
  const mark = representativeSummonMark(art, palette);
  const summon = { creatureId: 'dog', element: 'fire', isGrand: false };
  const renderer = {
    summonVisuals: { summonReactionV2: true, summonIdleV2: true, dogV2: true, sizeV2: true },
    settings: { reducedMotion: false }, ctx: { canvas: { width: 320, height: 180 } },
  };
  const outcomes = [
    [{ type: 'summon_hit', target: 'summon', damage: 8 }, 'hurt'],
    [{ type: 'summon_hit', target: 'summon', damage: 0 }, 'zero'],
    [{ type: 'ward_absorb', target: 'summon' }, 'ward'],
    [{ type: 'dodge', target: 'summon' }, 'dodge'],
  ];
  for (const [event, kind] of outcomes) {
    assert.equal(summonReactionKind(event), kind);
    const pose = Battlefield.prototype.prepareSummonReactionPoseForEvent.call(renderer, summon, 88, 147, event, 0.45);
    assert.equal(pose.frame, 7);
    assert.equal(pose.art.reactionPoseSource, art);
    assert.ok(mapSummonReactionMark(pose.art, mark).length > 0);
    assert.equal(Battlefield.prototype.prepareSummonIdlePoseForEvent.call(renderer, summon, art,
      { left: 73, top: 99, scale: 1.5, groundX: 88, groundY: 147 }, event, 0.45, 700), null);
  }
  assert.equal(summonReactionKind({ type: 'attack', target: 'summon', amount: 0 }), null,
    'intercepted attack outcome does not imply summon damage');
  assert.ok(Battlefield.prototype.prepareSummonIdlePoseForEvent.call(renderer, summon, art,
    { left: 73, top: 99, scale: 1.5, groundX: 88, groundY: 147 },
    { type: 'attack', target: 'summon', amount: 0 }, 0.8, 700),
  'the preceding attack event does not trigger or mask an authoritative reaction');
  renderer.summonVisuals.summonReactionV2 = false;
  assert.equal(Battlefield.prototype.prepareSummonIdlePoseForEvent.call(renderer, summon, art,
    { left: 73, top: 99, scale: 1.5, groundX: 88, groundY: 147 },
    { type: 'attack', target: 'summon', amount: 0 }, 0.8, 700), null,
  'legacy mode keeps its existing contact shake separate from idle deformation');
  renderer.summonVisuals.summonReactionV2 = true;
  assert.equal(summonReactionKind({ type: 'summon_hit', target: 'enemy', damage: 8 }), null);
  assert.equal(summonReactionKind({ type: 'summon_counter', target: 'enemy', amount: 8 }), null,
    'counter continues through the E6.1 attack path');
  assert.ok(Battlefield.prototype.prepareSummonIdlePoseForEvent.call(renderer, summon, art,
    { left: 73, top: 99, scale: 1.5, groundX: 88, groundY: 147 }, null, 0, 900),
  'idle resumes after the reaction event');

  renderer.settings.reducedMotion = true;
  const reduced = Battlefield.prototype.prepareSummonReactionPoseForEvent.call(renderer, summon, 88, 147, outcomes[0][0], 0.45);
  assert.equal(reduced.art, art, 'reduced motion uses unposed creature art');
  let draws = 0;
  drawSummonReactionFx({ save() { draws++; }, restore() { draws++; }, fillRect() { draws++; } }, reduced,
    { kind: 'hurt', progress: 0.45, reducedMotion: true });
  assert.equal(draws, 0, 'reduced motion omits reaction contact accents');
});

test('Summon System: Reward Pool gating (Creatures drop only if player owns summon)', () => {
  const stateWithoutSummon = createRun('no-summon-test', true);
  stateWithoutSummon.collection = ['shot', 'fire'];
  const poolNoSummon = getRewardPoolForRoom(stateWithoutSummon, 1);
  for (const cid of CREATURE_WORDS) {
    assert.ok(!poolNoSummon.includes(cid), `Creature ${cid} should not drop before player owns summon`);
  }

  const stateWithSummon = createRun('with-summon-test', true);
  stateWithSummon.collection = ['shot', 'fire', 'summon'];
  const poolWithSummon = getRewardPoolForRoom(stateWithSummon, 1);
  const hasCreature = CREATURE_WORDS.some(cid => poolWithSummon.includes(cid));
  assert.ok(hasCreature, 'Creature cards should be allowed to drop when player owns summon');
});

test('Summon System: Invocation, Stats, and Elemental Modifiers', () => {
  const state = createRun('combat-summon-test', true);
  state.player.mana = 20;
  state.player.words = ['summon', 'golem', 'earth'];
  state.player.hand = ['summon', 'golem', 'earth'];
  state.enemies = [{ id: 'e1', kind: 'striker', hp: 50, maxHp: 50, armor: 0, slot: 0 }];

  // Invoke golem + earth: 30 base HP + 20% earth bonus = 36 maxHp
  const res = simulateTurn(state, ['summon', 'golem', 'earth'], 'e1');
  assert.ok(res.ok);
  assert.ok(res.state.player.summon, 'Summon should be active on player in returned state');
  assert.equal(res.state.player.summon.creatureId, 'golem');
  assert.equal(res.state.player.summon.element, 'earth');
  assert.equal(res.state.player.summon.maxHp, 36);
  // Striker attacked for 3, golem absorbed 2 with armor, took 1 damage -> 35 HP left
  assert.equal(res.state.player.summon.hp, 35);
  assert.equal(res.state.player.summon.armor, 2);
});

test('Summon System: Single-Target Taunt and Overkill Shield-Gate', () => {
  const state = createRun('shield-gate-test', true);
  state.player.hp = 30;
  state.player.maxHp = 30;
  state.player.mana = 20;
  state.player.words = ['summon', 'dog', 'fire'];
  state.player.hand = ['summon', 'dog', 'fire'];
  // 5 strikers attack for 3 each = 15 total damage, exceeding Dog's 14 HP
  state.enemies = [
    { id: 's1', kind: 'striker', hp: 20, maxHp: 20, armor: 0, slot: 0 },
    { id: 's2', kind: 'striker', hp: 20, maxHp: 20, armor: 0, slot: 1 },
    { id: 's3', kind: 'striker', hp: 20, maxHp: 20, armor: 0, slot: 2 },
    { id: 's4', kind: 'striker', hp: 20, maxHp: 20, armor: 0, slot: 3 },
    { id: 's5', kind: 'striker', hp: 20, maxHp: 20, armor: 0, slot: 4 },
  ];

  // Turn 1: Player summons dog (14 HP). Strikers focus-fire the frontline summon.
  const res = simulateTurn(state, ['summon', 'dog', 'fire'], 's1');
  assert.ok(res.ok);

  // Dog took lethal damage, died, but Overkill Shield-Gate completely protected the player!
  assert.equal(res.state.player.hp, 30, 'Player HP must be untouched due to Overkill Shield-Gate');
  assert.equal(res.state.player.summon, undefined, 'Dog should be broken and deleted');
  // Fire on-break burst deals damage to enemies
  assert.ok(res.state.enemies.some(e => e.hp < 20), 'On-break fire burst should damage enemies');
});

test('Summon System: Counter-Attack ("ตีสวน ไม่หาย")', () => {
  const state = createRun('counter-test', true);
  state.player.hp = 30;
  state.player.mana = 20;
  state.player.words = ['summon', 'golem', 'fire'];
  state.player.hand = ['summon', 'golem', 'fire'];
  // Striker attacks for 3 damage on turn 1
  state.enemies = [{ id: 'e1', kind: 'striker', hp: 30, maxHp: 30, armor: 0, slot: 0 }];

  // Turn 1: Summon Golem (30 HP, 2 armor).
  // Striker attacks 3 damage -> Golem absorbs 2 armor -> takes 1 damage -> HP remains 29.
  const res = simulateTurn(state, ['summon', 'golem', 'fire'], 'e1');
  assert.ok(res.ok);
  assert.ok(res.state.player.summon, 'Golem should survive and remain on board');
  assert.equal(res.state.player.summon.hp, 29);
  // Golem counters back with fire element (+25% bonus)
  assert.ok(res.summary.sequence.some(msg => msg.includes('สวนกลับ')), 'Counter-attack should trigger');
  assert.ok(res.state.enemies[0].hp < 30, 'Enemy should take counter-attack damage');
});

test('Summon System: Turn 2 Proactive Strike & Departure ("ตีแล้วหาย")', () => {
  const state = createRun('strike-turn2-test', true);
  state.player.hp = 30;
  state.player.mana = 20;
  state.player.words = ['summon', 'golem', 'fire', 'shot', 'ice'];
  state.player.hand = ['summon', 'golem', 'fire'];
  state.enemies = [{ id: 'e1', kind: 'striker', hp: 60, maxHp: 60, armor: 2, slot: 0 }];

  // Turn 1: Summon Golem
  const res1 = simulateTurn(state, ['summon', 'golem', 'fire'], 'e1');
  assert.ok(res1.ok);
  assert.ok(res1.state.player.summon, 'Golem exists after turn 1');

  // Turn 2: Player casts ice attack. Golem performs Turn 2 Proactive Strike!
  res1.state.player.hand = ['shot', 'ice'];
  const resTurn2 = simulateTurn(res1.state, ['shot', 'ice'], 'e1');
  assert.ok(resTurn2.ok);

  // Proactive strike executed, dual fusion scald triggered (ice + fire = -2 armor shred)
  assert.ok(resTurn2.summary.sequence.some(msg => msg.includes('ออกหมัดประสาน') || msg.includes('ไอเดือด') || msg.includes('ปฏิบัติหน้าที่เสร็จสิ้น')), 'Proactive strike or dual fusion should trigger');
  assert.equal(resTurn2.state.player.summon, undefined, 'Summon must depart and expire on turn 2');
});

test('Summon System: Sovereign Soul Aegis (+10 Summon) Cheat-Death', () => {
  const state = createRun('cheat-death-test', true);
  state.player.hp = 5;
  state.player.mana = 20;
  state.player.words = ['shot', 'fire'];
  state.player.hand = ['shot', 'fire'];
  state.player.cardUpgrades = { summon: 10 };
  state.player.cardSecondaryUpgrades = { summon: ['sovereign_soul_aegis'] };

  // Manually give player a summon on this turn (turn 4)
  state.player.summon = {
    creatureId: 'dog',
    name: 'สุนัข',
    hp: 14,
    maxHp: 14,
    armor: 0,
    ward: 0,
    counter: 4,
    strike: 12,
    turnCreated: 4,
  };

  // Fatal attack on player: ember_overlord turn 4 ultimate deals 16+ damage
  state.enemies = [{ id: 'boss', kind: 'ember_overlord', hp: 100, maxHp: 100, armor: 0, slot: 0 }];
  state.turn = 4; // Turn 4 is ultimate AoE attack for ember_overlord

  const res = simulateTurn(state, ['shot', 'fire'], 'boss');
  assert.ok(res.ok);

  // Player survives at 1 HP through Sovereign Soul Aegis cheat-death!
  assert.equal(res.state.player.hp, 1, 'Player should be preserved at 1 HP');
  assert.equal(res.state.player.summon, undefined, 'Summon sacrificed itself');
});

test('Summon System: Save & Load Persistence', () => {
  const state = createRun('save-summon-test', true);
  state.player.summon = {
    creatureId: 'dragon',
    name: 'มังกรเพลิงโบราณ',
    element: 'fire',
    isGrand: true,
    hp: 80,
    maxHp: 80,
    armor: 5,
    ward: 1,
    counter: 28,
    strike: 75,
    turnCreated: 2,
    aoeIntercept: false,
  };

  const validated = validateRun(state);
  assert.ok(validated.player.summon, 'Summon must be preserved in validated save data');
  assert.equal(validated.player.summon.creatureId, 'dragon');
  assert.equal(validated.player.summon.hp, 80);
});

test('Summon System: Turn 2 Summon Chaining / Succession Relay Strike ("ลืมกฎแล้วร่ายอัญเชิญซ้ำในเทิร์นถัดไป")', () => {
  const state = createRun('relay-strike-test', true);
  state.player.hp = 30;
  state.player.mana = 20;
  state.player.words = ['summon', 'dog', 'fire', 'golem', 'water'];
  state.player.hand = ['summon', 'dog', 'fire'];
  state.enemies = [{ id: 'e1', kind: 'armored', hp: 50, maxHp: 50, armor: 3, slot: 0 }];

  // Turn 1: Summon dog (Fire)
  const res1 = simulateTurn(state, ['summon', 'dog', 'fire'], 'e1');
  assert.ok(res1.ok);
  assert.ok(res1.state.player.summon, 'Dog is on field after turn 1');
  assert.equal(res1.state.player.summon.creatureId, 'dog');

  // Turn 2: Player forgets or chains summon: casts Golem (Water)!
  // Dog must NOT simply vanish! It must perform a Succession Relay Strike, deal strike damage,
  // trigger Mist (Fire + Water) to obscure the enemy, and hand off the frontline to Golem!
  res1.state.player.hand = ['summon', 'golem', 'water'];
  res1.state.player.mana = 20;
  const res2 = simulateTurn(res1.state, ['summon', 'golem', 'water'], 'e1');
  assert.ok(res2.ok);

  // 1. Dog executed proactive strike
  const strikeEvt = res2.events.find(e => e.type === 'summon_strike' && e.creature === 'dog');
  assert.ok(strikeEvt, 'Prior summon (Dog) must execute its proactive strike on turn 2 relay');
  assert.ok(strikeEvt.amount > 0, 'Dog strike damage must be positive');

  // 2. Relay & Depart events fired
  const relayEvt = res2.events.find(e => e.type === 'summon_relay');
  assert.ok(relayEvt, 'Summon relay event must fire');
  assert.equal(relayEvt.oldCreature, 'dog');
  assert.equal(relayEvt.newCreature, 'golem');
  assert.ok(res2.events.some(e => e.type === 'summon_depart' && e.creature === 'dog'), 'Dog departed after relay');

  // Mist obscures the next enemy attack; the enemy consumes it on action.
  assert.ok(res2.summary.sequence.some(line => line.includes(WORDS.mist.label)));
  assert.equal(res2.state.enemies[0].armor, 3);

  // 4. New summon (Golem) is active with full stats
  assert.ok(res2.state.player.summon, 'New summon (Golem) must be active on field');
  assert.equal(res2.state.player.summon.creatureId, 'golem');
  assert.equal(res2.state.player.summon.element, 'water');
  assert.equal(res2.state.player.summon.turnCreated, 2, 'Golem turnCreated must be turn 2');
});

test('Refreshed Grand summon sprites peak at 4x on arrival and settle within the canvas', async () => {
  const { Battlefield } = await import('../src/render.js');
  const { SUMMON_ART } = await import('../src/summon-art.js');
  assert.deepEqual(Object.keys(SUMMON_ART).sort(), [...CREATURE_WORDS].sort());
  for (const [creatureId, art] of Object.entries(SUMMON_ART)) {
    const colors = new Set(Object.values(art.colors));
    const bounds = (isGrand, { reducedMotion = true, arriving = false, progress = 0 } = {}) => {
      const box = { left: Infinity, top: Infinity, right: 0, bottom: 0 };
      const ctx = {
        fillRect(x, y, width, height) {
          if (!colors.has(this.fillStyle)) return;
          box.left = Math.min(box.left, x);
          box.top = Math.min(box.top, y);
          box.right = Math.max(box.right, x + width);
          box.bottom = Math.max(box.bottom, y + height);
        },
      };
      const battlefield = { ctx, settings: { reducedMotion }, pixelEllipse() {} };
      Battlefield.prototype.drawSummonSprite.call(battlefield, {
        creatureId, isGrand, hp: 20, maxHp: 20,
      }, 88, 147, 0, arriving ? { type: 'summon_invoke' } : null, progress);
      return box;
    };
    const normal = bounds(false);
    const grand = bounds(true);
    const peak = bounds(true, { reducedMotion: false, arriving: true, progress: 0.28 });
    const width = box => box.right - box.left;
    assert.equal(width(peak), width(normal) * 4, creatureId);
    assert.equal(width(grand), Math.round(width(normal) * art.grandScale), creatureId);
    assert.equal(width(bounds(true, { reducedMotion: false, arriving: true, progress: 1 })), width(grand), creatureId);
    assert.equal(width(bounds(true, { arriving: true, progress: 0.28 })), width(grand), creatureId);
    assert.ok(peak.top >= 0 && peak.bottom <= 147, creatureId);
    assert.ok(grand.right - grand.left > normal.right - normal.left, creatureId);
    assert.ok(grand.bottom - grand.top > normal.bottom - normal.top, creatureId);
    assert.ok(Math.abs((grand.left + grand.right) / 2 - 88) <= 1, creatureId);
    assert.ok(grand.bottom <= normal.bottom && normal.bottom <= 147, creatureId);
  }
});

test('Summon elements tint body materials while keeping the pixel outline', async () => {
  const { Battlefield } = await import('../src/render.js');
  const { SUMMON_ART } = await import('../src/summon-art.js');
  const art = SUMMON_ART.bear;
  const colorsAt = (role, element) => {
    const row = art.rows.findIndex(spans => spans.some(([material]) => material === role));
    const [, start] = art.rows[row].find(([material]) => material === role);
    const px = 88 - Math.floor(art.width / 2) + start;
    const py = 147 - art.height + row;
    let color;
    const ctx = {
      fillRect(x, y, w, h) {
        if (px >= x && px < x + w && py >= y && py < y + h) color = this.fillStyle;
      },
    };
    Battlefield.prototype.drawSummonSprite.call({ ctx, settings: { reducedMotion: true }, pixelEllipse() {} }, {
      creatureId: 'bear', element, hp: 20, maxHp: 20,
    }, 88, 147, 0, null, 0);
    return color;
  };
  const elements = ['fire', 'ice', 'lightning', 'earth', 'water', 'wind'];
  const body = elements.map(element => colorsAt('fur', element));
  assert.equal(colorsAt('fur', null), art.colors.fur);
  assert.ok(body.every(color => color && color !== art.colors.fur));
  assert.equal(new Set(body).size, elements.length);
  for (const element of elements) assert.equal(colorsAt('ink', element), art.colors.ink);
});

test('Second-tier summon marks stay on body pixels of every normal and Grand sprite', async () => {
  const { SUMMON_ART } = await import('../src/summon-art.js');
  for (const [creatureId, art] of Object.entries(SUMMON_ART)) {
    for (const isGrand of [false, true]) {
      const scale = isGrand ? art.grandScale : 1;
      const left = 88 - Math.floor(art.width * scale / 2);
      const height = Math.round(art.height * scale);
      const top = 147 - height - Math.min(Math.round(art.lift * scale), 141 - height);
      const bodyPixels = new Set(art.pixels.flatMap((row, y) => row.flatMap((material, x) =>
        material && !['ink', 'spark', 'core'].includes(material)
          ? [`${left + Math.round(x * scale)},${top + Math.round(y * scale)}`] : []
      )));
      const patterns = new Set();
      for (const [element, baseElement] of Object.entries(SECOND_TIER_ELEMENTS)) {
        const [base, advanced] = [baseElement, element].map(element => {
          const paints = [];
          const ctx = { fillRect(x, y) { paints.push(`${x},${y}`); } };
          Battlefield.prototype.drawSummonSprite.call({ ctx, settings: { reducedMotion: true }, pixelEllipse() {} }, {
            creatureId, element, isGrand, hp: 20, maxHp: 20,
          }, 88, 147, 0, null, 0, true);
          return paints;
        });
        const pattern = advanced.slice(base.length);
        assert.ok(pattern.length >= 8, `${creatureId} ${element} Grand=${isGrand}`);
        assert.ok(pattern.every(pixel => bodyPixels.has(pixel)), `${creatureId} ${element}`);
        patterns.add(pattern.join(' '));
      }
      assert.equal(patterns.size, Object.keys(SECOND_TIER_ELEMENTS).length, creatureId);
    }
  }
});

test('All fused summons use the base element body tint and distinct accent marks', async () => {
  const { SUMMON_ART } = await import('../src/summon-art.js');
  for (const [creatureId, art] of Object.entries(SUMMON_ART)) {
    for (const isGrand of [false, true]) {
      const scale = isGrand ? art.grandScale : 1;
      const left = 88 - Math.floor(art.width * scale / 2);
      const height = Math.round(art.height * scale);
      const top = 147 - height - Math.min(Math.round(art.lift * scale), 141 - height);
      const bodyPixels = new Set(art.pixels.flatMap((row, y) => row.flatMap((material, x) =>
        material && !['ink', 'spark', 'core'].includes(material)
          ? [`${left + Math.round(x * scale)},${top + Math.round(y * scale)}`] : []
      )));
      const variants = new Set();
      for (const [element, [baseElement]] of Object.entries(FUSION_COMPONENTS)) {
        const [base, fused] = [baseElement, element].map(element => {
          const paints = [];
          const ctx = { fillRect(x, y, w, h) { paints.push([x, y, w, h, this.fillStyle]); } };
          Battlefield.prototype.drawSummonSprite.call({ ctx, settings: { reducedMotion: true }, pixelEllipse() {} }, {
            creatureId, element, isGrand, hp: 20, maxHp: 20,
          }, 88, 147, 0, null, 0, true);
          return paints.slice(1);
        });
        for (const [index, [material]] of art.rows.flat().entries()) {
          if (material === 'spark' || material === 'core') continue;
          assert.deepEqual(fused[index], base[index], `${creatureId} ${element} ${material}`);
        }
        const mark = fused.slice(base.length);
        assert.ok(mark.length >= 8, `${creatureId} ${element} Grand=${isGrand}`);
        assert.ok(mark.every(([x, y]) => bodyPixels.has(`${x},${y}`)), `${creatureId} ${element}`);
        assert.equal(new Set(mark.map(([, , , , color]) => color)).size, 2, `${creatureId} ${element}`);
        variants.add(JSON.stringify(mark));
      }
      assert.equal(variants.size, Object.keys(FUSION_COMPONENTS).length, creatureId);
    }
  }
});

test('Summon System: All 27 Creatures drawSummonSprite and Audio presets execute without errors', async () => {
  const { Battlefield } = await import('../src/render.js');
  const { GameAudio } = await import('../src/audio.js');

  const mockCtx = {
    fillStyle: '',
    fillRect: () => {},
  };
  const fakeBf = { ctx: mockCtx, settings: { reducedMotion: false }, pixelEllipse: () => {} };

  // Verify all 27 creatures render cleanly with various elements
  for (const cid of CREATURE_WORDS) {
    for (const elem of ['fire', 'ice', 'lightning', 'earth', 'water', 'wind', null]) {
      assert.doesNotThrow(() => {
        Battlefield.prototype.drawSummonSprite.call(fakeBf, {
          creatureId: cid,
          name: cid,
          element: elem,
          hp: 20,
          maxHp: 20,
        }, 88, 147, 0, null, 0);
      }, `Drawing creature ${cid} with element ${elem} should not throw`);
    }
  }

  // Verify GameAudio presets execute without errors
  const ga = new GameAudio({ muted: true });
  for (const name of ['summon-invoke', 'summon-strike', 'summon-counter', 'summon-break', 'summon-depart', 'summon-relay']) {
    assert.doesNotThrow(() => {
      ga.play(name);
    }, `Audio preset ${name} should execute cleanly`);
  }
  for (const elem of ['fire', 'ice', 'lightning', 'earth', 'water', 'wind']) {
    assert.doesNotThrow(() => {
      ga.playElementalBurst(elem);
    }, `Audio elemental burst for ${elem} should execute cleanly`);
  }
});

test('Summon starter reward unlocks the pair and the loaded deck keeps access to it', () => {
  let state = createRun('summon-starter');
  state.room = 2;
  makeRewards(state);
  assert.ok(state.rewards.includes('summon'));
  state = chooseReward(state, 'summon');
  assert.ok(state.collection.includes('dog'));
  state = equipWords(state, ['shot', 'fire', 'ice', 'shield', 'pair', 'summon', 'dog']);
  assert.ok(state.player.hand.includes('summon'));
  assert.ok(state.player.hand.includes('dog'));
  const next = simulateTurn(state, ['summon', 'dog']);
  assert.ok(next.ok);
  assert.ok(next.state.player.hand.length > 0);
  assert.ok(next.state.player.hand.every(w => state.player.words.includes(w)));
});

test('Summon strike does not double-apply tower bonus without mutating the input target', () => {
  const state = createRun('summon-scaling', false, ['summon', 'dog']);
  state.room = 75;
  state.player.words = ['shot', 'fire', 'ice', 'summon', 'dog'];
  state.player.hand = [];
  state.enemies = [{ ...createEnemy('striker'), hp: 60, maxHp: 60 }];
  state.turn = 2;
  state.player.summon = { creatureId: 'dog', name: 'สุนัข', hp: 14, strike: 12, turnCreated: 1 };
  const before = structuredClone(state);
  const next = simulateTurn(state, 'guard', state.enemies[0].id);
  assert.deepEqual(state, before);
  assert.equal(next.events.find(event => event.type === 'summon_strike').amount, 12);
  assert.equal(next.state.enemies[0].hp, 48);
});

test('Summon hits absorb a ward layer and leave an opening against a renewable ward', () => {
  const state = createRun('summon-ward', false, ['summon', 'dog']);
  state.room = 50;
  state.player.words = ['shot', 'fire', 'ice', 'summon', 'dog'];
  state.player.hand = ['summon', 'dog'];
  state.enemies = [createEnemy('aether_warden', 0, 50)];
  state.enemies[0].ward = 2;
  const first = simulateTurn(state, ['summon', 'dog']);
  const counter = first.events.find(event => event.type === 'summon_counter');
  assert.equal(counter.blocked, true);
  assert.equal(first.state.enemies[0].hp, state.enemies[0].hp);
  assert.equal(first.state.enemies[0].ward, 0);
  const followup = simulateTurn(first.state, 'guard', state.enemies[0].id);
  assert.ok(followup.events.find(event => event.type === 'summon_strike').amount > 0);
});

test('A lethal single hit triggers the first counter before the summon breaks', () => {
  const state = createRun('summon-lethal', false, ['summon', 'golem']);
  state.player.words = ['shot', 'fire', 'ice', 'summon', 'golem'];
  state.player.hand = ['summon', 'golem', 'fire'];
  state.turn = 70;
  state.enemies = [{ ...createEnemy('striker'), hp: 100, maxHp: 100 }];
  const result = simulateTurn(state, ['summon', 'golem', 'fire']);
  const types = result.events.map(event => event.type);
  const counter = result.events.find(event => event.type === 'summon_counter');
  assert.equal(counter.amount, 13);
  assert.ok(types.indexOf('summon_counter') < types.indexOf('summon_break'));
  assert.equal(result.state.enemies[0].burn, 3);
  assert.equal(result.state.player.hp, state.player.hp);
  assert.equal(result.state.player.summon, undefined);
});

test('Turtle break creates a persistent shield that survives saving and reloading', () => {
  const state = createRun('summon-turtle', false, ['summon', 'turtle']);
  state.player.words = ['shot', 'fire', 'ice', 'summon', 'turtle'];
  enterRoom(state);
  state.player.hand = ['summon', 'turtle'];
  state.turn = 50;
  const result = simulateTurn(state, ['summon', 'turtle']);
  assert.equal(result.state.player.summon, undefined);
  assert.deepEqual(result.state.player.shield.layers, [6, 8]);
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.equal(saveRun(result.state, storage).ok, true);
  assert.deepEqual(loadRun(storage).state.player.shield.layers, [6, 8]);
  const leaked = structuredClone(result.state);
  leaked.turn = 1;
  leaked.player.shield = null;
  leaked.player.summon = { creatureId: 'dog', hp: 11, turnCreated: 1 };
  values.set(SAVE_KEY, JSON.stringify(leaked));
  assert.equal(loadRun(storage).state.player.summon, undefined);
});

test('Summon +7 does not grant cheat death and Phoenix +7 hatches only once', () => {
  const state = createRun('summon-phoenix', false, ['summon', 'phoenix']);
  state.player.words = ['shot', 'fire', 'ice', 'summon', 'phoenix'];
  state.player.hp = 5;
  state.player.cardUpgrades = { summon: 7, phoenix: 7 };
  state.player.hand = [];
  state.turn = 4;
  state.player.summon = { creatureId: 'phoenix', name: 'ฟีนิกซ์', hp: 5, maxHp: 50, ward: 0, armor: 0, counter: 0, turnCreated: 4 };
  state.enemies = [{ ...createEnemy('ember_overlord'), hp: 100 }];
  const fatal = simulateTurn(state, 'guard');
  assert.equal(fatal.state.player.hp, 0);
  assert.ok(!fatal.events.some(event => event.type === 'cheat_death'));

  state.player.hp = 36;
  state.turn = 60;
  state.player.summon.turnCreated = 60;
  state.enemies = [{ ...createEnemy('striker'), hp: 100 }];
  const first = simulateTurn(state, 'guard');
  assert.equal(first.state.player.summon.hp, 25);
  assert.ok(first.events.some(event => event.type === 'summon_rebirth'));
  first.state.player.summon.turnCreated = first.state.turn;
  const next = simulateTurn(first.state, 'guard');
  assert.equal(next.state.player.summon, undefined);
});

test('Wari counter and break wet duration survives save validation', () => {
  const state = createRun('summon-wari-save', false, ['summon', 'dog', 'wari']);
  state.player.words = ['shot', 'fire', 'ice', 'summon', 'dog', 'wari'];
  enterRoom(state);
  state.player.hand = ['summon', 'dog', 'wari'];
  state.player.mana = 20;

  // Turn 1: Summon dog with wari
  const res = simulateTurn(state, ['summon', 'dog', 'wari'], state.enemies[0].id);
  assert.ok(res.ok);
  // Enemy attacks, dog counters with wari, applying wetUntil = turn + 3 (= 4)
  assert.equal(res.state.enemies[0].wetUntil, res.state.turn + 2);

  // Validate that the save system accepts wetUntil at state.turn + 2
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.equal(saveRun(res.state, storage).ok, true);
  const loaded = loadRun(storage);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state.enemies[0].wetUntil, res.state.turn + 2);
});

test('Summon appears immediately on summon_invoke in Battlefield snapshots and draw before enemy attacks', () => {
  const state = createRun('summon-immediate-render', false, ['summon', 'dog']);
  state.player.words = ['shot', 'fire', 'ice', 'summon', 'dog'];
  state.player.hand = ['summon', 'dog', 'fire'];
  state.enemies = [{ ...createEnemy('striker'), hp: 40, maxHp: 40 }];
  assert.equal(state.player.summon, undefined);

  const res = simulateTurn(state, ['summon', 'dog', 'fire'], state.enemies[0].id);
  assert.ok(res.ok);
  const invokeIdx = res.events.findIndex(e => e.type === 'summon_invoke');
  const attackIdx = res.events.findIndex(e => e.type === 'attack');
  const hitIdx = res.events.findIndex(e => e.type === 'summon_hit');
  assert.ok(invokeIdx >= 0, 'summon_invoke event must be emitted');
  assert.ok(attackIdx > invokeIdx, 'enemy attack must follow summon_invoke');
  assert.ok(hitIdx > attackIdx, 'summon_hit must follow the enemy attack animation');
  assert.equal(res.events[attackIdx].target, 'summon', 'enemy attack must target summon');
  assert.equal(res.events[attackIdx].playerAbsorbed, 0, 'summon tanking must not count as player shield absorb');
  assert.equal(typeof res.events[invokeIdx].counter, 'number');
  assert.equal(typeof res.events[invokeIdx].strike, 'number');

  // Minimal stub canvas/context for Battlefield headless test
  const noop = () => {};
  const ctx = {
    imageSmoothingEnabled: false,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    textAlign: '',
    fillRect: noop,
    clearRect: noop,
    drawImage: noop,
    save: noop,
    restore: noop,
    translate: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    stroke: noop,
    fill: noop,
    arc: noop,
    ellipse: noop,
    fillText: noop,
    strokeText: noop,
    measureText: () => ({ width: 20 }),
  };
  const stubCanvas = { width: 320, height: 180, id: 'test-canvas', getContext: () => ctx };
  const prevCreateElement = globalThis.document?.createElement;
  const prevDoc = globalThis.document;
  const prevImage = globalThis.Image;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCaf = globalThis.cancelAnimationFrame;
  globalThis.Image = class {
    constructor() { this.complete = false; this.naturalWidth = 0; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
  };
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  globalThis.document = {
    createElement: () => ({ width: 320, height: 180, getContext: () => ctx }),
  };
  try {
    const bf = new Battlefield(stubCanvas, { reducedMotion: true, combatSpeed: 1 });
    bf.set(state, state.enemies[0].id); // pre-turn state: player.summon is undefined!
    bf.animate(res.events, noop, noop);

    // Immediately after summon_invoke (and BEFORE summon_hit / attack), snapshot has active summon!
    assert.equal(bf.snapshots[invokeIdx].summon, null);
    assert.ok(bf.snapshots[invokeIdx + 1].summon, 'Snapshot immediately after summon_invoke must contain summon');
    assert.equal(bf.snapshots[invokeIdx + 1].summon.creatureId, 'dog');
    assert.equal(bf.snapshots[invokeIdx + 1].summon.hp, res.events[invokeIdx].hp);

    // After summon_hit, snapshot reflects reduced summon HP
    assert.equal(bf.snapshots[hitIdx + 1].summon.hp, res.events[hitIdx].hpRemaining);

    // During summon_invoke event frame itself, draw() must invoke drawSummonSprite immediately!
    const drawnDuringInvoke = [];
    const origDrawSummon = bf.drawSummonSprite.bind(bf);
    bf.drawSummonSprite = (summon, ...args) => {
      drawnDuringInvoke.push(summon);
      return origDrawSummon(summon, ...args);
    };
    const invokeMidTime = bf.started + (bf.eventStart(invokeIdx) + bf.eventEnds[invokeIdx]) / 2;
    bf.draw(invokeMidTime);
    assert.equal(drawnDuringInvoke.length, 1, 'Summon sprite must draw immediately during summon_invoke event');
    assert.equal(drawnDuringInvoke[0].creatureId, 'dog');
  } finally {
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = prevRaf;
    if (prevCaf === undefined) delete globalThis.cancelAnimationFrame;
    else globalThis.cancelAnimationFrame = prevCaf;
    if (prevImage === undefined) delete globalThis.Image;
    else globalThis.Image = prevImage;
    if (prevDoc === undefined) delete globalThis.document;
    else {
      globalThis.document = prevDoc;
      if (prevCreateElement) globalThis.document.createElement = prevCreateElement;
    }
  }
});

test('Pure summon deck without attack forms is valid in Sanctuary, loadout, opening hand, combat, and local save', () => {
  const storage = { data: new Map(), getItem(k) { return this.data.get(k) ?? null; }, setItem(k, v) { this.data.set(k, String(v)); }, removeItem(k) { this.data.delete(k); } };
  const run = createRun('pure-summon-deck');
  run.room = FLOOR5_START_ROOM;
  run.highestRoom = FLOOR5_START_ROOM;
  run.sanctuaryUnlocked = true;
  run.collection = ['summon', 'dog', 'turtle', 'wolf', 'heal', 'self'];
  run.learned = [...run.collection];
  const sanct = enterSanctuary(run);

  // 1. Pure summon deck WITH elements, ZERO attack forms (no shot/beam/wave/etc.)
  const pureWithElements = ['summon', 'dog', 'turtle', 'fire', 'ice', 'shield', 'pair'];
  const updatedWithElem = updateSanctuaryLoadout(sanct, pureWithElements);
  assert.deepEqual(updatedWithElem.player.words, pureWithElements);
  const battleWithElem = revisitRoom(updatedWithElem, FLOOR5_START_ROOM);
  assert.equal(battleWithElem.phase, 'battle');
  assert.equal(battleWithElem.player.hand.every(id => typeof id === 'string' && pureWithElements.includes(id)), true);
  assert.ok(battleWithElem.player.hand.includes('summon'));
  assert.ok(battleWithElem.player.hand.some(id => id === 'dog' || id === 'turtle'));
  assert.equal(saveRun(battleWithElem, storage).ok, true);
  assert.equal(loadRun(storage).ok, true);

  // 2. Pure colorless summon deck: ZERO attack forms AND ZERO elements!
  const pureColorless = ['summon', 'dog', 'turtle', 'wolf', 'shield', 'heal', 'self'];
  const updatedColorless = updateSanctuaryLoadout(sanct, pureColorless);
  assert.deepEqual(updatedColorless.player.words, pureColorless);
  const battleColorless = revisitRoom(updatedColorless, FLOOR5_START_ROOM);
  assert.equal(battleColorless.phase, 'battle');
  assert.equal(battleColorless.player.hand.length, 5);
  assert.equal(battleColorless.player.hand.every(id => typeof id === 'string' && pureColorless.includes(id)), true);
  assert.ok(battleColorless.player.hand.includes('summon'));
  const creatureInHand = battleColorless.player.hand.find(id => CREATURE_WORDS.includes(id));
  assert.ok(creatureInHand, 'Opening hand for pure summon deck must include a creature');
  const turn = simulateTurn(battleColorless, ['summon', creatureInHand], battleColorless.enemies[0].id);
  assert.equal(turn.ok, true);
  assert.equal(saveRun(turn.state, storage).ok, true);
  assert.equal(loadRun(storage).ok, true);

  // 3. Summon WITHOUT any creature and WITHOUT any attack form must still be rejected to prevent soft-lock
  assert.throws(
    () => updateSanctuaryLoadout(sanct, ['summon', 'fire', 'ice', 'shield', 'pair', 'heal', 'self']),
    /อัญเชิญ/,
  );
});

test('Summon Base Cost 3 MP and Weighted In-Combat Draw', () => {
  // 1. Verify 4 formulas
  const f1 = parseSpell(['summon', 'dog']);
  assert.equal(f1.cost, 4);
  const f2 = parseSpell(['summon', 'dog', 'fire']);
  assert.equal(f2.cost, 6);
  const f3 = parseSpell(['summon', 'gargoyle']);
  assert.equal(f3.cost, 8);
  const f4 = parseSpell(['grand', 'summon', 'dog', 'fire']);
  assert.equal(f4.cost, 9);

  // 2. Reject if short 1 MP
  const s = createRun('cost-verify', false);
  s.player.words = ['grand', 'summon', 'dog', 'fire'];
  s.player.hand = ['grand', 'summon', 'dog', 'fire'];
  s.player.mana = 8; // needs 9
  s.enemies = [{ id: 'e1', kind: 'striker', hp: 30, maxHp: 30, armor: 0, slot: 0 }];
  const r = simulateTurn(s, ['grand', 'summon', 'dog', 'fire'], 'e1');
  assert.equal(r.ok, false);
  assert.ok(r.error.includes('9'));

  // 3. Opening hand guarantees summon + creature, but mid-battle draw is weighted random
  const deck = ['shot', 'fire', 'ice', 'shield', 'pair', 'summon', 'dog'];
  const run = createRun('draw-guarantee-check', false);
  run.player.words = deck;
  run.room = 0;
  enterRoom(run);
  assert.ok(run.player.hand.includes('summon'));
  assert.ok(run.player.hand.includes('dog'));

  // Mid battle draw does not force summon
  const midState = {
    player: { words: deck, hand: [] },
    handRng: 42
  };
  drawCards(midState, 3);
  assert.equal(midState.player.hand.length, 3);
  assert.ok(midState.player.hand.every(w => deck.includes(w)));
});

test('Regression: Enemy attack VFX targets summon (x=88) without triggering player shield hit, multi-enemy gang-up reduces HP accurately, and AoE intercept applies summon armor', () => {
  const state = createRun('summon-vfx-target', false, ['summon', 'gargoyle']);
  state.collection = ['summon', 'gargoyle'];
  state.player.words = ['shot', 'fire', 'ice', 'summon', 'gargoyle'];
  state.player.hand = ['summon', 'gargoyle'];
  state.player.mana = 12;
  state.turn = 4; // AoE turn for ember_overlord
  state.enemies = [{ ...createEnemy('ember_overlord', 0), hp: 200, maxHp: 200 }];

  const res = simulateTurn(state, ['summon', 'gargoyle'], state.enemies[0].id);
  assert.ok(res.ok);
  const atk = res.events.find(e => e.type === 'attack');
  const hit = res.events.find(e => e.type === 'summon_hit');
  assert.ok(atk, 'attack event must exist');
  assert.ok(hit, 'summon_hit event must exist');
  assert.equal(atk.target, 'summon', 'AoE intercept attack must target summon');
  assert.equal(atk.playerAbsorbed, 0, 'player shield absorb must be 0 when gargoyle intercepts without overflow');
  assert.ok(res.events.indexOf(atk) < res.events.indexOf(hit), 'attack event must precede summon_hit');
  // Gargoyle has 3 armor; incoming AoE 16 should be reduced by 3 armor -> 13 damage instead of 16
  assert.equal(hit.damage, 13, 'AoE intercept must apply summon armor reduction (16 - 3 = 13)');
  assert.equal(res.state.player.summon.hp, res.state.player.summon.maxHp - 13);

  // Verify drawEnemyAttackVfx receives targetX = 88 (summon position) instead of 51 (wizard)
  const noop = () => {};
  const ctx = {
    imageSmoothingEnabled: false,
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, font: '', textAlign: '',
    fillRect: noop, clearRect: noop, drawImage: noop, save: noop, restore: noop, translate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, stroke: noop, fill: noop, arc: noop, ellipse: noop,
    fillText: noop, strokeText: noop, measureText: () => ({ width: 20 }),
  };
  const stubCanvas = { width: 320, height: 180, id: 'test-canvas', getContext: () => ctx };
  const prevDoc = globalThis.document;
  const prevImage = globalThis.Image;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCaf = globalThis.cancelAnimationFrame;
  globalThis.Image = class { constructor() { this.complete = false; this.naturalWidth = 0; } set src(v) { this._src = v; } get src() { return this._src; } };
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  globalThis.document = { createElement: () => ({ width: 320, height: 180, getContext: () => ctx }) };
  try {
    const bf = new Battlefield(stubCanvas, { reducedMotion: false, combatSpeed: 1 });
    bf.set(state, state.enemies[0].id);
    bf.animate(res.events, noop, noop);
    const attackAnimIdx = bf.events.findIndex(e => e.type === 'attack');
    const capturedTargets = [];
    const origDrawEnemyAtk = bf.drawEnemyAttackVfx.bind(bf);
    bf.drawEnemyAttackVfx = (enemyX, targetX, ...rest) => {
      capturedTargets.push(targetX);
      return origDrawEnemyAtk(enemyX, targetX, ...rest);
    };
    const midMs = bf.started + (bf.eventStart(attackAnimIdx) + bf.eventEnds[attackAnimIdx]) / 2;
    bf.draw(midMs);
    assert.deepEqual(capturedTargets, [88], 'Enemy attack VFX must aim at summon position x=88');

    // Multi-enemy gang-up: 3 enemies attack; first two kill summon (targeted at x=88), third hits wizard (x=51)
    const gangState = createRun('summon-gang-up', false, ['summon', 'slime']);
    gangState.player.words = ['shot', 'fire', 'ice', 'summon', 'slime'];
    gangState.player.hand = ['summon', 'slime'];
    gangState.player.mana = 20;
    gangState.player.hp = 80;
    gangState.player.maxHp = 80;
    gangState.enemies = [
      { ...createEnemy('striker', 0), id: 'g-0', hp: 50, maxHp: 50, slot: 0 },
      { ...createEnemy('striker', 1), id: 'g-1', hp: 50, maxHp: 50, slot: 1 },
      { ...createEnemy('striker', 2), id: 'g-2', hp: 50, maxHp: 50, slot: 2 },
    ];
    const gangRes = simulateTurn(gangState, ['summon', 'slime'], 'g-0');
    assert.ok(gangRes.ok);
    const gangInvoke = gangRes.events.find(e => e.type === 'summon_invoke');
    const gangHits = gangRes.events.filter(e => e.type === 'summon_hit');
    const gangAtks = gangRes.events.filter(e => e.type === 'attack');
    assert.equal(gangAtks.length, 3, 'All 3 enemies attack');
    assert.equal(gangHits.length, 3);
    const d0 = gangAtks[0].rawAttack;
    const d1 = gangAtks[1].rawAttack;
    const d2 = gangAtks[2].rawAttack;
    assert.ok(d0 > 0 && d1 > 0 && d2 > 0, 'Each enemy must deal positive attack damage');
    assert.equal(gangHits[0].hpRemaining, gangInvoke.hp - d0);
    assert.equal(gangHits[1].hpRemaining, gangInvoke.hp - d0 - d1);
    assert.equal(gangHits[2].hpRemaining, gangInvoke.hp - d0 - d1 - d2);
    assert.equal(gangRes.state.player.summon.hp, gangInvoke.hp - d0 - d1 - d2, 'Summon HP after 3 enemies gang up equals exact sum of hits');
    assert.equal(gangRes.state.player.hp, 80, 'Player takes 0 HP while summon tanks all 3 hits');

    // Now test 3 enemies when summon starts with 5 HP (dies on 2nd 3-dmg hit -> 3rd enemy hits wizard at x=51)
    const gangState2 = createRun('summon-gang-up-2', false, ['shot', 'fire']);
    gangState2.player.words = ['shot', 'fire', 'ice', 'shield', 'heal'];
    gangState2.player.hand = ['shot', 'fire'];
    gangState2.player.mana = 20;
    gangState2.player.hp = 80;
    gangState2.player.maxHp = 80;
    gangState2.turn = 2;
    const preSummon = {
      creatureId: 'slime', name: 'สไลม์', element: null, isGrand: false,
      hp: 5, maxHp: 12, armor: 0, ward: 0, counter: 2, strike: 0, aoeIntercept: false,
      turnCreated: 2, countered: false, hasDodged: false,
    };
    gangState2.player.summon = preSummon;
    gangState2.summon = preSummon;
    gangState2.enemies = [
      { ...createEnemy('striker', 0), id: 'h-0', hp: 50, maxHp: 50, slot: 0 },
      { ...createEnemy('striker', 1), id: 'h-1', hp: 50, maxHp: 50, slot: 1 },
      { ...createEnemy('striker', 2), id: 'h-2', hp: 50, maxHp: 50, slot: 2 },
    ];
    const gangRes2 = simulateTurn(gangState2, ['shot', 'fire'], 'h-0');
    assert.ok(gangRes2.ok);
    const atks2 = gangRes2.events.filter(e => e.type === 'attack');
    assert.equal(atks2.length, 3);
    assert.equal(atks2[0].target, 'summon', '1st attack aims at summon');
    assert.equal(atks2[1].target, 'summon', '2nd attack aims at summon (lethal)');
    assert.equal(atks2[2].target, undefined, '3rd attack after summon break aims at wizard');
    assert.ok(atks2[2].amount > 0, '3rd attack damages player');
    const bf2 = new Battlefield(stubCanvas, { reducedMotion: false, combatSpeed: 1 });
    bf2.set(gangState2, 'h-0');
    bf2.animate(gangRes2.events, noop, noop);
    const gangTargets = [];
    const origDraw2 = bf2.drawEnemyAttackVfx.bind(bf2);
    bf2.drawEnemyAttackVfx = (enemyX, targetX, ...rest) => {
      gangTargets.push(targetX);
      return origDraw2(enemyX, targetX, ...rest);
    };
    bf2.events.forEach((ev, idx) => {
      if (ev.type === 'attack') {
        const mid = bf2.started + (bf2.eventStart(idx) + bf2.eventEnds[idx]) / 2;
        bf2.draw(mid);
      }
    });
    assert.deepEqual(gangTargets, [88, 88, 51], 'Enemy VFX must hit summon (88) while alive and switch to wizard (51) after summon breaks');
  } finally {
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = prevRaf;
    if (prevCaf === undefined) delete globalThis.cancelAnimationFrame; else globalThis.cancelAnimationFrame = prevCaf;
    if (prevImage === undefined) delete globalThis.Image; else globalThis.Image = prevImage;
    if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc;
  }

  // Verify loadRun preserves shared reference between state.summon and state.player.summon
  const saveState = createRun('save-summon-ref', false, ['summon', 'slime']);
  saveState.collection = ['summon', 'slime'];
  saveState.player.words = ['shot', 'fire', 'ice', 'summon', 'slime'];
  saveState.player.hand = ['summon', 'slime'];
  saveState.player.mana = 12;
  const saveRes = simulateTurn(saveState, ['summon', 'slime'], saveState.enemies[0].id);
  assert.ok(saveRes.ok && saveRes.state.player.summon, 'Summon should survive turn 1 in room 0');
  const values = new Map();
  const storage = { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) };
  assert.equal(saveRun(saveRes.state, storage).ok, true);
  const loaded = loadRun(storage);
  assert.equal(loaded.ok, true);
  assert.ok(loaded.state.player.summon, 'Loaded run must retain active summon');
  assert.strictEqual(loaded.state.summon, loaded.state.player.summon, 'Loaded state.summon and state.player.summon must share one reference');
});

test('Regression: Spear merges front+back targets into one continuous piercing projectile animation', () => {
  const state = createRun('spear-single-pierce', false, ['spear', 'fire']);
  state.player.words = ['spear', 'fire', 'ice', 'pair', 'shield'];
  state.player.hand = ['spear', 'fire', 'pair'];
  state.player.mana = 12;
  state.enemies = [
    { ...createEnemy('striker', 0), id: 'enemy-0', hp: 50, maxHp: 50, slot: 0 },
    { ...createEnemy('striker', 1), id: 'enemy-1', hp: 50, maxHp: 50, slot: 1 },
  ];
  const res = simulateTurn(state, ['spear', 'fire'], 'enemy-0');
  assert.ok(res.ok);
  assert.ok(res.state.enemies[0].hp < 50 && res.state.enemies[1].hp < 50, 'Both front and back enemies take spear damage');

  const pairRes = simulateTurn(state, ['spear', 'fire', 'pair'], 'enemy-0', 'enemy-0');
  assert.ok(pairRes.ok);

  const noop = () => {};
  const ctx = {
    imageSmoothingEnabled: false,
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, font: '', textAlign: '',
    fillRect: noop, clearRect: noop, drawImage: noop, save: noop, restore: noop, translate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, stroke: noop, fill: noop, arc: noop, ellipse: noop,
    fillText: noop, strokeText: noop, measureText: () => ({ width: 20 }),
  };
  const stubCanvas = { width: 320, height: 180, id: 'test-canvas', getContext: () => ctx };
  const prevDoc = globalThis.document;
  const prevImage = globalThis.Image;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCaf = globalThis.cancelAnimationFrame;
  globalThis.Image = class { constructor() { this.complete = false; this.naturalWidth = 0; } set src(v) { this._src = v; } get src() { return this._src; } };
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  globalThis.document = { createElement: () => ({ width: 320, height: 180, getContext: () => ctx }) };
  try {
    const bf = new Battlefield(stubCanvas, { reducedMotion: false, combatSpeed: 1 });
    bf.set(state, 'enemy-0');
    bf.animate(res.events, noop, noop);
    const spearEvents = bf.events.filter(e => e.type === 'projectile' && e.form === 'spear');
    assert.equal(spearEvents.length, 1, 'Spear piercing 2 targets must animate as ONE single spear projectile event');
    assert.equal(spearEvents[0].target, 'enemy-0');
    assert.equal(spearEvents[0].pierceHit.target, 'enemy-1');
    const spearContacts = bf.contacts.filter(c => c.event.type === 'projectile' && c.event.form === 'spear');
    assert.equal(spearContacts.length, 2, 'Unified spear must trigger front and back hit contacts sequentially');
    assert.ok(spearContacts[0].at < spearContacts[1].at, 'Front contact must land before back pierce contact');
    assert.equal(spearContacts[1].event.spearPierceSilentLaunch, true, 'Back pierce contact must not replay launch SFX');

    // Pair + Spear should produce 2 unified piercing spears (not 4 separate spears)
    bf.animate(pairRes.events, noop, noop);
    const pairSpears = bf.events.filter(e => e.type === 'projectile' && e.form === 'spear');
    assert.equal(pairSpears.length, 2, 'Pair + Spear piercing 2 targets must animate as 2 unified spears, not 4');
    assert.ok(pairSpears.every(e => e.pierceHit?.target === 'enemy-1'), 'Each Pair+Spear thrust must pierce through to enemy-1');
  } finally {
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = prevRaf;
    if (prevCaf === undefined) delete globalThis.cancelAnimationFrame; else globalThis.cancelAnimationFrame = prevCaf;
    if (prevImage === undefined) delete globalThis.Image; else globalThis.Image = prevImage;
    if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc;
  }
});

test('Regression: Real-time mana preview, immediate deduction on cast, refund, and drain update HUD live', async () => {
  const { createBattleFxController, renderPlayerMana, resetPlayerManaFx } = await import('../src/ui/battle-fx.js');
  const makeClassList = () => {
    const set = new Set();
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      toggle: (c, force) => (force === undefined ? (set.has(c) ? (set.delete(c), false) : (set.add(c), true)) : (force ? set.add(c) : set.delete(c), Boolean(force))),
      contains: c => set.has(c),
    };
  };
  const makeEl = () => ({
    textContent: '',
    innerHTML: '',
    title: '',
    hidden: false,
    isConnected: true,
    dataset: {},
    style: { setProperty() {} },
    classList: makeClassList(),
    closest: () => null,
    querySelector: () => null,
    replaceChildren() { this.innerHTML = ''; },
  });
  const elements = {
    'mana-value': makeEl(),
    'mana-pips': makeEl(),
    'hp-value': makeEl(),
    'hp-meter': makeEl(),
    'hp-meter-trail': makeEl(),
    'animation-status-text': makeEl(),
    'combat-numbers': makeEl(),
    'shield-status': makeEl(),
  };
  const prevDoc = globalThis.document;
  const prevRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = cb => { cb(); return 0; };
  globalThis.document = {
    getElementById: id => elements[id] ?? null,
    querySelector: () => null,
  };
  try {
    resetPlayerManaFx();
    // 1. Staging preview shows remaining mana in text (works on mobile too)
    renderPlayerMana(12, 12, { pendingCost: 4, animate: false });
    assert.equal(elements['mana-value'].textContent, '12→8 / 12');
    assert.equal(elements['mana-value'].classList.contains('has-preview'), true);

    // 1b. Shortage preview marks shortage clearly
    renderPlayerMana(3, 12, { pendingCost: 5, animate: false });
    assert.equal(elements['mana-value'].textContent, '3 / 12 (−5)');
    assert.equal(elements['mana-value'].classList.contains('is-short'), true);

    // 2. Casting immediately deducts mana on beginTurnAnimation
    const state = createRun('mana-realtime', false);
    state.player.mana = 12;
    const fx = createBattleFxController({
      getState: () => state,
      getTargetId: () => state.enemies[0]?.id,
      getSettings: () => ({ reducedMotion: true, combatSpeed: 1 }),
      getAudio: () => ({ combat() {}, play() {} }),
      getBattlefield: () => ({ enemyX: () => 200, snapshots: [] }),
    });
    fx.beginTurnAnimation(state, { summary: { cost: 5 } });
    assert.equal(elements['mana-value'].textContent, '7 / 12');

    // 3. Mid-turn mana refund ticks mana UP live
    fx.handleCombatStep({ type: 'mana-refund', amount: 2 }, 0);
    assert.equal(elements['mana-value'].textContent, '9 / 12');

    // 4. Mid-turn enemy manaDrain ticks mana DOWN live
    fx.handleCombatStep({ type: 'attack', source: 'enemy-0', amount: 0, absorbed: 0, playerAbsorbed: 0, manaDrain: 3 }, 1);
    assert.equal(elements['mana-value'].textContent, '6 / 12');
  } finally {
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = prevRaf;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

test('Phase 6 regression: summon rarity-monotonic scaling at F100 (dragon > epic > turtle) and Epic dust grants Earth tempo block', () => {
  const f100Summon = cid => {
    const s = createRun(`p6-f100-${cid}`, true);
    s.room = FLOOR100_BOSS_ROOM;
    s.phase = 'battle';
    s.player.words = ['summon', cid];
    s.player.hand = ['summon', cid];
    s.player.mana = 30;
    s.player.maxMana = 30;
    s.enemies = [{ ...createEnemy('striker'), hp: 5000, maxHp: 5000 }];
    const res = simulateTurn(s, ['summon', cid], 'enemy-0');
    assert.equal(res.ok, true);
    return res.state.player.summon;
  };

  const turtle = f100Summon('turtle');
  const hydra = f100Summon('hydra');
  const behemoth = f100Summon('behemoth');
  const dragon = f100Summon('dragon');

  assert.ok(dragon.maxHp > behemoth.maxHp && behemoth.maxHp > turtle.maxHp, 'F100 summon HP: Legendary dragon > Epic behemoth > Common turtle');
  assert.ok(dragon.maxHp > hydra.maxHp && hydra.maxHp > turtle.maxHp, 'F100 summon HP: Legendary dragon > Epic hydra > Common turtle');
  assert.ok(dragon.strike > behemoth.strike && behemoth.strike > turtle.strike, 'F100 summon strike: Legendary dragon > Epic behemoth > Common turtle');
  assert.ok(dragon.strike > hydra.strike && hydra.strike > turtle.strike, 'F100 summon strike: Legendary dragon > Epic hydra > Common turtle');

  // Epic dust grants Earth tempo block (8 + lv * 2, scaled by tower bonus)
  const dust0 = createRun('p6-dust-0', true);
  dust0.phase = 'battle';
  dust0.player.words = ['shot', 'dust'];
  dust0.player.hand = ['shot', 'dust'];
  dust0.player.mana = 12;
  dust0.enemies = [{ ...createEnemy('striker'), hp: 100, maxHp: 100 }];
  const resDust0 = simulateTurn(dust0, ['shot', 'dust'], 'enemy-0');
  assert.equal(resDust0.ok, true);
  const dustShield0 = resDust0.events.find(e => e.type === 'shield' && e.element === 'dust');
  assert.ok(dustShield0, 'dust +0 emits a dust shield event');
  assert.equal(dustShield0.amount, 8);
  assert.equal(resDust0.summary.blocked, 3, 'dust +0 tempo block absorbs striker attack (3)');

  const dust5 = createRun('p6-dust-5', true);
  dust5.phase = 'battle';
  dust5.player.words = ['shot', 'dust'];
  dust5.player.hand = ['shot', 'dust'];
  dust5.player.mana = 12;
  dust5.player.cardUpgrades = { dust: 5 };
  dust5.enemies = [
    { ...createEnemy('ember_imp'), id: 'e0', slot: 3, hp: 100, maxHp: 100 },
    { ...createEnemy('ember_imp'), id: 'e1', slot: 4, hp: 100, maxHp: 100 },
  ];
  const resDust5 = simulateTurn(dust5, ['shot', 'dust'], 'e1');
  assert.equal(resDust5.ok, true);
  const dustShield5 = resDust5.events.find(e => e.type === 'shield' && e.element === 'dust');
  assert.ok(dustShield5, 'dust +5 emits a dust shield event');
  assert.equal(dustShield5.amount, 18);
  assert.equal(resDust5.summary.enemyStatus.e1.chill, 8, 'shot dust wall-slam applies +8 Wind Stagger chill to e1, dropping its 5 atk to 0');
  assert.equal(resDust5.summary.blocked, 5, 'dust +5 tempo block (18) absorbs e0 5-atk cleanly');
  assert.equal(resDust5.summary.incoming, 0);
});


