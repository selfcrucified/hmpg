    (function oneWidget() {
      const box = $("one");
      const list = $("oneList");
      const range = $("oneRange");
      const vrange = $("oneVRange");
      function openSport() {
        if(!window.hmpgPanels.open("one"))return;
        pinSport(box);
        clearTimeout(box._shut);
        box._shut = setTimeout(() => { if (!box._over) window.hmpgPanels.close("one"); }, 3000);
      }
      box.querySelector(".one-tab").addEventListener("mouseenter", openSport);
      box.querySelector(".one-tab").addEventListener("click", openSport);
      box.querySelector(".one-panel").addEventListener("mouseenter", () => { box._over = true; clearTimeout(box._shut); });
      box.querySelector(".one-panel").addEventListener("mouseleave", () => { window.hmpgPanels.close("one"); });
      function syncRange() {
        const maxX = Math.max(0, list.scrollWidth - list.clientWidth);
        const maxY = Math.max(0, list.scrollHeight - list.clientHeight);
        range.max = String(maxX);
        range.value = String(list.scrollLeft);
        range.classList.toggle("show", maxX > 8);
        vrange.max = String(maxY);
        vrange.value = String(list.scrollTop);
        vrange.classList.toggle("show", maxY > 8);
      }
      list.addEventListener("scroll",()=>{range.value=String(list.scrollLeft);vrange.value=String(list.scrollTop);},{passive:true});
      range.addEventListener("input", () => { list.scrollLeft = Number(range.value); });
      vrange.addEventListener("input", () => { list.scrollTop = Number(vrange.value); });
      list.addEventListener("wheel", (e) => {
        const canY = list.scrollHeight > list.clientHeight + 8;
        const canX = list.scrollWidth > list.clientWidth + 8;
        if (!canY && !canX) return;
        e.preventDefault();
        if (canY && !e.shiftKey) list.scrollTop += e.deltaY || e.deltaX;
        else list.scrollLeft += e.deltaY || e.deltaX;
        range.value = String(list.scrollLeft);
        vrange.value = String(list.scrollTop);
      }, { passive: false });
      function dayKey(ts) {
        const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Moscow",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(ts).map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day;
      }
      function dayLabel(ts,now=Date.now()) {
        const key = dayKey(ts);
        if (key === dayKey(now)) return "сегодня";
        if (key === dayKey(now + 86400000)) return "завтра";
        if (key === dayKey(now - 86400000)) return "вчера";
        const months = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
        const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Moscow", day: "numeric", month: "numeric" }).formatToParts(ts);
        return `${Number(parts.find((p) => p.type === "day").value)} ${months[Number(parts.find((p) => p.type === "month").value) - 1]}`;
      }
      let shownRows=[],feedStatus="Загрузка расписания…";
      function paint(rows,message="") {
        rows=safeSportRows(selectDays(rows),"one");
        shownRows=rows;feedStatus=message;
        const left=list.scrollLeft,top=list.scrollTop;
        list.replaceChildren();
        const groups = [];
        rows.forEach((g) => {
          let col = groups.find((c) => c.day === g.day);
          if (!col) { col = { day: g.day, games: [] }; groups.push(col); }
          col.games.push(g);
        });
        if (!groups.length) {
          box.hidden=false;
          const status=document.createElement("div");status.className="one-feed-status";status.textContent=message||"В доступном расписании нет боёв.";
          const link=document.createElement("a");link.className="one-feed-link";link.href="https://www.onefc.com/events/";link.target="_blank";link.rel="noopener noreferrer";link.textContent="Официальное расписание ONE";
          list.append(status,link);requestAnimationFrame(syncRange);return;
        }
        if(message){const status=document.createElement("div");status.className="one-feed-status";status.textContent=message;list.append(status);}
        groups.forEach((group) => {
          const col = document.createElement("div");
          col.className = "col";
          const h = document.createElement("div");
          h.className = "day";
          h.textContent = group.day;
          col.append(h);
          group.games.forEach((g) => {
            const a = document.createElement("a");
            const href=safeSportLink(g.href,"one");
            if(!href)return;
            a.href=href;
            a.target = "_blank";
            a.rel = "noopener";
            if (g.live) a.classList.add("onair");
            const imgA = document.createElement("img");
            imgA.className = "ia";
            setSportImage(imgA,g.aLogo);
            imgA.alt = g.a;
            const imgB = document.createElement("img");
            imgB.className = "ib";
            setSportImage(imgB,g.bLogo);
            imgB.alt = g.b;
            const dash = document.createElement("span");
            dash.className = "dash";
            dash.textContent = "–";
            const na = document.createElement("span");
            na.className = "nm na";
            na.textContent = g.a;
            const nb = document.createElement("span");
            nb.className = "nm nb";
            nb.textContent = g.b;
            if (g.done && g.winner === "a") { na.classList.add("win"); nb.classList.add("lose"); }
            if (g.done && g.winner === "b") { nb.classList.add("win"); na.classList.add("lose"); }
            const sc = document.createElement("span");
            sc.className = "sc";
            sc.textContent = g.label;
            a.append(imgA, dash, imgB, na, sc, nb);
            col.append(a);
          });
          list.append(col);
        });
        box.hidden = false;
        list.scrollLeft=left;list.scrollTop=top;
        requestAnimationFrame(syncRange);
        setTimeout(syncRange, 80);
      }
      document.querySelector(".one-panel").addEventListener("mouseenter", () => setTimeout(syncRange, 40));
      function pretty(slug) {
        return slug.split("-").filter(Boolean).map(w=>w[0].toUpperCase()+w.slice(1)).join(" ");
      }
      const oneDay=86400000,oneClock=new Intl.DateTimeFormat("ru-RU",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Moscow"});
      function selectDays(rows,now=Date.now()){
        if(!Array.isArray(rows))return [];
        const today=dayKey(now),valid=rows.filter(g=>g&&Number.isFinite(g.at)&&g.at>0&&g.at<8.64e15&&typeof g.a==="string"&&typeof g.b==="string"&&safeSportLink(g.href,"one")).sort((a,b)=>a.at-b.at);
        const last=valid.filter(g=>dayKey(g.at)<today).at(-1);
        const lastDay=last?dayKey(last.at):null;
        return valid.filter(g=>dayKey(g.at)>=today||dayKey(g.at)===lastDay).map(g=>{
          const past=dayKey(g.at)<today,done=g.verified===true&&["a","b"].includes(g.winner);
          const neutral=g.verified===true&&["NC","DRAW"].includes(g.result);
          return {...g,done,winner:done?g.winner:"",live:!done&&!neutral&&!past&&g.live===true,day:dayLabel(g.at,now),label:done?(g.result||"WIN"):neutral?g.result:past?"—":oneClock.format(g.at)};
        });
      }
      function eventLinks(html){
        const doc=new DOMParser().parseFromString(html,"text/html");
        const headers=[...doc.querySelectorAll("h2,h3")];
        const past= headers.find(e=>/^past events$/i.test(e.textContent.trim()));
        const upcoming=headers.find(e=>/^upcoming events$/i.test(e.textContent.trim()));
        const next=headers.find(e=>/^next event$/i.test(e.textContent.trim()));
        const before=(a,b)=>!!(a&&b&&(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING));
        const future=[],previous=[];
        for(const a of doc.querySelectorAll("a[href]")){
          let url;try{url=new URL(a.getAttribute("href"),"https://www.onefc.com");}catch(_){continue;}
          const href=safeSportLink(url.origin+url.pathname,"one");
          if(!href)continue;
          const dest=past&&before(past,a)?previous:before(next||upcoming,a)&&(!past||before(a,past))?future:null;
          if(dest&&!dest.includes(href))dest.push(href);
        }
        if(!future.length&&!previous.length){
          const all=[...new Set([...doc.querySelectorAll("a[href]")].map(a=>{try{const u=new URL(a.getAttribute("href"),"https://www.onefc.com");return safeSportLink(u.origin+u.pathname,"one");}catch(_){return null;}}).filter(Boolean))];
          return {future:all.slice(0,12),past:[]};
        }
        return {future:future.slice(0,8),past:previous.slice(0,4)};
      }
      function athlete(anchor){
        try{
          const u=new URL(anchor.getAttribute("href"),"https://www.onefc.com");
          return u.hostname==="www.onefc.com"?(u.pathname.match(/^\/athletes\/([a-z0-9-]{1,100})\/?$/i)||[])[1]?.toLowerCase():null;
        }catch(_){return null;}
      }
      function resultText(a){return a.textContent.trim().replace(/\s+/g," ");}
      // The live site repeats the long and abbreviated result for different
      // screen sizes, e.g. WIN Split Decision (R3) SD (R3). Never use that
      // text as the athlete's name, and never infer a winner from position.
      const methods=[
        ["SD",/^(?:split\s+decision|SD)\b/i],["UD",/^(?:unanimous\s+decision|UD)\b/i],
        ["MD",/^(?:majority\s+decision|MD)\b/i],["TKO",/^(?:technical\s+knockout|TKO)\b/i],
        ["KO",/^(?:knockout|KO)\b/i],["SUB",/^(?:submission|SUB)\b/i],
        ["DQ",/^(?:disqualification|DQ)\b/i],["DEC",/^(?:decision|DEC)\b/i],
        ["RTD",/^(?:retirement|RTD)\b/i],["WO",/^(?:walkover|WO)\b/i]
      ];
      function parseResult(text){
        const t=text.trim().replace(/\s+/g," ");
        if(/^(?:no\s+contest|NC)(?:\s|$)/i.test(t))return {kind:"neutral",label:"NC"};
        if(/^(?:draw|(?:majority|split|unanimous)\s+draw)(?:\s|$)/i.test(t))return {kind:"neutral",label:"DRAW"};
        if(!/^WIN(?:\s|$)/i.test(t))return null;
        const rest=t.replace(/^WIN\s*/i,"");
        if(!rest)return {kind:"win",label:"WIN"};
        const method=methods.find(([,pattern])=>pattern.test(rest));
        if(!method)return null;
        const round=rest.match(/\(\s*R\s*(\d{1,2})\s*\)|\bround\s+(\d{1,2})\b/i);
        return {kind:"win",label:method[0]+(round?" R"+(round[1]||round[2]):"")};
      }
      function nameText(text){
        return !!text&&text.length<=160&&!parseResult(text)&&!/^(?:WIN|LOSS|LOSE|NO\s+CONTEST|DRAW|NC)(?:\s|$)/i.test(text)&&!/\b(?:WIN|NO\s+CONTEST)\s+(?:SD|UD|MD|KO|TKO|SUB|split|unanimous|majority|knockout|submission)\b/i.test(text);
      }
      function fighterName(links,id){
        const matching=links.filter(x=>athlete(x)===id);
        for(const el of matching){
          for(const part of el.querySelectorAll('[class*="name"],[itemprop="name"]')){
            const text=resultText(part);
            if(nameText(text))return text;
          }
        }
        const named=matching.find(el=>nameText(resultText(el)));
        return named?resultText(named):pretty(id);
      }
      function fightsFrom(html,href,at,live=false){
        const doc=new DOMParser().parseFromString(html,"text/html"),rows=[],seen=new Set();
        const anchors=[...doc.querySelectorAll("a[href]")].filter(a=>athlete(a));
        for(const anchor of anchors){
          let card=anchor.parentElement,ids=[],links=[];
          while(card&&card!==doc.body){
            links=[...card.querySelectorAll("a[href]")].filter(a=>athlete(a));
            ids=[...new Set(links.map(athlete))];
            if(ids.length>2)break;
            if(ids.length===2&&(/\bVS\b/i.test(card.textContent)||links.some(a=>parseResult(resultText(a)))))break;
            card=card.parentElement;
          }
          if(!card||card===doc.body||ids.length!==2)continue;
          // Preserve visual fighter order from links containing the actual names;
          // where only a result link is present, retain both linked athlete IDs.
          const named=links.filter(el=>nameText(resultText(el)));
          const ordered=[...new Set(named.map(athlete).concat(ids))];
          if(ordered.length!==2)continue;
          const [a,b]=ordered,key=[a,b].sort().join("|");
          if(seen.has(key))continue;seen.add(key);
          const results=links.map(el=>({id:athlete(el),result:parseResult(resultText(el))})).filter(x=>x.result);
          const wins=results.filter(x=>x.result.kind==="win"),winners=[...new Set(wins.map(x=>x.id))];
          const neutral=results.find(x=>x.result.kind==="neutral");
          const win=!neutral&&winners.length===1?wins.find(x=>x.result.label!=="WIN")||wins[0]:null;
          const image=id=>{
            for(const el of links.filter(x=>athlete(x)===id)){
              const img=el.querySelector("img");
              const url=img?.getAttribute("data-src")||img?.getAttribute("src");
              if(safeSportImage(url))return url;
            }
            return "";
          };
          rows.push({a:fighterName(links,a),b:fighterName(links,b),aLogo:image(a),bLogo:image(b),href,at,
            done:!!win,verified:!!win||!!neutral,winner:win?(win.id===a?"a":"b"):"",
            result:win?win.result.label:neutral?neutral.result.label:"",
            live:!win&&!neutral&&live===true});
        }
        return rows;
      }
      async function raw(url) {
        const valid=s=>typeof s==="string"&&s.length>200&&(!url.includes("/wp-json/")?/\/events\/|\/athletes\//i.test(s):/^\s*\{/.test(s));
        try{const direct=await fetchWidgetData(url,"text",8000);if(valid(direct))return direct;}catch(_){}
        const proxy=await fetchWidgetData("https://api.allorigins.win/raw?url="+encodeURIComponent(url),"text",15000);
        if(!valid(proxy))throw Error("Источник вернул неполную страницу");
        return proxy;
      }
      function dateFromPage(html){
        const doc=new DOMParser().parseFromString(html,"text/html");
        const findEvent=x=>{
          if(!x||typeof x!=="object")return null;
          if(Array.isArray(x)){for(const item of x){const d=findEvent(item);if(d)return d;}return null;}
          if([x["@type"]].flat().some(t=>typeof t==="string"&&/Event$/.test(t))&&typeof x.startDate==="string"&&Number.isFinite(Date.parse(x.startDate)))return Date.parse(x.startDate);
          return findEvent(x["@graph"]);
        };
        for(const el of doc.querySelectorAll('script[type="application/ld+json"]')){
          try{const d=findEvent(JSON.parse(el.textContent));if(d)return d;}catch(_){}
        }
        const val=doc.querySelector('meta[property="event:start_time"],meta[itemprop="startDate"]')?.getAttribute("content");
        return Number.isFinite(Date.parse(val))?Date.parse(val):null;
      }
      async function readEvent(href){
        const page=await raw(href);
        const id=(page.match(/public\/v2\/events\/(\d+)/)||[])[1];
        let at=dateFromPage(page),live=false;
        if(id){
          const url="https://www.onefc.com/wp-json/public/v2/events/"+id;
          try{
            let meta;
            try{meta=await fetchWidgetData(url);}catch(_){meta=JSON.parse(await raw(url));}
            const n=Number(meta?.utc_start);
            if(Number.isFinite(n)&&n>0)at=n<1e12?n*1000:n;
            live=["live","in_progress"].includes(meta?.status);
          }catch(_){}
        }
        // Never assign today's date to events whose actual timestamp is unknown.
        if(!Number.isFinite(at)||at<=0||at>8.64e15)return null;
        return fightsFrom(page,href,at,live);
      }
      const SNAPSHOT="https://raw.githubusercontent.com/selfcrucified/hmpg/hmpg-one-feed/one-status.json";
      async function sharedSchedule(){
        const data=await fetchWidgetData(SNAPSHOT,"json",8000);
        const age=Date.now()-data?.at;
        if(data?.format!==3||!Number.isFinite(age)||age<0||age>7*86400000||!Array.isArray(data.rows))throw Error("Резервная афиша ONE недоступна");
        const rows=selectDays(data.rows.filter(g=>g&&nameText(g.a||"")&&nameText(g.b||"")),Date.now());
        if(!rows.length)throw Error("Резервное расписание пусто");
        return {rows,age,at:data.at};
      }
      let nextFetch=0,hasLoaded=false;
      async function load(){
        const now=Date.now();
        if(now<nextFetch)return;
        nextFetch=now+5*60000;
        let cached=shownRows;
        if(!hasLoaded){
          hasLoaded=true;
          try{
            const c=JSON.parse(localStorage.getItem("wd_one")||"null");
            if(c?.format===3&&cacheAge(c)<7*86400000)cached=selectDays(c.rows,now);
            else if(c?.format===2&&cacheAge(c)<86400000)cached=selectDays(c.rows.filter(g=>nameText(g.a)&&nameText(g.b)).map(g=>({...g,verified:false,winner:"",done:false})),now);
          }catch(_){}
          paint(cached,cached.length?"Обновление расписания…":"Загрузка расписания…");
        }
        let backup=null;
        try{backup=await sharedSchedule();}catch(_){}
        if(backup&&backup.age<=90*60000){
          cacheWidget("wd_one",{format:3,rows:backup.rows,at:backup.at});
          paint(backup.rows,"");
          return;
        }
        if(backup&&(!cached.length||backup.age<6*3600000)){
          cached=backup.rows;
          paint(cached,"Обновление расписания…");
        }
        try{
          const links=eventLinks(await raw("https://www.onefc.com/events/"));
          if(!links.future.length&&!links.past.length)throw Error("Расписание недоступно");
          const rows=[],failed=new Set();
          const get=async href=>{
            try{const result=await readEvent(href);if(!result?.length){failed.add(href);return [];}return result;}
            catch(_){failed.add(href);return [];}
          };
          const all=[...new Set([...links.past,...links.future])];
          for(let i=0;i<all.length;i+=3){
            const batch=await Promise.all(all.slice(i,i+3).map(get));
            rows.push(...batch.flat());
            if(rows.length&&!shownRows.length)paint(selectDays(rows,now),"Обновление расписания…");
          }
          if(!rows.length)throw Error("Не удалось получить карточки боёв");
          rows.push(...cached.filter(g=>failed.has(g.href)));
          const selected=selectDays(rows,Date.now());
          cacheWidget("wd_one",{format:3,rows:selected,at:Date.now()});
          paint(selected,failed.size?"Часть карточек недоступна.":"");
          if(selected.some(g=>g.live))nextFetch=now+60000;
        }catch(_){
          paint(cached,cached.length?"Источник недоступен · сохранённые данные":"Источник ONE недоступен. Повторим запрос.");
          nextFetch=now+60000;
        }
      }
      paint([],"Загрузка расписания…");
      window.refreshOne = scheduleWidgetRefresh(load, 60 * 1000);
    })();

    audioStatus(soundOn.checked?"checking":"off");
