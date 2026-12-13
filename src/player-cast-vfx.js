import { AURA_PROFILES } from './summon-aura-v2.js';
import { getElementComponents, getFusedElementFromComponents } from './words.js';

const tau = Math.PI * 2;
const clamp = n => Math.max(0, Math.min(1, n));
const neutral = { dark:'#3d394b', mid:'#77738e', hot:'#a9a6bd', light:'#dedbec', core:'#fffaff' };
const recoveryGlyph = {
  heal: { mid:'#3f8f74', hot:'#70c9a5', light:'#a6efca', core:'#e9fff1' },
  blood: { mid:'#930e37', hot:'#ed2954', light:'#ff7690', core:'#fff0e4' },
  mana: { mid:'#535aaf', hot:'#748fff', light:'#a5cbff', core:'#e7efff' },
};
const prepared = {
  blackhole:'blackhole-open', death:'damage', meteor:'blast', blast:'blast',
  ascension:'ascension', timestop:'timestop', shield:'shield', heal:'heal',
  detonate:'blast', fill:'heal', empower:'buff', bless:'buff', summon:'summon_invoke',
};

function castEvent(event, spell) {
  if (spell.form === 'shield' && spell.delayed) return event.type === 'shield-delay';
  if (spell.form === 'fill' && spell.resource === 'mana') return event.type === 'mana-refund' && event.restored === true;
  const type = prepared[spell.form];
  if (!type) return event.type === 'projectile' && event.form === spell.form;
  if (event.type !== type) return false;
  if (spell.form === 'death' || spell.form === 'meteor') return event.element === spell.form;
  if (spell.form === 'detonate') return event.target === 'player';
  if (type === 'heal') return event.source === 'player' && event.target === 'player';
  if (type === 'buff') return event.source === spell.form;
  return true;
}

export function withCastGlyph(events, parsed, reducedMotion, radiance = 0) {
  if (!parsed?.ok || reducedMotion) return events;
  const { spell } = parsed;
  const index = events.findIndex(event => castEvent(event, spell));
  if (index < 0) return events;
  const cast = events[index];
  const elements = cast.elements?.length ? cast.elements
    : spell.elements?.length ? spell.elements : [cast.element ?? spell.element ?? spell.effect];
  const marked = [...events];
  marked[index] = { ...cast, castGlyph: {
    elements, radiance, ground: spell.type !== 'attack' && spell.form !== 'empower',
    recovery: spell.form === 'heal' ? 'heal' : spell.form === 'fill' ? spell.resource : undefined,
    scale: spell.grand ? 1.45 : spell.large ? 1.22 : 1,
  } };
  return marked;
}

function palettes(elements) {
  const ids = [...new Set(elements)].filter(id => id && Object.hasOwn(AURA_PROFILES, id));
  const fusion = ids.length === 2 ? getFusedElementFromComponents(...ids) : null;
  return fusion ? [AURA_PROFILES[fusion]] : ids.length ? ids.map(id => AURA_PROFILES[id]) : [neutral];
}

export function empoweredElements(event, buffs, turn) {
  return (event.elements?.length ? event.elements : [event.element]).filter(id =>
    getElementComponents(id).some(family => {
      const buff = buffs?.[family];
      return buff?.source === 'empower' && buff.expires >= turn;
    }),
  );
}

export function blessingElements(buffs, turn) {
  return Object.keys(buffs ?? {}).filter(family => buffs[family]?.source === 'bless' && buffs[family].expires >= turn);
}

function trace(g, points, color, alpha, width) {
  g.beginPath();
  g.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.globalAlpha = alpha;
  g.stroke();
}

function dot(g, x, y, color, alpha, size = 1) {
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), size, 1);
}

function arc(g, x, y, rx, ry, a, b, color, alpha, width = 1) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, a, b);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.globalAlpha = alpha;
  g.stroke();
}

export function drawCastGlyph(g, glyph, x, baseline, t) {
  if (t <= 0 || t >= .37) return;
  const phase = clamp(t / .37), open = 1 - (1 - clamp(phase / .40)) ** 3;
  const alpha = open * (1 - clamp((phase - .53) / .47));
  const cx = glyph.ground ? x : x + 22;
  const cy = glyph.ground ? baseline + 1 : baseline - 28;
  const rx = (glyph.ground ? 23 : 7.5) * glyph.scale * (.72 + .28 * open);
  const ry = (glyph.ground ? 5.4 : 16.5) * glyph.scale * (.72 + .28 * open);
  const colors = glyph.recovery ? [recoveryGlyph[glyph.recovery] ?? neutral] : palettes(glyph.elements);
  g.save();
  try {
    for (let i = 0; i < 8; i++) {
      const p = colors[i % colors.length], a = i * tau / 8 + phase * .24;
      arc(g, cx, cy, rx, ry, a, a + .48, p.mid, alpha * .82, 2);
      arc(g, cx, cy, rx, ry, a + .07, a + .43, p.light, alpha * .88, .77);
      const xx = cx + Math.cos(a + .20) * rx, yy = cy + Math.sin(a + .20) * ry;
      if (i % 2 === 0) {
        trace(g, [[xx-2,yy-1],[xx,yy-2],[xx+2,yy-1]], p.hot, alpha, .85);
        dot(g, xx, yy+1, p.core, alpha*.86);
      } else dot(g, cx+(xx-cx)*1.16, cy+(yy-cy)*1.16, p.light, alpha*.72);
    }
  } finally { g.restore(); }
}

export function drawBuffApplication(g, event, x, baseline, t) {
  if (t < .18 || t > .82) return;
  const u = (t - .18) / .64, alpha = Math.sin(u * Math.PI);
  const rawElements = event.castGlyph?.elements ?? (event.elements?.length ? event.elements : event.element ? [event.element] : event.families ?? []);
  const colors = palettes(rawElements);
  const scale = event.grand ? 1.25 : event.large ? 1.12 : 1;
  g.save();
  try {
    if (event.source === 'empower') {
      for (let i = 0; i < 5; i++) {
        const p = colors[i % colors.length], side = i % 2 ? -1 : 1;
        const yy = baseline - 27 + side * (5 + i * 2) * scale;
        const reach = (17 + i * 2) * scale * (1 - u * .72);
        const end = [x + 19, baseline - 29];
        const path = [[x + 19 - reach, yy], [x + 17 - reach * .57, yy + side * 3],
          [x + 18 - reach * .24, end[1] + side * 3], end];
        trace(g, path, p.mid, alpha * .58, 2);
        trace(g, path, p.light, alpha * .95, .82);
        dot(g, path[1][0] - side * 3, path[1][1], p.hot, alpha * .67);
      }
      dot(g, x + 19, baseline - 29, colors[0].core, alpha, 2);
    } else {
      for (let i = 0; i < 5; i++) {
        const p = colors[i % colors.length], a = Math.PI * 1.07 + i * .52;
        arc(g, x, baseline - 20, 21 * scale, 16 * scale, a, a + .43, p.mid, alpha * .56, 2);
        arc(g, x, baseline - 20, 21 * scale, 16 * scale, a + .04, a + .39, p.light, alpha * .94, .78);
      }
      for (let i = 0; i < 10; i++) {
        const p = colors[i % colors.length], dx = (i % 2 ? 1 : -1) * (7 + i * 1.31) * scale;
        const yy = baseline - 36 + ((u * 47 + i * 4.7) % 32);
        trace(g, [[x + dx, yy - 5], [x + dx, yy]], p.hot, alpha * .48, .72);
        dot(g, x + dx, yy, p.light, alpha * .93);
      }
    }
  } finally { g.restore(); }
}

export function drawBlessStatus(g, elements, x, baseline, now, reducedMotion) {
  if (!elements.length) return;
  const colors = palettes(elements);
  const phase = reducedMotion ? .38 : now / 1150;
  g.save();
  try {
    for (let i = 0; i < 2; i++) {
      const p = colors[i % colors.length], a = i ? Math.PI*1.50 : Math.PI*1.09;
      arc(g,x,baseline-18,15,13,a,a+.76,p.light,.36,.85);
    }
    if (reducedMotion) return;
    for (let i = 0; i < 5; i++) {
      const p = colors[i % colors.length], y = (phase + i*.27)%1;
      const dx = (i % 2 ? 1 : -1)*(9+i*2);
      dot(g,x+dx,baseline-31+y*23,p.light,Math.sin(y*Math.PI)*.64);
    }
  } finally { g.restore(); }
}

export function drawEmpoweredRelease(g, elements, startX, x, y, travel) {
  if (travel <= .27 || travel >= .90) return;
  const u = (travel - .27) / .63, alpha = Math.sin(u*Math.PI);
  const colors = palettes(elements);
  const tail = Math.min(29, Math.max(4, x-startX));
  g.save();
  try {
    for (const side of [-1,1]) {
      const p = colors[(side+1)/2 % colors.length];
      const curve = [[x-tail,y+side*6],[x-tail*.65,y+side*3],[x-tail*.27,y+side*4],[x+2,y+side]];
      trace(g,curve,p.mid,alpha*.43,1.65);
      trace(g,curve.slice(1),p.light,alpha*.82,.75);
      dot(g,x-tail*.46,y+side*6,p.hot,alpha*.71);
    }
    dot(g,x,y,colors[0].core,alpha*.88,2);
  } finally { g.restore(); }
}
