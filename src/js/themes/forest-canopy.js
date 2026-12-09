
/* Theme 4: slow-moving canopy gaps, atmospheric shafts and dappled grass.
   Screen-space geometry is anchored to the actual sun in the forest wallpaper. */
(() => {
  const canvas = document.getElementById('forestSunlight');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const beams = [
    [-.155, .70, .035, .085, .64],[-.105, .68, .030, .105, .78],
    [-.055, .69, .026, .12, .65],[.005, .69, .033, .13, .90],
    [.070, .70, .036, .11, .82],[.130, .70, .026, .095, .68],
    [.200, .68, .022, .075, .53]
  ];
  const spots = [
    [.37,.73,.12,.037,.53],[.46,.77,.16,.045,.72],[.56,.75,.18,.052,.82],
    [.66,.76,.13,.037,.60],[.43,.83,.18,.045,.45],[.59,.85,.15,.045,.48],
    [.30,.81,.12,.035,.36],[.72,.82,.11,.036,.37]
  ];
  let width=0,height=0,last=0,frame=0;
  function resize() {
    width=window.innerWidth; height=window.innerHeight;
    const dpr=Math.min(1,forestAnimation.dpr(width,height)*.5);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function draw(now) {

    if (now-last<50 || document.hidden || !document.body.classList.contains('theme4-active') ||
        document.body.classList.contains('custom-bg') || document.body.classList.contains('no-anim') || reduced.matches) return;
    last=now;
    ctx.clearRect(0,0,width,height);
    const t=now*.001;
    // The source of all rays stays inside the bright canopy opening.
    const scale=Math.max(width/3840,height/2160);
    const iw=3840*scale, ih=2160*scale;
    const sx=(width-iw)/2+iw*(.505+.003*Math.sin(t*.035));
    const sy=(height-ih)/2+ih*.135;
    const breath=.78+.13*Math.sin(t*.12)+.07*Math.sin(t*.047+1.8);
    // Diffuse illuminated air, visible only around the central clearing.
    let haze=ctx.createRadialGradient(width*.515,height*.41,0,width*.515,height*.44,width*.36);
    haze.addColorStop(0,`rgba(250,216,152,${.045*breath})`);
    haze.addColorStop(.42,`rgba(237,207,156,${.025*breath})`);
    haze.addColorStop(1,'rgba(230,195,140,0)');
    ctx.fillStyle=haze;ctx.fillRect(0,0,width,height);
    beams.forEach(([offset,endY,spread,drift,power],i)=>{
      const sway=Math.sin(t*(.075+i*.009)+i*1.8)*drift*width*.11;
      const x=width*(.505+offset)+sway;
      const y=height*endY;
      const w=width*spread;
      const pulse=Math.max(.2, .68+.23*Math.sin(t*(.12+i*.013)+i*1.7)+.09*Math.sin(t*.031+i));
      ctx.save();
      ctx.beginPath();ctx.moveTo(sx+width*(offset*.14),sy);
      ctx.lineTo(x-w,y);ctx.quadraticCurveTo(x,y+height*.018,x+w,y);
      ctx.closePath();ctx.clip();
      const grad=ctx.createLinearGradient(sx,sy,x,y);
      grad.addColorStop(0,'rgba(255,238,192,0)');
      grad.addColorStop(.22,`rgba(252,227,174,${.045*power*pulse*breath})`);
      grad.addColorStop(.66,`rgba(246,216,155,${.115*power*pulse*breath})`);
      grad.addColorStop(1,'rgba(246,216,155,0)');
      ctx.fillStyle=grad;ctx.fillRect(Math.min(sx,x)-w-40,sy,Math.abs(x-sx)+2*w+80,y-sy+30);
      ctx.restore();
    });
    // Sun flecks on the grass, very soft and slightly irregular, not neon circles.
    spots.forEach(([px,py,rx,ry,power],i)=>{
      const phase=t*(.095+i*.008)+i*2.11;
      const strength=Math.max(0, .42+.37*Math.sin(phase)+.19*Math.sin(phase*.37+1.2));
      const x=width*(px+.006*Math.sin(t*.052+i));
      const y=height*(py+.003*Math.cos(t*.046+i));
      ctx.save();ctx.translate(x,y);ctx.scale(width*rx,height*ry);
      const glow=ctx.createRadialGradient(0,0,.04,0,0,1);
      glow.addColorStop(0,`rgba(255,230,164,${.17*strength*power*breath})`);
      glow.addColorStop(.32,`rgba(246,215,139,${.09*strength*power*breath})`);
      glow.addColorStop(1,'rgba(239,210,145,0)');
      ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
    });
  }
  forestAnimation.add(()=>document.body.classList.contains('theme4-active'),draw,()=>ctx.clearRect(0,0,width,height),resize,[canvas]);
})();
