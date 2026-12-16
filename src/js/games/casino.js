
    (function casino() {
      const SUITS = { s: "♠", h: "♥", d: "♦", c: "♣" };
      const RED = { h: 1, d: 1 };
      const RANKS = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
      const CHIPS = [10, 25, 50, 100];
      let bank = 1000;
      let pkBank = 1000;
      try {
        const rawPokerBank = readProtected("wd_poker_bank");
        const storedPokerBank = JSON.parse(rawPokerBank === null ? "1000" : rawPokerBank);
        if (Number.isFinite(storedPokerBank) && storedPokerBank >= 0) pkBank = storedPokerBank;
        else if (rawPokerBank !== null) preserveCorruptValue("wd_poker_bank", rawPokerBank, "Некорректный покерный баланс");
      } catch (_) {
        const rawPokerBank = (() => { try { return localStorage.getItem("wd_poker_bank"); } catch (_) { return null; } })();
        if (rawPokerBank !== null) preserveCorruptValue("wd_poker_bank", rawPokerBank, "Некорректный JSON покерного баланса");
        pkBank = 1000;
      }
      function savePokerBank() {
        try { return writeProtected("wd_poker_bank",String(pkBank)); }
        catch (error) { console.warn("Не удалось сохранить покерный стек:", error); return false; }
      }
      // Epoch invalidates every in-flight Blackjack sequence when the casino is reset.
      let bjEpoch = 0;
      const BJ_CANCELLED = Symbol("blackjack-action-cancelled");
      function bjDelay(ms, epoch = bjEpoch) {
        return new Promise((resolve) => setTimeout(resolve, ms)).then(() => {
          if (epoch !== bjEpoch) throw BJ_CANCELLED;
        });
      }
      try {
        const rawBank = readProtected("wd_casino");
        const storedBank = JSON.parse(rawBank === null ? "1000" : rawBank);
        if (Number.isFinite(storedBank) && storedBank >= 0) bank = storedBank;
        else if (rawBank !== null) preserveCorruptValue("wd_casino", rawBank, "Некорректный игровой баланс");
      } catch (_) {
        const rawBank = (() => { try { return localStorage.getItem("wd_casino"); } catch (_) { return null; } })();
        preserveCorruptValue("wd_casino", rawBank, "Некорректный JSON игрового баланса");
      }
      function saveBank() {
        try {
          return writeProtected("wd_casino",String(bank));
        } catch (error) {
          console.warn("Не удалось сохранить игровой баланс. Изменения пока остаются только в текущей сессии:", error);
          return false;
        }
      }
      function fresh() {
        const d = [];
        for (const s of ["s","h","d","c"]) for (const r of RANKS) d.push({ r, s });
        for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
        return d;
      }
      // Preserve existing card nodes when their displayed identity did not change.
      const cardRowKeys = new WeakMap();
      function syncCardRow(row, entries) {
        for (let i=0;i<entries.length;i++) {
          const entry=entries[i], current=row.children[i];
          if(current&&!entry.fresh&&cardRowKeys.get(current)===entry.key)continue;
          const template=document.createElement("template");
          template.innerHTML=entry.html;
          const node=template.content.firstElementChild;
          cardRowKeys.set(node,entry.key);
          if(current)current.replaceWith(node);else row.append(node);
        }
        while(row.children.length>entries.length)row.lastElementChild.remove();
      }
      function cardHTML(c, hidden) {
        if (hidden || !c) return `<div class="card back"></div>`;
        return `<div class="card${RED[c.s] ? " red" : ""}"><span class="rk">${c.r}</span><span class="st">${SUITS[c.s]}</span></div>`;
      }
      function cardVal(c) {
        if (c.r === "A") return 11;
        if ("JQK".includes(c.r)) return 10;
        return +c.r;
      }
      function bjSoft(cards) {
        let v = 0, a = 0;
        for (const c of cards) {
          if (c.r === "A") { v += 11; a++; }
          else if ("JQK".includes(c.r)) v += 10;
          else v += +c.r;
        }
        while (v > 21 && a) { v -= 10; a--; }
        if (bjPhase !== "done" && bjPhase !== "idle" && a && v <= 21) return (v - 10) + "/" + v;
        return String(v);
      }
      function bjVal(cards) {
        let v = 0, a = 0;
        for (const c of cards) {
          if (c.r === "A") { v += 11; a++; }
          else if ("JQK".includes(c.r)) v += 10;
          else v += +c.r;
        }
        while (v > 21 && a) { v -= 10; a--; }
        return v;
      }
      function pkRank(c) { const i = RANKS.indexOf(c.r); return i === 0 ? 14 : i + 1; }
      const HAND_NAMES = ["старшая","пара","две пары","тройка","стрит","флеш","фулл-хаус","каре","стрит-флеш","роял"];
      function straightHigh(mask) {
        if(mask&(1<<14))mask|=1<<1;
        for(let high=14;high>=5;high--)if((mask&(31<<(high-4)))===(31<<(high-4)))return high;
        return 0;
      }
      function bestHand(cards) {
        if(cards.length<5)return null;
        const counts=new Uint8Array(15), suitCounts=new Uint8Array(4), suitMasks=new Uint16Array(4);
        let mask=0;
        for(const c of cards){
          const r=pkRank(c),s="shdc".indexOf(c.s);
          counts[r]++;mask|=1<<r;suitCounts[s]++;suitMasks[s]|=1<<r;
        }
        const result=(cat,tie)=>({cat,tie,name:HAND_NAMES[cat]});
        const ranks=(bits,limit,skip=0)=>{const out=[];for(let r=14;r>=2&&out.length<limit;r--)if((bits&(1<<r))&&!(skip&(1<<r)))out.push(r);return out;};
        let flushMask=0, sf=0;
        for(let s=0;s<4;s++)if(suitCounts[s]>=5){flushMask=suitMasks[s];sf=Math.max(sf,straightHigh(flushMask));}
        if(sf)return result(sf===14?9:8,[sf]);
        let four=0,three=0;const pairs=[];
        for(let r=14;r>=2;r--){if(counts[r]===4)four=r;if(counts[r]>=3&&!three)three=r;if(counts[r]>=2)pairs.push(r);}
        if(four)return result(7,[four,...ranks(mask,1,1<<four)]);
        if(three){const pair=pairs.find(r=>r!==three);if(pair)return result(6,[three,pair]);}
        if(flushMask)return result(5,ranks(flushMask,5));
        const straight=straightHigh(mask);if(straight)return result(4,[straight]);
        if(three)return result(3,[three,...ranks(mask,2,1<<three)]);
        if(pairs.length>=2)return result(2,[pairs[0],pairs[1],...ranks(mask,1,(1<<pairs[0])|(1<<pairs[1]))]);
        if(pairs.length)return result(1,[pairs[0],...ranks(mask,3,1<<pairs[0])]);
        return result(0,ranks(mask,5));
      }
      // Cache only the actual public-board evaluation, not random simulation results.
      const madeHandCache=new WeakMap();
      function currentHand(p) {
        const key=p.cards.concat(pkBoard).map(c=>c.r+c.s).join(",");
        const cached=madeHandCache.get(p);
        if(cached&&cached.key===key)return cached.hand;
        const hand=bestHand(p.cards.concat(pkBoard));
        madeHandCache.set(p,{key,hand});return hand;
      }
      function cmpHand(a, b) {
        if (a.cat !== b.cat) return a.cat - b.cat;
        for (let i = 0; i < Math.max(a.tie.length, b.tie.length); i++) {
          const d = (a.tie[i] || 0) - (b.tie[i] || 0);
          if (d) return d;
        }
        return 0;
      }

      const bjBox = document.getElementById("bj");
      const pkBox = document.getElementById("pk");
      let bjDeck = [], bjP = [], bjD = [], bjBet = 25, bjPhase = "idle", bjHands = [], bjHandBets = [], bjHandDoubled = [], bjHandIdx = 0, bjColorReady = false, bjDealing = false, bjActionBusy = false;
      const SB = 10, BB = 20, RAISE = 40;
      let pkPlayers = [], pkBoard = [], pkDeck = [], pkPot = 0, pkStreet = "idle", pkTurn = 0, pkBots = 5, pkToCall = 0, pkActed = 0, pkRaises = 0, pkLastRaiseSize = BB, pkSbIdx = 0, pkBbIdx = 1, pkDealerIdx = 0, pkSeatSeq = 0, pkDealerSeat = -1, pkPending = new Set(), pkTournamentOver = false, pkTournamentStarted = false;
      const pkSeen = new Set();

      function logAct() { /* action logs removed */ }
      function chipSVG(n, color) {
        return `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="${color}" stroke="#fff" stroke-width="2"/><circle cx="22" cy="22" r="14" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 2"/><text x="22" y="26" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">${n}</text></svg>`;
      }
      const CHIP_COLORS = { 10: "#c0392b", 25: "#2980b9", 50: "#27ae60", 100: "#1a1a1a" };
      function paintBank() {
        document.getElementById("bjBank").textContent = bank;
        const you = pkPlayers.find((p) => p.you);
        document.getElementById("pkStack").textContent = you ? you.stack : pkBank;
      }
      function sentenceCase(text) {
        const value = String(text || "").trim().toLocaleLowerCase("ru-RU");
        return value ? value.charAt(0).toLocaleUpperCase("ru-RU") + value.slice(1) : "";
      }
      const RANK_WORDS = {
        2:"двойка", 3:"тройка", 4:"четвёрка", 5:"пятёрка", 6:"шестёрка",
        7:"семёрка", 8:"восьмёрка", 9:"девятка", 10:"десятка",
        11:"валет", 12:"дама", 13:"король", 14:"туз"
      };
      const RANK_GROUPS = {
        2:"двоек", 3:"троек", 4:"четвёрок", 5:"пятёрок", 6:"шестёрок",
        7:"семёрок", 8:"восьмёрок", 9:"девяток", 10:"десяток",
        11:"валетов", 12:"дам", 13:"королей", 14:"тузов"
      };
      function rankWord(rank) { return RANK_WORDS[rank] || ""; }
      function groupWord(rank) { return RANK_GROUPS[rank] || ""; }
      function describePokerHand(hand) {
        if (!hand) return "";
        const t = hand.tie || [];
        switch (hand.cat) {
          case 0: return `Старшая карта ${rankWord(t[0])}`;
          case 1: return `Пара ${groupWord(t[0])}`;
          case 2: return `Две пары ${groupWord(t[0])} и ${groupWord(t[1])}`;
          case 3: return `Тройка ${groupWord(t[0])}`;
          case 4: return `Стрит до ${rankWord(t[0])}`;
          case 5: return `Флеш до ${rankWord(t[0])}`;
          case 6: return `Фулл-хаус: ${groupWord(t[0])} и ${groupWord(t[1])}`;
          case 7: return `Каре ${groupWord(t[0])}`;
          case 8: return `Стрит-флеш до ${rankWord(t[0])}`;
          case 9: return "Роял-флеш";
          default: return sentenceCase(hand.name || "");
        }
      }
      function preflopCombo(cards) {
        if (!cards || cards.length !== 2) return "";
        const a = pkRank(cards[0]), b = pkRank(cards[1]);
        if (a === b) return `Пара ${groupWord(a)}`;
        const hi = Math.max(a,b), lo = Math.min(a,b);
        return `${rankWord(hi)} и ${rankWord(lo)}`;
      }
      function pkMsg(t, cls) {
        const el = document.getElementById("pkMsg");
        el.textContent = t || "";
        el.className = "casino-msg" + (cls ? " " + cls : "");
      }
      function living() { return pkPlayers.filter((p) => !p.fold && p.stack + p.bet > 0); }
      const pokerSeatNodes=new WeakMap();
      function syncPokerSeat(root,p,i,state){
        let node=root.children[i];
        if(!node||pokerSeatNodes.get(node)?.player!==p){
          const template=document.createElement("template");
          template.innerHTML='<div class="pk-seat">'+(p.you?'<span class="avatar-spacer" aria-hidden="true"></span>':'<div class="npc-name"></div><img class="avatar" decoding="async" alt="">')+'<div class="who"></div><div class="mini"></div>'+(p.you?'<div class="pk-combo"></div><div class="meta"></div>':'<div class="meta npc-meta"></div>')+'</div>';
          node=template.content.firstElementChild;
          pokerSeatNodes.set(node,{player:p,glow:0,who:node.querySelector(".who"),mini:node.querySelector(".mini"),name:node.querySelector(".npc-name"),avatar:node.querySelector("img"),combo:node.querySelector(".pk-combo"),meta:node.querySelector(".meta"),speech:null});
          if(root.children[i])root.children[i].replaceWith(node);else root.append(node);
        }
        const view=pokerSeatNodes.get(node);
        if(view.glow!==state.glow&&state.glow&&node.classList.contains("pulse")){
          node.classList.remove("pulse","pulse-check","pulse-raise","pulse-fold","pulse-call","pulse-deal");
          void node.offsetWidth;
        }
        view.glow=state.glow;
        if(node.className!==state.cls)node.className=state.cls;
        const left=state.pos.x+"%",top=state.pos.y+"%";
        if(node.style.left!==left)node.style.left=left;
        if(node.style.top!==top)node.style.top=top;
        if(view.name)setTextIfChanged(view.name,p.name);
        if(view.avatar){if(view.avatar.getAttribute("data-game-src")!==state.avatar)view.avatar.setAttribute("data-game-src",state.avatar);if(view.avatar.alt!==p.name)view.avatar.alt=p.name;}
        if(state.line){
          if(!view.speech){view.speech=document.createElement("div");view.speech.className="speech npc-win-speech";node.prepend(view.speech);}
          setTextIfChanged(view.speech,state.line);
        }else if(view.speech){view.speech.remove();view.speech=null;}
        if(view.who.className!==state.who) view.who.className=state.who;
        if(view.combo)setTextIfChanged(view.combo,state.combo);
        setTextIfChanged(view.meta,state.meta);
        syncCardRow(view.mini,state.cards);
      }
      function pkPaint() {
        const board = document.getElementById("pkBoard");
        // Five fixed board slots prevent the community cards from recentering
        // every time the flop, turn, or river is dealt.
        syncCardRow(board, Array.from({ length: 5 }, (_, i) => {
          const c = pkBoard[i] || null;
          const key = c ? "b" + i + c.r + c.s : "b-empty-" + i;
          const fresh = !!c && !pkSeen.has(key);
          if (c) pkSeen.add(key);
          return {key,fresh,html:cardHTML(c, !c).replace('class="card', `class="card${fresh ? " in d" + (i + 1) : ""}`)};
        }));
        const n = pkPlayers.length;
        const spots = seatSpots(n);
        const seatRoot=document.getElementById("pkSeats");
        pkPlayers.forEach((p,i)=>{
          const show = p.you || pkStreet === "show";
          const cards = p.cards.map((c, k) => {
            const key = (p.you ? "y" : "p" + i) + k + (show ? c.r + c.s : "x");
            const fresh = !pkSeen.has(key);
            pkSeen.add(key);
            return {key,fresh,html:cardHTML(show ? c : null,!show).replace('class="card',`class="card${fresh ? " in d" + (k+1) : ""}`)};
          });
          const tag = p.you ? "" : p.name; const blind = (!p.act && !p.fold && pkStreet === "pre") ? (i === pkSbIdx ? "SB" : i === pkBbIdx ? "BB" : "") : "";
          const winCls = pkStreet === "show" && p.hand
            ? (pkPlayers.filter(x => x.hand).every(x => cmpHand(p.hand, x.hand) >= 0) ? " win" : " lose")
            : "";
          const avaImgs = { wolf: window.__hmpgSharedPortraits[0], cobra: window.__hmpgSharedPortraits[1], shark: window.__hmpgSharedPortraits[2], hawk: window.__hmpgSharedPortraits[3], nitro: window.__hmpgSharedPortraits[4] };
          const nameMap = { "Волк": "wolf", "Кобра": "cobra", "Акула": "shark", "Орёл": "hawk", "Пантера": "nitro" };
          const avaName = nameMap[p.name] || "wolf";
          const st=p.fold?"фолд":(p.act||"");
          const combo = p.you && p.cards.length
            ? (pkBoard.length >= 3 ? describePokerHand(currentHand(p)) : preflopCombo(p.cards))
            : "";
          const pos = spots[i];
          const isActiveNpc = !p.you && !p.fold && pkStreet !== "show" && pkStreet !== "idle" && i === pkTurn;
          const now = Date.now();
          const actionGlowLive = !p.you && !!p._actionGlowUntil && now < p._actionGlowUntil;
          // Expire action feedback once. Never fall back to _glowPending:
          // that flag used to keep stale colors alive and replay them on repaint.
          if (!actionGlowLive && p._actionGlowUntil && now >= p._actionGlowUntil) {
            p._actionGlowUntil = 0;
            p._glowPending = false;
            p.lastActionGlow = "";
          }
          const glowKind = actionGlowLive ? p.lastActionGlow : "";
          const glowClass = !p.you && glowKind
            ? ` pulse pulse-${glowKind}`
            : "";
          syncPokerSeat(seatRoot,p,i,{cards,pos,avatar:avaImgs[avaName],line:p.line||"",who:"who"+winCls,combo,glow:actionGlowLive?p._actionGlowUntil:0,cls:"pk-seat"+(p.you?" you":"")+(p.fold?" fold":"")+glowClass+(isActiveNpc?" turn-thinking":""),meta:p.you?String(p.stack)+(p.bet?" · "+p.bet:""):p.stack+" · "+(st||blind||"—")});
        });
        while(seatRoot.children.length>n)seatRoot.lastElementChild.remove();
        hydrateGameImages(document.getElementById("pkPanel"));
        pkPlayers.forEach(p => { p._glowPending = false; });
        document.getElementById("pkPot").textContent = pkPot;
        document.getElementById("pkBots").textContent = n;
        document.getElementById("pkStreetName").textContent = { idle: "", pre: "", flop: "ФЛОП", turn: "ТЁРН", river: "РИВЕР", show: "" }[pkStreet] || "";
        const youTurn = pkStreet !== "idle" && pkStreet !== "show" && pkPlayers[pkTurn] && pkPlayers[pkTurn].you;
        document.getElementById("pkFelt").classList.toggle("human-turn", !!youTurn);
        document.getElementById("pkFold").disabled = !youTurn;
        document.getElementById("pkCall").disabled = !youTurn;
        const need = Math.max(0, pkToCall - (pkPlayers[pkTurn] ? pkPlayers[pkTurn].bet : 0));
        document.getElementById("pkRaise").disabled = !youTurn || !pkPlayers[pkTurn] || pkPlayers[pkTurn].stack < need + pkLastRaiseSize || !pkPlayers.some((p,i)=>i!==pkTurn&&!p.fold&&p.stack>0);
        document.getElementById("pkCall").textContent = need ? `колл ${need}` : "чек";
        const betweenHands = pkStreet === "idle" || pkStreet === "show";
        document.getElementById("pkDealRow").classList.toggle("show", betweenHands);
        document.getElementById("pkActionBar")?.classList.toggle("between-rounds", betweenHands);
        paintBank();
        checkBroke();
      }
      function seatSpots(n) {
        const you = { x: 50, y: 68 };
        // Stable named seats: adding/removing an NPC never recenters the others.
        const fixedBotX = [16, 33, 50, 67, 84];
        const row = [];
        for (let i = 0; i < n - 1; i++) row.push({ x: fixedBotX[i] ?? 84, y: 26 });
        return [you, ...row];
      }
      const BOTS = ["Волк", "Кобра", "Акула", "Орёл", "Пантера"];
      function makePokerSeat(name, you, stack, seat) {
        return { name, you, stack, seat, cards: [], bet: 0, committed: 0, fold: false, act: "", eliminated: false };
      }
      function resetTable() {
        if (pkPlayers.length) return;
        pkSeatSeq = 0;
        pkDealerSeat = -1;
        pkTournamentOver = false;
        pkPlayers = [makePokerSeat("ты", true, pkBank, pkSeatSeq++)];
        const randomBots = shuffleInPlace([...BOTS]);
        for (let i = 0; i < pkBots; i++) {
          pkPlayers.push(makePokerSeat(randomBots[i], false, 1000, pkSeatSeq++));
        }
        pkPending = new Set();
      }
      function nextSeatIndex(fromIndex, predicate) {
        const n = pkPlayers.length;
        for (let step = 1; step <= n; step++) {
          const idx = (fromIndex + step + n) % n;
          if (predicate(pkPlayers[idx], idx)) return idx;
        }
        return -1;
      }
      function activeInHand(p) { return !!p && !p.fold; }
      function syncPending() {
        pkPending = new Set(pkPlayers
          .filter(p => !p.fold && p.stack > 0)
          .map(p => p.seat));
      }
      function tournamentStatus() {
        // Elimination is finalized after payouts. Keep busted seats visible for
        // the showdown display, then prune them immediately before the next deal.
        const survivors = pkPlayers.filter(p => p.stack > 0);
        const user = survivors.find(p => p.you);
        pkPlayers.forEach(p => { p.eliminated = p.stack <= 0; });
        pkBank = user ? user.stack : 0;
        savePokerBank();
        if (survivors.length <= 1 || !user) {
          pkTournamentOver = true;
          pkStreet = "show";
          const champ = survivors[0];
          const message = !user
            ? "Ты выбыл из турнира"
            : (champ ? "Ты выиграл турнир!" : "Турнир завершён");
          pkMsg(message);
          logAct("pkLog", message);
          document.getElementById("pkNew").disabled = true;
          document.getElementById("pkLost").classList.toggle("show", !user);
          return;
        }
        pkTournamentOver = false;
        document.getElementById("pkNew").disabled = false;
        document.getElementById("pkLost").classList.toggle("show", false);
      }
      function pkNew() {
        if (pkTournamentOver || (pkStreet !== "idle" && pkStreet !== "show")) return;
        if (pkBank <= 0) { checkBroke(); return; }

        // Carry every surviving stack forward. Eliminated seats are never recreated.
        pkPlayers = pkPlayers.filter(p => p.stack > 0);
        const user = pkPlayers.find(p => p.you);
        if (!user) { tournamentStatus(); return; }
        if (pkPlayers.length < 2) { tournamentStatus(); return; }

        pkEpoch++;
        clearTimeout(pkBotTimer); pkBotTimer = null;
        window.hmpgGameSound("card","pkPanel");
        pkTournamentStarted = true;
        pkSeen.clear();
        pkDeck = fresh();
        pkBoard = [];
        pkPot = 0;
        pkStreet = "pre";
        pkToCall = BB;
        pkActed = 0;
        pkRaises = 0;
        pkLastRaiseSize = BB;
        pkPlayers.forEach((p) => {
          p.cards = [pkDeck.pop(), pkDeck.pop()];
          p.bet = 0;
          p.committed = 0;
          p.fold = false;
          p.act = "";
          p.hand = null;
          p.line = "";
          if (p._speechTimer) clearTimeout(p._speechTimer);
          p._speechTimer = null;
          p.flash = false;
          p.lastActionGlow = "";
          p._glowPending = false;
          p._actionGlowUntil = 0;
        });
        // Move the button clockwise to the next surviving seat, even if the
        // previous dealer was eliminated after the last hand.
        let dealer = pkPlayers.findIndex(p => p.seat > pkDealerSeat);
        if (dealer < 0) dealer = pkPlayers.reduce((best, p, i, arr) =>
          p.seat < arr[best].seat ? i : best, 0);
        pkDealerIdx = dealer;
        pkDealerSeat = pkPlayers[dealer].seat;
        if (pkPlayers[pkDealerIdx] && !pkPlayers[pkDealerIdx].you) {
          pkPlayers[pkDealerIdx].lastActionGlow = "deal";
          pkPlayers[pkDealerIdx]._glowPending = false;
          pkPlayers[pkDealerIdx]._actionGlowUntil = Date.now() + 850;
        }

        const n = pkPlayers.length;
        if (n === 2) {
          // Heads-up: button is the small blind and acts first preflop.
          pkSbIdx = pkDealerIdx;
          pkBbIdx = nextSeatIndex(pkDealerIdx, () => true);
        } else {
          pkSbIdx = nextSeatIndex(pkDealerIdx, () => true);
          pkBbIdx = nextSeatIndex(pkSbIdx, () => true);
        }
        const sb = pkPlayers[pkSbIdx], bb = pkPlayers[pkBbIdx];
        sb.bet = Math.min(SB, sb.stack); sb.stack -= sb.bet; sb.committed += sb.bet;
        bb.bet = Math.min(BB, bb.stack); bb.stack -= bb.bet; bb.committed += bb.bet;
        pkPot = sb.bet + bb.bet;
        pkToCall = Math.max(sb.bet, bb.bet);
        logAct("pkLog", `${sb.name}: SB`);
        logAct("pkLog", `${bb.name}: BB`);

        // Update the persistent bankroll from the user's own seat only.
        pkBank = user.stack;
        savePokerBank();

        syncPending();
        if (n === 2) {
          pkTurn = pkPending.has(pkPlayers[pkDealerIdx].seat)
            ? pkDealerIdx
            : nextSeatIndex(pkDealerIdx, p => pkPending.has(p.seat));
        } else {
          pkTurn = nextSeatIndex(pkBbIdx, p => pkPending.has(p.seat));
        }
        pkMsg("твоя рука");
        const actionable = pkPlayers.filter(p => !p.fold && p.stack > 0);
        if (pkTurn < 0 || (actionable.length === 1 && actionable[0].bet >= pkToCall)) return runoutToShowdown();
        pkPaint();
        if (!pkPlayers[pkTurn].you) schedulePkBot();
      }
      function advance() {
        const alive = pkPlayers.filter(p => !p.fold);
        if (alive.length === 1) return endHand(alive[0]);

        // All-in players remain eligible for the pot but cannot take another action.
        for (const p of pkPlayers) if (p.fold || p.stack <= 0) pkPending.delete(p.seat);

        const actionable = alive.filter(p => p.stack > 0);
        if (!actionable.length || (actionable.length === 1 && actionable[0].bet >= pkToCall)) return runoutToShowdown();
        if (actionable.length === 1) pkPending.add(actionable[0].seat);

        const pendingIndexes = pkPlayers
          .map((p, i) => ({p, i}))
          .filter(x => pkPending.has(x.p.seat) && !x.p.fold && x.p.stack > 0);
        if (!pendingIndexes.length) {
          const allMatched = alive.every(p => p.stack === 0 || p.bet === pkToCall);
          if (allMatched) return nextStreet();
          // Defensive recovery: if an unmatched live player somehow remains,
          // give action to the first such player rather than silently dealing.
          const unmatched = pkPlayers.findIndex(p => !p.fold && p.stack > 0 && p.bet < pkToCall);
          if (unmatched >= 0) {
            pkPending.add(pkPlayers[unmatched].seat);
            pkTurn = unmatched;
          } else return nextStreet();
        } else {
          const next = nextSeatIndex(pkTurn, p => pkPending.has(p.seat) && !p.fold && p.stack > 0);
          if (next < 0) return nextStreet();
          pkTurn = next;
        }
        pkPaint();
        if (!pkPlayers[pkTurn].you && pkStreet !== "show") schedulePkBot();
      }
      async function runoutToShowdown() {
        const epoch = pkEpoch;
        pkTurn = -1;
        // Keep the last action's glow visible while the board runs out.
        // It expires by timestamp; clearing it here hid the final action.
        pkPlayers.forEach(p => { p.flash = false; });
        while (pkBoard.length < 5) {
          const add = pkBoard.length === 0 ? 3 : 1;
          pkStreet = pkBoard.length === 0 ? "flop" : pkBoard.length === 3 ? "turn" : "river";
          pkMsg(pkStreet === "flop" ? "флоп" : pkStreet === "turn" ? "тёрн" : "ривер");
          for (let i = 0; i < add; i++) {
            pkBoard.push(pkDeck.pop());
            const tableDealer = pkPlayers[pkDealerIdx];
            if (tableDealer && !tableDealer.you) {
              tableDealer.lastActionGlow = "deal";
              tableDealer._glowPending = false;
              tableDealer._actionGlowUntil = Date.now() + 850;
            }
            pkPaint();
            await new Promise((r) => setTimeout(r, 700));
            if (epoch !== pkEpoch) return;
          }
        }
        showdown();
      }
      async function nextStreet() {
        const epoch = pkEpoch;
        pkTurn = -1;
        // Do not erase action glows on a street transition. Their own
        // timestamps control expiry, independently for each NPC.
        pkPlayers.forEach((p) => { p.bet = 0; p.flash = false; });
        pkToCall = 0;
        pkActed = 0;
        pkRaises = 0;
        pkLastRaiseSize = BB;
        const actionable = pkPlayers.filter((p) => !p.fold && p.stack > 0);
        if (actionable.length <= 1) return runoutToShowdown();
        syncPending();
        // No NPC is "acting" while the board is being dealt.
        pkTurn = -1;
        const add = [];
        if (pkStreet === "pre") { add.push(pkDeck.pop(), pkDeck.pop(), pkDeck.pop()); pkStreet = "flop"; pkMsg("флоп"); }
        else if (pkStreet === "flop") { add.push(pkDeck.pop()); pkStreet = "turn"; pkMsg("тёрн"); }
        else if (pkStreet === "turn") { add.push(pkDeck.pop()); pkStreet = "river"; pkMsg("ривер"); }
        else return showdown();
        for (const c of add) {
          pkBoard.push(c);
          const tableDealer = pkPlayers[pkDealerIdx];
          if (tableDealer && !tableDealer.you) {
            tableDealer.lastActionGlow = "deal";
            tableDealer._glowPending = false;
            tableDealer._actionGlowUntil = Date.now() + 850;
          }
          pkPaint();
          logAct("pkLog", pkStreet);
          await new Promise((r) => setTimeout(r, 700));
            if (epoch !== pkEpoch) return;
        }
        if (pkPlayers.length === 2) {
          pkTurn = pkPending.has(pkPlayers[pkBbIdx].seat)
            ? pkBbIdx
            : nextSeatIndex(pkBbIdx, p => pkPending.has(p.seat));
        } else {
          pkTurn = nextSeatIndex(pkDealerIdx, p => pkPending.has(p.seat));
        }
        if (pkTurn < 0) return runoutToShowdown();
        pkPaint();
        if (!pkPlayers[pkTurn].you) schedulePkBot();
      }
      function put(p, amount) {
        if(amount>0)window.hmpgGameSound("chip","pkPanel");
        const pay = Math.min(amount, p.stack);
        p.stack -= pay;
        p.bet += pay;
        p.committed = (p.committed || 0) + pay;
        pkPot += pay;
        if (p.you) { pkBank = p.stack; savePokerBank(); }
      }
      function flash(p, text, cls) {
        // One action -> one timestamped glow. Repaints may rebuild seat markup,
        // but the glow is a steady colored edge, not a replaying animation.
        pkPlayers.forEach((x) => { x.flash = false; });
        if (p) {
          p.flash = true;
          if (!p.you && p.lastActionGlow) {
            p._glowPending = false;
            p._actionGlowUntil = Date.now() + 1250;
          } else if (!p.you) {
            p._glowPending = false;
            p._actionGlowUntil = 0;
          }
        }
        pkMsg(text, cls);
        logAct("pkLog", text);
        pkPaint();
      }
      function pkFold() {
        if (!pkPlayers[pkTurn] || !pkPlayers[pkTurn].you) return;
        const p = pkPlayers[pkTurn];
        p.fold = true;
        pkPending.delete(p.seat);
        saveRead("you", "фолд");
        flash(p, "ты: фолд", "lose");
        npcReactToUser("userFold");
        advance();
      }
      function pkCall() {
        const p = pkPlayers[pkTurn];
        if (!p || !p.you) return;
        const need = Math.max(0, pkToCall - p.bet);
        put(p, need);
        pkPending.delete(p.seat);
        saveRead("you", need ? "колл" : "чек");
        flash(p, need ? `ты: колл ${need}` : "ты: чек");
        npcReactToUser(need ? "userCall" : "userCheck");
        advance();
      }
      function pkRaise() {
        const p = pkPlayers[pkTurn];
        if (!p || !p.you) return;
        const need = Math.max(0, pkToCall - p.bet);
        // This simplified table supports full minimum raises only. A short
        // stack must call/fold rather than accidentally lowering the table bet.
        if (p.stack < need + pkLastRaiseSize || !pkPlayers.some(x => x !== p && !x.fold && x.stack > 0)) return;
        const previousToCall = pkToCall;
        const target = pkToCall + pkLastRaiseSize;
        put(p, target - p.bet);
        pkToCall = p.bet;
        pkLastRaiseSize = pkToCall - previousToCall;
        pkActed = 1;
        pkRaises++;
        pkPending = new Set(pkPlayers.filter(x => !x.fold && x.stack > 0 && x !== p).map(x => x.seat));
        p.act = "рейз";
        saveRead("you", "рейз");
        flash(p, `ты: рейз до ${p.bet}`, "win");
        npcReactToUser("userRaise");
        advance();
      }
      // Poker AI Engine v1: equity simulation + independent personalities +
      // persistent opponent reads. NPCs only see their own cards and public board.
      const NPC_PROFILES = {
        "Волк":   { style:"aggressive", vpip:0.34, raise:0.30, bluff:0.19, pressure:1.18, trap:0.08, risk:1.12 },
        "Кобра":  { style:"tricky",     vpip:0.27, raise:0.19, bluff:0.15, pressure:0.92, trap:0.24, risk:0.88 },
        "Акула":  { style:"balanced",   vpip:0.23, raise:0.23, bluff:0.10, pressure:1.00, trap:0.13, risk:0.92 },
        "Орёл": { style:"observant",  vpip:0.20, raise:0.17, bluff:0.12, pressure:0.86, trap:0.16, risk:0.82 },
        "Пантера":   { style:"wild",       vpip:0.43, raise:0.27, bluff:0.23, pressure:1.12, trap:0.05, risk:1.28 }
      };
      const NPC_MEMORY_KEY = "wd_poker_reads_v1";
      let npcMemory = {};
      try {
        const saved = JSON.parse(localStorage.getItem(NPC_MEMORY_KEY) || "{}");
        if (saved && typeof saved === "object" && !Array.isArray(saved)) npcMemory = saved;
      } catch (_) { npcMemory = {}; }
      function getRead(p) {
        const key = p.you ? "you" : (p.name || "unknown");
        const raw = npcMemory[key] || {};
        return {
          folds: Math.max(0, Number(raw.folds) || 0),
          calls: Math.max(0, Number(raw.calls) || 0),
          raises: Math.max(0, Number(raw.raises) || 0),
          hands: Math.max(0, Number(raw.hands) || 0)
        };
      }
      function saveRead(key, action) {
        const r = getRead({ you: key === "you", name: key });
        if (action === "фолд") r.folds++;
        else if (action === "колл" || action === "чек") r.calls++;
        else if (action === "рейз") r.raises++;
        r.hands++;
        npcMemory[key] = r;
        try { localStorage.setItem(NPC_MEMORY_KEY, JSON.stringify(npcMemory)); } catch (_) {}
      }
      function userTendencies() {
        const r = getRead({ you:true });
        const total = Math.max(1, r.folds + r.calls + r.raises);
        return {
          fold: r.folds / total,
          call: r.calls / total,
          raise: r.raises / total,
          sample: total
        };
      }
      function freshPokerDeck(excluded) {
        const used = new Set(excluded.map(c => c.r + c.s));
        const deck = [];
        for (const s of ["s","h","d","c"]) for (const r of RANKS) {
          const c = {r,s};
          if (!used.has(r+s)) deck.push(c);
        }
        return deck;
      }
      function shuffleInPlace(deck) {
        for (let i=deck.length-1;i>0;i--) {
          const j=Math.floor(Math.random()*(i+1));
          [deck[i],deck[j]]=[deck[j],deck[i]];
        }
        return deck;
      }
      function pokerEquity(p, iterations) {
        if (!p || p.cards.length !== 2) return 0.25;
        const opponents = pkPlayers.filter(x => x !== p && !x.fold && x.cards.length === 2);
        if (!opponents.length) return 1;
        const dead = p.cards.concat(pkBoard);
        const available=freshPokerDeck(dead);
        const fixedMine=pkBoard.length===5?currentHand(p):null;
        let equitySum=0, trials=0;
        const count = Math.max(36, Math.min(100, iterations || 64));
        for (let t=0;t<count;t++) {
          const deck=shuffleInPlace(available.slice());
          let cursor=0;
          const oppCards=opponents.map(()=>[deck[cursor++],deck[cursor++]]);
          const board=pkBoard.slice();
          while(board.length<5) board.push(deck[cursor++]);
          const mine=fixedMine||bestHand(p.cards.concat(board));
          let best=mine, winners=1;
          for(const cards of oppCards) {
            const score=bestHand(cards.concat(board));
            const cmp=cmpHand(score,best);
            if(cmp>0){best=score;winners=1;}
            else if(cmp===0) winners++;
          }
          const mineWins=cmpHand(mine,best)===0;
          if(mineWins) equitySum += 1 / winners;
          trials++;
        }
        return equitySum / Math.max(1,trials);
      }
      function preflopQuality(cards) {
        if (!cards || cards.length !== 2) return 0.2;
        const a=pkRank(cards[0]), b=pkRank(cards[1]);
        const hi=Math.max(a,b), lo=Math.min(a,b), gap=hi-lo;
        const pair=hi===lo, suited=cards[0].s===cards[1].s;
        let q=0.18 + hi/35 + lo/75;
        if(pair) q=0.48 + hi/38;
        if(suited) q+=0.055;
        if(gap===1) q+=0.045;
        else if(gap===2) q+=0.018;
        else if(gap>=5) q-=0.07;
        if(hi>=13 && lo>=11) q+=0.075;
        return Math.max(0.08,Math.min(0.94,q));
      }
      function strength(p) {
        if (!p || p.cards.length !== 2) return 0;
        if (pkBoard.length < 3) return preflopQuality(p.cards);
        const made=currentHand(p);
        const base=[0.12,0.34,0.52,0.68,0.78,0.84,0.91,0.96,0.985,0.995][made.cat] || 0.12;
        return Math.max(0.05,Math.min(0.99,base + Math.min(0.035,made.tie[0]/500)));
      }
      function npcAction(p, action, amount) {
        if (action === "fold") {
          p.fold=true; p.act="фолд"; p.lastActionGlow="fold"; pkPending.delete(p.seat);
          saveRead(p.name,"фолд");
          flash(p,`${p.name}: фолд`,"lose");
          npcTalk(p, "fold");
          advance(); return;
        }
        if (action === "raise") {
          const need=Math.max(0,pkToCall-p.bet);
          const desiredRaise=Math.max(pkLastRaiseSize,Math.round((pkPot+need)*0.55/BB)*BB);
          const raiseBy=Math.min(p.stack-need,desiredRaise);
          const previousToCall=pkToCall;
          const pay=need+raiseBy;
          put(p,pay);
          p.act="рейз"; p.lastActionGlow="raise"; pkToCall=p.bet; pkLastRaiseSize=pkToCall-previousToCall; pkActed=0; pkRaises++;
          pkPending = new Set(pkPlayers.filter(x => !x.fold && x.stack > 0 && x !== p).map(x => x.seat));
          saveRead(p.name,"рейз");
          flash(p,`${p.name}: рейз до ${p.bet}`,"win");
          npcTalk(p, "raise");
          advance(); return;
        }
        const need=Math.max(0,pkToCall-p.bet);
        if (action === "call") {
          put(p,need); p.act=need ? "колл" : "чек"; p.lastActionGlow=need ? "call" : "check"; pkPending.delete(p.seat);
          saveRead(p.name,need ? "колл" : "чек");
          flash(p,`${p.name}: ${need ? "колл "+need : "чек"}`);
          npcTalk(p, need ? "call" : "check");
        } else {
          p.act="чек"; p.lastActionGlow="check"; pkPending.delete(p.seat); saveRead(p.name,"чек");
          flash(p,`${p.name}: чек`);
          npcTalk(p, "check");
        }
        advance();
      }
      let pkBotTimer = null, pkEpoch = 0;
      function schedulePkBot() {
        if (pkBotTimer !== null) clearTimeout(pkBotTimer);
        // Random independently for every decision; not linked to NPC identity.
        const thinkingDelay = 500 + Math.floor(Math.random() * 1701); // 500–2200 ms
        pkBotTimer = setTimeout(() => {
          pkBotTimer = null;
          pkBot();
        }, thinkingDelay);
      }
      function pkBot() {
        const p=pkPlayers[pkTurn];
        if(!p || p.you || p.fold || p.stack <= 0 || pkStreet==="show" || pkStreet==="idle") return;
        const profile=NPC_PROFILES[p.name] || NPC_PROFILES["Акула"];
        const need=Math.max(0,pkToCall-p.bet);
        const potOdds=need>0 ? need/(pkPot+need) : 0;
        // Simulate complete runouts on every street, including preflop.
        // This replaces the old fixed hand-strength thresholds with actual
        // win/tie frequency against randomly sampled opponent holdings.
        const equity=pokerEquity(p, pkStreet==="pre" ? 48 : 64);
        const hand=pkBoard.length>=3 ? currentHand(p) : null;
        const made=hand ? hand.cat : 0;
        const effectiveEquity=equity;
        const canRaise=p.stack>=need+pkLastRaiseSize && pkPlayers.some(x=>x!==p&&!x.fold&&x.stack>0);
        const reads=userTendencies();
        const aggression=pkPlayers.filter(x=>!x.fold && x.act==="рейз").length;
        const isLate=(pkPlayers.indexOf(p)-pkDealerIdx+pkPlayers.length)%pkPlayers.length >= Math.floor(pkPlayers.length/2);
        const positionBonus=isLate ? 0.035 : -0.015;
        const facingPressure=need>0 ? Math.min(0.12,aggression*0.025) : 0;
        const bluffTarget=reads.sample>=6 ? Math.max(0,reads.fold-0.30)*0.25 : 0;
        const bluffChance=Math.max(0.015,Math.min(0.30,profile.bluff+bluffTarget+(isLate?0.035:0)));
        const committed=(p.committed||0)/Math.max(1,p.stack+(p.committed||0));
        const callThreshold=potOdds + 0.025 + facingPressure - positionBonus;
        const valueEdge=effectiveEquity-callThreshold;
        const strong=effectiveEquity>Math.max(0.58,callThreshold+0.20);
        const random=Math.random();

        // Character-specific choices are weighted, but equity and pot odds remain the anchor.
        if(need===0) {
          const valueRaise=effectiveEquity>(pkStreet==="pre" ? 0.60-profile.vpip*0.12 : 0.63);
          const semiBluff=!valueRaise && random<bluffChance && (isLate || profile.style==="aggressive" || profile.style==="wild");
          const trap=valueRaise && random<profile.trap && pkRaises===0;
          const raiseChance=profile.raise + Math.max(0,valueEdge)*0.42 + (isLate?0.06:0);
          if(canRaise && !trap && (valueRaise && random<raiseChance || semiBluff)) {
            npcAction(p,"raise"); return;
          }
          npcAction(p,"check"); return;
        }

        // Facing a bet: price, equity, stack pressure and player tendencies.
        const required=potOdds + facingPressure + (profile.style==="tight"?0.035:0);
        const canContinue=effectiveEquity>=required || committed>0.42;
        const bluffRaise=canRaise && random<bluffChance*0.42 && effectiveEquity>0.22 && isLate;
        const valueRaise=canRaise && strong && random<profile.raise+Math.max(0,valueEdge)*0.35;
        if(valueRaise || bluffRaise) { npcAction(p,"raise"); return; }

        if(canContinue) {
          const callNoise=profile.style==="wild" ? 0.035 : 0;
          if(random < 0.90+callNoise || effectiveEquity>0.72) npcAction(p,"call");
          else npcAction(p,"fold");
          return;
        }

        // Occasionally defend with a draw or a cheap price; avoid arbitrary hero calls.
        const defend=effectiveEquity>0.16 && potOdds<0.12 && random<profile.risk*0.24;
        if(defend) npcAction(p,"call");
        else npcAction(p,"fold");
      }
      const NPC_ACTION_LINES = {
        "Волк": {
          check: ["Пока просто наблюдаю", "Не буду спешить", "Пусть думают, что я слаб", "Сидим тихо", "Проверим, кто дрогнет"],
          call: ["Понаблюдаем", "Я остаюсь в игре", "Пока цена подходящая", "Не так просто меня выбить", "Продолжаем охоту"],
          raise: ["Поднимаю ставки", "Пора добавить давления", "Кто-нибудь готов рискнуть?", "Проверим вашу смелость", "Стая чует слабость"],
          fold: ["Сегодня не моя добыча", "Отступаю, но запомню", "Не тот момент", "Пусть забирают мелочь", "Сохраню силы"],
          react: ["Смело пошёл", "Ставка принята к сведению", "Не думай, что я испугался", "Посмотрим, хватит ли тебе духу"]
        },
        "Кобра": {
          check: ["Я никуда не тороплюсь", "Яд подействует позже", "Пока без лишних движений", "Интересно, что ты задумал", "Тишина – тоже оружие"],
          call: ["Я вижу достаточно", "Продолжай", "Не упущу этот момент", "Остаюсь рядом", "Пока не время кусать"],
          raise: ["Один резкий укус", "Проверим твою реакцию", "Не подходи слишком близко", "Сейчас станет интереснее", "Ядовитая ставка"],
          fold: ["Сегодня без укуса", "Слишком много шума", "Я пережду", "Не всякая добыча стоит яда", "Ускользаю"],
          react: ["Любопытный ход", "Ты раскрыл часть плана", "Неужели так уверен?", "Я запомнила эту ставку"]
        },
        "Акула": {
          check: ["Плывём дальше", "Пока не чувствую опасности", "Пусть вода успокоится", "Смотрю на движение", "Не каждая волна важна"],
          call: ["Остаюсь на глубине", "Цена приемлемая", "Проверим следующую карту", "Не уплывай далеко", "Продолжаю погоню"],
          raise: ["В воде запахло кровью", "Поднимаю давление", "Пора кормиться", "Проверим глубину твоего стека", "Слишком вкусный банк"],
          fold: ["Сегодня вода не моя", "Ухожу на глубину", "Не та добыча", "Сохраняю силы", "Пусть пока плавают"],
          react: ["Сильная волна", "Ты поднял ставки", "Проверим, кто здесь хищник", "Я заметила этот разгон"]
        },
        "Орёл": {
          check: ["Сверху всё спокойно", "Жду подходящего момента", "Картина ещё не ясна", "Наблюдаю за столом", "Пока рано пикировать"],
          call: ["Ход просчитан", "Остаюсь на позиции", "Посмотрим на следующую карту", "Риск пока оправдан", "Продолжаю наблюдение"],
          raise: ["Время пикировать", "Вижу слабое место", "Проверим твою защиту", "Атака начинается", "Поднимаюсь выше"],
          fold: ["Цель не подходит", "Отхожу на высоту", "Сейчас невыгодно", "Сохраняю преимущество", "Пережду этот круг"],
          react: ["Заметный манёвр", "Ты изменил расклад", "Интересная траектория", "Я видел этот ход"]
        },
        "Пантера": {
          check: ["Пока играю спокойно", "Не буду рычать раньше времени", "Пусть сами нервничают", "Выжидаю", "Всё только начинается"],
          call: ["Я ещё здесь", "Не дождётесь моего ухода", "Проверим, кто крепче", "Продолжаю борьбу", "Мне нравится этот стол"],
          raise: ["Р-р-р, повышаю!", "Пора показать когти", "Кто рискнёт ответить?", "Делаю ход первым", "Добавим огня"],
          fold: ["Ладно, в этот раз уйду", "Не сегодня", "Когти пока уберу", "Слишком дорого", "Следующий банк мой"],
          react: ["Вот это дерзость", "Ты решил поиграть?", "Мне нравится твоя смелость", "Посмотрим, кто моргнёт"]
        }
      };
      const NPC_REACTION_LINES = {
        userCheck: ["Ждёшь карту?", "Осторожничаешь?", "Пока без давления, ясно", "Проверим, что будет дальше"],
        userCall: ["Колл принят", "Интересно...", "Не отпускает тебя эта рука", "Продолжаем"],
        userRaise: ["Повышаешь?", "Ставка выглядит серьёзно", "Решил давить на стол", "Неожиданно смело", "Посмотрим, кто выдержит"],
        userFold: ["Не твой день", "Боишься рискнуть?", "Разумный уход", "Одним соперником меньше"]
      };
      function npcTalk(p, kind, customLines) {
        if (!p || p.you || (p.fold && kind !== "fold") || pkStreet === "idle" || pkStreet === "show") return;
        const chance = kind === "react" ? 0.38 : (kind === "fold" ? 0.42 : 0.38);
        if (Math.random() > chance) return;
        const profile = NPC_ACTION_LINES[p.name] || {};
        const choices = customLines || profile[kind] || profile.react;
        if (!choices || !choices.length) return;
        // Avoid replacing a just-spoken line with the same sentence.
        let line = choices[Math.floor(Math.random() * choices.length)];
        if (choices.length > 1 && p.line === line) line = choices[(choices.indexOf(line) + 1) % choices.length];
        p.line = sentenceCase(line);
        pkPaint();
        if (p._speechTimer) clearTimeout(p._speechTimer);
        const speaker = p;
        const spoken = p.line;
        p._speechTimer = setTimeout(() => {
          if (speaker.line === spoken) speaker.line = "";
          speaker._speechTimer = null;
          if (pkStreet !== "idle") pkPaint();
        }, 2900);
      }
      function npcReactToUser(kind) {
        const candidates = pkPlayers.filter(p => !p.you && !p.fold && p.stack > 0);
        if (!candidates.length || Math.random() > 0.38) return;
        const p = candidates[Math.floor(Math.random() * candidates.length)];
        npcTalk(p, "react", Math.random() < 0.5 && kind === "userRaise" ? NPC_ACTION_LINES[p.name]?.react : (NPC_REACTION_LINES[kind] || NPC_REACTION_LINES.userCheck));
      }
      const NPC_WIN_LINES = {
        "Волк": [
          "славная охота!", "стая сегодня не с тобой", "чуял, что так и будет",
          "волк своего не упустит!", "хорошая охота"
        ],
        "Кобра": [
          "ядовито!", "я предупреждала", "один укус и всё кончено",
          "не стоило рисковать", "тихо, но смертельно"
        ],
        "Акула": [
          "одним укусом!", "кровь в воде", "я забираю банк",
          "запахло добычей", "никто не уплывёт!"
        ],
        "Орёл": [
          "атака сверху!", "сверху всё было видно", "ты не заметил главного",
          "точный удар", "точно в цель!"
        ],
        "Пантера": [
          "подкралась незаметно!", "территория моя", "слишком лёгкая добыча",
          "поздно заметили!", "сегодня мой день"
        ]
      };
      function showNpcVictory(winners) {
        // Clear stale speech first; the bubble is an overlay, never a layout row.
        pkPlayers.forEach(p => { p.line = ""; });
        const announced = winners.filter(p => !p.you);
        announced.forEach(p => {
          const choices = NPC_WIN_LINES[p.name] || ["Мой банк!"];
          p.line = sentenceCase(choices[Math.floor(Math.random() * choices.length)]);
        });
        if (announced.length) {
          const snapshot = announced.map(p => [p, p.line]);
          setTimeout(() => {
            snapshot.forEach(([p, line]) => { if (p.line === line) p.line = ""; });
            if (pkStreet === "show") pkPaint();
          }, 4200);
        }
      }
      function showdown() {
        pkTurn = -1;
        pkStreet = "show";
        const cont = pkPlayers.filter((p) => !p.fold);
        cont.forEach((p) => p.hand = currentHand(p));
        const levels = [...new Set(pkPlayers.map(p => p.committed || 0).filter(n => n > 0))].sort((a, b) => a - b);
        let previous = 0;
        let userPayout = 0;
        const winnersAll = new Set();
        let distributed = 0;
        for (const level of levels) {
          const contributors = pkPlayers.filter(p => (p.committed || 0) >= level);
          const layerContribution = level - previous;
          const amount = layerContribution * contributors.length;
          if (!amount) { previous = level; continue; }
          const eligible = contributors.filter(p => !p.fold && p.hand);
          if (!eligible.length) {
            // No live player matched this contribution layer. Return the
            // unmatched excess to the players who contributed that layer.
            // Without this, the chips disappear from every stack.
            contributors.forEach(p => { p.stack += layerContribution; });
            distributed += amount;
            previous = level;
            continue;
          }
          let best = eligible[0].hand;
          for (const p of eligible.slice(1)) if (cmpHand(p.hand, best) > 0) best = p.hand;
          const winners = eligible.filter(p => cmpHand(p.hand, best) === 0)
            .sort((a, b) => {
              const ai = pkPlayers.indexOf(a), bi = pkPlayers.indexOf(b), n = pkPlayers.length;
              return ((ai - pkDealerIdx - 1 + n) % n) - ((bi - pkDealerIdx - 1 + n) % n);
            });
          const share = Math.floor(amount / winners.length);
          let remainder = amount - share * winners.length;
          winners.forEach(p => {
            const award = share + (remainder > 0 ? 1 : 0);
            p.stack += award;
            if (p.you) userPayout += award;
            winnersAll.add(p);
            if (remainder > 0) remainder--;
          });
          distributed += amount;
          previous = level;
        }
        // Preserve chips if a malformed legacy state contains a contribution
        // layer with no eligible player: return that layer to its contributors.
        if (distributed < pkPot) {
          const fallback = cont.length ? cont[0] : pkPlayers.find(p => p.you);
          if (fallback) { fallback.stack += pkPot - distributed; if (fallback.you) userPayout += pkPot - distributed; }
        }
        const winners = [...winnersAll];
        const userWinner = winners.find(p => p.you);
        const winningHand = winners[0] ? winners[0].hand : null;
        const taken = pkPot;
        if (pkPlayers[0]) { pkBank = pkPlayers[0].stack; savePokerBank(); }
        pkPot = 0;
        showNpcVictory(winners);
        pkPending.clear();
        tournamentStatus();
        const names = winners.map(p => p.you ? "ты" : p.name).join(" и ");
        const message = winners.length > 1 ? `банк разделён: ${names}` : (userWinner ? `выиграно ${userPayout}` : `${winners[0]?.name || "игрок"}: ${winningHand?.name || "победа"}`);
        if (!pkTournamentOver) pkMsg(message, userWinner ? "win" : "lose");
        if (userWinner) logAct("pkLog", `выиграно ${userPayout}`);
        flashFelt("pkFelt", userWinner ? "win" : "lose");
        pkPaint();
      }
      function endHand(winner) {
        pkTurn = -1;
        pkStreet = "show";
        const taken = pkPot;
        winner.stack += pkPot;
        if (winner.you) { pkBank = winner.stack; savePokerBank(); }
        pkPot = 0;
        if (!pkTournamentOver) pkMsg(winner.you ? `выиграно ${taken}` : `${winner.name} забрал банк`, winner.you ? "win" : "lose");
        if (winner.you) logAct("pkLog", `выиграно ${taken}`);
        showNpcVictory([winner]);
        flashFelt("pkFelt", winner.you ? "win" : "lose");
        pkPending.clear();
        tournamentStatus();
        pkPaint();
      }
      function flashFelt(id, kind) {
        window.hmpgGameSound(kind==="bj"?"win":kind,id==="pkFelt"?"pkPanel":"bjPanel");
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove("flash-win", "flash-lose", "flash-push");
        void el.offsetWidth;
        el.classList.add(kind === "bj" ? "flash-bj" : kind === "win" ? "flash-win" : kind === "push" ? "flash-push" : "flash-lose");
      }

      function bjMsg(t, cls) {
        const el = document.getElementById("bjMsg");
        el.textContent = t || "";
        el.className = "casino-msg" + (cls ? " " + cls : "");
      }
      const bjSeen = new Set();
      function bjPaint() {
        if (bjHands.length > 1 && (bjPhase === "split" || bjPhase === "done")) return bjPaintSplit();
        syncCardRow(document.getElementById("bjDealer"), bjD.map((c, i) => {
          const hidden = bjPhase === "play" && i === 1;
          const key = "d" + i + (hidden ? "x" : c.r + c.s);
          const fresh = !bjSeen.has(key);
          bjSeen.add(key);
          return {key,fresh,html:cardHTML(c, hidden).replace('class="card', `class="card${fresh ? " in d" + (i + 1) : ""}`)};
        }));
        const hands = bjHands.length > 1 ? bjHands : [bjP];
        document.getElementById("bjPlayer").innerHTML = hands.map((hand, hi) => `<div style="margin:4px 0">${hands.length > 1 ? `<div class="val">${bjVal(hand)}</div>` : ""}<div class="row">${hand.map((c, i) => {
          const key = "p" + i + c.r + c.s;
          const fresh = !bjSeen.has(key);
          bjSeen.add(key);
          return cardHTML(c).replace('class="card', `class="card${fresh ? " in d" + (i + 1) : ""}`);
          }).join("")}</div></div>`).join("");
        document.getElementById("bjDealerVal").textContent = bjD.length ? (bjPhase === "play" ? bjSoft([bjD[0]]) : bjSoft(bjD)) : "";
        const dv = bjVal(bjD), pv = bjVal(bjP); const dCls = bjColorReady ? (dv > 21 ? " lose" : (pv > 21 ? "" : (pv === dv ? " push" : (pv > dv ? " lose" : " win")))) : ""; document.getElementById("bjDealerVal").className = "val" + dCls;
        const pCls = bjColorReady ? (pv > 21 ? " lose" : (pv === dv ? " push" : (dv > 21 || pv > dv ? " win" : " lose"))) : ""; document.getElementById("bjPlayerVal").className = "val" + pCls;
        document.getElementById("bjPlayerVal").textContent = (bjP.length && bjHands.length < 2) ? bjSoft(bjP) : "";
        document.getElementById("bjBet").textContent = bjDoubled ? bjBet * 2 : bjBet;
        const playing = bjPhase === "play" && !bjDealing && !bjActionBusy;
        document.getElementById("bjHit").disabled = !playing;
        document.getElementById("bjStand").disabled = !playing;
        const canDouble = playing && !bjInsurancePending && bjP.length === 2 && bank >= bjBet;
        document.getElementById("bjDouble").style.display = canDouble ? "" : "none";
        document.getElementById("bjDouble").disabled = !canDouble;
        const canSplit = playing && !bjInsurancePending && bjP.length === 2 && cardVal(bjP[0]) === cardVal(bjP[1]) && bank >= bjBet && !bjSplitUsed;
        document.getElementById("bjSplit").style.display = canSplit ? "" : "none";
        document.getElementById("bjSplit").disabled = !canSplit;
        const betweenRounds = bjPhase !== "play" && bjPhase !== "split" && !bjDealing && !bjDealerActing;
        document.getElementById("bjDealRow").classList.toggle("show", betweenRounds);
        document.getElementById("bjActionBar")?.classList.toggle("between-rounds", betweenRounds);
        document.querySelector(".dealer-box")?.classList.toggle("pulse", bjDealerActing);
        document.getElementById("bjFelt").classList.toggle("human-turn", playing && !bjDealerActing);
        paintBank();
        checkBroke();
      }
      let bjDoubled = false;
      let bjSplitUsed = false;
      let bjSplitRevealDealer = false;
      let bjInsurancePending = false;
      let bjDealerActing = false;
      async function bjSplit() {
        if (bjPhase !== "play" || bjDealing || bjInsurancePending || bjSplitUsed ||
            bjP.length !== 2 || cardVal(bjP[0]) !== cardVal(bjP[1]) || bank < bjBet) return;

        dealerSay("split");
        // Split only separates the original cards. The player chooses the
        // next action independently for each hand; no replacement cards here.
        bank -= bjBet;
        saveBank();
        bjSplitUsed = true;
        bjSplitRevealDealer = false;
        bjPhase = "split";
        bjHands = [[bjP[0]], [bjP[1]]];
        bjHandBets = [bjBet, bjBet];
        bjHandDoubled = [false, false];
        bjHandIdx = 0;
        bjP = bjHands[0];
        bjMsg("сплит · рука 1");
        bjPaintSplit();
      }
      function bjPaintSplit() {
        const dv = bjVal(bjD);
        const html = bjHands.map((hand, i) => {
          const pv = bjVal(hand);
          const cls = pv > 21 ? " lose" : (bjColorReady && bjPhase === "done" ? (pv === dv ? " push" : (dv > 21 || pv > dv ? " win" : " lose")) : "");
          const on = i === bjHandIdx && bjPhase === "split" ? ' style="outline:1px solid rgba(255,210,74,.6);border-radius:10px;padding:6px"' : "";
          const cards = hand.map((c, ci) => {
            const key = "s" + i + ci + c.r + c.s;
            const fresh = !bjSeen.has(key);
            bjSeen.add(key);
            const animation = fresh && ci === 0 ? (i === 0 ? " split-left" : " split-right") : (fresh ? " in d" + Math.min(ci + 1, 5) : "");
            return cardHTML(c).replace('class="card', `class="card${animation}`);
          }).join("");
          const bet = bjHandBets[i] || bjBet;
          return `<div${on}><div class="val${cls}" style="text-align:center">${bjSoft(hand)}</div><div class="row">${cards}</div></div>`;
        }).join("");
        document.getElementById("bjPlayer").innerHTML = `<div class="bj-split">${html}</div>`;
        const hideDealer = bjPhase === "split" || (bjPhase === "done" && bjHands.length > 1 && !bjSplitRevealDealer);
        syncCardRow(document.getElementById("bjDealer"), bjD.map((c, i) => {
          const hidden = hideDealer && i === 1;
          const key = "d" + i + (hidden ? "x" : c.r + c.s);
          const fresh = !bjSeen.has(key);
          bjSeen.add(key);
          return {key,fresh,html:cardHTML(c, hidden).replace('class="card', `class="card${fresh ? " in d" + Math.min(i + 1, 5) : ""}`)};
        }));
        document.getElementById("bjPlayerVal").textContent = "";
        document.getElementById("bjBet").textContent = bjHandBets.reduce((sum, wager) => sum + wager, 0) || bjBet;
        document.getElementById("bjDealerVal").textContent = hideDealer ? (bjD.length ? bjSoft([bjD[0]]) : "") : (bjD.length ? bjSoft(bjD) : "");
        const dCls = bjPhase === "done" && bjColorReady ? (dv > 21 ? " lose" : "") : "";
        document.getElementById("bjDealerVal").className = "val" + dCls;

        const playing = bjPhase === "split" && !bjActionBusy;
        const activeHand = bjHands[bjHandIdx] || [];
        const canDouble = playing && activeHand.length === 1 &&
          !bjHandDoubled[bjHandIdx] && bank >= bjBet;
        document.getElementById("bjHit").style.display = "";
        document.getElementById("bjStand").style.display = "";
        document.getElementById("bjDouble").style.display = "";
        document.getElementById("bjHit").disabled = !playing;
        document.getElementById("bjStand").disabled = !playing || activeHand.length < 2;
        document.getElementById("bjDouble").disabled = !canDouble;
        document.getElementById("bjSplit").disabled = true;
        const betweenRounds = bjPhase === "done" && !bjDealerActing && !bjDealing;
        document.getElementById("bjDealRow").classList.toggle("show", betweenRounds);
        document.getElementById("bjActionBar")?.classList.toggle("between-rounds", betweenRounds);
        document.querySelector(".dealer-box")?.classList.toggle("pulse", bjDealerActing);
        document.getElementById("bjFelt").classList.toggle("human-turn", playing && !bjDealerActing);
        paintBank();
        checkBroke();
      }
      async function bjSplitHit() {
        if (bjPhase !== "split" || !bjHands[bjHandIdx]) return;
        const hand = bjHands[bjHandIdx];
        hand.push(bjDeck.pop()); window.hmpgGameSound("card","bjPanel");
        bjP = hand;
        bjPaintSplit();
        await bjDelay(500);
        if (bjVal(hand) >= 21) return await bjSplitStand();
      }
      async function bjSplitDouble() {
        if (bjPhase !== "split" || !bjHands[bjHandIdx]) return;
        const hand = bjHands[bjHandIdx];
        if (hand.length !== 1 || bjHandDoubled[bjHandIdx] || bank < bjBet) return;
        bank -= bjBet;
        saveBank();
        bjHandBets[bjHandIdx] += bjBet;
        bjHandDoubled[bjHandIdx] = true;
        hand.push(bjDeck.pop()); window.hmpgGameSound("card","bjPanel");
        bjP = hand;
        bjPaintSplit();
        await bjDelay(500);
        await bjSplitStand();
      }
      async function bjSplitStand() {
        if (bjPhase !== "split" || !bjHands[bjHandIdx] || bjHands[bjHandIdx].length < 2) return;
        bjHandIdx++;
        if (bjHandIdx >= bjHands.length) return await bjSplitFinish();
        bjP = bjHands[bjHandIdx];
        bjMsg(`сплит · рука ${bjHandIdx + 1}`);
        bjPaintSplit();
      }
      async function bjSplitFinish() {
        bjDealerActing = true;
        bjPhase = "done";
        bjSplitRevealDealer = false;
        bjPaintSplit();
        // Keep the hole card hidden for a beat, then reveal it with the
        // normal card-entry animation before the dealer starts drawing.
        await bjDelay(800);
        bjSplitRevealDealer = true;
        bjPaintSplit();
        await bjDelay(650);
        while (bjVal(bjD) < 17 && bjHands.some(hand => bjVal(hand) <= 21)) {
          dealerSay("dealerDraw");
          bjD.push(bjDeck.pop()); window.hmpgGameSound("card","bjPanel");
          bjPaintSplit();
          logAct("bjLog", `дилер: ${bjVal(bjD)}`);
          await bjDelay(850);
        }
        const dv = bjVal(bjD);
        let total = 0;
        let wonAny = false;
        const parts = bjHands.map((hand, i) => {
          const pv = bjVal(hand);
          const wager = bjHandBets[i] || bjBet;
          if (pv > 21) return `<span style="color:var(--bi-danger)">рука ${i + 1}: перебор</span>`;
          if (dv > 21 || pv > dv) {
            const payout = wager * 2;
            total += payout;
            wonAny = true;
            return `<span style="color:var(--bi-success)">рука ${i + 1}: выиграно ${payout}</span>`;
          }
          if (pv === dv) {
            total += wager;
            return `<span style="color:var(--bi-warning)">рука ${i + 1}: ничья</span>`;
          }
          return `<span style="color:var(--bi-danger)">рука ${i + 1}: проиграно ${wager}</span>`;
        });
        bank += total; saveBank();
        bjColorReady = true;
        bjDealerActing = false;
        document.getElementById("bjMsg").innerHTML = parts.join(" · ");
        flashFelt("bjFelt", wonAny ? "win" : (total > 0 ? "push" : "lose"));
        dealerSay(bjHands.every(hand => bjVal(hand) > 21) ? "bust" : wonAny ? "win" : bjHands.every(hand => bjVal(hand) === dv && dv <= 21) ? "push" : "lose");
        bjPaint();
      }

      async function bjDeal() {
        if (bjPhase === "play" || bjPhase === "split" || bjDealing || bjDealerActing) return;
        bjInsurancePending = false;
        bjInsured = 0;
        bjDoubled = false;
        bjDealerActing = false;
        if (bank < bjBet) { bjMsg("нет фишек", "lose"); return; }
        bank -= bjBet; saveBank();
        if (bjDeck.length < 15) bjDeck = fresh();
        bjSeen.clear();
        bjSplitUsed = false;
        bjSplitRevealDealer = false;
        bjHands = [];
        bjHandBets = [];
        bjHandDoubled = [];
        bjP = [];
        bjD = [];
        bjPhase = "play"; bjColorReady = false; bjDealing = true;
        dealerSay("start");
        bjMsg("дилер раздаёт");
        for (let i = 0; i < 2; i++) {
          bjP.push(bjDeck.pop()); window.hmpgGameSound("card","bjPanel");
          bjPaint();
          await bjDelay(800);
          dealerSay("dealerDraw");
          bjD.push(bjDeck.pop()); window.hmpgGameSound("card","bjPanel");
          bjPaint();
          await bjDelay(800);
        }
        bjDealing = false;
        bjMsg("дилер раздал");
        if (bjD.length === 2 && bjVal(bjD) === 21 && (!bjD[0] || bjD[0].r !== "A")) {
          // Flip the hidden card visibly before announcing the dealer blackjack.
          bjPhase = "done";
          bjPaint();
          await bjDelay(650);
          settleDealerBlackjack();
          return;
        }
        if (bjD[0] && bjD[0].r === "A" && bank >= bjBet / 2) {
          bjInsurancePending = true;
          document.getElementById("bjInsure").style.display = "";
          document.getElementById("bjInsure").disabled = false;
          document.getElementById("bjDecline").style.display = "";
          document.getElementById("bjDecline").disabled = false;
          document.getElementById("bjHit").style.display = "none";
          document.getElementById("bjStand").style.display = "none";
          document.getElementById("bjDouble").style.display = "none";
          bjMsg("страховка?");
          dealerSay("insuranceOffer");
        } else if (bjD.length === 2 && bjD[0] && bjD[0].r === "A" && bjVal(bjD) === 21) {
          bjPhase = "done";
          bjPaint();
          await bjDelay(650);
          settleDealerBlackjack();
        } else if (bjVal(bjP) === 21) await bjStand();
      }
      let bjInsured = 0;
      function settleDealerBlackjack() {
        bjDealerActing = false;
        bjInsurancePending = false;
        // Dealer blackjack ends the hand immediately. Insurance returns 3:1
        // including the stake; a player natural pushes the original wager.
        const playerNatural = bjP.length === 2 && bjVal(bjP) === 21;
        const insurancePayout = bjInsured ? bjInsured * 3 : 0;
        const mainPayout = playerNatural ? bjBet : 0;
        bank += insurancePayout + mainPayout;
        bjInsured = 0;
        saveBank();
        bjPhase = "done";
        bjColorReady = true;
        const message = playerNatural
          ? (insurancePayout ? `блэкджек дилера · ничья · страховка +${insurancePayout}` : "блэкджек дилера · ничья")
          : (insurancePayout ? `блэкджек дилера · страховка +${insurancePayout}` : "дилер блэкджек");
        bjMsg(message, playerNatural ? "push" : "lose");
        bjPaint();
        flashFelt("bjFelt", playerNatural ? "push" : "lose");
        dealerSay(playerNatural ? "push" : "bj");
      }
      async function bjInsure() {
        if (bjPhase !== "play" || !bjInsurancePending || !bjD[0] || bjD[0].r !== "A") return;
        const cost = bjBet / 2;
        if (bank < cost) return;
        bjInsurancePending = false;
        bank -= cost; saveBank();
        bjInsured = cost;
        dealerSay("insuranceTaken");
        document.getElementById("bjInsure").style.display = "none";
        document.getElementById("bjInsure").disabled = true;
        document.getElementById("bjDecline").style.display = "none";
        document.getElementById("bjDecline").disabled = true;
        document.getElementById("bjHit").style.display = "";
        document.getElementById("bjStand").style.display = "";
        document.getElementById("bjDouble").style.display = "";
        bjMsg("страховка " + cost);
        bjPaint();
        await bjDelay(800);
        if (bjD[1] && cardVal(bjD[1]) === 10) settleDealerBlackjack();
        else if (bjP.length === 2 && bjVal(bjP) === 21) await bjStand();
      }
      async function bjHit() {
        if (bjPhase === "split") return bjSplitHit();
        if (bjPhase !== "play" || bjDealing || bjInsurancePending) return;
        dealerSay("hit");
        bjP.push(bjDeck.pop()); window.hmpgGameSound("card","bjPanel");
        bjPaint();
        logAct("bjLog", `ты: ещё (${bjVal(bjP)})`);
        await bjDelay(600);
        if (bjVal(bjP) > 21) { bjInsured = 0; bjPhase = "done"; bjColorReady = true; bjMsg("перебор", "lose"); bjPaint(); flashFelt("bjFelt", "lose"); dealerSay("bust"); }
        else if (bjVal(bjP) === 21) await bjStand();
      }
      async function bjStand() {
        if (bjPhase === "split") return await bjSplitStand();
        if (bjPhase !== "play" || bjDealing || bjInsurancePending) return;
        dealerSay("stand");
        bjDealerActing = true;
        bjPhase = "done";
        bjPaint();
        await bjDelay(800);
        if (bjD.length === 2 && bjVal(bjD) === 21) { settleDealerBlackjack(); return; }
        if (bjVal(bjP) === 21 && bjP.length === 2 && bjVal(bjD) < 21) {
          const pv = bjVal(bjP), dv = bjVal(bjD);
          let win = 0, text = "", cls = "";
          if (bjInsured && dv === 21 && bjD.length === 2) { bank += bjInsured * 3; saveBank(); text = "страховка"; }
          bjInsured = 0;
          const bj = true;
          win = bjBet * 2.5;
          text = `выиграно ${win}`;
          cls = "win";
          bank += win; saveBank();
          bjMsg(text, cls);
          logAct("bjLog", text);
          bjColorReady = true;
          bjDealerActing = false;
          flashFelt("bjFelt", "bj"); bjConfetti(); dealerSay("playerBj");
          bjPaint();
          return;
        }
        while (bjVal(bjD) < 17) {
          dealerSay("dealerDraw");
          bjD.push(bjDeck.pop()); window.hmpgGameSound("card","bjPanel");
          bjPaint();
          logAct("bjLog", `дилер: ${bjVal(bjD)}`);
          await bjDelay(800);
        }
        const pv = bjVal(bjP), dv = bjVal(bjD);
        let win = 0, text = "", cls = "";
        if (bjInsured && dv === 21 && bjD.length === 2) { bank += bjInsured * 3; saveBank(); text = "страховка"; }
        bjInsured = 0;
        if (pv > 21) { text = "перебор"; cls = "lose"; }
        else if (dv > 21 || pv > dv) {
          const bj = pv === 21 && bjP.length === 2;
          win = bj ? bjBet * 2.5 : bjBet * 2;
          text = `выиграно ${win}`;
          cls = "win";
        } else if (pv === dv) { win = bjBet; text = "ничья"; }
        else { text = "дилер победил"; cls = "lose"; }
        bank += win; saveBank();
        bjMsg(text, cls);
        logAct("bjLog", text);
        bjColorReady = true;
        bjDealerActing = false;
        bjPaint();
        flashFelt("bjFelt", cls === "win" ? "win" : cls === "lose" ? "lose" : "push"); dealerSay(pv > 21 ? "bust" : (cls || "push"));
      }
      const DEALER_WIN = ["Попробуешь отыграться?", "Стол не прощает ошибок", "Иногда так бывает...", "Не повезло", "Карты не легли", "Увы", "Дом забирает", "Не в этот раз", "Неудачный расклад"];
      const DEALER_LOSE = ["Поздравляю!", "Хорошо сыграно!", "Повезло!", "Отличная рука!", "Красиво!", "Заслуженно!", "Неплохо!", "Хорошо!", "Везунчик!", "Молодец!"];
      function bjConfetti() {
        const felt = document.getElementById("bjFelt");
        if (!felt) return;
        for (let i = 0; i < 30; i++) {
          const p = document.createElement("div");
          p.style.cssText = `position:absolute;width:6px;height:6px;background:#d4af37;border-radius:50%;left:${Math.random()*100}%;top:20%;pointer-events:none;animation:confetti ${1+Math.random()}s ease-out forwards;`;
          felt.append(p);
          setTimeout(() => p.remove(), 1500);
        }
      }
      const DEALER_LINES = {
        start: ["Ну что, сыграем?", "Ставки сделаны", "Добро пожаловать за стол", "Посмотрим, что приготовила колода", "Начинаем", "Удача любит спокойных", "Ваша ставка принята", "Карты уже летят"],
        insuranceOffer: ["Туз у меня. Страховка нужна?", "Можно подстраховаться", "Решение за вами: страховка или риск", "Туз открытый. Подумайте", "Страховка доступна, но чудес не обещаю"],
        insuranceTaken: ["Разумно", "Страховка принята", "Посмотрим, окупится ли осторожность", "Теперь проверим мою закрытую карту"],
        insuranceDeclined: ["Без страховки? Смело", "Риск остаётся на вашей стороне", "Решили играть без подушки", "Тогда продолжаем"],
        hit: ["Как пожелаешь", "Колода не обещает подарков", "Посмотрим, что выпадет", "Ты решил продолжить", "Одна карта может всё изменить"],
        stand: ["Принято", "Больше карт не будет", "Теперь моя очередь", "Посмотрим, хватит ли этого"],
        double: ["Удваиваем ставку", "Решительный ход", "Одна карта на кону", "Риск увеличен. Продолжаем"],
        split: ["Разделяем пару", "Две руки вместо одной", "Смотрим на две руки", "Пара распалась. Игра продолжается"],
        bust: ["Перебор", "Слишком много", "Больше двадцати одного", "Эта рука закончена"],
        dealerDraw: ["Мне нужна ещё карта", "Проверим мою руку", "Дилер берёт карту", "Колода ещё не сказала последнее слово"],
        win: DEALER_LOSE,
        lose: DEALER_WIN,
        push: ["Ничья", "Поровну", "На этот раз без победителя", "Ставки возвращаются"],
        bj: ["Карты на моей стороне", "Двадцать один", "На этом всё"],
        playerBj: ["Натуральный блэкджек. Твоя рука!", "Вот это расклад!", "Сегодня карты на твоей стороне!", "Красиво сыграно!"]
      };
      let dealerLastSpeechAt = 0;
      const DEALER_SPEECH_POLICY = {
        start: 0.50,
        insuranceOffer: 0.65,
        insuranceTaken: 0.45,
        insuranceDeclined: 0.45,
        hit: 0.22,
        stand: 0.28,
        double: 0.55,
        split: 0.50,
        bust: 0.75,
        dealerDraw: 0.22,
        win: 1,
        lose: 1,
        push: 1,
        bj: 1,
        playerBj: 1
      };
      function dealerSay(event) {
        const box = document.querySelector(".dealer-box");
        if (!box) return;
        const key = DEALER_LINES[event] ? event : "push";
        const terminal = ["bust", "win", "lose", "push", "bj", "playerBj"].includes(key);
        const now = Date.now();
        const chance = DEALER_SPEECH_POLICY[key] ?? 0.15;

        // Dealer comments are occasional, not a running commentary.
        // Final hand results always get a line; ordinary actions obey both
        // a probability gate and a cooldown.
        if (!terminal) {
          if (Math.random() > chance) return;
          if (now - dealerLastSpeechAt < 5500) return;
          if (box.querySelector(".speech")) return;
        }

        const old = box.querySelector(".speech");
        if (old) old.remove();
        const phrases = DEALER_LINES[key];
        const phrase = sentenceCase(phrases[Math.floor(Math.random() * phrases.length)]);
        const div = document.createElement("div");
        div.className = "speech";
        div.textContent = phrase;
        box.append(div);
        dealerLastSpeechAt = now;
        setTimeout(() => { if (div.isConnected) div.remove(); }, terminal ? 5000 : 4200);
      }
      async function bjDouble() {
        if (bjPhase === "split") return await bjSplitDouble();
        if (bjPhase !== "play" || bjDealing || bjInsurancePending || bjP.length !== 2 || bank < bjBet) return;
        dealerSay("double");
        bank -= bjBet; saveBank();
        const doubled = bjBet * 2;
        bjDoubled = true;
        bjP.push(bjDeck.pop()); window.hmpgGameSound("card","bjPanel");
        bjPaint();
        await bjDelay(800);
        bjDealerActing = true;
        bjPhase = "done";
        bjPaint();
        await bjDelay(800);
        while (bjVal(bjD) < 17 && bjVal(bjP) <= 21) {
          dealerSay("dealerDraw");
          bjD.push(bjDeck.pop()); window.hmpgGameSound("card","bjPanel");
          bjPaint();
          await bjDelay(800);
        }
        const pv = bjVal(bjP), dv = bjVal(bjD);
        let win = 0, text = "", cls = "";
        if (bjInsured && dv === 21 && bjD.length === 2) { bank += bjInsured * 3; saveBank(); text = "страховка"; }
        bjInsured = 0;
        if (pv > 21) { text = "перебор"; cls = "lose"; }
        else if (dv > 21 || pv > dv) { win = doubled * 2; text = `выиграно ${win}`; cls = "win"; }
        else if (pv === dv) { win = doubled; text = "ничья"; }
        else { text = "дилер победил"; cls = "lose"; }
        bank += win; saveBank();
        bjColorReady = true;
        bjDealerActing = false;
        bjMsg(text, cls);
        bjPaint();
        flashFelt("bjFelt", cls === "win" ? "win" : cls === "lose" ? "lose" : "push"); dealerSay(pv > 21 ? "bust" : (cls || "push"));
      }
      function chipRow(id, get, set) {
        const box = document.getElementById(id);
        if (!box) return;
        box.innerHTML = CHIPS.map((n) => `<button class="chip${get() === n ? " on" : ""}" data-n="${n}">${chipSVG(n, CHIP_COLORS[n])}</button>`).join("");
        box.onclick = (e) => {
          e.stopPropagation();
          const b = e.target.closest(".chip");
          if (!b) return;
          set(+b.dataset.n);
          chipRow(id, get, set);
        };
      }
      document.getElementById("bjChips") && chipRow("bjChips", () => bjBet, (n) => { if (!bjActionBusy && !bjDealerActing && (bjPhase === "idle" || bjPhase === "done")) { bjBet = n; bjDoubled = false; document.getElementById("bjBet").textContent = bjBet; checkBroke(); } });
      // Serialize every asynchronous Blackjack action. This prevents rapid clicks
      // from charging a wager twice or mutating the same hand concurrently.
      async function runBjAction(action) {
        if (bjActionBusy) return;
        const epoch = bjEpoch;
        bjActionBusy = true;
        bjPaint();
        try { await action(); }
        catch (error) { if (error !== BJ_CANCELLED) throw error; }
        finally {
          if (epoch === bjEpoch) { bjActionBusy = false; bjPaint(); }
        }
      }
      document.getElementById("bjDeal").onclick = () => runBjAction(bjDeal);
      document.getElementById("bjHit").onclick = () => runBjAction(bjHit);
      document.getElementById("bjStand").onclick = () => runBjAction(bjStand);
      document.getElementById("bjDouble").onclick = () => runBjAction(bjDouble);
      document.getElementById("bjSplit").onclick = () => runBjAction(bjSplit);
      document.getElementById("bjInsure").onclick = () => runBjAction(bjInsure);
      document.getElementById("bjDecline").onclick = () => runBjAction(bjDecline);
      async function bjDecline() {
        if (bjPhase !== "play" || !bjInsurancePending) return;
        bjInsurancePending = false;
        dealerSay("insuranceDeclined");
        document.getElementById("bjInsure").style.display = "none";
        document.getElementById("bjInsure").disabled = true;
        document.getElementById("bjDecline").style.display = "none";
        document.getElementById("bjDecline").disabled = true;
        document.getElementById("bjHit").style.display = "";
        document.getElementById("bjStand").style.display = "";
        document.getElementById("bjDouble").style.display = "";
        document.getElementById("bjDecline").style.display = "none";
        document.getElementById("bjDecline").disabled = true;
        bjMsg("");
        await bjDelay(800);
        if (bjD[1] && cardVal(bjD[1]) === 10) settleDealerBlackjack();
        else if (bjP.length === 2 && bjVal(bjP) === 21) await bjStand();
      }
      document.getElementById("pkAdd").onclick = () => {
        if (!pkTournamentStarted && (pkStreet === "idle" || pkStreet === "show") && pkBots < 5) {
          const used = new Set(pkPlayers.map(p => p.name));
          const name = shuffleInPlace(BOTS.filter(n => !used.has(n)))[0];
          if (name) { pkPlayers.push(makePokerSeat(name, false, 1000, pkSeatSeq++)); pkBots++; pkPaint(); }
        }
      };
      document.getElementById("pkRem").onclick = () => {
        if (!pkTournamentStarted && (pkStreet === "idle" || pkStreet === "show") && pkBots > 1) {
          const idx = [...pkPlayers].map((p,i)=>({p,i})).reverse().find(x=>!x.p.you);
          if (idx) { pkPlayers.splice(idx.i,1); pkBots--; pkPaint(); }
        }
      };
      document.getElementById("pkNew").onclick = pkNew;
      document.getElementById("pkFold").onclick = pkFold;
      document.getElementById("pkCall").onclick = pkCall;
      document.getElementById("pkRaise").onclick = pkRaise;
      function restartBlackjackTournament() {
        bjEpoch++; bank = 1000; saveBank();
        bjPhase = "idle"; bjDealing = false; bjActionBusy = false; bjDoubled = false; bjColorReady = false;
        bjInsurancePending = false; bjDealerActing = false; bjInsured = 0;
        bjP = []; bjD = []; bjHands = []; bjHandBets = []; bjHandDoubled = [];
        bjHandIdx = 0; bjSplitUsed = false; bjSplitRevealDealer = false; bjSeen.clear();
        document.getElementById("bjLost").classList.remove("show");
        document.getElementById("bjInsure").style.display = "none";
        document.getElementById("bjDecline").style.display = "none";
        document.getElementById("bjHit").style.display = "";
        document.getElementById("bjStand").style.display = "";
        document.getElementById("bjDouble").style.display = "";
        bjMsg(""); closeBjTournamentConfirm(); bjPaint(); paintBank(); checkBroke();
      }
      function restartPokerTournament() {
        pkEpoch++;
        clearTimeout(pkBotTimer); pkBotTimer = null; pkTurn = -1;
        pkBank = 1000; savePokerBank();
        pkStreet = "idle"; pkPlayers = []; pkBoard = []; pkPot = 0;
        pkSeatSeq = 0; pkDealerSeat = -1; pkTournamentOver = false;
        pkTournamentStarted = false; pkPending = new Set(); pkSeen.clear();
        document.getElementById("pkLost").classList.remove("show");
        pkMsg(""); resetTable(); pkPaint(); paintBank(); checkBroke();
      }
      function openPkTournamentConfirm() {
        document.getElementById("pkNewTournament").hidden = true;
        document.getElementById("pkTournamentConfirm").hidden = false;
      }
      function closePkTournamentConfirm() {
        document.getElementById("pkNewTournament").hidden = false;
        document.getElementById("pkTournamentConfirm").hidden = true;
      }
      document.getElementById("pkNewTournament").onclick = (e) => { e.stopPropagation(); openPkTournamentConfirm(); };
      document.getElementById("pkTournamentYes").onclick = (e) => { e.stopPropagation(); restartPokerTournament(); closePkTournamentConfirm(); };
      document.getElementById("pkTournamentNo").onclick = (e) => { e.stopPropagation(); closePkTournamentConfirm(); };

      function openBjTournamentConfirm() {
        document.getElementById("bjNewTournament").hidden = true;
        document.getElementById("bjTournamentConfirm").hidden = false;
      }
      function closeBjTournamentConfirm() {
        document.getElementById("bjNewTournament").hidden = false;
        document.getElementById("bjTournamentConfirm").hidden = true;
      }
      document.getElementById("bjNewTournament").onclick = (e) => { e.stopPropagation(); openBjTournamentConfirm(); };
      document.getElementById("bjTournamentYes").onclick = (e) => { e.stopPropagation(); restartBlackjackTournament(); };
      document.getElementById("bjTournamentNo").onclick = (e) => { e.stopPropagation(); closeBjTournamentConfirm(); };
      document.getElementById("bjRestart").onclick = (e) => { e.stopPropagation(); openBjTournamentConfirm(); };
      document.getElementById("pkRestart").onclick = (e) => { e.stopPropagation(); openPkTournamentConfirm(); };
      function checkBroke() {
        const bjBetween = (bjPhase === "idle" || bjPhase === "done") && !bjDealerActing && !bjDealing && !bjActionBusy;
        const pkBetween = pkStreet === "idle" || pkStreet === "show";
        const bjBroke = bjBetween && bank < Math.min(...CHIPS), pkBroke = pkBetween && pkBank <= 0;
        document.getElementById("bjLost").classList.toggle("show", bjBroke);
        document.getElementById("pkLost").classList.toggle("show", pkBroke);
        document.getElementById("bjDeal").disabled = !bjBetween || bjBroke || bank < bjBet;
        document.getElementById("pkNew").disabled = !pkBetween || pkBroke || !!pkTournamentOver;
      }

      bjBox.querySelector(".bj-tab").addEventListener("click", (e) => { e.stopPropagation(); window.hmpgPanels.toggle("bj"); });
      pkBox.querySelector(".pk-tab").addEventListener("click", (e) => { e.stopPropagation(); window.hmpgPanels.toggle("pk"); });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") return;
        if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target?.matches?.("input,textarea,select,[contenteditable]")) return;
        const shortcuts = bjBox.classList.contains("open")
          ? {ArrowLeft:"bjHit",ArrowDown:"bjStand",ArrowRight:"bjDouble",ArrowUp:"bjDeal",s:"bjSplit",S:"bjSplit"}
          : pkBox.classList.contains("open")
          ? {ArrowLeft:"pkFold",ArrowDown:"pkCall",ArrowRight:"pkRaise",ArrowUp:"pkNew"} : {};
        const button = document.getElementById(shortcuts[e.key] || "");
        if (button && !button.disabled && button.getClientRects().length) { e.preventDefault(); button.click(); }
      });
      bjPaint();
      resetTable();
      pkPaint();
    })();
  