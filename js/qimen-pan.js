// 奇門排盤頁：時盤、日盤、月盤、年盤，任選時間、前後翻、切換流派。
(() => {
  const root = document.querySelector("#qm-pan");
  if (!root) return;
  const $ = (sel) => document.querySelector(sel);
  const out = $("#result");
  const whenInput = $("#qm-when");
  let kind = "hour";

  // 網址的 #t=時間&k=盤別（方便分享同一張盤；不含個人資料）
  const hash = new URLSearchParams(location.hash.slice(1));
  const t0 = Number(hash.get("t"));
  if (["hour", "day", "month", "year"].includes(hash.get("k"))) kind = hash.get("k");
  whenInput.value = qmLocalValue(Number.isFinite(t0) && t0 > 0 ? new Date(t0) : new Date());

  const tabs = $("#qm-kinds");
  tabs.append(...Object.entries(QM_KIND_LABEL).map(([k, label]) => {
    const b = el("button", `tab${k === kind ? " active" : ""}`, label);
    b.type = "button";
    b.setAttribute("aria-pressed", String(k === kind));
    b.addEventListener("click", () => {
      kind = k;
      tabs.querySelectorAll("button").forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      draw();
    });
    return b;
  }));

  const current = () => { const d = new Date(whenInput.value); return Number.isNaN(d.getTime()) ? new Date() : d; };
  const setDate = (d) => { whenInput.value = qmLocalValue(d); draw(); };

  // 換月以「節」為界（立春、驚蟄、清明……），QM_TERMS 裡的單數位置
  function monthStep(d, dir) {
    const y = d.getFullYear();
    const jie = qmTermsBetween(y - 1, y + 1).filter((t) => t.index % 2 === 1);
    const i = jie.findIndex((t) => t.time > d.getTime()); // 下一個節
    const target = dir > 0 ? jie[i] : jie[i - 2];
    const x = new Date(target.time);
    x.setDate(x.getDate() + 1);
    x.setHours(12, 0, 0, 0);
    return x;
  }
  function step(dir) {
    const d = current();
    if (kind === "hour") d.setHours(d.getHours() + 2 * dir);
    else if (kind === "day") d.setDate(d.getDate() + dir);
    else if (kind === "month") return setDate(monthStep(d, dir));
    else d.setFullYear(d.getFullYear() + dir);
    setDate(d);
  }
  $("#qm-prev").addEventListener("click", () => step(-1));
  $("#qm-next").addEventListener("click", () => step(1));
  $("#qm-now").addEventListener("click", () => setDate(new Date()));
  whenInput.addEventListener("change", draw);

  const STEP_LABEL = { hour: "個時辰", day: "天", month: "個月", year: "年" };
  const KIND_NOTE = {
    hour: "時盤（時家奇門）每兩小時一局，用來問事、擇時、看方位，最常用。",
    day: "日盤（日家奇門）每天一局，看一整天的大方向，適合挑日子、看當天哪個方位好。冬至後起陽遁、夏至後起陰遁。",
    month: "月盤（月家奇門）每個月一局，看一個月的趨勢。全年陰遁，以年的符頭定上中下元。",
    year: "年盤（年家奇門）每年一局，看一整年的大環境與方位。全年陰遁，六十年一元（1984 到 2043 是下元陰七局）。",
  };

  function draw() {
    const d = current();
    const chart = qimenChart(d, { kind });
    const head = qmHeadText(chart);
    $("#qm-prev").textContent = `‹ 前一${STEP_LABEL[kind]}`;
    $("#qm-next").textContent = `後一${STEP_LABEL[kind]} ›`;
    history.replaceState(null, "", `#t=${d.getTime()}&k=${kind}`);
    const board = el("section", "card no-fold", [
      el("div", "qm-head", [el("b", null, head.pillars), el("span", null, `${head.ju}・${head.method}`), el("span", null, head.lead)]),
      chart.flags.length ? el("div", "ts-badges", qmFlagBadges(chart)) : null,
      qmBoard(chart, { me: chart.mePalace }),
      qmBoardLegend(),
      el("p", "hint", `「你」標的是日干${chart.stems.day}所在的宮。${KIND_NOTE[kind]}`),
    ]);
    const notes = el("section", "card no-fold", [el("h2", null, "整盤重點"), qmHighlightList(chart)]);
    const method = el("section", "card", [el("h2", null, "流派"), qmMethodControls(draw, { noJu: kind !== "hour" })]);
    out.replaceChildren(board, notes, method);
    out.hidden = false;
  }
  draw();
})();
