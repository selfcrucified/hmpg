    (function layoutDrag() {
      const STEP = 20;
      const SNAP = 14;
      const targets = [
        { id: "search", el: $("browserSearch") },
        { id: "clock", el: $("clock") },
        { id: "date", el: $("date") },
        { id: "weather", el: document.querySelector(".wx-wrap") },
        { id: "cal", el: $("cal") }, { id: "pageTimer", el: $("pageTimer") },
        { id: "floor", el: document.querySelector(".floor") },
        { id: "fx", el: $("fx") },
        { id: "jam", el: $("jam") },
        { id: "uav", el: $("uav") },
        { id: "khl", el: $("khl") },
        { id: "one", el: $("one") },
        { id: "afisha", el: $("afisha") },
        { id: "bj", el: $("bj") },
        { id: "pk", el: $("pk") },
        { id: "dm", el: $("dm") }, { id: "uno", el: $("uno") },
        { id: "tasks", el: document.querySelector(".task-hot") }
      ].filter((t) => t.el);
      const homes = [];
      const dots = $("snapDots");
      const pct = {};
      let drag = null;
      let baseW = window.innerWidth;
      let baseH = window.innerHeight;

      function measure(el) {
        const hidden = el.hasAttribute("hidden");
        const wasWork = document.body.classList.contains("work");
        if (hidden) el.removeAttribute("hidden");
        if (el.classList.contains("floor") && !wasWork) document.body.classList.add("work");
        const r = el.getBoundingClientRect();
        if (hidden) el.setAttribute("hidden", "");
        if (el.classList.contains("floor") && !wasWork) document.body.classList.remove("work");
        return r;
      }
      function captureHomes() {
        homes.length = 0;
        dots.innerHTML = "";
        baseW = window.innerWidth;
        baseH = window.innerHeight;
        targets.forEach((t) => {
          const r = measure(t.el);
          if (!r.width && !r.height) return;
          const h = { id: t.id, x: (r.left + r.width / 2) / baseW, y: (r.top + r.height / 2) / baseH };
          homes.push(h);
          const i = document.createElement("i");
          i.style.left = (h.x * baseW) + "px";
          i.style.top = (h.y * baseH) + "px";
          i.dataset.id = t.id;
          dots.append(i);
        });
      }
      function drawGrid() {
        buildGrid();
      }
      function redrawDots() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        dots.querySelectorAll("i").forEach((i) => {
          const home = homes.find((x) => x.id === i.dataset.id);
          if (!home) return;
          i.style.left = (home.x * w) + "px";
          i.style.top = (home.y * h) + "px";
        });
      }
      function free(el) {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        el.style.position = "fixed";
        el.style.left = cx + "px";
        el.style.top = cy + "px";
        el.style.margin = "0";
        el.style.right = "auto";
        el.style.bottom = "auto";
        el.style.transform = "translate(-50%, -50%)";
        el.style.zIndex = "12";
        el.classList.add("drag-item");
      }
      function alignToGrid(el) {
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) return;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const snap = nearest(cx, cy);
        if (snap) place(el, snap.x, snap.y);
      }
      function place(el, x, y) {
        el.style.position = "fixed";
        el.style.left = x + "px";
        el.style.top = y + "px";
        el.style.margin = "0";
        el.style.right = "auto";
        el.style.bottom = "auto";
        el.style.transform = "translate(-50%, -50%)";
        el.style.zIndex = "12";
        el.classList.add("drag-item");
      }
      function gridBounds() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const margin = Math.min(w, h) * 0.04;
        return { left: margin, top: margin, right: w - margin, bottom: h - margin, w, h };
      }
      function gridLines() {
        const b = gridBounds();
        const cols = 33, rows = 33;
        const xs = [], ys = [];
        for (let i = 0; i < cols; i++) xs.push(b.left + (b.right - b.left) * i / (cols - 1));
        for (let i = 0; i < rows; i++) ys.push(b.top + (b.bottom - b.top) * i / (rows - 1));
        return { xs, ys, b };
      }
      function buildGrid() {
        const grid = $("dragGrid");
        if (!grid) return;
        const { xs, ys } = gridLines();
        const midX = Math.floor(xs.length / 2);
        const midY = Math.floor(ys.length / 2);
        const q1X = Math.floor(midX / 2);
        const q3X = midX + Math.floor(midX / 2);
        const q1Y = Math.floor(midY / 2);
        const q3Y = midY + Math.floor(midY / 2);
        let html = "";
        xs.forEach((x, i) => {
          const color = (i === 0 || i === xs.length - 1 || i === midX || i === q1X || i === q3X) ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.08)";
          html += `<i style="left:${x}px;top:0;width:1px;height:100%;background:${color}"></i>`;
        });
        ys.forEach((y, i) => {
          const color = (i === 0 || i === ys.length - 1 || i === midY || i === q1Y || i === q3Y) ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.08)";
          html += `<i style="top:${y}px;left:0;height:1px;width:100%;background:${color}"></i>`;
        });
        grid.innerHTML = html;
      }
      // Default positions shared by every theme. Unspecified widgets retain their prior grid defaults.
      const defaultPositions = {
        weather: [26, 0], uav: [24, 0], fx: [30, 0], cal: [32, 0], pageTimer: [32, 2], tasks: [28, 10]
      };
      const defaultPercentPositions = {
              "pk": {"x":0.049326621338912136,"y":0.9312466106290672},
              "bj": {"x":0.10941586035564854,"y":0.9312466106290672},
              "dm": {"x":0.16950509937238495,"y":0.9312466106290672},
              "uno": {"x":0.22959433838912133,"y":0.9312466106290672},
              "pageTimer":{"x":0.019286087866108786,"y":0.15499457700650759},
              "search": {
                      "x": 0.5,
                      "y": 0.6149844088937093
              },
              "clock": {
                      "x": 0.5,
                      "y": 0.32749796637744033
              },
              "date": {
                      "x": 0.5,
                      "y": 0.1837377982646421
              },
              "weather": {
                      "x": 0.5,
                      "y": 0.4712411876355748
              },
              "cal": {
                      "x": 0.019286087866108786,
                      "y": 0.03999457700650759
              },
              "floor": {
                      "x": 0.5,
                      "y": 0.9024877982646421
              },
              "fx": {
                      "x": 0.5600810669456067,
                      "y": 0.4712411876355748
              },
              "jam": {
                      "x": 0.4399107609832636,
                      "y": 0.4712411876355748
              },
              "uav": {
                      "x": 0.5,
                      "y": 0.12623712039045554
              },
              "khl": {
                      "x": 0.019286087866108786,
                      "y": 0.385
              },
              "one": {
                      "x": 0.019286087866108786,
                      "y": 0.5
              },
              
              "afisha": { "x": 0.019286087866108786, "y": 0.615 },
              "tasks": {
                      "x": 0.8905759675732218,
                      "y": 0.32749796637744033
              }
      };
      function applyDefaults() {
        for(const t of targets){
          const point=defaultPercentPositions[t.id];
          if(point)pct[t.id]={...point};
          else if(defaultPositions[t.id]){
            const {xs,ys}=gridLines(),pos=defaultPositions[t.id];
            if(xs[pos[0]]!==undefined&&ys[pos[1]]!==undefined)pct[t.id]={x:xs[pos[0]]/innerWidth,y:ys[pos[1]]/innerHeight};
          }
        }
        applyFromPct();
      }
      window.applyGridDefaults = applyDefaults;
      function nearest(x, y) {
        const b = gridBounds();
        // A rectangular grid is separable: find the nearest coordinate on each axis.
        function axis(value, start, end) {
          const step = (end - start) / 32;
          if (!step) return start;
          const i = Math.max(0, Math.min(32, Math.floor((value - start) / step)));
          const lower = start + (end - start) * i / 32;
          const upper = start + (end - start) * Math.min(32, i + 1) / 32;
          return Math.abs(value - lower) <= Math.abs(value - upper) ? lower : upper;
        }
        return { x: axis(x, b.left, b.right), y: axis(y, b.top, b.bottom) };
      }
      function remember(el, x, y) {
        const id = targets.find((t) => t.el === el);
        if (!id) return;
        const r = el.getBoundingClientRect();
        const w = window.innerWidth || 1;
        const h = window.innerHeight || 1;
        pct[id.id] = {
          x: (x + r.width / 2) / w,
          y: (y + r.height / 2) / h
        };
      }
      function save() {
        const ok=writeProtected("wd_layout4",JSON.stringify(pct));
        const control=$("layoutOn");if(control)control.title=ok?"":"Координаты не сохранены";
        return ok;
      }
      function applyFromPct() {
        if(compactViewport())return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        const {xs,ys}=gridLines();
        const sportIds=["khl","one","afisha"],step=Math.max(3,Math.ceil(82/(ys[1]-ys[0]))),sportX=xs.find(x=>x>=41)||xs[1];
        targets.forEach((t) => {
          const p = pct[t.id];
          if (!p) return;
          if(sportIds.includes(t.id)){
            place(t.el,sportX,ys[16+(sportIds.indexOf(t.id)-1)*step]);
            return;
          }
          const r = t.el.getBoundingClientRect();
          const hw = Math.max(16, r.width / 2);
          const hh = Math.max(16, r.height / 2);
          const x = Math.max(hw + 12, Math.min(w - hw - 12, p.x * w));
          const y = Math.max(hh + 12, Math.min(h - hh - 12, p.y * h));
          // All draggable widgets use the same grid anchor on restore/resize.
          const anchor = nearest(x, y);
          if (anchor) {
            place(t.el, anchor.x, anchor.y);
            // Rendering at a different viewport must not change the saved desktop anchor.
          }
        });
        redrawDots();
      }
      function applySaved() {
        let raw = null;
        let data = null;
        try {
          raw = readProtected("wd_layout4");
          data = JSON.parse(raw ?? "null");
        } catch (error) {
          preserveCorruptValue("wd_layout4",raw,"Некорректный JSON расположения виджетов");
          return false;
        }
        if (data === null) return false;
        const allowed = new Set(targets.map((t) => t.id));
        const valid = {};
        let rejected = false;
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          rejected = true;
        } else {
          Object.keys(data).forEach((key) => {
            const point = data[key];
            if (!allowed.has(key) || !point || typeof point !== "object" ||
                !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
              rejected = true;
              return;
            }
            valid[key] = {
              x: Math.max(0, Math.min(1, point.x)),
              y: Math.max(0, Math.min(1, point.y))
            };
            if (valid[key].x !== point.x || valid[key].y !== point.y) rejected = true;
          });
        }
        if(rejected)preserveCorruptValue("wd_layout4",raw,"Часть координат расположения виджетов повреждена или неизвестна");

        for(const t of targets)if(!valid[t.id]&&defaultPercentPositions[t.id])valid[t.id]={...defaultPercentPositions[t.id]};
        Object.keys(valid).forEach((key) => { pct[key] = valid[key]; });
        if (!Object.keys(valid).length) return false;
        applyFromPct();
        return true;
      }
      function resetLayout() {
        for(const key of ["wd_layout4","wd_layout3","wd_layout"])removeProtected(key);
        Object.keys(pct).forEach((k) => delete pct[k]);
        targets.forEach((t) => {
          t.el.classList.remove("drag-item", "dragging");
          t.el.style.position = "";
          t.el.style.left = "";
          t.el.style.top = "";
          t.el.style.margin = "";
          t.el.style.right = "";
          t.el.style.bottom = "";
          t.el.style.transform = "";
          t.el.style.zIndex = "";
          t.el.style.width = "";
          t.el.style.height = "";
        });
        document.body.classList.remove("drag-on");
        const sw = $("layoutOn");
        if (sw) sw.checked = false;
        if (window.hideHudPreview) window.hideHudPreview();
        requestAnimationFrame(() => { captureHomes(); applyDefaults(); });
      }
      window.resetLayout = resetLayout;

      requestAnimationFrame(() => {
        if(!compactViewport())captureHomes();
        if (!applySaved()) applyDefaults();
      });

      const sw = $("layoutOn");
      if (sw) {
        sw.addEventListener("change", () => {
          if(compactViewport()){sw.checked=false;return;}
          document.body.classList.toggle("drag-on", sw.checked);
          if (sw.checked) {
            if (window.showHudPreview) window.showHudPreview();
            drawGrid();
          } else if (window.hideHudPreview) window.hideHudPreview();
        });
      }

      targets.forEach((t) => {
        t.el.addEventListener("pointerdown", (e) => {
          if (!document.body.classList.contains("drag-on") || drag) return;
          if (e.button !== 0) return;
          e.preventDefault();
          e.stopPropagation();
          free(t.el);
          const r = t.el.getBoundingClientRect();
          const centerX = r.left + r.width / 2;
          const centerY = r.top + r.height / 2;
          // Every draggable widget uses the same cursor offset and grid snapping.
          drag = { el: t.el, id: t.id, pointerId: e.pointerId, dx: e.clientX - centerX,
                   dy: e.clientY - centerY };
          t.el.classList.add("dragging");
          try { t.el.setPointerCapture(e.pointerId); } catch (_) {}
        });
      });
      let dragFrame = 0, dragPoint = null;
      function flushDrag() {
        if (dragFrame) cancelAnimationFrame(dragFrame);
        dragFrame = 0;
        const point = dragPoint;
        dragPoint = null;
        if (!drag || !point) return;
        const hit = nearest(point.x - drag.dx, point.y - drag.dy);
        const left = hit.x + "px", top = hit.y + "px";
        if (drag.el.style.left !== left) drag.el.style.left = left;
        if (drag.el.style.top !== top) drag.el.style.top = top;
      }
      document.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.pointerId) return;
        dragPoint = {x:e.clientX,y:e.clientY};
        if (!dragFrame) dragFrame = requestAnimationFrame(flushDrag);
      }, {passive:true});
      function finishDrag(e) {
        if (!drag || e.pointerId !== drag.pointerId) return;
        if (e.type === "pointerup") dragPoint = {x:e.clientX,y:e.clientY};
        flushDrag();
        // Apply the same final grid snap to every draggable widget.
        alignToGrid(drag.el);
        const r = drag.el.getBoundingClientRect();
        remember(drag.el, r.left, r.top);
        drag.el.classList.remove("dragging");
        drag = null;
        save();
      }
      document.addEventListener("pointerup", finishDrag);
      document.addEventListener("pointercancel", finishDrag);
      let layoutResizeFrame=0;
      window.addEventListener("resize",()=>{
        if(compactViewport()&&drag){drag.el.classList.remove("dragging");drag=null;flushDrag();}
        if(layoutResizeFrame)return;
        layoutResizeFrame=requestAnimationFrame(()=>{layoutResizeFrame=0;if(compactViewport())return;drawGrid();applyFromPct();});
      });
    })();
  