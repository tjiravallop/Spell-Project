import { AURA_PROFILES } from '../summon-aura-v2.js';
import { getBattleCardUpgradeLevel, getEquippedGearEntries } from '../run.js';

export function spellRadiance(state, ids) {
  const level = Math.max(0, ...ids.map(id => getBattleCardUpgradeLevel(state, id)));
  const weapon = getEquippedGearEntries(state.player).weapon?.refine ?? 0;
  return Math.max(level, weapon * 2);
}

export function radianceStage(level) {
  return level >= 10 ? 5 : level >= 9 ? 4 : level >= 7 ? 3 : level >= 4 ? 2 : level > 0 ? 1 : 0;
}

const tau = Math.PI * 2;
function spark(g, x, y, size, color, core) {
  x = Math.round(x); y = Math.round(y);
  g.fillStyle = color;
  g.fillRect(x-size,y,2*size+1,1);
  g.fillRect(x,y-size-1,1,2*size+3);
  g.fillStyle = core;
  g.fillRect(x,y,1,1);
}

function arc(g, x, y, radius, aspect, angle, length, color) {
  g.fillStyle = color;
  const steps = Math.ceil(radius * length * 1.3);
  for (let i=0; i<=steps; i++) {
    const a = angle + length*i/steps;
    g.fillRect(Math.round(x+radius*Math.cos(a)), Math.round(y+aspect*radius*Math.sin(a)), 1, 1);
  }
}

// Draw in the same logical pixel grid and on the same contact frame as the base cast.
export function drawRadiance(g, glyph, progress, contact, x, y) {
  const stage = radianceStage(glyph.radiance);
  if (!stage || progress >= 1) return;
  const palette = AURA_PROFILES[glyph.elements?.[0]] ?? AURA_PROFILES.lightning;
  const light = stage === 5 ? '#fff1a2' : palette.light;
  const p = Math.min(1,progress / contact);
  const after = Math.max(0,(progress-contact)/(1-contact));
  const n = 3 + stage;
  g.save();
  g.globalAlpha = (1-after) * Math.min(1, progress*10);
  for (let i=0; i<n; i++) {
    const a = tau*i/n + progress*2.8;
    const r = 15 + 8*p + 3*Math.cos(a*3);
    spark(g,51+Math.cos(a)*r,142+Math.sin(a)*6-p*(i%3)*10,1,light,palette.core);
    if (stage>=2) arc(g,51,146,21+stage,.32,a,4/n,palette.hot);
    if (stage>=3) {
      const height = (p*45+i*19)%46;
      g.fillStyle = light;
      g.fillRect(Math.round(51+Math.cos(a)*23),Math.round(144-height),1,3+stage);
    }
  }
  if (stage>=4) {
    arc(g,51,146,31,.34,0,tau,light);
    for (let d=-1;d<=1;d+=2) {
      for (let j=0;j<4;j++) {
        const a = d<0 ? Math.PI : 0;
        arc(g,51,127+j*4,26+stage-j*3,.74,a - (d > 0 ? .9 : .12),1, j%2 ? palette.hot : light);
      }
    }
  }
  if (after>0) {
    const radius = 8 + (10+stage*4)*Math.sqrt(after);
    for (let i=0; i<n; i++) {
      const a = i*tau/n + .3;
      spark(g,x+radius*Math.cos(a),y+radius*Math.sin(a),stage>=3?2:1,light,palette.core);
      if (stage>=3) arc(g,x,y,radius*.85,1,a+after,3/n,palette.hot);
      if (stage===5) arc(g,x,y,radius+3,1,a-after,4/n,light);
    }
  }
  g.restore();
}

export function drawRadiantTrail(g, glyph, travel, startX, startY, endX, endY, arched) {
  const stage = radianceStage(glyph.radiance);
  if (stage < 2 || travel >= 1) return;
  const palette = AURA_PROFILES[glyph.elements?.[0]] ?? AURA_PROFILES.lightning;
  g.save();
  for (let i=1; i<=stage*4; i++) {
    const t = travel - i*.014;
    if (t <= 0) break;
    const x = startX + t*(endX-startX);
    const y = startY + t*(endY-startY) - (arched ? 16*Math.sin(t*Math.PI) : 0);
    const offset = Math.sin(t*tau*3) * (3+stage);
    g.globalAlpha = 1-i/(stage*5);
    for (const side of [-1,1]) {
      g.fillStyle = side>0 && stage===5 ? '#fff2aa' : palette.light;
      g.fillRect(Math.round(x),Math.round(y+side*offset),2,1);
      if (i%6===0) spark(g,x,y+side*offset,1,palette.hot,palette.core);
    }
  }
  g.restore();
}

export function drawEliteMark(g, x, trait, time) {
  const color = trait === 'iron' ? '#ffb44b' : '#80efff';
  const a = time / 640;
  g.save();
  arc(g,x,146,19,.25,0,tau,'#4c2439');
  for(let i=0;i<4;i++) {
    const angle = a+i*tau/4;
    arc(g,x,146,19,.25,angle,1.2,color);
    spark(g,x+Math.cos(angle)*19,145+Math.sin(angle)*5,1,color,'#fffdd7');
  }
  g.translate(Math.round(x),158);
  g.fillStyle = '#231329';
  g.fillRect(-9,-6,19,11);
  g.fillStyle = color;
  g.fillRect(-6,1,13,2);
  for (const dx of [-5,0,5]) g.fillRect(dx-1,dx ? -2 : -4,3,5);
  g.fillStyle = '#fffddb';
  g.fillRect(0,-3,1,3);
  g.restore();
}
