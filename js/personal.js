// 解讀結合命盤：用目前選的人（八字頁最後選的那位）的八字喜用神，看這次占問的五行對他是助力還是阻力。
// 需要 birth.js（currentPerson、resolveBirth）、najia.js、bazi.js（baziChart、baziDaily、tenGod）。沒有存人就不顯示。

function personalContext() {
  if (typeof currentPerson !== "function" || typeof baziChart !== "function") return null;
  const person = currentPerson();
  if (!person) return null;
  try {
    const chart = baziChart(resolveBirth(person));
    return { person, chart, favorable: chart.favorable, avoid: chart.balance.avoid, name: person.name || "你" };
  } catch {
    return null;
  }
}

// 某個五行對這個人是喜用、忌神還是普通
function personalElementNote(ctx, element, what) {
  if (ctx.favorable.includes(element)) return { tone: "good", text: `${what}屬${element}，是${ctx.name}八字的喜用五行，對你是助力，可以積極一點。` };
  if (ctx.avoid.includes(element)) return { tone: "bad", text: `${what}屬${element}，是${ctx.name}八字的忌神，阻力會比表面看起來大，做事多留餘地。` };
  return { tone: "neutral", text: `${what}屬${element}，對${ctx.name}的八字不算助力也不算阻力，照解讀走即可。` };
}

// 問事那天的日干對這個人是哪一種十神
function personalDayNote(ctx, date) {
  const daily = baziDaily(ctx.chart, date);
  return `問事這天是你的「${daily.god}日」：${daily.text}`;
}

// 結果頁上的「對你來說」卡片
function personalCard(ctx, lines) {
  return el("section", "card personal-card no-fold", [
    el("h2", null, `對${ctx.name}來說`),
    ...lines.map((line) => el("p", line.tone ? `personal-note ${line.tone}` : null, line.text || line)),
    el("p", "hint", `依${ctx.name}的八字（喜用${ctx.favorable.join("、")}，忌${ctx.avoid.join("、")}）。要換人，到八字頁點選那個人就好。`),
  ]);
}

// 塔羅：四種牌組換成五行（權杖火、聖杯水、寶劍金、錢幣土）
const TAROT_SUIT_ELEMENT = { wands: "火", cups: "水", swords: "金", pents: "土" };
