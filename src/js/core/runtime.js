    const $ = (id) => document.getElementById(id);
    const viewportMode=()=>innerWidth<900||innerHeight<540?'mini':innerWidth<1600||innerHeight<720?'fitted':'desktop';
    const compactViewport=()=>viewportMode()!=='desktop';
    // Background refreshes are optional; explicit refreshes still run immediately.
    // Keep only one current request per widget/region and resume stale feeds on return.
    function scheduleWidgetRefresh(load, interval, key = () => "", control = null) {
      let active = null, lastKey = null, lastStart = -Infinity, timer = 0;
      const online=()=>navigator.onLine!==false;
      const enabled=()=>!control||control.checked;
      const automatic=()=>enabled()&&!document.hidden&&online();
      function disarm(){if(timer)clearTimeout(timer);timer=0;}
      function arm(delay){disarm();if(automatic())timer=setTimeout(()=>{timer=0;periodic();},delay);}
      function refresh(){
        if(!enabled()){disarm();return Promise.resolve();}
        const k=key();
        if(active&&active.key===k){if(!timer)arm(interval);return active.promise;}
        const job={key:k,promise:null,reconnect:false};
        active=job;lastKey=k;lastStart=online()?Date.now():-Infinity;arm(interval);
        job.promise=Promise.resolve().then(()=>{if(enabled())return load();}).catch(()=>{}).finally(()=>{
          if(active!==job)return;
          active=null;
          if(job.reconnect&&automatic())refresh();
        });
        return job.promise;
      }
      function periodic(){if(automatic())refresh();}
      function resume(){
        if(!automatic()){disarm();return;}
        const elapsed=Date.now()-lastStart;
        if(key()!==lastKey||elapsed>=interval)refresh();else arm(Math.max(1,interval-elapsed));
      }
      function disconnected(){disarm();lastStart=-Infinity;}
      function reconnected(){
        lastStart=-Infinity;
        if(!automatic())return;
        if(active&&active.key===key()){active.reconnect=true;return;}
        refresh();
      }
      function toggle(){
        if(!enabled()){disarm();lastStart=-Infinity;return;}
        if(!document.hidden)refresh();
      }
      document.addEventListener("visibilitychange",resume);
      window.addEventListener("offline",disconnected);
      window.addEventListener("online",reconnected);
      control?.addEventListener("change",toggle);
      if(online())resume();else if(!document.hidden&&enabled())refresh();
      return refresh;
    }
    function cacheWidget(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(_){return false}}
    function widgetCache(key){try{return JSON.parse(localStorage.getItem(key)||"null")}catch(_){return null}}
    function cacheAge(data){const age=Date.now()-data?.at;return Number.isFinite(age)&&age>=0?age:Infinity;}
    // Include response-body consumption in the deadline, not just headers.
    async function fetchWidgetData(url, format = "json", timeout = 10000) {
      if(navigator.onLine===false)throw Error("Нет подключения к сети");
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeout);
      try {
        const response = await fetch(url, {cache:"no-store", signal:ctrl.signal});
        if (!response.ok) throw new Error("HTTP " + response.status);
        return await response[format]();
      } finally { clearTimeout(timer); }
    }
