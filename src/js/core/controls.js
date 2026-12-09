    const startEl = $("start");
    const endEl = $("end");
    const breakStartEl = $("breakStart");
    const breakEndEl = $("breakEnd");
    const fadeEl = $("fade");
    const bgDimEl = $("bgDim");
    const fontSizeEl = $("fontSize");
    const fontPickEl = $("fontPick");
    const colorR = $("colorR");
    const colorG = $("colorG");
    const colorB = $("colorB");
    const shortDayEl = $("shortDay");
    const workEl = $("workOn");
    const searchEl = $("searchOn");
    const engineEl = $("searchEngine");
    const wxEl = $("wxOn");
    const calEl = $("calOn");
    const fxEl = $("fxOn");
    const jamEl = $("jamOn");
    const gamesEl = $("gamesOn");
    const dockEl = document.querySelector(".dock");
    function applyWork() {
      const on = workEl.checked;
      dockEl.classList.toggle("work", on);
      document.body.classList.toggle("work", on);
    }
    function applyWidgets() {
      document.body.classList.toggle("no-search", !searchEl.checked);
      document.body.classList.toggle("no-wx", !wxEl.checked);
      document.body.classList.toggle("no-cal", !calEl.checked);
      document.body.classList.toggle("no-fx", !fxEl.checked);
      document.body.classList.toggle("no-jam", !jamEl.checked);
      if (gamesEl) {
        document.body.classList.toggle("no-bj", !gamesEl.checked);
        document.body.classList.toggle("no-pk", !gamesEl.checked);
        document.body.classList.toggle("no-dm", !gamesEl.checked); document.body.classList.toggle("no-uno", !gamesEl.checked);
      }
    }
