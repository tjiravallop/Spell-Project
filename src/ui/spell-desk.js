import { WORDS, START_WORDS, parseSpell, getSpellCatalog } from '../words.js';
import { ENEMIES, createRun, createEnemy, battleSpellCost, MAX_CARD_UPGRADE, prepareEnemies, ELITE_TRAITS } from '../run.js';
import { simulateTurn } from '../combat.js';
import { canFormPhraseInHand, describeFormulaEffect } from '../combos.js';
import { compactCardIllustration, cardPortrait } from './card-art.js';
import { $, escape } from './dom.js';

const favoriteKey = 'spell-foundry.favorites.v1';
const allWords = Object.keys(WORDS);

const practiceKey = 'spell-foundry.lab-presets.v1';

export function loadPracticePresets() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(practiceKey)); } catch { /* Session only. */ }
  return Array.from({length:3}, (_, i) => {
    const entry = saved?.[i];
    if (!entry || !Array.isArray(entry.ids) || entry.ids.length > 4
      || !entry.ids.every(id => allWords.includes(id)) || !parseSpell(entry.ids).ok
      || (entry.elite !== undefined && entry.elite !== '' && (typeof entry.elite !== 'string' || !Object.hasOwn(ELITE_TRAITS, entry.elite)))
      || !(entry.kind === '' || (typeof entry.kind === 'string' && Object.hasOwn(ENEMIES, entry.kind)))
      || !(typeof entry.level === 'string' && (entry.level === '' || /^(?:[0-9]|10)$/.test(entry.level)))) return null;
    return { ids:entry.ids, level:entry.level, kind:entry.kind, elite:entry.elite ?? '' };
  });
}

export function loadFavorites() {
  try {
    const keys = JSON.parse(localStorage.getItem(favoriteKey) || '[]');
    if (Array.isArray(keys)) return new Set(keys.filter(key => getSpellCatalog().has(key)));
  } catch { /* Storage may be unavailable. */ }
  return new Set();
}

export function practiceBattle(kind, player, level = null, elite = '') {
  const trial = createRun('spell-practice');
  if (player) {
    const { cardUpgrades, cardSecondaryUpgrades, gearInventory, equippedGear, blessings, relics, equippedRelics } = player;
    Object.assign(trial.player, structuredClone({ appearance: player.appearance, cardUpgrades, cardSecondaryUpgrades, gearInventory, equippedGear, blessings, relics, equippedRelics }));
  }
  if (Number.isInteger(level) && level >= 0 && level <= MAX_CARD_UPGRADE) {
    trial.player.cardUpgrades = Object.fromEntries(allWords.map(id => [id, level]));
    trial.player.cardSecondaryUpgrades = {};
  }
  trial.player.words = [...allWords];
  trial.player.maxMana = 100;
  trial.player.maxHp = Math.max(player?.maxHp ?? 36, 100);
  trial.player.hp = trial.player.maxHp;
  const enemy = createEnemy(kind || 'striker');
  if (!kind) {
    enemy.hp = enemy.maxHp = 10000;
    enemy.armor = 0;
    enemy.affinity = null;
    trial.practiceDummy = true;
  }
  trial.enemies = [enemy];
  if (Object.hasOwn(ELITE_TRAITS, elite) && !ENEMIES[kind]?.isBoss) {
    enemy.eliteTrait = elite;
    prepareEnemies(trial);
  }
  return trial;
}

export function practiceTurn(trial, ids) {
  const state = { ...trial, player: { ...trial.player, hand: [...ids], mana: trial.player.maxMana } };
  const target = state.enemies.find(enemy => enemy.hp > 0);
  return simulateTurn(state, ids, target?.id, target?.id, { practiceDummy: trial.practiceDummy });
}

function rune(id) {
  return `${compactCardIllustration(id) || cardPortrait(id)}<span>${escape(WORDS[id].label)}</span>`;
}

export function createSpellDesk({ getState, getScreen, getWords, favorites, refresh, createArena, combatVisuals, settings }) {
  const lab = $('practice');
  let sequence = [];
  let trial;
  let preview;
  let selected = -1;
  let lastBattle;
  let arena;
  let pending;
  let timer;
  const presets = loadPracticePresets();

  function renderPresets() {
    $('lab-preset-list').innerHTML = presets.map((entry, i) => {
      const text = entry ? parseSpell(entry.ids).expression + ' · ' +
        (ENEMIES[entry.kind]?.name ?? 'หุ่นซ้อม') + (entry.elite ? ' Elite' : '') + (entry.level === '' ? '' : ' +' + entry.level) : 'ว่าง';
      return `<div><span>${i+1}. ${escape(text)}</span>
        ${entry ? `<button type="button" data-try="${i}">ใช้</button><button type="button" data-remove="${i}">ลบ</button>` : ''}
        <button type="button" data-store="${i}" ${!parseSpell(sequence).ok ? 'disabled' : ''}>${entry ? 'บันทึกทับ' : 'บันทึก'}</button></div>`;
    }).join('');
  }

  $('lab-preset-list').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || pending) return;
    const {try: load, store, remove} = button.dataset;
    if (load !== undefined) {
      const entry = presets[load];
      sequence = [...entry.ids];
      selected = -1;
      $('lab-enemy').value = entry.kind;
      $('lab-level').value = entry.level;
      $('lab-elite').value = entry.elite || '';
      resetLab();
      $('lab-presets').open = false;
      $('lab-cast').focus({preventScroll:true});
      return;
    }
    if (store !== undefined && parseSpell(sequence).ok) {
      presets[store] = {ids:[...sequence], kind:$('lab-enemy').value, level:$('lab-level').value, elite:$('lab-elite').value};
    } else if (remove !== undefined) presets[remove] = null;
    renderPresets();
    try { localStorage.setItem(practiceKey, JSON.stringify(presets)); }
    catch { $('lab-result').textContent = 'เก็บชุดซ้อมได้เฉพาะรอบที่เปิดเกมนี้'; }
  });

  function stopPlayback() {
    clearTimeout(timer);
    arena?.stop();
    pending = null;
    lab.removeAttribute('aria-busy');
    $('lab-cast').textContent = 'ทดลองร่าย';
  }

  function showArena() {
    arena.set(trial, trial.enemies.find(e => e.hp > 0)?.id);
  }

  function renderBank(name, ids) {
    $(name + '-bank').innerHTML = ids.map(id =>
      `<button type="button" data-rune="${id}">${rune(id)}</button>`
    ).join('') || '<p>ไม่พบคำเวท</p>';
  }

  function toggleFavorite(key) {
    if (!getSpellCatalog().has(key)) return;
    if (favorites.has(key)) favorites.delete(key);
    else favorites.add(key);
    refresh();
    try {
      localStorage.setItem(favoriteKey, JSON.stringify([...favorites]));
    } catch {
      $('desk-preview').textContent = 'เก็บสูตรโปรดได้เฉพาะรอบที่เปิดเกมนี้';
    }
  }

  function previewFormula() {
    const name = lab.open ? 'lab' : 'desk';
    const parsed = parseSpell(sequence);
    const key = sequence.join(' ');
    const state = getState();
    const saved = favorites.has(key);
    $(name + '-slots').innerHTML = Array.from({ length: 4 }, (_, index) => {
      const id = sequence[index];
      return `<button type="button" data-socket="${index}" aria-pressed="${selected === index}" ${id ? '' : 'disabled'}>${id ? rune(id) : '✧'}</button>`;
    }).join('');
    const box = $(name + '-preview');
    box.textContent = sequence.length ? parsed.error || '' : 'แตะคำเพื่อเรียงคาถาได้สูงสุด 4 ช่อง';
    if (parsed.ok && !lab.open) {
      const desc = describeFormulaEffect({ phrase: sequence, spell: parsed.spell });
      const cost = getScreen() === 'battle' ? battleSpellCost(state, parsed) : parsed.cost;
      box.innerHTML = `<strong>${escape(parsed.expression)} · ${cost} มานา</strong> ${escape(desc)}`;
    }
    const editHint = 'แตะอีกช่องเพื่อสลับตำแหน่ง หรือแตะซ้ำเพื่อเอาออก';
    if (selected >= 0) box.textContent = editHint;
    $(name + '-clear').disabled = !sequence.length;
    if (lab.open) {
      renderPresets();
      preview = parsed.ok ? practiceTurn(trial, sequence) : null;
      if (preview?.ok) {
        const s = preview.summary;
        box.textContent = `${parsed.expression} · ${s.cost} มานา · ทำดาเมจ ${s.damage} · รับ ${s.incoming} · โล่ ${s.shield} · ฟื้น ${s.healed}`;
      } else if (preview) box.textContent = preview.error;
      if (selected >= 0) box.textContent = editHint;
      $('lab-cast').disabled = !preview?.ok;
      $('lab-hp').textContent = `เทิร์น ${trial.turn} · เป้า ${trial.enemies.filter(e => e.hp > 0).reduce((sum, e) => sum + e.hp, 0)} HP · เรา ${trial.player.hp} HP`;
      return;
    }
    $('desk-pin').disabled = !parsed.ok;
    $('desk-pin').textContent = saved ? '★ เลิกปัก' : '☆ ปักสูตร';
    $('desk-pin').setAttribute('aria-pressed', String(saved));
    const place = $('desk-place');
    place.hidden = getScreen() !== 'battle' || !parsed.ok;
    place.disabled = place.hidden || !canFormPhraseInHand(state, sequence);
    place.dataset.grimoireCombo = key;
    place.textContent = place.disabled ? 'ยังร่ายจากมือไม่ได้' : 'วางลงแท่นร่าย';
  }

  function resetLab() {
    stopPlayback();
    const level = $('lab-level').value;
    const kind = $('lab-enemy').value;
    const elite = $('lab-elite');
    elite.disabled = Boolean(ENEMIES[kind]?.isBoss);
    if (elite.disabled) elite.value = '';
    trial = practiceBattle(kind, getState()?.player, level === '' ? null : Number(level), elite.value);
    showArena();
    $('lab-totals').textContent = 'ยังไม่ได้ร่าย';
    $('lab-result').textContent = 'ทดลองได้ฟรี ใช้คำซ้ำได้ · ผลการซ้อมแยกจากเซฟหลัก';
    previewFormula();
  }

  function filterBank() {
    const query = $('lab-search').value.trim().toLowerCase();
    renderBank('lab', allWords.filter(id => id.includes(query) || WORDS[id].label.includes(query)));
  }

  for (let n=0; n<=MAX_CARD_UPGRADE; n++) $('lab-level').add(new Option('+' + n, String(n)));
  $('lab-level').addEventListener('change', resetLab);
  $('lab-elite').addEventListener('change', resetLab);
  $('lab-enemy').add(new Option('หุ่นซ้อม', ''));
  for (const [kind, enemy] of Object.entries(ENEMIES)) $('lab-enemy').add(new Option(enemy.name, kind));
  $('lab-search').addEventListener('input', filterBank);
  $('lab-enemy').addEventListener('change', resetLab);
  $('lab-reset').addEventListener('click', resetLab);
  function finishPractice() {
    if (!pending) return;
    const { summary, state } = pending;
    stopPlayback();
    const lost = state.phase === 'lost';
    const won = !lost && (state.phase !== 'battle' || state.room !== trial.room);
    if (won || lost) resetLab();
    else {
      trial = state;
      showArena();
      previewFormula();
    }
    const stats = state.stats;
    $('lab-totals').textContent = `ซ้อม ${stats.turns} เทิร์น · ดาเมจรวม ${stats.damage} · เฉลี่ย ${(stats.damage / Math.max(1,stats.turns)).toFixed(1)} ต่อเทิร์น · ป้องกัน ${stats.blocked}`;
    $('lab-result').textContent = `ร่ายแล้ว · ดาเมจ ${summary.damage} · ป้องกัน ${summary.blocked} · ฟื้น ${summary.healed}${lost ? ' · แพ้ เริ่มใหม่แล้ว' : won ? ' · ชนะ เริ่มใหม่แล้ว' : ''}`;
  }

  $('lab-cast').addEventListener('click', () => {
    if (pending) return finishPractice();
    if (!preview?.ok) return;
    pending = preview;
    lab.setAttribute('aria-busy','true');
    $('lab-cast').textContent = 'ข้ามภาพ';
    $('lab-result').textContent = 'กำลังจำลองการต่อสู้…';
    lab.querySelector('.sheet-panel').scrollTop = 0;
    const events = combatVisuals(pending.events, parseSpell(sequence), settings.reducedMotion, trial);
    const duration = arena.animate(events, null, finishPractice);
    timer = setTimeout(finishPractice, duration + 100);
  });
  $('desk-lab').addEventListener('click', () => {
    selected = -1;
    lab.showModal();
    arena = createArena($('lab-canvas'));
    $('lab-search').value = '';
    filterBank();
    resetLab();
    lab.querySelector('.sheet-panel').scrollTop = 0;
  });
  lab.addEventListener('close', () => {
    stopPlayback();
    arena.dispose();
    arena = null;
    selected = -1;
    previewFormula();
  });
  $('desk-pin').addEventListener('click', () => toggleFavorite(sequence.join(' ')));
  $('grimoire-list').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.dataset.pin) toggleFavorite(button.dataset.pin);
    if (button?.dataset.study) {
      sequence = button.dataset.study.split(' ');
      selected = -1;
      previewFormula();
      $('tools-tome').scrollTop = 0;
      $('desk-lab').focus({ preventScroll: true });
    }
  });
  for (const root of [lab, $('tome-editor')]) {
    root.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || pending) return;
      const { rune, socket } = button.dataset;
      if (rune) {
        if (selected >= 0) sequence[selected] = rune;
        else if (sequence.length < 4) sequence.push(rune);
        else {
          $(lab.open ? 'lab-preview' : 'desk-preview').textContent = 'เลือกช่องที่ต้องการเปลี่ยนคำก่อน';
          return;
        }
      } else if (socket !== undefined) {
        const index = Number(socket);
        if (selected < 0) {
          selected = index;
          previewFormula();
          return;
        }
        if (selected === index) sequence.splice(index, 1);
        else [sequence[selected], sequence[index]] = [sequence[index], sequence[selected]];
      } else if (button.id === 'desk-clear' || button.id === 'lab-clear') sequence = [];
      else return;
      selected = -1;
      previewFormula();
    });
  }

  return () => {
    const state = getState();
    if (state !== lastBattle) {
      lastBattle = state;
      sequence = getScreen() === 'battle' ? [...getWords()] : [];
      selected = -1;
    }
    renderBank('desk', state?.player.words ?? START_WORDS);
    previewFormula();
  };
}
