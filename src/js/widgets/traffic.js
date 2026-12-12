    (function jamWidget() {
      const box = $("jam");
      const num = $("jamN");
      const panel = $("jamText");
      function paint(level, hint) {
        const n = Number(level);
        box.classList.remove("good", "mid", "bad");
        if (!Number.isFinite(n)) {
          box.hidden = true;
          num.textContent = "";
          panel.textContent = "";
          return;
        }
        num.textContent = String(n);
        box.classList.add(n >= 7 ? "bad" : n >= 4 ? "mid" : "good");
        panel.textContent = hint || (n >= 7 ? "Серьёзные пробки" : n >= 4 ? "Местами затруднения" : "Дороги свободны");
        box.hidden = false;
      }
      let request = 0;
      async function load() {
        const token=++request,id=($("jamRegion")&&$("jamRegion").value)||"38",cacheKey="wd_jam2_"+id;
        const cached=widgetCache(cacheKey),age=cacheAge(cached);
        const valid=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=10;
        const isCurrent=()=>token===request&&id===(($("jamRegion")&&$("jamRegion").value)||"38");
        const hasCache=age<=15*60000&&valid(cached?.level);
        if(hasCache){paint(cached.level,cached.hint);box.title=age<50000?"":"Последние сохранённые данные о пробках";if(age<50000)return;}
        else {box.hidden=true;box.title="";}
        if(navigator.onLine===false)return;
        try{
          const data=await fetchWidgetData("https://jam.api.2gis.com/meta?reg="+encodeURIComponent(id)+"&time&score");
          if(!isCurrent())return;
          const row=Array.isArray(data)?(data.find(x=>String(x.id)===String(id))||(data.length===1&&data[0]?.id==null?data[0]:null)):null;
          const level=row?.score==null?NaN:Number(row.score);
          if(!valid(level))throw Error("Нет данных для региона");
          const hint=level>=7?"Серьёзные пробки":level>=4?"Местами затруднения":"Дороги свободны";
          cacheWidget(cacheKey,{level,hint,at:Date.now()});paint(level,hint);box.title="";
        }catch(_){if(isCurrent()){box.hidden=!hasCache;box.title=hasCache?"Последние сохранённые данные о пробках":"";}}
      }
      window.refreshJam = scheduleWidgetRefresh(load, 60 * 1000, () => ($("jamRegion") && $("jamRegion").value) || "38", jamEl);
    })();
