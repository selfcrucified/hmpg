(() => {
 const body=document.body,$=id=>document.getElementById(id);
 const dashboard=document.createElement("div");dashboard.id="compactDashboard";dashboard.setAttribute("aria-label","Адаптивная раскладка");
 const make=(cls,parent)=>{const e=document.createElement("div");e.className=cls;parent.append(e);return e};
 const layout=make("compact-layout",dashboard),top=make("compact-top",layout),middle=make("compact-middle",layout),main=make("compact-main",middle),bottom=make("compact-bottom",layout);
 const groups=[
  [top,"compact-tools",["#cal","#pageTimer"]],
  [top,"compact-sports",["#khl","#one","#afisha"]],
  [main,"compact-clock",["#date","#clock"]],
  [main,"compact-info",["#uav",".wx-wrap","#jam","#fx"]],
  [main,"compact-search",["#browserSearch","#favoriteLinks"]],
  [middle,"compact-notes",[".task-hot"]],
  [bottom,"compact-work",[".floor"]],
  [bottom,"compact-games",["#pk","#bj","#dm","#uno"]]
 ];
 const slots=[],rows={};
 for(const [parent,name,selectors] of groups){
  const row=make("compact-group "+name,parent);rows[name]=row;
  for(const selector of selectors){const node=document.querySelector(selector);if(!node)continue;const anchor=document.createComment("desktop:"+selector);node.before(anchor);slots.push({node,anchor,row});}
 }
 body.append(dashboard);
 let mode="desktop";
 const menu=document.querySelector(".hotzone"),tab=menu?.querySelector(".menu-tab");
 const popHosts=["#cal",".wx-wrap","#jam","#uav"].map(q=>document.querySelector(q)).filter(Boolean);
 function closePops(){for(const h of popHosts)h.classList.remove("compact-pop-open");}
 function touchToggle(row,label){const btn=document.createElement("button");btn.type="button";btn.className="compact-touch-reveal";btn.textContent=label;btn.setAttribute("aria-expanded","false");btn.onclick=()=>{const on=row.classList.toggle("touch-revealed");btn.setAttribute("aria-expanded",String(on));if(on&&row===rows["compact-search"]&&!body.classList.contains("no-search"))$("browserSearchInput").focus();};row.prepend(btn);}
 touchToggle(rows["compact-sports"],"Спорт");touchToggle(rows["compact-search"],"Поиск / избранное");
 for(const host of popHosts)host.addEventListener("click",e=>{
  if(mode==="desktop"||e.target.closest("#calPanel,#calNote,#wxPanel,#jamPanel,#uavPanel"))return;
  const was=host.classList.contains("compact-pop-open");closePops();host.classList.toggle("compact-pop-open",!was);
 });
 tab?.addEventListener("click",e=>{if(mode==="desktop")return;e.stopPropagation();menu.classList.toggle("compact-menu-open");});
 document.addEventListener("click",e=>{if(mode==="desktop")return;if(!menu?.contains(e.target))menu?.classList.remove("compact-menu-open");for(const host of popHosts)if(!host.contains(e.target))host.classList.remove("compact-pop-open");});
 document.addEventListener("keydown",e=>{if(mode!=="desktop"&&e.key==="Escape"){closePops();menu?.classList.remove("compact-menu-open");}});
 for(const id of ["pk","bj","dm","uno"]){const panel=$(id+"Panel");if(!panel)continue;const button=document.createElement("button");button.type="button";button.className="compact-game-close";button.textContent="×";button.setAttribute("aria-label","Закрыть игру");button.onclick=e=>{e.stopPropagation();window.hmpgPanels.close(id);};panel.append(button);}
 function sync(){
  const next=viewportMode();if(next===mode)return;
  const wasDesktop=mode==="desktop";mode=next;
  closePops();menu?.classList.remove("compact-menu-open");
  body.classList.toggle("mini-hmpg",mode==="mini");body.classList.toggle("fitted-hmpg",mode==="fitted");
  if(mode!=="desktop"){
   if(body.classList.contains("drag-on")){$("layoutOn").checked=false;body.classList.remove("drag-on");window.hideHudPreview?.();}
   body.classList.add("compact-hmpg");
   if(wasDesktop)for(const {node,row} of slots)row.append(node);
  }else{
   for(const {node,anchor} of slots)anchor.after(node);
   body.classList.remove("compact-hmpg");
  }
 }
 // Use the visible Safari viewport, not the larger layout viewport, for game dialogs.
 const gameViewport=matchMedia("(max-width:600px),(pointer:coarse) and (max-height:600px)");
 const vv=window.visualViewport;
 let viewportFrame=0;
 function syncGameViewport(){viewportFrame=0;if(!gameViewport.matches)return;const w=vv?.width||innerWidth,h=vv?.height||innerHeight,x=(vv?.offsetLeft||0)+w/2,y=(vv?.offsetTop||0)+h/2;for(const [k,v] of Object.entries({w,h,x,y})){const key="--game-vv-"+k,value=v+"px";if(body.style.getPropertyValue(key)!==value)body.style.setProperty(key,value)}}
 function queueGameViewport(){if(!viewportFrame)viewportFrame=requestAnimationFrame(syncGameViewport)}
 gameViewport.addEventListener("change",queueGameViewport);
 vv?.addEventListener("resize",queueGameViewport,{passive:true});
 vv?.addEventListener("scroll",queueGameViewport,{passive:true});
 window.addEventListener("resize",queueGameViewport,{passive:true});
 syncGameViewport();
 window.addEventListener("resize",sync);
 sync();
})();