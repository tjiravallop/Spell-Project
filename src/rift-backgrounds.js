// Each tier has its own arena in each Rift. The final tier also has a dedicated boss arena.
const ART = Object.freeze({
  card: {
    20: ['หอจดหมายเหตุเรืองแสง', '#8ad6cb'],
    30: ['โถงจารึกอักขระ', '#e5bf79'],
    40: ['หอกระจกจันทรา', '#c6b1f0'],
    50: ['กี่ทอตำรา', '#92d6bc'],
    60: ['วิหารอักษรเถ้า', '#efa485'],
    70: ['หอสังเกตการณ์คัมภีร์สายฟ้า', '#acc9fb'],
    80: ['หอสมุดหมึกบาดาล', '#90d8df'],
    90: ['สุสานคัมภีร์เงา', '#c1a2ed'],
    100: ['หอสมุดนอกกาล', '#d9c9fb'],
  },
  gear: {
    20: ['โรงหลอมเหล็กกล้า', '#f2a968'],
    30: ['วิหารดาบพายุ', '#acdacc'],
    40: ['โรงตีเหล็กใต้สมุทร', '#94d9d0'],
    50: ['เตาอาคมแมกมา', '#f4a678'],
    60: ['ปราการคลังกระดอง', '#c4c88e'],
    70: ['คลังศาสตราอัสนี', '#f6d293'],
    80: ['คลังศาสตราหมึกมิติ', '#c9a3e6'],
    90: ['เตาหลอมเนเธอร์', '#f09877'],
    100: ['คลังศาสตราดารา', '#b4d5fe'],
  },
});

export function getRiftBackground(rift) {
  const type = rift?.type === 'gear' ? 'gear' : 'card';
  if (!rift || !Object.hasOwn(ART[type], rift.tier)) return null;
  const [title, accent] = ART[type][rift.tier];
  const finalBoss = rift.tier === 100 && rift.stage === 2;
  const file = `${type}-${rift.tier}${finalBoss ? '-boss' : ''}`;
  return {
    src: new URL(`../assets/rift-rooms/${file}.webp`, import.meta.url).href,
    title: finalBoss ? (type === 'gear' ? 'บัลลังก์คลังศาสตรานิรันดร์' : 'วิหารคัมภีร์อนันตกาล') : title,
    accent,
  };
}

const images = new Map();

export function loadRiftBackground(art) {
  if (!art) return null;
  if (!images.has(art.src)) {
    const image = new Image();
    image.src = art.src;
    images.set(art.src, image);
  }
  return images.get(art.src);
}

export function drawRiftAtmosphere(g, rift, art, now, reducedMotion) {
  const { stage = 0, tier, type } = rift;
  const gear = type === 'gear';
  const time = reducedMotion ? 0 : now / 1000;
  const count = reducedMotion ? 5 : 10 + stage * 3;
  g.save();
  g.fillStyle = art.accent;

  // At the deeper gates, the rift seams extend across the distant floor.
  g.globalAlpha = .08 + stage * .025;
  for (let marker = 0; marker <= stage; marker++) {
    const inset = marker * 16;
    g.fillRect(16 + inset, 144 + marker * 5, 42 - marker * 8, 1);
    g.fillRect(262 + marker * 8, 144 + marker * 5, 42 - marker * 8, 1);
  }

  for (let i = 0; i < count; i++) {
    const seed = (i + 1) * 2.399 + tier;
    const edge = i % 2 === 0 ? 14 : 241;
    const drift = Math.sin(time * .69 + seed) * (gear ? 6 : 13);
    const x = Math.round(edge + (i * 31 % 65) + drift);
    const y = Math.round(128 - ((i * 23 + tier + time * (gear ? 8 : 5)) % 113));
    g.globalAlpha = (.14 + .29 * Math.max(0, Math.cos(time * .9 + seed))) * (reducedMotion ? .55 : 1);
    if (tier === 80 || (gear && tier === 40)) {
      // The submerged arenas have open bubbles with one bright rim.
      g.fillRect(x - 1, y - 1, 2, 1);
      g.fillRect(x - 2, y, 1, 2);
      g.fillRect(x + 1, y, 1, 2);
      g.fillRect(x - 1, y + 2, 2, 1);
    } else if (!gear && tier === 40) {
      g.fillRect(x - 3, y, 7, 1);
      g.fillRect(x, y - 2, 1, 5);
    } else if (!gear && tier === 50) {
      const strand = Math.round(Math.sin(time * .58 + seed) * 4);
      g.fillRect(x, y, 1, 4);
      g.fillRect(x + Math.sign(strand), y + 4, 1, 3);
    } else if (tier === 70) {
      const bend = i % 2 ? 1 : -1;
      g.fillRect(x, y - 2, 1, 3);
      g.fillRect(x + bend, y, 2, 1);
      g.fillRect(x + bend * 2, y, 1, 2);
    } else if (!gear && tier === 60) {
      g.fillRect(x, y, 1, 2);
      if (i % 3 === 0) g.fillRect(x - 1, y + 3, 1, 1);
    } else if (!gear && tier === 90) {
      g.fillRect(x - 3, y, 5, 1);
      g.fillRect(x + 1, y + 1, 3, 1);
    } else if (gear) {
      g.fillRect(x, y, 2, tier === 70 ? 3 : 1);
      if (i % 3 === 0) g.fillRect(x - 2, y + 2, 1, 1);
    } else {
      g.fillRect(x, y, 1, 3);
      if (i % 2 === 0) {
        g.fillRect(x + 1, y, 2, 1);
        g.fillRect(x - 1, y + 2, 2, 1);
      }
    }
  }

  // A quiet, bounded halo marks the final wave. It stays behind combat actors.
  if (stage === 2) {
    const center = gear ? 218 : 172;
    for (let i = 0; i < 13; i++) {
      const angle = i * Math.PI * 2 / 13 + time * (gear ? -.23 : .17);
      g.globalAlpha = .17 + i % 3 * .05;
      g.fillRect(Math.round(center + Math.cos(angle) * 63), Math.round(59 + Math.sin(angle) * 32), 2, 1);
    }
  }
  g.restore();
}
