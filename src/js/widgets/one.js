    (function oneWidget() {
      const box = $("one");
      const list = $("oneList");
      const range = $("oneRange");
      const vrange = $("oneVRange");
      function openSport() {
        if(!window.hmpgPanels.open("one"))return;
        pinSport(box);
        clearTimeout(box._shut);
        box._shut = setTimeout(() => { if (!box._over) window.hmpgPanels.close("one"); }, 3000);
      }
      box.querySelector(".one-tab").addEventListener("mouseenter", openSport);
      box.querySelector(".one-tab").addEventListener("click", openSport);
      box.querySelector(".one-panel").addEventListener("mouseenter", () => { box._over = true; clearTimeout(box._shut); });
      box.querySelector(".one-panel").addEventListener("mouseleave", () => { window.hmpgPanels.close("one"); });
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
      function dayKey(ts) {
        return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit" }).format(ts);
      }
      function dayLabel(ts) {
        const key = dayKey(ts);
        if (key === dayKey(Date.now())) return "сегодня";
        if (key === dayKey(Date.now() + 86400000)) return "завтра";
        if (key === dayKey(Date.now() - 86400000)) return "вчера";
        const months = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
        const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Moscow", day: "numeric", month: "numeric" }).formatToParts(ts);
        return `${Number(parts.find((p) => p.type === "day").value)} ${months[Number(parts.find((p) => p.type === "month").value) - 1]}`;
      }
      function paint(rows) {
        rows=safeSportRows(rows,"one");
        list.replaceChildren();
        const groups = [];
        rows.forEach((g) => {
          let col = groups.find((c) => c.day === g.day);
          if (!col) { col = { day: g.day, games: [] }; groups.push(col); }
          col.games.push(g);
        });
        if (!groups.length) { box.hidden = true; return; }
        groups.forEach((group) => {
          const col = document.createElement("div");
          col.className = "col";
          const h = document.createElement("div");
          h.className = "day";
          h.textContent = group.day;
          col.append(h);
          group.games.forEach((g) => {
            const a = document.createElement("a");
            const href=safeSportLink(g.href,"one");
            if(!href)return;
            a.href=href;
            a.target = "_blank";
            a.rel = "noopener";
            if (g.live) a.classList.add("onair");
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
            if (g.done && g.winner === "a") { na.classList.add("win"); nb.classList.add("lose"); }
            if (g.done && g.winner === "b") { nb.classList.add("win"); na.classList.add("lose"); }
            const sc = document.createElement("span");
            sc.className = "sc";
            sc.textContent = g.label;
            a.append(imgA, dash, imgB, na, sc, nb);
            col.append(a);
          });
          list.append(col);
        });
        box.hidden = false;
        requestAnimationFrame(syncRange);
        setTimeout(syncRange, 80);
      }
      document.querySelector(".one-panel").addEventListener("mouseenter", () => setTimeout(syncRange, 40));
      function pretty(slug) {
        return slug.split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
      }
      function fightsFrom(html, href, at, results) {
        const imgs = [...html.matchAll(/<img[^>]+src="(https:\/\/cdn\.onefc\.com\/wp-content\/uploads\/[^"]+avatar[^"]+)"/g)].map((m) => m[1]);
        const names = [...html.matchAll(/\/athletes\/([a-z0-9-]{1,100})\//gi)].map((m) => m[1]);
        const uniq = [];
        names.forEach((n) => { if (!uniq.includes(n)) uniq.push(n); });
        const rows = [];
        const fmt = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Moscow" });
        const done = at < Date.now() - 3 * 3600 * 1000;
        const blob = `${html} ${results || ""}`.toLowerCase();
        for (let i = 0; i + 1 < uniq.length; i += 2) {
          const a = uniq[i];
          const b = uniq[i + 1];
          let winner = "";
          if (done) {
            const aw = new RegExp(`${a}[^<]{0,80}(win|won|def\\.)`, "i").test(blob);
            const bw = new RegExp(`${b}[^<]{0,80}(win|won|def\\.)`, "i").test(blob);
            if (aw && !bw) winner = "a";
            if (bw && !aw) winner = "b";
          }
          rows.push({
            a: pretty(a),
            b: pretty(b),
            aLogo: imgs[i] || "",
            bLogo: imgs[i + 1] || "",
            label: fmt.format(at),
            day: dayLabel(at),
            href,
            at,
            done,
            live: !done && at <= Date.now(),
            winner
          });
        }
        return rows.slice(0, 6);
      }
      async function raw(url) {
        return fetchWidgetData(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`, "text");
      }
      async function load() {
        try {
          const cached = JSON.parse(localStorage.getItem("wd_one") || "null");
          if (cached && Date.now() - cached.at < 6 * 3600 * 1000) paint(cached.rows);
        } catch (_) {}
        try {
          const html = await raw("https://www.onefc.com/events/");
          const links = [...new Set([...html.matchAll(/https:\/\/www\.onefc\.com\/events\/(one-[a-z0-9-]+)\//g)].map((m) => m[1]))].slice(0, 4);
          const rows = [];
          for (const slug of links) {
            const page = await raw(`https://www.onefc.com/events/${slug}/`);
            const id = (page.match(/public\/v2\/events\/(\d+)/) || [])[1];
            let at = Date.now();
            let results = "";
            if (id) {
              try {
                const meta = await fetchWidgetData(`https://www.onefc.com/wp-json/public/v2/events/${id}`);
                if (meta.utc_start) at = meta.utc_start * 1000;
                results = meta.live_results || "";
              } catch (_) {}
            }
            rows.push(...fightsFrom(page, `https://www.onefc.com/events/${slug}/`, at, results));
          }
          if (!rows.length) return;
          cacheWidget("wd_one",{rows,at:Date.now()});
          paint(rows.sort((a, b) => a.at - b.at));
        } catch (_) {}
      }
      window.refreshOne = scheduleWidgetRefresh(load, 60 * 1000);
    })();

    audioStatus(soundOn.checked?"checking":"off");
