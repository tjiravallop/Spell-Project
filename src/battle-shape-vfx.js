import { coverage, drawPulse, envelope, spellScale } from './spell-presentation.js';
import { createLabShapeArt } from './lab-shape-art.js';
import { getElementComponents, getFusedElementFromComponents } from './words.js';
import { prepareSummonAuraV2, drawSummonAuraLayerV2 } from './summon-aura-v2.js';

const forms = new Set(['shot', 'spear', 'axe', 'chakram', 'beam', 'wave', 'storm']);
const basic = ['fire','ice','lightning','earth','water','wind'];
const neutral = {
  body: { shadow:'#33334d', midtone:'#666597', highlight:'#adb2da' },
  aura: { hot:'#838ed0', light:'#c8d2ff', core:'#f3f4ff' },
};
const clamp = value => Math.max(0, Math.min(1, value));
let runtime;

function art() {
  if (runtime) return runtime;
  const source = createLabShapeArt();
  const canvas = source.VFX.canvas(320, 180);
  runtime = { ...source, canvas, context: source.VFX.context(canvas) };
  return runtime;
}

function powerFor(event) {
  return event.grand ? 'grand' : event.large ? 'large' : 'normal';
}

function shapeFor(event) {
  // Blast Shot produces the floor blast first, then a standard projectile event.
  return event.form === 'blast' ? 'shot' : event.form;
}

function usesNeutralArt(event) {
  return (event.form === 'storm' && event.element === 'storm')
    || (event.element === 'blast' && (event.form === 'blast' || (event.form === 'shot' && event.shellBlast)));
}

function neutralize(ctx, width, height) {
  const pixels = ctx.getImageData(0, 0, width, height);
  const rgba = pixels.data;
  for (let i = 0; i < rgba.length; i += 4) {
    if (!rgba[i + 3]) continue;
    rgba[i+3] = coverage(rgba[i+3], (i/4)%width);
    const luma = Math.round(rgba[i] * .2126 + rgba[i + 1] * .7152 + rgba[i + 2] * .0722);
    rgba[i] = rgba[i + 1] = rgba[i + 2] = luma;
  }
  ctx.putImageData(pixels, 0, 0);
}

export function hasBattleShape(event, reducedMotion) {
  return !reducedMotion && event?.type === 'projectile' && forms.has(shapeFor(event))
    && (usesNeutralArt(event) || basic.includes(event.element) || (event.element && Object.hasOwn(art().VFX_DATA.elements, event.element)));
}

function drawExact(g, o, t) {
  const { VFXComposer: composer, VFX_DATA: data, EarthAxe } = art();
  if (o.shape === 'chakram') return composer.drawChakram(g, o, t);
  if (o.shape === 'axe') {
    const scaled = { ...o, settings: { ...o.settings, size: o.settings.size * .6 } };
    const drawAxe = (ctx, options) => options.element === 'earth' ? EarthAxe.draw(ctx, options, t) : composer.drawLegacy(ctx, options, t);
    const [a,b] = getElementComponents(o.element);
    if (data.elements[o.element].tier === 1) return drawAxe(g, scaled);
    const first = { ...scaled, element:a };
    if (!b || (t >= .65 && o.battleScene.main.ward)) return drawAxe(g, first);
    const second = { ...scaled, element:b };
    return composer.mergeMaterials(g, q => drawAxe(q, first), q => {
      if (t >= .65 && ['fire','wind','earth'].includes(b)) composer.axeImpactMaterial(q, second, t);
      else drawAxe(q, second);
    }, t >= .65);
  }
  if (composer.inheritedSpear(o)) return composer.drawInheritedSpear(g, o, t);
  if (composer.inheritedBeam(o)) return composer.drawInheritedBeam(g, o, t);
  if (composer.inheritedWave(o)) return composer.drawInheritedWave(g, o, t);
  if (composer.inheritedStorm(o)) return composer.drawInheritedStorm(g, o, t);
  return composer.drawLegacy(g, o, t);
}

export function drawBattleShape(ctx, event, start, target, progress, back = null, sweepTargets = null) {
  const { VFX, VFXComposer, VFX_DATA, canvas, context } = art();
  const elements = [...new Set(event.elements?.length ? event.elements : [event.element])]
    .filter(id => Object.hasOwn(VFX_DATA.elements, id));
  const fused = elements.length === 2 ? getFusedElementFromComponents(...elements) : null;
  const neutralArt = usesNeutralArt(event);
  const element = neutralArt ? 'fire' : fused ?? elements[0] ?? event.element;
  const blend = elements.length > 1 && !fused ? elements : null;
  const list = sweepTargets ?? (back ? [target, back] : [target]);
  const origin = { x: Math.round(start.x + 8), y: Math.round(start.y) };
  const battleScene = { start:origin, main:target, next:back, list, ts:list,
    contact: actor => actor.contactX ?? actor.x,
    hitAt: back ? event.backContactFrac ?? .72 : .65,
    frontAt: back ? event.frontContactFrac ?? .45 : null,
    simultaneous: Boolean(sweepTargets),
  };
  const t = clamp(progress);
  const beat = envelope(event, t, battleScene.frontAt ?? battleScene.hitAt);
  const options = {
    shape:shapeFor(event), element, power:powerFor(event), palette:'spell', battleScene,
    reduced:false, settings:{ ...VFX.defaults, size:beat.size / spellScale(event) },
  };
  context.clearRect(0, 0, 320, 180);
  if (blend && !back && !['wave', 'storm'].includes(options.shape)) {
    if (event.form === 'axe') options.settings.size *= .6;
    VFXComposer.draw(context, options, t, { blend, modifiers:[], shots:1, blasts:0 });
  } else {
    drawExact(context, options, t);
  }
  if (!(target.ward && !back && !sweepTargets && t >= battleScene.hitAt)) {
    if (neutralArt) neutralize(context, canvas.width, canvas.height);
    else VFXComposer.recolor(context, blend ?? [element], coverage);
  }
  ctx.save();
  try {
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha *= beat.opacity;
    ctx.drawImage(canvas, 0, 0);
    const tint = VFX_DATA.elements[element]?.aura?.light ?? '#ffe5ac';
    if (t < beat.release) drawPulse(ctx,origin.x,origin.y,beat.rank,t/beat.release,tint,true);
    for (const actor of list) {
      const contact = actor === target && back ? battleScene.frontAt : battleScene.hitAt;
      if (t >= contact && !actor.ward) {
        drawPulse(ctx, battleScene.contact(actor), actor.y, beat.rank, (t-contact)/.18, tint);
      }
    }
  } finally {
    ctx.restore();
  }
}

const body = { width:22, height:36, rows:Array.from({length:36},(_,y) => [[0,...(
  y<2?[8,14]:y<9?[6,16]:y<12?[7,15]:y<16?[4,18]:y<21?[3,21]:y<30?[4,18]:[2,19]
)]]) };

export function drawBattleShield(ctx, x, baseline, protection, { cast, progress, hit, now, reducedMotion, tallCaster = false }) {
  const layerEffects = Array.from({ length: protection.layers ?? 0 }, (_, i) => protection.layerEffects?.[i] ?? [protection.element]);
  if (!protection.layers || protection.shieldKind === 'guard' || protection.shieldKind === 'brace'
    || protection.element === 'brace' || layerEffects.some(effects => effects.includes('brace'))) {
    return false;
  }
  const canvasW = ctx.canvas?.width ?? 320;
  const canvasH = ctx.canvas?.height ?? 180;
  const maxRx = Math.max(12, Math.min(x - 2, canvasW - 2 - x));
  const maxBottom = Math.min(canvasH - 2, baseline + 12);
  const minTop = 4;
  const maxRy = Math.max(12, Math.floor((maxBottom - minTop) / 2));

  const veilIndices = [];
  const elementalLayers = [];
  layerEffects.forEach((effects, i) => {
    if (effects.includes('veil')) veilIndices.push(i);
    else elementalLayers.push({ effects, i });
  });

  const drawVeilLayers = () => {
    if (!veilIndices.length) return;
    const reveal = cast && !reducedMotion ? clamp(progress * 3.4) : 1;
    ctx.save();
    try {
      ctx.globalAlpha *= reveal;
      veilIndices.slice(0, 4).forEach((layerIdx, order) => {
        const detail = protection.details?.[layerIdx];
        const isGrand = Boolean(detail ? detail.grand : protection.grand);
        const isLarge = Boolean(detail ? detail.large : protection.large);
        const veilScale = isGrand ? 2.2 : isLarge ? 1.5 : 1;
        const width = Math.min(maxRx * 2, Math.round((tallCaster ? 52 : 38) * veilScale) + order * 6);
        const height = Math.min(baseline - minTop, Math.round((tallCaster ? 57 : 38) * veilScale) + order * 5);
        drawBattleWard(ctx, x, baseline - height, width, baseline, false);
      });
    } finally {
      ctx.restore();
    }
  };

  if (!elementalLayers.length) {
    drawVeilLayers();
    return true;
  }

  const { ShieldPreview, SummonElementReference } = art();
  const size = protection.grand ? 3 : protection.large ? 1.8 : 1;
  const phase = reducedMotion ? .5 : now / 2400;
  const open = cast && !reducedMotion ? 1 - (1 - clamp(progress / .35)) ** 3 : 1;
  const opacity = open * (hit && !reducedMotion ? 1 : tallCaster ? .62 : .83);
  const rows = elementalLayers.map(({ effects }) => {
    const [a,b] = effects.map(id => id === 'blast' ? 'fire' : id === 'akki-blast' ? 'akki' : id);
    const fusion = a && b ? getFusedElementFromComponents(a,b) : null;
    const ids = (fusion ? [fusion] : [a,b]).filter(id => id && Object.hasOwn(SummonElementReference,id));
    return { ids, palettes:ids.length ? ids.map(id => SummonElementReference[id]) : [neutral] };
  });
  const elements = [...new Set(rows.flatMap(row => row.ids))];
  ctx.save();
  try {
    const visibleCount = Math.min(rows.length, 4);
    const layerPad = Math.max(0, visibleCount - 1) * 2;
    const width = Math.min(maxRx - layerPad, (tallCaster ? 28 : 23) * size * (.76 + .24 * open));
    const height = Math.min(maxRy - layerPad, (tallCaster ? 32 : 26) * size * (.76 + .24 * open));
    const maxLayerRy = height + layerPad;
    const center = Math.max(minTop + maxLayerRy, Math.min(maxBottom - maxLayerRy, baseline - Math.min(height * .79, 56)));
    // Summon aura clips its left edge for summons. Shift the input anchor to keep both of the player's flanks.
    const offset = 100;
    for (const element of elements) {
      const aura = prepareSummonAuraV2({
        element,art:body,left:x+offset-11,top:baseline-36,scale:1,groundX:x+offset,groundY:baseline,
        grand:Boolean(protection.grand),timeMs:now,reducedMotion,intensity:opacity*(cast ? .87 : .53),density:1,
      });
      ctx.save();
      ctx.translate(-offset,0);
      for (const layer of ['ground','rear','rim','foreground','particles']) drawSummonAuraLayerV2(ctx,aura,layer);
      ctx.restore();
    }
    rows.forEach(({palettes},i) => {
      if (i > 3) return;
      const rx = Math.min(maxRx, width + i * 2);
      const ry = Math.min(maxRy, height + i * 2);
      ShieldPreview.shell(ctx,x,center,rx,ry,palettes,phase,opacity*(i ? .65 : 1),true);
      ShieldPreview.shell(ctx,x,center,rx,ry,palettes,phase,opacity*(i ? .65 : 1),false);
    });
  } finally {
    ctx.restore();
  }
  drawVeilLayers();
  return true;
}

export function drawBattleWard(ctx, x, top, width, baseline, outlineOnly) {
  ctx.save();
  try {
    const radius = width / 2;
    const height = baseline - top;
    ctx.beginPath();
    ctx.moveTo(x-radius,baseline);
    ctx.ellipse(x,baseline,radius,height,0,Math.PI,2*Math.PI);
    ctx.closePath();
    ctx.fillStyle = 'rgba(225,228,235,0.065)';
    if (!outlineOnly) ctx.fill();
    ctx.strokeStyle = outlineOnly ? 'rgba(213,222,234,0.54)' : 'rgba(213,222,234,0.42)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x,baseline,radius,height,0,Math.PI*1.1,Math.PI*1.64);
    ctx.strokeStyle = 'rgba(239,243,250,0.56)';
    ctx.stroke();
  } finally {
    ctx.restore();
  }
}
