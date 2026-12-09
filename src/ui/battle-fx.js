import { WORDS, elementFamily, ELEMENT_ICONS, ELEMENT_LABELS } from '../words.js';
import { shieldProtection } from '../shields.js';
import { ETERNITY_PHASE_HP, ETERNITY_FIRST_FORM_HP, eternityHealth, ENEMIES, RELIC_DRAFT_CATALOG, getMaxMana } from '../run.js';
import { damageLabel, fizzleLabel, getSummonBounds, wardLabel } from '../render.js';
import { $, queueFxClassRestart, upperCheckpoint, checkpointFloor } from './dom.js';
import { renderSummonCardHtml, positionSummonCard } from './battle-render.js';

export const CAMERA_SHAKE_CLASSES = [
  'camera-shake-damage',
  'camera-shake-boss-heavy',
  'camera-shake-boss-ultimate-fire',
  'camera-shake-boss-ultimate-storm',
  'camera-shake-tremor',
];

export const BATTLE_VIEW_SHAKE_CLASSES = [
  'battle-shake-damage',
  'battle-shake-boss-heavy',
  'battle-shake-boss-ultimate',
];

let lastPlayerHpWidth = null;
let lastPlayerMana = null;

export function resetPlayerHpFx() {
  lastPlayerHpWidth = null;
}

export function resetPlayerManaFx() {
  lastPlayerMana = null;
}

const ETERNITY_PHASE_NAMES = ['สภากาลอวกาศ', 'ผลึกสลับธาตุ', 'ร่างจุตินิรันดร์'];

export function renderEternityMeter(health) {
  const meter = $('eternity-meter');
  if (!meter) return;
  meter.hidden = !health;
  if (!health) return;
  const { phase, remaining } = health;
  const revealed = Boolean(health.revealed || phase === 3);
  meter.dataset.phase = phase;
  meter.dataset.revealed = revealed ? 'true' : 'false';
  const visibleCount = revealed ? 3 : 2;
  const totalHp = health.total ?? (revealed ? ETERNITY_PHASE_HP[2] : ETERNITY_FIRST_FORM_HP);
  let segments;
  if (revealed) {
    segments = ETERNITY_PHASE_HP.map((size, index) => {
      const left = index === 2 ? Math.max(0, Math.min(size, remaining)) : 0;
      const secretCls = index === 2 ? ' is-secret' : '';
      return `<span class="eternity-segment${secretCls}" style="--phase-weight:${size};--phase-left:${left / size * 100}%"${phase === index + 1 ? ' aria-current="step"' : ''}><i></i><small>${index + 1} ${ETERNITY_PHASE_NAMES[index]}</small></span>`;
    }).join('');
  } else {
    let preceding = 0;
    segments = ETERNITY_PHASE_HP.slice(0, 2).map((size, index) => {
      preceding += size;
      const left = Math.max(0, Math.min(size, remaining - (ETERNITY_FIRST_FORM_HP - preceding)));
      return `<span class="eternity-segment" style="--phase-weight:${size};--phase-left:${left / size * 100}%"${phase === index + 1 ? ' aria-current="step"' : ''}><i></i><small>${index + 1} ${ETERNITY_PHASE_NAMES[index]}</small></span>`;
    }).join('');
  }
  const phaseLabel = revealed
    ? `เฟส 3/3 · ${ETERNITY_PHASE_NAMES[2]} (คืนชีพลับ!)`
    : `เฟส ${phase}/${visibleCount} · ${ETERNITY_PHASE_NAMES[phase - 1]}`;
  meter.innerHTML = `<div class="eternity-meter-header"><strong>${phaseLabel}</strong><span>${remaining.toLocaleString('en-US')} / ${totalHp.toLocaleString('en-US')} HP</span></div><div class="eternity-segments">${segments}</div>`;
}

export function renderPlayerHp(hp, maxHp) {
  const pct = maxHp > 0 ? Math.max(0, Math.min(100, hp / maxHp * 100)) : 0;
  const pctStr = `${pct}%`;
  const valueEl = $('hp-value');
  const meterEl = $('hp-meter');
  const trailEl = $('hp-meter-trail');
  const resourceEl = meterEl?.closest('.hp-resource');
  const meterWrap = meterEl?.closest('.resource-meter');
  if (valueEl) valueEl.textContent = `${hp} / ${maxHp}`;
  if (meterWrap) meterWrap.classList.toggle('is-healing', lastPlayerHpWidth !== null && pct > lastPlayerHpWidth);
  if (trailEl) trailEl.style.width = pctStr;
  if (meterEl) meterEl.style.width = pctStr;
  if (lastPlayerHpWidth !== null && pct !== lastPlayerHpWidth) {
    const fxClass = pct < lastPlayerHpWidth ? 'hp-change-hit' : 'hp-change-heal';
    if (resourceEl) queueFxClassRestart(resourceEl, ['hp-change-hit', 'hp-change-heal'], fxClass);
    if (valueEl) queueFxClassRestart(valueEl, ['hp-value-hit', 'hp-value-heal'], pct < lastPlayerHpWidth ? 'hp-value-hit' : 'hp-value-heal');
  }
  lastPlayerHpWidth = pct;
}

export function renderPlayerMana(mana, maxMana, { pendingCost = 0, animate = true } = {}) {
  const safeMax = Math.max(1, Number(maxMana) || 1);
  const current = Math.max(0, Math.min(safeMax, Number(mana) || 0));
  const cost = Math.max(0, Number(pendingCost) || 0);
  const short = cost > current;
  const manaEl = $('mana-value');
  const pipsEl = $('mana-pips');
  const resourceEl = manaEl?.closest?.('.mana-resource');

  if (manaEl) {
    if (cost > 0) {
      manaEl.textContent = short
        ? `${current} / ${safeMax} (−${cost})`
        : `${current}→${current - cost} / ${safeMax}`;
    } else {
      manaEl.textContent = `${current} / ${safeMax}`;
    }
    manaEl.classList.toggle('is-short', short);
    manaEl.classList.toggle('has-preview', cost > 0 && !short);
    manaEl.title = short
      ? `มานาไม่พอ (ต้องการ ${cost} · ขาด ${cost - current})`
      : cost > 0
        ? `คาถาบนแท่นใช้ ${cost} มานา (จะเหลือ ${current - cost})`
        : `มานา ${current} / ${safeMax}`;
  }

  if (pipsEl) {
    const count = Math.min(safeMax, 16);
    const filled = Math.ceil(count * current / safeMax);
    const spendPips = cost > 0 ? Math.min(count, Math.ceil(count * cost / safeMax)) : 0;
    pipsEl.classList.toggle('has-shortage', short);
    pipsEl.innerHTML = Array.from({ length: count }, (_, i) => {
      const isFull = i < filled;
      const willSpend = isFull && spendPips > 0 && i >= Math.max(0, filled - spendPips);
      const isDeficit = !isFull && short && i < spendPips;
      return `<i class="mana-pip ${isFull ? 'full' : ''} ${willSpend ? 'will-spend' : ''} ${isDeficit ? 'insufficient' : ''}"></i>`;
    }).join('');
  }

  if (animate && lastPlayerMana !== null && current !== lastPlayerMana) {
    const spent = current < lastPlayerMana;
    if (resourceEl) {
      queueFxClassRestart(resourceEl, ['mana-change-spend', 'mana-change-gain'], spent ? 'mana-change-spend' : 'mana-change-gain');
    }
    if (manaEl) {
      queueFxClassRestart(manaEl, ['mana-value-spend', 'mana-value-gain'], spent ? 'mana-value-spend' : 'mana-value-gain');
    }
  }
  lastPlayerMana = current;
}

export function triggerEnemyCardFx(enemyId, fxClass) {
  const card = $(`target-${enemyId}`);
  if (!card) return;
  queueFxClassRestart(card, ['enemy-hit-shake', 'enemy-acting-lunge', 'enemy-targeted-pulse'], fxClass);
}

export function renderShieldStatus(protection, elementBuffs = null, turn = 1) {
  const el = $('shield-status');
  if (!el) return;
  const layers = protection?.details ?? [];
  const block = Math.max(0, Number(protection?.block) || 0);
  const parts = [];
  if (layers.length) {
    parts.push(`โล่ ${layers.length} ชั้น · ${layers.map(layer => {
      const elements = layer.elements ?? (layer.effect ? [layer.effect] : []);
      const name = elements.map(id => WORDS[id]?.label ?? (id === 'akki-blast' ? 'อัคคีระเบิด' : id)).join('+');
      return `${name ? name + ' ' : ''}${layer.hp}`;
    }).join(' / ')}`);
  }
  if (block > 0) {
    parts.push(`เกราะ ${block}`);
  }
  if (elementBuffs && typeof elementBuffs === 'object') {
    const activeBuffs = Object.entries(elementBuffs)
      .filter(([, buff]) => buff && buff.expires >= turn)
      .map(([fam, buff]) => {
        const iconChar = ELEMENT_ICONS[fam] ?? '✦';
        const label = ELEMENT_LABELS[fam] ?? fam;
        const left = Math.max(1, buff.expires - turn + 1);
        return `${iconChar}${label} +${buff.pct}%${buff.pierceBonus ? ` เจาะ+${buff.pierceBonus}` : ''} (${left} เทิร์น)`;
      });
    if (activeBuffs.length) {
      parts.push(`บัพธาตุ: ${activeBuffs.join(' · ')}`);
    }
  }
  el.hidden = !parts.length;
  el.textContent = parts.join(' | ');
}

export function pulsePlayerHud(kind = 'shield') {
  const bar = document.querySelector('.resource-bar');
  const shieldEl = $('shield-status');
  if (bar) {
    queueFxClassRestart(bar, ['hud-pulse-shield', 'hud-pulse-hit', 'hud-pulse-heal'], `hud-pulse-${kind}`);
  }
  if (shieldEl && (kind === 'shield' || kind === 'hit')) {
    queueFxClassRestart(shieldEl, ['shield-active-glow', 'shield-absorb-flash'], kind === 'shield' ? 'shield-active-glow' : 'shield-absorb-flash');
  }
}

const CAST_ELEM_CLASSES = ['cast-elem-fire', 'cast-elem-ice', 'cast-elem-lightning', 'cast-elem-earth', 'cast-elem-water', 'cast-elem-wind', 'cast-elem-shield', 'cast-elem-heal'];
const CAST_BURST_CLASSES = ['cast-burst-fire', 'cast-burst-ice', 'cast-burst-lightning'];
const CANVAS_IMPACT_CLASSES = [
  'canvas-impact-fire', 'canvas-impact-ice', 'canvas-impact-lightning',
  'canvas-impact-earth', 'canvas-impact-water', 'canvas-impact-wind',
  'canvas-impact-blast', 'canvas-impact-ward', 'canvas-impact-shield',
  'canvas-impact-heal', 'canvas-impact-death', 'canvas-impact-meteor',
  'canvas-impact-blackhole', 'canvas-impact-veil', 'canvas-impact-brace',
  'canvas-impact-grand',
];
const DIRECT_OVERLAY_THEMES = new Set(['death', 'meteor', 'blackhole', 'veil', 'brace', 'grand', 'blast', 'ward', 'shield', 'heal']);

function resolveOverlayTheme(elem, fallback = 'fire') {
  if (!elem) return fallback;
  if (DIRECT_OVERLAY_THEMES.has(elem)) return elem;
  return elementFamily(elem);
}

export function pulseSpellSlotsElem(elem = 'fire') {
  const family = elementFamily(elem);
  const slots = $('spell-slots');
  if (!slots) return;
  const burstClass = family === 'fire' || family === 'ice' || family === 'lightning' ? ` cast-burst-${family}` : '';
  queueFxClassRestart(slots, [...CAST_ELEM_CLASSES, ...CAST_BURST_CLASSES], `cast-elem-${family}${burstClass}`);
}

export function createBattleFxController({ getState, getTargetId, getSettings, getAudio, getBattlefield }) {
  let animEnemyHp = {};
  let animEternityPhase = 1;
  let animPlayerHp = 0;
  let animPlayerMaxHp = 0;
  let animPlayerMana = 0;
  let animPlayerMaxMana = 12;
  let animSummon = null;
  let animTurn = 1;
  let animElementBuffs = null;
  let animProtection = null;

  function syncAnimatedSummonCard(fxClass = null) {
    const list = $('enemy-list');
    if (!list || typeof list.querySelector !== 'function') return;
    const existing = list.querySelector('.summon-card');
    if (!animSummon) {
      existing?.remove();
      return;
    }
    if (!existing) {
      const html = renderSummonCardHtml(animSummon, {
        dragonV2: Boolean(getBattlefield?.()?.summonVisuals?.dragonV2),
        phoenixV2: Boolean(getBattlefield?.()?.summonVisuals?.phoenixV2),
        hydraV2: Boolean(getBattlefield?.()?.summonVisuals?.hydraV2),
        behemothV2: Boolean(getBattlefield?.()?.summonVisuals?.behemothV2),
        krakenV2: Boolean(getBattlefield?.()?.summonVisuals?.krakenV2),
        gargoyleV2: Boolean(getBattlefield?.()?.summonVisuals?.gargoyleV2),
        skeletonV2: Boolean(getBattlefield?.()?.summonVisuals?.skeletonV2),
        eagleV2: Boolean(getBattlefield?.()?.summonVisuals?.eagleV2),
        birdV2: Boolean(getBattlefield?.()?.summonVisuals?.birdV2),
        batV2: Boolean(getBattlefield?.()?.summonVisuals?.batV2),
        hornetV2: Boolean(getBattlefield?.()?.summonVisuals?.hornetV2),
        wolfV2: Boolean(getBattlefield?.()?.summonVisuals?.wolfV2),
        sirenV2: Boolean(getBattlefield?.()?.summonVisuals?.sirenV2),
        golemV2: Boolean(getBattlefield?.()?.summonVisuals?.golemV2),
        sizeV2: Boolean(getBattlefield?.()?.summonVisuals?.sizeV2),
      });
      if (typeof list.insertAdjacentHTML === 'function') {
        list.insertAdjacentHTML('afterbegin', html);
      } else {
        list.innerHTML = html + (list.innerHTML ?? '');
      }
      positionSummonCard(list);
      const created = list.querySelector('.summon-card');
      if (created) {
        created.classList.toggle('dead', !(animSummon.hp > 0));
        if (fxClass) queueFxClassRestart(created, ['enemy-hit-shake', 'enemy-acting-lunge', 'enemy-targeted-pulse'], fxClass);
      }
      return;
    }
    const maxHp = Math.max(1, animSummon.maxHp ?? animSummon.hp);
    const pctStr = `${Math.max(0, Math.min(100, (animSummon.hp / maxHp) * 100))}%`;
    const hpText = existing.querySelector('.enemy-hp-text');
    const hpTrail = existing.querySelector('.enemy-hp-trail');
    const hpFill = existing.querySelector('.enemy-hp-fill');
    if (hpText) hpText.textContent = `${animSummon.hp}/${maxHp}`;
    if (hpTrail) hpTrail.style.width = pctStr;
    if (hpFill) hpFill.style.width = pctStr;
    existing.classList.toggle('dead', !(animSummon.hp > 0));
    const wardBadge = existing.querySelector('[data-summon-ward]');
    if (wardBadge) {
      if ((animSummon.ward ?? 0) > 0) wardBadge.textContent = `🔮 ม่าน ${animSummon.ward}`;
      else wardBadge.remove();
    }
    if (fxClass) queueFxClassRestart(existing, ['enemy-hit-shake', 'enemy-acting-lunge', 'enemy-targeted-pulse'], fxClass);
  }

  function changeAnimatedPlayerMana(amount, maxGain = 0) {
    animPlayerMaxMana = Math.max(1, animPlayerMaxMana + maxGain);
    animPlayerMana = Math.max(0, Math.min(animPlayerMaxMana, animPlayerMana + amount));
    renderPlayerMana(animPlayerMana, animPlayerMaxMana, { pendingCost: 0, animate: true });
  }

  function beginTurnAnimation(state, result = null) {
    const numbers = $('combat-numbers');
    if (numbers && typeof numbers.replaceChildren === 'function') numbers.replaceChildren();
    else if (numbers) numbers.innerHTML = '';
    animEternityPhase = state.eternityPhase ?? 1;
    animEnemyHp = Object.fromEntries(state.enemies.map(e => [e.id, e.hp]));
    animPlayerHp = state.player.hp;
    animPlayerMaxHp = state.player.maxHp;
    animPlayerMaxMana = getMaxMana(state.player);
    animPlayerMana = state.player.mana;
    const spentCost = Math.max(0, Number(result?.summary?.cost) || 0);
    if (spentCost > 0) {
      changeAnimatedPlayerMana(-spentCost);
    } else {
      renderPlayerMana(animPlayerMana, animPlayerMaxMana, { pendingCost: 0, animate: false });
    }
    const active = state.player?.summon || state.summon;
    animSummon = active && active.hp > 0 ? { ...active } : null;
    animTurn = state.turn ?? 1;
    animElementBuffs = state.player?.elementBuffs
      ? Object.fromEntries(Object.entries(state.player.elementBuffs).map(([k, v]) => [k, v ? { ...v } : v]))
      : {};
    animProtection = shieldProtection(state.player?.shield);
  }

  function changeAnimatedPlayerHp(amount, maxGain = 0) {
    animPlayerMaxHp += maxGain;
    animPlayerHp = Math.max(0, Math.min(animPlayerMaxHp, animPlayerHp + amount));
    renderPlayerHp(animPlayerHp, animPlayerMaxHp);
  }

  function spawnEnemyPop(enemyId, text, variant) {
    const card = $(`target-${enemyId}`);
    if (!card || getSettings().reducedMotion) return;
    const existing = card.querySelectorAll('.enemy-floating-pop').length;
    const pop = document.createElement('span');
    pop.className = `enemy-floating-pop pop-${variant}`;
    pop.setAttribute('aria-hidden', 'true');
    pop.textContent = text;
    if (existing > 0) {
      const xShift = ((existing % 3) - 1) * 16;
      const yShift = -(existing * 14);
      pop.style.setProperty('--pop-x', `${xShift}px`);
      pop.style.setProperty('--pop-y', `${yShift}px`);
    }
    card.appendChild(pop);
    const cleanup = () => pop.remove();
    pop.addEventListener('animationend', cleanup, { once: true });
    const speed = Math.max(1, Math.min(3, Number(getSettings()?.combatSpeed) || 1));
    setTimeout(cleanup, Math.round(950 / speed));
  }

  function changeAnimatedEnemyHp(id, amount) {
    const state = getState();
    const enemy = state?.enemies?.find(candidate => candidate.id === id);
    if (!enemy) return;
    const prevHp = animEnemyHp[id] ?? enemy.hp;
    const nextHp = Math.max(0, Math.min(enemy.maxHp, prevHp + amount));
    animEnemyHp[id] = nextHp;
    if (enemy.kind === 'eternity_overlord' || enemy.kind === 'eternity_reborn') {
      const health = eternityHealth(state, animEternityPhase, nextHp);
      if (health) renderEternityMeter(health);
    }
    const card = $(`target-${id}`);
    if (!card) return;
    const hpTextEl = card.querySelector('.enemy-hp-text');
    const hpWrap = card.querySelector('.enemy-hp');
    const hpFill = card.querySelector('.enemy-hp-fill') ?? card.querySelector('.enemy-hp i');
    const hpTrail = card.querySelector('.enemy-hp-trail');
    const pctStr = `${enemy.maxHp > 0 ? Math.max(0, Math.min(100, nextHp / enemy.maxHp * 100)) : 0}%`;
    if (hpTextEl) {
      hpTextEl.textContent = `${nextHp}/${enemy.maxHp}`;
      if (amount !== 0) {
        queueFxClassRestart(hpTextEl, ['hp-text-hit', 'hp-text-heal'], amount < 0 ? 'hp-text-hit' : 'hp-text-heal');
      }
    }
    if (hpWrap) hpWrap.classList.toggle('is-healing', amount > 0);
    if (hpTrail) hpTrail.style.width = pctStr;
    if (hpFill) hpFill.style.width = pctStr;
    card.classList.toggle('dead', nextHp === 0);
  }

  function triggerCameraScreenShake(intensity = 'damage', bossKind = null) {
    if (getSettings().reducedMotion) return;
    const wrap = $('battlefield-wrap') ?? document.querySelector('.battlefield-wrap');
    const battleView = $('battle-view');
    const isStorm = bossKind === 'tempest_archon' || bossKind === 'thunder_drake_emperor' || bossKind === 'abyssal_cthulhu';
    const wrapClass = intensity === 'boss-ultimate'
      ? (isStorm ? 'camera-shake-boss-ultimate-storm' : 'camera-shake-boss-ultimate-fire')
      : intensity === 'boss-heavy'
        ? 'camera-shake-boss-heavy'
        : intensity === 'tremor'
          ? 'camera-shake-tremor'
          : 'camera-shake-damage';
    if (wrap) queueFxClassRestart(wrap, CAMERA_SHAKE_CLASSES, wrapClass);
    if (battleView && intensity !== 'tremor') {
      const viewClass = intensity === 'boss-ultimate'
        ? 'battle-shake-boss-ultimate'
        : intensity === 'boss-heavy'
          ? 'battle-shake-boss-heavy'
          : 'battle-shake-damage';
      queueFxClassRestart(battleView, BATTLE_VIEW_SHAKE_CLASSES, viewClass);
    }
  }

  function pulseBossUltimateImpact(bossKind, mode = 'attack', sourceId = 'enemy-0', targetXOverride = null) {
    const layer = $('canvas-impact-layer');
    if (!layer || getSettings().reducedMotion) return;
    const state = getState();
    const battlefield = getBattlefield();
    const isStorm = bossKind === 'tempest_archon' || bossKind === 'thunder_drake_emperor' || bossKind === 'abyssal_cthulhu';
    const themeClass = isStorm ? 'elem-boss-ultimate-storm' : 'elem-boss-ultimate-fire';
    let impactX = targetXOverride ?? 16;
    let impactY = 66;
    if (mode === 'charge') {
      const enemy = state?.enemies?.find(candidate => candidate.id === sourceId);
      impactX = enemy ? battlefield.enemyX(enemy) / 3.2 : 70;
      impactY = 58;
    }
    const shards = Array.from({ length: 8 }, (_, idx) => `<i style="--ang:${idx * 45}deg"></i>`).join('');
    layer.innerHTML = `
      <span class="canvas-impact-vignette ${themeClass}"></span>
      <span class="canvas-impact-node ${themeClass}" style="--impact-x:${impactX}%;--impact-y:${impactY}%">
        <span class="impact-core-flare"></span>
        <span class="impact-shock-ring"></span>
        <span class="impact-shock-ring ring-secondary"></span>
        <span class="impact-shards">${shards}</span>
      </span>`;
  }

  function pulseBattleCanvasImpact() {
    const layer = $('canvas-impact-layer');
    const state = getState();
    const targetId = getTargetId();
    const enemy = state?.enemies?.find(candidate => candidate.id === targetId);
    if (!layer || !enemy || getSettings().reducedMotion) return;
    const x = getBattlefield().enemyX(enemy) / 3.2;
    const y = ENEMIES[enemy.kind]?.isBoss ? 58 : 66;
    layer.innerHTML = `<span class="canvas-impact-node elem-fire" style="--impact-x:${x}%;--impact-y:${y}%"><span class="impact-shock-ring"></span></span>`;
  }

  function pulseElementalOverlay(elem, impactX = 64, impactY = 64, { grand = false, large = false, boosted = false, withVignette = false } = {}) {
    if (getSettings().reducedMotion) return;
    const theme = resolveOverlayTheme(elem, 'fire');
    const canvas = $('battle-canvas');
    if (canvas) queueFxClassRestart(canvas, CANVAS_IMPACT_CLASSES, `canvas-impact-${theme}`);
    const layer = $('canvas-impact-layer');
    if (!layer) return;
    const isGrand = Boolean(grand);
    const isLarge = Boolean(!isGrand && large);
    const isBoosted = Boolean(!isGrand && !isLarge && boosted);
    const hasSecondaryRing = isGrand || isLarge || isBoosted;
    const shardCount = isGrand ? 8 : (isLarge || isBoosted) ? 6 : 4;
    const shards = Array.from({ length: shardCount }, (_, idx) => `<i style="--ang:${Math.round(idx * (360 / shardCount))}deg"></i>`).join('');
    const sizeClass = isGrand ? 'is-grand' : isLarge ? 'is-large' : isBoosted ? 'is-boosted' : 'is-compact';
    const hasCrest = theme === 'ice' || theme === 'fire' || theme === 'blast' || theme === 'meteor';
    layer.innerHTML = `
      ${withVignette ? `<span class="canvas-impact-vignette elem-${theme}"></span>` : ''}
      <span class="canvas-impact-node ${sizeClass} elem-${theme}" style="--impact-x:${impactX}%;--impact-y:${impactY}%">
        <span class="impact-core-flare"></span>
        <span class="impact-shock-ring"></span>
        ${hasSecondaryRing ? '<span class="impact-shock-ring ring-secondary"></span>' : ''}
        ${hasCrest ? '<span class="impact-prism-crest"></span>' : ''}
        <span class="impact-shards">${shards}</span>
      </span>`;
  }

  function enemyImpactCoords(enemyId, fallbackX = 64, index = null) {
    const enemies = getState()?.enemies;
    const enemyIndex = enemies?.findIndex(candidate => candidate.id === enemyId) ?? -1;
    if (enemyIndex < 0) return { x: fallbackX, y: 64 };
    const enemy = enemies[enemyIndex];
    const battlefield = getBattlefield();
    const snapX = index !== null && index !== undefined ? battlefield?.snapshots?.[index]?.positions?.[enemyIndex] : undefined;
    return {
      x: (snapX ?? battlefield.enemyX(enemy)) / 3.2,
      y: ENEMIES[enemy.kind]?.isBoss ? 58 : 66,
    };
  }

  function showCombatNumber(event, index) {
    const heals = event.type === 'heal' || event.type === 'room-clear';
    const summonHit = event.type === 'summon_hit';
    const incoming = summonHit || ['attack', 'mirror-reflect', 'ember-thorns', 'storm-static', 'nether-curse', 'cosmic-echo'].includes(event.type);
    if (!heals && !incoming && event.type !== 'damage') return;
    const amount = summonHit ? event.damage : event.recovered ?? event.actual ?? event.amount;
    if (!(amount > 0)) return;

    const actor = summonHit ? 'summon' : incoming || event.type === 'room-clear' ? 'player' : event.target;
    const state = getState();
    const enemyIndex = state.enemies.findIndex(enemy => enemy.id === actor);
    const battlefield = getBattlefield();
    const layer = $('combat-numbers');
    if (!layer || !layer.children) return;
    const related = [...layer.children].filter(number => number.dataset.actor === actor);
    const usedLanes = new Set(related.map(number => number.dataset.lane));
    const lane = ['0', '1', '2'].find(candidate => !usedLanes.has(candidate)) ?? related[0].dataset.lane;
    if (usedLanes.size === 3) related[0].remove();
    if (layer.childElementCount >= 12) layer.firstElementChild.remove();

    const number = document.createElement('span');
    number.className = 'combat-number';
    number.dataset.actor = actor;
    number.dataset.lane = lane;
    number.dataset.kind = heals ? 'heal' : incoming || actor === 'player' || actor === 'summon' ? 'incoming' : 'damage';
    const rawElem = Array.isArray(event.element) ? event.element[0] : (event.element ?? '');
    number.dataset.element = elementFamily(rawElem);
    const strong = Boolean(event.grand || event.large || event.heavy || event.weakness || event.killed || amount >= (heals ? 12 : 15));
    if (strong) number.classList.add('is-strong');
    if (event.weakness || event.killed) number.classList.add('is-gold');
    const digits = document.createElement('strong');
    digits.textContent = `${heals ? '+' : '−'}${amount}`;
    number.append(digits);
    if (heals) {
      const caption = document.createElement('small');
      caption.textContent = 'ฟื้น HP';
      number.append(caption);
    }

    const snap = battlefield.snapshots?.[index];
    const summon = actor === 'summon'
      ? getSummonBounds(snap?.summon ?? animSummon ?? state.player.summon, battlefield.summonVisuals)
      : null;
    const x = actor === 'player' ? 51 : summon?.x ?? enemyImpactCoords(actor, 64, index).x * 3.2;
    const enemy = state.enemies[enemyIndex];
    const boss = enemy && battlefield.getEnemyVisualMetrics?.(enemy, x);
    const stagger = (enemy?.slot ?? 0) % 2;
    const offset = [0, 22, -22][Number(lane)];
    const laneX = x < 100 ? [0, 1, 2] : x > 220 ? [0, -1, -2] : [0, 1, -1];
    const digitsWide = digits.textContent.length;
    number.style.setProperty('--number-x', heals
      ? `calc(${x / 3.2}% + ${offset}px)`
      : `calc(${x / 3.2}% + ${laneX[Number(lane)] * (digitsWide + 0.5)}ch)`);
    const above = Math.min(42 - stagger * 10, (boss?.top ?? summon?.top ?? 180) - 10);
    number.style.setProperty('--number-y', heals
      ? `${62 - stagger * 24 - Number(lane) * 15}%`
      : `calc(${above / 1.8}% - ${lane === '0' ? 0 : 9}px)`);
    number.style.setProperty('--number-half', `calc(${digitsWide / 2}ch + 4px)`);
    layer.appendChild(number);
    number.addEventListener('animationend', () => number.remove(), { once: true });
    const speed = Math.max(1, Math.min(3, Number(getSettings()?.combatSpeed) || 1));
    setTimeout(() => number.remove(), Math.round(880 / speed));
  }

  function handleCombatStep(event, index) {
    const state = getState();
    const audio = getAudio();
    const battlefield = getBattlefield();
    if (!event.waveFollowup || event.blocked) audio.combat(event);
    const status = $('animation-status-text');
    if (event.protection) {
      animProtection = event.protection;
      renderShieldStatus(animProtection, animElementBuffs, animTurn);
    }
    showCombatNumber(event, index);
    switch (event.type) {
      case 'projectile': {
        const form = WORDS[event.form]?.label ?? event.form;
        const element = (event.elements ?? [event.element]).map(id => WORDS[id]?.label ?? id).join('+');
        if (event.element !== 'storm') pulseSpellSlotsElem(event.element ?? 'fire');
        if (!event.blocked && !event.waveFollowup) {
          const { x, y } = enemyImpactCoords(event.target, 64, index);
          pulseElementalOverlay(event.element ?? 'fire', x, y, {
            grand: Boolean(event.grand),
            large: Boolean(event.large),
            boosted: Boolean(event.shellBlast),
            withVignette: Boolean(event.grand),
          });
        }
        if (event.blocked) {
          showWardHit(event, event.wardRemaining > 0 ? 'ม่าน −1' : 'ม่านแตก');
          status.textContent = `${[form, element].filter(Boolean).join(' ')} · ${wardLabel(event.wardRemaining)}`;
        } else if (event.damage) {
          handleCombatStep(event.damage, index);
        } else {
          status.textContent = `ร่าย ${[form, element].filter(Boolean).join(' ')}`;
        }
        if (event.lightPenalty) {
          status.textContent += ` · เบา${event.lightPierce && !event.blocked ? ` · เจาะ +${event.lightPierce}` : ''}`;
        }
        if (event.form === 'axe' && !event.blocked) status.textContent += ' · จามข้ามเกราะ';
        break;
      }
      case 'timestop':
        status.textContent = 'หยุดเวลา · ข้ามการกระทำของศัตรูทั้งหมด';
        break;
      case 'ascension':
        status.textContent = 'เริ่มจุติ · การ์ดจะเป็น +10 เมื่อถึงเทิร์นหน้า';
        break;
      case 'ascension-ready':
        status.textContent = 'จุติสำเร็จ · การ์ด +10 · ร่ายฟรีในเทิร์นนี้';
        break;
      case 'damage': {
        if (event.element === 'death' && event.amount > 0) {
          const { x, y } = enemyImpactCoords(event.target);
          pulseElementalOverlay('death', x, y, {
            grand: Boolean(event.grand),
            large: Boolean(event.large),
            boosted: true,
            withVignette: true,
          });
        }
        if (event.amount > 0) {
          changeAnimatedEnemyHp(event.target, -(event.actual ?? event.amount));
          triggerEnemyCardFx(event.target, 'enemy-hit-shake');
        } else {
          triggerEnemyCardFx(event.target, 'enemy-targeted-pulse');
          spawnEnemyPop(event.target, 'เกราะกันหมด', 'target');
        }
        if (event.levelMaxHp) changeAnimatedPlayerHp(event.levelHp, event.levelMaxHp);
        status.textContent = `${damageLabel(event)}${event.killed ? ' · ปราบศัตรูแล้ว' : ''}`;
        break;
      }
      case 'armor-shred': {
        const badge = $(`target-${event.target}`)?.querySelector('.badge-armor-value');
        if (badge) {
          badge.textContent = `🛡 เกราะ ${event.armor}`;
          badge.title = 'ค่าพลังป้องกันหลังโดนทุบเกราะ';
        }
        spawnEnemyPop(event.target, `เกราะ −${event.amount}`, 'target');
        status.textContent = `ทุบเกราะ −${event.amount} · เหลือ ${event.armor}`;
        break;
      }
      case 'shield-counter':
        spawnEnemyPop(event.target, `โล่${WORDS[event.element].label}ตอบโต้`, 'status');
        status.textContent = `โล่${WORDS[event.element].label}ตอบโต้ผู้โจมตี`;
        break;
      case 'blast': {
        pulseSpellSlotsElem(event.element ?? 'fire');
        const label = event.element === 'blackhole' ? 'หลุมดำยุบ' : event.element === 'meteor' ? 'อุกกาบาตตก' : event.devastation ? 'ทำลายล้าง' : event.radius === 2 ? 'มหาระเบิด' : 'ระเบิด';
        const elements = (event.elements ?? []).map(id => WORDS[id]?.label ?? id).join('+');
        const targetXs = (event.targets ?? [])
          .filter(id => state?.enemies?.some(candidate => candidate.id === id))
          .map(id => enemyImpactCoords(id, 64, index).x);
        const blastX = event.target === 'player'
          ? 51 / 3.2
          : targetXs.length
            ? targetXs.reduce((sum, val) => sum + val, 0) / targetXs.length
            : event.slot !== undefined
              ? battlefield.puddleX(event.slot) / 3.2
              : 64;
        const blastTheme = event.element ?? 'blast';
        const isBoostedBlast = Boolean(event.devastation || event.radius === 2 || blastTheme === 'meteor' || blastTheme === 'blackhole');
        pulseElementalOverlay(blastTheme, blastX, 64, {
          grand: Boolean(event.grand),
          large: Boolean(event.large),
          boosted: isBoostedBlast,
          withVignette: Boolean(event.grand || isBoostedBlast),
        });
        for (const id of event.wardedTargets ?? []) spawnEnemyPop(id, 'กันม่าน', 'ward');
        status.textContent = `${[label, elements].filter(Boolean).join(' ')} · ${event.targets?.length ?? 0} เป้า`;
        break;
      }
      case 'blackhole-open':
        status.textContent = `หลุมดำเปิดที่ช่อง ${event.slot + 1} · ยุบเทิร์นหน้า`;
        break;
      case 'chain-lightning':
        status.textContent = `${WORDS[event.element].label}ชิ่ง`;
        if (event.damage) handleCombatStep(event.damage, index);
        break;
      case 'magma-puddle':
        status.textContent = `แอ่งแมกม่าช่อง ${event.slot + 1} ปะทุเทิร์นหน้า`;
        break;
      case 'magma-erupt':
        status.textContent = `แอ่งแมกม่าช่อง ${event.slot + 1} ปะทุ`;
        if (event.damage) handleCombatStep(event.damage, index);
        break;
      case 'ward-grant':
        status.textContent = `ช่อง ${event.slot + 1} ได้ม่านเพิ่มเทิร์นหน้า`;
        triggerEnemyCardFx(event.target, 'enemy-targeted-pulse');
        break;
      case 'prism-shatter': {
        triggerEnemyCardFx(event.target, 'enemy-hit-shake');
        spawnEnemyPop(event.target, `ผลึกแตก +${event.amount}`, 'weak');
        const { x, y } = enemyImpactCoords(event.target, 64, index);
        pulseElementalOverlay(event.element ?? 'lightning', x, y, { boosted: true });
        if (event.damage) handleCombatStep(event.damage, index);
        status.textContent = `✨ ทลายผลึกธาตุ! +${event.amount} ดาเมจแท้`;
        break;
      }
      case 'dispel':
        showWardHit(event, event.wardRemaining > 0 ? `ม่าน −${event.amount}` : 'ม่านแตก');
        status.textContent = `สลายม่าน ${event.amount} ชั้น`;
        break;
      case 'seal':
        status.textContent = 'ผนึกท่าสนับสนุนครั้งถัดไป';
        break;
      case 'sealed':
        status.textContent = 'ศัตรูติดผนึก · ข้ามท่าสนับสนุน';
        break;
      case 'recover':
        status.textContent = event.label ?? 'บอสพักโจมตี';
        break;
      case 'brace':
        status.textContent = 'โล่ยืนหยัด · กันเพิ่ม 6';
        pulsePlayerHud('shield');
        pulseElementalOverlay('brace', 16, 66);
        break;
      case 'shield-delay':
        status.textContent = 'ตั้งหน่วงโล่ · กางต้นเทิร์นถัดไป';
        break;
      case 'shield': {
        pulseSpellSlotsElem(event.elements?.[0] ?? 'shield');
        pulsePlayerHud('shield');
        if (!event.secondary) {
          const shieldTheme = event.grand
            ? 'grand'
            : event.shieldKind === 'veil' || event.element === 'veil'
              ? 'veil'
              : event.shieldKind === 'brace'
                ? 'brace'
                : event.elements?.[0]
                  ? resolveOverlayTheme(event.elements[0], 'shield')
                  : 'shield';
          pulseElementalOverlay(shieldTheme, 16, 66, {
            grand: Boolean(event.grand),
            large: Boolean(event.large),
            withVignette: Boolean(event.grand),
          });
        }
        status.textContent = event.delayed
          ? `ถึงเทิร์นถัดไป · หน่วงโล่กาง +${event.amount}`
          : event.restored ? `ต้นเทิร์นถัดไปเติมโล่ +${event.restored}` : `กางโล่ +${event.amount}`;
        break;
      }
      case 'heal': {
        if (event.target === 'player') {
          changeAnimatedPlayerHp(event.amount);
          pulseSpellSlotsElem('heal');
          pulsePlayerHud('heal');
          if (event.amount > 0 && event.healKind !== 'bonus') {
            const isGrandHeal = Boolean(event.grand || event.healKind === 'grand' || event.healKind === 'regen');
            const isLargeHeal = Boolean(!isGrandHeal && (event.large || event.healKind === 'large'));
            pulseElementalOverlay(isGrandHeal ? 'grand' : 'heal', 16, 66, {
              grand: isGrandHeal,
              large: isLargeHeal,
              withVignette: isGrandHeal,
            });
          }
        } else {
          changeAnimatedEnemyHp(event.target, event.amount);
          triggerEnemyCardFx(event.target, 'enemy-targeted-pulse');
          if (event.amount > 0) {
            const { x, y } = enemyImpactCoords(event.target);
            pulseElementalOverlay('ward', x, y);
          }
        }
        const action = event.target !== 'player' ? 'ศัตรูฟื้น' : event.nextTurn ? 'ต้นเทิร์นถัดไปฟื้น' : 'ฟื้น';
        status.textContent = `${action} +${event.amount} HP`;
        break;
      }
      case 'status': {
        const label = { burn: 'เผาไหม้', chill: 'หนาว', freeze: 'แช่แข็ง', wet: 'เปียก' }[event.status] ?? event.status;
        triggerEnemyCardFx(event.target, 'enemy-targeted-pulse');
        spawnEnemyPop(event.target, label, 'status');
        status.textContent = `ศัตรูติดสถานะ${label}`;
        break;
      }
      case 'push': {
        triggerEnemyCardFx(event.target, 'enemy-hit-shake');
        const enemy = state.enemies.find(candidate => candidate.id === event.target);
        const card = $(`target-${event.target}`);
        if (enemy && card) {
          card.style.setProperty('--enemy-x', `${battlefield.enemyX(enemy, event.slot) / 3.2}%`);
          const label = card.querySelector('[data-enemy-slot-label]');
          if (label) label.textContent = `ช่อง ${event.slot + 1}`;
          if (Object.hasOwn(card.dataset, 'middleLane')) card.dataset.middleLane = event.slot % 2;
        }
        status.textContent = event.advancing ? `ศัตรูไล่ประชิดช่อง ${event.slot + 1}` : `${event.pulled ? 'ดึง' : 'ผลัก'}ศัตรูไปช่อง ${event.slot + 1}`;
        break;
      }
      case 'wall-slam': {
        triggerEnemyCardFx(event.target, 'enemy-hit-shake');
        const { x, y } = enemyImpactCoords(event.target, 64, index);
        pulseElementalOverlay('earth', x, y);
        spawnEnemyPop(event.target, event.collision ? 'ชนกระแทก!' : 'กระแทกขอบ!', 'status');
        if (event.damage) handleCombatStep(event.damage, index);
        status.textContent = event.collision
          ? `ศัตรูชนกระแทกกัน! (ดาเมจกระแทกทะลุเกราะ ${event.amount})`
          : `ศัตรูถูกผลักกระแทกขอบสนาม! (${event.amount})`;
        break;
      }
      case 'swap':
        status.textContent = `ศัตรูสลับช่อง ${event.slot + 1} กับ ${event.sourceSlot + 1}`;
        for (const [id, slot] of [[event.target, event.slot], [event.source, event.sourceSlot]]) {
          const enemy = state.enemies.find(candidate => candidate.id === id);
          const card = $(`target-${id}`);
          if (enemy && card) {
            card.style.setProperty('--enemy-x', `${battlefield.enemyX(enemy, slot) / 3.2}%`);
            const label = card.querySelector('[data-enemy-slot-label]');
            if (label) label.textContent = `ช่อง ${slot + 1}`;
          }
        }
        break;
      case 'attack': {
        const hitsSummon = event.target === 'summon';
        const playerAbsorbed = event.playerAbsorbed ?? (hitsSummon ? 0 : (event.absorbed ?? 0));
        if (event.amount > 0) changeAnimatedPlayerHp(-event.amount);
        if (event.manaDrain > 0) changeAnimatedPlayerMana(-event.manaDrain);
        const sourceEnemy = state?.enemies?.find(candidate => candidate.id === event.source);
        const sourceKind = event.sourceKind ?? sourceEnemy?.kind;
        const isSpecialBoss = Boolean(event.specialBoss || ['ember_overlord', 'tempest_archon', 'volcano_colossus', 'thunder_drake_emperor', 'abyssal_cthulhu', 'nether_dread_lord', 'eternity_overlord', 'eternity_reborn', 'storm_sovereign_drake', 'void_kraken_leviathan', 'nether_forge_overlord', 'eternity_armory_god'].includes(sourceKind));
        const isUltimate = Boolean(event.ultimate || (isSpecialBoss && (event.rawAttack ?? 0) >= 15));
        if (isUltimate) pulseBossUltimateImpact(sourceKind, 'attack', event.source, hitsSummon && !(event.amount > 0) ? 27.5 : 16);
        if (event.amount > 0) pulsePlayerHud('hit');
        else if (playerAbsorbed > 0) pulsePlayerHud('shield');
        if (isUltimate) {
          const skillName = sourceKind === 'eternity_reborn'
            ? '✨ มหาเทพจุตินิรันดร์ซัดซูเปอร์โนวาดับจักรวาล!'
            : sourceKind === 'eternity_armory_god'
              ? '👑 มหาเทพอารักษ์คลังศาสตราพิพากษาคลื่นศาสตรานิรันดร์!'
              : sourceKind === 'eternity_overlord'
                ? '🌌 มหาเทพอนันตกาลปลดปล่อยคลื่นทำลายกาลอวกาศ!'
                : sourceKind === 'nether_forge_overlord'
                  ? '🔥 จอมอสูรเตาหลอมเนเธอร์ปะทุคลื่นเตาหลอม!'
                  : sourceKind === 'nether_dread_lord'
                    ? '💀 จอมอสูรนรกานต์ซัดเปลวเพลิงพิพากษา!'
                    : sourceKind === 'void_kraken_leviathan'
                      ? '🐙 เลเวียธานหมึกมืดซัดวังวนกลืนมิติ!'
                      : sourceKind === 'abyssal_cthulhu'
                        ? '🌊 มหาเทพอสูรแห่งห้วงบาดาลซัดสึนามิบาดาล!'
                        : sourceKind === 'storm_sovereign_drake'
                          ? '⚡ มังกรฟ้าอสุนีบาตฟาดมหาพายุประจุดารา!'
                          : sourceKind === 'tempest_archon'
                            ? '⚡ จ้าวพายุฟาดอสุนีพิพากษา!'
                            : sourceKind === 'thunder_drake_emperor'
                              ? '⚡ มังกรอสุนีฟาดมหาประจุดารา!'
                              : sourceKind === 'volcano_colossus'
                                ? '🌋 ยักษ์ภูเขาไฟทุบแมกมาพิโรธ!'
                                : '💥 จ้าวอัคคีทุบพิพากษาเพลิง!';
          status.textContent = event.amount > 0
            ? `${skillName} เสีย ${event.amount} HP`
            : hitsSummon
              ? `${skillName} สิ่งอัญเชิญรับไว้แทน`
              : `${skillName} โล่ต้านไว้ได้ ${playerAbsorbed}`;
        } else if (hitsSummon && !(event.amount > 0)) {
          status.textContent = [
            `สิ่งอัญเชิญแนวหน้ารับการโจมตี`,
            event.manaDrain > 0 ? `สูบมานา −${event.manaDrain} MP` : '',
          ].filter(Boolean).join(' · ');
        } else {
          status.textContent = [
            playerAbsorbed > 0 ? `ป้องกัน ${playerAbsorbed}` : '',
            event.amount > 0 ? `เสีย ${event.amount} HP` : '',
            event.manaDrain > 0 ? `สูบมานา −${event.manaDrain} MP` : '',
          ].filter(Boolean).join(' · ') || 'ศัตรูโจมตี 0 ดาเมจ';
        }
        break;
      }
      case 'boss-phase': {
        if (event.eternity) {
          animEternityPhase = event.eternity.phase;
          renderEternityMeter(event.eternity);
          queueFxClassRestart($('eternity-meter'), ['is-shifting'], 'is-shifting');
        }
        audio.play('discover');
        triggerCameraScreenShake('boss-ultimate', event.sourceKind ?? 'abyssal_cthulhu');
        const phaseTheme = (event.sourceKind === 'eternity_overlord' || event.sourceKind === 'eternity_reborn' || event.sourceKind === 'eternity_armory_god')
          ? (event.eternity?.phase === 2 || event.phase === 2 ? 'ice' : 'grand')
          : (event.sourceKind === 'nether_dread_lord' || event.sourceKind === 'nether_forge_overlord')
            ? 'death'
            : 'water';
        pulseElementalOverlay(phaseTheme, 65, 58, { grand: true, withVignette: true });
        status.textContent = event.label ?? '🐙 ร่างจริงของบอสปรากฏตัว!';
        break;
      }
      case 'mirror-reflect':
        changeAnimatedPlayerHp(-event.amount);
        if (event.amount > 0) triggerCameraScreenShake('damage');
        triggerEnemyCardFx(event.source, 'enemy-targeted-pulse');
        pulsePlayerHud(event.amount > 0 ? 'hit' : 'shield');
        status.textContent = event.amount > 0 ? `ม่านกระจกสะท้อน · เสีย ${event.amount} HP` : `โล่รับแรงสะท้อนกระจกได้ ${event.absorbed}`;
        break;
      case 'cosmic-echo':
        changeAnimatedPlayerHp(-event.amount);
        triggerCameraScreenShake(event.amount > 0 ? 'boss-heavy' : 'tremor', event.sourceKind ?? 'eternity_overlord');
        triggerEnemyCardFx(event.source, 'enemy-targeted-pulse');
        pulseElementalOverlay('grand', 16, 66);
        pulsePlayerHud(event.amount > 0 ? 'hit' : 'shield');
        status.textContent = event.amount > 0
          ? `🌌 ม่านดาราจักรสะท้อน · เสีย ${event.amount} HP`
          : `🌌 โล่รับแรงสะท้อนดาราจักรได้ ${event.absorbed}`;
        break;
      case 'ember-thorns':
        changeAnimatedPlayerHp(-event.amount);
        triggerCameraScreenShake(event.amount > 0 ? 'boss-heavy' : 'tremor', 'ember_overlord');
        triggerEnemyCardFx(event.source, 'enemy-targeted-pulse');
        pulsePlayerHud(event.amount > 0 ? 'hit' : 'shield');
        status.textContent = event.amount > 0 ? `เกล็ดแมกมาเผา · เสีย ${event.amount} HP` : `โล่กันเกล็ดแมกมาได้ ${event.absorbed}`;
        break;
      case 'storm-static':
        changeAnimatedPlayerHp(-event.amount);
        triggerCameraScreenShake(event.amount > 0 ? 'boss-heavy' : 'tremor', event.sourceKind ?? 'tempest_archon');
        triggerEnemyCardFx(event.source, 'enemy-targeted-pulse');
        pulsePlayerHud(event.amount > 0 ? 'hit' : 'shield');
        status.textContent = event.sourceKind === 'thunder_drake_emperor'
          ? (event.amount > 0 ? `เกราะประจุดาราช็อต · เสีย ${event.amount} HP` : `โล่กันเกราะประจุดาราได้ ${event.absorbed}`)
          : (event.amount > 0 ? `เกราะอสุนีช็อต · เสีย ${event.amount} HP` : `โล่กันเกราะอสุนีได้ ${event.absorbed}`);
        break;
      case 'nether-curse':
        changeAnimatedPlayerHp(-event.amount);
        triggerCameraScreenShake(event.amount > 0 ? 'boss-heavy' : 'tremor', 'nether_dread_lord');
        triggerEnemyCardFx(event.source, 'enemy-targeted-pulse');
        pulseElementalOverlay('death', 16, 66);
        pulsePlayerHud(event.amount > 0 ? 'hit' : 'shield');
        status.textContent = event.amount > 0
          ? `💀 คำสาปห้ามร่ายซ้ำย้อนศร · เสีย ${event.amount} HP`
          : `💀 โล่ต้านคำสาปห้ามร่ายซ้ำได้ ${event.absorbed}`;
        break;
      case 'buff': {
        pulsePlayerHud('shield');
        pulseElementalOverlay(event.element ?? event.families?.[0] ?? 'fire', 16, 66, {
          grand: Boolean(event.grand),
          large: Boolean(event.large),
        });
        animElementBuffs ??= {};
        for (const fam of event.families ?? (event.element ? [event.element] : [])) {
          animElementBuffs[fam] = {
            pct: event.pct ?? 0,
            expires: animTurn + (event.turns ?? 1) - 1,
            pierceBonus: event.pierce ?? 0,
          };
        }
        renderShieldStatus(animProtection, animElementBuffs, animTurn);
        const famText = (event.families ?? []).map(f => `${ELEMENT_ICONS[f] ?? ''}${ELEMENT_LABELS[f] ?? f}`).join('+');
        status.textContent = `${WORDS[event.source]?.label ?? 'บัพ'}${famText} · พลังธาตุ +${event.pct}%${event.pierce ? ` เจาะ +${event.pierce}` : ''} (${event.turns} เทิร์น)`;
        break;
      }
      case 'mana-refund':
        if (event.amount > 0) changeAnimatedPlayerMana(event.amount);
        pulsePlayerHud('shield');
        status.textContent = event.restored
          ? `เติมมานา +${event.amount} MP`
          : `${RELIC_DRAFT_CATALOG.find(r => r.id === event.relicId)?.name ?? 'คาถา'} · คืนมานา +${event.amount}`;
        break;
      case 'relic': {
        audio.play('discover');
        const dropped = RELIC_DRAFT_CATALOG.find(r => r.id === event.relicId);
        status.textContent = dropped
          ? `${dropped.icon} ดรอปอาติแฟค: ${dropped.name}!`
          : '✦ ได้รับอาติแฟค!';
        break;
      }
      case 'charge': {
        const sourceEnemy = state?.enemies?.find(candidate => candidate.id === event.source);
        const sourceKind = event.sourceKind ?? sourceEnemy?.kind;
        const isSpecialBoss = Boolean(event.specialBoss || ['ember_overlord', 'tempest_archon', 'volcano_colossus', 'thunder_drake_emperor', 'abyssal_cthulhu', 'nether_dread_lord', 'eternity_overlord', 'eternity_reborn'].includes(sourceKind));
        if (isSpecialBoss) {
          triggerCameraScreenShake('boss-heavy', sourceKind);
          pulseBossUltimateImpact(sourceKind, 'charge', event.source);
          status.textContent = sourceKind === 'eternity_reborn'
            ? '✨ มหาเทพจุตินิรันดร์รวบรวมดาราจักรดับสูญ · เตรียมซัดซูเปอร์โนวา 188 ดาเมจ!'
            : sourceKind === 'eternity_overlord'
              ? '🌌 มหาเทพอนันตกาลรวบรวมพลังงานกาลอวกาศ · เตรียมปลดปล่อยคลื่นทำลาย 152 ดาเมจ!'
              : sourceKind === 'nether_dread_lord'
                ? '💀 จอมอสูรนรกานต์รวบรวมเปลวเพลิงนรกานต์ · เตรียมซัด 128 ดาเมจ!'
                : sourceKind === 'abyssal_cthulhu'
                  ? '🌊 มหาเทพอสูรแห่งห้วงบาดาลรวบรวมคลื่นห้วงบาดาล · เตรียมซัดสึนามิ 108 ดาเมจ!'
                  : sourceKind === 'tempest_archon'
                    ? '⚡ จ้าวพายุรวมประจุอสุนี · เตรียมฟาดมหาพิพากษา 20 ดาเมจ!'
                    : sourceKind === 'ember_overlord'
                      ? '🔥 จ้าวอัคคีหลอมแก่นเพลิง · เตรียมฟาดมหาประลัย 16 ดาเมจ!'
                      : (event.label ?? 'ศัตรูกำลังชาร์จ');
        } else {
          triggerCameraScreenShake('tremor');
          status.textContent = event.label ?? 'ศัตรูกำลังชาร์จ';
        }
        triggerEnemyCardFx(event.source, 'enemy-acting-lunge');
        break;
      }
      case 'frozen':
        triggerEnemyCardFx(event.source, 'enemy-targeted-pulse');
        status.textContent = 'ศัตรูข้ามการโจมตี';
        break;
      case 'fizzle':
        status.textContent = fizzleLabel(event.cost);
        break;
      case 'fall':
        status.textContent = upperCheckpoint(event.targetFloor)
          ? `พ่ายแพ้ · กลับจุดพักหลังบอส ${checkpointFloor(event.targetFloor)}`
          : event.targetFloor === 19
            ? 'พ่ายแพ้บอสชั้น 20 · ร่วงกลับจุดพักชั้น 19'
            : event.targetFloor === 14
              ? 'พ่ายแพ้ในชั้น 15–18 · ร่วงกลับจุดพักชั้น 14 (เริ่ม 15-1 ใหม่)'
              : event.targetFloor === 'post10'
                ? 'พ่ายแพ้ในชั้น 11–13 · ร่วงกลับจุดพักหลังบอส 10 (เริ่ม 11-1 ใหม่)'
                : event.targetFloor === 9
                  ? 'พ่ายแพ้บอสชั้น 10 · ร่วงกลับจุดพักชั้น 9'
                  : 'พ่ายแพ้ในชั้น 5–8 · ร่วงกลับจุดพักชั้น 4 (เริ่ม 5-1 ใหม่)';
        break;
      case 'summon':
      case 'summon_invoke': {
        animSummon = {
          creatureId: event.creature,
          name: event.name || WORDS[event.creature]?.label || event.creature,
          element: event.element,
          isGrand: Boolean(event.isGrand),
          hp: event.hp,
          maxHp: event.maxHp ?? event.hp,
          armor: event.armor ?? 0,
          ward: event.ward ?? 0,
          counter: event.counter ?? 0,
          strike: event.strike ?? 0,
          aoeIntercept: Boolean(event.aoeIntercept),
        };
        const existingCard = $('enemy-list')?.querySelector?.('.summon-card');
        existingCard?.remove();
        syncAnimatedSummonCard('enemy-targeted-pulse');
        pulseSpellSlotsElem(event.element ?? 'shield');
        pulseElementalOverlay(event.element ?? 'shield', 28, 66, { grand: Boolean(event.isGrand) });
        const elemName = event.element ? `ธาตุ${ELEMENT_LABELS[event.element] || WORDS[event.element]?.label || event.element}` : '';
        status.textContent = `✨ อัญเชิญ ${animSummon.name}${elemName} (${animSummon.hp} HP) ยืนแนวหน้า`;
        break;
      }
      case 'summon_hit': {
        if (animSummon) {
          animSummon.hp = Math.max(0, event.hpRemaining ?? (animSummon.hp - (event.damage ?? 0)));
          syncAnimatedSummonCard('enemy-hit-shake');
        }
        status.textContent = `แนวหน้ารับการโจมตี −${event.damage ?? 0} HP${animSummon && animSummon.hp > 0 ? ` (เหลือ ${animSummon.hp}/${animSummon.maxHp})` : ''}`;
        break;
      }
      case 'summon_counter':
        if (event.damage) handleCombatStep(event.damage, index);
        else if (event.blocked) status.textContent = 'ม่านศัตรูรับไว้';
        break;
      case 'summon_strike':
      case 'summon_relay':
        if (event.damage) handleCombatStep(event.damage, index);
        else if (event.blocked) status.textContent = 'ม่านศัตรูรับไว้';
        else if (event.type === 'summon_relay') status.textContent = 'ส่งไม้ต่อพันธสัญญา';
        break;
      case 'summon_rebirth': {
        if (animSummon) {
          animSummon.hp = event.hp ?? Math.ceil((animSummon.maxHp ?? 1) / 2);
          syncAnimatedSummonCard('enemy-targeted-pulse');
        }
        status.textContent = `🔥 ฟีนิกซ์เกิดใหม่จากไข่ (${event.hp ?? animSummon?.hp ?? 0} HP)`;
        break;
      }
      case 'summon_break':
        animSummon = null;
        syncAnimatedSummonCard();
        status.textContent = '💥 สิ่งอัญเชิญแตกสลาย!';
        break;
      case 'summon_depart':
        animSummon = null;
        syncAnimatedSummonCard();
        status.textContent = '✨ สิ่งอัญเชิญสิ้นสุดพันธสัญญาและสลายตัว';
        break;
      case 'dodge':
        if (event.target === 'summon') {
          syncAnimatedSummonCard('enemy-acting-lunge');
          status.textContent = '💨 สิ่งอัญเชิญหลบการโจมตีได้!';
        }
        break;
      case 'ward_absorb':
        if (event.target === 'summon') {
          if (animSummon) animSummon.ward = Math.max(0, (animSummon.ward ?? 0) - 1);
          syncAnimatedSummonCard('enemy-targeted-pulse');
          status.textContent = '🛡️ ม่านคุ้มภัยของสิ่งอัญเชิญรับการโจมตีไว้ได้!';
        }
        break;
      case 'phoenix_revive':
        animSummon = null;
        syncAnimatedSummonCard();
        if (event.hp) {
          animPlayerHp = event.hp;
          renderPlayerHp(animPlayerHp, animPlayerMaxHp);
        }
        if (event.mana !== undefined) {
          animPlayerMana = event.mana;
          renderPlayerMana(animPlayerMana, animPlayerMaxMana, { pendingCost: 0, animate: true });
        }
        pulsePlayerHud('heal');
        status.textContent = '🔥 ฟีนิกซ์สละชีพชุบชีวิตผู้เล่นเต็มพลัง!';
        break;
      case 'cheat_death':
        animSummon = null;
        syncAnimatedSummonCard();
        animPlayerHp = event.hp ?? 1;
        renderPlayerHp(animPlayerHp, animPlayerMaxHp);
        pulsePlayerHud('shield');
        status.textContent = '👑 สิ่งอัญเชิญสละชีพรับความตายแทนผู้เล่น (เหลือ 1 HP)';
        break;
      case 'room-clear':
        if (event.recovered) changeAnimatedPlayerHp(event.recovered);
        audio.play('win');
        $('tower-heading-title').textContent = `ผ่านด่าน ${event.code}`;
        status.textContent = `ผ่านด่าน ${event.code}${event.recovered ? ` · ฟื้น HP +${event.recovered}` : ''}`;
        $('animation-controls').classList.add('room-cleared');
        $('skip-animation').textContent = 'ไปต่อ';
        break;
    }
  }

  function showWardHit(event, label) {
    const card = $(`target-${event.target}`);
    const wardBadge = card?.querySelector('[data-ward-layers]');
    const remaining = event.wardRemaining;
    if (wardBadge && remaining > 0) wardBadge.textContent = `🔮 ม่าน ${remaining}`;
    else wardBadge?.remove();
    if (card?.hasAttribute('aria-label')) {
      card.setAttribute('aria-label', card.getAttribute('aria-label').replace(/ม่าน \d+$/, `ม่าน ${remaining}`));
    }
    triggerEnemyCardFx(event.target, 'enemy-targeted-pulse');
    spawnEnemyPop(event.target, label, 'ward');
    const { x, y } = enemyImpactCoords(event.target);
    pulseElementalOverlay('ward', x, y, { boosted: remaining === 0 });
  }

  return {
    beginTurnAnimation,
    handleCombatStep,
    pulseBattleCanvasImpact,
  };
}
