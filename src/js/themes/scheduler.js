
/* Shared animation scheduler; only the selected theme owns full-size canvas buffers. */
window.forestAnimation = (() => {
 const jobs=[]; let raf=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const effectsAllowed=()=>!reduced.matches&&!document.body.classList.contains('no-anim')&&!document.body.classList.contains('custom-bg');
 function release(j){for(const c of j.canvases){if(c.width!==1)c.width=1;if(c.height!==1)c.height=1;}j.allocated=false;}
 function ensureSize(j){
   const size=innerWidth+'x'+innerHeight+'@'+(devicePixelRatio||1)+(j.sizeKey?'#'+j.sizeKey():'');
   if(j.allocated&&j.size===size)return;
   j.resize();j.size=size;j.allocated=true;
 }
 function schedule(){
   if(jobs.some(j=>j.active)){if(!raf)raf=requestAnimationFrame(tick);}
   else if(raf){cancelAnimationFrame(raf);raf=0;}
 }
 function sync(){
   const allowed=effectsAllowed();
   for(const j of jobs){
     const selected=allowed&&j.enabled(),active=selected&&!document.hidden;
     if(j.active&&!active)j.clear();
     if(!selected&&j.allocated)release(j);
     j.active=active;
   }
   // Release outgoing theme buffers before allocating incoming ones.
   for(const j of jobs)if(j.active)ensureSize(j);
   schedule();
 }
 function tick(now){raf=0;try{for(const j of jobs)if(j.active){try{j.draw(now);}catch(error){console.error("Animation layer failed",error);}}}finally{schedule();}}
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
 window.addEventListener('resize',sync,{passive:true});
 return {add(enabled,draw,clear,resize,canvases,sizeKey=null){
   const j={enabled,draw,clear,resize,canvases,sizeKey,active:false,allocated:false,size:null};
   release(j);jobs.push(j);sync();
 },dpr(w,h){return Math.min(devicePixelRatio||1,2,Math.sqrt(8294400/Math.max(1,w*h)));}};
})();
