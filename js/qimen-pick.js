// 奇門擇時擇方：現在往哪走（八方吉凶＋今天每個時辰）、指定事件與日期範圍挑好時辰、加到行事曆。
(() => {
  const root = document.querySelector("#qm-pick");
  if (!root) return;
  const $ = (sel) => document.querySelector(sel);
  const out = $("#result");
  const { mine, meStem } = qmMine();
  const option = (value, text) => Object.assign(el("option", null, text), { value });
  const pad = (n) => String(n).padStart(2, "0");

  // ── 現在往哪走 ──
  let picked = qmHourStart(new Date());
  function dirTile(chart, n) {
    const p = chart.palaces[n];
    if (n === 5) return el("div", "qm-dir center", [el("small", null, qmHourName(picked)), el("b", null, `${pad(picked.getHours())}:00`), el("small", null, `${chart.gz.hour}時`)]);
    const goodDoor = p.door && ["開門", "休門", "生門"].includes(p.door);
    const tone = goodDoor && p.score >= 1 ? "good" : (p.door && QM_DOOR_INFO[p.door][0] < 0) || p.score <= -2 ? "bad" : "";
    const tile = el("button", `qm-dir ${tone}`, [el("b", null, p.dir), el("span", null, p.door || "—"), el("small", null, tone === "good" ? "可以去" : tone === "bad" ? "避開" : "普通")]);
    tile.type = "button";
    tile.setAttribute("aria-label", `${p.dir}方：${p.door || "無門"}，${tone === "good" ? "可以去" : tone === "bad" ? "避開" : "普通"}。點開看詳解`);
    tile.addEventListener("click", () => qmPalaceSheet(chart, p));
    return tile;
  }
  function drawNow() {
    const chart = qimenChart(new Date(picked.getTime() + 1800000));
    const best = qmLucky(chart)[0];
    $("#qm-now-dirs").replaceChildren(...[
      el("div", "qm-dirs", QM_GRID.map((n) => dirTile(chart, n))),
      chart.flags.length ? el("div", "ts-badges", qmFlagBadges(chart)) : null,
      best ? el("p", null, `這個時辰最好的方向：${best.dir}方（${best.door}${best.score >= 3 ? "，條件很好" : ""}）。`) : null,
      best && typeof compassButton === "function" ? compassButton(best.dir, `${qmHourName(picked)}的吉方`) : null,
    ].filter(Boolean));
  }
  function drawToday() {
    const s = qmHourStart(new Date());
    const start = new Date(s.getTime() - Math.floor(((s.getHours() + 1) % 24) / 2) * 7200000); // 從這一天的子時（23 點）起
    const now = qmHourStart(new Date()).getTime();
    $("#qm-today").replaceChildren(...Array.from({ length: 12 }, (_, i) => {
      const t = new Date(start.getTime() + i * 7200000);
      const chart = qimenChart(new Date(t.getTime() + 1800000));
      const best = qmLucky(chart)[0];
      const bad = chart.flags.some((f) => f.tone === "bad");
      const tone = bad ? "bad" : best && best.score >= 3 ? "good" : "";
      const b = el("button", tone, [el("b", null, BRANCHES[i]), el("span", null, `${pad(t.getHours())}`), el("small", null, bad ? "不宜" : best ? best.dir : "")]);
      b.type = "button";
      b.setAttribute("aria-pressed", String(t.getTime() === picked.getTime()));
      b.setAttribute("aria-label", `${BRANCHES[i]}時 ${pad(t.getHours())} 點起${t.getTime() === now ? "（現在）" : ""}：${bad ? chart.flags.filter((f) => f.tone === "bad").map((f) => f.name).join("、") : best ? `吉方${best.dir}` : ""}`);
      b.addEventListener("click", () => {
        picked = t;
        $("#qm-today").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        drawNow();
      });
      return b;
    }));
  }
  drawNow();
  drawToday();

  // ── 幫我挑時辰 ──
  const event = $("#qm-event");
  event.append(...QM_TOPICS.filter(([k]) => k !== "auto").map(([k, label]) => option(k, label)));
  const from = $("#qm-from");
  const today = new Date();
  from.value = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  $("#qm-days").append(...[1, 3, 7, 14, 30].map((d) => option(d, `${d} 天`)));
  $("#qm-days").value = "7";
  const hourOpts = (sel, list, value) => { sel.append(...list.map((h) => option(h, `${pad(h % 24)}:00`))); sel.value = String(value); };
  hourOpts($("#qm-h1"), [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21], 7);
  hourOpts($("#qm-h2"), [5, 7, 9, 11, 13, 15, 17, 19, 21, 23], 21);
  const dirs = new Set();
  $("#qm-dir-filter").append(...["北", "東北", "東", "東南", "南", "西南", "西", "西北"].map((d) => {
    const b = el("button", null, d);
    b.type = "button";
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      if (dirs.has(d)) dirs.delete(d); else dirs.add(d);
      b.classList.toggle("active", dirs.has(d));
      b.setAttribute("aria-pressed", String(dirs.has(d)));
    });
    return b;
  }));

  const topicName = (key) => QM_TOPICS.find(([k]) => k === key)[1];
  function pickItem(x, key, rank) {
    const look = el("a", "link", "看這個時辰的盤");
    look.href = `qimen-pan.html#t=${x.t.getTime() + 1800000}&k=hour`;
    const cal = el("button", null, "加到行事曆");
    cal.type = "button";
    cal.addEventListener("click", () => qmIcs(x.t, x.end, `${topicName(key)}（奇門好時辰）`, `奇門${QM_GRADE[x.j.grade][0]}，往${x.dirPalace.dir}方（${x.dirPalace.door}）。來自觀象。`));
    const compass = typeof compassButton === "function" ? compassButton(x.dirPalace.dir, "這個時辰的吉方", `指出${x.dirPalace.dir}方`) : null;
    return el("div", `qm-pick${rank === 0 ? " best" : ""}`, [
      el("div", "qm-pick-head", [el("b", null, `${qmTimeLabel(x.t).replace(/:\d\d$/, ":00")}–${pad(x.end.getHours())}:00`), el("small", null, `${qmHourName(x.t)}${x.day ? `・${x.day.gz.day}日` : ""}`)]),
      el("div", "ts-badges", [
        rank === 0 ? el("span", "tone good", "最推薦") : null,
        el("span", `tone ${QM_GRADE[x.j.grade][1]}`, QM_GRADE[x.j.grade][0]),
        el("span", "tone neutral", `往${x.dirPalace.dir}（${x.dirPalace.door}）`),
        x.hourInfo && x.hourInfo.good ? el("span", "tone good", "黃道吉時") : null,
        x.dayGood ? el("span", "tone good", `當天宜${(QM_ALMANAC_EVENT[key] || []).find((w) => x.day.yi.includes(w))}`) : null,
      ]),
      el("p", null, x.j.use.kind === "best" ? `最好的門是${x.j.palace.door}，在${x.j.palace.dir}方。` : `代表這件事的${x.j.use.kind === "stem" ? "時干" : x.j.use.name}在${x.j.palace.dir}方，遇${x.j.palace.stars.join("、")}${x.j.palace.door ? `、${x.j.palace.door}` : ""}${x.j.palace.god ? `、${x.j.palace.god}` : ""}。`),
      el("div", "actions", [cal, compass]),
      el("p", null, [look]),
    ]);
  }

  $("#qm-search").addEventListener("click", () => {
    const key = event.value;
    const [y, m, d] = from.value.split("-").map(Number);
    let start = new Date(y, m - 1, d, 0, 0);
    if (Number.isNaN(start.getTime())) start = new Date();
    if (start < new Date()) start = new Date(); // 不挑已經過去的時辰
    const days = Number($("#qm-days").value);
    let h1 = Number($("#qm-h1").value), h2 = Number($("#qm-h2").value);
    if (h2 <= h1) h2 = h1 + 2;
    const picks = qimenPick(start, key, meStem, { days, fromHour: h1, toHour: h2, dirs: dirs.size ? [...dirs] : null, limit: days >= 14 ? 10 : 6, includeNow: false });
    const best = [...picks].sort((a, b) => b.total - a.total)[0];
    const words = QM_ALMANAC_EVENT[key] || [];
    out.replaceChildren(el("section", "card qm-summary no-fold", [
      el("p", "meta", "奇門擇時"),
      el("h2", null, `${topicName(key)}：${days} 天內最好的時辰`),
      el("p", "hint", `${pad(h1)}:00 到 ${pad(h2 % 24)}:00 之間的每個時辰都起一次奇門局，看用神和吉方，再和農民曆比：黃道吉時加分、日破時扣分${words.length ? `，當天忌${words.join("、")}的日子直接排除` : ""}；五不遇時、時干入墓也排除。${dirs.size ? `只留吉方在${[...dirs].join("、")}的時辰。` : ""}${mine ? `以${mine.name}的年命代表你。` : ""}`),
      ...(picks.length ? picks.map((x) => pickItem(x, key, x === best ? 0 : 1)) : [el("p", null, "這段時間沒有夠好的時辰。可以把天數拉長、放寬時段或方向再找一次；急的話挑「平」的時辰，往吉方去、準備充分。")]),
    ]));
    out.hidden = false;
    out.scrollIntoView({ block: "start" });
  });
})();
