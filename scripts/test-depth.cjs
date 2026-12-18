/* Dependency-free regression: the depth layer follows the shared scheduler,
   maps to the cover crop, and never draws while other themes are active. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const scheduler=fs.readFileSync('src/js/themes/scheduler.js','utf8');
const effect=fs.readFileSync('src/js/themes/depth.js','utf8');
for(const [width,height] of [[1920,1080],[390,844],[2560,1440]]){
  const events={},classes=new Set(),frames=new Map(),listeners={};
  let seq=0,draws=0,clears=0,bubbleArcs=0,fishPaths=0;
  let transform=[1,0,0,1,0,0];
  const ctx={
    clearRect(){clears++},setTransform(...a){transform=a},
    createLinearGradient(){return{addColorStop(){}}},
    fill(){draws++},stroke(){},beginPath(){},closePath(){},
    moveTo(){},lineTo(){},bezierCurveTo(){fishPaths++},
    ellipse(){bubbleArcs++},arc(){},save(){},restore(){},translate(){},scale(){}
  };
  const canvas={width:300,height:150,getContext:()=>ctx};
  const media={
    '(prefers-reduced-motion: reduce)':{matches:false,addEventListener(_,cb){listeners.reduced=cb;}},
    '(orientation: portrait)':{matches:height>width}
  };
  const document={hidden:false,body:{classList:{contains:x=>classes.has(x)}},
    addEventListener:(name,fn)=>events[name]=fn,getElementById:()=>canvas};
  const sandbox={document,innerWidth:width,innerHeight:height,devicePixelRatio:2,
    matchMedia:q=>media[q],requestAnimationFrame:cb=>{frames.set(++seq,cb);return seq},
    cancelAnimationFrame:id=>frames.delete(id),MutationObserver:class{constructor(cb){listeners.mutate=cb}observe(){}},
    addEventListener:(n,fn)=>events[n]=fn,console};
  sandbox.window=sandbox;
  vm.createContext(sandbox);vm.runInContext(scheduler,sandbox);vm.runInContext(effect,sandbox);
  assert.deepEqual([canvas.width,canvas.height],[1,1]);
  assert.equal(frames.size,0);
  classes.add('theme7-active');listeners.mutate();
  assert.deepEqual([canvas.width,canvas.height],[width,height]);assert.equal(transform[0],1);
  assert.equal(frames.size,1);
  for(let t=0;t<90000;t+=50){
    const cb=frames.values().next().value;frames.clear();cb(t);
    assert.equal(frames.size,1);
  }
  assert(draws>1000);assert(bubbleArcs>100);assert(fishPaths>50);
  const old=draws;
  for(const name of ['no-anim','custom-bg']){
    classes.add(name);listeners.mutate();
    assert.deepEqual([canvas.width,canvas.height],[1,1]);assert.equal(frames.size,0);
    classes.delete(name);listeners.mutate();
    assert.deepEqual([canvas.width,canvas.height],[width,height]);assert.equal(frames.size,1);
  }
  media['(prefers-reduced-motion: reduce)'].matches=true;listeners.reduced();
  assert.equal(canvas.width,1);assert.equal(frames.size,0);
  media['(prefers-reduced-motion: reduce)'].matches=false;listeners.reduced();
  document.hidden=true;events.visibilitychange();assert.equal(frames.size,0);
  document.hidden=false;events.visibilitychange();assert.equal(frames.size,1);
  classes.delete('theme7-active');classes.add('theme6-active');listeners.mutate();
  assert.equal(canvas.width,1);assert.equal(frames.size,0);
  assert.equal(draws,old);assert(clears>0);
  console.log('Depth OK '+width+'x'+height+' (rays, bubbles, fish, resize, lifecycle)');
}
