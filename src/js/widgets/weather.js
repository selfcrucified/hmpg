    (function weatherWidget() {
      const box = $("weather");
      const tempEl = $("wTemp");
      const iconEl = $("wIcon");
      const place = () => {
        const raw = ($("regionPick") && $("regionPick").value) || "59.9343,30.3141";
        const [lat, lon] = raw.split(",");
        return { lat, lon };
      };
      const LAT = () => place().lat;
      const LON = () => place().lon;
      const locationKey = () => LAT()+","+LON();
      let weatherRequest = 0;
      const currentRequest = req => req.id === weatherRequest && req.location === locationKey();
      const icons = {
        sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
        cloud: '<svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.2-1.6A3.5 3.5 0 0 0 7 18z"/></svg>',
        rain: '<svg viewBox="0 0 24 24"><path d="M7 16h10a4 4 0 0 0 0-8 6 6 0 0 0-11.2-1.6A3.5 3.5 0 0 0 7 16z"/><path d="M8 19v2M12 18v3M16 19v2"/></svg>',
        snow: '<svg viewBox="0 0 24 24"><path d="M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11.2-1.6A3.5 3.5 0 0 0 7 15z"/><path d="M9 18l1 2M12 17v3M15 18l-1 2"/></svg>',
        storm: '<svg viewBox="0 0 24 24"><path d="M7 16h10a4 4 0 0 0 0-8 6 6 0 0 0-11.2-1.6A3.5 3.5 0 0 0 7 16z"/><path d="M11 16l-2 4h3l-1 3"/></svg>',
        fog: '<svg viewBox="0 0 24 24"><path d="M4 10h16M5 14h14M7 18h10"/></svg>'
      };
      function pickIcon(code, text) {
        const t = (text || "").toLowerCase();
        if (code >= 95 || t.includes("гром") || t.includes("гроз")) return icons.storm;
        if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86) || t.includes("снег")) return icons.snow;
        if (code >= 51 || t.includes("дожд") || t.includes("ливень")) return icons.rain;
        if (code === 45 || code === 48 || t.includes("туман")) return icons.fog;
        if (code >= 1 || t.includes("облач") || t.includes("пасмур")) return icons.cloud;
        return icons.sun;
      }
      function fromCode(code) {
        if (code === 0) return "ясно";
        if (code <= 3) return "облачно";
        if (code <= 48) return "туман";
        if (code <= 67) return "дождь";
        if (code <= 77) return "снег";
        if (code <= 82) return "ливень";
        if (code <= 86) return "снег";
        return "гроза";
      }
      function bucket(code) {
        if (code >= 95) return "storm";
        if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return "snow";
        if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
        return "dry";
      }
      const bucketName = { rain: "дождь", snow: "снег", storm: "гроза", dry: "без осадков" };
      function shiftsFromHours(times, codes) {
        if (!times || !codes) return "";
        const now = Date.now();
        const events = [];
        let prev = null;
        for (let i = 0; i < times.length && i < codes.length; i++) {
          const t = new Date(times[i]).getTime();
          if (Number.isNaN(t) || t < now - 30 * 60 * 1000 || t > now + 18 * 3600 * 1000) continue;
          const b = bucket(codes[i]);
          if (prev && b !== prev) {
            events.push(`${bucketName[b]} с ${String(new Date(times[i]).getHours()).padStart(2, "0")}:00`);
          }
          prev = b;
          if (events.length >= 3) break;
        }
        return events.join(", ");
      }
      function rideIcon(kind) {
        if (kind === "moto") return `<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="M2 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0m14 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0m-8.5-2h5l4-4H6m1.5 4l4-4"/><path d="M13 6h2l1.5 3l2 4"/></g></svg>`;
        return `<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="M5 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0m10 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0"/><path d="M5 17H3v-6l2-5h9l4 5h1a2 2 0 0 1 2 2v4h-2m-4 0H9m-6-6h15m-6 0V6"/></g></svg>`;
      }
      function badRide(code, temp, wind, precip) {
        const c = Number(code) || 0;
        const wet = (c >= 51 && c <= 67) || (c >= 71 && c <= 77) || (c >= 80 && c <= 86) || c >= 95 || c === 45 || c === 48;
        const cold = Number(temp) <= 2;
        const gust = Number(wind) >= 10;
        const rain = Number(precip) >= 0.2;
        return wet || cold || gust || rain;
      }
      let solar = null;
      function astroText(){
        const now = new Date(), age = (( (now.getTime()-Date.UTC(2000,0,6,18,14))/86400000 % 29.530588853)+29.530588853)%29.530588853;
        const phases=['Новолуние','Растущая Луна','Первая четверть','Растущая Луна','Полнолуние','Убывающая Луна','Последняя четверть','Убывающая Луна'];
        const phase=phases[Math.round(age/29.530588853*8)%8];
        const day=now.toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'});
        const valid=solar && solar.day===day && solar.place===LAT()+','+LON();
        return `Восход: ${valid?solar.rise:'нет данных'} · Закат: ${valid?solar.set:'нет данных'}\nЛуна: ${phase} (~${Math.round((1-Math.cos(age/29.530588853*2*Math.PI))*50)}%)`;
      }
      function setRide(kind, why) {
        const pick = $("regionPick");
        $("wCity").textContent = pick.options[pick.selectedIndex].text;
        const text = `${$("wCity").textContent}\n${String(why || "").trim()}\n\n${astroText()}`.trim();
        const panel = $("wxPanel");
        panel.replaceChildren(...(text ? (text.charAt(0).toUpperCase() + text.slice(1)).split(/\n\n+/).map((part,i)=>{const el=document.createElement("div");if(i)el.className="wx-section-divider";el.textContent=part;return el;}) : []));
      }
      function precipSoon(h) {
        if (!h || !h.time || !h.weather_code) return "";
        const now = Date.now();
        let wetNow = false;
        for (let i = 0; i < h.time.length; i++) {
          const t = new Date(h.time[i]).getTime();
          if (Number.isNaN(t) || t < now - 30 * 60 * 1000) continue;
          const wet = bucket(h.weather_code[i]) !== "dry" || Number(h.precipitation && h.precipitation[i]) >= 0.2;
          if (t <= now + 30 * 60 * 1000) wetNow = wet;
          if (wet && t > now) {
            const hrs = Math.max(1, Math.round((t - now) / 3600000));
            const name = bucketName[bucket(h.weather_code[i])] || "осадки";
            return wetNow ? `${name} уже идёт` : `${name} через ${hrs} ч`;
          }
          if (t > now + 18 * 3600 * 1000) break;
        }
        return "";
      }
      function commuteFromHours(h) {
        if (!h || !h.time) return null;
        const start = (startEl.value || "07:30").slice(0, 2);
        const end = (endEl.value || "16:00").slice(0, 2);
        const legs = [];
        for (let i = 0; i < h.time.length; i++) {
          const hour = h.time[i].slice(11, 13);
          if (hour !== start && hour !== end) continue;
          const bad = badRide(h.weather_code[i], h.temperature_2m[i], h.wind_speed_10m[i], h.precipitation && h.precipitation[i]);
          legs.push({ when: hour === start ? "на работу" : "с работы", bad, temp: Math.round(h.temperature_2m[i]), wind: Math.round(h.wind_speed_10m[i]) });
        }
        if (!legs.length) return null;
        const car = legs.some((l) => l.bad);
        const why = [
          car ? "Лучше на машине" : "Можно на мотоцикле",
          ...legs.map((l) => `${l.when}: ветер ${l.wind} м/с${l.bad ? ", плохо для мото" : ", нормально"}`)
        ].join("\n");
        return { kind: car ? "car" : "moto", why };
      }
      function paint(temp, desc, code, shift, wind, save = true) {
        if (temp === null || temp === undefined || String(temp).trim() === "") return false;
        const n = Math.round(Number(temp));
        if (Number.isNaN(n) || n < -60 || n > 50) return false;
        if(save)box.title="";
        const clean = String(desc || "погода").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
        if (!clean || /<\/?[a-z]|\bhtml\b|\bbody\b/i.test(clean)) return false;
        tempEl.textContent = `${n > 0 ? "+" : ""}${n}°`;
        iconEl.innerHTML = pickIcon(code || 0, clean);
        box.hidden = false;
        if (save) try { localStorage.setItem("wd_weather", JSON.stringify({ t: n, d: clean, c: code || 0, s: shift || "", w: wind || 0, at: Date.now(), location: locationKey() })); } catch (_) {}
        return true;
      }
      async function fromOpenMeteo(req) {
        const d = await fetchWidgetData(`https://api.open-meteo.com/v1/forecast?latitude=${LAT()}&longitude=${LON()}&current=temperature_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,wind_speed_10m,precipitation&daily=sunrise,sunset&timezone=Europe%2FMoscow&forecast_days=2`, "json", 7000);
        if (!currentRequest(req)) return;
        if(d.daily?.sunrise?.[0] && d.daily?.sunset?.[0]) solar={day:d.daily.time[0],place:LAT()+","+LON(),rise:d.daily.sunrise[0].slice(11,16),set:d.daily.sunset[0].slice(11,16)};
        const shift = shiftsFromHours(d.hourly && d.hourly.time, d.hourly && d.hourly.weather_code);
        const ride = commuteFromHours(d.hourly);
        const alert = precipSoon(d.hourly);
        const head = `${fromCode(d.current.weather_code)}, ветер ${Math.round(d.current.wind_speed_10m)} м/с${alert ? `\n${alert}` : ""}`;
        if (ride) setRide(ride.kind, `${head}\n\n${ride.why}`);
        else setRide(badRide(d.current.weather_code, d.current.temperature_2m, d.current.wind_speed_10m, 0) ? "car" : "moto", `${head}\n\n${badRide(d.current.weather_code, d.current.temperature_2m, d.current.wind_speed_10m, 0) ? "Лучше на машине" : "Можно на мотоцикле"}`);
        if (!paint(d.current.temperature_2m, fromCode(d.current.weather_code), d.current.weather_code, shift, d.current.wind_speed_10m)) throw new Error("bad");
      }
      async function fromWttr(req) {
        const raw = await fetchWidgetData(`https://wttr.in/${LAT()},${LON()}?format=j1&lang=ru`, "text", 7000);
        if (!currentRequest(req)) return;
        if (/<\/?[a-z]|\bhtml\b/i.test(raw)) throw new Error("wttr");
        const d = JSON.parse(raw);
        const cur = d.current_condition && d.current_condition[0];
        if (!cur) throw new Error("empty");
        const desc = (cur.lang_ru && cur.lang_ru[0] && cur.lang_ru[0].value) || (cur.weatherDesc && cur.weatherDesc[0] && cur.weatherDesc[0].value) || "";
        if (!paint(cur.temp_C, desc, 0, "", Number(cur.windspeedKmph) / 3.6)) throw new Error("bad");
        const wind = Number(cur.windspeedKmph) / 3.6;
        const car = badRide(0, cur.temp_C, wind, cur.precipMM) || /дожд|снег|туман|гроза/i.test(desc);
        setRide(car ? "car" : "moto", `${desc || "погода"}, ветер ${Math.round(wind)} м/с\n\n${car ? "Лучше на машине" : "Можно на мотоцикле"}`);
      }
      async function fromMet(req) {
        const d = await fetchWidgetData(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${LAT()}&lon=${LON()}`, "json", 7000);
        if (!currentRequest(req)) return;
        const first = (d.properties.timeseries || [])[0];
        if (!first) throw new Error("empty");
        const wind = first.data.instant.details.wind_speed;
        const sym = (first.data.next_1_hours && first.data.next_1_hours.summary.symbol_code) || "";
        const map = { clearsky: 0, fair: 1, partlycloudy: 2, cloudy: 3, fog: 45, rain: 61, lightrain: 51, heavyrain: 65, snow: 73, lightsnow: 71, heavysnow: 75, rainshowers: 80, snowshowers: 85, thunderstorm: 95 };
        const code = map[sym.split("_")[0]] == null ? 2 : map[sym.split("_")[0]];
        if (!paint(first.data.instant.details.air_temperature, fromCode(code), code, "", wind)) throw new Error("bad");
        const car = badRide(code, first.data.instant.details.air_temperature, wind, 0);
        setRide(car ? "car" : "moto", `${fromCode(code)}, ветер ${Math.round(wind)} м/с\n\n${car ? "Лучше на машине" : "Можно на мотоцикле"}`);
      }
      function showCached() {
        try {
          const saved = JSON.parse(localStorage.getItem("wd_weather") || "null");
          const age = saved ? Date.now() - saved.at : NaN;
          if (!saved || saved.location !== locationKey() || !Number.isFinite(age) || age < 0 || age > 12 * 3600 * 1000) return false;
          if (!paint(saved.t, saved.d, saved.c, saved.s || "", saved.w || 0, false)) return false;
          const time = new Date(saved.at).toLocaleTimeString("ru-RU", {hour:"2-digit",minute:"2-digit",timeZone:"Europe/Moscow"});
          box.title="Последние данные: "+time+" МСК";
          setRide("car", saved.d + ", ветер " + Math.round(saved.w || 0) + " м/с\nПоследние данные: " + time);
          return true;
        } catch (_) { return false; }
      }
      async function load() {
        const req = { id: ++weatherRequest, location: locationKey() };
        if (!showCached()) {
          box.hidden = true;
          box.title="";
          tempEl.textContent = "";
          iconEl.innerHTML = "";
          $("wxPanel").replaceChildren();
        }
        if(navigator.onLine===false)return;
        for (const provider of [fromOpenMeteo, fromWttr, fromMet]) {
          if (!currentRequest(req)) return;
          try { await provider(req); return; } catch (_) {}
        }
      }
      window.refreshWeather = scheduleWidgetRefresh(load, 60 * 1000, locationKey, wxEl);
    })();

