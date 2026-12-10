// Raster drawing instructions traced from the matching reference in references/.
export const ITEM_TILE_SIZE = 48;
export const ITEM_ATLAS_COLUMNS = 16;

export function drawItemAtlas(ctx, itemIds, drawings) {
  for (const [index, id] of itemIds.entries()) {
    const icon = drawings[id];
    if (!icon) throw new Error(`Missing item drawing: ${id}`);
    const [palette, runs] = icon;
    const left = (index % ITEM_ATLAS_COLUMNS) * ITEM_TILE_SIZE;
    const top = Math.floor(index / ITEM_ATLAS_COLUMNS) * ITEM_TILE_SIZE;
    for (const [x, y, width, color] of runs) {
      ctx.fillStyle = palette[color];
      ctx.fillRect(left + x, top + y, width, 1);
    }
  }
}
