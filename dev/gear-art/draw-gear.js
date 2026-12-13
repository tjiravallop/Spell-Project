// In a browser served from the repo root, run
// (await import('/dev/gear-art/draw-gear.js')).downloadAtlas()
import { GEAR_ART, GEAR_COLUMNS, GEAR_ROWS } from '../../src/art/gear-designs.js';
import { brush, ink, stamp, trim, weaponHead } from '../../src/art/gear-pixels.js';

export const CELL = 40;

function weapon(art, { line, gem, dot }) {
  const { base:b, accent:a } = art;
  // Angled rod with an inset core and metal bands.
  for (let i=0;i<25;i++) {
    const x=6+Math.round(i*.78), y=35-i;
    line(b[0],x-2,y,x+3,y);
    line(b[2],x-1,y,x+1,y);
    dot(b[4],x-1,y);
    if ([3,4,12,17,18].includes(i)) line(trim[2],x-2,y,x+2,y+2,x+3,y+2);
  }
  gem(a,7,34,3);
  // Inverse sampling keeps a continuous contour even on the diagonal.
  const head = new Map(weaponHead(art).map(([c,x,y])=>[x+32*y,c]));
  for (let y=2;y<=37;y++) for (let x=2;x<=37;x++) {
    const u=Math.round(7+((x-24)*.88+(y-14)*.48)/2);
    const v=Math.round(6+((y-14)*.88-(x-24)*.48)/2);
    const color=head.get(u+32*v);
    if (color) dot(color,x,y);
  }
  gem(a,10,10,1);
  dot(a[4],30,30);
}

function armor({ shape, base:b, accent:a }, { line:l, oval:o, gem, dot }) {
  const metal=['shell','plate','scales','dragon','crystal','spikes','void','demon'].includes(shape);
  const wings=['wing','bat','phoenix','dragon','demon','angel'].includes(shape);
  const short=shape==='fur'||shape==='tunic';
  for (const d of [-1,1]) {
    const x = n=>19+d*n;
    const light = d===-1?1:0;
    // Folds of the skirt and shoulder plates.
    for(let i=0;i<=12;i++) {
      const y=short?29-Math.floor(i/4):34-Math.floor(i/4)+Math.round(1.5*Math.sin(i*.8));
      l(b[0],x(0),18,x(i),y+1);
      l(b[1+light+Number(i%6===2)],x(Math.round(i/2)),18,x(i),y-2);
      l(trim[2+light],x(i),y-1,x(i),y);
    }
    l(b[0],x(2),21,x(6),30);
    l(b[4],x(3),22,x(5),28);
    if (wings) {
      for(let i=0;i<5;i++){
        const y=3+4*i, tip=x(17-i);
        l(b[0],x(6),16,tip,y,tip,y+4,x(6),22);
        l(b[3],x(6),16,tip,y+1,tip,y+3);
        l(a[3],tip,y,tip-d*4,y+4);
      }
    } else {
      for(let i=0;i<=7;i++) {
        const y=shape==='cloak'||shape==='wave'?31-i:25-Math.abs(i-3);
        l(b[0],x(7+i),12,x(10+i),y);
        l(b[i<3?1:i<6?3:2],x(7+i),12,x(10+i),y-3);
        dot(a[3],x(10+i),y-2);
      }
    }
    o(ink,x(10),13,6,6); o(b[1],x(10),12,6,5); o(b[2+light],x(10),11,5,4);
    l(b[4],x(14),10,x(11),8,x(8),8);
    l(trim[2+light],x(16),13,x(12),16,x(8),15);
    if(['dragon','demon','spikes','crystal'].includes(shape)) {
      for(let i=0;i<3;i++) {
        l(a[1],x(8+3*i),12,x(10+3*i),3+i,x(11+3*i),11);
        l(a[4],x(8+3*i),11,x(10+3*i),3+i);
      }
    }
    if(shape==='mane'||shape==='fur'||shape==='mantle'){
      for(let i=0;i<9;i++) l(a[2+i%3],x(6+i),7,x(7+i),12+i%3,x(8+i),8);
    }
  }
  o(b[0],19,16,9,10); o(b[2],19,15,8,9);
  o(b[3],16,14,4,6); o(b[1],24,15,3,7);
  if(metal) {
    for(let j=0;j<4;j++) {
      const y=13+3*j;
      l(b[0],11,y,19,y+4,27,y);
      l(b[4],11,y-1,19,y+3,27,y-1);
      if(shape==='shell'||shape==='scales') for(let i=-1;i<=1;i++) gem(a,19+4*i,y+1-Math.abs(i)*2,1);
    }
  } else {
    l(a[1],11,10,19,19,27,10,19,21,19,32);
    l(a[4],12,10,19,18,26,10);
    l(trim[2],18,20,17,31,19,34,21,31,20,20);
    if (shape==='wave') for(let i=0;i<3;i++) l(a[3],10,28+i,14,27+i,19,30+i,26,26+i);
  }
  l(ink,12,23,26,23,26,25,12,25); l(trim[2],12,24,26,24);
  gem(a,19,24,2);
  o(trim[3],19,8,7,4); o(b[0],19,7,6,4); o(ink,19,7,4,3);
  l(b[4],14,6,18,4,22,4);
  gem(trim,19,14,5); gem(a,19,14,4);
  if (shape==='clock') {
    o(trim[4],19,14,5); o(b[0],19,14,4); l(trim[4],19,11,19,14,22,15);
  } else if (shape==='void') o(ink,19,14,2);
}

function accessory({shape,base:b,accent:a}, {line:l, oval:o, gem, dot}) {
  const loop=['ring','band','knot','twins','eye','void','wing'].includes(shape);
  const chain=['pendant','heart','crystal','feather','shell','medal','tag','bell'].includes(shape);
  if(loop) {
    const wide=shape==='band';
    for(let i=-14;i<=14;i++) {
      const h=Math.round(10*Math.sqrt(1-i*i/196)),x=19+i;
      for(const d of [-1,1]){
        const y=20+d*h+Math.round(.29*i);
        const w=wide?6:3;
        l(b[0],x,y-w,x,y+w);
        l(b[d===1?2:1],x,y-w+1,x,y+w-1);
        l(b[3],x,y-w+1,x,y-w+2);
        if(i%7===0||i===-8) l(b[4],x,y-w+1,x,y);
        if(wide) dot(a[3],x,y+3);
      }
    }
    if(shape==='wing') for(let i=0;i<4;i++) l(b[4],23,13,35-i,3+i*4,31-i,9+i*4,22,17);
    o(b[0],23,12,10,7); o(b[3],23,11,9,6);
    if (shape==='twins'||shape==='knot') {
      gem(a,18,10,5); gem(shape==='knot'?b:a,27,13,5);
      if(shape==='knot') l(b[3],22,10,29,24,35,22);
    } else {
      gem(a,23,11,8);
      if (shape==='void'||shape==='eye') {
        o(ink,23,11,shape==='eye'?2:5,5);
        dot(a[4],21,9);
      }
    }
    return;
  }
  if(chain) {
    for(const d of [-1,1]) for(let i=0;i<=7;i++){
      const x=19+d*(15-2*i), y=4+i*2;
      o(trim[1],x,y,2); o(trim[3],x,y-1,1); dot(trim[4],x-1,y-1);
    }
    gem(b,19,17,4);
  }
  const y=chain?25:20;
  switch (shape) {
    case 'crown': case 'crownSeal':
      for(let i=0;i<25;i++){
        const h=6+2*Math.min(i%12,12-i%12);
        l(b[1],7+i,30,7+i,h); l(b[3],7+i,26,7+i,h+3);
        if (i%6<2) l(b[4],7+i,24,7+i,h+4);
      }
      l(trim[4],7,28,31,28);
      for(const x of [7,19,31]) gem(a,x,7,3);
      gem(a,19,21,6);
      if(shape==='crownSeal') gem(a,19,30,5);
      break;
    case 'hourglass':
      for(const d of [-1,1]){
        for(let i=0;i<12;i++){
          const w=Math.min(9,i+1);
          l(b[3],19-w,19+d*i,19+w,19+d*i);
          l(a[i<6?2:1],20-w,19+d*i,18+w,19+d*i);
        }
        for(let j=0;j<4;j++) l(b[4-j],7,19+d*(12+j),31,19+d*(12+j));
        l(b[2],19+d*11,7,19+d*11,31);
      }
      l(a[4],13,12,19,19,19,27); gem(a,19,27,4); break;
    case 'chalice': case 'bell':
      for(let i=0;i<19;i++){
        const w=shape==='bell'?Math.min(11,4+Math.floor(i/2)):Math.min(12,20-i);
        l(b[1],19-w,8+i+(chain?8:0),19+w,8+i+(chain?8:0));
        l(b[3],20-w,8+i+(chain?8:0),20,8+i+(chain?8:0));
      }
      if(chain) { o(trim[3],19,34,4,2); l(b[4],7,32,31,32); }
      else {o(b[3],19,31,9,3); l(b[3],19,22,19,30); o(a[3],19,8,12,3);}
      gem(a,19,y,6); break;
    case 'heart':
      o(b[2],14,23,7);o(b[2],24,23,7);
      for(let i=0;i<10;i++) l(b[i<5?2:1],9+i,26+i,29-i,26+i);
      l(b[4],9,22,12,19,15,19);gem(a,19,26,6);break;
    case 'feather':
      for(let i=0;i<10;i++){
        const x=26-2*i;
        l(b[2+i%2],x,15+2*i,x-2,10+2*i,x-3,16+2*i,x+3,17+2*i,x+6,14+2*i);
      }
      l(a[4],5,36,30,11);break;
    case 'shell':
      for(let i=-3;i<=3;i++){
        const x=19+4*i;
        o(b[3],x,19+Math.abs(i),3,4);l(b[2],x,18+Math.abs(i),19,34);
      }
      o(a[2],19,26,7);o(a[3],18,25,5);o(a[4],16,23,2);break;
    case 'tag': case 'crystal': case 'pendant':
      gem(b,19,y,11);gem(a,19,y,8);
      if(shape==='tag') l(ink,15,21,23,29,19,25,23,21,15,29);
      if(shape==='crystal') l(a[4],19,17,16,25,19,32,22,25,19,17);
      break;
    default:
      if(shape==='star'||shape==='nova') {
        for(let i=0;i<8;i++){
          const t=i*Math.PI/4, x=19+Math.round(16*Math.cos(t)), v=y+Math.round(16*Math.sin(t));
          l(a[3],15,y,x,v,23,y); l(b[3],19,y-4,x,v,19,y+4);
        }
      }
      o(b[0],19,y,12);o(b[3],19,y-1,11);o(b[1],19,y,9);gem(a,19,y,7);
      if(shape==='bolt') l(a[4],25,5,12,21,22,18,14,34,29,15,19,17,26,5);
      if(shape==='spiral') l(a[4],19,20,22,16,26,20,21,26,12,23,12,14,21,9,32,17);
      if(shape==='scythe') {
        l(trim[3],9,34,26,6);l(a[3],9,19,13,10,22,7,32,12,19,10,9,19);
      }
  }
}

export function gearPixels(art) {
  const pixels=new Map();
  const put=(color,x,y)=>pixels.set(y*CELL+x,[color,x,y]);
  const pen=brush(put);
  const draw={weapon,armor,accessory}[art.slot];
  draw(art,pen);
  const result=new Map();
  stamp([...pixels.values()],(color,x,y)=>result.set(y*CELL+x,[color,x,y]));
  return [...result.values()];
}

export function drawGearAtlas(ctx) {
  for(const art of GEAR_ART.values()) {
    const left=art.index%GEAR_COLUMNS*CELL;
    const top=Math.floor(art.index/GEAR_COLUMNS)*CELL;
    for(const [color,x,y] of gearPixels(art)) {
      ctx.fillStyle=color;
      ctx.fillRect(left+x,top+y,1,1);
    }
  }
}

export function downloadAtlas() {
  const canvas=document.createElement('canvas');
  canvas.width=GEAR_COLUMNS*CELL;
  canvas.height=GEAR_ROWS*CELL;
  drawGearAtlas(canvas.getContext('2d'));
  const link=document.createElement('a');
  link.download='gear-icons.png';
  link.href=canvas.toDataURL();
  link.click();
}
