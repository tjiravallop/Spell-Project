// Native pixel landmarks in the 52 × 56 portrait grid. Put the fine metalwork,
// fabric seams and facial features back at a readable one-pixel weight.
import { brush, ink, trim as gold, stamp } from './gear-pixels.js';

const pearl = '#fff6d6', shadow = '#331b2b', copper = '#ac5e34', silk = '#ffe0aa';
const jade = ['#103330','#12614a','#21b977','#70ffbb','#efffcd'];
const violet = ['#241843','#574197','#997cf8','#efb9ff','#fffaff'];
const lime = ['#193224','#4c6b18','#95ce1d','#e2fe4a','#ffffd4'];
const glass = ['#141635','#1d458f','#1875cd','#4fe2ff','#fdffff'];
const ruby = ['#35152c','#8a1b3d','#d62241','#ff6960','#ffead2'];

export function star(put,x,y,c=gold[3],size=2) {
  const { line }=brush(put);
  line(c,x-size+1,y,x+size-1,y);
  line(c,x,y-size,x,y+size);
  put('#ffffff',x,y);
}

export function embroidery(style,put,blink,phase) {
  const {line:l,oval:o,gem}=brush(put);
  if (style==='runescribe') {
    l('#84913e',20,3,23,2,25,4);l('#78823c',23,6,28,5);
    l('#92a04e',22,31,19,40,17,42);l('#81893f',24,33,22,37);
    l(shadow,16,14,23,11,31,8,36,8);
    l(gold[2],18,12,24,10,31,7,35,7);
    l(gold[3],22,9,29,6);
    l(shadow,23,7,27,5,29,5);
    l(silk,19,18,21,15,22,15,22,17,20,20,21,22);
    l(silk,24,14,24,19,25,21); gem(gold,24,22,1);
    l(shadow,28,11,30,10,31,10);
    l(ink,29,12,30,12); if(!blink) put(ink,30,13);
    put(pearl,31,11); l(shadow,28,16,31,16);
    l(gold[2],32,18,24,29,21,35); l(shadow,33,18,25,29,22,35);
    l(gold[3],25,25,30,26,34,25);gem(gold,29,26,1);
    l(gold[2],29,28,27,39,30,42,34,39,32,29);
    for(let i=0;i<3;i++)l(copper,29,31+i*3,31,32+i*3,30,33+i*3);
    l(gold[2],17,43,24,40,27,37);l(silk,19,41,22,40);
    for(let j=0;j<3;j++)l(copper,19,47+2*j,22,46+2*j);
    gem(gold,17,10,1);
  } else if(style==='veil') {
    l('#dc7086',21,13,26,7,29,6,32,9);
    l(gold[3],24,12,29,8,31,9); l(shadow,25,13,30,9,32,11);
    l(ink,27,12,31,11,31,14,27,14);
    l(blink?shadow:gold[3],28,12,29,13,31,12);
    l('#c3586e',27,14,31,13); l('#7a355b',27,15,31,14);
    l('#efa9ce',24,12,22,16,23,17,20,19,20,21);
    l('#ffc6d4',27,13,25,16,26,18,24,19);
    l('#c06194',30,17,23,22,18,23,12,28);
    l('#ef7695',27,18,23,20,19,21);l(shadow,29,19,24,23,18,24);
    l(gold[2],19,25,22,28,23,31);
    l(gold[2],27,26,31,27,34,25);
    for(let i=0;i<3;i++)put(gold[3],27+i*3,29-i);
    l('#f7a970',31,28,30,36,32,39,34,36,33,30);
    star(put,32,35);
    l('#dd7b85',16,40,24,34,25,31);
    l('#b55278',19,42,24,38,25,40,20,45);
    l(gold[2],21,46,22,49,20,48,22,47);
    l(gold[2],30,47,32,49,30,49,32,50);
  } else if(style==='sunward') {
    l('#ed4721',16,18,18,16,21,16,23,14);l('#ff9040',18,17,21,15);
    for(let i=-2;i<=2;i++) {
      l(shadow,26+i*2,14,26+i*3,10+Math.abs(i));
      l(gold[3],26+i*2,14,26+i*3,9+Math.abs(i));
    }
    l(gold[4],22,15,26,13,30,15);
    l(shadow,23,17,27,15,30,16,30,19,27,20,24,19);
    l(gold[3],23,17,27,15,29,15);
    for(let x=25;x<=29;x+=2)l(gold[3],x,17,x,19);
    l('#fc5827',24,20,30,22,32,21);gem(gold,26,21,2);
    for(let y=24;y<=41;y+=4) {
      l(shadow,25,y,31,y+1,34,y);
      l(gold[3],26,y+1,29,y+2);put(gold[3],33,y+1);
    }
    l(silk,28,30,27,43,30,45,32,43,30,30);
    l(copper,29,33,30,42); star(put,30,40,copper);
    l(gold[3],7,42,12,45,14,49);
    l(gold[3],18,47,20,46,22,47,19,48,22,49);
    l(gold[3],30,47,33,48,31,49,34,50);
  } else if(style==='alchemist') {
    l(copper,21,12,23,10,25,11,27,9,30,10);
    l('#ee954a',23,12,26,11,27,12);l(ink,19,14,31,14);
    for(const x of [27,31]){
      o(ink,x,15,2,3);o(gold[2],x,15,2,2);o(ink,x,15,1,2);
      l('#85b423',x,14,x,16);put(lime[4],x,14);
    }
    l(shadow,28,18,30,18);put(silk,30,17);
    l('#cb4162',16,18,24,21,28,21);
    l(shadow,16,21,23,23,28,23);
    l(gold[2],20,21,23,26,24,26,23,23,21,23);
    l(gold[2],30,23,31,26);l('#804539',12,25,16,24,20,26,16,26);
    l(silk,13,26,17,26);l('#d29869',12,28,15,27);
    l(gold[2],12,31,16,30,16,32,13,33,12,31);
    l(shadow,18,29,32,29);l(gold[2],28,29,31,29,31,31,28,31,28,29);
    for(const [i,p] of [ruby,glass,violet].entries()){
      const x=19+i*4;
      o(ink,x,35,2,2);gem(p,x,35,2);
      l(gold[3],x-1,32,x+1,32); put(pearl,x-1,34);
    }
    l('#927060',28,35,32,35,32,40,28,40,28,35);put(gold[3],30,36);
    l(copper,16,45,21,45,21,46,17,46);l(copper,28,46,32,46);
  } else {
    l(gold[3],19,12,23,11,24,8,25,11,27,12);gem(gold,24,11,1);
    l('#ede3ed',20,12,18,14,19,15,17,17,19,16);
    l(ink,24,13,26,13);put('#ffa970',26,14);
    l('#f4e1d1',23,14,25,16,25,18,26,16,26,15);
    l('#ba99c3',20,14,22,17,24,18);
    l('#cb9459',16,18,21,16,29,20,31,19);
    gem(gold,20,18,2);
    l(gold[2],20,20,26,24,29,22);l('#b68465',26,25,21,27,20,29);
    l(gold[2],23,27,21,46,26,48,31,46,28,27);
    l('#b48061',25,27,25,41,28,45);l('#a46b60',13,41,18,38,19,33);
    for(const [x,y] of [[23,33],[18,37],[27,40],[15,46],[29,31]])star(put,x,y,gold[3],x===27?3:1);
    l(silk,20,25,22,26,24,25);
    star(put,23,23,phase%3?gold[3]:pearl,1);
  }
}

export function sunShield(put,x,y,flash) {
  const {oval:o,line:l,gem}=brush(put);
  o(ink,x,y,9,10);o(gold[2],x,y,8,9);o(gold[4],x,y-1,8,8);
  o(gold[1],x,y+1,8,8);o('#5f2230',x,y,7,8);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const pt=(d,t)=>[x+Math.round(d*Math.cos(t)),y+Math.round(d*Math.sin(t))];
    l(i<6?gold[2]:gold[3],...pt(3,a),...pt(5,a+.23),...pt(7,a));
  }
  gem(gold,x,y,3);
  if(flash)star(put,x-5,y-6,pearl);
}

export function grimoire(put,x,y,turn) {
  const {line:l}=brush(put);
  for(const side of [-1,1]){
    for(let i=0;i<=6;i++){
      const a=x+i*side,b=y-Math.round(i/3);
      l(ink,a,b-3,a,b+4);l(copper,a,b,a,b+3);
      l(i===0?gold[2]:side<0?silk:pearl,a,b-2,a,b+1);
      if(i%3) {put(copper,a,b-1);put(copper,a,b+1);}
    }
  }
  l(ruby[2],x+4,y+1,x+4,y+5);
  if(turn)l(pearl,x,y+1,x+turn,y-4,x+turn+1,y-2);
}

// The starter focus follows the same hand as any equipped item.
export function focus(put,style,x,y,bx,by,phase) {
  const pixels=[];
  const {line:l,oval:o,gem,dot}=brush((...args)=>pixels.push(args));
  const potion=style==='alchemist';
  if(!potion){
    l(copper,x,y,bx,by);l(gold[3],x+1,y,x+1,y+3);
    for(let j=y+4;j<by-1;j+=6)dot(gold[3],Math.round(x+(bx-x)*(j-y)/(by-y)),j);
  }
  if(style==='runescribe'){
    gem(jade,x,y-4,4);
    l(gold[2],x-3,y-3,x-2,y-1,x+2,y+2,x,y+5);
    l(copper,x+3,y-4,x+2,y-2,x-2,y+1,x-1,y+3);
    gem(jade,x-2,y+3,1);
  } else if(style==='veil'){
    l(gold[2],x+3,y-9,x,y-9,x-3,y-6,x-3,y-3,x-1,y-1,x+3,y-1);
    l(silk,x+1,y-9,x-1,y-8,x-2,y-6,x-2,y-4,x,y-2,x+2,y-1);
    gem(ruby,x+2,y-5,1);gem(gold,x,y,1);
    l('#b83361',x,y+2,x+3,y+5,x+2+phase%2,y+9);
  } else if(style==='sunward'){
    l(gold[2],x,y-11,x-1,y-3,x+1,y-3,x,y-10);l(pearl,x,y-10,x,y-4);
    for(let j=-1;j<=1;j++)l(gold[3],x-3,y-3+j*3,x,y-3,x+3,y-3+j*3);
    gem(gold,x,y-3,2);
  } else if(potion){
    o(copper,x,y-3,2,5);o(lime[1],x,y-3,1,4);o(lime[2],x,y-2,1,2);
    l(lime[4],x-1,y-6,x-1,y-4);dot(pearl,x,y-2-phase%3);
    l(gold[3],x-1,y-7,x+1,y-7);
  } else {
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24;
      dot(i<24?copper:gold[3],x+Math.round(4*Math.cos(a)),y-4+Math.round(4*Math.sin(a)));
      dot(i<24?gold[3]:gold[2],x+Math.round(6*Math.cos(a)),y-4+Math.round(2*Math.sin(a)-2*Math.cos(a)));
    }
    gem(violet,x,y-4,2);star(dot,x,y-10,gold[3],1);
    dot(pearl,x+Math.round(6*Math.cos(phase)),y-4+Math.round(2*Math.sin(phase)-2*Math.cos(phase)));
  }
  stamp(pixels,put);
}
