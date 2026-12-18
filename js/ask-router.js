// 首頁「想問什麼？」：一個輸入框問所有事。先讀懂問題（問法、類別、要決定的事），再建議用哪一種方法，並把問題帶過去。
// 規則都寫在這裡和 reading.js 的 parseQuestion，不用 AI。
// 問題不放在網址裡（網址會留在伺服器紀錄），改存在這個分頁的 sessionStorage，到了下一頁再拿出來。

const ASK_EVENTS = [
  [/搬家|入厝|入宅|搬到|搬進/, "入宅", "搬家"], [/結婚|嫁娶|娶|出嫁|婚禮/, "嫁娶", "結婚"], [/訂婚|提親|文定/, "訂盟", "訂婚"],
  [/開幕|開市|開店|開業|開工/, "開市", "開業"], [/簽約|買賣|交易|買房|買車|過戶/, "交易", "簽約交易"], [/出遠門|旅行|出國|出發|旅遊/, "出行", "出門旅行"],
  [/動土|裝修|裝潢|修繕/, "動土", "動土裝修"], [/上任|到職|報到|上班第一天/, "上任", "到職"], [/手術|開刀|看醫生|就醫/, "求醫", "就醫手術"],
  [/拜拜|祈福|安太歲|點燈/, "祈福", "拜拜祈福"], [/入學|考試|開學/, "入學", "入學考試"],
];
const ASK_WHEN = /哪天|哪一天|哪幾天|日子|幾號|擇日|吉日|好日|良辰|哪個時間/;

// 讀懂之後的一句話摘要，顯示在建議上面，問的人可以確認有沒有讀錯
function askSummary(p) {
  const what = {
    decision: p.subject ? `該不該「${p.subject}」` : "該不該做這件事",
    choice: p.options ? `「${p.options[0]}」和「${p.options[1]}」選哪個` : "兩個選項選哪個",
    outcome: p.form.bad ? "你擔心的事會不會發生" : "事情會不會如你所願",
    mind: "對方的想法", timing: "什麼時候", how: "該怎麼做", why: "為什麼會這樣", state: "現在的狀況和走向", open: "整體的走向",
  }[p.form.type] || "整體的走向";
  return `我讀到的是：你想知道${what}${p.topic.key !== "general" ? `（${p.topic.name}）` : ""}。`;
}

function askRoutes(question) {
  const q = question.trim();
  const p = parseQuestion(q);
  const type = p.form.type;
  const routes = [];
  const event = ASK_EVENTS.find(([re]) => re.test(q));
  const yesNo = ["decision", "outcome", "choice", "mind", "why", "how"].includes(type);
  if ((event && ASK_WHEN.test(q)) || /哪個時辰|幾點|什麼時候|哪天|好時辰|擇時/.test(q)) routes.push({ href: "qimen-pick.html", title: "奇門擇時擇方", why: "用奇門把 30 天內每個時辰都起一次局，挑出最好的時辰和方位，還能加到行事曆。" });
  if (event && ASK_WHEN.test(q)) routes.push({ href: `almanac.html?event=${event[1]}#pick-card`, title: `挑${event[2]}的好日子`, why: "你問的是「哪天」，用農民曆擇日幫你挑，會避開沖到你的日子。" });
  if (/太歲|車關|血光|安太歲|本命年/.test(q)) routes.push({ href: "taisui.html", title: "犯太歲・車關", why: "看今年犯不犯太歲、要不要防車關、哪幾個月要小心。" });
  if (/合不合|配不配|合盤|速配|八字合/.test(q)) routes.push({ href: "compat.html", title: "合盤", why: "用兩個人的八字、紫微、星盤看合不合、卡在哪裡。" });
  if (/名字|改名|取名|姓名/.test(q)) routes.push({ href: "name.html", title: "姓名學", why: "算名字的筆劃、五格三才，也能比較幾個名字。" });
  if (/奇門|遁甲|方位|方向|往哪|吉方/.test(q)) routes.push({ ask: true, href: "qimen.html", title: "奇門問事", why: "看這個時辰做這件事好不好、往哪個方向、接下來哪個時辰更好。" });
  if (/手相|掌紋|手掌/.test(q)) routes.push({ href: "palm.html", title: "手相", why: "對照自己的手掌看四條主線。" });
  // 「今年適合結婚嗎」要的是一個答案，不是整年的運勢；只有問整體運勢時才先推年度運勢
  if (!yesNo && /今年|明年|20[0-9][0-9]年|流年|整年|年度|年運/.test(q)) routes.push({ href: "year.html", title: "年度運勢", why: "八字流年、紫微四化、太歲、靈數、木星土星，一年的重點一次看。" });
  if (!yesNo && /個性|命盤|我是怎樣|天生|命格|一生/.test(q)) routes.push({ href: "qimen-ming.html", title: "奇門命盤", why: "用出生時刻起奇門盤，看個性、事業、財運、婚姻，還有今年和接下來 12 個月。" }, { href: "profile.html", title: "我的命盤總覽", why: "八字、紫微、星盤、生命靈數、犯太歲一頁看完。" });

  // 卜卦、求籤、塔羅都能問；依問法決定誰最適合，理由也照問法寫
  const opt = p.options;
  const reasons = {
    iching: {
      decision: `直接回答${p.subject ? `「${p.subject}」` : "這件事"}該不該，再說依據和具體做法。`,
      outcome: p.form.bad ? "直接回答你擔心的事會不會發生，以及要防什麼。" : "直接回答會不會成，再說走向和該做的事。",
      why: "用卦象的內外兩面說原因：你這一邊和環境那一邊各卡在哪裡。",
      how: "結論之後有一整段「該怎麼做」。",
      timing: "看事情動得快或慢、順或逆（不會給確切日期）。",
      default: "分析最完整：先給結論，再說處境、走向和具體建議。",
    },
    tarot: {
      choice: opt ? `用「二選一」牌陣，直接比較「${opt[0]}」和「${opt[1]}」。` : "用「二選一」牌陣，直接比較兩個選項。",
      mind: "用「對方的心意」牌陣，抽完還能追問「他接下來會怎麼做」。",
      decision: "用「做或不做」牌陣，兩邊各抽一張比比看。",
      how: "用「該怎麼做」牌陣，抽完還能追問細節。",
      default: "像聊天一樣，抽完還能追問「多久」「他怎麼想」。",
    },
    qian: {
      default: "擲筊請示後抽籤，有籤詩、白話和傳統籤解。",
      health: "家人平安、健康的事，傳統上多是求籤問媽祖。",
    },
  };
  const order = { choice: ["tarot", "iching", "qian"], mind: ["tarot", "iching", "qian"], how: ["iching", "tarot", "qian"], why: ["iching", "tarot", "qian"] }[type]
    || (p.topic.key === "health" ? ["qian", "iching", "tarot"]
      : type === "state" && p.topic.key === "love" ? ["tarot", "iching", "qian"]
      : ["iching", "qian", "tarot"]);
  const pages = { iching: ["iching.html", "易經卜卦"], tarot: ["tarot.html", "塔羅"], qian: ["qian.html", "求媽祖靈籤"] };
  const asks = order.map((key) => ({
    ask: true, href: pages[key][0], title: pages[key][1],
    why: (key === "qian" && p.topic.key === "health" ? reasons.qian.health : reasons[key][type]) || reasons[key].default,
  }));
  // 本站以奇門為主：除了「二選一」「對方怎麼想」這類塔羅比較擅長的問法，奇門問事都排第一
  if (!routes.some((x) => x.href === "qimen.html")) {
    const qimen = { ask: true, href: "qimen.html", title: "奇門問事", why: {
      decision: "用此刻起局，直接看這件事時機好不好、往哪個方向、哪個時辰更好。",
      outcome: "看代表這件事的用神落在哪裡、條件好不好，直接給吉凶和做法。",
      timing: "直接列出接下來比較好的時辰，也能幫你挑 7 天內的好時辰。",
    }[type] || "看此刻的時機與方位，還會列出接下來比較好的時辰。" };
    if (type === "choice" || type === "mind") asks.splice(1, 0, qimen); else asks.unshift(qimen);
  }
  if (event && !ASK_WHEN.test(q)) asks.push({ href: `almanac.html?event=${event[1]}#pick-card`, title: `${event[2]}要挑日子`, why: "決定要做之後，可以用農民曆挑個好日子。" });
  const pickDay = event && ASK_WHEN.test(q) ? event[2] : "";
  return { parsed: p, pickDay, list: [...routes, ...asks] };
}

(() => {
  const form = document.querySelector("#ask-any");
  if (!form) return;
  const input = form.querySelector("input");
  const out = document.querySelector("#ask-any-out");
  const link = (r, q, className, content) => {
    const a = el("a", className, content);
    a.href = r.ask ? `${r.href}${r.href.includes("?") ? "&" : "?"}from=ask` : r.href;
    if (r.ask) a.addEventListener("click", () => { try { sessionStorage.setItem("ask-q", q); } catch { /* 存不了就只帶到頁面 */ } });
    return a;
  };
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const q = input.value.trim();
    if (!q) { input.focus(); return; }
    const { parsed, pickDay, list } = askRoutes(q);
    const top = list.slice(0, 3);
    const more = list.slice(3);
    out.replaceChildren(
      el("p", "ask-heard", pickDay ? `我讀到的是：你想挑一個適合${pickDay}的日子。` : askSummary(parsed)),
      el("p", "hint", "建議這樣問（第一個最適合，點了問題會自動帶過去）："),
      ...top.map((r, i) => link(r, q, `ask-route${i === 0 ? " best" : ""}`, [el("b", null, r.title), el("small", null, r.why)])),
      more.length ? el("p", "ask-more", ["也可以用：", ...more.flatMap((r, i) => [i ? "、" : "", link(r, q, null, r.title)])]) : null,
    );
  });
})();

