    const hhEl = $("hh");
    const mmEl = $("mm");
    const dateEl = $("date");
    const pctEl = $("pct");
    const barEl = $("bar");
    const floorEl = document.querySelector(".floor");
    const leftWarnEl = $("leftWarn");
    const months = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
    const days = ["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"];
    function pad(n) { return String(n).padStart(2, "0"); }
    function oneForm(n) { return n % 10 === 1 && n % 100 !== 11; }
    function remainVerb(h, m) {
      if (h === 1) return "ОСТАЛСЯ";
      if (h === 0 && oneForm(m)) return "ОСТАЛАСЬ";
      return "ОСТАЛОСЬ";
    }
    function applyFade() {
      const n = Math.min(100, Math.max(10, Number(fadeEl.value) || 50));
      fadeEl.value = String(n);
      document.documentElement.style.setProperty("--ui-opacity", String(n / 100));
      $("fadeVal").textContent = `${n}%`;
    }
    function applyDim() {
      const n = Math.min(70, Math.max(0, Number(bgDimEl.value) || 0));
      bgDimEl.value = String(n);
      document.documentElement.style.setProperty("--bg-dim", String(n / 100));
      $("bgDimVal").textContent = `${n}%`;
    }
    function applyType() {
      const n = Math.min(100, Math.max(20, Number(fontSizeEl.value) || 50));
      fontSizeEl.value = String(n);
      document.documentElement.style.setProperty("--font-scale", String(n / 50));
      $("fontSizeVal").textContent = `${n}%`;
      const font = fontPickEl.value || "Montserrat";
      document.documentElement.style.setProperty("--ui-font", `"${font}"`);
      const r = Math.min(255, Math.max(0, Number.isFinite(Number(colorR.value)) ? Number(colorR.value) : 255));
      const g = Math.min(255, Math.max(0, Number.isFinite(Number(colorG.value)) ? Number(colorG.value) : 255));
      const b = Math.min(255, Math.max(0, Number.isFinite(Number(colorB.value)) ? Number(colorB.value) : 255));
      document.documentElement.style.setProperty("--text", `rgb(${r}, ${g}, ${b})`);
      document.documentElement.style.setProperty("--text-rgb", `${r}, ${g}, ${b}`);
      $("colorRVal").textContent = String(r);
      $("colorGVal").textContent = String(g);
      $("colorBVal").textContent = String(b);
    }
    function setTextIfChanged(el, text) { if (el.textContent !== text) el.textContent = text; }
    function setFloorMsg(mode, leftMs) {
      floorEl.classList.toggle("show-msg", mode !== "off");
      leftWarnEl.classList.toggle("last", mode === "last" || (mode === "before" && leftMs <= 60 * 60 * 1000));
      leftWarnEl.classList.toggle("home", mode === "home" || mode === "offday");
      leftWarnEl.classList.toggle("offday", mode === "offday");
      leftWarnEl.classList.toggle("break", mode === "break");
      leftWarnEl.classList.toggle("before", mode === "before");
      if (mode === "before") {
        const total = Math.max(0, Math.ceil(leftMs / 60000));
        setTextIfChanged(leftWarnEl, total >= 60
          ? `НАЧАЛО РАБОТЫ ЧЕРЕЗ ${Math.floor(total / 60)} Ч ${total % 60} МИН`
          : `НАЧАЛО РАБОТЫ ЧЕРЕЗ ${total} МИН`);
      }
      if (mode === "clock") {
        const total = Math.max(0, Math.floor(leftMs / 60000));
        setTextIfChanged(leftWarnEl, `${remainVerb(Math.floor(total / 60), total % 60)} ${Math.floor(total / 60)} Ч ${total % 60} МИН`);
      }
      if (mode === "last") setTextIfChanged(leftWarnEl, `${remainVerb(0, Math.max(0, Math.ceil(leftMs / 60000)))} ${Math.max(0, Math.ceil(leftMs / 60000))} МИН`);
      if (mode === "home") setTextIfChanged(leftWarnEl, "ПОРА ДОМОЙ");
      if (mode === "offday") setTextIfChanged(leftWarnEl, "ВЫХОДНОЙ");
      if (mode === "break") setTextIfChanged(leftWarnEl, "ПЕРЕРЫВ");
    }
    function hmToMin(val) {
      if (!val || !val.includes(":")) return null;
      const [h, m] = val.split(":").map(Number);
      if (Number.isNaN(h) || Number.isNaN(m)) return null;
      return h * 60 + m;
    }
    function isLunch(now) {
      const from = hmToMin(breakStartEl.value);
      const to = hmToMin(breakEndEl.value);
      if (from == null || to == null || from === to) return false;
      const t = now.getHours() * 60 + now.getMinutes();
      if (to > from) return t >= from && t < to;
      return t >= from || t < to;
    }
    function todayAt(hhmm) {
      const [h, m] = hhmm.split(":").map(Number);
      const d = new Date();
      d.setHours(h, m, 0, 0);
      return d;
    }
    function bounds() {
      const start = todayAt(startEl.value || "07:30");
      let end = todayAt(endEl.value || "16:00");
      if (shortDayEl.checked) end = new Date(end.getTime() - 60 * 60 * 1000);
      if (end <= start) end = new Date(end.getTime() + 24 * 3600 * 1000);
      return { start, end };
    }
    function prettyDate(d) {
      const day = days[d.getDay()];
      return `${day[0].toUpperCase()}${day.slice(1)}, ${d.getDate()} ${months[d.getMonth()]}`;
    }
