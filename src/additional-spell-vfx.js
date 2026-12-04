// AGY's approved Canvas illustrations, with combat actors supplied by Battlefield.
// This factory binds the standalone art to each battlefield canvas.
export function registerAdditionalSpellVfx(SpecialPreview) {
  /* Pure procedural 16-bit pixel-art Black Hole special spell preview (320x180). */
  (()=>{
   const {tau,clamp,step,ease,fade,mix,rnd,at,px,dot,line,poly,arc,spark,floor}=SpecialPreview.helpers;

   const voidPal=['#110424','#2c1059','#4d168c','#711fc4','#a643ea','#e195fb','#fce8ff'];
   const magePal=['#190d2e','#2d164e','#4c247c','#763cb5','#a769e0','#db9eff','#fceaff'];
   const stonePal=['#16141d','#272332','#3d374a','#595068','#7a708a'];

   function drawRock(x,y,r,angle,seed,cx,cy,rimStrength){
    if(r<1.1)return;
    const n=7,pts=[];
    for(let i=0;i<n;i++){
     const a=angle+i*tau/n+(rnd(seed,i+1)-.5)*.34;
     const rad=r*(.76+rnd(seed,i+11)*.42);
     pts.push([x+Math.cos(a)*rad,y+Math.sin(a)*rad*.86]);
    }
    poly(pts.map(([px0,py0])=>[px0+.6,py0+.8]),stonePal[0],1);
    poly(pts,stonePal[2],1);
    const c0=[x+r*.18,y+r*.18];
    poly([pts[1],pts[2],pts[3],pts[4],c0],stonePal[1],.94);
    const hi=[x-r*.18,y-r*.22];
    poly([pts[4],pts[5],pts[6],pts[0],hi],stonePal[3],.88);
    poly([pts[5],pts[6],hi],stonePal[4],.74);
    for(let i=0;i<n;i++)line(pts[i],pts[(i+1)%n],stonePal[0],.9);
    if(rimStrength>.04){
     const dx=cx-x,dy=cy-y;
     for(let i=0;i<n;i++){
      const a=pts[i],b=pts[(i+1)%n];
      const mx=(a[0]+b[0])*.5-x,my=(a[1]+b[1])*.5-y;
      if(mx*dx+my*dy>0){
       line(a,b,rimStrength>.55?voidPal[5]:voidPal[4],clamp(rimStrength*.85));
      }
     }
    }
   }

   function drawFloorBoulder(x,y,lift,alpha){
    if(alpha<=0)return;
    const dy=-lift*16,sc=1-lift*.22;
    const pts=[
     [-15,0],[-13,-5],[-7,-10],[-1,-12],[6,-10],[12,-5],[15,0]
    ].map(([ax,ay])=>[x+ax*sc,y+ay*sc+dy]);
    poly(pts,stonePal[1],alpha);
    poly([pts[0],pts[1],pts[2],pts[3],[x-2,y-4*sc+dy]],stonePal[2],alpha);
    poly([pts[1],pts[2],pts[3],[x-4,y-8*sc+dy]],stonePal[3],alpha*.9);
    poly([pts[2],pts[3],[x-2,y-10*sc+dy]],stonePal[4],alpha*.68);
    for(let i=0;i<pts.length-1;i++)line(pts[i],pts[i+1],stonePal[0],alpha*.92);
    line(pts[0],pts[pts.length-1],stonePal[0],alpha);
   }

   function drawInflowTether(rx,ry,cx,cy,coreR,curveDir,strength,bright){
    if(strength<=.02)return;
    const dx=cx-rx,dy=cy-ry,dist=Math.hypot(dx,dy);
    if(dist<coreR+3)return;
    const dir=Math.atan2(dy,dx);
    const stopDist=Math.max(coreR*.92,dist-coreR*1.02);
    const ex=rx+Math.cos(dir)*stopDist,ey=ry+Math.sin(dir)*stopDist;
    const nx=-Math.sin(dir),ny=Math.cos(dir);
    const bend=dist*.20*curveDir;
    const ctrl=[mix(rx,ex,.55)+nx*bend,mix(ry,ey,.55)+ny*bend];
    const segs=16;
    let prev=[rx,ry];
    for(let i=1;i<=segs;i++){
     const s=i/segs,u=1-s;
     const cur=[u*u*rx+2*u*s*ctrl[0]+s*s*ex,u*u*ry+2*u*s*ctrl[1]+s*s*ey];
     const falloff=ease(s/.24);
     line(prev,cur,voidPal[2],strength*.42*falloff,1);
     line(prev,cur,bright?voidPal[4]:voidPal[3],strength*.76*falloff,1);
     if(bright&&s>.08&&s<.90)line(prev,cur,voidPal[5],strength*.78);
     if(bright&&s>.18&&s<.72)line(prev,cur,voidPal[6],strength*.62);
     prev=cur;
    }
   }

   function drawGroundPebbles(){
    const pebbles=[
     [85,138,4,1],[118,137,5,2],[168,138,4,1],[195,137,6,2],
     [215,138,4,1],[233,137,5,2],[247,138,4,1],[152,138,5,1]
    ];
    for(const [x,y,w,h] of pebbles){
     px(x,y-h+1,stonePal[2],w,h);
     px(x+1,y-h+1,stonePal[3],Math.max(1,w-2),1);
     px(x,y,stonePal[0],w,1);
    }
   }



   function drawSpiralArms(cx,cy,coreR,reach,spin,armCount,thickness,alpha,brightBoost){
    if(alpha<=.02)return;
    const steps=28;
    for(let j=0;j<armCount;j++){
     const baseAngle=j*tau/armCount+spin;
     const armLen=reach*(.76+.32*rnd(j,3));
     const twist=2.05+.55*rnd(j,7);
     let prev=null;
     for(let i=0;i<=steps;i++){
      const v=i/steps;
      const r=mix(coreR*.90,armLen,Math.pow(v,1.22));
      const a=baseAngle-v*twist;
      const pt=at(cx,cy,r,r*.94,a);
      if(i){
       const taper=1-v;
       const w=Math.max(1,Math.round(thickness*taper*1.2));
       const fadeTail=fade(v,.56,1)*ease(v/.10+.18);
       const colA=alpha*fadeTail;
       if(colA>.03){
        if(w>1)line(prev,pt,voidPal[1],colA*.68,w+1);
        line(prev,pt,v<.42?voidPal[3]:voidPal[2],colA*.88,w);
        if(v<.68&&brightBoost>.18)line(prev,pt,voidPal[4],colA*(.32+.58*brightBoost),Math.max(1,w-1));
        if(v<.42&&brightBoost>.35)line(prev,pt,voidPal[5],colA*brightBoost*.9);
        if(v<.24&&brightBoost>.65)line(prev,pt,voidPal[6],colA*brightBoost*.94);
       }
      }
      prev=pt;
     }
    }
   }

   function blackhole(t){
    const appear=ease(step(t,0,.13));
    const build=ease(step(t,.20,.48));
    const collapse=ease(step(t,.56,.82));
    const out=fade(t,.82,1);
    const peakHold=step(t,.24,.48)*fade(t,.58,.78);

    const cx=mix(mix(208,184,build),221,collapse);
    const cy=mix(mix(90,77,build),98,collapse);
    const coreR=mix(mix(3.2*appear,19.0,build),3.0*out,collapse);
    const presence=appear*out;

    // Ground pebbles & torn floor boulder
    drawGroundPebbles();
    const boulderGone=step(t,.22,.40)*fade(t,.68,.84);
    if(boulderGone<.98){
     drawFloorBoulder(142,floor,boulderGone*.62,1-boulderGone);
    }

    // Subtle ground shadow/glow under peak singularity
    if(peakHold>.05){
     const gw=Math.round(34*peakHold);
     px(cx-gw,floor,voidPal[2],gw*2,1);
     px(cx-gw*.45,floor,voidPal[3],gw*.9,1);
    }

    // Anticipation curved energy stream from mage hand to nascent singularity
    const mx=38,my=floor;
    const streamVis=ease(step(t,.03,.14))*fade(t,.24,.40);
    if(streamVis>.02){
     for(let i=0;i<7;i++){
      const u=(i+.5)/7;
      const flow=(u+t*2.2)%1;
      const sx=mix(mx+34,cx-10,flow);
      const sy=mix(my-29,cy+2,flow)-Math.sin(flow*Math.PI)*4;
      const alpha=streamVis*Math.sin(flow*Math.PI)*(.45+.35*rnd(i,4));
      px(sx,sy,voidPal[3+i%2],1,1);
      if(i%2===0)dot(sx,sy,0,voidPal[4],alpha*.65);
     }
    }

    // Target on right: subtle violet-rim pull reaction without turning neon-white
    const tx=276,ty=floor;
    const pullHit=-.05-.16*peakHold;

    if(peakHold>.08){
     // Left-facing violet rim dots & pulled wisps aligned to target's leaning pose
     const rimPts=[[-5,-38],[-11,-28],[-16,-23],[-12,-17],[-8,-16]];
     for(let i=0;i<rimPts.length-1;i++){
      const a=rimPts[i],b=rimPts[i+1];
      line([tx+a[0]+pullHit*(-a[1])*.33,ty+a[1]],[tx+b[0]+pullHit*(-b[1])*.33,ty+b[1]],voidPal[4],peakHold*.62);
     }
     for(let i=0;i<8;i++){
      const travel=(t*3.2+rnd(i,2))%1;
      const by=-9-rnd(i,6)*29;
      const sx0=tx-8+rnd(i,5)*11+pullHit*(-by)*.33;
      const sy0=floor+by;
      const ex0=mix(sx0,cx+coreR+6,travel*.55);
      const ey0=mix(sy0,cy,travel*.55)-Math.sin(travel*Math.PI)*3.5;
      const a=peakHold*(1-travel)*.8;
      line([ex0,ey0],[ex0+2,ey0+1],voidPal[4+i%2],a);
      if(i%3===0)px(ex0,ey0,voidPal[6],1,1);
     }
    }

    // Tight atmospheric core halo (no hard outer disc boundary)
    if(presence>.02){
     dot(cx,cy,coreR+mix(3,16,peakHold),voidPal[1],presence*(.14+.20*peakHold));
     dot(cx,cy,coreR+mix(2,10,peakHold),voidPal[2],presence*(.18+.28*peakHold));
     dot(cx,cy,coreR+mix(1,5,peakHold),voidPal[3],presence*(.15+.36*peakHold));
    }

    // Dense inner accretion swirl + sweeping outer spiral arms
    const spin=t*5.4;
    const reach=mix(mix(29*appear,74,build),32*out,collapse);
    const armCount=peakHold>.25?12:6;
    const thick=mix(mix(1,3.0,build),1,collapse);
    const brightBoost=mix(mix(.08,1,build),.22,collapse);
    drawSpiralArms(cx,cy,coreR,reach,spin,armCount,thick,presence*(.70+.30*peakHold),brightBoost);

    // Secondary dense inner vortex ribbons & bright flaring curls at peak
    if(peakHold>.05){
     drawSpiralArms(cx,cy,coreR,reach*.78,spin+.29,10,2.2,peakHold*.88,.95);
     drawSpiralArms(cx,cy,coreR+1,reach*1.04,spin+.54,6,1.0,peakHold*.64,.68);
     for(let k=0;k<8;k++){
      const a=k*tau/8+spin*.7;
      const r0=coreR+1.5,r1=coreR+13+rnd(k,9)*11;
      const p0=at(cx,cy,r0,r0*.94,a);
      const p1=at(cx,cy,mix(r0,r1,.5),mix(r0,r1,.5),a-.42);
      const p2=at(cx,cy,r1,r1*.94,a-.95);
      line(p0,p1,voidPal[5],peakHold*.85,2);
      line(p1,p2,voidPal[4],peakHold*.68,1);
     }
    }

    // Orbiting & infalling boulders
    const antRockVis=appear*(1-build);
    if(antRockVis>.03){
     const antRocks=[
      [234,62,5.6,.4,1,false],
      [256,86,2.9,1.2,2,true],
      [195,110,4.2,2.1,3,false],
      [191,72,2.5,.9,4,false]
     ];
     for(const [rx0,ry0,rs,ra,seed,hasTether] of antRocks){
      const rx=rx0+Math.sin(t*6+seed)*1.1;
      const ry=ry0+Math.cos(t*5+seed)*1.2;
      if(hasTether)drawInflowTether(rx,ry,cx,cy,coreR,1,antRockVis*.36,false);
      drawRock(rx,ry,rs*antRockVis,ra+t*1.3,seed,cx,cy,.24*antRockVis);
     }
    }

    const peakRockVis=step(t,.20,.42)*(1-step(t,.60,.82));
    if(peakRockVis>.03){
     const orbitShift=(t-.48)*.55;
     const peakRocks=[
      [118,36,9.4,.3,10,.55,1.0,true],    // huge upper-left boulder
      [110,86,4.0,1.5,11,.45,.68,true],   // mid-left boulder
      [134,114,5.8,2.2,12,-.45,.92,true], // lower-left boulder (lifted floor mound)
      [242,46,4.6,.8,13,-.70,.50,false],  // upper-right boulder
      [248,96,3.1,1.9,14,.65,.46,false]   // lower-right boulder
     ];
     for(const [bx,by,br,ba,seed,cdir,tStr,isBright] of peakRocks){
      const pull=step(t,.56,.80);
      const ang=Math.atan2(by-cy,bx-cx)-orbitShift*(seed%2?1:-1)*.25-pull*1.1;
      const dist0=Math.hypot(bx-cx,by-cy);
      const dist=dist0*(.84+.16*build)*(1-.68*pull);
      const rx=cx+Math.cos(ang)*dist;
      const ry=cy+Math.sin(ang)*dist;
      const size=br*ease(peakRockVis)*(1-.55*pull);
      drawInflowTether(rx,ry,cx,cy,coreR,cdir,peakRockVis*tStr*(1-pull*.7),isBright);
      drawRock(rx,ry,size,ba+t*1.8,seed,cx,cy,(.55+.45*peakHold)*peakRockVis);
     }
    }

    // Luminous Accretion Rim / Asymmetric Photon Ring
    if(presence>.02&&coreR>=1){
     if(peakHold>.05){
      arc(cx,cy,coreR+1.8,coreR+1.8,0,tau,voidPal[4],peakHold*.75,2);
      // Bright crescent flares on lower-left and upper-right edges, softer on upper-left rim
      arc(cx,cy,coreR+1.1,coreR+1.1,-.65,1.35,voidPal[5],peakHold*.95,2);
      arc(cx,cy,coreR+1.1,coreR+1.1,1.85,3.75,voidPal[5],peakHold*.95,2);
      arc(cx,cy,coreR+.8,coreR+.8,-.35,.95,voidPal[6],peakHold*.96,1);
      arc(cx,cy,coreR+.8,coreR+.8,2.15,3.45,voidPal[6],peakHold*.96,1);
      arc(cx,cy,coreR+.6,coreR+.6,2.45,3.25,'#ffffff',peakHold*.90,1);
      arc(cx,cy,coreR+.6,coreR+.6,-.05,.65,'#ffffff',peakHold*.85,1);
     }else{
      const ringCol=collapse>.4?'#ffffff':voidPal[3];
      const outerCol=collapse>.4?voidPal[5]:voidPal[2];
      arc(cx,cy,coreR+1.4,coreR+1.4,0,tau,outerCol,presence*(.55+.30*collapse),1);
      arc(cx,cy,coreR+.6,coreR+.6,0,tau,ringCol,presence*(.42+.58*collapse),1);
     }
    }

    // Pitch-Black Event Horizon Void Core
    if(coreR>=.8){
     dot(cx,cy,coreR,'#0b0114',presence);
     if(coreR>2.5)dot(cx,cy,coreR-.9,'#040008',presence);
    }

    // Crisp foreground lensing motes & drifting starlight sparks
    const moteCount=peakHold>.2?44:16;
    for(let i=0;i<moteCount;i++){
     const distBase=coreR+mix(4,48,rnd(i,11))*(peakHold>.2?1.15:.85);
     const a=rnd(i,12)*tau-t*(2.0+rnd(i,13)*2.2);
     const p=at(cx,cy,distBase,distBase*.9,a);
     if(p[1]>floor-2)continue;
     const twinkle=.45+.55*Math.abs(Math.sin(t*14+i));
     const mAlpha=presence*twinkle*(peakHold>.2?.9:.68);
     if(i%10===0&&peakHold>.35){
      spark(p[0],p[1],1,voidPal,mAlpha);
     }else{
      const col=peakHold>.2?(i%3===0?voidPal[6]:i%2===0?voidPal[5]:voidPal[4]):(collapse>.4?voidPal[5]:voidPal[3]);
      px(p[0],p[1],col,1,1);
     }
    }

    // Subtle ground dust specks lifted during peak pull
    if(peakHold>.15){
     for(let i=0;i<10;i++){
      const gx=mix(110,245,rnd(i,21));
      const gy=floor-2-rnd(i,22)*22*peakHold-((t*28+i*5)%14)*peakHold;
      px(gx,gy,i%3?stonePal[3]:voidPal[4],1,1);
     }
    }
   }

   SpecialPreview.register('blackhole',{draw:blackhole,poses:[.18,.50,.84],ms:1900});
  })();

  /* Death special spell preview: pure procedural 16-bit Canvas 2D reconstruction. */
  (()=>{
   const {
    tau,clamp,step,ease,fade,mix,mixPoint,rnd,at,
    px,dot,line,path,poly,arc,wedge,spark,floor,g
   }=SpecialPreview.helpers;

   const death=['#1d1422','#301c32','#4a2748','#6c3c68','#9d6494','#d4b8c8','#f4e6f0'];
   const voidInk='#0f0c14';

   function pt(a,b,t){return [mix(a[0],b[0],t),mix(a[1],b[1],t)];}

   function quad(p0,p1,p2,t){
    const u=1-t;
    return [
     u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0],
     u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1]
    ];
   }

   function cubic(p0,p1,p2,p3,t){
    const u=1-t,u2=u*u,t2=t*t;
    return [
     u2*u*p0[0]+3*u2*t*p1[0]+3*u*t2*p2[0]+t2*t*p3[0],
     u2*u*p0[1]+3*u2*t*p1[1]+3*u*t2*p2[1]+t2*t*p3[1]
    ];
   }

   function ribbon(pts,widths,c,alpha=1){
    if(alpha<=0||pts.length<2)return;
    const left=[],right=[];
    for(let i=0;i<pts.length;i++){
     const p=pts[i];
     const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
     const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
     const nx=-dy/len,ny=dx/len,w=widths[i]*.5;
     left.push([p[0]+nx*w,p[1]+ny*w]);
     right.unshift([p[0]-nx*w,p[1]-ny*w]);
    }
    poly([...left,...right],c,alpha);
   }

   function drawHorizontalWisps(x0,x1,yBase,t,alpha){
    if(alpha<=0)return;
    const wisps=[
     {yo:-1,amp:2.6,freq:1.25,w:3.2,phase:.2},
     {yo:6,amp:2.1,freq:1.15,w:2.5,phase:2.3}
    ];
    for(const w of wisps){
     const pts=[],rim=[],widths=[];
     const n=16;
     for(let i=0;i<=n;i++){
      const u=i/n;
      const xx=mix(x0,x1,u);
      const wave=Math.sin(u*tau*w.freq-t*4.5+w.phase)*w.amp*Math.sin(u*Math.PI);
      const yy=yBase+w.yo+wave;
      pts.push([xx,yy]);
      rim.push([xx,yy-w.w*.38*Math.sin(u*Math.PI)]);
      widths.push(w.w*(.35+.65*Math.sin(u*Math.PI))*Math.sin(u*Math.PI));
     }
     ribbon(pts,widths,death[1],alpha*.9);
     ribbon(pts,widths.map(v=>v*.5),death[0],alpha*.8);
     for(let i=2;i<n-1;i++){
      const s=Math.sin((i/n)*Math.PI);
      if(s>.45)line(rim[i-1],rim[i],death[3],alpha*.55*s);
     }
    }
   }

   function drawGroundSigil(x,y,power,alpha,pillarAlpha,t){
    if(alpha<=0)return;
    const rx=44,ry=5.8;
    // Soft necrotic floor wash & subtle vertical barrier aura
    for(let k=0;k<3;k++){
     const s=1-k*.22;
     const pts=Array.from({length:28},(_,i)=>at(x,y-2-k*2,rx*s,ry*(1.4+k*.45),i*tau/28));
     poly(pts,death[1+k],alpha*(.22+.22*power));
    }
    if(pillarAlpha>0){
     // Soft vertical violet mist column behind target
     for(let k=0;k<2;k++){
      const w=26-k*8,h=38+k*10;
      poly([[x-w,y-2],[x+w,y-2],[x+w*.7,y-h],[x-w*.7,y-h]],death[1+k],pillarAlpha*(.16+.12*power));
     }
    }

    // Outer & inner crisp sigil ellipses
    arc(x,y-1,rx,ry,0,tau,death[3],alpha*.85,1);
    arc(x,y-1,rx,ry,0,tau,death[5],alpha*(.72+.26*power),1);
    arc(x,y-1,rx*.76,ry*.74,0,tau,death[4],alpha*.62,1);
    line([x-rx*.90,y-1],[x+rx*.90,y-1],death[4],alpha*.32);

    // Left & right wing spikes + diamond beads
    for(const dir of [-1,1]){
     const tip=x+dir*(rx+7),node=x+dir*rx;
     line([x+dir*(rx-5),y-1],[tip,y-1],death[6],alpha*(.76+.24*power));
     px(node,y-2,death[6],2,2);
     line([node-dir*2,y-4],[node-dir*2,y+2],death[4],alpha*.65);
    }
    // Back upper spike
    line([x,y-ry-4],[x,y-ry+1],death[5],alpha*.8);
    px(x,y-ry-1,death[6],1,2);

    // Signature front hanging diamond & lance below floor
    const fy=y+4;
    line([x,y-3],[x,fy+5],death[6],alpha*(.8+.2*power));
    poly([[x,fy-2],[x+3,fy+1],[x,fy+4],[x-3,fy+1]],voidInk,alpha*.9);
    line([x,fy-2],[x+3,fy+1],death[5],alpha*.92);
    line([x+3,fy+1],[x,fy+4],death[5],alpha*.92);
    line([x,fy+4],[x-3,fy+1],death[5],alpha*.92);
    line([x-3,fy+1],[x,fy-2],death[5],alpha*.92);
    px(x,fy+1,death[6],1,1);

    // Crisp outer barrier needles + flanking rune cross-sparks
    if(pillarAlpha>0){
     const pillars=[
      {dx:-27,h:31,bright:.85},
      {dx:-19,h:17,bright:.45},
      {dx:20,h:22,bright:.60},
      {dx:28,h:35,bright:.90}
     ];
     for(let i=0;i<pillars.length;i++){
      const p=pillars[i],pxX=x+p.dx,baseY=y-2;
      const h=p.h*(.82+.32*power)+Math.sin(t*8+i*1.7)*1.2;
      line([pxX,baseY],[pxX,baseY-h],death[2],pillarAlpha*.48,2);
      line([pxX,baseY],[pxX,baseY-h*.86],death[4],pillarAlpha*p.bright*.76);
      line([pxX,baseY],[pxX,baseY-h*.46],death[6],pillarAlpha*p.bright*.88);
     }
     const pulse=.72+.28*Math.sin(t*13);
     spark(x-25,y-14,2,death,pillarAlpha*.75*pulse);
     spark(x+25,y-15,2,death,pillarAlpha*.75*pulse);
    }
   }

   function drawUpperHalo(cx,cy,r,alpha,frag,t){
    if(alpha<=0)return;
    if(frag<.05){
     // Three-quarter upper halo (open cleanly at bottom)
     arc(cx,cy,r,r,.78,Math.PI*2-.78,death[3],alpha*.55,2);
     arc(cx,cy,r,r,.68,Math.PI*2-.68,death[5],alpha*.92,1);
     arc(cx,cy,r*.97,r*.97,-Math.PI*.84,-Math.PI*.16,death[6],alpha*.78,1);
     // Top vertical lance & ring diamond
     const topY=cy-r;
     line([cx,topY+7],[cx,topY-13],death[4],alpha*.75,2);
     line([cx,topY+6],[cx,topY-14],death[6],alpha*.96,1);
     poly([[cx,topY-3],[cx+2,topY],[cx,topY+3],[cx-2,topY]],death[6],alpha*.96);
     // Diagonal piercing cross-rays (~10:30 & ~1:30)
     for(const dir of [-1,1]){
      const a=-Math.PI*.5+dir*.78;
      line(at(cx,cy,r*.70,r*.70,a),at(cx,cy,r+11,r+11,a),death[4],alpha*.65,1);
      line(at(cx,cy,r*.85,r*.85,a),at(cx,cy,r+9,r+9,a),death[6],alpha*.94,1);
     }
     // Subtle vertical drop needles on outer halo flanks
     for(const dir of [-1,1]){
      const sx=cx+dir*(r-1);
      line([sx,cy+3],[sx,cy+14],death[4],alpha*.46);
      line([sx,cy+4],[sx,cy+9],death[6],alpha*.62);
     }
    }else{
     // Fragmented dissolving upper halo for dissipation
     const gap=frag*.42;
     const segs=[
      [-Math.PI*.90,-Math.PI*.66+gap*.08],
      [-Math.PI*.40-gap*.08,-Math.PI*.12],
      [-Math.PI*1.12,-Math.PI*1.02],
      [-Math.PI*.02,Math.PI*.13]
     ];
     for(const [a0,a1] of segs){
      arc(cx,cy,r,r,a0,a1,death[4],alpha*.65,1);
      arc(cx,cy,r,r,a0+.05,a1-.05,death[6],alpha*.45,1);
     }
     const topY=cy-r;
     line([cx,topY+4],[cx,topY-9],death[4],alpha*.72);
     line([cx,topY+2],[cx,topY-5],death[6],alpha*.9);
     px(cx,topY,death[6],1,2);
     line([cx,cy+r-3],[cx,cy+r+5],death[4],alpha*.48);
     for(let i=0;i<10;i++){
      const a=-Math.PI*1.15+rnd(i,4)*Math.PI*1.3;
      const d=r*(.75+rnd(i,7)*.55)+frag*4;
      const p=at(cx,cy,d,d,a);
      const tw=.4+.6*Math.abs(Math.sin(t*12+i*2.1));
      px(p[0],p[1],i%3===0?death[6]:death[4],1,1);
      if(i%4===0)dot(p[0],p[1],0,death[5],alpha*tw);
     }
    }
   }

   function drawSkullAndHood(cx,cy,scale,peakAmt,alpha){
    if(alpha<=0)return;
    const s=pts=>pts.map(([x,y])=>[cx+x*scale,cy+y*scale]);

    // Lower ragged shroud tendrils (prominent in anticipation, merges behind cloak at peak)
    const bustAlpha=alpha*(1-.42*peakAmt);
    const drips=[
     [[-12,6],[-17,18],[-11,28],[-7,15]],
     [[-5,9],[-7,29],[-1,38],[3,23]],
     [[3,8],[7,27],[12,18],[8,7]],
     [[11,6],[17,17],[13,25],[8,12]]
    ];
    for(let i=0;i<drips.length;i++){
     poly(s(drips[i]),i%2?death[1]:death[0],bustAlpha*.92);
    }
    line([cx-1*scale,cy+12*scale],[cx-1*scale,cy+34*scale],death[3],bustAlpha*.48);

    // Outer hooded cowl silhouette with dramatic left brow flare & right horn
    const hoodOuter=[
     [1,-21],[7,-16],[12,-19],[10,-10],[16,3],[12,11],[4,14],
     [-4,14],[-14,11],[-20,5],[-14,-8],[-7,-16]
    ];
    poly(s(hoodOuter),death[1],alpha);

    // Deep shadow void under hood overhang
    const hoodVoid=[
     [0,-12],[6,-8],[9,0],[7,9],[0,13],[-6,9],[-8,0],[-5,-8]
    ];
    poly(s(hoodVoid),voidInk,alpha);

    // Layered hood rim-light folds (strong bright bone-mauve cowl edge)
    poly(s([[0,-20],[-7,-15],[-13,-8],[-19,5],[-13,4],[-9,-6],[-3,-14]]),death[2],alpha*.94);
    poly(s([[1,-21],[7,-16],[12,-19],[10,-11],[6,-13],[2,-17]]),death[3],alpha*.92);
    poly(s([[-8,-9],[-1,-13],[5,-9],[2,-6],[-6,-5]]),death[2],alpha*.88);
    const rimPts=s([[-16,2],[-12,-8],[-6,-15],[0,-20],[7,-16],[11,-18]]);
    for(let i=1;i<rimPts.length;i++){
     line(rimPts[i-1],rimPts[i],death[5],alpha*.95,i<4?2:1);
     if(i<=3)line(rimPts[i-1],rimPts[i],death[6],alpha*(.45+.35*peakAmt),1);
    }
    px(cx+11*scale,cy-18*scale,death[6],1,2);

    // Gaunt angular skull inside void (sharp brow, sculpted cheekbones, tapered jaw, no boxy teeth)
    const cranium=[
     [0,-8.5],[4.6,-5.8],[5.4,-1],[4.2,2.6],[2.2,6.2],[0,8.2],[-2.2,6.2],[-4.2,2.6],[-5.4,-1],[-4.6,-5.8]
    ];
    poly(s(cranium),death[2],alpha*.98);
    // Sculpted brow & angular cheekbones
    poly(s([[-4.2,-5.5],[0,-7.8],[4.2,-5.5],[3.4,-2.5],[0,-1.8],[-3.4,-2.5]]),death[4],alpha*.90);
    line([cx-3.2*scale,cy-6.0*scale],[cx,cy-7.4*scale],death[5],alpha*.85);
    line([cx,cy-7.4*scale],[cx+3.2*scale,cy-6.0*scale],death[5],alpha*.85);
    poly(s([[-5.0,-.4],[-1.5,.2],[-1.6,2.8],[-3.8,2.8]]),death[5],alpha*.92);
    poly(s([[1.5,.2],[5.0,-.4],[3.8,2.8],[1.6,2.8]]),death[5],alpha*.92);
    // Deep sunken triangular eye sockets + piercing slanted pale-ivory eyes
    poly(s([[-4.3,-2.3],[-.9,-1.2],[-1.3,1.0],[-3.9,.7]]),voidInk,alpha);
    poly(s([[.9,-1.2],[4.3,-2.3],[3.9,.7],[1.3,1.0]]),voidInk,alpha);
    line([cx-3.2*scale,cy-.9*scale],[cx-1.5*scale,cy-.3*scale],death[6],alpha*.98);
    line([cx+1.5*scale,cy-.3*scale],[cx+3.2*scale,cy-.9*scale],death[6],alpha*.98);
    if(peakAmt>.25){
     dot(cx-2.3*scale,cy-.6*scale,1,death[4],alpha*.42);
     dot(cx+2.3*scale,cy-.6*scale,1,death[4],alpha*.42);
    }
    // Sharp nasal slit & jagged tapered skull mouth (dark shadow + subtle fang notches)
    poly(s([[0,.8],[.9,2.6],[-.9,2.6]]),voidInk,alpha);
    poly(s([[-2.4,4.0],[-1.2,4.8],[0,4.0],[1.2,4.8],[2.4,4.0],[1.6,6.8],[0,7.8],[-1.6,6.8]]),voidInk,alpha);
    line([cx-1.9*scale,cy+4.0*scale],[cx,cy+4.2*scale],death[4],alpha*.75);
    line([cx,cy+4.2*scale],[cx+1.9*scale,cy+4.0*scale],death[4],alpha*.75);
   }

   function drawCloakWings(cx,cy,wingAmt,alpha,t){
    if(alpha<=0||wingAmt<=0.02)return;
    const w=ease(wingAmt);

    // Central tattered torso drapes behind scythe shaft
    const torsoDrape=[
     [cx-14*w,cy+12],[cx+12*w,cy+12],[cx+16*w,cy+34],
     [cx+9*w,cy+54],[cx+3*w,cy+39],[cx-2*w,cy+58],
     [cx-8*w,cy+41],[cx-15*w,cy+56],[cx-20*w,cy+36]
    ];
    poly(torsoDrape,death[0],alpha*.94);
    poly([
     [cx-10*w,cy+14],[cx+8*w,cy+14],[cx+6*w,cy+34],[cx-2*w,cy+46],[cx-12*w,cy+33]
    ],death[1],alpha*.75);

    // Smooth scalloped tattered cloak ribbons sweeping left over the mage
    const ribbons=[
     {
      top:[[cx-8,cy+6],[cx-34*w,cy-4],[cx-68*w,cy-2],[cx-98*w,cy+13]],
      bot:[[cx-98*w,cy+13],[cx-80*w,cy+16],[cx-88*w,cy+25],[cx-68*w,cy+21],[cx-72*w,cy+31],[cx-48*w,cy+21],[cx-16*w,cy+16]],
      fill:death[1],rim:death[3]
     },
     {
      top:[[cx-10,cy+10],[cx-32*w,cy+6],[cx-62*w,cy+14],[cx-90*w,cy+34]],
      bot:[[cx-90*w,cy+34],[cx-74*w,cy+31],[cx-82*w,cy+43],[cx-62*w,cy+36],[cx-66*w,cy+49],[cx-48*w,cy+37],[cx-40*w,cy+46],[cx-14*w,cy+22]],
      fill:death[2],rim:death[4]
     },
     {
      top:[[cx-12,cy+16],[cx-30*w,cy+18],[cx-48*w,cy+31],[cx-60*w,cy+48]],
      bot:[[cx-60*w,cy+48],[cx-44*w,cy+42],[cx-36*w,cy+54],[cx-26*w,cy+38],[cx-10*w,cy+31]],
      fill:death[1],rim:death[3]
     }
    ];

    for(let k=0;k<ribbons.length;k++){
     const R=ribbons[k];
     const fl=Math.sin(t*8+k*1.6)*1.1*w;
     const topPts=[];
     for(let i=0;i<=12;i++){
      const u=i/12;
      const p=cubic(R.top[0],R.top[1],R.top[2],R.top[3],u);
      topPts.push([p[0],p[1]+u*fl]);
     }
     const botPts=R.bot.map(([bx,by],i)=>[bx,by+(i>0?fl:0)]);
     poly([...topPts,...botPts],R.fill,alpha*.93);
     for(let i=1;i<topPts.length;i++){
      line(topPts[i-1],topPts[i],R.rim,alpha*.72);
     }
    }
    poly([
     [cx-10,cy+12],[cx-36*w,cy+12],[cx-56*w,cy+20],[cx-28*w,cy+23],[cx-12,cy+20]
    ],voidInk,alpha*.78);

    // Right cloak wing curving down-right behind collar
    const rightTop=[];
    for(let i=0;i<=10;i++){
     rightTop.push(cubic([cx+9,cy+7],[cx+26*w,cy+13],[cx+42*w,cy+26],[cx+52*w,cy+43],i/10));
    }
    poly([...rightTop,[cx+40*w,cy+36],[cx+34*w,cy+47],[cx+22*w,cy+31],[cx+10,cy+22]],death[1],alpha*.9);
    for(let i=1;i<rightTop.length;i++){
     line(rightTop[i-1],rightTop[i],death[3],alpha*.72);
    }
   }

   function drawScytheAndSlash(targetX,y,cx,cy,slashProg,peakGlow,alpha){
    if(alpha<=0)return;
    const s=ease(slashProg);

    const tail=[cx-36,cy+11];
    const collar=[mix(cx+18,cx+26,s),mix(cy+22,cy+35,s)];
    const hand=pt(tail,collar,.44);

    // Sweeping outer dark-plum & ivory motion-trail ribbons (behind blade)
    const wakeAlpha=alpha*(.42+.58*peakGlow);
    if(wakeAlpha>.02){
     const arcs=[
      {c0:[cx+14,cy+10],c1:[cx+56,cy+32],c2:[targetX+72,y-24],c3:[targetX+14,y-8],w:7.5,col:death[1],a:.88},
      {c0:[cx+20,cy+15],c1:[cx+54,cy+35],c2:[targetX+66,y-20],c3:[targetX+20,y-11],w:4.5,col:death[2],a:.90},
      {c0:[collar[0]+6,collar[1]+2],c1:[targetX+48,y-48],c2:[targetX+62,y-20],c3:[targetX+4,y-10],w:2.6,col:death[4],a:.78}
     ];
     for(const a of arcs){
      const pts=[],ws=[];
      for(let i=0;i<=22;i++){
       const u=i/22;
       pts.push(cubic(a.c0,a.c1,a.c2,a.c3,u));
       ws.push(a.w*Math.sin(u*Math.PI));
      }
      ribbon(pts,ws,a.col,wakeAlpha*a.a);
     }
     for(let i=0;i<22;i++){
      const u=i/22;
      const p=cubic([cx+22,cy+12],[cx+60,cy+32],[targetX+70,y-22],[targetX+18,y-7],u);
      if(i%3===0){
       const q=cubic([cx+22,cy+12],[cx+60,cy+32],[targetX+70,y-22],[targetX+18,y-7],Math.min(1,u+.10));
       line(p,q,i%6===0?death[6]:death[4],wakeAlpha*.82);
      }
      const off=rnd(i,3)*8+2;
      px(p[0]+off,p[1]-rnd(i,5)*5,i%4===0?death[4]:death[2],i%5===0?2:1,1);
     }
     // Tangential dark-violet speed wisps trailing along the outer scythe arc
     for(const [u0,u1,off,w] of [[.18,.48,5,2.2],[.36,.72,7,2.6],[.58,.92,5,2.0]]){
      const sPts=[],sW=[];
      for(let k=0;k<=8;k++){
       const uk=mix(u0,u1,k/8);
       const p=cubic([cx+22,cy+12],[cx+60,cy+32],[targetX+70,y-22],[targetX+18,y-7],uk);
       sPts.push([p[0]+off*(1-uk*.3),p[1]-off*.4]);
       sW.push(w*Math.sin((k/8)*Math.PI));
      }
      ribbon(sPts,sW,death[2],wakeAlpha*.75);
     }
    }

    // Scythe shaft
    line([tail[0],tail[1]+1],[collar[0],collar[1]+1],voidInk,alpha*.95,2);
    line(tail,collar,death[2],alpha*.95,2);
    line([tail[0],tail[1]-.5],[collar[0],collar[1]-.5],death[5],alpha*.9,1);
    line(pt(tail,collar,.32),pt(tail,collar,.86),death[6],alpha*.9,1);

    // Reaper's gripping sleeve & hand
    poly([
     [hand[0]-5,hand[1]-4],[hand[0]+4,hand[1]-2],
     [hand[0]+5,hand[1]+4],[hand[0]-3,hand[1]+4]
    ],death[1],alpha);
    line([hand[0]-3,hand[1]-3],[hand[0]+3,hand[1]-1],death[5],alpha*.9);

    // Wide curved crescent scythe blade sweeping across the target
    const tip=[mix(targetX+46,targetX-44,s),mix(y-74,y-6,s)];
    const outC1=[collar[0]+31,collar[1]+15];
    const outC2=[targetX+60,y-19];
    const inC1=[collar[0]+20,collar[1]+22];
    const inC2=[targetX+36,y-21];

    const steps=28;
    const outerPts=[],innerPts=[],midPts=[],edgePts=[];
    for(let i=0;i<=steps;i++){
     const u=i/steps;
     const po=cubic(collar,outC1,outC2,tip,u);
     const pi=cubic(collar,inC1,inC2,tip,u);
     outerPts.push(po);
     innerPts.push(pi);
     midPts.push(pt(pi,po,.24));
     edgePts.push(pt(pi,po,.66));
    }

    poly([...outerPts,...innerPts.slice().reverse()],death[2],alpha*.96);
    poly([...outerPts,...midPts.slice().reverse()],death[5],alpha*.99);
    poly([...outerPts,...edgePts.slice().reverse()],death[6],alpha*(.82+.18*peakGlow));
    for(let i=1;i<=steps;i++){
     const u=i/steps;
     const edgeW=u>.08&&u<.88?2:1;
     line(outerPts[i-1],outerPts[i],death[6],alpha,edgeW);
     if(i%3===0)line(innerPts[i-1],innerPts[i],death[3],alpha*.75);
    }
    poly([
     [collar[0]-2,collar[1]-2],[collar[0]+4,collar[1]-1],
     [collar[0]+3,collar[1]+4],[collar[0]-2,collar[1]+3]
    ],death[3],alpha);
    px(collar[0]+1,collar[1],death[6],2,2);
   }

   function drawTargetAndReap(targetX,y,hit,cleavePeak){
    if(cleavePeak>0){
     dot(targetX,y-21,21,death[2],cleavePeak*.28);
     dot(targetX+4,y-24,14,death[3],cleavePeak*.32);
    }


    if(cleavePeak>.04){
     // Translucent dark-plum soul-echo shearing diagonally up-right
     const sx=targetX+8*cleavePeak,sy=y-7*cleavePeak;
     const soulUpper=[
      [-5,-38],[2,-40],[6,-36],[5,-30],[11,-28],[17,-22],[14,-15],[10,-16],[11,-22],[4,-24],[-7,-24],[-11,-28],[-4,-30]
     ].map(([a,b])=>[sx+a+hit*(-b)*.33,sy+b]);
     poly(soulUpper,death[2],cleavePeak*.62);
     for(let i=0;i<soulUpper.length;i++){
      line(soulUpper[i],soulUpper[(i+1)%soulUpper.length],death[5],cleavePeak*.68);
     }

     // Diagonal reap cleave slash & crossing impact needles
     line([targetX-22,y-13],[targetX+18,y-33],death[4],cleavePeak*.78,3);
     line([targetX-26,y-11],[targetX+22,y-35],death[6],cleavePeak*.96,1);
     line([targetX-21,y-29],[targetX-7,y-17],death[6],cleavePeak*.88,1);
     line([targetX+5,y-39],[targetX+17,y-23],death[5],cleavePeak*.82,1);
     spark(targetX+14,y-31,2,death,cleavePeak*.9);
    }
   }

   function drawDissipationSmoke(targetX,y,smokeAmt,t){
    if(smokeAmt<=0)return;
    // 3 layered billowing violet S-curve smoke ribbons (#4a2748 / #6c3c68 / #9d6494)
    const plumes=[
     {
      fn:u=>[targetX-14+Math.sin(u*Math.PI*2.15-t*2.1)*(15+4*u)-u*6, y-26-u*48],
      baseW:13.5, n:24, rimSide:1
     },
     {
      fn:u=>[targetX+14+u*34+Math.sin(u*Math.PI*1.6)*5, y-54+Math.sin(u*Math.PI*2.0-t*1.9)*9+u*16],
      baseW:10.5, n:18, rimSide:-1
     },
     {
      fn:u=>[targetX+20+u*22+Math.sin(u*Math.PI*1.4)*3, y-24+Math.sin(u*tau-t*1.5)*4.5-u*8],
      baseW:7.5, n:14, rimSide:1
     }
    ];

    for(const P of plumes){
     const pts=[],ws=[];
     for(let i=0;i<=P.n;i++){
      const u=i/P.n;
      pts.push(P.fn(u));
      const pinch=.52+.48*Math.sin(u*Math.PI*2.4);
      ws.push((2.2+P.baseW*Math.sin(u*Math.PI))*pinch);
     }
     ribbon(pts,ws,death[2],smokeAmt*.88);
     ribbon(pts,ws.map(v=>v*.66),death[3],smokeAmt*.86);
     ribbon(pts,ws.map(v=>v*.34),death[4],smokeAmt*.72);
     for(let i=2;i<P.n-2;i++){
      if(i%2===0){
       const p=pts[i],q=pts[i+1];
       line(
        [p[0]+ws[i]*.36*P.rimSide,p[1]],
        [q[0]+ws[i+1]*.36*P.rimSide,q[1]],
        death[4],smokeAmt*.72
       );
      }
     }
    }
    spark(targetX+34,y-27,2,death,smokeAmt*.85);
    dot(targetX-20,y-29,1,death[5],smokeAmt*.75);
    px(targetX+12,y-44,death[5],1,1);
   }

   function draw(t){
    const mageX=96,targetX=186,y=floor;

    // Timeline phases: poses = [0.22 (Anticipation), 0.50 (Peak), 0.84 (Dissipation)]
    const appear=ease(step(t,.00,.14));
    const rise=ease(step(t,.24,.44));
    const recede=ease(step(t,.55,.74));
    const cleavePeak=ease(step(t,.40,.50))*fade(t,.52,.66);
    const hit=cleavePeak*.60;

    const sigilAlpha=appear*fade(t,.86,1.00)*(.65+.35*fade(t,.56,.82));
    const pillarAlpha=appear*fade(t,.54,.74);
    const hWispAlpha=appear*fade(t,.28,.40)*.95 + ease(step(t,.72,.80))*fade(t,.88,1.00)*.75;

    const haloY=mix(y-72,y-94,rise*(1-recede*.85));
    const haloR=mix(21,27,rise*(1-recede*.75));
    const haloFrag=step(t,.64,.78);
    const haloAlpha=ease(step(t,.04,.18))*fade(t,.85,1.00)*(1-.36*haloFrag);

    const reaperAlpha=ease(step(t,.07,.20))*fade(t,.54,.72);
    const reaperScale=mix(.68,1.02,rise);
    const reaperY=mix(y-68,y-93,rise);
    const wingAmt=ease(step(t,.25,.46))*fade(t,.55,.70);

    const slashWindow=ease(step(t,.35,.43))*fade(t,.54,.64);
    const slashProg=step(t,.37,.52);
    const smokeAmt=ease(step(t,.56,.74))*fade(t,.87,1.00);

    drawGroundSigil(targetX,y,cleavePeak,sigilAlpha,pillarAlpha,t);
    drawUpperHalo(targetX,haloY,haloR,haloAlpha,haloFrag,t);
    drawCloakWings(targetX,reaperY,wingAmt,reaperAlpha,t);
    drawSkullAndHood(targetX,reaperY,reaperScale,cleavePeak,reaperAlpha);


    drawHorizontalWisps(mageX+26,targetX-28,y-31,t,hWispAlpha);

    drawTargetAndReap(targetX,y,hit,cleavePeak);

    if(slashWindow>0){
     drawScytheAndSlash(targetX,y,targetX,reaperY,slashProg,cleavePeak,slashWindow);
    }

    drawDissipationSmoke(targetX,y,smokeAmt,t);
   }

   SpecialPreview.register('death',{
    draw,
    poses:[.22,.50,.84],
    ms:1680
   });
  })();

  /* Procedural 16-bit Canvas 2D reconstruction of the `timestop` special spell. */
  (() => {
   const {
    tau, clamp, step, ease, fade, mix, mixPoint, rnd, at,
    px, dot, line, path, poly, arc, wedge, spark, floor, g
   } = SpecialPreview.helpers;

   const chrono = ['#16233d', '#1c3866', '#28589c', '#4584d4', '#79b7f6', '#bde4ff', '#f3faff'];
   const magePal = ['#111521', '#1a2132', '#26324c', '#415c87', '#79b7f6', '#bde4ff', '#f3faff'];

   function drawBrokenArc(cx, cy, rx, ry, from, to, segments, color, alpha, width, seed, gapFrac) {
    if (alpha <= 0.01) return;
    const span = to - from;
    for (let i = 0; i < segments; i++) {
     if (rnd(i + seed * 17, 1) < gapFrac) continue;
     const a0 = from + (i / segments) * span;
     const jitter = (rnd(i + seed * 17, 2) - 0.5) * 0.03;
     const len = (span / segments) * (0.72 + 0.24 * rnd(i + seed * 17, 3));
     arc(cx, cy, rx, ry, a0 + jitter, a0 + jitter + len, color, alpha, width);
    }
   }

   function drawChronoWedge(cx, cy, rOuter, rInner, a, halfW, alpha) {
    if (alpha <= 0.01) return;
    const tip = at(cx, cy, rInner, rInner, a);
    const baseMid = at(cx, cy, rOuter, rOuter, a);
    const nx = Math.sin(a) * halfW;
    const ny = -Math.cos(a) * halfW;
    const bL = [baseMid[0] + nx, baseMid[1] + ny];
    const bR = [baseMid[0] - nx, baseMid[1] - ny];
    poly([tip, bL, baseMid], chrono[6], alpha * 0.96);
    poly([tip, baseMid, bR], chrono[4], alpha * 0.90);
    line(tip, bL, chrono[5], alpha * 0.72);
    line(tip, bR, chrono[2], alpha * 0.65);
   }

   function drawCrystalShard(cx, cy, len, width, angle, alpha, dissolve, seed) {
    if (alpha <= 0.01) return;
    const dir = [Math.cos(angle), Math.sin(angle)];
    const perp = [-Math.sin(angle), Math.cos(angle)];
    const tip = [cx + dir[0] * len, cy + dir[1] * len];
    const tail = [cx - dir[0] * len * 0.62, cy - dir[1] * len * 0.62];
    const sideA = [cx + perp[0] * width, cy + perp[1] * width];
    const sideB = [cx - perp[0] * width, cy - perp[1] * width];
    const solidAlpha = alpha * fade(dissolve, 0.05, 0.58);

    if (solidAlpha > 0.02) {
     poly([tip, sideA, tail], chrono[5], solidAlpha * 0.92);
     poly([tip, tail, sideB], chrono[3], solidAlpha * 0.90);
     line(tip, tail, chrono[6], solidAlpha * 0.85);
     line(tip, sideA, chrono[6], solidAlpha * 0.92);
     line(sideA, tail, chrono[4], solidAlpha * 0.75);
     line(tip, sideB, chrono[4], solidAlpha * 0.72);
     line(sideB, tail, chrono[2], solidAlpha * 0.68);
    }

    if (dissolve > 0.04) {
     const edgeAlpha = alpha * (1 - dissolve * 0.50);
     line(tip, sideA, chrono[5], edgeAlpha * 0.82);
     line(sideA, tail, chrono[4], edgeAlpha * 0.62);
     line(tip, sideB, chrono[4], edgeAlpha * 0.65);
     line(sideB, tail, chrono[3], edgeAlpha * 0.52);
     for (let i = 0; i < 18; i++) {
      const u = rnd(i, seed * 7 + 1);
      const v = (rnd(i, seed * 7 + 2) - 0.5) * 2;
      const drift = dissolve * (1.5 + rnd(i, seed * 7 + 3) * 5);
      const pxX = mix(tail[0], tip[0], u) + perp[0] * width * v * (1 - Math.abs(u - 0.35)) + dir[0] * drift;
      const pxY = mix(tail[1], tip[1], u) + perp[1] * width * v * (1 - Math.abs(u - 0.35)) + dir[1] * drift;
      px(pxX, pxY, i % 3 === 0 ? chrono[6] : chrono[4], 1, 1);
     }
    }
   }



   function drawOrb(ox, oy, presence, peak, gather, t) {
    if (presence <= 0.01) return;
    const pulse = 0.88 + 0.12 * Math.sin(t * 26);
    const power = clamp(0.42 + 0.55 * gather + 0.35 * peak) * presence;
    const rBase = (2.2 + 2.0 * gather + 1.8 * peak) * pulse;

    dot(ox, oy, rBase + 10, chrono[1], power * 0.20);
    dot(ox, oy, rBase + 5, chrono[2], power * 0.34);
    dot(ox, oy, rBase + 2, chrono[3], power * 0.58);
    dot(ox, oy, rBase, chrono[4], power * 0.88);
    dot(ox, oy, Math.max(1.5, rBase * 0.62), chrono[5], power * 0.96);
    dot(ox, oy, Math.max(1, rBase * 0.35), chrono[6], power);

    const rays = 14;
    for (let i = 0; i < rays; i++) {
     const a = (i / rays) * tau + rnd(i, 41) * 0.18 + t * 0.40;
     const len = (5 + rnd(i, 42) * 9) * (0.55 + 0.45 * gather + 0.35 * peak);
     line(at(ox, oy, 2, 2, a), at(ox, oy, len, len, a), i % 3 === 0 ? chrono[6] : chrono[4], power * (0.35 + 0.42 * rnd(i, 43)));
    }
    spark(ox, oy, Math.round(3 + 3 * peak + 2 * gather), chrono, power);
   }

   function drawTaperedStreak(y, x0, x1, core0, core1, strength, w) {
    if (strength <= 0.01) return;
    const f0 = mix(x0, core0, 0.25);
    const f1 = mix(x1, core1, 0.25);
    const m0 = mix(x0, core0, 0.58);
    const m1 = mix(x1, core1, 0.58);
    line([x0, y], [x1, y], chrono[2], strength * 0.14, w);
    line([f0, y], [f1, y], chrono[3], strength * 0.30, w + 1);
    line([m0, y], [m1, y], chrono[4], strength * 0.64, w);
    line([core0, y], [core1, y], chrono[6], strength * 0.86, 1);
   }

   function drawTimeStreaks(cx, cy, R, orbX, orbY, peak, presence, t) {
    if (presence <= 0.01) return;
    const wispAlpha = presence * (0.26 + 0.28 * peak);
    drawTaperedStreak(orbY, 64, 246, orbX + 8, 198, wispAlpha * 0.50, 1);
    drawTaperedStreak(floor - 16, 102, 224, 134, 194, wispAlpha * 0.30, 1);

    if (peak <= 0.02) return;

    // Feathered, staggered horizontal time-slice streaks localized around the mage-to-target band
    const bands = [
     { y: 94, x0: 76, x1: 228, c0: 118, c1: 186, str: 0.38, w: 1 },
     { y: 99, x0: 44, x1: 274, c0: 96, c1: 222, str: 0.72, w: 1 },
     { y: 103, x0: 84, x1: 248, c0: 122, c1: 204, str: 0.66, w: 1 },
     { y: 107, x0: 52, x1: 268, c0: 94, c1: 228, str: 0.88, w: 2 },
     { y: 112, x0: 66, x1: 214, c0: 102, c1: 174, str: 0.56, w: 1 },
     { y: 117, x0: 104, x1: 262, c0: 146, c1: 226, str: 0.74, w: 1 },
     { y: 122, x0: 62, x1: 244, c0: 112, c1: 206, str: 0.52, w: 1 },
     { y: 128, x0: 86, x1: 218, c0: 128, c1: 186, str: 0.36, w: 1 }
    ];
    for (let i = 0; i < bands.length; i++) {
     const b = bands[i];
     const shift = Math.sin(t * 12 + i * 2.1) * 3;
     drawTaperedStreak(b.y, b.x0 + shift, b.x1 + shift * 0.6, b.c0 + shift, b.c1 + shift, peak * b.str, b.w);
    }
    // Short localized velocity glints near orb and frozen target
    drawTaperedStreak(orbY - 2, 72, 134, 92, 114, peak * 0.62, 1);
    drawTaperedStreak(floor - 21, 186, 254, 212, 236, peak * 0.56, 1);
   }

   function draw(t) {
    const gather = ease(step(t, 0.0, 0.25));
    const expand = ease(step(t, 0.28, 0.48));
    const peak = expand * fade(t, 0.56, 0.78);
    const dissipate = step(t, 0.58, 0.98);
    const out = fade(t, 0.72, 1.0);
    const presence = ease(t / 0.10) * out;

    const mageX = 72;
    const targetX = 228;
    const orbX = mageX + 23;
    const orbY = floor - 31;

    const cx = 160;
    const cy = mix(96, 74, expand) + 14 * ease(dissipate);
    const R = mix(54, 64, expand) - 10 * ease(dissipate);

    // Subtle cool midnight-blue temporal field atmosphere
    if (presence > 0.01) {
     g.fillStyle = '#0d1930';
     g.globalAlpha = 0.20 * presence + 0.22 * peak;
     g.fillRect(0, 0, 320, 180);
     g.globalAlpha = 1;
    }

    // Floor temporal reflection line & shallow elliptical ground reflection (ring itself stays above floor)
    const dyFloor = floor - cy;
    const clipped = R > dyFloor + 0.5;
    const halfAngle = clipped ? Math.acos(clamp(dyFloor / R)) : 0;
    const upperFrom = Math.PI * 0.5 + halfAngle;
    const upperTo = Math.PI * 2.5 - halfAngle;

    if (presence > 0.01) {
     const floorAlpha = presence * (0.60 + 0.38 * peak);
     line([14, floor], [306, floor], chrono[3], floorAlpha * 0.52, 1);
     line([mageX - 18, floor], [targetX + 20, floor], chrono[4], floorAlpha * 0.74, 1);

     const groundRx = clipped ? Math.sqrt(Math.max(0, R * R - dyFloor * dyFloor)) : R * 0.55;
     const groundFade = presence * (1 - peak * 0.65);
     if (groundFade > 0.03) {
      drawBrokenArc(cx, floor + 1, groundRx, 6.5, 0.14, Math.PI - 0.14, 5, chrono[4], groundFade * 0.78, 2, 5, 0.30);
      drawBrokenArc(cx, floor + 1, groundRx, 6.5, 0.20, Math.PI - 0.20, 5, chrono[6], groundFade * 0.70, 1, 6, 0.44);
     }

     if (clipped) {
      for (const s of [-1, 1]) {
       const pxX = cx + s * groundRx;
       dot(pxX, floor, 3 + 2 * peak, chrono[3], floorAlpha * 0.34);
       line([pxX - 6, floor], [pxX + 6, floor], chrono[6], floorAlpha * 0.88, 1);
       spark(pxX, floor, 1, chrono, floorAlpha * 0.82);
      }
     }
     // Peak 6 o'clock contact flare right on floor=139
     if (peak > 0.10) {
      dot(cx, floor, 6 * peak, chrono[3], peak * 0.45);
      line([cx - 26 * peak, floor], [cx + 26 * peak, floor], chrono[5], peak * 0.90, 1);
      line([cx - 12 * peak, floor], [cx + 12 * peak, floor], chrono[6], peak * 0.96, 2);
      spark(cx, floor, Math.round(2 + 2 * peak), chrono, peak * 0.92);
     }
    }

    // Main clock dial ring (clamped above floor=139; 6 o'clock rests cleanly at floor during Peak)
    if (presence > 0.01) {
     if (peak > 0.08) {
      arc(cx, cy, R, R, upperFrom, upperTo, chrono[2], peak * 0.42, 6);
      arc(cx, cy, R, R, upperFrom, upperTo, chrono[4], peak * 0.90, 2);
      arc(cx, cy, R, R, upperFrom, upperTo, chrono[6], peak * 0.96, 1);
      const innerFrom = R - 4 > dyFloor + 0.5 ? Math.PI * 0.5 + Math.acos(clamp(dyFloor / (R - 4))) : upperFrom;
      const innerTo = R - 4 > dyFloor + 0.5 ? Math.PI * 2.5 - Math.acos(clamp(dyFloor / (R - 4))) : upperTo;
      arc(cx, cy, R - 4, R - 4, innerFrom, innerTo, chrono[4], peak * 0.72, 1);
      arc(cx, cy, R + 3, R + 3, upperFrom, upperTo, chrono[3], peak * 0.32, 1);
     }

     // Broken assembling/dissolving crescent ring arc (Anticipation & Dissipation)
     const segAlpha = presence * (0.66 + 0.30 * (1 - peak)) * (1 - 0.18 * dissipate);
     const gap = mix(0.18, 0.32, dissipate) * (1 - peak * 0.85);
     drawBrokenArc(cx, cy, R, R, upperFrom, upperTo, 9, chrono[3], segAlpha * 0.55, 2, 1, gap);
     drawBrokenArc(cx, cy, R, R, upperFrom, upperTo, 9, chrono[5], segAlpha * 0.92, 1, 1, gap);
     drawBrokenArc(cx, cy, R, R, upperFrom, upperTo, 9, chrono[6], segAlpha * 0.78, 1, 2, gap + 0.16);
     drawBrokenArc(cx, cy, R + 2, R + 2, upperFrom, upperTo, 12, chrono[3], segAlpha * 0.38, 1, 4, gap + 0.28);

     // Radial chrono dial ticks (clipped to y <= floor)
     if (peak > 0.10) {
      const ticks = 60;
      for (let i = 0; i < ticks; i++) {
       const a = -Math.PI / 2 + (i / ticks) * tau;
       const p1 = at(cx, cy, R + 1, R + 1, a);
       if (p1[1] > floor) continue;
       const isMajor = i % 5 === 0;
       const tickAlpha = peak * (isMajor ? 0.90 : 0.65);
       const len = isMajor ? 5 : 2;
       line(at(cx, cy, R - len, R - len, a), p1, isMajor ? chrono[6] : chrono[4], tickAlpha);
      }
     }

     // Inward-pointing triangular clock hour wedges (clipped above floor)
     const hourSpecs = [
      { h: 0, len: 14, w: 3.2, minPeak: 0 },
      { h: 2, len: 11, w: 2.6, minPeak: 0 },
      { h: 10, len: 11, w: 2.6, minPeak: 0 },
      { h: 4, len: 10, w: 2.4, minPeak: 0.2 },
      { h: 6, len: 14, w: 3.2, minPeak: 0.25 },
      { h: 8, len: 10, w: 2.4, minPeak: 0.2 },
      { h: 1, len: 7, w: 1.7, minPeak: 0.3 },
      { h: 3, len: 8, w: 1.9, minPeak: 0.3 },
      { h: 5, len: 7, w: 1.7, minPeak: 0.35 },
      { h: 7, len: 7, w: 1.7, minPeak: 0.35 },
      { h: 9, len: 8, w: 1.9, minPeak: 0.3 },
      { h: 11, len: 7, w: 1.7, minPeak: 0.3 }
     ];
     for (let i = 0; i < hourSpecs.length; i++) {
      const s = hourSpecs[i];
      const vis = s.minPeak === 0
       ? presence * (0.86 + 0.14 * peak) * (1 - 0.16 * dissipate)
       : presence * step(peak, s.minPeak - 0.15, s.minPeak + 0.25);
      if (vis <= 0.04) continue;
      const a = -Math.PI / 2 + (s.h / 12) * tau;
      const outerP = at(cx, cy, R - 1, R - 1, a);
      if (outerP[1] > floor + 1) continue;
      const scale = (0.64 + 0.36 * peak) * (1 - 0.16 * dissipate);
      drawChronoWedge(cx, cy, R - 1, R - 1 - s.len * scale, a, s.w * (0.76 + 0.24 * peak), vis);
     }

     // Jagged fracture notches & splinters on the ring
     const crackAngles = [-0.94, 2.22, -2.50];
     for (let i = 0; i < crackAngles.length; i++) {
      const cp = at(cx, cy, R, R, crackAngles[i]);
      if (cp[1] > floor - 2) continue;
      const cAlpha = presence * (0.55 + 0.45 * peak);
      line([cp[0] - 3, cp[1] - 3], [cp[0] + 3, cp[1] + 3], '#0d1220', cAlpha, 2);
      line([cp[0] - 2, cp[1] + 2], [cp[0] + 4, cp[1] - 4], chrono[5], cAlpha * 0.78);
      px(cp[0] + 4, cp[1] - 5, chrono[6], 1, 1);
     }
    }

    // Orbiting faceted diamond time-crystal shards (kept cleanly above floor)
    const shardSpecs = [
     { a: -0.78, dist: 11, len: 9.5, w: 3.2, rot: -0.75, keepFade: true },
     { a: -2.42, dist: 12, len: 7.0, w: 2.5, rot: -2.40, keepFade: false },
     { a: 2.38, dist: 11, len: 8.5, w: 3.0, rot: 2.35, keepFade: false },
     { a: -0.14, dist: 11, len: 6.0, w: 2.1, rot: -0.12, keepFade: true }
    ];
    const shardVis = step(t, 0.33, 0.48) * out;
    if (shardVis > 0.02) {
     for (let i = 0; i < shardSpecs.length; i++) {
      const sh = shardSpecs[i];
      const vis = sh.keepFade ? shardVis : shardVis * fade(dissipate, 0.05, 0.38);
      if (vis <= 0.02) continue;
      const drift = sh.dist * (0.65 + 0.35 * peak) + 7 * dissipate;
      const pos = at(cx, cy, R + drift, R + drift, sh.a);
      if (pos[1] > floor - 4) continue;
      drawCrystalShard(pos[0], pos[1], sh.len, sh.w, sh.rot, vis, dissipate, i + 1);
     }
    }

    // Twinkling 4-point star sparkles & temporal dust motes (strictly above floor)
    if (presence > 0.01) {
     for (let i = 0; i < 28; i++) {
      const a = rnd(i, 31) * tau + t * (i % 2 ? 0.15 : -0.12);
      const rr = R * (0.18 + 0.78 * Math.sqrt(rnd(i, 32)));
      const p = at(cx, cy, rr, rr * 0.85, a);
      if (p[1] > floor - 3) continue;
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(t * 11 + i * 1.7));
      const sAlpha = presence * twinkle * (i < 16 ? 1 : 0.35 + 0.65 * peak);
      if (i % 4 === 0) spark(p[0], p[1], i % 8 === 0 ? 2 : 1, chrono, sAlpha);
      else dot(p[0], p[1], rnd(i, 33) > 0.84 ? 1 : 0, chrono[i % 3 === 0 ? 6 : 4], sAlpha);
     }
    }

    // Small central temporal glint during Peak
    if (peak > 0.15) {
     spark(cx + 2, cy + 5, 2, chrono, peak * 0.78);
     poly([[cx - 2, cy - 2], [cx + 2, cy - 4], [cx, cy + 1]], chrono[5], peak * 0.55);
    }

    // Horizontal time-slice warp beams
    drawTimeStreaks(cx, cy, R, orbX, orbY, peak, presence, t);

    // Mage hand chrono orb & starburst in front of hand
    drawOrb(orbX, orbY, presence, peak, gather, t);
   }

   SpecialPreview.register('timestop', {
    draw,
    poses: [0.22, 0.50, 0.82],
    ms: 1650
   });
  })();

  /* Procedural 16-bit Canvas 2D renderer for the `ascension` special spell. */
  (() => {
   const {
    tau, clamp, step, ease, fade, mix, rnd, at, px, dot, line, poly, arc, spark, floor, g
   } = SpecialPreview.helpers;

   const gold = ['#2e251c', '#5c482e', '#8d6e42', '#c49c5d', '#e7c37c', '#f8e2a8', '#fff7dc'];

   function segLine(x0, y0, x1, y1, c, alpha, width = 1) {
    if (alpha <= 0.01) return;
    line([x0, y0], [x1, y1], c, alpha, width);
   }

   function drawCrown(cx, baseY, scale, alpha, t) {
    if (alpha <= 0.01 || scale <= 0.05) return;
    const s = scale;
    const P = pts => pts.map(([dx, dy]) => [cx + dx * s, baseY + dy * s]);
    const L = (x0, y0, x1, y1, c, a = 1, w = 1) =>
     segLine(cx + x0 * s, baseY + y0 * s, cx + x1 * s, baseY + y1 * s, c, alpha * a, w);

    // Soft layered radial haze (no sharp circular disc edge)
    for (let i = 0; i < 4; i++) {
     dot(cx, baseY - 12 * s, (30 - i * 5) * s, gold[2 + (i > 1 ? 1 : 0)], alpha * (0.045 + i * 0.018));
    }

    // Outer curved horns (left & right symmetric, deeply scalloped arches)
    for (const dir of [-1, 1]) {
     const shade = dir < 0 ? gold[4] : gold[3];
     const inner = dir < 0 ? gold[5] : gold[4];
     const dark = dir < 0 ? gold[2] : gold[1];
     poly(P([
      [dir * 18, -3], [dir * 26, -4], [dir * 30, -17], [dir * 27, -14],
      [dir * 24, -9], [dir * 21, -8], [dir * 18, -6]
     ]), shade, alpha);
     poly(P([
      [dir * 19, -3.5], [dir * 25, -4.5], [dir * 28.5, -14], [dir * 24, -8.5], [dir * 18.5, -5.5]
     ]), inner, alpha * 0.85);
     // Recessed horn shadow notch
     poly(P([
      [dir * 23, -7], [dir * 26, -8], [dir * 25, -4.5], [dir * 22, -4.5]
     ]), dark, alpha * 0.72);
     // Crisp horn rim & sharp tip
     L(dir * 26, -4, dir * 30, -17, gold[6], 0.94);
     L(dir * 30, -17, dir * 24, -9, gold[5], 0.86);
     px(cx + dir * 30 * s, baseY - 17 * s, gold[6], 1, 1);
    }

    // Inner flanking spires with deep U-scalloped valleys
    for (const dir of [-1, 1]) {
     const main = dir < 0 ? gold[5] : gold[4];
     const shadow = dir < 0 ? gold[3] : gold[2];
     poly(P([
      [dir * 8, -2.5], [dir * 20, -3.5], [dir * 19, -7], [dir * 15, -19],
      [dir * 11.5, -10], [dir * 8.5, -6], [dir * 6, -4]
     ]), main, alpha);
     poly(P([
      [dir * 15, -19], [dir * 16.5, -10], [dir * 19, -4], [dir * 14, -4]
     ]), shadow, alpha * 0.78);
     // Dark jewel cutout in each inner spire
     poly(P([
      [dir * 14.5, -10.5], [dir * 16, -8], [dir * 14.5, -5.5], [dir * 13, -8]
     ]), gold[1], alpha * 0.9);
     px(cx + dir * 14.5 * s, baseY - 8 * s, gold[5], 1, 1);
     // Rim edge & scalloped valley cusp highlights
     L(dir * 15, -19, dir * 11.5, -10, gold[6], 0.95);
     L(dir * 15, -19, dir * 19, -7, gold[5], 0.82);
     if (s > 0.65) {
      px(cx + dir * 22 * s, baseY - 9 * s, gold[6], 1, 1);
      px(cx + dir * 9.5 * s, baseY - 8 * s, gold[6], 1, 1);
     }
    }

    // Central grand diamond spire
    poly(P([
     [-8.5, -2.5], [-6.5, -12.5], [0, -23], [6.5, -12.5], [8.5, -2.5]
    ]), gold[4], alpha);
    poly(P([
     [-6.5, -3.5], [-5, -12], [0, -22], [2, -12], [0, -3.5]
    ]), gold[5], alpha * 0.92);
    // Central diamond jewel cutout + glowing inner core
    poly(P([
     [0, -17.5], [4.2, -11.5], [0, -5.5], [-4.2, -11.5]
    ]), gold[1], alpha * 0.92);
    poly(P([
     [0, -15], [2.4, -11.5], [0, -8], [-2.4, -11.5]
    ]), gold[4], alpha * 0.92);
    poly(P([
     [0, -13.5], [1.2, -11.5], [0, -9.5], [-1.2, -11.5]
    ]), gold[6], alpha);
    // Crisp outer diamond rim on center spire
    L(0, -23, -6.5, -12.5, gold[6], 0.98);
    L(0, -23, 6.5, -12.5, gold[5], 0.9);
    L(-6.5, -12.5, -8.5, -2.5, gold[6], 0.88);

    // Floating top diamond finial above center spire
    poly(P([
     [0, -33], [3.6, -28], [0, -23.5], [-3.6, -28]
    ]), gold[6], alpha);
    poly(P([
     [0, -30.5], [1.8, -28], [0, -25.5], [-1.8, -28]
    ]), gold[4], alpha * 0.92);
    px(cx, baseY - 28 * s, gold[6], 1, 1);

    // Flanking tiny stars near crown top
    if (s > 0.72) {
     const tw = 0.58 + 0.42 * Math.sin(t * 15);
     spark(cx - 7 * s, baseY - 30 * s, 1, gold, alpha * 0.75 * tw);
     spark(cx + 7 * s, baseY - 29 * s, 1, gold, alpha * 0.75 * (1 - tw * 0.35));
    }

    // Sweeping crown base band
    poly(P([
     [-26, -4], [-14, -2], [0, -1], [14, -2], [26, -4],
     [24, 0], [12, 2], [0, 3], [-12, 2], [-24, 0]
    ]), gold[3], alpha);
    poly(P([
     [-25, -3], [-12, -1.5], [0, -1], [12, -1.5], [25, -3],
     [22, -0.5], [10, 1], [0, 1.5], [-10, 1], [-22, -0.5]
    ]), gold[5], alpha * 0.9);
    // Crisp top & bottom band rims
    L(-25, -3.5, -10, -1.5, gold[6], 0.95);
    L(-10, -1.5, 10, -1.5, gold[6], 0.95);
    L(10, -1.5, 25, -3.5, gold[5], 0.88);
    L(-23, 0.5, 0, 2.5, gold[2], 0.85);
    L(0, 2.5, 23, 0.5, gold[1], 0.85);
    // Band jewel studs
    for (const bx of [-16, -8, 0, 8, 16]) {
     px(cx + bx * s, baseY - (Math.abs(bx) > 10 ? 1.5 : 0.5) * s, gold[6], 1, 1);
    }
   }

   function drawCollarRing(cx, cy, rx, ry, alpha, pass) {
    if (alpha <= 0.01) return;
    const from = pass === 'back' ? Math.PI : 0;
    const to = pass === 'back' ? tau : Math.PI;
    const mul = pass === 'back' ? 0.65 : 1;
    arc(cx, cy, rx + 1.5, ry + 0.8, from, to, gold[3], alpha * 0.36 * mul, 3);
    arc(cx, cy, rx, ry, from, to, gold[4], alpha * 0.92 * mul, 2);
    arc(cx, cy - 0.5, rx * 0.96, ry * 0.88, from, to, gold[6], alpha * 0.9 * mul, 1);
   }

   function drawSegmentedRing(cx, cy, rx, ry, alpha, rot, pass, dim = 0) {
    if (alpha <= 0.01) return;
    const segments = 14;
    const startAngle = pass === 'back' ? Math.PI : 0;
    const endAngle = pass === 'back' ? tau : Math.PI;
    const cMid = dim > 0.5 ? gold[1] : '#efa945';
    const cBright = dim > 0.5 ? gold[2] : '#f7d16e';
    const cCore = dim > 0.5 ? gold[2] : gold[6];

    for (let i = 0; i < segments; i++) {
     const a0 = mix(startAngle, endAngle, i / segments) + rot * 0.14;
     const a1 = a0 + (Math.PI / segments) * (i % 3 === 0 ? 0.52 : 0.72);
     const midA = (a0 + a1) * 0.5;
     const centerProximity = Math.max(0, 1 - Math.abs(Math.cos(midA)) * 0.85);
     const baseAlpha = pass === 'back' ? 0.62 : 0.96;
     const segAlpha = alpha * baseAlpha * (dim > 0.5 ? 0.45 + 0.55 * centerProximity : 0.78 + 0.22 * centerProximity);
     if (segAlpha <= 0.01) continue;
     const w = pass === 'front' && dim < 0.5 ? 2 : 1;
     arc(cx, cy, rx, ry, a0, a1, centerProximity > 0.3 ? cBright : cMid, segAlpha, w);
     if (dim < 0.5 && (pass === 'front' || centerProximity > 0.5)) {
      arc(cx, cy, rx, ry, a0 + 0.02, a1 - 0.02, centerProximity > 0.55 ? cCore : cBright, segAlpha * 0.9, 1);
     }
    }
   }

   function drawFloorSeal(cx, cy, rx, ry, alpha, dim, peakGlow) {
    if (alpha <= 0.01) return;
    const cOuter = dim > 0.5 ? gold[1] : gold[4];
    const cInner = dim > 0.5 ? gold[2] : gold[5];
    const cCore = dim > 0.5 ? gold[2] : gold[6];
    const cShadow = dim > 0.5 ? gold[0] : gold[2];

    // Soft horizontal floor glow (wide layered ellipses, no tall circle)
    if (dim < 0.5) {
     for (let k = 0; k < 3; k++) {
      arc(cx, cy, rx * (0.85 - k * 0.22), ry * (0.85 - k * 0.22), 0, tau, gold[3 + k], alpha * (0.09 + 0.12 * peakGlow), 3);
     }
    }

    // Outer segmented rune ring (2px crisp border at front/sides)
    for (let i = 0; i < 24; i++) {
     const a0 = (i / 24) * tau;
     const a1 = a0 + (tau / 24) * 0.74;
     const front = Math.sin(a0 + 0.15) > -0.2;
     const w = front && dim < 0.5 ? 2 : 1;
     arc(cx, cy, rx, ry, a0, a1, front ? cInner : cOuter, alpha * (front ? 0.95 : 0.72), w);
    }

    // Middle rune track with radial notches
    arc(cx, cy, rx * 0.74, ry * 0.74, 0, tau, cShadow, alpha * 0.8, 1);
    for (let i = 0; i < 16; i++) {
     const a = (i / 16) * tau;
     const p0 = at(cx, cy, rx * 0.70, ry * 0.70, a);
     const p1 = at(cx, cy, rx * 0.88, ry * 0.88, a);
     line(p0, p1, i % 2 === 0 ? cInner : cOuter, alpha * 0.85, 1);
    }

    // Inner luminous circle & pillar footprint glow
    arc(cx, cy, rx * 0.48, ry * 0.48, 0, tau, cInner, alpha * 0.92, dim < 0.5 ? 2 : 1);
    if (peakGlow > 0.05 && dim < 0.5) {
     arc(cx, cy, rx * 0.28, ry * 0.28, 0, tau, cCore, alpha * 0.88 * peakGlow, 1);
     for (let dy = -2; dy <= 2; dy++) {
      const halfW = Math.round(15 * (1 - Math.abs(dy) * 0.24) * (0.6 + 0.4 * peakGlow));
      px(cx - halfW, cy + dy, dy === 0 ? gold[6] : gold[5], halfW * 2 + 1, 1);
     }
    }

    // Cardinal side & top diamond runes
    for (const sx of [-rx, rx]) {
     poly([[cx + sx, cy - 2], [cx + sx + 3, cy], [cx + sx, cy + 2], [cx + sx - 3, cy]], cInner, alpha * 0.86);
    }
    poly([[cx, cy - ry - 2], [cx + 3, cy - ry], [cx, cy - ry + 2], [cx - 3, cy - ry]], cOuter, alpha * 0.72);

    // Prominent bottom diamond crest extending below floor
    const tipY = cy + ry + 6.5;
    poly([
     [cx, cy + ry - 2.5], [cx + 5.5, cy + ry + 1.5], [cx, tipY], [cx - 5.5, cy + ry + 1.5]
    ], cOuter, alpha * 0.95);
    poly([
     [cx, cy + ry - 1], [cx + 3, cy + ry + 1.5], [cx, tipY - 2], [cx - 3, cy + ry + 1.5]
    ], cCore, alpha * 0.95);
    px(cx, cy + ry + 1, cCore, 1, 2);
   }

   function drawPillar(cx, topY, botY, widthScale, alpha, t, extendIntoCrown = true) {
    if (alpha <= 0.01 || widthScale <= 0.04) return;
    const h = Math.max(1, botY - topY);
    const wOuter = Math.max(4, Math.round(42 * widthScale));
    const wMid = Math.max(3, Math.round(28 * widthScale));
    const wInner = Math.max(2, Math.round(14 * widthScale));
    const wCore = Math.max(1, Math.round(6 * widthScale));

    // Soft outer golden wash
    g.globalAlpha = alpha * 0.16;
    px(cx - Math.floor(wOuter / 2), topY, gold[2], wOuter, h);

    // Mid column body
    g.globalAlpha = alpha * 0.34;
    px(cx - Math.floor(wMid / 2), topY, gold[3], wMid, h);

    // Crisp vertical fluted light rays along the pillar
    const rayCount = 10;
    for (let i = 0; i < rayCount; i++) {
     const u = (i / (rayCount - 1)) * 2 - 1;
     const rx = cx + Math.round(u * (wMid * 0.52));
     const shimmer = 0.55 + 0.45 * Math.sin(t * 16 + i * 2.1);
     const rayTop = topY + Math.round(rnd(i, 4) * 5);
     const rayBot = botY - Math.round(rnd(i, 7) * 4);
     g.globalAlpha = alpha * 0.34 * shimmer;
     px(rx, rayTop, i % 2 === 0 ? gold[5] : gold[4], 1, Math.max(1, rayBot - rayTop));
    }

    // Bright inner shaft
    g.globalAlpha = alpha * 0.70;
    px(cx - Math.floor(wInner / 2), topY, gold[5], wInner, h);

    // Blazing central core extending up behind crown collar into crown throat
    const throatRise = extendIntoCrown ? 15 : 0;
    g.globalAlpha = alpha * 0.96;
    px(cx - Math.floor(wCore / 2), topY - throatRise, gold[6], wCore, h + throatRise);

    if (extendIntoCrown) {
     g.globalAlpha = alpha * 0.48;
     px(cx - Math.floor(wInner * 0.45), topY - 14, gold[5], Math.max(2, Math.floor(wInner * 0.9)), 14);
    }

    g.globalAlpha = 1;
   }



   function draw(t) {
    const cx = 160;

    const intro = ease(step(t, 0.00, 0.14));
    const ascend = ease(step(t, 0.22, 0.44));
    const descend = ease(step(t, 0.58, 0.74));
    const diss = step(t, 0.58, 0.82);
    const outFade = fade(t, 0.90, 1.00);

    const lift = Math.round(23 * ascend * (1 - descend));
    const peakPresence = clamp(ascend * (1 - diss));
    const glow = clamp(0.35 * intro + 0.65 * peakPresence) * (1 - 0.55 * diss);

    const crownScale = mix(0.45, 0.96, ascend);
    const crownBaseY = mix(87, 43, ascend) - 7 * ease(step(t, 0.58, 0.72));
    const crownAlpha = intro * fade(t, 0.56, 0.71);

    const pillarBuild = ease(step(t, 0.24, 0.44));
    const pillarOut = fade(t, 0.56, 0.72);
    const peakPillarAlpha = pillarBuild * pillarOut;
    const nascentAlpha = intro * (1 - ascend);

    const sealAlpha = mix(0.92 * intro, 0.42, ease(diss)) * outFade;
    const sealDim = ease(step(t, 0.58, 0.76));

    // 1. Nascent soft light-ray curtain under small hovering crown in Anticipation
    if (nascentAlpha > 0.01) {
     const nCollarY = crownBaseY + 2 * crownScale;
     arc(cx, nCollarY, 22 * crownScale, 3.2 * crownScale, Math.PI, tau, gold[2], nascentAlpha * 0.35, 1);
     g.globalAlpha = nascentAlpha * 0.11;
     px(cx - 8, nCollarY, gold[2], 17, 20);
     g.globalAlpha = nascentAlpha * 0.16;
     px(cx - 4, nCollarY, gold[3], 9, 18);
     g.globalAlpha = 1;
     for (let i = -3; i <= 3; i++) {
      const rx = cx + i * 2;
      const h = 14 + (3 - Math.abs(i)) * 3;
      const ra = nascentAlpha * (0.10 + (3 - Math.abs(i)) * 0.035);
      segLine(rx, nCollarY, rx, nCollarY + h, gold[3], ra, 1);
     }
    }

    // 2. Crown collar back half + mid-air segmented rings back half
    const collarY = crownBaseY + 4 * crownScale;
    const collarRx = 28 * crownScale;
    const collarRy = 5 * crownScale;
    if (peakPillarAlpha > 0.01) {
     drawCollarRing(cx, collarY, collarRx, collarRy, peakPillarAlpha, 'back');
    }

    const ringAlphaPeak = ease(step(t, 0.28, 0.46)) * fade(t, 0.58, 0.72);
    const ringGhostAlpha = ease(step(t, 0.62, 0.76)) * fade(t, 0.88, 1.00) * 0.24;
    const ringAlpha = Math.max(ringAlphaPeak, ringGhostAlpha);
    const ringDim = ringAlphaPeak > 0.15 ? 0 : 1;
    const upperRingY = mix(106, 85, ascend) + 10 * ease(diss);
    const lowerRingY = mix(127, 118, ascend);

    if (ringAlpha > 0.01) {
     drawSegmentedRing(cx, upperRingY, 31, 5.2, ringAlpha, t * 2.2, 'back', ringDim);
     drawSegmentedRing(cx, lowerRingY, 37, 6.2, ringAlpha, -t * 1.8, 'back', ringDim);
    }

    // 3. Floor Seal
    drawFloorSeal(cx, floor + 1, 49, 8.6, sealAlpha, sealDim, peakPresence);

    // 4. Anticipation / Peak rising light wisps around floor seal
    const wispAlpha = intro * fade(t, 0.55, 0.72);
    if (wispAlpha > 0.01) {
     for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const dist = 6 + rnd(i, 2) * 38;
      const wx = cx + Math.round(side * dist);
      const maxH = 7 + Math.round(rnd(i, 5) * 16 * (0.65 + 0.45 * peakPresence));
      const rise = (t * 2.4 + rnd(i, 8)) % 1;
      const wyBot = floor - Math.round(rise * 5);
      const wyTop = wyBot - Math.round(maxH * (1 - rise * 0.35));
      const wa = wispAlpha * Math.sin(rise * Math.PI) * (0.38 + 0.45 * peakPresence);
      if (wa > 0.02) {
       segLine(wx, wyBot, wx, wyTop, i % 3 === 0 ? gold[5] : gold[4], wa, 1);
       if (i % 4 === 0) px(wx, wyTop, gold[6], 1, 1);
      }
     }
    }

    // 5. Main Divine Light Pillar
    if (peakPillarAlpha > 0.01) {
     const wScale = mix(0.32, 1.0, pillarBuild) * mix(1.0, 0.18, step(t, 0.58, 0.72));
     drawPillar(cx, collarY, floor, wScale, peakPillarAlpha, t, true);
    }

    // 6. Mage


    // 7. Front halves of mid-air rings, collar ring, and Crown
    if (ringAlpha > 0.01) {
     drawSegmentedRing(cx, upperRingY, 31, 5.2, ringAlpha, t * 2.2, 'front', ringDim);
     drawSegmentedRing(cx, lowerRingY, 37, 6.2, ringAlpha, -t * 1.8, 'front', ringDim);
    }
    if (nascentAlpha > 0.01) {
     const nCollarY = crownBaseY + 2 * crownScale;
     arc(cx, nCollarY, 22 * crownScale, 3.2 * crownScale, 0, Math.PI, gold[3], nascentAlpha * 0.42, 1);
    }
    if (peakPillarAlpha > 0.01) {
     drawCollarRing(cx, collarY, collarRx, collarRy, peakPillarAlpha, 'front');
    }
    drawCrown(cx, crownBaseY, crownScale, crownAlpha, t);
    if (peakPillarAlpha > 0.01) {
     // Seamless vertical light glow rising from collar beam onto crown throat
     g.globalAlpha = peakPillarAlpha * 0.42;
     px(cx - 3, crownBaseY - 7, gold[6], 6, 9);
     g.globalAlpha = 1;
    }

    // 8. Anticipation & Peak flanking sparkles / stars
    const sparkPreAlpha = intro * fade(t, 0.56, 0.72);
    if (sparkPreAlpha > 0.01) {
     for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const bandX = cx + side * (16 + Math.round(rnd(i, 11) * 28));
      const cycle = (t * 1.6 + rnd(i, 13)) % 1;
      const minY = mix(84, 34, ascend);
      const sy = Math.round(mix(floor - 6, minY, cycle));
      const sa = sparkPreAlpha * Math.sin(cycle * Math.PI) * (0.42 + 0.55 * peakPresence);
      if (sa > 0.03) {
       if (i % 3 === 0) spark(bandX, sy, 1, gold, sa);
       else px(bandX, sy, gold[5], 1, 1);
      }
     }
    }

    // 9. Dissipation rising golden 4-point stars with soft amber vertical trails
    const dissStarAlpha = ease(step(t, 0.62, 0.75)) * fade(t, 0.90, 1.00);
    if (dissStarAlpha > 0.01) {
     const starSpecs = [
      [-25, 108, 10, 1], [27, 94, 13, 1], [-18, 72, 9, 0], [21, 56, 14, 1],
      [-4, 82, 11, 0], [9, 36, 15, 1], [-12, 46, 10, 1], [15, 76, 9, 0],
      [-29, 86, 8, 0], [32, 112, 9, 1], [2, 62, 12, 0], [-7, 28, 11, 1]
     ];
     const driftU = step(t, 0.62, 1.00);
     for (let i = 0; i < starSpecs.length; i++) {
      const [ox, baseSy, tailLen, big] = starSpecs[i];
      const sy = Math.round(baseSy - driftU * (12 + (i % 4) * 5));
      const sx = cx + ox;
      const twinkle = 0.65 + 0.35 * Math.sin(t * 14 + i * 1.7);
      const a = dissStarAlpha * twinkle;
      if (a <= 0.02 || sy < 8) continue;
      for (let k = 1; k <= tailLen; k++) {
       const falloff = (1 - k / (tailLen + 1)) ** 1.5;
       g.globalAlpha = a * 0.40 * falloff;
       px(sx, sy + k, k < 3 ? gold[3] : gold[1], 1, 1);
      }
      g.globalAlpha = 1;
      if (big) {
       g.globalAlpha = a;
       px(sx - 1, sy, gold[4], 3, 1);
       px(sx, sy - 1, gold[4], 1, 3);
       px(sx, sy, gold[5], 1, 1);
       g.globalAlpha = 1;
      } else {
       g.globalAlpha = a * 0.85;
       px(sx, sy, gold[5], 1, 1);
       g.globalAlpha = 1;
      }
     }
    }
   }

   SpecialPreview.register('ascension', {
    draw,
    poses: [0.16, 0.50, 0.84],
    ms: 1750
   });
  })();

  /* Procedural 16-bit Canvas 2D renderer for the `meteor` special spell. */
  (() => {
   const {
    tau, clamp, step, ease, fade, mix, mixPoint, rnd, at,
    px, dot, line, path, poly, arc, spark, floor, g
   } = SpecialPreview.helpers;

   const ember = ['#381c1a', '#6e291d', '#a3421d', '#e46220', '#ff8c27', '#ffc358', '#fff1b6'];
   const magePal = ['#341425', '#59112e', '#930e37', '#c81143', '#ff8c27', '#ffc358', '#fff1b6'];
   const smokePal = ['#2a1d24', '#38252c', '#4b2e33', '#613636'];

   const TX = 196;
   const MAGE_X = 36;
   const IMPACT_T = 0.58;

   // Deterministic flying boulder specs matching Panel 2 composition.
   const BOULDERS = [
    { a: -2.48, dist: 102, rx: 13, ry: 11, rot0: 0.35, spin: -1.3, seed: 11, g: 16 },
    { a: -2.68, dist: 124, rx: 4.5, ry: 3.5, rot0: 1.1, spin: -2.1, seed: 23, g: 18 },
    { a: -2.06, dist: 96, rx: 3.5, ry: 3, rot0: 0.8, spin: -1.7, seed: 37, g: 14 },
    { a: -0.94, dist: 98, rx: 13, ry: 16, rot0: -0.45, spin: 1.2, seed: 53, g: 16 },
    { a: -0.42, dist: 96, rx: 8.5, ry: 6.5, rot0: 0.3, spin: 1.6, seed: 67, g: 18 },
    { a: -0.68, dist: 100, rx: 4.5, ry: 3.5, rot0: 1.7, spin: 2.0, seed: 79, g: 15 },
    { a: -0.58, dist: 120, rx: 3, ry: 2.5, rot0: 2.2, spin: 2.4, seed: 91, g: 16 },
    { a: -1.34, dist: 96, rx: 3.5, ry: 3, rot0: -1.2, spin: 1.4, seed: 103, g: 13 },
    { a: -1.78, dist: 106, rx: 3, ry: 2.5, rot0: 0.2, spin: -1.4, seed: 119, g: 14 },
    { a: -2.86, dist: 78, rx: 5, ry: 4, rot0: 0.6, spin: -1.8, seed: 131, g: 15 }
   ];

   // Compact volcanic crater rim rubble mound parted around the bright blast core.
   const RUBBLE = Array.from({ length: 12 }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const rank = Math.floor(i / 2); // 0..5
    const tRank = rank / 5;
    return {
     ox: side * (9 + rank * 3.4 + rnd(i, 1) * 2.5),
     oy: -(1.2 + (1 - tRank * 0.7) * 4.5 + rnd(i, 2) * 1.8),
     rx: 2.8 + (1 - tRank * 0.45) * 2.6,
     ry: 2.0 + (1 - tRank * 0.45) * 1.8,
     seed: 200 + i * 7
    };
   });





   function drawSummonRing(cx, cy, rx, ry, t, alpha, shockFade = 1) {
    if (alpha <= 0 || rx < 2) return;
    for (let k = 0; k < 2; k++) {
     arc(cx, cy, rx * (0.96 - k * 0.14), ry * (1.06 - k * 0.16), 0, tau, ember[2 - k], alpha * 0.28 * shockFade, 4);
    }
    const irx = rx * 0.80, iry = ry * 0.76;
    arc(cx, cy, irx, iry, 0, tau, ember[3], alpha * 0.78 * shockFade, 1);
    for (let i = 0; i < 16; i++) {
     const a = i * tau / 16 + t * 0.7;
     const p1 = at(cx, cy, irx * 0.94, iry * 0.94, a);
     const p2 = at(cx, cy, irx * 1.04, iry * 1.04, a);
     line(p1, p2, i % 4 === 0 ? ember[5] : ember[4], alpha * 0.75 * shockFade);
    }
    arc(cx, cy, rx, ry, 0, tau, ember[3], alpha * 0.74, 3);
    arc(cx, cy, rx, ry, 0, tau, ember[4], alpha * 0.95, 2);
    arc(cx, cy, rx, ry, 0.05, Math.PI - 0.05, ember[5], alpha * 0.96, 1);
    arc(cx, cy, rx * 0.99, ry * 0.98, 0.35, Math.PI - 0.35, ember[6], alpha * 0.90, 1);

    const cardinals = [
     [cx - rx, cy, 2],
     [cx + rx, cy, 2],
     [cx, cy + ry, 3],
     [cx, cy - ry, 1]
    ];
    for (const [sx, sy, sz] of cardinals) {
     poly([[sx - sz - 1, sy], [sx, sy - sz], [sx + sz + 1, sy], [sx, sy + sz]], ember[5], alpha * shockFade * 0.85);
     spark(sx, sy, sz, ember, alpha * (sz === 3 ? 1 : 0.88) * shockFade);
    }
   }

   function drawHeatColumns(cx, cy, rx, ry, t, alpha) {
    if (alpha <= 0) return;
    for (let i = 0; i < 20; i++) {
     const a = (i / 20) * tau + (rnd(i, 1) - 0.5) * 0.16;
     const p = at(cx, cy, rx * (0.68 + rnd(i, 2) * 0.34), ry * (0.72 + rnd(i, 3) * 0.28), a);
     const h = 16 + rnd(i, 4) * 38;
     const pulse = 0.55 + 0.45 * Math.sin(t * 11 + i * 1.7);
     const w = i % 4 === 0 ? 2 : 1;
     line(p, [p[0], p[1] - h * 0.45], ember[3], alpha * 0.38 * pulse, w);
     line([p[0], p[1] - h * 0.45], [p[0], p[1] - h], ember[2], alpha * 0.20 * pulse, 1);
     if (i % 2 === 0) {
      const rise = (t * (1.1 + rnd(i, 5) * 0.9) + rnd(i, 6)) % 1;
      const sy = p[1] - rise * (h + 14);
      px(p[0], sy, rise < 0.38 ? ember[5] : ember[4], 1, 1);
     }
    }
   }

   // Shared procedural faceted magma-cracked rock renderer (giant meteor & debris boulders).
   function drawMagmaRock(cx, cy, rx, ry, angle, seed, heat, alpha, isMeteor = false) {
    if (alpha <= 0) return;
    const n = isMeteor ? 16 : 8;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const toWorld = (lx, ly) => [cx + lx * ca - ly * sa, cy + lx * sa + ly * ca];
    const pts = [];
    for (let i = 0; i < n; i++) {
     const a = (i / n) * tau;
     const cosA = Math.cos(a);
     const sinA = Math.sin(a);
     let rScale = 0.82 + rnd(seed, i + 1) * 0.28;
     if (isMeteor) {
      // Full sculpted ovoid-boulder silhouette with rounded blunt nose (+x) and faceted crags (no flat clipped top).
      rScale = cosA > 0.25 ? 0.92 + rnd(seed, i + 1) * 0.14 : 0.88 + rnd(seed, i + 1) * 0.24;
     }
     const lx = cosA * rx * rScale;
     const ly = sinA * ry * rScale * (isMeteor && cosA > 0.15 ? 1 - 0.18 * cosA : 1);
     pts.push(toWorld(lx, ly));
    }

    if (isMeteor) {
     const nose = toWorld(rx * 0.72, 0);
     dot(nose[0], nose[1], ry * 0.92, ember[3], alpha * 0.26 * heat);
    }

    poly(pts, isMeteor ? '#3d1614' : '#211419', alpha);

    g.save();
    path(pts);
    g.clip();
    g.globalAlpha = alpha;

    if (isMeteor) {
     const noseHot = toWorld(rx * 0.65, 0);
     dot(noseHot[0], noseHot[1], ry * 1.15, ember[3], alpha * 0.85 * heat);
     dot(noseHot[0], noseHot[1], ry * 0.72, ember[4], alpha * 0.90 * heat);
    }

    // Tectonic dark basalt slabs separated by narrow glowing magma seams.
    const cols = isMeteor ? 5 : 2;
    const rows = isMeteor ? 3 : 2;
    for (let r = 0; r < rows; r++) {
     for (let c = 0; c < cols; c++) {
      const u = (c + 0.5) / cols * 2 - 1;
      const v = (r + 0.5) / rows * 2 - 1;
      const px0 = u * rx * 0.78 + (rnd(seed, 30 + r * 7 + c) - 0.5) * rx * 0.15;
      const py0 = v * ry * 0.72 + (rnd(seed, 60 + r * 7 + c) - 0.5) * ry * 0.15;
      const prx = (rx / cols) * (isMeteor ? 0.88 : 0.92);
      const pry = (ry / rows) * (isMeteor ? 0.85 : 0.88);
      const slab = [];
      for (let k = 0; k < 6; k++) {
       const ka = (k / 6) * tau + (rnd(seed, 90 + r * 11 + c * 6 + k) - 0.5) * 0.35;
       const jr = 0.82 + rnd(seed, 140 + r * 11 + c * 6 + k) * 0.24;
       slab.push(toWorld(px0 + Math.cos(ka) * prx * jr, py0 + Math.sin(ka) * pry * jr));
      }
      const frontness = clamp((px0 / rx + 1) * 0.5);
      const darkTone = (r + c) % 3 === 0 ? '#2b191d' : (r + c) % 3 === 1 ? '#3b2226' : '#4a2b2e';
      poly(slab, darkTone, alpha * 0.96);
      line(slab[3], slab[4], '#683f41', alpha * 0.68);
      if (frontness > 0.35 || !isMeteor) {
       const rimCol = frontness > 0.72 && isMeteor ? ember[5] : ember[3];
       line(slab[0], slab[1], rimCol, alpha * (isMeteor ? 0.78 * frontness : 0.45 * heat));
      }
     }
    }

    // Branching glowing magma cracks along plate joints.
    const crackCount = isMeteor ? 9 : 3;
    for (let i = 0; i < crackCount; i++) {
     const sx0 = isMeteor ? mix(rx * 0.84, -rx * 0.55, i / crackCount) : mix(rx * 0.60, -rx * 0.30, i / crackCount);
     const sy0 = (rnd(seed, 220 + i) - 0.5) * ry * 0.95;
     let cur = [sx0, sy0];
     const frontness = clamp((sx0 / rx + 1) * 0.5);
     const hot = clamp(heat * (0.35 + 0.65 * frontness));
     for (let s = 0; s < (isMeteor ? 3 : 2); s++) {
      const nxt = [
       cur[0] - (isMeteor ? rx * 0.22 : rx * 0.34),
       cur[1] + (rnd(seed, 260 + i * 5 + s) - 0.5) * ry * 0.55
      ];
      const wA = toWorld(cur[0], cur[1]);
      const wB = toWorld(nxt[0], nxt[1]);
      line(wA, wB, hot > 0.72 ? ember[5] : hot > 0.45 ? ember[4] : ember[2], alpha * (isMeteor ? 0.88 : 0.72 * heat));
      cur = nxt;
     }
    }

    if (isMeteor) {
     for (let k = -4; k <= 3; k++) {
      const a1 = k * 0.20, a2 = (k + 1) * 0.20;
      const p1 = toWorld(Math.cos(a1) * rx * 0.90, Math.sin(a1) * ry * 0.78);
      const p2 = toWorld(Math.cos(a2) * rx * 0.90, Math.sin(a2) * ry * 0.78);
      line(p1, p2, ember[4], alpha * 0.96, 3);
      line(p1, p2, ember[5], alpha * 0.96, 2);
      line(p1, p2, ember[6], alpha * 0.90, 1);
     }
    } else if (heat > 0.25) {
     const r0 = toWorld(rx * 0.64, -ry * 0.62);
     const r1 = toWorld(rx * 0.82, -ry * 0.22);
     const r2 = toWorld(rx * 0.84, ry * 0.22);
     const r3 = toWorld(rx * 0.64, ry * 0.62);
     line(r0, r1, ember[3], alpha * heat * 0.9, 2);
     line(r1, r2, ember[5], alpha * heat * 0.95, 2);
     line(r2, r3, ember[4], alpha * heat * 0.9, 1);
    }
    g.restore();

    for (let i = 0; i < pts.length; i++) {
     const p1 = pts[i], p2 = pts[(i + 1) % pts.length];
     if (p1[1] < cy && p2[1] < cy) {
      line(p1, p2, isMeteor && i < 2 ? ember[4] : '#5c3738', alpha * 0.75);
     }
    }
   }

   function drawMeteorWake(cx, cy, rx, ry, angle, t, alpha) {
    if (alpha <= 0) return;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const toWorld = (lx, ly) => [cx + lx * ca - ly * sa, cy + lx * sa + ly * ca];

    // Organic undulating flame-wake ribbons tapering cleanly from the meteor's flanks (no rigid pipe).
    for (let j = 0; j < 13; j++) {
     const side = ((j / 12) - 0.5) * 2.05;
     const centerBias = 1 - Math.abs(side) * 0.45;
     const reach = rx * (1.9 + centerBias * 2.5 + rnd(j, 41) * 1.15);
     const halfW = (2.8 + rnd(j, 42) * 3.8) * centerBias;
     const sway = Math.sin(t * 20 + j * 1.7) * 3.2;

     // Multi-segment curving flame tongue polygon (wide around rock shoulder, tapered & flickering at tail).
     const p0a = toWorld(rx * 0.24, side * ry * 0.88 - halfW);
     const p0b = toWorld(rx * 0.24, side * ry * 0.88 + halfW);
     const p1a = toWorld(-reach * 0.36, side * ry * 0.74 - halfW * 0.65 + sway * 0.4);
     const p1b = toWorld(-reach * 0.36, side * ry * 0.74 + halfW * 0.65 + sway * 0.4);
     const p2a = toWorld(-reach * 0.72, side * ry * 0.42 - halfW * 0.25 - sway * 0.5);
     const p2b = toWorld(-reach * 0.72, side * ry * 0.42 + halfW * 0.25 - sway * 0.5);
     const tip = toWorld(-reach, side * ry * 0.22 + sway);

     poly([p0a, p1a, p2a, tip, p2b, p1b, p0b], ember[2 + (j % 2)], alpha * (0.42 + 0.28 * centerBias));

     // Inner bright orange flame tongue.
     const midTip = toWorld(-reach * 0.66, side * ry * 0.38 + sway * 0.5);
     poly([
      toWorld(rx * 0.16, side * ry * 0.72 - halfW * 0.52),
      toWorld(-reach * 0.28, side * ry * 0.58 - halfW * 0.28 + sway * 0.3),
      midTip,
      toWorld(-reach * 0.28, side * ry * 0.58 + halfW * 0.28 + sway * 0.3),
      toWorld(rx * 0.16, side * ry * 0.72 + halfW * 0.52)
     ], ember[4], alpha * (0.68 + 0.24 * centerBias));

     // White-gold core flame licks near the rock rear.
     if (centerBias > 0.58) {
      const hotTip = toWorld(-reach * 0.40, side * ry * 0.42 + sway * 0.25);
      poly([
       toWorld(rx * 0.10, side * ry * 0.56 - halfW * 0.30),
       toWorld(rx * 0.10, side * ry * 0.56 + halfW * 0.30),
       hotTip
      ], j % 2 === 0 ? ember[6] : ember[5], alpha * 0.90);
     }
    }

    // Incandescent bow-shock sheath hugging the front nose.
    for (let k = 0; k < 3; k++) {
     const rSpread = 0.94 - k * 0.14;
     for (let s = -4; s < 4; s++) {
      const a1 = s * 0.23, a2 = (s + 1) * 0.23;
      const p1 = toWorld(Math.cos(a1) * rx * (1.03 + k * 0.05), Math.sin(a1) * ry * rSpread);
      const p2 = toWorld(Math.cos(a2) * rx * (1.03 + k * 0.05), Math.sin(a2) * ry * rSpread);
      line(p1, p2, ember[4 + Math.min(2, k)], alpha * (0.92 - k * 0.10), k === 0 ? 2 : 1);
     }
    }

    // Detached streaking meteoric ember sparks scattered organically around & behind the wake.
    for (let i = 0; i < 18; i++) {
     const dist = rx * (1.1 + rnd(i, 51) * 3.7);
     const sign = i % 2 === 0 ? -1 : 1;
     const lat = sign * ry * (0.75 + rnd(i, 52) * 1.45);
     const len = 5 + rnd(i, 53) * 10;
     const head = toWorld(-dist, lat);
     const tail = toWorld(-dist - len, lat + (rnd(i, 54) - 0.5) * 3);
     line(tail, head, ember[3], alpha * 0.86, 2);
     line(mixPoint(tail, head, 0.5), head, ember[5], alpha * 0.95, 1);
     px(head[0], head[1], ember[6], 1, 1);
    }
   }

   function drawSkyRift(x, y, open, alpha) {
    if (open <= 0 || alpha <= 0) return;
    const rx = 24 * open, ry = 7 * open;
    dot(x, y, rx * 0.55, ember[2], alpha * 0.32);
    poly([[x - rx, y - 4 * open], [x, y - ry], [x + rx, y + 4 * open], [x, y + ry]], ember[3], alpha * 0.72);
    poly([[x - rx * 0.7, y - 2 * open], [x, y - ry * 0.55], [x + rx * 0.7, y + 2 * open], [x, y + ry * 0.55]], ember[5], alpha * 0.92);
    spark(x, y, Math.round(3 + 4 * open), ember, alpha);
   }

   function drawFloorFissures(cx, cy, spread, heat, alpha) {
    if (alpha <= 0) return;
    // Organic radial crater fissures fanning across the stone floor from the exact impact center.
    for (let i = 0; i < 16; i++) {
     const a = mix(0.18, Math.PI - 0.18, i / 15) + (rnd(i, 81) - 0.5) * 0.10;
     const reach = (20 + rnd(i, 82) * 36) * (0.35 + 0.65 * spread);
     const start = [cx + Math.cos(a) * 3, cy + 1];
     const mid = [cx + Math.cos(a) * reach * 0.54 + (rnd(i, 83) - 0.5) * 4, cy + 1 + Math.sin(a) * reach * 0.22];
     const end = [cx + Math.cos(a) * reach, cy + 1 + Math.sin(a) * reach * 0.36];
     line(start, mid, '#140c12', alpha * 0.88, 2);
     line(mid, end, '#1b1116', alpha * 0.75, 1);
     const glowCol = heat > 0.55 ? ember[4] : ember[3];
     line(start, mid, glowCol, alpha * heat * 0.92, 1);
     line(mid, mixPoint(mid, end, 0.72), ember[2], alpha * heat * 0.72, 1);
     if (heat > 0.35 && i % 2 === 0) {
      line(start, mixPoint(start, mid, 0.65), ember[6], alpha * heat * 0.88, 1);
     }
    }
   }

   function drawImpactPlume(cx, cy, u, flash, alpha) {
    if (alpha <= 0) return;
    const expand = ease(step(u, 0, 0.50));
    const fadeOut = fade(u, 0.58, 0.98);
    const pAlpha = alpha * fadeOut;

    // 1. Thick central volumetric ash-smoke V-plume & outer pointed spires.
    for (let i = 0; i < 18; i++) {
     const frac = (i / 17) * 2 - 1;
     const central = 1 - Math.abs(frac);
     const a = -Math.PI / 2 + frac * 1.08 + (rnd(i, 101) - 0.5) * 0.12;
     const len = (48 + central * 22 + rnd(i, 102) * 44) * (0.45 + 0.62 * expand);
     const baseW = 6 + central * 5 + rnd(i, 103) * 4.5;
     const base = [cx + frac * 9, cy - 1];
     const tip = at(cx, cy - 2, len, len * 0.92, a);
     const midPt = mixPoint(base, tip, 0.58);
     const perp = [-Math.sin(a) * baseW, Math.cos(a) * baseW];
     poly([
      [base[0] - perp[0] * 0.55, base[1] - perp[1] * 0.55],
      [midPt[0] - perp[0] * 0.95, midPt[1] - perp[1] * 0.95],
      tip,
      [midPt[0] + perp[0] * 0.90, midPt[1] + perp[1] * 0.90],
      [base[0] + perp[0] * 0.55, base[1] + perp[1] * 0.55]
     ], smokePal[i % 4], pAlpha * (0.76 + 0.18 * central));
     if (i % 2 === 0) {
      line(base, midPt, ember[2], pAlpha * 0.50, 2);
     }
    }

    // 2. Pointed fiery flame tongues erupting upward from crater core.
    for (let i = 0; i < 21; i++) {
     const frac = (i / 20) * 2 - 1;
     const a = -Math.PI / 2 + frac * 1.15 + (rnd(i, 121) - 0.5) * 0.08;
     const len = (24 + rnd(i, 122) * 36) * (0.55 + 0.45 * expand) * (1 - u * 0.25);
     const baseW = (2.6 + rnd(i, 123) * 3.6) * (1 - u * 0.22);
     const base = [cx + frac * 6, cy - 1];
     const tip = at(cx, cy - 1, len, len * 0.94, a);
     const perp = [-Math.sin(a) * baseW, Math.cos(a) * baseW];
     poly([
      [base[0] - perp[0], base[1] - perp[1]],
      [base[0] + perp[0], base[1] + perp[1]],
      tip
     ], ember[3 + (i % 2)], pAlpha * 0.90);
     if (i % 2 === 0) {
      const innerTip = mixPoint(base, tip, 0.72);
      poly([
       [base[0] - perp[0] * 0.48, base[1] - perp[1] * 0.48],
       [base[0] + perp[0] * 0.48, base[1] + perp[1] * 0.48],
       innerTip
      ], ember[5], pAlpha * 0.92);
     }
    }

    // 3. Spiky golden-white starburst crater flare.
    const coreScale = (0.75 + 0.65 * flash) * fade(u, 0.55, 0.98);
    if (coreScale > 0.05) {
     for (let i = 0; i < 9; i++) {
      const frac = (i / 8) * 2 - 1;
      const a = -Math.PI / 2 + frac * 1.15;
      const len = (14 + (i % 2 ? 9 : 4)) * coreScale;
      const tip = at(cx, cy - 2, len, len * 0.92, a);
      const perp = [-Math.sin(a) * 3.2 * coreScale, Math.cos(a) * 3.2 * coreScale];
      poly([
       [cx - perp[0], cy - 1 - perp[1]],
       [cx + perp[0], cy - 1 + perp[1]],
       tip
      ], i % 2 === 0 ? ember[6] : ember[5], pAlpha * 0.96);
     }
     poly([
      [cx - 12 * coreScale, cy],
      [cx - 7 * coreScale, cy - 9 * coreScale],
      [cx, cy - 13 * coreScale],
      [cx + 7 * coreScale, cy - 9 * coreScale],
      [cx + 12 * coreScale, cy]
     ], ember[6], pAlpha * 0.95);
     spark(cx, cy - 4, Math.round(5 + 7 * flash), ember, pAlpha);
    }

    // 4. Compact volcanic crater rubble mound around base.
    for (const r of RUBBLE) {
     const rx = cx + r.ox * (0.82 + 0.18 * expand);
     const ry = cy + r.oy;
     const towardCore = Math.atan2(cy - 3 - ry, cx - rx);
     drawMagmaRock(rx, ry, r.rx, r.ry, towardCore, r.seed, 0.55 * fadeOut, pAlpha, false);
    }

    // 5. Flying faceted magma boulders & ember sparks.
    const flight = ease(step(u, 0.0, 0.94));
    for (const b of BOULDERS) {
     const dist = b.dist * (0.28 + 0.72 * flight);
     const bx = cx + Math.cos(b.a) * dist;
     const by = cy - 4 + Math.sin(b.a) * dist * 0.88 + u * u * b.g;
     if (by > floor + 3) continue;
     const bFade = fade(u, 0.62, 0.98);
     const blastDir = Math.atan2(cy - 4 - by, cx - bx);
     if (b.rx > 6) {
      const tail = [bx - Math.cos(b.a) * 14, by - Math.sin(b.a) * 12];
      line([bx, by], tail, ember[2], alpha * bFade * 0.42, 2);
     }
     drawMagmaRock(bx, by, b.rx, b.ry, blastDir + b.spin * u * 0.18, b.seed, 0.85 * bFade, alpha * bFade, false);
    }

    // 6. Hot flying spark motes & debris flecks.
    for (let i = 0; i < 44; i++) {
     const a = -Math.PI + 0.12 + rnd(i, 141) * (Math.PI - 0.24);
     const sp = (26 + rnd(i, 142) * 102) * (0.25 + 0.75 * flight);
     const sx = cx + Math.cos(a) * sp;
     const sy = cy - 4 + Math.sin(a) * sp * 0.90 + u * u * 26;
     if (sy > floor + 2) continue;
     const sAlpha = alpha * fade(u, 0.36 + rnd(i, 143) * 0.44, 0.98);
     if (i % 7 === 0) spark(sx, sy, 1, ember, sAlpha);
     else {
      const tail = [sx - Math.cos(a) * (2 + rnd(i, 144) * 3), sy - Math.sin(a) * 2];
      line([sx, sy], tail, ember[3 + (i % 3)], sAlpha * 0.9);
     }
    }
   }

   function draw(t) {
    const preImpact = t < IMPACT_T;
    const ringIn = ease(step(t, 0.0, 0.14));
    const ringFade = preImpact ? 1 : fade(t, IMPACT_T + 0.20, 0.98);
    const u = step(t, IMPACT_T, 1.0);
    const flash = preImpact ? 0 : fade(u, 0.06, 0.45);

    const riftIn = ease(step(t, 0.21, 0.28)) * fade(t, 0.33, 0.43);
    if (riftIn > 0.01) {
     drawSkyRift(64, 18, 0.65 + 0.45 * riftIn, riftIn * 0.92);
    }

    const ringExpand = preImpact ? 0 : ease(step(u, 0.0, 0.50));
    const ringRx = mix(68, 108, ringExpand);
    const ringRy = mix(9.2, 11.8, ringExpand);
    drawSummonRing(TX, floor + 1, ringRx, ringRy, t, ringIn * ringFade, preImpact ? 1 : fade(u, 0.18, 0.90));

    if (preImpact || u < 0.08) {
     const colAlpha = ringIn * (preImpact ? 1 : fade(u, 0.0, 0.08));
     drawHeatColumns(TX, floor + 1, ringRx, ringRy, t, colAlpha);
    }

    if (t >= 0.24 && t <= IMPACT_T + 0.02) {
     const mProg = step(t, 0.24, IMPACT_T);
     const flight = mix(mProg, mProg * mProg, 0.30);
     const startPos = [48, -22];
     const endPos = [TX - 6, floor - 10];
     const mx = mix(startPos[0], endPos[0], flight);
     const my = mix(startPos[1], endPos[1], flight);
     const angle = Math.atan2(endPos[1] - startPos[1], endPos[0] - startPos[0]);
     const mAlpha = ease(step(t, 0.24, 0.29)) * (t < IMPACT_T ? 1 : fade(t, IMPACT_T, IMPACT_T + 0.02));
     const rockRx = 33, rockRy = 21;

     drawMeteorWake(mx, my, rockRx, rockRy, angle, t, mAlpha);
     drawMagmaRock(mx, my, rockRx, rockRy, angle, 7, 0.96, mAlpha, true);

     const ca = Math.cos(angle), sa = Math.sin(angle);
     const toW = (lx, ly) => [mx + lx * ca - ly * sa, my + lx * sa + ly * ca];
     for (const s of [-1, 1]) {
      line(toW(rockRx * 0.50, s * rockRy * 0.78), toW(-rockRx * 0.90, s * rockRy * 0.96), ember[4], mAlpha * 0.72, 2);
      line(toW(rockRx * 0.68, s * rockRy * 0.68), toW(-rockRx * 0.25, s * rockRy * 0.88), ember[6], mAlpha * 0.70, 1);
     }
    }

    if (t >= IMPACT_T) {
     const impFade = fade(u, 0.68, 0.98);
     drawFloorFissures(TX, floor, ease(step(u, 0.0, 0.34)), fade(u, 0.36, 0.98), impFade);

     if (u < 0.22) {
      const dProg = ease(u / 0.22);
      const dFade = fade(u, 0.05, 0.22);
      const drx = mix(24, 96, dProg), dry = mix(18, 62, dProg);
      const domePts = Array.from({ length: 24 }, (_, i) => at(TX, floor + 1, drx * 0.62, dry * 0.62, Math.PI + (i / 23) * Math.PI));
      poly(domePts, ember[5], dFade * 0.36);
      arc(TX, floor + 1, drx, dry, Math.PI, tau, ember[4], dFade * 0.90, 3);
      arc(TX, floor + 1, drx * 0.92, dry * 0.90, Math.PI, tau, ember[6], dFade * 0.95, 2);
     }

     drawImpactPlume(TX, floor, u, flash, 1);
    }

    const casterLit = preImpact ? ringIn * 0.35 : 0.4 + 0.6 * flash;

   }

   SpecialPreview.register('meteor', {
    draw,
    poses: [0.18, 0.48, 0.78],
    ms: 2100
   });
  })();

  /* Procedural 16-bit Canvas 2D reconstruction of `heal` (heal self) for SpecialPreview. */
  (()=>{
   const {clamp,step,ease,fade,mix,rnd,px,dot,line,poly,spark,floor}=SpecialPreview.helpers;

   const healPal=['#16382b','#235e46','#358d67','#55be8c','#8ce3af','#cbf7d2','#f7fcf2'];
   const goldPal=['#4a3d2a','#705c40','#967c56','#bfa06e','#dfc492','#f2e4c4','#fcf8eb'];

   function evalCatmull(pts,u){
    const n=pts.length-1;
    const scaled=clamp(u)*n;
    const i=Math.min(n-1,Math.floor(scaled));
    const f=scaled-i;
    const p0=pts[Math.max(0,i-1)];
    const p1=pts[i];
    const p2=pts[Math.min(n,i+1)];
    const p3=pts[Math.min(n,i+2)];
    const f2=f*f,f3=f2*f;
    const x=.5*((2*p1[0])+(-p0[0]+p2[0])*f+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*f2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*f3);
    const y=.5*((2*p1[1])+(-p0[1]+p2[1])*f+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*f2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*f3);
    return [x,y];
   }



   function drawRibbon(pts,s0,s1,passCheck,pass,alpha,glowBoost,t,phaseShift,mode){
    if(s1<=s0+.005||alpha<=.01)return;
    const steps=64;
    let prev=null,prevU=0;
    for(let i=0;i<=steps;i++){
     const local=i/steps;
     const u=mix(s0,s1,local);
     const raw=evalCatmull(pts,u);
     const shimmer=Math.sin(t*9+u*7+phaseShift)*.35;
     const pos=[raw[0]+shimmer*.3,Math.min(floor-1,raw[1]+shimmer)];
     if(i>0){
      const midU=(u+prevU)*.5;
      if(passCheck(midU)===pass){
       const arch=Math.sin(clamp(local)*Math.PI);
       const tipScale=mode==='top'
        ?Math.pow(1-midU,.70)*(.48+.52*arch)
        :(mode==='mid'?(.32+.68*Math.pow(arch,.52)):Math.pow(arch,.58));
       const intensity=clamp(tipScale*(.78+.22*glowBoost));
       const a=alpha*clamp(tipScale*1.55);
       if(a<=.02){prev=pos;prevU=u;continue;}

       // Soft outer emerald glow halo (thinner near tips)
       if(intensity>.26)line(prev,pos,healPal[2],a*.22,4);
       if(intensity>.15)line(prev,pos,healPal[3],a*.34,2);

       // Crisp 16-bit ribbon body: 1px core + 1px shadow, swelling to 2px only at brightest belly
       const bodyW=intensity>.72?2:1;
       if(intensity>.22){
        line([prev[0],prev[1]+1],[pos[0],pos[1]+1],healPal[1],a*.68,1);
       }
       const bodyCol=mode==='top'&&midU>.74?healPal[2]:healPal[3];
       line(prev,pos,bodyCol,a*.95,bodyW);

       // Luminous mint / cream-white inner highlight ridge
       if(intensity>.18){
        const hiCol=mode==='top'&&midU>.68
         ?healPal[4]
         :(intensity>.66||(mode==='mid'&&midU<.18)?healPal[6]:healPal[5]);
        line([prev[0],prev[1]-.35],[pos[0],pos[1]-.35],hiCol,a*(.50+.50*intensity),1);
       }
       if((intensity>.76||(mode==='mid'&&midU<.12))&&!(mode==='top'&&midU>.60)){
        line(prev,pos,healPal[6],a*.84,1);
       }
      }
     }
     prev=pos;prevU=u;
    }
   }

   function drawPlus(x,y,size,pal,alpha){
    if(alpha<=.01)return;
    dot(x,y,size+1,pal[3],alpha*.22);
    line([x-size,y],[x+size,y],pal[4],alpha*.90);
    line([x,y-size],[x,y+size],pal[5],alpha*.95);
    px(x,y,pal[6],1,1);
   }

   function draw(t){
    const cx=160,y=floor;

    // Timing envelopes aligned to Anticipation (0.16), Peak (0.50), Dissipation (0.82)
    const gather=ease(t/.14)*fade(t,.30,.46);
    const peakIn=ease(step(t,.22,.46));
    const peakOut=fade(t,.56,.78);
    const peakPow=peakIn*peakOut;
    const crossPow=ease(step(t,.34,.49))*fade(t,.55,.68);
    const dissPow=ease(step(t,.52,.72))*fade(t,.89,1);
    const orbGlow=clamp(.25+.40*gather+.78*peakPow+.22*dissPow);

    // Ribbon unfurl [0..1] -> unwind [0..1]
    const headAll=ease(step(t,.20,.47));
    const tailAll=ease(step(t,.55,.76));
    const lowS0=clamp(tailAll*2.3),lowS1=clamp(headAll*2.4);
    const midS0=clamp((tailAll-.22)*2.1),midS1=clamp((headAll-.24)*2.1);
    const topS0=clamp((tailAll-.42)*1.8),topS1=clamp((headAll-.42)*1.8);

    // Ribbon splines matching Concept Panel 2 (Peak)
    const ptsLow=[
     [cx-26,y-27],[cx-41,y-20],[cx-47,y-11],[cx-34,y-3],
     [cx-6,y-1],[cx+22,y-2],[cx+40,y-8],[cx+43,y-17],[cx+40,y-24]
    ];
    const ptsMid=[
     [cx-6,y-61],[cx+16,y-57],[cx+38,y-48],[cx+47,y-38],
     [cx+41,y-29],[cx+26,y-24],[cx+14,y-21]
    ];
    const ptsTop=[
     [cx-31,y-53],[cx-42,y-65],[cx-35,y-76],[cx-15,y-86],
     [cx+5,y-96],[cx+15,y-105],[cx+20,y-114]
    ];

    // 1. Soft emerald aura & vertical light mist behind mage
    const backMist=.14*gather+.30*peakPow+.06*dissPow;
    if(backMist>.01){
     dot(cx,y-22,26,healPal[1],backMist*.36);
     dot(cx,y-24,16,healPal[3],backMist*.28);
     dot(cx,y-48,13,healPal[2],peakPow*.11);
    }

    const groundAura=.58*gather+.98*peakPow+.20*dissPow;
    if(groundAura>.01){
     dot(cx-12,y-5,10,healPal[2],(.13*gather+.18*peakPow));
     dot(cx+14,y-5,9,healPal[2],(.12*gather+.16*peakPow));
    }

    // 2. Back-pass helical ribbons (behind mage & staff)
    const ribAlpha=fade(t,.66,.78)*ease(step(t,.20,.30));
    drawRibbon(ptsLow,lowS0,lowS1,u=>u>=.15,false,ribAlpha,peakPow,t,.2,'low');
    drawRibbon(ptsMid,midS0,midS1,u=>u<=.77,false,ribAlpha,peakPow,t,1.5,'mid');
    drawRibbon(ptsTop,topS0,topS1,u=>u>=.09,false,ribAlpha,peakPow,t,2.8,'top');

    // 3. Mage + Staff


    // 4. Floor glow reflection along stone ledge (y = floor)
    if(groundAura>.01){
     const span=mix(24,38,peakPow);
     line([cx-span,y],[cx+span,y],healPal[2],groundAura*.65,1);
     line([cx-span*.74,y],[cx+span*.74,y],healPal[4],groundAura*.82,1);
     line([cx-16,y],[cx+20,y],healPal[5],groundAura*.86,1);
     line([cx-span*.55,y+1],[cx+span*.60,y+1],healPal[2],groundAura*.44,1);
     px(cx-2,y,healPal[6],5,1);
     px(cx+16,y,healPal[6],3,1);
     if(gather>.2||peakPow>.2){
      for(let i=0;i<10;i++){
       const gx=cx-28+rnd(i,4)*54;
       px(gx,y+(i%2),healPal[4+i%3],1+Math.round(rnd(i,7)),1);
      }
     }
    }

    // 5. Front-pass helical ribbons (in front of mage & staff)
    drawRibbon(ptsLow,lowS0,lowS1,u=>u>=.15,true,ribAlpha,peakPow,t,.2,'low');
    drawRibbon(ptsMid,midS0,midS1,u=>u<=.77,true,ribAlpha,peakPow,t,1.5,'mid');
    drawRibbon(ptsTop,topS0,topS1,u=>u>=.09,true,ribAlpha,peakPow,t,2.8,'top');

    // 6. Central Chest Healing Cross / Tapered Starburst (Panel 2 Peak)
    if(crossPow>.01){
     const hx=cx+1,hy=y-21;
     const armX=Math.round(5+5*crossPow);
     const armY=Math.round(6+6*crossPow);
     dot(hx,hy,10,healPal[2],crossPow*.26);
     dot(hx,hy,5,healPal[4],crossPow*.50);
     // Tapered emerald diamond star rays
     poly([[hx-armX,hy],[hx,hy-2],[hx+armX,hy],[hx,hy+2]],healPal[4],crossPow*.88);
     poly([[hx,hy-armY],[hx+2,hy],[hx,hy+armY],[hx-2,hy]],healPal[4],crossPow*.88);
     // Crisp luminous mint-white inner core cross
     line([hx-armX,hy],[hx+armX,hy],healPal[5],crossPow*.96,1);
     line([hx,hy-armY],[hx,hy+armY],healPal[5],crossPow*.96,1);
     line([hx-Math.round(armX*.58),hy],[hx+Math.round(armX*.58),hy],healPal[6],crossPow,1);
     line([hx,hy-Math.round(armY*.58)],[hx,hy+Math.round(armY*.58)],healPal[6],crossPow,1);
     px(hx-1,hy-1,healPal[6],3,3);
    }

    // 7. Anticipation Sparkles & Low Motes (Panel 1)
    if(gather>.01){
     const antSpots=[
      [-35,-11,2,1],[-42,-9,1,0],[-28,-18,1,0],[-22,-23,1,1],[-16,-7,1,0],
      [27,-11,2,0],[22,-4,1,1],[32,-14,1,0],[11,-14,1,1],[-31,-3,1,0]
     ];
     for(let i=0;i<antSpots.length;i++){
      const [dx,dy,sz,gold]=antSpots[i];
      const drift=(t/.25)*3.5;
      const tw=.68+.32*Math.sin(t*22+i*1.7);
      const pal=gold?goldPal:healPal;
      if(sz>=2||i%2===0)drawPlus(cx+dx,y+dy-drift*.35,sz,pal,gather*tw);
      else dot(cx+dx,y+dy-drift*.35,0,pal[4+i%2],gather*tw*.9);
     }
     for(let i=0;i<14;i++){
      const side=i%2?-1:1;
      const mx=cx+side*(10+rnd(i,1)*32);
      const my=y-2-rnd(i,2)*24-t*7;
      const tw=.45+.55*Math.abs(Math.sin(t*18+i*2.3));
      dot(mx,my,0,healPal[3+i%3],gather*tw*.82);
     }
    }

    // 8. Peak Spiral Sparkles & Floating Petals/Motes (Panel 2)
    if(peakPow>.01){
     const peakStars=[
      [-10,-93,2,1],[-23,-82,2,1],[2,-72,2,0],[-27,-45,2,0],
      [-47,-14,2,0],[29,-62,1,1],[22,-79,1,0],[12,-51,1,1],
      [-38,-24,1,0],[35,-29,1,0],[43,-47,1,1],[-21,-57,1,0],
      [4,-101,1,0],[-35,-87,1,1]
     ];
     for(let i=0;i<peakStars.length;i++){
      const [dx,dy,sz,gold]=peakStars[i];
      const tw=.72+.28*Math.sin(t*20+i*1.9);
      const pal=gold?goldPal:healPal;
      drawPlus(cx+dx,y+dy-(t-.5)*10,sz,pal,peakPow*tw);
     }
     for(let i=0;i<24;i++){
      const u=rnd(i,3);
      const base=i%3===0?evalCatmull(ptsLow,u):i%3===1?evalCatmull(ptsMid,u):evalCatmull(ptsTop,u);
      const jx=(rnd(i,5)-.5)*14,jy=(rnd(i,6)-.5)*14-(t-.5)*14;
      const tw=.42+.58*Math.abs(Math.sin(t*19+i*2.1));
      dot(base[0]+jx,base[1]+jy,0,(i%5===0?goldPal:healPal)[4+i%2],peakPow*tw*.9);
     }
    }

    // 9. Dissipation Rising Sparkle Column (Panel 3)
    if(dissPow>.01){
     const rise=(t-.82)*40;
     const dissStars=[
      [-28,-12,2,0],[-19,-23,1,0],[24,-15,1,0],[11,-28,1,1],
      [-21,-53,1,1],[-2,-55,1,0],[15,-51,1,0],[-12,-66,1,1],
      [6,-64,1,0],[-21,-82,2,1],[12,-104,1,0],[2,-123,0,0]
     ];
     for(let i=0;i<dissStars.length;i++){
      const [dx,dy,sz,gold]=dissStars[i];
      const py=y+dy-rise*(.65+rnd(i,2)*.5);
      if(py<8)continue;
      const tw=.68+.32*Math.sin(t*18+i*2.4);
      const pal=gold?goldPal:healPal;
      if(sz>=1)drawPlus(cx+dx,py,sz,pal,dissPow*tw);
      else dot(cx+dx,py,0,healPal[3],dissPow*tw*.85);
     }
     for(let i=0;i<22;i++){
      const dx=(rnd(i,8)-.5)*60;
      const baseH=6+rnd(i,9)*106;
      const py=y-baseH-rise*(.5+rnd(i,3)*.6);
      if(py<6)continue;
      const tw=.38+.62*Math.abs(Math.sin(t*16+i*1.7));
      const col=(i%4===0?goldPal:healPal)[3+i%3];
      dot(cx+dx,py,0,col,dissPow*tw*.82);
     }
    }
   }

   SpecialPreview.register('heal',{draw,poses:[.16,.50,.82],ms:1750});
  })();

  /* Procedural 16-bit Canvas 2D reconstruction of `empower` (`empower fire`). */
  (()=>{
   const {
    tau,clamp,step,ease,fade,mix,rnd,at,
    px,dot,line,poly,arc,floor,g
   }=SpecialPreview.helpers;

   const fire=[
    '#381617',
    '#6e211b',
    '#a33a1a',
    '#e46220',
    '#ff8c27',
    '#ffc358',
    '#fff1b6'
   ];

   const robe={
    void:'#100b15',
    shadow:'#23111f',
    dark:'#3d1326',
    base:'#5d172e',
    mid:'#80203a',
    bright:'#a32e4a',
    trim:'#d49138',
    trimHi:'#ffc358',
    bootDark:'#1b1723',
    bootMid:'#32283a',
    bootHi:'#4d3e57',
    belt:'#2a2331'
   };

   function quadPoint(p0,p1,p2,u){
    const m=1-u;
    return [
     m*m*p0[0]+2*m*u*p1[0]+u*u*p2[0],
     m*m*p0[1]+2*m*u*p1[1]+u*u*p2[1]
    ];
   }

   function drawFist(fx,fy,glow,scale=1){
    const r=2.0*scale;
    if(glow>0.05){
     dot(fx,fy,r+3.5,fire[2],glow*0.24);
     dot(fx,fy,r+1.6,fire[3],glow*0.52);
    }
    dot(fx,fy,r+0.3,fire[3],0.96);
    dot(fx,fy,r*0.82,fire[4],1);
    dot(fx-0.3,fy-0.4,r*0.52,fire[5],0.75+glow*0.25);
    if(glow>0.3){
     px(fx-0.5,fy-0.5,fire[6],1,1);
     if(glow>0.7)px(fx+0.5,fy-1,fire[6],1,1);
    }
   }



   // Panel 1: Graceful curved crimson-to-amber inward energy tendrils
   const tendrils=[
    // Left-side curved arcs converging behind mage's hood & cloak
    {p0:[-18,-72],p1:[-1,-57],p2:[-7,-40],col:2},
    {p0:[-43,-60],p1:[-14,-52],p2:[-8,-34],col:2},
    {p0:[-54,-40],p1:[-25,-40],p2:[-9,-28],col:2},
    {p0:[-48,-16],p1:[-24,-21],p2:[-9,-22],col:3},
    // Right-side spiral arcs curling inward into the forward fist (x+15, y-25)
    {p0:[15,-71],p1:[31,-48],p2:[16,-27],col:2},
    {p0:[49,-45],p1:[34,-42],p2:[17,-26],col:3},
    {p0:[46,-14],p1:[32,-22],p2:[17,-25],col:2},
    {p0:[33,-3],p1:[25,-13],p2:[16,-24],col:2}
   ];

   function drawTendrils(x,y,t){
    const vis=ease(t/0.11)*fade(t,0.32,0.42);
    if(vis<=0.01)return;
    const pull=step(t,0.02,0.39);
    for(let j=0;j<tendrils.length;j++){
     const td=tendrils[j];
     const p0=[x+mix(td.p0[0],td.p2[0],pull*0.32),y+mix(td.p0[1],td.p2[1],pull*0.32)];
     const p1=[x+mix(td.p1[0],td.p2[0],pull*0.22),y+mix(td.p1[1],td.p2[1],pull*0.22)];
     const p2=[x+td.p2[0],y+td.p2[1]];
     const segs=26;
     let prev=quadPoint(p0,p1,p2,0);
     for(let i=1;i<=segs;i++){
      const u=i/segs;
      const pt=quadPoint(p0,p1,p2,u);
      const tailFade=ease(clamp(u*1.45));
      const alpha=vis*tailFade*(0.28+0.68*u);
      const cIdx=u>0.90?5:u>0.76?4:u>0.44?td.col+1:1;
      line(prev,pt,fire[cIdx],alpha,u>0.82?2:1);
      prev=pt;
     }
     const spU=clamp(0.45+((pull*1.1+j*0.17)%0.50));
     const spPt=quadPoint(p0,p1,p2,spU);
     px(spPt[0],spPt[1],fire[4],1,1);
    }
   }

   // Panel 2: Smooth sinuous S-curved 16-bit pixel flame plumes wrapping each fist
   function drawFistFlame(fx,fy,side,scale,phase,alpha){
    if(alpha<=0.02||scale<=0.05)return;
    const s=side;
    const h=34*scale;

    // Soft warm glow concentrated around the fist (no harsh circular halo mid-flame)
    dot(fx,fy,8.5*scale,fire[1],alpha*0.24);
    dot(fx,fy-2*scale,6.2*scale,fire[3],alpha*0.30);

    // Helper to build a smooth S-curving tapering flame polygon wrapping below the fist
    const flameRibbon=(width,height,sway,lean,yBase,col,a)=>{
     const ptsL=[],ptsR=[];
     const steps=12;
     for(let i=0;i<=steps;i++){
      const u=i/steps;
      const belly=Math.sin(Math.pow(1-u,0.62)*Math.PI*0.88)*(1-u*0.82);
      const w=width*scale*belly;
      const cx=fx+s*lean*u*scale+Math.sin(u*5.4+phase)*sway*u*scale;
      const cy=fy+yBase*scale-u*(height+yBase*scale);
      ptsL.push([cx-w,cy]);
      ptsR.push([cx+w,cy]);
     }
     poly([...ptsL,...ptsR.reverse()],col,a);
    };

    // Secondary licking side tongue
    const sideLick=(ox,oy,w,lh,leanX,col,a)=>{
     poly([
      [fx+ox*scale,fy+oy*scale],
      [fx+(ox+leanX*0.55-w)*scale,fy+(oy-lh*0.52)*scale],
      [fx+(ox+leanX)*scale,fy+(oy-lh)*scale],
      [fx+(ox+leanX*0.48+w*0.75)*scale,fy+(oy-lh*0.46)*scale]
     ],col,a);
    };

    // Outer crimson-red body + asymmetrical side licks
    flameRibbon(8.2,h,2.5,-3.6,3.5,fire[2],alpha*0.95);
    sideLick(-s*5.2,-4,2.6,15,-s*5.0,fire[2],alpha*0.92);
    sideLick(s*4.2,-7,2.1,13,s*3.4,fire[2],alpha*0.90);

    // Mid blazing orange flame + inner licks
    flameRibbon(6.4,h*0.88,2.1,-2.6,2.8,fire[3],alpha*0.98);
    sideLick(-s*3.8,-4,1.9,12,-s*3.6,fire[3],alpha*0.95);
    sideLick(s*3.0,-6,1.5,10,s*2.6,fire[4],alpha*0.88);

    // Inner luminous amber-gold flame core
    flameRibbon(4.7,h*0.70,1.6,-1.6,2.0,fire[4],alpha);
    flameRibbon(3.2,h*0.48,1.0,-0.9,1.2,fire[5],alpha);

    // Incandescent fist & lower S-swirl core
    dot(fx,fy,3.6*scale,fire[5],alpha*0.96);
    dot(fx,fy-0.5*scale,2.3*scale,fire[6],alpha);
    line([fx-s*1.5*scale,fy-3*scale],[fx+s*0.8*scale,fy-10*scale],fire[6],alpha*0.72,1);

    // Crisp rising ember sparks above the flame tips
    const tipX=fx-s*3.6*scale+Math.sin(5.4+phase)*2.5*scale;
    const drift=(phase*0.35)%1;
    px(tipX,fy-h-2-drift*4,fire[5],1,1);
    px(fx+s*4.5*scale,fy-h*0.78-drift*3,fire[4],1,1);
    px(fx-s*6.5*scale,fy-h*0.60-drift*2,fire[3],1,1);
   }

   // Crisp 4-point star flare along the peak energy ring
   function drawRingStar(sx,sy,size,alpha){
    if(alpha<=0.02)return;
    dot(sx,sy,size*0.65,fire[3],alpha*0.34);
    line([sx-size,sy],[sx+size,sy],fire[4],alpha*0.92);
    line([sx,sy-size],[sx,sy+size],fire[4],alpha*0.92);
    const d=size*0.60;
    line([sx-d,sy-d],[sx+d,sy+d],fire[3],alpha*0.62);
    line([sx-d,sy+d],[sx+d,sy-d],fire[3],alpha*0.62);
    line([sx-size*0.52,sy],[sx+size*0.52,sy],fire[5],alpha);
    line([sx,sy-size*0.52],[sx,sy+size*0.52],fire[5],alpha);
    px(sx-0.5,sy-0.5,fire[6],2,2);
   }

   function drawPeakRingAndGround(x,y,t){
    const appear=ease(step(t,0.35,0.47));
    const vanish=fade(t,0.63,0.75);
    const vis=appear*vanish;
    if(vis<=0.01)return;

    const grow=mix(0.60,1.0,appear)+step(t,0.63,0.75)*0.08;
    const cx=x,cy=y-35;
    const rx=57*grow,ry=55*grow;

    // Floor illumination strip beneath the mage & shockwave
    px(x-72,floor,fire[2],144,1);
    px(x-56,floor,fire[4],112,1);
    px(x-40,floor,fire[5],80,1);
    px(x-20,floor,fire[6],40,1);
    px(x-64,floor+1,fire[1],128,1);
    px(x-42,floor+1,fire[2],84,1);

    // Giant circular fire halo clipped cleanly above floor
    g.save();
    g.beginPath();
    g.rect(0,0,320,floor+1);
    g.clip();

    arc(cx,cy,rx+1,ry+1,0,tau,fire[1],vis*0.36,3);
    arc(cx,cy,rx,ry,0,tau,fire[2],vis*0.86,2);
    arc(cx,cy,rx-0.4,ry-0.4,-0.2,Math.PI+0.2,fire[3],vis*0.92,1);
    arc(cx,cy,rx-0.4,ry-0.4,Math.PI+0.3,tau-0.3,fire[4],vis*0.80,1);

    // Hot inner segments near the flanks & star intersections
    arc(cx,cy,rx-0.5,ry-0.5,-0.52,0.52,fire[5],vis*0.92,1);
    arc(cx,cy,rx-0.5,ry-0.5,Math.PI-0.52,Math.PI+0.52,fire[5],vis*0.92,1);
    arc(cx,cy,rx-0.5,ry-0.5,-2.35,-1.82,fire[4],vis*0.9,1);
    arc(cx,cy,rx-0.5,ry-0.5,-1.30,-0.78,fire[4],vis*0.9,1);

    // 4-point star flares positioned along the ring
    const stars=[
     [-2.14,7.5],[-0.92,7.5],[2.64,6.5],[0.50,6.5]
    ];
    for(const [ang,sz] of stars){
     const [sx,sy]=at(cx,cy,rx,ry,ang);
     if(sy<=floor)drawRingStar(sx,sy,sz*mix(0.7,1,vis),vis);
    }

    // Sparse, detached radial fiery darts & spark motes floating outside the ring
    for(let i=0;i<22;i++){
     const ang=Math.PI+0.12+i*(Math.PI*1.36)/21+(rnd(i,1)-0.5)*0.11;
     const rotAng=ang>tau?ang-tau:ang;
     const gap=4+rnd(i,2)*9;
     const r0=rx+gap;
     const len=3+rnd(i,3)*10*appear;
     const p0=at(cx,cy,r0,r0*0.97,rotAng);
     const p1=at(cx,cy,r0+len,r0+len,rotAng);
     if(p0[1]>floor-2||p1[1]>floor-2)continue;
     const cIdx=i%5===0?5:i%3===0?4:i%2===0?3:2;
     line(p0,p1,fire[cIdx],vis*(0.60+rnd(i,4)*0.38),1);
     if(i%3===0){
      const sp=at(cx,cy,r0+len+3+rnd(i,5)*5,r0+len+3+rnd(i,5)*5,rotAng);
      if(sp[1]<floor-2)px(sp[0],sp[1],fire[i%6===0?6:5],1,1);
     }
    }
    g.restore();

    // Sweeping ground shockwave flame wings erupting left & right along floor
    for(const d of [-1,1]){
     const root=x+d*17;
     const tip=x+d*72*appear;
     poly([
      [root,floor+1],
      [x+d*30,floor-2],
      [x+d*52*appear,floor-6*appear],
      [tip,floor-13*appear],
      [x+d*59*appear,floor-3],
      [x+d*48*appear,floor+1]
     ],fire[2],vis*0.92);
     poly([
      [root+d*2,floor+1],
      [x+d*32,floor-1],
      [x+d*50*appear,floor-4*appear],
      [x+d*65*appear,floor-9*appear],
      [x+d*53*appear,floor-1],
      [x+d*38,floor+1]
     ],fire[4],vis*0.96);
     poly([
      [root+d*7,floor+1],
      [x+d*34,floor],
      [x+d*54*appear,floor-4*appear],
      [x+d*46*appear,floor+1]
     ],fire[5],vis);
     line([x+d*22,floor],[x+d*54*appear,floor],fire[6],vis*0.95,1);

     // Fanned outward floor sparks
     for(let k=0;k<5;k++){
      const sx=x+d*(34+k*6.5);
      const sy=floor-2-k*1.2;
      const fan=0.35+k*0.16;
      const len=(5+rnd(k+10,d)*10)*appear;
      const ex=sx+d*Math.cos(fan)*len;
      const ey=sy-Math.sin(fan)*len;
      line([sx,sy],[ex,ey],fire[k%2?5:4],vis*0.86,1);
      if(k%2===0)px(ex+d*2,ey-1,fire[6],1,1);
     }
    }
   }

   // Panel 3: 7 floating glowing ember orbs with wide sweeping curved dotted trails
   const dissipOrbs=[
    {x:-15,y:-59,tx:11,ty:16,sz:1.2,trail:6},
    {x:-30,y:-45,tx:16,ty:12,sz:1.5,trail:6},
    {x:-24,y:-29,tx:14,ty:6,sz:1.1,trail:5},
    {x:-40,y:-18,tx:17,ty:-6,sz:1.5,trail:6},
    {x:26,y:-41,tx:-13,ty:11,sz:1.4,trail:6},
    {x:35,y:-33,tx:-16,ty:4,sz:1.3,trail:5},
    {x:29,y:-14,tx:-12,ty:-11,sz:1.4,trail:6}
   ];

   function drawDissipationOrbs(x,y,t){
    const u=step(t,0.70,1.0);
    if(u<=0.01)return;
    const vis=ease(u/0.16)*fade(u,0.68,1.0);
    const drift=(u-0.46)*10;
    for(let i=0;i<dissipOrbs.length;i++){
     const o=dissipOrbs[i];
     const pulse=0.84+0.16*Math.sin(t*22+i*1.7);
     const a=vis*pulse;
     const ox=x+o.x+Math.sign(o.x)*drift*0.45;
     const oy=y+o.y-Math.max(0,drift)*0.55;
     const p0=[ox+o.tx,oy+o.ty];
     const p1=[ox+o.tx*0.45,oy+o.ty*0.95];
     const p2=[ox,oy];
     for(let k=1;k<=o.trail;k++){
      const tu=k/(o.trail+1);
      const pt=quadPoint(p0,p1,p2,tu);
      if(a*tu>0.14){
       g.globalAlpha=a*tu*0.78;
       px(pt[0],pt[1],fire[tu>0.6?3:2],1,1);
       g.globalAlpha=1;
      }
     }
     dot(ox,oy,o.sz+1.4,fire[2],a*0.34);
     dot(ox,oy,o.sz,fire[4],a*0.94);
     px(ox-0.5,oy-0.5,fire[5],o.sz>1.2?2:1,o.sz>1.2?2:1);
     px(ox,oy,fire[6],1,1);
    }
   }

   function draw(t){
    const x=160,y=floor;
    const poseMix=ease(step(t,0.32,0.43))*fade(t,0.65,0.77);
    const surge=ease(step(t,0.36,0.46))*fade(t,0.64,0.75);
    const fistGlow=clamp(0.45+0.42*ease(t/0.22)+0.30*surge-0.45*step(t,0.88,1.0));
    const rimLight=clamp(0.18*ease(t/0.22)+0.82*surge+0.20*fade(t,0.72,0.96));

    const baseGlow=Math.max(0.22*ease(t/0.2)*fade(t,0.35,0.45),0.18*fade(t,0.72,0.98));
    if(baseGlow>0.02){
     g.globalAlpha=baseGlow;
     px(x-20,floor,fire[2],40,1);
     px(x-12,floor,fire[4],24,1);
     g.globalAlpha=1;
    }

    drawTendrils(x,y,t);
    drawPeakRingAndGround(x,y,t);

    const fiL=[x+3,y-23],fiR=[x+16,y-29];
    drawFist(fiL[0],fiL[1],fistGlow,1+poseMix*.18);
    drawFist(fiR[0],fiR[1],fistGlow,1+poseMix*.18);

    if(surge>0.01){
     const flameScale=mix(0.35,1.0,surge);
     drawFistFlame(fiL[0],fiL[1],-1,flameScale,t*28,surge);
     drawFistFlame(fiR[0],fiR[1],1,flameScale,t*28+1.9,surge);
    }

    drawDissipationOrbs(x,y,t);
   }

   SpecialPreview.register('empower',{
    draw,
    poses:[0.22,0.52,0.84],
    ms:1450
   });
  })();

  /* Pure procedural Canvas 2D reconstruction of the `bless` (`bless fire`) special spell. */
  (()=>{
   const {tau,clamp,step,ease,fade,mix,rnd,at,px,dot,line,poly,arc,spark,floor,g}=SpecialPreview.helpers;

   // Sampled from references/bless/concept-v1.png (deep amber -> cream-gold)
   const gold=['#592e1d','#8c4923','#b6662b','#d68435','#efa945','#f7d16e','#fcf6cc'];
   const robe=['#190c12','#3d141a','#5b1c20','#802926','#b6542b'];

   function radialGlow(cx,cy,rx,ry,innerHex,midHex,alpha){
    if(alpha<=.004||rx<=1||ry<=1)return;
    g.save();
    g.translate(cx,cy);
    g.scale(1,ry/rx);
    const grad=g.createRadialGradient(0,0,0,0,0,rx);
    grad.addColorStop(0,innerHex);
    grad.addColorStop(.45,midHex);
    grad.addColorStop(1,'rgba(89,46,29,0)');
    g.globalAlpha=alpha;
    g.fillStyle=grad;
    g.beginPath();
    g.arc(0,0,rx,0,tau);
    g.fill();
    g.restore();
   }

   function diamondCrest(cx,cy,rx,ry,cOuter,cInner,alpha,hollow=false,needle=0,eyelet=false){
    if(alpha<=0)return;
    const x0=Math.round(cx),y0=Math.round(cy);
    const pts=[[x0,y0-ry],[x0+rx,y0],[x0,y0+ry],[x0-rx,y0]];
    if(hollow){
     for(let i=0;i<4;i++)line(pts[i],pts[(i+1)%4],cOuter,alpha);
     px(x0,y0-ry,cInner,1,1);px(x0,y0+ry,cInner,1,1);
     px(x0-rx,y0,cInner,1,1);px(x0+rx,y0,cInner,1,1);
     return;
    }
    poly(pts,cOuter,alpha);
    const irx=Math.max(1,Math.round(rx*.56)),iry=Math.max(1,Math.round(ry*.56));
    poly([[x0,y0-iry],[x0+irx,y0],[x0,y0+iry],[x0-irx,y0]],cInner,alpha);
    line([x0-rx-needle,y0],[x0+rx+needle,y0],cInner,alpha*.75);
    line([x0,y0-ry-needle],[x0,y0+ry+needle],cInner,alpha*.82);
    if(eyelet){
     const erx=Math.max(1,Math.floor(rx*.34)),ery=Math.max(1,Math.floor(ry*.34));
     poly([[x0,y0-ery],[x0+erx,y0],[x0,y0+ery],[x0-erx,y0]],gold[0],alpha*.95);
    }else{
     px(x0,y0,gold[6],1,1);
    }
   }



   function draw(t){
    const x=160,y=floor;
    const intro=ease(step(t,0,.18));
    const surge=ease(step(t,.22,.48));
    const peak=surge*fade(t,.56,.80);
    const out=fade(t,.80,1);
    const presence=intro*out;
    if(presence<=.002)return;

    // Clip soft ambient glow above bottom edge of stone floor strip so it doesn't spill into dark void
    g.save();
    g.beginPath();
    g.rect(0,0,320,floor+6);
    g.clip();
    radialGlow(x,y-22,mix(34,58,peak),mix(26,48,peak),'rgba(239,169,69,0.55)','rgba(182,102,43,0.28)',presence*(.34+.52*peak));
    if(peak>.03){
     radialGlow(x,y-58,34,48,'rgba(247,209,110,0.42)','rgba(182,102,43,0.16)',peak*.55*out);
    }
    radialGlow(x,y+1,mix(34,50,peak),mix(7,10,peak),'rgba(247,209,110,0.48)','rgba(214,132,53,0.18)',presence*(.28+.30*peak));
    g.restore();

    // Rising slender vertical light beams from floor ring (signature of Anticipation panel)
    const pillarPow=ease(step(t,.03,.17))*fade(t,.21,.44);
    if(pillarPow>.01){
     const specs=[[-24,13],[-18,22],[-13,10],[14,11],[18,23],[25,14]];
     for(let i=0;i<specs.length;i++){
      const [dx,h]=specs[i];
      const hh=h*(.45+.55*pillarPow);
      const sx=x+dx;
      line([sx,y+1],[sx,y+1-hh],gold[3],pillarPow*.58);
      line([sx,y+1],[sx,y+1-hh*.58],gold[5],pillarPow*.86);
      px(sx,y,gold[6],1,1);
     }
    }

    // Overhead curved blessing canopy arch
    const archRx=mix(41,62,peak),archRy=mix(34,47,peak);
    const archCy=y-mix(62,67,peak);
    const crestY=archCy-archRy;

    if(peak>.08){
     radialGlow(x,crestY+4,26,18,'rgba(252,246,204,0.38)','rgba(239,169,69,0.14)',peak*.48*out);
    }

    // Sleek tapered golden canopy curve (bright cream-gold apex -> broken 1px amber tips)
    const segs=48;
    for(let i=0;i<segs;i++){
     const u0=i/segs,u1=(i+1)/segs;
     const a0=mix(Math.PI+.20,tau-.20,u0),a1=mix(Math.PI+.20,tau-.20,u1);
     const midU=(u0+u1)*.5;
     const cw=1-Math.abs(midU-.5)*2;
     const threshold=mix(.72,.24,peak);
     if(cw<threshold&&rnd(i,7)>.55+peak*.35)continue;
     const p0=at(x,archCy,archRx,archRy,a0),p1=at(x,archCy,archRx,archRy,a1);
     const colIdx=cw>.78&&peak>.42?6:cw>.50?5:cw>.26?4:2;
     const a=presence*(.18+.82*Math.pow(cw,.85))*(.62+.38*peak);
     line(p0,p1,gold[colIdx],a,cw>.76&&peak>.55?2:1);
    }

    // Apex 4-point star crest (hollow diamond in Anticipation/Dissipation, tall sharp star in Peak)
    if(peak>.28){
     const crx=Math.round(mix(3,5,peak)),cry=Math.round(mix(4,7.5,peak));
     diamondCrest(x,crestY,crx,cry,gold[4],gold[6],presence,false,2);
     px(x-crx-4,crestY,gold[5],1,1);
     px(x+crx+4,crestY,gold[5],1,1);
    }else{
     diamondCrest(x,crestY,3,3,gold[4],gold[6],presence*.92,true);
    }

    // Descending blessing motes & whisper-thin vertical light threads
    const dropCount=14;
    const dropLife=ease(step(t,.24,.46))*fade(t,.76,.98);
    if(dropLife>.01){
     const lateFade=fade(t,.56,.80);
     for(let i=0;i<dropCount;i++){
      const keepLate=i===3||i===6||i===10;
      const vis=keepLate?dropLife*(.48+.52*lateFade):dropLife*lateFade;
      if(vis<=.03)continue;
      const span=mix(-.82,.82,(i+.3)/(dropCount-.4));
      const angle=-Math.PI*.5+span*(Math.PI*.38);
      const anchor=at(x,archCy,archRx,archRy,angle);
      const flankBonus=Math.abs(span)>.35?10:0;
      const baseLen=12+rnd(i,11)*44+flankBonus;
      const drift=step(t,.32,.92)*(9+rnd(i,13)*15);
      const dropY=Math.min(y-7,anchor[1]+baseLen*(.45+.55*surge)+drift);
      const dx=anchor[0];
      if(dropY<=anchor[1]+3)continue;

      // Short soft floating tail (10-20px at Peak, 7-11px in Dissipation) fading upward
      const tailLen=mix(7+rnd(i,17)*4,10+rnd(i,17)*10,lateFade);
      const threadTop=Math.max(anchor[1]+4,dropY-tailLen);
      const mid1=mix(threadTop,dropY-1,.42),mid2=mix(threadTop,dropY-1,.74);
      line([dx,threadTop],[dx,mid1],gold[1],vis*.24);
      line([dx,mid1],[dx,mid2],gold[3],vis*.48);
      line([dx,mid2],[dx,dropY-1],gold[5],vis*.80);

      // Glowing lantern-drop mote
      const big=i%3===1&&lateFade>.30;
      dot(dx,dropY,big?2.2:1.2,gold[3],vis*.24);
      px(dx,dropY-1,gold[4],1,3);
      px(dx,dropY,gold[5],1,big?3:2);
      px(dx,dropY,gold[6],1,1);
      if(big&&rnd(i,19)>.5)spark(dx,dropY,2,gold,vis*.62);
     }
    }

    // Ambient floating golden sparkles & dust motes inside the blessing dome
    for(let i=0;i<22;i++){
     const sx=x+(rnd(i,2)-.5)*mix(74,106,peak);
     const baseY=y-14-rnd(i,3)*74;
     const sy=baseY-t*8*(.4+rnd(i,4)*.6);
     if(sy<crestY+5||sy>y-3)continue;
     const twinkle=.35+.65*Math.abs(Math.sin(t*11+i*1.7));
     const a=presence*twinkle*(i%3===0?.88:.55);
     if(i%6===0)spark(sx,sy,1+(peak>.45&&i%12===0?1:0),gold,a);
     else px(sx,sy,gold[i%2?5:4],1,1);
    }

    // Back half of floor halo ring
    const ringRx=mix(29,44,peak)*(1-.08*(1-out));
    const ringRy=mix(5.0,7.0,peak);
    const ringCy=y+1;
    arc(x,ringCy,ringRx,ringRy,Math.PI,tau,gold[3],presence*(.62+.28*peak),1);
    if(peak>.30)arc(x,ringCy,ringRx,ringRy,Math.PI,tau,gold[5],presence*peak*.72,1);

    // Back cardinal diamond crest (clearly visible behind mage at Peak)
    const cardRx=peak>.35?5:3,cardRy=peak>.35?3:2;
    diamondCrest(x,ringCy-ringRy,cardRx,cardRy,gold[4],gold[6],presence*(.65+.35*peak),peak<.25,peak>.35?1:0,peak>=.25);

    // Blessed mage centered inside the floor ring


    // Front half of floor halo ring
    arc(x,ringCy,ringRx,ringRy,0,Math.PI,gold[3],presence*(.74+.26*peak),peak>.45?2:1);
    arc(x,ringCy,ringRx,ringRy,0,Math.PI,gold[6],presence*(.42+.50*peak),1);

    // Left, right, and front cardinal diamond rune crests with dark inner eyelets at Peak
    const nLen=peak>.35?2:0;
    diamondCrest(x-ringRx,ringCy,cardRx+1,cardRy,gold[4],gold[6],presence*(.80+.20*peak),peak<.25,nLen,peak>=.25);
    diamondCrest(x+ringRx,ringCy,cardRx+1,cardRy,gold[4],gold[6],presence*(.80+.20*peak),peak<.25,nLen,peak>=.25);
    diamondCrest(x,ringCy+ringRy,cardRx+1,cardRy+1,gold[4],gold[6],presence*(.88+.12*peak),peak<.25,nLen,peak>=.25);

    // Fine perimeter sparkles lifting from the floor ring at peak
    if(peak>.12){
     for(let i=0;i<10;i++){
      const a=rnd(i,23)*tau+t*1.2;
      const p=at(x,ringCy,ringRx*(.85+rnd(i,29)*.25),ringRy,a);
      const lift=rnd(i,31)*11*peak;
      px(p[0],p[1]-lift,gold[i%2?6:5],1,1);
     }
    }
   }

   SpecialPreview.register('bless',{draw,poses:[.18,.50,.82],ms:1650});
  })();
}
