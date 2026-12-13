// Native-resolution pixel drawing. The armory atlas and live actors share these motifs.
export const ink = '#110e1a';
export const trim = ['#4f2530','#9b4727','#d88a36','#ffcf68','#fff5ba'];

export function brush(dot) {
  function line(c, x, y, ...path) {
    for (let i = 0; i < path.length; i += 2) {
      const dx = path[i] - x, dy = path[i + 1] - y;
      const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
      for (let n = 0; n <= steps; n++) dot(c, Math.round(x + dx*n/steps), Math.round(y + dy*n/steps));
      x += dx;
      y += dy;
    }
  }
  function oval(c, cx, cy, rx, ry = rx) {
    for (let j = -ry; j <= ry; j++) {
      const w = Math.round(rx * Math.sqrt(1 - j*j/(ry*ry)));
      line(c, cx-w, cy+j, cx+w, cy+j);
    }
  }
  function gem(ramp, x, y, size = 2) {
    if (size >= 4) {
      for (let j=-size; j<=size; j++) {
        const width = size-Math.abs(j);
        for (let i=-width; i<=width; i++) {
          const edge = Math.abs(i) === width;
          const face = Math.abs(i)+Math.abs(j) < size*.55;
          const shade = face ? 2 : edge ? (j<0 ? 3 : 0)
            : i<0 ? (j<=0 ? 4 : 2) : (j<0 ? 2 : 1);
          dot(ramp[shade], x+i, y+j);
        }
      }
      line('#ffffff',x-2,y-1,x,y-3);
      dot(ramp[4],x+1,y+2);
      return;
    }
    for (let w = 0; w <= size; w++) {
      line(ramp[1], x-w, y-size+w, x+w, y-size+w);
      line(ramp[0], x-w, y+size-w, x+w, y+size-w);
    }
    if (size > 1) oval(ramp[2], x, y, size-1);
    line(ramp[3], x-size+1, y, x, y-size+1);
    dot(ramp[4], x, y);
    if (size > 2) line('#ffffff', x-1, y-1, x, y-2);
  }
  return { line, oval, gem, dot };
}

// Add the contour after painting, keeping shared edges between parts clean.
export function stamp(pixels, put) {
  for (const [color, x, y] of pixels) {
    put(ink, x-1, y); put(ink, x+1, y);
    put(ink, x, y-1); put(ink, x, y+1);
  }
  for (const [color, x, y] of pixels) put(color, x, y);
}

const heads = new Map();
export function weaponHead(art) {
  if (heads.has(art.id)) return heads.get(art.id);
  const points = new Map();
  const { line: l, oval: o, gem, dot } = brush((c, x, y) => points.set(y*32+x, [c,x,y]));
  const { base: b, accent: a, shape } = art;
  const pair = fn => { fn(-1); fn(1); };
  const wings = (ramp, sweep) => pair(d => {
    for (let i = 0; i < 4; i++) {
      const x = 7 + d*(6-i);
      l(ramp[0], 7+d, 9, x, sweep+i*2, x, sweep+i*2+2);
      l(ramp[2], 7+d, 8, x, sweep+i*2);
      l(ramp[4], x, sweep+i*2, x-d, sweep+i*2+1);
    }
  });
  // Lower ferrule spans the gap to the handle, even on the forward cast.
  l(b[0], 7, 5, 7, 12);
  l(b[2], 6, 7, 6, 11);
  l(b[1], 8, 7, 8, 11);
  l(trim[2], 5, 10, 9, 10); l(trim[4], 6, 10, 7, 10);
  switch (shape) {
    case 'oak':
      l(b[2], 6, 9, 4, 7, 4, 4, 7, 2, 10, 3, 11, 5, 10, 7);
      l(b[4], 5, 7, 5, 4, 7, 3, 9, 3);
      l(a[2], 4, 6, 2, 5, 2, 3, 4, 5);
      gem(a,8,6); break;
    case 'whistle':
      o(b[1],7,6,3,3);
      l(b[3],5,6,6,4,10,1,12,3,9,7,6,8);
      l(b[4],5,5,10,1); l(ink,7,5,8,6);
      l(a[3],4,8,3,10,2,9,3,7); dot(a[4],10,3); break;
    case 'torch': case 'blaze': case 'inferno':
      if (shape === 'inferno') wings(b,2);
      if (shape === 'blaze') {
        l(b[1],5,9,4,5,10,2,12,5,8,9);
        l(trim[3],8,3,11,6);
      }
      o(a[1],7,6,3,3);
      l(a[2],4,6,5,3,6,5,8,1,8,4,10,5,8,8);
      l(a[3],6,7,7,4,8,7); dot(a[4],7,7);
      l(trim[3],4,8,6,9,9,9,10,8); break;
    case 'ice': case 'spire': case 'crystal': case 'spear': {
      const narrow = shape === 'spear' || shape === 'ice';
      if (!narrow) pair(d => {
        l(a[1],7,9,7+d*5,3,7+d*3,8,7,9);
        l(a[3],7+d*4,4,7+d*2,8);
      });
      for (let i=1; i<10; i++) {
        const w = Math.round((narrow ? 1.5 : 2.8)*Math.sin((i-1)*.37));
        l(b[2],7-w,i,7+w,i); l(a[3],7-w,i,7,i);
      }
      l(a[4],7,1,7,6); l(trim[3],4,9,10,9);
      if (shape === 'crystal') l('#fffdb1',12,1,9,5,12,5,8,9);
      if (shape === 'spear') l(b[3],6,10,4,11,2,10);
      break;
    }
    case 'bolt': case 'maul': case 'hammer': case 'quake':
      if (shape !== 'bolt') {
        const radius = shape === 'hammer' ? 4 : 6;
        o(b[0],7,6,radius,3); o(b[2],7,5,radius,2);
        l(b[4],7-radius+1,4,7+radius-1,4);
        pair(d => l(b[1],7+d*(radius-2),3,7+d*(radius-2),7));
        gem(a,7,6);
      }
      if (shape === 'maul' || shape === 'bolt') {
        l(b[2],4,3,4,7,7,9,10,7,10,3);
        l(a[2],8,1,5,5,9,5,6,9); l(a[4],9,1,6,5,8,5,6,8);
      }
      if (shape === 'quake') pair(d => l(a[3],7+d*3,6,7+d*5,3,7+d*4,1));
      break;
    case 'wolf': case 'dragon': case 'hydra': case 'serpent':
      pair(d => {
        const h = shape === 'wolf' ? 3 : 1;
        l(b[1],7+d*2,8,7+d*5,h,7+d*2,4);
        l(b[3],7+d*2,5,7+d*5,h);
        if (shape === 'hydra' || shape === 'serpent') {
          l(b[3],7,10,7+d*5,8,7+d*5,5);
          o(b[2],7+d*5,5,1,2); dot(a[4],7+d*5,5);
        }
      });
      gem(b,7,6,4); l(b[1],6,7,7,9,10,8);
      l(a[4],8,6,10,5); dot(ink,10,7);
      if (shape==='dragon') l(a[2],10,7,12,8,13,6);
      break;
    case 'twins': case 'fairy': case 'bat': case 'phoenix': case 'angel':
      wings(shape === 'angel' ? b : a,shape === 'bat' ? 3 : 1);
      if (shape === 'twins') {
        o(b[2],4,5,3); o(b[2],10,5,3);
        gem(a,4,5); gem(a,10,5);
      } else {
        if (shape === 'angel') { o(a[3],7,2,3,1); l(ink,5,2,9,2); }
        if (shape === 'phoenix') l(b[3],6,7,7,2,9,1,8,4,10,5);
        gem(b,7,6,3); gem(a,7,7,1);
      }
      break;
    case 'spiral': case 'vortex': case 'tide': case 'kraken': case 'void':
      o(b[1],7,6,5,4); o(shape==='void'?ink:b[2],7,5,4);
      l(a[3],3,6,4,3,7,1,10,2,12,5);
      l(b[4],2,7,5,9,9,9,12,6);
      if (shape === 'void') l(a[3],1,8,13,3);
      else if (shape === 'kraken') {
        gem(a,7,5,3); l(ink,7,4,7,6);
        pair(d=>l(b[3],7+d*2,8,7+d*5,10,7+d*6,7));
      } else {
        l(a[4],11,5,8,7,6,6,7,4,8,4);
        if (shape==='vortex') l(b[3],1,4,4,5,11,5,13,3);
        if (shape==='tide') l('#ffffff',2,5,5,2,8,2,9,4,6,4);
      }
      break;
    case 'shield': case 'pillar': case 'heart':
      for (let y=3;y<10;y++) {
        const w = shape==='pillar'?3:Math.min(5,10-y);
        l(b[1],7-w,y,7+w,y); l(b[3],7-w,y,6,y);
        dot(trim[3],7-w,y); dot(trim[2],7+w,y);
      }
      l(b[4],3,3,7,1,11,3); gem(a,7,6,shape==='heart'?3:2); break;
    case 'axe': case 'claw': case 'scythe':
      if (shape==='scythe') {
        l(b[3],2,6,4,3,7,2,11,3,13,6,13,9);
        l(a[3],3,6,6,4,10,4,12,6,13,9);
        l(a[4],6,5,10,5,12,7); gem(a,5,5);
      } else if (shape==='axe') {
        pair(d=>{
          for(let i=1;i<6;i++) l(b[2],7+d*i,5-Math.floor(i/2),7+d*i,6+Math.floor(i/2));
          l(a[4],7+d*5,2,7+d*6,5,7+d*5,9);
        });gem(a,7,5);
      } else {
        for(let i=0;i<4;i++) l(b[1+i],5+i,9,8+i,5,12,1);
        l(a[4],8,9,11,6,12,1);l(b[4],4,6,9,10);
      }
      break;
    case 'trident': case 'rays':
      for (const i of (shape==='rays'?[-2,-1,0,1,2]:[-2,0,2])) {
        l(b[3],7,9,7+i*2,6,7+i*3,2+Math.abs(i));
        gem(a,7+i*3,2+Math.abs(i),1);
      }
      gem(b,7,8); break;
    case 'clock':
      o(b[1],7,6,5); o(b[3],7,5,4); o(a[0],7,5,3);
      l(a[4],7,3,7,5,9,6); pair(d=>l(b[4],7+5*d,4,7+5*d,6));break;
    case 'boiler': case 'chalice':
      o(b[1],7,7,4,3);o(b[2],7,6,4,2);
      l(trim[3],3,4,11,4); l(b[4],5,6,8,6);
      pair(d=>l(d===1?a[3]:b[3],7+d,4,7+2*d,2,7+d,1)); gem(a,7,8,1);break;
    case 'star': case 'nova':
      for(let d=-1;d<=1;d++) l(b[3],7+d*5,2,7,6,7-d*5,10);
      l(a[3],1,6,13,6);gem(b,7,6,4);gem(a,7,6,2);
      if(shape==='nova') l(a[4],7,1,7,11);
      break;
    default: throw new Error('Missing weapon artwork: ' + art.id);
  }
  heads.set(art.id, [...points.values()]);
  return heads.get(art.id);
}
