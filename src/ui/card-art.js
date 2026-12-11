import { WORDS, CREATURE_WORDS } from '../words.js';
import { resolveSummonArt, drawSummonArt } from '../summon-art.js';
import { prepareSummonIdlePose } from '../summon-idle-v2.js';
import { createArcaneCardRenderer, CARD_ICON_PATHS } from './arcane-card-renderer.mjs';
import { drawWordCardIcon, hasWordCardIllustration } from '../art/word-card-icons.js';

let renderer;
const staticArt = new Map();
const staticIcons = new Map();

export function getArcaneCardRenderer() {
  if (renderer || typeof document === 'undefined') return renderer;
  const accents = new Map();
  const artOptions = Object.fromEntries(CREATURE_WORDS.map(id => [`${id}V2`, true]));
  renderer = createArcaneCardRenderer({
    words: WORDS,
    creatures: CREATURE_WORDS,
    getArt: id => resolveSummonArt(id, artOptions),
    drawArt: drawSummonArt,
    accent: id => {
      if (accents.has(id)) return accents.get(id);
      const sample = document.createElement('span');
      sample.className = `word-${id}`;
      document.body.append(sample);
      const color = getComputedStyle(sample).color;
      sample.remove();
      const channels = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(color);
      const hex = channels ? '#' + channels.slice(1).map(value => Number(value).toString(16).padStart(2, '0')).join('') : undefined;
      accents.set(id, hex);
      return hex;
    },
    paths: CARD_ICON_PATHS,
    drawWordIcon: drawWordCardIcon,
    prepareIdle: prepareSummonIdlePose,
  });
  return renderer;
}

export function cardPortrait(id, level = 0) {
  const word = WORDS[id];
  if (!word || typeof document === 'undefined' || typeof HTMLCanvasElement === 'undefined' || !document.body) return '';
  const key = `${id}:${level}`;
  let src = staticArt.get(key);
  if (!src) {
    const canvas = document.createElement('canvas');
    getArcaneCardRenderer().draw(canvas, { id, rarity: word.rarity, level, motion: false, aspect: 1.45 });
    src = canvas.toDataURL();
    staticArt.set(key, src);
  }
  return `<img class="card-portrait" src="${src}" width="72" height="104" alt="" loading="lazy" decoding="async">`;
}

export function compactCardIllustration(id) {
  if (!hasWordCardIllustration(id) || typeof document === 'undefined' || !document.body) return '';
  if (!staticIcons.has(id)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 40;
    getArcaneCardRenderer().drawIcon(canvas, id);
    staticIcons.set(id, canvas.toDataURL());
  }
  return `<img class="compact-card-illustration" src="${staticIcons.get(id)}" width="40" height="40" alt="">`;
}
