// 首頁：青銅羅盤轉時辰、點方位穿過城門看詳解、接下來的好時辰、九宮。
// 需要 cinema.js、qimen-core.js、qimen-ui.js、almanac.js、compass.js。
(() => {
  const { calm, spring, near, stage, drag, say, cam, sceneOf, play, sound } = CINE, T = Math.PI * 2;
  const $ = (s) => document.querySelector(s), pad = (n) => String(n).padStart(2, "0");
  const st = $("#film-stage"); if (!st || typeof qimenChart !== "function") return;

  // 從現在的時辰起 12 個時辰
  let hours = [], builtAt = 0;
  function build() {
    builtAt = qmHourStart(new Date()).getTime();
    hours = Array.from({ length: 12 }, (_, i) => {
      const t = new Date(builtAt + i * 7200000), chart = qimenChart(new Date(+t + 1800000)), best = qmLucky(chart)[0] || null, bad = !best || chart.flags.some((f) => f.tone === "bad");
      return { t, chart, best, bad, name: qmHourName(t), branch: BRANCHES[Math.floor(((t.getHours() + 1) % 24) / 2)], range: `${pad(t.getHours())}:00–${pad((t.getHours() + 2) % 24)}:00` };
    });
  }
  build();
  const toneOf = (p) => (["開門", "休門", "生門"].includes(p.door) && p.score >= 1 ? 1 : (p.door && QM_DOOR_INFO[p.door][0] < 0) || p.score <= -2 ? -1 : 0);
  let sel = 0, inside = false;

  // ── 青銅羅盤：平常斜浮在雲上，手指一碰就立起來，露出星與神 ──
  const ANG = { 9: -90, 2: -45, 7: 0, 6: 45, 1: 90, 8: 135, 3: 180, 4: 225 }, rad = (n) => ANG[n] * Math.PI / 180, ring = [9, 2, 7, 6, 1, 8, 3, 4];
  const dial = spring(calm ? 0 : 4, 60, .9), up = spring(calm ? 0 : 1, 26, .95), rise = spring(calm ? 0 : 1, 9, 1), away = spring(0, 22, 1), beam = spring(hours[0].best ? rad(hours[0].best.n) : 0, 60, .8), ray = spring(1, 40, 1), items = [];
  let geo = {}, idle = 0;
  const starOf = (p) => p.stars.find((s) => s !== "天禽") || p.stars[0];
  const nameOf = (p, k) => (k === "star" ? starOf(p) : p[k]);
  const where = (ch, k, name) => ring.find((n) => nameOf(ch.palaces[n], k) === name);
  [["door", .69, 18], ["star", .54, 14], ["god", .39, 14]].forEach(([k, r, fs], ki) => ring.forEach((n) => { const name = nameOf(hours[0].chart.palaces[n], k); if (name) items.push({ k, r, fs, name, a: spring(calm ? rad(n) : rad(n) - 2.4 - ki * .8, 42 - ki * 8, .85), wait: 0, tone: 0, show: true }); }));
  const discImg = new Image(); let disc = null, discAt = 0; discImg.src = "images/cinema/disc.webp";
  const plate = (R, q) => { const s = Math.round(R * 2 * q); if (!discImg.complete || !discImg.naturalWidth) return null; if (!disc || discAt !== s) { disc = document.createElement("canvas"); disc.width = disc.height = s; const x = disc.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(discImg, 13.5, 12, 970, 970, 0, 0, s, s); discAt = s; } return disc; };

  // ── 九宮：換時辰時只有字在動，格子不重建 ──
  const cells = QM_GRID.map((n, i) => { const b = el(n === 5 ? "div" : "button", "fg-cell"); if (n !== 5) b.type = "button"; $("#film-grid").append(b); return { n, b, i }; });
  const grid = (h) => cells.forEach(({ n, b, i }) => {
    const p = h.chart.palaces[n], mine = h.chart.mePalace === n;
    const kids = n === 5 ? [el("b", null, h.branch), el("small", null, "時")] : [el("small", null, mine ? `${p.dir}・你` : p.dir), el("b", null, p.door || "—"), el("small", null, p.stars.join("")), el("small", null, p.god || "")];
    const swap = () => { b.replaceChildren(...kids); b.dataset.tone = n === 5 ? 0 : toneOf(p); };
    if (n !== 5) b.onclick = () => enter(p, b, h.t);
    b.getAnimations().forEach((a) => a.cancel());
    if (calm || !b.childNodes.length) return swap();
    const a = b.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-10px)" }], { duration: 130, delay: i * 22, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
    a.onfinish = () => { swap(); a.cancel(); b.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" }); };
  });
  let gridTimer = 0;

  function show(i, first) {
    const was = hours[sel]; sel = ((i % 12) + 12) % 12; const h = hours[sel], sc = sceneOf(h.t);
    if (!first && was !== h) {
      play("tick", { gain: .38, rate: .94 + Math.random() * .12, echo: .12, gap: .035 });
      if (sceneOf(was.t) !== sc) { play("gust", { gain: .4, gap: 1.2 }); play("bell", { gain: .42, rate: { dawn: 1.122, noon: 1, dusk: .891, night: .749 }[sc], delay: .25, echo: .55, gap: 1.2 }); }
      if (!calm) cam.gust.v = 1.6;
    }
    if (sound) sound.scene(sc);
    items.forEach((it, j) => { const n = where(h.chart, it.k, it.name); it.show = n !== undefined; if (!it.show) return; it.wait = first ? 0 : (j % 8) * .025; it.next = rad(n); it.tone = it.k === "door" ? toneOf(h.chart.palaces[n]) : 0; });
    if (h.best) beam.to = near(beam.x, rad(h.best.n)); ray.to = h.best ? 1 : 0;
    cam.pan.to = Math.sin(sel * 1.7) * 1.2;
    $("#film-when").textContent = `${h.t.getMonth() + 1}月${h.t.getDate()}日　${h.name}　${h.range}`;
    say($("#film-dir"), h.bad ? "宜靜" : `往${h.best.dir}`);
    $("#film-word").textContent = !h.best ? "沒有特別好的方位，先緩一緩" : h.bad ? `先緩一緩，要動就往${h.best.dir}` : `${h.best.door}，${h.best.score >= 3 ? "吉門當令，可以主動" : "平順，準備好再走"}`;
    // 九宮在畫面下面，轉得快時等停下來再換字
    clearTimeout(gridTimer); gridTimer = setTimeout(() => { $("#film-grid-title").textContent = `${h.name}九宮`; $("#film-flags").replaceChildren(...qmFlagBadges(h.chart)); $("#film-pan").href = `qimen-pan.html#t=${+h.t + 1800000}&k=hour`; grid(h); }, first ? 0 : 160);
    CINE.set(sc, first ? CINE.last : null);
  }

  const dc = $("#film-dial"), c = dc.getContext("2d"), skyEl = $(".film-sky"); let painted = "";
  stage(dc, (dt, t, W, H, q, resized) => {
    if (calm) { const key = [sel, W, H, q, up.to, discImg.complete, document.fonts.status, away.to].join(); if (key === painted && !resized) return; painted = key; }
    [dial, up, rise, away, beam, ray].forEach((s) => s.step(dt)); if (idle && t > idle) { up.to = 0; idle = 0; play("settle", { gain: .28, delay: .32, echo: .3 }); }
    items.forEach((it) => { if (it.next != null && (it.wait -= dt) <= 0) { it.a.to = near(it.a.x, it.next); it.next = null; } it.a.step(dt); });
    const sb = skyEl.offsetTop + skyEl.offsetHeight + 8, f = Math.max(0, Math.min(1.05, up.x)), rest = Math.min(W * .56, H * .345, 400), face = Math.max(60, Math.min(W * .485, (H * .98 - sb) / 2, 370)), fy = Math.max(H * .64, sb + face), R = rest + (face - rest) * f, sq = .5 + .5 * f;
    const cx = W / 2, cy = H * .815 + (Math.min(fy, H * .99 - face) - H * .815) * f + H * .5 * rise.x + H * .7 * away.x + (calm ? 0 : Math.sin(t * .7) * 4 * (1 - f)); geo = { cx, cy, R, sq };
    c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, W, H); if (cy - R > H) return; c.translate(cx, cy); c.textAlign = "center"; c.textBaseline = "middle";
    // 影子與厚度
    c.save(); c.scale(1, sq); let g = c.createRadialGradient(0, R * .1, R * .8, 0, R * .1, R * 1.25); g.addColorStop(0, "rgba(4,8,10,.55)"); g.addColorStop(1, "rgba(4,8,10,0)"); c.fillStyle = g; c.beginPath(); c.arc(0, R * .1, R * 1.25, 0, T); c.fill();
    const th = 13 * (1 - Math.min(1, f)); if (th > .5) { c.fillStyle = "#1a1f1c"; c.beginPath(); c.arc(0, th / sq, R * .997, 0, T); c.fill(); c.strokeStyle = "rgba(150,160,145,.35)"; c.lineWidth = 1; c.stroke(); }
    const d = plate(face, q); if (d) c.drawImage(d, -R, -R, R * 2, R * 2); else { c.fillStyle = "#23282a"; c.beginPath(); c.arc(0, 0, R, 0, T); c.fill(); }
    c.fillStyle = "rgba(8,12,13,.34)"; c.beginPath(); c.arc(0, 0, R, 0, T); c.fill();
    // 指向吉方的光
    if (ray.x > .02) { c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, ray.x); g = c.createRadialGradient(0, 0, R * .1, 0, 0, R * 1.12); g.addColorStop(0, "rgba(205,245,225,.05)"); g.addColorStop(.6, "rgba(205,245,225,.36)"); g.addColorStop(1, "rgba(205,245,225,0)"); c.fillStyle = g; const w = .33 + (calm ? 0 : .02 * Math.sin(t * 1.4)); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 1.12, beam.x - w, beam.x + w); c.closePath(); c.fill(); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; }
    const off = -Math.PI / 2 - dial.x * T / 12; c.beginPath(); for (let i = 0; i < 60; i++) { const a = off + i * T / 60 + T / 120, x = Math.cos(a) * R, y = Math.sin(a) * R; c.moveTo(x * .955, y * .955); c.lineTo(x * .985, y * .985); } c.strokeStyle = "rgba(220,226,214,.4)"; c.lineWidth = 1; c.stroke(); c.restore();
    // 刻字：字保持正立，壓一道暗邊像刻進銅裡
    const cut = (s, x, y, col) => { c.fillStyle = "rgba(0,0,0,.75)"; c.fillText(s, x, y + 1.2); c.fillStyle = col; c.fillText(s, x, y); };
    hours.forEach((h, i) => { const a = off + i * T / 12, on = i === sel; c.font = `${on ? 900 : 600} ${R * (on ? .115 : .082)}px "Noto Serif TC", serif`; cut(h.branch, Math.cos(a) * R * .872, Math.sin(a) * R * .872 * sq, on ? "#fff" : h.bad ? "#f0937a" : "#c3c9bd"); });
    const two = (s, a, r, fs, col) => { let w = Math.min(1, Math.max(0, (Math.abs(Math.cos(a)) - .78) / .18)) * Math.min(1, f); w = w * w * (3 - 2 * w); const x = Math.cos(a) * R * r, y = Math.sin(a) * R * r * sq, dx = fs * .52 * Math.cos(w * Math.PI / 2), dy = fs * .56 * Math.sin(w * Math.PI / 2); c.font = `600 ${fs}px "Noto Serif TC", serif`; cut(s[0], x - dx, y - dy, col); cut(s[1] || "", x + dx, y + dy, col); };
    items.forEach((it) => { if (!it.show) return; if (it.k !== "door") { if (f < .3) return; c.globalAlpha = Math.min(1, (f - .3) / .6); } two(it.name, it.a.x, it.r - (it.k === "door" ? .07 * (1 - f) : 0), Math.max(13, R * it.fs / 182), it.k === "door" ? (it.tone > 0 ? "#c9f7de" : it.tone < 0 ? "#f0937a" : "#eef1ea") : it.k === "star" ? "#ccd2c6" : "#a9b3aa"); c.globalAlpha = 1; });
    c.font = `900 ${R * .17}px "Noto Serif TC", serif`; cut(hours[sel].branch, 0, 0, "#eef1ea");
  }, { max: 2 });

  let dirn = 1; const wake = (s = 2.8) => { up.to = 1; idle = performance.now() / 1000 + (calm ? 9 : s); };
  drag(st, { move(dx, e) { wake(); dirn = e.clientY - st.getBoundingClientRect().top > geo.cy + geo.R * geo.sq * .35 ? -1 : 1; dial.x = dial.to = dial.x - dirn * dx / geo.R / (T / 12); dial.v = 0; cam.px.to = Math.max(-2, Math.min(2, cam.px.to - dx * .006)); const i = ((Math.round(dial.x) % 12) + 12) % 12; if (i !== sel) { show(i); if (navigator.vibrate) navigator.vibrate(6); } },
    end(v) { wake(); cam.px.to = 0; dial.to = Math.round(dial.x - dirn * Math.max(-3, Math.min(3, v / 260))); show(dial.to); },
    tap(e) { const r = st.getBoundingClientRect(), x = e.clientX - r.left - geo.cx, y = (e.clientY - r.top - geo.cy) / geo.sq, d = Math.hypot(x, y) / geo.R; if (d < .3) { if (up.to > .5) { up.to = 0; idle = 0; } else wake(5); return; } if (d < .79) { const a = Math.atan2(y, x); enter(hours[sel].chart.palaces[ring.reduce((m, k) => (Math.abs(near(0, a - rad(k))) < Math.abs(near(0, a - rad(m))) ? k : m))], st, hours[sel].t); } else if (d < 1.05) { const i = Math.round((Math.atan2(y, x) + Math.PI / 2) / (T / 12) + dial.x); wake(); dial.to = Math.round(dial.x + near(0, (i - dial.x) * T / 12) / (T / 12)); show(dial.to); } } });
  st.addEventListener("keydown", (e) => { if (e.target !== st) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); wake(); dial.to = Math.round(dial.to) + d; show(dial.to); } else if (e.key === "Enter" && hours[sel].best) enter(hours[sel].best, st, hours[sel].t); });

  // ── 穿過城門：吉門推開走進去，凶門推不開 ──
  const gate = $(".film-gate"), frame = $(".gate-frame"), L = $(".gate-leaf.l"), Rr = $(".gate-leaf.r"), det = $(".film-detail"), out = $(".film-out"), rest = [...document.body.children].filter((n) => !n.matches("script, #scene, .film-gate, .film-detail, .film-out")); let runs = [], seen = 0, token = 0, backTo = null;
  async function enter(p, fromEl, at) {
    if (inside || !p) return; inside = true; backTo = fromEl; const me = ++token, tone = toneOf(p), shut = tone < 0; rest.forEach((n) => { n.inert = true; }); document.body.classList.add("film-inside"); document.documentElement.style.overflow = "hidden"; out.classList.add("on"); cam.fast = true;
    const rows = [p.door && [p.door, QM_DOOR_INFO[p.door][1]], ...p.stars.map((s) => [s, QM_STAR_INFO[s][1]]), p.god && [p.god, QM_GOD_INFO[p.god][1]], ...p.patterns.map((k) => [k.name, k.text])].filter(Boolean), dl = el("dl");
    rows.forEach(([a, b], i) => { const x = el("dt", "in", a), y = el("dd", "in", b); [x, y].forEach((n) => n.style.setProperty("--i", i + 3)); dl.append(x, y); });
    const time = new Date(at), tm = el("p", "in", `${qmTimeLabel(time)}　${qmHourName(time)}`), h = el("h2", "in", p.dir), le = el("p", "lead in", `${p.door || "無門"}，${shut ? "這個方向先避開" : tone > 0 ? "這個方向可以去" : "普通，看你怎麼做"}`), acts = el("div", "actions in", [typeof compassButton === "function" ? compassButton(p.dir, `${p.dir}方`, `指出${p.dir}方`) : null, Object.assign(el("a", "link", "看完整排盤"), { href: `qimen-pan.html#t=${+time + 1800000}&k=hour` })].filter(Boolean));
    tm.style.setProperty("--i", 0); h.style.setProperty("--i", 0); le.style.setProperty("--i", 1); acts.style.setProperty("--i", rows.length + 3); det.firstElementChild.replaceChildren(tm, h, le, dl, acts); det.scrollTop = 0;
    if (!calm) {
      const rate = seen++ ? 1.35 : 1, A = (n, k, o) => { const a = n.animate(k, { fill: "both", ...o }); a.playbackRate = rate; runs.push(a); return a; }; gate.classList.add("on"); if (sound) { sound.gate(shut, rate); if (!shut) setTimeout(() => { if (me === token) sound.muffle(false, 1.6); }, 700 / rate); } away.to = 1; idle = 0; cam.zoom.to = 1.1;
      A(gate, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "cubic-bezier(.3,0,.3,1)" }); let done;
      if (shut) {
        A(frame, [{ transform: "scale(1.22)" }, { transform: "scale(1.02)" }], { duration: 1500, easing: "cubic-bezier(.16,1,.3,1)" });
        [[L, 1], [Rr, -1]].forEach(([n, s]) => A(n, [0, 4, 0, 2.5, 0].map((d) => ({ transform: `rotateY(${s * d}deg)` })), { duration: 700, delay: 620, easing: "cubic-bezier(.3,0,.3,1)" }));
        done = A($(".gate-veil"), [{ opacity: 0 }, { opacity: .55 }], { duration: 600, delay: 1150 });
      } else {
        A(frame, [{ transform: "scale(1.22)", easing: "cubic-bezier(.16,1,.3,1)" }, { transform: "scale(1.02)", offset: .42, easing: "cubic-bezier(.6,0,.6,.6)" }, { transform: "scale(3.1)" }], { duration: 2500 });
        [[L, 1], [Rr, -1]].forEach(([n, s]) => A(n, [{ transform: "rotateY(0)" }, { transform: `rotateY(${s * 97}deg)` }], { duration: 1500, delay: 560, easing: "cubic-bezier(.55,0,.2,1)" }));
        A($(".gate-glow"), [{ opacity: .9 }, { opacity: 0 }], { duration: 1300, delay: 900, easing: "cubic-bezier(.3,0,.3,1)" }); setTimeout(() => { if (me === token) cam.zoom.to = 1.45; }, 1100 / rate);
        done = A(gate, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 1950, fill: "forwards", easing: "cubic-bezier(.3,0,.3,1)" });
      }
      try { await done.finished; } catch { return; }
      if (me !== token) return; if (!shut) gate.classList.remove("on");
    }
    play(shut ? "bad" : "good", { gain: shut ? .5 : .42, echo: .5 }); det.inert = false; det.classList.add("on"); det.focus({ preventScroll: true });
  }
  function leave() {
    if (!inside) return; token++; if (sound) { sound.cut(); sound.muffle(false, .8); } play("gust", { gain: .22, rate: 1.2 });
    const o = getComputedStyle(gate).opacity; det.classList.remove("on"); det.inert = true; out.classList.remove("on"); rest.forEach((n) => { n.inert = false; }); document.body.classList.remove("film-inside"); document.documentElement.style.overflow = ""; away.to = 0; cam.zoom.to = 1; inside = false; setTimeout(() => { if (!inside) cam.fast = false; }, 1500);
    const old = runs; runs = []; const fin = () => { old.forEach((a) => a.cancel()); if (!inside) gate.classList.remove("on"); };
    if (gate.classList.contains("on") && !calm) { const a = gate.animate([{ opacity: o }, { opacity: 0 }], { duration: 450, fill: "both" }); a.onfinish = () => { fin(); a.cancel(); }; } else fin();
    if (backTo && backTo.isConnected) backTo.focus({ preventScroll: true });
  }
  out.addEventListener("click", leave);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) leave(); });
  gate.addEventListener("click", () => { if (sound) sound.cut(); runs.forEach((a) => a.finish()); }); // 不想等就點一下跳過

  // ── 接下來 24 小時最好的時辰 ──
  function reel() {
    const picks = qimenPick(new Date(), "other", null, { days: 1, allDay: true, includeNow: true, limit: 3 }), box = $("#film-picks");
    box.replaceChildren(...(picks.length ? picks.map((x) => {
      const p = x.j.best || x.dirPalace, im = el("img"); im.src = CINE.url(sceneOf(x.t)); im.alt = ""; im.loading = "lazy"; im.decoding = "async";
      const b = el("button", "shot", [im, el("span", null, [document.createTextNode(`${qmTimeLabel(x.t)}　${QM_GRADE[x.j.grade][0]}`), el("b", null, `${qmHourName(x.t)}　往${p.dir}`)])]); b.type = "button"; b.addEventListener("click", () => enter(p, b, x.t)); return b;
    }) : [el("p", "film-none", "接下來 24 小時沒有特別好的時辰，重要的事可以改天，或到擇時擇方挑更多天。")]));
  }

  document.fonts.load('600 18px "Noto Serif TC"', "開休生傷杜景死驚天蓬任衝輔英芮柱心"); document.fonts.load('900 18px "Noto Serif TC"', "子丑寅卯辰巳午未申酉戌亥");
  rise.to = 0; dial.to = 0; if (!calm) idle = performance.now() / 1000 + 3.4;
  reel(); show(0, true);
  addEventListener("load", () => CINE.hasGL && setTimeout(() => CINE.scenes.forEach((n) => CINE.load(n).catch(() => {})), 2500));
  // 換時辰時自動更新（停在首頁不關的情況）
  const refresh = () => { if (inside || qmHourStart(new Date()).getTime() === builtAt) return; build(); reel(); dial.to = 0; show(0, false); };
  setInterval(refresh, 30000); document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
})();
