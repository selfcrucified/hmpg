    function persist() {
      try {
        localStorage.setItem("wd_start", startEl.value);
        localStorage.setItem("wd_end", endEl.value);
        localStorage.setItem("wd_break_start", breakStartEl.value);
        localStorage.setItem("wd_break_end", breakEndEl.value);
        localStorage.setItem("wd_fade", fadeEl.value);
        localStorage.setItem("wd_bgdim", bgDimEl.value);
        localStorage.setItem("wd_fontsize", fontSizeEl.value);
        localStorage.setItem("wd_font", fontPickEl.value);
        localStorage.setItem("wd_color", `${colorR.value},${colorG.value},${colorB.value}`);
        localStorage.setItem("wd_short", shortDayEl.checked ? "1" : "");
        localStorage.setItem("wd_work", workEl.checked ? "1" : "");
        localStorage.setItem("wd_search", searchEl.checked ? "1" : "0");
        localStorage.setItem("wd_search_engine", engineEl.value);
        localStorage.setItem("wd_wx", wxEl.checked ? "1" : "0");
        localStorage.setItem("wd_cal", calEl.checked ? "1" : "0");
        localStorage.setItem("wd_fx", fxEl.checked ? "1" : "0");
        localStorage.setItem("wd_jam", jamEl.checked ? "1" : "0");
        localStorage.setItem("wd_games", gamesEl.checked ? "1" : "0");
        localStorage.setItem("wd_region", $("regionPick").value);
        localStorage.setItem("wd_jam_region", $("jamRegion").value);
        localStorage.setItem("wd_jam_region_index", String($("jamRegion").selectedIndex));
      } catch (error) {
        console.warn("Не удалось сохранить настройки страницы в localStorage:", error);
      }
    }
    try {
      const s = localStorage.getItem("wd_start");
      const e = localStorage.getItem("wd_end");
      // A valid user-selected time must survive reload, including 09:00–18:00.
      const validTime = v => typeof v === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
      if (validTime(s)) startEl.value = s;
      else startEl.value = "07:30";
      if (validTime(e)) endEl.value = e;
      else endEl.value = "16:00";
      const bs = localStorage.getItem("wd_break_start");
      const be = localStorage.getItem("wd_break_end");
      if (validTime(bs)) breakStartEl.value = bs;
      if (validTime(be)) breakEndEl.value = be;
      const fd = localStorage.getItem("wd_fade");
      if (fd) fadeEl.value = fd;
      const dim = localStorage.getItem("wd_bgdim");
      if (dim) bgDimEl.value = dim;
      const fs = localStorage.getItem("wd_fontsize");
      if (fs) fontSizeEl.value = fs;
      const ff = localStorage.getItem("wd_font");
      if (ff && [...fontPickEl.options].some(o=>o.value===ff)) fontPickEl.value = ff;
      const col = (localStorage.getItem("wd_color") || "").split(",");
      if (col.length === 3) { colorR.value = col[0]; colorG.value = col[1]; colorB.value = col[2]; }
      shortDayEl.checked = localStorage.getItem("wd_short") === "1";
      workEl.checked = localStorage.getItem("wd_work") === "1";
      searchEl.checked = localStorage.getItem("wd_search") !== "0";
      const savedEngine = localStorage.getItem("wd_search_engine");
      if (savedEngine && [...engineEl.options].some(o => o.value === savedEngine)) engineEl.value = savedEngine;
      wxEl.checked = localStorage.getItem("wd_wx") !== "0";
      calEl.checked = localStorage.getItem("wd_cal") !== "0";
      fxEl.checked = localStorage.getItem("wd_fx") !== "0";
      jamEl.checked = localStorage.getItem("wd_jam") !== "0";
      gamesEl.checked = localStorage.getItem("wd_games") !== "0";
      const region = localStorage.getItem("wd_region");
      if (region && [...$("regionPick").options].some(o=>o.value===region)) $("regionPick").value = region;
      const jamRegion = localStorage.getItem("wd_jam_region");
      const jamIndexRaw = localStorage.getItem("wd_jam_region_index");
      const jamIndex = jamIndexRaw===null || !/^\d+$/.test(jamIndexRaw) ? -1 : Number(jamIndexRaw);
      const jamPick = $("jamRegion");
      // Two regions share the same 2GIS city ID, but fuel data uses the option index.
      if (Number.isSafeInteger(jamIndex) && jamIndex>=0 && jamPick.options[jamIndex]?.value===jamRegion) jamPick.selectedIndex=jamIndex;
      else if (jamRegion && [...jamPick.options].some(o=>o.value===jamRegion)) jamPick.value=jamRegion;
    } catch (_) {}
    applyFade();
    applyDim();
    applyType();
    applyWork();
    applyWidgets();
    startEl.addEventListener("change", persist);
    endEl.addEventListener("change", persist);
    breakStartEl.addEventListener("change", persist);
    breakEndEl.addEventListener("change", persist);
    fadeEl.addEventListener("input", () => { applyFade(); persist(); });
    bgDimEl.addEventListener("input", () => { applyDim(); persist(); });
    fontSizeEl.addEventListener("input", () => { applyType(); persist(); });
    fontPickEl.addEventListener("change", () => { applyType(); persist(); });

    (function fontMenu() {
      const btn = $("fontBtn");
      const menu = $("fontMenu");
      const pick = $("fontPick");
      const box = btn.parentElement;
      function paint() {
        menu.innerHTML = "";
        [...pick.options].forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = opt.value + " 0123";
          b.style.fontFamily = `"${opt.value}", sans-serif`;
          b.classList.toggle("on", opt.value === pick.value);
          b.addEventListener("click", (e) => {
            e.stopPropagation();
            pick.value = opt.value;
            pick.dispatchEvent(new Event("change"));
            btn.textContent = "шрифты";
            btn.style.fontFamily = `"${opt.value}", sans-serif`;
          });
          menu.append(b);
        });
      }
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        box.classList.toggle("open");
        if (box.classList.contains("open")) paint();
      });
      document.addEventListener("click", (e) => { if (!box.contains(e.target)) box.classList.remove("open"); });
      const sync = () => {
        btn.textContent = "шрифты";
        btn.style.fontFamily = `"${pick.value}", sans-serif`;
      };
      pick.addEventListener("change", sync);
      sync();
    })();

    const colorBtn = document.getElementById("colorBtn");
    const colorCtl = colorBtn.parentElement;
    colorBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      colorCtl.classList.toggle("open");
    });
    document.addEventListener("click", (e) => {
      if (!colorCtl.contains(e.target)) colorCtl.classList.remove("open");
    });
    [colorR, colorG, colorB].forEach((el) => el.addEventListener("input", () => { applyType(); persist(); }));
    shortDayEl.addEventListener("change", persist);
    workEl.addEventListener("change", () => { applyWork(); persist(); });
    searchEl.addEventListener("change", () => { applyWidgets(); persist(); });
    engineEl.addEventListener("change", persist);
    wxEl.addEventListener("change", () => { applyWidgets(); persist(); });
    calEl.addEventListener("change", () => { applyWidgets(); persist(); });
    fxEl.addEventListener("change", () => { applyWidgets(); persist(); });
    jamEl.addEventListener("change", () => { applyWidgets(); persist(); });
    if (gamesEl) gamesEl.addEventListener("change", () => { applyWidgets(); persist(); });
    $("regionPick").addEventListener("change", () => { persist(); if (window.refreshWeather) window.refreshWeather(); });
    $("jamRegion").addEventListener("change", () => { persist(); if (window.refreshJam) window.refreshJam(); });

