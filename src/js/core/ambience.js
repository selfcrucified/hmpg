
    (function ambience() {
      const bg = document.querySelector(".bg");
      const cur = document.getElementById("cur");
      const dot = cur.querySelector(".dot");
      const ring = cur.querySelector(".ring");
      const keys = ["breathe", "glow", "cursor"];
      const ids = { breathe: "fxBreathe", glow: "fxGlow", cursor: "fxCursor" };
      const cls = { breathe: "no-breathe", glow: "no-glow", cursor: "no-cursor" };
      let saved = {};
      try {
        const current = localStorage.getItem("wd_ambience");
        if (current !== null) {
          saved = JSON.parse(current) || {};
        } else {
          // Migrate the old ambience object only when wd_fx still contains an object.
          // wd_fx is also used by the currency-widget visibility setting.
          const legacy = JSON.parse(localStorage.getItem("wd_fx") || "null");
          if (legacy && typeof legacy === "object" && !Array.isArray(legacy)) {
            saved = legacy;
            localStorage.setItem("wd_ambience", JSON.stringify(saved));
          }
        }
      } catch (_) {}
      function apply() {
        keys.forEach((k) => {
          const on = saved[k] !== false;
          const box = document.getElementById(ids[k]);
          if (box) box.checked = on;
          document.body.classList.toggle(cls[k], !on);
        });
        document.body.classList.toggle("no-anim", keys.every((k) => saved[k] === false));
      }
      function store() {
        try { localStorage.setItem("wd_ambience", JSON.stringify(saved)); } catch (_) {}
      }
      apply();
      let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
      const hotSel = ".cal, .jam, .weather, .uav, .khl, .one, .afisha, .fx, .bj, .pk, button, a";
      let cursorFrame = 0, cursorInside = true;
      const cursorAllowed = () => cursorInside && !document.hidden && !document.body.classList.contains("no-cursor");
      function stopCursor() { if (cursorFrame) cancelAnimationFrame(cursorFrame); cursorFrame = 0; }
      function wakeCursor() { if (!cursorFrame && cursorAllowed()) cursorFrame = requestAnimationFrame(loop); }
      function loop() {
        cursorFrame = 0;
        if (!cursorAllowed()) return;
        rx += (x - rx) * 0.16;
        ry += (y - ry) * 0.16;
        const moving = Math.abs(x-rx) + Math.abs(y-ry) > .1;
        if (!moving) { rx=x; ry=y; }
        dot.style.transform = "translate(" + x + "px," + y + "px)";
        ring.style.transform = "translate(" + rx + "px," + ry + "px)";
        if (moving) wakeCursor();
      }
      document.addEventListener("mousemove", (e) => {
        x = e.clientX; y = e.clientY; cursorInside = true;
        if (cursorAllowed()) {
          const t = e.target;
          const hot = !!(t && t.closest && t.closest(hotSel));
          if(cur.classList.contains("hot") !== hot) cur.classList.toggle("hot", hot);
          wakeCursor();
        }
      });
      document.addEventListener("mouseleave", () => { cursorInside=false; cur.style.opacity = "0"; stopCursor(); });
      document.addEventListener("mouseenter", () => { cursorInside=true; cur.style.opacity = "1"; wakeCursor(); });
      document.addEventListener("visibilitychange", () => { if(document.hidden) stopCursor(); else wakeCursor(); });
      let cursorDisabled=document.body.classList.contains("no-cursor");
      new MutationObserver(()=>{const disabled=document.body.classList.contains("no-cursor");if(disabled===cursorDisabled)return;cursorDisabled=disabled;if(disabled)stopCursor();else wakeCursor();}).observe(document.body,{attributes:true,attributeFilter:["class"]});
      wakeCursor();
      requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("go")));
      setTimeout(() => document.body.classList.remove("boot", "go"), 1400);
    })();

