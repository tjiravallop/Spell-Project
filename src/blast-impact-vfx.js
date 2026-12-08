import { AURA_PROFILES } from './summon-aura-v2.js';
import { getElementComponents, getFusedElementFromComponents } from './words.js';

const tau = Math.PI * 2;
const clamp = value => Math.min(1, Math.max(0, value));
const ease = value => 1 - (1 - clamp(value)) ** 3;
const fade = (value, from, to) => 1 - clamp((value - from) / (to - from));
const white = { dark:'#33333c', mid:'#737681', hot:'#adb1be', light:'#e4e6ed', core:'#ffffff' };

function noise(i, seed) {
  const n = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function known(id) {
  return Boolean(id && Object.hasOwn(AURA_PROFILES, id));
}

export function usesBlastImpact(event, reducedMotion) {
  if (reducedMotion || event?.type !== 'blast') return false;
  if (['meteor', 'blackhole', 'detonate', 'detonateAkki'].includes(event.spellVfx)) return false;
  if (event.target === 'player' || event.protection) {
    return !event.spellVfx && ['fire', 'akki'].includes(event.element);
  }
  return !['meteor', 'blackhole'].includes(event.element);
}

// Direct blasts carry their palettes. Secondary detonations can inherit the
// exact material pair from the projectile at that target in the same cast.
export function withBlastImpactMaterials(events, parsed, reducedMotion) {
  if (reducedMotion || !parsed?.ok) return events;
  const launched = new Map();
  const blastShotTrails = parsed.spell.blastShot ? new Map() : null;
  let tagged = null;
  for (const [i, event] of events.entries()) {
    if (event.type === 'projectile') {
      launched.set(event.target, event);
      const trail = event.form === 'blast' && blastShotTrails?.get(event.target);
      if (trail) {
        tagged ??= [...events];
        tagged[i] = { ...event, blastVfxTail:trail };
      }
    }
    if (!usesBlastImpact(event, false) || event.target === 'player') continue;
    blastShotTrails?.set(event.target, event);
    const projectile = launched.get(event.target);
    const shapeImpact = parsed.spell.form !== 'blast' && projectile && !projectile.blocked ? projectile : null;
    const source = projectile?.elements?.length ? projectile.elements : parsed.spell.elements;
    const elements = !event.elements && known(event.element) && source?.includes(event.element) ? source : null;
    if (!shapeImpact && !elements) continue;
    tagged ??= [...events];
    tagged[i] = {
      ...event,
      ...(elements && { blastVfxElements: source }),
      ...(shapeImpact && { blastVfxOrigin: shapeImpact }),
    };
  }
  return tagged ?? events;
}

function resolveMaterial(event) {
  const ids = [...new Set(event.blastVfxElements ?? event.elements ?? [event.element])].filter(known);
  const fused = ids.length === 2 ? getFusedElementFromComponents(...ids) : null;
  const palettes = (fused ? [fused] : ids).map(id => AURA_PROFILES[id]);
  const families = [...new Set(ids.flatMap(getElementComponents))];
  return { palettes: palettes.length ? palettes : [white], families };
}

function dot(g, x, y, color, opacity, width = 1) {
  if (opacity <= 0) return;
  g.fillStyle = color;
  g.globalAlpha = opacity;
  g.fillRect(Math.round(x), Math.round(y), width, 1);
}

function trace(g, points, color, opacity, width) {
  if (opacity <= 0) return;
  g.beginPath();
  g.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.globalAlpha = opacity;
  g.stroke();
}

function facet(g, points, color, opacity) {
  g.beginPath();
  g.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
  g.closePath();
  g.fillStyle = color;
  g.globalAlpha = opacity;
  g.fill();
}

function materialDebris(g, family, x, y, side, size, p, alpha) {
  if (family === 'ice') {
    facet(g, [[x-size,y+1],[x+side*size,y-size*2],[x+size,y+2],[x,y+size]],p.hot,alpha*.75);
    trace(g, [[x,y+size],[x+side*size,y-size*2]],p.core,alpha,.7);
  } else if (family === 'lightning') {
    trace(g, [[x-side*size,y+2],[x,y-2],[x+side*size*.5,y],[x+side*size*2,y-4]],p.light,alpha,1);
    dot(g,x,y-2,p.core,alpha);
  } else if (family === 'earth') {
    facet(g, [[x-size,y],[x-1,y-size],[x+size,y-1],[x+1,y+size]],p.mid,alpha);
    trace(g, [[x-size,y],[x-1,y-size],[x+size,y-1]],p.light,alpha*.85,.8);
  } else if (family === 'water') {
    trace(g, [[x-side*size,y+2],[x,y],[x+side*size*.66,y-size],[x+side*size,y-size*1.2]],p.light,alpha,1);
    dot(g,x+side*size*1.6,y-size*1.65,p.core,alpha*.8);
  } else if (family === 'wind') {
    trace(g, [[x-side*size*2,y+2],[x-side*size,y],[x,y-1],[x+side*size*2,y-1]],p.light,alpha*.76,.78);
  } else {
    dot(g,x,y,p.hot,alpha*.52,Math.max(1,size));
    dot(g,x+side*.75,y-1,p.core,alpha);
    if (family === 'fire') dot(g,x-side*size,y+2,p.mid,alpha*.67);
  }
}

function rim(g, x, y, radius, height, age, pulse, palettes, front) {
  const offset = front ? 0 : Math.PI;
  for (let i = 0; i < 21; i++) {
    const seed = i + (front ? 31 : 11);
    const a = offset + (i + noise(seed, 4) * .65) * Math.PI / 21;
    const length = (.07 + noise(seed, 5) * .11) * (1 - .37 * age);
    const r = radius * (.92 + .12 * noise(seed, 6));
    const points = Array.from({ length:7 }, (_, j) => {
      const u = a + length * j / 6;
      return [x + Math.cos(u) * (r + noise(j, seed) * 3), y + Math.sin(u) * height + (noise(j + 3, seed) - .5) * 1.4];
    });
    const p = palettes[i % palettes.length];
    const opacity = fade(age, .19, .96) * (.49 + .48 * noise(seed, 8)) * (front ? 1 : .68);
    trace(g, points, p.mid, opacity * .70, .7 + pulse * (front ? 3.1 : 2));
    trace(g, points, pulse > .42 ? p.core : p.light, opacity, .65 + pulse * 1.1);
    if (i % 2 === 0) dot(g, points[3][0] + Math.cos(a) * 4, points[3][1], p.hot, opacity * .65, 2);
  }
}

export function drawBlastImpact(g, event, x, y, fraction, hits) {
  const { palettes, families } = resolveMaterial(event);
  const primary = palettes[0];
  const start = event.spellVfx === 'blast' ? .43 : 0;
  const age = clamp((fraction - start) / (1 - start));
  const pulse = fade(age, .08, .37);
  const scale = (event.grand ? 3 : event.large ? 1.8 : 1) * (event.scale === .6 ? .8 : 1);
  const span = hits.reduce((max, hit) => Math.max(max, Math.abs(hit.x - x)), 0);
  const extent = Math.min(155, Math.max(56 * scale, span + 12));
  const radius = 6 + (extent - 6) * ease(age / .82);
  const height = Math.min(13, 3 + radius * .095);
  g.save();
  try {
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (fraction < start) {
      const gather = Math.sin(clamp(fraction / start) * Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const side = i % 2 ? 1 : -1;
        const dx = (2 + i * 2) * (1 - gather * .65);
        dot(g, x + side * dx, y - 2 - (i % 3) * (2 - gather), primary.light, gather * .75);
      }
      return;
    }
    // One pressure front per detonation. Separate short accents follow the
    // already scheduled contacts while the primary ring crosses the floor.
    rim(g, x, y, radius, height, age, pulse, palettes, false);
    for (let i = 0; i < 30; i++) {
      const side = i % 2 ? 1 : -1;
      const x1 = x + side * (3 + radius * (.26 + .76 * noise(i, 14)));
      const y1 = y - Math.sin(age * Math.PI) * (3 + 19 * noise(i, 15) * Math.min(scale, 2)) - noise(i, 16) * 3;
      const alpha = fade(age, .16 + .41 * noise(i, 17), .91) * (.56 + .44 * noise(i, 18));
      const p = palettes[i % palettes.length];
      materialDebris(g, families[i % (families.length || 1)], x1, y1, side, 1 + Math.round(noise(i, 19) * 2), p, alpha);
    }
    if (pulse > 0) {
      const h = 4 + Math.min(12, (age * 21 + 4) * scale);
      facet(g, [[x-11*scale,y],[x-4,y-2],[x+1,y-h],[x+4,y-3],[x+12*scale,y],[x+1,y+2]], primary.hot, pulse*.62);
      facet(g, [[x-6*scale,y],[x-1,y-1],[x+1,y-h*.7],[x+3,y-1],[x+7*scale,y],[x+1,y+1]],primary.core,pulse*.94);
      for (let i = 0; i < 8; i++) {
        const s = i % 2 ? 1 : -1, d = (8 + noise(i, 30) * 34) * Math.min(scale, 1.8);
        trace(g, [[x+s*3,y-1],[x+s*d*.58,y-2-d*.12],[x+s*d,y-4-d*.31]],
          i % 3 ? primary.hot : primary.light,pulse*(.37+noise(i, 31)*.55),i % 3 ? .8 : 1.25);
      }
    }
    rim(g, x, y, radius, height, age, pulse, palettes, true);
    for (const hit of hits) {
      if (hit.damage.amount <= 0 || Math.abs(hit.x - x) < 4 || fraction < hit.arrival) continue;
      const life = fade(fraction - hit.arrival, 0, .20);
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1;
        materialDebris(g, families[i % (families.length || 1)], hit.x + side*(3+i*2), y - 2 - i*2, side, 1, primary, life*.87);
      }
    }
  } finally {
    g.restore();
  }
}
