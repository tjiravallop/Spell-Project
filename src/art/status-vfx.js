import { STATUS_PIXELS } from './status-vfx-pixels.js';

const TAU = Math.PI * 2;
const FLAME = ['#bf3621', '#fa782d', '#ffd17a', '#fff2be'];
const WATER = ['#12779e', '#31b3dc', '#90ebfa', '#e3fdff'];
const FROST = ['#7768c4', '#91a9ed', '#c6eaff', '#f7fcff'];

function pixel(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), width, height);
}

function drawSpans(ctx, art, left, top, width, height, wobble = () => 0) {
  const [sourceWidth, sourceHeight, colors, spans] = art;
  const sx = width / sourceWidth;
  const sy = height / sourceHeight;
  for (const [x, y, length, color] of spans) {
    const lean = wobble(y / sourceHeight, x / sourceWidth);
    const x1 = Math.round(left + x * sx + lean);
    const y1 = Math.round(top + y * sy);
    ctx.fillStyle = colors[color];
    ctx.fillRect(x1, y1, Math.round(left + (x + length) * sx + lean) - x1,
      Math.round(top + (y + 1) * sy) - y1);
  }
}

function drawStatusParticles(ctx, x, floor, kind, t, lingering) {
  const count = lingering ? 7 : 12;
  const clock = t * (lingering ? 1 : 1.75);
  for (let i = 0; i < count; i++) {
    const phase = (clock + i * .618) % 1;
    const angle = i * 2.4 + t * TAU;
    const side = i % 2 ? 1 : -1;
    const spread = 8 + (i % 5) * 3;
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha *= Math.sin(phase * Math.PI) ** .7;
    if (kind === 'burn') {
      const px = x + side * spread + Math.sin(angle + phase * 4) * 4;
      const py = floor - 3 - phase * (15 + i % 5 * 4);
      pixel(ctx, px, py, 1 + (i % 3 === 0), 2, FLAME[i % 4]);
    } else if (kind === 'wet') {
      const px = x + side * (spread + phase * 10);
      const py = floor - 3 - Math.sin(phase * Math.PI) * (5 + i % 6 * 2);
      pixel(ctx, px, py, 1, 2, WATER[i % 4]);
      if (phase > .86) pixel(ctx, px - 2, floor - 1, 5, 1, WATER[1]);
    } else {
      const px = x + Math.cos(angle) * (12 + i % 5 * 3);
      const py = floor - 6 - phase * 31;
      pixel(ctx, px - 1, py, 3, 1, FROST[i % 4]);
      pixel(ctx, px, py - 1, 1, 3, FROST[(i + 1) % 4]);
    }
    ctx.globalAlpha = alpha;
  }
}

export function drawStatusVfx(ctx, x, y, kind, progress, reducedMotion, lingering = false) {
  const art = STATUS_PIXELS[kind];
  if (!art) return;
  const t = reducedMotion ? .28 : Math.max(0, Math.min(1, progress));
  const motion = t * TAU;
  const [width, height] = art;
  const spread = lingering ? .69 : kind === 'wet' ? .8 + .28 * t : .96;
  const rise = lingering ? (kind === 'burn' ? .38 : .52) : .92;
  const floor = Math.min(146, y + 20);
  const h = height * rise * (1 + .09 * Math.sin(motion * 2));
  const w = width * spread * (1 + .06 * Math.sin(motion));
  const lean = reducedMotion ? undefined : (row, col) => {
    if (kind === 'burn') return (1 - row) * 4 * Math.sin(motion * 2 + row * 7 + col * 4);
    if (kind === 'wet') return (col < .5 ? -1 : 1) * (1 - row) * 3 * Math.sin(motion + row * 5);
    return 2 * Math.sin(motion + row * 5);
  };
  ctx.save();
  ctx.globalAlpha *= lingering ? .68 : reducedMotion ? .94 : (1 - t) ** .58;
  drawSpans(ctx, art, x - w / 2, floor - h, w, h, lean);
  if (!reducedMotion) drawStatusParticles(ctx, x, floor, kind, t, lingering);
  ctx.restore();
}

// A continuous body and angled faces traced from the solid-crystal reference.
const ICE_OUTLINE = [[0,91],[6,76],[8,27],[18,17],[33,20],[47,10],[58,13],[76,1],[83,20],
  [92,29],[94,69],[99,84],[96,94],[71,100],[27,99],[8,97]];
const ICE_FACETS = [
  ['#91e4ff46', [[8,27],[18,17],[33,20],[35,75],[16,91],[6,76]]],
  ['#b0efff45', [[33,20],[47,10],[58,13],[76,1],[67,33],[35,75]]],
  ['#087db94a', [[76,1],[83,20],[92,29],[84,68],[67,33]]],
  ['#056fb641', [[35,75],[67,33],[84,68],[71,100],[27,99]]],
  ['#8ee8ff57', [[84,68],[94,69],[99,84],[96,94],[71,100]]],
  ['#69cfff55', [[0,91],[16,86],[35,75],[27,99],[8,97]]],
  ['#c9f5ff40', [[33,52],[60,28],[68,23],[38,57]]],
];
const ICE_EDGES = [
  [[18,17],[33,20],[35,75],[27,99]],
  [[35,75],[67,33],[76,1]],
  [[67,33],[84,68],[71,100]],
  [[0,91],[16,86],[35,75]],
  [[84,68],[94,69],[99,84]],
];

function iceFace(ctx, points, color) {
  const rows = points.map(([, y]) => y);
  const last = Math.ceil(Math.max(...rows));
  for (let y = Math.floor(Math.min(...rows)); y < last; y++) {
    const cuts = [];
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [x1, y1] = points[j], [x2, y2] = points[i];
      if ((y1 > y + .5) !== (y2 > y + .5)) cuts.push(x1 + (x2 - x1) * (y + .5 - y1) / (y2 - y1));
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const left = Math.ceil(cuts[i]);
      pixel(ctx, left, y, Math.max(0, Math.ceil(cuts[i + 1]) - left), 1, color);
    }
  }
}

function iceEdges(ctx, points, color) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1], [x2, y2] = points[i];
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y))));
    for (let step = 0; step <= steps; step++) {
      pixel(ctx, x + (x2 - x) * step / steps, y + (y2 - y) * step / steps, 1, 1, color);
    }
  }
}

export function drawFreezePrison(ctx, bounds, progress, now, reducedMotion, thawing = false) {
  const build = reducedMotion ? 1 : 1 - (1 - Math.min(1, progress / .48)) ** 3;
  const fade = !reducedMotion && thawing ? Math.max(0, 1 - Math.max(0, progress - .63) / .37) : 1;
  if (!fade) return;
  const actorWidth = bounds.right - bounds.left;
  const actorHeight = bounds.bottom - bounds.top;
  const width = (actorWidth * 1.35 + 8) * (.55 + .45 * build);
  const height = (actorHeight * 1.40 + 8) * (.12 + .88 * build);
  const x = (bounds.left + bounds.right) / 2;
  const bottom = bounds.bottom + 2;
  const top = Math.max(0, bottom - height);
  const transform = points => points.map(([u, v]) => [x + (u / 100 - .5) * width, top + v / 100 * (bottom - top)]);
  ctx.save();
  ctx.globalAlpha *= fade;
  iceFace(ctx, transform(ICE_OUTLINE), '#43b8f449');
  for (const [color, face] of ICE_FACETS) iceFace(ctx, transform(face), color);
  for (const edge of ICE_EDGES) iceEdges(ctx, transform(edge), '#b6f0ff8c');
  iceEdges(ctx, transform([...ICE_OUTLINE, ICE_OUTLINE[0]]), '#cbf5ffbd');

  if (!reducedMotion) {
    const alpha = ctx.globalAlpha;
    for (let i = 0; i < 5; i++) {
      const phase = ((now / 940) + i * .213) % 1;
      const px = x + (i - 2) * width * .12 + phase * 4;
      const py = top + (bottom - top) * (.27 + .58 * phase);
      ctx.globalAlpha = alpha * Math.sin(phase * Math.PI) * .86;
      pixel(ctx, px, py - 1, 1, 3, '#dffaff');
      pixel(ctx, px - 1, py, 3, 1, '#f2fdff');
    }
  }
  ctx.restore();
}
