    // Portable, local-only backup. A whitelist explicitly excludes live feed state,
    // cache entries and recovery records. Import never executes file contents.
    (function portableData(){
      const flags="wd_short wd_work wd_search wd_wx wd_cal wd_fx wd_jam wd_games wd_timer wd_favorites_on wd_fav_auto_v2 wd_fav_five_slots_layout_v1 wd_game_sound wd_sound_on wd_custom_bg_enabled wd_uav_on".split(" ");
      const timeKeys="wd_start wd_end wd_break_start wd_break_end".split(" ");
      const ranges={wd_fade:[10,100],wd_bgdim:[0,70],wd_fontsize:[20,100],wd_sound_volume:[0,100],wd_jam_region_index:[0,8]};
      const options={wd_font:"fontPick",wd_search_engine:"searchEngine",wd_region:"regionPick",wd_jam_region:"jamRegion"};
      const jsonKeys="wd_ambience wd_tasks wd_layout4 wd_favorite_sites_v1 wd_favorite_visit_counts_v2 wd_fav_hidden_auto_v1 wd_uav_regions_v1 wd_uav_catalog_v1 wd_concert_prefs_v1".split(" ");
      const themeKeys=Array.from({length:6},(_,i)=>"wd_theme_preset_theme"+(i+1));
      const keys=[...flags,...timeKeys,...Object.keys(ranges),...Object.keys(options),...jsonKeys,...themeKeys,"wd_active_theme","wd_color","wd_casino","wd_poker_bank"];
      const allowed=new Set(keys),MAX_BG=20*1024*1024,MAX_FILE=32*1024*1024,MAX_STORE=4*1024*1024;
      const isObj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
      const inRange=(v,a,b)=>typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b;
      const isFlag=x=>x===""||x==="0"||x==="1";
      const regionCode=x=>typeof x==="string"&&/^RU-[A-Z0-9]{2,4}$/.test(x);
      const themeFont=x=>typeof x==="string"&&[...$("fontPick").options].some(o=>o.value===x);
      const safeUrl=x=>{try{const u=new URL(x);return typeof x==="string"&&x.length<=4096&&["http:","https:"].includes(u.protocol)&&!!u.hostname&&!u.username&&!u.password}catch(_){return false}};
      const point=x=>isObj(x)&&inRange(x.x,0,1)&&inRange(x.y,0,1);
      function validValue(k,v){
        if(typeof v!=="string"||v.length>MAX_STORE)return false;
        if(flags.includes(k))return isFlag(v);
        if(timeKeys.includes(k))return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
        if(Object.hasOwn(ranges,k))return v.trim()!==""&&inRange(Number(v),...ranges[k]);
        if(Object.hasOwn(options,k))return [...$(options[k]).options].some(o=>o.value===v);
        if(k==="wd_active_theme")return /^theme[1-6]$/.test(v);
        if(k==="wd_color")return /^\d{1,3},\d{1,3},\d{1,3}$/.test(v)&&v.split(",").every(n=>inRange(Number(n),0,255));
        if(k==="wd_casino"||k==="wd_poker_bank")return v.trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0;
        let d;try{d=JSON.parse(v)}catch(_){return false}
        if(k==="wd_concert_prefs_v1")return isObj(d)&&Object.keys(d).every(k=>["on","region","city","genre","query","days"].includes(k))&&typeof d.on==="boolean"&&typeof d.region==="string"&&/^[a-z0-9-]{1,80}$/.test(d.region)&&typeof d.city==="string"&&d.city.length<=80&&typeof d.genre==="string"&&/^[a-z]{1,20}$/.test(d.genre)&&typeof d.query==="string"&&d.query.length<=120&&[30,90,180].includes(d.days);
        if(k==="wd_tasks")return Array.isArray(d)&&d.length<=100000&&d.every(x=>typeof x==="string"?!!x.trim():isObj(x)&&typeof x.text==="string"&&!!x.text.trim()&&typeof x.done==="boolean");
        if(k==="wd_layout4")return isObj(d)&&Object.entries(d).every(([id,p])=>/^[a-zA-Z0-9_-]{1,40}$/.test(id)&&point(p));
        if(k==="wd_ambience")return isObj(d)&&Object.entries(d).every(([n,b])=>["breathe","glow","cursor"].includes(n)&&typeof b==="boolean");
        if(k==="wd_favorite_sites_v1")return Array.isArray(d)&&d.length<=5&&d.every(x=>point(x)&&safeUrl(x.url)&&typeof x.name==="string"&&!!x.name.trim());
        if(k==="wd_favorite_visit_counts_v2")return isObj(d)&&Object.entries(d).every(([host,x])=>isObj(x)&&safeUrl(x.url)&&new URL(x.url).hostname.replace(/^www\./,"")===host.replace(/^www\./,"")&&inRange(x.count,0,100000)&&Number.isInteger(x.count)&&(!Object.hasOwn(x,"x")||inRange(x.x,0,1))&&(!Object.hasOwn(x,"y")||inRange(x.y,0,1)));
        if(k==="wd_fav_hidden_auto_v1")return Array.isArray(d)&&d.every(x=>typeof x==="string"&&!!x.trim());
        if(k==="wd_uav_regions_v1")return Array.isArray(d)&&d.length>0&&d.length<=200&&d.every(regionCode)&&new Set(d).size===d.length;
        if(k==="wd_uav_catalog_v1")return isObj(d)&&Object.keys(d).length<=200&&Object.entries(d).every(([id,name])=>regionCode(id)&&typeof name==="string"&&!!name.trim()&&name.length<=120);
        if(themeKeys.includes(k)){const rs={fontSize:[20,100],fade:[10,100],bgDim:[0,70],colorR:[0,255],colorG:[0,255],colorB:[0,255]};return isObj(d)&&Object.entries(d).every(([n,x])=>n==="font"?themeFont(x):n==="fog"?typeof x==="boolean":Object.hasOwn(rs,n)&&inRange(x,...rs[n]));}
        return false;
      }
      function capture(){const out=Object.create(null);for(const k of keys){const v=localStorage.getItem(k);if(v!==null){if(!validValue(k,v))throw Error("Повреждённая запись: "+k);out[k]=v;}}return out;}
      function validate(doc){
        if(!isObj(doc)||doc.format!=="HMPG-backup"||doc.version!==1||!isObj(doc.settings))throw Error("Неподдерживаемый формат копии HMPG");
        const settings=Object.create(null);let total=0;
        for(const [k,v] of Object.entries(doc.settings)){
          if(!allowed.has(k)||!validValue(k,v))throw Error("Недопустимая запись: "+k);
          total+=2*(k.length+v.length);if(total>MAX_STORE)throw Error("Слишком большой объём настроек");
          settings[k]=v;
        }
        if(!Object.keys(settings).length)throw Error("В копии нет настроек");
        const cat=JSON.parse(settings.wd_uav_catalog_v1||"{}");
        if(settings.wd_uav_regions_v1){
          const ids=JSON.parse(settings.wd_uav_regions_v1),custom=ids.filter(id=>id!=="RU-SPE"&&id!=="RU-LEN");
          if(custom.length&&(!Object.hasOwn(cat,"RU-SPE")||!Object.hasOwn(cat,"RU-LEN")||custom.some(id=>!Object.hasOwn(cat,id))))throw Error("В копии нет полного справочника выбранных регионов");
        }
        let background=null;
        if(doc.background!==null&&doc.background!==undefined){
          const d=doc.background;
          if(!isObj(d)||typeof d.mime!=="string"||!/^image\/(?:png|jpeg|webp|gif|avif|bmp|x-icon|vnd.microsoft.icon)$/.test(d.mime)||typeof d.base64!=="string"||d.base64.length>Math.ceil(MAX_BG/3)*4||d.base64.length%4!==0||/[^A-Za-z0-9+/=]/.test(d.base64)||/=/.test(d.base64.slice(0,-2))||!/[A-Za-z0-9+/]{2,4}={0,2}$/.test(d.base64))throw Error("Недопустимый формат фона");
          const raw=atob(d.base64);if(!raw.length||raw.length>MAX_BG)throw Error("Фон слишком большой");
          const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
          background=new Blob([bytes],{type:d.mime});
        }
        if(settings.wd_custom_bg_enabled==="1"&&!background)throw Error("В копии отсутствует активный фон");
        if(background&&!Object.hasOwn(settings,"wd_custom_bg_enabled"))throw Error("В копии отсутствует настройка пользовательского фона");
        return {settings,background};
      }
      async function checkBackground(blob){
        if(!blob)return;
        function decode(src){
          return new Promise((resolve,reject)=>{
            const img=new Image();
            const finish=error=>{clearTimeout(timer);img.onload=null;img.onerror=null;if(error)reject(error);else resolve();};
            const timer=setTimeout(()=>finish(Error("Не удалось проверить изображение фона")),5000);
            img.onload=()=>finish(img.naturalWidth>0&&img.naturalHeight>0?null:Error("Некорректные размеры фона"));
            img.onerror=()=>finish(Error("Изображение фона повреждено или не поддерживается браузером"));
            img.src=src;
          });
        }
        const url=URL.createObjectURL(blob);
        try{
          try{await decode(url);}
          catch(_){
            const data=await encodeBlob(blob);
            await decode("data:"+data.mime+";base64,"+data.base64);
          }
        }finally{URL.revokeObjectURL(url);}
      }
      async function encodeBlob(blob){
        if(!blob)return null;
        if(blob.size>MAX_BG)throw Error("Фон больше 20 МБ; уменьшите изображение перед экспортом");
        const encoded=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(reader.error);reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.readAsDataURL(blob);});
        return {mime:blob.type,base64:encoded};
      }
      async function snapshot(){
        await bgQueue;
        if(taskSaveFailed)throw Error("Есть несохранённые заметки; сначала освободите место в хранилище");
        const settings=capture(),background=await encodeBlob(await loadBlob());
        const doc={format:"HMPG-backup",version:1,createdAt:new Date().toISOString(),settings,background};
        validate(doc);if(new Blob([JSON.stringify(doc)]).size>MAX_FILE)throw Error("Копия больше 32 МБ");return doc;
      }
      async function restore(data){
        // Merge only supplied keys. Background is restored if the backup contains
        // one, or if an explicit disabled-background flag is included.
        await bgQueue;
        const previous=Object.create(null);for(const k of Object.keys(data.settings))previous[k]=localStorage.getItem(k);
        const changeBg=!!data.background||Object.hasOwn(data.settings,"wd_custom_bg_enabled");
        const oldBg=changeBg?await loadBlob():null;
        let bgChanged=false,changed=[];
        try{
          if(changeBg){if(data.background)await saveBlob(data.background);else await clearBlob();bgChanged=true;}
          for(const [k,v] of Object.entries(data.settings)){localStorage.setItem(k,v);changed.push(k);}
        }catch(error){
          let rollbackFailed=false;
          for(const k of changed.reverse()){try{if(previous[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,previous[k]);}catch(_){rollbackFailed=true;}}
          if(bgChanged)try{if(oldBg)await saveBlob(oldBg);else await clearBlob();}catch(_){rollbackFailed=true;}
          throw Error(rollbackFailed?"Импорт не завершён; откат неполный. Не закрывайте страницу без сохранённой копии.":"Импорт отменён, исходные данные восстановлены: "+(error.message||error));
        }
      }
      // The dialog is parsed after this classic script. Wire up once the DOM is ready.
      document.addEventListener("DOMContentLoaded",()=>{
        const dialog=$("dataDialog"),status=$("dataStatus"),file=$("dataFile"),apply=$("dataApply"),exportBtn=$("dataExport"),importBtn=$("dataImport"),close=$("dataClose");
        let pending=null,busy=false;
        const say=x=>status.textContent=x;
        function setBusy(on){busy=on;for(const b of [apply,exportBtn,importBtn,close])b.disabled=on;}
        function reset(){pending=null;apply.hidden=true;file.value="";say("");}
        $("dataOpen").addEventListener("click",()=>{reset();dialog.showModal();});
        close.addEventListener("click",()=>{if(!busy)dialog.close()});
        dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
        dialog.addEventListener("close",reset);
        exportBtn.addEventListener("click",async()=>{
          if(busy)return;setBusy(true);say("Создание копии…");
          try{
            const data=await snapshot(),url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:"application/json"})),a=document.createElement("a");
            a.href=url;a.download="HMPG-backup-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
            say("Копия подготовлена. Проверьте сохранённый файл.");
          }catch(e){say(e.message||String(e));}finally{setBusy(false);}
        });
        importBtn.addEventListener("click",()=>{if(!busy){reset();file.click();}});
        file.addEventListener("change",async()=>{
          if(!file.files[0]||busy)return;setBusy(true);pending=null;apply.hidden=true;say("Проверка копии…");
          try{
            const f=file.files[0];if(f.size>MAX_FILE)throw Error("Файл больше 32 МБ");
            const candidate=validate(JSON.parse(await f.text()));
            await checkBackground(candidate.background);
            pending=candidate;
            say("Копия проверена: "+Object.keys(pending.settings).length+" записей"+(pending.background?", фон":"")+". Записи из копии заменят соответствующие текущие данные. Рекомендуется сначала сохранить текущую копию.");
            apply.hidden=false;
          }catch(e){say("Копия отклонена: "+(e.message||e));}finally{file.value="";setBusy(false);}
        });
        apply.addEventListener("click",async()=>{
          if(busy||!pending||!confirm("Восстановить данные из выбранной копии? Совпадающие настройки и заметки будут заменены."))return;
          setBusy(true);say("Восстановление…");
          try{if(taskSaveFailed)throw Error("Есть несохранённые заметки. Импорт отменён.");await restore(pending);say("Готово. Перезагрузка страницы…");location.reload();}
          catch(e){say(e.message||String(e));setBusy(false);}
        });
      },{once:true});
    })();

