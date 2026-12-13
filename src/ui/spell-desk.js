import { WORDS, START_WORDS, parseSpell, getSpellCatalog } from '../words.js';
import { ENEMIES, createRun, createEnemy, battleSpellCost } from '../run.js';
import { simulateTurn } from '../combat.js';
import { canFormPhraseInHand, describeFormulaEffect } from '../combos.js';
import { compactCardIllustration, cardPortrait } from './card-art.js';
import { $, escape } from './dom.js';

const favoriteKey = 'spell-foundry.favorites.v1';
const allWords = Object.keys(WORDS);

export function loadFavorites() {
  try {
    const keys = JSON.parse(localStorage.getItem(favoriteKey) || '[]');
    if (Array.isArray(keys)) return new Set(keys.filter(key => getSpellCatalog().has(key)));
  } catch { /* Storage may be unavailable. */ }
  return new Set();
}

export function practiceBattle(kind, player) {
  const trial = createRun('spell-practice');
  if (player) {
    const { cardUpgrades, cardSecondaryUpgrades, gearInventory, equippedGear, blessings, relics, equippedRelics } = player;
    Object.assign(trial.player, structuredClone({ cardUpgrades, cardSecondaryUpgrades, gearInventory, equippedGear, blessings, relics, equippedRelics }));
  }
  trial.player.words = allWords;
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

export function createSpellDesk({ getState, getScreen, getWords, favorites, refresh, drawPortrait, settings }) {
  const lab = $('practice');
  let sequence = [];
  let trial;
  let preview;
  let selected = -1;
  let lastBattle;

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
    const kind = $('lab-enemy').value;
    trial = practiceBattle(kind, getState()?.player);
    drawPortrait(lab.querySelector('canvas'), kind);
    $('lab-result').textContent = 'ทดลองได้ฟรี ใช้คำซ้ำได้ · ผลการซ้อมแยกจากเซฟหลัก';
    previewFormula();
  }

  function filterBank() {
    const query = $('lab-search').value.trim().toLowerCase();
    renderBank('lab', allWords.filter(id => id.includes(query) || WORDS[id].label.includes(query)));
  }

  $('lab-enemy').add(new Option('หุ่นซ้อม', ''));
  for (const [kind, enemy] of Object.entries(ENEMIES)) $('lab-enemy').add(new Option(enemy.name, kind));
  $('lab-search').addEventListener('input', filterBank);
  $('lab-enemy').addEventListener('change', resetLab);
  $('lab-reset').addEventListener('click', resetLab);
  $('lab-cast').addEventListener('click', () => {
    if (!preview?.ok) return;
    const { summary, state } = preview;
    const lost = state.phase === 'lost';
    const won = !lost && (state.phase !== 'battle' || state.room !== trial.room);
    if (won || lost) resetLab();
    else trial = state;
    $('lab-result').textContent = `ร่ายแล้ว · ดาเมจ ${summary.damage} · ป้องกัน ${summary.blocked} · ฟื้น ${summary.healed}${lost ? ' · แพ้ เริ่มใหม่แล้ว' : won ? ' · ชนะ เริ่มใหม่แล้ว' : ''}`;
    if (!settings.reducedMotion) lab.querySelector('canvas').animate([{ transform: 'translateX(6px)', filter: 'brightness(2)' }, { transform: 'none', filter: 'none' }], 260);
    previewFormula();
  });
  $('desk-lab').addEventListener('click', () => {
    selected = -1;
    lab.showModal();
    $('lab-search').value = '';
    filterBank();
    resetLab();
    lab.querySelector('.sheet-panel').scrollTop = 0;
  });
  lab.addEventListener('close', () => {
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
      if (!button) return;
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
