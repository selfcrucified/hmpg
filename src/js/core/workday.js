    function onceToday(key) {
      const id = `wd_bell_${new Date().toDateString()}_${key}`;
      try { if (sessionStorage.getItem(id)) return; } catch (_) {}
      if (!sounds[key]) return;
      window.hmpgSound.play(id,sounds[key],() => {
        try { sessionStorage.setItem(id,"1"); } catch (_) {}
      });
    }
    function pingShift(now, start, end) {
      const left = end - now;
      const sinceStart = now - start;
      if (sinceStart >= 0 && sinceStart < 5 * 60 * 1000) onceToday("start");
      if (left <= 15 * 60 * 1000 && left > 11 * 60 * 1000) onceToday("soon");
      if (left <= 0 && left > -5 * 60 * 1000) onceToday("end");
      if (breakStartEl.value) {
        const b0 = todayAt(breakStartEl.value);
        if (now - b0 >= 0 && now - b0 < 4 * 60 * 1000 && b0 > start && b0 < end) onceToday("brk0");
      }
      if (breakEndEl.value) {
        const b1 = todayAt(breakEndEl.value);
        if (now - b1 >= 0 && now - b1 < 4 * 60 * 1000 && b1 > start && b1 < end) onceToday("brk1");
      }
    }
    function tick() {
      retryAudio();
      const now = new Date();
      // Keep shift alarms working in the background, but skip invisible DOM updates.
      if(document.hidden){
        if(now.getDay()!==0&&now.getDay()!==6&&startEl.value&&endEl.value){
          const {start,end}=bounds();pingShift(now,start,end);
        }
        return;
      }
      setTextIfChanged(hhEl, pad(now.getHours()));
      setTextIfChanged(mmEl, pad(now.getMinutes()));
      setTextIfChanged(dateEl, prettyDate(now));
      if (now.getDay() === 0 || now.getDay() === 6) {
        setTextIfChanged(pctEl, "");
        barEl.style.width = "0%";
        barEl.classList.remove("done");
        setFloorMsg("offday");
        return;
      }
      if (!startEl.value || !endEl.value) {
        setTextIfChanged(pctEl, "");
        setFloorMsg("off");
        return;
      }
      const { start, end } = bounds();
      pingShift(now, start, end);
      if (now < start) {
        setTextIfChanged(pctEl, "0%");
        barEl.style.width = "0%";
        barEl.classList.remove("done");
        setFloorMsg("before", start - now);
        return;
      }
      if (now >= end) {
        setTextIfChanged(pctEl, "100%");
        barEl.style.width = "100%";
        barEl.classList.add("done");
        setFloorMsg("home");
        return;
      }
      const leftMs = end - now;
      const pct = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
      setTextIfChanged(pctEl, `${Math.round(pct)}%`);
      if (isLunch(now)) setFloorMsg("break");
      else if (leftMs <= 60 * 60 * 1000) setFloorMsg("last", leftMs);
      else setFloorMsg("clock", leftMs);
      barEl.style.width = `${pct}%`;
      barEl.classList.remove("done");
    }
