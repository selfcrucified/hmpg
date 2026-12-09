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
        rows=safeSportRows(rows,"khl");
        list.replaceChildren();
        const order = ["вчера", "сегодня", "завтра"];
        const groups = order.map((name) => rows.filter((g) => g.day === name)).filter((g) => g.length);
        if (!groups.length) { box.hidden = true; return; }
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
      function dayKey(ts) {
        return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit" }).format(ts);
      }
      function dayLabel(ts) {
        const key = dayKey(ts);
        const today = dayKey(Date.now());
        const tomorrow = dayKey(Date.now() + 86400000);
        const yesterday = dayKey(Date.now() - 86400000);
        if (key === today) return "сегодня";
        if (key === tomorrow) return "завтра";
        if (key === yesterday) return "вчера";
        const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Moscow", day: "numeric", month: "numeric" }).formatToParts(ts);
        const day = Number(parts.find((p) => p.type === "day").value);
        const month = Number(parts.find((p) => p.type === "month").value);
        return `${day} ${months[month - 1]}`;
      }
      function pick(events) {
        const byId = new Map();
        if(!Array.isArray(events))return [];
        events.forEach((row) => {
          const e = row?.event || row;
          if (!e?.team_a || !e.team_b || !/^\d+$/.test(String(e.khl_id)) || !Number.isFinite(Number(e.start_at))) return;
          if (e.type_id !== 24 && e.type_id !== 18 && e.type_id !== 2) return;
          const prev = byId.get(e.khl_id);
          if (!prev || (e.score && e.score !== "0:0" && prev.score === "0:0")) byId.set(e.khl_id, e);
        });
        const now = Date.now();
        const games = [...byId.values()].map((e) => ({
          id: e.khl_id,
          at: e.start_at,
          state: e.game_state_key,
          score: e.score,
          a: e.team_a.name,
          b: e.team_b.name,
          aLogo: e.team_a.image,
          bLogo: e.team_b.image
        }));
        const live = games.filter((g) => g.state === "in_progress");
        const upcoming = games.filter((g) => g.state === "not_yet_started");
        const done = games.filter((g) => g.state === "finished");
        const fmt = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Moscow" });
        const today = dayKey(Date.now());
        const tomorrow = dayKey(Date.now() + 86400000);
        const yesterday = dayKey(Date.now() - 86400000);
        return [...live, ...upcoming, ...done].sort((a, b) => a.at - b.at).map((g) => ({
          ...g,
          label: g.state === "not_yet_started" ? fmt.format(g.at) : (g.score || "–"),
          score: g.score,
          day: dayLabel(g.at)
        })).filter((g) => {
          const key = dayKey(g.at);
          return key === yesterday || key === today || key === tomorrow;
        });
      }
      async function load() {
        try {
          const cached = JSON.parse(localStorage.getItem("wd_khl") || "null");
          if (cached && Date.now() - cached.at < 6 * 3600 * 1000) paint(cached.rows);
        } catch (_) {}
        const now = Math.floor(Date.now() / 1000);
        const url = `https://khl.api.webcaster.pro/api/khl_mobile/events_v2.json?q[start_at_gt_time_from_unixtime]=${now - 42 * 3600}&q[start_at_lt_time_from_unixtime]=${now + 42 * 3600}&order_direction=asc`;
        try {
          const rows = pick(await fetchWidgetData(url));
          if (!rows.length) return;
          cacheWidget("wd_khl",{rows,at:Date.now()});
          paint(rows);
        } catch (_) {}
      }
      window.refreshKhl = scheduleWidgetRefresh(load, 60 * 1000);
    })();

