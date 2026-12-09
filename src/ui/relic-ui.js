import { MAX_RELIC_SLOTS, RELIC_DRAFT_CATALOG, getEquippedRelics } from '../run.js';
import { escape } from './dom.js';

const byId = new Map(RELIC_DRAFT_CATALOG.map(relic => [relic.id, relic]));

export const relicEmblemPosition = relic => (relic.dropFloor / 10 - 1) * 100 / 9;

function relicItem(relic) {
  const x = relicEmblemPosition(relic);
  return `
    <div class="relic-entry-content">
      <span class="relic-emblem" aria-hidden="true" style="--relic-x:${x}%"></span>
      <div><strong>${escape(relic.name)}</strong><span class="relic-origin">บอสชั้น ${relic.dropFloor}</span></div>
    </div>
    <p>${escape(relic.summary)}</p>`;
}

export function relicVaultMarkup(player, { editable = false, showUndiscovered = false } = {}) {
  const owned = new Set(player.relics ?? []);
  const equipped = getEquippedRelics(player);
  const stored = RELIC_DRAFT_CATALOG.filter(relic => owned.has(relic.id) && !equipped.includes(relic.id));
  const undiscovered = RELIC_DRAFT_CATALOG.filter(relic => !owned.has(relic.id));
  const full = equipped.length >= MAX_RELIC_SLOTS;
  const slots = Array.from({ length: MAX_RELIC_SLOTS }, (_, index) => {
    const relic = byId.get(equipped[index]);
    if (!relic) return `<div class="relic-slot is-empty"><span>ช่อง ${index + 1}</span><strong>ว่าง</strong></div>`;
    const remove = editable ? `<button type="button" class="secondary-button" data-unequip-relic="${relic.id}" aria-label="ถอด ${escape(relic.name)}">ถอด</button>` : '';
    return `<article class="relic-slot is-equipped" data-equipped-relic="${relic.id}"><span class="relic-slot-label">ช่อง ${index + 1} · ทำงานอยู่</span>${relicItem(relic)}${remove}</article>`;
  }).join('');
  const storedItems = stored.map(relic => {
    const action = editable ? `<button type="button" class="primary-button" data-equip-relic="${relic.id}" aria-label="สวม ${escape(relic.name)}" ${full ? 'disabled' : ''}>สวมใส่</button>` : '';
    return `<article class="relic-entry" data-relic-card="${relic.id}">${relicItem(relic)}${action}</article>`;
  }).join('');

  return `
    <div class="relic-vault">
      <section class="relic-vault-panel">
        <header class="relic-vault-heading"><h3>เครื่องรางที่สวม</h3><span>${equipped.length}/${MAX_RELIC_SLOTS} ช่อง</span></header>
        <div class="relic-slots">${slots}</div>
      </section>
      <section class="relic-vault-panel">
        <header class="relic-vault-heading"><h3>ในคลัง</h3><span>พบ ${owned.size}/${RELIC_DRAFT_CATALOG.length} ชิ้น</span></header>
        ${storedItems ? `<div class="relic-entries">${storedItems}</div>` : '<p class="relic-note">ไม่มีเครื่องรางเก็บในคลัง</p>'}
        ${editable && full && stored.length ? '<p class="relic-note">ถอดเครื่องรางหนึ่งชิ้นก่อนสวมชิ้นใหม่</p>' : ''}
        ${!editable ? '<p class="relic-note">สวมใส่และถอดเครื่องรางได้ที่ชั้นพัก</p>' : ''}
        ${undiscovered.length ? `<details class="relic-undiscovered" ${showUndiscovered ? 'open' : ''}>
          <summary>ยังไม่พบ ${undiscovered.length} ชิ้น</summary>
          <div class="relic-entries">${undiscovered.map(relic => `<article class="relic-entry is-undiscovered" data-relic-card="${relic.id}">${relicItem(relic)}</article>`).join('')}</div>
        </details>` : ''}
      </section>
    </div>`;
}
