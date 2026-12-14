// All distances are native cells on the 320 x 180 combat canvas.
const clamp = x => Math.max(0, Math.min(1, x));
export const tier = event => event.grand ? 2 : event.large ? 1 : 0;
export const spellScale = event => [1, 1.8, 3][tier(event)];

export function envelope(event, t, contact) {
  const rank = tier(event);
  const release = Math.min(.22, contact * .48);
  const travel = clamp((t - release) / Math.max(.01, contact - release));
  const age = clamp((t - contact) / Math.max(.01, 1 - contact));
  // Grow clear of the caster. Give contact a short bright peak, then
  // let the material-specific particles carry the rest of the decay.
  const grow = travel * travel * (3 - 2 * travel);
  const peak = event.form === 'beam' ? [1, 1.3, 1.6] : [1, 1.55, 2.18];
  const size = 1 + rank * .12 + (peak[rank] - 1 - rank * .12) * grow;
  return {
    size: size * (event.lightPenalty ? .72 : 1),
    opacity: t < release ? .76 + .2 * t / release : t < contact ? .94 : 1 - .32 * age,
    rank, release,
  };
}

export function drawPulse(ctx, x, y, rank, age, tint, inward = false) {
  if (age < 0 || age >= 1) return;
  const count = 6 + rank * 3;
  const radius = inward ? 4 + 14 * (1-age) : 3 + (15 + rank * 7) * (1-(1-age)**3);
  ctx.save();
  ctx.globalAlpha *= inward ? Math.sin(Math.PI * age) : 1 - age;
  for (let i=0; i<count; i++) {
    const a = i * Math.PI * 2 / count + (inward ? age : .25);
    const dx = Math.cos(a), dy = Math.sin(a);
    for (let j=0; j<3+rank; j++) {
      const d = radius - j;
      ctx.fillStyle = j === 0 ? '#fff8de' : tint;
      ctx.fillRect(Math.round(x+dx*d), Math.round(y+dy*d*.78), 1, 1);
    }
  }
  ctx.restore();
}

// The well's dark body is behind the enemy. Only its near lip and wisps
// cross the feet, so even an opaque rear boss cannot hide the spell.
export function drawWellLip(g, x, well, phase, reveal) {
  const radius = Math.round((18 + tier(well)*7)*clamp(reveal));
  if (!radius) return;
  for (let dx=-radius; dx<=radius; dx++) {
    const depth = Math.sqrt(1 - (dx/radius)**2);
    const y = Math.round(140 + 10*depth);
    const hot = Math.cos(phase*4*Math.PI + dx*.32) > .68;
    g.fillStyle = '#240e46';
    g.fillRect(x+dx,y-2,1,4);
    g.fillStyle = hot ? '#ffe3ff' : '#c368ff';
    g.fillRect(x+dx,y,1,1);
    if (hot) {
      g.fillStyle = '#9551e5';
      g.fillRect(x+dx,y-4,1,1);
    }
  }
}

// Snap translucent fringes to 16 coverage levels during the existing palette
// pass. Feather the leading edge of the caster instead of clipping the tail.
export function coverage(alpha, x) {
  const clear = clamp((x - 56) / 16);
  return Math.round(15 * clear * (alpha / 255) ** 1.25) * 17;
}
