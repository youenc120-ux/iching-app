// 首頁：今日干支與農曆、今日一卦、已儲存的人的今日運勢。
// 需要 divination.js、lunar-data.js、reading.js、najia.js、birth.js、bazi.js。

(() => {
  const now = new Date();
  const year = now.getFullYear(), month = now.getMonth() + 1, day = now.getDate();

  // 今日干支
  const gz = ganzhiDate(now);
  document.querySelector("#today-ganzhi").textContent = `${gz.year}年 ${gz.month}月 ${gz.day}日`;

  // 今日一卦：用日期算出固定的一卦一爻，同一天每個人看到的都一樣
  let seed = year * 10000 + month * 100 + day;
  seed = Math.imul(seed ^ (seed >>> 15), 2246822519) >>> 0;
  seed = Math.imul(seed ^ (seed >>> 13), 3266489917) >>> 0;
  seed = (seed ^ (seed >>> 16)) >>> 0;
  const hex = HEXAGRAMS[seed % 64];
  const lineIndex = Math.floor(seed / 64) % 6;
  const line = hex.lines[lineIndex];
  const level = LEVELS[ratingOf(hex, lineIndex)];
  const bars = hex.bits.map((bit, i) => {
    const bar = el("span", `bar ${bit ? "yang" : "yin"}${i === lineIndex ? " moving" : ""}`);
    bar.append(el("i"), el("i"));
    return bar;
  }).reverse();
  document.querySelector("#today-hex").append(
    el("div", "daily-figure", [el("div", "lines", bars)]),
    el("div", "daily-text", [
      el("div", "row-head", [el("h3", null, `${hex.symbol} ${hex.fullName}`), el("span", `tone ${level.tier}`, level.label)]),
      el("p", "classic", `${lineTitle(lineIndex, hex.bits[lineIndex] === 1)}：${line.text}`),
      el("p", "plain", line.plain),
      el("p", "hint", `${HEX_NOTES[hex.number - 1][0]}：${HEX_NOTES[hex.number - 1][2]}`),
    ])
  );

  // 今天：農民曆的重點（宜忌、沖煞、吉時、接下來的節氣或節日）
  const today = almanacDay(year, month, day);
  const nextT = today.term ? null : nextTerm(year, month, day);
  const chips = (words, cls) => el("div", `yiji ${cls}`, words.slice(0, 5).map((w) => el("span", null, w)));
  document.querySelector("#today-card").append(
    el("div", "today-head", [
      el("div", "today-day", String(day)),
      el("div", null, [
        el("p", "today-solar", `${year} 年 ${month} 月　星期${WEEKDAYS[today.weekday]}`),
        el("p", "today-lunar", `農曆${LUNAR_MONTHS[today.lunar.month - 1]}月${lunarDayName(today.lunar.day)}　${today.gz.day}日`),
        el("p", "today-tags", [...today.festivals, today.term ? `今日${today.term}` : null, nextT ? `${nextT.days} 天後${nextT.name}` : null].filter(Boolean).join("　")),
      ]),
    ]),
    el("div", "yiji-row", [
      el("div", null, [el("h4", "yi", "宜"), chips(today.yi, "yi")]),
      el("div", null, [el("h4", "ji", "忌"), chips(today.ji, "ji")]),
    ]),
    el("p", "today-facts", `${today.jianchu.name}日・${today.god}${today.yellow ? "（黃道）" : "（黑道）"}${today.stars.length ? `・${today.stars.map((x) => x.name).join("、")}` : ""}　沖${today.clashAnimal}　煞${today.sha}　財神${today.caiShen}　吉時：${today.hours.filter((h) => h.good).map((h) => h.branch).join("、")}`),
    (() => { const a = el("a", "link", "看完整農民曆 ›"); a.href = "almanac.html"; return a; })(),
  );

  // 今日塔羅：今天在塔羅頁抽過就顯示，沒有就提示去抽
  const tarotBox = document.querySelector("#today-tarot");
  let drawn = null;
  try { drawn = (JSON.parse(localStorage.getItem("tarot-daily")) || {})[`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`]; } catch { /* 沒有紀錄 */ }
  const go = el("a", "link", drawn ? "到塔羅頁看完整解讀 ›" : "去抽今天的牌 ›");
  go.href = "tarot.html";
  if (drawn && TAROT[drawn.card]) {
    const card = TAROT[drawn.card];
    const side = drawn.reversed ? card.rev : card.up;
    const img = el("img", drawn.reversed ? "reversed" : "");
    img.src = `images/${drawn.deck === "classic" ? "tarot" : "tarot-ink"}/${card.img}.jpg`;
    img.alt = card.name;
    tarotBox.append(el("h3", null, "今日塔羅"), el("div", "today-tarot-body", [
      el("div", "today-tarot-card", [img]),
      el("div", null, [el("h3", null, `${card.name}${drawn.reversed ? "（逆位）" : ""}`), el("p", "tarot-keywords", side.keywords), el("p", null, side.general), go]),
    ]));
  } else {
    tarotBox.append(el("h3", null, "今日塔羅"), el("div", "today-tarot-body", [
      el("div", "today-tarot-card empty", [el("div", "card-back")]),
      el("div", null, [el("p", null, "今天還沒抽牌。一天一張，看看今天的能量。"), go]),
    ]));
  }

  // 已儲存的人的今日運勢
  const people = loadPeople();

  // 打招呼：依時間說早安、午安或晚安，有存人的話加上第一個人的名字
  const hour = now.getHours();
  const greeting = hour < 5 ? "夜深了" : hour < 11 ? "早安" : hour < 14 ? "午安" : hour < 18 ? "下午好" : "晚安";
  const me = people[0] && people[0].name !== "我" ? `，${people[0].name}` : "";
  document.querySelector("#hello").append(
    el("p", "hello-date", `${month} 月 ${day} 日　星期${WEEKDAYS[today.weekday]}`),
    el("p", "hello-greet", `${greeting}${me}`),
  );
  // 第一次來：簡單說明怎麼用（按「知道了」之後不再出現；設定頁可以叫回來）
  let welcomed = true;
  try { welcomed = !!localStorage.getItem("iching-welcome"); } catch { /* 讀不到就不顯示 */ }
  if (!welcomed) {
    const ok = el("button", "primary", "知道了");
    ok.type = "button";
    const link = (href, text) => Object.assign(el("a", null, text), { href });
    const card = el("section", "card welcome-card", [
      el("h2", null, "第一次來？三個開始的方式"),
      el("ol", "welcome-steps", [
        el("li", null, ["有想問的事：直接在下面的「想問什麼？」打字，會告訴你用哪一種方法、帶你過去。"]),
        el("li", null, ["想認識自己：到", link("profile.html", "我的命盤"), "填一次生日，八字、紫微、星盤、", link("year.html", "年度運勢"), "都會自動帶入，卜卦和塔羅的解讀也會結合你的命盤。"]),
        el("li", null, ["看不懂的名詞：結果裡有虛線的字（像用神、化忌、值符），點一下就有白話解釋。"]),
      ]),
      el("p", "hint", "所有資料只存在這支手機，不會上傳。"),
      ok,
    ]);
    ok.addEventListener("click", () => {
      try { localStorage.setItem("iching-welcome", "1"); } catch { /* 存不了就下次再顯示 */ }
      card.remove();
    });
    document.querySelector("#hello").after(card);
  }
  const box = document.querySelector("#today-people");
  if (!people.length) {
    box.append(el("p", "hint", "到八字、紫微斗數或星盤頁填一次出生資料，這裡就會出現你個人的今日提示。"));
  } else {
    for (const person of people.slice(0, 6)) {
      try {
        const daily = baziDaily(baziChart(resolveBirth(person)), now);
        const clash = personalNote(today, personPillars(person));
        box.append(el("div", "reading-part person-day", [
          el("h5", null, [el("b", null, person.name), el("span", null, `${daily.god}日`)]),
          el("p", null, daily.text),
          clash && clash.tone !== "neutral" ? el("p", `personal-note ${clash.tone}`, clash.text) : null,
        ]));
      } catch {
        // 這個人的資料算不出來就略過
      }
    }
    box.append(el("p", "hint", "個人提示依八字推算：今天的日干對你的日主是哪一種十神。只是一天的大致傾向。"));

    // 今年誰犯太歲、誰要防車關（詳細在犯太歲頁）
    if (typeof taisuiReading === "function") {
      const lon = solarLongitudeAt(now.getTime());
      const tsYear = year - (month <= 2 && lon >= 270 && lon < 315 ? 1 : 0);
      const warn = people.map((person) => {
        try {
          const info = tsPersonInfo(person);
          const r = taisuiReading(info.yearBranch, tsYear, info);
          const items = [r.relations.length ? r.relations.map((x) => `${x}太歲`).join("、") : null, r.level === "high" || r.level === "mid" ? "要防車關" : null].filter(Boolean);
          return items.length ? `${person.name}（屬${r.animal}）：${items.join("，")}` : null;
        } catch { return null; }
      }).filter(Boolean);
      const more = el("a", "link", "看犯太歲與每月運勢 ›");
      more.href = "taisui.html";
      box.append(el("div", "reading-part person-day ts-home", [
        el("h5", null, [el("b", null, `${tsYear} 犯太歲・車關`)]),
        el("p", null, warn.length ? warn.join("\n") : "家裡今年沒有人犯太歲，也沒有明顯的車關。"),
        more,
      ]));
    }
  }
})();
