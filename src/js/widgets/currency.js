    (function fxWidget() {
      const el=$("fx"),key="wd_fx_rates_v1";
      function paint(d,stale){
        if(!Number.isFinite(d?.usd)||d.usd<=0||!Number.isFinite(d?.eur)||d.eur<=0)return false;
        $("fxUsd").textContent=`$ ${d.usd.toFixed(1)}`;
        $("fxEur").textContent=`€ ${d.eur.toFixed(1)}`;
        el.title=stale?"Последние сохранённые курсы: "+new Date(d.at).toLocaleString("ru-RU",{timeZone:"Europe/Moscow"})+" МСК":"";
        return true;
      }
      async function load(){
        const saved=widgetCache(key);
        if(cacheAge(saved)<=7*86400000)paint(saved,true);
        else{$("fxUsd").textContent="$ —";$("fxEur").textContent="€ —";el.title="Нет актуальных данных";}
        if(navigator.onLine===false)return;
        try{
          const data=await fetchWidgetData("https://www.cbr-xml-daily.ru/daily_json.js");
          const d={usd:data.Valute.USD.Value,eur:data.Valute.EUR.Value,at:Date.now()};
          if(paint(d,false))cacheWidget(key,d);
        }catch(_){}
      }
      window.refreshFx=scheduleWidgetRefresh(load,30*60000,undefined,fxEl);
    })();

