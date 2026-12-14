import { drawEruption } from './impact-art.js';
import { registerAdditionalSpellVfx } from './additional-spell-vfx.js';
import { AURA_PROFILES } from './summon-aura-v2.js';

// Procedural overlays adapted from the approved Fill, Blast and Shield Detonate Lab revisions.
// The battlefield supplies the actors, positions and event progress.
const painters = new WeakMap();
const visuals = Object.freeze({
  fill: { ms: 720, x: 142, scale: .88, type: 'heal' },
  fillMana: { ms: 720, x: 160, scale: .91, type: 'mana-refund' },
  blast: { ms: 680, x: 186, scale: .76, type: 'blast', element: 'blast', peak: .43 },
  detonate: { ms: 820, x: 160, scale: .64, type: 'blast', element: 'fire', target: 'player', peak: .39 },
  detonateAkki: { ms: 820, x: 160, scale: .64, type: 'blast', element: 'akki', target: 'player', peak: .39 },
  blackhole: { ms: 850, x: 191, scale: .90 },
  blackholeHold: { x: 191, scale: .90 },
  blackholeCollapse: { ms: 730, x: 191, scale: .90, peak: .42 },
  death: { recipe: 'death', ms: 860, x: 186, scale: .87, type: 'damage', element: 'death', peak: .48 },
  deathDevastation: { recipe: 'death devastation', ms: 990, x: 186, scale: .95, type: 'damage', element: 'death', peak: .48 },
  timestop: { recipe: 'timestop', ms: 940, x: 160, scale: 1, type: 'timestop' },
  ascension: { recipe: 'ascension', ms: 980, x: 160, scale: .86, type: 'ascension' },
  meteor: { ms: 780, x: 196, scale: .84, peak: .58 },
  meteorDevastation: { ms: 690, x: 196, scale: .84, peak: .24 },
  meteorAfterglow: { x: 196, scale: .84 },
  heal: { ms: 730, x: 160, scale: .87, type: 'heal' },
  empower: { ms: 780, x: 160, scale: .82 },
  bless: { ms: 780, x: 160, scale: .82 },
});
const keysByRecipe = new Map(Object.entries(visuals).filter(([, data]) => data.recipe).map(([id, data]) => [data.recipe, id]));

export function blackholeVfxProfile(blackhole, pull = false) {
  const { grand, large, devastationVfx } = blackhole;
  return { power:grand ? (large ? 3.3 : 3) : large ? 1.8 : 1, devastation:Boolean(devastationVfx), pull };
}

export function markBlackholeVfx(event, reducedMotion) {
  if (reducedMotion) return event;
  const kind = event.type === 'blackhole-open' ? 'blackhole'
    : event.type === 'blast' && event.element === 'blackhole' ? 'blackholeCollapse' : null;
  return kind ? { ...event, spellVfx:kind, blackholeVfx:blackholeVfxProfile(event) } : event;
}

export function approvedSpellVfxTime(event) {
  if (event.spellVfx === 'meteor' && event.meteorVfx?.sequence) return event.meteorVfx.barrage ? 490 : 640;
  return event.recoveryVfx?.pulse ? 430 : visuals[event.spellVfx]?.ms ?? null;
}

export function approvedSpellVfxContact(event, arrival) {
  const peak = visuals[event.spellVfx]?.peak;
  return peak === undefined ? arrival : peak + arrival * (1 - peak);
}

export function withApprovedSpellVfx(events, parsed, reducedMotion) {
  if (reducedMotion || !Array.isArray(events)) return events;
  let tagged = null;
  const mark = (i, patch) => {
    tagged ??= [...events];
    tagged[i] = { ...tagged[i], ...patch };
  };
  // Route active detonate and reactive shield-break blasts to their approved detonate art.
  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    if (event?.type === 'blast' && event.target === 'player' && (event.element === 'fire' || event.element === 'akki')) {
      mark(i, { spellVfx: event.element === 'akki' ? 'detonateAkki' : 'detonate' });
    }
  }
  if (!parsed?.ok) return tagged ?? events;
  const { spell } = parsed;
  if (spell.form === 'meteor') {
    let previous = null;
    const power = spell.grand ? (spell.large ? 3.3 : 3) : spell.large ? 1.8 : 1;
    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      if (event?.type !== 'blast' || event.element !== 'meteor') continue;
      mark(i, {
        spellVfx: event.devastation ? 'meteorDevastation' : 'meteor',
        meteorVfx: { power, sequence: Boolean(spell.shots > 1), barrage: Boolean(spell.barrage), previous },
      });
      if (!event.devastation) previous = { target: event.target, originSlot: event.originSlot };
    }
    return tagged ?? events;
  }
  if (spell.form === 'blast' && !spell.blastShot) {
    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      if (event?.type === 'blast' && event.target !== 'player' && !event.protection && !['meteor', 'blackhole'].includes(event.element)) {
        mark(i, { spellVfx: 'blast' });
      }
    }
    return tagged ?? events;
  }
  const recovery = spell.form === 'heal' ? 'heal'
    : spell.form === 'fill' ? (spell.resource === 'mana' ? 'fillMana' : 'fill') : null;
  const kind = recovery ?? keysByRecipe.get(parsed.ids?.join(' '));
  if (!kind) return tagged ?? events;
  const { type, source, target, element } = visuals[kind];
  const matches = event => event?.type === type && (!source || event.source === source)
    && (!target || event.target === target) && (!element || event.element === element)
    && (type !== 'heal' || (event.source === 'player' && event.target === 'player'))
    && (kind !== 'fillMana' || event.restored === true);
  const index = events.findIndex(event => matches(event) && (!recovery || !event.nextTurn));
  if (index < 0) return tagged ?? events;
  if (recovery) {
    const profile = { power: spell.grand ? 3 : spell.large ? 1.8 : 1, pair: parsed.ids?.includes('pair') };
    mark(index, { spellVfx: kind, recoveryVfx: profile });
    if (kind === 'heal' && spell.nextHealing) {
      const regen = events.findIndex((event, i) => i > index && event.nextTurn && matches(event));
      if (regen >= 0) mark(regen, { spellVfx: kind, recoveryVfx: { ...profile, pulse: true } });
    }
    return tagged ?? events;
  }
  mark(index, { spellVfx: kind });
  return tagged ?? events;
}

export function drawApprovedSpellVfx(ctx, kind, x, y, t, presentation) {
  let paint = painters.get(ctx);
  if (!paint) {
    paint = makePainter(ctx);
    painters.set(ctx, paint);
  }
  const { x: anchor, scale } = visuals[kind];
  ctx.save();
  try {
    ctx.translate(x, y);
    // Status artwork hugs the player at the left edge, so scale its spread without
    // lifting the focal point off the actor on Large or Grand.
    const meteor = kind === 'meteor' || kind === 'meteorDevastation' || kind === 'meteorAfterglow';
    const size = presentation ? (presentation.pulse ? .86 : Math.sqrt(presentation.power ?? 1)) : 1;
    const blackhole = kind === 'blackhole' || kind === 'blackholeHold' || kind === 'blackholeCollapse';
    ctx.scale(scale * size, scale * (meteor || blackhole ? Math.min(size, 1.38) : 1));
    ctx.translate(-anchor, -139);
    const localPresentation = (kind === 'death' || kind === 'deathDevastation') && Number.isFinite(presentation?.originX)
      ? { ...presentation, originX: anchor + (presentation.originX - x) / (scale * size) }
      : presentation;
    paint[kind](Math.min(1, Math.max(0, t)), localPresentation);
  } finally {
    ctx.restore();
  }
  // Rasterize after restoring the fractional preview transform to avoid seams between pixel rows.
  if (kind === "meteor" && t >= visuals.meteor.peak && t < 1) {
    const age = (t - visuals.meteor.peak) / (1 - visuals.meteor.peak);
    drawEruption(ctx, x, y, age, Math.sqrt(presentation?.power ?? 1));
  }
}

function makePainter(g) {
 const tau=Math.PI*2;
 const clamp=t=>Math.min(1,Math.max(0,t));
 const step=(t,a,b)=>clamp((t-a)/(b-a));
 const ease=t=>1-(1-clamp(t))**3;
 const fade=(t,a,b)=>1-step(t,a,b);
 const mix=(a,b,t)=>a+(b-a)*t;
 const rnd=(i,k=0)=>{const n=Math.sin(i*127.1+k*311.7)*43758.5453;return n-Math.floor(n);};
 const at=(x,y,rx,ry,a)=>[x+Math.cos(a)*rx,y+Math.sin(a)*ry];
 const floor=139;
 const ruby=['#341425','#59112e','#930e37','#c81143','#ed2954','#ff7690','#fff0e4'];
 const silver=['#383442','#615870','#8c819f','#b2a7cc','#d8cdee','#f3ecff','#fffaff'];
 const ember=['#381c1a','#6e291d','#a3421d','#e46220','#ff8c27','#ffc358','#fff1b6'];
 const akkiProfile=AURA_PROFILES.akki;
 const akki=['#341426',akkiProfile.dark,akkiProfile.mid,akkiProfile.hot,'#ff6e69',akkiProfile.light,akkiProfile.core];

 function px(x,y,c,w=1,h=w){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);}
 function dot(x,y,r,c,alpha=1){
  if(alpha<=0)return;
  g.globalAlpha=alpha;
  for(let j=-Math.ceil(r);j<=r;j++){
   const n=Math.floor(Math.sqrt(Math.max(0,r*r-j*j)));
   if(Math.abs(j)<=r)px(x-n,y+j,c,2*n+1,1);
  }
  g.globalAlpha=1;
 }
 function line(a,b,c,alpha=1,width=1){
  if(alpha<=0)return;
  let [x,y]=a.map(Math.round);
  const [X,Y]=b.map(Math.round),dx=Math.abs(X-x),dy=-Math.abs(Y-y),sx=x<X?1:-1,sy=y<Y?1:-1;
  let err=dx+dy;
  g.fillStyle=c;g.globalAlpha=alpha;
  for(;;){
   g.fillRect(x,y,width,width);
   if(x===X&&y===Y)break;
   const e=err*2;
   if(e>=dy){err+=dy;x+=sx;}
   if(e<=dx){err+=dx;y+=sy;}
  }
  g.globalAlpha=1;
 }
 function path(pts){
  g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(Math.round(x),Math.round(y)):g.moveTo(Math.round(x),Math.round(y)));g.closePath();
 }
 function poly(pts,c,alpha=1){if(alpha<=0)return;path(pts);g.fillStyle=c;g.globalAlpha=alpha;g.fill();g.globalAlpha=1;}
 function arc(cx,cy,rx,ry,from,to,c,alpha=1,width=1){
  let prev=at(cx,cy,rx,ry,from);
  const n=Math.max(4,Math.ceil(Math.abs(to-from)*Math.max(rx,ry)*.60));
  for(let j=1;j<=n;j++){
   const p=at(cx,cy,rx,ry,mix(from,to,j/n));
   line(prev,p,c,alpha,width);prev=p;
  }
 }
 function wedge(x,y,a,start,end,w,palette,alpha){
  const head=at(x,y,end,end,a),tail=at(x,y,start,start,a);
  const side=k=>[head[0]+Math.sin(a)*w*k,head[1]-Math.cos(a)*w*k];
  poly([tail,side(-1),side(1)],palette[2],alpha);
  const core=at(x,y,mix(start,end,.68),mix(start,end,.68),a);
  const dx=Math.sin(a)*w*.47,dy=-Math.cos(a)*w*.47;
  poly([tail,[core[0]+dx,core[1]+dy],[core[0]-dx,core[1]-dy]],palette[5],alpha);
 }
 function spark(x,y,size,palette,alpha){
  if(alpha<=0)return;
  dot(x,y,size+1,palette[3],alpha*.24);
  line([x-size,y],[x+size,y],palette[4],alpha);
  line([x,y-size],[x,y+size],palette[5],alpha);
  dot(x,y,size>2?1:0,palette[6],alpha);
 }
 function fineStroke(points,color,alpha=1,width=1){
  if(alpha<=0)return;
  g.beginPath();
  g.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
  g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';
  g.globalAlpha=alpha;g.stroke();g.globalAlpha=1;
 }
 function halo(x,y,r,color,alpha){
  if(alpha<=0||r<=0)return;
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,color+'00');
  g.fillStyle=light;g.globalAlpha=alpha;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=1;
 }
 function flow(a,b,bend,t){
  const u=1-t;
  return [mix(a[0],b[0],t),mix(a[1],b[1],t)+bend*4*t*u];
 }
 function flare(x,y,a,start,end,w,palette,alpha,seed){
  if(alpha<=0)return;
  const axis=at(0,0,1,1,a), normal=[-axis[1],axis[0]];
  const point=(d,k)=>[x+axis[0]*d+normal[0]*k,y+axis[1]*d+normal[1]*k];
  const reach=end-start;
  const bend=(rnd(seed,16)-.5)*w;
  const left=[],right=[],core=[];
  for(let i=0;i<=12;i++){
   const u=i/12,d=start+reach*u;
   const sway=bend*Math.sin(Math.PI*u)+Math.sin(i*2.1+seed)*w*.12*u;
   const breadth=w*Math.sin(Math.PI*u)**.83*(.30+.70*u);
   left.push(point(d,sway-breadth*(.78+rnd(i+seed,1)*.30)));
   right.push(point(d,sway+breadth*(.57+rnd(i+seed,3)*.40)));
   if(i<=9)core.push(point(d,sway));
  }
  poly([...left,...right.reverse()],palette[2],alpha*.52);
  fineStroke(left.slice(2,11),palette[3],alpha*.68,1.2);
  fineStroke(core,palette[5],alpha*.91,1.35);
  fineStroke(core.slice(0,6),palette[6],alpha*.90,.75);
  for(let i=0;i<8;i++){
   const u=.24+rnd(i+seed,4)*.86,k=(rnd(i+seed,5)-.5)*w*2.7;
   dot(...point(start+reach*u,k),0,palette[i%4===0?6:3],alpha*(.24+rnd(i+seed,6)*.61));
  }
 }
 function fill(t){
  const x=142,y=floor;
  const close=ease(step(t,.57,.83)),peak=ease(step(t,.18,.46));
  const presence=ease(step(t,.02,.18))*fade(t,.81,1);
  const orbX=mix(x+25,x+2,close),orbY=mix(y-27-15*peak,y-30,close);
  const radius=(.9+9*peak)*(1-.90*close);
  const hand=[x+20,y-29],orb=[orbX,orbY];
  for(let i=0;i<2;i++){
   const tether=Array.from({length:11},(_,j)=>flow(hand,orb,(i?1:-1)*6,j/10));
   fineStroke(tether,ruby[2+i],presence*peak*(1-close)*.77,.86);
  }
  for(let i=0;i<17;i++){
   const a=rnd(i,1)*tau+t*.95,spread=(15+rnd(i,2)*32)*(1-.78*peak+.43*close);
   const outer=at(orbX,orbY,spread,spread*.70,a),u=(t*1.7+i*.17)%1;
   const point=flow(outer,orb,(i%2?1:-1)*3.4,u);
   const glow=presence*(.38+.62*Math.sin(u*Math.PI));
   const tail=flow(outer,orb,(i%2?1:-1)*3.4,Math.max(0,u-.16));
   fineStroke([tail,point],ruby[3],glow*.75,.66);
   dot(...point,i%6===0?1:0,ruby[i%4===0?5:4],glow);
  }
  halo(orbX,orbY,radius+10,ruby[3],presence*.34);
  halo(orbX-2,orbY-4,radius+4,ruby[4],presence*.30);
  for(let gy=-Math.ceil(radius);gy<=radius;gy++)for(let gx=-Math.ceil(radius);gx<=radius;gx++){
   const nx=gx/radius,ny=gy/radius,z2=1-nx*nx-ny*ny;
   if(z2<0)continue;
   const z=Math.sqrt(z2);
   const lighting=Math.max(0,-nx*.31-ny*.47+z*.72);
   const falloff=(1-z)**2.5;
   const glint=Math.max(0,-nx*.34-ny*.55+z*.73)**32;
   const texture=Math.sin(nx*16+ny*5+t*12)*Math.sin(ny*17-z*9)*.31+rnd(gx+23,gy+25)*.35;
   const band=Math.max(1,Math.min(6,Math.floor(1+lighting*2.3+glint*3.5+falloff*2.3+texture)));
   g.globalAlpha=presence*(.74+z*.26);
   px(orbX+gx,orbY+gy,ruby[band]);
   g.globalAlpha=1;
  }
  if(radius>3){
   for(let k=0;k<2;k++){
    const points=Array.from({length:31},(_,i)=>{
     const angle=mix(.19,4.74,i/30)+t*6+k*.61;
     return at(orbX,orbY,radius*(1+.12*k),radius*(.43+k*.15),angle);
    });
    fineStroke(points,ruby[3+k%3],presence*(.67-k*.09),.68+k%2*.34);
   }
   for(let i=0;i<15;i++){
    const a=rnd(i,1)*tau+t*4,d=radius*(.51+rnd(i,2)*.90);
    dot(...at(orbX,orbY,d,d,a),0,ruby[i%5?5:6],presence*(.38+rnd(i,3)*.55));
   }
  }
  spark(orbX-radius*.23,orbY-radius*.49,Math.round(1+radius*.18+2*close),ruby,presence*.82);
 }

 function heal(t, { pair=false, pulse=false } = {}){
  const x=160,y=floor;
  const mist=['#1b473a','#3f8f74','#70c9a5','#a6efca','#e9fff1'];
  const fadeOut=fade(t,.70,1);
  const light=ease(step(t,.06,.29))*fadeOut;
  const head=ease(step(t,.09,.53));
  const tail=ease(step(t,.53,.92));
  for(let band=0;band<2;band++){
   let previous;
   for(let i=0;i<=52;i++){
    const u=i/52;
    const angle=u*tau*.94+band*Math.PI+.45-t*.38;
    const reach=24*(1-u*.40);
    const pt=[x+Math.cos(angle)*reach,y-1-u*49+Math.sin(angle)*4];
    if(previous && u>=tail && u<=head){
     const shine=light*Math.sin(u*Math.PI)**.45;
     const thickness=.75+2.25*Math.sin(u*Math.PI)**1.2;
     fineStroke([previous,pt],mist[0],shine*.56,thickness+1.75);
     fineStroke([previous,pt],mist[band+1],shine*.87,thickness);
     if((i+band*5)%10<7)fineStroke([[previous[0],previous[1]-.62],[pt[0],pt[1]-.62]],mist[3],shine*.83,.65);
     if(i%7===0)dot(pt[0]+(i%3-1)*2,pt[1]-2,0,mist[4],shine*.48);
    }
    previous=pt;
   }
  }
  const marks=pair?[{px:x+7,dy:31,at:.32},{px:x-10,dy:38,at:.50}]:[{px:x+7,dy:33,at:.33}];
  for(const {px,dy,at:begin} of marks){
   const life=ease(step(t,begin,begin+.12))*fade(t,begin+.18,begin+.33);
   const size=pulse?3:5,cy=y-dy;
   halo(px,cy,size*2,mist[2],life*.42);
   fineStroke([[px-size,cy],[px+size,cy]],mist[3],life,.92);
   fineStroke([[px,cy-size],[px,cy+size]],mist[3],life,1.1);
   dot(px,cy,1,mist[4],life);
  }
  for(let i=0;i<15;i++){
   const a=ease(step(t,.15+i*.016,.50+i*.016))*fade(t,.70+i*.007,.98);
   const xx=x+(rnd(i,12)-.5)*(25+24*t),yy=y-6-rnd(i,13)*25-t*(16+rnd(i,14)*33);
   dot(xx,yy,i%6===0?1:0,mist[3+i%2],a*(.46+rnd(i,15)*.54));
  }
 }

 function fillMana(t){
  const x=160,y=floor,hand=[x+19,y-28];
  const blue=['#292a62','#535aaf','#748fff','#a5cbff','#e7efff'];
  const rise=ease(step(t,.11,.40)), drain=ease(step(t,.58,.89));
  const presence=ease(step(t,.02,.19))*fade(t,.81,1);
  const cx=hand[0]+4*(1-drain),cy=hand[1]-15*rise*(1-drain);
  const radius=8+13*rise;
  const orbitIn=ease(step(t,.16,.42))*fade(t,.58,.83);
  for(let seg=0;seg<4;seg++){
   const a=seg*tau/4+t*1.7;
   const points=Array.from({length:14},(_,i)=>{
    const theta=a+i*.081;
    return [cx+Math.cos(theta)*radius,cy+Math.sin(theta)*8-Math.cos(theta)*4];
   });
   fineStroke(points,blue[1+seg%2],orbitIn*.63,.82);
   fineStroke(points.slice(2,10),blue[3],orbitIn*.68,.60);
  }
  for(let i=0;i<3;i++){
   const angle=i*tau/3+t*2.7-.8;
   const end=[cx+Math.cos(angle)*radius,cy+Math.sin(angle)*9-(i===0?6:0)];
   const u=ease(step(t,.58+i*.04,.83+i*.036));
   const pos=flow(end,hand,-4-i*2,u);
   const h=(i===0?8:5.5)*(.28+.72*rise)*(1-u*.79), w=h*(.47+.11*Math.sin(t*13+i));
   const [xx,yy]=pos, top=[xx,yy-h],left=[xx-w,yy],right=[xx+w,yy],bottom=[xx,yy+h],mid=[xx+.35,yy-1];
   const alpha=presence*fade(u,.71,1);
   halo(xx,yy,h*1.65,blue[2],alpha*.30);
   poly([top,left,bottom,mid],blue[1],alpha);
   poly([top,mid,right],blue[3],alpha);
   poly([mid,right,bottom],blue[2],alpha);
   fineStroke([left,top,right,bottom,mid,top],blue[4],alpha*.82,.72);
   const stream=Math.sin(u*Math.PI)*presence;
   if(stream>.02){
    const beads=Array.from({length:8},(_,j)=>flow(end,hand,-4-i*2,mix(Math.max(0,u-.37),u,j/7)));
    fineStroke(beads,blue[2],stream*.54,1.8);
    fineStroke(beads,blue[4],stream*.92,.69);
   }
  }
  const received=ease(step(t,.73,.84))*fade(t,.87,.99);
  halo(...hand,11,blue[2],received*.47);
  for(let i=0;i<15;i++){
   const a=i*2.039+t*2.5;
   const rr=(12+28*rnd(i,48))*(1-drain*.68);
   const pos=at(cx,cy,rr,rr*.76,a);
   const alpha=presence*(.30+rnd(i,51)*.46);
   if(i%5===0){
    fineStroke([[pos[0]-2,pos[1]],pos,[pos[0]+2,pos[1]],[pos[0],pos[1]-2],[pos[0],pos[1]+2]],blue[3],alpha,.60);
   }else dot(...pos,0,blue[2+i%3],alpha);
  }
 }

 function pressureRim(x,y,rx,u,flash,back){
  const angle=back?Math.PI:0;
  const life=fade(u,.14,.96), count=back?19:27;
  for(let j=0;j<count;j++){
   const start=angle+j*Math.PI/count;
   const reach=(.071+rnd(j,24)*.12)*(flash>.2?1:.67);
   const radial=rx*(.90+rnd(j,22)*.16);
   const points=Array.from({length:9},(_,k)=>{
    const a=start+reach*k/8;
    return at(x,y+(rnd(j,23)-.5)*(2.8+flash*3),radial,8.7+Math.sin(a*4+u*9)*1.3,a);
   });
   const alpha=life*(.43+rnd(j,25)*.56)*(back?.65:1);
   fineStroke(points,silver[flash>.2?3:2],alpha,flash*(back?2:4)+.75);
   fineStroke(points.slice(1,8),silver[flash>.3?6:4],alpha*(.55+.45*flash),flash*1.5+.50);
   if(j%3!==1){
    const p=points[3],side=Math.sign(p[0]-x);
    fineStroke([p,[p[0]+side*(7+13*flash),p[1]+rnd(j,28)*2]],silver[3],alpha*.69,.70);
    dot(p[0]+side*(9+14*flash),p[1]+1,0,silver[4],alpha*.54);
   }
  }
 }
 function blast(t){
  const x=186,y=floor,hit=.43,u=step(t,hit,.98),gather=ease(t/.16)*fade(t,.40,.48),expand=ease(u);
  const flash=t>=hit?fade(u,.10,.36):0,rx=mix(17,118,ease(u*3.15));
  for(let i=0;i<5;i++){
   const a=t*6+i*1.14, r=41-i*6-12*step(t,.14,hit);
   const points=Array.from({length:21},(_,j)=>at(x,y-18,r+.45*Math.sin(j*.9),r*.86,a+j*.068));
   fineStroke(points,silver[i%2?3:4],gather*(.31+i*.11),.70+i*.16);
   for(let j=4;j<18;j+=4)dot(...points[j],0,silver[5],gather*.52);
  }
  if(t<hit){
   spark(86,y-31,2,silver,gather);
   spark(x,y-1,3,silver,gather*.92);
   return;
  }
  pressureRim(x,y-2,rx,u,flash,true);
  for(let i=0;i<23;i++){
   const a=Math.PI+.11+i*(Math.PI-.22)/22+(rnd(i,3)-.5)*.10;
   const l=24+rnd(i,8)*66,wide=i%4===1||i%7===0;
   if(wide)flare(x,y-4,a,14+u*29,27+l*(.56+expand*.65),3+rnd(i,2)*6,silver,flash*.95,i);
   else line(at(x,y-5,21+u*l,12+u*l,a),at(x,y-5,37+l*expand,19+l*expand,a),silver[i%3===0?6:3],flash*.76);
  }
  for(let i=0;i<4;i++){
   const r=(34+i*14)*(.70+expand*.35);
   dot(x,y-10,r*.42,silver[2+i],flash*(.14-i*.025));
  }
  pressureRim(x,y-2,rx,u,flash,false);
  for(let i=0;i<45;i++){
   const side=i%2?1:-1, vy=10+rnd(i,2)*71;
   const dx=side*(9+rnd(i,1)*108)*expand,dy=-Math.sin(u*Math.PI*.94)*vy-(i%4);
   const strength=fade(u,.45+rnd(i,9)*.31,1)*ease(u/.14);
   const p=[x+dx,y+dy];
   line(p,[p[0]-side*(1+rnd(i,5)*(1+3*flash)),p[1]+rnd(i,3)*(1+3*flash)],silver[i%6===0?5:3],strength*(i%3!==0&&i%4!==0?.46:1),i%12===0?2:1);
  }
  spark(x,y-3,Math.round(5+14*flash),silver,flash);
 }
 const hex=Array.from({length:6},(_,i)=>[Math.cos(i*tau/6),Math.sin(i*tau/6)]);
 const cells=[];
 for(let a=-4;a<=4;a++)for(let b=0;b<6;b++){
  const x=a*18,y=-b*21-(Math.abs(a%2)*10.5)+5;
  if((x/79)**2+(y/67)**2<1.38)cells.push({x,y,seed:cells.length});
 }
 function fireCell(x,y,r,angle,alpha,heat,j,fracture,palette){
  if(alpha<=0)return;
  const vertices=hex.map(([a,b],i)=>{
   const h=r*(1+fracture*(rnd(j,i)-.44)*.48);
   return [x+h*(a*Math.cos(angle)-b*Math.sin(angle)),y+h*(a*Math.sin(angle)+b*Math.cos(angle))];
  });
  const corners=vertices.flatMap((a,i)=>{
   const b=vertices[(i+1)%6],u=.29+rnd(j,i+8)*.36;
   const mid=mixPoint(a,b,u),chip=(rnd(j,i+17)-.38)*r*.23*fracture;
   mid[0]+=(x-mid[0])*chip/r;mid[1]+=(y-mid[1])*chip/r;
   return [a,mid];
  });
  g.save();path(corners);g.clip();
  const depth=g.createLinearGradient(x-r*.5,y-r,x+r*.45,y+r);
  depth.addColorStop(0,palette[1]);depth.addColorStop(.44,palette===ember?'#57241d':'#552135');
  depth.addColorStop(.81,palette[2+j%2]);depth.addColorStop(1,palette[4]);
  g.fillStyle=depth;g.globalAlpha=alpha*.89;g.fillRect(x-r*2,y-r*2,r*4,r*4);g.globalAlpha=1;
  const pivot=[x+(rnd(j,2)-.5)*r*.6,y+(rnd(j,3)-.5)*r*.5];
  for(let i=0;i<6;i++){
   if((i+j)%3===0)poly([vertices[i],corners[i*2+1],pivot,vertices[(i+5)%6]],palette[0],alpha*.27);
   if((i+j)%3===1)poly([vertices[i],corners[i*2+1],pivot],palette[3],alpha*.21);
  }
  for(let i=0;i<27;i++){
   const xx=x+(rnd(i,j+3)-.5)*r*2,yy=y+(rnd(i,j+29)-.5)*r*2;
   g.globalAlpha=alpha*(.12+rnd(i,j+18)*.26);
   px(xx,yy,palette[i%7===0?5:i%4===0?3:1],i%8===0?2:1,1);
   g.globalAlpha=1;
  }
  for(let i=0;i<3;i++){
   const a=corners[(j+i*4)%12],b=i===0?pivot:mixPoint(pivot,corners[(j+5)%12],.38);
   const c=mixPoint(a,b,.43);
   c[0]+=(rnd(j,i+36)-.5)*r*.33;c[1]+=(rnd(j,i+52)-.5)*r*.29;
   fineStroke([a,c,b],palette[1],alpha*.72,2);
   fineStroke([a,c,b],palette[heat>.52?5:4],alpha*(.35+heat*.49),.59);
   if(i%2===0){
    const branch=[c[0]+(rnd(j,i+6)-.5)*r*.79,c[1]-r*.19];
    fineStroke([c,branch,mixPoint(branch,b,.3)],palette[4],alpha*.48,.57);
   }
  }
  g.restore();
  for(let i=0;i<corners.length;i++){
   const a=corners[i],b=corners[(i+1)%corners.length],hot=(Math.floor(i/2)+j)%5===0||i===3;
   fineStroke([a,b],palette[hot?4:2],alpha*(hot?.62:.51),hot?2.4:1.3);
   fineStroke([a,b],palette[hot?(heat>.54?6:5):4],alpha*(hot?.90:.53),hot?.95:.61);
   if(hot&&heat>.58)dot(...mixPoint(a,b,.74),0,palette[6],alpha*.86);
  }
 }
 function detonate(t, palette=ember){
  const x=160,y=floor,trigger=.39,u=step(t,trigger,1),lift=ease(t/.22),fragment=ease(u),flash=t<trigger?0:fade(u,.10,.43);
  const rx=75+5*lift,ry=62+6*lift;
  const dome=Array.from({length:69},(_,i)=>at(x,y,rx,ry,Math.PI+i*Math.PI/68));
  if(t<trigger){
   g.save();path(dome);g.clip();
   poly(dome,palette[2],lift*.22);
   for(const cell of cells)fireCell(x+cell.x,y+cell.y,12.3,0,lift*.90,.37+step(t,.19,trigger)*.55,cell.seed,0,palette);
   g.restore();
   for(let k=0;k<3;k++)arc(x,y,rx+k,ry+k,Math.PI,tau,palette[5-k],lift*(.93-k*.25));
   line([x-rx,y],[x+rx,y],palette[5],lift*.84,2);
   return;
  }
  for(let i=0;i<6;i++){
   const r=(19+i*13)*(.63+fragment*.48);
   if(i<4)halo(x,y-4,46-i*8,palette[i+2],flash*(.14+.068*i));
   arc(x,y,r,r*.61,Math.PI,tau,palette[5-i%3],flash*(.65-i*.074),i<2?2:1);
  }
  for(let i=0;i<31;i++){
   const a=Math.PI+.03+i*(Math.PI-.06)/30,l=35+rnd(i,1)*87;
   if(i%4===0)flare(x,y,a,12+i%4,28+l*(.58+fragment*.59),3+rnd(i,7)*7,palette,flash,i);
   else line(at(x,y,12,13,a),at(x,y,l,l*.77,a),palette[3+i%3],flash*(.57+rnd(i,2)*.43),i%8===0?2:1);
  }
  for(const {x:cx,y:cy,seed:i} of cells){
   const r=Math.hypot(cx/80,cy/69);
   if(r<.38||r>1.13||cy>4||r<.66&&i%3===0)continue;
   const a=Math.atan2(cy-5,cx), force=25+rnd(i,2)*63;
   const xx=x+cx+Math.cos(a)*force*fragment,yy=y+cy+Math.sin(a)*force*.69*fragment+u*u*33;
   const alpha=fade(u,.40+rnd(i,7)*.34,.96);
   if(yy>y+1)continue;
   const size=12*(1.10-rnd(i,5)*.44)*(1-u*.55);
   fireCell(xx,yy,size,(rnd(i,8)-.5)*fragment*1.47,alpha,.97-u*.84,i,fragment,palette);
   if(flash>.02){
    const inner=at(xx,yy,size*.92,size*.92,a+Math.PI);
    const tail=at(x,y,Math.max(13,Math.hypot(xx-x,yy-y)-33),Math.max(13,Math.hypot(xx-x,yy-y)-33),a);
    line(tail,inner,palette[4],flash*.64,2);
    spark(...inner,1+(i%4===0?2:0),palette,flash*(.71+rnd(i,4)*.29));
   }
   if(i%4===0)spark(xx,yy,2,palette,alpha*.63);
  }
  for(let d of [-1,1])for(let i=0;i<16;i++){
   const reach=(36+89*fragment)*(1-i*.029),rise=3+rnd(i,6)*26;
   const start=[x+d*(7+i*2),y],tip=[x+d*reach,y-rise*(.51+fragment*.57)];
   const strength=fade(u,.12+rnd(i,2)*.37,.80)*(i%3===0?1:fade(u,.28,.59));
   const bend=3+rnd(i,7)*7,points=Array.from({length:9},(_,j)=>flow(start,tip,bend,j/8));
   fineStroke(points,palette[2+i%4],strength*(.52+flash*.48),.75+flash*(i%4===0?2.2:.65));
   if(i%3===0)fineStroke(points.slice(1,7),palette[6],strength*flash*.9,.80);
   for(let j=3;j<8;j+=2)dot(points[j][0]+d*(2+rnd(i,j)*4),points[j][1]-1,0,palette[5],strength*.64);
  }
  for(let i=0;i<56;i++){
   const a=Math.PI+.09+rnd(i,1)*(Math.PI-.18),speed=21+rnd(i,6)*126;
   const q=at(x,y,speed*fragment,speed*.88*fragment,a);q[1]+=35*u*u;
   if(q[1]>y+1)continue;
   const power=fade(u,.33+rnd(i,3)*.46,1)*ease(u/.16);
   if(i%8===0)spark(...q,1+(i%3),palette,power);
   else dot(...q,i%4===0?1:0,palette[3+i%3],power);
  }
  line([x-100*fragment,y],[x+100*fragment,y],palette[3],fade(u,.28,.96),2);
  line([x-65*fragment,y],[x+65*fragment,y],palette[6],flash*.96,2);
  halo(x,y-6,30,palette[4],flash*.51);
  halo(x,y-4,16,palette[6],flash*.72);
  for(let i=0;i<11;i++){
   const side=i%2?1:-1;
   const offset=(8+rnd(i,28)*101)*fragment;
   const a=[x+side*offset,y],b=[x+side*(offset+6+rnd(i,31)*15),y-2-rnd(i,30)*11];
   const heat=flash*(.52+rnd(i,32)*.48);
   const points=Array.from({length:8},(_,j)=>flow(a,b,2.1,j/7));
   fineStroke(points,palette[4],heat,1.4);
   fineStroke(points.slice(0,6),palette[6],heat*.91,.70);
   halo(a[0],a[1],5,palette[4],heat*.43);
  }
  spark(x,y-3,Math.round(5+12*flash),palette,flash*.86);
 }
 function mixPoint(a,b,u){return [mix(a[0],b[0],u),mix(a[1],b[1],u)];}
 const effects = { fill, fillMana, heal, blast,
  detonate:t=>detonate(t), detonateAkki:t=>detonate(t,akki),
 };
 const helpers = { tau, clamp, step, ease, fade, mix, mixPoint, rnd, at, px, dot, line, path, poly, arc, wedge, spark, floor, g };
 registerAdditionalSpellVfx({ helpers, register(id, { draw }) { effects[id] = draw; } });
 return effects;
}
