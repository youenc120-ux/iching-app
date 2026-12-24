// 奇門問事頁：問一件事 → 選類別 → 起局。排盤與判斷在 qimen-core.js，盤面在 qimen-ui.js。

(() => {
  const root = document.querySelector("#qm-app");
  if (!root) return;
  const $ = (sel) => document.querySelector(sel);
  const out = $("#result");
  let topic = "auto";
  let last = null; // 上一次起局的內容，切換流派時重畫

  $("#topics").append(...QM_TOPICS.map(([key, label]) => {
    const b = el("button", key === topic ? "active" : "", label);
    b.type = "button";
    b.addEventListener("click", () => {
      topic = key;
      $("#topics").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
    });
    return b;
  }));

  const whenInput = $("#qm-when");
  whenInput.value = qmLocalValue(new Date());
  $("#qm-now").addEventListener("click", () => { whenInput.value = qmLocalValue(new Date()); });

  const currentQuestion = () => ($("#question").value || "").trim();
  const currentTopic = (question) => (topic === "auto" ? qmGuessTopic(question) : topic);

  $("#qm-go").addEventListener("click", () => {
    const when = whenInput.value ? new Date(whenInput.value) : new Date();
    const date = Number.isNaN(when.getTime()) ? new Date() : when;
    const question = currentQuestion();
    render(date, currentTopic(question), question);
  });

  $("#qm-week").addEventListener("click", () => {
    const question = currentQuestion();
    renderWeek(currentTopic(question), question);
  });

  const { mine, meStem } = qmMine();
  const meLabel = (chart) => (mine ? `${mine.name}的年命${meStem}` : `日干${chart.dayStemChar}`);
  const topicName = (key) => QM_TOPICS.find(([k]) => k === key)[1];
  const hm = (d) => `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:00`;
  const show = (...cards) => { out.replaceChildren(...cards.filter(Boolean)); out.hidden = false; out.scrollIntoView({ block: "start" }); };

  function pickItem(x, key, question) {
    const look = el("button", null, "看這個時辰的盤");
    look.type = "button";
    look.addEventListener("click", () => render(new Date(x.t.getTime() + 1800000), key, question));
    const cal = el("button", null, "加到行事曆");
    cal.type = "button";
    cal.addEventListener("click", () => qmIcs(x.t, x.end, `${question || topicName(key)}（奇門好時辰）`, `奇門${QM_GRADE[x.j.grade][0]}，吉方${x.dirPalace.dir}（${x.dirPalace.door}）。來自觀象。`));
    return el("div", "qm-pick", [
      el("div", "qm-pick-head", [el("b", null, `${qmTimeLabel(x.t).replace(/:\d\d$/, ":00")}–${String(x.end.getHours()).padStart(2, "0")}:00`), el("small", null, `${qmHourName(x.t)}${x.day ? `・${x.day.gz.day}日` : ""}`)]),
      el("div", "ts-badges", [
        el("span", `tone ${QM_GRADE[x.j.grade][1]}`, QM_GRADE[x.j.grade][0]),
        el("span", "tone neutral", `吉方${x.dirPalace.dir}（${x.dirPalace.door}）`),
        x.hourInfo && x.hourInfo.good ? el("span", "tone good", "黃道吉時") : null,
        x.dayGood ? el("span", "tone good", `當天宜${(QM_ALMANAC_EVENT[key] || []).find((w) => x.day.yi.includes(w))}`) : null,
      ]),
      el("p", null, x.j.use.kind === "best" ? `最好的門是${x.j.palace.door}，在${x.j.palace.dir}方。` : `代表這件事的${x.j.use.name}在${x.j.palace.dir}方，遇${x.j.palace.stars.join("、")}${x.j.palace.god ? `、${x.j.palace.god}` : ""}。`),
      el("div", "actions", [look, cal]),
    ]);
  }

  function renderWeek(key, question) {
    const picks = qimenPick(new Date(), key, meStem, { days: 7 });
    const more = el("a", "link", "想自己選日期、時段、方位？到「奇門擇時擇方」");
    more.href = "qimen-pick.html";
    show(el("section", "card qm-summary no-fold", [
      el("p", "meta", "奇門擇時"),
      question ? el("p", "qm-question", `「${question}」`) : null,
      el("h2", null, `接下來 7 天，${topicName(key)}最好的時辰`),
      el("p", "hint", `把接下來 7 天白天（早上 7 點到晚上 9 點）每個時辰都起一次奇門局，再和農民曆比：黃道吉時加分、日破時扣分${(QM_ALMANAC_EVENT[key] || []).length ? `，農民曆當天忌${QM_ALMANAC_EVENT[key].join("、")}的日子直接排除` : ""}；五不遇時、時干入墓的時辰也排除。${mine ? `以${mine.name}的年命代表你。` : ""}`),
      ...(picks.length ? picks.map((x) => pickItem(x, key, question)) : [el("p", null, "接下來 7 天沒有特別好的時辰。不急的話可以過幾天再查一次；急的話挑「平」的時辰，往吉方去、準備充分。")]),
      el("p", null, [more]),
    ]));
  }

  function render(date, key, question) {
    last = { date, key, question };
    const chart = qimenChart(date);
    const j = qimenJudge(chart, key, meStem);
    const [gradeLabel, gradeTone, gradeLine] = QM_GRADE[j.grade];
    const topicLabel = topicName(key);
    const p = j.palace;
    const doorText = p.door || "中宮無門";
    const usePart = j.use.kind === "best" ? `三吉門裡最好的是${p.door}，在${p.dir}方（${p.name}宮）` : `${j.use.kind === "stem" ? `時干${chart.hourStemChar}` : j.use.name}在${p.dir}方（${p.name}宮）`;
    const best = j.best;
    const hours = qimenBetterHours(date, key, meStem);
    const health = key === "health";

    const summary = el("section", "card qm-summary", [
      el("p", "meta", `${qmTimeLabel(date)}・${chart.gz.year}年 ${chart.gz.month}月 ${chart.gz.day}日 ${chart.gz.hour}時`),
      question ? el("p", "qm-question", `「${question}」`) : null,
      el("h2", null, [el("span", null, `${topicLabel}：`), el("span", `tone ${gradeTone}`, gradeLabel)]),
      el("p", "qm-oneline", `${gradeLine}。${usePart}，遇${[...p.stars, p.god, key === "travel" ? null : doorText].filter((x) => x && x !== j.use.name).join("、")}。`),
      el("div", "ts-badges", [
        best ? el("span", "tone good", `吉方：${best.dir}（${best.door}）`) : null,
        hours.length ? el("span", "tone good", `好時辰：${hours.map((h) => qmHourName(h.t)).join("、")}`) : el("span", "tone neutral", "接下來一天沒有更好的時辰"),
        ...qmFlagBadges(chart),
      ]),
      best && typeof compassButton === "function" ? compassButton(best.dir, "這個時辰的吉方") : null,
    ]);

    const useLines = [
      `${j.use.why}。${usePart}。`,
      p.door ? `${p.door}${p.doorState ? `（${p.doorState}）` : ""}：${QM_DOOR_INFO[p.door][1]}` : "這一宮在中五，飛盤的中宮沒有門。",
      ...p.stars.map((s) => `${s}${p.starState ? `（${p.starState}）` : ""}：${QM_STAR_INFO[s][1]}`),
      p.god ? `${p.god}：${QM_GOD_INFO[p.god][1]}` : "",
      ...p.patterns.map((x) => `${x.name}（天盤${x.heaven}加地盤${x.earth}）：${x.text}`),
      ...p.notes.map((n) => n.text),
    ].filter(Boolean);
    const parts = [
      ["結論", `${topicLabel}：${gradeLabel}。${gradeLine}。`],
      ["用神", useLines.join("\n")],
      health ? ["病情與醫生", j.health.notes.join("\n")] : null,
      !health && j.relation.text ? ["你和這件事", `你是${meLabel(chart)}，在${j.me.dir}方（${j.me.name}宮）。${j.relation.text}`] : null,
      best ? ["往哪個方向", `這個時辰最好的方位是${best.dir}方（${best.name}宮）：${best.door}、${best.stars.join("、")}${best.god ? `、${best.god}` : ""}。要出門、談事、面試，可以往這個方向，或坐在面向這個方向的位置。`] : null,
      ["什麼時候", hours.length ? `接下來一天比較好的時辰：${hours.map((h) => `${hm(h.t)} 起的${qmHourName(h.t)}（${QM_GRADE[h.j.grade][0]}）`).join("、")}。可以把重要的事排在這些時段。` : "接下來一天的時辰都沒有比現在更好，事情不急的話可以改天再看。"],
      chart.flags.length ? ["整盤", chart.flags.map((f) => `${f.name}：${f.text}`).join("\n")] : null,
      ["具體建議", qmAdvice(j, key).join("\n")],
    ].filter(Boolean);
    const reading = el("section", "card reading-card no-fold", [
      el("h2", null, "解讀"),
      ...parts.map(([title, text]) => el("div", "reading-part", [el("h5", null, title), el("p", null, text)])),
    ]);

    const head = qmHeadText(chart);
    const panLink = el("a", "link", "在排盤頁打開這張盤");
    panLink.href = `qimen-pan.html#t=${date.getTime()}`;
    const board = el("section", "card no-fold", [
      el("h2", null, "奇門盤"),
      el("div", "qm-head", [el("b", null, head.pillars), el("span", null, `${head.ju}・${head.method}`), el("span", null, head.lead)]),
      qmBoard(chart, { use: p.n, me: j.mePalace }),
      qmBoardLegend(),
      el("p", "hint", `標「用」的是用神，「你」是${mine ? "你的年命（出生年的天干）" : "日干"}所在。`),
      el("details", "qm-method-box", [el("summary", null, "切換流派（拆補／置閏、轉盤／飛盤）"), qmMethodControls(() => last && render(last.date, last.key, last.question))]),
      el("p", null, [panLink]),
    ]);

    const basis = el("section", "card", [
      el("h2", null, "依據與限制"),
      el("p", null, `時家奇門，${head.method}。${chart.method.ju === "zhirun" ? "置閏法：上元符頭每 15 天接一個節氣，到芒種、大雪時若符頭超前節氣 9 天以上就重用一次（閏奇）。" : "拆補法：節氣用實際交節時刻，上中下元看符頭（甲、己日）的地支。"}${chart.method.pan === "fei" ? "飛盤：九星、九神依洛書數序飛佈，中五也有星、有神。" : "轉盤：值符隨時干、值使隨時辰沿外八宮轉，中五寄坤二。"}`),
      el("p", null, "吉凶看八門、九星（含旺衰）、八神、十干克應，加上門迫門制、擊刑、三奇入墓與得使、空亡，再看用神宮和你的宮五行生剋。整盤有伏吟、反吟、五不遇時、時干入墓會另外提醒。"),
      el("p", null, "奇門流派很多，十干克應的名稱各書也略有不同。分數是本站把傳統吉凶換成加減分，只能當參考。"),
    ]);

    const mineCard = mine ? personalCard(mine, [
      personalElementNote(mine, p.element, `用神落在${p.name}宮，`),
      best && key !== "travel" && best.n !== p.n ? personalElementNote(mine, best.element, `吉方${best.dir}是${best.name}宮，`) : null,
      personalDayNote(mine, date),
    ].filter(Boolean)) : null;
    show(summary, reading, mineCard, board, basis);
  }

  function qmAdvice(j, key) {
    const list = [];
    const p = j.palace;
    if (j.grade === "bad") list.push("這個時辰不利，不急的事改到上面列的好時辰再做；非做不可，就往吉方去、多做準備、留好退路。");
    else if (j.grade === "flat") list.push("時機普通，成敗看準備。把細節想清楚再行動。");
    else list.push("時機不錯，可以主動推進。");
    if (j.chart.flags.some((f) => f.name === "五不遇時")) list.push("這個時辰是五不遇時，傳統上重要的事一律避開。");
    if (p.empty) list.push("用神逢空亡：現在談的事容易落空，或要等一段時間才兌現，不要把話說死。");
    if (p.god === "玄武" || p.heaven.includes("庚")) list.push("防小人、防被騙：重要的事留書面紀錄。");
    if (p.god === "螣蛇") list.push("消息可能反覆或不實，多確認一次再相信。");
    if (p.god === "白虎") list.push("避免衝突，有爭執時先退一步。");
    if (p.doorRel === "迫") list.push("用神的門被宮剋（門迫）：事情推起來吃力，別硬來。");
    if (key === "money" && p.door && QM_DOOR_INFO[p.door][0] < 0) list.push("生門落在不好的組合，投資、借貸先保守。");
    if (key === "love") list.push(p.score > 0 ? "適合表白、約會、談下一步。" : "感情的事先溝通、少試探，不急著逼對方表態。");
    if (key === "study") list.push("考試、交件把資料再檢查一遍，文書最怕小錯。");
    if (key === "health") list.push("身體的事以醫生的診斷為準，奇門只能參考時機和方位。");
    if (j.best && (key === "money" || key === "work" || key === "other")) list.push(`要談事、見人，可以約在${j.best.dir}方的地點，或坐在面向${j.best.dir}的位置。`);
    if (j.best && key === "travel") list.push(`出門往${j.best.dir}方最順；要往凶門（死、驚、傷）所在的方向，就提早出發、多留時間。`);
    if (p.horse) list.push("用神遇馬星：事情變化快，有消息要馬上回應。");
    return list;
  }

  // 從首頁「想問什麼？」帶過來的問題：猜類別
  const asked = new URLSearchParams(location.search).get("q") || (() => { try { return new URLSearchParams(location.search).get("from") === "ask" ? sessionStorage.getItem("ask-q") : ""; } catch { return ""; } })();
  if (asked) {
    const guess = qmGuessTopic(asked);
    topic = guess;
    $("#topics").querySelectorAll("button").forEach((b, i) => b.classList.toggle("active", QM_TOPICS[i][0] === guess));
  }
})();
