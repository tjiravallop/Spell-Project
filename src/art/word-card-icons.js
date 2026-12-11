import { WORD_CARD_PIXELS } from './word-card-pixels.js';

export function hasWordCardIllustration(id) {
  return Object.hasOwn(WORD_CARD_PIXELS, id);
}

export function drawWordCardIcon(context, id) {
  if (!hasWordCardIllustration(id)) return false;
  const [palette, rows] = WORD_CARD_PIXELS[id];
  for (const [x, y, length, color] of rows) {
    context.fillStyle = palette[color];
    context.fillRect(x, y, length, 1);
  }
  return true;
}
