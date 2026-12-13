import { drawPlayerV2 } from '../player-art-v2.js';
import { getRiftBackground } from '../rift-backgrounds.js';
import { WORDS, START_WORDS, parseSpell } from '../words.js';
import {
  MAX_BELT_ITEMS,
  MAX_STASH_ITEMS,
  MAX_CARD_UPGRADE,
  CARD_SECONDARY_UNLOCK_LEVEL,
  getAvailableShopItems,
  buyShopItem,
  getMaxMana,
  getCardUpgradeLevel,
  deckCapacity,
  hasCardSecondaryUpgrade,
  getCardUpgradeCost,
  getCardUpgradeSuccessRate,
  getCardUpgradeMaterials,
  upgradeWordCard,
  SHOP_ITEMS,
  getCardSecondaryEffect,
  describeCardUpgradeEffect,
  getFloorInfo,
  getSanctuaryContinueRoom,
  restAtSanctuary,
  updateSanctuaryLoadout,
  getSanctuaryDeckPresets,
  getEquippedRelics,
  RELIC_DRAFT_CATALOG,
  saveSanctuaryDeckPreset,
  applySanctuaryDeckPreset,
  deleteSanctuaryDeckPreset,
  ENEMIES,
  RIFT_TIERS,
  isRiftUnlocked,
  isRiftTierUnlocked,
  getRiftDailyStatus,
  getRiftStageRooms,
  getRiftRewardPool,
  rewardRarityRates,
  ownsRewardWord,
  resolveRoomEncounterKinds,
  getRiftKeyIdForTier,
  getCompassItemIdForSlot,
  countOwnedShopItem,
  GEAR_SLOTS,
  GEAR_SLOT_LABELS,
  GEAR_SLOT_ICONS,
  GEAR_RARITY_LABELS,
  MAX_GEAR_REFINE,
  getGearById,
  getOwnedGear,
  getEquippedGear,
  getEquippedGearEntries,
  getGearRefineCost,
  getGearRefineSuccessRate,
  getGearRefineMaterialId,
  getGearSellPrice,
  getGearSalvageReward,
  getGearRiftDropRates,
  getGearDuplicateReward,
  describeGearRefineBonus,
  summarizeActiveGearStats,
  getSanctuaryGearCatalog,
  buyGearItem,
  equipGearItem,
  unequipGearItem,
  refineGearItem,
  sellGearItem,
  salvageGearItem,
} from '../run.js';
import { icon } from '../icons.js';
import { getSanctuaryStory } from '../story.js';
import { MASTER_FORMULAS } from '../combos.js';
import { cardFilterControls, applyCardFilters } from './card-filters.js';
import { cardPortrait } from './card-art.js';
import { itemSpriteStyle } from './item-sprites.js';
import { relicVaultMarkup } from './relic-ui.js';
import { renderTowerMap } from './tower-map.js';
import {
  $,
  escape,
  cardMeta,
  rarityClass,
  playingCardFace,
  queueFxClassRestart,
  preserveFocus,
} from './dom.js';

let forgeWord = START_WORDS[0];
let forgeResult = null;
let forgeMaterialId = null;
let forgeImpactTimer = 0;

function renderForge(state) {
  const { player } = state;
  const list = $('sanctuary-upgrade-list');
  const owned = [...new Set([...START_WORDS, ...state.collection, ...player.words])];
  if (!owned.includes(forgeWord)) forgeWord = owned[0];
  const scroll = list.scrollTop;
  list.innerHTML = owned.map(id => {
    const level = getCardUpgradeLevel(state, id);
    return `<button id="forge-choice-${id}" type="button" class="forge-choice ${rarityClass(WORDS[id])}" data-forge-word="${id}" data-filter-card="${id}" aria-pressed="${id === forgeWord}">${cardPortrait(id, level) || icon(id)}<span class="forge-choice-info"><strong>${escape(WORDS[id].label)}</strong><small>+${level}</small></span></button>`;
  }).join('');
  const filters = $('sanctuary-card-filters');
  if (!filters.firstElementChild) filters.innerHTML = cardFilterControls('forge');
  applyCardFilters($('sanctuary-upgrade-panel'), state);
  list.scrollTop = scroll;

  const word = WORDS[forgeWord];
  const level = getCardUpgradeLevel(state, forgeWord);
  const maxed = level >= MAX_CARD_UPGRADE;
  const next = Math.min(MAX_CARD_UPGRADE, level + 1);
  const materials = getCardUpgradeMaterials(player);
  const baseChance = getCardUpgradeSuccessRate(level, false, 0, forgeWord);
  const canBoost = !maxed && baseChance < 100;
  const material = canBoost ? materials.find(item => item.id === forgeMaterialId) : null;
  forgeMaterialId = material?.id ?? null;
  const goldCost = getCardUpgradeCost(level, forgeWord);
  const affordable = player.gold >= goldCost;
  const chance = getCardUpgradeSuccessRate(level, Boolean(material), material?.bonus, forgeWord);
  const secondary = hasCardSecondaryUpgrade(state, forgeWord);
  const secondaryInfo = getCardSecondaryEffect(forgeWord, Math.max(CARD_SECONDARY_UNLOCK_LEVEL, level));

  $('forge-stage-card').className = `forge-stage-card ${rarityClass(word)}`;
  $('forge-stage-card').innerHTML = `${cardPortrait(forgeWord, level) || icon(forgeWord)}<span>+${level}</span>`;
  $('forge-word-name').textContent = word.label;
  $('forge-level-change').textContent = maxed ? `เต็มระดับ +${level}` : `+${level} → +${next}`;
  $('forge-next-effect').textContent = describeCardUpgradeEffect(forgeWord, next);
  $('forge-terms').hidden = maxed;
  $('forge-material-picker').hidden = maxed;
  const picker = $('forge-material-select');
  picker.innerHTML = '<option value="">ไม่ใช้ไอเทม</option>' + materials.map(item =>
    `<option value="${item.id}">${escape(SHOP_ITEMS[item.id].name)} · +${item.bonus} จุด · มี ${item.count} ชิ้น</option>`
  ).join('');
  picker.value = forgeMaterialId ?? '';
  picker.disabled = !canBoost || materials.length === 0 || Boolean(forgeImpactTimer);
  $('forge-material-note').textContent = !canBoost ? 'โอกาสพื้นฐาน 100% อยู่แล้ว'
    : !materials.length ? 'ไม่มีไอเทมช่วยตีบวกในคลัง'
    : 'ไอเทมที่เลือกจะใช้ 1 ชิ้น แม้ตีบวกไม่สำเร็จ';
  $('forge-chance').textContent = `${chance}%`;
  $('forge-chance-change').hidden = !material;
  $('forge-chance-change').textContent = material ? `พื้นฐาน ${baseChance}% · ไอเทม +${chance - baseChance} จุด` : '';
  const materialName = material ? (SHOP_ITEMS[material.id]?.name || 'วัตถุดิบตีบวก') : null;
  $('forge-cost').textContent = material ? `${goldCost} ทอง + ${materialName}` : `${goldCost} ทอง`;
  $('sanctuary-forge-gold').textContent = `${player.gold} ทอง`;
  $('forge-secondary-title').textContent = secondary ? `เอฟเฟกต์รอง · ${secondaryInfo.label}` : `เอฟเฟกต์รอง · ปลดที่ +${CARD_SECONDARY_UNLOCK_LEVEL}`;
  $('forge-secondary-description').textContent = secondaryInfo.description;
  $('forge-radiance').textContent = 'แสงคาถาเปลี่ยนที่ +1 / +4 / +7 / +9 / +10 ใช้ระดับสูงสุดในสูตรหรือสองเท่าระดับอาวุธ เลือกค่าที่สูงกว่า';

  const button = $('forge-upgrade-btn');
  button.disabled = maxed || !affordable;
  button.setAttribute('aria-disabled', String(Boolean(forgeImpactTimer) || button.disabled));
  button.textContent = maxed ? 'ตีบวกเต็มแล้ว' : affordable ? `ตีบวกเป็น +${next}` : `ขาดอีก ${goldCost - player.gold} ทอง`;
  const result = $('forge-result');
  const attempt = forgeResult?.wordId === forgeWord ? forgeResult : null;
  const outcome = forgeImpactTimer ? 'pending' : attempt?.failed ? 'fail' : attempt ? 'success' : 'idle';
  $('forge-stage').dataset.outcome = outcome;
  result.dataset.outcome = outcome;
  if (forgeImpactTimer) {
    result.textContent = 'กำลังตีบวก…';
  } else if (attempt) {
    const usedMaterial = attempt.materialId ? ` · ใช้ ${SHOP_ITEMS[attempt.materialId].name} 1 ชิ้น` : '';
    const effect = attempt.milestoneUnlocked && attempt.secondaryEffect ? ` · ${attempt.secondaryEffect.label}` : '';
    result.textContent = attempt.failed
      ? `ตี +${attempt.attemptedLevel} พลาด · คงระดับ +${attempt.newLevel}${usedMaterial}`
      : `ตีบวกสำเร็จ · +${attempt.newLevel}${effect}${usedMaterial}`;
  } else {
    result.textContent = 'ถ้าตีพลาด ระดับจะคงเดิม';
  }
}

let selectedShopItem = null;
let shopShelfScroll = 0;
let shopDialogScroll = 0;
const shopViewport = globalThis.matchMedia?.('(max-width: 700px)');
let shopCategory = 'all';
let selectedArmoryGearId = null;
let armoryDetailOpen = false;
const armoryViewport = globalThis.matchMedia?.('(max-width: 680px)');
let armorySlotFilter = 'all';
let armoryFeedback = '';

function renderShop(state) {
  const { player } = state;
  $('shop-capacity').textContent = `เข็มขัด ${player.items.length}/${MAX_BELT_ITEMS} · คลังสำรอง ${player.stash.length}/${MAX_STASH_ITEMS}`;
  const consumables = getAvailableShopItems(state).map(item => ({
    key: item.id,
    kind: 'item',
    category: item.category === 'rift' ? 'rift' : item.vaultOnly ? 'forge' : item.hpRestore || item.manaRestore ? 'restore' : 'battle',
    name: item.name,
    cost: item.cost,
    subtitle: item.category === 'rift' ? 'รอยแยกศาสตรา' : '',
    raw: item,
  }));
  const ownedGearIds = new Set(getOwnedGear(player).map(e => e.id));
  const gearEntries = getSanctuaryGearCatalog(state).map(gear => {
    const isVaultShowcase = gear.rarity === 'special';
    return {
      key: `gear:${gear.id}`,
      kind: 'gear',
      category: 'gear',
      name: gear.name,
      cost: gear.price,
      owned: ownedGearIds.has(gear.id),
      isVaultShowcase,
      subtitle: isVaultShowcase
        ? `${GEAR_SLOT_LABELS[gear.slot]} · ${GEAR_RARITY_LABELS[gear.rarity]} · คลังนิรภัย 50+`
        : `${GEAR_SLOT_LABELS[gear.slot]} · ${GEAR_RARITY_LABELS[gear.rarity]}`,
      raw: gear,
    };
  });
  const allEntries = shopCategory === 'gear' ? gearEntries : [...consumables, ...gearEntries];
  const list = $('sanctuary-shop-list');
  const query = $('shop-search').value.trim().toLocaleLowerCase();
  const visible = allEntries.filter(entry => {
    const catMatch = shopCategory === 'all' || shopCategory === entry.category;
    const textMatch = !query
      || entry.name.toLocaleLowerCase().includes(query)
      || (entry.subtitle && entry.subtitle.toLocaleLowerCase().includes(query));
    return catMatch && textMatch;
  });

  const isSelectedGear = typeof selectedShopItem === 'string' && selectedShopItem.startsWith('gear:');
  let current = visible.find(candidate => candidate.key === selectedShopItem);
  const selectedGearId = isSelectedGear ? selectedShopItem.slice(5) : null;
  if (!current && ownedGearIds.has(selectedGearId)) {
    current = { key: selectedShopItem, kind: 'gear', raw: getGearById(selectedGearId) };
  }
  if (!current && selectedShopItem && !isSelectedGear && state.purchasedShopItems.includes(selectedShopItem) && SHOP_ITEMS[selectedShopItem]) {
    const soldItem = SHOP_ITEMS[selectedShopItem];
    current = {
      key: soldItem.id,
      kind: 'item',
      category: soldItem.category === 'rift' ? 'rift' : soldItem.vaultOnly ? 'forge' : soldItem.hpRestore || soldItem.manaRestore ? 'restore' : 'battle',
      name: soldItem.name,
      cost: soldItem.cost,
      sold: true,
      raw: soldItem,
    };
  }

  $('shop-detail-content').hidden = !current;
  list.innerHTML = visible.map(candidate => {
    const tag = candidate.kind === 'gear'
      ? (candidate.owned ? 'มีแล้ว' : `${candidate.cost} ทอง`)
      : `${candidate.cost} ทอง`;
    const rarityCls = candidate.kind === 'gear' ? `gear-rarity-${candidate.raw.rarity}` : '';
    return `<button id="shop-choice-${candidate.key.replace(':', '-')}" class="shop-choice ${rarityCls}" type="button" data-shop-choice="${escape(candidate.key)}" aria-controls="shop-detail-content" aria-pressed="${candidate.key === current?.key}"><span class="shop-shelf-display" aria-hidden="true"><span class="shop-choice-icon item-sprite" style="${itemSpriteStyle(candidate.raw)}"></span></span><span class="shop-choice-text"><span>${escape(candidate.name)}</span><small>${tag}</small></span></button>`;
  }).join('');
  list.scrollTop = shopShelfScroll;

  for (const button of $('shop-categories').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.shopCategory === shopCategory));
  }
  $('shop-empty').hidden = visible.length > 0;
  $('shop-empty').textContent = allEntries.length ? 'ไม่พบสินค้า ลองเปลี่ยนคำค้นหรือหมวดสินค้า' : 'สินค้าหมดแล้ว';
  const buy = $('shop-buy-btn');
  buy.dataset.shopItem = current?.key ?? '';
  if (!current) return;

  $('shop-item-icon').style.cssText = itemSpriteStyle(current.raw);
  const compareEl = $('shop-current-gear');
  $('shop-item-slot').hidden = current.kind !== 'gear';
  $('shop-selected-label').hidden = current.kind !== 'gear';

  if (current.kind === 'gear') {
    const gear = current.raw;
    const owned = ownedGearIds.has(gear.id);
    const shortfall = gear.price - player.gold;
    const equippedMap = getEquippedGearEntries(player);
    const equippedSlot = equippedMap[gear.slot];
    $('shop-item-name').textContent = gear.name;
    $('shop-item-description').textContent = gear.summary;
    $('shop-item-slot').textContent = `${GEAR_SLOT_LABELS[gear.slot]} · ${GEAR_RARITY_LABELS[gear.rarity]}`;
    compareEl.hidden = equippedSlot?.def.id === gear.id;
    $('shop-current-icon').hidden = !equippedSlot;
    $('shop-current-icon').style.cssText = equippedSlot ? itemSpriteStyle(equippedSlot.def) : '';
    $('shop-current-name').textContent = equippedSlot
      ? `${equippedSlot.def.name}${equippedSlot.refine ? ` +${equippedSlot.refine}` : ''}` : 'ช่องนี้ว่าง';
    $('shop-current-summary').textContent = equippedSlot?.def.summary ?? 'ซื้อแล้วสวมใส่ทันที';
    const currentRefine = $('shop-current-refine');
    currentRefine.hidden = !equippedSlot?.refine;
    currentRefine.textContent = equippedSlot?.refine ? describeGearRefineBonus(equippedSlot.def, equippedSlot.refine) : '';

    $('shop-item-stock').textContent = owned
      ? 'มีอยู่ในคลังอุปกรณ์แล้ว'
      : current.isVaultShowcase
        ? `คลังนิรภัยชั้น 50+ (ปลดล็อกชั้น ${gear.unlockFloor}+)`
        : `ปลดล็อกชั้น ${gear.unlockFloor}+`;
    $('shop-item-destination').hidden = owned;
    $('shop-item-destination').textContent = equippedSlot ? 'เก็บเข้าคลังอุปกรณ์' : 'สวมใส่อัตโนมัติ';
    buy.disabled = owned || shortfall > 0;
    buy.textContent = owned ? 'มีแล้ว' : shortfall > 0 ? `ขาดอีก ${shortfall} ทอง` : `ซื้ออุปกรณ์ · ${gear.price} ทอง`;
    return;
  }

  const item = current.raw;
  const sold = Boolean(current.sold || state.purchasedShopItems.includes(item.id));
  const beltSpace = !item.vaultOnly && player.items.length < MAX_BELT_ITEMS;
  const hasSpace = beltSpace || player.stash.length < MAX_STASH_ITEMS;
  const shortfall = item.cost - player.gold;
  $('shop-item-name').textContent = item.name;
  $('shop-item-description').textContent = item.description;
  compareEl.hidden = true;
  $('shop-item-stock').textContent = sold ? 'ซื้อครบแล้ว' : item.oneTime ? 'จำกัด 1 ชิ้น' : 'ซื้อซ้ำได้';
  $('shop-item-destination').hidden = sold;
  $('shop-item-destination').textContent = hasSpace
    ? (beltSpace ? 'เก็บเข้าเข็มขัด' : 'เก็บเข้าคลังสำรอง')
    : item.vaultOnly ? 'คลังสำรองเต็ม' : 'กระเป๋าเต็ม';
  buy.disabled = sold || !hasSpace || shortfall > 0;
  buy.textContent = sold ? 'ซื้อแล้ว' : !hasSpace ? 'ไม่มีช่องเก็บ' : shortfall > 0 ? `ขาดอีก ${shortfall} ทอง` : `ซื้อ · ${item.cost} ทอง`;
}

function renderArmory(state) {
  const panel = $('sanctuary-armory-panel');
  if (!panel || !state?.player) return;
  const p = state.player;
  const owned = getOwnedGear(p);
  const equipped = getEquippedGear(p);
  const equippedEntries = getEquippedGearEntries(p);

  const goldEl = $('armory-gold');
  if (goldEl) goldEl.textContent = `${p.gold ?? 0} ทอง`;

  const statSummaryEl = $('armory-stat-summary');
  if (statSummaryEl) {
    const stats = summarizeActiveGearStats(p);
    const count = GEAR_SLOTS.filter(slot => equippedEntries[slot]).length;
    statSummaryEl.textContent = [`สวมใส่ ${count} / ${GEAR_SLOTS.length} ช่อง`, ...stats].join(' · ');
  }

  const filteredVault = owned.filter(entry => {
    const def = getGearById(entry.id);
    return def && (armorySlotFilter === 'all' || def.slot === armorySlotFilter);
  });

  if (!filteredVault.some(entry => entry.id === selectedArmoryGearId)) {
    selectedArmoryGearId = filteredVault.find(entry => Object.values(equipped).includes(entry.id))?.id
      ?? filteredVault[0]?.id ?? null;
  }

  panel.toggleAttribute('data-detail-open', armoryDetailOpen && Boolean(selectedArmoryGearId));
  const detailVisible = !armoryViewport?.matches || armoryDetailOpen;

  const slotsEl = $('armory-slots');
  if (slotsEl) {
    slotsEl.innerHTML = '<canvas class="armory-hero" width="56" height="52" aria-label="ตัวละครของคุณ"></canvas>' + GEAR_SLOTS.map(slot => {
      const entry = equippedEntries[slot];
      const slotLabel = GEAR_SLOT_LABELS[slot];
      const sprite = itemSpriteStyle(entry?.def ?? { slot });
      if (!entry) {
        return `<article class="armory-slot-card is-empty" data-armory-slot="${slot}">
          <div class="armory-slot-head">
            <span class="armory-slot-label">${slotLabel}</span>
            <span class="armory-slot-state">ว่าง</span>
          </div>
          <button class="armory-slot-select" type="button" data-armory-browse="${slot}" aria-label="ดู${slotLabel}ในคลัง">
            <span class="armory-slot-icon item-sprite" aria-hidden="true" style="${sprite}"></span>
            <span class="armory-slot-empty-copy">ดูอุปกรณ์ในคลัง</span>
          </button>
        </article>`;
      }
      const { def, refine } = entry;
      const selected = detailVisible && selectedArmoryGearId === def.id;
      return `<article class="armory-slot-card is-filled gear-rarity-${def.rarity} ${selected ? 'is-selected' : ''}" data-armory-slot="${slot}">
        <div class="armory-slot-head">
          <span class="armory-slot-label">${slotLabel}</span>
          <span class="armory-slot-state">${GEAR_RARITY_LABELS[def.rarity]}${refine > 0 ? ` · +${refine}` : ''}</span>
        </div>
        <button id="armory-equipped-${slot}" type="button" class="armory-slot-select" data-armory-browse="${slot}" aria-label="ดู${slotLabel}ในคลัง">
          <span class="armory-slot-icon item-sprite" aria-hidden="true" style="${sprite}"></span>
          <span class="armory-slot-info"><strong>${escape(def.name)}${refine > 0 ? ` +${refine}` : ''}</strong></span>
        </button>
        <div class="armory-slot-foot">
          <button type="button" class="secondary-button small-button" data-armory-unequip="${slot}">ถอดออก</button>
        </div>
      </article>`;
    }).join('');
    drawPlayerV2(slotsEl.querySelector('canvas').getContext('2d'), 25, 48, { appearance: p.appearance, equippedGear: equipped });
  }

  for (const btn of $('armory-slot-filters').querySelectorAll('[data-armory-filter]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.armoryFilter === armorySlotFilter));
  }
  $('armory-vault-count').textContent = `${filteredVault.length} / ${owned.length} ชิ้น`;
  $('armory-vault-empty').hidden = filteredVault.length > 0;
  $('armory-vault-empty').textContent = owned.length
    ? 'ไม่พบอุปกรณ์ในหมวดที่เลือก'
    : 'ยังไม่มีอุปกรณ์ในคลัง · แวะร้านค้าหมวด “อุปกรณ์” เพื่อซื้อชิ้นแรก';

  const vaultList = $('armory-vault-list');
  const vaultScroll = vaultList.scrollTop;
  vaultList.innerHTML = filteredVault.map(entry => {
    const def = getGearById(entry.id);
    if (!def) return '';
    const isEq = equipped[def.slot] === def.id;
    const isSel = detailVisible && selectedArmoryGearId === def.id;
    return `<button id="armory-vault-${def.id}" type="button" class="armory-vault-item gear-rarity-${def.rarity} ${isEq ? 'is-equipped' : ''}" data-armory-select="${def.id}" aria-controls="armory-workbench" aria-pressed="${isSel}">
      <span class="armory-vault-icon item-sprite" aria-hidden="true" style="${itemSpriteStyle(def)}"></span>
      <span class="armory-vault-body">
        <strong>${escape(def.name)}</strong>
        <small>${GEAR_SLOT_LABELS[def.slot]} · ${GEAR_RARITY_LABELS[def.rarity]}${isEq ? ' · สวมใส่อยู่' : ''}</small>
      </span>
      <span class="armory-vault-meta">${entry.refine > 0 ? `+${entry.refine}` : ''}</span>
    </button>`;
  }).join('');

  vaultList.scrollTop = vaultScroll;
  const selectedEntry = owned.find(e => e.id === selectedArmoryGearId) ?? null;
  const selectedDef = selectedEntry ? getGearById(selectedEntry.id) : null;
  $('armory-detail-empty').hidden = Boolean(selectedDef);
  $('armory-detail-body').hidden = !selectedDef;
  $('armory-result').textContent = armoryFeedback;
  if (!selectedDef) return;

  const refine = selectedEntry.refine ?? 0;
  const maxed = refine >= MAX_GEAR_REFINE;
  const isEq = equipped[selectedDef.slot] === selectedDef.id;
  const refineCost = getGearRefineCost(selectedDef, refine);
  const refineRate = getGearRefineSuccessRate(refine);
  const reqMatId = getGearRefineMaterialId(refine);
  const hasMat = !reqMatId || (p.stash ?? []).includes(reqMatId) || (p.items ?? []).includes(reqMatId);
  const sellPrice = getGearSellPrice(selectedDef, refine);
  const salvageReward = getGearSalvageReward(selectedDef, refine);
  const salvageMatName = salvageReward ? (SHOP_ITEMS[salvageReward.materialId]?.name ?? 'หินตีบวก') : 'หินตีบวก';
  const stashFull = (p.stash ?? []).length >= MAX_STASH_ITEMS;

  const current = equippedEntries[selectedDef.slot];
  $('armory-current-gear').hidden = isEq;
  $('armory-current-icon').hidden = !current;
  $('armory-current-icon').style.cssText = current ? itemSpriteStyle(current.def) : '';
  $('armory-current-name').textContent = current
    ? `${current.def.name}${current.refine > 0 ? ` +${current.refine}` : ''}`
    : 'ช่องนี้ว่าง';
  $('armory-current-summary').textContent = current?.def.summary ?? '';
  $('armory-current-bonus').textContent = current?.refine > 0
    ? `โบนัส +${current.refine} · ${describeGearRefineBonus(current.def, current.refine)}`
    : '';
  $('armory-item-icon').style.cssText = itemSpriteStyle(selectedDef);
  $('armory-item-icon').className = `armory-item-icon item-sprite gear-rarity-${selectedDef.rarity}`;
  $('armory-item-name').textContent = `${selectedDef.name}${refine > 0 ? ` +${refine}` : ''}`;
  $('armory-item-meta').textContent = `${GEAR_SLOT_LABELS[selectedDef.slot]} · ${GEAR_RARITY_LABELS[selectedDef.rarity]} · ${selectedDef.style} · ${isEq ? 'สวมใส่อยู่' : 'ในคลัง'}`;
  $('armory-item-summary').textContent = selectedDef.summary;
  $('armory-item-refine-bonus').textContent = refine > 0
    ? `โบนัส +${refine} · ${describeGearRefineBonus(selectedDef, refine)}`
    : '';

  $('armory-refine-terms').hidden = maxed;
  $('armory-next-bonus').textContent = maxed ? '' : describeGearRefineBonus(selectedDef, refine + 1);
  $('armory-refine-chance').textContent = `${refineRate}% (พลาดไม่ลดระดับ)`;
  const matLabel = reqMatId ? ` + ${SHOP_ITEMS[reqMatId]?.name ?? reqMatId}${hasMat ? '' : ' (ขาด)'}` : '';
  $('armory-refine-cost').textContent = `${refineCost} ทอง${matLabel}`;

  const equipBtn = $('armory-equip-btn');
  equipBtn.textContent = isEq ? 'ถอดออก' : current ? `เปลี่ยน${GEAR_SLOT_LABELS[selectedDef.slot]}` : 'สวมใส่';
  equipBtn.dataset.armoryAction = isEq ? 'unequip' : 'equip';

  const refineBtn = $('armory-refine-btn');
  const canAffordRefine = (p.gold ?? 0) >= refineCost && hasMat;
  refineBtn.disabled = maxed || !canAffordRefine;
  refineBtn.textContent = maxed
    ? `เต็มระดับ +${MAX_GEAR_REFINE}`
    : !hasMat
      ? `ขาด${SHOP_ITEMS[reqMatId]?.name ?? 'หิน'}`
      : (p.gold ?? 0) < refineCost
        ? `ขาด ${refineCost - (p.gold ?? 0)} ทอง`
        : `ตีบวก +${refine + 1}`;

  const sellBtn = $('armory-sell-btn');
  sellBtn.textContent = `ขายคืน +${sellPrice} ทอง`;

  const salvageBtn = $('armory-salvage-btn');
  salvageBtn.disabled = stashFull;
  salvageBtn.textContent = stashFull ? 'คลังสำรองเต็ม' : `ย่อยรับ ${salvageMatName} ×${salvageReward?.count ?? 1}`;
}

let riftMode = 'card';
let selectedRiftTier = null;
let gearCompassSlot = null;
let gearInstability = false;

export function getGearRiftSelectionOptions() {
  return {
    compassSlot: gearCompassSlot,
    instability: gearInstability,
  };
}

export function setRiftMode(mode = 'card') {
  riftMode = mode === 'gear' ? 'gear' : 'card';
}

function renderRiftModifiers(state) {
  const orb = SHOP_ITEMS.orb_rift_instability;
  const orbCount = countOwnedShopItem(state.player, orb.id);
  if (orbCount === 0) gearInstability = false;
  const compassButtons = [null, ...GEAR_SLOTS].map(slot => {
    const item = slot ? SHOP_ITEMS[getCompassItemIdForSlot(slot)] : null;
    const count = item ? countOwnedShopItem(state.player, item.id) : 0;
    const label = slot ? GEAR_SLOT_LABELS[slot] : 'ทุกประเภท';
    return `<button type="button" id="rift-compass-${slot ?? 'any'}" class="gear-mod-btn" data-gear-compass="${slot ?? ''}" aria-pressed="${gearCompassSlot === slot}" ${item && !count ? 'disabled' : ''}>
      ${item ? `<span class="item-sprite" aria-hidden="true" style="${itemSpriteStyle(item)}"></span>` : ''}
      <span>${label}${item ? ` <small>×${count}</small>` : ''}</span>
    </button>`;
  }).join('');

  $('gear-rift-modifier-controls').innerHTML = `<div class="gear-mod-group">
    <strong class="gear-mod-label" id="rift-compass-label">เข็มทิศระบุประเภทอุปกรณ์</strong>
    <p class="rift-mod-help">เลือกใช้ 1 ชิ้นเมื่อเข้ารอยแยก</p>
    <div class="gear-mod-options" role="group" aria-labelledby="rift-compass-label">${compassButtons}</div>
  </div>
  <div class="gear-mod-group">
    <button type="button" id="rift-orb-toggle" class="gear-mod-btn gear-orb-btn" data-gear-instability="true" aria-pressed="${gearInstability}" aria-describedby="rift-orb-effect" ${orbCount ? '' : 'disabled'}>
      <span class="item-sprite" aria-hidden="true" style="${itemSpriteStyle(orb)}"></span>
      <span>${orb.name} <small>×${orbCount}</small></span>
    </button>
    <p id="rift-orb-effect" class="rift-mod-help">ใช้ 1 ลูกเมื่อเข้า ศัตรูเกราะ +1 และโจมตี +15% โอกาสรางวัลระดับสูงเพิ่ม 20%</p>
  </div>`;
}

export function renderRiftPanel(state) {
  const panel = $('sanctuary-rift-panel');
  if (!panel || !state) return;
  const gearMode = riftMode === 'gear';
  const status = getRiftDailyStatus(state);
  const unlockedTiers = RIFT_TIERS.filter(tier => isRiftTierUnlocked(state, tier));
  const tier = selectedRiftTier ?? unlockedTiers.at(-1) ?? RIFT_TIERS[0];
  const unlocked = unlockedTiers.includes(tier);
  const pending = gearMode && Boolean(state.pendingGearReward);
  const cleared = gearMode ? new Set(state.clearedGearRifts ?? []) : new Set();

  panel.dataset.mode = riftMode;
  $('rift-quota-pill').textContent = `${status.remaining} / ${status.cap} รอบ`;
  $('rift-quota-pill').classList.toggle('is-empty', status.remaining <= 0);
  $('rift-quota-sub').textContent = gearMode
    ? 'ใช้รอบร่วมกับรอยแยกการ์ดคำ เมื่อหมดรอบใช้กุญแจของชั้นนั้นได้'
    : 'ใช้รอบร่วมกับรอยแยกศาสตรา ผ่านชั้นเพิ่มเพื่อรับรอบเพิ่ม';
  $('rift-rules-note').innerHTML = gearMode
    ? '<strong>เลือกอุปกรณ์ 1 จาก 3 ชิ้น</strong><span>สู้ 3 ด่าน ฟื้น 20% ของ HP สูงสุด (ขั้นต่ำ 12) หลังด่าน 1–2 ของซ้ำตีบวกฟรี เมื่อเต็มระดับรับทองและหิน</span>'
    : '<strong>สุ่มรับการ์ดคำ 1 ใบ</strong><span>สู้มินิบอส 2 ด่านและบอสประจำชั้น รับการ์ดจากพูลของชั้นที่เลือกเมื่อพิชิตครบ</span>';
  for (const tab of panel.querySelectorAll('[data-rift-mode]')) {
    tab.setAttribute('aria-pressed', String(tab.dataset.riftMode === riftMode));
  }

  if (gearCompassSlot && !countOwnedShopItem(state.player, getCompassItemIdForSlot(gearCompassSlot))) {
    gearCompassSlot = null;
  }
  $('gear-rift-pending-banner').hidden = !pending;
  $('gear-rift-modifiers').hidden = !gearMode;
  if (gearMode) renderRiftModifiers(state);

  $('rift-tier-buttons').innerHTML = RIFT_TIERS.map(floor => {
    const tierState = !unlockedTiers.includes(floor) ? 'ล็อก' : cleared.has(floor) ? 'พิชิตแล้ว' : 'เปิดแล้ว';
    return `<button type="button" id="rift-tier-${floor}" class="rift-tier-option" data-rift-tier="${floor}" aria-pressed="${floor === tier}">
      <strong>${floor}</strong><small>${tierState}</small>
    </button>`;
  }).join('');

  const art = getRiftBackground({ tier, type: riftMode });
  const stages = getRiftStageRooms(tier).map((room, index) => {
    const enemies = resolveRoomEncounterKinds({ ...state, room, rift: { type: riftMode, tier, stage: index } }) ?? [];
    const names = enemies.map(kind => ENEMIES[kind]?.name ?? kind).join(' · ');
    const label = index === 2 ? 'บอสประจำชั้น' : `ด่าน ${index + 1} · ${tier - 2 + index}-3`;
    return `<li><b>${label}</b><span>${escape(names)}</span></li>`;
  }).join('');

  const rates = gearMode ? getGearRiftDropRates(tier, gearInstability) : rewardRarityRates(tier);
  const rarities = gearMode ? Object.keys(GEAR_RARITY_LABELS) : ['epic', 'legendary'];
  const rateRows = rarities.filter(rarity => !gearMode || rates[rarity] > 0).map(rarity =>
    `<div><dt>${GEAR_RARITY_LABELS[rarity]}</dt><dd>${rates[rarity]}%</dd></div>`
  ).join('');
  const pool = gearMode ? [] : getRiftRewardPool(state, tier);
  const unowned = pool.filter(id => !ownsRewardWord(state, id)).length;
  const rewardNote = gearMode
    ? gearCompassSlot ? `ใช้เข็มทิศระบุ${GEAR_SLOT_LABELS[gearCompassSlot]}` : 'สุ่มอุปกรณ์ทุกประเภท'
    : `พูล ${pool.length} ใบ · ยังไม่มี ${unowned} ใบ`;

  const useKey = gearMode && status.remaining <= 0;
  const keyId = gearMode ? getRiftKeyIdForTier(tier) : null;
  const keyCount = keyId ? countOwnedShopItem(state.player, keyId) : 0;
  const keyName = SHOP_ITEMS[keyId]?.name ?? 'กุญแจรอยแยก';
  const canEnter = unlocked && !pending && (useKey ? keyCount > 0 : status.remaining > 0);
  let entryLabel = 'เข้ารอยแยก · ใช้ 1 รอบ';
  if (!unlocked) entryLabel = `ต้องผ่านบอสชั้น ${tier}`;
  else if (pending) entryLabel = 'รับหีบศาสตราที่ค้างอยู่ก่อน';
  else if (useKey) entryLabel = keyCount ? `ใช้${keyName} 1 ดอก (มี ${keyCount})` : `หมดรอบ · ต้องใช้${keyName}`;
  else if (!canEnter) entryLabel = 'โควต้าวันนี้หมดแล้ว';

  const entryData = gearMode ? `data-enter-gear-rift="${tier}" data-gear-rift-use-key="${useKey}"` : `data-enter-rift="${tier}"`;
  $('rift-tier-list').innerHTML = `<article class="rift-tier-card ${unlocked ? 'is-unlocked' : 'is-locked'}">
    <div class="rift-tier-head"><h3>รอยแยกชั้น ${tier}</h3><span class="rift-tier-badge">${!unlocked ? 'ล็อก' : cleared.has(tier) ? 'พิชิตแล้ว' : 'เปิดแล้ว'}</span></div>
    <figure class="rift-arena-preview">
      <img src="${escape(art.src)}" width="320" height="180" alt="" decoding="async">
      <figcaption>${escape(art.title)}</figcaption>
    </figure>
    <ol class="rift-stage-list">${stages}</ol>
    <div class="rift-tier-ceiling">
      <strong>${gearMode ? 'โอกาสออกในหีบศาสตรา' : 'โอกาสสุ่มการ์ดระดับสูง'}</strong>
      <dl class="rift-rates">${rateRows}</dl>
      <p>${rewardNote}</p>
    </div>
    <button type="button" class="${canEnter ? 'primary-button' : 'secondary-button'} rift-enter-btn" ${entryData} ${canEnter ? '' : 'disabled'}>${escape(entryLabel)}</button>
  </article>`;
}

export function openSanctuaryRiftPanel(ctx, mode = null) {
  const state = ctx.getState();
  if (!state || state.phase !== 'sanctuary' || !isRiftUnlocked(state)) return;
  if (mode === 'card' || mode === 'gear') setRiftMode(mode);
  const sanctuaryMenu = $('sanctuary-menu');
  const panelIds = [
    'sanctuary-shop-panel',
    'sanctuary-armory-panel',
    'sanctuary-upgrade-panel',
    'sanctuary-deck-panel',
    'sanctuary-charm-panel',
    'sanctuary-tome-panel',
    'sanctuary-map-panel',
    'sanctuary-rift-panel',
  ];
  for (const id of panelIds) $(id).hidden = id !== 'sanctuary-rift-panel';
  $('sanctuary-menu-title').textContent = 'รอยแยกมิติ';
  renderRiftPanel(state);
  if (!sanctuaryMenu.open) sanctuaryMenu.showModal();
  sanctuaryMenu.scrollTop = 0;
}

export function renderSanctuary(ctx) {
  const state = ctx.getState();
  if (!state) return;
  const equipped = ctx.getEquipped();
  const p = state.player;
  p.level ??= 1;
  p.exp ??= 0;
  p.gold ??= 0;
  p.items ??= [];
  state.purchasedShopItems ??= [];
  if (!equipped.length) ctx.setEquipped([...p.words]);
  ctx.syncRpgResourceBar();

  const sanctuaryFloor = state.sanctuaryFloor ?? 5;
  let floorTitle = `ชั้นพัก · ชั้น ${sanctuaryFloor}`;
  if (typeof sanctuaryFloor === 'string') {
    if (sanctuaryFloor.startsWith('pre')) {
      floorTitle = `ชั้นพัก · ก่อนบอสใหญ่ ${sanctuaryFloor.slice(3)}`;
    } else if (sanctuaryFloor.startsWith('post')) {
      floorTitle = `ชั้นพัก · หลังบอสใหญ่ ${sanctuaryFloor.slice(4)}`;
    }
  }
  $('sanctuary-title').textContent = floorTitle;
  const sanctStoryBox = $('sanctuary-story');
  const sanctStory = getSanctuaryStory(state, { recentRelicId: ctx.getRecentRelicDropId() });
  if (sanctStoryBox) {
    $('sanctuary-story-details').hidden = !sanctStory;
    if (sanctStory) {
      sanctStoryBox.hidden = false;
      const artifactHtml = sanctStory.artifactBadge
        ? `<div class="story-artifact-banner">${escape(sanctStory.artifactBadge)}</div>`
        : '';
      const highlightsHtml = sanctStory.highlights?.length
        ? `<ul class="story-highlights">${sanctStory.highlights.map(h => `<li><strong>${escape(h.label)}</strong><span>${escape(h.detail)}</span></li>`).join('')}</ul>`
        : '';
      sanctStoryBox.innerHTML = `<div class="story-kicker">${escape(sanctStory.kicker)}</div><h2>${escape(sanctStory.title)}</h2><p class="story-body">${escape(sanctStory.body)}</p>${artifactHtml}${highlightsHtml}`;
    } else {
      sanctStoryBox.hidden = true;
      sanctStoryBox.innerHTML = '';
    }
  }

  const healPreview = p.maxHp - p.hp;
  const maxMana = getMaxMana(p);
  const canHeal = healPreview > 0 || p.mana < maxMana;
  const restBtn = $('sanctuary-rest-btn');
  restBtn.disabled = state.sanctuaryRested || !canHeal;
  $('sanctuary-rest-label').textContent = state.sanctuaryRested ? 'พักแล้ว' : canHeal ? 'พักฟื้น' : 'พลังเต็ม';
  $('sanctuary-rest-gain').textContent = !restBtn.disabled
    ? [healPreview ? `+${healPreview} HP` : '', p.mana < maxMana ? 'เติมมานาเต็ม' : ''].filter(Boolean).join(' · ')
    : '';

  $('elite-mode').checked = Boolean(state.eliteMode);
  const nextRoomBtn = $('sanctuary-next-room-btn');
  if (nextRoomBtn) {
    const targetRoomIdx = getSanctuaryContinueRoom(state);
    const fInfo = getFloorInfo(targetRoomIdx, state.rooms.length);
    const isRepeat = state.clearedRooms?.includes(targetRoomIdx);
    nextRoomBtn.dataset.revisitRoom = String(targetRoomIdx);
    const destination = fInfo.isBoss ? `บอสชั้น ${fInfo.floor}` : `ชั้น ${fInfo.floor} · ห้อง ${fInfo.code}`;
    $('sanctuary-next-room-label').textContent = isRepeat ? `เล่นซ้ำ · ${destination}` : `ไต่ต่อ · ${destination}`;
  }

  const riftBtn = $('sanctuary-rift-btn');
  if (riftBtn) {
    const isTutorialTower = (state.rooms?.length ?? 0) <= 6;
    riftBtn.hidden = isTutorialTower;
    if (!isTutorialTower) {
      const unlocked = isRiftUnlocked(state);
      const status = getRiftDailyStatus(state);
      riftBtn.disabled = !unlocked;
      riftBtn.classList.toggle('is-locked', !unlocked);
      $('sanctuary-rift-label').textContent = unlocked ? '🌀 รอยแยก' : '🔒 รอยแยก (ชั้น 20)';
      $('sanctuary-rift-quota').textContent = unlocked ? `${status.remaining}/${status.cap}` : '';
      riftBtn.title = unlocked
        ? `ดันเจี้ยนรอยแยก · คงเหลือวันนี้ ${status.remaining}/${status.cap} รอบ (3 บอสต่อเนื่อง · สุ่มรับการ์ด 1 ใบ)`
        : 'ผ่านบอสใหญ่ชั้น 20 เพื่อปลดล็อกดันเจี้ยนรอยแยก';
    }
  }
  const pendingGearBtn = $('sanctuary-pending-gear-btn');
  if (pendingGearBtn) {
    pendingGearBtn.hidden = !state.pendingGearReward;
    if (state.pendingGearReward) {
      pendingGearBtn.textContent = `🎁 เปิดหีบศาสตรา (ชั้น ${state.pendingGearReward.tier})`;
    }
  }
  if ($('sanctuary-rift-panel') && !$('sanctuary-rift-panel').hidden) {
    renderRiftPanel(state);
  }

  ctx.syncDiscoveredFromState();
  const deckSet = new Set([...START_WORDS, ...(state.collection ?? []), ...(p.words ?? [])]);
  const craftableFormulas = MASTER_FORMULAS.filter(f => f.phrase.every(w => deckSet.has(w)));
  const undiscoveredCraftable = craftableFormulas.filter(f => !ctx.isFormulaDiscovered(f.key));
  const discoveredCount = ctx.accountDiscovered.size;
  if ($('sanctuary-formula-progress')) {
    $('sanctuary-formula-progress').textContent = `ค้นพบ ${discoveredCount}/${MASTER_FORMULAS.length} สูตร`;
  }
  const insightPreview = $('sanctuary-insight-preview');
  const unlockBtn = $('sanctuary-unlock-formula-btn');
  const insightCost = 12;
  if (insightPreview) {
    if (!undiscoveredCraftable.length) {
      insightPreview.innerHTML = `<div class="insight-box complete">✦ คุณค้นพบสูตรคาถาจากคลังคำที่มีครบทุกสูตรแล้ว!</div>`;
    } else {
      const nextFormula = undiscoveredCraftable[0];
      const masked = nextFormula.phrase.map((w, i) => (i === 0 ? WORDS[w]?.label : '??')).join(' · ');
      insightPreview.innerHTML = `<div class="insight-box"><span class="insight-cat">${nextFormula.category} (${nextFormula.cost} มานา)</span><strong>เบาะแสสูตรถัดไป: ${masked}</strong><small>ยังมีสูตรจากคำที่คุณมีรอการค้นพบอีก ${undiscoveredCraftable.length} สูตร</small></div>`;
    }
  }
  if (unlockBtn) {
    const canUnlock = undiscoveredCraftable.length > 0 && p.gold >= insightCost;
    unlockBtn.disabled = !canUnlock;
    unlockBtn.textContent = !undiscoveredCraftable.length
      ? '✓ ถอดรหัสสูตรที่มีครบแล้ว'
      : p.gold < insightCost
        ? `📜 ถอดรหัสสูตรใหม่ · ทองไม่พอ (${insightCost} ทอง)`
        : `📜 ถอดรหัสสูตรใหม่ · 💰 ${insightCost} ทอง`;
  }

  p.stash ??= [];
  renderShop(state);
  renderArmory(state);

  if (!$('sanctuary-map-panel').hidden) renderTowerMap($('sanctuary-floor-map'), state);

  const activeEquipped = ctx.getEquipped();
  const cap = deckCapacity(state);
  const deckMatchesState = activeEquipped.length === p.words.length
    && activeEquipped.every(id => p.words.includes(id));
  if ($('sanctuary-deck-count')) {
    $('sanctuary-deck-count').textContent = activeEquipped.length === cap && deckMatchesState
      ? `เลือก ${activeEquipped.length} / ${cap} คำ · ✓ บันทึกแล้ว`
      : activeEquipped.length === cap
        ? `เลือก ${activeEquipped.length} / ${cap} คำ · รอบันทึก`
        : `เลือก ${activeEquipped.length} / ${cap} คำ · ยังไม่ครบ`;
  }
  renderForge(state);
  const presetsEl = $('sanctuary-deck-presets');
  if (presetsEl) {
    const presets = getSanctuaryDeckPresets(state);
    const relics = getEquippedRelics(state.player);
    const gear = getEquippedGear(state.player);
    presetsEl.innerHTML = presets.map((preset, idx) => {
      const items = Object.values(preset?.gear ?? {}).filter(Boolean).map(getGearById);
      const missing = items.filter(item => !getOwnedGear(state.player).some(entry => entry.id === item.id));
      const unavailable = missing.length ? 'ขาด ' + missing.map(item => item.name).join(' · ')
        : preset && preset.words.length !== cap ? 'จัดชุดใหม่ให้ครบ ' + cap + ' คำ' : '';
      const charms = preset?.relics?.map(id => RELIC_DRAFT_CATALOG.find(r => r.id === id)?.name).join(' · ');
      const equipment = preset?.gear ? items.map(def =>
        `<span class="item-sprite" role="img" aria-label="${escape(def.name)}" title="${escape(def.name)}" style="${itemSpriteStyle(def)}"></span>`
      ).join('') || 'ไม่มีอุปกรณ์' : '';
      const isActive = Boolean(
        preset
        && preset.words.length === activeEquipped.length
        && preset.words.every(id => activeEquipped.includes(id) && state.player.words.includes(id))
        && (!preset.gear || GEAR_SLOTS.every(slot => preset.gear[slot] === gear[slot]))
        && (!preset.relics || (preset.relics.length === relics.length && preset.relics.every(id => relics.includes(id))))
      );
      const cardsSummary = preset
        ? preset.words.map(id => escape(WORDS[id]?.label ?? id)).join(' · ')
        : 'ยังว่าง — จัดคำให้ครบแล้วกดบันทึกเพื่อสลับเด็คไวในคลิกเดียว';
      return `<article class="deck-preset-slot ${preset ? 'is-filled' : 'is-empty'} ${isActive ? 'is-active' : ''}" data-preset-slot="${idx}">
        <div class="deck-preset-head">
          <strong>${escape(preset ? preset.name : `ชุดคำด่วน #${idx + 1}`)}</strong>
          <span class="deck-preset-badge">${isActive ? '✦ ใช้งานอยู่' : preset ? `${preset.words.length} คำ` : 'ว่าง'}</span>
        </div>
        <input class="preset-name" maxlength="40" aria-label="ชื่อชุด ${idx+1}" placeholder="ตั้งชื่อชุด ${idx+1}" value="${escape(preset?.name ?? '')}">
        <p class="deck-preset-cards">${cardsSummary}</p>
        ${preset?.gear ? `<div class="preset-kit">${equipment}</div><small>${escape(charms || 'ไม่มีเครื่องราง')}</small>` : ''}
        ${unavailable ? `<small class="preset-warning">${escape(unavailable)}</small>` : ''}
        <div class="deck-preset-actions">
          ${preset ? `<button type="button" class="${isActive ? 'secondary-button' : 'primary-button'} deck-preset-btn" data-apply-preset="${idx}" ${isActive || unavailable ? 'disabled' : ''}>${isActive ? '✓ ใช้อยู่' : 'ใช้ชุดนี้'}</button>` : ''}
          <button type="button" class="secondary-button deck-preset-btn" data-save-preset="${idx}" ${activeEquipped.length !== cap ? 'disabled' : ''}>${preset ? 'บันทึกทับ' : 'บันทึกชุดนี้'}</button>
          ${preset ? `<button type="button" class="secondary-button deck-preset-btn is-danger" data-delete-preset="${idx}" aria-label="ลบชุดคำช่องที่ ${idx + 1}">ลบ</button>` : ''}
        </div>
      </article>`;
    }).join('');
  }
  const deckFiltersEl = $('sanctuary-deck-filters');
  if (deckFiltersEl && !deckFiltersEl.firstElementChild) {
    deckFiltersEl.innerHTML = cardFilterControls('deck');
  }
  const wordsEl = $('sanctuary-words');
  if (wordsEl) {
    const ownedWordIds = [...new Set([...START_WORDS, ...(state.collection ?? [])])];
    wordsEl.innerHTML = ownedWordIds.map(id => {
      const checked = activeEquipped.includes(id);
      const word = WORDS[id];
      const meta = cardMeta(id);
      const statusBadge = `<span class="equip-state-badge ${checked ? 'is-equipped' : ''}">${checked ? '✓ พกแล้ว' : 'เลือกพก'}</span>`;
      return `<button type="button" class="secondary-button equip-card playing-card word-${id} ${rarityClass(word)} ${meta.roleClass}" data-sanctuary-equip="${id}" data-filter-card="${id}" aria-pressed="${checked}" title="${word.description}">${playingCardFace(state, id, { headerRight: statusBadge })}</button>`;
    }).join('');
  }
  const deckSection = $('sanctuary-deck-section');
  if (deckSection) applyCardFilters(deckSection, state);
  if ($('sanctuary-save-deck')) {
    $('sanctuary-save-deck').disabled = activeEquipped.length !== cap;
    $('sanctuary-save-deck').textContent = activeEquipped.length === cap && deckMatchesState
      ? '✓ บันทึกชุดคำแล้ว (ปิดหน้าต่าง)'
      : 'บันทึกชุดคำที่เลือก';
  }

  const relicPanel = $('sanctuary-charm-panel');
  if (relicPanel) relicPanel.innerHTML = relicVaultMarkup(p, {
    editable: true,
    showUndiscovered: Boolean(relicPanel.querySelector('.relic-undiscovered')?.open),
  });
}

export function bindSanctuaryEvents(ctx) {
  $('elite-mode').addEventListener('change', event => {
    const state = ctx.getState();
    if (state?.phase !== 'sanctuary') return;
    state.eliteMode = event.target.checked;
    ctx.persist();
    ctx.toast(state.eliteMode ? 'เปิด Elite สำหรับห้องทั่วไปแล้ว' : 'กลับสู่โหมดปกติแล้ว');
  });
  const sanctuaryMenu = $('sanctuary-menu');
  const sanctuaryPanels = {
    shop: ['sanctuary-shop-panel', 'ร้านค้าเวทมนตร์'],
    armory: ['sanctuary-armory-panel', 'คลังอุปกรณ์'],
    forge: ['sanctuary-upgrade-panel', 'แท่นตีบวกการ์ด'],
    deck: ['sanctuary-deck-panel', 'ชุดคำ'],
    relics: ['sanctuary-charm-panel', 'คลังเครื่องราง'],
    tome: ['sanctuary-tome-panel', 'ตำรา'],
    map: ['sanctuary-map-panel', 'แผนที่หอคอย'],
    rift: ['sanctuary-rift-panel', 'รอยแยกมิติ'],
  };

  for (const [selector, iconId] of [
    ['[data-sanctuary-menu="shop"]', 'bag'], ['#sanctuary-rest-btn', 'fire'],
    ['[data-sanctuary-menu="forge"]', 'forge'], ['[data-sanctuary-menu="armory"]', 'shield'],
    ['[data-open-inventory]', 'bag'], ['[data-sanctuary-menu="deck"]', 'pair'],
    ['[data-sanctuary-menu="tome"]', 'book'], ['#sanctuary-map-open', 'map'],
  ]) {
    $('sanctuary-view').querySelector(selector)?.insertAdjacentHTML('afterbegin', icon(iconId));
  }

  for (const button of $('sanctuary-view').querySelectorAll('[data-sanctuary-menu]')) {
    button.addEventListener('click', () => {
      const [activePanel, title] = sanctuaryPanels[button.dataset.sanctuaryMenu];
      for (const [panel] of Object.values(sanctuaryPanels)) $(panel).hidden = panel !== activePanel;
      $('sanctuary-menu-title').textContent = title;
      if (activePanel === 'sanctuary-upgrade-panel') {
        forgeMaterialId = null;
        renderForge(ctx.getState());
      }
      if (activePanel === 'sanctuary-rift-panel') renderRiftPanel(ctx.getState());
      if (activePanel === 'sanctuary-map-panel') renderTowerMap($('sanctuary-floor-map'), ctx.getState());
      if (activePanel === 'sanctuary-armory-panel') {
        armoryDetailOpen = false;
        armoryFeedback = '';
        renderArmory(ctx.getState());
      }
      if (activePanel === 'sanctuary-shop-panel') {
        selectedShopItem = null;
        shopShelfScroll = 0;
        shopDialogScroll = 0;
        $('shop-receipt').textContent = '';
        renderShop(ctx.getState());
      }
      button.focus({ preventScroll: true });
      sanctuaryMenu.showModal();
      sanctuaryMenu.scrollTop = 0;
      ctx.audio.play('place');
    });
  }

  $('shop-back-to-catalog').addEventListener('click', () => {
    const previous = selectedShopItem;
    selectedShopItem = null;
    $('shop-receipt').textContent = '';
    renderShop(ctx.getState());
    sanctuaryMenu.scrollTop = shopDialogScroll;
    const item = Array.from($('sanctuary-shop-list').querySelectorAll('[data-shop-choice]'))
      .find(button => button.dataset.shopChoice === previous);
    (item ?? $('shop-search')).focus({ preventScroll: Boolean(item) });
  });

  $('shop-search').addEventListener('input', () => {
    selectedShopItem = null;
    shopShelfScroll = 0;
    $('shop-receipt').textContent = '';
    renderShop(ctx.getState());
  });
  $('shop-categories').addEventListener('click', event => {
    const button = event.target.closest('[data-shop-category]');
    if (!button || button.dataset.shopCategory === shopCategory) return;
    shopCategory = button.dataset.shopCategory;
    selectedShopItem = null;
    shopShelfScroll = 0;
    $('shop-receipt').textContent = '';
    renderShop(ctx.getState());
  });
  $('sanctuary-shop-list').addEventListener('click', event => {
    const button = event.target.closest('[data-shop-choice]');
    if (!button || button.dataset.shopChoice === selectedShopItem) return;
    shopShelfScroll = $('sanctuary-shop-list').scrollTop;
    shopDialogScroll = sanctuaryMenu.scrollTop;
    selectedShopItem = button.dataset.shopChoice;
    $('shop-receipt').textContent = '';
    renderShop(ctx.getState());
    if (shopViewport?.matches) sanctuaryMenu.scrollTop = 0;
    $('shop-item-name').focus({ preventScroll: true });
    ctx.audio.play('place');
  });
  $('shop-buy-btn').addEventListener('click', event => {
    const button = event.currentTarget;
    const state = ctx.getState();
    const itemKey = button.dataset.shopItem;
    if (button.disabled || !itemKey || state?.phase !== 'sanctuary') return;
    selectedShopItem = itemKey;
    const receipt = $('shop-receipt');
    if (selectedShopItem.startsWith('gear:')) {
      const gearId = selectedShopItem.slice(5);
      try {
        const result = buyGearItem(state, gearId);
        ctx.setState(result.state);
        ctx.persist();
        ctx.audio.play('coin');
        selectedArmoryGearId = gearId;
        renderSanctuary(ctx);
        ctx.updateInventoryBadge();
        receipt.textContent = result.autoEquipped
          ? `ซื้อ “${result.gear.name}” แล้ว · สวมใส่เข้าช่อง${GEAR_SLOT_LABELS[result.gear.slot]}ทันที`
          : `ซื้อ “${result.gear.name}” แล้ว · เก็บเข้าคลังอุปกรณ์`;
        if (button.disabled) $('shop-item-name').focus({ preventScroll: true });
        for (const id of ['sanctuary-shop-gold', 'sanctuary-gold-pill', 'armory-gold']) {
          queueFxClassRestart($(id), ['gold-balance-flash'], 'gold-balance-flash');
        }
      } catch (error) {
        receipt.textContent = error.message;
      }
      return;
    }
    const item = SHOP_ITEMS[selectedShopItem];
    try {
      const next = buyShopItem(state, item.id);
      const storage = next.player.items.length > state.player.items.length ? 'เข็มขัด' : 'คลังสำรอง';
      ctx.setState(next);
      ctx.persist();
      ctx.audio.play('coin');
      renderSanctuary(ctx);
      ctx.updateInventoryBadge();
      receipt.textContent = `ซื้อ “${item.name}” แล้ว · เก็บใน${storage}`;
      if (button.disabled) $('shop-item-name').focus({ preventScroll: true });
      for (const id of ['sanctuary-shop-gold', 'sanctuary-gold-pill']) {
        queueFxClassRestart($(id), ['gold-balance-flash'], 'gold-balance-flash');
      }
    } catch (error) {
      receipt.textContent = error.message;
    }
  });

  armoryViewport?.addEventListener('change', () => {
    if (sanctuaryMenu.open && !$('sanctuary-armory-panel').hidden) renderArmory(ctx.getState());
  });
  $('sanctuary-armory-panel')?.addEventListener('click', event => {
    const state = ctx.getState();
    if (!state || state.phase !== 'sanctuary') return;

    if (event.target.closest('#armory-back-to-vault')) {
      armoryDetailOpen = false;
      renderArmory(state);
      ($(`armory-vault-${selectedArmoryGearId}`) ?? $('armory-vault-title')).focus();
      return;
    }

    const filterBtn = event.target.closest('[data-armory-filter], [data-armory-browse]');
    if (filterBtn) {
      armorySlotFilter = filterBtn.dataset.armoryFilter ?? filterBtn.dataset.armoryBrowse;
      armoryDetailOpen = false;
      $('armory-vault-list').scrollTop = 0;
      renderArmory(state);
      if (filterBtn.dataset.armoryBrowse) $('armory-vault-title').focus();
      return;
    }

    const selectBtn = event.target.closest('[data-armory-select]');
    if (selectBtn) {
      selectedArmoryGearId = selectBtn.dataset.armorySelect;
      armoryDetailOpen = true;
      armoryFeedback = '';
      preserveFocus(() => renderArmory(state));
      if (armoryViewport?.matches) {
        $('armory-item-name').focus({ preventScroll: true });
        sanctuaryMenu.scrollTop = 0;
      }
      ctx.audio.play('place');
      return;
    }

    const unequipSlotBtn = event.target.closest('[data-armory-unequip]');
    if (unequipSlotBtn) {
      const slot = unequipSlotBtn.dataset.armoryUnequip;
      try {
        const next = unequipGearItem(state, slot);
        ctx.setState(next);
        ctx.persist();
        ctx.audio.play('clear');
        armoryFeedback = `ถอด${GEAR_SLOT_LABELS[slot]}ออกแล้ว`;
        renderSanctuary(ctx);
      } catch (error) {
        armoryFeedback = error.message;
        renderArmory(state);
      }
      return;
    }

    const equipToggle = event.target.closest('#armory-equip-btn');
    if (equipToggle && selectedArmoryGearId) {
      const def = getGearById(selectedArmoryGearId);
      if (!def) return;
      try {
        const action = equipToggle.dataset.armoryAction;
        const next = action === 'unequip'
          ? unequipGearItem(state, def.slot)
          : equipGearItem(state, def.id);
        ctx.setState(next);
        ctx.persist();
        ctx.audio.play(action === 'unequip' ? 'clear' : 'place');
        armoryFeedback = action === 'unequip'
          ? `ถอด “${def.name}” ออกแล้ว`
          : `สวมใส่ “${def.name}” เข้าช่อง${GEAR_SLOT_LABELS[def.slot]}แล้ว`;
        renderSanctuary(ctx);
      } catch (error) {
        armoryFeedback = error.message;
        renderArmory(state);
      }
      return;
    }

    const refineBtn = event.target.closest('#armory-refine-btn');
    if (refineBtn && !refineBtn.disabled && selectedArmoryGearId) {
      try {
        const res = refineGearItem(state, selectedArmoryGearId);
        const def = getGearById(selectedArmoryGearId);
        ctx.setState(res.state);
        ctx.persist();
        ctx.audio.play(res.failed ? 'invalid' : 'forge');
        armoryFeedback = res.failed
          ? `ตีบวก “${def.name}” เป็น +${res.attemptedRefine} พลาด · คงระดับ +${res.newRefine}`
          : `ตีบวก “${def.name}” สำเร็จ! ระดับใหม่ +${res.newRefine}`;
        renderSanctuary(ctx);
        ctx.updateInventoryBadge();
      } catch (error) {
        armoryFeedback = error.message;
        renderArmory(state);
      }
      return;
    }

    const sellBtn = event.target.closest('#armory-sell-btn');
    if (sellBtn && selectedArmoryGearId) {
      const def = getGearById(selectedArmoryGearId);
      try {
        const res = sellGearItem(state, selectedArmoryGearId);
        ctx.setState(res.state);
        ctx.persist();
        ctx.audio.play('coin');
        selectedArmoryGearId = null;
        armoryDetailOpen = false;
        armoryFeedback = `ขายคืน “${def?.name ?? res.gearId}” รับ +${res.goldGained} ทอง`;
        renderSanctuary(ctx);
        ctx.updateInventoryBadge();
        if (armoryViewport?.matches) $('armory-vault-title').focus();
      } catch (error) {
        armoryFeedback = error.message;
        renderArmory(state);
      }
      return;
    }

    const salvageBtn = event.target.closest('#armory-salvage-btn');
    if (salvageBtn && !salvageBtn.disabled && selectedArmoryGearId) {
      const def = getGearById(selectedArmoryGearId);
      try {
        const res = salvageGearItem(state, selectedArmoryGearId);
        const matName = SHOP_ITEMS[res.materialId]?.name ?? res.materialId;
        ctx.setState(res.state);
        ctx.persist();
        ctx.audio.play('forge');
        selectedArmoryGearId = null;
        armoryDetailOpen = false;
        armoryFeedback = `ย่อย “${def?.name ?? res.gearId}” ได้รับ ${matName} ×${res.count} เก็บเข้าคลังสำรองแล้ว`;
        renderSanctuary(ctx);
        ctx.updateInventoryBadge();
        if (armoryViewport?.matches) $('armory-vault-title').focus();
      } catch (error) {
        armoryFeedback = error.message;
        renderArmory(state);
      }
    }
  });

  const forgeStage = $('forge-stage');
  $('forge-find-card').addEventListener('click', () => $('forge-library-title').focus());
  $('sanctuary-upgrade-list').addEventListener('click', event => {
    const choice = event.target.closest('[data-forge-word]');
    if (!choice || forgeImpactTimer || choice.dataset.forgeWord === forgeWord) return;
    forgeWord = choice.dataset.forgeWord;
    forgeMaterialId = null;
    forgeResult = null;
    forgeStage.classList.remove('is-striking');
    preserveFocus(() => renderForge(ctx.getState()));
    if (event.detail && $('forge-find-card').getClientRects().length) $('forge-word-name').focus();
  });

  $('forge-material-select').addEventListener('change', event => {
    if (forgeImpactTimer) return;
    forgeMaterialId = event.currentTarget.value || null;
    renderForge(ctx.getState());
  });

  $('forge-upgrade-btn').addEventListener('click', event => {
    const button = event.currentTarget;
    const state = ctx.getState();
    if (forgeImpactTimer || button.disabled || state?.phase !== 'sanctuary') return;
    try {
      forgeResult = upgradeWordCard(state, forgeWord, 'stat', { materialId: forgeMaterialId });
      forgeMaterialId = null;
      ctx.setState(forgeResult.state);
      ctx.persist();
      const reveal = () => {
        forgeImpactTimer = 0;
        ctx.audio.play(forgeResult.failed ? 'invalid' : 'forge');
        renderSanctuary(ctx);
        ctx.updateInventoryBadge();
        if (button.disabled) $('forge-word-name').focus({ preventScroll: true });
      };
      if (document.body.classList.contains('reduced-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        reveal();
      } else {
        forgeStage.dataset.outcome = 'pending';
        $('forge-result').dataset.outcome = 'pending';
        $('forge-result').textContent = 'กำลังตีบวก…';
        $('forge-material-select').disabled = true;
        button.setAttribute('aria-disabled', 'true');
        queueFxClassRestart(forgeStage, ['is-striking'], 'is-striking');
        forgeImpactTimer = setTimeout(reveal, 230);
      }
    } catch (error) {
      $('forge-result').textContent = error.message;
      $('forge-result').dataset.outcome = 'fail';
    }
  });

  $('sanctuary-rift-panel')?.addEventListener('click', event => {
    const state = ctx.getState();
    if (!state || state.phase !== 'sanctuary') return;
    const modeBtn = event.target.closest('[data-rift-mode]');
    if (modeBtn) {
      setRiftMode(modeBtn.dataset.riftMode);
      renderRiftPanel(state);
      ctx.audio.play('place');
      return;
    }
    const tierBtn = event.target.closest('[data-rift-tier]');
    if (tierBtn) {
      selectedRiftTier = Number(tierBtn.dataset.riftTier);
      preserveFocus(() => renderRiftPanel(state));
      ctx.audio.play('place');
      return;
    }
    const compassBtn = event.target.closest('[data-gear-compass]');
    if (compassBtn && !compassBtn.disabled) {
      const slot = compassBtn.dataset.gearCompass || null;
      gearCompassSlot = gearCompassSlot === slot ? null : slot;
      preserveFocus(() => renderRiftPanel(state));
      ctx.audio.play('place');
      return;
    }
    const orbBtn = event.target.closest('[data-gear-instability]');
    if (orbBtn && !orbBtn.disabled) {
      gearInstability = !gearInstability;
      preserveFocus(() => renderRiftPanel(state));
      ctx.audio.play('place');
    }
  });

  sanctuaryMenu.addEventListener('close', () => {
    const state = ctx.getState();
    if (state?.phase === 'sanctuary' && typeof ctx.syncSanctuaryEquipped === 'function') {
      ctx.syncSanctuaryEquipped({ requireComplete: false, notifyInvalid: false });
    }
    if (!forgeImpactTimer && !forgeStage.classList.contains('is-striking')) return;
    clearTimeout(forgeImpactTimer);
    forgeImpactTimer = 0;
    forgeStage.classList.remove('is-striking');
    if (ctx.getState()?.phase === 'sanctuary') {
      renderSanctuary(ctx);
      ctx.updateInventoryBadge();
    }
  });

  $('sanctuary-rest-btn')?.addEventListener('click', () => {
    try {
      ctx.setState(restAtSanctuary(ctx.getState()));
      ctx.persist();
      ctx.audio.play('rest');
      ctx.toast('พักที่กองไฟแล้ว · HP และมานาเต็ม');
      renderSanctuary(ctx);
      $('sanctuary-next-room-btn').focus({ preventScroll: true });
    } catch (error) { ctx.toast(error.message); }
  });


  $('sanctuary-unlock-formula-btn')?.addEventListener('click', () => {
    const state = ctx.getState();
    if (!state?.player) return;
    const insightCost = 12;
    if ((state.player.gold ?? 0) < insightCost) {
      ctx.toast(`ทองไม่พอ · ต้องใช้ ${insightCost} ทอง`);
      return;
    }
    const deckSet = new Set([...START_WORDS, ...(state.collection ?? []), ...(state.player.words ?? [])]);
    const nextFormula = MASTER_FORMULAS.find(f => f.phrase.every(w => deckSet.has(w)) && !ctx.isFormulaDiscovered(f.key));
    if (!nextFormula) {
      ctx.toast('ค้นพบสูตรจากคำที่มีครบทั้งหมดแล้ว');
      return;
    }
    state.player.gold -= insightCost;
    const parsed = parseSpell(nextFormula.phrase, Object.keys(WORDS));
    if (parsed?.ok) ctx.recordFormulaDiscovery(parsed, true);
    ctx.persist();
    ctx.saveAccountDiscovered();
    ctx.audio.play('discover');
    renderSanctuary(ctx);
    for (const id of ['gold-value', 'sanctuary-shop-gold', 'sanctuary-gold-pill', 'rpg-resource']) {
      const el = $(id);
      if (el) queueFxClassRestart(el, ['gold-balance-flash'], 'gold-balance-flash');
    }
    ctx.toast(`📜 ปราชญ์ถอดรหัสสูตรสำเร็จ: “${nextFormula.expression}” (${nextFormula.cost} มานา) บันทึกเข้าตำราแล้ว!`);
  });

  $('sanctuary-open-grimoire-btn').addEventListener('click', () => {
    sanctuaryMenu.close();
    const trigger = $('sanctuary-view').querySelector('[data-sanctuary-menu="tome"]');
    trigger.focus();
    ctx.openTools('tome');
  });

  $('sanctuary-deck-presets')?.addEventListener('click', event => {
    const saveBtn = event.target.closest('[data-save-preset]');
    if (saveBtn) {
      const slot = Number(saveBtn.dataset.savePreset);
      try {
        const name = saveBtn.closest('[data-preset-slot]').querySelector('.preset-name').value;
        const next = saveSanctuaryDeckPreset(ctx.getState(), slot, ctx.getEquipped(), name);
        ctx.setState(next);
        ctx.setEquipped([...next.player.words]);
        ctx.persist();
        ctx.audio.play('place');
        const saved = getSanctuaryDeckPresets(next)[slot];
        ctx.toast(`💾 บันทึก “${saved?.name ?? `ชุดคำ #${slot + 1}`}” แล้ว`);
        renderSanctuary(ctx);
      } catch (error) { ctx.toast(error.message); }
      return;
    }
    const applyBtn = event.target.closest('[data-apply-preset]');
    if (applyBtn) {
      const slot = Number(applyBtn.dataset.applyPreset);
      try {
        const next = applySanctuaryDeckPreset(ctx.getState(), slot);
        ctx.setState(next);
        ctx.setEquipped([...next.player.words]);
        ctx.persist();
        ctx.audio.play('place');
        const applied = getSanctuaryDeckPresets(next)[slot];
        ctx.toast(`⚡ สลับเป็น “${applied?.name ?? `ชุดคำ #${slot + 1}`}” พร้อมลุยทันที`);
        renderSanctuary(ctx);
      } catch (error) { ctx.toast(error.message); }
      return;
    }
    const delBtn = event.target.closest('[data-delete-preset]');
    if (delBtn) {
      const slot = Number(delBtn.dataset.deletePreset);
      try {
        const next = deleteSanctuaryDeckPreset(ctx.getState(), slot);
        ctx.setState(next);
        ctx.persist();
        ctx.audio.play('clear');
        ctx.toast(`🗑 ล้างชุดคำด่วนช่องที่ ${slot + 1} แล้ว`);
        renderSanctuary(ctx);
      } catch (error) { ctx.toast(error.message); }
    }
  });

  $('sanctuary-save-deck')?.addEventListener('click', () => {
    try {
      const next = updateSanctuaryLoadout(ctx.getState(), ctx.getEquipped());
      ctx.setState(next);
      ctx.setEquipped([...next.player.words]);
      ctx.persist();
      ctx.audio.play('place');
      ctx.toast('📖 บันทึกชุดคำประจำตัวเรียบร้อยแล้ว');
      renderSanctuary(ctx);
      if (sanctuaryMenu.open) sanctuaryMenu.close();
    } catch (error) { ctx.toast(error.message); }
  });
}
