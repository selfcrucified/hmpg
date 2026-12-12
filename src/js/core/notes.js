    const taskListEl = $("taskList");
    const taskInput = $("taskInput");
    // Preserve the first and latest corrupt records; never overwrite an unbacked original.
    const protectedStorageKeys = new Set();
    function readProtected(key) {
      try { return localStorage.getItem(key); }
      catch(error) { protectedStorageKeys.add(key); console.warn("Хранилище недоступно:",key,error); throw error; }
    }
    function writeProtected(key,value) {
      if(protectedStorageKeys.has(key))return false;
      try{localStorage.setItem(key,value);return true}
      catch(error){console.warn("Не удалось сохранить:",key,error);return false}
    }
    function removeProtected(key) {
      if(protectedStorageKeys.has(key))return false;
      try{localStorage.removeItem(key);return true}
      catch(error){console.warn("Не удалось удалить:",key,error);return false}
    }
    function preserveCorruptValue(key, raw, reason) {
      if(raw===null)return false;
      try {
        const backupKey=key+"_recovery_backup",previous=localStorage.getItem(backupKey);
        if(previous!==null){try{if(JSON.parse(previous).raw===raw)return true}catch(_){}}
        const target=previous===null?backupKey:backupKey+"_latest";
        localStorage.setItem(target,JSON.stringify({savedAt:new Date().toISOString(),reason,raw}));
        return true;
      } catch(error) {
        protectedStorageKeys.add(key);
        console.warn("Повреждённая исходная запись защищена от перезаписи:",key,error);
        return false;
      }
    }
    let tasks = [], rawTasks = null, taskSaveFailed = false;
    try {
      rawTasks = readProtected("wd_tasks");
      const parsedTasks = JSON.parse(rawTasks ?? "[]");
      if (!Array.isArray(parsedTasks)) {
        preserveCorruptValue("wd_tasks", rawTasks, "Ожидался массив задач");
      } else {
        const normalizedTasks = parsedTasks.map((item) => typeof item === "string" ? { text: item, done: false } : item);
        const validTasks = normalizedTasks.filter((item) => item && typeof item.text === "string" && item.text.trim().length > 0);
        if (validTasks.length !== normalizedTasks.length) {
          preserveCorruptValue("wd_tasks", rawTasks, "Часть записей задач имеет неверный формат");
        }
        tasks = validTasks.map((item) => ({ text: item.text, done: item.done === true }));
      }
    } catch (error) {
      preserveCorruptValue("wd_tasks", rawTasks, "Некорректный JSON задач");
      tasks = [];
    }
    function saveTasks() {
      const ok=writeProtected("wd_tasks",JSON.stringify(tasks));
      taskInput.title=ok?"":"Заметки не сохранены: изменения только в текущей вкладке";
      if(!ok&&!taskSaveFailed)alert("Не удалось сохранить заметки. Изменения останутся только в этой вкладке до её закрытия или перезагрузки.");
      taskSaveFailed=!ok;
      return ok;
    }
    function renderTasks() {
      taskListEl.innerHTML = "";
      tasks.forEach((item, i) => {
        const li = document.createElement("li");
        const span = document.createElement("span");
        span.className = "txt" + (item.done ? " done" : "");
        span.textContent = item.text;
        span.style.whiteSpace = "pre-wrap";
        span.addEventListener("click", () => {
          tasks[i].done = !tasks[i].done;
          saveTasks();
          renderTasks();
        });
        const btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("aria-label", "удалить");
        btn.textContent = "×";
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          tasks.splice(i, 1);
          saveTasks();
          renderTasks();
        });
        li.append(span, btn);
        taskListEl.append(li);
      });
    }
    taskInput.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const text = taskInput.value.trim();
      if (!text) return;
      tasks.push({ text, done: false });
      taskInput.value = "";
      saveTasks();
      renderTasks();
    });
    renderTasks();

