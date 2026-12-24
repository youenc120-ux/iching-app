// 奇門盤的共用畫面：九宮格、點一宮跳出的詳解、流派切換、盤頭資訊。
// 需要 qimen-core.js、birth.js（el）。

const QM_GRID = [4, 9, 2, 3, 5, 7, 8, 1, 6]; // 上南下北、左東右西
const qmTone = (score) => (score >= 3 ? "good" : score <= -2 ? "bad" : "");
const qmToneOf = (info) => (info > 0 ? "good" : info < 0 ? "bad" : "");

// 九宮格。opts：use（用神宮）、me（你的宮）、marks（{宮: [標籤]}）、onPick（點一宮）
function qmBoard(chart, opts = {}) {
  const cells = QM_GRID.map((n) => {
    const p = chart.palaces[n];
    if (n === 5 && chart.pan !== "fei") {
      return el("div", "qm-cell center", [el("small", "qm-where", "中五"), el("b", "qm-stem earth", chart.earth[5]), el("small", null, "寄坤二")]);
    }
    const tags = [];
    if (opts.use === n) tags.push(el("span", "qm-tag use", "用"));
    if (opts.me === n) tags.push(el("span", "qm-tag me", "你"));
    (opts.marks && opts.marks[n] || []).forEach((t) => tags.push(el("span", "qm-tag me", t)));
    if (p.empty) tags.push(el("span", "qm-tag", "空"));
    if (p.horse) tags.push(el("span", "qm-tag", "馬"));
    const starName = p.stars.length > 1 ? "芮禽" : (p.stars[0] || "").replace("天", "");
    const cell = el("button", `qm-cell ${qmTone(p.score)}${opts.use === n ? " use" : ""}`, [
      el("div", "qm-cell-top", [p.god ? el("span", `qm-god ${qmToneOf(QM_GOD_INFO[p.god][0])}`, p.god) : el("span"), el("span", "qm-tags", tags)]),
      el("div", "qm-cell-mid", [el("span", "qm-star", [`天${starName}`, p.starState ? el("small", "qm-state", p.starState) : null]), el("b", "qm-stem", p.heaven.join(""))]),
      el("div", "qm-cell-low", [p.door ? el("span", `qm-door ${qmToneOf(QM_DOOR_INFO[p.door][0])}`, [p.door, p.doorState ? el("small", "qm-state", p.doorState) : null]) : el("span", "qm-door", "—"), el("span", "qm-stem earth", p.earths.join(""))]),
      el("small", "qm-where", `${p.name}${QM_NUM[n]}・${p.dir}`),
      p.hidden ? el("small", "qm-hidden", `暗${p.hidden}`) : null,
    ]);
    cell.type = "button";
    cell.setAttribute("aria-label", `${p.name}${QM_NUM[n]}宮，${p.dir}方：${p.god || ""}、${p.stars.join("")}、${p.door || "無門"}，天盤${p.heaven.join("")}、地盤${p.earths.join("")}。點開看詳解`);
    cell.addEventListener("click", () => (opts.onPick || qmPalaceSheet)(chart, p));
    return cell;
  });
  return el("div", `qm-board${chart.pan === "fei" ? " fei" : ""}`, cells);
}

const qmBoardLegend = () => el("p", "hint", "上南下北、左東右西（傳統方位圖）。每格由上到下：八神、九星與天盤干、八門與地盤干，右下角小字是暗干；星和門旁邊的小字是旺衰。點任何一格看詳解。");

// 點一宮：完整說明
function qmPalaceSheet(chart, p) {
  const rows = [];
  const row = (title, body) => rows.push(el("div", "qm-sheet-row", [el("h4", null, title), ...(Array.isArray(body) ? body : [body]).filter(Boolean).map((t) => (typeof t === "string" ? el("p", null, t) : t))]));
  p.stars.forEach((s) => row(`九星：${s}${p.starState ? `（${p.starState}）` : ""}`, [`${QM_STAR_INFO[s][0] > 0 ? "吉星" : QM_STAR_INFO[s][0] < 0 ? "凶星" : "中性"}，${QM_STAR_INFO[s][1]}。`, p.starState ? `此時${QM_STATE_TEXT[p.starState]}。${QM_STAR_INFO[s][0] < 0 && "囚廢".includes(p.starState) ? "凶星失令，壞處打折。" : QM_STAR_INFO[s][0] < 0 && "旺相".includes(p.starState) ? "凶星得令，要特別小心。" : QM_STAR_INFO[s][0] > 0 && "旺相".includes(p.starState) ? "吉星得令，助力更大。" : ""}` : ""]));
  if (p.door) {
    const rel = { 迫: "門剋宮（門迫）：門的力量受壓，吉門打折、凶門更凶", 制: "宮剋門（門制）：吉門受制難全、凶門發作不起來", 門生宮: "門生宮：門的力量洩到宮裡", 宮生門: "宮生門：門得到宮的幫助，力量加強", 比和: "門宮五行相同：平穩" }[p.doorRel];
    row(`八門：${p.door}${p.doorState ? `（${p.doorState}）` : ""}`, [`${QM_DOOR_INFO[p.door][0] > 0 ? "吉門" : QM_DOOR_INFO[p.door][0] < 0 ? "凶門" : "中平之門"}，${QM_DOOR_INFO[p.door][1]}。`, rel]);
  } else row("八門", "這一宮沒有門（飛盤的中宮不入門）。");
  if (p.god) row(`${chart.pan === "fei" ? "九神" : "八神"}：${p.god}`, `${QM_GOD_INFO[p.god][1]}。`);
  row("天干", [`天盤${p.heaven.join("、")}，地盤${p.earths.join("、")}${p.hidden ? `，暗干${p.hidden}` : ""}。`, "天盤是此刻轉來的力量，地盤是這個方位原本的底子，暗干是檯面下的因素。"]);
  if (p.patterns.length) row("十干克應", p.patterns.map((x) => el("p", null, [el("span", `tone ${x.score > 0 ? "good" : x.score < 0 ? "bad" : "neutral"}`, x.name), ` 天盤${x.heaven}加地盤${x.earth}：${x.text}。`])));
  if (p.notes.length) row("其他", p.notes.map((x) => el("p", null, [el("span", `tone ${x.tone}`, x.text.split("：")[0]), ` ${x.text.split("：").slice(1).join("：")}`])));
  const verdict = p.score >= 3 ? ["吉", "good"] : p.score <= -2 ? ["凶", "bad"] : ["平", "neutral"];
  const close = el("button", "primary", "關閉");
  close.type = "button";
  const dialog = el("dialog", "card-dialog qm-sheet", [
    el("p", "meta", `${QM_KIND_LABEL[chart.kind]}・${chart.pillar}`),
    el("h3", null, `${p.name}${QM_NUM[p.n]}宮・${p.dir}方・${p.element}`),
    el("p", "qm-sheet-verdict", [el("span", `tone ${verdict[1]}`, verdict[0]), ` 這一宮的條件整體${verdict[0] === "吉" ? "不錯" : verdict[0] === "凶" ? "偏差" : "普通"}（本站分數 ${p.score}）。`]),
    ...rows,
    typeof compassButton === "function" && p.n !== 5 ? el("div", "actions", [compassButton(p.dir, `${p.name}宮`)]) : null,
    el("div", "actions", [close]),
  ]);
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => dialog.remove());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  document.body.append(dialog);
  dialog.showModal(); dialog.scrollTop = 0;
}

// 盤頭：四柱、節氣、局、值符值使、旬空馬星
function qmHeadText(chart) {
  const g = chart.gz;
  const ju = `${chart.yang ? "陽" : "陰"}遁${QM_NUM[chart.ju]}局`;
  const src = chart.kind === "hour" ? `${chart.termName}${chart.yuanName}元${chart.leap ? "（閏奇）" : ""}${chart.chaojie ? `・${chart.chaojie}` : ""}`
    : chart.kind === "day" ? `${chart.termName}${chart.yuanName}元`
    : chart.kind === "month" ? `${chart.fuTou}符頭・${chart.yuanName}元`
    : `${chart.startYear} 年起${chart.yuanName}元`;
  return {
    pillars: `${g.year}年 ${g.month}月 ${g.day}日 ${g.hour}時`,
    ju: `${QM_KIND_LABEL[chart.kind]}・${ju}（${src}）`,
    lead: `${chart.xunName}旬・值符${chart.leadStar}・值使${chart.leadDoor}・旬空${chart.emptyBranches.join("")}・馬星${chart.horseBranch}`,
    method: chart.kind === "hour" ? `${QM_METHOD_LABEL[chart.method.ju]}・${QM_METHOD_LABEL[chart.method.pan]}` : QM_METHOD_LABEL[chart.method.pan],
  };
}

// 流派切換：拆補／置閏、轉盤／飛盤。改了就存起來並呼叫 onChange
function qmMethodControls(onChange, opts = {}) {
  const m = qmMethod();
  const seg = (label, key, options) => {
    const buttons = options.map(([value, text]) => {
      const b = el("button", null, text);
      b.type = "button";
      b.setAttribute("aria-pressed", String(m[key] === value));
      b.addEventListener("click", () => {
        qmSetMethod({ [key]: value });
        buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        onChange && onChange(qmMethod());
      });
      return b;
    });
    return el("div", "seg-row", [el("span", "seg-label", label), el("div", "seg", buttons)]);
  };
  return el("div", "qm-method", [
    opts.noJu ? null : seg("定局", "ju", [["chaibu", "拆補法"], ["zhirun", "置閏法"]]),
    seg("排盤", "pan", [["zhuan", "轉盤"], ["fei", "飛盤"]]),
    opts.hint === false ? null : el("p", "hint", "台灣最常見的是拆補法＋轉盤（預設）。要和其他排盤軟體或老師的盤對照，就切成一樣的流派。選擇會記住，所有奇門頁面都用同一個設定。"),
  ]);
}

// 整盤的特殊格局徽章
const qmFlagBadges = (chart) => chart.flags.map((f) => el("span", `tone ${f.tone}`, f.name));

// datetime-local 輸入框的值
const qmLocalValue = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
const qmTimeLabel = (d) => `${d.getMonth() + 1}/${d.getDate()}（${"日一二三四五六"[d.getDay()]}）${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

// 加到行事曆：產生 .ics 檔（手機會用行事曆打開），提前 30 分鐘提醒
function qmIcs(start, end, title, description) {
  const z = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const uid = `${start.getTime()}-${Math.random().toString(36).slice(2)}@guanxiang`;
  const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//guanxiang//qimen//ZH", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:${uid}`, `DTSTAMP:${z(new Date())}`,
    `DTSTART:${z(start)}`, `DTEND:${z(end)}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(description)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "TRIGGER:-PT30M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const blob = new Blob([text], { type: "text/calendar;charset=utf-8" });
  const a = el("a");
  a.href = URL.createObjectURL(blob);
  a.download = `奇門好時辰-${start.getMonth() + 1}${String(start.getDate()).padStart(2, "0")}-${String(start.getHours()).padStart(2, "0")}.ics`;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// 有存出生資料：用年命（出生年的天干，甲則看所在旬的旬首儀）代表問事者
function qmMine() {
  const mine = typeof personalContext === "function" ? personalContext() : null;
  if (!mine) return { mine: null, meStem: null };
  const y = mine.chart.gz.yearIndex;
  return { mine, meStem: y % 10 === 0 ? QM_XUN_YI[Math.floor(y / 10)] : STEMS[y % 10] };
}

// 整盤重點：給排盤頁用的條列
function qmHighlights(chart) {
  const P = (n) => chart.palaces[n];
  const all = chart.order.map(P);
  const out = [];
  const lucky = qmLucky(chart);
  if (lucky.length) out.push({ tone: "good", title: "三吉門", text: lucky.map((p) => `${p.door}在${p.dir}方（${p.name}宮，${p.score >= 3 ? "條件好" : p.score <= -2 ? "條件差" : "普通"}）`).join("；") });
  const zf = P(chart.target);
  out.push({ tone: "neutral", title: "值符・值使", text: `值符${chart.leadStar}飛到${zf.dir}方${zf.name}宮，代表貴人與主事者；值使${chart.leadDoor}落在${P(chart.doorAt).dir}方${P(chart.doorAt).name}宮，代表事情執行的方向。` });
  const who = [["year", "年干"], ["month", "月干"], ["day", "日干"], ["hour", "時干"]].map(([k, label]) => {
    const n = chart.stemPalace(chart.stems[k]);
    return n ? `${label}${chart.stems[k]}在${P(n).name}宮` : null;
  }).filter(Boolean);
  out.push({ tone: "neutral", title: "四柱天干", text: `${who.join("、")}。日干代表自己（問事者），時干代表所問的事。` });
  const good = all.flatMap((p) => p.patterns.filter((x) => x.score >= 2).map((x) => `${x.name}（${p.dir}方${p.name}宮）`));
  const bad = all.flatMap((p) => p.patterns.filter((x) => x.score <= -2).map((x) => `${x.name}（${p.dir}方${p.name}宮）`));
  if (good.length) out.push({ tone: "good", title: "吉格", text: good.join("、") });
  if (bad.length) out.push({ tone: "bad", title: "凶格", text: bad.join("、") });
  const special = all.flatMap((p) => p.notes.filter((x) => /擊刑|入墓|玉女|門迫/.test(x.text)).map((x) => `${p.name}宮：${x.text.split("：")[0]}`));
  if (special.length) out.push({ tone: "caution", title: "門迫・擊刑・入墓", text: special.join("、") });
  chart.flags.forEach((f) => out.push({ tone: f.tone, title: f.name, text: f.text }));
  return out;
}
const qmHighlightList = (chart) => el("div", "qm-highlights", qmHighlights(chart).map((h) => el("div", "reading-part", [el("h5", null, [el("span", `tone ${h.tone}`, h.title)]), el("p", null, h.text)])));
