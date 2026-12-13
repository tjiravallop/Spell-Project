import { GEAR_ART, GEAR_COLUMNS, GEAR_ROWS } from '../art/gear-designs.js';
import { ITEM_ICON_COLUMNS, ITEM_ICON_INDEX, ITEM_ICON_ROWS } from './item-icon-index.js';

// Indices into assets/shop-sprites.png. Each cell is 16 × 16.
function itemSpriteIndex(item) {
  if (item.slot) return { weapon: 12, armor: 13, accessory: 14 }[item.slot] ?? 14;
  if (item.hpRestore && item.manaRestore) return 2;
  if (item.hpRestore) return 1;
  if (item.manaRestore) return 0;
  if (item.id.startsWith('rift_key')) return 9;
  if (item.id.startsWith('compass')) return 10;
  if (item.category === 'rift') return 11;
  if (item.id === 'ember_scroll') return 4;
  if (item.id.includes('scroll') || item.id.includes('pages')) return 5;
  if (item.id.includes('shard')) return 7;
  if (item.vaultOnly) return 8;
  return item.id.includes('dust') ? 6 : 3;
}

export function itemSpriteStyle(item) {
  const gear = GEAR_ART.get(item.id);
  if (gear || Object.hasOwn(ITEM_ICON_INDEX, item.id)) {
    const index = gear?.index ?? ITEM_ICON_INDEX[item.id];
    const columns = gear ? GEAR_COLUMNS : ITEM_ICON_COLUMNS;
    const rows = gear ? GEAR_ROWS : ITEM_ICON_ROWS;
    const sheet = gear ? 'gear-icons' : 'item-icons';
    const x = (index % columns) * 100 / (columns - 1);
    const y = Math.floor(index / columns) * 100 / (rows - 1);
    return `--sprite-x:${x}%;--sprite-y:${y}%;--sprite-sheet:url(assets/${sheet}.png);--sprite-size:${columns * 100}% ${rows * 100}%`;
  }

  const index = itemSpriteIndex(item);
  return `--sprite-x:${(index % 8) * 100 / 7}%;--sprite-y:${index < 8 ? 0 : 100}%`;
}
