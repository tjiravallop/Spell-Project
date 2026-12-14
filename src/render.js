import { drawRadiance, drawRadiantTrail, drawEliteMark } from './art/upgrade-vfx.js';
import { drawFreezePrison, drawStatusVfx } from './art/status-vfx.js';
import { RELIC_TILE_SIZE } from './art/relic-sprites.js';
import { blessingElements, drawBlessStatus, drawBuffApplication, drawCastGlyph, drawEmpoweredRelease, empoweredElements } from './player-cast-vfx.js';
import { drawBlastImpact, usesBlastImpact } from './blast-impact-vfx.js';
import { hasBattleShape, drawBattleShape, drawBattleShield, drawBattleWard } from './battle-shape-vfx.js';
import { approvedSpellVfxTime, approvedSpellVfxContact, blackholeVfxProfile, drawApprovedSpellVfx, markBlackholeVfx } from './approved-spell-vfx.js';
import { shieldProtection } from './shields.js';
import { ENEMIES, FLOOR21_START_ROOM, FLOOR30_BOSS_ROOM, FLOOR40_BOSS_ROOM, FLOOR50_BOSS_ROOM, FLOOR60_BOSS_ROOM, FLOOR70_BOSS_ROOM, FLOOR80_BOSS_ROOM, FLOOR90_BOSS_ROOM, FLOOR100_BOSS_ROOM, NETHER_PILLAR_KINDS, RELIC_DRAFT_CATALOG, getFloorInfo } from './run.js';
import { elementFamily, FUSION_COMPONENTS } from './words.js';
import { middleSprites } from './middle-sprites.js';
import { loadSpriteArt, spriteFrame } from './sprite-art.js';
import { drawGearRiftActor, gearRiftActorWard, loadGearRiftActors } from './gear-rift-art.js';
import { drawReviewedEnemyArt, loadReviewedEnemyArt, reviewedEnemyWard } from './enemy-review-art.js';
import { drawRiftAtmosphere, getRiftBackground, loadRiftBackground } from './rift-backgrounds.js';
import { drawTowerAmbient, loadTowerBackground, towerBackgroundKey } from './tower-backgrounds.js';
import { drawTowerFittings, towerArtPalette, towerEnemyArt } from './tower-enemy-art.js';
import { drawNewTowerSprite, GEAR_RIFT_SPRITE_KINDS } from './tower-pixel-sprites.js';
import { drawSummonArt, elementVariantFor, resolveSummonArt, SUMMON_ART } from './summon-art.js';
import { resolveCreatureOffset, resolveCreatureScale } from './summon-sizes.js';
import { FUSION_SUMMON_PALETTES, SUMMON_BODY_PALETTES } from './summon-palettes.js';
import { prepareSummonAuraV2, drawSummonAuraLayerV2 } from './summon-aura-v2.js';
import { prepareSummonInvokeV2, drawSummonInvokeBodyV2, drawSummonInvokeLayerV2 } from './summon-invoke-v2.js';
import { ATTACK_PROFILES, drawSummonAttackAnatomy, mapSummonAttackMark, prepareSummonAttackPose, summonAttackDelivery, summonAttackFxProgress } from './summon-attack-v2.js';
import { mapSummonIdleMark, prepareSummonIdlePose } from './summon-idle-v2.js';
import { drawSummonReactionFx, mapSummonReactionMark, prepareSummonReactionPose, summonReactionKind } from './summon-reaction-v2.js';
import { drawSummonCombatV2, drawSummonElementAccents } from './summon-combat-v2.js';
import { ENEMY_ATTACK_ART, ENEMY_ATTACK_CONTACT, enemyAttackMotion } from './enemy-attack-art.js';
import {
  drawReviewedEnemyVfx, drawReviewedSummonVfx, getReviewedEnemyAttack, getReviewedEnemyCharge,
  getReviewedSummonAttack, getReviewedSummonBreak, getReviewedSummonReaction, loadCombatVfx,
} from './combat-vfx-review.js';
import { drawPlayerV2 } from './player-art-v2.js';
import { drawEnemyV2, getEnemyV2Profile, getEnemyV2Ward } from './enemy-art-v2.js';
import { drawBossArt, ETERNITY_AVATAR_ART, evaluateBossAnimation, isEternityAvatarRoom, resolveBossArt, resolveContextBossArt as resolveSharedContextBossArt } from './boss-art-v2.js';
import { drawCthulhuConductivity } from './boss-art/cthulhu-conductivity-vfx.js';
import { drawAbyssalTsunami } from './boss-art/abyssal-tsunami-v3.js';
import { PALETTE as RIFT_PALETTE, drawAbyssalArrivalPulse, drawAbyssalRift, revealState } from './boss-art/abyssal-rift-v2.js';
import { drawNetherChain, drawNetherCombat, netherEventKind } from './boss-art/nether-combat-vfx.js';
import { classifyCouncilEvent, councilProtectionState, drawCouncilSwapActor, drawEternityCouncil } from './boss-art/eternity-council-vfx.js';
import { drawCouncilAbsorption, prepareCouncilSnapshot } from './boss-art/eternity-council-absorption.js';
import { drawElementalShift, drawPrismaticReflection, isElementalShift, isPrismaticReflectionEvent } from './boss-art/eternity-prismatic-vfx.js';
import { chronoEchoState, drawChronoRewind, drawPrismShatter, isChronoRewindEvent, isPrismShatterEvent } from './boss-art/eternity-chrono-prism-vfx.js';
import { classifyEternityWave, drawEternityWave } from './boss-art/eternity-waves-vfx.js';
import { drawEternitySupernova } from './boss-art/eternity-supernova-vfx.js';
import { drawEternityRebirth, prepareRebirthSnapshot, rebirthProgressFromElapsed, rebirthStage, reserveRebirthTimeline } from './boss-art/eternity-rebirth-vfx.js';
import { getBossVisualBounds, resolveBossLayer, resolveBossOffset, resolveBossScale } from './boss-sizes.js';

function isFloor100BossRoomV2(state, bossVisuals) {
  return Boolean(state?.room === FLOOR100_BOSS_ROOM && !state?.rift && bossVisuals?.v2);
}

function resolveContextBossArt(kind, state, bossVisuals) {
  return resolveSharedContextBossArt(kind, state, bossVisuals, FLOOR100_BOSS_ROOM);
}

function resolveCanvasBossArt(kind, state, bossVisuals) {
  if (kind === 'eternity_overlord' && isEternityAvatarRoom(state, bossVisuals)) return ETERNITY_AVATAR_ART;
  return resolveContextBossArt(kind, state, bossVisuals);
}

export const PALETTE = ['#10191b', '#172326', '#203033', '#2b3d3c', '#3b4b46', '#536454', '#718063', '#9da77c', '#cbd5a1', '#eff0c4', '#332d2b', '#514036', '#765740', '#a57a50', '#d3aa6b', '#efd19a', '#4d3036', '#7b464c', '#b46c67', '#e29d83', '#3d374e', '#60516f', '#907ba6', '#bca5d2', '#335250', '#53857b', '#8bb7a0', '#b7d9bd', '#7e512e', '#b98745', '#e4b659', '#f5db87'];
const C = PALETTE;
const vfxFamily = element => element === 'mist' ? 'water' : elementFamily(element);
export const LARGE_BOSS_KINDS = new Set([
  'boss', 'mirror_mage', 'frost_lich', 'storm_titan', 'arch_codex', 'ember_overlord',
  'prism_watcher', 'astral_sentinel', 'elder_grimoire', 'eclipse_mage', 'glacial_sovereign', 'thunder_colossus', 'nexus_codex', 'tempest_archon',
  'seal_curator', 'crown_archivist',
  'gate_weaver', 'mirror_regent', 'seam_warden', 'loom_sovereign',
  'volcano_colossus', 'thunder_drake_emperor', 'ancient_chitin_behemoth', 'abyssal_cthulhu', 'nether_dread_lord', 'eternity_overlord', 'eternity_reborn',
  'ironforge_automaton', 'tempest_blade_seraph', 'abyssal_tide_colossus', 'magma_core_juggernaut', 'chitin_bastion_behemoth',
  'storm_sovereign_drake', 'void_kraken_leviathan', 'nether_forge_overlord', 'eternity_armory_god',
]);
const arcaneBeamSheets = new Map();
const arcaneBeam = {
  frameWidth: 264, frameHeight: 100, columns: 3, frames: 22,
  startX: 41, endX: 209, centerY: 60,
};
const combatSpriteSheets = {
  iceLance: { file: 'ice-lance.png', width: 176, height: 64, columns: 2, frames: 10, pivotX: 146, pivotY: 32 },
  shieldBlock: { file: 'shield-block.png', width: 148, height: 104, columns: 4, frames: 14, pivotX: 40, pivotY: 88 },
  fireBurst: { file: 'fire-burst.png', width: 144, height: 112, columns: 4, frames: 16, pivotX: 72, pivotY: 84 },
};

export const fizzleLabel = cost => `คาถาสลาย · เสีย ${cost} มานา`;
export const damageLabel = event => {
  if (event.phaseGate) return 'ถึงขอบเขตเฟส';
  if (event.amount <= 0) return 'เกราะกันหมด';
  const tag = event.weakness ? ' (จุดอ่อน!)' : event.resisted ? ' (ต้านทาน)' : '';
  return `−${event.actual ?? event.amount} HP${tag}`;
};
export const wardLabel = remaining => remaining > 0 ? 'ติดม่าน · −1 ชั้น' : 'ติดม่าน · ม่านแตก';

function drawCombatSprite(ctx, sheet, progress, x, y, scale) {
  if (!sheet.image?.complete || !sheet.image.naturalWidth) return false;
  const { width, height, columns, frames, pivotX, pivotY } = sheet;
  const index = Math.min(frames - 1, Math.floor(progress * frames));
  ctx.drawImage(sheet.image, (index % columns) * width, Math.floor(index / columns) * height, width, height,
    Math.round(x - pivotX * scale), Math.round(y - pivotY * scale), Math.round(width * scale), Math.round(height * scale));
  return true;
}
const ELEMENT_IMPACT = Object.freeze({
  fire: {
    core: '#fff7d6',
    primary: '#ff7722',
    secondary: '#e63917',
    rim: '#ffad42',
  },
  ice: {
    core: '#f2ffff',
    primary: '#29d6ff',
    summonTint: '#9ceeff',
    secondary: '#0077c2',
    rim: '#a6f4ff',
  },
  lightning: {
    core: '#ffffff',
    primary: '#ffe53b',
    secondary: '#9b5de5',
    rim: '#fff699',
  },
  earth: {
    core: '#fff2cf',
    primary: '#c9944c',
    secondary: '#6b4725',
    rim: '#e8c17d',
  },
  water: {
    core: '#ebffff',
    primary: '#3cb9f5',
    summonTint: '#387dea',
    secondary: '#175a94',
    rim: '#8ee3ff',
  },
  wind: {
    core: '#f3fff6',
    primary: '#86e3b6',
    secondary: '#2d7f6e',
    rim: '#c2fae0',
  },
  blast: {
    core: '#fff8db',
    primary: '#ff5719',
    secondary: '#c62828',
    rim: '#ffb74d',
  },
  ward: {
    core: '#f9eeff',
    primary: '#c77dff',
    secondary: '#7b2cbf',
    rim: '#e0aaff',
  },
  akki: {
    core: '#fff6b7', primary: '#ff5741', secondary: '#a32251', rim: '#ffad69',
    summonTint: '#ee3050', summonMark: ['..+..', '..#+.', '.+##.', '+###+', '.+#+.'],
  },
  heman: {
    core: '#e7f1ff', primary: '#7aa8ff', secondary: '#4a50be', rim: '#9ed8ff',
    summonTint: '#8b92ff', summonMark: ['+.+.+', '.###.', '+###+', '.###.', '+.+.+'],
  },
  asani: {
    core: '#fff2ff', primary: '#dba1ff', secondary: '#7934ca', rim: '#ffda98',
    summonTint: '#bd6bff', summonMark: ['..+#.', '.+#..', '.##+.', '..#+.', '.#+..'],
  },
  pathaphi: {
    core: '#fff3c4', primary: '#e0a84d', secondary: '#74481e', rim: '#f7d588',
    summonTint: '#af755d', summonMark: ['..+..', '.+#+.', '+###+', '.+#+.', '..+..'],
  },
  wari: {
    core: '#e9ffff', primary: '#44d0ff', secondary: '#14629c', rim: '#a8f2ff',
    summonTint: '#28c7cd', summonMark: ['..+..', '.+#+.', '.###.', '+###+', '.+++.'],
  },
  magma: { core: '#ffed99', primary: '#ff8543', secondary: '#b73e23', rim: '#ffc354' },
  mudmire: { core: '#f5ecd5', primary: '#8b6c42', secondary: '#4e3b20', rim: '#c2a677' },
  dust: { core: '#f7f4ea', primary: '#b8a98a', secondary: '#6b5e43', rim: '#e2d8c3' },
  permafrost: { core: '#eaf6ff', primary: '#6fb2d2', secondary: '#315674', rim: '#b5e1f7' },
  magnet: { core: '#fff0f0', primary: '#e65c7b', secondary: '#5a3d7a', rim: '#9bb8ff' },
  mist: { core: '#f2fff7', primary: '#93dbc6', secondary: '#4e807b', rim: '#c0eade' },
  hail: { core: '#f5fdff', primary: '#b7e9ff', secondary: '#518bcf', rim: '#d0e1ff' },
  monsoon: { core: '#e6ffff', primary: '#3cbcd0', secondary: '#1d5a73', rim: '#88f3ff' },
  shockstream: { core: '#f0ffff', primary: '#4dd2ff', secondary: '#4343a8', rim: '#bfeaff' },
  thunderstorm: { core: '#fcffee', primary: '#abef79', secondary: '#557b9f', rim: '#eaffaa' },
  heatwave: { core: '#fff0d0', primary: '#ff6e30', secondary: '#962015', rim: '#ffb566' },
  chillgale: { core: '#f0faff', primary: '#8cd5e8', secondary: '#3a6b88', rim: '#c8f2ff' },
  plasma: { core: '#ffffff', primary: '#e040fb', secondary: '#7c0099', rim: '#ff80ab' },
  scald: { core: '#fff5f0', primary: '#ff7052', secondary: '#703858', rim: '#ffc0a8' },
  frostvolt: { core: '#f5f0ff', primary: '#a78bfa', secondary: '#4338ca', rim: '#c4b5fd' },
  storm: { core: '#efffe8', primary: '#a7dcc0', secondary: '#4e807b', rim: '#d2f1cf' },
  blackhole: { core: '#f8e0ff', primary: '#bd75fa', secondary: '#46236b', rim: '#d9b1ff' },
  death: { core: '#fff3fa', primary: '#e679af', secondary: '#672245', rim: '#ffacca' },
  meteor: { core: '#fff6cf', primary: '#ff9a50', secondary: '#aa3824', rim: '#ffd263' },
  veil: { core: '#f2ecff', primary: '#b3b1ff', secondary: '#484893', rim: '#d8d3ff' },
  push: { core: '#f6fbff', primary: '#9cd8f4', secondary: '#457699', rim: '#d9f2ff' },
  pull: { core: '#f3ecff', primary: '#a87dff', secondary: '#4c328a', rim: '#d6beff' },
  shield: { core: '#eefcff', primary: '#7be7ff', secondary: '#2f80ab', rim: '#b9f6ff' },
  dispel: { core: '#fffdf2', primary: '#ffe078', secondary: '#9f6a20', rim: '#fff2b8' },
  seal: { core: '#f5edff', primary: '#c18bff', secondary: '#59338e', rim: '#e4c9ff' },
  physical: { core: '#fff7e8', primary: '#e3c089', secondary: '#7a5837', rim: '#ffe3b3' },
  vayu: {
    core: '#f3fff3', primary: '#94e7ae', secondary: '#398d82', rim: '#c8f9c0',
    summonTint: '#65d56e', summonMark: ['..+++', '.+#..', '+###+', '...#+', '.+++.'],
  },
});
const normalizeElement = elem => (Array.isArray(elem) ? elem[0] : elem);
const elementColor = Object.fromEntries(Object.entries(ELEMENT_IMPACT).map(([id, palette]) => [id, palette.primary]));
const fusedSummonMarks = {
  magma:      ['..++...', '...##..', '.###++.', '+##.##.', '.+...#+'],
  mudmire:    ['....+..', '..##...', '.####+.', '+##..##', '..+++..'],
  dust:       ['...++..', '.###...', '+..###+', '...##..', '.++....'],
  permafrost: ['...#...', '..#+#..', '+#..##.', '.##+#.+', '..+#...'],
  magnet:     ['.#+.+#.', '+##.##+', '.#...#.', '.##.##.', '...+...'],
  mist:       ['..+++..', '.##..++', '...###.', '+##....', '..+##+.'],
  hail:       ['.+...+.', '..#.#..', '.#+#..+', '+..##..', '..+..#.'],
  monsoon:    ['..###+.', '.##...+', '+#..##.', '.#...#+', '..###..'],
  shockstream:['...#+..', '..##...', '.+####.', '....##+', '..##+..'],
  thunderstorm:['..++##.', '.###...', '+##.##+', '...##..', '..#+...'],
  heatwave:   ['.+..#+.', '..##.#.', '.##.##+', '+#..##.', '.+##+..'],
  chillgale:  ['...#..+', '.##+##.', '+..#...', '.##+##+', '...#...'],
  plasma:     ['..#..+.', '.+###..', '##+.+##', '..###+.', '.+..#..'],
  scald:      ['..#..+.', '.#+.#..', '.#..#+.', '..##...', '+####+.'],
  frostvolt:  ['...##..', '..##.+.', '.+####+', '...##..', '..##...'],
};
const fusedSummonPalettes = new Map(Object.entries(FUSION_COMPONENTS).map(([id, [base, accent]]) => {
  const body = ELEMENT_IMPACT[base];
  const mark = ELEMENT_IMPACT[accent];
  return [id, {
    ...ELEMENT_IMPACT[id],
    summonTint: body.summonTint ?? body.primary,
    summonMark: fusedSummonMarks[id],
    markColors: { '#': mark.rim, '+': mark.primary },
  }];
}));
const fusionSummonPalettesV2 = new Map(Object.entries(FUSION_SUMMON_PALETTES).map(([id, palette]) => [
  id, Object.freeze({ ...palette, summonMark: fusedSummonMarks[id] }),
]));
const fusionSummonPalette = (element, visuals) => visuals?.v2 ? fusionSummonPalettesV2.get(element) : undefined;
const summonBodyPalettes = new Map(Object.entries(SUMMON_BODY_PALETTES).map(([id, ramp]) => [
  id, Object.freeze({ ...ELEMENT_IMPACT[id], ...ramp }),
]));
elementColor['akki-blast'] = elementColor.akki;
export const vfxScale = source => (source?.grand ? 5 : source?.large ? 2 : 1);

export const NORMAL_SUMMON_ANCHOR = Object.freeze({ x: 88, baseline: 147 });
export const GRAND_SUMMON_ANCHOR = Object.freeze({ x: 78, baseline: 143 });

export function getSummonAnchor(summon, options) {
  const grand = Boolean(summon?.isGrand && Object.hasOwn(SUMMON_ART, summon?.creatureId));
  const base = grand ? GRAND_SUMMON_ANCHOR : NORMAL_SUMMON_ANCHOR;
  const offset = resolveCreatureOffset(summon?.creatureId, grand, options);
  return offset.x || offset.baseline
    ? { x: base.x + offset.x, baseline: base.baseline + offset.baseline }
    : base;
}

export function getSummonBounds(summon, options = {}) {
  const { x, baseline } = getSummonAnchor(summon, options);
  const cid = summon?.creatureId;
  const art = resolveSummonArt(cid, options);
  if (!art) {
    return { x, baseline, left: x - 12, right: x + 12, top: baseline - 24, bottom: baseline, width: 24, height: 24, isGrand: false };
  }
  const grand = Boolean(summon?.isGrand);
  const scale = resolveCreatureScale(cid, grand, art, options);
  const width = Math.round(art.width * scale);
  const height = Math.round(art.height * scale);
  const lift = Math.min(Math.round(art.lift * scale), Math.max(0, baseline - height - 6));
  const left = x - Math.floor(width / 2);
  const top = baseline - height - lift;
  return { x, baseline, left, right: left + width, top, bottom: top + height, width, height, isGrand: grand };
}

export function getSummonHudLayout(summon, options = {}) {
  const bounds = getSummonBounds(summon, options);
  const gap = bounds.isGrand ? 5 : 10;
  const aboveY = Math.max(4, bounds.top - gap);
  const sideX = Math.min(240, bounds.right + 6);
  const sideY = Math.max(6, Math.min(96, bounds.top));
  return {
    bounds,
    placement: bounds.top < 46 ? 'side' : 'above',
    aboveX: Number((bounds.x / 3.2).toFixed(3)),
    aboveY: Number((aboveY / 1.8).toFixed(3)),
    sideX: Number((sideX / 3.2).toFixed(3)),
    sideY: Number((sideY / 1.8).toFixed(3)),
  };
}

let relicAtlas;

function drawPracticeTarget(g, x, hurt) {
  g.save();
  g.translate(Math.round(x) + (hurt ? 2 : 0), 146);
  const bar = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x,y,w,h); };
  bar('#261426',-14,-4,28,5);
  bar('#cb8148',-11,-4,22,2);
  bar('#452132',-4,-45,8,42);
  bar('#ffbd69',-2,-44,3,39);
  bar('#48213a',-19,-28,38,6);
  bar('#b6753d',-18,-27,36,3);
  for (const [r, color] of [[15,'#281427'],[13,'#c76d32'],[11,'#ffdfa2'],[8,'#aa2843'],[5,'#fff7bc'],[3,hurt?'#fff':'#ef4d38']]) {
    for (let y=-r; y<=r; y++) {
      const w = Math.round(Math.sqrt(r*r-y*y));
      bar(color,-w,y-31,w*2+1,1);
    }
  }
  g.restore();
}

export class Battlefield {
  constructor(canvas, settings, summonVisuals, bossVisuals = null) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false });
    this.hpNumbersInHud = Boolean(canvas.closest?.('.battle-scene'));
    this.settings = settings; this.state = null; this.target = null; this.events = []; this.started = 0; this.duration = 0;
    this.summonVisuals = summonVisuals;
    this.bossVisuals = bossVisuals;
    this.enemyArtV2 = summonVisuals?.enemyArtV2 !== false && bossVisuals?.enemyArtV2 !== false;
    this.spriteArt = loadSpriteArt();
    if (this.enemyArtV2) loadReviewedEnemyArt();
    loadCombatVfx();
    if (!relicAtlas) {
      relicAtlas = new Image();
      relicAtlas.src = new URL('../assets/relic-sprites.png', import.meta.url).href;
    }
    this.background = document.createElement('canvas'); this.background.width = 320; this.background.height = 180;
    const backgroundContext = this.background.getContext('2d');
    this.paintRoom(backgroundContext);
    const backdrop = new Image();
    backdrop.onload = () => {
      backgroundContext.imageSmoothingEnabled = false;
      backgroundContext.drawImage(backdrop, 0, 0, this.background.width, this.background.height);
    };
    backdrop.src = new URL('../assets/library-tower.png', import.meta.url).href;
    this.lastFrame = 0;
    this.frame = now => {
      if (!document.hidden && this.canvas.offsetParent !== null && now - this.lastFrame >= (this.events.length ? 25 : this.settings.reducedMotion ? 150 : 33)) { this.draw(now); this.lastFrame = now; }
      this.raf = requestAnimationFrame(this.frame);
    };
    this.raf = requestAnimationFrame(this.frame);
  }
  set(state, target) {
    this.state = state;
    this.target = target;
    const floorInfo = state ? getFloorInfo(state.room, state.rooms?.length) : null;
    const floor = floorInfo?.floor ?? 0;
    this.towerBackground = this.canvas.id === 'home-canvas' ? null : towerBackgroundKey(floorInfo, state?.rift);
    this.riftArt = getRiftBackground(state?.rift);
    if (state?.rift?.type === 'gear') loadGearRiftActors();
    this.towerBackdrop = this.riftArt ? loadRiftBackground(this.riftArt) : loadTowerBackground(this.towerBackground);
    if (floor !== this.artFloor) {
      this.artFloor = floor;
      this.enemyPalette = towerArtPalette(floor, C);
      this.alternateEnemyPalette = towerArtPalette(floor, C, true);
    }
    this.alternateEnemyIds = new Set();
    const seenKinds = new Set();
    for (const enemy of state?.enemies ?? []) {
      if (seenKinds.delete(enemy.kind)) this.alternateEnemyIds.add(enemy.id);
      else seenKinds.add(enemy.kind);
    }
    if (state && !this.settings.reducedMotion && ['battle-canvas', 'lab-canvas'].includes(this.canvas.id)) {
      for (const sheet of Object.values(combatSpriteSheets)) {
        sheet.image ??= new Image();
        if (!sheet.image.src) sheet.image.src = new URL(`../assets/pixelfx/${sheet.file}`, import.meta.url).href;
      }
    }
    if (state?.player.words?.includes('beam') && !this.settings.reducedMotion) {
      for (const element of ['fire', 'ice', 'lightning']) {
        if (!state.player.words.includes(element) || arcaneBeamSheets.has(element)) continue;
        const sheet = new Image();
        sheet.src = new URL(`../assets/pixelfx/arcane-beam-${element}.png`, import.meta.url).href;
        arcaneBeamSheets.set(element, sheet);
      }
    }
  }
  animate(combatEvents, onEvent, onComplete = null) {
    const grouped = [];
    for (let i = 0; i < combatEvents.length; i++) {
      const event = markBlackholeVfx(combatEvents[i], this.settings.reducedMotion);
      const next = combatEvents[i + 1];
      if (event.type === 'status' && event.status === 'burn' && event.tick
        && next?.type === 'damage' && next.target === event.target) {
        grouped.push({ ...next, statusTick: 'burn' });
        i++;
      } else if (['projectile', 'chain-lightning', 'magma-erupt', 'summon_strike', 'summon_counter', 'wall-slam', 'prism-shatter'].includes(event.type)
        && !event.blocked && next?.type === 'damage' && next.target === event.target) {
        grouped.push({ ...event, damage: next });
        i++;
      } else if (event.type === 'blast') {
        const hits = [];
        // The simulator emits each blast target's damage followed by any statuses.
        const end = i + (event.effectCount ?? 0);
        while (i < end) {
          const effect = combatEvents[++i];
          if (effect.type === 'damage') hits.push({ damage: effect, statuses: [] });
          else hits.at(-1).statuses.push(effect);
        }
        grouped.push({ ...event, hits });
      } else {
        grouped.push(event);
      }
    }
    const events = [];
    const consumed = new Set();
    for (let i = 0; i < grouped.length; i++) {
      if (consumed.has(i)) continue;
      const ev = grouped[i];
      if (ev.waveRound !== undefined) {
        let end = i + 1;
        while (grouped[end]?.waveRound === ev.waveRound) end++;
        const waveEvents = grouped.slice(i, end).map(effect => ({ ...effect }));
        const waveHits = waveEvents.filter(effect => effect.type === 'projectile' && effect.form === 'wave');
        if (waveHits.length) {
          const leadHit = waveHits.find(hit => !hit.blocked);
          for (const hit of waveHits) hit.waveFollowup = hit !== leadHit;
          events.push({ ...waveHits[0], waveEvents, waveHits, blocked: waveHits.every(hit => hit.blocked) });
          i = end - 1;
          continue;
        }
      }
      if (ev.type === 'projectile' && ev.form === 'spear' && ev.spearPhase === 'front' && ev.spearGroup) {
        let backIdx = -1;
        for (let j = i + 1; j < grouped.length; j++) {
          if (consumed.has(j)) continue;
          const cand = grouped[j];
          if (cand.type === 'projectile' && cand.form === 'spear' && cand.spearPhase === 'pierce' && cand.spearGroup === ev.spearGroup) {
            backIdx = j;
            break;
          }
        }
        if (backIdx !== -1) {
          const backEv = grouped[backIdx];
          let backDispel = null;
          const prevIdx = backIdx - 1;
          if (prevIdx > i && !consumed.has(prevIdx) && grouped[prevIdx].type === 'dispel' && grouped[prevIdx].target === backEv.target) {
            backDispel = grouped[prevIdx];
            consumed.add(prevIdx);
          }
          consumed.add(backIdx);
          events.push({
            ...ev,
            pierceHit: backDispel ? { ...backEv, dispel: backDispel } : backEv,
          });
          continue;
        }
      }
      events.push(ev);
    }
    this.onEvent = onEvent;
    this.onComplete = onComplete;
    this.playedIndex = 0;
    this.events = events;
    this.hasCastGlyph = events.some(event => event.castGlyph);
    this.blessCastIndex = events.findIndex(event => event.type === 'buff' && event.source === 'bless');
    this.started = performance.now();
    this.duration = 0;
    const speed = Math.max(1, Math.min(3, Number(this.settings.combatSpeed) || 1));
    const lastEvent = events.at(-1);
    const victoryHold = Math.round((lastEvent?.type === 'room-clear' ? 900 : 0) / speed);
    const actionEvents = victoryHold ? events.slice(0, -1) : events;
    let scheduledSummon = this.state?.player?.summon || this.state?.summon || null;
    const rawEnds = actionEvents.map(event => {
      const action = ['projectile', 'attack', 'mirror-reflect', 'ember-thorns', 'storm-static', 'nether-curse', 'cosmic-echo', 'blast', 'shield', 'shield-delay', 'fizzle', 'blackhole-open', 'boss-phase', 'timestop', 'ascension', 'ascension-ready', 'summon', 'summon_invoke', 'summon_hit', 'summon_strike', 'summon_relay', 'summon_counter', 'summon_break', 'summon_rebirth'].includes(event.type)
        || Boolean(event.specialBoss && event.type === 'charge');
      const ultBonus = (event.ultimate && event.type === 'attack') ? 180 : event.type === 'boss-phase' ? 280 : 0;
      const wardHold = event.type === 'projectile' && event.blocked ? 160 : 0;
      const eventSummon = event.type === 'summon_counter'
        ? scheduledSummon
        : event.type === 'summon_strike' && (!event.creature || event.creature === scheduledSummon?.creatureId)
          ? scheduledSummon
          : null;
      const summonAttack = this.summonVisuals?.summonAttackV2 && eventSummon
        && ['summon_strike', 'summon_counter'].includes(event.type);
      const baseStep = this.settings.reducedMotion
        ? (action ? 200 : 110)
        : summonAttack ? (eventSummon.isGrand ? 1500 : 1100) : (action ? 520 : 260) + wardHold + ultBonus;
      const buffVfxTime = event.type === 'buff' && event.castGlyph ? 560 : null;
      const statusVfxTime = !this.settings.reducedMotion && event.type === 'status'
        && ['burn', 'wet', 'chill', 'freeze'].includes(event.status) ? 380 : null;
      this.duration += Math.round((buffVfxTime ?? statusVfxTime ?? approvedSpellVfxTime(event) ?? baseStep) / speed);
      if (event.type === 'summon_invoke') {
        scheduledSummon = { creatureId: event.creature, isGrand: Boolean(event.isGrand) };
      } else if (['summon_break', 'summon_depart', 'phoenix_revive', 'cheat_death'].includes(event.type)) {
        scheduledSummon = null;
      }
      return this.duration;
    });
    this.rebirthPlan = null;
    this.rebirthSnapshotCache = null;
    this.councilSnapshotCache = null;
    this.swapSnapshotCache = null;
    this.presentedTurn = this.state?.turn ?? 1;
    const rebirthIndex = isFloor100BossRoomV2(this.state, this.bossVisuals)
      ? actionEvents.findIndex(e => e.type === 'boss-phase' && e.sourceKind === 'eternity_reborn' && e.phase === 3 && e.mode === 'reborn')
      : -1;
    if (rebirthIndex >= 0) {
      const steps = rawEnds.map((end, i) => end - (rawEnds[i - 1] ?? 0));
      const minDuration = Math.round((this.settings.reducedMotion ? 500 : 1500) / speed);
      const maxDuration = Math.round((this.settings.reducedMotion ? 1200 : 3400) / speed);
      const plan = reserveRebirthTimeline(steps, rebirthIndex, {
        speed,
        reducedMotion: Boolean(this.settings.reducedMotion),
        minDuration,
        maxDuration,
      });
      this.eventEnds = plan.eventEnds;
      this.duration = plan.duration;
      this.rebirthPlan = { index: rebirthIndex, timing: plan.timing };
    } else if (this.settings.reducedMotion && this.duration > 0) {
      const minDuration = Math.round(500 / speed);
      const maxDuration = Math.round(1200 / speed);
      if (this.duration > maxDuration) {
        const scale = maxDuration / this.duration;
        this.eventEnds = rawEnds.map(end => Math.round(end * scale));
        this.duration = maxDuration;
      } else if (this.duration < minDuration) {
        const scale = minDuration / this.duration;
        this.eventEnds = rawEnds.map(end => Math.round(end * scale));
        this.duration = minDuration;
      } else {
        this.eventEnds = rawEnds;
      }
    } else {
      this.eventEnds = rawEnds;
    }
    if (victoryHold) {
      this.duration += victoryHold;
      this.eventEnds.push(this.duration);
    }
    this.buildSnapshots();
    return this.duration;
  }
  buildSnapshots() {
    const enemies = this.state?.enemies ?? [];
    const basePositions = this.positions();
    let curProtection = shieldProtection(this.state?.player.shield);
    const curPositions = [...basePositions];
    const killedInBatch = new Set();
    let hasNetherPhase2Event = false;
    let hasNetherPurgeEvent = false;
    let hasEternityPhase2Event = false;
    let rebirthEvent = null;
    for (const ev of this.events) {
      for (const effect of ev.waveEvents ?? [ev]) {
        if ((effect.killed || effect.damage?.killed) && effect.target) killedInBatch.add(effect.target);
      }
      if (ev.pierceHit && (ev.pierceHit.killed || ev.pierceHit.damage?.killed) && ev.pierceHit.target) killedInBatch.add(ev.pierceHit.target);
      if (ev.type === 'blast' && Array.isArray(ev.hits)) {
        for (const h of ev.hits) if (h.damage?.killed && h.damage.target) killedInBatch.add(h.damage.target);
      }
      if (ev.type === 'boss-phase' && ev.sourceKind === 'nether_dread_lord' && ev.phase === 2) {
        hasNetherPhase2Event = true;
        if (Array.isArray(ev.sacrificedIds)) for (const id of ev.sacrificedIds) killedInBatch.add(id);
      }
      if (ev.type === 'boss-phase' && ev.sourceKind === 'eternity_overlord' && ev.phase === 2) {
        hasEternityPhase2Event = true;
        if (Array.isArray(ev.absorbedIds)) for (const id of ev.absorbedIds) killedInBatch.add(id);
      }
      if (ev.type === 'boss-phase' && ev.sourceKind === 'eternity_reborn' && ev.phase === 3) {
        rebirthEvent = ev;
      }
      if (ev.type === 'nether-purge' && ev.targetKind === 'nether_dread_lord') {
        hasNetherPurgeEvent = true;
      }
    }
    const curDead = new Set(enemies.filter(e => e.hp <= 0 && !killedInBatch.has(e.id)).map(e => e.id));
    const netherBoss = enemies.find(e => e.kind === 'nether_dread_lord');
    let curNetherPhase = hasNetherPhase2Event ? 1 : (this.state?.netherPhase ?? 1);
    let curNetherPurged = hasNetherPurgeEvent
      ? false
      : Boolean(netherBoss && (netherBoss.netherPurgeUntil ?? 0) >= (this.state?.turn ?? 0));
    let curEternityPhase = hasEternityPhase2Event
      ? 1
      : rebirthEvent
        ? (rebirthEvent.outgoingBoss?.eternityPhase ?? 2)
        : (this.state?.eternityPhase ?? 1);
    let lastBrokenPillarId = null;
    const curWards = Object.fromEntries(enemies.map(e => [e.id, e.ward]));
    const frozen = new Map(enemies.filter(e => e.freeze > 0).map(e => [e.id, e.freeze]));
    const recordFreeze = event => {
      if (event.type === 'status' && event.status === 'freeze') {
        frozen.set(event.target, Math.max(1, frozen.get(event.target) ?? 0));
      } else if (event.type === 'frozen') {
        const remaining = (frozen.get(event.source) ?? 1) - 1;
        if (remaining) frozen.set(event.source, remaining);
        else frozen.delete(event.source);
      }
    };
    const oldPuddles = new Set(this.state?.magmaPuddles);
    const newPuddles = new Set();
    let oldBlackhole = this.state?.blackhole;
    let newBlackhole;
    const initialSummon = this.state?.player?.summon || this.state?.summon;
    let curSummon = initialSummon && initialSummon.hp > 0 ? { ...initialSummon } : null;
    const deathStartMs = {};
    this.snapshots = [];
    this.contacts = [];
    for (let i = 0; i <= this.events.length; i++) {
      this.snapshots.push({
        positions: [...curPositions],
        dead: new Set(curDead),
        protection: curProtection,
        wards: { ...curWards },
        frozen: new Map(frozen),
        puddles: new Set([...oldPuddles, ...newPuddles]),
        blackholes: new Map([oldBlackhole, newBlackhole].filter(Boolean).map(well => [well.slot, well])),
        summon: curSummon ? { ...curSummon } : null,
        netherPhase: curNetherPhase,
        netherPurged: curNetherPurged,
        eternityPhase: curEternityPhase,
        lastBrokenPillarId,
      });
      const frame = this.events[i];
      if (!frame) break;
      const start = this.eventStart(i);
      const contact = start + this.eventContactDelay(i);
      for (const ev of frame.waveEvents ?? [frame]) {
        recordFreeze(ev);
        if (ev.type === 'projectile' && ev.form === 'spear' && ev.pierceHit) {
          const duration = this.eventEnds[i] - start;
          const frontIdx = enemies.findIndex(enemy => enemy.id === ev.target);
          const backIdx = enemies.findIndex(enemy => enemy.id === ev.pierceHit.target);
          const frontBaseX = curPositions[frontIdx] ?? 180;
          const backBaseX = curPositions[backIdx] ?? Math.min(290, frontBaseX + 36);
          const frontMetrics = enemies[frontIdx] ? this.getEnemyVisualMetrics(enemies[frontIdx], frontBaseX, 146, 0) : null;
          const backMetrics = enemies[backIdx] ? this.getEnemyVisualMetrics(enemies[backIdx], backBaseX, 146, 0) : null;
          const frontWardCenter = frontMetrics ? frontMetrics.ward.centerX : frontBaseX;
          const frontWardW = frontMetrics ? frontMetrics.ward.width : this.enemyWardWidth(enemies[frontIdx]);
          const frontTargetX = ev.blocked && enemies[frontIdx]
            ? frontWardCenter - frontWardW / 2 + 3
            : (frontMetrics ? frontMetrics.chest.x : frontBaseX);
          const backWardCenter = backMetrics ? backMetrics.ward.centerX : backBaseX;
          const backWardW = backMetrics ? backMetrics.ward.width : this.enemyWardWidth(enemies[backIdx]);
          const backTargetX = ev.pierceHit.blocked && enemies[backIdx]
            ? backWardCenter - backWardW / 2 + 3
            : (backMetrics ? backMetrics.chest.x : backBaseX);
          const backContactFrac = this.settings.reducedMotion ? 0 : 0.72;
          const frontRatio = Math.max(0.28, Math.min(0.84, (frontTargetX - 76) / Math.max(1, backTargetX - 76)));
          const frontContactFrac = this.settings.reducedMotion ? 0 : backContactFrac * frontRatio;
          ev.frontContactFrac = frontContactFrac;
          ev.backContactFrac = backContactFrac;
          const frontAt = start + duration * frontContactFrac;
          const backAt = start + duration * backContactFrac;
          if (ev.blocked && ev.target) {
            curWards[ev.target] = Math.max(0, (curWards[ev.target] ?? 0) - 1);
            ev.wardRemaining = curWards[ev.target];
          }
          if ((ev.killed || ev.damage?.killed) && ev.target && deathStartMs[ev.target] === undefined) {
            curDead.add(ev.target);
            deathStartMs[ev.target] = frontAt;
            const ke = enemies.find(e => e.id === ev.target);
            if (ke && NETHER_PILLAR_KINDS.includes(ke.kind)) lastBrokenPillarId = ev.target;
          }
          this.contacts.push({ event: { ...ev, pierceHit: undefined }, at: frontAt, index: i });
          if (ev.pierceHit.dispel && ev.pierceHit.target) {
            const dispelEv = ev.pierceHit.dispel;
            curWards[ev.pierceHit.target] = Math.max(0, (curWards[ev.pierceHit.target] ?? 0) - (dispelEv.amount ?? 1));
            dispelEv.wardRemaining = curWards[ev.pierceHit.target];
            const dispelAt = start + duration * Math.max(frontContactFrac + 0.03, backContactFrac - 0.05);
            this.contacts.push({ event: dispelEv, at: dispelAt, index: i });
          }
          if (ev.pierceHit.blocked && ev.pierceHit.target) {
            curWards[ev.pierceHit.target] = Math.max(0, (curWards[ev.pierceHit.target] ?? 0) - 1);
            ev.pierceHit.wardRemaining = curWards[ev.pierceHit.target];
          }
          if ((ev.pierceHit.killed || ev.pierceHit.damage?.killed) && ev.pierceHit.target && deathStartMs[ev.pierceHit.target] === undefined) {
            curDead.add(ev.pierceHit.target);
            deathStartMs[ev.pierceHit.target] = backAt;
            const ke = enemies.find(e => e.id === ev.pierceHit.target);
            if (ke && NETHER_PILLAR_KINDS.includes(ke.kind)) lastBrokenPillarId = ev.pierceHit.target;
          }
          this.contacts.push({ event: { ...ev.pierceHit, spearPierceSilentLaunch: true }, at: backAt, index: i });
        } else {
          if ((ev.killed || ev.damage?.killed) && ev.target && deathStartMs[ev.target] === undefined) {
            curDead.add(ev.target);
            deathStartMs[ev.target] = contact;
            const killedEnemy = enemies.find(e => e.id === ev.target);
            if (killedEnemy && NETHER_PILLAR_KINDS.includes(killedEnemy.kind)) lastBrokenPillarId = ev.target;
          }
          if (ev.type === 'boss-phase' && ev.sourceKind === 'nether_dread_lord' && ev.phase === 2) {
            curNetherPhase = 2;
            if (ev.mode === 'sacrifice' && Array.isArray(ev.sacrificedIds)) {
              for (const id of ev.sacrificedIds) {
                curDead.add(id);
                if (deathStartMs[id] === undefined) deathStartMs[id] = start;
              }
            }
          }
          if (ev.type === 'boss-phase' && ev.sourceKind === 'eternity_overlord' && ev.phase === 2) {
            curEternityPhase = 2;
            if (Array.isArray(ev.absorbedIds)) {
              for (const id of ev.absorbedIds) {
                curDead.add(id);
                if (deathStartMs[id] === undefined) deathStartMs[id] = start;
              }
            }
          }
          if (ev.type === 'boss-phase' && ev.sourceKind === 'eternity_reborn' && ev.phase === 3) {
            curEternityPhase = 3;
          }
          if (ev.type === 'nether-purge' && ev.targetKind === 'nether_dread_lord') {
            curNetherPurged = true;
          }
          if (ev.type === 'push') {
            const idx = enemies.findIndex(enemy => enemy.id === ev.target);
            if (idx >= 0) curPositions[idx] = this.enemyX(enemies[idx], ev.slot);
          }
          if (ev.type === 'swap') {
            const source = enemies.findIndex(enemy => enemy.id === ev.source);
            const target = enemies.findIndex(enemy => enemy.id === ev.target);
            if (source >= 0) curPositions[source] = this.enemyX(enemies[source], ev.sourceSlot);
            if (target >= 0) curPositions[target] = this.enemyX(enemies[target], ev.slot);
          }
          if (ev.type === 'magma-puddle') newPuddles.add(ev.slot);
          if (ev.type === 'magma-erupt') oldPuddles.delete(ev.slot);
          if (ev.type === 'blackhole-open') newBlackhole = ev;
          if (ev.type === 'blast' && ev.element === 'blackhole') oldBlackhole = undefined;
          if ((ev.type === 'dispel' || (ev.type === 'projectile' && ev.blocked)) && ev.target) {
            const removed = ev.type === 'dispel' ? ev.amount : 1;
            curWards[ev.target] = Math.max(0, (curWards[ev.target] ?? 0) - removed);
            ev.wardRemaining = curWards[ev.target];
          }
          const contactAt = (this.rebirthPlan && i === this.rebirthPlan.index)
            ? start + this.rebirthPlan.timing.collapseMs + this.rebirthPlan.timing.emptyMs
            : contact;
          this.contacts.push({ event: ev, at: contactAt, index: i });
        }
        if (ev.type === 'blast') {
          const centerIndex = enemies.findIndex(enemy => enemy.id === ev.target);
          const center = this.blastX(ev, enemies[centerIndex], curPositions[centerIndex] ?? 230);
          const duration = this.eventEnds[i] - start;
          for (const hit of ev.hits) {
            const index = enemies.findIndex(enemy => enemy.id === hit.damage.target);
            hit.x = curPositions[index] ?? center;
            hit.labelLift = index % 2 === 1 ? 14 : 0;
            hit.arrival = approvedSpellVfxContact(ev, this.blastArrival(hit.x, center));
          }
          ev.hits.sort((a, b) => a.arrival - b.arrival);
          for (const { damage, statuses, arrival } of ev.hits) {
            const at = frame.waveEvents ? contact : start + duration * arrival;
            this.contacts.push({ event: damage, at, index: i });
            for (const status of statuses) {
              recordFreeze(status);
              this.contacts.push({ event: status, at, index: i });
            }
            if (damage.killed) {
              curDead.add(damage.target);
              deathStartMs[damage.target] = at;
              const ke = enemies.find(e => e.id === damage.target);
              if (ke && NETHER_PILLAR_KINDS.includes(ke.kind)) lastBrokenPillarId = damage.target;
            }
          }
        }
        if (ev.type === 'shield') curProtection = ev.protection ?? ev;
        else if (ev.type === 'brace') curProtection = ev.protection;
        else if (ev.type === 'attack' || ev.type === 'mirror-reflect' || ev.type === 'ember-thorns' || ev.type === 'storm-static' || ev.type === 'nether-curse' || ev.type === 'cosmic-echo') curProtection = ev.protection;
        else if (ev.type === 'blast' && ev.protection) curProtection = ev.protection;
        if (ev.type === 'summon_invoke') {
          curSummon = {
            creatureId: ev.creature,
            name: ev.name || ev.creature,
            element: ev.element,
            isGrand: Boolean(ev.isGrand),
            hp: ev.hp,
            maxHp: ev.maxHp ?? ev.hp,
            armor: ev.armor ?? 0,
            ward: ev.ward ?? 0,
            counter: ev.counter ?? 0,
            strike: ev.strike ?? 0,
            aoeIntercept: Boolean(ev.aoeIntercept),
          };
        } else if (ev.type === 'summon_hit' && curSummon) {
          curSummon = {
            ...curSummon,
            hp: Math.max(0, ev.hpRemaining ?? (curSummon.hp - (ev.damage ?? 0))),
          };
        } else if (ev.type === 'ward_absorb' && ev.target === 'summon' && curSummon) {
          curSummon = { ...curSummon, ward: Math.max(0, (curSummon.ward ?? 0) - 1) };
        } else if (ev.type === 'summon_rebirth' && curSummon) {
          curSummon = { ...curSummon, hp: ev.hp ?? Math.ceil((curSummon.maxHp ?? 1) / 2) };
        } else if (['summon_break', 'summon_depart', 'phoenix_revive', 'cheat_death'].includes(ev.type)) {
          curSummon = null;
        }
      }
    }
    this.deathStartMs = deathStartMs;
  }
  eventStart(index) {
    return this.eventEnds[index - 1] ?? 0;
  }
  eventContactDelay(index) {
    if (this.settings.reducedMotion) return 0;
    const event = this.events[index];
    const duration = this.eventEnds[index] - this.eventStart(index);
    if (event.spellVfx === 'death' || event.spellVfx === 'deathDevastation') {
      return duration * approvedSpellVfxContact(event, 0.48);
    }
    if (event.spellVfx === 'detonate' || event.spellVfx === 'detonateAkki' || (event.type === 'blast' && event.target === 'player')) {
      return duration * approvedSpellVfxContact(event, 0.39);
    }
    if (event.spellVfx === 'fillMana' || event.spellVfx === 'fill' || (event.type === 'mana-refund' && event.restored)) {
      return duration * 0.58;
    }
    if (event.type === 'heal') return duration * 0.33;
    if (event.type === 'summon_counter') return duration * 0.32;
    if (event.type === 'summon_strike' || (event.type === 'summon_relay' && event.amount > 0)) return duration * 0.43;
    if (event.type === 'wall-slam') return duration * 0.35;
    if (event.type === 'prism-shatter') return duration * 0.42;
    if (event.type === 'blackhole-open') return duration * 0.42;
    if (event.type === 'buff') return duration * (event.source === 'bless' ? 0.48 : 0.40);
    if (event.type === 'empower') return duration * 0.40;
    if (event.type === 'bless') return duration * 0.48;
    if (event.type === 'damage' && event.reflected) return duration * 0.55;
    const contact = ['projectile', 'mirror-reflect', 'ember-thorns', 'storm-static', 'nether-curse', 'cosmic-echo'].includes(event.type)
      ? 0.65
      : event.type === 'attack' ? ENEMY_ATTACK_CONTACT : 0;
    return duration * contact;
  }
  stop() {
    this.events = [];
    this.duration = 0;
    this.onEvent = null;
    this.onComplete = null;
    this.rebirthPlan = null;
    this.rebirthSnapshotCache = null;
    this.councilSnapshotCache = null;
    this.swapSnapshotCache = null;
    this.shiftCueState = null;
    this.snapshots = null;
    this.contacts = [];
  }
  configure(settings) { this.settings = settings; }
  resolveContextBossArt(kind) {
    return resolveContextBossArt(kind, this.state, this.bossVisuals);
  }
  isFloor100BossRoomV2() {
    return isFloor100BossRoomV2(this.state, this.bossVisuals);
  }
  enemyX(enemy, slot = enemy.slot) {
    if (isFloor100BossRoomV2(this.state, this.bossVisuals)) {
      const soloPhase = (this.state?.eternityPhase ?? 1) >= 2 && this.state.enemies?.length <= 1;
      if (soloPhase) return 224;
      const hasSlot2 = this.state?.enemies?.some(e => e.slot === 2);
      const hasSlot3 = this.state?.enemies?.some(e => e.slot === 3);
      const hasSlot4 = this.state?.enemies?.some(e => e.slot === 4);
      const useFiveSlotSpread = (hasSlot2 && hasSlot3 && (hasSlot4 || slot === 4))
        || (this.state?.enemies?.length ?? 0) >= 5;
      const f100SlotMap = useFiveSlotSpread
        ? { 0: 228, 1: 172, 2: 204, 3: 240, 4: 274 }
        : hasSlot2
          ? { 0: 228, 1: 172, 2: 220, 3: 268 }
          : { 0: 228, 1: 172, 2: 220, 3: 220, 4: 268 };
      if (Object.hasOwn(f100SlotMap, slot)) return f100SlotMap[slot];
      return enemy?.kind === 'eternity_overlord' ? 228 : 220;
    }
    if ((this.state?.room === FLOOR30_BOSS_ROOM || this.state?.room === FLOOR40_BOSS_ROOM || this.state?.room === FLOOR50_BOSS_ROOM || this.state?.room === FLOOR60_BOSS_ROOM || this.state?.room === FLOOR70_BOSS_ROOM || this.state?.room === FLOOR90_BOSS_ROOM) && this.state.enemies?.some(e => resolveContextBossArt(e.kind, this.state, this.bossVisuals) && resolveBossLayer(e.kind, this.bossVisuals) === 'rear')) {
      const mode = this.bossVisuals?.rearFormation ?? 'B';
      const isF50 = this.state?.room === FLOOR50_BOSS_ROOM;
      const isF60OrF70 = this.state?.room === FLOOR60_BOSS_ROOM || this.state?.room === FLOOR70_BOSS_ROOM;
      const isF90 = this.state?.room === FLOOR90_BOSS_ROOM;
      const map = isF90
        ? { boss: 226, m0: 172, m1: 220, m2: 268 }
        : isF60OrF70
          ? { boss: 228, m0: 172, m1: 220, m2: 268 }
        : isF50
          ? { boss: 226, m0: 172, m1: 220, m2: 268 }
          : mode === 'A'
            ? { boss: 244, m0: 167, m1: 208 }
            : mode === 'C'
              ? { boss: 225, m0: 190, m1: 260 }
              : { boss: 230, m0: 195, m1: 260 };
      if (enemy && resolveContextBossArt(enemy.kind, this.state, this.bossVisuals) && resolveBossLayer(enemy.kind, this.bossVisuals) === 'rear') return map.boss;
      const minions = this.state.enemies.filter(e => !resolveContextBossArt(e.kind, this.state, this.bossVisuals) || resolveBossLayer(e.kind, this.bossVisuals) !== 'rear');
      const mIdx = minions.findIndex(e => (enemy?.id !== undefined && e.id === enemy.id) || e.slot === slot);
      if (mIdx === 0) return map.m0;
      if (mIdx === 1) return map.m1;
      if (mIdx === 2 && map.m2 !== undefined) return map.m2;
    }
    if (this.state?.room === FLOOR80_BOSS_ROOM && enemy?.kind === 'abyssal_cthulhu' && resolveBossArt('abyssal_cthulhu', this.bossVisuals)) {
      return 216;
    }
    if (isEternityAvatarRoom(this.state, this.bossVisuals)) {
      // Keep the avatar and its two escorts legible as separate targets.
      if (this.state.enemies.length === 1 && slot === 0) return 206;
      return [145, 201, 254, 266, 277][slot] ?? (126 + slot * 41);
    }
    if (this.state?.room >= FLOOR21_START_ROOM) return 126 + slot * 41;
    if (LARGE_BOSS_KINDS.has(enemy.kind)) return 235 + slot * 10;
    return this.state?.enemies.length === 1 ? 216 + slot * 17 : 149 + slot * 33;
  }
  positions() {
    return this.state?.enemies.map(enemy => this.enemyX(enemy)) ?? [];
  }
  puddleX(slot) {
    const enemy = this.state.enemies.find(candidate => candidate.slot === slot) ?? this.state.enemies[0];
    return this.enemyX(enemy, slot);
  }
  blastX(event, enemy, targetX) {
    if (event?.target === 'player') return 51;
    if (event?.element === 'blackhole' && event.originSlot !== undefined) return this.puddleX(event.originSlot);
    return enemy && event?.originSlot !== undefined ? this.enemyX(enemy, event.originSlot) : targetX;
  }
  drawBossLocalEffects(effects, metrics, now, partStates = null) {
    if (!effects?.length || !metrics) return;
    const resolvePt = (anchorKey, partKey, dx = 0, dy = 0) => {
      const pt = metrics[anchorKey];
      if (!pt) return null;
      const ps = partKey ? partStates?.[partKey] : null;
      return {
        x: Math.round(pt.x + (ps?.dx ?? 0) + dx),
        y: Math.round(pt.y + (ps?.dy ?? 0) + dy),
      };
    };
    for (const fx of effects) {
      if (fx.type === 'groundShadow') {
        this.pixelEllipse(metrics.ground.x, 146, fx.rx ?? 18, fx.ry ?? 3, fx.color ?? C[fx.colorIndex ?? 0], false);
      } else if (fx.type === 'groundSpark') {
        this.pixelDiamond(metrics.ground.x + (fx.dx ?? 0), fx.y ?? 145, fx.radius ?? 1, fx.color ?? C[fx.colorIndex ?? 27], fx.coreColor ?? C[fx.coreIndex ?? 9]);
      } else if (fx.type === 'anchorBolt') {
        const pt = resolvePt(fx.anchor, fx.part);
        if (pt) {
          this.pixelBolt(pt.x + (fx.dx1 ?? 0), pt.y + (fx.dy1 ?? 0), pt.x + (fx.dx2 ?? 0), pt.y + (fx.dy2 ?? 0), fx.seed ?? now * 0.05, fx.color ?? C[fx.colorIndex ?? 27], fx.coreColor ?? C[fx.coreIndex ?? 9]);
        }
      } else if (fx.type === 'linkBolt') {
        const a = resolvePt(fx.from, fx.fromPart, fx.dx1 ?? 0, fx.dy1 ?? 0);
        const b = resolvePt(fx.to, fx.toPart, fx.dx2 ?? 0, fx.dy2 ?? 0);
        if (a && b) {
          this.pixelBolt(a.x, a.y, b.x, b.y, fx.seed ?? now * 0.06, fx.color ?? C[fx.colorIndex ?? 27], fx.coreColor ?? C[fx.coreIndex ?? 9]);
        }
      } else if (fx.type === 'orbitDiamonds') {
        for (const key of fx.anchors ?? []) {
          const anchor = metrics[key];
          if (!anchor) continue;
          const count = fx.count ?? 3;
          for (let i = 0; i < count; i++) {
            const ang = now / (fx.speed ?? 240) + i * ((Math.PI * 2) / count);
            const px = Math.round(anchor.x + Math.cos(ang) * (fx.rx ?? 11));
            const py = Math.round(anchor.y + (fx.offsetY ?? 0) + Math.sin(ang) * (fx.ry ?? 7));
            this.pixelDiamond(px, py, i === 0 ? 2 : 1, fx.color ?? C[27], fx.coreColor ?? C[9]);
          }
        }
      } else if (fx.type === 'fateThread') {
        const a = metrics[fx.from];
        const b = metrics[fx.to];
        if (!a || !b) continue;
        const ax = a.x + (fx.dx1 ?? 0);
        const ay = a.y + (fx.dy1 ?? 0);
        const bx = b.x + (fx.dx2 ?? 0);
        const by = b.y + (fx.dy2 ?? 0);
        const steps = 10;
        const g = this.ctx;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const px = Math.round(ax + (bx - ax) * t);
          const py = Math.round(ay + (by - ay) * t + Math.sin(t * Math.PI) * (fx.sag ?? 3));
          const isPulse = !this.settings.reducedMotion && ((i + (fx.phase ?? 0)) % 5 === 0);
          g.fillStyle = isPulse ? (fx.pulseColor ?? '#ffffff') : (fx.color ?? '#d982ff');
          g.fillRect(px, py, 1, 1);
        }
      } else if (fx.type === 'abyssalRift') {
        drawAbyssalRift(this.ctx, {
          kind: 'floor',
          x: metrics.ground.x,
          groundY: 146,
          phase: (now / 2400) + (fx.phaseOffset ?? 0),
          openness: 1,
          reducedMotion: Boolean(fx.reducedMotion || this.settings.reducedMotion),
          width: 320,
          height: 180,
        });
      } else if (fx.type === 'abyssalPulse') {
        const pt = resolvePt(fx.anchor ?? 'chest', fx.part);
        if (pt) {
          const r = Math.max(4, Math.round((fx.rx ?? 12) * (0.75 + 0.25 * Math.sin(now / 120))));
          this.pixelCircle(pt.x, pt.y, r, fx.color ?? '#42f5ff', false, 1);
          this.pixelDiamond(pt.x, pt.y, 3, fx.color ?? '#42f5ff', '#ffffff');
        }
      } else if (fx.type === 'clawSlash') {
        const pt = resolvePt(fx.anchor ?? 'weapon', fx.part);
        if (pt) {
          const p = Math.max(0, Math.min(1, fx.progress ?? 0.5));
          const g = this.ctx;
          for (let i = -1; i <= 1; i++) {
            const sx = Math.round(pt.x - p * 14 + i * 3);
            const sy = Math.round(pt.y - 6 + i * 4 + p * 8);
            g.fillStyle = i === 0 ? (fx.coreColor ?? '#ffffff') : (fx.color ?? '#5ceeff');
            g.fillRect(sx, sy, 8, 2);
          }
        }
      }
    }
  }
  isFloor90NetherActor(kind) {
    return kind === 'nether_dread_lord' || NETHER_PILLAR_KINDS.includes(kind);
  }
  getNetherBossSealAnchor(pillarKind, bossMetrics) {
    if (!bossMetrics) return null;
    if (pillarKind === 'nether_leech_pillar') return bossMetrics.sealLeft ?? bossMetrics.chest;
    if (pillarKind === 'nether_curse_pillar') return bossMetrics.sealCenter ?? bossMetrics.chest;
    if (pillarKind === 'nether_doom_pillar') return bossMetrics.sealRight ?? bossMetrics.chest;
    return bossMetrics.chest;
  }
  getNetherPillarSealAnchor(pillarMetrics) {
    return pillarMetrics ? (pillarMetrics.seal ?? pillarMetrics.head ?? pillarMetrics.bodyCenter) : null;
  }
  drawNetherEncounterChains(positions, dead, playing, elapsed, now) {
    const enemies = this.state?.enemies ?? [];
    const bossIdx = enemies.findIndex(e => e.kind === 'nether_dread_lord');
    if (bossIdx < 0) return;
    const boss = enemies[bossIdx];
    if (!resolveBossArt('nether_dread_lord', this.bossVisuals)) return;
    const bossGone = dead ? dead.has(boss.id) : boss.hp <= 0;
    if (bossGone) return;
    const bossMetrics = this.getEnemyVisualMetrics(boss, positions[bossIdx], 146, 0);
    if (!bossMetrics) return;
    const reduced = Boolean(this.settings.reducedMotion);
    for (let idx = 0; idx < enemies.length; idx++) {
      const pillar = enemies[idx];
      if (!NETHER_PILLAR_KINDS.includes(pillar.kind)) continue;
      if (!resolveBossArt(pillar.kind, this.bossVisuals)) continue;
      const pillarMetrics = this.getEnemyVisualMetrics(pillar, positions[idx], 146, 0);
      if (!pillarMetrics) continue;
      const from = this.getNetherBossSealAnchor(pillar.kind, bossMetrics);
      const to = this.getNetherPillarSealAnchor(pillarMetrics);
      if (!from || !to) continue;
      const pillarGone = dead ? dead.has(pillar.id) : pillar.hp <= 0;
      if (!pillarGone) {
        drawNetherChain(this.ctx, { from, to, phase: reduced ? 0 : now / 1000, sag: 5, reducedMotion: reduced });
      } else if (playing) {
        const deathStart = this.deathStartMs?.[pillar.id];
        if (deathStart !== undefined && elapsed >= deathStart && elapsed - deathStart < 450 && !(this.activeEvent?.type === 'boss-phase' && this.activeEvent?.sourceKind === 'nether_dread_lord')) {
          const bp = Math.max(0, Math.min(0.999, (elapsed - deathStart) / 450));
          drawNetherChain(this.ctx, { from, to, breakProgress: bp, phase: bp, sag: 5, reducedMotion: reduced });
          drawNetherCombat(this.ctx, {
            kind: 'pillar-break',
            source: pillarMetrics.bodyCenter,
            ground: pillarMetrics.ground,
            progress: bp,
            reducedMotion: reduced,
          });
        }
      }
    }
  }
  captureBossActorCanvas(kind, x, baseline = 146, animContext = {}) {
    const bossV2 = resolveContextBossArt(kind, this.state, this.bossVisuals);
    if (!bossV2 || typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 180;
    const snapCtx = canvas.getContext?.('2d');
    if (!snapCtx) return null;
    const bounds = bossV2.opaqueBounds;
    const v2Scale = resolveBossScale(kind, bossV2, this.bossVisuals);
    const offset = resolveBossOffset(kind, this.bossVisuals);
    const centerX = (bounds.minX + bounds.maxX + 1) / 2;
    const v2Left = Math.round(x + offset.x - centerX * v2Scale);
    const v2Top = Math.round(baseline + offset.baseline - (bounds.maxY + 1) * v2Scale);
    const anim = evaluateBossAnimation(bossV2, {
      frame: 0,
      pose: 'idle',
      progress: 0,
      reducedMotion: Boolean(this.settings.reducedMotion),
      now: 0,
      colors: bossV2.colors,
      ...animContext,
    });
    drawBossArt(snapCtx, bossV2, v2Left, v2Top, v2Scale, anim.materialOverrides, anim.partStates);
    return canvas;
  }
  captureBossActorSnapshot(kind, x, baseline = 146, animContext = {}) {
    const bossV2 = resolveContextBossArt(kind, this.state, this.bossVisuals);
    if (!bossV2 || typeof document === 'undefined') return null;
    if (!this._actorSnapCanvas) {
      this._actorSnapCanvas = document.createElement('canvas');
      this._actorSnapCanvas.width = 320;
      this._actorSnapCanvas.height = 180;
    }
    const snapCtx = this._actorSnapCanvas.getContext?.('2d');
    if (!snapCtx || typeof snapCtx.getImageData !== 'function') return null;
    snapCtx.clearRect(0, 0, 320, 180);
    if (this.enemyArtV2 && drawReviewedEnemyArt(snapCtx, kind, x, baseline, { reducedMotion: true })) {
      const img = snapCtx.getImageData(0, 0, 320, 180);
      return { width: img.width, height: img.height, data: img.data, x: 0, y: 0 };
    }
    const bounds = bossV2.opaqueBounds;
    const v2Scale = resolveBossScale(kind, bossV2, this.bossVisuals);
    const offset = resolveBossOffset(kind, this.bossVisuals);
    const centerX = (bounds.minX + bounds.maxX + 1) / 2;
    const v2Left = Math.round(x + offset.x - centerX * v2Scale);
    const v2Top = Math.round(baseline + offset.baseline - (bounds.maxY + 1) * v2Scale);
    const anim = evaluateBossAnimation(bossV2, {
      frame: 0,
      pose: 'idle',
      progress: 0,
      reducedMotion: Boolean(this.settings.reducedMotion),
      now: 0,
      colors: bossV2.colors,
      ...animContext,
    });
    drawBossArt(snapCtx, bossV2, v2Left, v2Top, v2Scale, anim.materialOverrides, anim.partStates);
    const img = snapCtx.getImageData(0, 0, 320, 180);
    return { width: img.width, height: img.height, data: img.data, x: 0, y: 0 };
  }
  getEnemyVisualMetrics(enemy, x, baseline = 146, bob = 0) {
    const bossV2 = enemy ? resolveCanvasBossArt(enemy.kind, this.state, this.bossVisuals) : null;
    if (!bossV2) return null;
    const artKind = bossV2 === ETERNITY_AVATAR_ART ? 'eternity_avatar' : enemy.kind;
    return getBossVisualBounds(artKind, x, baseline, bob, bossV2, this.bossVisuals);
  }
  hitTest(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * 320 / rect.width;
    const y = (clientY - rect.top) * 180 / rect.height;
    const positions = this.positions();
    // Check foreground actors first, then rear-layer bosses
    const ordered = (this.state?.enemies ?? [])
      .map((enemy, i) => ({
        enemy,
        i,
        rear: this.resolveContextBossArt(enemy.kind) && resolveBossLayer(enemy.kind, this.bossVisuals) === 'rear' ? 1 : 0,
      }))
      .sort((a, b) => a.rear - b.rear || a.i - b.i);
    for (const { enemy, i } of ordered) {
      if (enemy.hp <= 0) continue;
      const metrics = this.getEnemyVisualMetrics(enemy, positions[i], 146, 0);
      if (metrics) {
        if (x >= metrics.left && x <= metrics.right && y >= metrics.top && y <= metrics.bottom) return enemy.id;
      } else {
        const v2Profile = this.enemyArtV2 ? getEnemyV2Profile(enemy.kind) : null;
        const minY = v2Profile ? Math.min(70, 146 - v2Profile.height - 4) : 70;
        const halfW = LARGE_BOSS_KINDS.has(enemy.kind) || ['elite', 'sentinel'].includes(enemy.kind) ? 30 : 23;
        if (y >= minY && y <= 153 && Math.abs(positions[i] - x) < halfW) {
          return enemy.id;
        }
      }
    }
    return null;
  }
  paintRoom(g) {
    const r = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    r(0, 0, 320, 180, C[0]);
    for (let row = 0; row < 8; row++) for (let column = 0; column < 12; column++) {
      const x = column * 30 - (row % 2) * 15;
      r(x, row * 16, 28, 14, C[(column * 3 + row) % 5 === 0 ? 2 : 1]);
      r(x + 2, row * 16 + 1, 22, 1, C[2]);
    }
    for (const x of [18, 138, 258]) {
      r(x, 34, 44, 78, C[10]); r(x + 4, 29, 36, 6, C[11]); r(x + 9, 25, 26, 5, C[11]);
      r(x + 4, 36, 36, 72, C[0]);
      for (const shelf of [54, 79, 104]) {
        for (let book = 0; book < 6; book++) {
          const height = 11 + (book * 7 + x + shelf) % 10;
          const color = [C[12], C[21], C[24], C[16], C[5], C[13]][book];
          r(x + 6 + book * 5, shelf - height, 4, height, color);
          r(x + 7 + book * 5, shelf - height + 3, 2, 1, C[14]);
        }
        r(x + 3, shelf, 38, 3, C[12]); r(x + 3, shelf + 3, 38, 1, C[10]);
      }
    }
    r(82, 15, 42, 79, C[3]); r(87, 11, 32, 5, C[3]); r(93, 7, 20, 5, C[3]);
    r(87, 21, 32, 67, C[0]); r(94, 20, 5, 67, C[24]); r(100, 17, 5, 71, C[25]); r(106, 20, 5, 67, C[24]);
    r(88, 44, 30, 3, C[3]); r(88, 66, 30, 3, C[3]);
    r(0, 112, 320, 7, C[3]); r(0, 119, 320, 2, C[0]);
    r(0, 121, 320, 59, C[2]);
    for (let row = 0; row < 4; row++) for (let x = -30; x < 350; x += 40) {
      r(x + (row % 2) * 20, 123 + row * 16, 38, 14, row % 2 ? C[1] : C[2]);
      r(x + 2 + (row % 2) * 20, 123 + row * 16, 33, 1, C[3]);
    }
    for (const x of [76, 156, 307]) {
      r(x, 66, 3, 23, C[11]); r(x - 3, 88, 9, 3, C[12]);
      r(x, 59, 3, 8, C[14]); r(x, 55, 2, 6, C[30]); r(x + 1, 57, 1, 3, C[31]);
    }
    r(15, 146, 72, 2, C[4]); r(21, 141, 60, 1, C[4]); r(21, 153, 60, 1, C[4]);
    for (let i = 0; i < 9; i++) r(22 + i * 7, 146 + (i % 2 ? -4 : 5), 2, 2, C[5]);
    r(309, 10, 2, 28, C[3]); r(301, 16, 8, 2, C[3]); r(301, 18, 2, 5, C[3]);
  }
  sprite(kind, x, baseline, frame, pose = 'idle', hitElement = null, progress = 0, alternate = false, bossAnimContext = null, timeMs = performance.now(), portrait = null) {
    const g = portrait?.ctx ?? this.ctx;
    const scene = portrait?.state ?? this.state;
    const boss = LARGE_BOSS_KINDS.has(kind);
    const originalKind = kind;
    kind = Object.hasOwn(middleSprites, kind) ? kind : (ENEMIES[kind]?.sprite ?? kind);
    const scale = boss ? 2 : 1;
    const bossV2 = resolveCanvasBossArt(originalKind, scene, this.bossVisuals);
    const suppressBob = Boolean(bossV2 && this.isFloor90NetherActor(originalKind));
    const bob = (this.settings.reducedMotion || suppressBob) ? 0 : [0, -1, 0, 1][frame % 4];
    const baseY = baseline - (boss ? 64 : 32) + bob;
    const left = Math.round(x - (boss ? 32 : 16));
    const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(left + a * scale, baseY + b * scale, w * scale, h * scale); };
    if (originalKind === 'wizard' && this.summonVisuals?.playerArtV2) {
      const playerPose = drawPlayerV2(g, x, baseline, {
        pose, time: timeMs, progress, reducedMotion: Boolean(this.settings.reducedMotion), scale: 1,
        appearance: scene?.player?.appearance,
        equippedGear: scene?.player?.equippedGear,
        castLight: ELEMENT_IMPACT[hitElement]?.rim,
      });
      if (playerPose !== false) return playerPose;
    }
    if (pose === 'dead') {
      const width = Math.max(4, 18 - frame % 4 * 3);
      g.fillStyle = C[4]; g.fillRect(x - width / 2, baseline - 3, width, 3);
      return;
    }
    if (this.enemyArtV2 && drawReviewedEnemyArt(g, originalKind, x, baseline, {
      pose, frame, progress, reducedMotion: this.settings.reducedMotion,
    })) return;
    if (bossV2) {
      const bounds = bossV2.opaqueBounds;
      const artKind = bossV2 === ETERNITY_AVATAR_ART ? 'eternity_avatar' : originalKind;
      const v2Scale = resolveBossScale(artKind, bossV2, this.bossVisuals);
      const offset = resolveBossOffset(artKind, this.bossVisuals);
      const centerX = (bounds.minX + bounds.maxX + 1) / 2;
      const v2Left = Math.round(x + offset.x - centerX * v2Scale);
      const v2Top = Math.round(baseline + bob + offset.baseline - (bounds.maxY + 1) * v2Scale);
      const attacking = pose === 'attack';
      const charging = pose === 'charge';
      const anim = evaluateBossAnimation(bossV2, {
        frame,
        pose,
        progress,
        reducedMotion: Boolean(this.settings.reducedMotion),
        now: performance.now(),
        colors: bossV2.colors,
        attacking,
        charging,
        hurt: pose === 'hurt',
        armor: this._bossArmor ?? null,
        grounded: Boolean(this._bossGrounded),
        reflecting: Boolean(this._bossReflecting),
        ...(bossAnimContext ?? {}),
      });
      const awakeningProg = originalKind === 'abyssal_cthulhu' && Number.isFinite(this._bossAwakeningProgress)
        ? this._bossAwakeningProgress
        : null;
      if (awakeningProg !== null) {
        drawAbyssalRift(g, {
          kind: 'awakening',
          progress: awakeningProg,
          x: Math.round(x),
          groundY: baseline,
          reducedMotion: Boolean(this.settings.reducedMotion),
          width: 320,
          height: 180,
        });
        const spriteRect = {
          x: Math.round(v2Left + bounds.minX * v2Scale),
          y: Math.round(v2Top + bounds.minY * v2Scale),
          w: Math.max(1, Math.round(bounds.width * v2Scale)),
          h: Math.max(1, Math.round(bounds.height * v2Scale)),
        };
        const rev = revealState(awakeningProg, spriteRect, { reducedMotion: Boolean(this.settings.reducedMotion) });
        if (rev.silhouette && rev.reveal < 1) {
          const silOverrides = Object.fromEntries(Object.keys(bossV2.colors).map(m => [m, RIFT_PALETTE.void]));
          drawBossArt(g, bossV2, v2Left, v2Top, v2Scale, silOverrides, anim.partStates);
        }
        if (rev.clip.h > 0) {
          g.save();
          g.beginPath();
          g.rect(rev.clip.x, rev.clip.y, rev.clip.w, rev.clip.h);
          g.clip();
          drawBossArt(g, bossV2, v2Left, v2Top, v2Scale, anim.materialOverrides, anim.partStates);
          g.restore();
        }
        drawAbyssalArrivalPulse(g, awakeningProg, {
          x: Math.round(x),
          groundY: baseline,
          reducedMotion: Boolean(this.settings.reducedMotion),
          width: 320,
          height: 180,
        });
      } else {
        drawBossArt(g, bossV2, v2Left, v2Top, v2Scale, anim.materialOverrides, anim.partStates);
      }
      if (originalKind === 'abyssal_cthulhu' && Number.isFinite(this._bossConductivityProgress)) {
        const bodyPart = bossV2.parts?.cthulhuBody;
        const ps = anim.partStates?.cthulhuBody;
        const fCount = bodyPart?.frames?.length ?? 0;
        const fIdx = fCount ? (((Math.floor(ps?.frame ?? 0) % fCount) + fCount) % fCount) : 0;
        const frameArt = bodyPart ? bodyPart.frames[fIdx] : bossV2;
        const partLeft = bodyPart ? Math.round(v2Left + (bodyPart.anchor.x - bodyPart.joint.x) * v2Scale) + Math.round(ps?.dx ?? 0) : v2Left;
        const partTop = bodyPart ? Math.round(v2Top + (bodyPart.anchor.y - bodyPart.joint.y) * v2Scale) + Math.round(ps?.dy ?? 0) : v2Top;
        const condBounds = {
          x: Math.round(v2Left + bounds.minX * v2Scale) + Math.round(ps?.dx ?? 0),
          y: Math.round(v2Top + bounds.minY * v2Scale) + Math.round(ps?.dy ?? 0),
          width: Math.max(1, Math.round(bounds.width * v2Scale)),
          height: Math.max(1, Math.round(bounds.height * v2Scale)),
        };
        const isOpaque = (lx, ly) => {
          const px = Math.floor((lx - partLeft) / v2Scale);
          const py = Math.floor((ly - partTop) / v2Scale);
          return Boolean(frameArt.pixels?.[py]?.[px]);
        };
        drawCthulhuConductivity(g, this._bossConductivityProgress, condBounds, {
          isOpaque,
          reducedMotion: Boolean(this.settings.reducedMotion),
        });
      }
      return;
    }
    if (this.enemyArtV2 && scene?.rift?.type === 'gear'
      && drawGearRiftActor(g, originalKind, x, baseline, {
        pose, progress, time: timeMs, reducedMotion: this.settings.reducedMotion,
      })) return;
    if (this.enemyArtV2 && drawEnemyV2(g, originalKind, x, baseline, {
      pose, time: timeMs, progress, reducedMotion: Boolean(this.settings.reducedMotion), scale: 1,
    })) return;
    const palette = originalKind === 'wizard' ? C : (alternate ? this.alternateEnemyPalette : this.enemyPalette) ?? C;
    const idleFrame = this.settings.reducedMotion ? 0 : frame;
    if (GEAR_RIFT_SPRITE_KINDS.has(originalKind)) {
      if (drawNewTowerSprite(originalKind, r, palette, pose, idleFrame, this.settings.reducedMotion, alternate)) return;
    }
    if (this.artFloor >= 6) {
      if (drawNewTowerSprite(originalKind, r, palette, pose, idleFrame, this.settings.reducedMotion, alternate)) return;
      if (Object.hasOwn(towerEnemyArt, originalKind)) {
        towerEnemyArt[originalKind](r, palette, pose, idleFrame);
        return;
      }
    }
    const art = spriteFrame(originalKind, pose, frame, progress, this.settings.reducedMotion);
    const image = this.spriteArt[originalKind];
    if (art && image?.complete && image.naturalWidth) {
      g.drawImage(image, art.index * art.size, art.row * art.size, art.size, art.size,
        Math.round(x - art.pivot[0]), Math.round(baseline - art.pivot[1]), art.size, art.size);
      drawTowerFittings(originalKind, this.artFloor ?? 0, r, palette);
      return;
    }
    if (kind === 'wizard') {
      r(10, 0, 4, 3, C[7]); r(8, 3, 9, 4, C[6]); r(6, 7, 14, 4, C[5]); r(3, 10, 21, 3, C[7]);
      r(9, 12, 10, 8, C[15]); r(10, 13, 8, 4, C[19]); r(15, 14, 2, 2, C[0]); r(10, 18, 9, 2, C[12]);
      r(8, 20, 13, 10, C[5]); r(6, 26, 18, 4, C[6]); r(10, 22, 3, 7, C[7]);
      r(7, 30, 6, 2, C[0]); r(18, 30, 5, 2, C[0]);
      r(pose === 'cast' ? 19 : 21, pose === 'cast' ? 17 : 22, 6, 4, C[19]);
      r(27, 9, 2, 23, C[13]); r(25, 5, 6, 7, C[25]); r(26, 6, 4, 4, C[27]);
      r(26, 4, 4, 1, C[7]); r(9, 6, 3, 1, C[14]);
    } else if (Object.hasOwn(middleSprites, kind)) {
      const colors = kind === 'eternity_overlord' || kind === 'eternity_reborn' ? C : palette;
      middleSprites[kind](r, colors, pose, idleFrame);
      drawTowerFittings(originalKind, this.artFloor ?? 0, r, colors);
    } else if (kind === 'swarm') {
      r(6, 17, 20, 3, C[5]); r(3, 20, 26, 8, C[6]); r(1, 26, 30, 4, C[5]); r(4, 29, 25, 3, C[4]);
      r(7, 20, 6, 3, C[8]); r(9, 24, 3, 3, C[0]); r(21, 24, 3, 3, C[0]); r(15, 28, 4, 1, C[0]);
      r(4, 27, 3, 2, C[7]);
    } else if (kind === 'striker' || kind === 'ember_imp' || kind === 'void_imp') {
      const dark = kind === 'void_imp' ? C[20] : kind === 'ember_imp' ? C[16] : C[17];
      const body = kind === 'void_imp' ? C[21] : kind === 'ember_imp' ? C[19] : C[18];
      const horn = kind === 'void_imp' ? C[23] : kind === 'ember_imp' ? C[30] : C[14];
      r(3, 6, 5, 8, dark); r(24, 6, 5, 8, dark); r(5, 11, 23, 12, body);
      r(9, 8, 14, 6, body); r(8, 14, 5, 4, C[15]); r(20, 14, 5, 4, C[15]);
      r(10, 14, 2, 3, C[0]); r(20, 14, 2, 3, C[0]); r(13, 21, 7, 2, C[16]);
      r(8, 23, 17, 7, kind === 'void_imp' ? C[20] : C[16]); r(10, 30, 5, 2, body); r(21, 30, 5, 2, body);
      r(1, 19, 5, 8, dark); r(27, 19, 4, 8, dark); r(4, 3, 2, 5, horn); r(26, 3, 2, 5, horn);
      if (kind === 'ember_imp') {
        r(13, 2, 6, 4, C[30]); r(15, 0, 2, 3, C[31]);
        r(12, 25, 8, 3, C[30]);
      } else if (kind === 'void_imp') {
        r(13, 2, 6, 4, C[23]); r(15, 0, 2, 3, C[27]);
        r(12, 25, 8, 3, C[22]);
      }
    } else if (['boss', 'arch_codex', 'elder_grimoire', 'nexus_codex'].includes(kind)) {
      const cover = kind === 'nexus_codex' ? C[21] : kind === 'elder_grimoire' ? C[16] : kind === 'arch_codex' ? C[20] : C[12];
      const pageA = ['arch_codex', 'nexus_codex'].includes(kind) ? C[23] : kind === 'elder_grimoire' ? C[15] : C[15];
      const pageB = ['arch_codex', 'nexus_codex'].includes(kind) ? C[22] : kind === 'elder_grimoire' ? C[31] : C[14];
      const trim = kind === 'boss' ? C[11] : C[30];
      r(0, 6, 15, 22, cover); r(17, 6, 15, 22, cover); r(1, 4, 14, 21, pageA); r(17, 4, 14, 21, pageB);
      r(14, 5, 4, 24, trim); r(15, 7, 2, 21, C[31]);
      for (let row = 0; row < 5; row++) { r(3, 7 + row * 3, 8 - row % 2 * 2, 1, C[12]); r(20, 7 + row * 3, 8 - row % 2 * 2, 1, C[12]); }
      r(6, 12, 4, 4, C[16]); r(22, 12, 4, 4, C[16]); r(7, 13, 2, 2, C[30]); r(23, 13, 2, 2, C[30]);
      r(11, 21, 4, 2, C[0]); r(18, 21, 4, 2, C[0]);
      r(4, 27, 2, 5, C[17]); r(25, 26, 2, 6, C[17]); r(9, 2, 4, 2, C[23]);
      if (kind !== 'boss') {
        r(13, 1, 6, 4, C[31]); r(14, 2, 4, 2, kind === 'nexus_codex' ? C[27] : C[26]);
        r(2, 1, 3, 2, C[30]); r(27, 1, 3, 2, C[30]);
      }
    } else if (kind === 'mirror_mage' || kind === 'eclipse_mage') {
      const hover = this.settings.reducedMotion ? 0 : [0, -1, 0, 1][frame % 4];
      const eclipse = kind === 'eclipse_mage';
      r(11, 1, 10, 5, eclipse ? C[20] : C[22]); r(12, 0, 8, 1, eclipse ? C[31] : C[30]); r(15, 0, 2, 3, eclipse ? C[30] : C[27]);
      r(9, 6, 14, 8, eclipse ? C[20] : C[21]); r(11, 7, 10, 4, C[0]);
      r(12, 8, 3, 2, eclipse ? C[31] : C[27]); r(17, 8, 3, 2, eclipse ? C[31] : C[27]);
      r(8, 14, 16, 14, eclipse ? C[0] : C[20]); r(6, 26, 20, 5, C[21]); r(13, 15, 6, 12, eclipse ? C[22] : C[23]);
      r(14, 16, 4, 4, eclipse ? C[30] : C[27]); r(15, 17, 2, 2, C[9]);
      r(1, 9 + hover, 5, 13, eclipse ? C[22] : C[26]); r(2, 11 + hover, 3, 9, eclipse ? C[30] : C[27]); r(3, 13 + hover, 1, 5, C[9]);
      r(26, 9 - hover, 5, 13, eclipse ? C[22] : C[26]); r(27, 11 - hover, 3, 9, eclipse ? C[30] : C[27]); r(28, 13 - hover, 1, 5, C[9]);
      r(2, 7 + hover, 3, 1, C[30]); r(27, 7 - hover, 3, 1, C[30]);
    } else if (kind === 'frost_lich' || kind === 'glacial_sovereign') {
      const sovereign = kind === 'glacial_sovereign';
      r(10, 0, 3, 4, sovereign ? C[31] : C[27]); r(14, 0, 4, 5, C[9]); r(19, 0, 3, 4, sovereign ? C[31] : C[27]);
      r(9, 4, 14, 9, sovereign ? C[25] : C[24]); r(11, 6, 10, 5, C[0]); r(12, 7, 3, 2, C[26]); r(17, 7, 3, 2, C[26]);
      r(7, 13, 18, 16, C[1]); r(9, 14, 14, 13, C[24]); r(13, 15, 6, 10, sovereign ? C[27] : C[26]);
      r(4, 15, 4, 10, C[25]); r(24, 15, 4, 10, C[25]);
      r(27, 4, 2, 27, C[13]); r(25, 1, 6, 5, C[27]); r(26, 2, 4, 3, C[9]);
      if (sovereign) { r(6, 12, 5, 3, C[27]); r(21, 12, 5, 3, C[27]); }
    } else if (kind === 'ember_overlord') {
      const flicker = this.settings.reducedMotion ? 0 : (frame % 2);
      // Flame crown & horns (animated flicker)
      r(7, 1 - flicker, 3, 5 + flicker, C[30]); r(11, 0, 3, 4, C[31]); r(15, 0, 2, 5, C[31]); r(18, 0, 3, 4, C[31]); r(22, 1 - (1 - flicker), 3, 5 + (1 - flicker), C[30]);
      r(4, 3, 3, 6, C[16]); r(25, 3, 3, 6, C[16]);
      // Helm & glowing eyes
      r(9, 5, 14, 8, C[10]); r(10, 6, 12, 3, C[16]); r(11, 8, 10, 4, C[0]);
      r(12, 9, 3, 2, C[31]); r(17, 9, 3, 2, C[31]);
      // Blazing armor & magma core
      r(5, 13, 22, 14, C[16]); r(8, 14, 16, 11, C[10]);
      r(12, 15, 8, 7, C[30]); r(14, 16, 4, 5, flicker ? C[9] : C[31]);
      r(6, 12, 5, 4, C[30]); r(21, 12, 5, 4, C[30]);
      // Flame gauntlets, cape & greaves
      r(1, 14, 5, 10, C[17]); r(2, 15, 3, 6, C[30]);
      r(26, 14, 5, 10, C[17]); r(27, 15, 3, 6, C[30]);
      r(8, 27, 6, 5, C[10]); r(18, 27, 6, 5, C[10]);
      r(10, 28, 2, 3, C[30]); r(20, 28, 2, 3, C[30]);
      // Magma scepter & floating ember sparks
      r(29, 6, 2, 25, C[11]); r(27, 2, 6, 5, C[30]); r(28, 3, 4, 3, C[31]);
      if (!this.settings.reducedMotion) {
        r(0, 7 + (frame % 3), 2, 2, C[30]);
        r(30, 12 - (frame % 3), 2, 2, C[31]);
      }
    } else if (kind === 'tempest_archon') {
      const spark = this.settings.reducedMotion ? 0 : (frame % 2);
      // Storm crown & lightning wings
      r(7, 1 - spark, 3, 5 + spark, C[31]); r(11, 0, 3, 4, C[27]); r(15, 0, 2, 5, C[9]); r(18, 0, 3, 4, C[27]); r(22, 1 - (1 - spark), 3, 5 + (1 - spark), C[31]);
      r(1, 5 + spark, 4, 12, C[22]); r(27, 5 + (1 - spark), 4, 12, C[22]);
      r(2, 7 + spark, 2, 8, C[31]); r(28, 7 + (1 - spark), 2, 8, C[31]);
      // Astral helm & glowing storm visor
      r(9, 5, 14, 8, C[20]); r(10, 6, 12, 3, C[22]); r(11, 8, 10, 4, C[0]);
      r(12, 9, 3, 2, C[31]); r(17, 9, 3, 2, C[31]);
      // Tempest armor & arc reactor core
      r(5, 13, 22, 14, C[20]); r(8, 14, 16, 11, C[21]);
      r(12, 15, 8, 7, C[27]); r(14, 16, 4, 5, spark ? C[9] : C[31]);
      r(6, 12, 5, 4, C[31]); r(21, 12, 5, 4, C[31]);
      // Storm gauntlets, lightning staff & greaves
      r(1, 16, 5, 9, C[21]); r(2, 17, 3, 5, C[31]);
      r(26, 16, 5, 9, C[21]); r(27, 17, 3, 5, C[31]);
      r(8, 27, 6, 5, C[20]); r(18, 27, 6, 5, C[20]);
      r(10, 28, 2, 3, C[31]); r(20, 28, 2, 3, C[31]);
      r(29, 4, 2, 27, C[22]); r(27, 1, 6, 5, C[31]); r(28, 2, 4, 3, C[9]);
      if (!this.settings.reducedMotion) {
        r(0, 10 + (frame % 3), 2, 2, C[27]);
        r(30, 14 - (frame % 3), 2, 2, C[31]);
      }
    } else if (kind === 'support' || kind === 'chrono_sage') {
      const cap = kind === 'chrono_sage' ? C[22] : C[25];
      const trim = kind === 'chrono_sage' ? C[31] : C[27];
      r(8, 1, 16, 4, cap); r(4, 5, 24, 5, cap); r(1, 10, 30, 7, kind === 'chrono_sage' ? C[20] : C[24]);
      r(7, 6, 4, 3, trim); r(20, 9, 5, 3, trim); r(11, 2, 4, 2, trim);
      r(11, 17, 11, 8, C[15]); r(12, 19, 2, 2, C[0]); r(19, 19, 2, 2, C[0]);
      r(9, 25, 15, 5, cap); r(7, 30, 7, 2, C[12]); r(20, 30, 7, 2, C[12]);
      r(25, 21, 3, 11, C[12]); r(24, 19, 6, 4, trim);
    } else if (['charger', 'sentinel', 'rune_golem', 'storm_titan', 'obsidian_golem', 'astral_sentinel', 'thunder_colossus'].includes(kind)) {
      const shell = ['storm_titan', 'thunder_colossus'].includes(kind) ? C[10] : kind === 'obsidian_golem' ? C[1] : kind === 'astral_sentinel' ? C[20] : kind === 'rune_golem' ? C[11] : C[12];
      const body = ['storm_titan', 'thunder_colossus'].includes(kind) ? C[28] : kind === 'obsidian_golem' ? C[3] : kind === 'astral_sentinel' ? C[21] : C[13];
      const trim = ['storm_titan', 'astral_sentinel', 'thunder_colossus'].includes(kind) ? C[30] : kind === 'obsidian_golem' ? C[26] : C[14];
      const core = ['rune_golem', 'storm_titan', 'obsidian_golem', 'thunder_colossus'].includes(kind) ? C[26] : kind === 'astral_sentinel' ? C[31] : C[29];
      r(7, 4, 18, 5, shell); r(4, 9, 24, 19, body); r(7, 7, 18, 4, trim);
      r(9, 13, 14, 12, C[10]); r(12, 14, 8, 9, core); r(14, 16, 4, 6, C[31]);
      r(0, 13, 5, 13, shell); r(27, 13, 5, 13, shell); r(5, 28, 8, 4, C[11]); r(20, 28, 8, 4, C[11]);
      r(10, 1, 12, 3, shell); r(12, 4, 2, 3, C[0]); r(19, 4, 2, 3, C[0]);
      if (['storm_titan', 'thunder_colossus', 'astral_sentinel'].includes(kind)) {
        r(2, 6, 3, 6, C[31]); r(27, 6, 3, 6, C[31]);
      }
    } else {
      const robe = ['armored', 'iron_warden', 'aether_warden'].includes(kind) ? (kind === 'aether_warden' ? C[24] : C[5]) : ['elite', 'prism_watcher'].includes(kind) ? C[21] : C[20];
      r(9, 2, 14, 13, robe); r(7, 4, 18, 8, C[4]); r(9, 7, 14, 3, C[0]); r(11, 8, 3, 1, C[30]); r(19, 8, 3, 1, C[30]);
      r(8, 15, 17, 15, robe); r(5, 28, 23, 4, robe); r(14, 15, 4, 14, ['armored', 'iron_warden', 'aether_warden'].includes(kind) ? C[7] : C[22]);
      r(4, 17, 5, 11, C[4]); r(25, 17, 4, 10, C[4]);
      if (kind !== 'armored') { r(27, 7, 2, 25, C[13]); r(25, 5, 6, 6, C[22]); r(27, 6, 2, 3, C[23]); }
      if (['armored', 'iron_warden', 'aether_warden'].includes(kind)) { r(1, 17, 8, 13, C[6]); r(3, 20, 4, 7, C[7]); r(27, 12, 2, 18, C[8]); }
      if (['elite', 'prism_watcher'].includes(kind)) { r(10, 0, 3, 4, kind === 'prism_watcher' ? C[27] : C[14]); r(15, 0, 3, 4, kind === 'prism_watcher' ? C[9] : C[14]); r(20, 0, 3, 4, kind === 'prism_watcher' ? C[27] : C[14]); }
      if (['iron_warden', 'aether_warden'].includes(kind)) { r(11, 1, 10, 2, kind === 'aether_warden' ? C[27] : C[23]); }
    }
    if (pose === 'hurt' && !this.settings.reducedMotion) {
      const pal = ELEMENT_IMPACT[hitElement] ?? ELEMENT_IMPACT.fire;
      g.save();
      g.globalAlpha = frame % 2 === 0 ? 0.68 : 0.42;
      g.fillStyle = frame % 2 === 0 ? pal.primary : pal.core;
      g.fillRect(left + 2 * scale, baseY + 4 * scale, 28 * scale, 25 * scale);
      g.globalAlpha = 0.85;
      g.fillStyle = pal.core;
      g.fillRect(left + 6 * scale, baseY + 9 * scale, 20 * scale, 14 * scale);
      g.restore();
    }
  }

  pixelCircle(cx, cy, radius, color, filled = false, thickness = 1) {
    const g = this.ctx;
    const r = Math.max(1, Math.round(radius));
    const t = Math.max(1, Math.min(r, Math.round(thickness)));
    const r2 = r * r;
    const inner = Math.max(0, r - 1.35 * t);
    const inner2 = inner * inner;
    g.fillStyle = color;
    const minDy = Math.max(-r, -Math.round(cy));
    const maxDy = Math.min(r, 180 - Math.round(cy));
    for (let dy = minDy; dy <= maxDy; dy++) {
      const dy2 = dy * dy;
      const maxDx = Math.floor(Math.sqrt(Math.max(0, r2 - dy2)));
      if (filled) {
        g.fillRect(Math.round(cx - maxDx), Math.round(cy + dy), maxDx * 2 + 1, 1);
      } else {
        const minDx = dy2 < inner2 ? Math.ceil(Math.sqrt(inner2 - dy2)) : 0;
        const span = Math.max(t, maxDx - minDx + 1);
        g.fillRect(Math.round(cx - maxDx), Math.round(cy + dy), span, 1);
        if (maxDx > 0) g.fillRect(Math.round(cx + minDx), Math.round(cy + dy), span, 1);
      }
    }
  }

  pixelEllipse(cx, cy, rx, ry, color, filled = false, thickness = 1) {
    const g = this.ctx;
    const a = Math.max(1, Math.round(rx));
    const b = Math.max(1, Math.round(ry));
    const t = Math.max(1, Math.round(thickness));
    g.fillStyle = color;
    const minDy = Math.max(-b, -Math.round(cy));
    const maxDy = Math.min(b, 180 - Math.round(cy));
    for (let dy = minDy; dy <= maxDy; dy++) {
      const normY = dy / b;
      const maxDx = Math.round(a * Math.sqrt(Math.max(0, 1 - normY * normY)));
      if (filled) {
        g.fillRect(Math.round(cx - maxDx), Math.round(cy + dy), maxDx * 2 + 1, 1);
      } else {
        const edgeW = Math.min(maxDx + 1, Math.max(2, t * 2));
        g.fillRect(Math.round(cx - maxDx), Math.round(cy + dy), edgeW, 1);
        g.fillRect(Math.round(cx + maxDx - edgeW + 1), Math.round(cy + dy), edgeW, 1);
      }
    }
  }

  pixelDiamond(cx, cy, size, outerColor, coreColor = C[9]) {
    const g = this.ctx;
    const s = Math.max(1, Math.round(size));
    const x = Math.round(cx);
    const y = Math.round(cy);
    g.fillStyle = outerColor;
    for (let dy = -s; dy <= s; dy++) {
      const span = s - Math.abs(dy);
      g.fillRect(x - span, y + dy, span * 2 + 1, 1);
    }
    if (s >= 2) {
      const coreHalf = Math.max(1, Math.floor(s / 3));
      g.fillStyle = coreColor;
      g.fillRect(x - coreHalf, y, coreHalf * 2 + 1, 1);
      g.fillRect(x, y - coreHalf, 1, coreHalf * 2 + 1);
    }
  }

  pixelBolt(x1, y1, x2, y2, seed, auraColor, coreColor = C[9], thickness = 1) {
    const g = this.ctx;
    const t = Math.max(1, Math.min(5, Math.round(thickness)));
    const steps = Math.max(4, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 8));
    let px = x1;
    let py = y1;
    for (let i = 1; i <= steps; i++) {
      const frac = i / steps;
      const jitter = i === steps ? 0 : Math.sin(seed * 3.7 + i * 2.3) * 6 * Math.min(2.5, Math.sqrt(t));
      const nx = Math.round(x1 + (x2 - x1) * frac);
      const ny = Math.round(y1 + (y2 - y1) * frac + jitter);
      const segSteps = Math.max(1, Math.abs(nx - px), Math.abs(ny - py));
      for (let s = 0; s <= segSteps; s++) {
        const lx = Math.round(px + (nx - px) * (s / segSteps));
        const ly = Math.round(py + (ny - py) * (s / segSteps));
        g.fillStyle = auraColor;
        g.fillRect(lx - t, ly - t, t * 2 + 1, t * 2 + 1);
        g.fillStyle = coreColor;
        g.fillRect(lx - Math.floor((t - 1) / 2), ly - Math.floor((t - 1) / 2), t, t);
      }
      if (i % 2 === 1 && i < steps) {
        const bx = nx + (i % 4 === 1 ? 5 * t : -4 * t);
        const by = ny + (i % 4 === 1 ? -5 * t : 5 * t);
        g.fillStyle = auraColor;
        g.fillRect(Math.round((nx + bx) / 2), Math.round((ny + by) / 2), 1 + t, 1 + t);
        g.fillRect(bx, by, Math.max(1, t), Math.max(1, t));
      }
      px = nx;
      py = ny;
    }
  }

  drawMagmaPuddle(x) {
    const g = this.ctx;
    g.fillStyle = ELEMENT_IMPACT.magma.secondary;
    g.fillRect(x - 10, 151, 20, 4);
    g.fillRect(x - 7, 149, 14, 2);
    g.fillStyle = ELEMENT_IMPACT.magma.primary;
    g.fillRect(x - 6, 151, 13, 2);
    g.fillStyle = ELEMENT_IMPACT.magma.core;
    g.fillRect(x - 3, 151, 4, 1);
    g.fillRect(x + 4, 152, 2, 1);
  }

  drawGravityWell(x, scale, now = 0) {
    const width = Math.round(16 * scale);
    const height = Math.round(7 * scale);
    this.pixelEllipse(x, 147, width + 5, height + 3, ELEMENT_IMPACT.blackhole.secondary, false);
    this.pixelEllipse(x, 147, width, height, ELEMENT_IMPACT.blackhole.primary, true);
    this.pixelEllipse(x, 147, Math.max(1, width - 3), Math.max(1, height - 2), C[0], true);
    if (!this.settings.reducedMotion) {
      for (let i = 0; i < 6; i++) {
        const ang = now / 130 + (i * Math.PI) / 3;
        const r = Math.round((width + 6) * (0.45 + ((i * 3 + Math.floor(now / 120)) % 4) * 0.18));
        const mx = Math.round(x + Math.cos(ang) * r);
        const my = Math.round(145 + Math.sin(ang) * Math.max(3, height * 0.65));
        this.pixelDiamond(mx, my, i % 2 ? 2 : 1, ELEMENT_IMPACT.blackhole.rim, ELEMENT_IMPACT.blackhole.core);
      }
    }
  }

  drawCasterAura(now, color, fraction = 0.5) {
    const g = this.ctx;
    const pulse = Math.sin(now / 90) * 2;
    this.pixelEllipse(51, 146, Math.round(17 + pulse), 4, color, false);
    this.pixelEllipse(51, 146, Math.round(11 - pulse * 0.5), 2, C[9], false);
    for (let i = 0; i < 6; i++) {
      const ang = now / 180 + (i * Math.PI) / 3;
      const rx = Math.round(51 + Math.cos(ang) * 16);
      const ry = Math.round(145 + Math.sin(ang) * 3 - ((now / 35 + i * 7) % 14));
      g.fillStyle = i % 2 ? C[9] : color;
      g.fillRect(rx, ry, 2, 2);
    }
    const orbX = 77;
    const orbY = 118;
    const orbR = Math.round(3 + Math.sin(fraction * Math.PI) * 3);
    this.pixelDiamond(orbX, orbY, orbR, color, C[9]);
  }

  prepareSummonAttackPoseForEvent(summon, x, baseline, frame, event, progress, targetX, targetY = 124) {
    const type = event?.type;
    const attackEvent = type === 'summon_strike' || type === 'summon_counter'
      || (type === 'summon_relay' && event.amount > 0);
    if (!this.summonVisuals?.summonAttackV2 || !attackEvent || !event.target
      || !Number.isFinite(targetX) || !this.state?.enemies?.some(enemy => enemy.id === event.target)
      || (event.creature && event.creature !== summon?.creatureId)) return null;
    const art = resolveSummonArt(summon.creatureId, this.summonVisuals);
    if (!art?.pixels) return null;
    const grand = Boolean(summon.isGrand);
    const scale = resolveCreatureScale(summon.creatureId, grand, art, this.summonVisuals);
    const bob = this.settings.reducedMotion ? 0 : [0, -1, 0, 1][frame % 4];
    const height = Math.round(art.height * scale);
    const lift = Math.min(Math.round(art.lift * scale), Math.max(0, baseline - height - 6));
    const top = baseline - height - lift + (lift ? bob : 0);
    let wardStopX;
    if (event.blocked) {
      const targetEnemy = this.state.enemies.find(enemy => enemy.id === event.target);
      const targetMetrics = targetEnemy ? this.getEnemyVisualMetrics(targetEnemy, targetX, 146, 0) : null;
      const wardCenter = targetMetrics ? targetMetrics.ward.centerX : targetX;
      const wardW = targetMetrics ? targetMetrics.ward.width : this.enemyWardWidth(targetEnemy);
      wardStopX = wardCenter - wardW / 2 + 3;
    }
    return prepareSummonAttackPose({
      creatureId: summon.creatureId, art,
      left: x - Math.floor(art.width * scale / 2), top, scale,
      groundX: x, groundY: baseline, grand, progress,
      kind: type === 'summon_counter' ? 'counter' : event.relay ? 'relay' : 'strike',
      reducedMotion: this.settings.reducedMotion,
      targetX, targetY, canvasWidth: this.ctx.canvas?.width ?? this.canvas?.width ?? 320,
      blocked: Boolean(event.blocked),
      wardStopX,
    });
  }

  prepareSummonIdlePoseForEvent(summon, art, geometry, event, progress, timeMs) {
    if (!this.summonVisuals?.summonIdleV2 || !summon || !art?.pixels) return null;
    const type = event?.type;
    const activeSummonAnimation = type === 'summon' || type === 'summon_invoke'
      || type === 'summon_strike' || type === 'summon_counter' || type === 'summon_relay'
      || type === 'summon_hit' || type === 'summon_break' || type === 'summon_depart'
      || type === 'summon_rebirth' || type === 'ward_absorb' || type === 'dodge'
      || (!this.summonVisuals?.summonReactionV2 && type === 'attack' && event.target === 'summon' && (progress || 0) >= 0.62);
    if (activeSummonAnimation) return null;
    return prepareSummonIdlePose({
      creatureId: summon.creatureId, art,
      left: geometry.left, top: geometry.top, scale: geometry.scale,
      groundX: geometry.groundX, groundY: geometry.groundY, grand: Boolean(summon.isGrand),
      timeMs, reducedMotion: this.settings.reducedMotion,
      canvasWidth: this.ctx.canvas?.width ?? this.canvas?.width ?? 320,
      canvasHeight: this.ctx.canvas?.height ?? this.canvas?.height ?? 180,
    });
  }

  prepareSummonReactionPoseForEvent(summon, x, baseline, event, progress) {
    const kind = this.summonVisuals?.summonReactionV2 ? summonReactionKind(event) : null;
    if (!kind || !summon) return null;
    const art = resolveSummonArt(summon.creatureId, this.summonVisuals);
    if (!art?.pixels) return null;
    const grand = Boolean(summon.isGrand);
    const scale = resolveCreatureScale(summon.creatureId, grand, art, this.summonVisuals);
    const height = Math.round(art.height * scale);
    const lift = Math.min(Math.round(art.lift * scale), Math.max(0, baseline - height - 6));
    return prepareSummonReactionPose({
      creatureId: summon.creatureId, art,
      left: x - Math.floor(art.width * scale / 2), top: baseline - height - lift,
      scale, groundX: x, groundY: baseline, grand, kind, progress,
      reducedMotion: this.settings.reducedMotion,
      canvasWidth: this.ctx.canvas?.width ?? this.canvas?.width ?? 320,
      canvasHeight: this.ctx.canvas?.height ?? this.canvas?.height ?? 180,
    });
  }

  drawSummonSprite(summon, x, baseline, frame, event, progress, deferHealth = false, targetX = null, targetY = 124, timeMs = performance.now()) {
    const g = this.ctx;
    const reactionKind = this.summonVisuals?.summonReactionV2 ? summonReactionKind(event) : null;
    const baseAlpha = g.globalAlpha;
    const changingLife = !this.settings.reducedMotion && Number.isFinite(baseAlpha)
      && ['summon_break', 'summon_rebirth'].includes(event?.type);
    if (changingLife) {
      const fade = Math.max(0, Math.min(1, (progress ?? 0) / .82));
      g.globalAlpha = baseAlpha * (event.type === 'summon_break' ? 1 - fade : .15 + .85 * fade);
    }
    const summonBeingHit = event && (
      event.type === 'summon_hit'
      || (!this.summonVisuals?.summonReactionV2 && event.type === 'attack' && event.target === 'summon' && (progress || 0) >= 0.62)
    );
    const relayLunge = event?.type === 'summon_relay' && (event.target || !this.summonVisuals?.summonCombatV2);
    const legacyLunge = ((event?.type === 'summon_strike' || relayLunge) && !this.settings.reducedMotion)
      ? Math.round(Math.sin((progress || 0) * Math.PI) * 16)
      : (event && event.type === 'summon_counter' && !this.settings.reducedMotion)
        ? Math.round(Math.sin((progress || 0) * Math.PI) * 8)
        : (summonBeingHit && !this.settings.reducedMotion && frame % 2)
          && !reactionKind ? -3
          : 0;
    const cid = summon.creatureId;
    const art = resolveSummonArt(cid, this.summonVisuals);
    const grand = Boolean(art && summon.isGrand);
    const attackPose = Battlefield.prototype.prepareSummonAttackPoseForEvent.call(this, summon, x, baseline, frame, event, progress, targetX, targetY);
    const lunge = attackPose ? 0 : legacyLunge;
    let scale = resolveCreatureScale(cid, grand, art, this.summonVisuals);
    const invokeActive = Boolean(art && this.summonVisuals?.invokeV2 && event?.type === 'summon_invoke');
    if (!invokeActive && grand && event?.type === 'summon_invoke' && !this.settings.reducedMotion) {
      const time = Math.max(0, Math.min(1, progress ?? 0));
      const pulse = Math.min(time / 0.28, (1 - time) / 0.72);
      const smooth = pulse * pulse * (3 - 2 * pulse);
      const peakScale = Math.max(scale, Math.min(4, (baseline - 2) / art.height, (x * 2) / art.width));
      scale += (peakScale - scale) * smooth;
    }
    const sx = x + lunge;
    const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(sx + a - 12, baseline + b - 24, w, h); };
    const bob = this.settings.reducedMotion ? 0 : [0, -1, 0, 1][frame % 4];
    const elem = summon.element;
    const artHeight = art ? Math.round(art.height * scale) : 0;
    const lift = art ? Math.min(Math.round(art.lift * scale), Math.max(0, baseline - artHeight - 6)) : 0;
    const artTop = art ? baseline - artHeight - lift + (lift ? bob : 0) : null;
    const idleArtTop = art ? baseline - artHeight - lift : null;
    const artLeft = art ? sx - Math.floor(art.width * scale / 2) : sx;
    const reactionPose = Battlefield.prototype.prepareSummonReactionPoseForEvent.call(this, summon, sx, baseline, event, progress);
    const idlePose = art ? Battlefield.prototype.prepareSummonIdlePoseForEvent.call(this, summon, art, {
      left: artLeft, top: idleArtTop, scale, groundX: sx, groundY: baseline,
    }, event, progress, timeMs) : null;
    const posedArt = attackPose?.art ?? reactionPose?.art ?? idlePose?.art ?? art;
    const renderArt = posedArt;
    const renderLeft = attackPose?.left ?? reactionPose?.left ?? idlePose?.left ?? artLeft;
    const renderTop = attackPose?.top ?? reactionPose?.top ?? idlePose?.top ?? artTop;
    const renderScale = attackPose?.scale ?? reactionPose?.scale ?? idlePose?.scale ?? scale;
    const renderGroundX = attackPose?.groundX ?? reactionPose?.groundX ?? idlePose?.groundX ?? sx;
    const elemImpact = ELEMENT_IMPACT[elem] || null;
    const fusion = fusionSummonPalette(elem, this.summonVisuals);
    const bodyColor = fusion?.shadow ?? elemImpact?.secondary ?? C[12];
    const highlight = fusion?.highlight ?? elemImpact?.primary ?? C[14];
    const coreColor = fusion?.core ?? elemImpact?.core ?? C[31];
    const rimColor = fusion?.rim ?? elemImpact?.rim ?? C[30];

    const invoke = invokeActive ? prepareSummonInvokeV2({
      element: elem, art, left: artLeft, top: artTop,
      scale, groundX: sx, groundY: baseline, grand, progress, reducedMotion: this.settings.reducedMotion,
    }) : null;
    // E2: optional summon-only aura, independent from fusionVisuals and body palettes.
    const auraV2 = this.summonVisuals?.aura !== false && this.summonVisuals?.auraV2 && art
      ? prepareSummonAuraV2({
        element: elem, art: renderArt, left: renderLeft, top: renderTop,
        scale: renderScale, groundX: renderGroundX, groundY: baseline, grand,
        timeMs: this.summonVisuals?.previewTime ?? performance.now(),
        reducedMotion: this.settings.reducedMotion, intensity: invoke?.auraMix ?? 1,
      }) : null;

    // Summon shadow and aura
    const auraRadius = renderArt ? Math.round(renderArt.width * renderScale * (lift ? 0.31 : 0.43)) : 12;
    g.fillStyle = C[0];
    g.fillRect(renderGroundX - auraRadius, baseline - 1, auraRadius * 2, 3);
    drawSummonInvokeLayerV2(g, invoke, 'ground');
    drawSummonInvokeLayerV2(g, invoke, 'rear');
    if (auraV2) {
      drawSummonAuraLayerV2(g, auraV2, 'ground');
      drawSummonAuraLayerV2(g, auraV2, 'rear');
    } else if (!invoke && this.summonVisuals?.aura !== false) {
      const auraColor = fusion?.aura ?? elementColor[elem] ?? C[28];
      this.pixelEllipse(renderGroundX, baseline - 1, auraRadius, 3, auraColor, false);
      if (grand) this.pixelEllipse(renderGroundX, baseline - 1, auraRadius + 3, 5, rimColor, false);

      // Ambient floating elemental sparks
      if (elem && !this.settings.reducedMotion) {
        const sparkTick = Math.floor((this.summonVisuals?.previewTime ?? Date.now()) / 120);
        for (let i = 0; i < 3; i++) {
          const px = sx - 10 + ((frame * 7 + i * 9) % 20);
          const py = baseline - 8 - ((sparkTick + i * 5) % 18) + bob;
          g.fillStyle = i % 2 ? rimColor : fusion?.spark ?? highlight;
          g.fillRect(px, py, 2, 2);
        }
      }
    }

    if (art) {
      const bodyPalette = this.summonVisuals?.bodyPaletteV2 ? summonBodyPalettes.get(elem) : undefined;
      const productionFusion = this.summonVisuals?.creaturePaletteV2 ? fusionSummonPalettesV2.get(elem) : undefined;
      const palette = bodyPalette ?? fusion ?? productionFusion ?? fusedSummonPalettes.get(elem) ?? elemImpact;
      const sourceArt = reactionPose?.art.reactionPoseSource ?? attackPose?.art.attackPoseSource ?? idlePose?.art.idlePoseSource ?? renderArt;
      const sourceMark = palette ? elementVariantFor(sourceArt, palette).mark : null;
      const mark = reactionPose && sourceMark ? mapSummonReactionMark(renderArt, sourceMark)
        : attackPose && sourceMark ? mapSummonAttackMark(renderArt, sourceMark)
        : idlePose?.art.idleSourceMap && sourceMark ? mapSummonIdleMark(renderArt, sourceMark) : null;
      drawSummonInvokeBodyV2(g, invoke, () => drawSummonArt(g, renderArt, renderLeft, renderTop, renderScale,
        palette, this.summonVisuals?.marks, mark));
    } else if (cid === 'bird') {
      r(13, 5 + bob, 6, 6, bodyColor);
      r(19, 7 + bob, 4, 2, rimColor);
      r(16, 6 + bob, 2, 2, coreColor);
      r(7, 9 + bob, 8, 8, bodyColor);
      r(6, 10 + bob, 7, 5, highlight);
      r(2, 12 + bob, 5, 4, highlight);
      r(9, 17 + bob, 2, 4, rimColor);
      r(12, 17 + bob, 2, 4, rimColor);
    } else if (cid === 'snake') {
      r(12, 4 + bob, 8, 7, highlight);
      r(14, 5 + bob, 6, 5, bodyColor);
      r(16, 6 + bob, 2, 2, coreColor);
      r(20, 8 + bob, 4, 1, C[18]);
      r(4, 12 + bob, 14, 5, bodyColor);
      r(6, 16 + bob, 14, 5, highlight);
      r(18, 18 + bob, 3, 3, rimColor);
    } else if (cid === 'slime') {
      r(4, 12 + bob, 16, 10, bodyColor);
      r(6, 7 + bob, 12, 6, bodyColor);
      r(9, 4 + bob, 6, 4, bodyColor);
      r(8, 6 + bob, 3, 3, coreColor);
      r(10, 13 + bob, 4, 4, rimColor);
      r(8, 11 + bob, 2, 3, C[0]);
      r(14, 11 + bob, 2, 3, C[0]);
    } else if (cid === 'turtle') {
      r(4, 8 + bob, 16, 11, bodyColor);
      r(3, 17 + bob, 18, 3, highlight);
      r(7, 10 + bob, 4, 4, highlight);
      r(13, 10 + bob, 4, 4, highlight);
      r(19, 11 + bob, 5, 5, bodyColor);
      r(21, 12 + bob, 2, 2, coreColor);
      r(5, 19 + bob, 4, 5, bodyColor);
      r(13, 19 + bob, 4, 5, bodyColor);
    } else if (cid === 'frog') {
      r(6, 4 + bob, 4, 4, highlight);
      r(14, 4 + bob, 4, 4, highlight);
      r(8, 5 + bob, 2, 2, C[0]);
      r(14, 5 + bob, 2, 2, C[0]);
      r(5, 8 + bob, 14, 4, bodyColor);
      r(6, 11 + bob, 12, 8, highlight);
      r(2, 13 + bob, 4, 9, bodyColor);
      r(18, 13 + bob, 4, 9, bodyColor);
      r(7, 19 + bob, 3, 4, bodyColor);
      r(14, 19 + bob, 3, 4, bodyColor);
    } else if (cid === 'bear') {
      r(4, 5 + bob, 16, 13, bodyColor);
      r(13, 3 + bob, 3, 3, highlight);
      r(18, 3 + bob, 3, 3, highlight);
      r(17, 8 + bob, 6, 5, highlight);
      r(16, 7 + bob, 2, 2, coreColor);
      r(5, 17 + bob, 5, 7, bodyColor);
      r(14, 17 + bob, 5, 7, bodyColor);
    } else if (cid === 'boar') {
      r(18, 9 + bob, 3, 4, coreColor);
      r(19, 7 + bob, 2, 3, coreColor);
      r(17, 10 + bob, 4, 4, highlight);
      r(15, 8 + bob, 2, 2, rimColor);
      r(6, 4 + bob, 10, 3, highlight);
      r(4, 7 + bob, 13, 11, bodyColor);
      r(5, 18 + bob, 3, 6, bodyColor);
      r(13, 18 + bob, 3, 6, bodyColor);
    } else {
      r(6, 4 + bob, 12, 16, bodyColor);
      r(8, 6 + bob, 8, 12, highlight);
      r(9, 8 + bob, 2, 2, coreColor);
      r(13, 8 + bob, 2, 2, coreColor);
      r(4, 10 + bob, 3, 8, bodyColor);
      r(17, 10 + bob, 3, 8, bodyColor);
    }

    if (auraV2) {
      drawSummonAuraLayerV2(g, auraV2, 'rim');
      drawSummonAuraLayerV2(g, auraV2, 'foreground');
      drawSummonAuraLayerV2(g, auraV2, 'particles');
    }

    drawSummonInvokeLayerV2(g, invoke, 'front');
    if (changingLife) g.globalAlpha = baseAlpha;
    const drawHealth = () => {
      if (event?.type === 'summon_break' || (invoke && invoke.reveal < 0.8)) return;
      const hpRatio = Math.max(0, Math.min(1, summon.hp / Math.max(1, summon.maxHp)));
      const hudArt = idlePose || reactionPose ? art : renderArt;
      const hudScale = idlePose || reactionPose ? scale : renderScale;
      const hudLeft = idlePose || reactionPose ? artLeft : renderLeft;
      const hudTop = idlePose || reactionPose ? artTop : renderTop;
      const barW = hudArt ? Math.min(32, Math.max(20, Math.round(hudArt.width * hudScale * 0.65))) : 20;
      const barX = hudArt ? Math.round(hudLeft + (hudArt.width * hudScale - barW) / 2) : sx - Math.floor(barW / 2);
      const barY = hudTop === null ? baseline - 28 + bob : Math.max(5, hudTop - 5);
      const fillW = hpRatio > 0 ? Math.max(1, Math.round(barW * hpRatio)) : 0;
      const fillColor = hpRatio > 0.5 ? C[26] : hpRatio > 0.25 ? C[30] : C[18];
      g.fillStyle = C[0]; g.fillRect(barX - 1, barY - 1, barW + 2, 4);
      g.fillStyle = C[16]; g.fillRect(barX, barY, barW, 2);
      if (fillW > 0) {
        g.fillStyle = fillColor; g.fillRect(barX, barY, fillW, 2);
      }
    };
    if (deferHealth) return drawHealth;
    drawHealth();
  }

  draw(now) {
    const g = this.ctx;
    g.imageSmoothingEnabled = false;
    const elapsed = Math.max(0, now - this.started);
    const hadEvents = this.events.length > 0;
    const playing = hadEvents && elapsed < this.duration;
    const eventIndex = playing ? this.eventEnds.findIndex(end => end > elapsed) : -1;
    const eventStart = playing ? this.eventStart(eventIndex) : 0;
    const segment = (this.eventEnds?.[eventIndex] ?? 1) - eventStart;
    const event = playing ? this.events[eventIndex] : null;
    const localTime = elapsed - eventStart;
    const contactDelay = event ? this.eventContactDelay(eventIndex) : 0;
    const impact = playing && localTime >= contactDelay;
    const hitStop = !this.settings.reducedMotion && impact && event?.type === 'attack' && event.isBoss && event.heavy
      ? Math.min(event.ultimate ? 70 : 50, (segment - contactDelay) / 2)
      : 0;
    const held = hitStop > 0 && localTime < contactDelay + hitStop;
    const animationTime = hitStop
      ? contactDelay + Math.max(0, localTime - contactDelay - hitStop) * (segment - contactDelay) / (segment - contactDelay - hitStop)
      : localTime;
    const progress = playing ? Math.max(0, Math.min(1, animationTime / segment)) : 0;
    const fraction = this.settings.reducedMotion ? 1 : progress;
    const frame = Math.floor((held ? this.started + eventStart + contactDelay : now) / 180) % 4;

    let shakeX = 0;
    let shakeY = 0;
    if (!this.settings.reducedMotion && event) {
      let mag = 0;
      if (impact && event.type === 'attack' && event.isBoss && event.heavy) mag = event.ultimate ? 5 : 2;
      if (mag > 0) {
        const sinceHit = localTime - contactDelay;
        const decay = (1 - Math.min(1, sinceHit / 180)) ** 2;
        shakeX = Math.round(Math.cos(sinceHit * 0.052) * mag * decay);
        shakeY = Math.round(Math.sin(sinceHit * 0.048) * mag * decay * 0.45);
      }
    }

    g.save();
    if (shakeX || shakeY) g.translate(shakeX, shakeY);
    const backdrop = this.towerBackdrop;
    if (backdrop?.complete && backdrop.naturalWidth) {
      g.drawImage(backdrop, 0, 0, 320, 180);
      if (this.riftArt) {
        drawRiftAtmosphere(g, this.state.rift, this.riftArt, now, this.settings.reducedMotion);
      } else if (!this.settings.reducedMotion) {
        drawTowerAmbient(g, this.towerBackground, now);
      }
    } else {
      g.drawImage(this.background, 0, 0);
    }

    if (!this.settings.reducedMotion && event?.type === 'attack' && event.ultimate && progress >= 0.58 && progress <= 0.88) {
      const strobe = Math.sin((progress - 0.58) * Math.PI * 3.4);
      if (strobe > 0) {
        g.save();
        g.globalAlpha = 0.16 * strobe;
        g.fillStyle = event.sourceKind === 'tempest_archon' ? C[31] : C[16];
        g.fillRect(-10, -10, 340, 200);
        g.globalAlpha = 0.26 * strobe;
        g.fillStyle = event.sourceKind === 'tempest_archon' ? C[9] : C[30];
        g.fillRect(-10, 144, 340, 6);
        g.restore();
      }
    }

    const snap = playing && this.snapshots?.[eventIndex] ? this.snapshots[eventIndex] : null;
    const dead = snap ? snap.dead : null;
    const positions = snap ? snap.positions : this.positions();
    const attackTargetIndex = event?.target ? this.state?.enemies?.findIndex(enemy => enemy.id === event.target) ?? -1 : -1;
    const attackTargetX = attackTargetIndex >= 0 ? positions[attackTargetIndex] : null;
    const attackTargetMetrics = attackTargetIndex >= 0
      ? this.getEnemyVisualMetrics(this.state.enemies[attackTargetIndex], attackTargetX, 146, 0)
      : null;
    const attackTargetY = attackTargetMetrics?.bodyCenter?.y ?? 124;
    let radianceImpact;
    const eventTargetIndex = this.state?.enemies.findIndex(enemy => enemy.id === (event?.target || event?.source));
    const eventX = positions[eventTargetIndex] ?? 230;
    const blastX = this.blastX(event, this.state?.enemies[eventTargetIndex], eventX);
    for (const slot of snap?.puddles ?? this.state?.magmaPuddles ?? []) {
      this.drawMagmaPuddle(this.puddleX(slot));
    }
    const blackholes = snap?.blackholes?.values() ?? (this.state?.blackhole ? [this.state.blackhole] : []);
    const opening = event?.type === 'blackhole-open' ? event : null;
    for (const well of blackholes) {
      const wellX = this.puddleX(well.slot);
      if (this.settings.reducedMotion) this.drawGravityWell(wellX, vfxScale(well), now);
      else if (opening?.slot !== well.slot && !(event?.spellVfx === 'blackholeCollapse' && event.originSlot === well.slot)) {
        const pull = Boolean(event?.type === 'push' && event.pulled);
        const t = pull ? progress : (now / 1550) % 1;
        drawApprovedSpellVfx(g, 'blackholeHold', wellX, 146, t, blackholeVfxProfile(well, pull));
      }
    }
    if (opening) {
      const openingX = this.puddleX(opening.slot);
      if (this.settings.reducedMotion) this.drawGravityWell(openingX, vfxScale(opening), now);
      else drawApprovedSpellVfx(g, 'blackhole', openingX, 146, progress, blackholeVfxProfile(opening));
    }
    if (!playing && this.target?.startsWith('slot-')) {
      this.pixelEllipse(this.puddleX(Number(this.target.at(-1))), 150, 15, 4, elementColor.blackhole, false);
    }

    let activeSummon = playing && snap ? snap.summon : (this.state?.player?.summon || this.state?.summon);
    if (event?.type === 'summon_invoke') {
      activeSummon = {
        creatureId: event.creature,
        name: event.name || event.creature,
        element: event.element,
        isGrand: Boolean(event.isGrand),
        hp: event.hp,
        maxHp: event.maxHp ?? event.hp,
      };
    } else if (event?.type === 'summon_hit' && activeSummon) {
      activeSummon = {
        ...activeSummon,
        hp: Math.max(0, event.hpRemaining ?? (activeSummon.hp - (event.damage ?? 0))),
      };
    } else if (event?.type === 'summon_rebirth' && activeSummon) {
      activeSummon = { ...activeSummon, hp: event.hp ?? Math.ceil((activeSummon.maxHp ?? 1) / 2) };
    }
    const showSummon = activeSummon && (activeSummon.hp > 0
      || ['summon_hit', 'summon_counter', 'summon_rebirth', 'summon_break'].includes(event?.type));
    const summonAnchor = getSummonAnchor(activeSummon, this.summonVisuals);
    const enemyAttackTarget = event?.type === 'attack' && event.target === 'summon'
      ? getSummonBounds(activeSummon, this.summonVisuals) : null;
    const enemyAttackEdgeX = enemyAttackTarget?.right ?? ((event?.playerAbsorbed ?? event?.absorbed ?? 0) > 0 ? 68 : 62);
    const summonReaction = this.summonVisuals?.summonReactionV2 ? summonReactionKind(event) : null;
    const summonReactionPose = showSummon && summonReaction
      ? Battlefield.prototype.prepareSummonReactionPoseForEvent.call(this, activeSummon,
        summonAnchor.x, summonAnchor.baseline, event, progress)
      : null;
    let reviewedCharge = false;
    const drawReaction = () => {
      if (!summonReactionPose) return false;
      const position = [event.contactX ?? summonReactionPose.groundX + 8,
        event.contactY ?? summonReactionPose.top + summonReactionPose.art.height * summonReactionPose.scale * .48];
      if (!drawReviewedSummonVfx(g, getReviewedSummonReaction(summonReaction, activeSummon.creatureId), {
        source: position, target: position, progress, reducedMotion: this.settings.reducedMotion,
        grand: activeSummon.isGrand,
      })) drawSummonReactionFx(g, summonReactionPose, {
        kind: summonReaction, progress, reducedMotion: this.settings.reducedMotion,
        contactX: event.contactX, contactY: event.contactY,
      });
      return true;
    };
    const grandBehindActors = showSummon && activeSummon.isGrand
      && Object.hasOwn(SUMMON_ART, activeSummon.creatureId);
    const drawGrandHealth = grandBehindActors
      ? this.drawSummonSprite(activeSummon, summonAnchor.x, summonAnchor.baseline, frame, event, progress, true, attackTargetX, attackTargetY, now) : null;

    const labShape = hasBattleShape(event, this.settings.reducedMotion);
    const castGlyph = playing && this.hasCastGlyph;
    const activeBuffs = this.state?.player?.elementBuffs;
    const buffTurn = this.state?.turn ?? 0;
    const isCastingEvent = ['projectile', 'shield', 'shield-delay', 'heal', 'blast', 'fizzle', 'blackhole-open', 'timestop', 'ascension', 'summon', 'summon_invoke'].includes(event?.type)
      || (event?.type === 'damage' && event.element === 'death');
    const playerHit = event?.type === 'attack' && impact && event.amount > 0;
    const defending = event?.type === 'brace' || (event?.type === 'shield' && event.shieldKind === 'guard')
      || (event?.type === 'attack' && impact && event.playerAbsorbed > 0);
    const playerPose = event?.type === 'fall' ? 'fall' : playerHit ? 'hurt' : defending ? 'guard'
      : event?.type === 'heal' && event.target !== 'player' ? 'idle'
      : isCastingEvent || event?.castGlyph ? 'cast' : this.state?.player.hp === 0 ? 'dead' : 'idle';
    // Recoil begins at contact. Before this, most of the hurt sequence ran
    // while the projectile was still travelling and was never visible.
    const playerProgress = event?.type === 'attack' && impact
      ? Math.max(0, (animationTime - contactDelay) / Math.max(1, segment - contactDelay))
      : playerPose === 'cast' && event?.type === 'projectile'
        ? (progress < .3 ? progress * 1.5 : .45 + (progress - .3) * .55 / .7) : progress;
    g.fillStyle = C[0]; g.fillRect(38, 146, 27, 3);
    if (!castGlyph && !labShape && playerPose === 'cast' && isCastingEvent && event.type !== 'fizzle' && !this.settings.reducedMotion) {
      const castColor = elementColor[event?.element] ?? (event?.type === 'heal' ? C[26] : event?.type === 'shield' ? C[27] : C[31]);
      this.drawCasterAura(now, castColor, progress);
    }
    const playerX = 51 + (!this.summonVisuals?.playerArtV2 && playerPose === 'hurt' && !this.settings.reducedMotion && frame % 2 ? -2 : 0);
    this.sprite('wizard', playerX, 147, frame, playerPose, event?.element ?? event?.castGlyph?.elements?.[0], playerProgress, false, null, now);

    if (event?.castGlyph && !this.settings.reducedMotion) {
      drawCastGlyph(g, event.castGlyph, playerX, 146, progress);
      if (event.type === 'blast' && !event.castGlyph.ground) {
        const empowered = empoweredElements(event, activeBuffs, buffTurn);
        if (empowered.length) drawEmpoweredRelease(g, empowered, playerX + 15, playerX + 27 + progress * 12, 117, progress);
      }
    }
    if (this.state?.player.hp > 0) {
      const blessing = this.blessCastIndex >= 0 && playing
        && (eventIndex > this.blessCastIndex || (eventIndex === this.blessCastIndex && progress >= .55))
        ? this.events[this.blessCastIndex] : null;
      const colors = blessing?.castGlyph?.elements ?? (blessing ? [blessing.element] : blessingElements(activeBuffs, buffTurn));
      drawBlessStatus(g, colors, playerX, 146, now, Boolean(this.settings.reducedMotion));
    }

    let protection = snap?.protection ?? shieldProtection(this.state?.player.shield);
    if (event?.type === 'shield') protection = event.protection ?? event;
    if (event?.type === 'brace') protection = event.protection;
    if (event?.type === 'blast' && event.protection && impact) protection = event.protection;
    const playerAbsorbed = event?.playerAbsorbed ?? (event?.target === 'summon' ? 0 : (event?.absorbed ?? 0));
    const shieldHit = impact && playerAbsorbed > 0;
    const shieldCasting = event?.type === 'shield' && !event.secondary;
    if (protection.amount || shieldHit) {
      const [front, back] = protection.layerEffects ?? [];
      const primaryElem = front?.[0] ?? protection.element ?? protection.elements?.[0]
        ?? (event?.type === 'shield' ? normalizeElement(event.element) : undefined) ?? protection.shieldKind;
      const secondaryElem = back?.[0] ?? front?.[1] ?? protection.element ?? protection.elements?.[1];
      const shieldOpts = {
        grand: Boolean(protection.grand),
        large: Boolean(protection.large),
        shieldKind: protection.shieldKind ?? protection.element ?? event?.shieldKind ?? 'shield',
        restored: Boolean(protection.restored),
      };
      const shieldScale = shieldOpts.grand ? 5 : shieldOpts.large ? 2 : 1;
      const shieldBroke = shieldHit && protection.layers > (event.protection?.layers ?? 0);
      const labShield = drawBattleShield(g, 51, 146, { ...protection, shieldKind: shieldOpts.shieldKind }, {
        cast: shieldCasting, hit: shieldHit, progress, now, reducedMotion: this.settings.reducedMotion,
        tallCaster: this.summonVisuals?.playerArtV2,
      });
      if (!labShield) {
        const outerLayers = Math.max(protection.layers - 1, front?.[1] ? 1 : 0);
        for (let layer = outerLayers; layer > 0; layer--) {
          const element = protection.layerEffects?.[layer]?.[0] ?? secondaryElem;
          const outerW = Math.round((42 + 6 * layer) * shieldScale);
          const outerTop = 148 - Math.round((45 + 4 * layer) * shieldScale);
          this.barrier(51, outerTop, outerW, elementColor[element] ?? C[26], false, element, now, shieldCasting ? progress : 1, true, shieldOpts);
        }
        const shieldImpact = shieldHit && protection.layers > 0 && event.type === 'attack' && !this.settings.reducedMotion
          && drawCombatSprite(g, combatSpriteSheets.shieldBlock, Math.max(0, (progress - 0.62) / 0.38) * (shieldBroke ? 1 : 0.40), 51, 146, 0.76 * shieldScale);
        if (!shieldImpact || !shieldBroke) {
          const baseDomeW = this.summonVisuals?.playerArtV2 ? 52 : shieldOpts.shieldKind === 'guard' ? 34 : 42;
          const baseDomeH = this.summonVisuals?.playerArtV2 ? 57 : shieldOpts.shieldKind === 'guard' ? 38 : 45;
          const domeW = Math.round(baseDomeW * shieldScale);
          const domeTop = 148 - Math.round(baseDomeH * shieldScale);
          const domeColor = elementColor[primaryElem]
            ?? (event?.type === 'shield' ? elementColor[normalizeElement(event.element)] : undefined)
            ?? (shieldOpts.shieldKind === 'guard' ? C[14] : C[27]);
          this.barrier(51, domeTop, domeW, domeColor, shieldHit && !shieldImpact && !this.settings.reducedMotion, primaryElem, now, shieldCasting && !this.settings.reducedMotion ? progress : 1, false, shieldOpts);
        }
        if (shieldCasting && primaryElem === 'veil' && !this.settings.reducedMotion) this.drawSpecialVfx('veil', 51, 120, progress, shieldScale);
        if (shieldCasting && !event.secondary && primaryElem !== 'veil' && !this.settings.reducedMotion) {
          const shieldElements = [...new Set((protection.layerEffects ?? []).flat().filter(Boolean))];
          if (!shieldElements.length && ELEMENT_IMPACT[primaryElem]) shieldElements.push(primaryElem);
          this.drawShieldCastVfx(51, 119, progress, shieldScale, shieldElements, shieldOpts.shieldKind, protection.layers ?? 1);
        }
      }
      const shieldName = protection.element === 'veil' ? 'ม่าน' : protection.element === 'brace' ? 'โล่ยืนหยัด' : shieldOpts.grand ? 'มหาโล่' : 'โล่';
      this.barrierLabel(51, 79, shieldHit ? `กัน ${playerAbsorbed}${shieldBroke ? ` · ${shieldName}แตก` : ''}` : `${shieldName} ${protection.amount}`, shieldHit ? C[9] : C[8]);
    }

    if (showSummon && !grandBehindActors) {
      this.drawSummonSprite(activeSummon, summonAnchor.x, summonAnchor.baseline, frame, event, progress, false, attackTargetX, attackTargetY, now);
    }

    const renderEternityPhase = snap ? (snap.eternityPhase ?? 1) : (this.state?.eternityPhase ?? 1);
    const isF100V2 = isFloor100BossRoomV2(this.state, this.bossVisuals);
    const isEternityAbsorption = Boolean(isF100V2 && event?.type === 'boss-phase' && event.sourceKind === 'eternity_overlord' && event.phase === 2 && event.mode === 'prism');
    const isEternityRebirth = Boolean(isF100V2 && event?.type === 'boss-phase' && event.sourceKind === 'eternity_reborn' && event.phase === 3 && event.mode === 'reborn' && this.rebirthPlan);
    const f100Enemies = isF100V2 ? (this.state?.enemies ?? []) : [];
    const f100BossIdx = isF100V2 ? f100Enemies.findIndex(e => e.kind === 'eternity_overlord') : -1;
    const f100BossE = f100BossIdx >= 0 ? f100Enemies[f100BossIdx] : null;
    const f100BossMetrics = f100BossE ? this.getEnemyVisualMetrics(f100BossE, positions[f100BossIdx], 146, 0) : null;
    const f100ActorById = id => {
      const idx = f100Enemies.findIndex(e => e.id === id);
      if (idx < 0) return null;
      const e = f100Enemies[idx];
      const m = this.getEnemyVisualMetrics(e, positions[idx], 146, 0);
      return {
        id: e.id,
        kind: e.kind,
        alive: snap ? !dead?.has(e.id) : e.hp > 0,
        x: m?.chest?.x ?? positions[idx],
        y: m?.chest?.y ?? (e.kind === 'eternity_overlord' ? 76 : 116),
      };
    };
    const f100CouncilOpts = isF100V2 && f100BossE ? {
      room: this.state.room,
      rift: Boolean(this.state.rift),
      phase: renderEternityPhase,
      boss: {
        id: f100BossE.id,
        kind: f100BossE.kind,
        alive: snap ? !dead?.has(f100BossE.id) : f100BossE.hp > 0,
        x: f100BossMetrics?.chest?.x ?? positions[f100BossIdx],
        y: f100BossMetrics?.chest?.y ?? 76,
      },
      members: f100Enemies.filter(m => m.id !== f100BossE.id).map(m => f100ActorById(m.id)).filter(Boolean),
      source: event?.source ? f100ActorById(event.source) : null,
      target: event?.target ? f100ActorById(event.target) : null,
    } : null;

    const f100SwapPair = isF100V2 && event?.type === 'swap' && f100CouncilOpts && classifyCouncilEvent(event, f100CouncilOpts) === 'swap'
      ? new Set([event.source, event.target])
      : null;
    const f100AbsorbedSet = isEternityAbsorption && Array.isArray(event.absorbedIds) ? new Set(event.absorbedIds) : null;

    const councilGuardMembers = (f100CouncilOpts && renderEternityPhase === 1 && !isEternityAbsorption && !isEternityRebirth)
      ? councilProtectionState(f100CouncilOpts)
      : [];
    const councilGuardData = councilGuardMembers.length > 0
      ? { boss: f100CouncilOpts.boss, members: councilGuardMembers }
      : null;

    const renderNetherPhase = snap ? (snap.netherPhase ?? 1) : (this.state?.netherPhase ?? 1);
    const netherBossActor = this.state?.enemies?.find(e => e.kind === 'nether_dread_lord');
    const renderNetherPurged = snap
      ? Boolean(snap.netherPurged)
      : Boolean(netherBossActor && (netherBossActor.netherPurgeUntil ?? 0) >= (this.state?.turn ?? 0));
    const orderedEnemies = this.state ? this.state.enemies
      .map((enemy, index) => ({
        enemy,
        index,
        rear: resolveContextBossArt(enemy.kind, this.state, this.bossVisuals) && resolveBossLayer(enemy.kind, this.bossVisuals) === 'rear' ? 0 : 1,
      }))
      .sort((a, b) => a.rear - b.rear || a.index - b.index) : [];
    let netherChainsDrawn = false;
    orderedEnemies.forEach(({ enemy, index, rear }) => {
      if (!netherChainsDrawn && rear === 1) {
        netherChainsDrawn = true;
        this.activeEvent = event;
        this.drawNetherEncounterChains(positions, dead, playing, elapsed, now);
      }
      const alternateArt = this.alternateEnemyIds?.has(enemy.id);
      const x = positions[index];
      let moveSlot;
      if (event?.type === 'swap' && event.source === enemy.id) moveSlot = event.sourceSlot;
      else if (['swap', 'push'].includes(event?.type) && event.target === enemy.id) moveSlot = event.slot;
      const movingX = moveSlot === undefined ? x : Math.round(x + (this.enemyX(enemy, moveSlot) - x) * (this.settings.reducedMotion ? 1 : progress));
      const blastHit = event?.type === 'blast' ? event.hits.find(hit => hit.damage.target === enemy.id) : null;
      const waveHit = event?.waveHits?.find(hit => hit.target === enemy.id);
      const blastLanded = blastHit && (this.settings.reducedMotion || progress >= blastHit.arrival);
      const spearFrontLanded = event?.type === 'projectile' && Boolean(event.pierceHit) && event.target === enemy.id
        && (this.settings.reducedMotion || progress >= (event.frontContactFrac ?? 0.45));
      const spearBackLanded = event?.type === 'projectile' && Boolean(event.pierceHit) && event.pierceHit.target === enemy.id
        && (this.settings.reducedMotion || progress >= (event.backContactFrac ?? 0.72));
      const waveLanded = impact && waveHit;
      const landed = event?.waveHits ? (waveLanded ? waveHit.damage : null) : blastLanded
        ? blastHit.damage
        : spearFrontLanded
          ? event.damage
          : spearBackLanded
            ? event.pierceHit.damage
            : (!event?.pierceHit && impact && event?.target === enemy.id ? event.damage : null);
      const gone = (snap ? Boolean(dead?.has(enemy.id)) : enemy.hp <= 0) || Boolean(landed?.killed);
      const suppressedByF100Cinematic = (isEternityAbsorption && (enemy.kind === 'eternity_overlord' || f100AbsorbedSet?.has(enemy.id)))
        || (isEternityRebirth && (enemy.kind === 'eternity_reborn' || enemy.kind === 'eternity_overlord'))
        || Boolean(f100SwapPair?.has(enemy.id) && !this.settings.reducedMotion);
      if (suppressedByF100Cinematic) return;
      g.fillStyle = C[0]; g.fillRect(x - 14, 146, 28, 3);
      const hurt = (event?.type === 'damage' && event.target === enemy.id && event.amount > 0
          && ((!['death', 'deathDevastation'].includes(event.spellVfx) && !event.reflected) || impact))
        || Boolean(landed?.amount)
        || (event?.type === 'status' && event.target === enemy.id);
      const hurtElement = event?.type === 'blast'
        ? 'blast'
        : event?.type === 'status'
          ? (event.status === 'burn' ? 'fire' : event.status === 'wet' ? 'water' : 'ice')
          : (normalizeElement(event?.element) ?? 'fire');
      const attacking = event?.type === 'attack' && event.source === enemy.id;
      const charging = event?.type === 'charge' && event.source === enemy.id;
      const isFloor90V2 = Boolean(resolveBossArt(enemy.kind, this.bossVisuals) && this.isFloor90NetherActor(enemy.kind));
      const motion = attacking && !event.ultimate
        ? enemyAttackMotion(ENEMY_ATTACK_ART[enemy.kind], movingX, enemyAttackEdgeX, progress, this.settings.reducedMotion)
        : null;
      const lunge = motion?.x ?? 0;
      const deathStart = this.deathStartMs?.[enemy.id];
      const deathFrame = playing && deathStart !== undefined ? Math.max(0, Math.min(3, Math.floor((elapsed - deathStart) / 260 * 4))) : 3;

      const matchingStatus = (event?.target ?? event?.source) === enemy.id
        ? (event.type === 'status' ? event.status : event.type === 'frozen' ? 'freeze' : event.statusTick)
        : null;
      const freezeCount = snap ? (snap.frozen.get(enemy.id) ?? 0) : (enemy.freeze ?? 0);
      const snapFreezeContact = blastLanded && blastHit.statuses.some(status => status.status === 'freeze')
        ? blastHit.arrival
        : impact && event?.waveEvents?.some(status => status.target === enemy.id && status.type === 'status' && status.status === 'freeze')
          ? contactDelay / segment
          : null;
      const isFrozen = !gone && (freezeCount > 0 || matchingStatus === 'freeze' || snapFreezeContact !== null);
      const v2Bob = (this.settings.reducedMotion || isFloor90V2 || isFrozen) ? 0 : [0, -1, 0, 1][frame % 4];
      const v2Metrics = this.getEnemyVisualMetrics(enemy, movingX + lunge, 146, v2Bob);

      if (!gone && this.target === enemy.id) {
        const ringX = v2Metrics ? v2Metrics.ground.x : x;
        const ringRx = v2Metrics ? Math.max(20, Math.round(v2Metrics.ward.width * 0.45)) : (LARGE_BOSS_KINDS.has(enemy.kind) || ['elite', 'sentinel'].includes(enemy.kind) ? 22 : 15);
        this.pixelEllipse(ringX, 147, ringRx, 3, C[30], false);
        g.fillStyle = C[9];
        g.fillRect(ringX - 6, 153, 12, 1); g.fillRect(ringX - 3, 155, 6, 1);
      }

      const ward = snap ? (snap.wards[enemy.id] ?? enemy.ward) : enemy.ward;
      const spearFrontWardHit = spearFrontLanded && event.blocked;
      const spearBackWardHit = spearBackLanded && event.pierceHit.blocked;
      const wardHit = ward > 0 && (
        (waveLanded && waveHit.blocked)
        || spearFrontWardHit
        || spearBackWardHit
        || (!event?.waveHits && !event?.pierceHit && impact && event?.target === enemy.id
          && (event.type === 'dispel' || (event.type === 'projectile' && event.blocked)))
      );
      const wardHitRemaining = waveLanded ? waveHit.wardRemaining : spearFrontWardHit
        ? event.wardRemaining
        : spearBackWardHit
          ? event.pierceHit.wardRemaining
          : event?.wardRemaining;
      const wardBroke = wardHit && wardHitRemaining === 0;
      const wardStartFrac = spearFrontWardHit
        ? (event.frontContactFrac ?? 0.45)
        : spearBackWardHit
          ? (event.backContactFrac ?? 0.72)
          : contactDelay / segment;
      const wardProgress = this.settings.reducedMotion ? 0 : Math.max(0, (progress - wardStartFrac) / Math.max(0.05, 1 - wardStartFrac));
      const artProgress = wardBroke ? wardProgress : progress;
      const supporting = enemy.kind === 'support' && event?.type === 'heal' && event.source === enemy.id;
      const reflecting = event?.type === 'mirror-reflect' && event.source === enemy.id;
      const bossV2Art = !gone && v2Metrics ? resolveCanvasBossArt(enemy.kind, this.state, this.bossVisuals) : null;
      const legacyChargePose = ['charger', 'sentinel', 'rune_golem', 'storm_titan'].includes(enemy.kind);
      const chargePose = charging && (legacyChargePose || bossV2Art || (this.enemyArtV2 && getEnemyV2Profile(enemy.kind)));
      const pose = gone ? 'dead' : reflecting ? 'reflect' : wardBroke && enemy.kind === 'elite' ? 'break' : attacking || supporting ? 'attack'
        : chargePose ? 'charge'
        : enemy.kind === 'prism_crab' ? (enemy.armor <= 1 ? 'exposed' : 'idle')
        : hurt ? 'hurt' : legacyChargePose && this.state.turn % 2 === 0 ? 'ready'
        : enemy.kind === 'elite' && ward > 0 ? 'ward' : 'idle';
      const spriteX = movingX + lunge + (hurt && frame % 2 && !this.settings.reducedMotion ? 3 : 0);

      const bossGrounded = Boolean(enemy.groundedUntil >= (this.state?.turn ?? 0));
      const bossReflecting = Boolean(event?.type === 'storm-static' && event.source === enemy.id);
      const bossSupporting = Boolean(
        (event?.type === 'ward-grant-all' || event?.type === 'ward-grant' || event?.type === 'heal') && event.source === enemy.id,
      );
      const bossShocked = Boolean(
        enemy.abyssalShockUntil >= (this.state?.turn ?? 0)
        || (event?.type === 'armor-shred' && event.target === enemy.id),
      );
      const bossAnimContext = enemy.kind === 'nether_dread_lord'
        ? {
          netherPhase: renderNetherPhase,
          unsealed: renderNetherPhase === 2,
          purged: renderNetherPurged,
          supporting: bossSupporting,
          charging,
          attacking,
          hurt,
          now,
        }
        : NETHER_PILLAR_KINDS.includes(enemy.kind)
          ? { supporting: bossSupporting, charging, attacking, hurt, now }
          : (enemy.kind === 'eternity_overlord' || enemy.kind === 'eternity_reborn')
            ? {
              eternityPhase: enemy.kind === 'eternity_reborn' ? 3 : renderEternityPhase,
              affinity: enemy.affinity ?? 'ice',
              supporting: bossSupporting,
              charging,
              attacking,
              hurt,
              now,
            }
            : enemy.kind === 'chaos_weaver'
              ? {
                swapping: Boolean(event?.type === 'swap' && (event.source === enemy.id || event.target === enemy.id)),
                charging,
                attacking,
                hurt,
                now,
              }
              : enemy.kind === 'aeon_oracle'
                ? { supporting: bossSupporting, charging, attacking, hurt, now }
                : null;
      if (isF100V2 && enemy.kind === 'eternity_overlord' && councilGuardData && !gone) {
        const hitPayload = event?.waveHits ? waveHit?.damage
          : event?.type === 'blast' ? blastHit?.damage : (event?.type === 'projectile' ? event.damage : event);
        const councilHit = Boolean(impact && hitPayload && f100CouncilOpts && classifyCouncilEvent(hitPayload, f100CouncilOpts) === 'guard');
        drawEternityCouncil(g, 'guard', councilHit ? fraction : ((now / 1600) % 1), {
          ...councilGuardData,
          layer: 'rear',
          hit: councilHit,
          reducedMotion: Boolean(this.settings.reducedMotion),
          width: 320,
          height: 180,
        });
      }
      const isRewindActive = Boolean(isF100V2 && !gone && v2Metrics && isChronoRewindEvent(event, enemy));
      if (isRewindActive) {
        drawChronoRewind(g, fraction, {
          x: v2Metrics.chest.x,
          y: v2Metrics.chest.y,
          width: 320,
          height: 180,
          reducedMotion: Boolean(this.settings.reducedMotion),
          layer: 'rear',
        });
      }
      if (bossV2Art) {
        const v2Anim = evaluateBossAnimation(bossV2Art, {
          frame,
          pose,
          progress: artProgress,
          reducedMotion: Boolean(this.settings.reducedMotion),
          now,
          colors: bossV2Art.colors,
          attacking,
          charging,
          hurt,
          supporting: bossSupporting,
          shocked: bossShocked,
          selfHeal: event?.selfHeal ?? 0,
          ultimate: Boolean(event?.ultimate),
          armor: enemy.armor,
          grounded: bossGrounded,
          reflecting: bossReflecting,
          ...(bossAnimContext ?? {}),
        });
        this.drawBossLocalEffects(v2Anim.effects, v2Metrics, now, v2Anim.partStates);
      }

      this._bossArmor = enemy.armor;
      this._bossGrounded = bossGrounded;
      this._bossReflecting = bossReflecting;
      const conductivityActive = enemy.kind === 'abyssal_cthulhu' && !gone && (
        (event?.type === 'armor-shred' && event.target === enemy.id)
        || (hurt && hurtElement === 'lightning')
      );
      this._bossConductivityProgress = conductivityActive ? Math.max(0, Math.min(0.999, progress)) : null;
      const awakeningActive = enemy.kind === 'abyssal_cthulhu' && !gone && event?.type === 'boss-phase' && event.sourceKind === 'abyssal_cthulhu';
      this._bossAwakeningProgress = awakeningActive ? Math.max(0, Math.min(0.999, fraction)) : null;
      if (enemy.eliteTrait && !gone) drawEliteMark(g, spriteX, enemy.eliteTrait, this.settings.reducedMotion ? 0 : now);
      if (this.state.practiceDummy) {
        if (!gone) drawPracticeTarget(g, spriteX, hurt);
      } else this.sprite(enemy.kind, spriteX, 146 + (motion?.y ?? 0), gone ? deathFrame : isFrozen ? 0 : frame,
        isFrozen ? 'idle' : pose, hurt ? hurtElement : null, isFrozen ? 0 : artProgress, alternateArt,
        isFrozen && bossAnimContext ? { ...bossAnimContext, now: 0 } : bossAnimContext, isFrozen ? 0 : now);
      this._bossAwakeningProgress = null;
      this._bossConductivityProgress = null;
      this._bossArmor = null;
      this._bossGrounded = false;
      this._bossReflecting = false;
      if (isRewindActive) {
        drawChronoRewind(g, fraction, {
          x: v2Metrics.chest.x,
          y: v2Metrics.chest.y,
          width: 320,
          height: 180,
          reducedMotion: Boolean(this.settings.reducedMotion),
          layer: 'front',
        });
      }
      if (isF100V2 && enemy.kind === 'eternity_overlord' && councilGuardData && !gone) {
        const hitPayload = event?.waveHits ? waveHit?.damage
          : event?.type === 'blast' ? blastHit?.damage : (event?.type === 'projectile' ? event.damage : event);
        const councilHit = Boolean(impact && hitPayload && f100CouncilOpts && classifyCouncilEvent(hitPayload, f100CouncilOpts) === 'guard');
        drawEternityCouncil(g, 'guard', councilHit ? fraction : ((now / 1600) % 1), {
          ...councilGuardData,
          layer: 'front',
          hit: councilHit,
          reducedMotion: Boolean(this.settings.reducedMotion),
          width: 320,
          height: 180,
        });
      }
      if (isF100V2 && !gone && v2Metrics && (enemy.kind === 'eternity_overlord' || enemy.kind === 'eternity_reborn') && renderEternityPhase >= 2) {
        if (!this.shiftCueState || this.shiftCueState.id !== enemy.id) {
          this.shiftCueState = { id: enemy.id, affinity: enemy.affinity, anim: null };
        } else if (!isEternityAbsorption && !isEternityRebirth && isElementalShift({ id: enemy.id, kind: enemy.kind, affinity: this.shiftCueState.affinity }, enemy)) {
          this.shiftCueState = {
            id: enemy.id,
            affinity: enemy.affinity,
            anim: { fromAffinity: this.shiftCueState.affinity, toAffinity: enemy.affinity, startMs: now },
          };
        }
        if (this.shiftCueState.anim) {
          const shiftFrac = (now - this.shiftCueState.anim.startMs) / 600;
          if (shiftFrac >= 0 && shiftFrac < 1) {
            drawElementalShift(g, shiftFrac, {
              sourceX: v2Metrics.chest.x,
              sourceY: v2Metrics.chest.y,
              fromAffinity: this.shiftCueState.anim.fromAffinity,
              toAffinity: this.shiftCueState.anim.toAffinity,
              shiftAt: 0.5,
              reducedMotion: Boolean(this.settings.reducedMotion),
            });
          } else if (shiftFrac >= 1) {
            this.shiftCueState.anim = null;
          }
        }
      }

      if ((enemy.hp > 0 && !dead?.has(enemy.id)) && ward > 0) {
        const isLargeBoss = LARGE_BOSS_KINDS.has(enemy.kind);
        const bossArt = enemy.kind === 'elite' && this.spriteArt.elite?.complete && this.spriteArt.elite.naturalWidth
          ? spriteFrame('elite', pose, frame, artProgress, this.settings.reducedMotion) : null;
        const reviewedWard = this.enemyArtV2 ? reviewedEnemyWard(enemy.kind) : null;
        const wardX = reviewedWard ? spriteX : v2Metrics ? v2Metrics.ward.centerX
          : bossArt ? Math.round(spriteX - bossArt.pivot[0] + bossArt.wardCenter[0]) : x;
        const v2Profile = !v2Metrics && !bossArt && this.enemyArtV2 ? getEnemyV2Profile(enemy.kind) : null;
        const fittedWard = reviewedWard ?? this.gearRiftWard(enemy) ?? (v2Profile ? getEnemyV2Ward(enemy.kind) : null);
        const top = fittedWard ? 146 - fittedWard.height
          : v2Metrics ? Math.max(6, v2Metrics.ward.top - 4)
          : bossArt ? Math.round(146 - bossArt.pivot[1] + bossArt.wardCenter[1] - 30)
          : v2Profile ? Math.min(isLargeBoss ? 74 : 103, Math.max(6, 146 - v2Profile.height - 6))
          : isLargeBoss ? 74 : 103;
        const width = fittedWard?.width ?? (v2Metrics ? v2Metrics.ward.width : this.enemyWardWidth(enemy));
        const remaining = wardHit ? wardHitRemaining : ward;
        if (remaining) this.drawEnemyWard(wardX, top, width, remaining, Boolean(fittedWard));
        if (wardHit) {
          if (!this.settings.reducedMotion) this.drawWardImpact(wardX, top, width, wardBroke, wardProgress);
          const label = event.type === 'dispel' ? `สลายม่าน −${event.amount} ชั้น` : wardLabel(remaining);
          this.barrierLabel(wardX, top - 6, label, wardBroke ? '#f9eeff' : '#d6a2ff');
        } else if (impact && event?.type === 'projectile' && event.target === enemy.id && event.form === 'beam') {
          this.barrierLabel(wardX, top - 6, 'ทะลุม่าน', '#d6a2ff');
        }
      }

      if (isFrozen) {
        const profile = this.enemyArtV2 ? getEnemyV2Profile(enemy.kind) : null;
        const halfWidth = (profile?.width ?? 32) / 2;
        const baseline = 146 + (motion?.y ?? 0);
        const bounds = v2Metrics ?? {
          left: spriteX - halfWidth, right: spriteX + halfWidth,
          top: baseline - (profile?.height ?? 32), bottom: baseline,
        };
        const starting = matchingStatus === 'freeze' && event.type === 'status' && !freezeCount;
        const thawing = matchingStatus === 'freeze' && event.type === 'frozen' && freezeCount <= 1;
        const freezeProgress = starting || thawing ? progress
          : snapFreezeContact !== null && !freezeCount
            ? (progress - snapFreezeContact) / Math.max(.05, 1 - snapFreezeContact)
            : 1;
        drawFreezePrison(g, bounds, freezeProgress, now, this.settings.reducedMotion, thawing);
      } else if (!gone) {
        for (const [kind, active, period] of [
          ['burn', enemy.burn > 0, 760],
          ['wet', enemy.wetUntil >= this.state.turn, 980],
          ['chill', enemy.chill > 0, 1400],
        ]) {
          if (active && matchingStatus !== kind) {
            drawStatusVfx(g, v2Metrics?.ground.x ?? spriteX, 126, kind, ((now + index * 157) % period) / period,
              this.settings.reducedMotion, true);
          }
        }
      }
      if (!gone && charging) reviewedCharge = drawReviewedEnemyVfx(g, getReviewedEnemyCharge(enemy.kind, event.specialBoss, this.state.rift?.type === 'gear'), {
        source: [x, v2Metrics?.chest?.y ?? 110], target: [x, 120], progress,
        reducedMotion: this.settings.reducedMotion, charge: true,
      });
      if (!gone && charging && !reviewedCharge) {
        if (event?.specialBoss) {
          const isStorm = enemy.kind === 'tempest_archon';
          const primaryC = isStorm ? C[31] : C[16];
          const secondaryC = isStorm ? C[27] : C[19];
          const coreC = isStorm ? C[9] : C[30];
          this.pixelEllipse(x, 146, Math.round(28 + Math.sin(progress * Math.PI) * 10), 6, secondaryC, false);
          this.pixelEllipse(x, 146, 20, 4, primaryC, false);
          if (isStorm) {
            this.pixelBolt(x + Math.round(Math.sin(now / 40) * 8), 8, x, 114, now * 0.07, primaryC, coreC);
            this.pixelBolt(x - 16, 18, x - 6, 136, now * 0.05 + 2, C[22], coreC);
            this.pixelBolt(x + 16, 18, x + 6, 136, now * 0.05 + 5, C[22], coreC);
          } else {
            const pillarH = Math.round(28 + Math.sin(progress * Math.PI) * 34);
            g.save();
            g.globalAlpha = 0.55;
            g.fillStyle = secondaryC;
            g.fillRect(x - 22, 146 - pillarH, 44, pillarH);
            g.fillStyle = primaryC;
            g.fillRect(x - 14, 142 - pillarH, 28, pillarH);
            g.fillStyle = coreC;
            g.fillRect(x - 6, 138 - pillarH, 12, pillarH);
            g.restore();
          }
          for (let i = 0; i < 12; i++) {
            const ang = now / 95 + i * (Math.PI / 6);
            const dist = Math.round((1 - progress) * 34 + 6);
            const cx = Math.round(x + Math.cos(ang) * dist);
            const cy = Math.round(120 + Math.sin(ang) * (dist * 0.65));
            this.pixelDiamond(cx, cy, i % 2 === 0 ? 3 : 2, primaryC, coreC);
          }
        } else {
          this.pixelEllipse(x, 146, 18, 4, C[30], false);
          for (let i = 0; i < 6; i++) {
            const ang = now / 120 + i * 1.05;
            const dist = Math.round((1 - progress) * 20 + 4);
            const cx = Math.round(x + Math.cos(ang) * dist);
            const cy = Math.round(128 + Math.sin(ang) * (dist * 0.6));
            this.pixelDiamond(cx, cy, 2, C[30], C[31]);
          }
        }
      }
    });
    drawGrandHealth?.();

    if (!this.settings.reducedMotion) {
      for (let i = 0; i < 10; i++) {
        const x = Math.round((i * 37 + now / (170 + i * 25)) % 320);
        const y = 18 + (i * 29) % 115;
        g.fillStyle = i % 3 === 0 ? C[8] : i % 2 ? C[5] : C[4];
        g.fillRect(x, y, 1, 1);
      }
    }

    if (event) {
      const x = eventX;
      if (event.type === 'shield-delay' || (event.type === 'shield' && event.delayed)) {
        this.drawDelaySigil(51, event.delayed ? 91 : 109, progress, event.delayed);
      }
      if (['timestop', 'ascension', 'ascension-ready'].includes(event.type) && (this.settings.reducedMotion || !event.spellVfx)) {
        this.drawLegendarySigil(event.type, progress);
      }
      if (event.type === 'seal' || event.type === 'ward-grant') {
        const targetIndex = this.state.enemies.findIndex(enemy => enemy.id === event.target);
        const targetX = positions[targetIndex] ?? x;
        const label = event.type === 'seal' ? 'ติดผนึก' : 'ม่านเทิร์นหน้า';
        const netherKind = event.type === 'ward-grant' && resolveBossArt('nether_dread_lord', this.bossVisuals)
          ? netherEventKind(event, id => this.state.enemies.find(e => e.id === id)?.kind ?? null)
          : null;
        const councilWard = event.type === 'ward-grant' && isF100V2 && f100CouncilOpts && classifyCouncilEvent(event, f100CouncilOpts) === 'ward';
        if (councilWard) {
          const srcIdx = this.state.enemies.findIndex(e => e.id === event.source);
          const srcMetrics = srcIdx >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[srcIdx], positions[srcIdx], 146, 0) : null;
          const dstMetrics = targetIndex >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[targetIndex], targetX, 146, 0) : null;
          drawEternityCouncil(g, 'ward', fraction, {
            source: srcMetrics?.chest ?? { x: positions[srcIdx] ?? x, y: 112 },
            target: dstMetrics?.chest ?? { x: targetX, y: 96 },
            reducedMotion: Boolean(this.settings.reducedMotion),
            width: 320,
            height: 180,
          });
        } else if (netherKind === 'ward-transfer') {
          const srcIdx = this.state.enemies.findIndex(e => e.id === event.source);
          const srcMetrics = srcIdx >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[srcIdx], positions[srcIdx], 146, 0) : null;
          const dstMetrics = targetIndex >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[targetIndex], targetX, 146, 0) : null;
          drawNetherCombat(g, {
            kind: 'ward-transfer',
            source: srcMetrics?.head ?? { x: positions[srcIdx] ?? x, y: 112 },
            target: dstMetrics?.chest ?? { x: targetX, y: 96 },
            progress: fraction,
            reducedMotion: Boolean(this.settings.reducedMotion),
          });
        } else if (!this.settings.reducedMotion && event.type !== 'ward-grant') {
          this.drawModifierVfx(event.type, targetX, 120, fraction, true);
        }
        this.barrierLabel(targetX, 94, label, '#d6a2ff');
      }
      if (event.type === 'projectile') {
        const isPiercingSpear = event.form === 'spear' && Boolean(event.pierceHit);
        const pierceFromIdx = !isPiercingSpear && event.form === 'spear' && event.spearPhase === 'pierce' && event.pierceFrom
          ? this.state.enemies.findIndex(enemy => enemy.id === event.pierceFrom)
          : -1;
        const startX = pierceFromIdx >= 0 ? (positions[pierceFromIdx] ?? 76) : 76;
        const startY = 120;
        const primaryElement = normalizeElement(event.element);
        const color = elementColor[primaryElement] ?? C[30];
        const secondColor = event.elements?.[1] ? (elementColor[event.elements[1]] ?? C[31]) : C[9];
        const projScale = vfxScale(event);
        const empowered = this.settings.reducedMotion ? [] : empoweredElements(event, activeBuffs, buffTurn);

        if (event.waveHits) {
          const targets = event.waveHits.map(hit => {
            const slot = this.state.enemies.findIndex(enemy => enemy.id === hit.target);
            const enemy = this.state.enemies[slot];
            const baseX = positions[slot] ?? x;
            const metrics = this.getEnemyVisualMetrics(enemy, baseX, 146, 0);
            const { x: hitX, y: hitY } = metrics?.chest ?? { x: baseX, y: startY };
            const wardX = metrics?.ward.centerX ?? baseX;
            const width = metrics?.ward.width ?? this.enemyWardWidth(enemy);
            return {
              x: hitX, y: hitY, slot, width, ward: hit.blocked, damage: hit.damage,
              contactX: hit.blocked ? wardX - width / 2 + 3 : hitX,
            };
          });
          const farX = Math.max(...targets.map(target => target.x));
          const travel = Math.min(1, fraction / 0.65);
          if (labShape) {
            drawBattleShape(g, event, { x: startX, y: startY }, targets[0], fraction, null, targets);
          } else if (!this.settings.reducedMotion) {
            this.drawWaveVfx(startX, farX, color, secondColor, Boolean(event.elements?.[1]), travel, event.element, now, Boolean(event.grand), projScale);
          }
          if (empowered.length) drawEmpoweredRelease(g, empowered, startX, startX + (farX - startX) * travel, startY, travel);
          if (impact) {
            const sinceHit = this.settings.reducedMotion ? 0 : Math.max(0, (fraction - 0.65) / 0.35);
            for (const target of targets) {
              if (!target.damage) continue;
              if (!labShape && !this.settings.reducedMotion && target.damage.amount > 0) {
                this.drawHitBurstVfx(target.x, target.y, color, sinceHit, event.element, now, projScale);
              }
              this.drawDamagePopup(target.x, sinceHit, target.damage, color, target.slot % 2 ? 14 : 0, Math.max(20, target.y - 24));
            }
          }
        } else if (isPiercingSpear) {
          const backIdx = this.state.enemies.findIndex(enemy => enemy.id === event.pierceHit.target);
          const backX = positions[backIdx] ?? Math.min(290, x + 36);
          const frontEnemy = this.state.enemies[eventTargetIndex];
          const backEnemy = this.state.enemies[backIdx];
          const frontMetrics = frontEnemy ? this.getEnemyVisualMetrics(frontEnemy, x, 146, 0) : null;
          const backMetrics = backEnemy ? this.getEnemyVisualMetrics(backEnemy, backX, 146, 0) : null;
          const frontImpactX = frontMetrics ? frontMetrics.chest.x : x;
          const frontImpactY = frontMetrics ? frontMetrics.chest.y : startY;
          const backImpactX = backMetrics ? backMetrics.chest.x : backX;
          const backImpactY = backMetrics ? backMetrics.chest.y : startY;
          const frontWardCenter = frontMetrics ? frontMetrics.ward.centerX : x;
          const frontWardW = frontMetrics ? frontMetrics.ward.width : this.enemyWardWidth(frontEnemy);
          const backWardCenter = backMetrics ? backMetrics.ward.centerX : backX;
          const backWardW = backMetrics ? backMetrics.ward.width : this.enemyWardWidth(backEnemy);
          const frontTarget = event.blocked && frontEnemy
            ? frontWardCenter - frontWardW / 2 + 3
            : frontImpactX;
          const backTarget = event.pierceHit.blocked && backEnemy
            ? backWardCenter - backWardW / 2 + 3
            : backImpactX;
          const frontContactFrac = event.frontContactFrac ?? 0.45;
          const backContactFrac = event.backContactFrac ?? 0.72;
          const travel = Math.min(1, fraction / Math.max(0.05, backContactFrac));
          const px = Math.round(startX + (backTarget - startX) * travel);
          const py = Math.round(startY + (backImpactY - startY) * travel);
          const frontHit = this.settings.reducedMotion || fraction >= frontContactFrac;
          const backHit = this.settings.reducedMotion || fraction >= backContactFrac;
          if (!castGlyph && !labShape && !this.settings.reducedMotion && fraction < 0.35) {
            this.drawCastSigil(startX, startY, event.element, fraction / 0.35, projScale, secondColor, Boolean(event.elements?.[1]));
          }
          // Single continuous spear flying through front enemy to back enemy
          if (labShape) {
            drawBattleShape(g, event, { x:startX, y:startY },
              { x:frontImpactX, y:frontImpactY, contactX:frontTarget, ward:event.blocked, slot:eventTargetIndex },
              fraction,
              { x:backImpactX, y:backImpactY, contactX:backTarget, ward:event.pierceHit.blocked, slot:backIdx });
          } else this.drawSpearVfx(startX, startY, backTarget, px, py, travel, fraction, event, secondColor, now, backContactFrac, {
            frontHit,
            frontTargetX: frontTarget,
            frontImpactY,
            frontImpactFrac: frontHit ? Math.min(1, (fraction - frontContactFrac) / Math.max(0.12, 1 - frontContactFrac)) : 0,
            backHit,
            backImpactY,
            backEvent: event.pierceHit,
          });
          if (empowered.length) drawEmpoweredRelease(g, empowered, startX, px, py, travel);
          if (!this.settings.reducedMotion) {
            for (const modifier of event.visualModifiers ?? []) {
              if (travel < 1) this.drawModifierVfx(modifier, px, py, fraction, false);
            }
            for (const element of labShape ? [] : event.elements ?? [event.element]) {
              if (travel < 1) {
                this.drawHybridVfx(element, px, py, fraction, projScale, false);
                this.drawAscendedVfx(element, px, py, fraction, projScale, false);
                this.drawBasicElementVfx(element, px, py, fraction, projScale, false);
              }
              if (frontHit && !event.blocked && event.damage?.amount > 0) {
                const hitP = Math.min(1, (fraction - frontContactFrac) / Math.max(0.15, 1 - frontContactFrac));
                this.drawHybridVfx(element, frontImpactX, frontImpactY, hitP, projScale, true);
                this.drawAscendedVfx(element, frontImpactX, frontImpactY, hitP, projScale, true);
                this.drawBasicElementVfx(element, frontImpactX, frontImpactY, hitP, projScale, true);
              }
              if (backHit && !event.pierceHit.blocked && event.pierceHit.damage?.amount > 0) {
                const hitP = Math.min(1, (fraction - backContactFrac) / Math.max(0.12, 1 - backContactFrac));
                this.drawHybridVfx(element, backImpactX, backImpactY, hitP, projScale, true);
                this.drawAscendedVfx(element, backImpactX, backImpactY, hitP, projScale, true);
                this.drawBasicElementVfx(element, backImpactX, backImpactY, hitP, projScale, true);
              }
            }
          }
          if (frontHit && event.damage) {
            const sinceFront = this.settings.reducedMotion ? 0 : Math.min(1, (fraction - frontContactFrac) / Math.max(0.15, 1 - frontContactFrac));
            this.drawDamagePopup(frontImpactX, sinceFront, event.damage, color, 0, Math.max(20, frontImpactY - 24));
          }
          if (backHit && event.pierceHit.damage) {
            const sinceBack = this.settings.reducedMotion ? 0 : Math.min(1, (fraction - backContactFrac) / Math.max(0.12, 1 - backContactFrac));
            this.drawDamagePopup(backImpactX, sinceBack, event.pierceHit.damage, color, 14, Math.max(20, backImpactY - 24));
          }
        } else {
          const targetEnemy = this.state.enemies[eventTargetIndex];
          const targetMetrics = this.getEnemyVisualMetrics(targetEnemy, x, 146, 0);
          const wardCenter = targetMetrics ? targetMetrics.ward.centerX : x;
          const wardW = targetMetrics ? targetMetrics.ward.width : this.enemyWardWidth(targetEnemy);
          const impactX = targetMetrics ? targetMetrics.chest.x : x;
          const impactY = targetMetrics ? targetMetrics.chest.y : startY;
          const travel = Math.min(1, fraction / 0.65);
          const target = event.blocked && ['shot', 'blast', 'chakram', 'spear', 'axe'].includes(event.form)
            ? wardCenter - wardW / 2 + 3 : impactX;
          const px = Math.round(startX + (target - startX) * travel);
          const arcLift = ['shot', 'blast'].includes(event.form) ? Math.sin(travel * Math.PI) * 16 : 0;
          const py = Math.round(startY + (impactY - startY) * travel - arcLift);
          if (event.castGlyph?.radiance && !this.settings.reducedMotion) {
            radianceImpact = {x: target, y: impactY};
            if (['shot','blast','chakram','axe','spear'].includes(event.form)) {
              drawRadiantTrail(g,event.castGlyph,travel,startX,startY,target,impactY,Boolean(arcLift));
            }
          }

          if (!castGlyph && !labShape && !this.settings.reducedMotion && fraction < 0.4 && pierceFromIdx < 0) {
            this.drawCastSigil(startX, startY, event.element, fraction / 0.4, projScale, secondColor, Boolean(event.elements?.[1]));
          }
          if (labShape) {
            if (event.blastVfxTail && fraction < .35) {
              const tail = event.blastVfxTail;
              const center = this.blastX(tail, this.state.enemies[eventTargetIndex], x);
              drawBlastImpact(g, tail, center, 146, .73 + fraction * .76, []);
            }
            drawBattleShape(g, event, { x:startX, y:startY },
              { x:impactX, y:impactY, contactX:target, ward:event.blocked, slot:eventTargetIndex }, fraction);
          } else if (event.form === 'beam') {
            this.drawBeamVfx(startX, startY, px, event.element, secondColor, Boolean(event.elements?.[1]), fraction, now, event);
          } else if (event.form === 'wave') {
            this.drawWaveVfx(startX, impactX, color, secondColor, Boolean(event.elements?.[1]), travel, event.element, now, Boolean(event.grand), projScale);
          } else if (event.form === 'storm') {
            this.drawStormVfx(impactX, event.element, fraction, event.elements?.[1], now, Boolean(event.grand), projScale);
          } else if (event.form === 'chakram') {
            this.drawChakramVfx(startX, startY, target, px, py, travel, fraction, event, secondColor, now, impactY);
          } else if (event.form === 'spear') {
            this.drawSpearVfx(startX, startY, target, px, py, travel, fraction, event, secondColor, now, 0.65, { frontImpactY: impactY, backImpactY: impactY });
          } else if (event.form === 'axe') {
            this.drawAxeVfx(px, py, color, impact, fraction, event.blocked);
          } else {
            this.drawShotVfx(startX, startY, target, px, py, travel, fraction, event, secondColor, now, impactY);
          }
          if (empowered.length) drawEmpoweredRelease(g, empowered, startX, px, py, travel);
          if (!this.settings.reducedMotion) {
            if (event.lightPenalty && !impact) this.drawLightTrail(px, py, fraction);
            if (event.lightPierce && impact && !event.blocked && event.damage?.amount > 0) {
              this.drawLightTrail(target, impactY, fraction, event.lightPierce);
            }
            for (const modifier of event.visualModifiers ?? []) {
              if (travel < 1) this.drawModifierVfx(modifier, event.form === 'storm' ? impactX : px, event.form === 'storm' ? Math.max(24, impactY - 10) : py, fraction, false);
            }
            if (!labShape && event.form === 'storm' && event.element === 'storm') this.drawNeutralStormVfx(impactX, fraction, projScale);
            if (event.shellBlast && travel < 1) this.drawBlastAccents(px, py, fraction, projScale, event.elements, false, false);
            for (const element of labShape ? [] : event.elements ?? [event.element]) {
              if (travel < 1) {
                const vx = event.form === 'storm' ? impactX : px;
                const vy = event.form === 'storm' ? Math.max(24, impactY - 10) : py;
                this.drawHybridVfx(element, vx, vy, fraction, projScale, false);
                this.drawAscendedVfx(element, vx, vy, fraction, projScale, false);
                this.drawBasicElementVfx(element, vx, vy, fraction, projScale, false);
              } else if (!event.blocked && event.damage?.amount > 0) {
                const hitProgress = (fraction - 0.65) / 0.35;
                this.drawHybridVfx(element, impactX, impactY, hitProgress, projScale, true);
                this.drawAscendedVfx(element, impactX, impactY, hitProgress, projScale, true);
                this.drawBasicElementVfx(element, impactX, impactY, hitProgress, projScale, true);
              }
            }
          }
          if (impact && event.damage) {
            const sinceHit = this.settings.reducedMotion ? 0 : Math.max(0, (fraction - 0.65) / 0.35);
            if (!labShape && event.form === 'wave' && event.damage.amount > 0 && !this.settings.reducedMotion) {
              this.drawHitBurstVfx(impactX, impactY, color, sinceHit, event.element, now, projScale);
            }
            this.drawDamagePopup(impactX, sinceHit, event.damage, color, 0, Math.max(20, impactY - 24));
          }
        }
      }

      if (event.type === 'chain-lightning' && event.damage) {
        const sourceIndex = this.state.enemies.findIndex(enemy => enemy.id === event.source);
        const palette = ELEMENT_IMPACT[event.element] ?? ELEMENT_IMPACT.asani;
        const chainScale = vfxScale(event);
        if (!this.settings.reducedMotion) {
          this.pixelBolt(positions[sourceIndex], 120, x, 120, now * 0.04, palette.primary, palette.core, Math.min(5, chainScale));
        }
        this.drawDamagePopup(x, this.settings.reducedMotion ? 0 : fraction, event.damage, palette.primary);
      }

      if (event.type === 'magma-puddle' || event.type === 'magma-erupt') {
        const center = this.puddleX(event.slot);
        this.drawMagmaPuddle(center);
        if (event.type === 'magma-erupt' && !this.settings.reducedMotion) {
          this.drawElementalImpactFlash(center, 143 - Math.round(Math.sin(fraction * Math.PI) * 15), 'magma', fraction);
        }
        if (event.damage) this.drawDamagePopup(center, this.settings.reducedMotion ? 0 : fraction, event.damage, elementColor.magma);
      }

      if (event.type === 'blast') {
        const center = blastX;
        const elem = normalizeElement(event.element) ?? 'blast';
        const blastMult = vfxScale(event);
        const groundBlast = usesBlastImpact(event, this.settings.reducedMotion);
        if (groundBlast) {
          const origin = event.blastVfxOrigin;
          if (fraction < .30 && hasBattleShape(origin, false)) {
            const enemy = this.state.enemies[eventTargetIndex];
            const y = this.getEnemyVisualMetrics(enemy, center, 146, 0)?.chest.y ?? 120;
            g.save();
            try {
              g.globalAlpha *= .75 * (1 - fraction / .30);
              drawBattleShape(g, origin, { x:76, y:120 },
                { x:center, y, slot:eventTargetIndex, ward:false }, .78 + fraction * .54);
            } finally {
              g.restore();
            }
          }
          drawBlastImpact(g, event, center, 146, fraction, event.hits);
        } else if (event.spellVfx) {
          const trail = event.meteorVfx?.previous;
          if (event.spellVfx === 'meteor' && trail && fraction < .49) {
            const i = this.state.enemies.findIndex(enemy => enemy.id === trail.target);
            const priorX = this.blastX(trail, this.state.enemies[i], positions[i] ?? this.puddleX(trail.originSlot));
            drawApprovedSpellVfx(g, 'meteorAfterglow', priorX, 146, .32 + fraction * 1.38, event.meteorVfx);
          }
          drawApprovedSpellVfx(g, event.spellVfx, center, 146, fraction, event.meteorVfx ?? event.blackholeVfx);
        } else if (elem === 'meteor' && !this.settings.reducedMotion && fraction < 0.38) {
          const descent = fraction / 0.38;
          const mx = Math.round(center - 44 * (1 - descent));
          const my = Math.round(6 + 118 * descent);
          const boulderR = Math.round(7 * blastMult);
          const trailStepX = Math.round(6 * Math.min(2.5, blastMult));
          const trailStepY = Math.round(14 * Math.min(2, blastMult));
          for (let t = 1; t <= 6; t++) {
            const tx = Math.round(mx - t * trailStepX);
            const ty = Math.round(my - t * trailStepY);
            this.pixelCircle(tx, ty, Math.max(2, Math.round(boulderR * (1 - t / 7))), t % 2 ? ELEMENT_IMPACT.meteor.secondary : ELEMENT_IMPACT.meteor.primary, true);
          }
          this.pixelCircle(mx, my, boulderR + Math.max(2, Math.round(2 * blastMult)), ELEMENT_IMPACT.meteor.secondary, true);
          this.pixelCircle(mx, my, boulderR, ELEMENT_IMPACT.meteor.primary, true);
          this.pixelCircle(mx + Math.round(blastMult), my + Math.round(blastMult), Math.max(3, Math.round(boulderR * 0.6)), ELEMENT_IMPACT.meteor.core, true);
        } else if (elem === 'fire' && !event.devastation && !event.radius && !event.grand) {
          this.drawFireBurst(center, fraction, event.targets, positions, blastMult, elem);
        } else {
          if (!this.settings.reducedMotion) this.drawElementalImpactFlash(center, 126, elem, fraction, blastMult);
          const scale = blastMult * (event.devastation ? 1.35 : !event.grand && event.radius === 2 ? 1.5 : 1) * (event.scale === 0.6 ? 0.8 : 1);
          this.drawExplosionVfx(center, 126, fraction, event.targets, positions, elem, scale, event.elements?.[1], Boolean(event.devastation));
          if (!this.settings.reducedMotion && elem === 'meteor') this.drawSpecialVfx('meteor', center, 140, (fraction - 0.38) / 0.62, blastMult);
        }
        if (!groundBlast && !event.spellVfx && !this.settings.reducedMotion && elem !== 'meteor' && elem !== 'blackhole') {
          this.drawBlastAccents(center, 126, fraction, blastMult, event.elements?.length ? event.elements : [elem], Boolean(event.devastation), event.target === 'player');
        }
        for (const { damage, arrival, x: hitX, labelLift } of event.hits) {
          if (fraction < arrival) continue;
          const sinceHit = this.settings.reducedMotion ? 0 : (fraction - arrival) / (1 - arrival);
          const hitIdx = damage.target === 'player' ? -1 : this.state.enemies.findIndex(e => e.id === damage.target);
          const hitEnemy = hitIdx >= 0 ? this.state.enemies[hitIdx] : null;
          const hitMetrics = hitEnemy ? this.getEnemyVisualMetrics(hitEnemy, hitX, 146, 0) : null;
          this.drawDamagePopup(hitMetrics?.chest?.x ?? hitX, sinceHit, damage, elementColor[elem] ?? ELEMENT_IMPACT.blast.primary, labelLift, hitMetrics ? Math.max(20, hitMetrics.chest.y - 24) : 96);
        }
      }

      if (event.type === 'damage') {
        const elem = normalizeElement(event.element) ?? 'fire';
        const color = elementColor[elem] ?? ELEMENT_IMPACT.fire.primary;
        const dmgScale = vfxScale(event);
        const dmgEnemy = eventTargetIndex >= 0 ? this.state.enemies[eventTargetIndex] : null;
        const dmgMetrics = dmgEnemy ? this.getEnemyVisualMetrics(dmgEnemy, x, 146, 0) : null;
        const dmgX = dmgMetrics ? dmgMetrics.chest.x : x;
        const dmgY = dmgMetrics ? dmgMetrics.chest.y : 124;
        const popupY = dmgMetrics ? Math.max(20, dmgY - 24) : 96;
        const isDeathSpell = event.spellVfx === 'death' || event.spellVfx === 'deathDevastation';
        if (event.summonImpact && this.summonVisuals?.summonCombatV2) {
          drawSummonCombatV2(g, {
            ...event.summonImpact,
            element: event.summonImpact.element ?? elem, sourceX: Math.min(summonAnchor.x, dmgX - 1), sourceY: dmgY,
            targetX: dmgX, targetY: dmgY, progress: fraction, impactOnly: true,
            gesture: ATTACK_PROFILES[event.summonImpact.creature]?.type,
            damaging: (event.actual ?? event.amount) > 0, reducedMotion: this.settings.reducedMotion,
          });
          this.drawDamagePopup(dmgX, this.settings.reducedMotion ? 0 : fraction, event, color, 0, popupY);
        } else if (event.reflected) {
          const boltTravel = this.settings.reducedMotion ? 1 : Math.min(1, fraction / 0.55);
          const startRX = 58;
          const startRY = 118;
          const bx = Math.round(startRX + (dmgX - startRX) * boltTravel);
          const by = Math.round(startRY + (dmgY - startRY) * boltTravel - Math.sin(boltTravel * Math.PI) * 10);
          const pal = ELEMENT_IMPACT[elem] ?? ELEMENT_IMPACT.plasma;
          this.pixelBolt(startRX, startRY, bx, by, this.settings.reducedMotion ? 0 : now * 0.08, pal.primary, pal.core);
          this.pixelDiamond(bx, by, 4, pal.core, pal.primary);
          if (impact && event.amount > 0 && !this.settings.reducedMotion) {
            const hitP = Math.max(0, (fraction - 0.55) / 0.45);
            this.drawElementalImpactFlash(dmgX, dmgY, elem, hitP, dmgScale);
            this.drawHitBurstVfx(dmgX, dmgY, color, hitP, elem, now, dmgScale);
          }
          if (impact) {
            this.drawDamagePopup(dmgX, this.settings.reducedMotion ? 0 : Math.max(0, (fraction - 0.55) / 0.45), event, color, 0, popupY);
          }
        } else {
          if (event.statusTick === 'burn' && event.amount > 0) {
            this.drawStatusBurstVfx(dmgX, dmgY, 'burn', fraction);
          } else if (event.amount > 0 && !this.settings.reducedMotion) {
            if (isDeathSpell) {
              const srcIdx = event.source && event.source !== 'player' ? this.state.enemies.findIndex(e => e.id === event.source) : -1;
              const srcEnemy = srcIdx >= 0 ? this.state.enemies[srcIdx] : null;
              const srcMetrics = srcEnemy ? this.getEnemyVisualMetrics(srcEnemy, positions[srcIdx], 146, 0) : null;
              const originX = event.source && event.source !== 'player' ? (srcMetrics?.chest?.x ?? positions[srcIdx] ?? 51) : 51;
              drawApprovedSpellVfx(g, event.spellVfx, dmgX, 146, fraction, { originX, power: 1 });
            } else if (elem === 'death') {
              this.drawDeathVfx(dmgX, dmgY, fraction, now);
              this.drawSpecialVfx('death', dmgX, dmgY, fraction, dmgScale);
            } else {
              this.drawElementalImpactFlash(dmgX, dmgY, elem, fraction, dmgScale);
              this.drawHitBurstVfx(dmgX, dmgY, color, fraction, elem, now, dmgScale);
            }
          }
          if (!isDeathSpell || impact) {
            const popupFrac = isDeathSpell
              ? (this.settings.reducedMotion ? 0 : Math.max(0, (fraction - 0.48) / 0.52))
              : this.settings.reducedMotion ? 0 : fraction;
            this.drawDamagePopup(dmgX, popupFrac, event, color, 0, popupY);
          }
        }
      }

      if (event.spellVfx === 'timestop') drawApprovedSpellVfx(g, 'timestop', 160, 139, fraction);
      if (event.spellVfx === 'ascension') drawApprovedSpellVfx(g, 'ascension', 51, 146, fraction);
      if (event.spellVfx === 'fillMana') drawApprovedSpellVfx(g, 'fillMana', 51, 146, fraction, event.recoveryVfx);
      else if (event.type === 'mana-refund' && event.restored && this.settings.reducedMotion) {
        this.pixelEllipse(51, 146, 13, 4, C[27], false);
        this.pixelCircle(51, 126, 7, C[27], false);
        this.pixelDiamond(51, 118, 3, C[9], C[31]);
        this.drawFloatingPopup(51, 96, `+${event.restored} MP`, C[9], C[27]);
      }

      if (event.type === 'heal') {
        const px = event.target === 'player' ? 51 : x;
        const netherHealKind = resolveBossArt('nether_dread_lord', this.bossVisuals)
          ? netherEventKind(event, id => this.state.enemies.find(e => e.id === id)?.kind ?? null)
          : null;
        if (netherHealKind === 'soul-transfer' || netherHealKind === 'soul-drain') {
          const srcIdx = this.state.enemies.findIndex(e => e.id === event.source);
          const dstIdx = this.state.enemies.findIndex(e => e.id === event.target);
          const srcMetrics = srcIdx >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[srcIdx], positions[srcIdx], 146, 0) : null;
          const dstMetrics = dstIdx >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[dstIdx], positions[dstIdx], 146, 0) : null;
          const soulSource = netherHealKind === 'soul-drain' ? dstMetrics?.chest : null;
          if (!soulSource || !drawReviewedEnemyVfx(g, 50, {
            source: [soulSource.x, soulSource.y], target: [51, 120],
            progress: fraction, reducedMotion: this.settings.reducedMotion,
          })) drawNetherCombat(g, {
            kind: netherHealKind,
            source: netherHealKind === 'soul-drain' ? { x: 51, y: 120 } : (srcMetrics?.head ?? { x: positions[srcIdx] ?? x, y: 114 }),
            target: dstMetrics?.chest ?? { x: px, y: 96 },
            progress: fraction,
            reducedMotion: Boolean(this.settings.reducedMotion),
          });
        } else {
          if (event.spellVfx) drawApprovedSpellVfx(g, event.spellVfx, px, 146, fraction, event.recoveryVfx);
          else this.drawHealVfx(px, 146, fraction, now, event);
          if (!event.spellVfx && event.source === 'player' && !this.settings.reducedMotion) this.drawHealingSigil(px, 146, fraction, event.healKind, vfxScale(event));
        }
        const healEdge = event.healKind === 'grand' ? C[31] : event.source !== 'player' ? C[22] : C[26];
        if (!this.hpNumbersInHud) this.drawFloatingPopup(px, 96 - Math.round(fraction * 12), `+${event.amount} HP`, C[9], healEdge);
      }

      if (event.type === 'buff') {
        const px = 51;
        const elem = event.element ?? event.families?.[0] ?? 'fire';
        const pal = ELEMENT_IMPACT[elem] ?? ELEMENT_IMPACT.fire;
        if (!this.settings.reducedMotion) drawBuffApplication(g, event, px, 146, fraction);
        this.drawFloatingPopup(px, 92 - Math.round(fraction * 14), `+${event.pct}%`, pal.core, pal.primary);
      }

      if (event.type === 'attack') {
        const hitsSummon = event.target === 'summon';
        const attackTargetX = hitsSummon ? summonAnchor.x : 51;
        const ultPopupX = hitsSummon && !(event.amount > 0) ? summonAnchor.x : 51;
        this.drawEnemyAttackVfx(x, attackTargetX, fraction, impact, event, now, {
          edgeX: enemyAttackEdgeX,
          y: enemyAttackTarget ? Math.round(enemyAttackTarget.top + enemyAttackTarget.height * .55) : 122,
        });
        if (impact) {
          if (event.ultimate && (!this.hpNumbersInHud || !event.amount)) {
            const ultTitle = event.sourceKind === 'eternity_reborn'
              ? '✨ ซูเปอร์โนวาดับจักรวาล!'
              : event.sourceKind === 'eternity_overlord'
                ? '🌌 คลื่นทำลายกาลอวกาศ!'
                : event.sourceKind === 'tempest_archon'
                  ? '⚡ อสุนีพิพากษา!'
                  : event.sourceKind === 'volcano_colossus'
                    ? '🌋 ภูเขาไฟพิโรธ!'
                    : event.sourceKind === 'abyssal_cthulhu'
                      ? '🌊 มหาคลื่นสึนามิบาดาล!'
                      : event.sourceKind === 'nether_dread_lord'
                        ? '💀 เปลวเพลิงนรกานต์พิพากษา!'
                        : '💥 พิพากษาเพลิง!';
            const ultText = event.amount > 0
              ? `${ultTitle} −${event.amount} HP`
              : hitsSummon
                ? `${ultTitle} แนวหน้ารับไว้!`
                : `${ultTitle} ติดโล่!`;
            const isEternityUlt = event.sourceKind === 'eternity_overlord' || event.sourceKind === 'eternity_reborn';
            const ultFg = isEternityUlt ? C[31] : event.sourceKind === 'abyssal_cthulhu' ? C[27] : event.sourceKind === 'tempest_archon' ? C[31] : event.sourceKind === 'nether_dread_lord' ? C[23] : C[30];
            const ultEdge = isEternityUlt ? C[22] : event.sourceKind === 'abyssal_cthulhu' ? C[25] : event.sourceKind === 'tempest_archon' ? C[27] : event.sourceKind === 'nether_dread_lord' ? C[18] : C[19];
            this.drawFloatingPopup(ultPopupX, 86 - Math.round((fraction - 0.5) * 18), ultText, ultFg, ultEdge);
          } else if (event.amount > 0 && !this.hpNumbersInHud) {
            this.drawFloatingPopup(51, 94 - Math.round((fraction - 0.5) * 16), `−${event.amount} HP`, C[9], C[19]);
          }
          if (event.manaDrain > 0) {
            const drainIcon = event.sourceKind === 'eternity_reborn' ? '🌌' : '🐙';
            this.drawFloatingPopup(51, 74 - Math.round((fraction - 0.5) * 14), `${drainIcon} −${event.manaDrain} MP`, C[23], C[20]);
          }
        }
      }

      if (f100SwapPair && !this.settings.reducedMotion) {
        const srcEnemy = this.state.enemies.find(e => e.id === event.source);
        const dstEnemy = this.state.enemies.find(e => e.id === event.target);
        if (srcEnemy && dstEnemy) {
          const srcIdx = this.state.enemies.indexOf(srcEnemy);
          const dstIdx = this.state.enemies.indexOf(dstEnemy);
          const srcFromX = positions[srcIdx];
          const dstFromX = positions[dstIdx];
          const srcToX = this.enemyX(srcEnemy, event.sourceSlot);
          const dstToX = this.enemyX(dstEnemy, event.slot);
          const srcMetricsFrom = this.getEnemyVisualMetrics(srcEnemy, srcFromX, 146, 0);
          const dstMetricsFrom = this.getEnemyVisualMetrics(dstEnemy, dstFromX, 146, 0);
          const actors = [
            {
              id: srcEnemy.id,
              from: { x: srcFromX, y: srcMetricsFrom?.bodyCenter?.y ?? 112 },
              to: { x: srcToX, y: srcMetricsFrom?.bodyCenter?.y ?? 112 },
              width: srcMetricsFrom?.width ?? 60,
              height: srcMetricsFrom?.height ?? 60,
            },
            {
              id: dstEnemy.id,
              from: { x: dstFromX, y: dstMetricsFrom?.bodyCenter?.y ?? 112 },
              to: { x: dstToX, y: dstMetricsFrom?.bodyCenter?.y ?? 112 },
              width: dstMetricsFrom?.width ?? 60,
              height: dstMetricsFrom?.height ?? 60,
            },
          ];
          if (!this.swapSnapshotCache || this.swapSnapshotCache.eventIndex !== eventIndex) {
            const s1 = this.captureBossActorCanvas(srcEnemy.kind, srcFromX, 146, { swapping: true });
            const s2 = this.captureBossActorCanvas(dstEnemy.kind, dstFromX, 146, { eternityPhase: renderEternityPhase, affinity: dstEnemy.affinity ?? 'ice' });
            this.swapSnapshotCache = {
              eventIndex,
              snaps: {
                [srcEnemy.id]: s1,
                [dstEnemy.id]: s2,
              },
            };
          }
          drawEternityCouncil(g, 'swap', progress, { layer: 'rear', actors, reducedMotion: false, width: 320, height: 180 });
          for (const actor of actors) {
            const snapImg = this.swapSnapshotCache.snaps[actor.id];
            if (snapImg) drawCouncilSwapActor(g, snapImg, actor, progress, false);
          }
          drawEternityCouncil(g, 'swap', progress, { layer: 'front', actors, reducedMotion: false, width: 320, height: 180 });
        }
      }

      if (event.type === 'boss-phase') {
        const wave = Math.sin(fraction * Math.PI);
        const isNether = event.sourceKind === 'nether_dread_lord';
        const isEternity = event.sourceKind === 'eternity_overlord' || event.sourceKind === 'eternity_reborn';
        let suppressPhasePopup = false;
        if (isEternityAbsorption) {
          const bossIdx = this.state.enemies.findIndex(e => e.kind === 'eternity_overlord');
          const boss = bossIdx >= 0 ? this.state.enemies[bossIdx] : null;
          const bossX = bossIdx >= 0 ? positions[bossIdx] : 228;
          const bossMetrics = boss ? this.getEnemyVisualMetrics(boss, bossX, 146, 0) : null;
          if (!this.councilSnapshotCache || this.councilSnapshotCache.eventIndex !== eventIndex) {
            const oldRaw = boss ? this.captureBossActorSnapshot('eternity_overlord', bossX, 146, { eternityPhase: 1, affinity: 'ice' }) : null;
            const newRaw = boss ? this.captureBossActorSnapshot('eternity_overlord', bossX, 146, { eternityPhase: 2, affinity: boss.affinity ?? 'earth' }) : null;
            const sources = (Array.isArray(event.absorbedIds) ? event.absorbedIds : []).map(id => {
              const idx = this.state.enemies.findIndex(e => e.id === id);
              if (idx < 0) return null;
              const ally = this.state.enemies[idx];
              const ax = positions[idx];
              const aMetrics = this.getEnemyVisualMetrics(ally, ax, 146, 0);
              const raw = this.captureBossActorSnapshot(ally.kind, ax, 146, {});
              return {
                id,
                x: aMetrics?.chest?.x ?? ax,
                y: aMetrics?.chest?.y ?? 116,
                affinity: ally.affinity ?? 'lightning',
                snapshot: raw ? prepareCouncilSnapshot(raw) : null,
              };
            }).filter(Boolean);
            this.councilSnapshotCache = {
              eventIndex,
              oldSnapshot: oldRaw ? prepareCouncilSnapshot(oldRaw) : null,
              newSnapshot: newRaw ? prepareCouncilSnapshot(newRaw) : null,
              sources,
            };
          }
          drawCouncilAbsorption(g, fraction, {
            oldSnapshot: this.councilSnapshotCache.oldSnapshot,
            newSnapshot: this.councilSnapshotCache.newSnapshot,
            sources: this.councilSnapshotCache.sources,
            absorbed: event.absorbed ?? 0,
            centerX: bossMetrics?.chest?.x ?? bossX,
            centerY: bossMetrics?.chest?.y ?? 76,
            width: 320,
            height: 180,
            reducedMotion: Boolean(this.settings.reducedMotion),
          });
        } else if (isEternityRebirth) {
          const localElapsed = Math.max(0, elapsed - this.eventStart(eventIndex));
          const rebirthP = rebirthProgressFromElapsed(localElapsed, this.rebirthPlan.timing);
          const stage = rebirthStage(rebirthP, Boolean(this.settings.reducedMotion));
          if (stage !== 'reveal') suppressPhasePopup = true;
          const rebornIdx = this.state.enemies.findIndex(e => e.kind === 'eternity_reborn');
          const reborn = rebornIdx >= 0 ? this.state.enemies[rebornIdx] : null;
          const rebornX = rebornIdx >= 0 ? positions[rebornIdx] : 224;
          const rebornMetrics = reborn ? this.getEnemyVisualMetrics(reborn, rebornX, 146, 0) : null;
          if (!this.rebirthSnapshotCache || this.rebirthSnapshotCache.eventIndex !== eventIndex) {
            const out = event.outgoingBoss;
            const outX = out ? this.enemyX({ kind: out.kind, slot: out.slot }, out.slot) : 224;
            const oldRaw = out ? this.captureBossActorSnapshot(out.kind, outX, 146, { eternityPhase: out.eternityPhase ?? 2, affinity: out.affinity ?? 'ice' }) : null;
            const newRaw = reborn ? this.captureBossActorSnapshot('eternity_reborn', rebornX, 146, { eternityPhase: 3, affinity: reborn.affinity ?? 'earth' }) : null;
            this.rebirthSnapshotCache = {
              eventIndex,
              oldSnapshot: oldRaw ? prepareRebirthSnapshot(oldRaw) : null,
              newSnapshot: newRaw ? prepareRebirthSnapshot(newRaw) : null,
            };
          }
          drawEternityRebirth(g, rebirthP, {
            oldSnapshot: this.rebirthSnapshotCache.oldSnapshot,
            newSnapshot: this.rebirthSnapshotCache.newSnapshot,
            centerX: rebornMetrics?.chest?.x ?? rebornX,
            centerY: rebornMetrics?.chest?.y ?? 82,
            groundY: 146,
            width: 320,
            height: 180,
            reducedMotion: Boolean(this.settings.reducedMotion),
          });
        } else if (!this.settings.reducedMotion) {
          if (isEternity) {
            const isReborn = event.sourceKind === 'eternity_reborn' || event.mode === 'reborn';
            const surgeH = Math.round(wave * (isReborn ? 58 : 48));
            if (surgeH > 2) {
              g.fillStyle = C[20]; g.fillRect(0, 150 - surgeH, 320, surgeH);
              g.fillStyle = isReborn ? C[30] : C[22]; g.fillRect(0, 150 - Math.round(surgeH * 0.65), 320, Math.round(surgeH * 0.45));
              g.fillStyle = C[31]; g.fillRect(0, 150 - surgeH, 320, 3);
              g.fillStyle = C[9]; g.fillRect(0, 150 - surgeH + 1, 320, 1);
            }
            const phaseBoss = this.state.enemies.find(e => e.kind === (isReborn ? 'eternity_reborn' : 'eternity_overlord'))
              ?? this.state.enemies.find(e => ENEMIES[e.kind]?.isBoss);
            const cx = phaseBoss ? this.enemyX(phaseBoss) : (isReborn ? 208 : 160);
            this.drawElementalImpactFlash(cx, 120, 'lightning', fraction, isReborn ? 2.2 : 1.7);
            this.pixelCircle(cx, 120, Math.round(14 + fraction * 54), C[31], false, 2);
            this.pixelCircle(cx, 120, Math.round(8 + fraction * 36), C[23], false, 1);
            for (let i = 0; i < 8; i++) {
              const ang = (i * Math.PI) / 4 + fraction * 1.4;
              const d = Math.round(10 + fraction * 44);
              this.pixelDiamond(Math.round(cx + Math.cos(ang) * d), Math.round(120 + Math.sin(ang) * d), 3, isReborn ? C[30] : C[23], C[9]);
            }
          } else if (isNether) {
            const netherPhaseKind = resolveBossArt('nether_dread_lord', this.bossVisuals)
              ? netherEventKind(event, id => this.state.enemies.find(e => e.id === id)?.kind ?? null)
              : null;
            if (netherPhaseKind === 'broken-seal' || netherPhaseKind === 'sacrifice') {
              const bossIdx = this.state.enemies.findIndex(e => e.kind === 'nether_dread_lord');
              const bossMetrics = bossIdx >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[bossIdx], positions[bossIdx], 146, 0) : null;
              const pillarIds = netherPhaseKind === 'sacrifice'
                ? (Array.isArray(event.sacrificedIds) ? event.sacrificedIds : [])
                : (snap?.lastBrokenPillarId ? [snap.lastBrokenPillarId] : []);
              const pillars = pillarIds.map(pid => {
                const pIdx = this.state.enemies.findIndex(e => e.id === pid);
                if (pIdx < 0) return null;
                const pillar = this.state.enemies[pIdx];
                const pMetrics = this.getEnemyVisualMetrics(pillar, positions[pIdx], 146, 0);
                const from = this.getNetherBossSealAnchor(pillar.kind, bossMetrics);
                const to = this.getNetherPillarSealAnchor(pMetrics);
                return from && to ? { id: pid, from, to } : null;
              }).filter(Boolean);
              drawNetherCombat(g, {
                kind: netherPhaseKind,
                source: bossMetrics?.chest ?? { x: positions[bossIdx] ?? 226, y: 96 },
                ground: bossMetrics?.ground ?? { x: positions[bossIdx] ?? 226, y: 146 },
                pillars,
                progress: fraction,
                reducedMotion: Boolean(this.settings.reducedMotion),
              });
            } else {
              const surgeH = Math.round(wave * 48);
              if (surgeH > 2) {
                g.fillStyle = C[20]; g.fillRect(0, 150 - surgeH, 320, surgeH);
                g.fillStyle = C[18]; g.fillRect(0, 150 - Math.round(surgeH * 0.65), 320, Math.round(surgeH * 0.45));
                g.fillStyle = C[23]; g.fillRect(0, 150 - surgeH, 320, 3);
                g.fillStyle = C[31]; g.fillRect(0, 150 - surgeH + 1, 320, 1);
              }
              this.drawDeathVfx(160, 122, fraction, now);
              this.pixelCircle(160, 122, Math.round(14 + fraction * 48), C[18], false, 2);
              this.pixelCircle(160, 122, Math.round(8 + fraction * 32), C[23], false, 1);
            }
          } else if (event.sourceKind !== 'abyssal_cthulhu') {
            this.drawElementalImpactFlash(208, 126, 'water', fraction, 1.8);
          }
        }
        const phasePopup = isEternity
          ? (event.mode === 'reborn' || event.sourceKind === 'eternity_reborn'
            ? '✨ เฟส 3: มหาเทพจุตินิรันดร์!'
            : '🌌 เฟส 2: ร่างปฏิพากย์สลับธาตุ!')
          : isNether
            ? (event.mode === 'broken' ? '🔥 พันธสัญญาสามเสาแตก!' : '💀 จอมอสูรปลดผนึก!')
            : '🐙 มหาเทพอสูรแห่งห้วงบาดาลปรากฏร่างจริง!';
        const phaseFg = isEternity ? C[9] : isNether ? C[31] : C[9];
        const phaseEdge = isEternity ? C[22] : isNether ? C[18] : C[25];
        if (!suppressPhasePopup) {
          this.drawFloatingPopup(160, 72 - Math.round(fraction * 10), phasePopup, phaseFg, phaseEdge);
        }
      }

      if (event.type === 'mirror-reflect') {
        const reviewed = drawReviewedEnemyVfx(g, 44, {
          source: [x, 112], target: [51, 124], progress: fraction,
          reducedMotion: this.settings.reducedMotion, contact: .65,
        });
        if (!reviewed) {
          const travel = Math.min(1, fraction / 0.65);
          const rx = Math.round(x + (51 - x) * travel);
          const ry = Math.round(112 - Math.sin(travel * Math.PI) * 10);
          g.fillStyle = C[22];
          g.fillRect(rx - 4, ry - 4, 8, 8);
          g.fillStyle = C[27];
          g.fillRect(rx - 2, ry - 2, 4, 4);
        }
        if (impact) {
          if (!reviewed) this.drawElementalImpactFlash(51, 124, 'lightning', fraction);
          if (!this.hpNumbersInHud || !event.amount) this.drawFloatingPopup(51, 92 - Math.round((fraction - 0.5) * 16), event.amount > 0 ? `สะท้อน −${event.amount} HP` : 'สะท้อนติดโล่!', C[9], C[22]);
        }
      }

      if (event.type === 'ember-thorns') {
        const reviewed = drawReviewedEnemyVfx(g, 45, {
          source: [x, 112], target: [51, 124], progress: fraction,
          reducedMotion: this.settings.reducedMotion, contact: .65,
        });
        if (!reviewed) {
          const travel = Math.min(1, fraction / 0.65);
          const rx = Math.round(x + (51 - x) * travel);
          const ry = Math.round(114 - Math.sin(travel * Math.PI) * 14);
          this.pixelCircle(rx, ry, 5, C[19], true);
          this.pixelDiamond(rx, ry, 4, C[16], C[30]);
        }
        if (impact) {
          if (!reviewed) this.drawElementalImpactFlash(51, 124, 'blast', fraction);
          if (!reviewed) this.drawHitBurstVfx(51, 124, C[16], Math.min(1, (fraction - 0.55) / 0.45), 'fire', now);
          if (!this.hpNumbersInHud || !event.amount) this.drawFloatingPopup(51, 92 - Math.round((fraction - 0.5) * 16), event.amount > 0 ? `เกล็ดแมกมา −${event.amount} HP` : 'เกล็ดแมกมาติดโล่!', C[9], C[16]);
        }
      }

      if (event.type === 'storm-static') {
        const reviewed = drawReviewedEnemyVfx(g, 46, {
          source: [x, 112], target: [51, 124], progress: fraction,
          reducedMotion: this.settings.reducedMotion, contact: .65,
        });
        if (!reviewed) {
          const travel = Math.min(1, fraction / 0.65);
          const rx = Math.round(x + (51 - x) * travel);
          const ry = Math.round(112 - Math.sin(travel * Math.PI) * 12);
          this.pixelBolt(x - 10, 110, rx, ry, now * 0.06, C[31], C[9]);
          this.pixelBolt(x - 10, 118, rx, ry + 4, now * 0.07 + 3, C[27], C[9]);
        }
        if (impact) {
          if (!reviewed) this.drawElementalImpactFlash(51, 124, 'lightning', fraction);
          if (!reviewed) this.drawHitBurstVfx(51, 124, C[31], Math.min(1, (fraction - 0.55) / 0.45), 'lightning', now);
          if (!this.hpNumbersInHud || !event.amount) this.drawFloatingPopup(51, 92 - Math.round((fraction - 0.5) * 16), event.amount > 0 ? `เกราะอสุนี −${event.amount} HP` : 'เกราะอสุนีติดโล่!', C[31], C[22]);
        }
      }

      if (event.type === 'nether-curse') {
        const netherCurseV2 = resolveBossArt('nether_dread_lord', this.bossVisuals)
          && netherEventKind(event, id => this.state.enemies.find(e => e.id === id)?.kind ?? null) === 'curse-mark';
        if (netherCurseV2) {
          if (!drawReviewedEnemyVfx(g, 49, {
            source: [x, 112], target: [51, 120], progress: fraction,
            reducedMotion: this.settings.reducedMotion, contact: .65,
          })) drawNetherCombat(g, {
            kind: 'curse-mark',
            target: { x: 51, y: 120 },
            progress: fraction,
            reducedMotion: Boolean(this.settings.reducedMotion),
          });
          if (impact && (!this.hpNumbersInHud || !event.amount)) {
            this.drawFloatingPopup(51, 90 - Math.round((fraction - 0.5) * 16), event.amount > 0 ? `💀 คำสาปห้ามซ้ำ −${event.amount} HP` : '💀 คำสาปติดโล่!', C[23], C[18]);
          }
        } else {
          const travel = Math.min(1, fraction / 0.65);
          const rx = Math.round(x + (51 - x) * travel);
          const ry = Math.round(112 - Math.sin(travel * Math.PI) * 16);
          this.pixelCircle(rx, ry, 6, C[20], true);
          this.pixelDiamond(rx, ry, 4, C[18], C[23]);
          if (impact) {
            this.drawDeathVfx(51, 122, Math.min(1, (fraction - 0.55) / 0.45), now);
            if (!this.hpNumbersInHud || !event.amount) {
              this.drawFloatingPopup(51, 90 - Math.round((fraction - 0.5) * 16), event.amount > 0 ? `💀 คำสาปห้ามซ้ำ −${event.amount} HP` : '💀 คำสาปติดโล่!', C[23], C[18]);
            }
          }
        }
      }
      if (event.type === 'nether-purge' && resolveBossArt('nether_dread_lord', this.bossVisuals)) {
        const bossIdx = this.state.enemies.findIndex(e => e.id === event.target);
        const bossMetrics = bossIdx >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[bossIdx], positions[bossIdx], 146, 0) : null;
        drawNetherCombat(g, {
          kind: 'purge',
          source: bossMetrics?.chest ?? { x: positions[bossIdx] ?? x, y: 96 },
          element: event.element,
          progress: fraction,
          reducedMotion: Boolean(this.settings.reducedMotion),
        });
      }

      if (event.type === 'cosmic-echo') {
        const usePrismaticV2 = isF100V2 && isPrismaticReflectionEvent(event);
        if (usePrismaticV2) {
          const srcIdx = this.state.enemies.findIndex(e => e.id === event.source);
          const srcMetrics = srcIdx >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[srcIdx], positions[srcIdx], 146, 0) : null;
          let reflectedElement = 'neutral';
          for (let j = eventIndex - 1; j >= 0; j--) {
            const prevEv = this.events[j];
            if (prevEv?.element && (prevEv.target === event.source || prevEv.hits?.some(h => h.damage?.target === event.source))) {
              reflectedElement = prevEv.element;
              break;
            }
          }
          drawPrismaticReflection(g, fraction, {
            sourceX: srcMetrics?.chest?.x ?? x,
            sourceY: srcMetrics?.chest?.y ?? 92,
            targetX: 51,
            targetY: 124,
            impactProgress: 0.65,
            reducedMotion: Boolean(this.settings.reducedMotion),
            reflectedElement,
            width: 320,
            height: 180,
          });
          if (impact && (!this.hpNumbersInHud || !event.amount)) {
            this.drawFloatingPopup(51, 90 - Math.round((fraction - 0.5) * 16), event.amount > 0 ? `🌌 สะท้อนดาราจักร −${event.amount} HP` : '🌌 สะท้อนติดโล่!', C[31], C[22]);
          }
        } else {
          const travel = Math.min(1, fraction / 0.65);
          const rx = Math.round(x + (51 - x) * travel);
          const ry = Math.round(112 - Math.sin(travel * Math.PI) * 14);
          this.pixelBolt(x - 10, 112, rx, ry, now * 0.07, C[31], C[23]);
          this.pixelDiamond(rx, ry, 5, C[22], C[31]);
          this.pixelCircle(rx, ry, 2, C[9], true);
          if (impact) {
            this.drawElementalImpactFlash(51, 124, 'lightning', fraction);
            this.drawHitBurstVfx(51, 124, C[31], Math.min(1, (fraction - 0.55) / 0.45), 'lightning', now);
            if (!this.hpNumbersInHud || !event.amount) {
              this.drawFloatingPopup(51, 90 - Math.round((fraction - 0.5) * 16), event.amount > 0 ? `🌌 สะท้อนดาราจักร −${event.amount} HP` : '🌌 สะท้อนติดโล่!', C[31], C[22]);
            }
          }
        }
      }

      if (event.type === 'prism-shatter') {
        const tgtIdx = this.state.enemies.findIndex(e => e.id === event.target);
        const tgtEnemy = tgtIdx >= 0 ? this.state.enemies[tgtIdx] : null;
        const tgtX = positions[tgtIdx] ?? x;
        const tgtMetrics = tgtEnemy ? this.getEnemyVisualMetrics(tgtEnemy, tgtX, 146, 0) : null;
        if (isF100V2 && tgtEnemy && isPrismShatterEvent(event, tgtEnemy)) {
          drawPrismShatter(g, fraction, {
            x: tgtMetrics?.chest?.x ?? tgtX,
            y: tgtMetrics?.chest?.y ?? 92,
            breakAt: 0.42,
            reducedMotion: Boolean(this.settings.reducedMotion),
            width: 320,
            height: 180,
          });
        }
        if (impact && event.damage) {
          const sinceHit = this.settings.reducedMotion ? 0 : Math.max(0, (fraction - 0.42) / 0.58);
          const dmgElem = normalizeElement(event.damage.element) ?? 'veil';
          this.drawDamagePopup(tgtMetrics?.chest?.x ?? tgtX, sinceHit, event.damage, elementColor[dmgElem] ?? C[31], 0, tgtMetrics ? Math.max(20, tgtMetrics.chest.y - 24) : 96);
        }
      }

      if (event.type === 'wall-slam') {
        const slamIdx = this.state.enemies.findIndex(e => e.id === event.target);
        const slamEnemy = slamIdx >= 0 ? this.state.enemies[slamIdx] : null;
        const slamBaseX = positions[slamIdx] ?? x;
        const slamMetrics = slamEnemy ? this.getEnemyVisualMetrics(slamEnemy, slamBaseX, 146, 0) : null;
        const slamX = slamMetrics?.chest?.x ?? slamBaseX;
        const slamY = slamMetrics?.chest?.y ?? 122;
        if (!this.settings.reducedMotion) {
          this.drawElementalImpactFlash(slamX, slamY, 'earth', fraction, 1.15);
          this.pixelCircle(slamX + 6, slamY, Math.round(4 + fraction * 12), C[14], false);
        }
        if (impact && event.damage) {
          const sinceHit = this.settings.reducedMotion ? 0 : Math.max(0, (fraction - 0.35) / 0.65);
          const dmgElem = normalizeElement(event.damage.element) ?? 'earth';
          this.drawDamagePopup(slamX, sinceHit, event.damage, elementColor[dmgElem] ?? C[14], 0, slamMetrics ? Math.max(20, slamY - 24) : 96);
        }
      }

      if (event.type === 'relic') {
        this.drawHealVfx(51, 134, fraction, now);
        const relic = RELIC_DRAFT_CATALOG.find(item => item.id === event.relicId);
        const relicPopup = relic?.name ?? 'ได้รับอาร์ติแฟกต์';
        const lift = this.settings.reducedMotion ? 0 : Math.round(fraction * 12);
        if (relic && relicAtlas?.complete && relicAtlas.naturalWidth === RELIC_TILE_SIZE * RELIC_DRAFT_CATALOG.length) {
          const tileX = (relic.dropFloor / 10 - 1) * RELIC_TILE_SIZE;
          g.drawImage(relicAtlas, tileX, 0, RELIC_TILE_SIZE, RELIC_TILE_SIZE, 144, 32 - lift, 32, 32);
        }
        this.drawFloatingPopup(160, 77 - lift, relicPopup, C[31], C[16]);
      }

      if (event.type === 'status' || event.type === 'frozen') {
        const statusKind = event.type === 'frozen' ? 'freeze' : event.status;
        const presentation = {
          burn: ['fire', 'ติดเผาไหม้'],
          wet: ['water', 'เปียกชุ่ม'],
          chill: ['ice', 'หนาวสะสม'],
          freeze: ['ice', event.type === 'frozen' ? 'ขยับไม่ได้' : 'แช่แข็ง'],
        }[statusKind];
        if (presentation) {
          const [element, label] = presentation;
          const statusEnemy = this.state.enemies[eventTargetIndex];
          const chest = this.getEnemyVisualMetrics(statusEnemy, x, 146, 0)?.chest;
          const sx = chest?.x ?? x;
          const sy = chest?.y ?? 126;
          if (statusKind !== 'freeze') this.drawStatusBurstVfx(sx, sy, statusKind, fraction);
          const lift = this.settings.reducedMotion ? 0 : Math.round(fraction * 10);
          const { core, primary } = ELEMENT_IMPACT[element];
          this.drawFloatingPopup(sx, (chest ? Math.max(20, sy - 32) : 94) - lift, label, core, primary);
        }
      }

      if (event.type === 'push' && !this.settings.reducedMotion) {
        const direction = event.pulled ? -1 : 1;
        const fade = Math.sin(Math.PI * fraction);
        g.save();
        g.globalAlpha = Math.max(0, fade);
        for (let i = 0; i < 3; i++) {
          const cx = Math.round(x + direction * (4 + i * 6 + fraction * 8));
          const cy = 123 - i * 4;
          g.fillStyle = event.pulled ? C[23] : C[26];
          g.fillRect(cx, cy, 7, 2);
          g.fillRect(cx + (direction > 0 ? 5 : 0), cy - 2, 2, 6);
        }
        g.restore();
      }

      if (event.type === 'charge') {
        const netherChargeKind = resolveBossArt('nether_dread_lord', this.bossVisuals)
          ? netherEventKind(event, id => this.state.enemies.find(e => e.id === id)?.kind ?? null)
          : null;
        if (!reviewedCharge && (netherChargeKind === 'frost-charge' || netherChargeKind === 'nether-charge')) {
          const srcIdx = this.state.enemies.findIndex(e => e.id === event.source);
          const srcMetrics = srcIdx >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[srcIdx], positions[srcIdx], 146, 0) : null;
          drawNetherCombat(g, {
            kind: netherChargeKind,
            source: netherChargeKind === 'frost-charge'
              ? (srcMetrics?.seal ?? srcMetrics?.head ?? { x: positions[srcIdx] ?? x, y: 112 })
              : (srcMetrics?.chest ?? { x: positions[srcIdx] ?? x, y: 96 }),
            progress: fraction,
            reducedMotion: Boolean(this.settings.reducedMotion),
          });
        }
        if (event.specialBoss) {
          const isStorm = event.sourceKind === 'tempest_archon' || event.sourceKind === 'thunder_drake_emperor';
          const isWater = event.sourceKind === 'abyssal_cthulhu';
          const isNether = event.sourceKind === 'nether_dread_lord';
          const isEternity = event.sourceKind === 'eternity_overlord' || event.sourceKind === 'eternity_reborn';
          const chargeTitle = event.sourceKind === 'eternity_reborn'
            ? '✨ รวบรวมดาราจักรดับสูญ!'
            : event.sourceKind === 'eternity_overlord'
              ? '🌌 รวบรวมพลังงานกาลอวกาศ!'
              : isNether
                ? '💀 รวบรวมเปลวเพลิงนรกานต์!'
                : isWater
                  ? '🌊 รวบรวมคลื่นห้วงบาดาล!'
                  : isStorm
                    ? '⚡ ชาร์จมหาพายุ!'
                    : event.sourceKind === 'volcano_colossus'
                      ? '🌋 หลอมแก่นแมกมา!'
                      : '🔥 หลอมแก่นเพลิง!';
          this.drawFloatingPopup(
            x,
            84 - Math.round(fraction * 12),
            chargeTitle,
            isEternity ? C[9] : isNether ? C[23] : isWater ? C[27] : isStorm ? C[31] : C[30],
            isEternity ? C[22] : isNether ? C[18] : isWater ? C[25] : isStorm ? C[27] : C[19],
          );
        } else {
          this.drawFloatingPopup(x, 94 - Math.round(fraction * 10), '⚡ ชาร์จพลัง!', C[31], C[29]);
        }
      }

      if (event.type === 'fizzle') {
        const lift = Math.round(fraction * 18);
        if (!this.settings.reducedMotion) {
          this.pixelCircle(75, 118 - Math.round(lift * 0.4), Math.round(4 + fraction * 10), C[18], false);
          for (const [dx, dy, size] of [[-8, -2, 3], [3, -7, 4], [10, -1, 3], [-3, -12, 3], [7, -13, 2], [0, -4, 4]]) {
            g.fillStyle = fraction < 0.45 ? C[19] : C[5];
            g.fillRect(75 + dx, 118 + dy - Math.round(lift * 0.8), size, size);
          }
        }
        this.drawFloatingPopup(75, 94 - Math.round(fraction * 10), fizzleLabel(event.cost), C[9], C[18]);
      }

      if (event.type === 'summon' || event.type === 'summon_invoke') {
        const elem = event.element || 'fire';
        const pal = ELEMENT_IMPACT[elem] || ELEMENT_IMPACT.fire;
        const fusion = fusionSummonPalette(elem, this.summonVisuals);
        const aura = fusion?.aura ?? pal.primary;
        const core = fusion?.core ?? pal.core;
        const frac = this.settings.reducedMotion ? 1 : progress;
        const circleR = Math.round(14 + frac * 8);
        const sx = summonAnchor.x;
        const sb = summonAnchor.baseline;
        if (!(this.summonVisuals?.invokeV2 && event.type === 'summon_invoke' && resolveSummonArt(event.creature, this.summonVisuals))) {
        this.pixelEllipse(sx, sb, circleR, Math.round(circleR * 0.35), aura, false);
        this.pixelEllipse(sx, sb, Math.max(4, circleR - 4), Math.max(2, Math.round((circleR - 4) * 0.35)), core, false);
        if (!this.settings.reducedMotion) {
          const pillarH = Math.round(Math.sin(frac * Math.PI) * 36);
          g.save();
          g.globalAlpha = 0.45 * Math.sin(frac * Math.PI);
          g.fillStyle = aura;
          g.fillRect(sx - 12, sb - pillarH, 24, pillarH);
          g.fillStyle = core;
          g.fillRect(sx - 6, sb - pillarH, 12, pillarH);
          g.restore();
          for (let i = 0; i < 6; i++) {
            const ang = frac * 4 + i * 1.05;
            const dist = 10 + i * 2;
            const px = Math.round(sx + Math.cos(ang) * dist);
            const py = Math.round(sb - 7 - frac * 20 + Math.sin(ang) * 4);
            this.pixelDiamond(px, py, 2, fusion?.spark ?? pal.core, aura);
          }
        }
        }
        if (event.name || event.creature) {
          this.drawFloatingPopup(sx, sb - 39 - Math.round(frac * 16), `✨ อัญเชิญ ${event.name || event.creature}`, pal.core, pal.primary);
        }
      }

      if (event.type === 'summon_strike' || (event.type === 'summon_relay' && event.target)) {
        const elem = event.element || 'strike';
        const pal = ELEMENT_IMPACT[elem] || ELEMENT_IMPACT.blast;
        const targetIndex = this.state.enemies.findIndex(e => e.id === event.target);
        const targetEnemy = targetIndex >= 0 ? this.state.enemies[targetIndex] : null;
        const targetX = positions[targetIndex] ?? 180;
        const targetMetrics = targetEnemy ? this.getEnemyVisualMetrics(targetEnemy, targetX, 146, 0) : null;
        const strikeX = targetMetrics?.chest?.x ?? targetX;
        const strikeY = targetMetrics?.chest?.y ?? 124;
        const popupBaseY = targetMetrics ? Math.max(24, strikeY - 26) : 98;
        const frac = this.settings.reducedMotion ? 1 : progress;
        const sinceImpact = this.settings.reducedMotion ? 0 : Math.max(0, (progress - 0.43) / 0.57);
        const combatV2 = this.drawApprovedSummonCombatV2(event, activeSummon, summonAnchor, frame, targetX, strikeY, progress);
        if (!combatV2 && !this.settings.reducedMotion && frac > 0.25) {
          const strikeFrac = (frac - 0.25) / 0.75;
          this.drawElementalImpactFlash(strikeX, strikeY, elem, strikeFrac, 1.2);
          this.drawHitBurstVfx(strikeX, strikeY, pal.primary, strikeFrac, elem, now, 1.2);
          g.save();
          g.strokeStyle = pal.core;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(strikeX - 10, strikeY - 10);
          g.lineTo(strikeX + 8, strikeY + 10);
          g.moveTo(strikeX - 6, strikeY - 12);
          g.lineTo(strikeX + 12, strikeY + 8);
          g.stroke();
          g.restore();
        }
        if (impact) {
          if (event.blocked) {
            this.drawFloatingPopup(strikeX, popupBaseY - Math.round(sinceImpact * 14), 'ติดม่าน', pal.core, pal.primary);
          } else if (event.damage) {
            this.drawDamagePopup(strikeX, sinceImpact, event.damage, pal.primary, 0, popupBaseY);
          }
        }
      }

      if (event.type === 'summon_counter') {
        const elem = event.element || 'strike';
        const pal = ELEMENT_IMPACT[elem] || ELEMENT_IMPACT.blast;
        const targetIndex = this.state.enemies.findIndex(e => e.id === event.target);
        const targetEnemy = targetIndex >= 0 ? this.state.enemies[targetIndex] : null;
        const targetX = positions[targetIndex] ?? 180;
        const targetMetrics = targetEnemy ? this.getEnemyVisualMetrics(targetEnemy, targetX, 146, 0) : null;
        const strikeX = targetMetrics?.chest?.x ?? targetX;
        const strikeY = targetMetrics?.chest?.y ?? 124;
        const popupBaseY = targetMetrics ? Math.max(24, strikeY - 28) : 96;
        const frac = this.settings.reducedMotion ? 1 : progress;
        const sinceImpact = this.settings.reducedMotion ? 0 : Math.max(0, (progress - 0.32) / 0.68);
        const combatV2 = this.drawApprovedSummonCombatV2(event, activeSummon, summonAnchor, frame, targetX, strikeY, progress);
        if (!combatV2 && !this.settings.reducedMotion) {
          const fusion = fusionSummonPalette(elem, this.summonVisuals);
          this.pixelDiamond(summonAnchor.x, summonAnchor.baseline - 12, 3, fusion?.core ?? pal.core, fusion?.rim ?? pal.primary);
          if (frac > 0.2) {
            this.drawHitBurstVfx(strikeX, strikeY, pal.primary, frac, elem, now, 1);
          }
        }
        if (impact) {
          if (event.blocked) {
            this.drawFloatingPopup(strikeX, popupBaseY - Math.round(sinceImpact * 14), 'ติดม่าน', pal.core, pal.primary);
          } else if (event.damage) {
            this.drawDamagePopup(strikeX, sinceImpact, event.damage, pal.primary, 0, popupBaseY);
          }
        }
      }

      if (event.type === 'summon_rebirth') {
        const source = [summonAnchor.x, summonAnchor.baseline - 12];
        drawReviewedSummonVfx(g, 66, {
          source, target: [source[0], source[1] - 19], progress,
          reducedMotion: this.settings.reducedMotion, grand: activeSummon?.isGrand,
        });
        this.drawFloatingPopup(summonAnchor.x, summonAnchor.baseline - 53, 'ฟีนิกซ์เกิดใหม่', C[31], ELEMENT_IMPACT.fire.primary);
      }

      if (event.type === 'summon_break') {
        const elem = event.element || 'earth';
        const pal = ELEMENT_IMPACT[elem] || ELEMENT_IMPACT.earth;
        const fusion = fusionSummonPalette(elem, this.summonVisuals);
        const frac = this.settings.reducedMotion ? 1 : progress;
        const breakId = getReviewedSummonBreak(event.creature, elem);
        const source = [summonAnchor.x, summonAnchor.baseline - 14];
        const attacker = breakId === 63
          ? this.events.slice(0, eventIndex).findLast(e => e.type === 'attack' && e.target === 'summon') : null;
        const attackerIndex = attacker ? this.state.enemies.findIndex(enemy => enemy.id === attacker.source) : -1;
        const target = breakId === 64 || breakId === 65 ? [51, 123]
          : attackerIndex >= 0 ? [positions[attackerIndex], 126] : source;
        const reviewed = drawReviewedSummonVfx(g, breakId, {
          source, target, progress, reducedMotion: this.settings.reducedMotion, grand: activeSummon?.isGrand,
        });
        if (!reviewed && !this.settings.reducedMotion) {
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            const dist = Math.round(frac * 24);
            const px = Math.round(summonAnchor.x + Math.cos(ang) * dist);
            const py = Math.round(summonAnchor.baseline - 12 + Math.sin(ang) * (dist * 0.6));
            this.pixelDiamond(px, py, 2, fusion?.spark ?? pal.core, fusion?.rim ?? pal.primary);
          }
        }
        this.drawFloatingPopup(summonAnchor.x, summonAnchor.baseline - 37 - Math.round(frac * 16), 'แตกสลาย!', pal.primary, pal.secondary);
      }

      if (event.type === 'summon_hit') {
        const frac = this.settings.reducedMotion ? 1 : progress;
        if (!drawReaction() && !this.settings.reducedMotion) {
          this.drawHitBurstVfx(summonAnchor.x, summonAnchor.baseline - 15, C[18], frac, 'fire', now, 0.8);
        }
        if (event.damage > 0 && !this.hpNumbersInHud) {
          this.drawFloatingPopup(summonAnchor.x, summonAnchor.baseline - 43 - Math.round(frac * 14), `−${event.damage}`, C[9], C[18]);
        }
      }

      if (event.type === 'dodge' && event.target === 'summon') {
        const frac = this.settings.reducedMotion ? 1 : progress;
        drawReaction();
        this.drawFloatingPopup(summonAnchor.x, summonAnchor.baseline - 45 - Math.round(frac * 14), '💨 หลบพ้น!', C[9], C[27]);
      }

      if (event.type === 'ward_absorb' && event.target === 'summon') {
        const frac = this.settings.reducedMotion ? 1 : progress;
        drawReaction();
        this.drawFloatingPopup(summonAnchor.x, summonAnchor.baseline - 45 - Math.round(frac * 14), '🛡️ ม่านรับไว้!', '#f9eeff', '#b275f0');
      }

      if (event.type === 'summon_depart') {
        const frac = this.settings.reducedMotion ? 1 : progress;
        if (!this.settings.reducedMotion) {
          for (let i = 0; i < 4; i++) {
            const sx = 84 + i * 3;
            const sy = 140 - Math.round(frac * 24 + i * 4);
            this.pixelDiamond(sx, sy, 2, C[31], C[27]);
          }
        }
      }
    }
    if (event?.castGlyph?.radiance && !this.settings.reducedMotion) {
      const self = event.castGlyph.ground && attackTargetX === null;
      const contact = contactDelay > 0 ? contactDelay / segment : .45;
      const point = radianceImpact ?? { x: attackTargetX ?? (self ? 51 : eventX), y: self ? 124 : attackTargetY };
      drawRadiance(g, event.castGlyph, progress, contact, point.x, point.y);
    }
    g.restore();

    if (hadEvents) {
      while (this.contacts[this.playedIndex]?.at <= elapsed) {
        const { event: landed, index } = this.contacts[this.playedIndex++];
        try { this.onEvent?.(landed, index, this.events.length); } catch { /* Keep animation loop resilient */ }
      }
    }
    if (hadEvents && !playing) {
      const done = this.onComplete;
      this.stop();
      try { done?.(); } catch { /* Keep animation loop resilient */ }
    }
  }

  drawApprovedSummonCombatV2(event, activeSummon, summonAnchor, frame, targetX, targetY, progress) {
    if (!this.summonVisuals?.summonCombatV2 || !activeSummon || !event.target
      || !this.state?.enemies?.some(enemy => enemy.id === event.target)) return false;
    const bounds = getSummonBounds(activeSummon, this.summonVisuals);
    const targetEnemy = this.state.enemies.find(enemy => enemy.id === event.target);
    const targetMetrics = targetEnemy ? this.getEnemyVisualMetrics(targetEnemy, targetX, 146, 0) : null;
    const attackX = targetMetrics?.chest?.x ?? targetX;
    const attackY = targetMetrics?.chest?.y ?? targetY;
    const wardStopX = event.blocked && targetMetrics
      ? targetMetrics.ward.centerX - targetMetrics.ward.width / 2 + 3
      : (event.blocked && targetEnemy ? targetX - this.enemyWardWidth(targetEnemy) / 2 + 3 : undefined);
    const counter = event.type === 'summon_counter';
    const t = Math.max(0, Math.min(1, progress ?? 0));
    const lunge = this.settings.reducedMotion ? 0 : Math.round(Math.sin(t * Math.PI) * (counter ? 8 : 16));
    const pose = this.prepareSummonAttackPoseForEvent(activeSummon, summonAnchor.x, summonAnchor.baseline, frame, event, t, attackX, attackY);
    const element = activeSummon.element ?? event.element;
    const fusion = fusionSummonPalette(element, this.summonVisuals);
    const bodyPalette = this.summonVisuals?.bodyPaletteV2 ? summonBodyPalettes.get(element) : undefined;
    const productionFusion = this.summonVisuals?.creaturePaletteV2 ? fusionSummonPalettesV2.get(element) : undefined;
    const palette = bodyPalette ?? fusion ?? productionFusion ?? fusedSummonPalettes.get(element) ?? ELEMENT_IMPACT[element];
    const reviewedId = getReviewedSummonAttack(activeSummon, event);
    const delivery = pose?.delivery ?? summonAttackDelivery(activeSummon.creatureId);
    const anchorX = pose?.sourceX ?? Math.min(attackX - 22, bounds.left + Math.round(bounds.width * .86) + lunge);
    const anchorY = pose?.sourceY ?? bounds.top + Math.round(bounds.height * .55);
    const contact = counter ? .32 : .43;
    const impactY = pose?.targetY ?? attackY;
    if (reviewedId && (event.amount > 0 || event.blocked) && drawReviewedSummonVfx(this.ctx, reviewedId, {
      source: [anchorX, anchorY], target: [wardStopX ?? attackX, impactY],
      progress: t, reducedMotion: this.settings.reducedMotion, delivery, contact, grand: bounds.isGrand,
      tint: event.blocked ? undefined : ELEMENT_IMPACT[element]?.primary,
    })) {
      if (!event.blocked && !this.settings.reducedMotion && t >= contact) {
        drawSummonElementAccents(this.ctx, element, attackX, impactY, (t - contact) / (1 - contact));
      }
      return true;
    }
    if (pose) {
      drawSummonAttackAnatomy(this.ctx, pose, {
        blocked: Boolean(event.blocked), damaging: event.amount > 0, palette, wardStopX,
      });
    }
    const fxProgress = pose ? summonAttackFxProgress(t, counter ? 'counter' : event.relay ? 'relay' : 'strike') : t;
    if (pose && fxProgress === null) return true;
    return drawSummonCombatV2(this.ctx, {
      element, sourceX: anchorX, sourceY: anchorY, targetX: wardStopX ?? attackX, targetY: pose?.targetY ?? attackY,
      groundY: 146, grand: bounds.isGrand, progress: fxProgress ?? t,
      kind: counter ? 'counter' : event.relay ? 'relay' : 'strike',
      blocked: Boolean(event.blocked), damaging: event.amount > 0,
      reducedMotion: this.settings.reducedMotion,
      delivery,
      gesture: pose?.profile.type ?? ATTACK_PROFILES[activeSummon.creatureId]?.type,
      wardOffset: wardStopX === undefined ? 10 : 0,
    });
  }

  drawElementalImpactFlash(targetX, targetY, element = 'fire', fraction = 0, scale = 1) {
    if (this.settings.reducedMotion) return;
    const pal = ELEMENT_IMPACT[element] ?? ELEMENT_IMPACT.fire;
    const fam = vfxFamily(element);
    const g = this.ctx;
    const flashWindow = Math.max(0, 1 - fraction / 0.72);
    if (flashWindow <= 0) return;
    const stroke = Math.max(1, Math.min(4, Math.round(scale)));

    g.save();
    if (fam === 'ice') {
      // Crystalline Prism Spires rising around impact point
      for (const [dx, w, maxH] of [[-12, 6, 26], [0, 8, 36], [12, 6, 24]]) {
        const sw = Math.round(w * scale);
        const h = Math.min(144, Math.max(4, Math.round(maxH * scale * Math.sin((1 - flashWindow * 0.4) * Math.PI * 0.85))));
        const sx = Math.round(targetX + dx * scale - sw / 2);
        const sy = Math.max(0, 146 - h);
        const drawH = 146 - sy;
        g.globalAlpha = flashWindow * 0.55;
        g.fillStyle = pal.secondary;
        g.fillRect(sx - stroke, Math.min(145, sy + 2), sw + stroke * 2, Math.max(1, drawH - 2));
        g.globalAlpha = flashWindow * 0.88;
        g.fillStyle = pal.primary;
        g.fillRect(sx, sy, sw, drawH);
        g.globalAlpha = flashWindow * 0.96;
        g.fillStyle = pal.core;
        g.fillRect(sx + Math.floor(sw / 2) - stroke, Math.max(0, sy - 2), stroke * 2, Math.min(146 - Math.max(0, sy - 2), drawH + 2));
      }
    } else if (fam === 'earth' || element === 'magma') {
      // Jagged tectonic rock spires & seismic ground crack
      for (const [dx, w, maxH] of [[-13, 6, 22], [-4, 8, 32], [6, 7, 27], [14, 5, 18]]) {
        const sw = Math.round(w * scale);
        const h = Math.min(144, Math.max(4, Math.round(maxH * scale * Math.sin((1 - flashWindow * 0.35) * Math.PI * 0.85))));
        const sx = Math.round(targetX + dx * scale - sw / 2);
        const sy = Math.max(0, 146 - h);
        const drawH = 146 - sy;
        g.globalAlpha = flashWindow * 0.9;
        g.fillStyle = pal.secondary;
        g.fillRect(sx - stroke, sy, sw + stroke * 2, drawH);
        g.fillStyle = pal.primary;
        g.fillRect(sx, sy + 2, sw, Math.max(2, drawH - 2));
        g.fillStyle = pal.core;
        g.fillRect(sx + stroke, sy, Math.max(1, sw - stroke * 2), Math.min(drawH, 2 * stroke));
      }
    } else if (fam === 'water') {
      // Rising geyser splash column & spreading pool
      const splashH = Math.min(144, Math.round(30 * scale * Math.sin((1 - flashWindow * 0.3) * Math.PI * 0.85)));
      const sy = Math.max(0, 146 - splashH);
      const drawH = 146 - sy;
      g.globalAlpha = flashWindow * 0.72;
      g.fillStyle = pal.secondary;
      g.fillRect(targetX - Math.round(9 * scale), sy, Math.round(18 * scale), drawH);
      g.fillStyle = pal.primary;
      g.fillRect(targetX - Math.round(5 * scale), Math.max(0, sy - 3), Math.round(10 * scale), Math.min(146 - Math.max(0, sy - 3), drawH + 3));
      g.fillStyle = pal.core;
      g.fillRect(targetX - Math.round(2 * scale), Math.max(0, sy - 5), Math.round(4 * scale), Math.max(3, drawH));
    } else if (fam === 'wind') {
      // Sweeping vortex rings lifting from ground
      g.globalAlpha = flashWindow * 0.78;
      this.pixelEllipse(targetX, Math.max(6, 134 - Math.round((1 - flashWindow) * 14 * scale)), Math.round((14 + (1 - flashWindow) * 10) * scale), Math.min(24, Math.round(5 * scale)), pal.primary, false, stroke);
      this.pixelEllipse(targetX, Math.max(4, 120 - Math.round((1 - flashWindow) * 18 * scale)), Math.round((9 + (1 - flashWindow) * 8) * scale), Math.min(18, Math.round(3 * scale)), pal.core, false, stroke);
    } else if (element === 'blackhole') {
      // Dark singularity flash core
      g.globalAlpha = flashWindow * 0.88;
      this.pixelCircle(targetX, targetY, Math.round((22 * flashWindow + 4) * scale), pal.secondary, true);
      this.pixelCircle(targetX, targetY, Math.round((14 * flashWindow + 2) * scale), C[0], true);
      this.pixelCircle(targetX, targetY, Math.round((22 + (1 - flashWindow) * 16) * scale), pal.rim, false, stroke);
    } else if (fam === 'fire' || element === 'blast' || element === 'meteor') {
      g.globalAlpha = flashWindow * 0.52;
      this.pixelCircle(targetX, targetY, Math.round((24 + (1 - flashWindow) * 16) * scale), pal.secondary, true);
      g.globalAlpha = flashWindow * 0.78;
      this.pixelCircle(targetX, targetY, Math.round((16 + (1 - flashWindow) * 10) * scale), pal.primary, true);
    }

    g.globalAlpha = flashWindow * 0.48;
    this.pixelCircle(targetX, targetY, Math.round((18 + (1 - flashWindow) * 14) * scale), pal.primary, true);
    g.globalAlpha = flashWindow * 0.82;
    this.pixelCircle(targetX, targetY, Math.round((9 + (1 - flashWindow) * 6) * scale), element === 'blackhole' ? C[0] : pal.core, true);
    this.pixelEllipse(targetX, 146, Math.round((24 + (1 - flashWindow) * 12) * scale), Math.min(20, Math.round(5 * scale)), pal.primary, true);
    this.pixelEllipse(targetX, 146, Math.round((14 + (1 - flashWindow) * 5) * scale), Math.min(12, Math.round(2 * scale)), pal.core, true);
    g.restore();
  }

  drawNeutralStormVfx(x, progress, scale) {
    const g = this.ctx;
    const t = Math.max(0, Math.min(1, progress));
    const s = Math.min(2, Math.max(1, scale));
    g.save();
    g.globalAlpha = Math.sin(Math.PI * t) * 0.75;
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + t * 3;
      const radius = (8 + i * 2) * s;
      const px = Math.round(x + Math.cos(angle) * radius);
      const py = Math.round(142 - i * 8 * s + Math.sin(angle) * 4 * s);
      g.fillStyle = i % 2 ? ELEMENT_IMPACT.storm.primary : ELEMENT_IMPACT.storm.rim;
      g.fillRect(px - Math.round(3 * s), py, Math.round(6 * s), Math.max(1, Math.round(s)));
    }
    g.restore();
  }

  drawBlastAccents(x, y, progress, scale, elements = [], devastation = false, shieldDetonation = false) {
    const g = this.ctx;
    const t = Math.max(0, Math.min(1, progress));
    const s = Math.min(2.5, Math.max(1, scale));
    const radius = (6 + t * (shieldDetonation ? 30 : 22)) * s;
    const colors = elements.filter(element => ELEMENT_IMPACT[element]);
    g.save();
    g.globalAlpha = (1 - t) * 0.8;
    if (shieldDetonation) this.pixelEllipse(x, 146, Math.round(radius * 1.3), Math.max(2, Math.round(4 * s)), ELEMENT_IMPACT.blast.rim, false);
    if (devastation) this.pixelCircle(x, y, Math.round(radius * 1.2), C[31], false);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4 + t * 0.6;
      const px = Math.round(x + Math.cos(angle) * radius);
      const py = Math.round(y + Math.sin(angle) * radius * 0.7);
      const element = colors[i % Math.max(1, colors.length)] ?? 'blast';
      const pal = ELEMENT_IMPACT[element];
      const family = vfxFamily(element);
      const unit = Math.max(1, Math.round(s));
      if (family === 'lightning') {
        this.pixelBolt(x, y, px, py, i + t * 6, pal.primary, pal.core, 1);
      } else if (family === 'earth') {
        g.fillStyle = pal.secondary; g.fillRect(px - unit * 2, py - unit * 2, unit * 4, unit * 4);
        g.fillStyle = pal.rim; g.fillRect(px - unit, py - unit, unit * 2, unit);
      } else if (family === 'water' || family === 'wind') {
        this.pixelEllipse(px, py, unit * 3, unit * 2, pal.rim, false);
      } else {
        this.pixelDiamond(px, py, family === 'ice' ? unit * 2 : unit + 1, pal.primary, pal.core);
      }
    }
    g.restore();
    for (const element of new Set(colors)) this.drawHybridVfx(element, x, y, t, s, true);
  }

  drawShieldCastVfx(x, y, progress, scale, elements, kind, layers) {
    const g = this.ctx;
    const t = Math.max(0, Math.min(1, progress));
    const s = Math.min(2, Math.max(1, scale));
    const radius = (10 + t * 12) * s;
    g.save();
    g.globalAlpha = Math.sin(Math.PI * t) * 0.8;
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + t * 0.8;
      const px = Math.round(x + Math.cos(angle) * radius);
      const py = Math.round(y + Math.sin(angle) * radius * 0.75);
      const element = elements[i % Math.max(1, elements.length)];
      const pal = ELEMENT_IMPACT[element] ?? ELEMENT_IMPACT.ward;
      const family = vfxFamily(element);
      if (family === 'lightning') {
        this.pixelBolt(px - 3, py - 3, px + 3, py + 3, i + t * 4, pal.primary, pal.core);
      } else if (family === 'earth' || kind === 'brace') {
        g.fillStyle = pal.secondary; g.fillRect(px - 3, py - 3, 6, 6);
        g.fillStyle = pal.rim; g.fillRect(px - 2, py - 2, 3, 2);
      } else if (family === 'water' || family === 'wind' || element === 'mist') {
        this.pixelEllipse(px, py, 4, 2, pal.primary, false);
      } else {
        this.pixelDiamond(px, py, family === 'ice' ? 3 : 2, pal.primary, pal.core);
      }
    }
    if (layers > 1) this.pixelEllipse(x, 146, Math.round((14 + t * 10) * s), 4, C[31], false);
    g.restore();
    for (const element of new Set(elements)) this.drawHybridVfx(element, x, y, t, s, true);
  }

  drawHealingSigil(x, baseline, progress, kind, scale) {
    const g = this.ctx;
    const t = Math.max(0, Math.min(1, progress));
    const s = Math.min(2, Math.max(1, scale));
    const radius = (9 + Math.sin(Math.PI * t) * 7) * s;
    g.save();
    g.globalAlpha = Math.sin(Math.PI * t) * 0.7;
    this.pixelEllipse(x, baseline - 1, Math.round(radius), Math.max(2, Math.round(3 * s)), C[26], false);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + t * 1.2;
      const px = Math.round(x + Math.cos(angle) * radius);
      const py = Math.round(baseline - 12 - t * 18 + Math.sin(angle) * radius * 0.3);
      const color = kind === 'shield-heal' ? C[27] : i % 2 ? C[26] : C[31];
      this.pixelDiamond(px, py, Math.max(1, Math.round(s)), color, C[9]);
    }
    g.restore();
  }

  drawSpecialVfx(kind, x, y, progress, scale) {
    if (!['blackhole', 'meteor', 'death', 'veil'].includes(kind)) return;
    const g = this.ctx;
    const t = Math.max(0, Math.min(1, progress));
    const s = Math.min(2.5, Math.max(1, scale));
    const pal = ELEMENT_IMPACT[kind];
    g.save();
    g.globalAlpha = Math.sin(Math.PI * t) * 0.85;
    if (kind === 'blackhole') {
      // Deep singularity core + accretion disk + inward curving graviton motes
      const holeR = Math.max(4, Math.round((8 + Math.sin(t * Math.PI) * 4) * s));
      this.pixelEllipse(x, y - 6, Math.round(holeR * 1.6), Math.round(holeR * 0.9), pal.secondary, false, Math.max(1, Math.round(s)));
      this.pixelCircle(x, y - 6, holeR, '#05000d', true);
      this.pixelCircle(x, y - 6, Math.max(2, holeR - Math.round(2 * s)), '#000000', true);
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6 + t * 5;
        const radius = (28 - t * 22) * s;
        const px = Math.round(x + Math.cos(angle) * radius);
        const py = Math.round(y - 6 + Math.sin(angle) * radius * 0.55);
        this.pixelDiamond(px, py, Math.max(1, Math.round(s)), i % 2 ? pal.primary : pal.core, pal.rim);
      }
    } else if (kind === 'meteor') {
      // Expanding volcanic impact shockwave on ground + arc ejecta + rising embers
      this.pixelEllipse(x, 146, Math.round((12 + t * 30) * s), Math.max(3, Math.round(5 * s)), pal.secondary, false, Math.max(1, Math.round(s)));
      this.pixelEllipse(x, 146, Math.round((6 + t * 18) * s), Math.max(2, Math.round(3 * s)), pal.primary, false);
      for (let i = 0; i < 9; i++) {
        const dir = (i - 4);
        const arcX = Math.round(x + dir * (5 + t * 7) * s);
        const arcY = Math.round(146 - Math.sin(t * Math.PI) * (14 + Math.abs(dir) * 3) * s);
        g.fillStyle = i % 2 ? pal.primary : pal.core;
        g.fillRect(arcX - Math.max(1, Math.round(s)), arcY, Math.max(2, Math.round(3 * s)), Math.max(2, Math.round(3 * s)));
      }
      for (let i = 0; i < 6; i++) {
        const sparkX = Math.round(x + Math.sin(t * 5 + i * 1.5) * (10 + t * 15) * s);
        const sparkY = Math.round(140 - t * 28 * s - (i % 3) * 6 * s);
        this.pixelDiamond(sparkX, sparkY, i % 2 ? 2 : 1, pal.primary, pal.core);
      }
    } else if (kind === 'death') {
      // Ominous closing runic ring with inward collapsing void sigil & spectral skull
      const radius = Math.round((22 - t * 12) * s);
      this.pixelCircle(x, y, radius, pal.rim, false, Math.max(1, Math.round(s)));
      this.pixelCircle(x, y, Math.max(2, radius - Math.round(3 * s)), pal.primary, false);
      const sw = Math.round(5 * s);
      const sh = Math.round(6 * s);
      // Skull brow & temples
      g.fillStyle = pal.primary;
      g.fillRect(x - sw, y - sh, sw * 2, Math.round(5 * s));
      // Hollow glowing eye sockets
      g.fillStyle = '#05000d';
      g.fillRect(x - Math.round(3 * s), y - Math.round(3 * s), Math.max(1, Math.round(2 * s)), Math.max(1, Math.round(2 * s)));
      g.fillRect(x + Math.round(s), y - Math.round(3 * s), Math.max(1, Math.round(2 * s)), Math.max(1, Math.round(2 * s)));
      // Glowing eye embers
      g.fillStyle = pal.core;
      g.fillRect(x - Math.round(2 * s), y - Math.round(3 * s), 1, 1);
      g.fillRect(x + Math.round(2 * s), y - Math.round(3 * s), 1, 1);
      // Jaw and teeth
      g.fillStyle = pal.secondary;
      g.fillRect(x - Math.round(2 * s), y + Math.round(2 * s), Math.round(4 * s), Math.max(1, Math.round(2 * s)));
      // Inward spiraling soul motes
      for (let i = 0; i < 6; i++) {
        const ang = i * Math.PI / 3 + t * 4;
        const dist = (26 - t * 20) * s;
        this.pixelDiamond(Math.round(x + Math.cos(ang) * dist), Math.round(y + Math.sin(ang) * dist * 0.7), Math.max(1, Math.round(s)), pal.primary, pal.core);
      }
    } else {
      // The rising bands form a translucent curtain around the player.
      for (let i = 0; i < 5; i++) {
        const offset = (i - 2) * 6 * s;
        const top = Math.round(y + 17 - Math.sin(Math.PI * t) * (18 + (2 - Math.abs(i - 2)) * 5) * s);
        g.fillStyle = i % 2 ? pal.primary : pal.rim;
        g.fillRect(Math.round(x + offset), top, Math.max(1, Math.round(s)), Math.max(2, Math.round(9 * s)));
        this.pixelDiamond(Math.round(x + offset), top, Math.max(1, Math.round(s)), pal.primary, pal.core);
      }
    }
    g.restore();
  }

  drawBasicElementVfx(element, x, y, progress, scale, impact) {
    if (!['fire', 'ice', 'lightning', 'earth', 'water', 'wind'].includes(element)) return;
    const g = this.ctx;
    const pal = ELEMENT_IMPACT[element];
    const t = Math.max(0, Math.min(1, progress));
    const size = Math.min(2, Math.max(1, scale));
    const radius = (impact ? 5 + t * 18 : 7 + t * 3) * size;
    g.save();
    g.globalAlpha = impact ? 1 - t : 0.75;
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5 + t * 0.8;
      const px = Math.round(x + Math.cos(angle) * radius);
      const py = Math.round(y + Math.sin(angle) * radius * 0.65);
      const unit = Math.max(1, Math.round(size));
      if (element === 'fire') {
        this.pixelDiamond(px, py - Math.round(t * 6), unit + 1, pal.primary, pal.core);
      } else if (element === 'ice') {
        g.fillStyle = pal.rim;
        g.fillRect(px - unit, py - unit * 3, unit * 2, unit * 6);
        g.fillRect(px - unit * 3, py - unit, unit * 6, unit * 2);
      } else if (element === 'lightning') {
        this.pixelBolt(px - unit * 3, py - unit * 3, px + unit * 3, py + unit * 3, i + t * 4, pal.primary, pal.core, 1);
      } else if (element === 'earth') {
        g.fillStyle = pal.secondary; g.fillRect(px - unit * 2, py - unit * 2, unit * 4, unit * 4);
        g.fillStyle = pal.rim; g.fillRect(px - unit, py - unit, unit * 2, unit);
      } else if (element === 'water') {
        this.pixelDiamond(px, py, unit + 1, pal.primary, pal.core);
        g.fillStyle = pal.rim; g.fillRect(px, py - unit * 3, unit, unit * 2);
      } else {
        this.pixelEllipse(px, py, unit * 3, unit, pal.rim, false);
        g.fillStyle = pal.primary; g.fillRect(px - unit * 4, py + unit * 2, unit * 4, unit);
      }
    }
    g.restore();
  }

  drawAscendedVfx(element, x, y, progress, scale, impact) {
    if (!['akki', 'heman', 'asani', 'pathaphi', 'wari', 'vayu'].includes(element)) return;
    const g = this.ctx;
    const pal = ELEMENT_IMPACT[element];
    const t = Math.max(0, Math.min(1, progress));
    const s = Math.min(2.5, Math.max(1, scale));
    const radius = (impact ? 8 + t * 16 : 10 + t * 4) * s;
    g.save();
    g.globalAlpha = impact ? 1 - t : 0.85;
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + t * 1.2;
      const px = Math.round(x + Math.cos(angle) * radius);
      const py = Math.round(y + Math.sin(angle) * radius * 0.65);
      if (element === 'akki') {
        this.pixelDiamond(px, py - Math.round(t * 5 * s), Math.max(2, Math.round(2 * s)), pal.secondary, pal.rim);
        g.fillStyle = pal.core;
        g.fillRect(px, py - Math.round(4 * s), Math.max(1, Math.round(s)), Math.round(3 * s));
      } else if (element === 'heman') {
        this.pixelDiamond(px, py, Math.max(2, Math.round(3 * s)), pal.secondary, pal.core);
        g.fillStyle = pal.rim;
        g.fillRect(px - Math.round(s), py - Math.round(5 * s), Math.max(1, Math.round(2 * s)), Math.round(3 * s));
      } else if (element === 'asani') {
        this.pixelBolt(x, y, px, py, i + t * 5, pal.primary, pal.core, 1);
      } else if (element === 'pathaphi') {
        const size = Math.max(2, Math.round(3 * s));
        g.fillStyle = pal.secondary; g.fillRect(px - size, py - size, size * 2, size * 2);
        g.fillStyle = pal.rim; g.fillRect(px - size + 1, py - size + 1, size, Math.max(1, Math.round(s)));
      } else if (element === 'wari') {
        this.pixelEllipse(px, py, Math.max(2, Math.round(3 * s)), Math.max(2, Math.round(4 * s)), pal.primary, true);
        g.fillStyle = pal.core; g.fillRect(px - 1, py - Math.round(2 * s), Math.max(1, Math.round(s)), Math.max(1, Math.round(s)));
      } else {
        const length = Math.round((5 + i % 2 * 3) * s);
        g.fillStyle = i % 2 ? pal.rim : pal.primary;
        g.fillRect(px - length, py, length, Math.max(1, Math.round(s)));
        g.fillRect(px - Math.round(2 * s), py - Math.round(2 * s), Math.round(2 * s), Math.round(5 * s));
      }
    }
    g.restore();
  }

  drawModifierVfx(modifier, x, y, progress, impact) {
    const g = this.ctx;
    const t = Math.max(0, Math.min(1, progress));
    const pulse = Math.round(Math.sin(t * Math.PI) * 4);
    g.save();
    if (impact) g.globalAlpha = Math.sin(t * Math.PI);
    if (modifier === 'burn') {
      for (let i = 0; i < 5; i++) {
        const dx = (i - 2) * 4;
        const rise = Math.round((t * 12 + i * 3) % 12);
        this.pixelDiamond(x + dx, y - 8 - rise, i % 2 ? 1 : 2, '#ff7722', '#fff7d6');
      }
    } else if (modifier === 'freeze') {
      this.pixelCircle(x, y, 10 + pulse, '#a6f4ff', false);
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2 + t;
        this.pixelDiamond(Math.round(x + Math.cos(angle) * 13), Math.round(y + Math.sin(angle) * 13), 2, '#29d6ff', '#f2ffff');
      }
    } else if (modifier === 'pierce') {
      g.fillStyle = '#fff7d6';
      for (let i = 0; i < 3; i++) {
        const dx = 8 + i * 4;
        g.fillRect(x + dx, y - (3 - i), 3, 2);
        g.fillRect(x + dx, y + (2 - i), 3, 2);
      }
    } else if (modifier === 'seal') {
      const radius = impact ? 10 + pulse : 9;
      this.pixelCircle(x, y, radius, '#d6a2ff', false);
      g.fillStyle = '#f2ecff';
      g.fillRect(x - 4, y - 1, 9, 2);
      g.fillRect(x - 1, y - 4, 2, 9);
    } else if (modifier === 'dispel') {
      const gap = impact ? Math.round(t * 9) : 2;
      this.pixelEllipse(x - gap, y, 9, 6, '#c77dff', false);
      g.fillStyle = '#f9eeff';
      g.fillRect(x - 2 + gap, y - 10, 2, 5);
      g.fillRect(x + 4 + gap, y + 5, 2, 5);
    } else if (modifier === 'push' || modifier === 'pull') {
      const direction = modifier === 'push' ? 1 : -1;
      g.fillStyle = modifier === 'push' ? '#86e3b6' : '#d6a2ff';
      for (let i = 0; i < 3; i++) {
        const ax = x + direction * (8 + i * 4);
        g.fillRect(ax, y - 4 + i, 2, 8 - i * 2);
      }
    }
    g.restore();
  }

  drawHybridVfx(element, x, y, progress, scale, impact) {
    const hybrids = [
      'magma', 'mist', 'hail', 'thunderstorm',
      'mudmire', 'dust', 'permafrost', 'magnet',
      'monsoon', 'shockstream', 'heatwave', 'chillgale',
      'plasma', 'scald', 'frostvolt',
    ];
    if (!hybrids.includes(element)) return;
    const g = this.ctx;
    const s = Math.min(2.5, Math.max(1, scale));
    const t = Math.max(0, Math.min(1, progress));
    const spread = (impact ? 7 + t * 14 : 6 + t * 4) * s;
    g.save();
    g.globalAlpha = impact ? Math.max(0, 1 - t) : 0.85;
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + t * 1.5;
      const px = Math.round(x + Math.cos(angle) * spread);
      const py = Math.round(y + Math.sin(angle) * spread * 0.55 - (impact ? t * 5 : 0));
      if (element === 'magma') {
        const size = Math.max(2, Math.round((i % 2 ? 2 : 3) * s));
        g.fillStyle = i % 2 ? '#ff8543' : '#6b4725';
        g.fillRect(px - size, py - size, size * 2, size * 2);
        g.fillStyle = '#ffed99';
        g.fillRect(px, py, Math.max(1, Math.round(s)), Math.max(1, Math.round(s)));
      } else if (element === 'mist') {
        this.pixelEllipse(px, py, Math.round(4 * s), Math.max(1, Math.round(2 * s)), i % 2 ? '#c0eade' : '#4e807b', false);
      } else if (element === 'hail') {
        this.pixelDiamond(px, py, Math.max(2, Math.round(2 * s)), '#b7e9ff', '#f5fdff');
        g.fillStyle = '#518bcf';
        g.fillRect(px - Math.round(s), py - Math.round(5 * s), Math.max(1, Math.round(s)), Math.round(3 * s));
      } else if (element === 'thunderstorm') {
        this.pixelBolt(px - Math.round(3 * s), py - Math.round(4 * s), px + Math.round(3 * s), py + Math.round(4 * s), i + t * 4, '#abef79', '#fcffee', 1);
      } else if (element === 'mudmire') {
        const rad = Math.max(2, Math.round((i % 2 ? 2 : 3) * s));
        this.pixelCircle(px, py, rad, '#8b6c42', true);
        g.fillStyle = '#c2a677';
        g.fillRect(px - 1, py - rad + 1, Math.max(1, Math.round(s)), Math.max(1, Math.round(s)));
      } else if (element === 'dust') {
        const len = Math.round((3 + (i % 2) * 3) * s);
        g.fillStyle = i % 2 ? '#e2d8c3' : '#b8a98a';
        g.fillRect(px - len, py, len * 2, Math.max(1, Math.round(s)));
        g.fillStyle = '#6b5e43';
        g.fillRect(px - Math.round(s), py - Math.round(s), Math.max(1, Math.round(s)), Math.round(s));
      } else if (element === 'permafrost') {
        this.pixelDiamond(px, py, Math.max(2, Math.round(2.5 * s)), '#6fb2d2', '#b5e1f7');
        g.fillStyle = '#315674';
        g.fillRect(px - Math.round(s), py - Math.round(s), Math.max(1, Math.round(s * 1.5)), Math.max(1, Math.round(s * 1.5)));
      } else if (element === 'magnet') {
        const magCol = i % 2 === 0 ? '#e65c7b' : '#9bb8ff';
        this.pixelBolt(px - Math.round(4 * s), py, px + Math.round(4 * s), py, i + t * 4, magCol, '#fff0f0', 1);
      } else if (element === 'monsoon') {
        this.pixelEllipse(px, py, Math.round(5 * s), Math.max(1, Math.round(2 * s)), i % 2 ? '#88f3ff' : '#3cbcd0', false);
        g.fillStyle = '#1d5a73';
        g.fillRect(px - Math.round(s), py, Math.max(1, Math.round(2 * s)), 1);
      } else if (element === 'shockstream') {
        this.pixelCircle(px, py, Math.max(2, Math.round(2 * s)), '#4dd2ff', true);
        this.pixelBolt(px - Math.round(2 * s), py - Math.round(2 * s), px + Math.round(2 * s), py + Math.round(2 * s), i + t * 5, '#bfeaff', '#ffffff', 1);
      } else if (element === 'heatwave') {
        this.pixelDiamond(px, py - Math.round(t * 7 * s), Math.max(1, Math.round(2 * s)), '#ff6e30', '#ffb566');
        g.fillStyle = '#962015';
        g.fillRect(px - Math.round(s), py, Math.round(2 * s), Math.max(1, Math.round(s)));
      } else if (element === 'chillgale') {
        this.pixelEllipse(px, py, Math.round(4 * s), Math.max(1, Math.round(s)), '#8cd5e8', false);
        this.pixelDiamond(px, py, Math.max(1, Math.round(1.5 * s)), '#c8f2ff', '#ffffff');
      } else if (element === 'plasma') {
        this.pixelDiamond(px, py, Math.max(2, Math.round(3 * s)), '#e040fb', '#ffffff');
        this.pixelCircle(px, py, Math.max(1, Math.round(s)), '#ff80ab', false);
      } else if (element === 'scald') {
        this.pixelCircle(px, py, Math.max(2, Math.round(2.5 * s)), '#ff7052', false);
        this.pixelDiamond(px, py - Math.round(t * 5 * s), Math.max(1, Math.round(s)), '#ffc0a8', '#ffffff');
      } else if (element === 'frostvolt') {
        this.pixelDiamond(px, py, Math.max(2, Math.round(2 * s)), '#c4b5fd', '#ffffff');
        this.pixelBolt(px, py, px + Math.round((i % 2 ? 3 : -3) * s), py - Math.round(4 * s), i + t * 5, '#a78bfa', '#ffffff', 1);
      }
    }
    g.restore();
  }

  drawCastSigil(x, y, element, progress, scale, secondColor, dual) {
    const g = this.ctx;
    const pal = ELEMENT_IMPACT[element] ?? ELEMENT_IMPACT.fire;
    const size = Math.min(2.5, scale);
    const radius = Math.round((7 + progress * 8) * size);
    g.save();
    g.globalAlpha = (1 - progress) * 0.85;
    this.pixelEllipse(x, y, Math.round(radius * 0.6), radius, pal.primary, false);
    this.pixelEllipse(x, y, Math.round(radius * 0.4), Math.round(radius * 0.7), dual ? secondColor : pal.rim, false);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + progress * 1.4;
      this.pixelDiamond(Math.round(x + Math.cos(angle) * radius * 0.6), Math.round(y + Math.sin(angle) * radius), Math.max(1, Math.round(size)), i % 2 && dual ? secondColor : pal.primary, pal.core);
    }
    g.restore();
  }

  drawShotVfx(startX, startY, targetX, px, py, travel, fraction, event, secondColor, now, impactY = 122) {
    const g = this.ctx;
    const scale = vfxScale(event);
    const baseSize = event.size > 1 ? 6 : 4;
    const size = Math.round(baseSize * scale);
    const stroke = Math.min(4, scale);
    const smallDiam = Math.round(2 * Math.min(2.5, scale));
    const elem = normalizeElement(event.element) ?? 'fire';
    const fam = vfxFamily(elem);
    const pal = ELEMENT_IMPACT[elem] ?? ELEMENT_IMPACT.fire;
    const dual = event.elements?.length === 2;

    if (travel < 1) {
      if (elem === 'ice' && !dual && !event.grand && !this.settings.reducedMotion
        && drawCombatSprite(g, combatSpriteSheets.iceLance, travel, px, py, (event.size > 1 ? 0.78 : 0.55) * scale)) return;

      for (let t = 1; t <= 7; t++) {
        const trailT = Math.max(0, travel - t * 0.055);
        const tx = Math.round(startX + (targetX - startX) * trailT);
        const waveShift = (fam === 'wind' ? Math.sin(now / 32 + t * 0.9) * 4 : Math.sin(now / 45 + t) * (dual ? 3 : 1)) * Math.min(2.5, scale);
        const ty = Math.round(startY - Math.sin(trailT * Math.PI) * 16 + waveShift);
        const tSize = Math.max(1, Math.round(size - t * 0.55 * scale));
        g.fillStyle = t % 2 === 1 && dual ? secondColor : t > 4 ? pal.secondary : pal.primary;
        g.fillRect(tx - Math.floor(tSize / 2), ty - Math.floor(tSize / 2), tSize, tSize);
      }
      if (!this.settings.reducedMotion) {
        for (let i = 0; i < 6; i++) {
          const trailT = Math.max(0, travel - (i + 1) * 0.07);
          const tx = Math.round(startX + (targetX - startX) * trailT);
          const spread = (i % 2 ? 1 : -1) * (1 + i * 0.4) * scale;
          const ty = Math.round(py + spread);
          this.pixelDiamond(tx, ty, Math.max(1, Math.round((3 - i * 0.3) * Math.min(2, scale))), dual && i % 2 ? secondColor : pal.rim, pal.core);
        }
      }

      if (fam === 'lightning') {
        const boltSpan = Math.round(28 * Math.min(2.5, scale));
        const boltThick = Math.min(5, scale);
        this.pixelBolt(Math.max(startX, px - boltSpan), py + (elem === 'asani' ? -2 * scale : 0), px + Math.round(4 * scale), py, now * 0.04, pal.primary, pal.core, boltThick);
        if (elem === 'asani' || elem === 'thunderstorm' || event.grand || event.large) {
          this.pixelBolt(Math.max(startX, px - Math.round(24 * Math.min(2.5, scale))), py + Math.round(4 * scale), px + Math.round(3 * scale), py - Math.round(2 * scale), now * 0.05 + 2, pal.secondary, pal.rim, Math.max(1, boltThick - 1));
        }
        this.pixelDiamond(px, py, size + scale, pal.primary, pal.core);
      } else if (fam === 'ice') {
        this.pixelDiamond(px, py, size + 2 * scale, pal.primary, pal.core);
        g.fillStyle = pal.core;
        const barThick = Math.max(1, Math.round(scale));
        const reach = size + 3 * scale;
        g.fillRect(px - reach, py - Math.floor(barThick / 2), reach * 2 + barThick, barThick);
        g.fillRect(px - Math.floor(barThick / 2), py - reach, barThick, reach * 2 + barThick);
        if (elem === 'hail' || elem === 'heman' || scale > 1) {
          this.pixelDiamond(px - Math.round(6 * scale), py - Math.round(4 * scale), smallDiam, pal.secondary, pal.core);
          this.pixelDiamond(px - Math.round(5 * scale), py + Math.round(5 * scale), smallDiam, pal.rim, pal.core);
        }
      } else if (fam === 'earth') {
        // Faceted angular monolith boulder projectile
        g.fillStyle = pal.secondary;
        g.fillRect(px - size - scale, py - size, size * 2 + scale, size * 2);
        g.fillStyle = pal.primary;
        g.fillRect(px - size + scale, py - size + scale, Math.max(2, size * 2 - 2 * scale), Math.max(2, size * 2 - 2 * scale));
        g.fillStyle = pal.core;
        g.fillRect(px - scale, py - size + scale, Math.max(2, size - scale), Math.max(2, 2 * Math.min(3, scale)));
        if (elem === 'pathaphi' || event.large || event.grand) {
          this.pixelDiamond(px - size - Math.round(3 * scale), py - Math.round(3 * scale), smallDiam, pal.rim, pal.core);
          this.pixelDiamond(px - size - Math.round(2 * scale), py + Math.round(4 * scale), smallDiam, pal.primary, pal.core);
        }
      } else if (fam === 'water') {
        // Surging hydro orb with crescent wake & splash beads
        this.pixelCircle(px, py, size + scale, pal.secondary, true);
        this.pixelCircle(px, py, Math.max(2, size - scale), pal.primary, true);
        g.fillStyle = pal.core;
        g.fillRect(px - scale, py - 2 * scale, 3 * scale, 2 * scale);
        this.pixelEllipse(px - 3 * scale, py, size + 2 * scale, Math.max(2, size - scale), pal.rim, false, stroke);
        if (elem === 'wari' || elem === 'mist' || scale > 1) {
          this.pixelDiamond(px - Math.round(6 * scale), py - Math.round(5 * scale), smallDiam, pal.rim, pal.core);
          this.pixelDiamond(px - Math.round(6 * scale), py + Math.round(5 * scale), smallDiam, pal.primary, pal.core);
        }
      } else if (fam === 'wind') {
        // Spinning emerald gale crescent blade
        const rad = size + scale;
        const w1 = Math.max(2, Math.round(3 * scale));
        const w2 = Math.max(2, Math.round(2 * scale));
        for (let dy = -rad; dy <= rad; dy++) {
          const curve = Math.round((1 - (dy * dy) / ((rad + 1) * (rad + 1))) * 5 * scale);
          const wy = py + dy;
          if (wy < 0 || wy > 147) continue;
          g.fillStyle = pal.secondary;
          g.fillRect(px + curve - Math.round(4 * scale), wy, w1, 1);
          g.fillStyle = pal.primary;
          g.fillRect(px + curve - scale, wy, w1, 1);
          g.fillStyle = pal.core;
          g.fillRect(px + curve + 2 * scale, wy, w2, 1);
        }
        this.pixelEllipse(px - 2 * scale, py, size + 2 * scale, Math.max(2, Math.round(size * 0.5)), pal.rim, false, stroke);
      } else {
        // Fire / Akki / Magma flaring comet fireball
        this.pixelCircle(px, py, size + 2 * scale, pal.secondary, true);
        this.pixelCircle(px, py, size, pal.primary, true);
        this.pixelCircle(px + scale, py, Math.max(2, size - 2 * scale), pal.core, true);
        const flicker = Math.round(Math.sin(now / 32) * 2 * scale);
        this.pixelDiamond(px - size - 2 * scale, py + flicker, smallDiam, pal.rim, pal.core);
        if (elem === 'akki' || elem === 'magma' || scale > 1) {
          this.pixelDiamond(px, py, size, pal.rim, pal.core);
        }
      }

      if (event.shellBlast) {
        // Volatile ignited shell aura for 'ลูก ระเบิด'
        this.pixelCircle(px, py, size + 3 * scale, C[30], false, stroke);
        this.pixelDiamond(px - size - scale, py - size - scale, smallDiam, C[16], C[9]);
      }
      if (event.grand) {
        this.pixelEllipse(px, py, size + 5 * scale, size + 3 * scale, C[31], false, stroke);
        this.pixelDiamond(px, Math.max(4, py - size - 3 * scale), smallDiam, C[31], C[9]);
      }
      if (dual) {
        const orbitY = Math.round(py + Math.sin(now / 40) * (size + 3 * scale));
        this.pixelDiamond(px - 2 * scale, Math.max(4, Math.min(144, orbitY)), Math.round(3 * Math.min(2.5, scale)), secondColor, C[9]);
      }
      if (event.pierce) {
        this.pixelEllipse(px + 3 * scale, py, Math.max(3, 3 * scale), size + 3 * scale, pal.core, false, stroke);
        g.fillStyle = pal.core;
        g.fillRect(px + size, py - Math.max(1, Math.floor(scale / 2)), 9 * scale, Math.max(2, 2 * Math.min(3, scale)));
      }
    } else if (this.settings.reducedMotion) {
      this.pixelCircle(targetX, impactY, size + 3 * scale, pal.secondary, false, stroke);
      this.pixelCircle(targetX, impactY, size + scale, pal.primary, true);
      this.pixelDiamond(targetX, impactY, Math.max(2, size), dual ? secondColor : pal.rim, pal.core);
      g.fillStyle = pal.primary;
      g.fillRect(Math.min(startX, targetX), impactY - 1, Math.max(4, Math.abs(targetX - startX)), 2);
    } else if (!event.blocked && event.damage?.amount > 0) {
      const imp = Math.max(0, (fraction - 0.65) / 0.35);
      this.drawElementalImpactFlash(targetX, impactY, elem, imp, scale);
      this.drawHitBurstVfx(targetX, impactY, pal.primary, imp, elem, now, scale);
    }
  }

  drawChakramVfx(startX, startY, targetX, px, py, travel, fraction, event, secondColor, now, impactY = 122) {
    const g = this.ctx;
    const elem = normalizeElement(event.element) ?? 'fire';
    const pal = ELEMENT_IMPACT[elem] ?? ELEMENT_IMPACT.fire;
    const dual = Boolean(event.elements?.[1]);
    const scale = vfxScale(event);
    const stroke = Math.min(4, scale);
    const radius = Math.round((event.size > 1 ? 8 : 6) * scale);
    if (travel < 1) {
      for (let t = 1; t <= 6; t++) {
        const trailT = Math.max(0, travel - t * 0.05);
        const tx = Math.round(startX + (targetX - startX) * trailT);
        const ty = Math.round(startY + Math.sin(now / 26 + t) * 2 * Math.min(2, scale));
        const alpha = (1 - t / 7) * 0.7;
        g.save();
        g.globalAlpha = alpha;
        this.pixelEllipse(tx, ty, Math.max(2, Math.round(radius * (1 - t * 0.08))), Math.max(1, Math.round(radius * 0.45)), t % 2 && dual ? secondColor : pal.primary, false, Math.max(1, stroke - 1));
        g.restore();
      }
      const spin = this.settings.reducedMotion ? 0 : now * 0.038;
      this.pixelCircle(px, py, radius + Math.max(1, Math.round(scale)), pal.secondary, false, stroke);
      this.pixelCircle(px, py, radius, pal.primary, false, stroke);
      this.pixelCircle(px, py, Math.max(2, Math.round(radius * 0.55)), pal.core, false, Math.max(1, Math.round(scale * 0.8)));
      this.pixelDiamond(px, py, Math.max(2, Math.round(3 * Math.min(2, scale))), pal.rim, pal.core);
      for (let i = 0; i < 8; i++) {
        const angle = spin + (i * Math.PI) / 4;
        const toothDist = radius + Math.round((i % 2 === 0 ? 4 : 2) * scale);
        const bx = Math.round(px + Math.cos(angle) * toothDist);
        const by = Math.round(py + Math.sin(angle) * toothDist);
        const toothColor = dual && i % 2 ? secondColor : (i % 2 === 0 ? pal.rim : pal.primary);
        this.pixelDiamond(bx, by, Math.max(1, Math.round((i % 2 === 0 ? 2.5 : 1.8) * Math.min(2.5, scale))), toothColor, pal.core);
      }
      if (event.grand) {
        this.pixelCircle(px, py, radius + Math.round(4 * scale), C[31], false, stroke);
      }
      if (event.pierce) {
        g.fillStyle = pal.core;
        g.fillRect(px + radius, py - Math.max(1, Math.floor(scale / 2)), Math.round(8 * scale), Math.max(2, Math.round(2 * Math.min(2.5, scale))));
      }
    } else if (this.settings.reducedMotion) {
      this.pixelCircle(targetX, impactY, radius + Math.round(2 * scale), pal.secondary, false, stroke);
      this.pixelCircle(targetX, impactY, radius, dual ? secondColor : pal.primary, false, stroke);
      this.pixelDiamond(targetX, impactY, Math.max(2, Math.round(3 * scale)), pal.rim, pal.core);
    } else if (!event.blocked && event.damage?.amount > 0) {
      const imp = Math.max(0, (fraction - 0.65) / 0.35);
      const slashR = Math.round((10 + imp * 10) * scale);
      g.save();
      g.globalAlpha = Math.max(0, 1 - imp);
      for (let step = -slashR; step <= slashR; step += Math.max(1, Math.round(scale))) {
        g.fillStyle = pal.primary;
        g.fillRect(targetX + step, impactY + step, Math.max(2, Math.round(2 * scale)), Math.max(2, Math.round(2 * scale)));
        g.fillRect(targetX + step, impactY - step, Math.max(2, Math.round(2 * scale)), Math.max(2, Math.round(2 * scale)));
        g.fillStyle = pal.core;
        g.fillRect(targetX + step, impactY + step, Math.max(1, Math.round(scale)), Math.max(1, Math.round(scale)));
        g.fillRect(targetX + step, impactY - step, Math.max(1, Math.round(scale)), Math.max(1, Math.round(scale)));
      }
      g.restore();
      this.drawElementalImpactFlash(targetX, impactY, elem, imp, scale);
      this.drawHitBurstVfx(targetX, impactY, pal.primary, imp, elem, now, scale);
    }
  }

  drawSpearVfx(startX, startY, targetX, px, py, travel, fraction, event, secondColor, now, contactFrac = 0.65, pierceOpts = null) {
    const g = this.ctx;
    const elem = normalizeElement(event.element) ?? 'fire';
    const pal = ELEMENT_IMPACT[elem] ?? ELEMENT_IMPACT.fire;
    const dual = Boolean(event.elements?.[1]);
    const scale = vfxScale(event);
    const shaftLen = Math.round(24 * scale);
    const tipLen = Math.round(9 * scale);
    const thick = Math.max(2, Math.round(2.5 * Math.min(2.2, scale)));
    const frontY = pierceOpts?.frontImpactY ?? 122;
    const backY = pierceOpts?.backImpactY ?? 122;
    if (pierceOpts?.frontHit && !event.blocked && event.damage?.amount > 0) {
      if (this.settings.reducedMotion) {
        const fx = pierceOpts.frontTargetX;
        g.fillStyle = pal.primary;
        g.fillRect(fx - 8, frontY - 1, 16, Math.max(2, thick));
        this.pixelDiamond(fx, frontY, Math.max(2, Math.round(3 * scale)), pal.rim, pal.core);
      } else {
        const fImp = pierceOpts.frontImpactFrac ?? 0;
        const fx = pierceOpts.frontTargetX;
        const thrustLen = Math.round((14 + fImp * 12) * scale);
        g.save();
        g.globalAlpha = Math.max(0, 1 - fImp);
        g.fillStyle = pal.primary;
        g.fillRect(fx - Math.round(thrustLen * 0.4), frontY - 2, thrustLen, Math.max(2, thick));
        g.fillStyle = pal.core;
        g.fillRect(fx - Math.round(thrustLen * 0.3), frontY - 1, Math.round(thrustLen * 0.8), 1);
        g.restore();
        this.drawElementalImpactFlash(fx, frontY, elem, fImp, scale);
        this.drawHitBurstVfx(fx, frontY, pal.primary, fImp, elem, now, scale);
      }
    }
    if (travel < 1) {
      // Speed streaks trailing behind the spear
      for (let t = 1; t <= 4; t++) {
        const tx = px - shaftLen - t * Math.round(7 * scale);
        if (tx < startX) break;
        g.save();
        g.globalAlpha = (1 - t / 5) * 0.65;
        g.fillStyle = t % 2 && dual ? secondColor : pal.primary;
        g.fillRect(tx, py - Math.floor(thick / 2), Math.round(6 * scale), Math.max(1, thick - 1));
        g.restore();
      }
      // Spear shaft
      g.fillStyle = pal.secondary;
      g.fillRect(px - shaftLen, py - Math.floor(thick / 2) - 1, shaftLen, thick + 2);
      g.fillStyle = pal.primary;
      g.fillRect(px - shaftLen, py - Math.floor(thick / 2), shaftLen, thick);
      g.fillStyle = pal.core;
      g.fillRect(px - shaftLen + 2, py, Math.max(4, shaftLen - 2), 1);
      // Spear head / piercing blade
      g.fillStyle = dual ? secondColor : pal.rim;
      g.fillRect(px, py - thick, Math.max(2, Math.round(tipLen * 0.5)), thick * 2 + 1);
      g.fillStyle = pal.core;
      g.fillRect(px + Math.round(tipLen * 0.3), py - Math.max(1, thick - 1), Math.max(3, Math.round(tipLen * 0.7)), Math.max(2, (thick - 1) * 2 + 1));
      g.fillRect(px + tipLen, py, Math.max(2, Math.round(3 * scale)), 1);
      if (event.grand) {
        g.fillStyle = C[31];
        g.fillRect(px - shaftLen - 2, py - thick - 1, shaftLen + tipLen + 4, 1);
        g.fillRect(px - shaftLen - 2, py + thick + 1, shaftLen + tipLen + 4, 1);
      }
    } else {
      const endEvent = pierceOpts?.backEvent ?? event;
      if (this.settings.reducedMotion) {
        g.fillStyle = pal.secondary;
        g.fillRect(targetX - shaftLen, backY - Math.floor(thick / 2) - 1, shaftLen, thick + 2);
        g.fillStyle = pal.primary;
        g.fillRect(targetX - shaftLen, backY - Math.floor(thick / 2), shaftLen, thick);
        g.fillStyle = dual ? secondColor : pal.core;
        g.fillRect(targetX - 2, backY - thick, tipLen, thick * 2 + 1);
        this.pixelDiamond(targetX, backY, Math.max(2, Math.round(3 * scale)), pal.rim, pal.core);
      } else if (!endEvent.blocked && endEvent.damage?.amount > 0) {
        const imp = Math.max(0, (fraction - contactFrac) / Math.max(0.1, 1 - contactFrac));
        const thrustLen = Math.round((16 + imp * 14) * scale);
        g.save();
        g.globalAlpha = Math.max(0, 1 - imp);
        g.fillStyle = pal.primary;
        g.fillRect(targetX - Math.round(thrustLen * 0.4), backY - 2, thrustLen, Math.max(2, thick));
        g.fillStyle = pal.core;
        g.fillRect(targetX - Math.round(thrustLen * 0.3), backY - 1, Math.round(thrustLen * 0.8), 1);
        g.restore();
        this.drawElementalImpactFlash(targetX, backY, elem, imp, scale);
        this.drawHitBurstVfx(targetX, backY, pal.primary, imp, elem, now, scale);
      }
    }
  }

  drawBeamVfx(startX, startY, targetX, element, secondColor, dual, fraction, now, event = null) {
    const g = this.ctx;
    const width = Math.max(0, targetX - startX);
    if (width < 1) return;
    const scale = vfxScale(event);
    const isGrand = Boolean(event?.grand);
    const isPierce = Boolean(event?.pierce);
    const stroke = Math.min(4, scale);
    const sheet = !isGrand ? arcaneBeamSheets.get(element) : null;
    if (!this.settings.reducedMotion && sheet?.complete && sheet.naturalWidth) {
      const { frameWidth, frameHeight, columns, frames, startX: source, endX, centerY } = arcaneBeam;
      const index = Math.min(frames - 1, Math.floor(fraction * frames));
      const scaleX = width / (endX - source);
      const scaleY = 0.75 * scale;
      g.save();
      g.globalAlpha = Math.min(1, fraction / 0.18, (1 - fraction) / 0.12);
      g.drawImage(sheet, index % columns * frameWidth, Math.floor(index / columns) * frameHeight,
        frameWidth, frameHeight, Math.round(startX - source * scaleX),
        Math.round(startY - centerY * scaleY), Math.max(1, Math.round(frameWidth * scaleX)), frameHeight * scaleY);
      if (dual) {
        for (let x = startX + 4; x < targetX - 4; x += 8) {
          const y = startY + Math.round(Math.sin(x * 0.22 - fraction * 20) * 5 * scale);
          g.fillStyle = secondColor;
          g.fillRect(x, y, 3 * scale, 2 * scale);
        }
      }
      g.restore();
      return;
    }
    if (this.settings.reducedMotion) now = 0;
    const pulse = Math.round(Math.sin(now / 35) * 2);
    const fam = vfxFamily(element ?? 'fire');
    const pal = ELEMENT_IMPACT[element] ?? ELEMENT_IMPACT.fire;
    if (fraction > 0.25 && fraction < 0.85) {
      this.drawElementalImpactFlash(targetX, startY, element, Math.abs(fraction - 0.5) * 1.4, scale);
    }
    g.save();
    const outerHalf = Math.round((6 + pulse) * scale);
    const primHalf = Math.round(3 * scale);
    const coreHalf = Math.max(1, Math.round(scale));
    g.globalAlpha = 0.42;
    g.fillStyle = pal.secondary;
    g.fillRect(startX, Math.max(0, startY - outerHalf), width, outerHalf * 2 + 1);
    g.globalAlpha = 0.92;
    g.fillStyle = pal.primary;
    g.fillRect(startX, Math.max(0, startY - primHalf), width, primHalf * 2 + 1);
    g.globalAlpha = 1;
    g.fillStyle = pal.core;
    g.fillRect(startX, Math.max(0, startY - coreHalf), width, coreHalf * 2 + 1);

    if (fam === 'lightning') {
      const boltThick = Math.min(5, scale);
      this.pixelBolt(startX, startY - 2 * scale, targetX, startY - 2 * scale, now * 0.05, pal.primary, pal.core, boltThick);
      this.pixelBolt(startX, startY + 2 * scale, targetX, startY + 2 * scale, now * 0.06 + 2.5, pal.secondary, pal.core, boltThick);
    } else if (fam === 'ice') {
      const step = Math.round(12 * Math.min(2, scale));
      for (let bx = startX + 8; bx < targetX - 6; bx += step) {
        const h = Math.round((4 + ((bx / 12) % 2) * 2) * scale);
        g.fillStyle = pal.rim;
        g.fillRect(bx, Math.max(0, startY - h - 2 * scale), Math.round(2 * scale), h);
        g.fillRect(bx + 5, startY + 3 * scale, Math.round(2 * scale), h);
      }
    } else if (fam === 'earth') {
      const step = Math.round(14 * Math.min(2, scale));
      for (let bx = startX + ((Math.floor(now / 18)) % step); bx < targetX - 4; bx += step) {
        g.fillStyle = pal.secondary;
        g.fillRect(bx - 2 * scale, Math.max(0, startY - 6 * scale), Math.round(5 * scale), Math.round(4 * scale));
        g.fillRect(bx - scale, startY + 4 * scale, Math.round(4 * scale), Math.round(4 * scale));
      }
    } else if (fam === 'water' || fam === 'wind') {
      g.fillStyle = pal.rim;
      for (let bx = startX; bx < targetX; bx += 6) {
        const wy = Math.round(Math.sin((bx - now * 0.35) * 0.16) * 5 * scale);
        g.fillRect(bx, Math.max(0, startY + wy - scale), Math.round(4 * Math.min(2.5, scale)), Math.max(2, Math.round(2 * scale)));
      }
    }

    if (dual) {
      const step = Math.max(4, Math.round(6 * Math.min(2, scale)));
      for (let bx = startX; bx < targetX; bx += step) {
        const phase = (bx * 0.16 + now * 0.05);
        const wave1 = Math.round(Math.sin(phase) * 5 * scale);
        const wave2 = -wave1;
        const strandW = Math.max(2, Math.round(3 * Math.min(2.5, scale)));
        const strandH = Math.max(2, Math.round(2.5 * scale));
        g.fillStyle = pal.primary;
        g.fillRect(bx, Math.max(0, startY + wave1 - Math.floor(strandH / 2)), strandW, strandH);
        g.fillStyle = secondColor;
        g.fillRect(bx, Math.max(0, startY + wave2 - Math.floor(strandH / 2)), strandW, strandH);
        if (Math.abs(wave1) < Math.round(1.5 * scale)) {
          this.pixelDiamond(bx, startY, Math.max(1, Math.round(2 * Math.min(2, scale))), '#ffffff', pal.core);
        }
      }
      this.pixelCircle(targetX, startY, Math.round((9 + Math.sin(fraction * Math.PI) * 10) * scale), secondColor, false, stroke);
      this.pixelDiamond(targetX, startY, Math.round(8 * Math.min(3, scale)), secondColor, '#ffffff');
    }
    const diamondStep = Math.round(14 * Math.min(2, scale));
    const diamondR = Math.round(3 * Math.min(3, scale));
    for (let bx = startX + ((Math.floor(now / 20)) % diamondStep); bx < targetX; bx += diamondStep) {
      this.pixelDiamond(bx, startY, diamondR, pal.primary, pal.core);
    }
    if (isGrand || isPierce || scale > 1) {
      this.pixelEllipse(startX + 4 * scale, startY, Math.round(4 * scale), Math.round(10 * scale), isGrand ? C[31] : pal.core, false, stroke);
    }
    this.pixelDiamond(startX, startY, Math.round(6 * Math.min(3, scale)), pal.primary, pal.core);
    this.pixelCircle(targetX, startY, Math.round((7 + Math.sin(fraction * Math.PI) * 9) * scale), pal.primary, false, stroke);
    this.pixelDiamond(targetX, startY, Math.round(8 * Math.min(3, scale)), dual ? secondColor : pal.primary, pal.core);
    g.restore();
  }

  drawWaveVfx(startX, targetX, color, secondColor, dual, travel, element = null, now = 0, isGrand = false, scale = isGrand ? 5 : 1) {
    const g = this.ctx;
    const elem = element ?? Object.keys(ELEMENT_IMPACT).find(id => ELEMENT_IMPACT[id].primary === color) ?? 'fire';
    const fam = vfxFamily(elem);
    const pal = ELEMENT_IMPACT[elem] ?? ELEMENT_IMPACT.fire;
    const waveX = Math.round(startX + (targetX - startX) * travel);
    const heightHalf = Math.round(18 * scale);
    const hScale = Math.min(3, scale);
    const stroke = Math.min(4, scale);

    if (fam === 'lightning') {
      // Sweeping curtain of crackling vertical thunderbolts
      const boltThick = Math.min(5, scale);
      const topY = Math.max(0, 126 - heightHalf);
      this.pixelBolt(waveX + Math.round(2 * scale), topY, waveX - Math.round(2 * scale), 146, now * 0.06, pal.primary, pal.core, boltThick);
      this.pixelBolt(waveX - Math.round(6 * scale), Math.max(0, topY + Math.round(4 * scale)), waveX - Math.round(9 * scale), 146, now * 0.07 + 2, pal.secondary, pal.core, boltThick);
      if (dual) this.pixelBolt(waveX + Math.round(7 * scale), Math.max(0, 130 - heightHalf), waveX + Math.round(5 * scale), 146, now * 0.05 + 4, secondColor, pal.core, boltThick);
    } else if (fam === 'earth') {
      // Tectonic rising earth spikes marching along floor
      for (const [dx, w, baseH] of [[-10, 5, 14], [-3, 7, 26], [5, 5, 19]]) {
        const sw = Math.round(w * scale);
        const h = Math.min(144, Math.round(baseH * scale));
        const sx = waveX + Math.round(dx * scale);
        const sy = Math.max(0, 146 - h);
        const drawH = 146 - sy;
        g.fillStyle = pal.secondary;
        g.fillRect(sx - stroke, sy, sw + stroke * 2, drawH);
        g.fillStyle = pal.primary;
        g.fillRect(sx, sy + 2, sw, Math.max(2, drawH - 2));
        g.fillStyle = pal.core;
        g.fillRect(sx, sy, sw, Math.min(drawH, 2 * stroke));
      }
    } else if (fam === 'ice') {
      // Sweeping glacial wall with sharp forward icicle teeth
      for (let dy = -heightHalf; dy <= 18; dy++) {
        const wy = 128 + dy;
        if (wy < 0 || wy > 146) continue;
        const normDy = dy < 0 ? dy / heightHalf : dy / 18;
        const jagged = (Math.abs(dy) % Math.round(6 * Math.min(2, scale)) < Math.round(3 * Math.min(2, scale))) ? Math.round(4 * hScale) : -Math.round(hScale);
        const wx = waveX + Math.round(Math.cos(normDy * (Math.PI / 2)) * 9 * hScale) + jagged;
        g.fillStyle = pal.secondary; g.fillRect(wx - Math.round(8 * hScale), wy, Math.round(4 * hScale), 1);
        g.fillStyle = dual && Math.abs(dy) % 4 < 2 ? secondColor : pal.primary; g.fillRect(wx - Math.round(4 * hScale), wy, Math.round(5 * hScale), 1);
        g.fillStyle = pal.core; g.fillRect(wx + Math.round(hScale), wy, Math.round(3 * hScale), 1);
      }
    } else if (fam === 'wind') {
      // Twin slicing emerald crescent blades
      for (const offset of [-5, 4]) {
        for (let dy = -heightHalf; dy <= 18; dy++) {
          const wy = 128 + dy;
          if (wy < 0 || wy > 146) continue;
          const normDy = dy < 0 ? dy / heightHalf : dy / 18;
          const curve = Math.round(Math.cos(normDy * (Math.PI / 2)) * 12 * hScale);
          const wx = waveX + curve + Math.round(offset * hScale);
          g.fillStyle = offset > 0 ? pal.core : pal.primary;
          g.fillRect(wx - Math.round(2 * hScale), wy, Math.round(4 * hScale), 1);
        }
      }
    } else if (fam === 'water') {
      // Cresting tsunami wave with curling foam lip & droplet spray
      for (let dy = -heightHalf; dy <= 18; dy++) {
        const wy = 128 + dy;
        if (wy < 0 || wy > 146) continue;
        const normDy = dy < 0 ? dy / heightHalf : dy / 18;
        const curl = dy < -Math.round(8 * scale) ? Math.round((dy + Math.round(8 * scale)) * -0.9) : 0;
        const curve = Math.round(Math.cos(normDy * (Math.PI / 2)) * 10 * hScale) + curl;
        const wx = waveX + curve;
        g.fillStyle = pal.secondary; g.fillRect(wx - Math.round(10 * hScale), wy, Math.round(4 * hScale), 1);
        g.fillStyle = dual && Math.abs(dy) % 4 < 2 ? secondColor : pal.primary; g.fillRect(wx - Math.round(6 * hScale), wy, Math.round(7 * hScale), 1);
        g.fillStyle = dy < -Math.round(7 * scale) ? pal.core : pal.rim; g.fillRect(wx + Math.round(hScale), wy, Math.round(3 * hScale), 1);
      }
      this.pixelDiamond(waveX + Math.round(10 * hScale), Math.max(8, 128 - heightHalf), Math.round(2 * Math.min(2.5, scale)), pal.rim, pal.core);
    } else {
      // Fire / Akki roaring flame crest wave
      for (let dy = -heightHalf; dy <= 18; dy++) {
        const wy = 128 + dy;
        if (wy < 0 || wy > 146) continue;
        const normDy = dy < 0 ? dy / heightHalf : dy / 18;
        const flicker = Math.round(Math.sin(dy * 0.45 + now * 0.03) * 3 * hScale);
        const curve = Math.round(Math.cos(normDy * (Math.PI / 2)) * 10 * hScale) + flicker;
        const wx = waveX + curve;
        const c = dual && Math.abs(dy) % 4 < 2 ? secondColor : pal.primary;
        g.fillStyle = pal.secondary; g.fillRect(wx - Math.round(9 * hScale), wy, Math.round(3 * hScale), 1);
        g.fillStyle = c; g.fillRect(wx - Math.round(6 * hScale), wy, Math.round(7 * hScale), 1);
        g.fillStyle = pal.core; g.fillRect(wx + Math.round(hScale), wy, Math.round(2 * hScale), 1);
      }
    }
    this.pixelEllipse(waveX + Math.round(4 * hScale), 146, Math.round(15 * scale), Math.min(14, Math.round(3 * scale)), pal.core, false, stroke);
    if (!this.settings.reducedMotion) {
      for (let i = 0; i < 6; i++) {
        const dx = Math.round((i * 6 + 4) * scale);
        const dy = Math.round((4 + (i % 3) * 7 + travel * 10) * hScale);
        this.pixelDiamond(waveX - dx, Math.max(4, 142 - dy), Math.max(1, Math.round(hScale)), i % 2 && dual ? secondColor : pal.primary, pal.core);
      }
    }
  }

  drawStormVfx(x, element, fraction, secondaryElement, now = 0, isGrand = false, scale = isGrand ? 5 : 1) {
    const g = this.ctx;
    const fam = vfxFamily(element ?? 'storm');
    const palette = ELEMENT_IMPACT[element] ?? ELEMENT_IMPACT.storm;
    const grow = Math.min(1, fraction / 0.65);
    const rings = isGrand ? 5 : 4;
    const stroke = Math.min(4, scale);
    const orbDiam = Math.round(2 * Math.min(2.5, scale));
    g.save();
    g.globalAlpha = this.settings.reducedMotion ? 0.75 : 1 - Math.max(0, fraction - 0.72) * 2;
    if (fam === 'lightning') {
      // Storm cloud canopy + sky thunderbolts crashing into cyclone
      this.pixelEllipse(x, 32, Math.round(22 * scale), Math.min(18, Math.round(6 * Math.min(3, scale))), C[21], true);
      this.pixelEllipse(x, 30, Math.round(18 * scale), Math.min(14, Math.round(4 * Math.min(3, scale))), C[20], true);
      if (fraction > 0.12 && fraction < 0.85) {
        this.pixelBolt(x + Math.round(Math.sin(now / 35) * 8 * scale), 34, x, 136, now * 0.08, palette.primary, palette.core, Math.min(5, scale));
      }
    } else if (fam === 'ice') {
      // Falling crystal hailstones & frost cyclone
      for (let s = 0; s < 5; s++) {
        const sx = Math.round(x + (-16 + s * 8 + Math.sin(fraction * 8 + s) * 3) * scale);
        const sy = Math.round(Math.max(12, 66 - (scale - 1) * 10) + ((fraction * 82 + s * 19) % (74 + (scale - 1) * 10)));
        this.pixelDiamond(sx, sy, Math.round((s % 2 ? 3 : 2) * Math.min(2.5, scale)), palette.primary, palette.core);
      }
    } else if (fam === 'earth') {
      // Levitating stone chunks orbiting rock cyclone
      const cSize = Math.min(3, scale);
      for (let b = 0; b < 5; b++) {
        const ang = fraction * Math.PI * 3.5 + b * 1.25;
        const bx = Math.round(x + Math.cos(ang) * (12 + b * 2) * scale);
        const by = Math.round(Math.max(14, 138 - b * Math.round(9 * Math.min(2.6, scale)) + Math.sin(ang) * 3 * scale));
        g.fillStyle = palette.secondary; g.fillRect(bx - Math.round(3 * cSize), by - Math.round(2 * cSize), Math.round(6 * cSize), Math.round(5 * cSize));
        g.fillStyle = palette.primary; g.fillRect(bx - Math.round(2 * cSize), by - Math.round(cSize), Math.round(4 * cSize), Math.round(3 * cSize));
      }
    }
    const stepY = Math.round(9 * Math.min(2.6, scale));
    for (let ring = 0; ring < rings; ring++) {
      const radius = Math.round((6 + ring * 4) * scale * (0.4 + grow * 0.6));
      const angle = fraction * Math.PI * 4 + ring * 1.3;
      const y = Math.max(8, 145 - ring * stepY);
      const ry = Math.min(22, Math.round((2 + ring) * Math.min(2.5, scale)));
      const color = ring % 2 ? palette.primary : elementColor[secondaryElement] ?? palette.secondary;
      this.pixelEllipse(x, y, radius, ry, color, false, stroke);
      if (fam === 'fire' || fam === 'wind' || fam === 'water') {
        this.pixelDiamond(x + Math.round(Math.cos(angle) * radius), y + Math.round(Math.sin(angle) * 3 * Math.min(2.5, scale)), orbDiam, palette.primary, palette.core);
      } else {
        g.fillStyle = palette.core;
        g.fillRect(x + Math.round(Math.cos(angle) * radius) - Math.round(2 * Math.min(2.5, scale)), y + Math.round(Math.sin(angle) * 3 * Math.min(2.5, scale)), Math.round(5 * Math.min(2.5, scale)), Math.max(1, stroke));
      }
    }
    if (isGrand || scale > 1) {
      this.pixelEllipse(x, 146, Math.round(20 * scale * grow), Math.min(16, Math.round(4 * Math.min(3, scale))), isGrand ? C[31] : palette.core, false, stroke);
    }
    if (!this.settings.reducedMotion) {
      for (let i = 0; i < 8; i++) {
        const angle = fraction * Math.PI * 3 + i * Math.PI / 4;
        const radius = (9 + i * 2) * Math.min(2.5, scale) * grow;
        const py = Math.max(5, Math.round(142 - ((fraction * 42 + i * 8) % 55) * Math.min(2, scale)));
        this.pixelDiamond(Math.round(x + Math.cos(angle) * radius), py, Math.max(1, Math.round(Math.min(2, scale))), i % 2 ? palette.rim : palette.primary, palette.core);
      }
    }
    g.restore();
  }

  drawFireBurst(centerX, fraction, targets, positions, scale = 1, elem = 'blast') {
    const g = this.ctx;
    const pal = ELEMENT_IMPACT[elem] ?? ELEMENT_IMPACT.blast;
    const reduced = this.settings.reducedMotion;
    const stroke = Math.min(4, scale);
    g.save();
    if (!reduced) {
      g.globalAlpha = Math.min(1, (1 - fraction) / 0.35);
      if (!drawCombatSprite(g, combatSpriteSheets.fireBurst, fraction, centerX, 145, 0.7 * scale)) {
        this.drawExplosionVfx(centerX, 126, fraction, [], [], elem, scale);
      }
    } else {
      this.pixelEllipse(centerX, 145, Math.round(20 * scale), Math.min(18, Math.round(5 * scale)), pal.primary, false, stroke);
      this.pixelCircle(centerX, 126, Math.round(14 * scale), pal.secondary, false, stroke);
      this.pixelCircle(centerX, 126, Math.round(10 * scale), pal.primary, true);
      this.pixelDiamond(centerX, 126, Math.max(3, Math.round(5 * scale)), pal.rim, pal.core);
    }
    g.globalAlpha = reduced ? 1 : Math.min(1, (1 - fraction) / 0.22);
    const satScale = Math.min(3, scale);
    for (const [index, enemy] of this.state.enemies.entries()) {
      const x = positions[index];
      if (x === centerX || !targets?.includes(enemy.id)) continue;
      const arrival = this.blastArrival(x, centerX);
      if (fraction < arrival) {
        const edge = Math.round(centerX + (x - centerX) * fraction / arrival);
        this.pixelEllipse(edge, 146, Math.round(7 * satScale), Math.min(10, Math.round(2 * satScale)), pal.rim, false, stroke);
      } else {
        const local = reduced ? 0.45 : (fraction - arrival) / (1 - arrival);
        const lift = Math.round(Math.sin(local * Math.PI) * 11 * satScale);
        this.pixelEllipse(x, 146, Math.round((7 + local * 7) * satScale), Math.min(12, Math.round(3 * satScale)), pal.rim, false, stroke);
        for (const dx of [-6, 0, 6]) {
          this.pixelDiamond(x + Math.round(dx * satScale), Math.max(6, 141 - lift + Math.round(Math.abs(dx) * satScale)), Math.round((dx === 0 ? 3 : 2) * satScale), pal.primary, pal.core);
        }
      }
    }
    g.restore();
  }

  blastArrival(x, centerX) {
    if (this.settings.reducedMotion) return 0;
    return x === centerX ? 0 : Math.min(0.5, 0.10 + Math.abs(x - centerX) / 420);
  }

  drawExplosionVfx(centerX, centerY, fraction, targets = [], positions = [], elem = 'blast', scale = 1, secondElement, devastation = false) {
    const g = this.ctx;
    const f = this.settings.reducedMotion ? 0.5 : fraction;
    const fam = vfxFamily(elem);
    const pal = ELEMENT_IMPACT[elem] ?? ELEMENT_IMPACT.blast;
    const stroke = Math.max(1, Math.min(4, Math.round(scale)));
    const outerR = Math.round((8 + f * 28) * scale);
    const innerR = Math.round((5 + Math.sin(f * Math.PI) * 16) * scale);
    this.pixelEllipse(centerX, 146, outerR + Math.round(6 * scale), Math.min(24, Math.round(6 * Math.min(3, scale))), pal.secondary, false, stroke);
    this.pixelEllipse(centerX, 146, outerR, Math.min(18, Math.round(4 * Math.min(3, scale))), pal.primary, false, stroke);
    this.pixelCircle(centerX, centerY, outerR, pal.primary, false, stroke);
    this.pixelCircle(centerX, centerY, Math.max(2, outerR - Math.round(3 * Math.min(3, scale))), ELEMENT_IMPACT[secondElement]?.primary ?? pal.rim, false, stroke);
    if (devastation) {
      this.pixelCircle(centerX, centerY, Math.round(outerR * 1.25), C[31], false, stroke);
    }
    if (f < 0.78) {
      this.pixelCircle(centerX, centerY, innerR, elem === 'blackhole' ? C[0] : pal.primary, true);
      this.pixelCircle(centerX, centerY, Math.max(2, Math.round(innerR * 0.55)), elem === 'blackhole' ? pal.secondary : pal.core, true);
    }
    const rayBoltThick = Math.max(1, Math.min(5, Math.round(scale)));
    const rayDiamSize = Math.round((f < 0.5 ? 3 : 2) * Math.min(2.5, Math.max(1, scale)));
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6 + f * 1.25;
      const dist = Math.round(f * 30 * scale);
      const ex = Math.round(centerX + Math.cos(ang) * dist);
      const ey = Math.round(centerY + Math.sin(ang) * dist * 0.75);
      if (fam === 'lightning' && i % 3 === 0) {
        this.pixelBolt(centerX, centerY, ex, ey, i + fraction * 6, pal.primary, pal.core, rayBoltThick);
      } else {
        this.pixelDiamond(ex, ey, rayDiamSize, pal.primary, pal.core);
      }
    }
    const pScale = Math.min(3.5, Math.max(1, scale));
    const pwOuter = Math.round(8 * Math.min(3, scale));
    const pwMid = Math.round(5 * Math.min(3, scale));
    const pwCore = Math.max(2, Math.round(2 * Math.min(3, scale)));
    for (const id of targets ?? []) {
      const idx = this.state?.enemies.findIndex(enemy => enemy.id === id) ?? -1;
      const hitX = positions[idx];
      if (!hitX) continue;
      const arrival = this.blastArrival(hitX, centerX);
      if (fraction < arrival) continue;
      const pillarH = Math.min(144, Math.round(Math.sin((fraction - arrival) / (1 - arrival) * Math.PI) * 34 * pScale));
      if (pillarH > 2) {
        const py = Math.max(0, 146 - pillarH);
        const drawH = 146 - py;
        g.fillStyle = pal.secondary;
        g.fillRect(hitX - pwOuter, py, pwOuter * 2, drawH);
        g.fillStyle = pal.primary;
        g.fillRect(hitX - pwMid, py, pwMid * 2, drawH);
        g.fillStyle = elem === 'blackhole' ? C[0] : pal.core;
        g.fillRect(hitX - pwCore, py, pwCore * 2, drawH);
      }
    }
  }

  drawDeathVfx(x, y, fraction, now = 0) {
    const g = this.ctx;
    const pal = ELEMENT_IMPACT.death;
    const f = Math.max(0, Math.min(1, fraction));
    g.save();
    // 1. Vertical execution beam piercing from heavens into ground
    if (f < 0.75) {
      const beamAlpha = Math.sin((f / 0.75) * Math.PI) * 0.85;
      g.globalAlpha = beamAlpha;
      g.fillStyle = pal.secondary; g.fillRect(x - 12, 12, 24, 134);
      g.fillStyle = pal.primary; g.fillRect(x - 5, 16, 10, 130);
      g.fillStyle = pal.core; g.fillRect(x - 2, 20, 4, 126);
    }
    // 2. Twin grim scythe execution cross-slash
    g.globalAlpha = Math.max(0, 1 - f * 0.88);
    const reach = Math.round(10 + Math.min(1, f * 1.9) * 24);
    for (let s = -reach; s <= reach; s++) {
      g.fillStyle = pal.secondary;
      g.fillRect(x + s - 3, y + s - 3, 6, 6);
      g.fillRect(x + s - 3, y - s - 3, 6, 6);
      g.fillStyle = pal.primary;
      g.fillRect(x + s - 1, y + s - 1, 3, 3);
      g.fillRect(x + s - 1, y - s - 1, 3, 3);
      g.fillStyle = pal.core;
      g.fillRect(x + s, y + s, 1, 1);
      g.fillRect(x + s, y - s, 1, 1);
    }
    // 3. Central death sigil & expanding void shockwaves
    this.pixelCircle(x, y, Math.round(10 + f * 28), pal.primary, false, 2);
    this.pixelCircle(x, y, Math.round(6 + f * 16), pal.rim, false, 1);
    this.pixelEllipse(x, 146, Math.round(16 + f * 22), 5, pal.secondary, false, 2);
    // 4. Rising soul wisps (harvested soul particles ascending)
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 + now * 0.003;
      const dist = Math.round(8 + f * 26);
      const sx = Math.round(x + Math.cos(ang) * dist);
      const sy = Math.round(y + Math.sin(ang) * dist * 0.6 - f * 24);
      this.pixelDiamond(sx, sy, i % 2 ? 2 : 1, pal.primary, pal.core);
    }
    g.restore();
  }

  drawHitBurstVfx(x, y, color, fraction, elem = null, now = 0, scale = 1) {
    const g = this.ctx;
    const f = Math.max(0, Math.min(1, fraction));
    const resolvedElem = elem ?? (color === elementColor.ice ? 'ice' : color === elementColor.lightning ? 'lightning' : 'fire');
    const fam = vfxFamily(resolvedElem);
    const pal = ELEMENT_IMPACT[resolvedElem] ?? ELEMENT_IMPACT.fire;
    const stroke = Math.max(1, Math.min(4, Math.round(scale)));
    const dMult = Math.min(2.5, Math.max(1, scale));

    // A brief directional star and outward fragments make contact readable at game scale.
    if (!this.settings.reducedMotion && f < 0.8) {
      const reach = Math.round((5 + f * 22) * dMult);
      g.save();
      g.globalAlpha = 1 - f / 0.8;
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const inner = reach * 0.45;
        const outerX = Math.round(x + Math.cos(angle) * reach);
        const outerY = Math.round(y + Math.sin(angle) * reach * 0.7);
        const innerX = Math.round(x + Math.cos(angle) * inner);
        const innerY = Math.round(y + Math.sin(angle) * inner * 0.7);
        this.pixelDiamond(outerX, outerY, Math.max(1, Math.round((1.8 - f) * dMult)), i % 2 ? pal.rim : pal.primary, pal.core);
        if (f < 0.35) this.pixelDiamond(innerX, innerY, Math.max(1, Math.round(dMult)), pal.primary, pal.core);
      }
      g.restore();
    }

    if (fam === 'ice') {
      const r = Math.round((6 + f * 22) * scale);
      this.pixelCircle(x, y, r, pal.secondary, false, stroke);
      this.pixelCircle(x, y, Math.max(3, r - 2 * stroke), pal.primary, false, stroke);
      this.pixelCircle(x, y, Math.max(2, r - 5 * stroke), pal.core, false, Math.max(1, stroke - 1));
      if (f < 0.72) this.pixelDiamond(x, y, Math.round((11 - f * 9) * dMult), pal.primary, pal.core);
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const innerD = Math.round((2 + f * 4) * scale);
        const outerD = Math.round((12 + f * 20) * scale);
        const step = Math.max(2, Math.round(2 * scale));
        const dotS = Math.max(2, Math.round(2 * dMult));
        for (let s = innerD; s <= outerD; s += step) {
          g.fillStyle = s > (innerD + outerD) / 2 ? pal.primary : pal.core;
          g.fillRect(Math.round(x + Math.cos(ang) * s) - Math.floor(dotS / 2), Math.round(y + Math.sin(ang) * s) - Math.floor(dotS / 2), dotS, dotS);
        }
        this.pixelDiamond(Math.round(x + Math.cos(ang + 0.39) * (7 + f * 18) * scale), Math.round(y + Math.sin(ang + 0.39) * (7 + f * 18) * scale), Math.round((f < 0.55 ? 3 : 2) * dMult), pal.primary, pal.core);
      }
    } else if (fam === 'lightning') {
      const boltThick = Math.min(5, scale);
      if (f < 0.75) {
        this.pixelBolt(x + Math.round(Math.sin(f * 20) * 6 * scale), Math.max(0, 14 - (scale - 1) * 4), x, y, now * 0.06 + f * 10, pal.primary, pal.core, boltThick);
      }
      const r = Math.round((6 + f * 19) * scale);
      this.pixelCircle(x, y, r, pal.secondary, false, stroke);
      this.pixelCircle(x, y, Math.max(2, r - 2 * stroke), pal.primary, false, stroke);
      if (f < 0.65) this.pixelDiamond(x, y, Math.round((9 - f * 7) * dMult), pal.primary, pal.core);
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + 0.78;
        this.pixelBolt(x, y, Math.round(x + Math.cos(ang) * (12 + f * 18) * scale), Math.round(y + Math.sin(ang) * (12 + f * 18) * scale), i * 3.1 + f * 8, i % 2 ? pal.secondary : pal.primary, pal.core, Math.max(1, boltThick - 1));
      }
    } else if (fam === 'earth') {
      // Shattering stone splinters & quake ring
      this.pixelEllipse(x, 146, Math.round((10 + f * 22) * scale), Math.min(18, Math.round(5 * Math.min(3, scale))), pal.secondary, false, stroke);
      this.pixelEllipse(x, 146, Math.round((6 + f * 16) * scale), Math.min(12, Math.round(3 * Math.min(3, scale))), pal.primary, false, stroke);
      const sBox = Math.round(5 * dMult);
      const sMid = Math.round(3 * dMult);
      for (let i = 0; i < 6; i++) {
        const dx = Math.round((i - 2.5) * (6 + f * 6) * scale);
        const dy = Math.max(4, Math.round(y + 16 - Math.sin(f * Math.PI) * (18 + (i % 3) * 6) * Math.min(3, scale)));
        g.fillStyle = pal.secondary; g.fillRect(x + dx - Math.floor(sBox / 2), dy - Math.floor(sBox / 2), sBox, sBox);
        g.fillStyle = pal.primary; g.fillRect(x + dx - Math.floor(sMid / 2), dy - Math.floor(sMid / 2), sMid, sMid);
        g.fillStyle = pal.core; g.fillRect(x + dx - 1, dy - 1, Math.max(1, Math.floor(dMult)), Math.max(1, Math.floor(dMult)));
      }
    } else if (fam === 'water') {
      // Aqua hydro burst & rising splash arcs
      const r = Math.round((5 + f * 20) * scale);
      this.pixelEllipse(x, 146, r + Math.round(4 * scale), Math.min(16, Math.round(4 * Math.min(3, scale))), pal.primary, false, stroke);
      this.pixelCircle(x, y, r, pal.secondary, false, stroke);
      this.pixelCircle(x, y, Math.max(2, r - 4 * stroke), pal.core, false, Math.max(1, stroke - 1));
      for (let i = 0; i < 8; i++) {
        const ang = -Math.PI * 0.15 - (i * Math.PI) / 7;
        const dist = (5 + f * 22) * scale;
        const sx = Math.round(x + Math.cos(ang) * dist);
        const sy = Math.max(4, Math.round(y + 6 + Math.sin(ang) * dist + f * f * 14 * scale));
        this.pixelDiamond(sx, sy, Math.round(2 * dMult), pal.primary, pal.core);
      }
    } else if (fam === 'wind') {
      // Diagonal dual wind-scythe gale slashes
      const reach = Math.round((7 + f * 14) * scale);
      const thick = Math.max(2, Math.round(2 * dMult));
      for (let s = -reach; s <= reach; s++) {
        const wy1 = y + Math.round(s * 0.6);
        const wy2 = y - Math.round(s * 0.6);
        if (wy1 >= 0 && wy1 <= 146) {
          g.fillStyle = pal.secondary; g.fillRect(x + s - 1, wy1 - 1, thick + 1, thick);
        }
        if (wy2 >= 0 && wy2 <= 146) {
          g.fillStyle = pal.core; g.fillRect(x + s, wy2, thick, Math.max(1, thick - 1));
        }
      }
      this.pixelEllipse(x, y, Math.round((12 + f * 14) * scale), Math.min(36, Math.round((5 + f * 6) * scale)), pal.primary, false, stroke);
    } else {
      const r = Math.round((6 + f * 22) * scale);
      const flameH = Math.min(144, Math.round(Math.sin(f * Math.PI) * 32 * Math.min(3.5, scale)));
      if (flameH > 2) {
        const fy = Math.max(0, 146 - flameH);
        const drawH = 146 - fy;
        const fw1 = Math.round(10 * Math.min(3, scale));
        const fw2 = Math.round(6 * Math.min(3, scale));
        const fw3 = Math.round(3 * Math.min(3, scale));
        g.fillStyle = pal.secondary; g.fillRect(x - fw1, fy, fw1 * 2, drawH);
        g.fillStyle = pal.primary; g.fillRect(x - fw2, fy + 2, fw2 * 2, Math.max(2, drawH - 2));
        g.fillStyle = pal.core; g.fillRect(x - fw3, fy + 4, fw3 * 2, Math.max(2, drawH - 4));
      }
      this.pixelCircle(x, y, r + 2 * stroke, pal.secondary, false, stroke);
      this.pixelCircle(x, y, r, pal.primary, false, stroke);
      this.pixelCircle(x, y, Math.max(2, r - 3 * stroke), pal.rim, false, Math.max(1, stroke - 1));
      if (f < 0.68) {
        this.pixelCircle(x, y, Math.max(2, Math.round((10 - f * 10) * scale)), pal.core, true);
        this.pixelDiamond(x, y, Math.round((11 - f * 9) * dMult), pal.primary, pal.core);
      }
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 + f * 0.7;
        const d = Math.round((5 + f * 22) * scale);
        this.pixelDiamond(Math.round(x + Math.cos(ang) * d), Math.max(4, Math.round(y + Math.sin(ang) * d - f * 10 * scale)), Math.round((i % 2 === 0 && f < 0.65 ? 3 : 2) * dMult), i % 3 === 0 ? pal.secondary : pal.primary, pal.core);
      }
    }
  }

  drawProfiledEnemyAttack(profile, sourceX, sourceY, hitX, hitY, progress, impact, event, now, shielded) {
    const g = this.ctx;
    const { style, reach } = profile;
    const material = ELEMENT_IMPACT[style];
    const reducedMotion = Boolean(this.settings.reducedMotion);
    const native = ELEMENT_IMPACT[ENEMIES[event.sourceKind]?.affinity];
    const [dark, lit, core] = {
      arrow: ['#38594f', '#aee4a5', '#ecffcf'],
      thread: ['#4f3c73', '#a591ee', '#efe0ff'],
      arcane: ['#493669', '#be94ed', '#f3deff'],
      spore: ['#536544', '#b7d568', '#f2edb2'],
      ink: ['#242031', '#796398', '#c5acdf'],
    }[style] ?? [material?.secondary ?? native?.secondary ?? '#68432f', material?.primary ?? native?.primary ?? '#e6a96a', material?.core ?? native?.core ?? '#fff1cc'];
    const pixel = (color, x, y, w, h) => {
      g.fillStyle = color;
      g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    const release = .18;
    const travel = Math.max(0, Math.min(1, (progress - release) / (ENEMY_ATTACK_CONTACT - release)));
    const direction = hitX < sourceX ? -1 : 1;
    if (!reach && !reducedMotion && progress > .04 && progress < release + .11) {
      const focus = Math.sin(Math.PI * Math.min(1, (progress - .04) / (release + .07)));
      const radius = 3 + focus * (event.ultimate ? 11 : 6);
      g.save();
      g.globalAlpha = focus;
      this.pixelEllipse(sourceX, sourceY, Math.round(radius), Math.max(2, Math.round(radius * .52)), dark, false);
      if (style !== 'arrow') this.pixelDiamond(sourceX, sourceY, Math.round(radius * .44), lit, core);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * .4 + progress * 9;
        const x = sourceX + Math.cos(a) * (radius + 3);
        const y = sourceY + Math.sin(a) * radius;
        pixel(i % 2 ? core : lit, x, y, 2, 1);
      }
      g.restore();
    }
    if (!reach && material) {
      drawSummonCombatV2(g, {
        element: style, sourceX, sourceY, targetX: hitX, targetY: hitY,
        progress: impact ? progress : travel * ENEMY_ATTACK_CONTACT,
        impactProgress: ENEMY_ATTACK_CONTACT, grand: Boolean(event.ultimate),
        blocked: shielded, wardOffset: 0, reducedMotion,
      });
      return;
    }
    g.save();
    if (!impact && !reducedMotion && progress >= release) {
      const x = sourceX + (hitX - sourceX) * travel;
      const y = sourceY + (hitY - sourceY) * travel - Math.sin(Math.PI * travel) * (style === 'spore' ? 14 : 6);
      if (reach) {
        const motion = enemyAttackMotion(profile, sourceX + 8, hitX, progress, false);
        if (progress > .27 && progress < .54) {
          const trailX = sourceX + motion.x + reach + 8;
          g.globalAlpha = .6 * Math.sin(travel * Math.PI);
          for (let i = 0; i < 3; i++) pixel(i === 0 ? lit : dark, trailX + i * 5, 131 + motion.y + i * 5, 18 - i * 3, 1);
        }
      } else if (style === 'arrow') {
        for (let i = 0; i < 25; i++) {
          const shaftX = x - i * direction;
          const shaftY = y + (sourceY - hitY) * i / Math.max(40, Math.abs(hitX - sourceX));
          pixel(i < 6 ? core : lit, shaftX, shaftY, 1, i < 6 ? 2 + i / 2 : 1);
          if (i >= 18) pixel(dark, shaftX, shaftY - 2, 1, 5);
        }
        g.globalAlpha = .46;
        for (let i = 0; i < 5; i++) pixel(lit, x - direction * (23 + i * 5), y + (i % 3) - 1, 2, 1);
      } else if (style === 'thread') {
        for (const spread of [-5, 0, 5]) this.pixelBolt(sourceX, sourceY + spread, x, y + spread * .2, now * .025 + spread, dark, lit);
        this.pixelDiamond(x, y, 4, lit, core);
      } else if (style === 'spore') {
        for (let i = 0; i < 6; i++) {
          const offset = Math.sin(i * 2.4 + travel * 6) * (4 + travel * 4);
          this.pixelCircle(x + i * 4, y + offset, i < 2 ? 3 : 2, i % 2 ? lit : dark, true);
          pixel(core, x + i * 4, y + offset - 1, 1, 1);
        }
      } else if (style === 'ink') {
        for (let i = 4; i >= 0; i--) {
          const lx = x - direction * i * 5;
          this.pixelCircle(lx, y + Math.sin(i + travel * 6) * 4, 7 - i, dark, true);
          this.pixelCircle(lx, y + Math.sin(i + travel * 6) * 4 - 2, 4 - i * .5, lit, i < 2);
        }
        pixel(core, x - 2, y - 2, 2, 2);
      } else {
        this.pixelDiamond(x, y, 7, dark, lit);
        this.pixelDiamond(x - 1, y, 3, lit, core);
        for (let i = 1; i < 4; i++) {
          const orbit = travel * 11 + i * 2.09;
          this.pixelDiamond(x + i * 5, y + Math.sin(orbit) * 7, 2, dark, lit);
        }
      }
    }
    if (!impact) { g.restore(); return; }
    const q = reducedMotion ? .23 : Math.max(0, (progress - ENEMY_ATTACK_CONTACT) / (1 - ENEMY_ATTACK_CONTACT));
    const radius = Math.round(6 + q * 13);
    g.globalAlpha = 1 - q;
    if (shielded) {
      for (let dy = -radius; dy <= radius; dy++) {
        const bend = Math.round(radius - dy * dy / radius);
        pixel('#659da7', hitX + bend - 3, hitY + dy, 5, 1);
        pixel('#e9fcff', hitX + bend, hitY + dy, 1, 1);
      }
    } else if (style === 'claw' || style === 'blade' || style === 'dive') {
      const cuts = style === 'claw' ? 3 : 1;
      for (let cut = 0; cut < cuts; cut++) {
        for (let dy = -radius; dy <= radius; dy++) {
          const x = hitX + cut * 5 - (cuts - 1) * 2 + dy * .62 + dy * dy / (radius * 2);
          pixel(dark, x - 2, hitY + dy, style === 'blade' ? 7 : 4, 1);
          pixel(lit, x, hitY + dy, style === 'blade' ? 4 : 2, 1);
          if (Math.abs(dy) < radius * .6) pixel(core, x + 1, hitY + dy, 1, 1);
        }
      }
    } else if (style === 'ram' || style === 'slam') {
      this.pixelEllipse(hitX, 146, radius + 5, Math.max(2, radius >> 2), dark, false);
      this.pixelEllipse(hitX, hitY, radius, style === 'slam' ? radius >> 2 : radius >> 1, lit, false);
      pixel(core, hitX - 4, hitY, 9, 2);
    } else if (style === 'arrow') {
      for (let i = -2; i <= 2; i++) {
        const dx = (radius - Math.abs(i) * 2) * -direction;
        this.pixelBolt(hitX, hitY, hitX + dx, hitY + i * (2 + q * 4), i, lit, core);
      }
      this.pixelDiamond(hitX, hitY, Math.max(2, radius >> 2), lit, core);
    } else if (style === 'thread') {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + q;
        this.pixelBolt(hitX, hitY, hitX + Math.cos(a) * radius, hitY + Math.sin(a) * radius, i, dark, lit);
      }
    } else if (style === 'spore' || style === 'ink') {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + q * 2;
        const x = hitX + Math.cos(a) * radius;
        const y = hitY + Math.sin(a) * radius - q * 9;
        this.pixelCircle(x, y, Math.max(2, 4 - q * 2), i % 2 ? dark : lit, true);
        pixel(core, x - 1, y - 1, 1, 1);
      }
    } else {
      this.pixelDiamond(hitX, hitY, radius, dark, lit);
      this.pixelDiamond(hitX, hitY, Math.max(2, radius >> 1), lit, core);
    }
    for (let i = 0; i < 5; i++) {
      const y = hitY + (i - 2) * (3 + q * 5);
      pixel(i % 2 ? lit : core, hitX + (i % 3 - 1) * radius - 3, y, 2 + (i % 2), 1);
    }
    g.restore();
  }

  drawEnemyAttackVfx(enemyX, playerX, fraction, impact, event, now, anchor = null) {
    const g = this.ctx;
    const isUltimate = Boolean(event.ultimate);
    const isStormBoss = event.sourceKind === 'tempest_archon' || event.sourceKind === 'thunder_drake_emperor';
    const isWaterBoss = event.sourceKind === 'abyssal_cthulhu';
    const isNetherBoss = event.sourceKind === 'nether_dread_lord';
    const isEternityBoss = event.sourceKind === 'eternity_overlord' || event.sourceKind === 'eternity_reborn';

    const hitsSummon = event.target === 'summon';
    const playerShieldHit = (event.playerAbsorbed ?? (hitsSummon ? 0 : (event.absorbed ?? 0))) > 0;
    const enemy = this.state?.enemies?.find(foe => foe.id === event.source);
    const kind = event.sourceKind ?? enemy?.kind;
    const profile = ENEMY_ATTACK_ART[kind] ?? { style: 'arcane', reach: 0 };
    const reviewedId = getReviewedEnemyAttack(
      event, profile, ENEMIES[kind]?.affinity, playerShieldHit, this.bossVisuals?.v2,
    );
    if (reviewedId) {
      const metrics = this.getEnemyVisualMetrics(enemy, enemyX, 146, 0);
      const source = reviewedId === 21 || reviewedId === 22 ? metrics?.weapon
        : reviewedId === 23 ? metrics?.seal ?? metrics?.head : metrics?.chest;
      if (drawReviewedEnemyVfx(g, reviewedId, {
        source: [source?.x ?? enemyX - 8, source?.y ?? 108],
        target: [anchor?.edgeX ?? playerX + 10, anchor?.y ?? 122],
        progress: fraction, reducedMotion: this.settings.reducedMotion, contact: ENEMY_ATTACK_CONTACT,
      })) return;
    }
    if (isFloor100BossRoomV2(this.state, this.bossVisuals) && (event.sourceKind === 'eternity_overlord' || event.sourceKind === 'eternity_reborn')) {
      const srcIdx = this.state?.enemies?.findIndex(e => e.id === event.source) ?? -1;
      const srcMetrics = srcIdx >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[srcIdx], enemyX, 146, 0) : null;
      const chest = srcMetrics?.chest ?? { x: enemyX, y: 82 };
      const targetY = hitsSummon ? 124 : 120;
      if (event.sourceKind === 'eternity_reborn' && event.ultimate) {
        drawEternitySupernova(g, fraction, {
          sourceX: chest.x,
          sourceY: chest.y,
          targetX: playerX,
          targetY,
          groundY: 146,
          width: 320,
          height: 180,
          impactProgress: 0.62,
          reducedMotion: Boolean(this.settings.reducedMotion),
        });
        return;
      }
      const waveKind = classifyEternityWave(event, {
        room: this.state?.room,
        rift: Boolean(this.state?.rift),
        turn: this.presentedTurn ?? this.state?.turn ?? 1,
      });
      if (waveKind) {
        drawEternityWave(g, waveKind, fraction, {
          sourceX: chest.x,
          sourceY: chest.y,
          targetX: playerX,
          targetY,
          width: 320,
          height: 180,
          impactProgress: 0.62,
          reducedMotion: Boolean(this.settings.reducedMotion),
          manaDrain: event.manaDrain ?? 0,
        });
        return;
      }
    }
    const netherAttackKind = resolveBossArt(event.sourceKind, this.bossVisuals)
      ? netherEventKind(event, id => this.state?.enemies?.find(e => e.id === id)?.kind ?? null)
      : null;
    if (netherAttackKind === 'frost-shot' || netherAttackKind === 'scythe' || netherAttackKind === 'climax') {
      const srcIdx = this.state?.enemies?.findIndex(e => e.id === event.source) ?? -1;
      const srcMetrics = srcIdx >= 0 ? this.getEnemyVisualMetrics(this.state.enemies[srcIdx], enemyX, 146, 0) : null;
      const sourcePt = netherAttackKind === 'frost-shot'
        ? (srcMetrics?.seal ?? srcMetrics?.head ?? { x: enemyX, y: 112 })
        : (srcMetrics?.weapon ?? { x: enemyX - 24, y: 72 });
      const targetPt = { x: playerX, y: hitsSummon ? 124 : 120 };
      drawNetherCombat(g, {
        kind: netherAttackKind,
        source: sourcePt,
        target: targetPt,
        progress: fraction,
        impactProgress: 0.62,
        reducedMotion: Boolean(this.settings.reducedMotion),
      });
      return;
    }
    const legacyBossUltimate = isWaterBoss || isEternityBoss || isNetherBoss || isStormBoss
      || event.sourceKind === 'ember_overlord' || event.sourceKind === 'volcano_colossus';
    if (isUltimate && legacyBossUltimate) {
      if (isWaterBoss) {
        const destX = hitsSummon ? playerX + 4 : playerX + 10;
        const sourceX = Math.max(destX + 40, enemyX - 66);
        drawAbyssalTsunami(g, Math.max(0, Math.min(0.999, fraction)), {
          sourceX,
          targetX: destX,
          groundY: 146,
          impactProgress: 0.62,
          reducedMotion: Boolean(this.settings.reducedMotion),
          width: 320,
          height: 180,
        });
        return;
      }
      if (fraction < 0.62) {
        const t = fraction / 0.62;
        const destX = hitsSummon ? playerX + 4 : playerX + 10;
        const projX = Math.round(enemyX - 18 - (enemyX - 18 - destX) * t);
        if (isEternityBoss) {
          // Golden-magenta cosmic supernova lance hurtling across space-time
          for (let trail = 1; trail <= 7; trail++) {
            const tx = Math.round(projX + trail * 10);
            const r = Math.max(3, 13 - trail);
            this.pixelCircle(tx, 118 + Math.round(Math.sin(now / 40 + trail) * 5), r, trail % 2 ? C[22] : C[30], true);
          }
          this.pixelCircle(projX, 118, 14, C[22], true);
          this.pixelCircle(projX, 118, 10, C[30], true);
          this.pixelDiamond(projX - 2, 118, 7, C[31], C[9]);
          this.pixelBolt(enemyX - 16, 114, projX, 118, now * 0.08, C[31], C[23]);
        } else if (isNetherBoss) {
          // Sweeping crimson-violet underworld eclipse wave hurtling across arena
          for (let trail = 1; trail <= 6; trail++) {
            const tx = Math.round(projX + trail * 11);
            const r = Math.max(3, 12 - trail);
            this.pixelCircle(tx, 118 + Math.round(Math.sin(now / 45 + trail) * 4), r, trail % 2 ? C[20] : C[18], true);
          }
          this.pixelCircle(projX, 118, 13, C[20], true);
          this.pixelCircle(projX, 118, 9, C[18], true);
          this.pixelDiamond(projX - 2, 117, 5, C[23], C[31]);
        } else if (isStormBoss) {
          this.pixelBolt(enemyX - 16, 108, projX, 118, now * 0.08, C[31], C[9]);
          this.pixelBolt(enemyX - 16, 116, projX + 8, 124, now * 0.09 + 2, C[27], C[9]);
          this.pixelDiamond(projX, 118, 6, C[31], C[9]);
          // Sky thundercloud gather above wizard
          this.pixelEllipse(playerX + 4, 24, Math.round(12 + t * 22), 5, C[22], true);
          this.pixelBolt(playerX + 4, 24, playerX + 4 + Math.round(Math.sin(now / 35) * 6), Math.round(36 + t * 34), now * 0.06, C[31], C[9]);
        } else {
          // Giant blazing meteor-wave hurtling across battlefield
          for (let trail = 1; trail <= 6; trail++) {
            const tx = Math.round(projX + trail * 12);
            const r = Math.max(2, 10 - trail);
            this.pixelCircle(tx, 118 + Math.round(Math.sin(now / 50 + trail) * 3), r, trail % 2 ? C[19] : C[16], true);
          }
          this.pixelCircle(projX, 118, 12, C[19], true);
          this.pixelCircle(projX, 118, 8, C[16], true);
          this.pixelCircle(projX - 2, 117, 4, C[30], true);
        }
      } else {
        const imp = Math.min(1, (fraction - 0.62) / 0.38);
        const hitX = hitsSummon ? playerX : (playerShieldHit ? playerX + 16 : playerX + 4);
        if (isEternityBoss) {
          // Celestial Golden-Violet Supernova Pillar & Astral Starlight Burst
          const colH = Math.round(Math.sin(imp * Math.PI) * 84);
          if (colH > 3) {
            g.fillStyle = C[21]; g.fillRect(hitX - 22, 147 - colH, 44, colH);
            g.fillStyle = C[30]; g.fillRect(hitX - 15, 147 - colH + 3, 30, colH - 3);
            g.fillStyle = C[31]; g.fillRect(hitX - 8, 147 - colH + 6, 16, Math.max(2, colH - 6));
            g.fillStyle = C[9]; g.fillRect(hitX - 3, 147 - colH + 9, 6, Math.max(2, colH - 9));
          }
          this.drawElementalImpactFlash(hitX, 122, 'lightning', imp);
          this.pixelCircle(hitX, 122, Math.round(12 + imp * 38), C[30], false);
          this.pixelCircle(hitX, 122, Math.round(7 + imp * 26), C[23], false);
          for (let i = 0; i < 12; i++) {
            const ang = (i * Math.PI) / 6 + imp * 0.75;
            const d = Math.round(8 + imp * 38);
            const sx = Math.round(hitX + Math.cos(ang) * d);
            const sy = Math.round(122 + Math.sin(ang) * d - imp * 10);
            this.pixelDiamond(sx, sy, i % 2 === 0 ? 4 : 3, i % 2 === 0 ? C[31] : C[23], C[9]);
          }
        } else if (isNetherBoss) {
          // Crimson-violet hellfire pillar & soul-reaping eclipse burst
          const colH = Math.round(Math.sin(imp * Math.PI) * 74);
          if (colH > 3) {
            g.fillStyle = C[20]; g.fillRect(hitX - 20, 147 - colH, 40, colH);
            g.fillStyle = C[18]; g.fillRect(hitX - 13, 147 - colH + 3, 26, colH - 3);
            g.fillStyle = C[23]; g.fillRect(hitX - 7, 147 - colH + 6, 14, Math.max(2, colH - 6));
            g.fillStyle = C[31]; g.fillRect(hitX - 2, 147 - colH + 10, 4, Math.max(2, colH - 10));
          }
          this.drawDeathVfx(hitX, 122, imp, now);
          this.pixelCircle(hitX, 124, Math.round(10 + imp * 34), C[18], false);
          this.pixelCircle(hitX, 124, Math.round(6 + imp * 24), C[23], false);
          for (let i = 0; i < 12; i++) {
            const ang = (i * Math.PI) / 6 + imp * 0.65;
            const d = Math.round(8 + imp * 34);
            const sx = Math.round(hitX + Math.cos(ang) * d);
            const sy = Math.round(124 + Math.sin(ang) * d - imp * 10);
            this.pixelDiamond(sx, sy, i % 2 === 0 ? 4 : 3, i % 2 === 0 ? C[18] : C[22], C[31]);
          }
        } else if (isWaterBoss) {
          // Giant abyssal geyser & crashing tsunami foam burst
          const colH = Math.round(Math.sin(imp * Math.PI) * 70);
          if (colH > 3) {
            g.fillStyle = C[24]; g.fillRect(hitX - 20, 147 - colH, 40, colH);
            g.fillStyle = C[25]; g.fillRect(hitX - 14, 147 - colH + 3, 28, colH - 3);
            g.fillStyle = C[27]; g.fillRect(hitX - 8, 147 - colH + 6, 16, Math.max(2, colH - 6));
            g.fillStyle = C[9]; g.fillRect(hitX - 3, 147 - colH + 9, 6, Math.max(2, colH - 9));
          }
          this.drawElementalImpactFlash(hitX, 122, 'water', imp);
          this.pixelCircle(hitX, 124, Math.round(10 + imp * 34), C[25], false);
          this.pixelCircle(hitX, 124, Math.round(6 + imp * 24), C[27], false);
          for (let i = 0; i < 12; i++) {
            const ang = (i * Math.PI) / 6 + imp * 0.5;
            const d = Math.round(8 + imp * 32);
            const sx = Math.round(hitX + Math.cos(ang) * d);
            const sy = Math.round(124 + Math.sin(ang) * d - imp * 10);
            this.pixelCircle(sx, sy, i % 2 === 0 ? 3 : 2, i % 3 === 0 ? C[9] : C[27], true);
          }
        } else if (isStormBoss) {
          // Triple sky-to-ground thunderbolts crashing onto player
          this.pixelBolt(hitX, 0, hitX, 144, now * 0.09, C[31], C[9]);
          this.pixelBolt(hitX - 16, 0, hitX - 10, 146, now * 0.09 + 1.8, C[27], C[9]);
          this.pixelBolt(hitX + 16, 0, hitX + 10, 146, now * 0.09 + 3.4, C[22], C[9]);
          this.drawElementalImpactFlash(hitX, 122, 'lightning', imp);
          this.pixelCircle(hitX, 122, Math.round(10 + imp * 30), C[27], false);
          this.pixelCircle(hitX, 122, Math.round(6 + imp * 22), C[31], false);
          this.pixelDiamond(hitX, 120, Math.round(14 - imp * 8), C[31], C[9]);
          for (let i = 0; i < 10; i++) {
            const ang = (i * Math.PI) / 5 + imp * 0.4;
            const d = Math.round(8 + imp * 32);
            const sx = Math.round(hitX + Math.cos(ang) * d);
            const sy = Math.round(120 + Math.sin(ang) * d);
            this.pixelBolt(hitX, 120, sx, sy, i * 2.1 + now * 0.05, C[31], C[9]);
          }
        } else {
          // Volcanic magma eruption & ground fissure slam
          const colH = Math.round(Math.sin(imp * Math.PI) * 68);
          if (colH > 3) {
            g.fillStyle = C[19]; g.fillRect(hitX - 18, 147 - colH, 36, colH);
            g.fillStyle = C[16]; g.fillRect(hitX - 12, 147 - colH + 3, 24, colH - 3);
            g.fillStyle = C[30]; g.fillRect(hitX - 6, 147 - colH + 6, 12, Math.max(2, colH - 6));
            g.fillStyle = C[9]; g.fillRect(hitX - 2, 147 - colH + 10, 4, Math.max(2, colH - 10));
          }
          this.drawElementalImpactFlash(hitX, 122, 'blast', imp);
          this.pixelCircle(hitX, 124, Math.round(10 + imp * 32), C[19], false);
          this.pixelCircle(hitX, 124, Math.round(7 + imp * 24), C[16], false);
          this.pixelCircle(hitX, 124, Math.round(4 + imp * 14), C[30], false);
          for (let i = 0; i < 12; i++) {
            const ang = (i * Math.PI) / 6 + imp * 0.6;
            const d = Math.round(8 + imp * 34);
            const sx = Math.round(hitX + Math.cos(ang) * d);
            const sy = Math.round(124 + Math.sin(ang) * d - imp * 12);
            this.pixelDiamond(sx, sy, i % 2 === 0 ? 4 : 3, i % 3 === 0 ? C[19] : C[16], C[30]);
          }
        }
      }
      return;
    }

    const art = isUltimate && profile.reach ? { style: ENEMIES[kind]?.affinity ?? 'arcane', reach: 0 } : profile;
    const metrics = this.getEnemyVisualMetrics(enemy, enemyX, 146, 0);
    const height = getEnemyV2Profile(kind)?.height ?? 34;
    const hitX = anchor?.edgeX ?? playerX + (playerShieldHit ? 17 : 11);
    const hitY = anchor?.y ?? 122;
    this.drawProfiledEnemyAttack(art, metrics?.chest.x ?? enemyX - 8, metrics?.chest.y ?? Math.round(146 - height * .62),
      hitX, hitY, fraction, impact, event, now, playerShieldHit);
  }

  drawHealVfx(x, baselineY, fraction, now, event = null) {
    const g = this.ctx;
    const f = this.settings.reducedMotion ? 0.55 : fraction;
    const kind = event?.healKind ?? 'heal';
    const isBlood = Boolean(event && (kind === 'blood' || kind === 'fill' || event.resource === 'blood' || event.element === 'blood' || event.spellVfx === 'fill' || event.castGlyph?.recovery === 'blood'));
    const healPrimary = isBlood ? '#ed2954' : C[26];
    const healSecondary = isBlood ? '#c81143' : C[27];
    const healAccent = isBlood ? '#ff7690' : C[31];
    const healCore = isBlood ? '#fff0e4' : C[9];
    const isEnemy = Boolean(event && event.source !== 'player');
    const isGrand = Boolean(event?.grand || kind === 'grand' || kind === 'regen');
    const isLarge = Boolean(!isGrand && (event?.large || kind === 'large'));
    const isShieldHeal = kind === 'shield-heal';
    const isPair = kind === 'pair';

    if (isEnemy) {
      // Enemy ritual mend: dark violet/amber sigil + inward siphon motes
      this.pixelEllipse(x, baselineY, 15, 4, C[22], false);
      this.pixelEllipse(x, baselineY, 9, 2, C[30], false);
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + f * 1.4;
        const dist = Math.round((1 - f * 0.55) * 14 + 3);
        const mx = Math.round(x + Math.cos(ang) * dist);
        const my = Math.round(baselineY - 12 - f * 18 + Math.sin(ang) * 4);
        this.pixelDiamond(mx, my, i % 2 === 0 ? 2 : 1, i % 2 === 0 ? C[22] : C[30], C[23]);
      }
      return;
    }

    const scale = isGrand ? 5 : isLarge ? 2 : 1;
    const stroke = Math.min(4, scale);
    const hScale = Math.min(3.2, scale);
    const crossArm = Math.round(2 * Math.min(3, scale));
    const crossThick = Math.max(1, Math.round(Math.min(2.5, scale)));
    const drawCross = (cx, cy, color) => {
      if (cy < 2 || cy > baselineY) return;
      g.fillStyle = color;
      g.fillRect(cx - crossArm, cy - Math.floor(crossThick / 2), crossArm * 2 + 1, crossThick);
      g.fillRect(cx - Math.floor(crossThick / 2), cy - crossArm, crossThick, crossArm * 2 + 1);
    };

    if (isGrand) {
      // Sanctuary mandala + golden-jade colossal beam + twin rising helix spirals (5x scale)
      this.pixelEllipse(x, baselineY, Math.round(22 * scale), Math.min(20, Math.round(4 * scale)), healAccent, false, stroke);
      this.pixelEllipse(x, baselineY, Math.round(16 * scale), Math.min(15, Math.round(3 * scale)), healPrimary, false, stroke);
      this.pixelEllipse(x, baselineY, Math.round(10 * scale), Math.min(10, Math.round(2 * scale)), healCore, false, Math.max(1, stroke - 1));
      const beamH = Math.min(baselineY - 2, Math.round(Math.sin(Math.min(1, f) * Math.PI) * 44 * hScale));
      if (beamH > 3) {
        const by = Math.max(0, baselineY - beamH);
        const drawH = baselineY - by;
        g.save();
        g.globalAlpha = 0.16;
        g.fillStyle = healPrimary; g.fillRect(x - Math.round(10 * scale), by, Math.round(20 * scale), drawH);
        g.fillStyle = healAccent; g.fillRect(x - Math.round(5 * scale), Math.max(0, by - 4), Math.round(10 * scale), Math.min(baselineY - Math.max(0, by - 4), drawH + 4));
        g.restore();
      }
      for (let i = 0; i < 8; i++) {
        const phase = f * Math.PI * 2 + i * 0.78;
        const rise = ((f * 40 * hScale + i * 5 * hScale) % Math.max(24, baselineY - 12));
        const lx = Math.round(x + Math.sin(phase) * 11 * scale);
        const rx = Math.round(x - Math.sin(phase) * 11 * scale);
        const py = Math.round(baselineY - 5 - rise);
        drawCross(lx, py, i % 2 === 0 ? healAccent : healPrimary);
        this.pixelDiamond(rx, Math.max(4, py - 2), Math.round((i % 3 === 0 ? 2 : 1.5) * Math.min(2.5, scale)), healAccent, healCore);
      }
      if (!this.settings.reducedMotion) {
        this.pixelDiamond(x, Math.max(10, baselineY - Math.round(36 * hScale) - Math.round(Math.sin(now / 120) * 2 * scale)), Math.round(3 * Math.min(2.5, scale)), healAccent, healCore);
      }
      return;
    }

    if (isLarge) {
      // Double floor rings + emerald-gold light pillar + bold crosses (2x scale)
      this.pixelEllipse(x, baselineY, Math.round(18 * scale), Math.min(14, Math.round(4 * scale)), healPrimary, false, stroke);
      this.pixelEllipse(x, baselineY, Math.round(12 * scale), Math.min(10, Math.round(3 * scale)), healAccent, false, stroke);
      const pillarH = Math.min(baselineY - 2, Math.round(Math.sin(Math.min(1, f) * Math.PI) * 38 * scale));
      if (pillarH > 2) {
        const py = Math.max(0, baselineY - pillarH);
        const drawH = baselineY - py;
        g.save();
        g.globalAlpha = 0.2;
        g.fillStyle = healPrimary; g.fillRect(x - Math.round(8 * scale), py, Math.round(16 * scale), drawH);
        g.fillStyle = healAccent; g.fillRect(x - Math.round(3 * scale), py + 2, Math.round(6 * scale), Math.max(2, drawH - 2));
        g.restore();
      }
      for (let i = 0; i < 8; i++) {
        const cx = Math.round(x + (-14 + i * 4 + Math.sin(now / 85 + i) * 2) * scale);
        const cy = Math.round(baselineY - 6 - ((f * 36 * scale + i * 5 * scale) % (36 * scale)));
        drawCross(cx, cy, i % 3 === 0 ? healAccent : i % 2 ? healCore : healPrimary);
      }
      return;
    }

    if (isShieldHeal) {
      // Aqua-emerald ward mend + shield crest sparkles
      this.pixelEllipse(x, baselineY, Math.round(17 * scale), Math.min(12, Math.round(4 * scale)), healSecondary, false, stroke);
      this.pixelEllipse(x, baselineY, Math.round(11 * scale), Math.min(8, Math.round(2 * scale)), healPrimary, false, stroke);
      this.pixelCircle(x, baselineY - Math.round(18 * scale), Math.round((14 + Math.sin(f * Math.PI) * 4) * scale), healSecondary, false, stroke);
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + f * 0.9;
        const sx = Math.round(x + Math.cos(ang) * 14 * scale);
        const sy = Math.round(baselineY - 18 * scale + Math.sin(ang) * 12 * scale);
        this.pixelDiamond(sx, sy, i % 2 === 0 ? 2 : 1, healPrimary, healCore);
      }
      for (let i = 0; i < 4; i++) {
        const cx = Math.round(x + (-9 + i * 6) * scale);
        const cy = Math.round(baselineY - 6 - ((f * 28 + i * 7) % 28) * scale);
        drawCross(cx, cy, i % 2 ? healCore : healPrimary);
      }
      return;
    }

    if (isPair) {
      // Twin interlocking heal circles + mirrored rising cross columns
      this.pixelEllipse(x - 5, baselineY, 13, 3, healPrimary, false);
      this.pixelEllipse(x + 5, baselineY, 13, 3, healSecondary, false);
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const cx = Math.round(x + side * (6 + Math.sin(now / 90 + i) * 3));
        const cy = Math.round(baselineY - 6 - ((f * 34 + i * 6) % 34));
        drawCross(cx, cy, side < 0 ? healPrimary : healCore);
      }
      return;
    }

    this.pixelEllipse(x, baselineY, 16, 4, healPrimary, false);
    this.pixelEllipse(x, baselineY, 10, 2, healCore, false);
    for (let i = 0; i < 6; i++) {
      const cx = Math.round(x - 10 + i * 4 + Math.sin(now / 90 + i) * 3);
      const cy = Math.round(baselineY - 6 - ((f * 32 + i * 6) % 32));
      drawCross(cx, cy, i % 2 ? healCore : healPrimary);
    }
  }

  drawStatusBurstVfx(x, y, kind, fraction) {
    drawStatusVfx(this.ctx, x, y, kind, fraction, this.settings.reducedMotion);
  }

  drawDamagePopup(x, fraction, event, color, labelLift = 0, baseY = 96) {
    if (this.hpNumbersInHud && event.amount > 0) return;
    if (event.amount === 0 && !this.settings.reducedMotion && fraction < 0.3) {
      this.pixelDiamond(x - 6, baseY + 25, 3, C[7], C[9]);
    }
    this.drawFloatingPopup(x, baseY - labelLift - Math.round(fraction * 12), damageLabel(event), C[9], event.amount > 0 ? color : C[7]);
  }

  drawFloatingPopup(x, y, text, textColor, borderColor) {
    const g = this.ctx;
    g.save();
    g.font = 'bold 10px sans-serif';
    g.textAlign = 'center';
    const width = Math.ceil(g.measureText(text).width) + 10;
    const rx = Math.round(Math.max(2, Math.min(x - width / 2, this.canvas.width - width - 2)));
    const ry = Math.round(y - 10);
    g.fillStyle = C[0];
    g.fillRect(rx - 1, ry - 1, width + 2, 14);
    g.fillStyle = borderColor;
    g.fillRect(rx, ry, width, 12);
    g.fillStyle = C[1];
    g.fillRect(rx + 1, ry + 1, width - 2, 10);
    g.fillStyle = textColor;
    g.fillText(text, rx + width / 2, Math.round(y));
    g.restore();
  }

  barrier(x, top, width, color, hit, kind = 'shield', now = 0, appearProgress = 1, isOuterLayer = false, options = {}) {
    const g = this.ctx;
    const rx = Math.round((width / 2) * Math.min(1, 0.4 + appearProgress * 0.6));
    const bottom = 148;
    const height = Math.max(12, bottom - top);
    const cy = bottom - Math.round(height * 0.45);
    const ry = Math.round(height * 0.56);
    const resolvedKind = kind || options.shieldKind || 'shield';
    const fam = resolvedKind === 'ward' || resolvedKind === 'veil' || resolvedKind === 'brace' || resolvedKind === 'guard'
      ? resolvedKind
      : vfxFamily(resolvedKind);
    const isGrand = Boolean(options.grand);
    const isLarge = Boolean(!isGrand && options.large);
    const scale = isGrand ? 5 : isLarge ? 2 : 1;
    const stroke = Math.min(3, scale);
    const dMult = Math.min(2.5, scale);

    g.save();
    this.pixelEllipse(x, bottom - 1, rx + (isGrand ? 4 * scale : 2 * scale), Math.min(16, Math.round(4 * Math.min(3, scale))), hit ? C[9] : (isGrand ? C[31] : color), false, stroke);
    if (isGrand && !isOuterLayer) {
      this.pixelEllipse(x, bottom - 1, rx + scale, Math.min(10, Math.round(2 * Math.min(3, scale))), C[9], false, Math.max(1, stroke - 1));
    }

    for (let dy = -ry; dy <= Math.round(ry * 0.78); dy++) {
      const py = cy + dy;
      if (py < 0 || py > bottom) continue;
      const normY = dy / ry;
      let span;
      if (fam === 'brace') {
        // Broad flat-topped fortress bulwark silhouette
        const taper = dy < -ry * 0.55 ? Math.round(((-dy - ry * 0.55) / (ry * 0.45)) * 4 * scale) : 0;
        span = Math.max(4, rx - taper);
      } else if (fam === 'ice') {
        // Angular hexagonal crystalline frost wall
        const bevel = Math.abs(normY);
        span = bevel < 0.42 ? rx : Math.max(3, Math.round(rx * (1.28 - bevel * 0.88)));
      } else if (fam === 'earth') {
        // Faceted tiered monolith shield wall
        const tier = (Math.floor((dy + ry) / (7 * scale)) % 2) * scale;
        span = Math.max(3, Math.round(rx * Math.sqrt(Math.max(0, 1 - normY * normY))) - tier);
      } else {
        span = Math.round(rx * Math.sqrt(Math.max(0, 1 - normY * normY)));
      }
      if (span <= 0) continue;

      if (!isOuterLayer) {
        if (fam === 'veil') {
          // Staggered translucent curtain shimmer bands
          const shimmer = Math.sin(dy * 0.45 + now / 110) > 0;
          g.globalAlpha = hit ? 0.36 : (shimmer ? 0.24 : 0.08);
        } else if (fam === 'water') {
          const ripple = Math.sin(dy * 0.45 - now / 100) > 0.25;
          g.globalAlpha = hit ? 0.36 : (ripple ? 0.25 : 0.10);
        } else {
          g.globalAlpha = hit ? 0.36 : (dy % 4 === 0 ? 0.22 : 0.11);
        }
        g.fillStyle = hit ? C[9] : color;
        g.fillRect(Math.round(x - span), py, span * 2 + 1, 1);
      }

      g.globalAlpha = hit ? 1 : isOuterLayer ? 0.68 : 0.94;
      g.fillStyle = hit ? C[9] : color;
      const edgeW = (fam === 'brace' ? 3 : dy < -ry * 0.6 ? 3 : 2) * stroke;
      g.fillRect(Math.round(x - span), py, edgeW, 1);
      g.fillRect(Math.round(x + span - edgeW + 1), py, edgeW, 1);

      if (fam === 'brace' && (dy === -ry || dy === Math.round(-ry * 0.25))) {
        g.globalAlpha = 0.72;
        g.fillStyle = C[31];
        g.fillRect(Math.round(x - span + edgeW), py, Math.max(2, span * 2 - edgeW * 2), 1);
      } else if (!isOuterLayer && dy > -ry + 3 && dy < 0 && span > 5) {
        g.globalAlpha = fam === 'ice' ? 0.75 : 0.45;
        g.fillStyle = C[9];
        g.fillRect(Math.round(x - span + edgeW + 1), py, fam === 'ice' ? 2 * stroke : stroke, 1);
      }
    }

    g.globalAlpha = 1;
    const visTop = Math.max(6, top);
    // Silhouette accents per barrier type
    if (fam === 'brace') {
      // Corner fortress rivets
      this.pixelDiamond(x - rx + 3 * stroke, visTop + 5, Math.round(2 * dMult), C[31], C[9]);
      this.pixelDiamond(x + rx - 3 * stroke, visTop + 5, Math.round(2 * dMult), C[31], C[9]);
    } else if (fam === 'guard') {
      // Compact buckler center boss rivet
      this.pixelDiamond(x, Math.max(8, cy), Math.round(2 * dMult), color, C[9]);
    } else if (fam === 'ice') {
      // Sharp crystalline apex spire
      const spireH = Math.round(6 * Math.min(3, scale));
      const sy = Math.max(2, visTop - spireH);
      g.fillStyle = color; g.fillRect(x - 2 * stroke, sy, 4 * stroke, spireH);
      g.fillStyle = C[9]; g.fillRect(x - stroke, Math.max(0, sy - 2), 2 * stroke, spireH);
    } else if (fam === 'earth') {
      // Monolith stone slab blocks along rim
      for (let b = -1; b <= 1; b += 2) {
        const bw = 4 * stroke;
        const bh = Math.round(12 * Math.min(3, scale));
        const by = Math.max(4, cy - Math.floor(bh / 2));
        g.fillStyle = C[11]; g.fillRect(x + b * (rx - 2 * stroke) - Math.floor(bw / 2), by, bw, bh);
        g.fillStyle = color; g.fillRect(x + b * (rx - 2 * stroke) - Math.floor(bw / 4), by + 1, Math.max(2, Math.floor(bw / 2)), bh - 2);
      }
    } else if (fam === 'fire') {
      // Flickering ember flame crest along arch
      for (let i = -2; i <= 2; i++) {
        const fx = x + i * Math.max(4, Math.round(rx * 0.35));
        const fh = Math.round((3 + ((Math.floor(now / 100) + Math.abs(i)) % 4)) * Math.min(3, scale));
        const fy = Math.max(2, visTop - fh + Math.abs(i) * 2 * stroke);
        g.fillStyle = color; g.fillRect(fx - stroke, fy, 3 * stroke, fh);
        g.fillStyle = C[31]; g.fillRect(fx, fy + 1, stroke, Math.max(1, fh - 1));
      }
    } else if (fam === 'wind') {
      // Sweeping emerald gale ribbons
      for (let s = -1; s <= 1; s += 2) {
        const shift = this.settings.reducedMotion ? 0 : Math.floor((now / 80) % 10) * stroke;
        g.fillStyle = C[9];
        g.fillRect(x + s * (rx - stroke), Math.max(4, cy + 6 - shift), 2 * stroke, 5 * stroke);
        g.fillStyle = color;
        g.fillRect(x + s * (rx - 3 * stroke), Math.max(4, cy - 4 - shift), 2 * stroke, 6 * stroke);
      }
    }

    if ((isLarge || isGrand) && !isOuterLayer) {
      // Outer reinforced double halo rim & grand solar crown
      this.pixelEllipse(x, bottom - 1, rx + 5 * Math.min(3, scale), Math.min(18, 5 * Math.min(3, scale)), isGrand ? C[31] : color, false, stroke);
      if (isGrand) {
        this.pixelEllipse(x, Math.max(6, visTop - 4), Math.round(rx * 0.62), Math.min(12, 3 * stroke), C[31], false, stroke);
        this.pixelDiamond(x, Math.max(4, visTop - 7), Math.round(2 * dMult), C[31], C[9]);
      }
    }

    if (options.restored) {
      this.pixelDiamond(x - Math.round(rx * 0.6), bottom - 4, Math.round(2 * dMult), C[26], C[9]);
      this.pixelDiamond(x + Math.round(rx * 0.6), bottom - 4, Math.round(2 * dMult), C[26], C[9]);
    }

    if (!this.settings.reducedMotion) {
      if (fam === 'lightning' && !isOuterLayer) {
        // Static electric arcs flickering between nodes
        const a1 = now / 210;
        const a2 = a1 + Math.PI * 0.7;
        const n1x = Math.round(x + Math.cos(a1) * (rx - 1));
        const n1y = Math.max(2, Math.round(cy + Math.sin(a1) * (ry * 0.55)));
        const n2x = Math.round(x + Math.cos(a2) * (rx - 1));
        const n2y = Math.max(2, Math.round(cy + Math.sin(a2) * (ry * 0.55)));
        this.pixelBolt(n1x, Math.min(bottom, n1y), n2x, Math.min(bottom, n2y), now * 0.05, color, C[9], Math.min(4, scale));
      }
      const nodeCount = fam === 'veil' ? 6 : isGrand ? 6 : 4;
      for (let i = 0; i < nodeCount; i++) {
        const ang = (now / (fam === 'wind' ? 180 : 260)) + (i * Math.PI * 2) / nodeCount;
        const nx = Math.round(x + Math.cos(ang) * (rx - 1));
        const ny = Math.round(cy + Math.sin(ang) * (ry * 0.55));
        if (ny >= 2 && ny <= bottom) {
          this.pixelDiamond(nx, ny, Math.round(((fam === 'fire' || isGrand) && i % 2 === 0 ? 2 : 1) * dMult), isGrand && i % 2 === 0 ? C[31] : color, C[9]);
        }
      }
    }

    if (hit) {
      this.pixelCircle(x + (x < 100 ? 12 * scale : -12 * scale), Math.max(12, cy), Math.round(rx * 0.55), C[9], false, stroke);
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3;
        const sx = Math.round(x + Math.cos(ang) * (rx + 4 * scale));
        const sy = Math.max(4, Math.min(bottom, Math.round(cy + Math.sin(ang) * (ry * 0.6))));
        this.pixelDiamond(sx, sy, Math.round(2 * dMult), color, C[9]);
      }
    }
    g.restore();
  }

  barrierLabel(x, y, label, color) {
    this.drawFloatingPopup(x, y, label, C[9], color);
  }

  drawLightTrail(x, y, progress, pierce = 0) {
    const g = this.ctx;
    g.save();
    g.globalAlpha = pierce ? Math.max(0, (1 - progress) / 0.35) : 0.9;
    if (pierce) {
      for (let i = 0; i < pierce; i++) {
        this.pixelDiamond(x + 6 + i * 5, y - 6 - i * 3, 2, '#93e6cc', '#edfff3');
      }
    } else {
      g.fillStyle = '#edfff3';
      g.fillRect(Math.round(x - 12), Math.round(y - 3), 9, 1);
      g.fillStyle = '#93e6cc';
      g.fillRect(Math.round(x - 18), Math.round(y + 2), 12, 1);
      this.pixelDiamond(x - 5, y - 6, 2, '#93e6cc', '#edfff3');
    }
    g.restore();
  }

  drawAxeVfx(x, y, color, impact, progress, blocked) {
    const g = this.ctx;
    const stationary = this.settings.reducedMotion;
    const drop = stationary ? 0 : Math.round(Math.sin(Math.min(1, progress / 0.65) * Math.PI) * 14);
    x = Math.round(x);
    y = Math.round(y) - drop;
    if (impact && blocked) return;
    g.save();
    if (impact && !stationary) g.globalAlpha = Math.max(0, (1 - progress) / 0.35);
    g.fillStyle = C[13];
    for (let i = 0; i <= 11; i++) g.fillRect(x - 10 + i, y + 7 - i, 3, 2);
    g.fillStyle = color;
    g.fillRect(x - 3, y - 10, 9, 10);
    g.fillRect(x + 6, y - 8, 3, 6);
    g.fillStyle = C[9];
    g.fillRect(x + 7, y - 7, 2, 4);
    if (impact && !stationary) {
      this.pixelCircle(x, y, Math.round(5 + (progress - 0.65) * 38), color, false);
      this.pixelDiamond(x + 5, y + 2, 3, color, C[9]);
    }
    g.restore();
  }

  drawLegendarySigil(kind, progress) {
    const g = this.ctx;
    const still = this.settings.reducedMotion;
    const stopped = kind === 'timestop';
    const ready = kind === 'ascension-ready';
    const color = stopped ? '#b8deff' : ready ? '#fff3af' : '#e5b7ff';
    const x = stopped ? 165 : 51;
    const y = stopped ? 83 : 103;
    g.save();
    if (stopped && !still) {
      g.globalAlpha = 0.23 * Math.sin(progress * Math.PI);
      g.fillStyle = '#76b3fc';
      g.fillRect(0, 0, 320, 180);
    }
    g.globalAlpha = 1;
    const radius = stopped ? 19 : 18;
    this.pixelCircle(x, y, radius, color, false);
    if (stopped) {
      g.fillStyle = color;
      g.fillRect(x - 1, y - 12, 2, 13);
      g.fillRect(x, y - 1, 9, 2);
    } else {
      this.pixelDiamond(x, y, 7, color, C[9]);
    }
    const spread = still ? 2 : Math.round(progress * (ready ? 16 : 7));
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      this.pixelDiamond(Math.round(x + Math.cos(angle) * (radius + spread)), Math.round(y + Math.sin(angle) * (radius + spread)), 2, color, C[9]);
    }
    g.restore();
  }

  drawDelaySigil(x, y, progress, activated) {
    const g = this.ctx;
    const still = this.settings.reducedMotion;
    const color = activated ? '#ecffe8' : '#ddbcff';
    g.save();
    g.fillStyle = '#252139';
    g.fillRect(x - 7, y - 8, 14, 16);
    g.fillStyle = color;
    g.fillRect(x - 6, y - 7, 12, 2);
    g.fillRect(x - 6, y + 5, 12, 2);
    for (let i = 0; i < 5; i++) {
      g.fillRect(x - i - 1, y - i - 1, 1, 1);
      g.fillRect(x + i, y - i - 1, 1, 1);
      g.fillRect(x - i - 1, y + i, 1, 1);
      g.fillRect(x + i, y + i, 1, 1);
    }
    if (!activated) g.fillRect(x, y + (still ? 2 : Math.floor(progress * 4)), 1, 1);
    if (!still) {
      g.globalAlpha = Math.sin(progress * Math.PI);
      this.pixelCircle(x, y, 12 + Math.floor(progress * (activated ? 12 : 4)), color, false);
    }
    g.restore();
  }

  gearRiftWard(enemy) {
    return this.enemyArtV2 && this.state?.rift?.type === 'gear' ? gearRiftActorWard(enemy?.kind) : null;
  }

  enemyWardWidth(enemy) {
    const fittedWard = (this.enemyArtV2 && reviewedEnemyWard(enemy?.kind))
      || this.gearRiftWard(enemy) || (this.enemyArtV2 && getEnemyV2Ward(enemy?.kind));
    if (fittedWard) return fittedWard.width;
    if (enemy?.kind === 'elite') return 50;
    return LARGE_BOSS_KINDS.has(enemy?.kind) ? 58 : 42;
  }

  drawEnemyWard(x, top, width, layers, outlineOnly = false) {
    const g = this.ctx;
    const pal = ELEMENT_IMPACT.ward;
    drawBattleWard(g, x, top, width, 148, outlineOnly);
    for (let i = 0; i < layers; i++) {
      const px = x + (i - (layers - 1) / 2) * 7;
      this.pixelDiamond(px, 150, 2, pal.secondary, pal.rim);
    }
    g.fillStyle = pal.rim;
    g.fillRect(Math.round(x - width / 2) + 2, outlineOnly ? Math.round(top + (148 - top) * 0.55) : 118, 2, 5);
  }

  drawWardImpact(x, top, width, broke, progress) {
    const g = this.ctx;
    const pal = ELEMENT_IMPACT.ward;
    const radius = width / 2;
    const p = Math.max(0, Math.min(1, progress));
    const y = 120;
    const contact = x - radius + 3;
    g.save();
    if (p < 0.35) {
      g.globalAlpha = 1 - p / 0.35;
      this.pixelDiamond(contact, y, broke ? 8 : 5, pal.primary, pal.core);
      if (broke) {
        this.pixelBolt(contact, y, x + radius * 0.65, y - 9, 2, pal.secondary, pal.core);
        this.pixelBolt(x - 4, y - 4, x + 5, top + 7, 4, pal.secondary, pal.core);
        this.pixelBolt(x - 4, y - 4, x + 10, y + 14, 3, pal.secondary, pal.core);
      }
    }
    g.globalAlpha = (1 - p) ** 1.4;
    const travel = 1 - (1 - p) ** 2;
    this.pixelCircle(contact, y, Math.round(4 + travel * (broke ? 19 : 12)), pal.rim, false);
    const count = broke ? 12 : 4;
    for (let i = 0; i < count; i++) {
      const angle = broke ? i * Math.PI * 2 / count : Math.PI * (0.65 + i * 0.23);
      const spread = travel * (9 + (i * 7) % 14);
      const sx = (broke ? x : contact) + Math.cos(angle) * ((broke ? radius - 5 : 3) + spread);
      const sy = y + Math.sin(angle) * ((broke ? (148 - top) * 0.38 : 3) + spread) + p * p * 11;
      const size = broke && p < 0.65 ? 2 + i % 2 : 1;
      this.pixelDiamond(sx, sy, size, pal.primary, pal.core);
    }
    g.restore();
  }
  dispose() { cancelAnimationFrame(this.raf); }
}
