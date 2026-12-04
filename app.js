(() => {
  const $ = (id) => document.getElementById(id);
  const P = window.ECARD_PROFILE;
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem("ecard." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem("ecard." + k, JSON.stringify(v)); } catch {} }
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  $("pCategory").textContent = P.category;
  $("pName").textContent = P.name;
  $("pNumber").textContent = P.number;
  $("pUnit").textContent = P.unit;
  $("pPhoto").src = P.photo;

  const pad = (n) => String(n).padStart(2, "0");
  function expiryDate() {
    const now = new Date();
    const exp = new Date(now);
    exp.setHours(20, 59, 0, 0);
    if (now > exp) exp.setDate(exp.getDate() + 1);
    return exp;
  }
  function renderExpiry() {
    const e = expiryDate();
    $("pExpiry").textContent = `Expira em ${pad(e.getDate())}/${pad(e.getMonth() + 1)}/${e.getFullYear()} ${pad(e.getHours())}:${pad(e.getMinutes())}`;
  }

  function renderQR() {
    const e = expiryDate();
    const qr = qrcode(2, "L");
    qr.addData(`ECARD-DEMO:${P.number}:${e.getFullYear()}${pad(e.getMonth() + 1)}${pad(e.getDate())}`);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    $("qrBox").innerHTML = `<svg viewBox="0 0 ${n} ${n}" preserveAspectRatio="none"><path d="${d}" fill="#000"/></svg>`;
  }

  const C128 = ["212222","222122","222221","121223","121322","131222","122213","122312","132212","221213","221312","231212","112232","122132","122231","113222","123122","123221","223211","221132","221231","213212","223112","312131","311222","321122","321221","312212","322112","322211","212123","212321","232121","111323","131123","131321","112313","132113","132311","211313","231113","231311","112133","112331","132131","113123","113321","133121","313121","211331","231131","213113","213311","213131","311123","311321","331121","312113","312311","332111","314111","221411","431111","111224","111422","121124","121421","141122","141221","112214","112412","122114","122411","142112","142211","241211","221114","413111","241112","134111","111242","121142","121241","114212","124112","124211","411212","421112","421211","212141","214121","412121","111143","111341","131141","114113","114311","411113","411311","113141","114131","311141","411131","211412","211214","211232","2331112"];
  function renderBarcode() {
    const text = P.number;
    const codes = [104];
    for (const ch of text) codes.push(ch.charCodeAt(0) - 32);
    let sum = 104;
    for (let i = 1; i < codes.length; i++) sum += codes[i] * i;
    codes.push(sum % 103, 106);
    let x = 0, d = "";
    for (const c of codes) {
      const w = C128[c];
      for (let i = 0; i < w.length; i++) {
        const k = +w[i];
        if (i % 2 === 0) d += `M${x} 0h${k}v1h-${k}z`;
        x += k;
      }
    }
    $("barBox").innerHTML = `<svg viewBox="0 0 ${x} 1" preserveAspectRatio="none"><path d="${d}" fill="#000"/></svg>`;
  }

  renderExpiry();
  renderQR();
  renderBarcode();
  setInterval(() => { renderExpiry(); }, 30000);

  // Code toggle
  const codes = $("codes");
  function setMode(bar) {
    codes.classList.toggle("bar", bar);
    $("pExpiry").classList.toggle("off", bar);
    $("codeIcon").setAttribute("href", bar ? "#i-qr" : "#i-barcode");
    store.set("bar", bar);
  }
  setMode(store.get("bar", false));

  // Press feedback on glass buttons
  document.querySelectorAll(".pbtn").forEach((b) => {
    const pill = b.closest(".pill");
    const on = () => { b.classList.add("pressed"); pill.classList.add("squish"); };
    const off = () => { b.classList.remove("pressed"); pill.classList.remove("squish"); };
    b.addEventListener("pointerdown", on);
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => b.addEventListener(t, off));
  });

  // Popovers
  const scrim = $("scrim");
  let openPop = null;
  function open(pop) {
    close();
    openPop = pop;
    pop.classList.add("open");
    scrim.classList.add("on");
  }
  function close() {
    if (!openPop) return;
    openPop.classList.remove("open");
    openPop = null;
    scrim.classList.remove("on");
    $("btnProfile").classList.remove("dimmed");
  }
  scrim.addEventListener("pointerdown", (e) => { e.preventDefault(); close(); });

  $("btnCode").addEventListener("click", () => { close(); setMode(!codes.classList.contains("bar")); });
  $("btnBright").addEventListener("click", () => {
    if (openPop === $("popBright")) return close();
    open($("popBright"));
  });
  $("btnProfile").addEventListener("click", () => {
    if (openPop === $("popLogout")) return close();
    open($("popLogout"));
  });

  // HUD
  const hud = $("hud");
  let hudBusy = false;
  async function spinner(ms) {
    hud.classList.remove("toast");
    hud.classList.add("show");
    await wait(ms);
  }
  function hideHud() { hud.classList.remove("show"); setTimeout(() => hud.classList.remove("toast"), 300); }

  $("btnWallet").addEventListener("click", async () => {
    if (hudBusy) return;
    hudBusy = true;
    close();
    await spinner(900);
    hud.classList.add("toast");
    await wait(2300);
    hideHud();
    await wait(300);
    hudBusy = false;
  });

  // Logout and sign in
  const card = $("card"), signin = $("signin");
  $("btnLogout").addEventListener("click", async () => {
    close();
    hudBusy = true;
    card.classList.add("hidden");
    await spinner(800);
    hideHud();
    signin.hidden = false;
    signin.classList.add("fade");
    requestAnimationFrame(() => requestAnimationFrame(() => signin.classList.remove("fade")));
    document.querySelector(".topbar").classList.add("away");
    hudBusy = false;
  });
  $("btnSignin").addEventListener("click", async () => {
    if (hudBusy) return;
    hudBusy = true;
    signin.classList.add("fade");
    await spinner(900);
    signin.hidden = true;
    document.querySelector(".topbar").classList.remove("away");
    card.classList.remove("hidden");
    hideHud();
    hudBusy = false;
  });

  // Auto brightness switch
  const sw = $("swAuto");
  function setSwitch(v) {
    sw.classList.toggle("on", v);
    sw.setAttribute("aria-checked", String(v));
    store.set("auto", v);
  }
  setSwitch(store.get("auto", false));
  (() => {
    let startX = 0, moved = false, startOn = false;
    const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
    sw.addEventListener("pointerdown", (e) => {
      sw.setPointerCapture(e.pointerId);
      startX = e.clientX; moved = false; startOn = sw.classList.contains("on");
      sw.classList.add("active");
    });
    sw.addEventListener("pointermove", (e) => {
      if (!sw.classList.contains("active")) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      if (moved) {
        const want = dx > rem() * 1 ? true : dx < -rem() * 1 ? false : startOn;
        if (want !== sw.classList.contains("on")) sw.classList.toggle("on", want);
      }
    });
    const end = () => {
      if (!sw.classList.contains("active")) return;
      sw.classList.remove("active");
      setSwitch(moved ? sw.classList.contains("on") : !startOn);
    };
    sw.addEventListener("pointerup", end);
    sw.addEventListener("pointercancel", end);
  })();

  // Intensity slider
  const slider = $("slider"), thumb = $("sliderThumb"), fill = $("sliderFill");
  function setLevel(v) {
    v = Math.round(Math.max(0, Math.min(100, v)));
    thumb.style.left = `calc(1.9rem + (100% - 3.8rem) * ${v / 100})`;
    fill.style.width = `${v}%`;
    $("intVal").textContent = `${v}%`;
    slider.setAttribute("aria-valuenow", String(v));
    document.documentElement.style.setProperty("--dim", String(((100 - v) / 100) * 0.6));
    store.set("level", v);
  }
  setLevel(store.get("level", 100));
  (() => {
    const fromX = (x) => {
      const r = slider.getBoundingClientRect();
      const inset = r.width * 0;
      return ((x - r.left - inset) / (r.width - inset * 2)) * 100;
    };
    slider.addEventListener("pointerdown", (e) => {
      slider.setPointerCapture(e.pointerId);
      slider.classList.add("active");
      setLevel(fromX(e.clientX));
    });
    slider.addEventListener("pointermove", (e) => { if (slider.classList.contains("active")) setLevel(fromX(e.clientX)); });
    const end = () => slider.classList.remove("active");
    slider.addEventListener("pointerup", end);
    slider.addEventListener("pointercancel", end);
  })();

  // Launch
  (async () => {
    hudBusy = true;
    await spinner(850);
    hideHud();
    hudBusy = false;
  })();
})();
