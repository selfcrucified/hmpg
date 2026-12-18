
/* ===============================================================
   THEME SYSTEM
   Theme registry and persistence live in this isolated block.
   Future themes should be registered in THEME_DEFINITIONS.
   =============================================================== */
(() => {
  "use strict";
  const themeRoot = document.getElementById("themeCtl");
  const themeButton = document.getElementById("themeBtn");
  const themeMenu = document.getElementById("themeMenu");
  const saveButton = document.getElementById("themeSaveBtn");
  const fontSelect = document.getElementById("fontPick");
  const fontButton = document.getElementById("fontBtn");
  if (!themeRoot || !themeButton || !themeMenu || !saveButton || !fontSelect) return;

  const ACTIVE_KEY = "wd_active_theme";
  const THEME_PREFIX = "wd_theme_preset_";
  const theme2Background = "var(--hmpg-wallpaper-japan)";
  const bgElement = document.querySelector(".bg");

  const fontSizeInput = document.getElementById("fontSize");
  const fadeInput = document.getElementById("fade");
  const bgDimInput = document.getElementById("bgDim");

  function currentThemeSettings() {
    return {
      font: fontSelect.value || "Montserrat",
      fog: !document.body.classList.contains("no-fog"),
      fontSize: Number(fontSizeInput && fontSizeInput.value || 50),
      fade: Number(fadeInput && fadeInput.value || 50),
      bgDim: Number(bgDimInput && bgDimInput.value || 0),
      colorR: Number(document.getElementById("colorR")?.value ?? 255),
      colorG: Number(document.getElementById("colorG")?.value ?? 255),
      colorB: Number(document.getElementById("colorB")?.value ?? 255)
    };
  }

  function applyRange(input, value) {
    if (!input || value === undefined || value === null) return;
    input.value = String(value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function applySharedSettings(settings) {
    const font = settings && settings.font;
    if (font && [...fontSelect.options].some(option => option.value === font)) {
      fontSelect.value = font;
      fontSelect.dispatchEvent(new Event("change", { bubbles: true }));
      if (fontButton) {
        fontButton.textContent = "шрифты";
        fontButton.style.fontFamily = `"${font}", sans-serif`;
      }
    }
    if (settings) {
      applyRange(fontSizeInput, settings.fontSize);
      applyRange(fadeInput, settings.fade);
      applyRange(bgDimInput, settings.bgDim);
      if (settings.colorR !== undefined) {
        const colorR = document.getElementById("colorR");
        const colorG = document.getElementById("colorG");
        const colorB = document.getElementById("colorB");
        if (colorR) { colorR.value = settings.colorR; colorR.dispatchEvent(new Event("input", { bubbles: true })); }
        if (colorG) { colorG.value = settings.colorG; colorG.dispatchEvent(new Event("input", { bubbles: true })); }
        if (colorB) { colorB.value = settings.colorB; colorB.dispatchEvent(new Event("input", { bubbles: true })); }
      }
    }
    const fogEnabled = !settings || settings.fog !== false;
    document.body.classList.toggle("no-fog", !fogEnabled);
  }

  const THEME_DEFINITIONS = {
    theme1: {
      label: "ТЬМА",
      defaults: {
        ...currentThemeSettings(),
        font: "Montserrat",
        fontSize: 50,
        fade: 50,
        bgDim: 0, colorR: 255, colorG: 255, colorB: 255
      },
      apply(settings) {
        document.body.classList.remove("theme6-active","theme7-active");
        document.body.classList.remove("theme2-active", "theme3-active", "theme4-active", "no-fog", "theme5-active");
        if (bgElement) {
          bgElement.style.setProperty("--photo", "var(--hmpg-wallpaper-dark)");
        }
        applySharedSettings(settings);
      }
    },
    theme2: {
      label: "ЯПОНИЯ",
      defaults: {
        ...currentThemeSettings(),
        font: "Cormorant Garamond",
        fontSize: 50,
        fade: 50,
        bgDim: 0,
        colorR: 255,
        colorG: 255,
        colorB: 255
      },
      apply(settings) {
        document.body.classList.remove("theme6-active","theme7-active");
        document.body.classList.remove("theme3-active", "theme4-active", "theme5-active");
        document.body.classList.add("theme2-active", "no-fog");
        if (bgElement) {
          bgElement.style.setProperty("--photo", theme2Background);
        }
        applySharedSettings(settings);
        updatePetalVisibility();
      }
    },
    theme3: {
      label: "УТРО",
      defaults: {
        ...currentThemeSettings(),
        font: "Oranienbaum",
        fontSize: 50,
        fade: 50,
        bgDim: 0,
        colorR: 255,
        colorG: 255,
        colorB: 255
      },
      apply(settings) {
        document.body.classList.remove("theme6-active","theme7-active");
        document.body.classList.remove("theme2-active", "theme4-active", "no-fog", "theme5-active");
        document.body.classList.add("theme3-active");
        if (bgElement) {
          bgElement.style.setProperty("--photo", "var(--hmpg-wallpaper-morning)");
        }
        applySharedSettings(settings);
      }
    }
,
    theme4: {
      label: "ЛЕС",
      defaults: {
        ...currentThemeSettings(),
        font: "Montserrat",
        fontSize: 50,
        fade: 50,
        bgDim: 0,
        colorR: 255,
        colorG: 255,
        colorB: 255
      },
      apply(settings) {
        document.body.classList.remove("theme6-active","theme7-active");
        document.body.classList.remove("theme2-active", "theme3-active", "theme5-active");
        document.body.classList.add("theme4-active", "no-fog");
        if (bgElement) {
          bgElement.style.setProperty("--photo", "var(--hmpg-wallpaper-forest)");
        }
        applySharedSettings(settings);
      }
    }
    ,theme5: {
      label: "ЗИМА",
      defaults: {...currentThemeSettings(), font: "Poiret One", fontSize: 50, fade: 50, bgDim: 0, fog:false, colorR: 255,colorG: 255,colorB: 255},
      apply(settings) {
        document.body.classList.remove("theme6-active","theme7-active");
        document.body.classList.remove("theme2-active","theme3-active","theme4-active");
        document.body.classList.add("theme5-active");
        if(bgElement) bgElement.style.removeProperty("--photo");
        applySharedSettings(settings);
      }
    }
    ,theme6: {label:"ГОРОД",defaults:{...currentThemeSettings(),font:"Oranienbaum",fontSize:50,fade:50,bgDim:0,fog:false,colorR:255,colorG:255,colorB:255},apply(settings){document.body.classList.remove("theme2-active","theme3-active","theme4-active","theme5-active","theme7-active");document.body.classList.add("theme6-active","no-fog");applySharedSettings(settings);}}
    ,theme7: {
      label: "ГЛУБИНА",
      defaults: {...currentThemeSettings(), font: "Montserrat", fontSize: 50, fade: 50, bgDim: 0, fog: false, colorR: 255, colorG: 255, colorB: 255},
      apply(settings) {
        document.body.classList.remove("theme2-active","theme3-active","theme4-active","theme5-active","theme6-active");
        document.body.classList.add("theme7-active");
        if (bgElement) bgElement.style.setProperty("--photo", "var(--hmpg-wallpaper-depth)");
        applySharedSettings(settings);
      }
    }
  };

    // Sakura animation belongs exclusively to Theme 2. Dimming changes its
  // visibility smoothly, so the petals remain integrated with the wallpaper.
  const petalCanvas = document.getElementById("sakuraPetals");
  const petalCtx = petalCanvas ? petalCanvas.getContext("2d") : null;
  let petalWidth = 0, petalHeight = 0, petals = [];
  const petalPalette = ["#d9a2a5", "#e8b8b5", "#c98791", "#f0cbc2", "#b97883"];

  function updatePetalVisibility() {
    if (!petalCanvas) return;
    const dim = Math.max(0, Math.min(70, Number(bgDimInput && bgDimInput.value) || 0));
    // A darker wallpaper gets slightly softer petals, not a separate animation.
    document.documentElement.style.setProperty("--petal-opacity", String(0.88 - dim / 70 * 0.30));
  }

  function resizePetals() {
    if (!petalCanvas || !petalCtx) return;
    const dpr = Math.min(window.forestAnimation.dpr(window.innerWidth, window.innerHeight), 1.5);
    petalWidth = window.innerWidth;
    petalHeight = window.innerHeight;
    petalCanvas.width = Math.round(petalWidth * dpr);
    petalCanvas.height = Math.round(petalHeight * dpr);
    petalCanvas.style.width = petalWidth + "px";
    petalCanvas.style.height = petalHeight + "px";
    petalCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(16, Math.min(34, Math.round(petalWidth / 48)));
    petals = Array.from({ length: count }, () => ({
      x: Math.random() * petalWidth,
      y: Math.random() * petalHeight,
      size: 3 + Math.random() * 5,
      speed: 0.22 + Math.random() * 0.38,
      drift: 0.18 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.018,
      angle: Math.random() * Math.PI * 2,
      color: petalPalette[Math.floor(Math.random() * petalPalette.length)],
      alpha: 0.48 + Math.random() * 0.34
    }));
  }

  function drawPetal(p) {
    petalCtx.save();
    const camera=window.__atmospherePointer;
    petalCtx.translate(p.x+(camera?camera.x*p.size*.85:0), p.y+(camera?camera.y*p.size*.6:0));
    petalCtx.rotate(p.angle);
    petalCtx.globalAlpha = p.alpha;
    petalCtx.fillStyle = p.color;
    petalCtx.strokeStyle = "rgba(105,75,73,.42)";
    petalCtx.lineWidth = 0.55;
    // Slightly asymmetrical pointed oval, like a petal in a pencil sketch.
    petalCtx.beginPath();
    petalCtx.moveTo(0, -p.size);
    petalCtx.quadraticCurveTo(p.size * 1.18, -p.size * .42, p.size * .56, p.size * .72);
    petalCtx.quadraticCurveTo(0, p.size * 1.05, -p.size * .58, p.size * .64);
    petalCtx.quadraticCurveTo(-p.size * 1.12, -p.size * .42, 0, -p.size);
    petalCtx.fill();
    petalCtx.stroke();
    petalCtx.beginPath();
    petalCtx.moveTo(0, -p.size * .68);
    petalCtx.quadraticCurveTo(p.size * .08, 0, 0, p.size * .72);
    petalCtx.strokeStyle = "rgba(255,239,229,.55)";
    petalCtx.lineWidth = 0.45;
    petalCtx.stroke();
    petalCtx.restore();
  }

  // Shared pointer-driven gust field for the two falling-particle themes.
  // Canvas stays pointer-events:none, so all page controls remain clickable.
  const leafWind = (() => {
    let x=-10000,y=-10000,vx=0,vy=0,energy=0,last=0;
    const maxRadius=205;
    window.addEventListener('pointermove', e => {
      const now=performance.now();
      const dt=Math.max(8,Math.min(90,now-last||16));
      const dx=e.clientX-x, dy=e.clientY-y;
      if (last && dt<90 && Math.hypot(dx,dy)<450) {
        vx=Math.max(-28,Math.min(28,dx*16/dt));
        vy=Math.max(-28,Math.min(28,dy*16/dt));
        energy=Math.min(1,energy*.65+Math.hypot(vx,vy)/23);
      } else {vx=0;vy=0;energy=0;}
      x=e.clientX;y=e.clientY;last=now;
    },{passive:true});
    window.addEventListener('pointerleave',()=>{energy=0;x=-10000;y=-10000;});
    return function(p,dt=1) {
      energy*=Math.pow(.975,dt);
      if (!energy || performance.now()-last>850) return;
      const dx=p.x-x,dy=p.y-y;
      const dist=Math.hypot(dx,dy);
      if (dist>maxRadius || dist<.1) return;
      const falloff=Math.pow(1-dist/maxRadius,2)*energy;
      const swirl=(vx*dy-vy*dx)>=0?1:-1;
      const tx=-dy/dist*swirl,ty=dx/dist*swirl;
      const push=falloff*(.20+Math.min(1.25,Math.hypot(vx,vy)/13));
      p.windX=(p.windX||0)+(vx*.055+tx*2.8+dx/dist*.7)*push*dt;
      p.windY=(p.windY||0)+(vy*.045+ty*2.8+dy/dist*.7)*push*dt;
      p.windSpin=(p.windSpin||0)+swirl*.0035*push*dt;
    };
  })();
  window.__themeLeafWind=leafWind;
  const atmospherePointer={x:0,y:0,tx:0,ty:0};
  window.__atmospherePointer=atmospherePointer;
  let atmosphereFrame=0;
  const atmosphereAllowed=()=>!document.hidden&&!document.body.classList.contains('no-anim')&&!document.body.classList.contains('custom-bg')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  function wakeAtmospherePointer(){if(!atmosphereFrame&&atmosphereAllowed())atmosphereFrame=requestAnimationFrame(easeAtmospherePointer);}
  window.addEventListener('pointermove', e=>{
    atmospherePointer.tx=(e.clientX/Math.max(1,innerWidth)-.5)*2;
    atmospherePointer.ty=(e.clientY/Math.max(1,innerHeight)-.5)*2;
    wakeAtmospherePointer();
  },{passive:true});
  window.addEventListener('pointerleave',()=>{atmospherePointer.tx=0;atmospherePointer.ty=0;wakeAtmospherePointer();});
  function easeAtmospherePointer(){
    atmosphereFrame=0;
    if(!atmosphereAllowed())return;
    atmospherePointer.x+=(atmospherePointer.tx-atmospherePointer.x)*.045;
    atmospherePointer.y+=(atmospherePointer.ty-atmospherePointer.y)*.045;
    if(Math.abs(atmospherePointer.tx-atmospherePointer.x)+Math.abs(atmospherePointer.ty-atmospherePointer.y)>.001)wakeAtmospherePointer();
    else {atmospherePointer.x=atmospherePointer.tx;atmospherePointer.y=atmospherePointer.ty;}
  }
  function syncAtmospherePointer(){if(!atmosphereAllowed()){if(atmosphereFrame)cancelAnimationFrame(atmosphereFrame);atmosphereFrame=0;}else if(Math.abs(atmospherePointer.tx-atmospherePointer.x)+Math.abs(atmospherePointer.ty-atmospherePointer.y)>.001)wakeAtmospherePointer();}
  document.addEventListener('visibilitychange',syncAtmospherePointer);
  new MutationObserver(syncAtmospherePointer).observe(document.body,{attributes:true,attributeFilter:['class']});
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',syncAtmospherePointer);

  function animatePetals() {
    if (!petalCtx || !petalCanvas) return;
    petalCtx.clearRect(0, 0, petalWidth, petalHeight);
    const theme2WallpaperActive = document.body.classList.contains("theme2-active");
    if (theme2WallpaperActive) {
      for (const p of petals) {
        p.phase += 0.006;
        leafWind(p);
        p.windX=(p.windX||0)*.965;
        p.windY=(p.windY||0)*.965;
        p.windSpin=(p.windSpin||0)*.94;
        p.y += p.speed+p.windY;
        p.x += Math.sin(p.phase) * p.drift+p.windX + Math.sin(performance.now()*.00013+p.y*.002)*.11;
        p.angle += p.spin+p.windSpin;
        if (p.y > petalHeight + 18) {
          p.y = -18;
          p.x = Math.random() * petalWidth;
        }
        if (p.x < -20) p.x = petalWidth + 15;
        if (p.x > petalWidth + 20) p.x = -15;
        drawPetal(p);
      }
    }
  }

  if (petalCanvas && petalCtx) {
    updatePetalVisibility();
    bgDimInput && bgDimInput.addEventListener("input", updatePetalVisibility);
    window.forestAnimation.add(() => document.body.classList.contains("theme2-active"), animatePetals, () => petalCtx.clearRect(0, 0, petalWidth, petalHeight), resizePetals, [petalCanvas]);
  }

  function readPreset(id) {
    const key = THEME_PREFIX + id;
    let raw = null;
    try {
      raw = readProtected(key);
      if (raw === null) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        preserveCorruptValue(key, raw, "Некорректный формат настроек темы");
        return null;
      }
      const valid = {};
      let rejected = false;
      if (Object.prototype.hasOwnProperty.call(data, "font")) {
        if (typeof data.font === "string" && [...fontSelect.options].some(o => o.value === data.font)) valid.font = data.font;
        else rejected = true;
      }
      if (Object.prototype.hasOwnProperty.call(data, "fog")) {
        if (typeof data.fog === "boolean") valid.fog = data.fog;
        else rejected = true;
      }
      for (const [name, min, max] of [["fontSize",20,100],["fade",10,100],["bgDim",0,70],["colorR",0,255],["colorG",0,255],["colorB",0,255]]) {
        if (!Object.prototype.hasOwnProperty.call(data, name)) continue;
        const v = data[name];
        const n = typeof v === "number" || (typeof v === "string" && v.trim()) ? Number(v) : NaN;
        if (Number.isFinite(n)) {
          valid[name] = Math.max(min, Math.min(max, n));
          if (valid[name] !== n) rejected = true;
        } else rejected = true;
      }
      if (rejected) preserveCorruptValue(key, raw, "Часть настроек темы повреждена");
      return valid;
    } catch (_) {
      if (raw !== null) preserveCorruptValue(key, raw, "Некорректный JSON настроек темы");
      return null;
    }
  }

  function writePreset(id, settings) {
    return writeProtected(THEME_PREFIX + id,JSON.stringify(settings));
  }

  let selectedThemeId=null;
  function activeTheme() {
    if(selectedThemeId!==null)return selectedThemeId;
    let id=null;try{id=readProtected(ACTIVE_KEY)}catch(_){}
    if(Object.prototype.hasOwnProperty.call(THEME_DEFINITIONS,id))return selectedThemeId=id;
    if(id!==null)preserveCorruptValue(ACTIVE_KEY,id,"Неизвестная активная тема");
    return selectedThemeId="theme1";
  }

  function paintMenu() {
    const current = activeTheme();
    const currentDefinition = THEME_DEFINITIONS[current];
    const labels = { theme1: "Тьма", theme2: "Япония", theme3: "Утро", theme4: "Лес", theme5: "Зима", theme6: "Город", theme7: "Глубина" };
    themeButton.textContent = labels[current] || "Тьма";
    themeMenu.querySelectorAll("[data-theme]").forEach(button => {
      button.classList.toggle("on", button.dataset.theme === current);
      button.setAttribute("aria-current", button.dataset.theme === current ? "true" : "false");
    });
  }

  function selectTheme(id, initial = false) {
    if (!Object.prototype.hasOwnProperty.call(THEME_DEFINITIONS, id)) return;
    const definition = THEME_DEFINITIONS[id];
    const savedPreset = readPreset(id);
    const preset = { ...definition.defaults, ...(savedPreset || {}) };
    if (id === "theme2" && savedPreset &&
        savedPreset.font === "Yanone Kaffeesatz" && Number(savedPreset.fontSize) === 60) {
      preset.font = "Oranienbaum";
      preset.fontSize = 50;
      writePreset("theme2", preset);
    }
    if (id === "theme2" && (!savedPreset || savedPreset.fontSize === undefined ||
        savedPreset.fade === undefined || savedPreset.bgDim === undefined)) {
      const theme1Preset = readPreset("theme1");
      if (theme1Preset && typeof theme1Preset.fog === "boolean") preset.fog = theme1Preset.fog;
      preset.font = definition.defaults.font;
      preset.fontSize = 50;
      preset.fade = 50;
      preset.bgDim = definition.defaults.bgDim;
    }
    if (!initial && window.useThemeWallpaper) window.useThemeWallpaper();
    definition.apply(preset);
    selectedThemeId=id;
    writeProtected(ACTIVE_KEY,id);
    paintMenu();
    themeRoot.classList.remove("open");
    themeButton.setAttribute("aria-expanded", "false");
  }

  // Preserve the current visual setup as Theme 1 on first installation.
  // User-uploaded wallpapers remain managed by the original IndexedDB flow.
  if (!readPreset("theme1")) {
    writePreset("theme1", {...currentThemeSettings(), fade: 50});
  }

  window.resetActiveTheme = () => {
    const id = activeTheme();
    const definition = THEME_DEFINITIONS[id];
    if (!definition) return false;
    const defaults = { ...definition.defaults };
    if (id === "theme1") {
      defaults.font = "Montserrat";
      defaults.fontSize = 50;
      defaults.fade = 50;
      defaults.bgDim = 0;
    } else if (id === "theme2") {
      defaults.font = "Cormorant Garamond";
      defaults.fontSize = 50;
      defaults.fade = 50;
      defaults.bgDim = 0;
      defaults.colorR = 255;
      defaults.colorG = 255;
      defaults.colorB = 255;
    } else if (id === "theme3") {
      defaults.font = "Oranienbaum";
      defaults.fontSize = 50;
      defaults.fade = 50;
      defaults.bgDim = 0;
      defaults.colorR = 255;
      defaults.colorG = 255;
      defaults.colorB = 255;
    }
    if (window.useThemeWallpaper) window.useThemeWallpaper();
    definition.apply(defaults);
    const saved=writePreset(id,defaults), activeSaved=writeProtected(ACTIVE_KEY,id);
    if(!saved||!activeSaved)alert("Не удалось сохранить сброс темы. Изменения действуют только в текущей вкладке.");
    paintMenu();
    updatePetalVisibility();
    return true;
  };

  themeButton.addEventListener("click", event => {
    event.stopPropagation();
    const opening = !themeRoot.classList.contains("open");
    themeRoot.classList.toggle("open", opening);
    themeButton.setAttribute("aria-expanded", opening ? "true" : "false");
  });

  themeMenu.querySelectorAll("[data-theme]").forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      selectTheme(button.dataset.theme);
      themeButton.textContent = button.textContent;
    });
  });

  const widgetsBtn = document.getElementById("widgetsBtn");
  const widgetsPanel = document.getElementById("widgetsPanel");
  if (widgetsBtn && widgetsPanel) {
    widgetsBtn.addEventListener("click", event => {
      event.stopPropagation();
      const open = widgetsPanel.style.display === "block";
      widgetsPanel.style.display = open ? "none" : "block";
    });
  }

  saveButton.addEventListener("click", () => {
    const id = activeTheme();
    const settings = currentThemeSettings();
    try {
      if(!writePreset(id,settings)||!writeProtected(ACTIVE_KEY,id))throw Error("Хранилище недоступно или запись защищена");
      paintMenu();
      const previous = saveButton.textContent;
      saveButton.textContent = "ГОТОВО";
      saveButton.disabled = true;
      window.setTimeout(() => {
        saveButton.textContent = previous;
        saveButton.disabled = false;
      }, 1200);
    } catch (error) {
      console.warn("Не удалось сохранить тему:", error);
      saveButton.textContent = "ОШИБКА";
      window.setTimeout(() => { saveButton.textContent = "СОХР"; }, 1500);
    }
  });

  document.addEventListener("click", event => {
    if (!themeRoot.contains(event.target)) {
      themeRoot.classList.remove("open");
      themeButton.setAttribute("aria-expanded", "false");
    }
    if (widgetsPanel && !widgetsPanel.contains(event.target) && event.target !== widgetsBtn) {
      widgetsPanel.style.display = "none";
    }
  });

  // Restore the selected theme without changing the current background image.
  selectTheme(activeTheme(), true);
  paintMenu();
})();
