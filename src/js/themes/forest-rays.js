
/* Forest theme animations: sun rays + swaying leaves */
(() => {
  const rays = document.getElementById("sunRays");
  const leaves = document.getElementById("leafCanvas");
  if (!rays || !leaves) return;
  const rctx = rays.getContext("2d");
  const lctx = leaves.getContext("2d");
  if (!rctx || !lctx) return;
  let rw = 0, rh = 0, lw = 0, lh = 0;
  const leafData = [];

  function resize() {
    const dpr = Math.min(window.forestAnimation.dpr(innerWidth, innerHeight), 1.5);
    rw = innerWidth; rh = innerHeight;
    rays.width = Math.round(rw * dpr); rays.height = Math.round(rh * dpr);
    rays.style.width = rw + "px"; rays.style.height = rh + "px";
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lw = innerWidth; lh = innerHeight;
    leaves.width = Math.round(lw * dpr); leaves.height = Math.round(lh * dpr);
    leaves.style.width = lw + "px"; leaves.style.height = lh + "px";
    lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initLeaves() {
    leafData.length = 0;
    const count = Math.max(12, Math.min(28, Math.round(lw / 60)));
    for (let i = 0; i < count; i++) {
      leafData.push({
        x: Math.random() * lw,
        y: Math.random() * lh,
        size: 4 + Math.random() * 6,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.008,
        sway: 0.4 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.15 + Math.random() * 0.25,
        color: ["#c9a227","#d4a84b","#b8860b","#daa520","#cd853f"][Math.floor(Math.random() * 5)]
      });
    }
  }

  // Theme 3: gentle, coherent shafts from the sun in the actual wallpaper.
  function drawRays(now) {
    rctx.clearRect(0, 0, rw, rh);
    const t = now * 0.001;
    const sx = rw * 0.735, sy = rh * 0.205;
    const breath = 0.83 + 0.11 * Math.sin(t * 0.105) + 0.06 * Math.sin(t * 0.047 + 1.7);
    rctx.save();
    rctx.globalCompositeOperation = 'screen';
    const beams = [
      [-.34,.76,.038,.50],[-.27,.80,.044,.70],[-.20,.83,.040,.82],
      [-.13,.79,.036,.73],[-.07,.74,.032,.56],[.005,.69,.027,.37]
    ];
    beams.forEach(([dx,dy,spread,power],i) => {
      const sway = Math.sin(t*(.075+i*.008)+i*1.31)*rw*.004;
      const ex = sx + dx*rw + sway, ey = dy*rh;
      const half = spread*rw;
      const pulse = Math.max(.35,.80+.15*Math.sin(t*(.11+i*.012)+i*1.8));
      rctx.save();
      rctx.beginPath();
      rctx.moveTo(sx,sy);
      rctx.lineTo(ex-half,ey);
      rctx.quadraticCurveTo(ex,ey+rh*.025,ex+half,ey);
      rctx.closePath();
      rctx.clip();
      const along = rctx.createLinearGradient(sx,sy,ex,ey);
      along.addColorStop(0,'rgba(255,235,185,0)');
      along.addColorStop(.24,`rgba(255,232,181,${.023*power*pulse*breath})`);
      along.addColorStop(.63,`rgba(252,221,164,${.050*power*pulse*breath})`);
      along.addColorStop(1,'rgba(255,218,155,0)');
      rctx.fillStyle=along;
      rctx.fillRect(Math.min(sx,ex)-half-5,sy,Math.abs(sx-ex)+2*half+10,ey-sy+10);
      rctx.restore();
    });
    // Almost imperceptible ambient glow, centered on the photographed sun.
    const glow=rctx.createRadialGradient(sx,sy,0,sx,sy,rw*.20);
    glow.addColorStop(0,`rgba(255,237,188,${.032*breath})`);
    glow.addColorStop(.5,`rgba(255,225,170,${.012*breath})`);
    glow.addColorStop(1,'rgba(255,220,160,0)');
    rctx.fillStyle=glow;
    rctx.fillRect(sx-rw*.20,sy-rw*.20,rw*.40,rw*.40);
    rctx.restore();
  }

  function drawLeaf(l) {
    lctx.save();
    const camera=window.__atmospherePointer;
    lctx.translate(l.x+(camera?camera.x*l.size*.85:0), l.y+(camera?camera.y*l.size*.6:0));
    lctx.rotate(l.angle);
    lctx.fillStyle = l.color;
    lctx.globalAlpha = 0.7;
    lctx.beginPath();
    lctx.moveTo(0, -l.size);
    lctx.quadraticCurveTo(l.size * 0.6, -l.size * 0.2, l.size * 0.3, l.size * 0.5);
    lctx.quadraticCurveTo(0, l.size * 0.7, -l.size * 0.3, l.size * 0.4);
    lctx.quadraticCurveTo(-l.size * 0.6, -l.size * 0.2, 0, -l.size);
    lctx.fill();
    lctx.restore();
  }

  function animate() {
    if (document.body.classList.contains("theme3-active") && !document.hidden) drawRays(performance.now());
    lctx.clearRect(0, 0, lw, lh);
    const isTheme3 = document.body.classList.contains("theme3-active");
    if (isTheme3) {
      for (const l of leafData) {
        l.phase += 0.012;
        l.x += Math.sin(l.phase) * l.sway + Math.sin(performance.now()*.00012+l.y*.002)*.12;
        if (window.__themeLeafWind) window.__themeLeafWind(l);
        l.windX=(l.windX||0)*.965;
        l.windY=(l.windY||0)*.965;
        l.windSpin=(l.windSpin||0)*.94;
        l.x += l.windX;
        l.y += l.speed+l.windY;
        l.angle += l.spin+l.windSpin;
        if (l.y > lh + 20) { l.y = -20; l.x = Math.random() * lw; }
        if (l.x < -20) l.x = lw + 10;
        if (l.x > lw + 20) l.x = -10;
        drawLeaf(l);
      }
    }
  }

  function boot() {
    window.forestAnimation.add(() => document.body.classList.contains("theme3-active"), animate, () => {rctx.clearRect(0,0,rw,rh);lctx.clearRect(0,0,lw,lh);}, () => {resize();initLeaves();}, [rays,leaves]);
  }
  function checkVisibility() {
    const show = document.body.classList.contains("theme3-active") && !document.body.classList.contains("no-anim") && !document.body.classList.contains("custom-bg");
    rays.style.display = show ? "block" : "none";
    leaves.style.display = show ? "block" : "none";
  }
  const obs = new MutationObserver(checkVisibility);
  obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  checkVisibility();
  boot();
})();
