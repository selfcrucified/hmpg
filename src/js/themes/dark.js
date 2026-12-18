
(()=>{
const c=document.getElementById('darkNight'),g=c.getContext('2d');if(!g)return;
const W=1648,H=928;let w,h,d,s,x,y,last=0,clock=0,prev=0,mouse=null,rings=[],lastRing=-10,nextBird=12,nextFlash=55,bird=-100,flash=-100;
const active=()=>!['theme2-active','theme3-active','theme4-active','theme5-active','theme6-active','theme7-active'].some(k=>document.body.classList.contains(k));
function resize(){w=innerWidth;h=innerHeight;d=forestAnimation.dpr(w,h);c.width=Math.round(w*d);c.height=Math.round(h*d);s=Math.max(w/W,h/H);x=(w-W*s)/2;y=(h-H*s)/2;}
addEventListener('pointermove',e=>{if(!active()||!s||c.width===1)return;const a=(e.clientX-x)/s,b=(e.clientY-y)/s;mouse={x:a,y:b,t:clock};if(b>660&&b<850&&a>430&&clock-lastRing>.22){rings.push({x:a,y:b,t:clock});lastRing=clock;}},{passive:true});
addEventListener('blur',()=>mouse=null);document.addEventListener('pointerleave',()=>mouse=null);
function clear(){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);prev=0;mouse=null;rings=[];}
function glow(a,b,rx,ry,alpha,black=false){g.save();g.translate(a,b);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1);const v=black?'0,0,0':'190,190,190';q.addColorStop(0,`rgba(${v},${alpha})`);q.addColorStop(.55,`rgba(${v},${alpha*.55})`);q.addColorStop(1,`rgba(${v},0)`);g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();}
function draw(now){if(now-last<33)return;last=now;clock+=prev?Math.min(.1,(now-prev)/1000):0;prev=now;const t=clock;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(d*s,0,0,d*s,d*x,d*y);const dim=1-Math.max(0,Math.min(1,parseFloat(document.documentElement.style.getPropertyValue('--bg-dim'))||0));g.globalAlpha=dim;
// Moon cloud shadows, in image coordinates.
for(let i=0;i<3;i++){const a=790+Math.sin(t*.035+i*2.1)*220;glow(a,130+i*25,155,39,.25+.08*Math.sin(t*.12+i),true);}
if(!document.body.classList.contains('no-fog'))for(let i=0;i<12;i++){let a=230+i*112+Math.sin(t*.07+i*2)*95,b=480+(i%4)*52+Math.sin(t*.09+i)*12;let alpha=.07+(i%3)*.025;if(mouse&&t-mouse.t<2){const dx=a-mouse.x,dy=b-mouse.y,dist=Math.hypot(dx,dy);if(dist<210){const f=(1-dist/210)*(1-Math.min(1,(t-mouse.t)/2));a+=dx/(dist||1)*80*f;b+=dy/(dist||1)*25*f;alpha*=1-.65*f;}}glow(a,b,220,25+(i%3)*10,alpha);}
// Lake mask follows shoreline, excluding foreground rocks.
g.save();g.beginPath();g.moveTo(250,650);g.lineTo(1120,630);g.lineTo(1648,652);g.lineTo(1648,928);g.lineTo(920,928);g.lineTo(860,865);g.lineTo(650,845);g.lineTo(450,760);g.closePath();g.clip();
for(let i=0;i<32;i++){const b=655+i*7.5,a=790+Math.sin(i*4.7+t*.7)*(18+i*1.5);g.strokeStyle=`rgba(220,220,220,${.025+.045*(1+Math.sin(t*1.3+i*2))/2})`;g.lineWidth=1.1;g.beginPath();g.moveTo(a-12-i*.6,b);g.lineTo(a+12+i*.6,b);g.stroke();}
rings=rings.filter(r=>t-r.t<2.2);for(const r of rings){const age=t-r.t;g.strokeStyle=`rgba(210,210,210,${.16*(1-age/2.2)})`;g.lineWidth=1;g.beginPath();g.ellipse(r.x,r.y,2+age*37,1+age*8,0,0,Math.PI*2);g.stroke();}g.restore();
if(t>=nextBird){bird=t;nextBird=t+40+Math.random()*50;}if(bird>=0 && -24+(t-bird)*65-4*22<=W+24){for(let i=0;i<5;i++){const a=-24+(t-bird)*65-i*22,b=155+Math.sin(i*2)*18+Math.sin(t*.5+i)*6;const flap=3+Math.sin(t*8+i)*6;g.strokeStyle='rgba(9,9,9,.85)';g.lineWidth=2;g.beginPath();g.moveTo(a-9,b-flap);g.quadraticCurveTo(a-4,b-5,a,b);g.quadraticCurveTo(a+4,b-5,a+9,b-flap);g.stroke();}}
if(t>=nextFlash){flash=t;nextFlash=t+65+Math.random()*90;}const f=t-flash;if(f<1.1)glow(1180,235,350,100,.18*Math.exp(-f*4)*( .6+.4*Math.cos(f*24)));
}
forestAnimation.add(active,draw,clear,resize,[c]);
})();
