    (function concertWidget(){
      const box=$("afisha"),panel=box.querySelector(".afisha-panel"),list=$("afishaList"),range=$("afishaRange"),toggle=$("afishaOn"),host=$("afishaControl"),region=$("afishaRegion"),genre=$("afishaGenre"),city=$("afishaCity"),query=$("afishaQuery"),period=$("afishaPeriod"),status=$("afishaStatus"),info=$("afishaSettingsStatus"),heading=$("afishaHeading");
      const API="https://spontanno.space/mcp",PREF="wd_concert_prefs_v1",CACHE="wd_concert_cache_v1",TTL=60*60000,DAY=86400000;
      const towns={vyborg:"Выборг",gatchina:"Гатчина",vsevolozhsk:"Всеволожск","sosnovyy-bor":"Сосновый Бор",kudrovo:"Кудрово",tikhvin:"Тихвин",kingisepp:"Кингисепп",luga:"Луга",priozersk:"Приозерск",tosno:"Тосно",kirishi:"Кириши"};
      const cities={spb:"Санкт-Петербург",...towns,moscow:"Москва",ekb:"Екатеринбург",kzn:"Казань",nnv:"Нижний Новгород",nsk:"Новосибирск","rostov-na-donu":"Ростов-на-Дону",perm:"Пермь",krasnoyarsk:"Красноярск",krd:"Краснодар",kaliningrad:"Калининград",smr:"Самара"};
      const genres={
        black:{label:"Black Metal и поджанры",queries:["black metal","блэк-метал","Grima","пост-блэк"],pattern:/(?:\b(?:blackened|dsbm)\b|\b(?:post|depressive|atmospheric|symphonic|pagan|raw|melodic|folk)[\s-]+black\b|\bblack[\s-]*metal\b|бл[эе]к[\s-]*(?:метал|м[еэ]тал)|пост[\s-]*бл[эе]к|\bgrima\b|\bnocturnal depression\b)/iu},
        metal:{label:"Metal (все поджанры)",queries:["metal","метал"],pattern:/\bmetal\b|мет[аэ]лл?|металкор|deathcore|blackened/iu},
        death:{label:"Death Metal",queries:["death metal","дэт-метал"],pattern:/death[\s-]*metal|д[эе]т[\s-]*метал/iu},
        doom:{label:"Doom Metal",queries:["doom metal","дум-метал"],pattern:/doom[\s-]*metal|дум[\s-]*метал/iu},
        thrash:{label:"Thrash Metal",queries:["thrash metal","трэш-метал"],pattern:/thrash[\s-]*metal|тр[эе]ш[\s-]*метал/iu},
        heavy:{label:"Heavy Metal",queries:["heavy metal","хэви-метал"],pattern:/heavy[\s-]*metal|х[эе]ви[\s-]*метал/iu},
        folk:{label:"Folk / Folk Metal",queries:["folk","фолк"],pattern:/\bfolk\b|фолк|фольклор/iu},
        gothic:{label:"Gothic / Darkwave",queries:["gothic","дарквейв"],pattern:/\bgothic\b|darkwave|готик|дарквейв/iu},
        rock:{label:"Rock",queries:["рок","rock"],pattern:/\brock\b|(?:^|[^\p{L}])рок(?:[^\p{L}]|$)/iu},
        punk:{label:"Punk / Hardcore",queries:["punk","панк"],pattern:/\bpunk\b|hardcore|панк|хардкор/iu},
        electronic:{label:"Electronic",queries:["электронная музыка","electronic"],pattern:/electronic|techno|техно|электронн\w*\s+музык/iu},
        jazz:{label:"Jazz / Blues",queries:["джаз","блюз"],pattern:/\bjazz\b|\bblues\b|джаз|блюз/iu},
        rap:{label:"Rap / Hip-Hop",queries:["рэп","hip hop"],pattern:/\brap\b|hip[\s-]*hop|рэп|хип[\s-]*хоп/iu},
        pop:{label:"Pop",queries:["поп-музыка","pop"],pattern:/\bpop\b|поп[\s-]*музык|поп[\s-]*исполн/iu},
        all:{label:"Все концерты и фестивали",queries:[null]},
        any:{label:"Все мероприятия",queries:[null]},
        custom:{label:"Свой жанр / исполнитель",queries:[]}
      };
      const defaults={on:true,region:"spb-lo",city:"",genre:"black",query:"",days:90};
      const cleanText=(v,max=160)=>typeof v==="string"?v.trim().slice(0,max):"";
      function validPrefs(value){
        if(!value||typeof value!=="object"||Array.isArray(value))return {...defaults};
        return {on:value.on!==false,region:["spb-lo","lo","custom"].includes(value.region)||Object.hasOwn(cities,value.region)?value.region:defaults.region,city:cleanText(value.city,80),genre:Object.hasOwn(genres,value.genre)?value.genre:defaults.genre,query:cleanText(value.query,120),days:[30,90,180].includes(value.days)?value.days:90};
      }
      function loadPrefs(){try{return validPrefs(JSON.parse(localStorage.getItem(PREF)||"null"));}catch(_){return {...defaults}}}
      let prefs=loadPrefs(),generation=0,active=null,lastStart=-Infinity;
      const keyFor=p=>JSON.stringify([p.region,p.city,p.genre,p.query,p.days]);
      function savePrefs(){try{localStorage.setItem(PREF,JSON.stringify(prefs));}catch(_){info.textContent="Не удалось сохранить настройки."}}
      const opt=(el,value,label)=>{const o=document.createElement("option");o.value=value;o.textContent=label;el.append(o)};
      for(const [id,label] of Object.entries(cities))opt(region,id,label);
      opt(region,"custom","Другой город…");
      for(const [id,g] of Object.entries(genres))opt(genre,id,g.label);
      function showFields(){city.hidden=region.value!=="custom";query.hidden=genre.value!=="custom";}
      function reflect(){toggle.checked=prefs.on;region.value=prefs.region;genre.value=prefs.genre;city.value=prefs.city;query.value=prefs.query;period.value=String(prefs.days);showFields();}
      reflect();region.addEventListener("change",showFields);genre.addEventListener("change",showFields);
      // The settings flyout is positioned beside the entire widget menu,
      // never underneath it where it would cover the remaining switches.
      function placeSettings(){
        if(!host.matches(":hover,:focus-within,.regions-open"))return;
        const row=host.getBoundingClientRect(),width=Math.min(250,innerWidth-24),gap=10;
        const right=innerWidth-row.right,left=row.left;
        const useRight=right>=Math.min(width,210)+gap||right>=left;
        const available=Math.max(160,Math.min(width,(useRight?right:left)-gap));
        host.style.setProperty("--afisha-settings-width",available+"px");
        const height=Math.min(Math.max(180,document.getElementById("afishaSettings").scrollHeight),innerHeight-16);
        const top=Math.max(8,Math.min(innerHeight-height-8,row.top-4));
        host.style.setProperty("--afisha-settings-top",top+"px");
        host.style.setProperty("--afisha-settings-left",useRight?(row.right+gap)+"px":"auto");
        host.style.setProperty("--afisha-settings-right",useRight?"auto":(innerWidth-row.left+gap)+"px");
      }
      host.addEventListener("mouseenter",()=>requestAnimationFrame(placeSettings));
      host.addEventListener("focusin",()=>requestAnimationFrame(placeSettings));
      window.addEventListener("resize",()=>requestAnimationFrame(placeSettings));
      window.addEventListener("scroll",()=>requestAnimationFrame(placeSettings),true);
      document.getElementById("widgetsBtn")?.addEventListener("click",()=>requestAnimationFrame(placeSettings));
      document.addEventListener("keydown",e=>{if(e.key==="Escape")host.classList.remove("regions-open")});

      function describe(p){return (p.region==="spb-lo"?"СПб + ЛО":p.region==="lo"?"Ленобласть":p.region==="custom"?p.city:cities[p.region])+" · "+(p.genre==="custom"?p.query:genres[p.genre].label);}
      function safeUrl(value){
        try{const u=new URL(value);return u.protocol==="https:"&&u.hostname==="spontanno.space"&&!u.username&&!u.password&&!u.port&&/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+--[a-z0-9]+\/?$/i.test(u.pathname)?u.href:null;}catch(_){return null}
      }
      function matchGenre(event,p){
        if(["all","any","custom"].includes(p.genre))return true;
        return genres[p.genre].pattern.test(cleanText(event.title,300)+" "+cleanText(event.teaser,1000));
      }
      function localDate(date,timezone){
        const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:timezone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date).map(x=>[x.type,x.value]));
        return parts.year+"-"+parts.month+"-"+parts.day;
      }
      function addDays(day,n){return new Date(Date.parse(day+"T12:00:00Z")+n*DAY).toISOString().slice(0,10)}
      function normalizeEvent(event,requested,p,from,to,timezone){
        if(!event||typeof event!=="object"||!matchGenre(event,p))return null;
        const url=safeUrl(event.url),title=cleanText(event.title,220),date=Date.parse(event.starts_at);
        if(!url||!title||!Number.isFinite(date)||date<=0||date>8.64e15||event.city!==requested.name)return null;
        const day=localDate(date,timezone);
        if(day<from||day>to)return null;
        if(p.genre!=="any"&&!event.categories?.some(x=>["music","festival"].includes(x?.slug)))return null;
        return {url,title,city:requested.name,day,timezone,time:event.all_day===true?"":new Intl.DateTimeFormat("ru-RU",{timeZone:timezone,hour:"2-digit",minute:"2-digit"}).format(date),venue:cleanText(event.venue?.name,160),price:cleanText(event.price?.text,70),at:date};
      }
      function dedup(rows){
        const normalize=value=>value.normalize("NFKC").toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/[^\p{L}\p{N}]/gu,"");
        const titleKey=value=>normalize(value.replace(/^\s*(?:концерт\s+)?(?:групп[аы]\s+|концерт\s+)/iu,""));
        const venueKey=value=>normalize(value.replace(/(?:^|\s)(?:клуб|club|concert hall|концертный зал)(?=\s|$)/giu,""));
        const ordered=rows.slice().sort((a,b)=>a.day.localeCompare(b.day)||a.at-b.at);
        const seen=new Set(),out=[];
        for(const e of ordered){
          const urlKey=new URL(e.url).pathname;
          if(seen.has(urlKey))continue;
          const duplicate=out.find(x=>{
            if(x.city!==e.city||x.day!==e.day||titleKey(x.title)!==titleKey(e.title))return false;
            const v1=venueKey(x.venue),v2=venueKey(e.venue);
            const sameVenue=!!v1&&!!v2&&(v1===v2||(Math.min(v1.length,v2.length)>=5&&(v1.includes(v2)||v2.includes(v1))));
            const sameTime=!!x.time&&!!e.time&&x.time===e.time;
            // Keep distinct explicitly scheduled sessions at the same venue.
            return sameVenue&&(!x.time||!e.time||sameTime)||sameTime&&(!v1||!v2);
          });
          seen.add(urlKey);
          if(duplicate){
            if(!duplicate.time&&e.time){duplicate.time=e.time;duplicate.at=e.at;}
            if(!duplicate.price&&e.price)duplicate.price=e.price;
            if(!duplicate.venue&&e.venue)duplicate.venue=e.venue;
            continue;
          }
          out.push({...e});
        }
        return out.slice(0,250);
      }
      function safeCachedRows(rows){
        if(!Array.isArray(rows))return [];
        const now=Date.now();
        return rows.filter(e=>{
          if(!e||!safeUrl(e.url)||typeof e.title!=="string"||typeof e.city!=="string"||typeof e.venue!=="string"||typeof e.price!=="string"||typeof e.time!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(e.day)||!Number.isFinite(e.at))return false;
          try{return e.day>=localDate(now,e.timezone||"Europe/Moscow");}catch(_){return false;}
        }).slice(0,250);
      }
      function readCache(p){const c=widgetCache(CACHE);if(c?.key!==keyFor(p)||cacheAge(c)>24*3600000)return null;return {...c,rows:safeCachedRows(c.rows)};}
      function syncRange(){const max=Math.max(0,list.scrollWidth-list.clientWidth);range.max=String(max);range.value=String(list.scrollLeft);range.classList.toggle("show",max>8);}
      function render(rows,message){
        if(!prefs.on){box.hidden=true;window.hmpgPanels.close("afisha");return;}
        heading.textContent=describe(prefs);status.textContent=message;info.textContent=message;
        const left=list.scrollLeft;list.replaceChildren();
        let day=null,col=null;
        for(const e of rows){
          if(day!==e.day){day=e.day;col=document.createElement("div");col.className="afisha-col";const title=document.createElement("div");title.className="afisha-day";title.textContent=new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(day+"T12:00:00Z"));col.append(title);list.append(col);}
          const a=document.createElement("a");a.href=e.url;a.target="_blank";a.rel="noopener noreferrer";a.className="afisha-event";
          const t=document.createElement("strong");t.textContent=e.title;
          const venue=document.createElement("span");venue.textContent=[e.city,e.venue].filter(Boolean).join(" · ");
          const details=document.createElement("span");details.textContent=[e.time,e.price].filter(Boolean).join(" · ");
          a.append(t,venue,details);col.append(a);
        }
        box.hidden=false;list.scrollLeft=left;requestAnimationFrame(syncRange);
      }
      function open(){if(box.hidden||document.body.classList.contains("drag-on"))return;if(!window.hmpgPanels.open("afisha"))return;pinSport(box);clearTimeout(box._shut);box._shut=setTimeout(()=>{if(!box._over)window.hmpgPanels.close("afisha")},3000);requestAnimationFrame(syncRange);}
      const tab=box.querySelector(".afisha-tab");tab.addEventListener("mouseenter",open);tab.addEventListener("click",open);box.addEventListener("mouseenter",()=>{if(!window.hmpgPanels.isOpen("afisha"))open()});
      panel.addEventListener("mouseenter",()=>{box._over=true;clearTimeout(box._shut)});panel.addEventListener("mouseleave",()=>window.hmpgPanels.close("afisha"));
      $("afishaClose").addEventListener("click",()=>window.hmpgPanels.close("afisha"));
      range.addEventListener("input",()=>{list.scrollLeft=Number(range.value)});list.addEventListener("scroll",syncRange,{passive:true});
      list.addEventListener("wheel",e=>{if(list.scrollWidth<=list.clientWidth+8)return;if(list.scrollHeight>list.clientHeight+8&&!e.shiftKey&&Math.abs(e.deltaY)>=Math.abs(e.deltaX))return;e.preventDefault();list.scrollLeft+=e.deltaX||e.deltaY;},{passive:false});
      $("afishaLabel").addEventListener("click",e=>{if(matchMedia("(hover:none)").matches){e.preventDefault();host.classList.toggle("regions-open")}});
      document.addEventListener("click",e=>{if(!host.contains(e.target))host.classList.remove("regions-open")});
      function rpcClient(signal){
        let id=0,session=null,protocol="2025-03-26";
        async function rpc(method,params,notification=false){
          const body={jsonrpc:"2.0",method,params};if(!notification)body.id=++id;
          const headers={"Content-Type":"application/json","Accept":"application/json, text/event-stream","Mcp-Protocol-Version":protocol};if(session)headers["Mcp-Session-Id"]=session;
          const ctl=new AbortController(),abort=()=>ctl.abort(),timer=setTimeout(abort,15000);if(signal.aborted)abort();signal.addEventListener("abort",abort,{once:true});
          try{
            const response=await fetch(API,{method:"POST",headers,body:JSON.stringify(body),signal:ctl.signal,cache:"no-store",credentials:"omit"});
            if(!response.ok)throw Error("HTTP "+response.status);
            session=response.headers.get("Mcp-Session-Id")||session;
            if(notification||response.status===202)return null;
            const text=await response.text();let result;
            try{result=JSON.parse(text)}catch(_){for(const line of text.split("\n"))if(line.startsWith("data:")){try{const d=JSON.parse(line.slice(5));if(d.id===body.id){result=d;break;}}catch(_){}}}
            if(!result||result.id!==body.id||result.error||!result.result)throw Error("Некорректный ответ афиши");
            return result.result;
          }finally{clearTimeout(timer);signal.removeEventListener("abort",abort);}
        }
        return {async init(){const r=await rpc("initialize",{protocolVersion:protocol,capabilities:{},clientInfo:{name:"HMPG",version:"1.2"}});protocol=r.protocolVersion||protocol;await rpc("notifications/initialized",{},true);},async tool(name,args){const r=await rpc("tools/call",{name,arguments:args});if(r.isError||!r.structuredContent)throw Error("Источник не подтвердил данные");return r.structuredContent;}};
      }
      const knownCity=id=>({slug:id,name:cities[id],timezone:["spb",...Object.keys(towns),"moscow","kzn","nnv","rostov-na-donu","krd"].includes(id)?"Europe/Moscow":({ekb:"Asia/Yekaterinburg",perm:"Asia/Yekaterinburg",nsk:"Asia/Novosibirsk",krasnoyarsk:"Asia/Krasnoyarsk",kaliningrad:"Europe/Kaliningrad",smr:"Europe/Samara"})[id]||"Europe/Moscow"});
      async function requestedCities(client,p){
        if(p.region==="spb-lo"||p.region==="lo")return [...(p.region==="spb-lo"?["spb"]:[]),...Object.keys(towns)].map(knownCity);
        if(p.region!=="custom")return [knownCity(p.region)];
        if(!p.city)throw Error("Укажите город");
        const result=await client.tool("list_cities",{query:p.city,limit:5});
        const c=result.overview?.city;
        if(!c||typeof c.slug!=="string"||typeof c.name!=="string"||typeof c.timezone!=="string")throw Error("Город не найден в источнике");
        return [c];
      }
      async function collect(p,signal){
        const client=rpcClient(signal);await client.init();
        const locations=await requestedCities(client,p),rows=[],failed=[],partial=[];
        let successfulQueries=0;const deadline=Date.now()+120000;
        for(const location of locations){
          if(signal.aborted)throw Error("Отменено");
          if(Date.now()>deadline){failed.push(location.name);continue;}
          const from=localDate(Date.now(),location.timezone),to=addDays(from,p.days);
          // Larger city gets the genre aliases; small towns receive one search
          // per refresh to avoid excessive requests. No request for user location.
          let terms=p.genre==="custom"?[p.query]:genres[p.genre].queries;
          if(locations.length>1&&location.slug!=="spb")terms=terms.slice(0,1);
          let ok=0;
          for(const term of terms){
            if(signal.aborted)throw Error("Отменено");
            const args={city:location.slug,date_from:from,date_to:to,limit:20,sort:term?"relevance":"soonest"};
            if(p.genre!=="any")args.categories=["music","festival"];
            if(term)args.query=term;
            try{
              let cursor=null;
              for(let page=0;page<(location.slug==="spb"||locations.length===1?2:1);page++){
                const result=await client.tool("search_events",{...args,...(cursor?{cursor}:{})});
                if(result.city?.slug!==location.slug||!Array.isArray(result.events))throw Error("Другой город в ответе");
                for(const e of result.events){const row=normalizeEvent(e,location,p,from,to,location.timezone);if(row)rows.push(row);}
                cursor=typeof result.next_cursor==="string"&&result.next_cursor?result.next_cursor:null;
                if(!cursor)break;
              }
              if(cursor)partial.push(location.name);
              ok++;successfulQueries++;
            }catch(e){if(signal.aborted)throw e;failed.push(location.name);}
          }
          if(!ok)failed.push(location.name);
        }
        if(!successfulQueries&&rows.length===0)throw Error("Не удалось получить полную афишу");
        return {rows:dedup(rows),failed:[...new Set(failed)],partial:[...new Set(partial)],cities:locations.map(x=>x.name)};
      }
      function refresh(force=false){
        if(!prefs.on)return Promise.resolve();
        const now=Date.now(),p={...prefs},key=keyFor(p),cached=readCache(p);
        if(active?.key===key)return active.promise;
        if(!force&&cached&&cacheAge(cached)<TTL){render(cached.rows,cached.message||"Данные из кеша");return Promise.resolve();}
        if(!force&&now-lastStart<60000)return Promise.resolve();
        if(active)active.ctl.abort();const token=++generation,ctl=new AbortController();lastStart=now;
        render(cached?.rows||[],"Обновление афиши…");
        const job={key,ctl,promise:null};active=job;
        job.promise=(async()=>{
          try{
            const data=await collect(p,ctl.signal);
            if(token!==generation||!prefs.on)return;
            let message="";
            if(data.failed.length&&cached){
              const keep=cached.rows.filter(e=>data.failed.includes(e.city));
              data.rows=dedup([...data.rows,...keep]);if(keep.length)message+=" Часть данных из кеша.";
            }
            message=(data.rows.length?"Найдено: "+data.rows.length:"Подходящие события в выдаче не найдены.")+message;
            if(data.failed.length)message+=" Не проверены: "+data.failed.join(", ")+".";
            if(data.partial.length)message+=" Выдача ограничена источником.";
            if(p.region==="spb-lo"||p.region==="lo")message+=" ЛО: доступные города, не вся область.";
            cacheWidget(CACHE,{key,at:Date.now(),rows:data.rows,message});
            render(data.rows,message);
          }catch(e){
            if(token!==generation||!prefs.on)return;
            render(cached?.rows||[],(cached?"Кеш: ":"")+"Источник недоступен. "+cleanText(e.message,100));
          }finally{if(active===job)active=null;}
        })();return job.promise;
      }
      function stop(){generation++;active?.ctl.abort();active=null;lastStart=-Infinity;}
      toggle.addEventListener("change",()=>{prefs.on=toggle.checked;savePrefs();if(!prefs.on){stop();render([],"");info.textContent="Афиша отключена."}else refresh(true)});
      $("afishaApply").addEventListener("click",()=>{
        const next=validPrefs({on:toggle.checked,region:region.value,city:city.value,genre:genre.value,query:query.value,days:Number(period.value)});
        if(next.region==="custom"&&!next.city){info.textContent="Укажите название города.";return}
        if(next.genre==="custom"&&!next.query){info.textContent="Укажите жанр или исполнителя.";return}
        if(keyFor(next)!==keyFor(prefs))stop();prefs=next;savePrefs();reflect();if(prefs.on)refresh(true);
      });
      $("afishaRefresh").addEventListener("click",()=>{if(!active&&Date.now()-lastStart>=60000)refresh(true);});
      window.refreshAfisha=()=>refresh();
      if(prefs.on){box.hidden=false;render([],"Загрузка афиши…");refresh();}
      setInterval(()=>{if(!document.hidden&&navigator.onLine!==false)refresh()},TTL);
      document.addEventListener("visibilitychange",()=>{if(!document.hidden&&navigator.onLine!==false)refresh()});
      window.addEventListener("online",()=>refresh());
    })();
