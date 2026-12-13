import { brush, ink, stamp, trim, weaponHead } from './gear-pixels.js';

export function wearArmor(grid, armor, lean, cloth) {
  const { base:b, accent:a, shape } = armor;
  // Only the layers below the head inherit the garment's dye.
  for (const row of grid) {
    for (let i=0; i<row.length; i++) {
      const key = row[i];
      if (key?.length === 2 && key[0] === 's') row[i] = b[Number(key[1])];
    }
  }
  const pixels = [];
  const { line:l, gem, oval } = brush((color,x,y) => pixels.push([color,x,y]));
  const wing = ['wing','angel','phoenix','dragon','bat','demon'].includes(shape);
  const plate = ['plate','shell','spikes','scales','crystal','void','dragon','demon'].includes(shape);
  const fur = shape==='fur' || shape==='mane';
  if (wing) {
    const high = shape==='angel' || shape==='phoenix';
    for(let i=0;i<5;i++) {
      const x = 4 + i + cloth, y = (high ? 11 : 15) + 3*i;
      l(b[0],14,22,x,y,x+1,y+4,13,27);
      l(b[2],13,22,x,y+1,x+1,y+3);
      l(high ? a[3] : b[4],x,y,x+3,y+3);
    }
    if(shape==='demon' || shape==='dragon') l(a[3],5,16,10,19,12,24);
  }
  if (plate) {
    for(let j=0;j<3;j++) {
      l(b[0],14-j,27+j*2,18,29+j*2,23+j,27+j*2);
      l(b[3],14-j,26+j*2,18,28+j*2,23+j,26+j*2);
    }
    l(a[2],18,27,18,33);
  } else {
    l(b[0],14,26,11,33,17,34,19,29);
    l(a[2],15,26,13,32,17,33,18,29);
    l(b[2],16,27,15,31);
    if (shape==='wave' || shape==='cloak' || shape==='mantle') {
      l(a[3],12,24,6+cloth,31,5+cloth,35,8+cloth,33,11,33);
    }
    if (shape==='clock') {
      oval(trim[3],11,28,4); oval(b[0],11,28,3); l(a[4],11,26,11,28,13,29);
    }
  }
  // Shoulder silhouette and clasp.
  oval(b[0],14,21,4,3); oval(b[2],14,20,4,2);
  l(b[4],10,20,13,18,16,19);
  if (fur) {
    for (let j=0;j<5;j++) l(a[j%2+2],10+j*2,19,9+j*2,22+j%2);
  }
  if (['crystal','spikes','demon','dragon'].includes(shape)) {
    for (let j=0;j<3;j++) l(a[2+j],11+j*2,20,8+j*2,15+j%2);
  }
  if (shape==='tunic') l(a[2],11,21,14,23,18,21);
  else gem(a,14,21,shape==='void'?3:2);
  // Keep the arm and head in front of the mantle.
  stamp(pixels,(color,x,y) => { grid[y][x+lean]=color; });
}

export function holdWeapon(put, weapon, tx, ty, bx, by) {
  const { base:b, accent:a, shape } = weapon;
  const { line:l, gem } = brush(put);
  const short = ['claw','void','whistle','spear'].includes(shape);
  const end = short ? by-8 : by;
  const at = y => Math.round(tx + (bx-tx)*(y-ty)/(by-ty));
  for (let y=ty; y<end; y++) {
    const x=at(y);
    l(ink,x-1,y,x+2,y);
    l(b[2],x,y,x+1,y);
    put(y%5===0 ? trim[3] : b[1],x+1,y);
    if (y%5===0 || y===end-2) l(trim[2],x-1,y,x+1,y);
  }
  gem(a,at(end-2),end-2,1);
  stamp(weaponHead(weapon),(c,x,y)=>put(c,x+tx-6,y+ty-11));
}

export function wearAccessory(put, accessory, gripX, gripY, head) {
  const { base:b, accent:a, shape, id } = accessory;
  const { line:l, oval, gem } = brush(put);
  if (shape === 'crown') {
    for (let i=0; i<3; i++) {
      const x=16+i*5, y=7+head;
      l(ink,x-2,y,x,y-4,x+2,y);
      l(b[3],x-1,y,x,y-3,x+1,y);
    }
    l(b[2],14,8+head,28,8+head);
    gem(a,21,7+head);
  } else if (/^(ring|bangle|bracelet)_/.test(id)) {
    const x=gripX-1,y=gripY;
    oval(ink,x,y,2,3); oval(b[2],x,y,1,3);
    if (shape==='band' || shape==='knot') l(b[4],x-2,y-2,x-2,y+2);
    gem(a,x,y-1,2);
    if (shape==='twins') gem(a,x,y+2,1);
    if (shape==='eye' || shape==='void') put(ink,x,y-1);
  } else {
    l(trim[1],14,24,12,28,9,29);
    oval(ink,10,29,3,4); oval(b[2],10,29,2,3);
    gem(a,10,29);
    if (shape==='hourglass') {
      l(b[4],8,26,12,26); l(b[4],8,32,12,32);
      l(a[3],9,27,11,31); l(a[3],11,27,9,31);
    } else if (shape==='feather') {
      l(b[3],9,29,7,33,12,29); l(a[4],7,33,11,28);
    } else if (shape==='bell') l(b[4],7,31,13,31);
  }
}
