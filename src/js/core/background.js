    const bgEl = document.querySelector(".bg");
    const bgFile = $("bgFile");
    let liveUrl = null;
    let bgOperation = 0;
    let bgQueue = Promise.resolve();
    function queueBgOperation(operation) {
      bgQueue = bgQueue.then(operation).catch((error) => {
        console.warn("Не удалось сохранить фон:", error);
      });
      return bgQueue;
    }
    function applyPhoto(url) {
      if (!bgEl) return;
      if (liveUrl) URL.revokeObjectURL(liveUrl);
      liveUrl = url && url.startsWith("blob:") ? url : null;
      if (url) {
        bgEl.style.setProperty("--photo", `url("${url}")`);
        document.body.classList.add("custom-bg");
      } else {
        bgEl.style.removeProperty("--photo");
        document.body.classList.remove("custom-bg");
      }
    }
    function idb() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open("workday", 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains("kv")) req.result.createObjectStore("kv");
        };
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => db.close();
          resolve(db);
        };
        req.onerror = () => reject(req.error || Error("Не удалось открыть IndexedDB"));
        req.onblocked = () => reject(new Error("Открытие хранилища фона заблокировано другой вкладкой"));
      });
    }
    // Store bytes rather than a Blob: WebKit can reject Blob serialization
    // in ephemeral browser contexts. Older Blob records remain readable.
    async function backgroundTransaction(mode, operation) {
      const db=await idb();
      try{
        return await new Promise((resolve,reject)=>{
          const tx=db.transaction("kv",mode);
          const req=operation(tx.objectStore("kv"));
          let result;
          req.onsuccess=()=>{result=req.result;};
          req.onerror=()=>reject(req.error||Error("Ошибка запроса IndexedDB"));
          tx.oncomplete=()=>resolve(result);
          tx.onerror=()=>reject(tx.error||req.error||Error("Ошибка транзакции IndexedDB"));
          tx.onabort=()=>reject(tx.error||req.error||Error("Транзакция IndexedDB отменена"));
        });
      }finally{db.close();}
    }
    async function saveBlob(blob) {
      const bytes=await blob.arrayBuffer();
      await backgroundTransaction("readwrite",store=>store.put({format:1,mime:blob.type,bytes},"bg"));
    }
    async function loadBlob() {
      const data=await backgroundTransaction("readonly",store=>store.get("bg"));
      if(data==null)return null;
      if(data instanceof Blob)return data;
      if(data.format===1&&data.bytes instanceof ArrayBuffer&&typeof data.mime==="string")return new Blob([data.bytes],{type:data.mime});
      throw Error("Неизвестный формат сохранённого фона");
    }
    async function clearBlob() {
      await backgroundTransaction("readwrite",store=>store.delete("bg"));
    }
    $("bgPick").addEventListener("click", () => bgFile.click());
    $("bgReset").addEventListener("click", async () => {
      if (window.resetActiveTheme && window.resetActiveTheme()) {
        startEl.value = "07:30";
        endEl.value = "16:00";
        breakStartEl.value = "12:00";
        breakEndEl.value = "12:30";
        shortDayEl.checked = false;
        colorR.value = "255";
        colorG.value = "255";
        colorB.value = "255";
        searchEl.checked = true;
        engineEl.value = "google";
        wxEl.checked = true;
        calEl.checked = true;
        fxEl.checked = true;
        jamEl.checked = true;
        $("regionPick").value = "59.9343,30.3141";
        $("jamRegion").value = "38";
        applyWork();
        applyWidgets();
        persist();
        tick();
        if (window.resetLayout) window.resetLayout();
        if (window.applyGridDefaults) window.applyGridDefaults();
        return;
      }
      const operation = ++bgOperation;
      applyPhoto("");
      await queueBgOperation(async () => {
        if (operation === bgOperation) {await clearBlob();localStorage.setItem("wd_custom_bg_enabled","0");}
      });
      startEl.value = "07:30";
      endEl.value = "16:00";
      breakStartEl.value = "12:00";
      breakEndEl.value = "12:30";
      shortDayEl.checked = false;
      fadeEl.value = "50";
      fontSizeEl.value = "50";
      bgDimEl.value = "0";
      fontPickEl.value = "Montserrat";
      colorR.value = "255";
      colorG.value = "255";
      colorB.value = "255";
      wxEl.checked = true;
      calEl.checked = true;
      fxEl.checked = true;
      jamEl.checked = true;
      $("regionPick").value = "59.9343,30.3141";
      $("jamRegion").value = "38";
      applyFade();
      applyDim();
      applyType();
      applyWork();
      applyWidgets();
      persist();
      tick();
      if (window.resetLayout) window.resetLayout();
      if (window.applyGridDefaults) window.applyGridDefaults();
    });
    bgFile.addEventListener("change", async () => {
      const file = bgFile.files && bgFile.files[0];
      if (!file) return;
      const operation = ++bgOperation;
      bgFile.value = "";
      await queueBgOperation(async () => {
        if (operation !== bgOperation) return;
        try {
          // A plain Blob avoids Safari's File/DataTransfer serialization issues.
          const blob = new Blob([await file.arrayBuffer()], {type:file.type});
          if (operation !== bgOperation) return;
          const previous=await loadBlob();
          await saveBlob(blob);
          if (operation !== bgOperation) return;
          try{localStorage.setItem("wd_custom_bg_enabled", "1");}
          catch(error){if(previous)await saveBlob(previous);else await clearBlob();throw error;}
          applyPhoto(URL.createObjectURL(blob));
        } catch(error) {
          console.warn("Не удалось сохранить выбранный фон:",error);
          if(operation===bgOperation)alert("Не удалось сохранить фон. Прежний фон не изменён.");
        }
      });
    });
    document.addEventListener("dragover", (e) => e.preventDefault());
    document.addEventListener("drop", (e) => { e.preventDefault(); });
    window.useThemeWallpaper = () => {
      ++bgOperation;
      if (liveUrl) URL.revokeObjectURL(liveUrl);
      liveUrl = null;
      document.body.classList.remove("custom-bg");
      try { localStorage.setItem("wd_custom_bg_enabled", "0"); } catch (_) {}
    };
    const initialBgOperation = bgOperation;
    loadBlob().then((blob) => {
      if (blob && initialBgOperation === bgOperation && localStorage.getItem("wd_custom_bg_enabled") === "1") applyPhoto(URL.createObjectURL(blob));
    }).catch((error) => console.warn("Не удалось восстановить фон:", error));

