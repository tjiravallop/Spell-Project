// The backgrounds fill the 320×180 logical canvas. Keep ambient effects behind actors.
const THEMES = Object.freeze({
  'zone-01': ['motes', '#ebc58b'],
  'boss-10': ['embers', '#ff9d5b'],
  'zone-02': ['motes', '#7bd8cb'],
  'boss-20': ['storm', '#abafff'],
  'zone-03': ['paper', '#d5b99a'],
  'boss-30': ['runes', '#e9bb76'],
  'zone-04': ['reflection', '#a4c3eb'],
  'boss-40': ['reflection', '#c8bef6'],
  'zone-05': ['threads', '#90d7b8'],
  'boss-50': ['threads', '#f0c687'],
  'zone-06': ['embers', '#fbbc86'],
  'boss-60': ['embers', '#ff9861'],
  'zone-07': ['wind', '#b3d5e2'],
  'boss-70': ['storm', '#f1d797'],
  'zone-08': ['snow', '#bde7f0'],
  'boss-80': ['bubbles', '#81c5c9'],
  'zone-09': ['wisp', '#ae87cf'],
  'boss-90': ['runes', '#c697f4'],
  'zone-10': ['stars', '#d1c1f6'],
  'boss-100': ['orbit', '#f2d291'],
});

const loadedBackdrops = new Map();

export function towerBackgroundKey(floorInfo, inRift) {
  if (inRift || !floorInfo || floorInfo.floor < 1 || floorInfo.floor > 100) return null;
  if (floorInfo.isBoss && floorInfo.code === `${floorInfo.floor}★` && floorInfo.floor % 10 === 0) {
    return `boss-${floorInfo.floor}`;
  }
  return `zone-${String(Math.ceil(floorInfo.floor / 10)).padStart(2, '0')}`;
}

export function loadTowerBackground(key) {
  if (!key || !Object.hasOwn(THEMES, key)) return null;
  if (!loadedBackdrops.has(key)) {
    const image = new Image();
    image.src = new URL(`../assets/tower-rooms/${key}.webp`, import.meta.url).href;
    loadedBackdrops.set(key, image);
  }
  return loadedBackdrops.get(key);
}

const wrap = (n, max) => ((n % max) + max) % max;

export function drawTowerAmbient(g, key, now) {
  const theme = THEMES[key];
  if (!theme) return;
  const [motion, color] = theme;
  const time = now / 1000;
  const count = key.startsWith('boss-') ? 15 : 11;
  const pixel = (x, y, w = 1, h = 1) => g.fillRect(Math.round(x), Math.round(y), w, h);
  g.save();
  g.fillStyle = color;

  for (let i = 0; i < count; i++) {
    const seed = i * 2.39996;
    const x = 8 + (i * 73 + 29) % 304;
    const y = 13 + (i * 47) % 112;
    const pulse = .5 + .5 * Math.sin(time * .7 + seed);
    const drift = Math.sin(time * .58 + seed) * 6;
    g.globalAlpha = .12 + .21 * pulse;

    switch (motion) {
      case 'embers': {
        const rise = 137 - wrap(137 - y + time * (7 + i % 4), 116);
        pixel(x + drift, rise, 1 + i % 2, 2);
        if (i % 3 === 0) pixel(x + drift + 1, rise + 3);
        break;
      }
      case 'snow':
        pixel(x + drift, 8 + wrap(y + time * (4 + i % 3), 123), 1 + i % 2, 1);
        break;
      case 'bubbles': {
        const bx = x + drift;
        const by = 138 - wrap(138 - y + time * (6 + i % 4), 120);
        pixel(bx - 1, by - 1, 2);
        pixel(bx - 2, by, 1, 2);
        pixel(bx + 1, by, 1, 2);
        pixel(bx - 1, by + 2, 2);
        break;
      }
      case 'wind': {
        const wx = wrap(x + time * (11 + i % 5), 320);
        pixel(wx, y, 5 + i % 6);
        if (i % 3 === 0) pixel(wx - 5, y + 2, 4);
        break;
      }
      case 'storm': {
        const flank = i % 2 === 0 ? 20 + i * 3 : 292 - i * 2;
        pixel(flank + drift, y, 2, 1);
        if (i < 4 && pulse > .72) {
          g.globalAlpha = (pulse - .72) * .6;
          for (let row = 0; row < 6; row++) pixel(flank + (row % 3 - 1) * 2, y + row, 2, 1);
        }
        break;
      }
      case 'paper': {
        const py = 10 + wrap(y + time * (3 + i % 3), 119);
        pixel(x + drift, py, 2 + Math.round(pulse * 2), 2);
        break;
      }
      case 'runes':
        if (i % 3 === 0) {
          const ry = 99 - wrap(y + time * 5, 84);
          pixel(x, ry, 1, 5);
          pixel(x + 1, ry + 1, 3);
          pixel(x - 2, ry + 3, 2);
        } else pixel(x + drift, y);
        break;
      case 'reflection':
        if (i % 2 === 0) {
          pixel(x - 2, y, 5);
          pixel(x, y - 2, 1, 5);
        } else pixel(x, y, 2);
        break;
      case 'threads': {
        const ty = 17 + wrap(y + time * (4 + i % 3), 100);
        pixel(x + drift * .3, ty, 1, 6);
        pixel(x + drift * .3 - 1, ty + 6, 2);
        break;
      }
      case 'wisp':
        pixel(x + drift * 2, y + pulse * 4, 3);
        pixel(x + drift * 2 - 2, y + pulse * 4 + 1, 2);
        break;
      case 'orbit': {
        const angle = time * (.16 + (i % 3) * .04) + seed;
        const radius = 31 + i % 4 * 11;
        const ox = 192 + Math.cos(angle) * radius;
        const oy = 62 + Math.sin(angle) * radius * .58;
        pixel(ox, oy, 1 + i % 2, 1);
        if (i % 5 === 0) pixel(ox + 1, oy - 1, 1, 3);
        break;
      }
      case 'stars':
        pixel(x, y);
        if (pulse > .83) {
          pixel(x - 1, y, 3);
          pixel(x, y - 1, 1, 3);
        }
        break;
      default:
        pixel(x + drift, y + pulse * 4);
    }
  }
  g.restore();
}
