    (function khlWidget() {
      const box = $("khl");
      const list = $("khlList");
      const range = $("khlRange");
      const vrange = $("khlVRange");
      function openSport() {
        if(!window.hmpgPanels.open("khl"))return;
        pinSport(box);
        clearTimeout(box._shut);
        box._shut = setTimeout(() => { if (!box._over) window.hmpgPanels.close("khl"); }, 3000);
      }
      box.querySelector(".khl-tab").addEventListener("mouseenter", openSport);
      box.querySelector(".khl-tab").addEventListener("click", openSport);
      box.querySelector(".khl-panel").addEventListener("mouseenter", () => { box._over = true; clearTimeout(box._shut); });
      box.querySelector(".khl-panel").addEventListener("mouseleave", () => { window.hmpgPanels.close("khl"); });
      function side(name, logo) {
        const wrap = document.createElement("span");
        wrap.className = "side";
        const img = document.createElement("img");
        setSportImage(img,logo);
        img.alt = name;
        const nm = document.createElement("span");
        nm.className = "nm";
        nm.textContent = name;
        wrap.append(img, nm);
        return wrap;
      }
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
      function paint(rows) {
        rows=safeSportRows(selectDays(rows),"khl");
        list.replaceChildren();
        const groups=[];
        for(const row of rows){
          const key=dayKey(row.at);
          let group=groups.find(g=>dayKey(g[0].at)===key);
          if(!group){group=[];groups.push(group);}
          group.push(row);
        }
        if (!groups.length) { box.hidden = true; window.hmpgPanels.close("khl"); return; }
        groups.forEach((games) => {
          const col = document.createElement("div");
          col.className = "col";
          const h = document.createElement("div");
          h.className = "day";
          h.textContent = games[0].day;
          col.append(h);
          games.forEach((g) => {
            const a = document.createElement("a");
            const href=safeSportLink(`https://www.khl.ru/game/${g.id}/`,"khl");
            if(!href)return;
            a.href=href;
            a.target = "_blank";
            a.rel = "noopener";
            if (g.state === "in_progress") a.classList.add("onair");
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
            const sc = document.createElement("span");
            sc.className = "sc" + (g.state === "in_progress" ? " live" : "");
            sc.textContent = g.label;
            if (g.state === "finished") {
              const parts = String(g.score || g.label).split(":");
              if (parts.length === 2 && !Number.isNaN(Number(parts[0])) && !Number.isNaN(Number(parts[1]))) {
                const left = Number(parts[0]);
                const right = Number(parts[1]);
                if (left > right) { na.classList.add("win"); nb.classList.add("lose"); }
                if (right > left) { nb.classList.add("win"); na.classList.add("lose"); }
              }
            }
            a.append(imgA, dash, imgB, na, sc, nb);
            col.append(a);
          });
          list.append(col);
        });
        box.hidden = false;
        requestAnimationFrame(syncRange);
        setTimeout(syncRange, 80);
      }
      document.querySelector(".khl-panel").addEventListener("mouseenter", () => setTimeout(syncRange, 40));
      const DAY=86400000, MOSCOW_OFFSET=10800000, HORIZON=30;
      const calendarFormat=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Moscow",year:"numeric",month:"2-digit",day:"2-digit"});
      const clockFormat=new Intl.DateTimeFormat("ru-RU",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Moscow"});
      function dayKey(ts) {
        const parts=Object.fromEntries(calendarFormat.formatToParts(ts).map(p=>[p.type,p.value]));
        return parts.year+"-"+parts.month+"-"+parts.day;
      }
      function dayLabel(ts,now=Date.now()) {
        const key=dayKey(ts);
        if(key===dayKey(now))return "сегодня";
        if(key===dayKey(now+DAY))return "завтра";
        if(key===dayKey(now-DAY))return "вчера";
        const [,month,day]=key.split("-").map(Number);
        return day+" "+months[month-1];
      }
      const states=new Set(["in_progress","not_yet_started","finished"]);
      function selectDays(rows,now=Date.now()) {
        if(!Array.isArray(rows))return [];
        const today=dayKey(now),yesterday=dayKey(now-DAY);
        const valid=rows.filter(g=>g&&Number.isFinite(Number(g.at))&&Math.abs(Number(g.at))<8.64e15&&states.has(g.state)&&typeof g.a==="string"&&typeof g.b==="string"&&/^\d+$/.test(String(g.id))).sort((a,b)=>a.at-b.at);
        const next=valid.find(g=>dayKey(g.at)>today&&g.state==="not_yet_started");
        const nextDay=next?dayKey(next.at):null;
        return valid.filter(g=>{const key=dayKey(g.at);return key===yesterday||key===today||key===nextDay;}).map(g=>({...g,at:Number(g.at),day:dayLabel(g.at,now),label:g.state==="not_yet_started"?clockFormat.format(Number(g.at)):(g.score||"–")}));
      }
      function pick(events) {
        if(!Array.isArray(events))throw Error("Invalid KHL response");
        const byId=new Map();
        for(const row of events){
          const e=row?.event||row;
          if(!e?.team_a||!e.team_b||!/^\d+$/.test(String(e.khl_id))||!Number.isFinite(Number(e.start_at)))continue;
          if(![24,18,2].includes(Number(e.type_id))||!states.has(e.game_state_key))continue;
          const id=String(e.khl_id),prev=byId.get(id);
          if(!prev||e.score&&e.score!=="0:0"&&prev.score==="0:0")byId.set(id,e);
        }
        return [...byId.values()].map(e=>({id:e.khl_id,at:Number(e.start_at),state:e.game_state_key,score:e.score,a:e.team_a.name,b:e.team_b.name,aLogo:e.team_a.image,bLogo:e.team_b.image}));
      }
      async function query(from,to) {
        const url="https://khl.api.webcaster.pro/api/khl_mobile/events_v2.json?q[start_at_gt_time_from_unixtime]="+(Math.floor(from/1000)-1)+"&q[start_at_lt_time_from_unixtime]="+Math.floor(to/1000)+"&order_direction=asc";
        return pick(await fetchWidgetData(url));
      }
      function nextRows(rows,now){
        const today=dayKey(now);
        return selectDays(rows,now).filter(g=>dayKey(g.at)>today);
      }
      let futureScan={day:null,at:0,rows:[]};
      async function load() {
        const now=Date.now(),today=dayKey(now);
        let cached=[];
        try {
          const c=JSON.parse(localStorage.getItem("wd_khl")||"null");
          if(c&&cacheAge(c)<6*3600000)cached=selectDays(c.rows,now);
        }catch(_){}
        paint(cached);
        // Query full Moscow calendar days, not rolling 42-hour windows.
        const midnight=Math.floor((now+MOSCOW_OFFSET)/DAY)*DAY-MOSCOW_OFFSET;
        try{
          const near=await query(midnight-DAY,midnight+2*DAY);
          let rows=selectDays(near,now);
          if(!nextRows(rows,now).length){
            // Only scan the extended calendar when tomorrow has no matches.
            // Scan one week at a time; don't poll the entire month every minute.
            if(futureScan.day!==today||now-futureScan.at>=15*60000){
              try{
                let found=[];
                for(let offset=2;offset<=HORIZON;offset+=7){
                  const chunk=await query(midnight+offset*DAY,midnight+Math.min(offset+7,HORIZON+1)*DAY);
                  found=nextRows(chunk,now);
                  if(found.length)break;
                }
                futureScan={day:today,at:Date.now(),rows:found};
              }catch(_){
                // An unavailable schedule is not proof of no future games.
                futureScan={day:today,at:0,rows:nextRows(futureScan.day===today?futureScan.rows:cached,now)};
              }
            }
            rows=selectDays([...rows,...futureScan.rows],now);
          }
          cacheWidget("wd_khl",{rows,at:Date.now()});
          paint(rows);
        }catch(_){}
      }
      window.refreshKhl = scheduleWidgetRefresh(load, 60 * 1000);
    })();

