const {chromium}=require("playwright"),fs=require("node:fs"),http=require("node:http");
(async()=>{
 const browser=await chromium.launch();const page=await browser.newPage();const s=fs.readFileSync("src/js/widgets/one.js","utf8"),shared=fs.readFileSync("src/js/core/panels-and-sport.js","utf8");
 const get=async u=>{try{const r=await fetch(u,{signal:AbortSignal.timeout(12000),headers:{"User-Agent":"HMPG public schedule verification"}});return {status:r.status,text:await r.text()};}catch(e){return {error:String(e)};}};
 const calendar="https://www.onefc.com/events/",proxy=u=>"https://api.allorigins.win/raw?url="+encodeURIComponent(u);
 const direct=await get(calendar),proxied=await get(proxy(calendar));
 const parsed=await page.evaluate(({s,shared,html})=>{
  const extract=(x,a,b)=>x.slice(x.indexOf(a),x.indexOf(b,x.indexOf(a)));
  const safe=new Function(extract(shared,"    function safeSportLink(","    function setSportImage(")+";return {safeSportLink,safeSportImage}")();
  const O=new Function("safeSportLink","safeSportImage",extract(s,"      function pretty(","      async function raw(")+extract(s,"      function dateFromPage(","      async function readEvent(")+";return {eventLinks,fightsFrom,dateFromPage}")(safe.safeSportLink,safe.safeSportImage);
  return {links:O.eventLinks(html)};
 },{s,shared,html:direct.status===200?direct.text:proxied.text||""});
 console.log("ONE_CALENDAR",JSON.stringify({direct:{status:direct.status,error:direct.error,bytes:direct.text?.length},proxy:{status:proxied.status,error:proxied.error,bytes:proxied.text?.length},...parsed}));
 for(const url of [parsed.links.past[0],parsed.links.future[0]].filter(Boolean)){
  const r=await get(url);if(r.status!==200){console.log("ONE_EVENT_ERROR",url,r.status,r.error);continue;}
  const result=await page.evaluate(({s,shared,html,url})=>{
   const extract=(x,a,b)=>x.slice(x.indexOf(a),x.indexOf(b,x.indexOf(a)));const safe=new Function(extract(shared,"    function safeSportLink(","    function setSportImage(")+";return {safeSportLink,safeSportImage}")();
   const O=new Function("safeSportLink","safeSportImage",extract(s,"      function pretty(","      async function raw(")+extract(s,"      function dateFromPage(","      async function readEvent(")+";return {fightsFrom,dateFromPage}")(safe.safeSportLink,safe.safeSportImage);
   const at=O.dateFromPage(html);const id=(html.match(/public\/v2\/events\/(\d+)/)||[])[1];const rows=O.fightsFrom(html,url,at||Date.now());return {at,id,rows:rows.map(({a,b,winner,result})=>({a,b,winner,result}))};
  },{s,shared,html:r.text,url});console.log("ONE_EVENT",JSON.stringify({url,...result}));if(result.id){const meta=await get("https://www.onefc.com/wp-json/public/v2/events/"+result.id);console.log("ONE_META",JSON.stringify({status:meta.status,error:meta.error,body:meta.text?.slice(0,400)}));}
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1});
