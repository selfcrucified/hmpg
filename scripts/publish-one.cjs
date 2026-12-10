const {chromium}=require("playwright"),fs=require("node:fs");
const base="https://www.onefc.com";
async function get(url,format="text"){
 const u=new URL(url);
 if(u.origin!==base)throw Error("Unexpected source");
 const res=await fetch(u,{signal:AbortSignal.timeout(18000),headers:{"User-Agent":"HMPG/1.2 (public sports schedule; https://github.com/selfcrucified/hmpg)","Accept":format==="json"?"application/json":"text/html"}});
 if(!res.ok)throw Error("HTTP "+res.status+" "+u.pathname);
 return res[format]();
}
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage(),one=fs.readFileSync("src/js/widgets/one.js","utf8"),shared=fs.readFileSync("src/js/core/panels-and-sport.js","utf8");
  const calendar=await get(base+"/events/");
  const extract=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error("Source parser anchor "+a);return s.slice(i,j)};
  const source=extract(shared,"    function safeSportLink(","    function setSportImage(");
  const parser=extract(one,"      function dayKey(","      let shownRows=")+extract(one,"      function pretty(","      async function raw(")+extract(one,"      function dateFromPage(","      async function readEvent(");
  await page.evaluate(({source,parser})=>{
   const safe=new Function(source+";return {safeSportLink,safeSportImage}")();
   window.parseOne=new Function("safeSportLink","safeSportImage",parser+";return {eventLinks,fightsFrom,dateFromPage,selectDays}")(safe.safeSportLink,safe.safeSportImage);
  },{source,parser});
  const links=await page.evaluate(html=>window.parseOne.eventLinks(html),calendar);
  const all=[...new Set([...links.past,...links.future])];if(!all.length)throw Error("No official calendar links");
  const rows=[],summary=[],errors=[];
  for(let i=0;i<all.length;i+=3){
   await Promise.all(all.slice(i,i+3).map(async href=>{
    try{
     const html=await get(href),id=(html.match(/public\/v2\/events\/(\d+)/)||[])[1];
     let at=await page.evaluate(html=>window.parseOne.dateFromPage(html),html),live=false;
     if(id)try{const meta=await get(base+"/wp-json/public/v2/events/"+id,"json"),n=Number(meta.utc_start);if(n>0&&Number.isFinite(n))at=n<1e12?n*1000:n;live=meta.is_past===false&&meta.is_finished===false&&at<=Date.now();}catch(_){}
     if(!Number.isFinite(at)||at<=0)throw Error("Unknown event date");
     const result=await page.evaluate(({html,href,at,live})=>window.parseOne.fightsFrom(html,href,at,live),{html,href,at,live});
     rows.push(...result);summary.push({href,at,bouts:result.length});
    }catch(e){errors.push({href,error:String(e)});}
   }));
  }
  const selected=await page.evaluate(rows=>window.parseOne.selectDays(rows),rows);
  if(!selected.length||errors.length)throw Error("Incomplete feed; previous snapshot retained: "+JSON.stringify(errors));
  if(links.past.length&&!selected.some(g=>g.at<Date.now()&&g.verified))throw Error("No verified past results");
  const snapshot={format:3,at:Date.now(),source:base+"/events/",rows:selected.map(({a,b,aLogo,bLogo,href,at,done,verified,winner,result,live})=>({a,b,aLogo,bLogo,href,at,done,verified,winner,result,live}))};
  fs.writeFileSync("/tmp/one-status.json",JSON.stringify(snapshot));
  console.log("ONE_SNAPSHOT",JSON.stringify({events:summary,rows:selected.length,verified:selected.filter(x=>x.verified).length}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
