    let clockTimer=0;
    function scheduleClock(){
      clearTimeout(clockTimer);
      tick();
      const period=document.hidden?15000:1000;
      clockTimer=setTimeout(scheduleClock,Math.max(1,period-Date.now()%period));
    }
    scheduleClock();
    document.addEventListener('visibilitychange',scheduleClock);

