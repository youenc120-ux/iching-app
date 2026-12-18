// 奇門命盤：用出生時刻起時家奇門盤，日干代表本人，看個性、事業、財運、婚姻、健康、六親；再用年家、月家盤看流年流月。
(() => {
  const form = document.querySelector("#birth-form");
  if (!form || !document.querySelector("#qm-ming")) return;
  const out = document.querySelector("#result");
  let lastBirth = null;

  function natalChart(birth) {
    const c = birth.clock || birth;
    const date = new Date(c.year, c.month - 1, c.day, c.hour, c.minute);
    return qimenChart(date, { kind: "hour", instant: birthInstant(birth) });
  }

  // 代表本人的天干：日干（甲日看旬首儀）
  function fortuneStrip(stem, label) {
    const now = new Date();
    const cells = [];
    let d = new Date(now.getFullYear(), now.getMonth(), 15, 12);
    for (let i = 0; i < 12; i++) {
      const chart = qimenChart(d, { kind: "month" });
      const f = qmStemFortune(chart, stem);
      const tone = f ? (f.grade === "good" || f.grade === "fair" ? "good" : f.grade === "bad" ? "bad" : "") : "";
      cells.push(el("div", tone, [el("small", null, `${d.getFullYear() % 100}/${d.getMonth() + 1}`), el("b", null, chart.gz.month), el("small", null, f ? QM_GRADE[f.grade][0] : "—")]));
      d = new Date(d.getFullYear(), d.getMonth() + 1, 15, 12);
    }
    return el("div", "qm-month-strip", cells);
  }

  function yearText(year, stem) {
    const chart = qimenChart(new Date(year, 5, 15, 12), { kind: "year" });
    const f = qmStemFortune(chart, stem);
    if (!f) return { chart, text: `${year}（${chart.gz.year}年）：找不到日干，略過。`, grade: "flat" };
    const p = f.palace;
    const lucky = qmLucky(chart)[0];
    const parts = [
      `${year}（${chart.gz.year}年，年家${chart.yang ? "陽" : "陰"}遁${QM_NUM[chart.ju]}局）：你的日干${stem}落在${p.dir}方${p.name}宮，遇${p.stars.join("、")}${p.door ? `、${p.door}` : ""}${p.god ? `、${p.god}` : ""}，整體${QM_GRADE[f.grade][0]}。`,
      p.door ? QM_DOOR_INFO[p.door][1].replace(/^/, `${p.door}主`) + "。" : "",
      ...p.patterns.map((x) => `${x.name}：${x.text}。`),
      p.empty ? "落空亡：這一年想做的事容易落空或延後，別把話說太滿。" : "",
      p.horse ? "遇馬星：這一年變動多，適合搬家、換環境、出差。" : "",
      lucky ? `這一年大環境的吉方在${lucky.dir}（${lucky.door}）。` : "",
    ].filter(Boolean);
    return { chart, text: parts.join(""), grade: f.grade };
  }

  function render(birth) {
    lastBirth = birth;
    const chart = natalChart(birth);
    const natal = qmNatal(chart, birth.gender);
    const head = qmHeadText(chart);
    const name = birth.name || "你";
    const meStem = chart.stems.day;
    const marks = {};
    [["year", "年"], ["month", "月"], ["hour", "時"]].forEach(([k, label]) => {
      const n = chart.stemPalace(chart.stems[k]);
      if (n) (marks[n] = marks[n] || []).push(label);
    });

    const summary = el("section", "card qm-summary", [
      el("p", "meta", `${birthLabel(birth)}・${head.pillars}`),
      el("h2", null, `${name}的奇門命盤`),
      el("p", "qm-oneline", natal.sections[0].text.split("\n")[0]),
      el("div", "ts-badges", natal.sections.filter((s) => s.key !== "kin" && s.key !== "dir").map((s) => el("span", `tone ${s.tone}`, `${s.short}${s.tone === "good" ? "佳" : s.tone === "bad" ? "要留意" : "平"}`))),
    ]);
    const reading = el("section", "card reading-card no-fold", [
      el("h2", null, "命盤解讀"),
      ...natal.sections.map((s) => el("div", "reading-part", [el("h5", null, s.title), el("p", null, s.text)])),
    ]);

    const thisYear = new Date().getFullYear();
    const years = [thisYear, thisYear + 1].map((y) => yearText(y, meStem));
    const flow = el("section", "card no-fold", [
      el("h2", null, "流年・流月"),
      el("p", "hint", `用年家奇門（每年一局）和月家奇門（每月一局），看你的日干${meStem}落在哪一宮、條件好不好。`),
      ...years.map((y) => el("div", "reading-part", [el("h5", null, [el("span", null, `${y.chart.gz.year}年 `), el("span", `tone ${QM_GRADE[y.grade][1]}`, QM_GRADE[y.grade][0])]), el("p", null, y.text)])),
      el("h3", "qm-section-title", "接下來 12 個月"),
      fortuneStrip(meStem),
      el("p", "hint", "綠色是條件好的月份，適合推進重要的事；紅色的月份宜守。月份以節氣（立春、驚蟄……）為界，表上標的是那個月的 15 日。"),
    ]);

    const board = el("section", "card no-fold", [
      el("h2", null, "出生時的奇門盤"),
      el("div", "qm-head", [el("b", null, head.pillars), el("span", null, `${head.ju}・${head.method}`), el("span", null, head.lead)]),
      qmBoard(chart, { me: natal.me.n, marks }),
      qmBoardLegend(),
      el("p", "hint", "「你」是日干（本人），「年」是年干（父母長輩），「月」是月干（兄弟同事），「時」是時干（子女晚輩）。"),
      el("details", "qm-method-box", [el("summary", null, "切換流派（拆補／置閏、轉盤／飛盤）"), qmMethodControls(() => lastBirth && render(lastBirth))]),
    ]);
    const notes = typeof dstNote === "function" ? dstNote(birth) : "";
    const basis = el("section", "card", [
      el("h2", null, "依據與限制"),
      el("p", null, `以出生時刻起時家奇門盤（${head.method}），日干代表本人，年干、月干、時干代表長輩、平輩、晚輩；事業看開門與值符，財看生門與戊，婚姻看六合及乙（男命）或庚（女命），健康看天芮。流年用年家奇門、流月用月家奇門。`),
      el("p", null, "奇門論命各派差異大，這裡採用常見的看法，只能當參考。出生時間差一個時辰，盤就完全不同。"),
      notes ? el("p", "hint", notes) : null,
    ]);
    out.replaceChildren(summary, reading, flow, board, basis);
    out.hidden = false;
    out.scrollIntoView({ block: "start" });
  }

  birthForm(form, { button: "排奇門命盤" }, render);
})();
