// 奇門遁甲：時家奇門、轉盤、拆補法定局。依問事的時刻起局，找用神所在的宮位判斷吉凶、方位與好時辰。
// 需要 divination.js（STEMS、BRANCHES）、najia.js（ganzhiAt、solarLongitudeAt）、birth.js（el）。

// 九宮：卦名、方位、五行
const QM_PALACE = { 1: ["坎", "北", "水"], 2: ["坤", "西南", "土"], 3: ["震", "東", "木"], 4: ["巽", "東南", "木"], 5: ["中", "中央", "土"], 6: ["乾", "西北", "金"], 7: ["兌", "西", "金"], 8: ["艮", "東北", "土"], 9: ["離", "南", "火"] };
const QM_NUM = "零一二三四五六七八九";
const QM_RING = [1, 8, 3, 4, 9, 2, 7, 6]; // 外八宮，順時針
const QM_STARS = { 1: "天蓬", 2: "天芮", 3: "天衝", 4: "天輔", 5: "天禽", 6: "天心", 7: "天柱", 8: "天任", 9: "天英" };
const QM_DOORS = { 1: "休門", 2: "死門", 3: "傷門", 4: "杜門", 6: "開門", 7: "驚門", 8: "生門", 9: "景門" };
const QM_GODS = ["值符", "螣蛇", "太陰", "六合", "白虎", "玄武", "九地", "九天"];
const QM_QIYI = "戊己庚辛壬癸丁丙乙"; // 六儀三奇的佈法順序
const QM_XUN_YI = "戊己庚辛壬癸"; // 甲子戊、甲戌己、甲申庚、甲午辛、甲辰壬、甲寅癸
const QM_BRANCH_PALACE = [1, 8, 8, 3, 4, 4, 9, 2, 2, 7, 6, 6]; // 子丑寅卯辰巳午未申酉戌亥所在的宮
const QM_DOOR_ELEMENT = { 休門: "水", 生門: "土", 傷門: "木", 杜門: "木", 景門: "火", 死門: "土", 驚門: "金", 開門: "金" };

// 二十四節氣的局數（從春分起，每 15 度一個）：[節氣, 上元, 中元, 下元]，正數陽遁、負數陰遁
const QM_TERMS = [
  ["春分", 3, 9, 6], ["清明", 4, 1, 7], ["穀雨", 5, 2, 8], ["立夏", 4, 1, 7], ["小滿", 5, 2, 8], ["芒種", 6, 3, 9],
  ["夏至", -9, -3, -6], ["小暑", -8, -2, -5], ["大暑", -7, -1, -4], ["立秋", -2, -5, -8], ["處暑", -1, -4, -7], ["白露", -9, -3, -6],
  ["秋分", -7, -1, -4], ["寒露", -6, -9, -3], ["霜降", -5, -8, -2], ["立冬", -6, -9, -3], ["小雪", -5, -8, -2], ["大雪", -4, -7, -1],
  ["冬至", 1, 7, 4], ["小寒", 2, 8, 5], ["大寒", 3, 9, 6], ["立春", 8, 5, 2], ["雨水", 9, 6, 3], ["驚蟄", 1, 7, 4],
];

const QM_DOOR_INFO = {
  開門: [2, "開創、事業、見上司、出遠門"], 休門: [2, "休養、人際、求和、拜訪貴人"], 生門: [2, "生財、做生意、置產、開始新計畫"],
  景門: [1, "文書、考試、宣傳、表現自己"], 杜門: [0, "阻塞、隱藏，只適合保密、躲避、整理內部"],
  傷門: [-1, "衝突、受傷，只適合討債、競爭這類硬碰硬的事"], 驚門: [-1, "驚嚇、口舌、是非官司"], 死門: [-2, "停滯、結束，凡事不宜開始"],
};
const QM_STAR_INFO = {
  天輔: [2, "貴人、文化、教育"], 天心: [2, "謀略、管理、醫藥"], 天任: [2, "穩健、置產、慢中求穩"], 天禽: [2, "中正、穩重"],
  天衝: [1, "行動快、有衝勁"], 天英: [0, "名聲、表現，也容易急躁"], 天柱: [-1, "口舌、破壞、阻礙"],
  天蓬: [-2, "膽大冒險，也主破財、遺失"], 天芮: [-2, "疾病、問題、需要學習"],
};
const QM_GOD_INFO = {
  值符: [2, "貴人、主事者撐腰"], 太陰: [1, "暗中有人幫、適合私下進行"], 六合: [1, "合作、婚姻、有中間人牽線"],
  九地: [1, "穩守、慢慢累積"], 九天: [1, "高遠、適合主動進取"],
  螣蛇: [-1, "虛驚、反覆、消息不實"], 玄武: [-1, "小人、欺騙、遺失"], 白虎: [-2, "衝突、凶險、傷災"],
};
// 天盤干加地盤干的格局：[天盤, 地盤, 名稱, 分數, 說明]
const QM_PATTERNS = [
  ["戊", "丙", "青龍返首", 2, "大吉，做事順、有貴人"], ["丙", "戊", "飛鳥跌穴", 2, "大吉，主動出擊容易成功"],
  ["乙", "丙", "奇儀順遂", 1, "順利，有升遷、進展"], ["乙", "丁", "奇儀相佐", 1, "文書、合作順利"], ["丙", "乙", "日月並行", 1, "公事私事都順"],
  ["丙", "丁", "星隨月轉", 1, "有人提拔"],
  ["丁", "癸", "朱雀投江", -2, "文書出錯、消息落空、口舌"], ["癸", "丁", "螣蛇夭矯", -2, "虛驚、糾纏、文書是非"],
  ["辛", "乙", "白虎猖狂", -2, "破財、受傷、人際衝突"], ["乙", "辛", "青龍逃走", -2, "人財兩失、合作破裂"],
  ["庚", "丙", "太白入熒", -1, "防小偷、被人算計"], ["丙", "庚", "熒入太白", -1, "有是非，但對方會退"],
  ["庚", "戊", "天乙伏宮", -2, "大環境、上司不利"], ["戊", "庚", "值符飛宮", -2, "主事者不穩、變動大"],
  ["庚", "癸", "大格", -1, "行動受阻，出門不利"], ["庚", "己", "刑格", -1, "防官司、刑傷"], ["庚", "庚", "戰格", -2, "爭鬥激烈"],
];
const QM_PUNISH = { 戊: 3, 己: 2, 庚: 8, 辛: 9, 壬: 4, 癸: 4 }; // 六儀擊刑：天盤儀落在這一宮
const QM_ELEMENTS = "木火土金水";
const qmRelation = (a, b) => (QM_ELEMENTS.indexOf(b) - QM_ELEMENTS.indexOf(a) + 5) % 5; // 0 比和、1 a 生 b、2 a 剋 b、3 b 剋 a、4 b 生 a

const QM_TOPICS = [
  ["auto", "自動判斷"], ["money", "求財・生意"], ["work", "工作・事業"], ["love", "感情・婚姻"],
  ["study", "考試・文書"], ["health", "健康・看病"], ["travel", "出門・方位"], ["other", "其他"],
];
const QM_USE = {
  money: { kind: "door", name: "生門", why: "求財看生門" },
  work: { kind: "door", name: "開門", why: "工作事業看開門" },
  love: { kind: "god", name: "六合", why: "感情婚姻看六合" },
  study: { kind: "door", name: "景門", why: "考試文書看景門" },
  health: { kind: "star", name: "天芮", why: "病情看天芮（病星）" },
  travel: { kind: "best", why: "出門看三吉門（開、休、生）最好的方位" },
  other: { kind: "god", name: "值符", why: "一般的事看時干，也就是值符所在的宮" },
};
function qmGuessTopic(q) {
  if (/錢|財|生意|投資|賺|業績|買賣|股|薪/.test(q)) return "money";
  if (/感情|喜歡|愛|復合|對象|男友|女友|結婚|婚|另一半|桃花|他|她/.test(q)) return "love";
  if (/考|學|文書|證照|論文|申請|簽約|合約/.test(q)) return "study";
  if (/病|健康|身體|醫|手術|開刀/.test(q)) return "health";
  if (/出門|方位|方向|旅行|出國|搬家|哪裡|往哪/.test(q)) return "travel";
  if (/工作|事業|面試|升遷|老闆|主管|創業|換工作|職/.test(q)) return "work";
  return "other";
}

// 起局
function qimenChart(date) {
  const gz = ganzhiAt(date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getTime(), true);
  const termIndex = Math.floor(solarLongitudeAt(date.getTime()) / 15) % 24;
  const [termName, ...jus] = QM_TERMS[termIndex];
  // 拆補法：節氣看實際交節時刻；上中下元看符頭（最近的甲日或己日）的地支
  const fuTou = gz.dayIndex - (gz.dayIndex % 5);
  const yuan = [0, 3, 6, 9].includes(fuTou % 12) ? 0 : [2, 5, 8, 11].includes(fuTou % 12) ? 1 : 2;
  const yang = jus[yuan] > 0;
  const ju = Math.abs(jus[yuan]);

  // 地盤：戊從局數那一宮起，陽遁順飛、陰遁逆飛
  const earth = {};
  for (let k = 0; k < 9; k++) earth[yang ? ((ju - 1 + k) % 9) + 1 : ((ju - 1 - k + 18) % 9) + 1] = QM_QIYI[k];
  const earthPalace = (stem) => Number(Object.keys(earth).find((p) => earth[p] === stem));

  const [hourStem, hourBranch] = gz.hourIndex;
  const hourN = [...Array(60).keys()].find((n) => n % 10 === hourStem && n % 12 === hourBranch);
  const xunYi = QM_XUN_YI[Math.floor(hourN / 10)];
  const fuPalace = earthPalace(xunYi); // 旬首所在的宮
  const home = fuPalace === 5 ? 2 : fuPalace; // 中五寄坤二
  const leadStar = QM_STARS[fuPalace];
  const leadDoor = QM_DOORS[home];
  const hourStemChar = hourStem === 0 ? xunYi : STEMS[hourStem]; // 甲遁在旬首儀下
  let target = earthPalace(hourStemChar);
  if (target === 5) target = 2;

  const palaces = {};
  for (let p = 1; p <= 9; p++) palaces[p] = { n: p, name: QM_PALACE[p][0], dir: QM_PALACE[p][1], element: QM_PALACE[p][2], earth: earth[p], heaven: [], stars: [], door: null, god: null };
  // 天盤：值符星帶著原宮的地盤干轉到時干所在的宮，其他星依序跟著轉；天禽跟著天芮
  const starShift = (QM_RING.indexOf(target) - QM_RING.indexOf(home) + 8) % 8;
  QM_RING.forEach((p, i) => {
    const dest = palaces[QM_RING[(i + starShift) % 8]];
    dest.stars.push(QM_STARS[p]);
    dest.heaven.push(earth[p]);
    if (p === 2) { dest.stars.push("天禽"); dest.heaven.push(earth[5]); }
  });
  // 人盤：值使門從旬首的宮，每過一個時辰走一宮（含中五），走到的宮放值使門，其他門依序跟著轉
  const steps = hourN % 10;
  let doorAt = yang ? ((fuPalace - 1 + steps) % 9) + 1 : ((fuPalace - 1 - steps + 18) % 9) + 1;
  if (doorAt === 5) doorAt = 2;
  const doorShift = (QM_RING.indexOf(doorAt) - QM_RING.indexOf(home) + 8) % 8;
  QM_RING.forEach((p, i) => { palaces[QM_RING[(i + doorShift) % 8]].door = QM_DOORS[p]; });
  // 神盤：值符神跟著值符星，陽遁順時針、陰遁逆時針排八神
  const godStart = QM_RING.indexOf(target);
  QM_GODS.forEach((g, k) => { palaces[QM_RING[(godStart + (yang ? k : -k) + 16) % 8]].god = g; });

  // 旬空與馬星（看時辰）
  const xunStart = hourN - (hourN % 10);
  const empty = [(xunStart + 10) % 12, (xunStart + 11) % 12];
  empty.forEach((b) => { palaces[QM_BRANCH_PALACE[b]].empty = true; });
  const horse = [2, 11, 8, 5][hourBranch % 4];
  palaces[QM_BRANCH_PALACE[horse]].horse = true;

  // 日干代表問事的人
  const dayStemChar = gz.dayStem === 0 ? QM_XUN_YI[Math.floor(gz.dayIndex / 10)] : STEMS[gz.dayStem];
  const mePalace = QM_RING.find((p) => palaces[p].heaven.includes(dayStemChar));

  QM_RING.forEach((p) => { Object.assign(palaces[p], qmScorePalace(palaces[p])); });
  return {
    date, gz, termName, yuan: "上中下"[yuan], yang, ju, earth, palaces, leadStar, leadDoor, target, doorAt,
    hourStemChar, dayStemChar, mePalace, fuPalace,
    still: starShift === 0, // 伏吟
    reverse: starShift === 4, // 反吟
    emptyBranches: empty.map((b) => BRANCHES[b]), horseBranch: BRANCHES[horse],
  };
}

// 一個宮的吉凶分數與說明
function qmScorePalace(p) {
  let score = QM_DOOR_INFO[p.door][0] + QM_GOD_INFO[p.god][0] + Math.max(...p.stars.map((s) => QM_STAR_INFO[s][0]));
  const notes = [];
  for (const h of p.heaven) {
    const found = QM_PATTERNS.find(([a, b]) => a === h && b === p.earth);
    if (found) { score += found[3]; notes.push({ tone: found[3] > 0 ? "good" : "bad", text: `${found[2]}（天盤${h}加地盤${p.earth}）：${found[4]}` }); }
    if ("乙丙丁".includes(h)) { score += 1; if (!found) notes.push({ tone: "good", text: `得${h === "乙" ? "日" : h === "丙" ? "月" : "星"}奇（天盤${h}）：有轉機、有助力` }); }
    if (QM_PUNISH[h] === p.n) { score -= 1; notes.push({ tone: "bad", text: `六儀擊刑（天盤${h}落${p.name}宮）：容易受挫、有損傷` }); }
  }
  const doorEl = QM_DOOR_ELEMENT[p.door];
  if (qmRelation(doorEl, p.element) === 2) { // 門剋宮
    score -= 1;
    notes.push({ tone: "bad", text: `門迫（${p.door}${doorEl}剋${p.name}宮${p.element}）：${QM_DOOR_INFO[p.door][0] > 0 ? "吉門被迫，好事打折扣" : "凶門被迫，壞事更凶"}` });
  }
  if (p.empty) { score -= 1; notes.push({ tone: "caution", text: "空亡：事情容易落空或拖延，過了這個時段才實現" }); }
  if (p.horse) notes.push({ tone: "neutral", text: "馬星：變動快，適合移動、出門" });
  return { score, notes };
}

// 依問題類型判斷
// meStem：代表問事者的天干（有出生資料時用年命，也就是出生年的天干；沒有就用日干）
function qimenJudge(chart, topic, meStem) {
  const use = QM_USE[topic] || QM_USE.other;
  const ring = QM_RING.map((p) => chart.palaces[p]);
  const lucky = ring.filter((p) => ["開門", "休門", "生門"].includes(p.door)).sort((a, b) => b.score - a.score);
  const best = lucky[0];
  let palace;
  if (use.kind === "best") palace = best;
  else if (use.kind === "door") palace = ring.find((p) => p.door === use.name);
  else if (use.kind === "god") palace = ring.find((p) => p.god === use.name);
  else palace = ring.find((p) => p.stars.includes(use.name));

  // 用神宮與日干宮（自己）的五行生剋
  const mePalace = (meStem && QM_RING.find((n) => chart.palaces[n].heaven.includes(meStem))) || chart.mePalace;
  const me = chart.palaces[mePalace];
  let relation = { score: 0, text: "" };
  if (me && topic !== "travel") {
    const r = palace.n === me.n ? -1 : qmRelation(palace.element, me.element);
    relation = r === -1 ? { score: 1, text: "事情和你在同一宮，就在你身邊，自己掌握得到。" }
      : r === 0 ? { score: 1, text: `事情（${palace.name}宮${palace.element}）和你（${me.name}宮${me.element}）五行相同，互相幫襯。` }
      : r === 1 ? { score: 2, text: `事情（${palace.name}宮${palace.element}）生你（${me.name}宮${me.element}），事情主動來就你，對你有利。` }
      : r === 2 ? { score: -2, text: `事情（${palace.name}宮${palace.element}）剋你（${me.name}宮${me.element}），事情對你有壓力，比較難掌握。` }
      : r === 3 ? { score: 1, text: `你（${me.name}宮${me.element}）剋事情（${palace.name}宮${palace.element}），你能掌控，努力就拿得到。` }
      : { score: -1, text: `你（${me.name}宮${me.element}）生事情（${palace.name}宮${palace.element}），要付出比較多才有結果。` };
  }
  // 問健康時，天芮宮越弱越好：分數反過來看
  const raw = palace.score + relation.score;
  const total = topic === "health" ? -palace.score + relation.score : raw;
  const grade = total >= 4 ? "good" : total >= 1 ? "fair" : total >= -1 ? "flat" : "bad";
  return { use, palace, me, mePalace, relation, total, grade, best, chart };
}

const QM_GRADE = { good: ["吉", "good", "時機好，可以放手去做"], fair: ["小吉", "good", "大致順利，注意細節"], flat: ["平", "neutral", "不好不壞，看你怎麼做"], bad: ["不利", "bad", "時機不好，能等就等一等"] };

// 接下來 12 個時辰裡，同一件事比較好的時段
function qimenBetterHours(date, topic, meStem) {
  const start = new Date(date);
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + (start.getHours() % 2 === 0 ? 1 : 2)); // 下一個時辰從單數點開始
  const list = [];
  for (let i = 0; i < 12; i++) {
    const t = new Date(start.getTime() + i * 7200000);
    const j = qimenJudge(qimenChart(new Date(t.getTime() + 1800000)), topic, meStem);
    list.push({ t, j });
  }
  return list.filter((x) => x.j.grade === "good" || x.j.grade === "fair").sort((a, b) => b.j.total - a.j.total).slice(0, 3).sort((a, b) => a.t - b.t);
}

// 奇門擇時：接下來幾天的白天時辰（辰時到戌時）逐一起局，再和農民曆的黃道吉時、當天宜忌一起比
const QM_ALMANAC_EVENT = { money: ["交易", "開市"], work: ["上任"], love: ["嫁娶", "訂盟"], study: ["入學"], health: ["求醫"], travel: ["出行"], other: [] };
function qimenWeek(from, topic, meStem, days = 7) {
  const start = new Date(from);
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + (start.getHours() % 2 === 0 ? 1 : 2));
  const words = QM_ALMANAC_EVENT[topic] || [];
  const dayCache = {};
  const list = [];
  for (let i = 0; i < days * 12; i++) {
    const t = new Date(start.getTime() + i * 7200000);
    if (t.getHours() < 7 || t.getHours() > 19) continue; // 只挑白天到傍晚
    const mid = new Date(t.getTime() + 1800000);
    const j = qimenJudge(qimenChart(mid), topic, meStem);
    const key = `${mid.getFullYear()}-${mid.getMonth() + 1}-${mid.getDate()}`;
    const day = dayCache[key] || (dayCache[key] = almanacDay(mid.getFullYear(), mid.getMonth() + 1, mid.getDate()));
    const hourInfo = day.hours[Math.floor(((mid.getHours() + 1) % 24) / 2)];
    const dayBad = words.some((w) => day.ji.includes(w));
    const dayGood = words.some((w) => day.yi.includes(w));
    const total = j.total + (hourInfo.good ? 1 : 0) - (hourInfo.broken ? 2 : 0) - (dayBad ? 3 : 0) + (dayGood ? 1 : 0);
    list.push({ t, j, total, hourInfo, day, dayBad, dayGood });
  }
  return list.filter((x) => (x.j.grade === "good" || x.j.grade === "fair") && !x.dayBad).sort((a, b) => b.total - a.total).slice(0, 6).sort((a, b) => a.t - b.t);
}

(() => {
  const root = document.querySelector("#qm-app");
  if (!root) return;
  const $ = (sel) => document.querySelector(sel);
  const out = $("#result");
  let topic = "auto";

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
  const nowLocal = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  whenInput.value = nowLocal();
  $("#qm-now").addEventListener("click", () => { whenInput.value = nowLocal(); });

  $("#qm-go").addEventListener("click", () => {
    const when = whenInput.value ? new Date(whenInput.value) : new Date();
    const date = Number.isNaN(when.getTime()) ? new Date() : when;
    const question = ($("#question").value || "").trim();
    const key = topic === "auto" ? qmGuessTopic(question) : topic;
    render(date, key, question);
  });

  $("#qm-week").addEventListener("click", () => {
    const question = ($("#question").value || "").trim();
    renderWeek(topic === "auto" ? qmGuessTopic(question) : topic, question);
  });

  function renderWeek(key, question) {
    const topicLabel = QM_TOPICS.find(([k]) => k === key)[1];
    const picks = qimenWeek(new Date(), key, meStem);
    const wd = (d) => "日一二三四五六"[d.getDay()];
    const items = picks.map((x) => {
      const end = new Date(x.t.getTime() + 7200000);
      const look = el("button", null, "看這個時辰的盤");
      look.type = "button";
      look.addEventListener("click", () => render(new Date(x.t.getTime() + 1800000), key, question));
      const tags = [
        el("span", `tone ${QM_GRADE[x.j.grade][1]}`, QM_GRADE[x.j.grade][0]),
        el("span", "tone neutral", `吉方${x.j.best.dir}（${x.j.best.door}）`),
        x.hourInfo.good ? el("span", "tone good", "黃道吉時") : null,
        x.dayGood ? el("span", "tone good", `當天宜${(QM_ALMANAC_EVENT[key] || []).find((w) => x.day.yi.includes(w))}`) : null,
      ];
      return el("div", "qm-pick", [
        el("div", "qm-pick-head", [el("b", null, `${x.t.getMonth() + 1}/${x.t.getDate()}（${wd(x.t)}）${String(x.t.getHours()).padStart(2, "0")}:00–${String(end.getHours()).padStart(2, "0")}:00`), el("small", null, `${hourName(x.t)}・${x.day.gz.day}日`)]),
        el("div", "ts-badges", tags),
        el("p", null, `${x.j.use.kind === "best" ? `最好的門是${x.j.palace.door}` : `代表這件事的${x.j.use.name}`}在${x.j.palace.dir}方，遇${x.j.palace.stars.join("、")}、${x.j.palace.god}。`),
        look,
      ]);
    });
    const card = el("section", "card qm-summary no-fold", [
      el("p", "meta", "奇門擇時"),
      question ? el("p", "qm-question", `「${question}」`) : null,
      el("h2", null, `接下來 7 天，${topicLabel}最好的時辰`),
      el("p", "hint", `把接下來 7 天白天（早上 7 點到晚上 9 點）每個時辰都起一次奇門局，再和農民曆比：黃道吉時加分、日破時扣分${(QM_ALMANAC_EVENT[key] || []).length ? `，農民曆當天忌${QM_ALMANAC_EVENT[key].join("、")}的日子直接排除` : ""}。${mine ? `以${mine.name}的年命代表你。` : ""}`),
      ...(items.length ? items : [el("p", null, "接下來 7 天沒有特別好的時辰。不急的話可以過幾天再查一次；急的話挑「平」的時辰，往吉方去、準備充分。")]),
    ]);
    out.replaceChildren(card);
    out.hidden = false;
    out.scrollIntoView({ block: "start" });
  }

  const hm = (d) => `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:00`;
  const hourName = (d) => `${BRANCHES[Math.floor(((d.getHours() + 1) % 24) / 2)]}時`;

  function cell(p, j) {
    const c = j.chart;
    const tags = [];
    if (p.n === j.palace.n) tags.push(el("span", "qm-tag use", "用神"));
    if (p.n === j.mePalace) tags.push(el("span", "qm-tag me", "你"));
    if (p.empty) tags.push(el("span", "qm-tag", "空"));
    if (p.horse) tags.push(el("span", "qm-tag", "馬"));
    const tone = p.score >= 3 ? "good" : p.score <= -2 ? "bad" : "";
    return el("div", `qm-cell ${tone}${p.n === j.palace.n ? " use" : ""}`, [
      el("div", "qm-cell-top", [el("span", `qm-god ${QM_GOD_INFO[p.god][0] > 0 ? "good" : "bad"}`, p.god), el("span", "qm-tags", tags)]),
      el("div", "qm-cell-mid", [el("span", "qm-star", p.stars.length > 1 ? "天芮禽" : p.stars[0]), el("b", "qm-stem", p.heaven.join(""))]),
      el("div", "qm-cell-low", [el("span", `qm-door ${QM_DOOR_INFO[p.door][0] > 0 ? "good" : QM_DOOR_INFO[p.door][0] < 0 ? "bad" : ""}`, p.door), el("span", "qm-stem earth", p.earth)]),
      el("small", "qm-where", `${p.name}${QM_NUM[p.n]}・${p.dir}`),
    ]);
  }

  // 有存出生資料：用年命（出生年的天干，甲則看所在旬的旬首儀）代表問事者，解讀也結合八字喜用
  const mine = typeof personalContext === "function" ? personalContext() : null;
  const meStem = mine ? (() => { const y = mine.chart.gz.yearIndex; return y % 10 === 0 ? QM_XUN_YI[Math.floor(y / 10)] : STEMS[y % 10]; })() : null;
  const meLabel = (chart) => (mine ? `${mine.name}的年命${meStem}` : `日干${chart.dayStemChar}`);

  function render(date, key, question) {
    const chart = qimenChart(date);
    const j = qimenJudge(chart, key, meStem);
    const [gradeLabel, gradeTone, gradeLine] = QM_GRADE[j.grade];
    const topicLabel = QM_TOPICS.find(([k]) => k === key)[1];
    const p = j.palace;
    const usePart = j.use.kind === "best" ? `三吉門裡最好的是${p.door}，在${p.dir}方（${p.name}宮）` : `${j.use.name}在${p.dir}方（${p.name}宮）`;
    const best = j.best;
    const hours = qimenBetterHours(date, key, meStem);

    const summary = el("section", "card qm-summary", [
      el("p", "meta", `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}・${chart.gz.year}年 ${chart.gz.month}月 ${chart.gz.day}日 ${chart.gz.hour}時`),
      question ? el("p", "qm-question", `「${question}」`) : null,
      el("h2", null, [el("span", null, `${topicLabel}：`), el("span", `tone ${gradeTone}`, gradeLabel)]),
      el("p", "qm-oneline", `${gradeLine}。${usePart}，遇${p.stars.join("、")}、${p.god}${key === "travel" ? "" : `、${p.door}`}。`),
      el("div", "ts-badges", [
        el("span", "tone good", `吉方：${best.dir}（${best.door}）`),
        hours.length ? el("span", "tone good", `好時辰：${hours.map((h) => hourName(h.t)).join("、")}`) : el("span", "tone neutral", "接下來一天沒有更好的時辰"),
        chart.still ? el("span", "tone caution", "伏吟") : null,
        chart.reverse ? el("span", "tone caution", "反吟") : null,
      ]),
      typeof compassButton === "function" ? compassButton(best.dir, "這個時辰的吉方") : null,
    ]);

    const health = key === "health";
    const parts = [
      ["結論", `${topicLabel}：${gradeLabel}。${gradeLine}。${health ? (j.grade === "good" || j.grade === "fair" ? "天芮病星落的宮位受制，病情比較好控制。" : "天芮病星這時候得力，病情要認真處理，別拖。") : ""}`],
      ["用神", `${j.use.why}。${usePart}。\n${p.door}：${QM_DOOR_INFO[p.door][1]}\n${p.stars.map((s) => `${s}：${QM_STAR_INFO[s][1]}`).join("\n")}\n${p.god}：${QM_GOD_INFO[p.god][1]}${p.notes.length ? `\n${p.notes.map((n) => n.text).join("\n")}` : ""}`],
      j.relation.text ? ["你和這件事", `你是${meLabel(chart)}，在${j.me.dir}方（${j.me.name}宮）。${j.relation.text}`] : null,
      ["往哪個方向", `這個時辰最好的方位是${best.dir}方（${best.name}宮）：${best.door}、${best.stars.join("、")}、${best.god}。要出門、談事、面試，可以往這個方向，或坐在面向這個方向的位置。${health ? `\n看醫生可以找天心星所在的${QM_RING.map((n) => chart.palaces[n]).find((x) => x.stars.includes("天心")).dir}方。` : ""}`],
      ["什麼時候", hours.length ? `接下來一天比較好的時辰：${hours.map((h) => `${hm(h.t)} 起的${hourName(h.t)}（${QM_GRADE[h.j.grade][0]}）`).join("、")}。可以把重要的事排在這些時段。` : "接下來一天的時辰都沒有比現在更好，事情不急的話可以改天再看。"],
      chart.still || chart.reverse ? ["整盤", chart.still ? "伏吟：九星都在原位不動，事情停滯、重複，宜守不宜攻。" : "反吟：九星都轉到對面，事情反覆、來回變卦，做決定要留退路。"] : null,
      ["具體建議", qmAdvice(j, key).join("\n")],
    ].filter(Boolean);
    const reading = el("section", "card reading-card no-fold", [
      el("h2", null, "解讀"),
      ...parts.map(([title, text]) => el("div", "reading-part", [el("h5", null, title), el("p", null, text)])),
    ]);

    const order = [4, 9, 2, 3, 5, 7, 8, 1, 6];
    const board = el("section", "card no-fold", [
      el("h2", null, "奇門盤"),
      el("p", "hint", `${chart.termName}・${chart.yang ? "陽" : "陰"}遁${QM_NUM[chart.ju]}局（${chart.yuan}元）・值符${chart.leadStar}・值使${chart.leadDoor}・旬空${chart.emptyBranches.join("")}・馬星${chart.horseBranch}`),
      el("div", "qm-board", order.map((n) => (n === 5
        ? el("div", "qm-cell center", [el("small", "qm-where", "中五"), el("b", "qm-stem earth", chart.earth[5]), el("small", null, "寄坤二")])
        : cell(chart.palaces[n], j)))),
      el("p", "hint", `上南下北、左東右西（傳統方位圖）。每格由上到下：八神、九星與天盤干、八門與地盤干。金框是用神，「你」是${mine ? "你的年命（出生年的天干）" : "日干"}所在。`),
    ]);

    const basis = el("section", "card", [
      el("h2", null, "依據與限制"),
      el("p", null, "時家奇門，轉盤法。節氣用實際交節時刻，上中下元用拆補法（看符頭甲、己日的地支）；地盤依局數排六儀三奇，值符隨時干、值使隨時辰，中五寄坤二。吉凶看八門、九星、八神、天盤地盤干的格局，加上門迫、擊刑、空亡，再看用神宮和日干宮的五行生剋。"),
      el("p", null, "奇門遁甲流派很多（轉盤和飛盤、拆補和置閏），不同軟體排出來偶爾會差一局。格局只收常見而說法一致的；分數是本站把傳統吉凶換成加減分，只能當參考。"),
    ]);

    const mineCard = mine ? personalCard(mine, [
      personalElementNote(mine, p.element, `用神落在${p.name}宮，`),
      key !== "travel" && best.n !== p.n ? personalElementNote(mine, best.element, `吉方${best.dir}是${best.name}宮，`) : null,
      personalDayNote(mine, date),
    ].filter(Boolean)) : null;
    out.replaceChildren(...[summary, reading, mineCard, board, basis].filter(Boolean));
    out.hidden = false;
    out.scrollIntoView({ block: "start" });
  }

  function qmAdvice(j, key) {
    const list = [];
    const p = j.palace;
    if (j.grade === "bad") list.push("這個時辰不利，不急的事改到上面列的好時辰再做；非做不可，就往吉方去、多做準備、留好退路。");
    else if (j.grade === "flat") list.push("時機普通，成敗看準備。把細節想清楚再行動。");
    else list.push("時機不錯，可以主動推進。");
    if (p.empty) list.push("用神逢空亡：現在談的事容易落空，或要等一段時間才兌現，不要把話說死。");
    if (p.god === "玄武" || p.heaven.includes("庚")) list.push("防小人、防被騙：重要的事留書面紀錄。");
    if (p.god === "螣蛇") list.push("消息可能反覆或不實，多確認一次再相信。");
    if (p.god === "白虎") list.push("避免衝突，有爭執時先退一步。");
    if (key === "money" && QM_DOOR_INFO[p.door][0] < 0) list.push("生門落在不好的組合，投資、借貸先保守。");
    if (key === "love") list.push(p.score > 0 ? "適合表白、約會、談下一步。" : "感情的事先溝通、少試探，不急著逼對方表態。");
    if (key === "study") list.push("考試、交件把資料再檢查一遍，文書最怕小錯。");
    if (key === "health") list.push("身體的事以醫生的診斷為準，奇門只能參考時機和方位。");
    if (key === "money" || key === "work" || key === "other") list.push(`要談事、見人，可以約在${j.best.dir}方的地點，或坐在面向${j.best.dir}的位置。`);
    if (key === "travel") list.push(`出門往${j.best.dir}方最順；要往凶門（死、驚、傷）所在的方向，就提早出發、多留時間。`);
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
