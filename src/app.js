import { spellRadiance } from './art/upgrade-vfx.js';
import { createEncounterArt, loadDefeats, recordDefeats } from './ui/encounters.js';
import { createSpellDesk, loadFavorites } from './ui/spell-desk.js';
import { withCastGlyph } from './player-cast-vfx.js';
import { withBlastImpactMaterials } from './blast-impact-vfx.js';
import { withApprovedSpellVfx } from './approved-spell-vfx.js';
import { shieldProtection } from './shields.js';
import { WORDS, CREATURE_WORDS, STANDALONE_WORDS, fireShieldLayers, parseSpell } from './words.js';
import {
  getHandLimit,
  MAX_CARD_UPGRADE,
  MAX_STASH_ITEMS,
  SHOP_ITEMS,
  RELIC_DRAFT_CATALOG,
  getEquippedRelics,
  equipRelic,
  unequipRelic,
  getCardUpgradeLevel,
  battleSpellCost,
  deckCapacity,
  ownsRewardWord,
  nextExpForLevel,
  levelUpRewards,
  getFloorInfo,
  FLOOR10_BOSS_ROOM,
  FLOOR20_BOSS_ROOM,
  FLOOR50_BOSS_ROOM,
  FLOOR100_BOSS_ROOM,
  eternityHealth,
  enemyClimaxBonus,
  hasCardReward,
  isBossRoom,
  isRoomRevisit,
  roomsPerFloor,
  discardOverflow,
  createRun,
  createEnemy,
  chooseReward,
  equipWords,
  updateSanctuaryLoadout,
  enterSanctuary,
  getSanctuaryCheckpoints,
  isSanctuaryFloorUnlocked,
  moveBeltToStash,
  moveStashToBelt,
  useInventoryItem,
  discardInventoryItem,
  revisitRoom,
  useBattleItem,
  startRiftRun,
  startGearRiftRun,
  claimGearRiftReward,
  getRiftDailyStatus,
  GEAR_RIFT_BOSS_BY_TIER,
  GEAR_SLOT_LABELS,
  GEAR_RARITY_LABELS,
  MAX_GEAR_REFINE,
  getGearById,
  getOwnedGearEntry,
  getGearDuplicateReward,
  ENEMIES,
} from './run.js';
import { simulateTurn, estimateWordCost, openingBlock } from './combat.js';
import { setupCloudSave } from './cloud-save.js';
import { loadRun, saveRun, loadSettings, storeSettings, tutorialSeen, completeTutorial } from './save.js';
import { Battlefield, fizzleLabel } from './render.js';
import { GameAudio } from './audio.js';
import { icon } from './icons.js';
import { setupPlayerAppearance } from './ui/player-appearance-ui.js';
import { relicEmblemPosition } from './ui/relic-ui.js';
import { itemSpriteStyle } from './ui/item-sprites.js';
import { getTowerSpellBonus, getTurnManaRegen } from './upper-tower.js';
import { canFormPhraseInHand, computePlayableCombos } from './combos.js';
import {
  $,
  restLocationLabel,
  cardMeta,
  escape,
  rarityClass,
  playingCardFace,
  queueFxClassRestart,
  focusAfterRender,
  preserveFocus,
} from './ui/dom.js';
import {
  castAchievements,
  victoryAchievement,
  loadTurnLogs,
  saveTurnLogs as storeTurnLogs,
  loadAccountDiscovered,
  saveAccountDiscovered as storeAccountDiscovered,
  loadAccountBestiary,
  saveAccountBestiary as storeAccountBestiary,
  loadAccountAchievements,
  saveAccountAchievements as storeAccountAchievements,
  ACHIEVEMENTS,
} from './ui/storage-discovery.js';
import { renderLog as renderCombatLog } from './ui/combat-log.js';
import {
  CAMERA_SHAKE_CLASSES,
  BATTLE_VIEW_SHAKE_CLASSES,
  resetPlayerHpFx,
  resetPlayerManaFx,
  pulsePlayerHud,
  renderShieldStatus,
  renderEternityMeter,
  createBattleFxController,
} from './ui/battle-fx.js';
import {
  renderTurnLabel,
  renderRoomTrack,
  updateInventoryNavBadge,
  syncRpgResourceBar as syncResourceBarView,
  syncManaPipsPreview,
  renderBattleStory,
  renderCastFxBanner,
  renderEnemies,
  renderSlots,
  renderQuickCombos,
  renderWordBank,
  renderForecast,
  renderTutorial,
} from './ui/battle-render.js';
import { renderRewards, renderLoadout, renderResult } from './ui/screens-ui.js';
import {
  renderSanctuary as renderSanctuaryView,
  bindSanctuaryEvents,
  openSanctuaryRiftPanel,
  getGearRiftSelectionOptions,
} from './ui/sanctuary-ui.js';
import { createModalsController } from './ui/modals-ui.js';
import { initDragDrop } from './ui/drag-drop.js';
import { bindCardFilters } from './ui/card-filters.js';

const settings = loadSettings();
let hasStoredSettings = false;
try { hasStoredSettings = localStorage.getItem('spell-foundry.settings.v1') !== null; } catch { /* Settings still work in memory. */ }
if (!hasStoredSettings) settings.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const audio = new GameAudio(settings);
const localDev = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const devOptions = new URLSearchParams(location.search);
const battlefield = new Battlefield($('battle-canvas'), settings, {
  v2: localDev && devOptions.get('fusionVisuals') === 'v2',
  creaturePaletteV2: true,
  auraV2: true,
  invokeV2: true,
  summonAttackV2: true,
  summonIdleV2: true,
  summonReactionV2: true,
  summonCombatV2: true,
  playerArtV2: true, // E8 approved; independent rollback switch.
  enemyArtV2: !(localDev && devOptions.get('enemyArt') === 'v1'), // E9 approved; independent rollback switch.
  bodyPaletteV2: true, // E1 approved; independent from Aura V2 preview.
  sizeV2: true,
  ...Object.fromEntries(CREATURE_WORDS.map(id => [`${id}V2`, true])),
}, {
  v2: devOptions.get('bossArt') !== 'v1', // Major Boss V2 enabled by default; ?bossArt=v1 emergency rollback works on any origin.
  sizeTier: localDev ? (devOptions.get('bossSize') || null) : null,
  rearFormation: localDev ? (devOptions.get('rearFormation') || null) : null,
});
const HUD_V3_ENABLED = true;
const hudPlaceholders = new Map();
function configureBattleHudV3(enabled) {
  const view = $('battle-view');
  view?.classList.toggle('hud-v3', enabled);
  if (enabled && view && !$('hud-arena')) {
    const arena = document.createElement('div'); arena.id = 'hud-arena'; arena.className = 'hud-arena';
    const left = document.createElement('aside'); left.className = 'hud-rail hud-left'; left.innerHTML = '<h2 class="hud-rail-heading">ผู้พิทักษ์ <small>แนวหน้า</small></h2><div id="summon-panel" aria-label="สถานะผู้พิทักษ์"></div>';
    const stage = document.createElement('div'); stage.className = 'hud-stage'; stage.innerHTML = '<div class="hud-stage-caption"><span>สนามต่อสู้</span><button id="mobile-inspect-open" type="button" class="hud-inspect-open">สถานะเป้าหมาย</button></div>';
    const right = document.createElement('aside'); right.className = 'hud-rail hud-right'; right.innerHTML = '<h2 class="hud-rail-heading">สถานะและเป้าหมาย</h2>';
    const [wrap, bossHud, enemyList] = [$('battlefield-wrap'), $('major-boss-hud'), $('enemy-list')];
    const elements = [wrap, bossHud, enemyList].filter(Boolean);
    for (const el of elements) {
      const marker = document.createComment(`hud-v3:${el.id}`);
      el.parentNode.insertBefore(marker, el); hudPlaceholders.set(el, marker);
    }
    wrap?.after(arena);
    if (wrap) stage.append(wrap);
    right.append(...[bossHud, enemyList].filter(Boolean));
    arena.append(left, stage, right);
  } else if (!enabled && $('hud-arena')) {
    for (const [el, marker] of hudPlaceholders) marker.parentNode?.insertBefore(el, marker);
    hudPlaceholders.forEach(marker => marker.remove()); hudPlaceholders.clear();
    $('hud-arena').remove(); $('summon-panel')?.remove();
  }
}
configureBattleHudV3(HUD_V3_ENABLED);
const homeArt = new Battlefield($('home-canvas'), settings, { enemyArtV2: !(localDev && devOptions.get('enemyArt') === 'v1') });
const sanctuaryMenu = $('sanctuary-menu');
const homeState = createRun('home-art', true);
homeState.rooms[0] = ['warden', 'swarm'];
homeState.enemies = ['warden', 'swarm'].map(createEnemy);
homeArt.set(homeState, null);

let loaded = loadRun();
let state = null;
bindCardFilters(() => state);
let screen = 'home';
let words = [];
let selectedSlot = null;
let targetId = null;
let secondTargetId = null;
let equipped = [];
let lastEnemies = [];
let collection = loaded.state?.collection ?? [];
const selectedDiscardIndices = new Set();
let busy = false;
let pending = null;
let animationTimer = null;
let castRafBatch1 = 0;
let lastEvents = [];
let turnLogs = [];
let toastTimer;
let dismissedRoom = -1;
const storyCollapsed = new Map();
let recentRelicDropId = null;
let newSeed = null;
let suppressNextClick = false;
let castFxState = null;
let castFxTimer = null;
let lastJustUnlockedKey = null;

const accountDiscovered = loadAccountDiscovered();
const accountBestiary = loadAccountBestiary();
const accountAchievements = loadAccountAchievements();

function recordBestiaryEncounter(kind) {
  if (!kind || accountBestiary.has(kind)) return;
  accountBestiary.add(kind);
  storeAccountBestiary(accountBestiary);
}

function unlockAchievement(id) {
  if (!id || accountAchievements.has(id)) return;
  accountAchievements.add(id);
  storeAccountAchievements(accountAchievements);
  const meta = ACHIEVEMENTS.find(a => a.id === id);
  if (meta) {
    audio.play('discover');
    toast(`🏆 ปลดล็อกความสำเร็จ: ${meta.name}`);
  }
}
const simCache = new Map();
let battleCacheGeneration = 0;
let comboCache = { sig: '', combos: null };
let workerReqId = 0;
let combatWorker = null;

try {
  if (typeof Worker !== 'undefined') {
    combatWorker = new Worker(new URL('./combat-worker.js', import.meta.url), { type: 'module' });
    combatWorker.addEventListener('message', event => {
      const data = event.data;
      if (!data || !data.ok || data.type !== 'batch-preview') return;
      if (data.reqSig !== getBattleSignature(state)) return;
      const t1 = data.targetId;
      const t2 = data.secondTargetId ?? t1;
      if (data.forecast && data.words?.length) {
        setSimCache(getSimCacheKey(data.reqSig, data.words, t1, t2, false), data.forecast);
      }
      if (data.commitSim && data.words?.length) {
        setSimCache(getSimCacheKey(data.reqSig, data.words, t1, t2, true), data.commitSim);
      }
      if (data.guardSim) {
        setSimCache(getSimCacheKey(data.reqSig, 'guard', t1, t2, true), data.guardSim);
      }
      if (Array.isArray(data.combos)) {
        comboCache = { sig: `${data.reqSig}|${(data.words ?? []).join(' ')}|${accountDiscovered.size}`, combos: data.combos };
      }
    });
  }
} catch { /* Fallback to main-thread memoized simulation if Worker is blocked */ }

function getBattleSignature(s = state) {
  if (!s?.player) return '';
  // A cached turn includes the complete next state, including progression and rewards.
  return `${battleCacheGeneration}|${JSON.stringify(s)}`;
}

function resetBattleCaches() {
  battleCacheGeneration++;
  simCache.clear();
  comboCache = { sig: '', combos: null };
}

function getSimCacheKey(sig, spellInput, t1, t2, allowFizzle) {
  const spellKey = spellInput === 'guard' ? 'guard' : Array.isArray(spellInput) ? spellInput.filter(Boolean).join(' ') : '';
  return `${sig}||${spellKey}||${t1 ?? ''}||${t2 ?? ''}||${allowFizzle ? 1 : 0}`;
}

function setSimCache(key, value) {
  if (simCache.size >= 48) {
    const oldest = simCache.keys().next().value;
    if (oldest !== undefined) simCache.delete(oldest);
  }
  simCache.set(key, value);
}

function getCachedSimulation(s, spellInput, t1, t2 = t1, options = {}) {
  const allowFizzle = Boolean(options?.allowFizzle);
  const sig = getBattleSignature(s);
  const key = getSimCacheKey(sig, spellInput, t1, t2, allowFizzle);
  if (simCache.has(key)) return simCache.get(key);
  const computed = simulateTurn(s, spellInput, t1, t2, options);
  setSimCache(key, computed);
  return computed;
}

function requestWorkerPreview(knownSpell = false) {
  if (!combatWorker || !state || state.phase !== 'battle' || busy) return;
  const reqSig = getBattleSignature(state);
  try {
    combatWorker.postMessage({
      id: ++workerReqId,
      type: 'batch-preview',
      reqSig,
      state,
      words: [...words],
      targetId,
      secondTargetId: secondTargetId ?? targetId,
      knownSpell,
      discoveredKeys: [...accountDiscovered],
    });
  } catch { /* Ignore structured clone errors */ }
}

function saveTurnLogs() {
  storeTurnLogs(state?.seed, turnLogs);
}

function saveAccountDiscovered() {
  storeAccountDiscovered(accountDiscovered);
}

function clearLostDiscovery() {
  collection = [];
  accountDiscovered.clear();
  saveAccountDiscovered();
}

function syncDiscoveredFromState() {
  if (!state?.stats?.discovered) return;
  let changed = false;
  for (const phrase of state.stats.discovered) {
    if (!accountDiscovered.has(phrase)) {
      accountDiscovered.add(phrase);
      changed = true;
    }
  }
  if (changed) saveAccountDiscovered();
}

function isFormulaDiscovered(key) {
  return Boolean(state?.stats?.discovered?.includes(key) || accountDiscovered.has(key));
}

function canChooseSecondTarget(parsed, knownSpell) {
  return knownSpell && parsed?.ok && parsed.spell.shots === 2 && parsed.spell.form !== 'meteor';
}

function isKnownValidSpell(wordIds = words) {
  if (!Array.isArray(wordIds) || !wordIds.length || !state) return false;
  const ids = wordIds.filter(Boolean);
  if (!ids.length) return false;
  const key = ids.join(' ');
  if (!STANDALONE_WORDS.includes(key) && !isFormulaDiscovered(key)) return false;
  const parsed = parseSpell(ids, state.player.words);
  if (!parsed.ok) return false;
  if (parsed.spell.form === 'detonate' && !fireShieldLayers(state.player.shield, parsed.spell.element).length) return false;
  return true;
}

function toast(message, relic = null) {
  const notice = $('toast');
  const layer = screen === 'sanctuary' ? document.querySelector('dialog:modal') ?? document.body : document.body;
  if (notice.parentElement !== layer) layer.append(notice);
  notice.textContent = message;
  notice.classList.toggle('has-relic-emblem', Boolean(relic));
  if (relic) {
    const emblem = document.createElement('span');
    emblem.className = 'relic-emblem';
    emblem.setAttribute('aria-hidden', 'true');
    emblem.style.setProperty('--relic-x', `${relicEmblemPosition(relic)}%`);
    notice.prepend(emblem);
  }
  notice.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3200);
}

function persist(snapshot = state) {
  const result = saveRun(snapshot);
  if (!result.ok) {
    $('storage-warning').textContent = result.error;
    $('storage-warning').hidden = false;
  } else {
    $('storage-warning').hidden = true;
    cloudSave.queue();
  }
}

function renderLog() {
  renderCombatLog({ state, turnLogs, lastEvents, lastEnemies });
}

function combatVisuals(events, parsed, reducedMotion, scene = state) {
  const level = parsed?.ok && !reducedMotion ? spellRadiance(scene, parsed.ids) : 0;
  const marked = withCastGlyph(events, parsed, reducedMotion, level);
  return withApprovedSpellVfx(withBlastImpactMaterials(marked, parsed, reducedMotion), parsed, reducedMotion);
}

const favorites = loadFavorites();
const defeats = loadDefeats();
const encounters = createEncounterArt(battlefield, settings);
const renderSpellDesk = createSpellDesk({
  getState: () => state,
  getScreen: () => screen,
  getWords: () => words,
  favorites, settings,
  createArena: canvas => new Battlefield(canvas, settings, battlefield.summonVisuals, battlefield.bossVisuals),
  combatVisuals,
  refresh() {
    const scroll = $('tools-tome').scrollTop;
    modals.renderGrimoire();
    $('tools-tome').scrollTop = scroll;
    if (screen === 'battle') renderBattle();
  },
});

const modals = createModalsController({
  favorites, defeats, renderSpellDesk,
  observeBestiary: encounters.observeBestiary,
  getState: () => state,
  getScreen: () => screen,
  getBusy: () => busy,
  accountDiscovered,
  getAccountBestiary: () => accountBestiary,
  getAccountAchievements: () => accountAchievements,
  syncDiscoveredFromState,
  renderLog,
});

function recordFormulaDiscovery(parsed, deferStorage = false) {
  if (!parsed?.ok || !state) return false;
  const key = parsed.ids.join(' ');
  const alreadyInRun = state.stats.discovered.includes(key);
  const alreadyKnown = isFormulaDiscovered(key);
  if (!alreadyInRun) {
    state.stats.discovered.push(key);
    if (!deferStorage) persist();
  }
  if (!accountDiscovered.has(key)) {
    accountDiscovered.add(key);
    if (!deferStorage) saveAccountDiscovered();
  }
  modals.updateGuideButtonBadge();
  if (!alreadyKnown) {
    lastJustUnlockedKey = key;
    return true;
  }
  return false;
}

function getPlayableCombos() {
  if (!state?.player || state.player.hand.length > getHandLimit(state.player)) return [];
  const cacheSig = `${getBattleSignature(state)}|${words.join(' ')}|${accountDiscovered.size}`;
  if (comboCache.sig === cacheSig && Array.isArray(comboCache.combos)) {
    return comboCache.combos;
  }
  const combined = computePlayableCombos(state, words, accountDiscovered);
  comboCache = { sig: cacheSig, combos: combined };
  return combined;
}

function syncRpgResourceBar() {
  syncResourceBarView({ state, screen, busy }, levelUpRewards, nextExpForLevel);
}

function setCastFx(fx) {
  clearTimeout(castFxTimer);
  castFxState = fx;
  renderCastFxBanner(busy, castFxState);
}

function changeScreen(next) {
  if (screen !== next) {
    $('battle-tools').close();
    if (next !== 'battle' || screen !== 'battle') {
      resetPlayerHpFx();
      resetPlayerManaFx();
    }
  }
  if (next !== 'sanctuary') {
    sanctuaryMenu.close();
    try { $('rift-reward-dialog')?.close(); } catch {}
    try { $('gear-rift-reward-dialog')?.close(); } catch {}
  }
  if (next !== 'battle') {
    $('combat-numbers').replaceChildren();
    try { $('discard-panel')?.close(); } catch {}
    $('discard-panel')?.removeAttribute('open');
  }
  screen = next;
  for (const name of ['home', 'battle', 'reward', 'loadout', 'sanctuary', 'result']) {
    const el = $(`${name}-view`);
    if (el) el.hidden = name !== next;
  }
  audio.active = next !== 'home';
  if (next === 'sanctuary' || next === 'home' || next === 'reward' || next === 'loadout' || next === 'result') {
    audio.setMusicTrack('sanctuary');
  } else if (next === 'battle') {
    const isBoss = isBossRoom(state) || state?.enemies?.some(e => e.isBoss);
    audio.setMusicTrack(isBoss ? 'boss' : 'battle');
  }
  $('settings-open').disabled = busy;
  document.body.dataset.screen = next;
  for (const id of ['guide-open', 'inventory-open']) $(id).disabled = busy;
}

function showHome() {
  if (busy) return;
  try { $('discard-panel')?.close(); } catch {}
  $('discard-panel')?.removeAttribute('open');
  loaded = loadRun();
  changeScreen('home');
  const saved = loaded.state;
  if (saved?.phase === 'lost') clearLostDiscovery();
  collection = [...new Set([...collection, ...(saved?.collection ?? [])])];
  $('collection-summary').textContent = collection.length ? `การ์ดที่สะสม ${collection.length} ใบ · ${collection.map(id => WORDS[id].label).join(' · ')}` : '';
  $('continue-run').hidden = !saved;
  $('continue-run').textContent = saved && ['won', 'lost'].includes(saved.phase) ? 'ดูผลรอบล่าสุด' : 'เล่นต่อ';
  if (saved) {
    const fInfo = getFloorInfo(saved.room, saved.rooms.length);
    const locLabel = saved.phase === 'sanctuary'
      ? restLocationLabel(saved.sanctuaryFloor ?? 5)
      : saved.rift
        ? `รอยแยกชั้น ${saved.rift.tier} ด่าน ${saved.rift.stage + 1}/3`
        : `ชั้น ${fInfo.floor} ห้อง ${fInfo.code}`;
    $('save-notice').textContent = loaded.error || `เซฟล่าสุด · ${locLabel} · Lv.${saved.player.level ?? 1} · 💰 ${saved.player.gold ?? 0} ทอง · HP ${saved.player.hp}/${saved.player.maxHp}${loaded.recovered ? ' · กู้จากสำเนาก่อนหน้า' : ''}`;
  } else {
    $('save-notice').textContent = loaded.error || '';
  }
  $('storage-warning').hidden = true;
  focusAfterRender(saved ? 'continue-run' : 'new-run');
}

const openAppearancePicker = setupPlayerAppearance(startRun);

function choosePlayer(seed = null, tutorial = null) {
  openAppearancePicker({ seed, tutorial, appearance: state?.player?.appearance ?? loaded.state?.player?.appearance });
}

function startRun({ seed, tutorial, appearance }) {
  const value = seed || Array.from(crypto.getRandomValues(new Uint32Array(1)), x => x.toString(16).toUpperCase().padStart(8, '0'))[0];
  resetBattleCaches();
  state = createRun(value, tutorial ?? !tutorialSeen(), collection);
  state.player.appearance = appearance;
  equipped = [...state.player.words];
  words = [];
  selectedSlot = null;
  lastEvents = [];
  turnLogs = [];
  dismissedRoom = -1;
  saveTurnLogs();
  targetId = state.enemies[0].id;
  secondTargetId = null;
  persist();
  renderLog();
  render();
  focusAfterRender('word-shot');
}

function requestNew(seed = null) {
  newSeed = seed;
  if ((state && !['won', 'lost'].includes(state.phase)) || (screen === 'home' && (loaded.state && !['won', 'lost'].includes(loaded.state.phase) || loaded.error))) {
    $('replace-dialog').showModal();
  } else {
    choosePlayer(seed);
  }
}

function restore() {
  loaded = loadRun();
  if (!loaded.state) { toast(loaded.error || 'ยังไม่มีเซฟ'); return; }
  resetBattleCaches();
  state = loaded.state;
  equipped = [...state.player.words];
  secondTargetId = null;
  words = [];
  selectedSlot = null;
  lastEvents = [];
  turnLogs = loadTurnLogs(state.seed);
  targetId = state.enemies.find(e => e.hp > 0)?.id ?? null;
  if (loaded.recovered) toast('กู้การทดลองจากสำเนาสถานะก่อนหน้าแล้ว');
  renderLog();
  render();
  if (state.phase === 'sanctuary' && state.pendingGearReward) {
    showGearRiftRewardDialog(state.pendingGearReward);
  }
}

function syncSanctuaryEquipped({ requireComplete = false, notifyInvalid = false } = {}) {
  if (state?.phase !== 'sanctuary') return true;
  const cap = deckCapacity(state);
  const currentWords = state.player?.words ?? [];
  const sameDeck = equipped.length === currentWords.length
    && equipped.every(id => currentWords.includes(id));
  if (sameDeck) return true;
  if (equipped.length !== cap) {
    if (requireComplete) {
      toast(`ชุดคำที่ปรับยังไม่ครบ (${equipped.length}/${cap} คำ) · กรุณาเลือกให้ครบก่อนออกเดินทาง`);
      return false;
    }
    return true;
  }
  try {
    state = updateSanctuaryLoadout(state, equipped);
    equipped = [...state.player.words];
    persist();
    return true;
  } catch (error) {
    if (notifyInvalid || requireComplete) toast(error.message);
    return !requireComplete;
  }
}

const sanctuaryCtx = {
  getState: () => state,
  setState: next => { state = next; },
  getEquipped: () => equipped,
  setEquipped: next => { equipped = next; },
  syncSanctuaryEquipped,
  syncRpgResourceBar,
  getRecentRelicDropId: () => recentRelicDropId,
  syncDiscoveredFromState,
  isFormulaDiscovered,
  accountDiscovered,
  audio,
  persist,
  toast,
  recordFormulaDiscovery,
  saveAccountDiscovered,
  openTools: name => modals.openTools(name),
  updateInventoryBadge: () => updateInventoryNavBadge(state),
};

function renderSanctuary() {
  renderSanctuaryView(sanctuaryCtx);
}

function render() {
  if (!state) { showHome(); return; }
  const previous = screen;
  encounters.enter(state);
  if (state.phase === 'battle') {
    changeScreen('battle');
    preserveFocus(renderBattle);
    if (previous !== 'battle') { scrollTo({ top: 0, behavior: 'instant' }); focusAfterRender('word-shot'); }
  } else if (state.phase === 'reward') {
    changeScreen('reward');
    renderRewards(state, previous !== 'reward');
    if (previous !== 'reward') encounters.chest(state.rewards.map(id => WORDS[id].rarity));
    if (previous !== 'reward') { scrollTo({ top: 0, behavior: 'instant' }); focusAfterRender(`reward-${state.rewards[0]}`); }
  } else if (state.phase === 'loadout') {
    changeScreen('loadout');
    renderLoadout(state, equipped);
    if (previous !== 'loadout') { scrollTo({ top: 0, behavior: 'instant' }); focusAfterRender('climb-button'); }
  } else if (state.phase === 'sanctuary') {
    changeScreen('sanctuary');
    renderSanctuary();
    if (previous !== 'sanctuary') { scrollTo({ top: 0, behavior: 'instant' }); focusAfterRender('sanctuary-next-room-btn'); }
  } else {
    changeScreen('result');
    renderResult(state, turnLogs, lastEnemies);
    if (previous !== 'result') { scrollTo({ top: 0, behavior: 'instant' }); focusAfterRender('result-new'); }
  }
}

function renderBattle() {
  const p = state.player;
  p.level ??= 1;
  p.exp ??= 0;
  p.gold ??= 0;
  p.items ??= [];
  syncDiscoveredFromState();
  modals.updateGuideButtonBadge();
  const floorInfo = getFloorInfo(state.room, state.rooms.length);
  const revisit = isRoomRevisit(state, state.room);
  const floorArtifact = !state.rift && floorInfo.isBoss ? RELIC_DRAFT_CATALOG.find(relic => relic.dropFloor === floorInfo.floor) : null;
  const isSpecialFloorBoss = Boolean(floorArtifact);
  const specialArtifactName = floorArtifact?.name ?? '';
  if (state.rift) {
    const stageNum = state.rift.stage + 1;
    if (state.rift.type === 'gear') {
      const instabTag = state.rift.instability ? ' · แปรปรวน' : '';
      $('tower-heading-title').textContent = `⚔ รอยแยกศาสตราชั้น ${state.rift.tier} · ด่าน ${stageNum}/3${instabTag}`;
      $('tower-heading-title').title = `รอยแยกศาสตราชั้น ${state.rift.tier} · ด่าน ${stageNum}/3 (${floorInfo.displayName})`;
      $('room-subtitle').textContent = stageNum < 3
        ? `ด่าน ${stageNum}/3 · ชนะเพื่อฟื้นพลังและเข้าสู่ด่าน ${stageNum + 1}/3`
        : `บอสศาสตราชั้น ${state.rift.tier}★ · ชนะเพื่อเปิดหีบเลือกอุปกรณ์ 1 จาก 3 ชิ้น`;
    } else {
      $('tower-heading-title').textContent = `🌀 รอยแยกชั้น ${state.rift.tier} · ด่าน ${stageNum}/3`;
      $('tower-heading-title').title = `รอยแยกมิติระดับชั้น ${state.rift.tier} · ด่าน ${stageNum}/3 (${floorInfo.displayName})`;
      $('room-subtitle').textContent = stageNum < 3
        ? `มินิบอส ${floorInfo.code} · ชนะเพื่อไปด่าน ${stageNum + 1}/3`
        : `บอสใหญ่ชั้น ${state.rift.tier}★ · ชนะเพื่อสุ่มรับการ์ด 1 ใบ (เพดานชั้น ${state.rift.tier})`;
    }
  } else {
    $('tower-heading-title').textContent = floorInfo.isBoss ? `บอสชั้น ${floorInfo.floor}` : `ห้อง ${floorInfo.code}`;
    $('tower-heading-title').title = floorInfo.roomRole;
    $('room-subtitle').textContent = revisit
      ? (state.replayReturn ? 'เล่นห้องเดิม · ทอง/EXP 20% · ชนะแล้วกลับจุดพัก' : 'เล่นห้องเดิม · ได้ทองและ EXP 20%')
      : isSpecialFloorBoss
        ? `ชนะเพื่อรับอาร์ติแฟกต์ “${specialArtifactName}”`
        : hasCardReward(state) ? 'ชนะเพื่อเลือกการ์ดคำ' : 'ชนะเพื่อรับทองและ EXP';
  }
  renderRoomTrack(state, busy);
  syncRpgResourceBar();
  for (const enemy of state.enemies) recordBestiaryEncounter(enemy.kind);
  if (state.player.words.length >= 7) unlockAchievement('deck_master');
  renderTurnLabel(state);
  renderEternityMeter(eternityHealth(state));
  const manaRegen = getTurnManaRegen(state.room);
  const towerSpellBonus = getTowerSpellBonus(state.room);
  const roomNotes = [`ฟื้นมานา ${manaRegen} หน่วยต่อเทิร์น`];
  if (towerSpellBonus > 0) roomNotes.push(`ความเสียหายเวท +${towerSpellBonus}% ยกเว้น “${WORDS.death.label}”`);
  $('stage-bounty-note').textContent = roomNotes.join(' · ');
  $('seed-label').textContent = `SEED ${state.seed}`;
  const parsed = parseSpell(words, p.words);
  const knownSpell = isKnownValidSpell(words);
  const pendingCost = busy || !words.length
    ? 0
    : parsed.ok
      ? battleSpellCost(state, parsed)
      : estimateWordCost(words, p.words);
  syncManaPipsPreview(state, pendingCost);
  if (!knownSpell || parsed.ids.join(' ') !== lastJustUnlockedKey) lastJustUnlockedKey = null;
  const selectable = state.enemies.filter(enemy => enemy.hp > 0);
  const aimingBlackhole = parsed.ok && parsed.spell.form === 'blackhole';
  const blackholeSelect = $('blackhole-target');
  $('blackhole-target-label').hidden = !aimingBlackhole;
  if (aimingBlackhole) {
    const selected = selectable.find(enemy => enemy.id === targetId);
    if (selected) targetId = `slot-${selected.slot}`;
    blackholeSelect.innerHTML = Array.from({ length: 5 }, (_, slot) => {
      const enemy = selectable.find(candidate => candidate.slot === slot);
      return `<option value="slot-${slot}">ช่อง ${slot + 1} · ${enemy ? ENEMY_LABEL(enemy) : 'ว่าง'}</option>`;
    }).join('');
    if (!targetId?.startsWith('slot-')) targetId = 'slot-2';
    blackholeSelect.value = targetId;
    blackholeSelect.disabled = busy;
  } else if (targetId?.startsWith('slot-')) {
    targetId = selectable.find(enemy => `slot-${enemy.slot}` === targetId)?.id ?? selectable[0]?.id ?? null;
  } else if (!selectable.some(enemy => enemy.id === targetId)) {
    targetId = selectable[0]?.id ?? null;
  }
  const hasSecondTarget = canChooseSecondTarget(parsed, knownSpell);
  if (!hasSecondTarget || !selectable.some(enemy => enemy.id === secondTargetId)) secondTargetId = null;
  $('second-target-label').hidden = !hasSecondTarget;
  const secondSelect = $('second-target');
  secondSelect.innerHTML = '<option value="">ใช้เป้าหมายแรก</option>' + selectable.map(enemy => `<option value="${enemy.id}">${ENEMY_LABEL(enemy)} · ช่อง ${enemy.slot + 1}</option>`).join('');
  secondSelect.value = secondTargetId ?? '';
  secondSelect.disabled = busy;
  renderShieldStatus(shieldProtection(p.shield), p.elementBuffs, state.turn);
  const forecast = busy || !knownSpell ? null : getCachedSimulation(state, words, targetId, secondTargetId ?? targetId);
  battlefield.set(state, targetId);
  renderEnemies({ state, battlefield, targetId, busy }, forecast);
  renderCastFxBanner(busy, castFxState);
  renderSlots({ state, words, selectedSlot, busy, castFxState }, parsed, knownSpell);
  renderQuickCombos({ state, words, busy, favorites, accountDiscovered, getPlayableCombos, lastJustUnlockedKey }, parsed, knownSpell);
  renderWordBank({ state, words, busy, settings });
  const handLimit = getHandLimit(p);
  if (p.hand.length <= handLimit) {
    selectedDiscardIndices.clear();
  } else {
    for (const idx of [...selectedDiscardIndices]) {
      if (idx < 0 || idx >= p.hand.length) selectedDiscardIndices.delete(idx);
    }
    updateDiscardUI();
  }
  renderForecast({ state, words, busy }, parsed, forecast, knownSpell);
  $('expression').textContent = words.length ? (knownSpell ? 'สูตรที่ค้นพบ' : 'สูตรทดลอง') : 'วางการ์ดคำบนแท่นร่าย';
  $('cast-label').textContent = words.length && !knownSpell ? 'ทดลองร่าย' : 'ร่ายคาถา';
  $('move-left').disabled = busy || selectedSlot === null || selectedSlot <= 0 || selectedSlot >= words.length;
  $('move-right').disabled = busy || selectedSlot === null || selectedSlot >= words.length - 1;
  $('remove-word').disabled = busy || selectedSlot === null || selectedSlot >= words.length;
  $('clear-spell').disabled = busy || !words.length;
  $('guard-button').disabled = busy || p.hand.length > handLimit;
  $('guard-button').title = `ใช้ 0 มานา กันความเสียหาย ${openingBlock(p, state.turn, true)}`;
  for (const id of ['map-open', 'log-open', 'guide-open', 'inventory-open', 'combos-open']) $(id).disabled = busy;
  $('settings-open').disabled = busy;
  $('animation-controls').hidden = !busy;
  renderBattleStory(state, storyCollapsed);
  renderTutorial({ state, settings, dismissedRoom, words });
  renderLog();
  requestWorkerPreview(knownSpell);
}

function ENEMY_LABEL(enemy) {
  return ENEMIES[enemy.kind]?.name ?? enemy.kind;
}

function renderBattleCastStart(parsed, knownSpell) {
  cancelAnimationFrame(castRafBatch1);
  renderCastFxBanner(busy, castFxState);
  renderForecast({ state, words, busy }, parsed, null, knownSpell);
  $('move-left').disabled = true;
  $('move-right').disabled = true;
  $('remove-word').disabled = true;
  $('clear-spell').disabled = true;
  $('guard-button').disabled = true;
  for (const id of ['map-open','log-open','guide-open','inventory-open','combos-open','settings-open']) $(id).disabled = true;
  $('second-target').disabled = true;
  $('blackhole-target').disabled = true;
  $('animation-status-text').textContent = 'กำลังร่ายคาถา…';
  $('skip-animation').textContent = 'ข้ามภาพ';
  $('animation-controls').classList.remove('room-cleared');
  $('animation-controls').hidden = false;
  battlefield.set(state, targetId);

  castRafBatch1 = requestAnimationFrame(() => {
    castRafBatch1 = 0;
    if (!busy) return;
    const fxClass = castFxState?.type && !castFxState.isGuard ? `slot-fx-${castFxState.type}` : '';
    document.querySelectorAll('#spell-slots .spell-slot.filled').forEach(slotEl => {
      slotEl.classList.remove('slot-fx-discover', 'slot-fx-success', 'slot-fx-fizzle');
      if (fxClass) slotEl.classList.add(fxClass);
    });
    document.querySelectorAll('#spell-slots button, #word-bank button, #known-shortcuts button, #quick-combos button, #enemy-list .enemy-card, #major-boss-hud button, #room-track button, #item-belt-bar button').forEach(btn => {
      btn.disabled = true;
    });
  });
}

function describeWord() {
  const el = $('word-description');
  if (el) {
    el.textContent = '';
    el.hidden = true;
  }
}

function addWord(id, index = selectedSlot) {
  if (busy) return;
  const handLimit = getHandLimit(state.player);
  if (state.player.hand.length > handLimit) {
    const excess = state.player.hand.length - handLimit;
    toast(`⚠️ ไพ่ในมือเกิน ${excess} ใบ (${state.player.hand.length}/${handLimit}) · ต้องเลือกทิ้งก่อนเล่นต่อ`);
    try {
      $('battle-tools').close();
      if (!$('discard-panel').open) $('discard-panel').showModal();
    } catch {
      $('discard-panel').setAttribute('open', '');
    }
    updateDiscardUI();
    $('discard-cards')?.querySelector('button')?.focus({ preventScroll: true });
    return;
  }
  const at = index === null ? words.length : Math.min(index, words.length);
  const replacing = words.length >= 4 && at < words.length && words[at] === id;
  if (!replacing && words.filter(word => word === id).length >= state.player.hand.filter(card => card === id).length) {
    toast(`การ์ด “${WORDS[id].label}” ในมือไม่พอ (ถอดจากช่องก่อนหากต้องการย้าย)`);
    return;
  }
  if (words.length >= 4) {
    if (index === null || index >= 4) { toast('ครบสี่ช่องแล้ว ลากทับช่องที่ต้องการเปลี่ยน หรือลากการ์ดเดิมออกก่อน'); return; }
    words[at] = id;
  } else {
    words.splice(at, 0, id);
  }
  selectedSlot = at + 1 < 4 ? at + 1 : null;
  audio.play('place');
  describeWord(id);
  preserveFocus(renderBattle);
}

function removeSlotAt(index) {
  if (busy || index < 0 || index >= words.length) return;
  words.splice(index, 1);
  selectedSlot = words.length ? Math.min(index, words.length - 1) : null;
  audio.play('remove');
  preserveFocus(renderBattle);
}

function editWord(action) {
  if (busy) return;
  if (action === 'clear') {
    words = [];
    selectedSlot = null;
  } else if (selectedSlot !== null && selectedSlot < words.length) {
    if (action === 'remove') {
      words.splice(selectedSlot, 1);
      selectedSlot = words.length ? Math.min(selectedSlot, words.length) : null;
    } else {
      const next = selectedSlot + (action === 'left' ? -1 : 1);
      if (next < 0 || next >= words.length) return;
      [words[next], words[selectedSlot]] = [words[selectedSlot], words[next]];
      selectedSlot = next;
    }
  }
  audio.play('remove');
  preserveFocus(renderBattle);
}

const battleFx = createBattleFxController({
  getState: () => state,
  getTargetId: () => targetId,
  getSettings: () => settings,
  getAudio: () => audio,
  getBattlefield: () => battlefield,
});

function commit(guard = false) {
  if (busy || !state || state.phase !== 'battle') return;
  const parsed = guard ? null : parseSpell(words, state.player.words);
  const secondTarget = !guard && canChooseSecondTarget(parsed, isKnownValidSpell(words)) ? secondTargetId : null;
  const result = getCachedSimulation(state, guard ? 'guard' : words, targetId, secondTarget ?? targetId, { allowFizzle: true });
  if (!result.ok) { toast(result.error); return; }
  const phraseLabel = guard ? 'ป้องกันพื้นฐาน' : words.map(id => WORDS[id]?.label ?? id).join(' ');
  let newlyDiscovered = false;
  if (!guard) {
    if (result.summary.fizzled) {
      lastJustUnlockedKey = null;
      setCastFx({
        type: 'fizzle',
        badge: 'ร่ายไม่สำเร็จ',
        title: fizzleLabel(result.summary.cost),
        detail: phraseLabel,
      });
    } else if (parsed?.ok) {
      const impactDetail = result.summary.damage > 0
        ? `สร้างความเสียหายรวม ${result.summary.damage} หน่วย`
        : result.events.some(event => event.type === 'damage' && event.amount === 0)
          ? 'เกราะกันความเสียหายทั้งหมด'
          : result.summary.wards > 0 ? `ติดม่าน · ลดม่าน ${result.summary.wards} ชั้น`
            : parsed.spell.form === 'blackhole' ? 'หลุมดำจะยุบในเทิร์นถัดไป'
              : parsed.spell.type === 'attack' ? 'สร้างความเสียหาย 0 หน่วย' : 'เวทป้องกัน/สนับสนุนทำงานสำเร็จ';
      newlyDiscovered = recordFormulaDiscovery(parsed, true);
      if (newlyDiscovered) {
        audio.play('discover');
        setCastFx({
          type: 'discover',
          badge: '★ ค้นพบสูตรใหม่!',
          title: `${parsed.expression} (${result.summary.cost} มานา)`,
          detail: `${impactDetail} · บันทึกสูตรเข้าตำราคาถาแล้ว`,
        });
      } else {
        audio.play('cast');
        setCastFx({
          type: 'success',
          badge: '✦ ร่ายคาถาสำเร็จ',
          title: `${parsed.expression} (${result.summary.cost} มานา)`,
          detail: impactDetail,
        });
      }
    }
  } else {
    const guardAmount = result.events.find(event => event.type === 'shield' && event.shieldKind === 'guard')?.amount ?? 3;
    setCastFx({
      type: 'success',
      isGuard: true,
      badge: '🛡 ตั้งรับพื้นฐาน',
      title: `ตั้งการ์ดป้องกัน (+${guardAmount} เกราะชั่วคราว)`,
      detail: `ลดความเสียหายที่ได้รับในเทิร์นนี้ลง ${guardAmount} หน่วย`,
    });
  }
  const shieldCreated = result.events
    .filter(e => e.type === 'shield')
    .reduce((sum, e) => sum + (e.amount ?? 0), 0);
  const fInfo = getFloorInfo(state.room, state.rooms.length);
  const turnEntry = {
    room: state.room + 1,
    roomCode: fInfo.code,
    totalRooms: state.rooms.length,
    isBoss: isBossRoom(state),
    turn: state.turn,
    climaxBonus: enemyClimaxBonus(state.turn, state.room),
    actionType: guard ? 'guard' : result.summary.fizzled ? 'fizzle' : 'cast',
    expression: guard ? 'ตั้งรับ' : parsed?.ok && !result.summary.fizzled ? parsed.expression : phraseLabel,
    cost: result.summary.cost ?? 0,
    manaBefore: state.player.mana,
    manaAfter: result.summary.manaAfterCast ?? state.player.mana,
    hpBefore: state.player.hp,
    hpAfter: result.summary.hp ?? result.state.player.hp,
    damage: result.summary.damage ?? 0,
    shieldCreated,
    blocked: result.summary.blocked ?? 0,
    incoming: result.summary.incoming ?? 0,
    healed: (result.summary.healed ?? 0) + (result.summary.roomRecovery ?? 0),
    roomRecovery: result.summary.roomRecovery ?? 0,
    wards: result.summary.wards ?? 0,
    expGain: result.summary.expGain ?? 0,
    goldGain: result.summary.goldGain ?? 0,
    levelUps: result.summary.levelUps ?? [],
    revisit: Boolean(result.summary.revisit),
    roomCleared: state.room !== result.state.room && !result.summary?.fellToFloor && !result.summary?.fellToFloor4 || ['reward', 'won'].includes(result.state.phase) || (result.state.phase === 'sanctuary' && !result.summary?.fellToFloor && !result.summary?.fellToFloor4),
    playerDefeated: result.state.phase === 'lost' || Boolean(result.summary?.fellToFloor || result.summary?.fellToFloor4),
    fellToFloor: result.summary?.fellToFloor ?? (result.summary?.fellToFloor4 ? 4 : null),
    enemies: state.enemies.map(e => ({ id: e.id, kind: e.kind, slot: e.slot })),
    events: result.events,
  };
  recordDefeats(defeats, state.enemies, result.events);
  turnLogs.unshift(turnEntry);
  if (turnLogs.length > 30) turnLogs.length = 30;
  playTurn(result, parsed, !guard && isKnownValidSpell(words), newlyDiscovered);
}

function showRiftRewardDialog(info) {
  if (!info || !state) return;
  const dialog = $('rift-reward-dialog');
  if (!dialog) return;
  const word = WORDS[info.wordId];
  const meta = cardMeta(info.wordId);
  const status = getRiftDailyStatus(state);
  $('rift-reward-title').textContent = `รางวัลรอยแยกการ์ดคำ · ชั้น ${info.tier}`;
  $('rift-reward-subtitle').textContent = 'พิชิตครบ 3 ด่านและรับการ์ดคำแล้ว';
  $('rift-reward-card-wrap').innerHTML = `<div class="playing-card word-${info.wordId} ${rarityClass(word)} ${meta.roleClass}">${playingCardFace(state, info.wordId, { bodyExtra: `<p class="reward-desc">${word.description}</p>` })}</div>`;
  $('rift-reward-outcome').dataset.outcome = info.outcome;
  $('rift-reward-outcome').textContent = info.outcome === 'new'
    ? `เพิ่ม “${word.label}” เข้าคลังแล้ว`
    : info.outcome === 'upgrade'
      ? `การ์ดซ้ำ “${word.label}” ตีบวกจาก +${info.prevLevel} เป็น +${info.newLevel}`
      : `“${word.label}” เต็ม +${MAX_CARD_UPGRADE} แล้ว ได้รับ +${info.goldBonus} ทอง`;
  $('rift-reward-quota-left').textContent = `โควต้ารอยแยกคงเหลือวันนี้: ${status.remaining} / ${status.cap} รอบ`;
  const againBtn = $('rift-reward-again');
  againBtn.disabled = status.remaining <= 0;
  againBtn.textContent = status.remaining > 0 ? `ลงรอยแยกต่อ (${status.remaining}/${status.cap})` : 'โควต้าวันนี้หมดแล้ว';
  try {
    if (!dialog.open) dialog.showModal();
  } catch {
    dialog.setAttribute('open', '');
  }
  encounters.chest([word.rarity]);
}

function showGearRiftRewardDialog(info = state?.pendingGearReward) {
  if (!info || !state) return;
  const dialog = $('gear-rift-reward-dialog');
  const wrap = $('gear-rift-reward-choices');
  if (!dialog || !wrap) return;

  const mods = [
    info.compassSlot ? `เข็มทิศล็อก${GEAR_SLOT_LABELS[info.compassSlot]}` : 'สุ่มครบ 3 ประเภท',
    info.instability ? 'ลูกแก้วแปรปรวน +20%' : '',
  ].filter(Boolean).join(' · ');
  $('gear-rift-reward-title').textContent = `หีบศาสตรา · ชั้น ${info.tier}`;
  $('gear-rift-reward-subtitle').textContent = `เลือกอุปกรณ์ 1 จาก 3 ชิ้น · ${mods}`;

  const p = state.player;
  const equippedMap = p.equippedGear ?? {};
  wrap.innerHTML = (info.choices ?? []).map(gearId => {
    const gear = getGearById(gearId);
    if (!gear) return '';
    const owned = getOwnedGearEntry(p, gear.id);
    const slotEmpty = !equippedMap[gear.slot];
    let outcomeLabel = '';
    if (!owned) {
      outcomeLabel = slotEmpty ? 'ชิ้นใหม่ · สวมใส่ทันที' : 'ชิ้นใหม่ · เก็บเข้าคลัง';
    } else if (owned.refine < MAX_GEAR_REFINE) {
      outcomeLabel = `ตีบวกฟรีจาก +${owned.refine} เป็น +${owned.refine + 1}`;
    } else {
      const dup = getGearDuplicateReward(gear);
      const matName = SHOP_ITEMS[dup.materialId]?.name ?? dup.materialId;
      const convertsMaterial = (p.stash ?? []).length >= MAX_STASH_ITEMS;
      outcomeLabel = convertsMaterial
        ? `เต็ม +${MAX_GEAR_REFINE} · รับ ${dup.gold} ทองและทองชดเชยหิน`
        : `เต็ม +${MAX_GEAR_REFINE} · รับ ${dup.gold} ทองและ${matName}`;
    }
    return `<button type="button" class="gear-rift-choice gear-rarity-${gear.rarity}" data-claim-gear-reward="${gear.id}">
      <span class="gear-rift-choice-head">
        <span class="gear-rift-choice-icon item-sprite" aria-hidden="true" style="${itemSpriteStyle(gear)}"></span>
        <span>
          <strong>${escape(gear.name)}</strong>
          <small>${GEAR_SLOT_LABELS[gear.slot]} · ${GEAR_RARITY_LABELS[gear.rarity]} · ${escape(gear.style)}</small>
        </span>
      </span>
      <span class="gear-rift-choice-desc">${escape(gear.summary)}</span>
      <span class="gear-rift-choice-outcome">${escape(outcomeLabel)}</span>
      <span class="rift-claim-label">รับชิ้นนี้ ${icon('arrow')}</span>
    </button>`;
  }).join('');

  $('gear-rift-reward-hint').textContent = 'หากยังไม่เลือก หีบนี้จะรออยู่ที่จุดพัก';
  try {
    if (!dialog.open) dialog.showModal();
  } catch {
    dialog.setAttribute('open', '');
  }
  encounters.chest(info.choices.map(id => getGearById(id)?.rarity));
}

function playTurn(result, parsed = null, knownSpell = false, newlyDiscovered = false) {
  const riftStageCleared = Boolean(state.rift && result.summary?.riftStageCleared);
  const openingRoomCleared = riftStageCleared
    || (Boolean(result.summary?.roomRecovery) && !result.summary?.fellToFloor && !result.summary?.fellToFloor4)
    || (!isBossRoom(state) && !isRoomRevisit(state)
      && !result.summary?.fellToFloor && !result.summary?.fellToFloor4
      && (result.state.phase === 'reward' || result.state.room !== state.room && result.state.phase === 'battle'));
  const events = openingRoomCleared ? [...result.events, {
    type: 'room-clear',
    code: riftStageCleared ? `รอยแยก ${result.summary.riftStageCleared}/3` : getFloorInfo(state.room, state.rooms.length).code,
    recovered: result.summary.roomRecovery,
  }] : result.events;
  busy = true;
  pending = result;
  // Save the resolved turn before an animation frame or mobile suspension.
  persist(result.state);
  saveTurnLogs();
  if (newlyDiscovered) saveAccountDiscovered();
  battleFx.beginTurnAnimation(state, result);
  for (const id of castAchievements(parsed, result.summary)) unlockAchievement(id);
  if (result.events.some(e => e.type === 'shield-counter' || (e.type === 'shield' && e.element))) {
    unlockAchievement('shield_fortress');
  }
  const achievement = victoryAchievement(result.summary);
  if (achievement) unlockAchievement(achievement);
  try {
    lastEvents = result.events;
    lastEnemies = state.enemies;
    for (const enemy of state.enemies) {
      const health = $(`target-${enemy.id}`)?.querySelector('.enemy-hp-text');
      if (health) health.textContent = `${enemy.hp}/${enemy.maxHp}`;
    }
    renderBattleCastStart(parsed, knownSpell);
    const duration = battlefield.animate(
      combatVisuals(events, parsed, settings.reducedMotion),
      battleFx.handleCombatStep,
      finishTurn,
    );
    clearTimeout(animationTimer);
    animationTimer = setTimeout(finishTurn, duration + 60);
  } catch {
    finishTurn();
  }
}

function playItemAnimation(result) {
  if (state.phase !== 'battle') return false;
  recordDefeats(defeats, state.enemies, result.events);
  const eternityEvent = result.summary?.eternityPhase || (state.eternityPhase === 3 && result.state.phase === 'won');
  const wardHit = result.events.some(event => event.type === 'dispel');
  const finishedBattle = result.state.phase !== 'battle' || state.room !== result.state.room;
  if (!wardHit && !eternityEvent && !finishedBattle) return false;
  $('battle-tools').close();
  playTurn(result);
  return true;
}

function finishTurn() {
  clearTimeout(animationTimer);
  cancelAnimationFrame(castRafBatch1);
  if ($('canvas-impact-layer')) $('canvas-impact-layer').innerHTML = '';
  if ($('battlefield-wrap')) $('battlefield-wrap').classList.remove(...CAMERA_SHAKE_CLASSES);
  if ($('battle-view')) $('battle-view').classList.remove(...BATTLE_VIEW_SHAKE_CLASSES);
  if (!pending) {
    if (busy) { busy = false; render(); }
    return;
  }
  const result = pending;
  pending = null;
  busy = false;
  battlefield.stop();
  const enteredRoom = state.room !== result.state.room;
  state = result.state;
  equipped = [...state.player.words];
  const usedWardItem = result.item && !enteredRoom && state.phase === 'battle'
    && !result.summary?.eternityPhase && result.events.some(event => event.type === 'dispel');
  words = usedWardItem ? words.filter(id => state.player.hand.includes(id)) : [];
  if (enteredRoom) {
    $('combat-numbers').replaceChildren();
    setCastFx(null);
    secondTargetId = null;
    targetId = state.enemies[0]?.id ?? null;
    lastEvents = [];
  }
  if (!state.enemies.some(enemy => enemy.id === targetId && enemy.hp > 0)) {
    targetId = state.enemies.find(enemy => enemy.hp > 0)?.id ?? null;
  }
  selectedSlot = null;
  if (result.summary?.levelUps?.length) {
    const lv = result.summary.levelUps[result.summary.levelUps.length - 1];
    const mpBonusText = lv.mpGain > 0 ? ` · เพิ่ม Max MP +${lv.mpGain}!` : '';
    toast(`🎉 เลเวลอัพเป็น Lv.${lv.level}! เพิ่ม Max HP +${lv.hpGain}${mpBonusText}`);
  }
  const fallback = result.summary?.fellToFloor ?? (result.summary?.fellToFloor4 ? 4 : null);
  const riftCleared = result.summary?.riftCleared ?? null;
  const gearRiftCleared = result.summary?.gearRiftCleared ?? null;
  const riftFailed = result.summary?.riftFailed ?? null;
  const riftStageCleared = result.summary?.riftStageCleared ?? null;
  if (riftCleared) {
    collection = [...state.collection];
    setCastFx(null);
    audio.play('win');
    words = [];
  } else if (gearRiftCleared) {
    setCastFx(null);
    audio.play('win');
    words = [];
  } else if (riftFailed) {
    setCastFx(null);
    audio.play('lose');
    words = [];
    toast(`แพ้ศึกในรอยแยกชั้น ${riftFailed.tier} (ด่าน ${riftFailed.stage + 1}/3) · กลับ${restLocationLabel(fallback ?? 5)}`);
  } else if (fallback !== null) {
    setCastFx(null);
    audio.play('lose');
    words = [];
    toast(`แพ้ศึก · กลับ${restLocationLabel(fallback)}`);
  } else if (result.summary?.relicDropped) {
    recentRelicDropId = result.summary.relicDropped;
    setCastFx(null);
    audio.play('win');
    words = [];
    const dropped = RELIC_DRAFT_CATALOG.find(r => r.id === result.summary.relicDropped);
    toast(`ปราบบอสชั้น ${dropped?.dropFloor} สำเร็จ! ได้รับอาติแฟค “${dropped?.name}” (${dropped?.summary})${state.phase === 'won' ? ' · กลับจุดพักเพื่อจัดเครื่องราง' : ' · เข้าสู่จุดพักแล้ว'}`, dropped);
  } else if (riftStageCleared) {
    setCastFx(null);
    audio.play('win');
    toast(`🌀 ผ่านรอยแยกด่าน ${riftStageCleared}/3!${result.summary?.roomRecovery ? ` ฟื้น +${result.summary.roomRecovery} HP ·` : ''} เข้าสู่ด่าน ${riftStageCleared + 1}/3!`);
  } else if (result.summary?.revisitReturnedToSanctuary !== undefined) {
    setCastFx(null);
    audio.play('win');
    words = [];
    toast(`✓ ชนะห้องเล่นซ้ำแล้ว · กลับสู่${restLocationLabel(result.summary.revisitReturnedToSanctuary)}`);
  } else if (['reward', 'sanctuary', 'won'].includes(state.phase)) {
    setCastFx(null);
    audio.play('win');
    words = [];
  } else if (state.phase === 'lost') {
    setCastFx(null);
    clearLostDiscovery();
    audio.play('lose');
  } else if (castFxState) {
    castFxTimer = setTimeout(() => setCastFx(null), 2800);
  }
  if (usedWardItem) toast(`${result.item.icon} ${result.effectText}`);
  if (state.tutorial && (state.room >= roomsPerFloor(state) || ['won', 'lost'].includes(state.phase))) completeTutorial();
  renderLog();
  render();
  if (riftCleared) {
    showRiftRewardDialog(riftCleared);
  } else if (gearRiftCleared) {
    showGearRiftRewardDialog(gearRiftCleared);
  } else if (state.phase === 'battle') {
    if (state.player.hand.length > getHandLimit(state.player)) { selectedDiscardIndices.clear(); $('discard-cards').querySelector('button')?.focus({ preventScroll: true }); updateDiscardUI(); }
    else focusAfterRender($('cast-button').disabled ? 'guard-button' : 'cast-button');
  }
}

function updateSettings() {
  settings.music = Number($('music-volume').value) / 100;
  settings.sfx = Number($('sfx-volume').value) / 100;
  settings.ui = Number($('ui-volume').value) / 100;
  if ($('music-toggle')) settings.musicEnabled = $('music-toggle').checked;
  if ($('sfx-toggle')) settings.sfxEnabled = $('sfx-toggle').checked;
  settings.reducedMotion = $('reduce-motion').checked;
  settings.tips = $('show-tips').checked;
  if ($('setting-combat-speed')) settings.combatSpeed = Number($('setting-combat-speed').value) || 1;
  applySettings();
  if (!storeSettings(settings)) toast('เก็บการตั้งค่าไม่ได้ แต่ใช้ได้ในแท็บนี้');
}

function applySettings() {
  for (const bus of ['music', 'sfx', 'ui']) {
    $(`${bus}-volume`).value = settings[bus] * 100;
    $(`${bus}-output`).textContent = `${Math.round(settings[bus] * 100)}%`;
  }
  const isMuted = Boolean(settings.muted);
  const muteBtn = $('audio-mute-toggle');
  if (muteBtn) {
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
    muteBtn.classList.toggle('is-muted', isMuted);
    muteBtn.title = isMuted ? 'เสียง: ปิดอยู่ (แตะเพื่อเปิด)' : 'เสียง: เปิดอยู่ (แตะเพื่อปิด)';
    muteBtn.setAttribute('aria-label', isMuted ? 'เปิดเสียง' : 'ปิดเสียง');
  }
  const muteAllBtn = $('mute-all');
  if (muteAllBtn) {
    muteAllBtn.textContent = isMuted ? 'เปิดเสียงทั้งหมด' : 'ปิดเสียงทั้งหมด';
  }
  if ($('music-toggle')) $('music-toggle').checked = settings.musicEnabled !== false && !isMuted;
  if ($('sfx-toggle')) $('sfx-toggle').checked = settings.sfxEnabled !== false && !isMuted;
  $('reduce-motion').checked = settings.reducedMotion;
  $('show-tips').checked = settings.tips;
  const speed = settings.combatSpeed ?? 1;
  const speedBtn = $('combat-speed-toggle');
  if (speedBtn) speedBtn.textContent = `⚡ ${speed}x`;
  const speedSelect = $('setting-combat-speed');
  if (speedSelect) speedSelect.value = String(speed);
  document.body.dataset.combatSpeed = String(speed);
  document.body.classList.toggle('reduced-motion', settings.reducedMotion);
  battlefield.configure(settings);
  homeArt.configure(settings);
  audio.configure(settings);
  if (state?.phase === 'battle' && screen === 'battle') renderTutorial({ state, settings, dismissedRoom, words });
}

function refreshActiveScreen() {
  updateInventoryNavBadge(state);
  if (!state) return;
  if (screen === 'battle' && state.phase === 'battle') renderBattle();
  else if (screen === 'sanctuary' && state.phase === 'sanctuary') renderSanctuary();
  else if (screen === 'loadout' && state.phase === 'loadout') renderLoadout(state, equipped);
}

$('home-arrow').innerHTML = icon('arrow');
$('home-book').innerHTML = icon('book');
$('hp-icon').innerHTML = icon('heart');
$('mana-icon').innerHTML = icon('mana');
$('tutorial-icon').innerHTML = icon('book');

modals.initStaticGuide();
modals.updateGuideButtonBadge();
bindSanctuaryEvents(sanctuaryCtx);
initDragDrop({
  getBusy: () => busy,
  getWords: () => words,
  getState: () => state,
  setSuppressNextClick: value => { suppressNextClick = value; },
  addWord,
  setSelectedSlot: slot => { selectedSlot = slot; },
  describeWord,
  renderBattle,
  audio,
  removeSlotAt,
});

$('new-run').addEventListener('click', () => requestNew());
$('result-new').addEventListener('click', () => choosePlayer());
$('result-sanctuary')?.addEventListener('click', () => {
  try {
    const target = state.room >= FLOOR100_BOSS_ROOM ? 95 : state.room === FLOOR50_BOSS_ROOM ? 'post50' : 5;
    state = enterSanctuary(state, { floor: target });
    equipped = [...state.player.words];
    persist(); audio.play('place'); render();
  } catch (error) { toast(error.message); }
});
$('loadout-sanctuary-button')?.addEventListener('click', () => {
  try {
    const targetFloor = getSanctuaryCheckpoints(state).findLast(floor => isSanctuaryFloorUnlocked(state, floor)) ?? 5;
    state = enterSanctuary(state, { floor: targetFloor });
    equipped = [...state.player.words];
    persist(); audio.play('place'); render();
  } catch (error) { toast(error.message); }
});
$('confirm-new').addEventListener('click', () => { $('replace-dialog').close(); choosePlayer(newSeed); });
$('continue-run').addEventListener('click', restore);
$('replay-seed').addEventListener('click', () => choosePlayer(state.seed, state.tutorial));
$('brand').addEventListener('click', showHome);
$('result-home').addEventListener('click', showHome);
$('combat-speed-toggle')?.addEventListener('click', () => {
  const cur = Number(settings.combatSpeed) || 1;
  const next = cur === 1 ? 2 : cur === 2 ? 3 : 1;
  settings.combatSpeed = next;
  applySettings();
  storeSettings(settings);
  toast(`⚡ ความเร็วการต่อสู้ ${next}x`);
  audio.play('place');
});

$('home-grimoire')?.addEventListener('click', () => {
  modals.openTools('tome');
});

$('setting-combat-speed')?.addEventListener('change', event => {
  settings.combatSpeed = Number(event.target.value) || 1;
  applySettings();
  storeSettings(settings);
});

$('settings-open').addEventListener('click', () => { applySettings(); $('settings-dialog').showModal(); });
$('guide-open').addEventListener('click', () => modals.openTools('tome'));
$('map-open').addEventListener('click', () => modals.openTools('map'));
$('log-open').addEventListener('click', () => modals.openTools('log'));
$('combos-open').addEventListener('click', () => {
  modals.openTools('tome', true);
  $('quick-combos').scrollIntoView({ block: 'nearest' });
});
$('pause-home').addEventListener('click', () => { $('settings-dialog').close(); showHome(); });
$('audio-mute-toggle')?.addEventListener('click', () => {
  const newMuted = audio.toggleMute();
  settings.muted = newMuted;
  applySettings();
  storeSettings(settings);
  toast(newMuted ? '🔇 ปิดเสียงแล้ว' : '🔊 เปิดเสียงแล้ว');
});
$('mute-all').addEventListener('click', () => {
  settings.muted = !settings.muted;
  audio.setMuted(settings.muted);
  applySettings();
  storeSettings(settings);
  toast(settings.muted ? '🔇 ปิดเสียงทั้งหมดแล้ว' : '🔊 เปิดเสียงทั้งหมดแล้ว');
});
for (const id of ['music-volume', 'sfx-volume', 'ui-volume', 'music-toggle', 'sfx-toggle', 'reduce-motion', 'show-tips']) $(id)?.addEventListener('input', updateSettings);
$('move-left').addEventListener('click', () => editWord('left'));
$('move-right').addEventListener('click', () => editWord('right'));
$('remove-word').addEventListener('click', () => editWord('remove'));
$('clear-spell').addEventListener('click', () => editWord('clear'));
$('second-target').addEventListener('change', event => { secondTargetId = event.target.value || null; preserveFocus(renderBattle); });
$('blackhole-target').addEventListener('change', event => { targetId = event.target.value; preserveFocus(renderBattle); });
$('climb-button').addEventListener('click', () => {
  try {
    state = equipWords(state, equipped);
    words = []; selectedSlot = null; secondTargetId = null; targetId = state.enemies[0].id; lastEvents = [];
    persist(); renderLog(); render();
  } catch (error) { toast(error.message); }
});
$('cast-button').addEventListener('click', () => commit());
$('mobile-inspect-open')?.addEventListener('click', () => {
  const content = $('inspect-content');
  content.replaceChildren();
  for (const id of ['summon-panel', 'major-boss-hud', 'enemy-list']) {
    const source = $(id);
    if (!source || source.hidden || !source.children.length) continue;
    const copy = source.cloneNode(true);
    copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    content.append(copy);
  }
  $('inspect-sheet').showModal();
});
$('inspect-close')?.addEventListener('click', () => $('inspect-sheet').close());
$('close-discard-btn')?.addEventListener('click', () => {
  try { $('discard-panel').close(); } catch {}
  $('discard-panel').removeAttribute('open');
});
$('discard-panel')?.addEventListener('cancel', () => {
  $('discard-panel').removeAttribute('open');
});

// Dialog explicit close buttons & backdrop tap-to-dismiss for mobile/touch
$('battle-tools')?.querySelector('.dialog-heading button')?.addEventListener('click', () => {
  $('battle-tools').close();
});
$('settings-dialog')?.querySelector('.dialog-heading button')?.addEventListener('click', () => {
  $('settings-dialog').close();
});
$('sanctuary-menu')?.querySelector('.sanctuary-menu-head button')?.addEventListener('click', () => {
  sanctuaryMenu.close();
});

for (const id of ['battle-tools', 'settings-dialog', 'sanctuary-menu', 'discard-panel', 'rift-reward-dialog', 'gear-rift-reward-dialog']) {
  const dialog = $(id);
  if (!dialog) continue;
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isInDialog = (
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width
    );
    if (!isInDialog) {
      if (id === 'sanctuary-menu') sanctuaryMenu.close();
      else {
        try { dialog.close(); } catch {}
        dialog.removeAttribute('open');
      }
    }
  });
}
$('rift-reward-close')?.addEventListener('click', () => {
  try { $('rift-reward-dialog').close(); } catch {}
  $('rift-reward-dialog').removeAttribute('open');
});
$('rift-reward-done')?.addEventListener('click', () => {
  try { $('rift-reward-dialog').close(); } catch {}
  $('rift-reward-dialog').removeAttribute('open');
});
$('rift-reward-again')?.addEventListener('click', () => {
  try { $('rift-reward-dialog').close(); } catch {}
  $('rift-reward-dialog').removeAttribute('open');
  openSanctuaryRiftPanel(sanctuaryCtx, 'card');
  audio.play('place');
});
$('gear-rift-reward-close')?.addEventListener('click', () => {
  try { $('gear-rift-reward-dialog').close(); } catch {}
  $('gear-rift-reward-dialog').removeAttribute('open');
});
$('sanctuary-pending-gear-btn')?.addEventListener('click', () => {
  if (state?.pendingGearReward) showGearRiftRewardDialog(state.pendingGearReward);
});
$('gear-rift-open-pending-btn')?.addEventListener('click', () => {
  if (state?.pendingGearReward) {
    sanctuaryMenu.close();
    showGearRiftRewardDialog(state.pendingGearReward);
  }
});
$('reopen-discard-btn')?.addEventListener('click', () => {
  try {
    $('battle-tools').close();
    if (!$('discard-panel').open) $('discard-panel').showModal();
  } catch {
    $('discard-panel').setAttribute('open', '');
  }
  updateDiscardUI();
  $('discard-cards')?.querySelector('button')?.focus({ preventScroll: true });
});

function updateDiscardUI() {
  if (!state?.player) return;
  const excess = state.player.hand.length - getHandLimit(state.player);
  const limit = Math.max(2, excess);
  const cards = $('discard-cards')?.querySelectorAll('[data-discard-index]') ?? [];
  for (const card of cards) {
    const idx = Number(card.dataset.discardIndex);
    const isSelected = selectedDiscardIndices.has(idx);
    const isMaxReached = selectedDiscardIndices.size >= limit;
    card.classList.toggle('is-checked', isSelected);
    card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    card.classList.toggle('is-disabled', !isSelected && isMaxReached);
    const text = card.querySelector('.check-box-text');
    if (text) text.textContent = isSelected ? '✓ ทิ้งใบนี้' : 'เลือกทิ้ง';
  }
  const confirmBtn = $('confirm-discard');
  if (confirmBtn) {
    const count = selectedDiscardIndices.size;
    confirmBtn.disabled = count < excess || count > limit;
    confirmBtn.textContent = count >= excess
      ? `ยืนยันทิ้ง ${count} ใบ`
      : `เลือกทิ้งอีก ${excess - count} ใบ`;
  }
}

$('discard-cards').addEventListener('click', event => {
  const card = event.target.closest('[data-discard-index]');
  if (!card || card.disabled) return;
  const index = Number(card.dataset.discardIndex);
  if (!Number.isInteger(index)) return;
  const excess = state.player.hand.length - getHandLimit(state.player);
  const limit = Math.max(2, excess);
  if (selectedDiscardIndices.has(index)) {
    selectedDiscardIndices.delete(index);
    audio.play('remove');
  } else {
    if (selectedDiscardIndices.size >= limit) {
      toast(`เลือกทิ้งได้สูงสุด ${limit} ใบ`);
      return;
    }
    selectedDiscardIndices.add(index);
    audio.play('place');
  }
  updateDiscardUI();
});

$('confirm-discard').addEventListener('click', () => {
  const indices = [...selectedDiscardIndices].sort((a, b) => a - b);
  try {
    state = discardOverflow(state, indices);
    selectedDiscardIndices.clear();
    persist();
    if (state.player.hand.length <= getHandLimit(state.player)) {
      try { $('discard-panel').close(); } catch {}
      $('discard-panel').removeAttribute('open');
    }
    renderBattle();
    focusAfterRender('guard-button');
    toast(`ทิ้งไพ่ส่วนเกิน ${indices.length} ใบเรียบร้อยแล้ว`);
  } catch (error) { toast(error.message); }
});
$('guard-button').addEventListener('click', () => commit(true));
$('skip-animation').addEventListener('click', finishTurn);
$('dismiss-tip').addEventListener('click', () => { dismissedRoom = state.room; $('tutorial').hidden = true; });
$('battle-canvas').addEventListener('click', event => {
  const id = battlefield.hitTest(event.clientX, event.clientY);
  if (id && !busy && state.player.hand.length <= getHandLimit(state.player)) {
    targetId = id;
    preserveFocus(renderBattle);
  }
});

document.addEventListener('click', event => {
  const detailTrigger = event.target.closest('[data-card-detail]');
  if (detailTrigger) {
    event.stopPropagation();
    event.preventDefault();
    modals.openCardDetailModal(detailTrigger.dataset.cardDetail, state);
    audio.play('place');
  }
}, true);

document.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    const detailTrigger = event.target.closest('[data-card-detail]');
    if (detailTrigger) {
      event.preventDefault();
      event.stopPropagation();
      modals.openCardDetailModal(detailTrigger.dataset.cardDetail, state);
      audio.play('place');
    }
  }
});

document.addEventListener('click', event => {
  audio.unlock();
  const openInvEl = !busy ? event.target.closest('[data-open-inventory]') : null;
  if (openInvEl && !openInvEl.disabled) {
    modals.openTools('bag');
    audio.play('place');
    return;
  }
  const invTabBtn = event.target.closest('[data-inventory-tab]');
  if (invTabBtn) {
    modals.setInventoryTab(invTabBtn.dataset.inventoryTab || 'items');
    audio.play('place');
    modals.renderInventoryModal();
    return;
  }
  const invToStashBtn = !busy ? event.target.closest('[data-inv-to-stash]') : null;
  if (invToStashBtn && !invToStashBtn.disabled && state) {
    try {
      const idx = Number(invToStashBtn.dataset.invToStash);
      const item = SHOP_ITEMS[state.player.items?.[idx]];
      state = moveBeltToStash(state, idx);
      persist(); audio.play('place');
      modals.renderInventoryModal(); refreshActiveScreen();
      toast(`📥 เก็บ “${item?.name ?? 'ไอเทม'}” เข้าคลังกระเป๋าสำรองแล้ว`);
    } catch (error) { toast(error.message); }
    return;
  }
  const invToBeltBtn = !busy ? event.target.closest('[data-inv-to-belt]') : null;
  if (invToBeltBtn && !invToBeltBtn.disabled && state) {
    try {
      const idx = Number(invToBeltBtn.dataset.invToBelt);
      const item = SHOP_ITEMS[state.player.stash?.[idx]];
      state = moveStashToBelt(state, idx);
      persist(); audio.play('place');
      modals.renderInventoryModal(); refreshActiveScreen();
      toast(`📤 ติดตั้ง “${item?.name ?? 'ไอเทม'}” ขึ้นเข็มขัดไอเทมด่วนแล้ว`);
    } catch (error) { toast(error.message); }
    return;
  }
  const invUseBtn = !busy ? event.target.closest('[data-inv-use]') : null;
  if (invUseBtn && !invUseBtn.disabled && state) {
    const [source, rawIdx] = String(invUseBtn.dataset.invUse).split(':');
    try {
      const res = useInventoryItem(state, source, Number(rawIdx));
      if (playItemAnimation(res)) return;
      if (res.summary?.relicDropped) recentRelicDropId = res.summary.relicDropped;
      state = res.state;
      if (res.summary?.riftCleared) collection = [...state.collection];
      if (state.phase === 'battle') {
        words = words.filter(id => state.player.hand.includes(id));
        if (res.item.hpRestore) pulsePlayerHud('heal');
        else if (res.item.manaRestore || res.item.id === 'aegis_shard') pulsePlayerHud('shield');
        if (res.item.id === 'ember_scroll') battleFx.pulseBattleCanvasImpact();
        if (!state.enemies.some(e => e.id === targetId && e.hp > 0)) {
          targetId = state.enemies.find(e => e.hp > 0)?.id ?? null;
        }
      }
      persist(); audio.play(res.summary?.riftCleared ? 'win' : 'potion');
      modals.renderInventoryModal(); render();
      if (res.summary?.riftCleared) {
        $('battle-tools').close();
        showRiftRewardDialog(res.summary.riftCleared);
      } else if (res.summary?.gearRiftCleared) {
        $('battle-tools').close();
        showGearRiftRewardDialog(res.summary.gearRiftCleared);
      } else if (res.summary?.riftStageCleared) {
        toast(`🌀 ผ่านรอยแยกด่าน ${res.summary.riftStageCleared}/3! เข้าสู่ด่านถัดไป`);
      } else if (res.summary?.revisitReturnedToSanctuary !== undefined) {
        $('battle-tools').close();
        toast(`✓ ชนะห้องเล่นซ้ำแล้ว · กลับสู่${restLocationLabel(res.summary.revisitReturnedToSanctuary)}`);
      } else {
        toast(`${res.item.icon} ${res.effectText}`);
      }
    } catch (error) { toast(error.message); }
    return;
  }
  const invDiscardBtn = !busy ? event.target.closest('[data-inv-discard]') : null;
  if (invDiscardBtn && !invDiscardBtn.disabled && state) {
    const [source, rawIdx] = String(invDiscardBtn.dataset.invDiscard).split(':');
    try {
      const res = discardInventoryItem(state, source, Number(rawIdx));
      state = res.state;
      persist(); audio.play('remove');
      modals.renderInventoryModal(); refreshActiveScreen();
      toast(`🗑 ทิ้ง “${res.item?.name ?? 'ไอเทม'}” ออกจากกระเป๋าแล้ว`);
    } catch (error) { toast(error.message); }
    return;
  }
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.dataset.grimoireTab) {
    modals.setGrimoireTab(button.dataset.grimoireTab);
    audio.play('place');
    modals.renderGrimoire();
    return;
  }
  if (button.dataset.grimoireCombo) {
    if (busy || screen !== 'battle' || state?.phase !== 'battle') return;
    const recipe = canFormPhraseInHand(state, button.dataset.grimoireCombo.split(' '));
    if (!recipe) return;
    words = [...recipe.ids];
    selectedSlot = null;
    $('battle-tools').close();
    audio.play('place');
    describeWord(words[0]);
    preserveFocus(renderBattle);
    return;
  }
  if (button.dataset.toggleStory) {
    const storyId = button.dataset.toggleStory;
    storyCollapsed.set(storyId, button.getAttribute('aria-expanded') === 'true');
    audio.play('place');
    renderBattleStory(state, storyCollapsed);
    return;
  }
  if (busy) return;
  if (button.dataset.enterSanctuary !== undefined) {
    if (state?.phase === 'sanctuary' && !syncSanctuaryEquipped({ requireComplete: true, notifyInvalid: true })) return;
    try {
      const raw = button.dataset.enterSanctuary;
      const targetFloor = raw.startsWith('pre') || raw.startsWith('post') ? raw : Number(raw);
      state = enterSanctuary(state, { floor: targetFloor });
      $('battle-tools').close();
      sanctuaryMenu.close();
      equipped = [...state.player.words];
      words = []; selectedSlot = null;
      persist(); audio.play('place'); render();
      toast(`เดินทางถึง${restLocationLabel(targetFloor)}`);
    } catch (error) { toast(error.message); }
    return;
  }
  if (button.dataset.enterRift !== undefined) {
    if (state?.phase === 'sanctuary' && !syncSanctuaryEquipped({ requireComplete: true, notifyInvalid: true })) return;
    const tier = Number(button.dataset.enterRift);
    try {
      state = startRiftRun(state, tier);
      equipped = [...state.player.words];
      recentRelicDropId = null;
      $('battle-tools').close();
      sanctuaryMenu.close();
      words = []; selectedSlot = null; secondTargetId = null; targetId = state.enemies[0]?.id ?? null; lastEvents = [];
      persist(); audio.play('discover'); renderLog(); render();
      toast(`🌀 เข้าสู่รอยแยกชั้น ${tier} · ด่าน 1/3!`);
    } catch (error) { toast(error.message); }
    return;
  }
  if (button.dataset.enterGearRift !== undefined) {
    if (state?.phase === 'sanctuary' && !syncSanctuaryEquipped({ requireComplete: true, notifyInvalid: true })) return;
    const tier = Number(button.dataset.enterGearRift);
    const useKey = button.dataset.gearRiftUseKey === 'true';
    const sel = getGearRiftSelectionOptions();
    try {
      state = startGearRiftRun(state, tier, { ...sel, useKey });
      equipped = [...state.player.words];
      recentRelicDropId = null;
      $('battle-tools').close();
      sanctuaryMenu.close();
      words = []; selectedSlot = null; secondTargetId = null; targetId = state.enemies[0]?.id ?? null; lastEvents = [];
      persist(); audio.play('discover'); renderLog(); render();
      toast(`⚔ เข้าสู่รอยแยกศาสตราชั้น ${tier} · ด่าน 1/3!`);
    } catch (error) { toast(error.message); }
    return;
  }
  if (button.dataset.claimGearReward !== undefined) {
    const gearId = button.dataset.claimGearReward;
    try {
      const res = claimGearRiftReward(state, gearId);
      state = res.state;
      persist();
      try { $('gear-rift-reward-dialog').close(); } catch {}
      $('gear-rift-reward-dialog').removeAttribute('open');
      audio.play(res.outcome === 'auto-refine' ? 'forge' : 'win');
      render();
      updateInventoryNavBadge(state);
      if (res.outcome === 'new') {
        toast(`✨ ได้รับ “${res.gear.name}”${res.autoEquipped ? ` · สวมใส่ช่อง${GEAR_SLOT_LABELS[res.gear.slot]}ทันที` : ' · เก็บเข้าคลังอุปกรณ์'}`);
      } else if (res.outcome === 'auto-refine') {
        toast(`⬆ มี “${res.gear.name}” แล้ว · ตีบวกฟรี +${res.prevRefine} → +${res.newRefine}!`);
      } else {
        const matName = res.materialId ? (SHOP_ITEMS[res.materialId]?.name ?? res.materialId) : '';
        toast(`💰 “${res.gear.name}” เต็ม +5 แล้ว · รับ +${res.goldGained} ทอง${matName ? ` + ${matName}` : ''}`);
      }
    } catch (error) { toast(error.message); }
    return;
  }
  if (button.dataset.revisitRoom !== undefined) {
    if (state?.phase === 'sanctuary' && !syncSanctuaryEquipped({ requireComplete: true, notifyInvalid: true })) return;
    const targetRoom = Number(button.dataset.revisitRoom);
    try {
      const fInfo = getFloorInfo(targetRoom, state.rooms.length);
      const wasCleared = isRoomRevisit(state, targetRoom);
      state = revisitRoom(state, targetRoom);
      equipped = [...state.player.words];
      recentRelicDropId = null;
      $('battle-tools').close();
      sanctuaryMenu.close();
      words = []; selectedSlot = null; secondTargetId = null; targetId = state.enemies[0]?.id ?? null; lastEvents = [];
      persist(); audio.play('place'); renderLog(); render();
      toast(wasCleared
        ? `🧭 วนกลับไปห้อง ${fInfo.code} (ห้องที่ผ่านแล้ว: ทอง/EXP 20%${fInfo.isBoss ? ' · บอสไม่ดรอปการ์ดคำซ้ำ' : ''}${state.replayReturn ? ' · ชนะแล้วกลับจุดพัก' : ''})`
        : fInfo.floor >= 21 ? `⚔ เดินทางสู่ชั้น ${fInfo.floor}` : `⚔ เดินทางสู่ชั้น ${fInfo.floor} ห้อง ${fInfo.code}!`);
    } catch (error) { toast(error.message); }
    return;
  }
  if (button.dataset.equipRelic) {
    const relicId = button.dataset.equipRelic;
    try {
      state = equipRelic(state, relicId);
      const relic = RELIC_DRAFT_CATALOG.find(r => r.id === relicId);
      persist(); audio.play('place');
      renderSanctuary();
      $('sanctuary-charm-panel').querySelector(`[data-unequip-relic="${relicId}"]`)?.focus();
      toast(`🔮 สวมใส่ “${relic?.name ?? relicId}” ลงในช่องเครื่องรางแล้ว (${relic?.summary ?? ''})`);
    } catch (error) { toast(error.message); }
    return;
  }
  if (button.dataset.unequipRelic) {
    const relicId = button.dataset.unequipRelic;
    try {
      state = unequipRelic(state, relicId);
      const relic = RELIC_DRAFT_CATALOG.find(r => r.id === relicId);
      persist(); audio.play('remove');
      renderSanctuary();
      $('sanctuary-charm-panel').querySelector(`[data-equip-relic="${relicId}"]`)?.focus();
      toast(`📦 ถอด “${relic?.name ?? relicId}” ออกจากช่องเครื่องรางเก็บเข้าคลังแล้ว`);
    } catch (error) { toast(error.message); }
    return;
  }
  if (button.dataset.useItem !== undefined) {
    const idx = Number(button.dataset.useItem);
    try {
      const res = useBattleItem(state, idx);
      if (playItemAnimation(res)) return;
      if (res.summary?.relicDropped) recentRelicDropId = res.summary.relicDropped;
      state = res.state;
      if (res.summary?.riftCleared) collection = [...state.collection];
      words = words.filter(id => state.player.hand.includes(id));
      if (res.item.hpRestore) pulsePlayerHud('heal');
      else if (res.item.manaRestore || res.item.id === 'aegis_shard') pulsePlayerHud('shield');
      if (res.item.id === 'ember_scroll') battleFx.pulseBattleCanvasImpact();
      if (!state.enemies.some(e => e.id === targetId && e.hp > 0)) {
        targetId = state.enemies.find(e => e.hp > 0)?.id ?? null;
      }
      persist(); audio.play(res.summary?.riftCleared ? 'win' : 'potion');
      const droppedRelic = res.summary?.relicDropped
        ? RELIC_DRAFT_CATALOG.find(r => r.id === res.summary.relicDropped)
        : null;
      render();
      if (res.summary?.riftCleared) {
        showRiftRewardDialog(res.summary.riftCleared);
      } else if (res.summary?.gearRiftCleared) {
        showGearRiftRewardDialog(res.summary.gearRiftCleared);
      } else if (res.summary?.riftStageCleared) {
        toast(`🌀 ผ่านรอยแยกด่าน ${res.summary.riftStageCleared}/3! เข้าสู่ด่านถัดไป`);
      } else if (res.summary?.revisitReturnedToSanctuary !== undefined) {
        toast(`✓ ชนะห้องเล่นซ้ำแล้ว · กลับสู่${restLocationLabel(res.summary.revisitReturnedToSanctuary)}`);
      } else {
        toast(droppedRelic
          ? `ปราบบอสชั้น ${droppedRelic.dropFloor} สำเร็จ! ได้รับอาติแฟค “${droppedRelic.name}”${state.phase === 'won' ? ' · กลับจุดพักเพื่อจัดเครื่องราง' : ' · เข้าสู่จุดพักแล้ว'}`
          : `${res.item.icon} ${res.effectText}`, droppedRelic);
      }
    } catch (error) { toast(error.message); }
    return;
  }
  if (button.dataset.sanctuaryEquip && state.phase === 'sanctuary') {
    const id = button.dataset.sanctuaryEquip;
    const cap = deckCapacity(state);
    if (equipped.includes(id)) {
      equipped = equipped.filter(word => word !== id);
      audio.play('remove');
    } else if (equipped.length < cap) {
      equipped.push(id);
      audio.play('place');
    } else {
      toast('ถอดการ์ดหนึ่งใบก่อนเลือกใบใหม่');
      return;
    }
    if (equipped.length === cap) {
      syncSanctuaryEquipped({ requireComplete: false, notifyInvalid: true });
    }
    preserveFocus(renderSanctuary);
    return;
  }
  if (button.dataset.removeSlot !== undefined) {
    removeSlotAt(Number(button.dataset.removeSlot));
    return;
  }
  if (button.dataset.lockedCombo) {
    toast(`สูตรยังไม่ถูกค้นพบ (${button.dataset.lockedCombo}) · ต้องเรียงคำแล้วกด “ร่ายคาถา” เพื่อปลดล็อก (ระวัง: ผิดสูตรเสียมานาฟรี)`);
    return;
  }
  if (button.dataset.combo) {
    words = button.dataset.combo.split(' ');
    selectedSlot = null;
    $('battle-tools').close();
    audio.play('place');
    describeWord(words[0]);
    preserveFocus(renderBattle);
    return;
  }
  if (suppressNextClick && (button.dataset.word || button.dataset.selectSlot !== undefined)) {
    suppressNextClick = false;
    return;
  }
  if (button.dataset.word) addWord(button.dataset.word);
  if (button.dataset.selectSlot !== undefined) {
    selectedSlot = Number(button.dataset.selectSlot);
    if (words[selectedSlot]) describeWord(words[selectedSlot]);
    preserveFocus(renderBattle);
  }
  if (button.dataset.target) {
    if (button.closest('#inspect-content')) $('inspect-sheet').close();
    targetId = button.dataset.target;
    audio.play('place');
    preserveFocus(renderBattle);
  }
  if (button.dataset.reward && state.phase === 'reward') {
    for (const option of $('reward-list').querySelectorAll('[data-reward]')) {
      option.setAttribute('aria-pressed', String(option === button));
    }
    $('claim-reward').disabled = false;
    $('claim-reward').textContent = `รับรางวัล · ${WORDS[button.dataset.reward].label}`;
    return;
  }
  if (button.id === 'claim-reward' && state.phase === 'reward') {
    try {
      const id = $('reward-list').querySelector('[aria-pressed="true"]')?.dataset.reward;
      if (!state.rewards.includes(id)) return;
      const duplicate = ownsRewardWord(state, id);
      const previousLevel = getCardUpgradeLevel(state, id);
      state = chooseReward(state, id);
      collection = [...state.collection];
      equipped = [...state.player.words];
      persist(); audio.play('place'); render();
      if (duplicate) {
        toast(previousLevel < MAX_CARD_UPGRADE
          ? `${WORDS[id].label} อัปเกรดเป็น +${getCardUpgradeLevel(state, id)}`
          : 'การ์ดเต็ม +10 · รับ 20 ทอง');
      }
    } catch (error) { toast(error.message); }
  }
  if (button.dataset.equip && state.phase === 'loadout') {
    const id = button.dataset.equip;
    if (equipped.includes(id)) equipped = equipped.filter(word => word !== id);
    else if (equipped.length < deckCapacity(state)) equipped.push(id);
    else { toast('ถอดการ์ดหนึ่งใบก่อนเลือกใบใหม่'); return; }
    preserveFocus(() => renderLoadout(state, equipped));
    if ($(`equip-${id}`)?.hidden) $('loadout-filters').querySelector('input[type=search]').focus();
  }
});

document.addEventListener('keydown', event => { if (event.key === 'Escape' && busy) finishTurn(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (busy) finishTurn();
  void cloudSave.flush();
});
window.addEventListener('pagehide', () => {
  audio.active = false;
  void cloudSave.flush();
});
window.addEventListener('pageshow', () => { audio.active = screen !== 'home'; });
for (const [id, glyph, label] of [
  ['guide-open', 'book', 'ตำราคาถา'],
  ['inventory-open', 'bag', 'กระเป๋า'],
  ['map-open', 'map', 'แผนที่'],
  ['log-open', 'log', 'บันทึกการต่อสู้'],
]) {
  $(id).classList.add('icon-button');
  $(id).innerHTML = icon(glyph);
  $(id).setAttribute('aria-label', label);
  $(id).setAttribute('aria-haspopup', 'dialog');
  $(id).title = label;
}
applySettings();
try { $('discard-panel')?.close(); } catch {}
$('discard-panel')?.removeAttribute('open');
const cloudSave = setupCloudSave({
  isHome: () => screen === 'home',
  onRestore: () => {
    state = null;
    collection = [];
    showHome();
  },
  describe: saved => {
    const { floor, code } = getFloorInfo(saved.room, saved.rooms.length);
    return `ชั้น ${floor} ห้อง ${code} · Lv.${saved.player.level ?? 1} · เทิร์น ${saved.turn}`;
  },
});
showHome();
