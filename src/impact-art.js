import { FUSION_COMPONENTS } from './words.js';
// Fixed seeds keep debris on the same trajectories across frames and replays.
const noise = i => Math.abs(Math.sin(i * 137.31 + 3) * 4917) % 1;
const clamp = n => Math.min(1, Math.max(0, n));
function pixel(g, x, y, color, w = 1, h = w) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

const lava = ['#8e2127','#e43914','#ff7814','#ffbc29','#fff58e','#fffde3'];
const ash = ['#30212c','#49303b','#674046','#905143','#bc6940'];
const palettes = {
  fire: lava, meteor: lava, blast: lava,
  ice: ['#297acc','#62ddff','#f2ffff'], water: ['#3057be','#31b9ed','#bfffff'],
  lightning: ['#7061ef','#ffce44','#fffdeb'], wind: ['#26978a','#76e9c1','#eefff9'],
  earth: ['#513038','#b46737','#ffce75'], death: ['#59174b','#da3470','#ffbca5'],
  blackhole: ['#442582','#a463ef','#ffceff'], veil: ['#4e49ad','#908aff','#e6eeff'],
  brace: ['#895133','#fbaf51','#fff4b4'], ward: ['#643eaa','#d187ff','#fff1ff'],
  shield: ['#2267ac','#65cdff','#e1fffe'], heal: ['#148961','#59ef92','#eeffbd'],
  grand: ['#ce6426','#ffdc51','#fffdec'],
};

// Overlapping stepped lobes with an illuminated lower edge.
function billow(g, x, y, r, colors, seed) {
  for (let j = -r; j <= r; j += 2) {
    const w = Math.round(Math.sqrt(r*r-j*j) * (.85 + .25*noise(seed+j)));
    const offset = 1.6*Math.sin(j*.38+seed);
    pixel(g, x-w+offset, y+j, colors[0], 2*w+1, 2);
    for (let layer=1; layer<colors.length; layer++) {
      const depth = layer/colors.length;
      const v = j/r - depth*.54;
      const span = Math.round(r*Math.sqrt(Math.max(0, (1-depth*.63)**2-v*v)));
      const half = Math.min(w-1, span);
      if (half>0) pixel(g,x+offset-half,y+j,colors[layer],half*2,2);
    }
  }
}

export function drawEruption(g, x, y, t, scale = 1) {
  if (t < 0 || t >= 1) return;
  const spread = 1-(1-t)**4;
  g.save();
  g.globalAlpha *= clamp((1-t)*3);
  for (let i=0; i<22; i++) {
    const side = i%2 ? 1 : -1;
    const a = i + t*5;
    const dust = i<10;
    const dx = (dust ? 78 : 39)*spread*(.3+.7*noise(i)) + Math.sin(a)*6;
    const dy = (dust ? 10 : 70)*t*(.5+noise(i+9)*.6);
    billow(g,x+side*dx,y-dy-10+5*Math.cos(a),5+Math.round(10*spread),ash,i);
  }
  const heat = clamp(1-t*1.36);
  for (let i=0; i<25 && heat>0; i++) {
    const dx = (noise(i)-.5)*90*scale;
    const h = (76-Math.abs(dx)/scale)*spread*(.38+.7*noise(i+8));
    const radius = Math.round(heat*(9+noise(i+3)*10));
    billow(g,x+dx*spread,y-12-h,radius,lava,i);
  }
  for (let i=0; i<42; i++) {
    const vx = (noise(i+5)-.5)*212*scale;
    const vy = 80+noise(i+50)*229;
    const rock = i%4===0;
    for (let j=5; j>=0; j--) {
      const u = Math.max(0,t-j*.009);
      const h = u*(vy-336*u);
      if (h<0 || u<.05) continue;
      const px = x+vx*u, py = y-4-h;
      pixel(g,px,py,lava[5-j],rock ? 4 : 1);
      if (!j && rock) {
        pixel(g,px-1,py+1,ash[0],5,3);
        pixel(g,px,py,ash[2],3,2);
        pixel(g,px+1,py+2,lava[2],2,1);
      }
    }
  }
  const core = Math.round(16*Math.sqrt(scale)*clamp(1-3*t));
  for (let j=-core; j<core; j++) {
    const w = Math.round((core-Math.abs(j))*(1+noise(j)) + (j===0 ? core*2 : 0));
    pixel(g,x-w,y-12+j,lava[4],2*w+1,1);
    if (w>2) pixel(g,x-w+2,y-12+j,lava[5],2*w-3,1);
  }
  g.restore();
}

export function drawImpact(g, {theme,x,y,grand,large,boosted}, t) {
  if (t<0 || t>=1) return;
  const components = FUSION_COMPONENTS[theme];
  const colors = palettes[theme] ?? lava;
  const scale = grand ? 2 : large ? 1.55 : boosted ? 1.22 : 1;
  const swirl = ['blackhole','death','wind','veil'].includes(theme);
  const rise = ['heal','grand'].includes(theme);
  const shard = ['ice','ward','shield','brace'].includes(theme);
  g.save();
  g.globalAlpha *= clamp((1-t)*2);
  for (let i=0; i<12*scale; i++) {
    const material = components ? components[i%2] : theme;
    const ramp = theme === 'magnet' ? poles[i%2] : palettes[material] ?? colors;
    const angle = i*2.4;
    const reach = scale*(10+noise(i)*19);
    for (let j=6; j>=0; j--) {
      const u = Math.max(0,t-j*.021);
      const a = angle+(swirl || material === 'wind' ? u*5 : 0);
      const r = reach*(swirl ? 1-u : .1+u*(2-u));
      const fall = material==='earth' || material==='water';
      const jitter = material==='lightning' ? Math.round(noise(i+j)*6)-3 : 0;
      const px = x+Math.cos(a)*(rise ? reach*.62 : r)+jitter;
      const py = y+Math.sin(a)*r*(rise ? .35 : .78)+(fall ? u*(38*u-26) : rise ? 8-u*32 : ramp===lava ? -18*u*u : 0);
      const size = j===0 && fall ? 3 : shard || material==='ice' ? 1+Math.round(2*Math.sin(j*.52)) : j<3 ? 2 : 1;
      pixel(g,px,py,ramp[Math.round((6-j)*(ramp.length-1)/6)],size);
      if (rise && !j && i%3===0) pixel(g,px-1,py+1,colors[2],4,1);
    }
  }
  g.restore();
}

const poles = [['#a42154','#ff5570','#fff3c5'], ['#3349ac','#58baff','#ebfcff']];

// Iron filings race along opposing field lines, collapsing toward the contact point.
export function drawMagneticField(g, from, to, t) {
  if (t <= 0 || t >= 1) return;
  g.save();
  g.globalAlpha *= Math.sin(Math.PI*t);
  for (let i=0; i<24; i++) {
    const side = i%2;
    const lane = (side ? -1 : 1)*(7+noise(i)*18);
    for (let j=0; j<5; j++) {
      const u = (noise(i+30)+t*t*1.6-j*.035+1)%1;
      const x = from.x+(to.x-from.x)*u;
      const y = from.y+(to.y-from.y)*u+lane*Math.sin(u*Math.PI)*(1-t*.75);
      pixel(g,x,y,poles[side][j===0 ? 2 : j<3 ? 1 : 0],j===0 ? 2 : 1,1);
    }
  }
  g.restore();
}

export function drawDisplacement(g, from, to, t, pulled) {
  g.save();
  g.globalAlpha *= Math.sin(Math.PI*t);
  for (let i=0; i<15; i++) {
    for (let j=0; j<6; j++) {
      const u = clamp(t-j*.02);
      const a = i*2.4+u*6;
      const r = (pulled ? 1-u : u)*(9+noise(i)*18);
      const x = from+(to-from)*u;
      pixel(g,x+r*Math.cos(a), (pulled ? 124 : 143)-r*(pulled ? Math.sin(a) : noise(i+1)),
        (pulled ? palettes.blackhole : ash)[j<2 ? 2 : 1],j<2 ? 2 : 1);
    }
  }
  g.restore();
}
