const {chromium,webkit}=require("playwright"),fs=require("fs"),http=require("http"),path=require("path"),assert=require("node:assert/strict");
const engine=process.env.ENGINE||"chromium",root=process.cwd();
const html=fs.readFileSync("index.html","utf8").replace("      window.refreshOne = scheduleWidgetRefresh(load, 60 * 1000);","      window.__qaOnePaint=paint; window.__qaOneFights=fightsFrom; window.refreshOne=()=>{};");
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
 if(f===root){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});return res.end(html);}
 if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 fs.readFile(f,(err,b)=>{if(err){res.writeHead(404);return res.end();}res.writeHead(200,{"Content-Type":({".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2",".ttf":"font/ttf"})[path.extname(f)]||"application/octet-stream"});res.end(b);});
});
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,browser=await ({chromium,webkit}[engine]).launch();
 const report=[];
 try{
  for(const [width,height] of [[1920,1080],[1280,800],[390,844]]){
   const ctx=await browser.newContext({viewport:{width,height}}),page=await ctx.newPage(),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await ctx.route("**/*",r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*"},body:"{}"}));
   await ctx.addInitScript(()=>{localStorage.setItem("wd_concert_prefs_v1",JSON.stringify({on:false}));const native=window.fetch.bind(window);window.fetch=(input,init)=>new URL(typeof input==="string"?input:input.url,location.href).origin===location.origin?native(input,init):Promise.resolve(new Response("{}",{status:503}));});
   await page.goto(origin,{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>typeof window.__qaOnePaint==="function");
   await page.evaluate(()=>{
    const card='<section><div><a href="/athletes/first-athlete/">WIN Split Decision (R3) SD (R3)</a><a href="/athletes/second-athlete/">Second Athlete</a></div><div><a href="/athletes/third-athlete/">No Contest NC</a><a href="/athletes/fourth-athlete/">No Contest NC</a></div></section>';
    const rows=window.__qaOneFights(card,"https://www.onefc.com/events/one-test/",Date.now()-86400000);
    window.__qaOnePaint(rows);document.querySelector(".compact-sports")?.classList.add("touch-revealed");
    // Open only via an actual pointer hover below; no direct panel API.
    document.getElementById("khl").hidden=false;document.getElementById("afisha").hidden=false;
    const box=document.getElementById("browserSearch");box.classList.add("search-active");box.style.setProperty("--search-reveal","1");
    document.body.classList.add("work");const floor=document.querySelector(".floor");floor.style.zIndex="75";
   });
   if(width>=1600){
     const geometry=await page.evaluate(()=>["khl","one","afisha"].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}}));
     assert(Math.abs(geometry[1].y-height/2)<1&&Math.abs(geometry[1].y-geometry[0].y-(geometry[2].y-geometry[1].y))<1&&geometry.every(g=>Math.abs(g.x-geometry[1].x)<1),JSON.stringify(geometry));
   }
   await page.locator(".one-tab").hover({timeout:5000});await page.waitForTimeout(500);
   const state=await page.evaluate(()=>{
    const panel=document.querySelector(".one-panel"),search=document.getElementById("browserSearch"),r=panel.getBoundingClientRect();
    const winner=panel.querySelector(".nm.win"),loser=panel.querySelector(".nm.lose");
    const x=Math.max(1,Math.min(innerWidth-2,r.left+r.width/2)),y=Math.max(1,Math.min(innerHeight-2,r.top+r.height/2));
    const hit=document.elementFromPoint(x,y);
    const floor=document.querySelector(".floor");const ordinary=["#pageTimer","#cal","#jam",".wx-wrap","#uav",".task-hot"].map(sel=>getComputedStyle(document.querySelector(sel)).pointerEvents);
    return {floor:getComputedStyle(floor).visibility,ordinary,sport:document.body.classList.contains("sport-open"),search:getComputedStyle(search).pointerEvents,visibility:getComputedStyle(search).visibility,hit:!!hit?.closest(".one-panel"),winner:winner?.textContent,loser:loser?.textContent,winColor:winner&&getComputedStyle(winner).color,loseColor:loser&&getComputedStyle(loser).color,neutral:panel.querySelectorAll("a")[1]?.querySelectorAll(".win,.lose").length,labels:[...panel.querySelectorAll(".sc")].map(x=>x.textContent)};
   });
   assert.equal(state.winner,"First Athlete");assert.equal(state.loser,"Second Athlete");assert.equal(state.winColor,"rgb(125, 255, 122)");assert.equal(state.loseColor,"rgb(255, 122, 122)");assert.equal(state.neutral,0);assert.deepEqual(state.labels,["SD R3","NC"]);assert(state.sport&&state.hit&&state.search==="none"&&state.visibility==="hidden"&&state.floor==="hidden"&&state.ordinary.every(x=>x==="none"),JSON.stringify(state));
   await page.evaluate(()=>window.hmpgPanels.close("one"));assert.equal(await page.evaluate(()=>document.body.classList.contains("sport-open")),false);
   assert.equal(await page.locator(".floor").evaluate(e=>getComputedStyle(e).visibility),"visible");
   await page.evaluate(()=>{window.__qaOnePaint([],"Источник недоступен");});assert.equal(await page.locator("#one").evaluate(e=>e.hidden),false);
   await page.mouse.move(width-5,height-5);await page.locator(".afisha-tab").hover({timeout:5000});await page.waitForTimeout(350);
   assert.equal(await page.evaluate(()=>window.hmpgPanels.isOpen("afisha")),true,"Afisha actual hover");
   assert.deepEqual(errors,[]);report.push({width,height,...state});await ctx.close();
  }
  console.log("SPORT_OVERLAY_REPORT",JSON.stringify({engine,report}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
