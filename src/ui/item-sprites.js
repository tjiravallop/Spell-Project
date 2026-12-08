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
  const index = itemSpriteIndex(item);
  return `--sprite-x:${(index % 8) * 100 / 7}%;--sprite-y:${index < 8 ? 0 : 100}%`;
}
