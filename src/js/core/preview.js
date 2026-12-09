    (function previewFake() {
      const snap = {};
      let armed = false;
      function take() {
        snap.wxHidden = $("weather").hidden;
        snap.jamN = $("jamN").textContent;
        snap.jamHidden = $("jam").hidden;
        snap.jamClass = $("jam").className;
        snap.jamPanel = $("jamText").textContent;
        snap.uavHidden = $("uav").hidden;
        snap.uavPanel = $("uavPanel").textContent;
        snap.khlHidden = $("khl").hidden;
        snap.khl = [...$("khlList").childNodes].map(node=>node.cloneNode(true));
        snap.oneHidden = $("one").hidden;
        snap.one = [...$("oneList").childNodes].map(node=>node.cloneNode(true));
        snap.fxU = $("fxUsd").textContent;
        snap.fxE = $("fxEur").textContent;
        snap.wxPanel = $("wxPanel").textContent;
        snap.wTemp = $("wTemp").textContent;
        snap.wIcon = [...$("wIcon").childNodes].map(node=>node.cloneNode(true));
        snap.wAlert = $("wAlert").textContent;
        snap.wAlertHidden = $("wAlert").hidden;
        snap.leftWarn = $("leftWarn").textContent;
        snap.leftWarnClass = $("leftWarn").className;
        snap.pct = $("pct").textContent;
        snap.bar = $("bar").style.width;
        snap.floorClass = document.querySelector(".floor").className;
        snap.work = document.body.classList.contains("work");
      }
      function match(day, a, b, label, cls, win) {
        return `<a class="${cls || ""}"><img class="ia" alt=""><span class="dash">–</span><img class="ib" alt=""><span class="nm na ${win === "a" ? "win" : win === "b" ? "lose" : ""}">${a}</span><span class="sc">${label}</span><span class="nm nb ${win === "b" ? "win" : win === "a" ? "lose" : ""}">${b}</span></a>`;
      }
      function col(title, rows) {
        return `<div class="col"><div class="day">${title}</div>${rows}</div>`;
      }
      function on() {
        if (!armed) take();
        armed = true;
        document.body.classList.add("preview-on");
        $("weather").hidden = false;
        $("wTemp").textContent = "+10°";
        $("wIcon").innerHTML = `<svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 0 0 0-8 5 5 0 0 0-9.5-1.5A3.5 3.5 0 0 0 7 18z"/></svg>`;
        $("wAlert").hidden = false;
        $("wAlert").textContent = "дождь";
        $("wxPanel").textContent = "Санкт-Петербург\nОблачно, ветер 4 м/с\n\nМожно на мотоцикле";
        $("jam").className = "jam mid";
        $("jam").hidden = false;
        $("jamN").textContent = "4";
        $("jamText").textContent = "Местами затруднения";
        $("uav").hidden = false;
        $("uavPanel").textContent = "ДЕМО: Угроза атаки БПЛА";
        $("fxUsd").textContent = "$ 92.4";
        $("fxEur").textContent = "€ 100.1";
        $("khl").hidden = false;
        $("khlList").innerHTML =
          col("вчера", match("вчера", "СКА", "ЦСКА", "3:2", "", "a") + match("вчера", "Динамо", "Ак Барс", "1:4", "", "b")) +
          col("сегодня", match("сегодня", "Спартак", "Локомотив", "1:1", "onair") + match("сегодня", "Авангард", "Металлург", "19:30")) +
          col("завтра", match("завтра", "Торпедо", "Сочи", "17:00"));
        $("one").hidden = false;
        $("oneList").innerHTML =
          col("вчера", match("вчера", "Rodtang", "Superlek", "KO", "", "a")) +
          col("сегодня", match("сегодня", "Stamp", "Nong-O", "идёт", "onair")) +
          col("завтра", match("завтра", "Tawanchai", "Superbon", "20:00"));
        document.body.classList.add("work");
        document.querySelector(".floor").classList.add("show-msg");
        $("leftWarn").className = "caption warn last";
        $("leftWarn").textContent = "ОСТАЛОСЬ 42 МИН";
        $("pct").textContent = "78%";
        $("bar").style.width = "78%";
      }
      function off() {
        if (!armed) return;
        armed = false;
        document.body.classList.remove("preview-on");
        if (snap.wxHidden != null) $("weather").hidden = snap.wxHidden;
        if (snap.wTemp != null) $("wTemp").textContent = snap.wTemp;
        if (snap.wIcon != null) $("wIcon").replaceChildren(...snap.wIcon);
        if (snap.wAlert != null) $("wAlert").textContent = snap.wAlert;
        if (snap.wAlertHidden != null) $("wAlert").hidden = snap.wAlertHidden;
        if (snap.wxPanel != null) $("wxPanel").textContent = snap.wxPanel;
        if (snap.jamClass != null) $("jam").className = snap.jamClass;
        if (snap.jamHidden != null) $("jam").hidden = snap.jamHidden;
        if (snap.jamN != null) $("jamN").textContent = snap.jamN;
        if (snap.jamPanel != null) $("jamText").textContent = snap.jamPanel;
        if (snap.uavHidden != null) $("uav").hidden = snap.uavHidden;
        if (snap.uavPanel != null) $("uavPanel").textContent = snap.uavPanel;
        if (snap.khlHidden != null) $("khl").hidden = snap.khlHidden;
        if (snap.khl != null) $("khlList").replaceChildren(...snap.khl);
        if (snap.oneHidden != null) $("one").hidden = snap.oneHidden;
        if (snap.one != null) $("oneList").replaceChildren(...snap.one);
        if (snap.fxU != null) $("fxUsd").textContent = snap.fxU;
        if (snap.fxE != null) $("fxEur").textContent = snap.fxE;
        if (snap.leftWarn != null) $("leftWarn").textContent = snap.leftWarn;
        if (snap.leftWarnClass != null) $("leftWarn").className = snap.leftWarnClass;
        if (snap.pct != null) $("pct").textContent = snap.pct;
        if (snap.bar != null) $("bar").style.width = snap.bar;
        if (snap.floorClass != null) document.querySelector(".floor").className = snap.floorClass;
        document.body.classList.toggle("work", !!snap.work);
        // The preview temporarily replaces live widget content. Refresh the
        // affected widgets after restoring the snapshot so data fetched while
        // preview mode was active is not left hidden behind stale HTML.
        if (typeof tick === "function") tick();
        ["refreshWeather", "refreshJam", "refreshUav", "refreshFx", "refreshKhl", "refreshOne"].forEach((name) => {
          try { if (typeof window[name] === "function") window[name](); } catch (_) {}
        });
      }
      window.showHudPreview = on;
      window.hideHudPreview = off;
    })();
