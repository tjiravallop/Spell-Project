import { ENEMIES, getFloorInfo, FLOOR100_BOSS_ROOM } from '../run.js';
import { towerBackgroundKey, loadTowerBackground, drawTowerAmbient } from '../tower-backgrounds.js';
import { RARITIES } from '../words.js';
import { $ } from './dom.js';

const defeatKey = 'spell-foundry.defeats.v1';

export function loadDefeats() {
  try {
    const saved = JSON.parse(localStorage.getItem(defeatKey) || '{}');
    return Object.fromEntries(Object.entries(saved).filter(([kind, value]) =>
      Object.hasOwn(ENEMIES, kind) && Number.isSafeInteger(value) && value > 0));
  } catch {
    return {};
  }
}

export function recordDefeats(counts, enemies, events) {
  const defeated = new Set();
  for (const event of events) {
    if (event.type !== 'damage' || !event.killed || defeated.has(event.target)) continue;
    const enemy = enemies.find(entry => entry.id === event.target);
    if (!enemy) continue;
    defeated.add(enemy.id);
    counts[enemy.kind] = (counts[enemy.kind] ?? 0) + 1;
  }
  if (defeated.size) {
    try { localStorage.setItem(defeatKey, JSON.stringify(counts)); } catch { /* Keep session totals. */ }
  }
}

function drawDummy(ctx) {
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  rect('#885136', 67, 23, 10, 89);
  rect('#de9e56', 69, 23, 4, 88);
  rect('#8f5034', 28, 53, 88, 9);
  rect('#ecb766', 28, 53, 88, 3);
  rect('#81502d', 46, 108, 52, 7);
  rect('#ffd788', 57, 10, 30, 25);
  rect('#532845', 62, 19, 5, 6);
  rect('#532845', 77, 19, 5, 6);
  for (const [radius, color] of [[26, '#45192f'], [24, '#d84b3b'], [18, '#ffe8ae'], [12, '#d84b3b'], [6, '#ffe8ae']]) {
    for (let y = -radius; y < radius; y += 2) {
      const dx = Math.round(Math.sqrt(radius * radius - y * y));
      rect(color, 72 - dx, 64 + y, dx * 2, 2);
    }
  }
}

const bossColors = ['#ff7644', '#67daff', '#f3ac4f', '#a99bff', '#fa8be1', '#ff5028', '#ffee68', '#54e4bc', '#ee5087', '#ffe9a3'];
const bossRooms = [
  'เตาหลอมคัมภีร์', 'ระเบียงพายุ', 'บัลลังก์อักขระ', 'โถงกระจกจันทรา', 'กี่ทอชะตา',
  'ใจกลางภูเขาไฟ', 'วิหารอัสนี', 'วิหารจมสมุทร', 'ปราสาทเนเธอร์', 'บัลลังก์สุริยคราส',
];
const rarityColors = { common: '#eee4c0', rare: '#4edaff', special: '#64f4ad', epic: '#c989ff', legendary: '#ffbd43' };

export function bossEntrance(state) {
  if (state.phase !== 'battle' || state.turn !== 1 || state.rift) return null;
  const info = getFloorInfo(state.room, state.rooms.length);
  const key = towerBackgroundKey(info);
  if (!key?.startsWith('boss-')) return null;
  const floor = info.floor;
  const index = floor / 10 - 1;
  // Floor 80 starts with four tentacles, before the main body appears.
  const actor = floor === 80 ? 'abyssal_cthulhu' : state.enemies.find(e => ENEMIES[e.kind].isBoss)?.kind;
  return actor ? { actor, floor, key, room: bossRooms[index], color: bossColors[index] } : null;
}

// A broken ellipse stays on the floor, below the portrait's feet.
function drawSeal(ctx, color, seconds) {
  ctx.save();
  const spread = Math.min(1, seconds / .54);
  const radius = 80 - 33 * (1 - spread) ** 2;
  const glow = ctx.createRadialGradient(160, 100, 12, 160, 100, 106);
  glow.addColorStop(0, color + '88');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 320, 180);
  for (let i = 0; i < 160; i++) {
    const angle = i * Math.PI / 80 + seconds * .42;
    const x = Math.round(160 + Math.cos(angle) * radius);
    const y = Math.round(155 + Math.sin(angle) * 10);
    ctx.fillStyle = i % 8 ? color : '#fff1ca';
    ctx.globalAlpha = i % 8 ? .64 : .95;
    if (i % 8 !== 7) ctx.fillRect(x, y, 3, 1);
    if (i % 8 === 0) ctx.fillRect(x + 1, y - 1, 1, 3);
  }
  ctx.restore();
}

export function createEncounterArt(battlefield, settings) {
  const dialog = $('encounter-reveal');
  const art = $('reveal-art');
  const visible = new Set();
  let timer;
  let lastEntrance;
  let frameTimer;
  let sceneFrame;
  const bounds = new Map();
  const scratch = document.createElement('canvas');
  scratch.width = 320;
  scratch.height = 200;
  const buffer = scratch.getContext('2d', { willReadFrequently: true });

  // Measure the idle pose once. Keep the same framing throughout an attack.
  function portraitBounds(kind) {
    if (!bounds.has(kind)) {
      const { width, height } = scratch;
      const pixels = buffer.getImageData(0, 0, width, height).data;
      let left = width, right = 0, top = height, bottom = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (!pixels[i + 3]) continue;
        const x = (i / 4) % width;
        const y = Math.floor(i / 4 / width);
        left = Math.min(x, left);
        top = Math.min(y, top);
        right = Math.max(x, right);
        bottom = Math.max(y, bottom);
      }
      bounds.set(kind, { x: (left + right) / 2, bottom, width: right - left + 1, height: bottom - top + 1 });
    }
    return bounds.get(kind);
  }

  function drawPortrait(canvas, kind, time = 0) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!kind) return drawDummy(ctx);
    const gear = ENEMIES[kind].isGearRiftBoss;
    const state = { room: FLOOR100_BOSS_ROOM, rift: gear ? { type: 'gear' } : null };
    const frame = Math.floor(time / 190);
    const showcase = canvas.closest('.bestiary-card')?.querySelector('.monster-moves[open]');
    const cycle = time % 2100;
    const attacking = showcase && !settings.reducedMotion && cycle < 800;
    const pose = attacking ? 'attack' : 'idle';
    buffer.clearRect(0, 0, scratch.width, scratch.height);
    battlefield.sprite(kind, 160, 185, frame, pose, null, attacking ? cycle / 800 : 0,
      false, null, time, { ctx: buffer, state });
    const box = portraitBounds(kind);
    const scale = Math.min(3, (canvas.width - 24) / box.width, (canvas.height - 26) / box.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(scratch, Math.round(canvas.width / 2 - box.x * scale),
      Math.round(canvas.height - 12 - box.bottom * scale),
      Math.round(scratch.width * scale), Math.round(scratch.height * scale));
  }

  function animateVisible() {
    for (const canvas of visible) drawPortrait(canvas, canvas.dataset.actor, performance.now());
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    clearInterval(frameTimer);
    if (!visible.size) return;
    animateVisible();
    if (!settings.reducedMotion) frameTimer = setInterval(animateVisible, 140);
  });

  function observeBestiary(list) {
    observer.disconnect();
    visible.clear();
    clearInterval(frameTimer);
    for (const canvas of list.querySelectorAll('canvas')) observer.observe(canvas);
  }

  function show(type, title, caption, color, duration) {
    clearTimeout(timer);
    const pace = 1 / Math.sqrt(settings.combatSpeed || 1);
    dialog.style.setProperty('--pace', pace);
    dialog.dataset.scene = type;
    dialog.style.setProperty('--glow', color);
    $('reveal-title').textContent = title;
    $('reveal-caption').textContent = caption;
    if (!dialog.open) dialog.showModal();
    timer = setTimeout(() => dialog.close(), duration * pace);
  }
  dialog.addEventListener('close', () => {
    clearTimeout(timer);
    cancelAnimationFrame(sceneFrame);
    art.replaceChildren();
  });

  function enter(state) {
    const entrance = bossEntrance(state);
    if (!entrance) {
      lastEntrance = null;
      return;
    }
    const arrivalId = `${state.seed}:${state.room}:${state.stats.turns}`;
    if (lastEntrance === arrivalId || settings.reducedMotion) return;
    lastEntrance = arrivalId;
    const { actor, floor, key, room, color } = entrance;
    const image = loadTowerBackground(key);
    art.innerHTML = `<canvas class="boss-landscape" width="320" height="180" aria-hidden="true"></canvas>
      <canvas class="boss-actor" width="180" height="150" aria-hidden="true"></canvas>`;
    const ctx = art.querySelector('.boss-landscape').getContext('2d');
    const portrait = art.querySelector('.boss-actor');
    ctx.imageSmoothingEnabled = false;
    show('boss', ENEMIES[actor].name, `ชั้น ${floor} · ${room}`, color, 2300);
    const start = performance.now();
    let previous = -Infinity;
    const animate = now => {
      if (!dialog.open || !portrait.isConnected) return;
      if (now - previous >= 40) {
        previous = now;
        ctx.clearRect(0, 0, 320, 180);
        if (image.complete && image.naturalWidth) ctx.drawImage(image, 0, 0, 320, 180);
        drawTowerAmbient(ctx, key, now - start, true);
        drawSeal(ctx, color, (now - start) / 1000);
        drawPortrait(portrait, actor, now);
      }
      sceneFrame = requestAnimationFrame(animate);
    };
    cancelAnimationFrame(sceneFrame);
    animate(start);
  }

  function chest(rarities) {
    if (settings.reducedMotion) return;
    const rarity = Object.keys(RARITIES).reverse().find(key => rarities.includes(key)) ?? 'common';
    art.innerHTML = '<div class="treasure-scene"></div>';
    show('chest', 'เปิดหีบรางวัล', RARITIES[rarity], rarityColors[rarity], 1600);
  }
  return { drawPortrait, observeBestiary, enter, chest };
}
