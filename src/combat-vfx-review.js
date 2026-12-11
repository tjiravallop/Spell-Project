import { enemySprites, summonSprites } from './combat-vfx-atlas.js';
import { REACTION_PROFILES } from './summon-reaction-v2.js';

let enemyAtlas;
let summonAtlas;

export function loadCombatVfx() {
  if (typeof Image === 'undefined') return;
  if (!enemyAtlas) {
    enemyAtlas = new Image();
    enemyAtlas.src = new URL('../assets/combat-vfx/enemy.png', import.meta.url).href;
  }
  if (!summonAtlas) {
    summonAtlas = new Image();
    summonAtlas.src = new URL('../assets/combat-vfx/summon.png', import.meta.url).href;
  }
}

const ready = atlas => Boolean(atlas?.complete && atlas.naturalWidth);
const clamp = value => Math.max(0, Math.min(1, value));
const mix = (start, end, progress) => start + (end - start) * progress;
const bottomImpacts = new Set([17, 19, 20, 22, 29]);
const floorAttacks = new Set([27, 28]);
const groundCharges = new Set([31, 32, 33, 37, 38, 39, 41, 42, 43]);
const wideAttacks = new Set([17, 19, 20, 22, 27, 28, 29, 30]);
const standardAttack = { fire: 8, wind: 9, water: 10, earth: 11, arrow: 14, ink: 15 };
const wideAttack = { earth: 19, water: 27, fire: 28, lightning: 29, ink: 30 };
const retainedUltimates = new Set([
  'tempest_archon', 'thunder_drake_emperor', 'eternity_overlord', 'eternity_reborn', 'nether_dread_lord',
]);
const bossCharge = {
  ember_overlord: 32,
  tempest_archon: 33,
  volcano_colossus: 36,
  thunder_drake_emperor: 37,
  abyssal_cthulhu: 38,
  nether_dread_lord: 39,
  nether_doom_pillar: 40,
  eternity_overlord: 41,
  eternity_reborn: 42,
};

export function getReviewedEnemyAttack(event, profile, affinity, shielded, bossV2) {
  const kind = event.sourceKind;
  if (bossV2 && kind === 'nether_dread_lord') return event.ultimate ? 22 : 21;
  if (bossV2 && kind === 'nether_doom_pillar') return 23;
  if (event.ultimate) {
    if (kind === 'ember_overlord' || kind === 'volcano_colossus') return 17;
    if (kind === 'abyssal_cthulhu') return 20;
    if (retainedUltimates.has(kind)) return undefined;
    return wideAttack[profile.reach ? affinity : profile.style];
  }
  if (shielded) return profile.reach ? 51 : 52;
  if (bossV2 && kind === 'mirror_regent') return 34;
  if (bossV2 && kind === 'loom_sovereign') return 35;
  return standardAttack[profile.style];
}

export function getReviewedEnemyCharge(kind, special, gear) {
  return bossCharge[kind] ?? (special && gear ? 43 : special ? undefined : 31);
}

function stamp(ctx, atlas, rect, x, y, maxWidth, maxHeight, opacity, ground = false) {
  const [sx, sy, sw, sh] = rect;
  const ratio = Math.min(maxWidth / sw, maxHeight / sh);
  const width = Math.max(1, Math.round(sw * ratio));
  const height = Math.max(1, Math.round(sh * ratio));
  ctx.globalAlpha *= opacity;
  ctx.drawImage(atlas, sx, sy, sw, sh, Math.round(x - width / 2),
    Math.round(y - (ground ? height : height / 2)), width, height);
}

function scytheImpact(ctx, x, y, progress) {
  const radius = 18 + 21 * progress;
  ctx.globalAlpha *= (1 - progress) * .62;
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16 + progress * .65;
    const dx = Math.round(Math.cos(a) * radius);
    const dy = Math.round(Math.sin(a) * radius);
    ctx.fillStyle = i % 3 === 0 ? '#ebfff2' : '#55ebac';
    ctx.fillRect(Math.round(x + dx), Math.round(y + dy), i % 3 === 0 ? 3 : 2, 2);
  }
}

export function drawReviewedEnemyVfx(ctx, id, { source, target, progress, reducedMotion, contact = .62, charge = false, ground = 146 }) {
  if (!enemySprites[id] || !ready(enemyAtlas) || reducedMotion) return false;
  const t = clamp(progress);
  const motion = id === 49 ? 'trap' : id === 50 ? 'return' : id >= 51 ? 'shield' : 'shot';
  const local = charge || motion === 'trap';
  const from = motion === 'trap' || motion === 'return' || motion === 'shield' ? target : source;
  const to = charge || motion === 'return' ? source : target;
  const release = charge ? .31 : contact * .45;
  const impact = charge ? .63 : contact;
  const stage = t < release ? 0 : t < impact ? 1 : 2;
  const u = stage === 0 ? t / release : stage === 1 ? (t - release) / (impact - release) : (t - impact) / (1 - impact);
  const ease = u * u * (3 - 2 * u);
  const grounded = floorAttacks.has(id) || groundCharges.has(id) || (id === 35 && stage === 0) || (stage === 2 && bottomImpacts.has(id));
  const wide = wideAttacks.has(id);
  let [x, y] = stage === 0 || local ? from : stage === 2 ? to
    : motion === 'shield' ? [target[0] + (id === 51 ? 4 : 16), target[1]]
      : [mix(from[0], to[0], ease), mix(from[1], to[1], ease)];
  const w = stage === 0 ? (charge ? 52 : 42) * (.65 + u * .35)
    : stage === 1 ? (charge ? 78 : wide ? 118 : id === 21 ? 72 : 61)
      : (id === 21 ? 102 : wide ? 123 : 83) * (.82 + u * .18);
  const h = stage === 0 ? w : stage === 1 ? (id === 21 ? 70 : wide || charge ? 76 : 46) : (id === 21 ? 98 : wide || charge ? 104 : 75);
  const opacity = stage === 0 ? .4 + .6 * u : stage === 1 ? .93 : 1 - u * .96;
  if (grounded) y = ground;
  else y += stage === 0 ? -7 : stage === 1 && !local ? -Math.sin(u * Math.PI) * 9 : -3;
  if (id === 21) x = Math.max(w / 2 + 2, Math.min(ctx.canvas.width - w / 2 - 2, x));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (id === 21 && stage === 2) {
    ctx.save();
    scytheImpact(ctx, x, y, u);
    ctx.restore();
  }
  stamp(ctx, enemyAtlas, enemySprites[id][stage], x, y, w, h, opacity, grounded);
  ctx.restore();
  return true;
}

const creatureAttacks = {
  dog: 1, rat: 1, wolf: 1, croc: 1, bird: 2, cat: 3, bear: 3, lion: 3, gargoyle: 3,
  snake: 4, slime: 5, bat: 6, turtle: 7, boar: 11, skeleton: 12, golem: 13, siren: 14,
  sprite: 15, hydra: 16, behemoth: 17, dragon: 19, phoenix: 20,
};
const restoredStrikes = new Set(['frog', 'hornet', 'spider', 'eagle', 'kraken']);
const reactionFx = { heavy: 55, air: 56, soft: 57, guard: 58, agile: 59 };
const breakFx = { skeleton: 63, turtle: 64, sprite: 65 };

export function getReviewedSummonAttack(summon, event) {
  if (restoredStrikes.has(summon.creatureId) && event.type === 'summon_strike') return undefined;
  if (event.blocked) return 50;
  if (event.type === 'summon_counter') return 49;
  if (event.relay) return 54;
  if (summon.isGrand) return 48;
  return creatureAttacks[summon.creatureId];
}

export function getReviewedSummonReaction(kind, creature) {
  if (kind === 'zero') return 51;
  if (kind === 'ward') return 52;
  if (kind === 'dodge') return 53;
  if (kind === 'hurt') return reactionFx[REACTION_PROFILES[creature]?.style];
}

export function getReviewedSummonBreak(creature, element) {
  return breakFx[creature] ?? (element === 'fire' ? 61 : element === 'ice' ? 62 : 60);
}

const tintedSummonSprites = new Map();

function summonImpactSprite(id, tint) {
  const rect = summonSprites[id][0];
  if (!tint || !/^#[0-9a-f]{6}$/i.test(tint)) return [summonAtlas, rect];
  const key = `${id}:${tint}`;
  if (tintedSummonSprites.has(key)) return tintedSummonSprites.get(key);
  const [x, y, width, height] = rect;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(summonAtlas, x, y, width, height, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  const color = [1, 3, 5].map(offset => parseInt(tint.slice(offset, offset + 2), 16));
  for (let i = 0; i < pixels.data.length; i += 4) {
    if (!pixels.data[i + 3]) continue;
    const [red, green, blue] = pixels.data.subarray(i, i + 3);
    const lightness = .4 * Math.max(red, green, blue) + .6 * (.2126 * red + .7152 * green + .0722 * blue);
    const level = lightness / 255;
    for (let channel = 0; channel < 3; channel++) {
      const value = level < .72
        ? mix(18, color[channel], level / .72)
        : mix(color[channel], 255, .75 * (level - .72) / .28);
      pixels.data[i + channel] = Math.round(value);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const sprite = [canvas, [0, 0, width, height]];
  tintedSummonSprites.set(key, sprite);
  return sprite;
}

export function drawReviewedSummonVfx(ctx, id, { source, target, progress, reducedMotion, delivery, contact = .43, grand = false, ground = 146, tint }) {
  if (!summonSprites[id] || !ready(summonAtlas) || reducedMotion) return false;
  const t = clamp(progress);
  const local = !delivery;
  const floor = id === 14 || delivery === 'ground';
  const melee = delivery === 'melee' && !floor;
  const tether = delivery === 'tether';
  // Render the original creature approach independently, then place the new hit at its contact point.
  if (melee && t < contact - .025) return true;
  const impact = t >= contact;
  const u = clamp(impact ? (t - contact) / (1 - contact) : t / contact);
  const travel = u * u * (3 - 2 * u);
  const [sx, sy] = source;
  const [tx, ty] = target;
  const position = local ? [mix(sx, tx, t), mix(sy, ty, t)] : impact || melee ? target
    : [mix(sx, tx, travel), mix(sy, ty, travel) - Math.sin(u * Math.PI) * (floor ? 0 : 8)];
  const [x, rawY] = position;
  const y = floor ? ground : rawY;
  const size = (melee ? 42 : local ? 39 : 53) * (grand ? 1.28 : 1) * (.64 + .47 * u);
  const fade = local ? Math.sin(Math.PI * t) : impact ? 1 - u * u : .47 + .35 * u;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (tether && !impact) {
    ctx.globalAlpha *= fade;
    ctx.fillStyle = '#8479c8';
    for (let i = 0; i < 14; i++) {
      const p = i / 13;
      ctx.fillRect(Math.round(mix(sx, x, p)), Math.round(mix(sy, y, p) - Math.sin(p * Math.PI) * 5), 2, 2);
    }
  }
  const [image, rect] = summonImpactSprite(id, tint);
  stamp(ctx, image, rect, x, y, size, size * .86, fade, floor);
  ctx.restore();
  return true;
}
