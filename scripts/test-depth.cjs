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
  let transform=[1,0,0,1,0,0],level=0,positions=[];
  const on=(name,fn)=>(events[name]??=[]).push(fn);
  const emit=(name,event={})=>(events[name]||[]).forEach(fn=>fn(event));
  let seed=3814;
  const math=Object.create(Math);
  math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  const k=Math.max(width/1672,height/941);
  const ox=(width-1672*k)*(height>width?.72:.5),oy=(height-941*k)*.5;
  const ctx={
    clearRect(){clears++},setTransform(...a){transform=a},
    createLinearGradient(){return{addColorStop(){}}},
    fill(){draws++},stroke(){},beginPath(){},closePath(){},
    moveTo(){},lineTo(){},bezierCurveTo(){fishPaths++},
    ellipse(){bubbleArcs++},arc(){},save(){level++},restore(){level--},
    translate(x,y){if(level===2)positions.push({x:x*k+ox,y:y*k+oy});},
    scale(){},rotate(){}
  };
  const canvas={width:300,height:150,getContext:()=>ctx};
  const media={
    '(prefers-reduced-motion: reduce)':{matches:false,addEventListener(_,cb){listeners.reduced=cb;}},
    '(orientation: portrait)':{matches:height>width}
  };
  const document={hidden:false,body:{classList:{contains:x=>classes.has(x)}},
    addEventListener:on,getElementById:()=>canvas};
  const sandbox={document,innerWidth:width,innerHeight:height,devicePixelRatio:2,
    matchMedia:q=>media[q],requestAnimationFrame:cb=>{frames.set(++seq,cb);return seq},
    cancelAnimationFrame:id=>frames.delete(id),MutationObserver:class{constructor(cb){listeners.mutate=cb}observe(){}},
    addEventListener:on,Math:math,console};
  sandbox.window=sandbox;
  vm.createContext(sandbox);vm.runInContext(scheduler,sandbox);vm.runInContext(effect,sandbox);
  assert.deepEqual([canvas.width,canvas.height],[1,1]);
  assert.equal(frames.size,0);
  classes.add('theme7-active');listeners.mutate();
  assert.deepEqual([canvas.width,canvas.height],[width,height]);assert.equal(transform[0],1);
  assert.equal(frames.size,1);
  let previous=null,scare=null,tested=false;
  for(let t=0;t<90000;t+=50){
    positions=[];
    const cb=frames.values().next().value;frames.clear();cb(t);
    assert.equal(frames.size,1);
    const pos=positions.length===1?positions[0]:null;
    if(!scare&&!tested&&pos&&previous&&pos.x>width*.32&&pos.x<width*.68){
      const dir=Math.sign(pos.x-previous.x);
      if(dir){
        scare={t,dir,x:pos.x,y:pos.y};
        emit('pointermove',{pointerType:'mouse',clientX:pos.x+dir*35,clientY:pos.y});
      }
    }else if(scare&&!tested&&t-scare.t>=600){
      assert(pos,'Frightened fish is still visible');
      assert((pos.x-scare.x)*scare.dir < -35,'Fish reverses and flees from a pointer in its path');
      tested=true;emit('pointerout',{relatedTarget:null});
    }
    previous=pos;
  }
  assert(tested,'A fish was startled in each viewport');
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
  document.hidden=true;emit("visibilitychange");assert.equal(frames.size,0);
  document.hidden=false;emit("visibilitychange");assert.equal(frames.size,1);
  classes.delete('theme7-active');classes.add('theme6-active');listeners.mutate();
  assert.equal(canvas.width,1);assert.equal(frames.size,0);
  assert.equal(draws,old);assert(clears>0);
  console.log('Depth OK '+width+'x'+height+' (rays, bubbles, fish, pointer escape, resize, lifecycle)');
}
