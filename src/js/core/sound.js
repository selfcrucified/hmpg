    // Original bell / mallet sound set, rendered locally as stereo PCM.
    function wavUrl(notes, timbre="glass") {
      const rate=32000, duration=Math.max(...notes.map(n=>n[0]))+1.9;
      const n=Math.ceil(duration*rate), left=new Float32Array(n), right=new Float32Array(n);
      const partials=timbre==="wood"?[[1,1,.32],[3.99,.24,.095],[9.02,.06,.045]]:timbre==="bell"?[[1,1,.62],[2.01,.27,.31],[2.76,.16,.22],[4.08,.08,.13]]:[[1,1,.48],[2.002,.23,.24],[3.01,.09,.12],[4.17,.035,.07]];
      for(const [at,f,amp=1,pan=0] of notes){
        const offset=Math.round(at*rate), l=Math.sqrt((1-pan)/2), r=Math.sqrt((1+pan)/2);
        for(let k=0;k<Math.min(n-offset,rate*1.65);k++){
          const t=k/rate, attack=1-Math.exp(-t/.006), tail=Math.min(1,(1.65-t)/.12);
          let x=0;for(const [ratio,gain,decay] of partials)x+=gain*Math.exp(-t/decay)*Math.sin(2*Math.PI*f*ratio*t);
          x*=amp*attack*tail;left[offset+k]+=x*l;right[offset+k]+=x*r;
        }
      }
      for(const [delay,gain] of [[.071,.11],[.119,.075],[.193,.045]]){
        const d=Math.round(delay*rate);for(let k=n-1;k>=d;k--){const l=left[k-d],r=right[k-d];left[k]+=r*gain;right[k]+=l*gain;}
      }
      let peak=.001;for(let k=0;k<n;k++)peak=Math.max(peak,Math.abs(left[k]),Math.abs(right[k]));
      const buf=new ArrayBuffer(44+n*4),v=new DataView(buf),str=(o,s)=>{for(let k=0;k<s.length;k++)v.setUint8(o+k,s.charCodeAt(k))};
      str(0,"RIFF");v.setUint32(4,36+n*4,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,n*4,true);
      for(let k=0;k<n;k++){v.setInt16(44+k*4,Math.round(left[k]/peak*24500),true);v.setInt16(46+k*4,Math.round(right[k]/peak*24500),true);}
      return URL.createObjectURL(new Blob([buf],{type:"audio/wav"}));
    }
    const sounds={
      start:wavUrl([[0,523.25,.8,-.3],[.16,659.25,.75,.2],[.34,783.99,1,.3],[.34,1046.5,.23,-.2]]),


      soon:wavUrl([[0,659.25,.75,-.2],[.26,587.33,.6,.2]],"wood"),
      end:wavUrl([[0,783.99,.7,.3],[.19,659.25,.7,-.2],[.38,523.25,1,0],[.38,329.63,.35,-.3]]),
      countdown:wavUrl(Array.from({length:4},(_,k)=>[[k*1.05,880,1,-.2],[k*1.05+.19,1174.66,.85,.2]]).flat(),"bell")
    };
    sounds.brk0=sounds.end;
    sounds.brk1=sounds.start;
    const gameSwitch=document.getElementById("gameSoundOn");
    try{gameSwitch.checked=localStorage.getItem("wd_game_sound")!=="0"}catch(_){}
    const gamePlayers=new Set();
    const gameCleanups=new WeakMap();
    function stopGameSounds(){for(const a of [...gamePlayers])gameCleanups.get(a)?.();}
    function playGameAudio(url,volume){
      const a=new Audio(url);a.volume=volume;gamePlayers.add(a);
      let released=false,timer=0;
      function clean(){
        if(released)return;released=true;clearTimeout(timer);
        gamePlayers.delete(a);gameCleanups.delete(a);
        for(const event of ["ended","error","abort"])a.removeEventListener(event,clean);
        a.pause();a.removeAttribute("src");a.load();
      }
      gameCleanups.set(a,clean);
      for(const event of ["ended","error","abort"])a.addEventListener(event,clean,{once:true});
      // All six game clips are under six seconds. Release a stalled channel.
      timer=setTimeout(clean,15000);
      try{Promise.resolve(a.play()).catch(clean)}catch(_){clean();}
    }
    gameSwitch.addEventListener("change",()=>{try{localStorage.setItem("wd_game_sound",gameSwitch.checked?"1":"0")}catch(_){}if(!gameSwitch.checked)stopGameSounds()});
    document.addEventListener("visibilitychange",()=>{if(document.hidden)stopGameSounds()});
    function impact(kind){
      const rate=22050,n=Math.floor(rate*.24),buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
      const str=(o,s)=>{for(let k=0;k<s.length;k++)v.setUint8(o+k,s.charCodeAt(k))};
      str(0,"RIFF");v.setUint32(4,36+n*2,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,n*2,true);
      let prev=0;for(let k=0;k<n;k++){const t=k/rate,noise=Math.random()*2-1,high=noise-prev;prev=noise;let x=0;
      if(kind==="card")x=high*.24*Math.sin(Math.PI*Math.min(1,t/.13))**2*(t<.13?1:0)+noise*.13*Math.exp(-Math.abs(t-.12)*160);
      else {const f=kind==="chip"?1700:650;for(const at of kind==="chip"?[0,.035,.075]:[0,.023]){const q=t-at;if(q>=0)x+=(Math.sin(2*Math.PI*f*q)*.45+Math.sin(2*Math.PI*f*2.37*q)*.2+noise*.3)*Math.exp(-q*(kind==="chip"?100:65));}}
      v.setInt16(44+k*2,Math.round(Math.max(-1,Math.min(1,x))*23000),true);}
      return URL.createObjectURL(new Blob([buf],{type:"audio/wav"}));
    }
    // Generate game-only PCM on first actual use, then reuse the same URL.
    const gameFactories=Object.freeze({card:()=>impact("card"),chip:()=>impact("chip"),tile:()=>impact("tile"),win:()=>wavUrl([[0,523.25],[.12,659.25],[.25,783.99]],"wood"),lose:()=>wavUrl([[0,392],[.18,311.13]],"wood"),push:()=>wavUrl([[0,440]],"wood")});
    const gameUrls=Object.create(null);
    window.hmpgGameSound=(kind,panel)=>{
      if(!gameSwitch.checked||!document.getElementById("soundOn").checked||document.hidden||!document.getElementById(panel)?.classList.contains("show")||!Object.hasOwn(gameFactories,kind)||gamePlayers.size>=4)return;
      const url=gameUrls[kind]||(gameUrls[kind]=gameFactories[kind]());
      playGameAudio(url,Number(document.getElementById("soundVolume").value)/100*.38);
    };
    const up=sounds.start;
    window.hmpgCountdownSound=sounds.countdown;
    const audio = new Audio(up);
    audio.preload = "auto";
    const soundOn = document.getElementById("soundOn"), soundVolume = document.getElementById("soundVolume");
    try { soundOn.checked = localStorage.getItem("wd_sound_on") !== "0"; soundVolume.value = localStorage.getItem("wd_sound_volume") ?? "85"; } catch (_) {}
    const soundLevel = () => Number(soundVolume.value)/100;
    audio.volume = soundLevel();
    const queue = [];
    let active = null, priming = false, unlocked = false, retryAt = 0, generation = 0;
    // A real audio track with zero samples: permission check without an audible bell.
    const silentPrime = (() => {
      const n=4000, buf=new ArrayBuffer(44+n*2), v=new DataView(buf);
      const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
      str(0,"RIFF");v.setUint32(4,36+n*2,true);str(8,"WAVE");str(12,"fmt ");
      v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
      v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);
      v.setUint16(34,16,true);str(36,"data");v.setUint32(40,n*2,true);
      return URL.createObjectURL(new Blob([buf],{type:"audio/wav"}));
    })();
    function audioStatus(state) {
      const button=document.getElementById("soundBtn"), hint=document.getElementById("soundStatus");
      const text=state==="ready"?"Звук разрешён":state==="blocked"?"Браузер заблокировал звук. Нажмите на страницу или разрешите автовоспроизведение в настройках сайта.":state==="off"?"Звук выключен":"Проверка разрешения на звук";
      button.title=text; hint.textContent=text; hint.hidden=state==="ready"||state==="off";
    }
    function failedAudio() {
      unlocked=false;retryAt=Date.now()+5000;audioStatus("blocked");
    }
    function drainAudio(force=false) {
      if (!soundOn.checked || active || priming || !queue.length || (!force&&Date.now()<retryAt)) return;
      const item=queue[0], token=++generation;
      active=item;
      audio.src=item.url;audio.volume=soundLevel();
      audio.play().then(() => {
        if (token!==generation||active!==item) return;
        unlocked=true;retryAt=0;audioStatus("ready");
        const i=queue.indexOf(item);if(i>=0)queue.splice(i,1);
        item.started=true;
        if(item.onStart)item.onStart();
      }).catch(() => {
        if(token!==generation||active!==item)return;
        active=null;failedAudio();
      });
    }
    audio.addEventListener("ended", () => {
      if(priming||!active||!active.started)return;
      active=null;drainAudio(true);
    });
    audio.addEventListener("error",()=>{
      if(priming||!active||!active.started)return;
      generation++;active=null;failedAudio();
    });
    function unlockAudio(force=false) {
      if (!soundOn.checked || active || priming) return;
      if (queue.length) { drainAudio(force); return; }
      if (unlocked || (!force&&Date.now()<retryAt)) return;
      priming=true;const token=++generation;
      audio.src=silentPrime;audio.volume=soundLevel();
      audio.play().then(() => {
        if(token!==generation)return;
        audio.pause();audio.currentTime=0;unlocked=true;retryAt=0;audioStatus("ready");
      }).catch(() => {if(token===generation)failedAudio();}).finally(() => {
        if(token!==generation)return;
        priming=false;audio.volume=soundLevel();drainAudio();
      });
    }
    function retryAudio() {if(queue.length)drainAudio();else if(!unlocked)unlockAudio();}
    for (const event of ["pointerdown","click","keydown","touchend"])
      document.addEventListener(event, () => unlockAudio(true), {passive:true});
    window.addEventListener("focus", () => { unlockAudio(true); tick(); });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) { unlockAudio(true); tick(); }
    });
    window.addEventListener("pageshow", () => { unlockAudio(true); tick(); });
    window.hmpgSound = {
      play(id,url,onStart) {
        if (!soundOn.checked) return;
        if(active?.id===id||queue.some(item=>item.id===id)){drainAudio();return;}
        queue.push({id,url,onStart,started:false});drainAudio();
      },
      stop(id) {
        for(let i=queue.length-1;i>=0;i--)if(queue[i].id===id)queue.splice(i,1);
        if(active?.id===id){generation++;active=null;audio.pause();drainAudio(true);}
      },
      retry: retryAudio,
      unlock: () => unlockAudio(true)
    };
    function syncSound() {
      document.getElementById("soundVolumeVal").textContent = soundVolume.value + "%";
      audio.volume = soundLevel();
      try { localStorage.setItem("wd_sound_on",soundOn.checked?"1":"0"); localStorage.setItem("wd_sound_volume",soundVolume.value); } catch (_) {}
      if (!soundOn.checked) { generation++; queue.length=0; active=null; priming=false; unlocked=false; retryAt=0; audio.pause(); audioStatus("off"); stopGameSounds(); }
      else unlockAudio(true);
    }
    soundOn.addEventListener("change",syncSound);
    soundVolume.addEventListener("input",syncSound);
    document.getElementById("soundVolumeVal").textContent=soundVolume.value+"%";
    const soundBtn=document.getElementById("soundBtn"), soundPanel=document.getElementById("soundPanel");
    soundBtn.addEventListener("click",e=>{e.stopPropagation();const open=soundPanel.style.display!=="block";soundPanel.style.display=open?"block":"none";soundBtn.setAttribute("aria-expanded",String(open));document.getElementById("widgetsPanel").style.display="none";});
    document.addEventListener("click",e=>{if(!soundPanel.contains(e.target)&&e.target!==soundBtn){soundPanel.style.display="none";soundBtn.setAttribute("aria-expanded","false");}});
    soundPanel.querySelectorAll("[data-sound-preview]").forEach(btn=>btn.addEventListener("click",()=>{const id=btn.dataset.soundPreview;if(!soundOn.checked)return;if(id==="countdown"){window.hmpgPreviewTimer?.();return;}window.hmpgSound.stop("preview");window.hmpgSound.play("preview",sounds[id]);}));
