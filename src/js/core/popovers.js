    (function fitPops() {
      function fit(host, panel) {
        if (!host || !panel) return;
        const gap = 10;
        const hr = host.getBoundingClientRect();
        const pw = panel.offsetWidth || 280;
        const ph = panel.offsetHeight || 160;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const below = vh - hr.bottom;
        const above = hr.top;
        const right = vw - hr.right;
        const left = hr.left;
        let top = (below >= ph + gap || below >= above) ? hr.height + gap : -ph - gap;
        let x = (right >= pw || right >= left) ? 0 : hr.width - pw;
        let absL = hr.left + x;
        let absT = hr.top + top;
        if (absL < 8) x += 8 - absL;
        if (absL + pw > vw - 8) x -= (absL + pw) - (vw - 8);
        if (absT < 8) top += 8 - absT;
        if (absT + ph > vh - 8) top -= (absT + ph) - (vh - 8);
        panel.style.left = x + "px";
        panel.style.top = top + "px";
        panel.style.right = "auto";
        panel.style.bottom = "auto";
        panel.classList.toggle("above", top < 0);
      }
      const pairs = [
        [$("pageTimer"), $("timerPanel")],
        [$("cal"), $("calPanel")],
        [$("cal"), $("calNote")],
        [document.querySelector(".wx-wrap"), $("wxPanel")],
        [$("jam"), $("jamPanel")],
        [$("uav"), $("uavPanel")]
      ];
      pairs.forEach(([host, panel]) => {
        if (!host || !panel) return;
        host.addEventListener("mouseenter", () => fit(host, panel));
      });
      $("cal").addEventListener("click", () => {
        requestAnimationFrame(() => fit($("cal"), $("calNote")));
      });
    })();

