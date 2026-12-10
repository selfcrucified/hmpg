    (function uavWidget() {
      const box = $("uav"), panel = $("uavPanel"), control=$("uavOn"), host=$("uavControl");
      const enabled=()=>control.checked;
      try{control.checked=localStorage.getItem("wd_uav_on")!=="0";}catch(_){} 
      const regionsOpen=()=>!!host?.matches(":hover,:focus-within,.regions-open");
      const defaults = {"RU-SPE":"Санкт-Петербург","RU-LEN":"Ленинградская область"};
      const names = {...defaults};
      const key = "wd_uav_confirmed_v2", selectionKey="wd_uav_regions_v1", catalogKey="wd_uav_catalog_v1";
      const primary = "https://pulse.errata.page/api/alerts/?series=0";
      const catalogURL = "https://api.errata.page/v1/regions?lang=ru";
      function readLocal(k,f){try{return JSON.parse(localStorage.getItem(k)||"null")??f}catch(_){return f}}
      function writeLocal(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(_){return false}}
      function mergeCatalog(data) {
        if(!data || typeof data!=="object" || Array.isArray(data)) return false;
        const entries=Object.entries(data).filter(([id,name])=>/^RU-[A-Z0-9]{2,4}$/.test(id)&&typeof name==="string"&&name.trim()&&name.length<=120);
        if(entries.length<=2 || !entries.some(([id])=>id==="RU-LEN") || !entries.some(([id])=>id==="RU-SPE")) return false;
        for(const [id,name] of entries) names[id]=name.trim();
        return true;
      }
      mergeCatalog(readLocal(catalogKey,null));
      let selected=readLocal(selectionKey,Object.keys(defaults));
      selected=Array.isArray(selected)?[...new Set(selected.filter(id=>typeof id==="string"&&Object.prototype.hasOwnProperty.call(names,id)))]:[];
      if(!selected.length) selected=Object.keys(defaults);
      const settings=$("uavRegionSettings"), regionList=$("uavRegionList"), regionSearch=$("uavRegionSearch"), regionSummary=$("uavRegionSummary"), regionInfo=$("uavRegionInfo");
      let catalogBusy=false,catalogChecked=false, storageOK=true;
      function covered(data,fromPrimary,id) {
        return !!data && (fromPrimary===true || data.hmpg_scope==="all" || Object.prototype.hasOwnProperty.call(defaults,id));
      }
      const fallback = "https://raw.githubusercontent.com/selfcrucified/hmpg/hmpg-uav-feed/uav-status.json";
      let saved = {}, busy = false, lastTry = -Infinity, lastUpdated = 0, lastData = null;
      let lastSource = null, requestOK = false, retryDelay = 60000, timerId = 0, generation = 0;
      saved=readLocal(key,{});
      if(!saved || typeof saved!=="object" || Array.isArray(saved))saved={};
      const stamp = v => typeof v === "string" ? Date.parse(v) : NaN;
      const time = v => Number.isFinite(stamp(v)) ? new Date(v).toLocaleString("ru-RU",{timeZone:"Europe/Moscow",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})+" МСК" : "";
      function parse(data, limit) {
        const age = Date.now()-stamp(data?.updated);
        if (data?.schema!==2 || !Number.isFinite(age) || age < -60000 || age > limit ||
            !Array.isArray(data.sources) || !data.sources.length || data.unknown_regions?.length ||
            !data.active || Array.isArray(data.active) || typeof data.active!=="object" ||
            !data.cleared || Array.isArray(data.cleared) || typeof data.cleared!=="object") throw Error("Неполные или устаревшие данные");
        return data;
      }
      async function get(url,limit) {
        const c=new AbortController(), timer=setTimeout(()=>c.abort(),8000);
        try {
          const response=await fetch(url,{cache:"no-store",signal:c.signal});
          if(!response.ok) throw Error("HTTP "+response.status);
          return parse(await response.json(),limit);
        } finally { clearTimeout(timer); }
      }
      function apply(data, fromPrimary) {
        const updated=stamp(data.updated), age=Date.now()-updated;
        if(updated<lastUpdated) return false;
        lastUpdated=updated; lastData=data; lastSource=fromPrimary?"primary":"fallback";
        const freshPrimary=fromPrimary===true && age>=-60000 && age<=180000;
        if(mergeCatalog(data.hmpg_regions)){writeLocal(catalogKey,names);if(regionsOpen())drawRegions();}
        for (const id of selected) {
          if(!covered(data,fromPrimary,id))continue;
          const a=data.active[id], clear=data.cleared[id];
          const prev=saved[id], at=a?.last || a?.since;
          // An observation of absence is not an official all-clear. A newer
          // snapshot may report an ongoing alert with an older start/last time.
          const observation=prev?.status==="no-active";
          if (a?.uav===true && Number.isFinite(stamp(at)) &&
              (!prev || (observation ? updated>stamp(prev.at) : stamp(at)>=stamp(prev.at)))) {
            saved[id]={status:"alert",at,stale:a.stale===true};
          } else if (Number.isFinite(stamp(clear)) &&
                     (!prev || stamp(clear)>=stamp(prev.at)) && a?.uav!==true) {
            saved[id]={status:"clear",at:clear};
          } else if (prev?.status==="alert" && freshPrimary &&
                     updated>=stamp(prev.at) &&
                     (!Object.prototype.hasOwnProperty.call(data.active,id) ||
                      (a && !Array.isArray(a) && typeof a==="object" && a.uav===false))) {
            // The fresh primary feed no longer reports this alert. Keep the
            // original event timestamp; never invent an official end time.
            saved[id]={status:"no-active",at:data.updated,lastAlertAt:prev.at};
          }
        }
        try { localStorage.setItem(key,JSON.stringify(saved)); } catch (_) {}
        return true;
      }
      function render() {
        if(!enabled()){box.hidden=true;box.title="";panel.textContent="";return;}
        if(document.body.classList.contains("preview-on")) return;
        const rows=[];
        let live=false;
        const age=Date.now()-lastUpdated;
        const fresh=!!lastData && requestOK && navigator.onLine!==false && age>=-60000 && age<=180000;
        for(const id of selected) {
          const prev=saved[id];
          if(prev?.status!=="alert") continue;
          const a=lastData?.active[id];
          const confirmed=fresh && covered(lastData,lastSource==="primary",id) && a?.uav===true && a.stale!==true && Number.isFinite(stamp(a.last||a.since)) && stamp(a.last||a.since)>=stamp(prev.at);
          live ||= !!confirmed;
          rows.push(names[id]+": "+(confirmed?"Опасность БПЛА":"Последняя угроза, актуальность не подтверждена")+" ("+time(prev.at)+")");
        }
        // Silence is not an all-clear. Hide the aircraft only if the feed
        // is fresh and no saved alert remains; use a neutral ? otherwise.
        const unknown=!fresh || selected.some(id=>{
          if(!covered(lastData,lastSource==="primary",id))return true;
          const entry=lastData?.active[id];
          return Object.prototype.hasOwnProperty.call(lastData?.active||{},id) &&
            (!entry || typeof entry!=="object" || Array.isArray(entry) ||
              (entry.uav!==false && (entry.uav!==true || !Number.isFinite(stamp(entry.last||entry.since)) || entry.stale===true)));
        });
        const status=live?"alert":rows.length?"stale":unknown?"unknown":"no-active";
        box.hidden=status==="no-active";
        box.dataset.status=status;
        const detail=[...rows];
        if(unknown) detail.push("Актуальность данных не подтверждена. Отсутствие предупреждения не означает отбой.");
        if(lastUpdated) detail.push("Последний ответ: "+time(new Date(lastUpdated).toISOString()));
        if(lastSource) detail.push("Источник: "+(lastSource==="primary"?"Пульс хаоса (errata.page)":"резервная копия GitHub"));
        detail.push("Проверяйте официальные оповещения МЧС.");
        box.title=box.hidden?"":detail.join(" / ");
        panel.textContent=box.hidden?"":detail.join("\n");
        panel.style.whiteSpace="pre-line";
      }
      function schedule(delay) {
        clearTimeout(timerId); timerId=0;
        if(enabled()&&navigator.onLine!==false) timerId=setTimeout(load,Math.max(0,delay));
      }
      async function load(force=false) {
        render();
        if(!enabled()||busy) return;
        if(navigator.onLine===false){clearTimeout(timerId);timerId=0;return;}
        const remaining=retryDelay-(Date.now()-lastTry);
        if(force!==true && remaining>0){schedule(remaining);return;}
        clearTimeout(timerId);timerId=0;busy=true;lastTry=Date.now();
        const token=generation;
        let fromPrimary=false;
        try {
          let data;
          try { data=await get(primary,180000); fromPrimary=true; }
          catch (_) {
            if(token!==generation || navigator.onLine===false) return;
            data=await get(fallback,1200000);
          }
          if(token!==generation || navigator.onLine===false) return;
          requestOK=apply(data,fromPrimary);
        } catch (_) { if(token===generation) requestOK=false; }
        finally {
          busy=false;
          // The provider caches answers for a minute and asks clients to poll no faster.
          retryDelay=60000;
          render();
          if(token!==generation && enabled()&&navigator.onLine!==false) schedule(Math.max(0,retryDelay-(Date.now()-lastTry)));
          else schedule(Math.max(0,retryDelay-(Date.now()-lastTry)));
        }
      }
      function updateRegionSummary() {
        if(!regionSummary)return;
        regionSummary.textContent="БПЛА";
        regionSummary.title=selected.map(id=>names[id]).join(", ");
      }
      function setRegions(ids) {
        const next=[...new Set(ids.filter(id=>Object.prototype.hasOwnProperty.call(names,id)))];
        if(!next.length)return false;
        selected=next;
        storageOK=writeLocal(selectionKey,selected);
        // The last national snapshot can be used immediately, but a legacy
        // regional fallback must never confirm an unrequested region.
        const age=Date.now()-lastUpdated;
        if(requestOK&&lastData&&navigator.onLine!==false&&age>=-60000&&age<=(lastSource==="primary"?180000:1200000))apply(lastData,lastSource==="primary");
        updateRegionSummary();render();return true;
      }
      function drawRegions() {
        if(!regionList || !regionSearch)return;
        const q=regionSearch.value.trim().toLocaleLowerCase("ru");
        const items=Object.entries(names).sort((a,b)=>a[1].localeCompare(b[1],"ru")).filter(([id,name])=>!q||(name+" "+id).toLocaleLowerCase("ru").includes(q));
        const frag=document.createDocumentFragment();
        for(const [id,name] of items){
          const label=document.createElement("label"),input=document.createElement("input"),span=document.createElement("span");
          input.type="checkbox";input.checked=selected.includes(id);input.disabled=input.checked&&selected.length===1;input.dataset.region=id;span.textContent=name;
          input.addEventListener("change",()=>{
            const next=input.checked?[...selected,id]:selected.filter(x=>x!==id);
            setRegions(next);drawRegions();
            const replacement=[...regionList.querySelectorAll("input")].find(el=>el.dataset.region===id);
            replacement?.focus({preventScroll:true});
          });
          label.append(input,span);frag.append(label);
        }
        if(!items.length){const empty=document.createElement("div");empty.textContent="Регионы не найдены";frag.append(empty);}
        const scroll=regionList.scrollTop;
        regionList.replaceChildren(frag);regionList.scrollTop=scroll;
        updateRegionSummary();
      }
      async function getCatalogJSON(url){
        const c=new AbortController(), timer=setTimeout(()=>c.abort(),8000);
        try{
          const response=await fetch(url,{cache:"no-store",signal:c.signal});
          if(!response.ok)throw Error("HTTP "+response.status);
          return await response.json();
        }finally{clearTimeout(timer);}
      }
      function catalogNotice(message) {
        if(regionInfo)regionInfo.textContent=message+(storageOK?"":" Настройки не удалось сохранить в браузере.");
      }
      async function refreshCatalog() {
        if(catalogBusy||catalogChecked)return;
        if(navigator.onLine===false){catalogNotice("Нет связи. Доступны ранее загруженные регионы.");return;}
        catalogBusy=true;catalogNotice("Загрузка справочника…");
        try{
          let ok=false;
          try{const d=await getCatalogJSON(fallback);ok=mergeCatalog(d?.hmpg_regions);}catch(_){}
          if(!ok){
            const d=await getCatalogJSON(catalogURL);
            if(!Array.isArray(d?.regions))throw Error("Invalid region catalog");
            ok=mergeCatalog(Object.fromEntries(d.regions.filter(r=>r&&typeof r.code==="string").map(r=>[r.code,r.name_ru||r.name_en||r.code])));
          }
          if(!ok)throw Error("Incomplete region catalog");
          catalogChecked=true;writeLocal(catalogKey,names);drawRegions();
          catalogNotice("Доступно регионов: "+Object.keys(names).length+". Покрытие источников неодинаково.");
        }catch(_){catalogNotice("Справочник недоступен. Показаны ранее известные регионы.");}
        finally{catalogBusy=false;}
      }
      if(settings&&regionList&&regionSearch){
        updateRegionSummary();drawRegions();
        regionSearch.addEventListener("input",drawRegions);
        const openRegions=()=>{drawRegions();refreshCatalog();};
        host.addEventListener("mouseenter",openRegions);
        host.addEventListener("focusin",()=>{if(!catalogBusy&&!catalogChecked)refreshCatalog();});
        regionSummary.addEventListener("click",event=>{
          if(!matchMedia("(hover: none)").matches)return;
          event.preventDefault();
          if(host.classList.toggle("regions-open"))openRegions();
        });
        document.addEventListener("click",event=>{if(!host.contains(event.target))host.classList.remove("regions-open");});
        host.addEventListener("keydown",event=>{if(event.key==="Escape"){host.classList.remove("regions-open");document.activeElement?.blur();}});
        $("uavRegionReset")?.addEventListener("click",()=>{setRegions(Object.keys(defaults));drawRegions();});
      }
      control.addEventListener("change",()=>{
        try{localStorage.setItem("wd_uav_on",enabled()?"1":"0");}catch(_){}
        generation++;requestOK=false;clearTimeout(timerId);timerId=0;
        render();
        if(enabled())load();
      });
      window.refreshUav=()=>load();
      render(); load();
      document.addEventListener("visibilitychange",()=>{if(!document.hidden)load();});
      window.addEventListener("focus",()=>load());
      window.addEventListener("offline",()=>{generation++;requestOK=false;clearTimeout(timerId);timerId=0;render();});
      window.addEventListener("online",()=>{generation++;lastTry=-Infinity;load(true);});
    })();
