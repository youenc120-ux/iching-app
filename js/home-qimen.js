// 首頁的奇門區（方案 C）：此刻的九宮盤、此刻與今日吉方、接下來 24 小時最好的時辰。
// 需要 qimen-core.js、qimen-ui.js、almanac.js、compass.js。
(() => {
  const boardBox = document.querySelector("#qm-now");
  const bestBox = document.querySelector("#qm-best");
  if (!boardBox || typeof qimenChart !== "function") return;
  const pad = (n) => String(n).padStart(2, "0");
  const link = (text, href) => Object.assign(el("a", "link", text), { href });

  function draw() {
    const now = new Date();
    const hourStart = qmHourStart(now);
    const end = new Date(hourStart.getTime() + 7200000);
    const chart = qimenChart(new Date(hourStart.getTime() + 1800000));
    const best = qmLucky(chart)[0];
    const dayChart = qimenChart(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12), { kind: "day" });
    const dayBest = qmLucky(dayChart)[0];
    const head = qmHeadText(chart);
    boardBox.replaceChildren(...[
      el("div", "qm-home-head", [
        el("h2", null, `此刻的奇門盤・${qmHourName(hourStart)}`),
        el("span", null, `${pad(hourStart.getHours())}:00–${pad(end.getHours())}:00`),
      ]),
      el("p", "hint qm-home-ju", `${head.ju}・值符${chart.leadStar}・值使${chart.leadDoor}`),
      qmBoard(chart, { me: chart.mePalace }),
      el("div", "ts-badges", [
        best ? el("span", "tone good", `此刻吉方 ${best.dir}（${best.door}）`) : null,
        dayBest ? el("span", "tone neutral", `今日吉方 ${dayBest.dir}（日盤）`) : null,
        ...qmFlagBadges(chart),
      ]),
      el("div", "qm-home-actions", [
        best && typeof compassButton === "function" ? compassButton(best.dir, "此刻的吉方", `指出${best.dir}方`) : null,
        link("看完整排盤 ›", `qimen-pan.html#t=${hourStart.getTime() + 1800000}&k=hour`),
      ]),
    ].filter(Boolean));

    if (!bestBox) return;
    const picks = qimenPick(now, "other", null, { days: 1, allDay: true, includeNow: true, limit: 3 });
    const rows = picks.map((x) => {
      const a = el("a", "qm-home-hour", [
        el("b", null, `${qmHourName(x.t)} ${pad(x.t.getHours())}:00`),
        el("span", null, x.t.getDate() !== now.getDate() && x.t.getHours() !== 23 ? "明天" : ""),
        el("span", `tone ${QM_GRADE[x.j.grade][1]}`, QM_GRADE[x.j.grade][0]),
        el("span", "qm-home-dir", `往${(x.j.best || x.dirPalace).dir}`),
      ]);
      a.href = `qimen-pan.html#t=${x.t.getTime() + 1800000}&k=hour`;
      return a;
    });
    bestBox.replaceChildren(...[
      el("h2", null, "接下來 24 小時最好的時辰"),
      rows.length ? el("div", "qm-home-hours", rows) : el("p", null, "接下來 24 小時沒有特別好的時辰，重要的事可以改天，或到擇時擇方挑更多天。"),
      el("p", "hint", "依奇門盤的吉門、吉格與農民曆的黃道吉時綜合挑選；五不遇時、日破時已排除。"),
      link("幫我挑某件事的好時辰 ›", "qimen-pick.html"),
    ]);
  }
  draw();
  // 換時辰時自動更新（停在首頁不關的情況）
  const msToNext = () => qmHourStart(new Date()).getTime() + 7200000 - Date.now() + 2000;
  const tick = () => setTimeout(() => { draw(); tick(); }, msToNext());
  tick();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) draw(); });
})();
