
  (function initBrowserSearch() {
    const box = document.getElementById('browserSearch');
    const field = document.getElementById('browserSearchInput');
    const form = document.getElementById('browserSearchForm');
    if (!box || !field || !form) return;
    let pointer = null, searchFrame = 0;
    let lastReveal = null, lastActive = null;
    function scheduleSearchUpdate() {
      if (!searchFrame) searchFrame = requestAnimationFrame(() => {searchFrame = 0; update();});
    }
    function update() {
      const dragMode = document.body.classList.contains('drag-on');
      if(document.body.classList.contains('sport-open')){
        if(lastActive!==false){box.classList.remove('search-active');lastActive=false;}
        if(lastReveal!=='0'){box.style.setProperty('--search-reveal','0');lastReveal='0';}
        return;
      }
      const focused = box.contains(document.activeElement);
      let strength = 0;
      if (pointer && !dragMode && !focused && !document.body.classList.contains('no-search')) {
        const r = box.getBoundingClientRect();
        const dx = Math.max(r.left - pointer.x, 0, pointer.x - r.right);
        const dy = Math.max(r.top - pointer.y, 0, pointer.y - r.bottom);
        const distance = Math.hypot(dx, dy);
        strength = Math.max(0, Math.min(1, (170 - distance) / 135));
        strength = strength * strength * (3 - 2 * strength);
      }
      const visible = dragMode || focused || strength > .035;
      const active = visible && !dragMode;
      const reveal = visible ? `calc(var(--ui-opacity) * ${dragMode || focused ? 1 : strength.toFixed(3)})` : '0';
      if (lastActive !== active) {box.classList.toggle('search-active', active); lastActive = active;}
      if (lastReveal !== reveal) {box.style.setProperty('--search-reveal', reveal); lastReveal = reveal;}
    }
    document.addEventListener('pointermove', e => { pointer = {x:e.clientX,y:e.clientY}; if(!document.body.classList.contains('no-search')) scheduleSearchUpdate(); }, {passive:true});
    document.addEventListener('pointerleave', () => { pointer = null; update(); });
    window.addEventListener('blur', () => { pointer = null; update(); });
    window.addEventListener('resize', scheduleSearchUpdate);
    box.addEventListener('focusin', update);
    box.addEventListener('focusout', scheduleSearchUpdate);
    const observer = new MutationObserver(scheduleSearchUpdate);
    observer.observe(document.body, {attributes:true, attributeFilter:['class']});
    form.addEventListener('submit', e => {
      e.preventDefault();
      const query = field.value.trim();
      if (!query) return;
      const engine = document.getElementById('searchEngine')?.value || 'google';
      const endpoints = {
        google: 'https://www.google.com/search?q=',
        yandex: 'https://yandex.ru/search/?text=',
        bing: 'https://www.bing.com/search?q=',
        duckduckgo: 'https://duckduckgo.com/?q=',
        brave: 'https://search.brave.com/search?q='
      };
      window.location.href = (Object.hasOwn(endpoints,engine)?endpoints[engine]:endpoints.google) + encodeURIComponent(query);
    });
    // On a fresh tab, printable typing goes to search until the user interacts
    // elsewhere. No initial focus: the search remains invisible until approached
    // or until the first character is typed.
    let freshTab = true;
    document.addEventListener('pointerdown', event => {
      if (!box.contains(event.target)) freshTab = false;
    }, {capture:true});
    document.addEventListener('keydown', event => {
      if (!freshTab || document.body.classList.contains('no-search') ||
          event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
          event.key.length !== 1 || event.isComposing ||
          document.body.classList.contains('drag-on') ||
          document.body.classList.contains('game-open') ||
          document.body.classList.contains('sport-open')) return;
      const active = document.activeElement;
      if (active && active !== document.body && active !== document.documentElement && active !== field) return;
      if (active === field) return;
      event.preventDefault();
      field.focus({preventScroll:true});
      field.value += event.key;
      field.dispatchEvent(new Event('input', {bubbles:true}));
      update();
    }, {capture:true});
    document.addEventListener('focusin', event => {
      if (event.target !== field) freshTab = false;
    });
    update();
  })();
