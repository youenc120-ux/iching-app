// 年度運勢報告：把八字流年、紫微流年四化、犯太歲、生命靈數流年、木星土星行運合在一起，給每個人一份一年的重點。
// 需要 birth.js、najia.js、bazi.js、ziwei-texts.js、ziwei.js、astro-texts.js、astro.js、numerology.js、almanac.js、taisui.js、poster.js。

const YEAR_GOD_TEXT = {
  比肩: "朋友、同儕多，合作的機會多，競爭也多；錢容易分出去，合夥要先講清楚。",
  劫財: "開銷大、容易破財或被朋友拖累；不作保、不借大錢，適合靠團隊一起衝。",
  食神: "心情輕鬆、有口福，才華容易被看見；適合學習、創作、把興趣變成收入。",
  傷官: "想法多、想突破，容易和上司或規矩起衝突；適合轉型、創業，說話要收斂。",
  偏財: "人緣好、有額外收入或投資機會，也容易花得多；機會來了要見好就收。",
  正財: "收入穩定成長，適合存錢、還債、置產；努力和回報成正比。",
  七殺: "壓力大、挑戰多，也是升遷立功的機會；注意健康、小人和衝動決定。",
  正官: "有升職、考核、名聲的機會，守規矩做事會被肯定；女性感情機會增加。",
  偏印: "想法特別，適合進修冷門專業或研究；計畫容易變動，人也比較想獨處。",
  正印: "貴人、長輩相助，適合讀書、考證照、買房；事情推得比較慢，但有靠山。",
};
const ELEMENT_LUCK = {
  木: { color: "綠色、青色", dir: "東方", act: "多接觸植物、早起運動、閱讀進修" },
  火: { color: "紅色、紫色、橘色", dir: "南方", act: "多曬太陽、參加聚會、讓自己被看見" },
  土: { color: "黃色、咖啡色、米色", dir: "東北、西南", act: "規律作息、整理居家、穩穩存錢" },
  金: { color: "白色、金色、銀色", dir: "西方", act: "訂計畫與規矩、斷捨離、練習做決定" },
  水: { color: "黑色、深藍色", dir: "北方", act: "多喝水、旅行走動、多和人交流資訊" },
};
const YEAR_GRADES = [[3, "大好年", "good"], [1, "順利年", "good"], [-1, "平穩年", "neutral"], [-3, "保守年", "caution"], [-99, "考驗年", "bad"]];

function yearReport(person, Y) {
  const birth = resolveBirth(person);
  const bazi = baziChart(birth);
  const ziwei = ziweiChart(birth);
  const astro = astroChart({ ...birth, houses: "whole" });
  const yIdx = (((Y - 4) % 60) + 60) % 60;
  const ys = yIdx % 10, yb = yIdx % 12;
  const fav = bazi.favorable, avoid = bazi.balance.avoid;
  const factors = []; // [分數, 說明]
  const add = (score, text) => factors.push([score, text]);

  // ── 八字流年 ──
  const stemGod = tenGod(bazi.dayStem, ys);
  const se = STEM_ELEMENTS[ys], be = BRANCH_ELEMENTS[yb];
  const lean = (e) => (fav.includes(e) ? 1 : avoid.includes(e) ? -1 : 0);
  const baziLean = lean(se) + lean(be);
  add(baziLean, baziLean > 0 ? `流年${STEMS[ys]}${BRANCHES[yb]}的五行（${se}、${be}）是你的喜用，大方向順。` : baziLean < 0 ? `流年${STEMS[ys]}${BRANCHES[yb]}的五行（${se}、${be}）是你的忌神，阻力比較多。` : `流年${STEMS[ys]}${BRANCHES[yb]}的五行對你不好不壞。`);
  const dayBranch = bazi.pillars[2].branch;
  const clashDay = (yb - dayBranch + 12) % 12 === 6;
  const harmonyDay = isHarmony(yb, dayBranch);
  if (clashDay) add(-1, `流年${BRANCHES[yb]}沖你的日支${BRANCHES[dayBranch]}（代表自己與另一半），今年身邊的人事、感情或住處容易有變動。`);
  if (harmonyDay) add(1, `流年${BRANCHES[yb]}和你的日支${BRANCHES[dayBranch]}六合，今年人際與感情比較融洽。`);
  const luck = bazi.luck.find((l) => Y >= l.year && Y < l.year + 10);

  // ── 犯太歲 ──
  const info = tsPersonInfo(person);
  const ts = taisuiReading(info.yearBranch, Y, info);
  if (ts.relations.length) add(ts.relations.includes("沖") || ts.relations.includes("值") ? -2 : -1, `${ts.relations.map((x) => `${x}太歲`).join("、")}：今年變動多，大決定多想一下。`);
  if (ts.starInfo.tone === "good") add(1, `流年星${ts.star}是吉星。`);
  if (ts.starInfo.tone === "bad") add(-1, `流年星${ts.star}是凶星，要多留意。`);

  // ── 紫微流年 ──
  const yearPalace = ziwei.palaces[yb];
  const fly = TRANSFORMS[ys].map((star, i) => {
    const palace = ziwei.palaces.find((p) => [...p.major, ...p.minor].some((s) => s.name === star));
    return palace ? { star, type: TRANSFORM_NAMES[i], palace } : null;
  }).filter(Boolean);
  const flyIn = (type) => fly.find((t) => t.type === type);
  const lu = flyIn("祿"), ji = flyIn("忌");
  if (lu && ["命宮", "財帛", "官祿", "田宅"].includes(lu.palace.name)) add(1, `紫微流年${lu.star}化祿入${lu.palace.name}，今年${PALACE_TOPICS[lu.palace.name]}有收穫。`);
  if (ji && ["命宮", "財帛", "官祿", "疾厄", "夫妻"].includes(ji.palace.name)) add(-1, `紫微流年${ji.star}化忌入${ji.palace.name}，今年${PALACE_TOPICS[ji.palace.name]}容易卡關。`);

  // ── 生命靈數流年 ──
  const yearNum = reduce(person.month + person.day + sumDigits(Y));

  // ── 木星、土星行運（整宮制，從上升起算） ──
  const mid = Date.UTC(Y, 6, 1) / 86400000 + 2440587.5 - 2451543.5;
  const lon = planetLongitudes(mid);
  const houseOfPlanet = (name) => ((Math.floor(lon[name] / 30) - astro.ascSign + 12) % 12) + 1;
  const jupiter = { sign: SIGNS[Math.floor(lon.木星 / 30)], house: houseOfPlanet("木星") };
  const saturn = { sign: SIGNS[Math.floor(lon.土星 / 30)], house: houseOfPlanet("土星") };

  const score = factors.reduce((a, [s]) => a + s, 0);
  const [, gradeName, gradeTone] = YEAR_GRADES.find(([min]) => score >= min);

  // ── 分項 ──
  const godOf = (stem) => tenGod(bazi.dayStem, stem);
  const career = [
    `八字：流年天干${STEMS[ys]}是你的${stemGod}。${YEAR_GOD_TEXT[stemGod]}`,
    luck ? `目前走${STEMS[luck.stem]}${BRANCHES[luck.branch]}大運（${luck.god}運，${luck.year}–${luck.year + 9}），${fav.includes(STEM_ELEMENTS[luck.stem]) ? "大運是喜用，十年的底子不錯" : avoid.includes(STEM_ELEMENTS[luck.stem]) ? "大運是忌神，這十年凡事穩紮穩打" : "大運平平，看流年起伏"}。` : null,
    fly.filter((t) => ["官祿", "命宮"].includes(t.palace.name)).map((t) => `紫微：${t.star}化${t.type}入${t.palace.name}，${TRANSFORM_IN_PALACE[t.type](`今年${PALACE_TOPICS[t.palace.name]}`)}`).join("\n") || null,
    [10, 6].includes(jupiter.house) ? `星盤：木星行經你的第 ${jupiter.house} 宮（${HOUSE_TEXTS[jupiter.house - 1]}），工作上有擴展的機會。` : null,
    [10, 6].includes(saturn.house) ? `星盤：土星行經你的第 ${saturn.house} 宮（${HOUSE_TEXTS[saturn.house - 1]}），工作要扛責任，打基礎的一年。` : null,
  ].filter(Boolean);
  const money = [
    ["正財", "偏財"].includes(stemGod) ? `八字：流年是${stemGod}年，財星透出，今年有賺錢的機會。` : ["比肩", "劫財"].includes(stemGod) ? "八字：流年比劫奪財，錢容易流出去，不借錢、不作保。" : `八字：流年${stemGod}，財運看努力，沒有特別的意外之財。`,
    fly.filter((t) => ["財帛", "田宅"].includes(t.palace.name)).map((t) => `紫微：${t.star}化${t.type}入${t.palace.name}，${TRANSFORM_IN_PALACE[t.type](`今年${PALACE_TOPICS[t.palace.name]}`)}`).join("\n") || null,
    [2, 8].includes(jupiter.house) ? `星盤：木星行經你的第 ${jupiter.house} 宮（${HOUSE_TEXTS[jupiter.house - 1]}），財務有成長空間。` : null,
    ts.shensha.some((s) => s.name === "劫煞") ? "犯太歲：今年逢劫煞，防破財、被騙。" : null,
  ].filter(Boolean);
  const loveStars = ts.shensha.filter((s) => ["紅鸞", "天喜", "咸池"].includes(s.name));
  const love = [
    loveStars.length ? `今年逢${loveStars.map((s) => s.name).join("、")}：${loveStars.map((s) => s.text).join("")}` : "今年沒有紅鸞、天喜，感情順其自然。",
    clashDay ? "流年沖日支：已婚的人要多花時間經營關係，單身的人感情來得快也可能去得快。" : harmonyDay ? "流年合日支：感情和諧，有對象的人適合談下一步。" : null,
    fly.filter((t) => t.palace.name === "夫妻").map((t) => `紫微：${t.star}化${t.type}入夫妻宮，${TRANSFORM_IN_PALACE[t.type]("今年的感情")}`).join("\n") || null,
    [5, 7].includes(jupiter.house) ? `星盤：木星行經你的第 ${jupiter.house} 宮（${HOUSE_TEXTS[jupiter.house - 1]}），桃花和伴侶運好。` : null,
    (person.gender === "female" ? ["正官", "七殺"] : ["正財", "偏財"]).includes(stemGod) ? `八字：流年是你的${stemGod}，傳統上是${person.gender === "female" ? "女命見官殺" : "男命見財星"}，感情機會增加。` : null,
  ].filter(Boolean);
  const health = [
    ts.road.length ? ts.road.map((r) => r.text).join("\n") : "今年沒有明顯的車關。",
    ["病符", "喪門", "死符", "白虎"].includes(ts.star) ? `流年星${ts.star}：多照顧身體和家中長輩，健康檢查不要拖。` : null,
    fly.some((t) => t.palace.name === "疾厄" && t.type === "忌") ? "紫微：流年化忌入疾厄，身體的小毛病要早點處理。" : null,
    [6, 12].includes(saturn.house) ? `星盤：土星行經你的第 ${saturn.house} 宮，作息要規律，別硬撐。` : null,
  ].filter(Boolean);

  // ── 每月：農曆月份，太歲關係加上八字流月的喜忌 ──
  const months = ts.months.map((m) => {
    const stem = ((ys % 5) * 2 + 2 + ((m.branch - 2 + 12) % 12)) % 10;
    const monthLean = lean(STEM_ELEMENTS[stem]) + lean(BRANCH_ELEMENTS[m.branch]);
    let grade = m.grade === "good" ? 1 : m.grade === "bad" ? -1 : 0;
    grade += monthLean >= 2 ? 1 : monthLean <= -2 ? -1 : 0;
    const final = grade >= 1 ? "good" : grade <= -1 ? "bad" : "neutral";
    const god = godOf(stem);
    const base = m.grade === "good" ? 1 : m.grade === "bad" ? -1 : 0;
    const finalTip = final === "good" ? "比較順的月份，重要的事可以排在這個月。"
      : final === "bad" ? "這個月保守一點，大事往後延，多照顧自己。"
      : base > 0 ? "太歲關係不錯，但八字流月是忌神，順中帶阻，穩穩做就好。"
      : base < 0 ? "太歲關係有沖犯，好在八字流月是喜用，小心處理就過得去。"
      : "整體平穩，照自己的步調走。";
    return { ...m, stem, god, monthLean, final, finalTip };
  });

  // ── 開運 ──
  const luckTips = fav.slice(0, 2).map((e) => `${e}：${ELEMENT_LUCK[e].color}、${ELEMENT_LUCK[e].dir}；${ELEMENT_LUCK[e].act}`);
  const goodMonths = months.filter((m) => m.final === "good").map((m) => m.name);
  const badMonths = months.filter((m) => m.final === "bad").map((m) => m.name);
  const carMonths = months.filter((m) => m.car).map((m) => m.name);

  const oneLine = `${Y} ${STEMS[ys]}${BRANCHES[yb]}年對${person.name}來說是「${gradeName}」：流年是你的${stemGod}，${YEAR_GOD_TEXT[stemGod].split("；")[0].split("，")[0]}${ts.relations.length ? `；${ts.relations.map((x) => `${x}太歲`).join("、")}` : ""}${goodMonths.length ? `；${goodMonths.slice(0, 3).join("、")}比較順` : ""}。`;

  return {
    person, Y, yearGz: STEMS[ys] + BRANCHES[yb], animal: ZODIAC_ANIMALS[yb], bazi, ts, fly, yearPalace, yearNum, jupiter, saturn,
    stemGod, luck, factors, score, gradeName, gradeTone, career, money, love, health, months, luckTips, goodMonths, badMonths, carMonths, oneLine,
  };
}

function yearPoster(r) {
  const { canvas, ctx, colors } = createPoster("profile", `${r.person.name}的 ${r.Y} 年運勢`);
  ctx.textAlign = "left";
  posterPanel(ctx, colors, 90, 140, 900, 260);
  ctx.fillStyle = colors.accent;
  ctx.font = `700 52px ${POSTER_SERIF}`;
  ctx.fillText(`${r.yearGz}年・${r.gradeName}`, 130, 225);
  ctx.fillStyle = colors.ink;
  ctx.font = `30px ${POSTER_SANS}`;
  let y = posterWrap(ctx, r.oneLine, 130, 285, 820, 46, 3) + 70;
  const block = (title, lines) => {
    if (y > 1200) return;
    ctx.fillStyle = colors.accent;
    ctx.font = `700 32px ${POSTER_SERIF}`;
    ctx.fillText(title, 110, y);
    ctx.fillStyle = colors.ink;
    ctx.font = `26px ${POSTER_SANS}`;
    y = posterWrap(ctx, lines.join(" "), 110, y + 46, 860, 40, 3) + 36;
  };
  block("事業", [r.career[0].replace(/^八字：/, "")]);
  block("財運", [r.money[0].replace(/^八字：/, "")]);
  block("感情", [r.love[0]]);
  block("每月", [`順：${r.goodMonths.join("、") || "平穩"}`, `注意：${r.badMonths.join("、") || "無"}`]);
  return canvas;
}

(() => {
  const root = document.querySelector("#year-app");
  if (!root) return;
  const out = document.querySelector("#result");
  const people = loadPeople();
  if (!people.length) {
    root.append(el("p", null, "還沒有儲存任何人。先到八字、紫微或星盤頁填一次出生資料，這裡就會出現年度運勢報告。"),
      Object.assign(el("a", "link", "去填出生資料 ›"), { href: "bazi.html" }));
    return;
  }
  const now = new Date();
  const thisYear = now.getFullYear();
  let year = now.getMonth() >= 9 ? thisYear + 1 : thisYear; // 十月以後預設看明年
  let current = currentPerson() || people[0];

  const years = el("div", "tabs");
  const yearButtons = [thisYear, thisYear + 1].map((Y) => {
    const b = el("button", "tab", `${Y} 年`);
    b.type = "button";
    b.addEventListener("click", () => { year = Y; sync(); render(); });
    years.append(b);
    return [Y, b];
  });
  const chips = el("div", "person-chips");
  const chipButtons = people.map((p) => {
    const b = el("button", "person-chip", p.name);
    b.type = "button";
    b.addEventListener("click", () => { current = p; sync(); render(); });
    chips.append(b);
    return [p, b];
  });
  root.append(el("p", "hint", "看哪一年："), years, el("p", "hint", "看誰："), chips);
  const sync = () => {
    yearButtons.forEach(([Y, b]) => b.classList.toggle("active", Y === year));
    chipButtons.forEach(([p, b]) => b.classList.toggle("active", p.id === current.id));
  };

  const section = (title, lines, cls = "") => el("section", `card reading-card no-fold ${cls}`, [el("h2", null, title), ...lines.map((t) => el("p", null, t))]);

  function render() {
    let r;
    try { r = yearReport(current, year); } catch {
      out.replaceChildren(el("section", "card", [el("p", null, "這個人的出生資料不完整，算不出來。請到八字頁修改資料。")]));
      out.hidden = false;
      return;
    }
    const head = el("section", "card profile-head", [
      el("p", "meta", `${r.Y} ${r.yearGz}年（${r.animal}年）・${r.person.name}`),
      el("h2", null, [el("span", null, `${r.Y} 年運勢：`), el("span", `tone ${r.gradeTone}`, r.gradeName)]),
      el("p", "profile-line", r.oneLine),
      el("div", "ts-badges", [
        el("span", "tone neutral", `流年十神：${r.stemGod}`),
        el("span", `tone ${r.ts.relations.length ? "caution" : "good"}`, r.ts.relations.length ? r.ts.relations.map((x) => `${x}太歲`).join("、") : "不犯太歲"),
        el("span", `tone ${r.ts.starInfo.tone}`, `流年星：${r.ts.star}`),
        el("span", "tone neutral", `生命靈數流年 ${r.yearNum}`),
      ]),
      el("div", "actions", [posterButton(() => yearPoster(r), `觀象-${r.Y}運勢-${r.person.name}.png`)]),
    ]);
    const why = section("為什麼這樣判斷", r.factors.map(([s, t]) => `${s > 0 ? "＋" : s < 0 ? "－" : "・"} ${t}`));
    const career = section("事業", r.career);
    const money = section("財運", r.money);
    const love = section("感情", r.love);
    const health = section("健康與平安", r.health);
    const numCard = section(`生命靈數流年 ${r.yearNum}`, [`${YEAR_TEXTS[r.yearNum][0]}。${YEAR_TEXTS[r.yearNum][1]}`]);
    const sky = section("星盤行運", [
      `木星在${r.jupiter.sign}，行經你的第 ${r.jupiter.house} 宮（${HOUSE_TEXTS[r.jupiter.house - 1]}）：這方面今年容易擴展、有好運。`,
      `土星在${r.saturn.sign}，行經你的第 ${r.saturn.house} 宮（${HOUSE_TEXTS[r.saturn.house - 1]}）：這方面今年要扛責任、慢慢打基礎。`,
      "（以年中 7 月 1 日的位置、整宮制計算；木星約一年換一個星座，土星約兩年半。）",
    ]);
    const md = (d) => `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
    const months = el("section", "card ts-months-card no-fold", [
      el("h2", null, "每個月的重點"),
      el("p", "hint", "照農曆月份。綜合太歲關係（沖刑害破、三合六合、神煞）和八字流月的五行喜忌。"),
      el("div", "ts-months", r.months.map((m) => el("div", `ts-month ${m.final}`, [
        el("div", "ts-month-head", [
          el("b", null, m.name), el("small", "ts-month-branch", `${STEMS[m.stem]}${BRANCHES[m.branch]}月・${m.god}`),
          el("small", null, `國曆 ${md(m.start)}～${md(m.end)}`),
          el("span", `tone ${m.final === "good" ? "good" : m.final === "bad" ? "bad" : "neutral"}`, m.final === "good" ? "順" : m.final === "bad" ? "要注意" : "平"),
          m.car ? el("span", "tone bad ts-car", "交通小心") : null,
        ]),
        el("p", "ts-month-tip", `${m.finalTip}${m.final === "neutral" && m.grade === "neutral" && m.monthLean ? (m.monthLean > 0 ? "八字流月是喜用，做事比較順手。" : "八字流月是忌神，步調放慢一點。") : ""}`),
        m.notes.length ? el("ul", "ts-month-notes", m.notes.map((n) => el("li", `ts-note-${n.tone}`, n.text))) : null,
      ]))),
    ]);
    const tips = section("開運建議", [
      `你的喜用五行：${r.bazi.favorable.join("、")}。`,
      ...r.luckTips,
      r.goodMonths.length ? `重要的事（簽約、搬家、求職、告白）排在：${r.goodMonths.join("、")}。` : "今年各月差異不大，照自己的步調安排。",
      r.badMonths.length ? `${r.badMonths.join("、")}行事保守，大決定往後挪。` : null,
      r.carMonths.length ? `${r.carMonths.join("、")}出門、開車多留意交通。` : null,
      r.ts.relations.length ? "犯太歲的年份，習俗上會在農曆過年後到元宵前安太歲，求心安。" : null,
    ].filter(Boolean));
    const links = el("section", "card", [
      el("h2", null, "想看更細"),
      el("div", "profile-links", [["bazi.html", "八字流年流月"], ["ziwei.html", "紫微流年四化"], ["taisui.html", "犯太歲・每月運勢"], ["astro.html", "星盤行運"], ["numerology.html", "生命靈數流年"]].map(([href, text]) => Object.assign(el("a", "ask-route", [el("b", null, text)]), { href }))),
      el("p", "hint", "年度報告把幾種方法的流年說法合在一起，加減分是本站的規則，只能當參考。各方法的依據寫在「依據與來源」。"),
    ]);
    out.replaceChildren(head, why, career, money, love, health, months, numCard, sky, tips, links);
    out.hidden = false;
  }
  sync();
  render();
})();
