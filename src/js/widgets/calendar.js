    (function calendar() {
      const months = ["январь","февраль","март","апрель","май","июнь","июль","август","сентябрь","октябрь","ноябрь","декабрь"];
      const head = $("calHead");
      const grid = $("calGrid");
      const note = $("calNote");
      const input = $("calNoteInput");
      let picked = null;
      let view = new Date();
      function draw() {
        const y = view.getFullYear();
        const m = view.getMonth();
        const now = new Date();
        head.textContent = `${months[m]} ${y}`;
        grid.innerHTML = "пн вт ср чт пт сб вс".split(" ").map((d, i) => `<span class="${i >= 5 ? "weekend" : ""}">${d}</span>`).join("");
        const first = new Date(y, m, 1);
        const start = (first.getDay() + 6) % 7;
        const days = new Date(y, m + 1, 0).getDate();
        const marked = new Set(tasks.map((t) => (t.text.match(/^(\d{2})\.(\d{2})\./) || []).slice(1).join("-")));
        const fixed = ["01-01","01-02","01-03","01-04","01-05","01-06","01-08","01-07","02-23","03-08","05-01","05-09","06-12","11-04"];
        const extra = {
          2026: ["01-09","01-10","01-11","02-21","02-22","03-07","03-09","05-02","05-03","05-10","05-11","06-13","06-14","12-31"]
        };
        const holidays = new Set([...(extra[y] || []), ...fixed]);
        for (let i = 0; i < start; i++) grid.insertAdjacentHTML("beforeend", "<span></span>");
        for (let d = 1; d <= days; d++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent = String(d);
          const key = `${String(d).padStart(2, "0")}-${String(m + 1).padStart(2, "0")}`;
          const hol = `${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const col = (start + d - 1) % 7;
          if (col >= 5) btn.classList.add("weekend");
          if (holidays.has(hol)) btn.classList.add("holiday");
        if (d === now.getDate() && m === now.getMonth() && y === now.getFullYear()) {
          btn.classList.add("today");
          $("cal").classList.toggle("holiday", holidays.has(hol));
        }
          if (marked.has(key)) btn.classList.add("has");
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            picked = { d, m, y };
            input.value = "";
            const wdFull = ["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"][new Date(y, m, d).getDay()];
            input.placeholder = `${String(d).padStart(2, "0")}.${String(m + 1).padStart(2, "0")}.${y}, ${wdFull}`;
            note.classList.add("show");
            input.focus();
          });
          grid.append(btn);
        }
      }
      input.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || !picked) return;
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        const wdFull = ["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"][new Date(picked.y, picked.m, picked.d).getDay()];
        const dateStr = `${String(picked.d).padStart(2, "0")}.${String(picked.m + 1).padStart(2, "0")}.${picked.y}, ${wdFull}`;
        tasks.push({ text: `${dateStr}\n${text}`, done: false });
        saveTasks();
        renderTasks();
        input.value = "";
        note.classList.remove("show");
        draw();
      });
      document.addEventListener("click", (e) => {
        if (!note.classList.contains("show")) return;
        if (note.contains(e.target)) return;
        note.classList.remove("show");
      });
      $("cal").addEventListener("mouseenter", () => {
        const now = new Date();
        if (view.getFullYear() !== now.getFullYear() || view.getMonth() !== now.getMonth()) {
          view = new Date(now.getFullYear(), now.getMonth(), 1);
          draw();
        }
      });
      $("calPrev").addEventListener("click", (e) => { e.stopPropagation(); view = new Date(view.getFullYear(), view.getMonth() - 1, 1); draw(); });
      $("calNext").addEventListener("click", (e) => { e.stopPropagation(); view = new Date(view.getFullYear(), view.getMonth() + 1, 1); draw(); });
      draw();
    })();

