
/* Theme 1: drifting fog disturbed by pointer; themes 3/4: soft moving canopy shadows. */
(()=>{
 const canvas=document.getElementById('ambientAtmosphere');
 const ctx=canvas&&canvas.getContext('2d');if(!ctx)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let w=0,h=0,last=0;
 const shadowPatches=Array.from({length:15},(_,i)=>({
   x:.18+(i%5)*.155,y:.67+Math.floor(i/5)*.092,
   rx:.055+(i%4)*.017,ry:.014+(i%3)*.007,
   phase:i*2.13,alpha:.036+(i%4)*.011
 }));
 function resize(){w=innerWidth;h=innerHeight;const dpr=document.body.classList.contains('theme4-active')?Math.min(1,forestAnimation.dpr(w,h)*.5):forestAnimation.dpr(w,h);
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
   ctx.setTransform(dpr,0,0,dpr,0,0);}
 function canopy(t,isGreen){
   ctx.save();ctx.globalCompositeOperation='multiply';
   for(const p of shadowPatches){
     const drift=Math.sin(t*.09+p.phase)*.009;
     const x=w*(p.x+drift),y=h*(p.y+.003*Math.cos(t*.07+p.phase));
     const rx=w*p.rx,ry=h*p.ry;
     ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*.07+p.phase)*.045);ctx.scale(rx,ry);
     const grad=ctx.createRadialGradient(0,0,.05,0,0,1);
     const opacity=p.alpha*(.78+.22*Math.sin(t*.13+p.phase));
     const rgb=isGreen?'33,49,22':'65,49,31';
     grad.addColorStop(0,'rgba('+rgb+','+opacity+')');
     grad.addColorStop(.55,'rgba('+rgb+','+(opacity*.50)+')');
     grad.addColorStop(1,'rgba('+rgb+',0)');
     ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
   }
   ctx.restore();
 }
 function frame(now){
   if(now-last<50)return;last=now;
   if(document.hidden||reduced.matches||document.body.classList.contains('no-anim')||
      document.body.classList.contains('custom-bg')){ctx.clearRect(0,0,w,h);return;}
   const body=document.body;
   const theme3=body.classList.contains('theme3-active');
   const theme4=body.classList.contains('theme4-active');
   ctx.clearRect(0,0,w,h);
   
   if(theme3||theme4)canopy(now*.001,theme4);
 }
 forestAnimation.add(()=>{const c=document.body.classList;return c.contains('theme3-active')||c.contains('theme4-active');},frame,()=>ctx.clearRect(0,0,w,h),resize,[canvas],()=>document.body.classList.contains('theme4-active')?'forest':'morning');
})();
