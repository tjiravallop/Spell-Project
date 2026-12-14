// Secondary effects use battlefield coordinates and the parent event's clock.
const seed = i => Math.abs(Math.sin(i*73.81+9)*8117)%1;
const clamp = n => Math.min(1,Math.max(0,n));
const frost = ['#3874ac','#75ddff','#f0ffff'];
const steam = ['#a7bcd4','#d4ecfc','#fffdf2'];
const sand = ['#83452e','#cc803e','#ffe29b'];
const molten = ['#b82d24','#ff7119','#fff196'];

function dot(g,x,y,color,w=1,h=w) {
  g.fillStyle=color;
  g.fillRect(Math.round(x),Math.round(y),w,h);
}

function puff(g,x,y,r,p) {
  for (let j=-r;j<=r;j++) {
    const half=Math.round(Math.sqrt(r*r-j*j));
    dot(g,x-half,y+j,p[j>1?0:j<0?2:1],half*2+1,1);
  }
}

function shard(g,x,y,h) {
  for (let j=0;j<h;j++) {
    const w=Math.ceil((h-j)*.22);
    dot(g,x-w+j*.23,y-j,frost[0],w+1,1);
    dot(g,x+j*.23,y-j,frost[1],w,1);
    dot(g,x+j*.23,y-j,frost[2]);
  }
}

function arc(g,from,x,y,t,color) {
  const steps=Math.ceil(Math.hypot(x-from.x,y-from.y));
  for (let i=0;i<=steps;i++) {
    const u=i/Math.max(1,steps);
    const dx=from.x+(x-from.x)*u;
    const dy=from.y+(y-from.y)*u+Math.sin(u*Math.PI)*Math.sin(i*.56+Math.floor(t*9))*4;
    dot(g,dx,dy,color,2,3);
    dot(g,dx,dy+1,'#fffaff',2,1);
  }
}

export function drawFusionEffect(g,id,{x,y},t,origin=null) {
  if (t<0 || t>=1 || !id || id==='magnet') return;
  const floor=Math.min(146,y+23);
  const rise=Math.sin(Math.PI*t);
  g.save();
  g.globalAlpha*=clamp((1-t)*4);
  if (id==='shockstream' && origin && origin.x!==x) {
    arc(g,{x:origin.x,y:floor},x,floor,t,'#298bff');
  }
  if (id==='thunderstorm') arc(g,{x:x-9,y:y-44},x,y,t,'#a36eff');
  if (id==='plasma' || id==='frostvolt') {
    for (let k=0;k<3;k++) {
      const a=k*2.094+t*4;
      arc(g,{x:x+Math.cos(a)*22*rise,y:y+Math.sin(a)*16*rise},x,y,t,id==='plasma'?'#ff3c94':'#5391ff');
    }
  }
  for (let i=0;i<16;i++) {
    const side=i%2?1:-1;
    const d=seed(i)*2-1;
    const u=clamp((t-seed(i+21)*.24)/.76);
    const lift=4*u*(1-u);
    const dx=x+d*(6+18*u);
    const a=i*2.4+u*5;
    switch(id) {
      case 'magma':
      case 'mudmire': {
        const lava=id==='magma';
        const p=lava?molten:['#482836','#8b5238','#db9956'];
        const py=floor-lift*(5+seed(i+2)*(lava?29:12));
        dot(g,dx,py,p[0],3,3);
        dot(g,dx,py,p[1],2,2);
        dot(g,dx,py-1,lava?p[2]:'#75c5bb',2,1);
        dot(g,dx,floor+i%3,p[i%2],4,1);
        break;
      }
      case 'mist':
      case 'scald':
      case 'dust': {
        const dust=id==='dust', hot=id==='scald';
        g.save();
        g.globalAlpha*=.52*lift;
        puff(g,x+d*(hot?10:22)+Math.cos(a)*5,(hot?floor:y+10)-u*(hot?43:22)+Math.sin(a)*5,
          2+Math.round(lift*4),dust?sand:steam);
        g.restore();
        if (hot) dot(g,dx,floor-u*20,molten[i%3],2);
        if (dust) dot(g,dx,y+Math.sin(a)*13,sand[i%3],2,1);
        break;
      }
      case 'permafrost':
      case 'frostvolt':
        if (i<9) shard(g,x+d*19,id==='permafrost'?floor:y+11,Math.round(lift*(6+seed(i+4)*18)));
        break;
      case 'hail': {
        const py=Math.min(floor,y-33+u*u*88);
        if (py<floor) shard(g,dx,py,5);
        else dot(g,dx+side*6*u,floor-6*lift,frost[2],2);
        break;
      }
      case 'monsoon':
      case 'thunderstorm': {
        const py=(t*2+seed(i+7))%1;
        for (let j=0;j<5;j++) dot(g,x+d*23+py*12-j*.5,floor-48+py*46-j,frost[j<2?2:0]);
        break;
      }
      case 'shockstream':
        dot(g,dx,floor-lift*(4+seed(i)*17),frost[i%3],2,3);
        if (i%5===0) arc(g,{x:dx,y:floor},x,y,t,'#41baff');
        break;
      case 'heatwave':
      case 'chillgale':
        for (let j=0;j<6;j++) {
          const angle=a-j*.12;
          const p=id==='heatwave'?molten:frost;
          dot(g,x+Math.cos(angle)*(10+u*16),y+16-u*30+Math.sin(angle)*7,p[2-Math.floor(j/2)],2,1);
        }
        break;
      case 'plasma':
        dot(g,dx,y+Math.sin(a)*16*rise,i%2?'#ffbd47':'#ff85ec',2);
        break;
    }
  }
  g.restore();
}
