    // One owner for game/sport window visibility; gameplay state stays independent.
    // Portraits belong to the game, not to the startup dashboard.
    function hydrateGameImages(panel){
      if(!panel?.classList.contains("show"))return;
      for(const img of panel.querySelectorAll("img[data-game-src]")){
        const src=img.getAttribute("data-game-src");
        if(src&&img.getAttribute("src")!==src)img.setAttribute("src",src);
      }
    }
    window.hmpgPanels = (() => {
      const games=["bj","pk","dm","uno"], sports=["khl","one","afisha"], ids=[...games,...sports];
      const root=id=>document.getElementById(id);
      const panel=id=>games.includes(id)?root(id+"Panel"):root(id)?.querySelector("."+id+"-panel");
      const isOpen=id=>!!root(id)?.classList.contains("open");
      function sync(){
        document.body.classList.toggle("game-open",games.some(isOpen));
        document.body.classList.toggle("sport-open",sports.some(isOpen));
      }
      function hide(id){
        const box=root(id);if(!box)return;
        box.classList.remove("open");
        if(games.includes(id))panel(id)?.classList.remove("show");
        else{clearTimeout(box._shut);box._shut=0;box._over=false;}
      }
      function close(id){hide(id);sync();}
      function open(id){
        const box=root(id),p=panel(id);if(!ids.includes(id)||!box||!p)return false;
        for(const other of ids)if(other!==id)hide(other);
        if(games.includes(id)){if(p.parentElement!==document.body)document.body.appendChild(p);p.classList.add("show");hydrateGameImages(p);}
        box.classList.add("open");
        if(sports.includes(id)&&document.getElementById("browserSearch")?.contains(document.activeElement))document.activeElement.blur();
        sync();return true;
      }
      function toggle(id){if(isOpen(id)){close(id);return false;}return open(id);}
      document.addEventListener("click",e=>{
        for(const id of games)if(isOpen(id)&&!root(id)?.contains(e.target)&&!panel(id)?.contains(e.target))hide(id);
        sync();
      },true);
      document.addEventListener("keydown",e=>{if(e.key==="Escape"){for(const id of ids)hide(id);sync();}});
      return Object.freeze({open,close,toggle,isOpen});
    })();
    function pinSport(box) {
      const panel = box.querySelector(".khl-panel, .one-panel, .gh-panel, .afisha-panel");
      if (!panel) return;
      if (!box.classList.contains("drag-item")) {
        panel.style.left = "";
        panel.style.top = "";
        panel.style.right = "";
        panel.style.transform = "";
        return;
      }
      const pr = box.getBoundingClientRect();
      panel.style.left = (window.innerWidth / 2 - pr.left) + "px";
      panel.style.top = (window.innerHeight / 2 - pr.top) + "px";
      panel.style.right = "auto";
      panel.style.transform = "translate(-50%, -50%)";
    }

    // Treat remote feeds and their cached copies as untrusted input.
    function safeSportLink(value,kind){
      if(typeof value!=="string")return null;
      try{
        const u=new URL(value);
        if(u.protocol!=="https:"||u.username||u.password||u.port)return null;
        if(kind==="one"&&u.hostname==="www.onefc.com"&&/^\/events\/(?:one-[a-z0-9-]+|onefightnight\d+)\/$/.test(u.pathname))return u.origin+u.pathname;
        if(kind==="khl"&&u.hostname==="www.khl.ru"&&/^\/game\/\d+\/$/.test(u.pathname))return u.origin+u.pathname;
      }catch(_){}
      return null;
    }
    function safeSportImage(value){
      if(typeof value!=="string"||!value.trim())return null;
      try{
        const u=new URL(value);
        if((u.protocol==="https:"||u.protocol==="http:")&&!u.username&&!u.password)return u.href;
      }catch(_){}
      return null;
    }
    function setSportImage(img,value){
      const url=safeSportImage(value);
      img.referrerPolicy="no-referrer";
      if(url)img.src=url;else img.removeAttribute("src");
    }
    function safeSportRows(rows,kind){
      if(!Array.isArray(rows))return [];
      return rows.filter(g=>g&&typeof g.a==="string"&&typeof g.b==="string"&&typeof g.day==="string"&&
        (kind==="one"?safeSportLink(g.href,"one"): /^\d+$/.test(String(g.id)))).slice(0,200);
    }
