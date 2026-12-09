
/* DOMINO standalone: no shared game state or globals except DOM and body game-open */
(()=>{'use strict';
const $=id=>document.getElementById(id), root=$('dm'),panel=$('dmPanel');
// Escape the sport-zone stacking context; keep the launcher in its original grid slot.
document.body.appendChild(panel);
const dmPortraits={"Волк": window.__hmpgSharedPortraits[0], "Кобра": window.__hmpgSharedPortraits[1], "Акула": window.__hmpgSharedPortraits[2], "Орёл": window.__hmpgSharedPortraits[3], "Пантера": window.__hmpgSharedPortraits[4]};
window.unoPortraits=Object.freeze(dmPortraits);
const dmPool=Object.keys(dmPortraits);
function dmRandom(list){return list[Math.floor(Math.random()*list.length)]}
const seatNames=["ТЫ"];while(seatNames.length<4)seatNames.push(dmRandom(dmPool.filter(n=>!seatNames.includes(n))));
const dmFx={};let dmFxSeq=0;
const dmRemarks={"Волк": ["Стая не спешит", "Продолжаем охоту", "Чую удачный ход"], "Кобра": ["Терпение", "Неожиданный поворот", "Не стоит расслабляться"], "Акула": ["Чую добычу", "Плывём дальше", "Интересное течение"], "Орёл": ["Вижу весь расклад", "С высоты виднее", "Точный ход"], "Пантера": ["Тише, не спугни добычу", "Выжидаю момент", "Мягко, но точно"]};
const dmSituations={"Волк": {"pass": ["Не мой ход", "Пережду"], "draw": ["Пополню запас", "Посмотрим, что осталось"], "double": ["Двойной удар", "Крепкая кость"], "win": ["Славная охота!", "Своего добился!"], "lose": ["Не мой кон", "Сохраню силы"], "fish": ["Загнали в тупик", "Хорошо закрыли"]}, "Кобра": {"pass": ["Пока пропущу", "Не время"], "draw": ["Ещё одна возможность", "Посмотрим"], "double": ["Точный расчёт", "Двойная угроза"], "win": ["Я предупреждала!", "Всё по плану!"], "lose": ["В следующий раз", "Я запомнила"], "fish": ["Выхода нет", "Интересный тупик"]}, "Акула": {"pass": ["Пока мимо", "Пережду"], "draw": ["Поищем ещё", "Беру кость"], "double": ["Хороший улов", "Двойной ход"], "win": ["Никто не уплывёт!", "Мой кон!"], "lose": ["Не в этот раз", "Ухожу на глубину"], "fish": ["Закрыли все выходы", "Приплыли"]}, "Орёл": {"pass": ["Нет подходящей", "Жду момента"], "draw": ["Проверим запас", "Нужна другая кость"], "double": ["Точно в цель", "Удачный дубль"], "win": ["Точный расчёт!", "Цель достигнута!"], "lose": ["Просчитался", "Следующий кон"], "fish": ["Всё перекрыто", "Тупик"]}, "Пантера": {"pass": ["Пока выжидаю", "Не мой момент"], "draw": ["Попробую другую", "Ещё одна кость"], "double": ["Мягко, но точно", "Удачный дубль"], "win": ["Подкралась незаметно!", "Поздно заметили!"], "lose": ["Неудачный кон", "Ещё посмотрим"], "fish": ["Ловко закрыли", "Никуда не пройти"]}};
function dmLine(i,kind){const a=dmSituations[seatNames[i]]?.[kind];return a?dmRandom(a):"";}
function dmRemark(i){if(Math.random()>=.28)return '';const a=dmRemarks[seatNames[i]]||["Посмотрим"];return a[Math.floor(Math.random()*a.length)]}
function dmEffect(i,kind,words){dmFx[i]={kind,words,until:Date.now()+(kind==='win'?2100:1450),seq:++dmFxSeq};const seq=dmFx[i].seq;render();setTimeout(()=>{if(dmFx[i]&&dmFx[i].seq===seq){delete dmFx[i];render()}else if(dmFx[i]&&dmFx[i].until<=Date.now()){delete dmFx[i];render()}},kind==='win'?2150:1500)}
let playerCount=4;let bazaar=[];let hands=[[],[],[],[]],chain=[],turn=0,starter=0,round=0,done=true,busy=false,selected=null,points=[0,0,0,0],passes=0,timer=null,opening=null,lastWinner=0,matchOver=false;
const pipPos={1:[[50,50]],2:[[24,24],[76,76]],3:[[24,24],[50,50],[76,76]],4:[[24,24],[76,24],[24,76],[76,76]],5:[[24,24],[76,24],[50,50],[24,76],[76,76]],6:[[24,20],[76,20],[24,50],[76,50],[24,80],[76,80]]};
function tile(t,vertical=false){
 const w=vertical?30:60,h=vertical?60:30;
 const dots=(n,k)=>(pipPos[n]||[]).map(([x,y])=>`<circle cx="${(vertical?0:k*30)+5+x*.2}" cy="${(vertical?k*30:0)+5+y*.2}" r="2.25" fill="#29261e"/>`).join('');
 return `<span class="dm-tile${vertical?' vertical':''}" data-id="${t.id}"><svg class="dm-vector" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><rect x=".6" y=".6" width="${w-1.2}" height="${h-1.2}" rx="4" fill="#f5eedc" stroke="#b5a487" stroke-width="1.2"/><path d="${vertical?'M 2 30 H 28':'M 30 2 V 28'}" stroke="#827865" stroke-width="1"/>${dots(t.a,0)}${dots(t.b,1)}</svg></span>`;
}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function deck(){const a=[];for(let i=0;i<=6;i++)for(let j=i;j<=6;j++)a.push({id:i*7+j,a:i,b:j});return shuffle(a)}
function ends(){return chain.length?[chain[0].a,chain[chain.length-1].b]:[null,null]}
function sides(t){if(!chain.length)return ['right'];const [l,r]=ends();return [...(t.a===l||t.b===l?['left']:[]),...(t.a===r||t.b===r?['right']:[])]}
function playable(i){return hands[i].filter(t=>(chain.length||opening===null||t.id===opening)&&sides(t).length)}
function sum(i){return hands[i].reduce((a,t)=>a+t.a+t.b,0)}
function scoreText(){return `Штрафные очки: ${points.map((n,i)=>`${i===0?'Ты':seatNames[i]} ${n}`).join(' · ')}`}
let layout=[],hovered=null;
const dmAnimSeen=new Map(), dmAnimTimes=new Map();
function animateBones(root,key,mode){
 const nodes=[...root.querySelectorAll(mode==='back'?'.dm-back':'.dm-tile')];
 const prev=dmAnimSeen.get(key)||new Set(), next=new Set();
 nodes.forEach((e,i)=>{const id=e.dataset.id;next.add(id);const token=key+':'+id;const now=performance.now();if(!prev.has(id))dmAnimTimes.set(token,now+(prev.size?0:i*65));const start=dmAnimTimes.get(token);if(start===undefined)return;if(now-start>=280){dmAnimTimes.delete(token);return;}
 if(!e.animate||!panel.classList.contains('show'))return;
 const target=mode==='table'?e.querySelector('svg'):e;
 const anim=target.animate([{opacity:0,transform:'translateY(-12px) scale(.86)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:280,delay:0,easing:'ease-out',fill:'backwards'});anim.currentTime=now-start;
 });for(const id of prev)if(!next.has(id))dmAnimTimes.delete(key+':'+id);dmAnimSeen.set(key,next);
}
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
function candidates(t){
 const dbl=t.a===t.b;
 if(!chain.length)return [{side:'right',cells:dbl?[[0,-.5],[0,.5]]:[[-.5,0],[.5,0]],a:t.a,b:t.b,dir:[1,0],run:0}];
 const out=[],occupied=layout.flatMap(p=>p.cells);
 const free=c=>!occupied.some(q=>Math.abs(c[0]-q[0])<.999&&Math.abs(c[1]-q[1])<.999);
 for(const side of sides(t)){
 const sign=side==='left'?-1:1,p=side==='left'?layout[0]:layout[layout.length-1],v=side==='left'?chain[0].a:chain[chain.length-1].b;
 const old=p.dir||[1,0],forward=[old[0]*sign,old[1]*sign],pd=p.a===p.b;
 const center=[(p.cells[0][0]+p.cells[1][0])/2,(p.cells[0][1]+p.cells[1][1])/2];
 const end=pd?center:p.cells[side==='left'?0:1];
 const run=p.run||0;
 // Grow away from the middle in two independent serpentine lanes.
 const vertical=[0,sign],horizontal=[sign,0];
 let choices=[forward];
 if(!pd){
 if(forward[0]&&run>=3)choices=[vertical,forward];
 else if(forward[1]&&run>=2)choices=[horizontal,forward];
 }
 for(const [dx,dy] of choices){
 const c=[end[0]+dx,end[1]+dy],d=[c[0]+dx,c[1]+dy];
 const cells=dbl?[[c[0]+dy*.5,c[1]-dx*.5],[c[0]-dy*.5,c[1]+dx*.5]]:side==='left'?[d,c]:[c,d];
 if(!cells.every(free))continue;
 if(cells.some(q=>side==='left'?q[0]>.001:q[0]<-.001))continue;
 const other=t.a===v?t.b:t.a;
 out.push({side,cells,a:side==='left'?other:v,b:side==='left'?v:other,dir:[dx*sign,dy*sign],run:dx===forward[0]&&dy===forward[1]?run+1:1});break;
 }
 }
 return out;
}
let dmBoardKey=null;
function dmFit(cells,w,h){
 if(!cells.length)return null;
 const xs=cells.map(c=>c[0]),ys=cells.map(c=>c[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const cols=maxX-minX+1,rows=maxY-minY+1;
 const u=Math.max(.25,Math.min(29,(w-8)/cols,(h-8)/rows));
 return {u,ox:(w-cols*u)/2-minX*u,oy:(h-rows*u)/2-minY*u};
}
// Display-only horizontal serpentine. The ordered chain and legal moves are unchanged.
function dmPackedLayout(tiles,w,h){
 let best=null;
 // Keep doubles perpendicular and leave clearance between adjacent rows.
 for(let span=5;span<=tiles.length*2+2;span++){
  let slots=[],occupied=[],dir=1,down=false,rowY=0,previous=null;
  function next(t,dx,dy){
   const dbl=t.a===t.b;let c=[0,0];
   if(previous){
    const [a,b]=previous.cells;
    const end=previous.dbl?[(a[0]+b[0])/2+dx*Math.abs(b[0]-a[0])*.5,(a[1]+b[1])/2+dy*Math.abs(b[1]-a[1])*.5]:b;
    c=[end[0]+dx,end[1]+dy];
   }
   const cells=dbl?[[c[0]+dy*.5,c[1]-dx*.5],[c[0]-dy*.5,c[1]+dx*.5]]:[c,[c[0]+dx,c[1]+dy]];
   if(cells.some(a=>occupied.some(b=>Math.abs(a[0]-b[0])<.999&&Math.abs(a[1]-b[1])<.999)))return null;
   return {cells,dbl};
  }
  for(const t of tiles){
   let p;
   if(!previous)p=next(t,1,0);
   else if(!down){
    p=next(t,dir,0);
    if(!p||p.cells.some(c=>c[0]<-1||c[0]>span)){p=next(t,0,1);down=true;}
   }else{
    p=next(t,-dir,0);
    if(p&&p.cells.every(c=>c[1]>=rowY+2.5)){
     dir=-dir;down=false;rowY=p.cells.reduce((sum,c)=>sum+c[1],0)/2;
    }else p=next(t,0,1);
   }
   if(!p)break;
   slots.push(p.cells);occupied.push(...p.cells);previous=p;
  }
  if(slots.length!==tiles.length)continue;
  const fit=dmFit(occupied,w,h);
  const xs=occupied.map(c=>c[0]),ys=occupied.map(c=>c[1]);
  const width=Math.max(...xs)-Math.min(...xs)+1,height=Math.max(...ys)-Math.min(...ys)+1;
  const useX=width*fit.u/w,useY=height*fit.u/h;
  const score=fit.u*(.86+.14*useX)-Math.max(0,useY-useX)*1.8;
  if(!best||score>best.score)best={slots,fit,score};
 }
 return best;
}
function board(){
 const el=$('dmChain'),w=el.clientWidth,h=el.clientHeight;
 if(w<=8||h<=8){dmBoardKey=null;return;}
 const t=selected||hovered;
 const active=t&&!done&&!busy&&turn===0&&playable(0).some(v=>v.id===t.id);
 const key=JSON.stringify([round,w,h,layout.map(p=>[p.id,p.a,p.b,p.cells]),active?t.id:null]);
 if(key===dmBoardKey)return;dmBoardKey=key;
 let opts=active?candidates(t):[],display=layout;
 const reserve=chain.length?[...new Set(ends())].flatMap(v=>[...candidates({a:v,b:v}),...candidates({a:v,b:(v+1)%7})]):[];
 const cells=[...layout,...reserve,...opts].flatMap(p=>p.cells);
 if(!cells.length){el.innerHTML='';dmAnimSeen.delete('table');return;}
 let fit=dmFit(cells,w,h);
 if(chain.length&&fit.u<23){
  const packed=dmPackedLayout([{a:-1,b:-2},...layout,{a:-1,b:-2}],w,h);
  if(packed&&packed.fit.u>fit.u*1.08){
   fit=packed.fit;
   display=layout.map((p,i)=>({...p,cells:packed.slots[i+1]}));
   opts=opts.map(p=>({...p,cells:packed.slots[p.side==='left'?0:packed.slots.length-1]}));
  }
 }
 const {u,ox,oy}=fit,gap=Math.min(2,u*.10);
 function style(p){
  const [a,b]=p.cells;
  return `left:${ox+(a[0]+b[0]+1)*u/2-u+gap/2}px;top:${oy+(a[1]+b[1]+1)*u/2-u/2+gap/2}px;width:${2*u-gap}px;height:${u-gap}px;transform:rotate(${Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*2/Math.PI)*90}deg)`;
 }
 el.innerHTML=display.map(p=>tile(p).replace('data-id=',`style="${style(p)}" data-id=`)).join('')+opts.map((p,i)=>`<button class="dm-target" style="${style(p)}" data-target="${i}" aria-label="Положить кость"></button>`).join('');
 animateBones(el,'table','table');
 el.querySelectorAll('.dm-target').forEach(b=>b.onclick=()=>place(0,t,opts[+b.dataset.target].side));
}
new ResizeObserver(board).observe($('dmChain'));
function render(){
 $("dmFelt").classList.toggle("human-turn", !done && turn===0 && !busy);
 const bz=$('dmBazaar');bz.hidden=playerCount===4;bz.firstElementChild.textContent=`БАЗАР · ${bazaar.length}`;if(bz.lastElementChild.children.length!==bazaar.length)bz.lastElementChild.innerHTML=bazaar.map(()=>'<i class="dm-back"></i>').join('');
 $('dmScore').textContent=scoreText();$('dmYou').textContent='ТЫ';
 [1,2,3].forEach(i=>{const el=$('dmSeat'+i);el.hidden=i>=playerCount;if(el.hidden)return;el.classList.toggle('turn',!done&&turn===i);el.innerHTML=`<img class="dm-avatar" data-game-src="${dmPortraits[seatNames[i]]}" decoding="async" alt=""><span class="dm-name npc-name">${seatNames[i]}</span><span class="dm-backs">${hands[i].map(t=>done?tile(t,true):`<i class="dm-back" data-id="${t.id}"></i>`).join('')}</span>${dmFx[i]&&dmFx[i].words&&dmFx[i].until>Date.now()?`<span class="dm-speech npc-win-speech">${dmFx[i].words}</span>`:""}`;animateBones(el,'seat'+i+(done?'open':'closed'),done?'face':'back');el.classList.toggle("dm-flash-play",!!dmFx[i]&&dmFx[i].kind==="play");el.classList.toggle("dm-flash-pass",!!dmFx[i]&&dmFx[i].kind==="pass");el.classList.toggle("dm-flash-win",!!dmFx[i]&&dmFx[i].kind==="win")});
 hydrateGameImages(panel);
 board();
 const hand=$('dmHand');hand.style.setProperty('--dm-hand-count',Math.max(1,hands[0].length));hand.closest('.dm-player').classList.toggle('dm-player-win',!!dmFx[0]&&dmFx[0].kind==='win');hand.innerHTML=hands[0].map(t=>tile(t,true)).join('');animateBones(hand,'hand','face');hand.querySelectorAll('.dm-tile').forEach(el=>{const t=hands[0].find(v=>String(v.id)===el.dataset.id);if(!done&&turn===0&&sides(t).length&&(opening===null||chain.length||t.id===opening))el.classList.add('selectable');el.addEventListener('pointerenter',()=>{if(el.classList.contains('selectable')&&!selected){hovered=t;board()}});el.addEventListener('click',()=>pick(t))});
 $('dmPass').disabled=done||turn!==0||playable(0).length>0||bazaar.length>0||busy;
 $('dmResetTools').hidden=!done;$('dmNext').hidden=!done;$('dmPass').hidden=done;$('dmNext').textContent=round===0||matchOver?'НАЧАТЬ ПАРТИЮ':'НОВЫЙ КОН';$('dmAdd').hidden=$('dmRem').hidden=!done;$('dmAdd').disabled=playerCount>=4;$('dmRem').disabled=playerCount<=2;
}
function status(t){$('dmStatus').textContent=t}
function deal(){closeDmReset();$('dmChoice').classList.remove('show');dmAnimSeen.clear();dmAnimTimes.clear();clearTimeout(timer);$('dmFelt').classList.remove('flash-win','flash-lose');Object.keys(dmFx).forEach(k=>delete dmFx[k]);round++;done=false;busy=false;selected=null;passes=0;chain=[];layout=[];hovered=null;opening=null;
 const d=deck();hands=Array.from({length:playerCount},(_,i)=>d.slice(i*7,i*7+7));bazaar=d.slice(playerCount*7);
 if(round===1){const order=[1,2,3,4,5,6,0];let found=null;for(const n of order){for(let i=0;i<playerCount;i++){const t=hands[i].find(v=>v.a===n&&v.b===n);if(t){found={i,t};break}}if(found)break}if(!found){for(let i=0;i<playerCount;i++)for(const t of hands[i])if(!found||t.a+t.b<found.t.a+found.t.b||(t.a+t.b===found.t.a+found.t.b&&t.a<found.t.a))found={i,t}}if(found){starter=found.i;opening=found.t.id}}else starter=lastWinner;
 turn=starter;status(`КОН ${round} · ${seatNames[turn]} ХОДИТ ПЕРВЫМ`);render();advance();}
function place(i,t,side,pos){if(done||busy||turn!==i||!t||!playable(i).some(v=>v.id===t.id)||!sides(t).includes(side))return false;
 const choices=candidates(t).filter(p=>p.side===side);pos=choices[0];if(!pos)return false;window.hmpgGameSound("tile","dmPanel");pos={...pos,id:t.id};if(side==='left'&&chain.length)layout.unshift(pos);else layout.push(pos);
 if(!chain.length){chain.push({...t})}else if(side==='left'){const v=chain[0].a;chain.unshift({id:t.id,a:t.a===v?t.b:t.a,b:v})}else{const v=chain[chain.length-1].b;chain.push({id:t.id,a:v,b:t.a===v?t.b:t.a})}
 hands[i]=hands[i].filter(v=>v.id!==t.id);if(!hands[i].length)dmEffect(i,'win',i?dmLine(i,'win'):'');else if(i>0)dmEffect(i,'play',t.a===t.b&&Math.random()<.5?dmLine(i,'double'):dmRemark(i));passes=0;selected=null;hovered=null;$('dmChoice').classList.remove('show');
 if(!hands[i].length){finish(i,false);return true}
 turn=(turn+1)%playerCount;status(`${seatNames[i]}: ${t.a}–${t.b} · ХОДИТ ${seatNames[turn]}`);render();advance();return true;
}
function pick(t){if(done||turn!==0||busy||(!chain.length&&opening!==null&&t.id!==opening)||!candidates(t).length)return;selected=selected?.id===t.id?null:t;hovered=t;$('dmHand').querySelectorAll('.dm-tile').forEach(e=>e.classList.toggle('chosen',!!selected&&+e.dataset.id===selected.id));board();}
function finish(winner,fish){done=true;clearTimeout(timer);const remain=hands.map((_,i)=>sum(i));
 const min=fish?Math.min(...remain):0;
 const winners=fish?remain.flatMap((n,i)=>n===min?[i]:[]):[winner];
 const tied=winners.length>1;
 if(fish)winner=winners.slice().sort((a,b)=>((a-starter-1+playerCount)%playerCount)-((b-starter-1+playerCount)%playerCount))[0];
 lastWinner=winner;
 for(let i=0;i<playerCount;i++)if(!winners.includes(i))points[i]+=remain[i];
 const losers=points.map((p,i)=>p>=101?i:-1).filter(i=>i>=0);matchOver=losers.length>0;
 status(tied?`РЫБА! НИЧЬЯ: ${winners.map(i=>seatNames[i]).join(', ')}`:fish?`РЫБА! МЕНЬШЕ ВСЕГО ОЧКОВ У ${seatNames[winner]}`:`ДОМИНО! КОН ВЫИГРАЛ ${seatNames[winner]}`);
 $('dmNext').textContent=matchOver?'НОВАЯ ПАРТИЯ':'НОВЫЙ КОН';render();
 if(fish&&!tied&&winner>0)dmEffect(winner,'win',dmLine(winner,'fish'));
 const others=seatNames.slice(1,playerCount).map((_,j)=>j+1).filter(i=>!winners.includes(i));if(others.length&&Math.random()<.55){const i=dmRandom(others);dmEffect(i,'result',dmLine(i,fish?'fish':'lose'));}
 const humanWinner=winners.includes(0);window.hmpgGameSound(tied&&humanWinner?'push':humanWinner?'win':'lose','dmPanel');const felt=$('dmFelt');felt.classList.remove('flash-win','flash-lose');if(!(tied&&humanWinner)){void felt.offsetWidth;felt.classList.add(humanWinner?'flash-win':'flash-lose');}
 if(matchOver)status(`ПАРТИЯ ОКОНЧЕНА · ПРОИГРАЛ: ${losers.map(i=>seatNames[i]).join(', ')}`);
}
function advance(){if(done)return;clearTimeout(timer);if(turn===0){if(!playable(0).length){if(bazaar.length){drawBone(0);return}status('НЕТ ПОДХОДЯЩИХ КОСТЕЙ · ПАС');render();}else{status(chain.length?'ТВОЙ ХОД · ВЫБЕРИ КОСТЬ':'ТВОЙ ПЕРВЫЙ ХОД · ВЫБЕРИ КОСТЬ');render()}return}
 render();timer=setTimeout(()=>{if(done||turn===0)return;const i=turn;let legal=playable(i);if(!chain.length&&opening!==null)legal=legal.filter(t=>t.id===opening);
 if(!legal.length){if(bazaar.length)drawBone(i);else pass(i);return}
 // Basic opponent strategy: favor high pip count and keeping common values in hand.
 legal.sort((a,b)=>(b.a+b.b)-(a.a+a.b));const t=legal[0],opts=sides(t);let positions=candidates(t);const pos=positions[Math.floor(Math.random()*positions.length)];if(pos)place(i,t,pos.side,pos);
 },500+Math.floor(Math.random()*1701))}
function drawBone(i){if(done||turn!==i||!bazaar.length)return;busy=true;status(`${seatNames[i]} · БЕРЁТ КОСТЬ ИЗ БАЗАРА`);render();timer=setTimeout(()=>{if(done||turn!==i)return;hands[i].push(bazaar.pop());window.hmpgGameSound("tile","dmPanel");busy=false;render();if(i>0)dmEffect(i,'play',dmLine(i,'draw'));const bz=$('dmBazaar');bz.classList.remove('drawing');void bz.offsetWidth;bz.classList.add('drawing');timer=setTimeout(advance,650);},650+Math.random()*450)}
function pass(i){if(done||turn!==i||playable(i).length||bazaar.length||busy)return;passes++;if(i>0)dmEffect(i,'pass',dmLine(i,'pass'));if(passes>=playerCount){finish(0,true);return}turn=(i+1)%playerCount;status(`${seatNames[i]} · ПАС`);render();advance()}
function open(){window.hmpgPanels.open('dm');if(round===0)status("НАЖМИ НАЧАТЬ ПАРТИЮ");render()}
function close(){window.hmpgPanels.close('dm')}
root.querySelector('.dm-tab').addEventListener('click',e=>{e.stopPropagation();if(panel.classList.contains('show'))close();else open()});
panel.addEventListener('click',e=>e.stopPropagation());
function changePlayers(delta){if(!done)return;closeDmReset();const n=playerCount+delta;if(n<2||n>4)return;if(delta>0)seatNames.push(dmRandom(dmPool.filter(name=>!seatNames.includes(name))));else seatNames.pop();playerCount=n;clearTimeout(timer);hands=Array.from({length:n},()=>[]);points=Array(n).fill(0);bazaar=[];chain=[];layout=[];selected=null;hovered=null;round=0;lastWinner=0;turn=0;matchOver=false;Object.keys(dmFx).forEach(k=>delete dmFx[k]);$('dmNext').textContent='НАЧАТЬ ПАРТИЮ';status('ИГРОКОВ: '+n);render()}function closeDmReset(){$('dmReset').hidden=false;$('dmResetConfirm').hidden=true}
$('dmReset').onclick=()=>{if(!done)return;$('dmReset').hidden=true;$('dmResetConfirm').hidden=false};
$('dmResetNo').onclick=closeDmReset;
$('dmResetYes').onclick=()=>{if(!done)return;closeDmReset();points=Array(playerCount).fill(0);round=0;lastWinner=0;matchOver=false;deal()};
$('dmAdd').onclick=()=>changePlayers(1);$('dmRem').onclick=()=>changePlayers(-1);$('dmPass').addEventListener('click',()=>pass(0));$('dmNext').addEventListener('click',()=>{if(!done)return;if(matchOver){points=Array(playerCount).fill(0);round=0;matchOver=false}deal()});
panel.querySelectorAll('[data-dmside]').forEach(b=>b.addEventListener('click',()=>{const side=b.dataset.dmside;if(side==='cancel'){$('dmChoice').classList.remove('show');selected=null}else if(selected)place(0,selected,side)}));
// Outside click and Escape are handled by hmpgPanels.
// Keep current game running while the panel is closed; resume bots when reopened.
root.addEventListener('click',e=>e.stopPropagation());
render();
})();
