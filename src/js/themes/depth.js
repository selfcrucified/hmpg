/* DEPTH: soft scattered light, occasional fish and air from the wreck.
   All coordinates use the actual artwork and its CSS cover crop. */
(() => {
  const c = document.getElementById("depthWater");
  const ctx = c && c.getContext("2d");
  if (!ctx || !window.forestAnimation) return;
  const W = 1672, H = 941;
  const R = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;
  const sources = [[.672,.51], [.718,.54], [.80,.60]];
  const beams = [
    {x:.44, end:.31, spread:62, phase:1.9, alpha:.030},
    {x:.49, end:.46, spread:37, phase:4.7, alpha:.046},
    {x:.55, end:.61, spread:65, phase:.3, alpha:.032},
    {x:.62, end:.72, spread:43, phase:2.8, alpha:.022}
  ];
  let w=0,h=0,k=1,ox=0,oy=0,last=0,clock=0,nextBubble=2,nextFish=R(5,12);
  let bubbles=[],fish=[];
  // Track the actual viewport pointer: cover-cropped artwork uses separate coordinates.
  let pointerX=NaN,pointerY=NaN;
  function forgetPointer(){pointerX=pointerY=NaN;}
  addEventListener("pointermove",e=>{
    if(e.pointerType==="touch")return;
    pointerX=e.clientX;pointerY=e.clientY;
  },{passive:true});
  addEventListener("pointerout",e=>{if(!e.relatedTarget)forgetPointer();},{passive:true});
  addEventListener("blur",forgetPointer);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)forgetPointer();});

  function clear(){
    ctx.clearRect(0,0,w,h);
    last=0;
    clock=0;
    nextBubble=R(1,3);
    nextFish=R(5,12);
    bubbles=[];fish=[];
  }
  function resize(){
    w=innerWidth;h=innerHeight;k=Math.max(w/W,h/H);
    ox=(w-W*k)*(matchMedia("(orientation: portrait)").matches ? .72 : .5);
    oy=(h-H*k)*.5;
    // The effect is intentionally soft; a 1x canvas suffices even on retina.
    const d=Math.min(1,forestAnimation.dpr(w,h));
    c.width=Math.max(1,Math.round(w*d));c.height=Math.max(1,Math.round(h*d));
    ctx.setTransform(d,0,0,d,0,0);
    clear();
  }
  function light(){
    for(const b of beams){
      const sway=Math.sin(clock*.16+b.phase)*30;
      const x=b.x*W+Math.sin(clock*.11+b.phase)*18, end=b.end*W+sway;
      const len=H*(.51+.08*Math.sin(clock*.13+b.phase));
      const a=b.alpha*(.70+.30*Math.sin(clock*.25+b.phase));
      const g=ctx.createLinearGradient(x,0,end,len);
      g.addColorStop(0,"rgba(150,207,225,"+a+")");
      g.addColorStop(.28,"rgba(120,186,211,"+a*.78+")");
      g.addColorStop(1,"rgba(86,162,183,0)");
      ctx.fillStyle=g;
      // A few nested translucent cones produce a soft edge without blur filters.
      for(const scale of [1,.68,.34]){
        ctx.beginPath();
        ctx.moveTo(x-7*scale,0);ctx.lineTo(x+7*scale,0);
        ctx.lineTo(end+b.spread*scale,len);ctx.lineTo(end-b.spread*scale,len);
        ctx.closePath();ctx.fill();
      }
    }
  }
  function spawnBubbles(){
    // Prefer a vent visible in the current cover crop, including portrait.
    const visible=sources.filter(([x])=>x*W*k+ox>5&&x*W*k+ox<w-5);
    const pool=visible.length?visible:sources;
    const [sx,sy]=pool[Math.floor(R(0,pool.length))];
    for(let i=0,n=Math.floor(R(3,8));i<n&&bubbles.length<36;i++){
      bubbles.push({x:sx*W+R(-10,10),y:sy*H+R(-5,5),
        r:R(1.1,3.8),age:-i*R(.12,.42),life:R(7,13),
        v:R(24,43),phase:R(0,TAU),drift:R(4,11)});
    }
  }
  function drawBubbles(dt){
    if(clock>=nextBubble){spawnBubbles();nextBubble=clock+R(8,19);}
    for(let i=bubbles.length-1;i>=0;i--){
      const b=bubbles[i];b.age+=dt;
      if(b.age<0)continue;
      if(b.age>b.life||b.y<-10){bubbles.splice(i,1);continue;}
      b.x+=Math.sin(clock*1.6+b.phase)*b.drift*dt;
      b.y-=b.v*dt;
      const t=b.age/b.life, a=.32*Math.min(1,b.age*.8,(1-t)*5);
      const r=b.r*(1+t*.32);
      ctx.strokeStyle="rgba(136,194,215,"+a+")";ctx.lineWidth=.85;
      ctx.beginPath();ctx.ellipse(b.x,b.y,r,r*1.12,-.15,0,TAU);ctx.stroke();
      ctx.strokeStyle="rgba(199,234,242,"+a*.60+")";ctx.lineWidth=.65;
      ctx.beginPath();ctx.arc(b.x-.3,b.y-.3,r*.73,3.65,4.7);ctx.stroke();
    }
  }
  function spawnFish(){
    const dir=Math.random()<.5?1:-1;
    const y=R(.30,.66)*H;
    // Occasionally a second, more distant fish follows; never a constant shoal.
    const n=Math.random()<.20?2:1;
    const left=-ox/k,right=(w-ox)/k;
    for(let i=0;i<n;i++){
      const len=R(28,52)*(i ? .72 : 1);
      const v=R(30,52);
      fish.push({x:dir===1?left-75-i*65:right+75+i*65,y:y+i*R(19,34),
        dir,len,v,vx:dir*v,vy:0,flightX:dir,flightY:0,fear:0,
        phase:R(0,TAU),tailPhase:R(0,TAU),alpha:R(.42,.66)});
    }
  }
  function drawFish(dt){
    if(clock>=nextFish){if(fish.length===0)spawnFish();nextFish=clock+R(28,60);}
    const left=-ox/k,right=(w-ox)/k;
    for(let i=fish.length-1;i>=0;i--){
      const f=fish[i];
      f.fear=Math.max(0,f.fear-dt);
      const dx=f.x-(pointerX-ox)/k,dy=f.y-(pointerY-oy)/k;
      const distance=Math.hypot(dx,dy);
      // A nearby pointer startles fish, even if it is stationary. Travel away
      // from it, kick the tail faster, then gently settle into a new course.
      if(distance*k<125+f.len*k*.4){
        const awayX=distance>1?dx/distance:f.dir;
        const awayY=distance>1?dy/distance:0;
        f.fear=1.15;
        if(Math.abs(awayX)>.18)f.dir=Math.sign(awayX);
        f.flightX=f.dir*Math.max(.48,Math.abs(awayX));
        f.flightY=awayY*.72;
      }
      const panic=Math.min(1,f.fear/.65);
      const escapeSpeed=Math.max(f.v*4.8,210/k);
      const targetX=f.dir*f.v*(1-panic)+f.flightX*escapeSpeed*panic;
      const targetY=f.flightY*escapeSpeed*panic;
      const ease=1-Math.exp(-dt*(panic?12:3));
      f.vx+=(targetX-f.vx)*ease;f.vy+=(targetY-f.vy)*ease;
      f.x+=f.vx*dt;f.y+=f.vy*dt;
      const top=-oy/k+20,bottom=(h-oy)/k-20;
      if(f.y<top){f.y=top;f.vy=Math.max(0,f.vy);}
      if(f.y>bottom){f.y=bottom;f.vy=Math.min(0,f.vy);}
      if((f.x>right+160&&f.vx>0)||(f.x<left-160&&f.vx<0)){fish.splice(i,1);continue;}
      const bob=Math.sin(clock*.8+f.phase)*5;
      f.tailPhase=(f.tailPhase+dt*(5+panic*13))%TAU;
      const tail=Math.sin(f.tailPhase)*(.18+panic*.20);
      const facing=Math.abs(f.vx)>1?Math.sign(f.vx):f.dir;
      const tilt=Math.atan2(f.vy,Math.max(1,Math.abs(f.vx)))*facing;
      ctx.save();ctx.translate(f.x,f.y+bob);ctx.rotate(tilt);ctx.scale(facing*f.len,f.len);
      ctx.globalAlpha=f.alpha;
      ctx.fillStyle="#020e15";
      // Natural fish silhouette: tapered body, dorsal fin and moving tail.
      ctx.beginPath();
      ctx.moveTo(.48,0);ctx.bezierCurveTo(.29,-.13,-.09,-.18,-.34,-.037);
      ctx.lineTo(-.39,0);ctx.lineTo(-.34,.04);
      ctx.bezierCurveTo(-.05,.15,.29,.12,.48,0);ctx.fill();
      ctx.beginPath();ctx.moveTo(-.12,-.12);ctx.lineTo(-.01,-.24);ctx.lineTo(.12,-.13);ctx.fill();
      ctx.beginPath();ctx.moveTo(-.35,0);ctx.lineTo(-.63,-.17+tail*.22);
      ctx.lineTo(-.57,tail);ctx.lineTo(-.63,.17+tail*.22);ctx.closePath();ctx.fill();
      ctx.restore();
    }
  }
  function frame(now){
    if(last&&now-last<42)return; // ~24 fps; no unnecessary high-frequency drawing.
    const dt=last?Math.min(.10,(now-last)/1000):.042;
    last=now;clock+=dt;
    ctx.clearRect(0,0,w,h);
    ctx.save();ctx.translate(ox,oy);ctx.scale(k,k);
    light();drawFish(dt);drawBubbles(dt);
    ctx.restore();
  }
  forestAnimation.add(()=>document.body.classList.contains("theme7-active"),frame,clear,resize,[c]);
})();
