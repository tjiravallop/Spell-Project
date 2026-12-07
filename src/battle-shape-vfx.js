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

export function drawBattleShape(ctx, event, start, target, progress, back = null) {
  const { VFX, VFXComposer, VFX_DATA, canvas, context } = art();
  const elements = [...new Set(event.elements?.length ? event.elements : [event.element])]
    .filter(id => Object.hasOwn(VFX_DATA.elements, id));
  const fused = elements.length === 2 ? getFusedElementFromComponents(...elements) : null;
  const neutralArt = usesNeutralArt(event);
  const element = neutralArt ? 'fire' : fused ?? elements[0] ?? event.element;
  const blend = elements.length > 1 && !fused ? elements : null;
  const list = back ? [target, back] : [target];
  const battleScene = { start, main:target, next:back, list, ts:list,
    contact: actor => actor.contactX ?? actor.x,
    hitAt: back ? event.backContactFrac ?? .72 : .65,
    frontAt: back ? event.frontContactFrac ?? .45 : null,
  };
  const options = {
    shape:shapeFor(event), element, power:powerFor(event), palette:'spell', battleScene,
    reduced:false, settings:{ ...VFX.defaults, size:event.lightPenalty ? .72 : 1 },
  };
  const t = clamp(progress);
  context.clearRect(0, 0, 320, 180);
  if (blend && !back) {
    if (event.form === 'axe') options.settings.size *= .6;
    VFXComposer.draw(context, options, t, { blend, modifiers:[], shots:1, blasts:0 });
  } else {
    drawExact(context, options, t);
  }
  if (!(target.ward && !back && t >= battleScene.hitAt)) {
    if (neutralArt) neutralize(context, canvas.width, canvas.height);
    else VFXComposer.recolor(context, blend ?? [element]);
  }
  ctx.save();
  try {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, 0, 0);
  } finally {
    ctx.restore();
  }
}

const body = { width:22, height:36, rows:Array.from({length:36},(_,y) => [[0,...(
  y<2?[8,14]:y<9?[6,16]:y<12?[7,15]:y<16?[4,18]:y<21?[3,21]:y<30?[4,18]:[2,19]
)]]) };

export function drawBattleShield(ctx, x, baseline, protection, { cast, progress, hit, now, reducedMotion }) {
  if (!protection.layers || protection.shieldKind === 'guard') return false;
  if (protection.element === 'veil') {
    const reveal = cast && !reducedMotion ? clamp(progress * 3.4) : 1;
    ctx.save();
    ctx.globalAlpha *= reveal;
    drawBattleWard(ctx, x, baseline - 38, 38, baseline, false);
    ctx.restore();
    return true;
  }
  const { ShieldPreview, SummonElementReference } = art();
  const size = protection.grand ? 3 : protection.large ? 1.8 : 1;
  const phase = reducedMotion ? .5 : now / 2400;
  const open = cast && !reducedMotion ? 1 - (1 - clamp(progress / .35)) ** 3 : 1;
  const opacity = open * (hit && !reducedMotion ? 1 : .83);
  const rows = Array.from({ length:protection.layers }, (_,i) => {
    const effects = protection.layerEffects?.[i] ?? [protection.element];
    const [a,b] = effects.map(id => id === 'blast' ? 'fire' : id === 'akki-blast' ? 'akki' : id);
    const fusion = a && b ? getFusedElementFromComponents(a,b) : null;
    const ids = (fusion ? [fusion] : [a,b]).filter(id => id && Object.hasOwn(SummonElementReference,id));
    return { ids, palettes:ids.length ? ids.map(id => SummonElementReference[id]) : [neutral] };
  });
  const elements = [...new Set(rows.flatMap(row => row.ids))];
  ctx.save();
  try {
    const width = 23 * size * (.76 + .24 * open);
    const height = 26 * size * (.76 + .24 * open);
    const center = baseline - Math.min(height * .79, 47);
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
      ShieldPreview.shell(ctx,x,center,width+i*3,height+i*3,palettes,phase,opacity*(i ? .65 : 1),true);
      ShieldPreview.shell(ctx,x,center,width+i*3,height+i*3,palettes,phase,opacity*(i ? .65 : 1),false);
    });
  } finally {
    ctx.restore();
  }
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
