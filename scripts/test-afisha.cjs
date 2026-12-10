const {chromium,webkit,devices}=require("playwright"),fs=require("fs"),http=require("http"),path=require("path"),assert=require("node:assert/strict");
const engine=process.env.ENGINE||"chromium",live=process.env.LIVE==="1",root=process.cwd();
const mime={".html":"text/html; charset=utf-8",".webp":"image/webp",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{const p=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);return res.end()}fs.readFile(p===root?path.join(root,"index.html"):p,(e,b)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{"Content-Type":mime[path.extname(p===root?path.join(root,"index.html"):p)]||"application/octet-stream"});res.end(b)})});
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port;
 const browser=await ({chromium,webkit}[engine]).launch();const errors=[];let queries=0;
 try{
  const ctx=await browser.newContext({viewport:{width:1920,height:900}});const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));
  await ctx.route("**/*",r=>{const u=r.request().url();return u.startsWith(origin)||/^(blob:|data:)/.test(u)||live&&u==="https://spontanno.space/mcp"?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*"},contentType:"application/json",body:"{}"})});
  await ctx.addInitScript(({live})=>{
   localStorage.setItem("wd_concert_prefs_v1",localStorage.getItem("wd_concert_prefs_v1")||JSON.stringify({on:true,region:"spb",city:"",genre:"black",query:"",days:90}));
   const native=window.fetch.bind(window),fixtureDate=new Date(Date.now()+3*86400000).toISOString(),secondDate=new Date(Date.now()+4*86400000).toISOString();
   window.fetch=(input,init)=>{
    const url=new URL(typeof input==="string"?input:input.url,location.href);
    if(url.origin===location.origin)return native(input,init);
    if(url.hostname!=="spontanno.space")return Promise.resolve(new Response("{}",{status:503}));
    if(live)return native(input,init);
    const body=JSON.parse(init.body);window.__afishaRequests=(window.__afishaRequests||0)+1;
    const reply=result=>Promise.resolve(new Response(JSON.stringify({jsonrpc:"2.0",id:body.id,result}),{status:200,headers:{"Content-Type":"application/json"}}));
    if(body.method==="initialize")return reply({protocolVersion:"2025-03-26"});
    if(body.method==="notifications/initialized")return Promise.resolve(new Response(null,{status:202}));
    if(body.params?.name==="list_cities")return reply({structuredContent:{overview:{city:{slug:"test-city",name:"Тестовый город",timezone:"Europe/Moscow"}}}});
    const q=body.params.arguments;
    const names={spb:"Санкт-Петербург",vyborg:"Выборг",gatchina:"Гатчина",vsevolozhsk:"Всеволожск","sosnovyy-bor":"Сосновый Бор",kudrovo:"Кудрово",tikhvin:"Тихвин",kingisepp:"Кингисепп",luga:"Луга",priozersk:"Приозерск",tosno:"Тосно",kirishi:"Кириши","test-city":"Тестовый город"};
    const item=(id,title,teaser,at=fixtureDate,city=names[q.city]||"Москва")=>({id,title,teaser,starts_at:at,city,all_day:false,url:"https://spontanno.space/"+q.city+"/concerts/event--"+id,categories:[{slug:"music"}],venue:{name:"Клуб QA"},price:{text:"500 ₽"}});
    let events=q.query==="джаз"?[item("jazz1","Джаз QA","Джаз")]:[item("metal1","Black Metal QA","atmospheric black metal"),item("metal2","DSBM QA","DSBM",secondDate),{...item("duplicate","Группа «Black Metal QA»","black metal"),venue:{name:"Клуб QA"}},{...item("separate","Black Metal QA","black metal",new Date(Date.parse(fixtureDate)+3600000).toISOString()),venue:{name:"Клуб QA"}},item("junk","Джаз при свечах","джаз"),item("wrong","Black Metal в другом городе","black metal",fixtureDate,"Москва"),item("bad","Black Metal XSS","black metal"),item("old","Black Metal old","black metal",new Date(Date.now()-4*86400000).toISOString())];
    if(q.query!=="джаз")events.find(x=>x.id==="bad").url="javascript:alert(1)";
    return reply({structuredContent:{city:{slug:q.city},events,next_cursor:null,total:events.length}});
   };
  },{live});
  await page.goto(origin,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>!document.getElementById("afisha").hidden&&!document.getElementById("afishaStatus").textContent.includes("Обновление"),null,{timeout:90000});
  const initial=await page.evaluate(()=>({status:document.getElementById("afishaStatus").textContent,items:[...document.querySelectorAll(".afisha-event")].map(a=>({title:a.querySelector("strong").textContent,href:a.href,venue:a.children[1].textContent,details:a.children[2].textContent,day:a.parentElement.firstElementChild.textContent})),cols:document.querySelectorAll(".afisha-col").length}));
  if(live){console.log("LIVE_AFISHA",JSON.stringify({engine,...initial,errors}));assert(!initial.status.includes("Источник недоступен"),initial.status);assert(initial.items.length>0,"No verified matching events");return;}
  assert.deepEqual(initial.items.map(x=>x.title),["Black Metal QA","Black Metal QA","DSBM QA"]);assert.equal(initial.cols,2);
  await page.locator(".afisha-tab").hover({timeout:5000});
  const geometry=await page.evaluate(async()=>{await new Promise(r=>setTimeout(r,350));const r=document.querySelector(".afisha-panel").getBoundingClientRect();return {open:window.hmpgPanels.isOpen("afisha"),fits:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight};});
  assert(geometry.open&&geometry.fits,JSON.stringify(geometry));
  await page.evaluate(()=>{document.getElementById("afishaClose").click();const genre=document.getElementById("afishaGenre");genre.value="jazz";genre.dispatchEvent(new Event("change"));document.getElementById("afishaApply").click();});
  await page.waitForFunction(()=>document.querySelector(".afisha-event strong")?.textContent==="Джаз QA");
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("wd_concert_prefs_v1")));assert.equal(saved.genre,"jazz");
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelector(".afisha-event strong")?.textContent==="Джаз QA");
  assert.equal(await page.locator("#afishaGenre").inputValue(),"jazz");
  await page.evaluate(()=>{const r=document.getElementById("afishaRegion");r.value="spb-lo";r.dispatchEvent(new Event("change"));document.getElementById("afishaApply").click()});
  await page.waitForFunction(()=>!document.getElementById("afishaStatus").textContent.includes("Обновление")&&JSON.parse(localStorage.getItem("wd_concert_cache_v1")||"{}").key?.includes("spb-lo"));
  const regionResult=await page.evaluate(()=>({status:document.getElementById("afishaStatus").textContent,rows:JSON.parse(localStorage.getItem("wd_concert_cache_v1")).rows.map(e=>e.city)}));
  assert(regionResult.status.includes("ЛО: доступные города"));assert(regionResult.rows.includes("Санкт-Петербург")&&regionResult.rows.includes("Выборг")&&regionResult.rows.includes("Кудрово"),JSON.stringify(regionResult));
  await page.evaluate(()=>document.getElementById("afishaOn").click());assert(await page.locator("#afisha").evaluate(e=>e.hidden));
  queries=await page.evaluate(()=>window.__afishaRequests||0);await page.evaluate(()=>window.refreshAfisha());assert.equal(await page.evaluate(()=>window.__afishaRequests||0),queries);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>document.getElementById("afisha").closest("#compactDashboard")!==null);
  const mobile=await page.evaluate(()=>({compact:document.getElementById("afisha").closest("#compactDashboard")!==null,group:document.getElementById("afisha").parentElement.classList.contains("compact-sports")}));
  assert(mobile.compact&&mobile.group,JSON.stringify(mobile));
  assert.deepEqual(errors,[]);
  console.log("AFISHA_REPORT",JSON.stringify({engine,initial,geometry,saved,regionResult,mobile,errors}));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
