import { PLAYER_OUTFIT_COLORS } from './player-appearance.js';

export const PORTRAIT_WIDTH = 460;
export const PORTRAIT_HEIGHT = 504;

const portraitLayers = new Map();
const latestColor = new WeakMap();

async function loadLayer(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function readPixels(image) {
  const canvas = document.createElement('canvas');
  canvas.width = PORTRAIT_WIDTH;
  canvas.height = PORTRAIT_HEIGHT;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function loadPortrait(style) {
  if (!portraitLayers.has(style)) {
    const base = new URL(`../assets/player-portraits/${style}.webp`, import.meta.url);
    const clothing = new URL(`../assets/player-portraits/${style}-cloth.png`, import.meta.url);
    const layers = Promise.all([loadLayer(base), loadLayer(clothing)])
      .then(([art, mask]) => ({ art: readPixels(art), mask: readPixels(mask).data, variant: null }))
      .catch(error => {
        portraitLayers.delete(style);
        throw error;
      });
    portraitLayers.set(style, layers);
  }
  return portraitLayers.get(style);
}

function channels(hex) {
  return [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16));
}

function luminance(red, green, blue) {
  return .2126 * red + .7152 * green + .0722 * blue;
}

function recolorCloth(ctx, art, mask, color) {
  const image = ctx.createImageData(art.width, art.height);
  const input = art.data;
  const output = image.data;
  output.set(input);
  const palette = PLAYER_OUTFIT_COLORS[color].shades.map(channels);
  for (let i = 0; i < output.length; i += 4) {
    if (!mask[i]) continue;
    const light = luminance(input[i], input[i + 1], input[i + 2]);
    const rank = Math.min(4, light / 52);
    const lower = Math.floor(rank);
    const upper = Math.min(4, lower + 1);
    const cloth = palette[lower].map((channel, index) =>
      channel + (palette[upper][index] - channel) * (rank - lower));
    const gain = light / Math.max(1, luminance(...cloth));
    // Carry the source's luminance into the new hue so embroidery and creases stay legible.
    for (let channel = 0; channel < 3; channel++) {
      output[i + channel] = cloth[channel] * gain * .86 + input[i + channel] * .14;
    }
  }
  return image;
}

export async function drawPlayerPortrait(ctx, style, color) {
  latestColor.set(ctx.canvas, color);
  const layers = await loadPortrait(style);
  const { art, mask } = layers;
  if (latestColor.get(ctx.canvas) !== color) return;
  if (color === 'original') {
    ctx.putImageData(art, 0, 0);
  } else {
    if (layers.variant?.color !== color) {
      layers.variant = { color, pixels: recolorCloth(ctx, art, mask, color) };
    }
    ctx.putImageData(layers.variant.pixels, 0, 0);
  }
  ctx.canvas.dataset.portraitReady = color;
}
