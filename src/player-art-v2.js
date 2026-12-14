import { GEAR_ART } from './art/gear-designs.js';
import { brush, ink, trim } from './art/gear-pixels.js';
import { holdWeapon, wearArmor, wearAccessory } from './art/equipped-player.js';
import { CASTERS, INDEX } from './art/player-sprites.js';
import { embroidery, focus, grimoire, star, sunShield } from './art/player-details.js';
import { DEFAULT_APPEARANCE, isPlayerAppearance, PLAYER_OUTFIT_COLORS } from './player-appearance.js';

// Landmarks are in the picker atlas' native 52 x 56 cells. The larger frame
// reserves room for equipment, recoil, wind-up and follow-through.
const W=82, H=66, PX=37, PY=62;
export const PLAYER_V2_METRICS=Object.freeze({width:W,height:H,pivot:[PX,PY]});
const rigs = {
  runescribe: {hand:[13,21], shoulder:[20,21], head:[26,7], belt:[21,32], hem:43, reach:-2, lift:4},
  veil:       {hand:[36,20], shoulder:[31,21], head:[27,9], belt:[29,27], hem:47, reach:4, lift:6},
  sunward:    {hand:[40,27], shoulder:[32,25], head:[26,14],belt:[29,31], hem:44, reach:5, lift:3},
  alchemist:  {hand:[38,26], shoulder:[32,24], head:[26,12],belt:[32,34], hem:43, reach:6, lift:5},
  stargazer:  {hand:[36,22], shoulder:[29,22], head:[23,11],belt:[21,31], hem:47, reach:3, lift:6},
};

const sleeves={
  runescribe:['#241c1c','#433222','#60552b','#a49652','#fbd699'],
  veil:['#29112e','#56213e','#852951','#c14e75','#ffbea3'],
  stargazer:['#1e152e','#362346','#533c72','#9378b5','#ffe0aa'],
  alchemist:['#291522','#603126','#91513e','#c98954','#eaa773'],
};

// Body lean, shoulder rise, arm extension, arm lift, flutter, focus tilt.
// Feet remain planted. The arm leads the cloth on release and recovery.
const poses = {
  idle:[[0,0,0,0,0,0],[0,0,0,0,-1,0],[0,-1,0,0,-2,0],[0,-1,0,1,-1,1],
    [0,-1,0,1,0,1],[0,0,0,0,1,0],[0,0,0,0,1,0],[0,0,0,0,0,0]],
  cast:[[0,0,0,0,0,0],[-1,1,0,.4,0,-1],[-2,1,0,.8,1,-2],[-1,-1,.2,1,-1,0],
    [2,-2,.8,.9,-3,4],[3,-1,1,.55,-4,6],[3,0,1,.25,-4,6],[2,1,.8,0,-3,4],
    [1,0,.5,0,-2,2],[0,0,.2,0,0,1],[0,0,0,0,1,0]],
  hurt:[[-4,1,-.15,0,2,-3],[-5,2,-.2,-.2,3,-3],[-4,3,0,-.4,2,-1],
    [-2,2,0,-.3,1,0],[-1,1,0,0,-1,1],[0,0,0,0,0,0]],
  fall:[[0,0,0,0,0,0],[-4,2,0,0,2,-2],[-5,5,0,-.4,1,-3],[-4,8,0,-.6,0,-3],[-3,10,0,-.7,-1,-2]],
  guard:[[0,0,0,0,0,0],[-1,1,0,.1,1,-1],[-1,2,.4,.4,0,0],[0,2,.6,.5,-1,1],
    [0,2,.6,.5,-1,1],[0,1,.3,.2,-1,0],[0,0,0,0,0,0]],
};

function paletteFor(art,color) {
  if(color==='original') return art.palette;
  const shades=PLAYER_OUTFIT_COLORS[color].shades;
  return art.palette.map((c,i)=>{
    if(i<art.cloth) return c;
    const rgb=[1,3,5].map(j=>parseInt(c.slice(j,j+2),16));
    const light=(rgb[0]*3+rgb[1]*6+rgb[2])/10;
    const shade=shades[Math.min(4,Math.floor(light/47))];
    const gain=.55+Math.min(.55,light/145);
    return '#'+[1,3,5].map(j=>Math.min(255,Math.round(parseInt(shade.slice(j,j+2),16)*gain))
      .toString(16).padStart(2,'0')).join('');
  });
}

// Cut the static shaft, hand and moving props out before adding the live rig.
function fixedPixel(style,x,y) {
  switch(style){
    case 'runescribe': return x >= (y<20?15:y<30?16:y<41?15:17)
      && !(x>=33 && y>=12 && y<22) && !(x<19 && y>=48);
    case 'veil': return x < (y<19?35:37);
    case 'sunward': return x < (y<25?38:y<35?38:36);
    case 'alchemist': return x < (y<29?35:36);
    case 'stargazer': return x < (y<20?32:y<30?35:33);
  }
}

function body(style,rig,frame,phase,pose,colors,put) {
  const [lean,rise,,,wind]=frame;
  const rows=CASTERS[style].rows;
  // Use inverse row sampling at bends to keep the knee and boot seams closed.
  const bend = y => Math.min(1, Math.max(0,(49-y)/Math.max(1,18-rise)));
  for(let y=-2;y<56;y++){
    const sy=y-Math.round(rise*bend(y));
    if(!rows[sy]) continue;
    const dx=Math.round(lean*bend(y));
    for(let x=0;x<52;x++){
      const id=INDEX.indexOf(rows[sy][x]);
      if(id<0 || !fixedPixel(style,x,sy)) continue;
      const scarf=style==='veil' && x<20 && sy<42;
      const tail=sy>25 && sy<=rig.hem && x<21 && style!=='alchemist';
      const plume=style==='sunward' && sy<22 && x<22;
      const flap=scarf||tail||plume ? Math.round(wind*Math.min(1,(22-x)/12)) : 0;
      put(colors[id],x+dx+flap,y);
    }
  }
  embroidery(style,(c,x,y)=>put(c,x+Math.round(lean*bend(y)),y+Math.round(rise*bend(y))),
    pose==='fall' || pose==='hurt' || (pose==='idle' && phase===6),phase);
}

function compose(style,color,gear,pose,phase,light) {
  const {weapon,armor,accessory}=gear;
  const rig=rigs[style],frame=poses[pose][phase];
  const [lean,rise,extend,lift,wind,tilt]=frame;
  const casting=pose==='cast',guarding=pose==='guard',hit=pose==='hurt';
  const pixels=Array.from({length:H},()=>Array(W));
  const put=(c,x,y)=>{pixels[y+PY-54][x+PX-26]=c;};
  const {line,oval,gem}=brush(put);
  const colors=paletteFor(CASTERS[style],color);
  body(style,rig,frame,phase,pose,colors,put);
  const sx=rig.shoulder[0]+lean,sy=rig.shoulder[1]+rise;
  const left=style==='runescribe';
  const hx=rig.hand[0]+lean+Math.round(extend*rig.reach);
  const hy=rig.hand[1]+rise-(pose==='idle'?lift:Math.round(lift*rig.lift));
  const hat=[rig.head[0]+lean,rig.head[1]+rise-1];
  const belt=[rig.belt[0]+lean,rig.belt[1]+rise];
  if(armor) {
    const dx=(style==='sunward'?24:style==='stargazer'?18:20)+lean-14;
    const dy=sy-21;
    wearArmor((c,x,y)=>put(c,x+dx,y+dy),armor,wind);
  }
  const potion=style==='alchemist'&&!weapon;
  const tx=potion ? hx+1 : left ? hx-2-Math.round(tilt/3) : Math.max(38+lean,hx+2+tilt);
  const ty=potion?hy-1:Math.max(7,hy-(style==='sunward'?13:10));
  const by=potion?hy+2:52-Math.max(0,Math.round(lift*4));
  // The grip is the common joint of the arm, ring, and the two shaft ends.
  const bx=hx+Math.round((hx-tx)*(by-hy)/(hy-ty));
  const focusY=ty-(potion?5:4);
  const cuff=armor?.base ?? (style==='sunward' ? trim : sleeves[style]);
  const elbowX=Math.round((sx+hx)/2), elbowY=Math.max(sy,hy)+2-Math.round(extend*2);
  // A tapered upper sleeve and a narrower, articulated bracer.
  const segment=(ax,ay,bx,by,radius)=>{
    const n=Math.max(1,Math.abs(bx-ax),Math.abs(by-ay));
    for(let j=0;j<=n;j++){
      const x=Math.round(ax+(bx-ax)*j/n),y=Math.round(ay+(by-ay)*j/n);
      oval(cuff[0],x,y,radius,radius);
      oval(cuff[1],x,y-1,radius-1,radius-1);
      line(cuff[2],x,y-radius+1,x,y-1);
      if(j<n/2)put(cuff[3],x,y-radius);
    }
  };
  segment(sx,sy,elbowX,elbowY,3);
  segment(elbowX,elbowY,hx,hy,2);
  line(trim[1],elbowX,elbowY-2,elbowX+(left?1:-1),elbowY+2);
  put(trim[3],elbowX,elbowY-2);
  if(weapon) holdWeapon(put,weapon,tx,ty,bx,by);
  else focus(put,style,tx,ty,bx,by,phase);
  oval(ink,hx,hy,2,2);
  line(cuff[3],hx-1,hy-1,hx+1,hy-1);
  line(cuff[2],hx-1,hy+1,hx+1,hy);
  put(cuff[4],hx,hy-1);
  if(left) {
    const bookX=39+lean+Math.round(extend*5), bookY=17+rise-Math.round(lift*4);
    line('#b76b41',34+lean,24+rise,bookX-2,bookY+3);
    grimoire(put,bookX,bookY,casting?phase%5-2:0);
  }
  if(style==='sunward') {
    sunShield(put,17+lean+(guarding?Math.round(extend*14):0),31+rise-(guarding?4:0),hit||guarding);
  }
  if(accessory) wearAccessory(put,accessory,{head:hat,wrist:[hx+(left?3:-3),hy+1],belt});
  if(casting && phase>1 && phase<8) {
    const glow=light ?? weapon?.accent?.[4] ?? '#fff4be';
    star(put,tx+3,focusY-2,glow,phase===4?3:2);
    if(left)star(put,42+lean,11+rise,glow);
    if(potion)gem(trim,tx-3,focusY-5,1);
  }

  // Compress scanlines once. Always outline the assembled silhouette, never
  // each moving piece separately (which would create seams at the joints).
  // A narrow reflected highlight follows the leading edge, including
  // equipped pieces. Retain the dark outer border against bright rooms.
  if(light && casting && phase>=2 && phase<=6) {
    for(let y=1;y<H-1;y++){
      const row=pixels[y];
      for(let x=PX-6;x<W-1;x++){
        if(!row[x] || row[x]===ink)continue;
        const edge=!row[x+1] || row[x+1]===ink;
        const top=!pixels[y-1][x] && x>PX+2;
        if((edge && (phase===4 || (x+y)%3)) || top)row[x]=light;
      }
    }
  }
  const spans=[];
  for(let y=0;y<H;y++){
    const row=pixels[y];
    let last=null;
    for(let x=0;x<W;x++){
      const c=row[x]??((row[x-1]||row[x+1]||pixels[y-1]?.[x]||pixels[y+1]?.[x])?ink:null);
      if(c && last===c)spans.at(-1)[2]++;
      else if(c)spans.push([x,y,1,c]);
      last=c;
    }
  }
  return {spans,staffX:tx-26,staffY:focusY-54};
}

const cache=new Map();
export function drawPlayerV2(ctx,x,baseline,{pose='idle',time=0,progress=0,reducedMotion=false,
  scale=1,appearance=DEFAULT_APPEARANCE,equippedGear=null,castLight=null}={}) {
  if(pose==='dead')return false;
  if(!Object.hasOwn(poses,pose))pose='idle';
  const {style,color}=isPlayerAppearance(appearance)?appearance:DEFAULT_APPEARANCE;
  const count=poses[pose].length;
  const phase=reducedMotion ? (pose==='idle'?0:Math.floor(count/2))
    : pose==='idle'? Math.floor(Math.max(0,time)/185)%count
    : Math.min(count-1,Math.floor(Math.max(0,progress)*count));
  const gear={};
  for(const slot of ['weapon','armor','accessory']){
    const art=GEAR_ART.get(equippedGear?.[slot]);
    if(art?.slot===slot)gear[slot]=art;
  }
  const light=pose==='cast' && !reducedMotion ? castLight : null;
  const key=[style,color,pose,phase,light,gear.weapon?.id,gear.armor?.id,gear.accessory?.id].join(':');
  if(!cache.has(key)){
    if(cache.size>=80)cache.delete(cache.keys().next().value);
    cache.set(key,compose(style,color,gear,pose,phase,light));
  }
  const f=cache.get(key);
  for(const [a,b,w,c] of f.spans){
    const x0=Math.round(x+(a-PX)*scale),y0=Math.round(baseline+(b-PY)*scale);
    ctx.fillStyle=c;
    ctx.fillRect(x0,y0,Math.round(x+(a+w-PX)*scale)-x0,Math.round(baseline+(b+1-PY)*scale)-y0);
  }
  return {staffX:Math.round(x+f.staffX*scale),staffY:Math.round(baseline+f.staffY*scale)};
}
