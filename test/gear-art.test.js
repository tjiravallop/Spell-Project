import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GEAR_LIST } from '../src/gear.js';
import { GEAR_ART, GEAR_COLUMNS, GEAR_ROWS } from '../src/art/gear-designs.js';
import { CELL, gearPixels } from '../dev/gear-art/draw-gear.js';
import { itemSpriteStyle } from '../src/ui/item-sprites.js';
import { drawPlayerV2, PLAYER_V2_METRICS } from '../src/player-art-v2.js';
import { PLAYER_STYLES } from '../src/player-appearance.js';

function render(equippedGear, options = {}) {
  const { width, height, pivot } = PLAYER_V2_METRICS;
  const pixels = [];
  const ctx = {
    fillRect(x, y, w, h) {
      assert.ok(x >= 0 && y >= 0 && x+w <= width && y+h <= height);
      assert.match(this.fillStyle, /^#[a-f0-9]{6}$/i);
      pixels.push([x,y,w,h,this.fillStyle]);
    },
  };
  drawPlayerV2(ctx, ...pivot, { equippedGear, ...options });
  return JSON.stringify(pixels);
}

test('gear sheet covers the catalog with separate, padded sprites and leaves consumables alone', () => {
  const png = readFileSync(new URL('../assets/gear-icons.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), GEAR_COLUMNS*CELL);
  assert.equal(png.readUInt32BE(20), GEAR_ROWS*CELL);
  assert.equal(GEAR_ART.size, GEAR_LIST.length);
  const styles = new Set();
  const images = new Set();
  for (const def of GEAR_LIST) {
    const art = GEAR_ART.get(def.id);
    assert.equal(art.slot, def.slot);
    const style = itemSpriteStyle(def);
    assert.match(style, /gear-icons\.png/);
    styles.add(style);
    const pixels = gearPixels(art);
    assert.ok(pixels.length > 100, def.id);
    for (const [color,x,y] of pixels) {
      assert.match(color, /^#[a-f0-9]{6}$/i);
      assert.ok(x > 0 && x < CELL-1 && y > 0 && y < CELL-1, def.id);
    }
    images.add(JSON.stringify(pixels));
  }
  assert.equal(styles.size, GEAR_LIST.length);
  assert.equal(images.size, GEAR_LIST.length);
  assert.match(itemSpriteStyle({id:'rift_key_tier1'}), /item-icons\.png/);
  assert.doesNotMatch(itemSpriteStyle({slot:'weapon'}), /gear-icons\.png/);
});

test('each single-slot change gives a distinct outfit and clearing slots restores the default', () => {
  const base = render(null);
  const outfits = new Set([base]);
  for (const { id, slot } of GEAR_LIST) {
    const result = render({ [slot]: id });
    assert.ok(!outfits.has(result), id);
    outfits.add(result);
  }
  assert.equal(render({}), base);
  assert.equal(render({weapon:'ring_dragon_eye', armor:'unknown'}), base);
});

test('outfits work across player styles, pose frames, palette changes and reduced motion', () => {
  const gear = {weapon:'staff_phoenix_immortal', armor:'shroud_phoenix_rebirth', accessory:'crown_omni_genesis'};
  const styles = new Set();
  for (const style of Object.keys(PLAYER_STYLES)) {
    const appearance = {style, color:'original'};
    styles.add(render(gear,{appearance}));
    for (const [pose,count] of [['idle',6],['cast',7],['hurt',4]]) {
      for (let i=0; i<count; i++) {
        const frame = {pose, time:i*310, progress:i/count, appearance};
        assert.notEqual(render(gear,frame),render({},frame));
      }
    }
    assert.equal(render(gear,{pose:'cast',appearance,reducedMotion:true}),render(gear,{pose:'cast',appearance,progress:.5}));
    assert.notEqual(render(gear,{appearance}),render(gear,{appearance:{style,color:'silver'}}));
  }
  assert.equal(styles.size, Object.keys(PLAYER_STYLES).length);
  assert.equal(render(gear,{pose:'dead'}),'[]');
});
