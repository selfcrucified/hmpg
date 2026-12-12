
(function favoriteSites(){
'use strict';
const root=document.getElementById('favoriteLinks'), toggle=document.getElementById('favoritesOn');
const modal=document.getElementById('favoriteEditor'), form=document.getElementById('favoriteForm');
const nameInput=document.getElementById('favoriteName'), urlInput=document.getElementById('favoriteUrl');
if(!root||!toggle||!modal||!form)return;
const store='wd_favorite_sites_v1', countStore='wd_favorite_visit_counts_v2', autoKey='wd_fav_auto_v2';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MAX_FAVORITES=5;
// Five user-approved default positions below the search field.
const FAVORITE_SLOTS=[.385,.442,.498,.554,.610].map(x=>({x,y:.708}));
function slotPosition(index){const p=FAVORITE_SLOTS[Math.min(Math.max(index,0),4)];return compactViewport()?{...p}:favoriteGridSnap(p.x*innerWidth,p.y*innerHeight)}

const favoriteBlockedKeys=new Set();
function favRead(key,fallback){try{return localStorage.getItem(key)??fallback}catch(error){favoriteBlockedKeys.add(key);console.warn("Не удалось прочитать избранное:",key,error);return fallback}}
function favWrite(key,value){if(favoriteBlockedKeys.has(key))return false;try{localStorage.setItem(key,value);return true}catch(error){console.warn("Не удалось сохранить избранное:",key,error);return false}}
function favRecover(key,raw){
 if(raw===null)return;
 try{
  const backup=key+"_recovery_backup",previous=localStorage.getItem(backup);
  if(previous!==null){try{if(JSON.parse(previous).raw===raw)return}catch(_){}}
  const target=previous===null?backup:backup+"_latest";
  localStorage.setItem(target,JSON.stringify({savedAt:new Date().toISOString(),reason:"Повреждённые записи избранного",raw}));
 }catch(error){favoriteBlockedKeys.add(key);console.warn("Исходная запись избранного защищена от перезаписи:",key,error)}
}
function favLoad(key,fallback,validate){
 const raw=favRead(key,null);if(raw===null)return fallback;
 try{const result=validate(JSON.parse(raw));if(result.rejected)favRecover(key,raw);return result.value}
 catch(_){favRecover(key,raw);return fallback}
}
function favUrl(value){if(typeof value!=="string")return false;try{const u=new URL(value);return (u.protocol==="https:"||u.protocol==="http:")&&!!u.hostname}catch(_){return false}}
function favCoord(value,fallback){return Number.isFinite(value)?clamp(value,0,1):fallback}
function validateSites(data){
 if(!Array.isArray(data))throw Error("not array");
 let rejected=data.length>MAX_FAVORITES;const seen=new Set(),value=[];
 for(const item of data){
  if(!item||!favUrl(item.url)||typeof item.name!=="string"||!item.name.trim()||seen.has(host(item.url))||value.length>=MAX_FAVORITES){rejected=true;continue}
  const x=favCoord(item.x,.5),y=favCoord(item.y,.4);
  if(x!==item.x||y!==item.y)rejected=true;
  seen.add(host(item.url));value.push({...item,x,y});
 }
 return {value,rejected}
}
function validateVisits(data){
 if(!data||typeof data!=="object"||Array.isArray(data))throw Error("not object");
 const value=Object.create(null);let rejected=false;
 for(const [h,item] of Object.entries(data)){
  if(!item||!favUrl(item.url)||host(item.url)!==h||!Number.isFinite(item.count)||item.count<0){rejected=true;continue}
  const entry={...item,count:Math.min(100000,Math.floor(item.count)),name:typeof item.name==="string"&&item.name.trim()?item.name:labelFromHost(h)};
  for(const axis of ["x","y"])if(Object.hasOwn(entry,axis)){if(!Number.isFinite(entry[axis])){delete entry[axis];rejected=true}else{const v=clamp(entry[axis],0,1);if(v!==entry[axis])rejected=true;entry[axis]=v}}
  if(entry.count!==item.count||entry.name!==item.name)rejected=true;
  value[h]=entry;
 }
 return {value,rejected}
}
function validateHidden(data){
 if(!Array.isArray(data))throw Error("not array");
 const value=[...new Set(data.filter(x=>typeof x==="string"&&x.trim()))];
 return {value,rejected:value.length!==data.length}
}
let sites=favLoad(store,[],validateSites),visits=favLoad(countStore,Object.create(null),validateVisits);
toggle.checked=favRead('wd_favorites_on','1')!=='0';
const autoCtl=document.getElementById('favAuto');autoCtl.checked=favRead(autoKey,'1')!=='0';
let pointer=null,drag=null,manager=null,contextMenu=null,editing=null,addPosition=null;
const hiddenKey='wd_fav_hidden_auto_v1';
let hiddenAuto=favLoad(hiddenKey,[],validateHidden);
function saveHidden(){return favWrite(hiddenKey,JSON.stringify(hiddenAuto))}
// One-time migration of previous favorites to the five approved positions.
// Later manual moves are kept; the migration flag prevents resetting them.
const layoutMigrationKey='wd_fav_five_slots_layout_v1';
if(favRead(layoutMigrationKey,'0')!=='1'){
 sites=sites.slice(0,MAX_FAVORITES);
 sites.forEach((site,i)=>Object.assign(site,slotPosition(i)));
 let n=sites.length;
 for(const [h,v] of Object.entries(visits).filter(([h,v])=>v&&v.count>=3&&!sites.some(s=>host(s.url)===h)&&!hiddenAuto.includes(h)).sort((a,b)=>b[1].count-a[1].count)){
  if(n>=MAX_FAVORITES)break;
  Object.assign(v,slotPosition(n++));
 }
 const sitesSaved=save(),visitsSaved=saveVisits();
 if(sitesSaved&&visitsSaved)favWrite(layoutMigrationKey,'1');
}

function hideContext(){if(contextMenu)contextMenu.hidden=true}
function deleteSite(site){const h=host(site.url);if(site.automatic){if(!hiddenAuto.includes(h))hiddenAuto.push(h);saveHidden()}else{const i=sites.indexOf(site);if(i>=0){sites.splice(i,1);save()}}render()}
function editSite(site){hideContext();editing=site;addPosition=null;showEditor();nameInput.value=site.name;urlInput.value=site.url;modal.querySelector('.favorite-editor-title').textContent='Изменить сайт';}
function showContext(x,y,site){hideContext();if(!contextMenu){contextMenu=document.createElement('div');contextMenu.className='fav-context-menu';contextMenu.hidden=true;document.body.append(contextMenu);contextMenu.addEventListener('pointerdown',e=>e.stopPropagation())}
 contextMenu.replaceChildren();const options=site?[['Открыть сайт',()=>{recordVisit(site.url);location.href=site.url}],['Изменить',()=>editSite(site)],['Удалить',()=>deleteSite(site),'danger']]:[['Добавить сайт',()=>{addPosition=null;editing=null;showEditor()}]];
 for(const [label,action,kind] of options){const b=document.createElement('button');b.type='button';b.textContent=label;if(kind)b.className=kind;b.addEventListener('click',()=>{hideContext();action()});contextMenu.append(b)}
 contextMenu.hidden=false;const rect=contextMenu.getBoundingClientRect();contextMenu.style.left=Math.max(5,Math.min(x,innerWidth-rect.width-5))+'px';contextMenu.style.top=Math.max(5,Math.min(y,innerHeight-rect.height-5))+'px';}

// Exactly the same 33x33 grid, 4% viewport margin and nearest-node snapping
// used by the common widget layout editor.
function favoriteGridSnap(x,y){
 const w=innerWidth,h=innerHeight,margin=Math.min(w,h)*.04;
 const left=margin,top=margin,right=w-margin,bottom=h-margin;
 const gx=left+Math.round(clamp((x-left)/(right-left),0,1)*32)*(right-left)/32;
 const gy=top+Math.round(clamp((y-top)/(bottom-top),0,1)*32)*(bottom-top)/32;
 return {x:gx/w,y:gy/h};
}
function snapSite(site){const p=favoriteGridSnap(site.x*innerWidth,site.y*innerHeight);site.x=p.x;site.y=p.y;}

function save(){return favWrite(store,JSON.stringify(sites))}
function saveVisits(){return favWrite(countStore,JSON.stringify(visits))}
function normalizeUrl(input){let str=input.trim();if(!/^[a-z][a-z\d+.-]*:\/\//i.test(str))str='https://'+str;try{const u=new URL(str);if(!['https:','http:'].includes(u.protocol)||!u.hostname.includes('.'))return null;return u.href}catch(_){return null}}
function host(url){try{return new URL(url).hostname.toLowerCase().replace(/^www\./,'')}catch(_){return ''}}
function favicon(url){return 'https://www.google.com/s2/favicons?domain='+encodeURIComponent(host(url))+'&sz=64'}
function labelFromHost(h){return h.split('.')[0].replace(/[-_]/g,' ').slice(0,32)||h}
function recordVisit(url){const h=host(url);if(!h)return;const item=visits[h]||{count:0,url,name:labelFromHost(h)};item.count=Math.min(100000,(Number(item.count)||0)+1);item.url=url;item.last=Date.now();visits[h]=item;saveVisits();render()}
function addSite(name,url){const h=host(url);if(!h)return false;if(sites.some(s=>host(s.url)===h)){alert('Этот сайт уже добавлен');return false}if(sites.length+getAutoSites().length>=MAX_FAVORITES){alert('Максимум 5 сайтов. Удалите один из существующих.');return false}
const n=sites.length+getAutoSites().length;const pos=slotPosition(n);const site={name:name.trim(),url,x:pos.x,y:pos.y};addPosition=null;if(!compactViewport())snapSite(site);sites.push(site);save();render();return true}
function showEditor(){hideContext();if(!editing)modal.querySelector('.favorite-editor-title').textContent='Добавить сайт';if(!toggle.checked){toggle.checked=true;apply()}modal.hidden=false;form.reset();setTimeout(()=>nameInput.focus(),0)}
function hideEditor(){modal.hidden=true;editing=null;addPosition=null}
function apply(){document.body.classList.toggle('no-favorites',!toggle.checked);favWrite('wd_favorites_on',toggle.checked?'1':'0');refresh()}
const favoriteVisuals=new WeakMap();
function refresh(){
 if(!toggle.checked)return;
 const moving=document.body.classList.contains('drag-on'),focused=document.activeElement;
 const states=[];
 // Read all geometry first; do not force a new layout after each CSS write.
 for(const tile of root.children){
  let d=999;
  if(pointer&&!moving){const r=tile.getBoundingClientRect();d=Math.hypot(Math.max(r.left-pointer.x,0,pointer.x-r.right),Math.max(r.top-pointer.y,0,pointer.y-r.bottom));}
  let t=clamp((170-d)/135,0,1);t=t*t*(3-2*t);
  const show=moving||tile===focused||d<165||drag?.tile===tile;
  states.push({tile,reveal:show?`calc(var(--ui-opacity, 1) * ${moving?1:t.toFixed(3)})`:'0',active:show&&!moving});
 }
 for(const {tile,reveal,active} of states){
  const old=favoriteVisuals.get(tile);
  if(!old||old.reveal!==reveal)tile.style.setProperty('--fav-reveal',reveal);
  if(!old||old.active!==active)tile.classList.toggle('fav-active',active);
  if(!old||old.reveal!==reveal||old.active!==active)favoriteVisuals.set(tile,{reveal,active});
 }
}
function getAutoSites(){
 const manualHosts=new Set(sites.map(s=>host(s.url)));
 return autoCtl.checked?Object.entries(visits)
  .filter(([h,v])=>v&&!manualHosts.has(h)&&!hiddenAuto.includes(h)&&v.count>=3&&host(v.url)===h)
  .sort((a,b)=>b[1].count-a[1].count)
  .slice(0,Math.max(0,MAX_FAVORITES-sites.length))
  .map(([h,v],i)=>{const pos=slotPosition(sites.length+i);return {name:v.name||labelFromHost(h),url:v.url,x:Number.isFinite(v.x)?v.x:pos.x,y:Number.isFinite(v.y)?v.y:pos.y,automatic:true}}):[];
}
function render(){root.replaceChildren();const auto=getAutoSites();
[...sites,...auto].forEach((site,index)=>{const pos=compactViewport()?site:favoriteGridSnap(site.x*innerWidth,site.y*innerHeight);const tile=document.createElement('button');tile.type='button';tile.className='favorite-tile'+(site.automatic?' fav-auto':'');tile.style.left=(pos.x*100)+'%';tile.style.top=(pos.y*100)+'%';tile.setAttribute('aria-label',site.name);
const img=document.createElement('img');img.className='fav-icon';img.alt='';img.src=favicon(site.url);img.onerror=()=>{img.remove();const fallback=document.createElement('span');fallback.className='fav-fallback';fallback.textContent=site.name.slice(0,2).toUpperCase();tile.prepend(fallback)};
const tip=document.createElement('span');tip.className='fav-tooltip';tip.textContent=site.name+(site.automatic?' · часто открываете':'');tile.append(img,tip);
tile.addEventListener('pointerdown',e=>{if(!document.body.classList.contains('drag-on')||e.button!==0)return;e.preventDefault();e.stopPropagation();const r=tile.getBoundingClientRect();drag={tile,site,dx:e.clientX-(r.left+r.width/2),dy:e.clientY-(r.top+r.height/2)};tile.setPointerCapture(e.pointerId)});
tile.addEventListener('pointermove',e=>{if(!drag||drag.tile!==tile)return;const p=favoriteGridSnap(e.clientX-drag.dx,e.clientY-drag.dy);site.x=p.x;site.y=p.y;tile.style.left=site.x*100+'%';tile.style.top=site.y*100+'%';scheduleFavoriteRefresh()});
const stop=()=>{if(drag&&drag.tile===tile){snapSite(site);tile.style.left=site.x*100+'%';tile.style.top=site.y*100+'%';if(site.automatic){const v=visits[host(site.url)];if(v){v.x=site.x;v.y=site.y;saveVisits()}}else save();drag=null;refresh()}};tile.addEventListener('pointerup',stop);tile.addEventListener('pointercancel',stop);
tile.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();showContext(e.clientX,e.clientY,site)});
tile.addEventListener('click',e=>{e.preventDefault();if(document.body.classList.contains('drag-on'))return;recordVisit(site.url);location.href=site.url});root.append(tile)});refresh()}
function openManager(){if(!manager){manager=document.createElement('div');manager.className='favorite-manager';manager.innerHTML='<div class="favorite-manager-card"><div class="favorite-manager-header"><strong>Избранное</strong><button type="button" data-close>закрыть</button></div><div class="favorite-manager-list"></div></div>';document.body.append(manager);manager.addEventListener('click',e=>{if(e.target===manager||e.target.closest('[data-close]'))manager.hidden=true})}manager.hidden=false;const list=manager.querySelector('.favorite-manager-list');list.replaceChildren();const all=[...sites.map((s,i)=>({s,i,auto:false})),...getAutoSites().map(s=>({s,h:host(s.url),auto:true}))];if(!all.length){list.textContent='Пока нет сайтов. Добавьте сайт через «+ добавить сайт».';return}for(const entry of all){const line=document.createElement('div');line.className='favorite-manager-item';const img=document.createElement('img');img.src=favicon(entry.s.url);img.alt='';const title=document.createElement('span');title.textContent=entry.s.name+(entry.auto?' · автоматически':'');const del=document.createElement('button');del.type='button';del.textContent='удалить';del.addEventListener('click',()=>{if(entry.auto){if(!hiddenAuto.includes(entry.h))hiddenAuto.push(entry.h);saveHidden()}else{sites.splice(entry.i,1);save()}render();openManager()});line.append(img,title,del);list.append(line)}}
form.addEventListener('submit',e=>{e.preventDefault();const url=normalizeUrl(urlInput.value);if(!url){urlInput.setCustomValidity('Введите корректный адрес сайта');urlInput.reportValidity();return}urlInput.setCustomValidity('');if(editing){const oldHost=host(editing.url),newHost=host(url);if(oldHost!==newHost&&[...sites,...getAutoSites()].some(s=>s!==editing&&host(s.url)===newHost)){urlInput.setCustomValidity('Этот сайт уже добавлен');urlInput.reportValidity();return}if(editing.automatic){const copy={name:nameInput.value.trim(),url,x:editing.x,y:editing.y};sites.push(copy);if(!hiddenAuto.includes(oldHost))hiddenAuto.push(oldHost);saveHidden()}else{editing.name=nameInput.value.trim();editing.url=url}save();render();hideEditor()}else if(addSite(nameInput.value,url))hideEditor()});
urlInput.addEventListener('input',()=>urlInput.setCustomValidity(''));document.getElementById('favoriteCancel').addEventListener('click',hideEditor);modal.addEventListener('pointerdown',e=>{if(e.target===modal)hideEditor()});
document.getElementById('favAdd').addEventListener('click',()=>{editing=null;addPosition=null;showEditor()});document.getElementById('favManage').addEventListener('click',openManager);autoCtl.addEventListener('change',()=>{favWrite(autoKey,autoCtl.checked?'1':'0');render()});toggle.addEventListener('change',apply);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){hideContext();hideEditor();if(manager)manager.hidden=true}});
document.addEventListener('pointerdown',e=>{if(contextMenu&&!contextMenu.hidden&&!contextMenu.contains(e.target))hideContext()},true);
document.addEventListener('contextmenu',e=>{if(e.defaultPrevented||!toggle.checked||document.body.classList.contains('drag-on'))return;
 if(e.target.closest('input,textarea,select,button,a,[contenteditable],.favorite-editor,.favorite-manager,.fav-context-menu,[role="dialog"],nav,header,.menu,.settings,.widget-settings'))return;
 e.preventDefault();showContext(e.clientX,e.clientY,null);
});
window.addEventListener('scroll',hideContext,true);
let favoriteFrame=0;
function scheduleFavoriteRefresh(){if(!favoriteFrame&&toggle.checked&&root.children.length)favoriteFrame=requestAnimationFrame(()=>{favoriteFrame=0;refresh()});}
document.addEventListener('pointermove',e=>{pointer={x:e.clientX,y:e.clientY};scheduleFavoriteRefresh()},{passive:true});document.addEventListener('pointerleave',()=>{pointer=null;refresh()});window.addEventListener('blur',()=>{pointer=null;refresh()});window.addEventListener('resize',()=>{render()});new MutationObserver(scheduleFavoriteRefresh).observe(document.body,{attributes:true,attributeFilter:['class']});
// Track outbound clicks from this homepage only. Browser history and search-result destinations are inaccessible.
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||root.contains(a))return;const u=normalizeUrl(a.href);if(u&&host(u)!==location.hostname)recordVisit(u)},true);
apply();render();
})();
