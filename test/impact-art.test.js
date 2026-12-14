import { drawFusionEffect } from '../src/fusion-effects.js';
import { FUSION_COMPONENTS } from '../src/words.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawImpact, drawEruption, drawDisplacement, drawMagneticField } from '../src/impact-art.js';
import { Battlefield } from '../src/render.js';

function capture(draw) {
  const pixels = [];
  const g = {
    globalAlpha: 1, save() {}, restore() {},
    fillRect(...rect) {
      assert.ok(rect.every(Number.isInteger));
      pixels.push([this.fillStyle, ...rect]);
    },
  };
  draw(g);
  return pixels;
}

test('meteor starts white-hot, tumbles through reproducible frames and fades out', () => {
  const frame = t => capture(g => drawEruption(g, 160, 146, t));
  assert.ok(frame(0).some(([color]) => color === '#fffde3'));
  assert.deepEqual(frame(.4), frame(.4));
  assert.ok(frame(.4).some(([, , y]) => y < 100));
  assert.equal(frame(1).length, 0);
});

test('element impacts use distinct pixel trails and expire', () => {
  const themes = ['fire','ice','water','earth','wind','lightning','blackhole','heal','shield'];
  const frame = (theme,t) => capture(g => drawImpact(g, { theme, x: 140, y: 120 }, t));
  const unique = new Set(themes.map(theme => JSON.stringify(frame(theme,.4))));
  assert.equal(unique.size, themes.length);
  assert.equal(frame('fire',1).length, 0);
});

test('pull particles converge toward the destination from either side', () => {
  for (const from of [80,240]) {
    const pixels = capture(g => drawDisplacement(g,from,160,.95,true));
    assert.ok(pixels.length && pixels.every(([,x]) => Math.abs(x-160)<20));
  }
});

test('meteor pauses at the artwork contact and respects reduced motion', () => {
  const field = Object.create(Battlefield.prototype);
  field.settings = { reducedMotion: false };
  field.events = [{ type: 'blast', spellVfx: 'meteor' }];
  field.eventEnds = [1000];
  assert.equal(field.eventContactDelay(0), 580);
  field.settings.reducedMotion = true;
  field.impacts = [];
  field.addImpact({ theme: 'fire' });
  assert.equal(field.impacts.length, 0);
  assert.equal(field.eventContactDelay(0), 0);
});

test('secondary hits use the monster slot or the measured boss chest', () => {
  const field = Object.create(Battlefield.prototype);
  field.getEnemyVisualMetrics = () => null;
  assert.deepEqual(field.impactPoint({}, 180), { x: 180, y: 122 });
  const chest = { x: 204, y: 87 };
  field.getEnemyVisualMetrics = () => ({ chest });
  assert.deepEqual(field.impactPoint({}, 180), chest);
});

test('all fusion impacts retain distinct pairs of materials', () => {
  const signatures = Object.keys(FUSION_COMPONENTS).map(theme =>
    JSON.stringify(capture(g => drawImpact(g, { theme, x: 122, y: 100 }, .35))));
  assert.equal(new Set(signatures).size, 15);
});

test('magnetic field follows either pull direction and vanishes at rest', () => {
  const field = (a,b,t) => capture(g => drawMagneticField(g,{x:a,y:122},{x:b,y:122},t));
  const right = field(160,210,.45);
  const left = field(210,160,.45);
  assert.ok(right.some(([color]) => color === '#ff5570'));
  assert.ok(right.some(([color]) => color === '#58baff'));
  assert.ok(right.every(([,x],i) => x+left[i][1] === 370));
  assert.equal(field(160,210,1).length,0);
});

test('fusion side effects have distinct deterministic frames and fade out', () => {
  const frames = new Set();
  for (const id of Object.keys(FUSION_COMPONENTS).filter(id => id !== 'magnet')) {
    const frame = t => capture(g => drawFusionEffect(g, id, {x:180,y:120}, t));
    assert.ok(frame(.45).length, id);
    assert.deepEqual(frame(.45), frame(.45), id);
    assert.notDeepEqual(frame(.45), frame(.75), id);
    assert.equal(frame(1).length, 0);
    frames.add(JSON.stringify(frame(.45)));
  }
  assert.equal(frames.size, 14);
});

test('shockstream draws a connecting arc only for a different wet target', () => {
  const point = { x: 240, y: 122 };
  const frame = origin => capture(g => drawFusionEffect(g, 'shockstream', point, .4, origin));
  assert.deepEqual(frame(point), frame(null));
  assert.ok(frame({ x: 170, y: 122 }).some(([,x]) => x < 180));
});
