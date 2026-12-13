import {
  ENEMIES,
  getFloorInfo,
  getSanctuaryCheckpoints,
  getSanctuaryContinueRoom,
  isSanctuaryFloorUnlocked,
} from '../run.js';
import { icon } from '../icons.js';
import { escape, preserveFocus, restLocationLabel } from './dom.js';

const zoneOf = floor => Math.floor((floor - 1) / 10);
const checkpointNumber = key => typeof key === 'number' ? key : Number(key.replace(/^(pre|post)/, ''));
const legacyCheckpoints = { 4: 5, 9: 'pre10', 14: 15, 19: 'pre20' };

export function renderTowerMap(root, state, busy = false) {
  if (!root || !state?.rooms?.length) return;
  const atRest = state.phase === 'sanctuary';
  const currentRest = legacyCheckpoints[state.sanctuaryFloor] ?? state.sanctuaryFloor ?? 5;
  const currentRoom = getFloorInfo(state.room, state.rooms.length);
  const highest = Math.max(state.highestRoom ?? 0, state.room);
  const nextIndex = atRest ? getSanctuaryContinueRoom(state) : state.room;
  const nextRoom = getFloorInfo(nextIndex, state.rooms.length);
  const cleared = new Set(state.clearedRooms ?? []);
  const rewardedBosses = new Set(state.rewardedBossRooms ?? []);
  const floors = new Map();
  const lastFloor = getFloorInfo(state.rooms.length - 1, state.rooms.length).floor;
  const zoneCount = zoneOf(lastFloor) + 1;

  state.rooms.forEach((enemies, index) => {
    const info = getFloorInfo(index, state.rooms.length);
    if (!floors.has(info.floor)) floors.set(info.floor, []);
    floors.get(info.floor).push({ index, info, enemies });
  });

  const checkpoints = getSanctuaryCheckpoints(state);
  // The battle map also exposes the final post-boss stop when the run unlocks it.
  const finalStop = `post${lastFloor}`;
  if ((!atRest && state.rooms.length > 6) || (atRest && currentRest === finalStop)) checkpoints.push(finalStop);

  const position = `${state.seed}:${state.phase}:${state.room}:${currentRest}:${state.rift?.tier ?? ''}`;
  if (root.dataset.mapPosition !== position) {
    root.dataset.mapPosition = position;
    root.dataset.mapZone = String(zoneOf(nextRoom.floor));
    root.dataset.mapTarget = `floor-${nextRoom.floor}`;
  }
  const zone = Number(root.dataset.mapZone);
  const stops = [];
  for (const [floor, rooms] of floors) {
    if (zoneOf(floor) !== zone) continue;
    stops.push({
      id: `floor-${floor}`, order: floor,
      label: rooms[0].info.displayName.startsWith('บอส') ? `บอสชั้น ${floor}` : `ชั้น ${floor}`,
      rooms,
      current: !atRest && !state.rift && currentRoom.floor === floor,
      unlocked: rooms.some(({ index }) => index <= highest || cleared.has(index)),
      done: rooms.every(({ index }) => cleared.has(index)),
    });
  }
  for (const key of checkpoints) {
    const floor = checkpointNumber(key);
    if (zoneOf(floor) !== zone) continue;
    const order = typeof key === 'number' ? floor : key.startsWith('pre') ? floor - .25 : floor + .25;
    stops.push({ id: `rest-${key}`, order, key, label: restLocationLabel(key),
      current: atRest && currentRest === key, unlocked: isSanctuaryFloorUnlocked(state, key) });
  }
  stops.sort((left, right) => left.order - right.order);
  const selected = stops.find(stop => stop.id === root.dataset.mapTarget)
    ?? stops.findLast(stop => stop.unlocked)
    ?? stops[0];

  const currentLocation = atRest ? restLocationLabel(currentRest) : state.rift
    ? `รอยแยกชั้น ${state.rift.tier} · ด่าน ${state.rift.stage + 1}/3` : currentRoom.displayName;
  const farthest = Math.max(highest, ...cleared);
  const routeHint = atRest && !cleared.has(nextIndex)
    ? `<button type="button" data-map-next>ทางไปต่อ · ${nextRoom.displayName} ${icon('arrow')}</button>`
    : `<p>เปิดถึงชั้น ${getFloorInfo(farthest, state.rooms.length).floor}</p>`;
  const zones = Array.from({ length: zoneCount }, (_, index) => {
    const start = index * 10 + 1;
    const end = Math.min((index + 1) * 10, lastFloor);
    return `<option value="${index}" ${index === zone ? 'selected' : ''}>ชั้น ${start}–${end}</option>`;
  }).join('');
  const stopButtons = stops.map((stop, index) => {
    const row = Math.floor(index / 3);
    const column = row % 2 ? 3 - index % 3 : 1 + index % 3;
    const trail = index % 3 === 2 ? 'up' : row % 2 ? 'left' : 'right';
    const rest = stop.rooms ? '' : String(stop.key);
    const shortLabel = rest.startsWith('pre') ? 'ก่อนบอส' : rest.startsWith('post') ? 'หลังบอส' : rest ? 'จุดพัก' : stop.label;
    const status = stop.current ? 'อยู่ที่นี่' : stop.done ? 'ผ่านแล้ว' : stop.unlocked ? 'ไปได้' : 'ล็อก';
    const style = stop.current ? 'current' : stop.done ? 'done' : stop.unlocked ? 'open' : 'locked';
    return `<li style="grid-row:${Math.ceil(stops.length / 3) - row};grid-column:${column}" data-trail="${trail}">
      <button type="button" aria-label="${stop.label} · ${status}" title="${stop.label}" id="${root.id}-${stop.id}" data-map-destination="${stop.id}" data-status="${style}"
      aria-pressed="${stop === selected}" ${stop.current ? 'aria-current="location"' : ''}>
      ${icon(stop.rooms ? (stop.rooms[0].info.isBoss ? 'sword' : 'map') : 'fire')}
      <span><strong>${shortLabel}</strong><small>${status}</small></span>
    </button></li>`;
  }).join('');

  if (!selected) return;
  const destinations = selected.rooms ? selected.rooms.map(({ index, info, enemies }) => {
    const done = cleared.has(index);
    const current = !atRest && !state.rift && index === state.room;
    const unlocked = index <= highest || done;
    const isNext = atRest && index === nextIndex && !done;
    const status = current ? 'ห้องปัจจุบัน' : done ? 'เล่นซ้ำ' : isNext ? 'ทางไปต่อ' : unlocked ? 'เข้าห้อง' : 'ล็อก';
    const names = unlocked ? enemies.map(kind => ENEMIES[kind]?.name ?? kind).join(' · ') : 'ผ่านห้องก่อนหน้าเพื่อเปิด';
    const detail = info.isBoss && rewardedBosses.has(index) ? ' · รับการ์ดแล้ว' : '';
    return `<button type="button" class="tower-room-action${info.isBoss ? ' is-boss' : ''}" data-revisit-room="${index}"
      data-status="${current ? 'current' : done ? 'done' : unlocked ? 'open' : 'locked'}" ${current ? 'aria-current="step"' : ''} ${unlocked && !busy ? '' : 'disabled'}>
      ${icon(info.isBoss ? 'sword' : 'map')}
      <span><strong>${info.displayName}</strong><small>${escape(names + detail)}</small></span>
      <span class="tower-map-state">${status}</span>
    </button>`;
  }).join('') : `${selected.current ? '<p class="tower-map-rest-note">คุณอยู่ที่จุดพักนี้</p>' : ''}
    ${selected.unlocked ? '' : '<p class="tower-map-rest-note">ผ่านด่านก่อนถึงจุดพักนี้เพื่อปลดล็อก</p>'}
    ${selected.current ? '' : `<button type="button" class="primary-button" data-enter-sanctuary="${selected.key}" ${selected.unlocked && !busy ? '' : 'disabled'}>${selected.unlocked ? 'เดินทาง' : 'จุดพักยังล็อก'}</button>`}`;
  const hasReplay = selected.rooms?.some(({ index }) => cleared.has(index));
  const replayNote = atRest ? 'ทองและ EXP 20% · บอสไม่ดรอปการ์ดคำซ้ำ · ชนะแล้วกลับจุดพัก'
    : 'ทองและ EXP 20% · บอสไม่ดรอปการ์ดคำซ้ำ';

  root.innerHTML = `<div class="tower-map-banner">
    <div><span>ตำแหน่งปัจจุบัน</span><strong>${currentLocation}</strong></div>
    ${routeHint}
  </div>
  <div class="tower-map-workspace">
    <div class="tower-map-route">
      <label for="${root.id}-zone">ช่วงชั้น</label>
      <select id="${root.id}-zone" data-map-zone-select>${zones}</select>
      <ol class="tower-map-stops" aria-label="ชั้นและจุดพัก">${stopButtons}</ol>
    </div>
    <section class="tower-map-destination" aria-labelledby="${root.id}-selected-title">
      <button class="secondary-button small-button tower-map-back" type="button" data-map-back>กลับไปเลือกชั้น</button>
      <h3 id="${root.id}-selected-title" tabindex="-1">${selected.label}</h3>
      <div class="tower-map-actions">${destinations}</div>
      ${hasReplay ? `<p class="tower-map-replay">${replayNote}</p>` : ''}
    </section>
  </div>`;

  root.onchange = event => {
    if (!event.target.matches('[data-map-zone-select]')) return;
    root.dataset.mapZone = event.target.value;
    delete root.dataset.mapTarget;
    preserveFocus(() => renderTowerMap(root, state, busy));
  };
  root.onclick = event => {
    if (event.target.closest('[data-map-back]')) {
      root.querySelector('[data-map-destination][aria-pressed="true"]').focus();
      return;
    }
    const next = event.target.closest('[data-map-next]');
    const button = event.target.closest('[data-map-destination]');
    if (!button && !next) return;
    if (next) root.dataset.mapZone = String(zoneOf(nextRoom.floor));
    root.dataset.mapTarget = next ? `floor-${nextRoom.floor}` : button.dataset.mapDestination;
    preserveFocus(() => renderTowerMap(root, state, busy));
    const back = root.querySelector('[data-map-back]');
    if (next || getComputedStyle(back).display !== 'none') {
      root.querySelector('.tower-map-destination h3').focus({ preventScroll: true });
      back.parentElement.scrollIntoView({ block: 'start' });
    }
  };
}
