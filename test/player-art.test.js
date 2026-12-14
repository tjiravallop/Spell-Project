import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYER_STYLES, PLAYER_OUTFIT_COLORS } from '../src/player-appearance.js';
import { drawPlayerV2, PLAYER_V2_METRICS } from '../src/player-art-v2.js';
import { createRun, equipGearItem, unequipGearItem, GEAR_LIST } from '../src/run.js';
import { CASTERS, INDEX } from '../src/art/player-sprites.js';

const {width,height,pivot}=PLAYER_V2_METRICS;
const styles=Object.keys(PLAYER_STYLES);
const slots=['weapon','armor','accessory'];
const sets=slots.map(slot=>GEAR_LIST.filter(item=>item.slot===slot).map(item=>item.id));
const outfit=i=>Object.fromEntries(slots.map((slot,j)=>[slot,sets[j][i]]));
const frames={idle:8,cast:11,hurt:6,guard:7,fall:5};
function render(style,gear,pose='idle',i=0,color='original',reducedMotion=false) {
  const canvas=new Uint32Array(width*height);
  let clipped=false;
  const ctx={fillRect(x,y,w,h) {
    if(x<=0 || y<=0 || x+w>=width || y+h>=height || w<1 || h!==1)clipped=true;
    canvas.fill(parseInt(this.fillStyle.slice(1),16)+1,y*width+x,y*width+x+w);
  }};
  const point=drawPlayerV2(ctx,...pivot,{appearance:{style,color},equippedGear:gear,
    pose,time:i*185,progress:(i+.01)/frames[pose],reducedMotion});
  assert.ok(!clipped,JSON.stringify({style,gear,pose,i}));
  assert.ok(point.staffX>0 && point.staffX<width && point.staffY>0 && point.staffY<height);
  return Buffer.from(canvas.buffer).toString('base64');
}

test('battle atlas covers every picker style, with valid dye cells and distinct silhouettes',()=>{
  assert.deepEqual(Object.keys(CASTERS),styles);
  const silhouettes=new Set();
  for(const style of styles){
    const {rows,palette,cloth}=CASTERS[style];
    assert.ok(cloth>0 && cloth<palette.length);
    assert.equal(rows.length,56);
    for(const row of rows) {
      assert.equal(row.length,52);
      for(const token of row)assert.ok(token==='.' || palette[INDEX.indexOf(token)]);
    }
    const pixels=Buffer.from(render(style,{}),'base64');
    silhouettes.add([...new Uint32Array(pixels.buffer,pixels.byteOffset,width*height)].map(x=>x?1:0).join(''));
    const dyes=Object.keys(PLAYER_OUTFIT_COLORS).map(color=>render(style,outfit(39),'idle',0,color));
    assert.equal(new Set(dyes).size,dyes.length);
  }
  assert.equal(silhouettes.size,styles.length);
});

test('switching each of the 120 items through sanctuary keeps the other slots and restores the original art',()=>{
  for(const style of styles) {
    let state=createRun('GEAR');
    state.phase='sanctuary';
    state.player.gearInventory=GEAR_LIST.map(({id})=>({id,level:0}));
    const base=render(style,{});
    for(const slot of slots)state=equipGearItem(state,outfit(0)[slot]);
    for(const slot of slots) {
      const images=new Set();
      for(const id of sets[slots.indexOf(slot)]) {
        if(state.player.equippedGear[slot]!==id)state=equipGearItem(state,id);
        const gear=state.player.equippedGear;
        assert.deepEqual(gear,{...outfit(0),[slot]:id});
        const image=render(style,gear);
        assert.ok(!images.has(image),style+' '+id);
        images.add(image);
      }
      state=equipGearItem(state,outfit(0)[slot]);
    }
    for(const slot of slots)state=unequipGearItem(state,slot);
    assert.ok(render(style,state.player.equippedGear)===base);
  }
});

test('every gear design stays inside the frame during idle, casting, guarding, recoil and falling',()=>{
  for(const style of styles)for(const [pose,count] of Object.entries(frames)) {
    const animation=new Set();
    for(let i=0;i<count;i++){
      animation.add(render(style,{},pose,i));
      for(let n=0;n<sets[0].length;n++) render(style,outfit(n),pose,i);
    }
    assert.ok(animation.size>=4,style+' '+pose);
    assert.ok(render(style,outfit(15),pose,0,'dusk',true)===render(style,outfit(15),pose,count-1,'dusk',true));
  }
});
