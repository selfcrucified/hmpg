    (function arrowHint() {
      const tab = document.querySelector(".menu-tab");
      let timer = 0, lastMove = 0;
      function hide() { if(timer)clearTimeout(timer);timer=0;tab.classList.remove("on"); }
      function checkIdle() {
        timer=0;
        const remaining=1000-(performance.now()-lastMove);
        if(remaining>0)timer=setTimeout(checkIdle,remaining);
        else hide();
      }
      document.addEventListener("mousemove", () => {
        if (!document.hasFocus()) return hide();
        lastMove=performance.now();
        if(!timer){tab.classList.add("on");timer=setTimeout(checkIdle,1000);}
      }, {passive:true});
      window.addEventListener("blur", hide);
    })();
    (function dockScroll() {
      const sc = $("dockScroll");
      const range = $("dockRange");
      function sync() {
        const max = Math.max(0, sc.scrollWidth - sc.clientWidth);
        range.max = String(max);
        range.value = String(sc.scrollLeft);
        range.classList.toggle("show", max > 8);
      }
      range.addEventListener("input", () => { sc.scrollLeft = Number(range.value); });
      sc.addEventListener("wheel", (e) => {
        if (sc.scrollWidth <= sc.clientWidth + 8) return;
        e.preventDefault();
        sc.scrollLeft += e.deltaY || e.deltaX;
        range.value = String(sc.scrollLeft);
      }, { passive: false });
      window.addEventListener("resize", sync);
      sync();
    })();
