import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Battlefield } from '../src/render.js';
import { simulateTurn } from '../src/combat.js';
import {
  createRun,
  ENEMIES,
  createEnemy,
  prepareEnemies,
  enterRoom,
  revisitRoom,
  FLOOR30_BOSS_ROOM,
  FLOOR100_BOSS_ROOM,
} from '../src/run.js';
import { parseSpell, WORDS } from '../src/words.js';
import { shieldProtection, makeShield } from '../src/shields.js';
import { withApprovedSpellVfx, approvedSpellVfxContact } from '../src/approved-spell-vfx.js';
import { drawBattleShield, drawBattleShape } from '../src/battle-shape-vfx.js';
import { usesBlastImpact } from '../src/blast-impact-vfx.js';
import { drawSummonCombatV2 } from '../src/summon-combat-v2.js';
import { ENEMY_ATTACK_ART, ENEMY_ATTACK_CONTACT, enemyAttackMotion } from '../src/enemy-attack-art.js';
import { renderEnemies } from '../src/ui/battle-render.js';
import { createBattleFxController, renderShieldStatus } from '../src/ui/battle-fx.js';

function createRecordingCanvas() {
  const calls = [];
  let fillStyle = '#000000';
  let strokeStyle = '#000000';
  let globalAlpha = 1;
  let lineWidth = 1;
  let font = '10px sans-serif';
  let textAlign = 'center';
  const ctx = {
    get fillStyle() { return fillStyle; },
    set fillStyle(v) { fillStyle = v; },
    get strokeStyle() { return strokeStyle; },
    set strokeStyle(v) { strokeStyle = v; },
    get globalAlpha() { return globalAlpha; },
    set globalAlpha(v) { globalAlpha = v; },
    get lineWidth() { return lineWidth; },
    set lineWidth(v) { lineWidth = v; },
    get font() { return font; },
    set font(v) { font = v; },
    get textAlign() { return textAlign; },
    set textAlign(v) { textAlign = v; },
    imageSmoothingEnabled: false,
    fillRect(x, y, w, h) {
      calls.push({ op: 'fillRect', x, y, w, h, fillStyle, globalAlpha });
    },
    strokeRect(x, y, w, h) {
      calls.push({ op: 'strokeRect', x, y, w, h, strokeStyle, globalAlpha });
    },
    fillText(text, x, y) {
      calls.push({ op: 'fillText', text: String(text), x, y, fillStyle, globalAlpha });
    },
    measureText(t) { return { width: String(t).length * 6 }; },
    drawImage(...args) { calls.push({ op: 'drawImage', args }); },
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    bezierCurveTo() {},
    quadraticCurveTo() {},
    arcTo() {},
    rect(x, y, w, h) { calls.push({ op: 'rect', x, y, w, h, fillStyle, strokeStyle }); },
    clip() {},
    lineCap: 'butt',
    lineJoin: 'miter',
    shadowBlur: 0,
    shadowColor: 'transparent',
    setTransform() {},
    resetTransform() {},
    getImageData(x, y, w, h) {
      return { width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) };
    },
    putImageData() {},
    createImageData(w, h) {
      return { width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) };
    },
    arc(x, y, r, s, e) { calls.push({ op: 'arc', x, y, r, s, e, fillStyle, strokeStyle }); },
    ellipse(x, y, rx, ry) { calls.push({ op: 'ellipse', x, y, rx, ry, fillStyle, strokeStyle }); },
    fill() { calls.push({ op: 'fill', fillStyle, globalAlpha }); },
    stroke() { calls.push({ op: 'stroke', strokeStyle, globalAlpha }); },
    save() {},
    restore() {},
    translate() {},
    scale() {},
    rotate() {},
    clearRect() {},
    setLineDash() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
  };
  const canvas = {
    id: 'battle-canvas',
    width: 320,
    height: 180,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 180 }),
  };
  ctx.canvas = canvas;
  return { canvas, ctx, calls };
}

function createFakeElement(tagName = 'div', id = '') {
  const attrs = {};
  const styleMap = {};
  const children = [];
  const classes = new Set();
  const el = {
    tagName: tagName.toUpperCase(),
    id,
    innerHTML: '',
    textContent: '',
    hidden: false,
    title: '',
    dataset: {},
    children,
    get childElementCount() { return children.length; },
    get firstElementChild() { return children[0] ?? null; },
    classList: {
      add(...names) { names.forEach(n => classes.add(n)); },
      remove(...names) { names.forEach(n => classes.delete(n)); },
      contains(name) { return classes.has(name); },
    },
    style: {
      setProperty(k, v) { styleMap[k] = String(v); },
      getPropertyValue(k) { return styleMap[k] ?? ''; },
      _map: styleMap,
    },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k]; },
    append(...nodes) {
      for (const node of nodes) {
        if (typeof node === 'object' && node) {
          node.parentNode = el;
          children.push(node);
        }
      }
    },
    appendChild(node) {
      node.parentNode = el;
      children.push(node);
      return node;
    },
    remove() {
      if (!el.parentNode) return;
      const idx = el.parentNode.children.indexOf(el);
      if (idx >= 0) el.parentNode.children.splice(idx, 1);
      el.parentNode = null;
    },
    querySelector() { return null; },
    addEventListener() {},
  };
  return el;
}

function withFakeGlobals(elementsById, fn) {
  const old = {
    Image: globalThis.Image,
    document: globalThis.document,
    requestAnimationFrame: globalThis.requestAnimationFrame,
  };
  const { canvas, ctx, calls } = createRecordingCanvas();
  globalThis.Image = class { complete = false; naturalWidth = 0; set src(_) {} };
  globalThis.requestAnimationFrame = () => 1;
  globalThis.document = {
    getElementById: id => elementsById[id] ?? null,
    createElement: tag => (tag === 'canvas' ? canvas : createFakeElement(tag)),
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  try {
    return fn({ ctx, canvas, calls });
  } finally {
    Object.assign(globalThis, old);
  }
}

function makeBattleState(enemyKinds, room = 0) {
  const state = createRun('vfx-audit-test', false);
  state.room = room;
  state.phase = 'battle';
  state.player.mana = 30;
  state.player.maxMana = 30;
  state.player.words = Object.keys(WORDS);
  state.player.hand = [];
  state.enemies = enemyKinds.map((kind, i) => createEnemy(kind, i, room));
  prepareEnemies(state);
  return state;
}

function castTurn(state, words, targetId = 'enemy-0') {
  const prepared = { ...state, player: { ...state.player, hand: [...words] } };
  const result = simulateTurn(prepared, words, targetId);
  assert.equal(result.ok, true, result.error);
  return result;
}

describe('VFX audit Batch 1-3 regression fixes', () => {
  it('uses melee contact movement and keeps ranged attackers in place with their own effects', () => {
    assert.deepEqual(Object.keys(ENEMY_ATTACK_ART).sort(), Object.keys(ENEMIES).sort());
    const melee = ENEMY_ATTACK_ART.charger;
    assert.deepEqual(enemyAttackMotion(melee, 200, 62, ENEMY_ATTACK_CONTACT, false), { x: -120, y: 0 });
    assert.deepEqual(enemyAttackMotion(melee, 200, 62, 1, false), { x: 0, y: 0 });
    assert.deepEqual(enemyAttackMotion(melee, 200, 62, ENEMY_ATTACK_CONTACT, true), { x: 0, y: 0 });
    assert.deepEqual(enemyAttackMotion(ENEMY_ATTACK_ART.thread_archer, 200, 62, ENEMY_ATTACK_CONTACT, false), { x: 0, y: 0 });

    withFakeGlobals({}, ({ canvas, calls }) => {
      const bf = new Battlefield(canvas, { reducedMotion: false });
      for (const kind of ['striker', 'thread_archer', 'frost_lich']) {
        const state = makeBattleState([kind]);
        state.turn = 2;
        const result = simulateTurn(state, 'guard', 'enemy-0');
        bf.set(state, 'enemy-0');
        bf.animate(result.events);
        const index = bf.events.findIndex(e => e.type === 'attack');
        assert.ok(index >= 0, kind);
        const start = bf.eventStart(index);
        const duration = bf.eventEnds[index] - start;
        let bodyX;
        bf.sprite = (id, x) => { if (id === kind) bodyX = x; };
        calls.length = 0;
        bf.draw(bf.started + start + duration * .45);
        const atTravel = bodyX;
        const bowPixels = calls.some(call => call.fillStyle === '#aee4a5');
        const materialVfx = calls.some(call => call.op === 'rect' && call.w === 320 && call.h === 155);
        bf.draw(bf.started + start + duration * .65);
        if (kind === 'striker') {
          assert.ok(atTravel > bodyX && bodyX < 90);
        } else {
          assert.equal(bodyX, atTravel);
          assert.equal(kind === 'thread_archer' ? bowPixels : materialVfx, true);
        }
      }
    });
  });

  it('uses distinct small-summon counter silhouettes while keeping ward contact separate', () => {
    const impact = { sourceX: 150, sourceY: 127, targetX: 168, targetY: 127, progress: 0.4, kind: 'counter', delivery: 'melee' };
    const raster = (gesture, options = {}) => {
      const { ctx, calls } = createRecordingCanvas();
      assert.equal(drawSummonCombatV2(ctx, { ...impact, gesture, ...options }), true);
      return calls.filter(call => call.op === 'fillRect').map(({ x, y, w, h, fillStyle }) => [x, y, w, h, fillStyle]);
    };
    const silhouettes = ['dog', 'peck', 'swipe', 'shell', 'slime', 'bat'].map(gesture => JSON.stringify(raster(gesture)));
    assert.equal(new Set(silhouettes).size, silhouettes.length);
    assert.ok(silhouettes.every(pixels => JSON.parse(pixels).length > 0));
    assert.notDeepEqual(raster('dog', { element: 'fire' }), raster('dog'));
    assert.deepEqual(raster('dog', { blocked: true }), raster('swipe', { blocked: true }));
    assert.deepEqual(raster('dog', { damaging: false }), []);
    assert.ok(raster('dog', { reducedMotion: true }).length > 0);
  });

  it('draws the second dog strike and hydra splash with the summon impact renderer', () => {
    for (const [creature, element, target] of [['dog', 'fire', 'enemy-0'], ['hydra', 'water', 'enemy-1']]) {
      const state = makeBattleState(['striker', 'striker']);
      for (const enemy of state.enemies) enemy.hp = enemy.maxHp = 300;
      state.player.cardUpgrades.dog = 10;
      state.player.cardSecondaryUpgrades.dog = ['dog_pack_alpha'];
      const summoned = castTurn(state, ['summon', creature, element]).state;
      summoned.player.mana = 30;
      const result = castTurn(summoned, ['shot', element]);

      withFakeGlobals({}, ({ canvas, calls }) => {
        const bf = new Battlefield(canvas, { reducedMotion: false }, { summonCombatV2: true, summonAttackV2: true });
        bf.set(summoned, 'enemy-0');
        bf.animate(result.events);
        const hit = bf.events.findIndex(event => event.type === 'damage' && event.target === target && event.summonImpact?.kind === 'strike');
        assert.ok(hit >= 0, creature);
        assert.equal(bf.events[hit].element, element);
        bf.drawElementalImpactFlash = () => assert.fail('standalone summon damage used the legacy flash');
        bf.drawHitBurstVfx = () => assert.fail('standalone summon damage used the legacy burst');
        calls.length = 0;
        const start = bf.eventStart(hit);
        bf.draw(bf.started + start + (bf.eventEnds[hit] - start) * 0.4);
        assert.ok(calls.some(call => call.op === 'rect' && call.w === 320 && call.h === 155));
      });
    }
  });

  it('emits summon_strike, summon_counter, and summon_break before matching damage with grouped snapshots and non-zero contact delays', () => {
    // 1. summon_strike precedes damage
    const preStrike = makeBattleState(['striker']);
    preStrike.enemies[0].hp = 80;
    const summonedDog = castTurn(preStrike, ['summon', 'dog', 'fire'], 'enemy-0').state;
    summonedDog.player.mana = 30;
    const strikeRes = castTurn(summonedDog, ['shot', 'fire'], 'enemy-0');
    const strikeIdx = strikeRes.events.findIndex(e => e.type === 'summon_strike');
    const strikeDmgIdx = strikeRes.events.findIndex((e, i) => i > strikeIdx && e.type === 'damage' && e.target === 'enemy-0');
    assert.ok(strikeIdx >= 0, 'expected summon_strike event');
    assert.ok(strikeDmgIdx > strikeIdx, 'summon_strike must precede matching damage');

    // 2. summon_counter precedes damage
    const counterState = makeBattleState(['striker']);
    counterState.enemies[0].hp = 80;
    counterState.enemies[0].nextAction = { type: 'attack', amount: 4 };
    const counterRes = castTurn(counterState, ['summon', 'boar', 'fire'], 'enemy-0');
    const counterIdx = counterRes.events.findIndex(e => e.type === 'summon_counter');
    const counterDmgIdx = counterRes.events.findIndex((e, i) => i > counterIdx && e.type === 'damage' && e.target === 'enemy-0');
    assert.ok(counterIdx >= 0, 'expected summon_counter event');
    assert.ok(counterDmgIdx > counterIdx, 'summon_counter must precede matching damage');

    // 3. summon_break precedes break damage
    const breakPre = makeBattleState(['striker']);
    breakPre.enemies[0].hp = 80;
    const summonedForBreak = castTurn(breakPre, ['summon', 'dog', 'fire'], 'enemy-0').state;
    const breakTurn1 = makeBattleState(['striker']);
    breakTurn1.enemies[0].hp = 80;
    breakTurn1.player.summon = { ...summonedForBreak.player.summon, hp: 1 };
    const breakRes = castTurn(breakTurn1, ['empower', 'fire'], 'enemy-0');
    const breakIdx = breakRes.events.findIndex(e => e.type === 'summon_break');
    const breakDmgIdx = breakRes.events.findIndex((e, i) => i > breakIdx && e.type === 'damage' && e.target === 'enemy-0');
    assert.ok(breakIdx >= 0, 'expected summon_break event');
    assert.ok(breakDmgIdx > breakIdx, 'summon_break must precede fire break damage');

    // 4. Battlefield.animate groups summon_strike/summon_counter with damage & sets non-zero contactDelay (including death)
    withFakeGlobals({}, ({ canvas }) => {
      const bf = new Battlefield(canvas, { reducedMotion: false, combatSpeed: 1 });
      bf.state = summonedDog;
      const evs = [
        { type: 'summon_strike', source: 'summon', creature: 'dog', element: 'fire', target: 'enemy-0', amount: 6 },
        { type: 'damage', target: 'enemy-0', amount: 6, actual: 6, element: 'fire' },
        { type: 'summon_counter', source: 'summon', element: 'fire', target: 'enemy-0', amount: 5 },
        { type: 'damage', target: 'enemy-0', amount: 5, actual: 5, element: 'fire' },
        { type: 'damage', target: 'enemy-0', amount: 15, actual: 15, element: 'death', spellVfx: 'death' },
        { type: 'damage', target: 'enemy-0', amount: 25, actual: 25, element: 'death', spellVfx: 'deathDevastation' },
      ];
      bf.animate(evs);
      assert.equal(bf.events.length, 4, 'summon_strike and summon_counter must group their trailing damage');
      assert.equal(bf.events[0].damage?.amount, 6);
      assert.equal(bf.events[1].damage?.amount, 5);
      assert.equal(bf.snapshots.length, bf.events.length + 1);
      assert.ok(bf.eventContactDelay(0) > 0, 'summon_strike contactDelay must be > 0');
      assert.ok(bf.eventContactDelay(1) > 0, 'summon_counter contactDelay must be > 0');
      assert.ok(bf.eventContactDelay(2) > 0, 'death contactDelay must be > 0');
      assert.ok(bf.eventContactDelay(3) > 0, 'deathDevastation contactDelay must be > 0');
    });
  });

  it('keeps F100 4-enemy and 5-enemy slots strictly unique and aligns rear-minion DOM --enemy-x with canvas positions', () => {
    withFakeGlobals({ 'enemy-list': createFakeElement('div', 'enemy-list') }, ({ canvas }) => {
      const bf = new Battlefield(canvas, { reducedMotion: false }, null, { v2: true });
      // Standard 4-enemy F100 (slots 0, 1, 3, 4)
      const f100Run = createRun('f100-layout');
      f100Run.room = FLOOR100_BOSS_ROOM;
      bf.state = enterRoom(f100Run);
      assert.deepEqual(bf.positions(), [228, 172, 220, 268]);

      // Swap slots (chaos_weaver) preserves 4 unique X coordinates
      const swapped = bf.state.enemies.map((e, i) => ({ ...e, slot: [1, 4, 0, 3][i] }));
      bf.state = { ...bf.state, enemies: swapped };
      const swappedPos = bf.positions();
      assert.equal(new Set(swappedPos).size, 4);

      // 5-enemy F100 (slots 0..4) has 5 strictly distinct X coordinates
      const fiveEnemies = [
        createEnemy('eternity_overlord', 0, FLOOR100_BOSS_ROOM),
        createEnemy('council_zenith_templar', 1, FLOOR100_BOSS_ROOM),
        createEnemy('astral_vanguard', 2, FLOOR100_BOSS_ROOM),
        createEnemy('aeon_oracle', 3, FLOOR100_BOSS_ROOM),
        createEnemy('chaos_weaver', 4, FLOOR100_BOSS_ROOM),
      ];
      fiveEnemies.forEach((e, idx) => { e.slot = idx; });
      bf.state = { ...bf.state, enemies: fiveEnemies };
      const fivePos = bf.positions();
      assert.equal(fivePos.length, 5);
      assert.equal(new Set(fivePos).size, 5);

      // Rear-minion DOM --enemy-x aligns with battlefield.positions() (no [144, 214, 282] override)
      const f30Run = createRun('f30-align', false);
      f30Run.room = FLOOR30_BOSS_ROOM;
      const f30State = enterRoom(f30Run);
      bf.state = f30State;
      const expectedPositions = bf.positions();
      const list = globalThis.document.getElementById('enemy-list');
      renderEnemies({ state: f30State, battlefield: bf, targetId: 'enemy-0', busy: false }, null);
      const renderedXs = [...list.innerHTML.matchAll(/--enemy-x:([\d.]+)%/g)].map(m => Number(m[1]));
      assert.deepEqual(renderedXs, expectedPositions.map(x => x / 3.2));
    });
  });

  it('shows block in #shield-status, preserves elementBuffs, centers player-target blastX at 51/3.2, and fixes enemyImpactCoords division', () => {
    const shieldStatus = createFakeElement('div', 'shield-status');
    const animStatus = createFakeElement('div', 'animation-status-text');
    const overlay = createFakeElement('div', 'canvas-impact-layer');
    const combatNumbers = createFakeElement('div', 'combat-numbers');
    const spellSlots = createFakeElement('div', 'spell-slots');

    withFakeGlobals({
      'shield-status': shieldStatus,
      'animation-status-text': animStatus,
      'canvas-impact-layer': overlay,
      'combat-numbers': combatNumbers,
      'spell-slots': spellSlots,
    }, ({ canvas }) => {
      // 1. shieldProtection + renderShieldStatus displays block and elementBuffs
      const prot = shieldProtection(makeShield([]), 9);
      assert.equal(prot.amount, 9);
      assert.equal(prot.block, 9);
      renderShieldStatus(prot, { fire: { pct: 35, expires: 3, pierceBonus: 0 } }, 1);
      assert.equal(shieldStatus.hidden, false);
      assert.match(shieldStatus.textContent, /เกราะ 9/);
      assert.match(shieldStatus.textContent, /35%/);

      // 2. createBattleFxController preserves elementBuffs across shield step & centers player blastX at 51/3.2
      const state = makeBattleState(['striker', 'striker']);
      const bf = new Battlefield(canvas, { reducedMotion: false });
      bf.state = state;
      const ctrl = createBattleFxController({
        getState: () => state,
        getTargetId: () => 'enemy-0',
        getSettings: () => ({ reducedMotion: false, combatSpeed: 1 }),
        getBattlefield: () => bf,
        getAudio: () => ({ combat() {}, play() {} }),
      });

      const buffAndShieldEvents = [
        { type: 'buff', source: 'empower', families: ['fire'], pct: 30, turns: 2, pierce: 1 },
        { type: 'shield', element: 'ice', amount: 10, protection: shieldProtection(makeShield([{ effect: 'ice', hp: 10, baseHp: 10, turns: 2 }]), 4) },
      ];
      ctrl.beginTurnAnimation(state, { events: buffAndShieldEvents });
      ctrl.handleCombatStep(buffAndShieldEvents[0], 0);
      ctrl.handleCombatStep(buffAndShieldEvents[1], 1);
      assert.match(shieldStatus.textContent, /30%/, 'shield step must preserve active elementBuffs');
      assert.match(shieldStatus.textContent, /เกราะ 4/, 'shield step must display block');

      // 3. event.target === 'player' detonate/reactive blast centers on player (51 / 3.2 = 15.9375%)
      const detonateEv = {
        type: 'blast',
        target: 'player',
        element: 'fire',
        spellVfx: 'detonate',
        targets: ['enemy-0', 'enemy-1'],
        protection: shieldProtection(makeShield([]), 0),
      };
      bf.animate([detonateEv]);
      assert.ok(bf.eventContactDelay(0) > 0, 'detonate must have non-zero contactDelay');
      ctrl.handleCombatStep(detonateEv, 0);
      assert.match(overlay.innerHTML, /--impact-x:15\.9375%/);

      // 4. showCombatNumber uses single / 3.2 division (even without snapshots) and honors snapshot push positions
      bf.snapshots = [{ positions: [260, 268] }];
      const dmgEv = { type: 'damage', target: 'enemy-0', amount: 12, actual: 12, element: 'fire' };
      ctrl.handleCombatStep(dmgEv, 0);
      const snapNum = combatNumbers.children[combatNumbers.children.length - 1];
      assert.equal(snapNum.style.getPropertyValue('--number-x'), `calc(${260 / 3.2}% + 0ch)`);
      assert.equal(snapNum.style.getPropertyValue('--number-y'), `calc(${42 / 1.8}% - 0px)`);
      assert.deepEqual(snapNum.children.map(child => child.textContent), ['−12']);

      bf.snapshots = [];
      combatNumbers.children.length = 0;
      const expectedEnemyX = bf.enemyX(state.enemies[0]);
      ctrl.handleCombatStep(dmgEv, 0);
      const fallbackNum = combatNumbers.children[combatNumbers.children.length - 1];
      assert.equal(fallbackNum.style.getPropertyValue('--number-x'), `calc(${expectedEnemyX / 3.2}% + 0ch)`);
      ctrl.handleCombatStep({ type: 'summon_strike', amount: 12, damage: dmgEv }, 0);
      assert.equal(combatNumbers.children.length, 2);
      assert.deepEqual(combatNumbers.children[1].children.map(child => child.textContent), ['−12']);
      assert.doesNotMatch(animStatus.textContent, /หมัดประสาน/);

      ctrl.handleCombatStep({ type: 'summon_hit', target: 'summon', damage: 4 }, 0);
      const summonNumber = combatNumbers.children.at(-1);
      assert.equal(summonNumber.dataset.actor, 'summon');
      assert.deepEqual(summonNumber.children.map(child => child.textContent), ['−4']);
    });
  });

  it('covers approved blast combos, reactive detonate/detonateAkki, empty blast suppression, brace/veil/grand shield bounds, and reducedMotion static fallbacks', () => {
    // 1. approved-spell-vfx blast coverage across combo forms (except blastShot)
    for (const phrase of ['blast fire', 'blast fire pair', 'grand blast fire', 'blast fire ice', 'blast fire large', 'blast fire devastation', 'blast fire barrage']) {
      const parsed = parseSpell(phrase.split(' '));
      assert.ok(parsed.ok, `failed to parse ${phrase}`);
      const tagged = withApprovedSpellVfx([{ type: 'blast', targets: ['enemy-0'], element: 'fire' }], parsed, false);
      assert.equal(tagged[0].spellVfx, 'blast', `${phrase} should tag spellVfx='blast'`);
    }
    const blastShotParsed = parseSpell(['blast', 'shot', 'fire']);
    const blastShotTagged = withApprovedSpellVfx([{ type: 'blast', targets: ['enemy-0'], element: 'fire' }], blastShotParsed, false);
    assert.notEqual(blastShotTagged[0].spellVfx, 'blast');

    // 2. reactive shield-break detonate / detonateAkki even when !parsed?.ok
    const reactiveFire = withApprovedSpellVfx([{ type: 'blast', target: 'player', element: 'fire', targets: ['enemy-0'] }], null, false);
    const reactiveAkki = withApprovedSpellVfx([{ type: 'blast', target: 'player', element: 'akki', targets: ['enemy-0'] }], null, false);
    assert.equal(reactiveFire[0].spellVfx, 'detonate');
    assert.equal(reactiveAkki[0].spellVfx, 'detonateAkki');
    assert.equal(usesBlastImpact(reactiveFire[0], false), false);
    assert.equal(usesBlastImpact(reactiveAkki[0], false), false);
    assert.ok(approvedSpellVfxContact(reactiveFire[0], 0.5) > 0);

    // 3. No empty solo/wardless { type: 'blast', targets: [] } emitted
    const soloState = makeBattleState(['striker']);
    soloState.enemies[0].hp = 50;
    const grandShotSolo = castTurn(soloState, ['grand', 'shot', 'fire'], 'enemy-0');
    assert.equal(grandShotSolo.events.some(e => e.type === 'blast' && e.targets.length === 0 && !(e.wardedTargets?.length)), false);

    const wardedState = makeBattleState(['striker', 'striker']);
    wardedState.enemies.forEach(e => { e.ward = 2; e.hp = 50; });
    const wardedDevastation = castTurn(wardedState, ['shot', 'fire', 'devastation'], 'enemy-0');
    assert.equal(wardedDevastation.events.some(e => e.type === 'blast' && e.targets.length === 0 && !(e.wardedTargets?.length)), false);

    // 4. brace fortress shield preserved + grand dome clamped + scaled veil + mixed veil/element layers
    withFakeGlobals({}, ({ ctx }) => {
      const braceProt = shieldProtection(makeShield([{ effect: 'brace', hp: 10, baseHp: 10, turns: 2 }]));
      assert.equal(drawBattleShield(ctx, 51, 146, { ...braceProt, shieldKind: 'brace' }, { cast: true, progress: 0.5, reducedMotion: false, now: 100 }), false);

      const { canvas, calls } = createRecordingCanvas();
      const grandProt = shieldProtection(makeShield([{ effect: 'fire', hp: 20, baseHp: 20, turns: 2, grand: true }]));
      assert.equal(drawBattleShield(canvas.getContext('2d'), 51, 146, grandProt, { cast: false, progress: 1, reducedMotion: false, now: 100 }), true);
      const ellipses = calls.filter(c => c.op === 'ellipse');
      for (const el of ellipses) {
        assert.ok(el.x - el.rx >= 0 && el.x + el.rx <= 320, `dome x bounds [${el.x - el.rx}, ${el.x + el.rx}] exceeded`);
        assert.ok(el.y - el.ry >= 0 && el.y + el.ry <= 180, `dome y bounds [${el.y - el.ry}, ${el.y + el.ry}] exceeded`);
      }

      calls.length = 0;
      const veilLargeProt = shieldProtection(makeShield([{ effect: 'veil', hp: 15, baseHp: 15, turns: 2, large: true }]));
      assert.equal(drawBattleShield(canvas.getContext('2d'), 51, 146, veilLargeProt, { cast: false, progress: 1, reducedMotion: false, now: 100 }), true);
      const largeVeilEllipses = calls.filter(c => c.op === 'ellipse');
      assert.ok(largeVeilEllipses.some(e => e.rx > 20 || e.ry > 40), 'large veil should scale beyond base 19x38');

      // Mixed veil + fire layers draw both shell and veil ward without hiding outer layer
      calls.length = 0;
      const mixedProt = shieldProtection(makeShield([
        { effect: 'veil', hp: 10, baseHp: 10, turns: 2 },
        { effect: 'fire', hp: 10, baseHp: 10, turns: 2 },
      ]));
      assert.equal(drawBattleShield(canvas.getContext('2d'), 51, 146, mixedProt, { cast: false, progress: 1, reducedMotion: false, now: 100 }), true);
      assert.ok(calls.some(c => c.op === 'ellipse'), 'mixed veil + fire must render veil ward');
      assert.ok(calls.some(c => c.op === 'fillRect'), 'mixed veil + fire must render elemental shell');
    });

    // 5. reducedMotion: true non-zero static fallbacks without NaN
    withFakeGlobals({}, () => {
      const { canvas, calls } = createRecordingCanvas();
      const bf = new Battlefield(canvas, { reducedMotion: true });
      bf.state = makeBattleState(['striker']);

      bf.drawShotVfx(76, 120, 210, 140, 120, 0.5, 0.5, { element: 'fire', elements: ['fire'] }, '#fff', 500, 120);
      assert.ok(calls.length > 0, 'drawShotVfx reducedMotion must draw');
      calls.length = 0;

      bf.drawChakramVfx(76, 120, 210, 140, 120, 0.5, 0.5, { element: 'lightning', elements: ['lightning'] }, '#fff', 500, 120);
      assert.ok(calls.length > 0, 'drawChakramVfx reducedMotion must draw');
      calls.length = 0;

      bf.drawSpearVfx(76, 120, 210, 140, 120, 0.5, 0.5, { element: 'ice', elements: ['ice'] }, '#fff', 500, 0.65, null);
      assert.ok(calls.length > 0, 'drawSpearVfx reducedMotion must draw');
      calls.length = 0;

      bf.drawFireBurst(210, 0.5, ['enemy-0'], [210], 1, 'fire');
      assert.ok(calls.length > 0, 'drawFireBurst reducedMotion must draw');
      calls.length = 0;

      bf.drawExplosionVfx(210, 126, 0.5, ['enemy-0'], [210], 'fire', 1, null, false);
      assert.ok(calls.length > 0, 'drawExplosionVfx reducedMotion must draw');
      calls.length = 0;

      bf.drawHealVfx(51, 146, 0.5, 500, { type: 'heal', resource: 'blood', healKind: 'fill', source: 'player' });
      assert.ok(calls.some(c => c.fillStyle === '#ed2954' || c.fillStyle === '#c81143'), 'fill blood reducedMotion must keep crimson tint');
      calls.length = 0;

      bf.animate([{ type: 'mana-refund', restored: 4 }]);
      bf.draw(bf.eventStart(0) + 100);
      assert.ok(calls.some(c => c.op === 'fillText' && c.text.includes('+4 MP')), 'reducedMotion mana-refund must render static +MP popup');

      for (const c of calls) {
        if ('x' in c) assert.ok(!Number.isNaN(c.x), 'x must not be NaN');
        if ('y' in c) assert.ok(!Number.isNaN(c.y), 'y must not be NaN');
      }
    });
  });

  it('sets summary.roomRecovery on F1-F4 boss and revisit victories and wires room-clear emission in app.js', () => {
    // 1. F1 boss room (room 2) sets summary.roomRecovery on victory
    const f1BossState = makeBattleState(['striker'], 2);
    f1BossState.player.hp = 10;
    f1BossState.enemies[0].hp = 1;
    const f1Res = castTurn(f1BossState, ['shot', 'fire'], 'enemy-0');
    assert.ok(f1Res.summary.roomRecovery > 0, 'F1 boss clear must set summary.roomRecovery');

    // 2. Revisit victory sets summary.roomRecovery
    const baseRun = createRun('revisit-room-clear', false);
    baseRun.sanctuaryUnlocked = true;
    baseRun.clearedRooms = [0];
    const revisited = revisitRoom(baseRun, 0);
    revisited.player.hp = 10;
    revisited.enemies = [createEnemy('striker', 0, 0)];
    revisited.enemies[0].hp = 1;
    revisited.player.mana = 20;
    const revisitRes = castTurn(revisited, ['shot', 'fire'], 'enemy-0');
    assert.ok(revisitRes.summary.roomRecovery > 0, 'revisit victory must set summary.roomRecovery');

    // 3. app.js playTurn checks result.summary?.roomRecovery for room-clear emission
    const appSrc = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
    assert.match(appSrc, /Boolean\(result\.summary\?\.roomRecovery\)\s*&&\s*!result\.summary\?\.fellToFloor\s*&&\s*!result\.summary\?\.fellToFloor4/);
    assert.match(appSrc, /type:\s*'room-clear'/);
  });

  it('handles wet status burst/label, non-elemental ELEMENT_IMPACT entries, array event.element normalization, and single-drawn legendary sigils', () => {
    const statusText = createFakeElement('div', 'animation-status-text');
    const combatNumbers = createFakeElement('div', 'combat-numbers');
    const enemyList = createFakeElement('div', 'enemy-list');

    withFakeGlobals({
      'animation-status-text': statusText,
      'combat-numbers': combatNumbers,
      'enemy-list': enemyList,
    }, () => {
      const { canvas, calls } = createRecordingCanvas();
      const bf = new Battlefield(canvas, { reducedMotion: false });
      const state = makeBattleState(['striker']);
      bf.state = state;

      // 1. 'wet' status burst & popup label in render.js (not ice)
      const statusCalls = [];
      const origBurst = bf.drawStatusBurstVfx.bind(bf);
      bf.drawStatusBurstVfx = (x, y, statusOrIce, frac) => {
        statusCalls.push(statusOrIce);
        return origBurst(x, y, statusOrIce, frac);
      };
      bf.animate([{ type: 'status', target: 'enemy-0', status: 'wet' }]);
      bf.draw(bf.eventStart(0) + 120);
      assert.deepEqual(statusCalls, ['wet']);
      assert.ok(calls.some(c => c.op === 'fillText' && c.text.includes('เปียกชุ่ม')));

      // 2. 'wet' label in battle-fx.js
      const ctrl = createBattleFxController({
        getState: () => state,
        getTargetId: () => 'enemy-0',
        getSettings: () => ({ reducedMotion: false, combatSpeed: 1 }),
        getBattlefield: () => bf,
        getAudio: () => ({ combat() {}, play() {} }),
      });
      ctrl.beginTurnAnimation(state, { events: [{ type: 'status', target: 'enemy-0', status: 'wet' }] });
      ctrl.handleCombatStep({ type: 'status', target: 'enemy-0', status: 'wet' }, 0);
      assert.match(statusText.textContent, /เปียก/);
      assert.doesNotMatch(statusText.textContent, /undefined/);

      // 3. ELEMENT_IMPACT entries for push/pull/shield/dispel/seal/physical do not fall back to fire (#ff6a2c)
      const firePrimary = '#ff6a2c';
      for (const nonElem of ['push', 'pull', 'shield', 'dispel', 'seal', 'physical']) {
        calls.length = 0;
        bf.drawHitBurstVfx(200, 120, '#ffffff', 0.4, nonElem, 500, 1);
        assert.ok(calls.length > 0, `expected draw calls for ${nonElem}`);
        assert.equal(calls.some(c => c.fillStyle === firePrimary), false, `${nonElem} must not fall back to fire primary ${firePrimary}`);
      }

      // 4. Array event.element normalization in battle-fx.js and render.js
      const dualDmg = { type: 'damage', target: 'enemy-0', amount: 14, actual: 14, element: ['ice', 'lightning'] };
      ctrl.handleCombatStep(dualDmg, 0);
      const lastNum = combatNumbers.children[combatNumbers.children.length - 1];
      assert.equal(lastNum.dataset.element, 'ice', 'array event.element must normalize cleanly without commas');

      // 5. No double drawLegendarySigil when !reducedMotion && event.spellVfx
      let sigilCount = 0;
      bf.drawLegendarySigil = () => { sigilCount++; };
      bf.animate([{ type: 'timestop', spellVfx: 'timestop' }]);
      bf.draw(bf.eventStart(0) + 100);
      assert.equal(sigilCount, 0, 'drawLegendarySigil must be skipped when !reducedMotion && event.spellVfx');

      const bfReduced = new Battlefield(canvas, { reducedMotion: true });
      bfReduced.state = state;
      let reducedSigilCount = 0;
      bfReduced.drawLegendarySigil = () => { reducedSigilCount++; };
      bfReduced.animate([{ type: 'timestop', spellVfx: 'timestop' }]);
      bfReduced.draw(bfReduced.eventStart(0));
      assert.equal(reducedSigilCount, 1, 'drawLegendarySigil must still draw in reducedMotion');
    });
  });

  it('draws blend dual-element piercing spear and wave/storm shapes cleanly', () => {
    withFakeGlobals({}, () => {
      const { canvas } = createRecordingCanvas();
      const ctx = canvas.getContext('2d');
      for (const ev of [
        { type: 'projectile', form: 'spear', element: 'fire', elements: ['fire', 'ice'], blocked: false, pierceHit: { target: 'enemy-1', blocked: false } },
        { type: 'projectile', form: 'wave', element: 'water', elements: ['water', 'wind'], blocked: false },
        { type: 'projectile', form: 'storm', element: 'lightning', elements: ['lightning', 'ice'], blocked: false },
      ]) {
        assert.doesNotThrow(() => drawBattleShape(ctx, ev, { x: 76, y: 120 }, { x: 200, y: 120, contactX: 200, ward: false, slot: 0 }, 0.5, ev.pierceHit ? { x: 250, y: 120, contactX: 250, ward: false, slot: 1 } : null));
      }
    });
  });
});
