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

export function drawTowerAmbient(g, key, now, entrance = false) {
  const theme = THEMES[key];
  if (!theme) return;
  const [motion, color] = theme;
  const time = now / 1000;
  const count = key.startsWith('boss-') ? 19 : 14;
  const pixel = (x, y, w = 1, h = 1) => g.fillRect(Math.round(x), Math.round(y), w, h);
  g.save();
  paintEnvironment(g, key, motion, color, time, pixel);
  if (entrance) {
    // Distant sparks converge from the wings while the boss steps into view.
    for (let i = 0; i < 36; i++) {
      const age = wrap(i / 36 + time * .52, 1);
      const x = 160 + (i % 2 ? -1 : 1) * (62 + 102 * (1 - age) ** 2);
      const y = 151 - age * (64 + i * 41 % 106);
      g.globalAlpha = Math.sin(age * Math.PI) * .78;
      g.fillStyle = i % 3 ? color : '#fff3d5';
      pixel(x, y, i % 3 ? 1 : 2, 2);
    }
  }
  g.fillStyle = color;

  for (let i = 0; i < count; i++) {
    const seed = i * 2.39996;
    const x = 8 + (i * 73 + 29) % 304;
    const y = 13 + (i * 47) % 112;
    const pulse = .5 + .5 * Math.sin(time * .7 + seed);
    const drift = Math.sin(time * .58 + seed) * 6;
    g.globalAlpha = .21 + .34 * pulse;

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

// Animated details follow the architecture of each 320 × 180 background.
// All phases use the presentation clock. Combat RNG and turn speed stay independent.
function paintEnvironment(g, key, motion, color, time, pixel) {
  const boss = key.startsWith('boss-');
  const pulse = (speed, phase = 0) => .5 + .5 * Math.sin(time * speed + phase);
  const tint = (ink, alpha) => {
    g.fillStyle = ink;
    g.globalAlpha = alpha;
  };
  const glow = (x, y, radius, ink, alpha) => {
    const light = g.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, ink);
    light.addColorStop(1, ink + '00');
    tint(light, alpha);
    pixel(x - radius, y - radius, radius * 2, radius * 2);
  };
  const glint = (x, y, amplitude, ink = color) => {
    const length = 1 + Math.round(amplitude * 3);
    tint(ink, .68 * amplitude);
    pixel(x - length, y, length * 2 + 1);
    pixel(x, y - length, 1, length * 2 + 1);
    tint('#fff6df', .95 * amplitude);
    pixel(x, y);
  };

  if (motion === 'embers' || key === 'zone-01') {
    const fires = key === 'zone-01' ? [[62, 42], [248, 42]]
      : key === 'boss-10' ? [[28, 99], [277, 106]]
      : boss ? [[112, 102], [197, 100]] : [[142, 112], [230, 78]];
    for (const [x, y] of fires) {
      const flame = pulse(4.5, x) * .12 + pulse(7, y) * .05;
      glow(x, y, 46, '#ff7c2e', .2 + flame);
      for (let i = 0; i < 8; i++) {
        const age = wrap(time * (.28 + .04 * (i % 3)) + i * .618, 1);
        const sx = x + (i % 5 - 2) * 4 + Math.cos(age * 9 + i) * 5;
        const sy = y + 6 - age * (key === 'zone-01' ? 31 : 58);
        tint(i % 3 ? '#ff9a42' : '#ffe5a9', .94 * (1 - age));
        pixel(sx, sy, 1, 2);
      }
    }
  }

  switch (motion) {
    case 'motes':
      if (key === 'zone-02') {
        for (const x of [112, 202]) {
          glow(x, 44, 42, '#38ded5', .18 + pulse(1.4, x) * .18);
          for (let i = 0; i < 5; i++) {
            const a = time * .42 + i * 1.257 + x;
            glint(x + Math.cos(a) * 21, 44 + Math.sin(a) * 21, pulse(1.6, i));
          }
        }
      }
      break;
    case 'storm': {
      const gold = key === 'boss-70';
      const ink = gold ? '#ffd880' : '#c3adff';
      // Rain falls between the pillars. Bolts illuminate just one arch, never the HUD.
      for (let i = 0; i < 55; i++) {
        const y = wrap(i * 53 + time * (55 + i % 7 * 11), 134);
        const x = 42 + wrap(i * 83 - y * .3, 236);
        tint('#bbd9ff', .19 + (i % 4) * .045);
        pixel(x, y, 1, 3);
        pixel(x - 1, y + 3, 1, i % 3 + 1);
      }
      const period = gold ? 3.9 : 4.7;
      const beat = time + period - .36;
      const age = wrap(beat, period);
      const side = Math.floor(beat / period) % 2 ? 1 : -1;
      const x = 160 + side * (gold ? 84 : 67);
      if (age < .87) {
        const energy = Math.sin(Math.PI * age / .87) ** 2;
        glow(x, 54, 70, ink, .42 * energy);
        tint(ink, .86 * energy);
        for (let j = 0; j < 46; j++) {
          const offset = j < 20 ? j * .83 : j < 25 ? 16 - (j - 20) * 3 : (j - 25) * .7;
          pixel(x + side * offset + Math.sin(j * 1.6), j * 2, 2, 3);
          if (j > 15 && j < 27) pixel(x + side * (j * 1.8 - 14), j * 2, 2, 2);
        }
      }
      break;
    }
    case 'paper':
      for (let i = 0; i < 9; i++) {
        const t = time * (i % 2 ? 1.7 : 1.1) + i * 4;
        const x = 17 + (i * 43 % 289) + Math.sin(t) * 11;
        const y = wrap(time * (6 + i % 3) + i * 37, 125);
        const flip = Math.round(Math.sin(t * 1.4) * 2);
        tint('#f1d8ab', .5);
        pixel(x, y, 3, 2 + Math.abs(flip));
        pixel(x + 3, y + flip, 2, 2);
        tint('#644057', .65);
        pixel(x, y + 1, 2);
      }
      break;
    case 'runes': {
      const dark = key === 'boss-90';
      glow(160, 59, 63, color, .11 + pulse(1.5) * .17);
      for (let i = 0; i < 12; i++) {
        const a = time * .18 + i * Math.PI / 6;
        const radius = dark ? 86 : 45;
        const x = 160 + Math.cos(a) * radius;
        const y = 56 + Math.sin(a) * 43;
        tint(color, .31 + .44 * pulse(1.8, i));
        pixel(x - 2, y - 2, 1, 5);
        pixel(x - 1, y - 2 + i % 3, 3);
        pixel(x + 1, y + 1, 1, 2);
        if (dark) pixel(x, y + 4, 1, 2 + i % 6);
      }
      break;
    }
    case 'reflection':
      for (let i = 0; i < 4; i++) {
        const x = 43 + i * 78;
        const sweep = wrap(time * 13 + i * 41, 102);
        for (let j = 0; j < 32; j++) {
          const offset = sweep - j - 20;
          if (Math.abs(offset) > 22) continue;
          tint(color, .18 * Math.sin(Math.PI * j / 32));
          pixel(x + offset, 30 + j * 2, 4, 2);
          pixel(x + offset + 8, 30 + j * 2, 1, 2);
        }
        glint(x - 19, 42 + (i % 3) * 28, pulse(1.9, i * 2) ** 4);
      }
      break;
    case 'threads':
      for (let i = 0; i < 7; i++) {
        const x = boss ? 114 + i * 15 : 42 + i * 39;
        const y = wrap(time * (14 + i * 2) + i * 43, 134);
        tint(color, .14);
        pixel(x, 0, 1, 134);
        tint(i % 2 ? '#90f4ce' : '#ffd982', .52);
        pixel(x, y, 1, 9);
        glint(x, y + 8, pulse(2, i));
      }
      break;
    case 'embers':
      for (let i = 0; i < 16; i++) {
        tint('#aea0a3', .27);
        pixel(wrap(31 * i + time * 9, 320), wrap(i * 73 + time * 6, 132), 2);
      }
      break;
    case 'wind':
    case 'stars': {
      const stars = motion === 'stars';
      const t = wrap(time * .38, 1);
      const x = 268 - t * 189;
      const y = 9 + t * (stars ? 62 : 79);
      for (let i = 0; i < 27; i++) {
        tint(stars ? '#e2c5ff' : '#ffca76', (1 - i / 27) * Math.sin(t * Math.PI) * .73);
        pixel(x + i * 2, y - i * (stars ? .65 : .84), 2, 1);
      }
      glint(x, y, Math.sin(t * Math.PI), stars ? color : '#ffce78');
      break;
    }
    case 'snow':
      for (let i = 0; i < 45; i++) {
        const y = wrap(i * 31 + time * (8 + i % 7 * 2), 145);
        const x = wrap(i * 73 + Math.sin(time + i) * 7 - y * .31, 320);
        tint('#d8f4ff', .26 + .36 * pulse(2, i));
        pixel(x, y, i % 3 ? 1 : 2, 1);
        if (i % 6 === 0) pixel(x, y - 1, 1, 3);
      }
      break;
    case 'bubbles':
      for (let i = 0; i < 26; i++) {
        const x = 64 + wrap(i * 47 + Math.sin(time + i) * 9, 188);
        const y = 122 + (i * 17) % 14;
        tint('#94f9d6', .38 * pulse(1.6, i * 3));
        pixel(x, y, 3 + (i % 10));
      }
      for (let i = 0; i < 3; i++) {
        const x = 117 + i * 53 + Math.sin(time * .5 + i) * 11;
        for (let j = 0; j < 30; j++) {
          tint('#83efd7', .08 * (1 - j / 30));
          pixel(x - j * 2, j * 4, 13 + j, 4);
        }
      }
      break;
    case 'wisp':
      for (let i = 0; i < 5; i++) {
        const x = 28 + i * 60 + Math.sin(time * .62 + i) * 16;
        const y = 99 + Math.cos(time * .84 + i * 4) * 11;
        glow(x, y, 13, '#bf71ff', .36);
        tint('#e6abff', .64);
        pixel(x, y, 3, 3);
        pixel(x + 1, y - 3, 1, 3);
      }
      break;
    case 'orbit':
      glow(160, 37, 53, '#ffe187', .18 + pulse(1.2) * .16);
      for (let i = 0; i < 18; i++) {
        const a = i * Math.PI / 9 + time * .28;
        const x = 160 + Math.cos(a) * 102;
        const y = 54 + 32 * Math.sin(a) - 19 * Math.cos(a);
        glint(x, y, .33 + .55 * pulse(1.25, i));
      }
      break;
  }
}
