
/* Theme 4: sparse canopy leaves and sunlit forest motes; shared pointer gust field. */
(() => {
  const canvas=document.getElementById('forestParticles');
  const ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let w=0,h=0,last=0,leaves=[],motes=[];
  const rand=(a,b)=>a+Math.random()*(b-a);
  function makeLeaf(visible=true){
    const depth=rand(.45,1.5);
    return {x:rand(-30,w+30),y:visible?rand(-20,h+20):rand(-100,-15),
      size:rand(3.8,8.5)*depth,depth,angle:rand(0,Math.PI*2),
      spin:rand(-.012,.012),phase:rand(0,7),speed:rand(.18,.46)*depth,
      drift:rand(.15,.48),windX:0,windY:0,windSpin:0,
      color:['#263b20','#334c27','#4a582b','#556135','#273c2a','#6b6534'][Math.floor(rand(0,6))],
      alpha:rand(.42,.75)};
  }
  function makeMote(visible=true){return {x:rand(0,w),y:visible?rand(0,h):rand(-50,-5),
    radius:rand(.5,1.65),phase:rand(0,7),speed:rand(.045,.18),
    alpha:rand(.10,.35),windX:0,windY:0,windSpin:0};}
  function resize(){
    w=innerWidth;h=innerHeight;
    const dpr=forestAnimation.dpr(w,h);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    leaves=Array.from({length:Math.max(9,Math.min(19,Math.round(w/105)))},()=>makeLeaf());
    motes=Array.from({length:Math.max(24,Math.min(65,Math.round(w/25)))},()=>makeMote());
  }
  function paintLeaf(p){
    const camera=window.__atmospherePointer;
    ctx.save();ctx.translate(p.x+(camera?camera.x*p.depth*7:0),p.y+(camera?camera.y*p.depth*5:0));ctx.rotate(p.angle);
    ctx.globalAlpha=p.alpha;ctx.fillStyle=p.color;
    const r=p.size;
    ctx.beginPath();ctx.moveTo(0,-r);
    ctx.bezierCurveTo(r*.88,-r*.60,r*.70,r*.26,0,r*.84);
    ctx.bezierCurveTo(-r*.76,r*.30,-r*.87,-r*.55,0,-r);
    ctx.fill();ctx.strokeStyle='rgba(13,28,13,.23)';ctx.lineWidth=.45;
    ctx.beginPath();ctx.moveTo(0,-r*.76);ctx.lineTo(0,r*.73);ctx.stroke();
    ctx.restore();
  }
  function draw(now){

    if(now-last<32)return;
    const dt=Math.min(2,(now-last||32)/32);last=now;
    if(document.hidden||reduced.matches||!document.body.classList.contains('theme4-active')||
       document.body.classList.contains('custom-bg')||document.body.classList.contains('no-anim'))return;
    ctx.clearRect(0,0,w,h);
    const wind=window.__themeLeafWind;
    for(let i=0;i<motes.length;i++){
      const p=motes[i];p.phase+=.009*dt;
      if(wind)wind(p,dt*.55);
      p.windX*=.955;p.windY*=.955;
      p.x+=Math.sin(p.phase)*.13*dt+p.windX;
      p.y-=p.speed*dt-p.windY;
      if(p.y< -12||p.x< -30||p.x>w+30)motes[i]=makeMote(false),motes[i].y=h+rand(0,20);
      // Only particles in the broad sunlit opening catch the light.
      const light=Math.max(0,1-Math.abs(p.x/w-.53)*1.5);
      const twinkle=.70+.30*Math.sin(p.phase*1.9);
      ctx.globalAlpha=p.alpha*light*twinkle;
      ctx.fillStyle='#ffe6a6';ctx.beginPath();const camera=window.__atmospherePointer;
      ctx.arc(p.x+(camera?camera.x*2:0),p.y+(camera?camera.y*1.5:0),p.radius,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
    for(let i=0;i<leaves.length;i++){
      const p=leaves[i];p.phase+=.014*dt;
      if(wind)wind(p,dt);
      p.windX*=.965;p.windY*=.965;p.windSpin*=.94;
      p.x+=(Math.sin(p.phase)*p.drift+p.windX)*dt;
      p.y+=(p.speed+p.windY)*dt;
      p.angle+=(p.spin+p.windSpin)*dt;
      if(p.y>h+35||p.x< -55||p.x>w+55)leaves[i]=makeLeaf(false);
      else paintLeaf(p);
    }
    ctx.globalAlpha=1;
  }
  forestAnimation.add(()=>document.body.classList.contains('theme4-active'),draw,()=>ctx.clearRect(0,0,w,h),resize,[canvas]);
})();
