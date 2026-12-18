// 奇門遁甲排盤核心（不碰畫面）：時家、日家、月家、年家四種盤；定局可選拆補法或置閏法，排盤可選轉盤或飛盤。
// 盤上的每一宮都附上：九星、八門、八神（飛盤為九神）、天盤干、地盤干、暗干、旺衰、門宮生剋、十干克應、擊刑、入墓、得使、空亡、馬星。
// 需要 divination.js（STEMS、BRANCHES）、najia.js（ganzhiAt、solarLongitudeAt）。

// ── 基本資料 ──
const QM_PALACE = { 1: ["坎", "北", "水"], 2: ["坤", "西南", "土"], 3: ["震", "東", "木"], 4: ["巽", "東南", "木"], 5: ["中", "中央", "土"], 6: ["乾", "西北", "金"], 7: ["兌", "西", "金"], 8: ["艮", "東北", "土"], 9: ["離", "南", "火"] };
const QM_NUM = "零一二三四五六七八九";
const QM_RING = [1, 8, 3, 4, 9, 2, 7, 6]; // 外八宮，順時針（轉盤用）
const QM_STARS = { 1: "天蓬", 2: "天芮", 3: "天衝", 4: "天輔", 5: "天禽", 6: "天心", 7: "天柱", 8: "天任", 9: "天英" };
const QM_DOORS = { 1: "休門", 2: "死門", 3: "傷門", 4: "杜門", 6: "開門", 7: "驚門", 8: "生門", 9: "景門" };
const QM_DOOR_SEQ = [1, 2, 3, 4, 6, 7, 8, 9]; // 飛盤八門的先後（依原本的宮數）
const QM_GODS_ZHUAN = ["值符", "螣蛇", "太陰", "六合", "白虎", "玄武", "九地", "九天"];
const QM_GODS_FEI = { yang: ["值符", "螣蛇", "太陰", "六合", "勾陳", "太常", "朱雀", "九地", "九天"], yin: ["值符", "螣蛇", "太陰", "六合", "白虎", "太常", "玄武", "九地", "九天"] };
const QM_QIYI = "戊己庚辛壬癸丁丙乙"; // 六儀三奇的佈法順序
const QM_XUN_YI = "戊己庚辛壬癸"; // 甲子戊、甲戌己、甲申庚、甲午辛、甲辰壬、甲寅癸
const QM_XUN_NAME = ["甲子", "甲戌", "甲申", "甲午", "甲辰", "甲寅"];
const QM_BRANCH_PALACE = [1, 8, 8, 3, 4, 4, 9, 2, 2, 7, 6, 6]; // 子丑寅卯辰巳午未申酉戌亥所在的宮
const QM_ELEMENTS = "木火土金水";
const QM_STEM_ELEMENT = "木木火火土土金金水水";
const QM_DOOR_ELEMENT = { 休門: "水", 生門: "土", 傷門: "木", 杜門: "木", 景門: "火", 死門: "土", 驚門: "金", 開門: "金" };
const QM_STAR_ELEMENT = { 天蓬: "水", 天芮: "土", 天衝: "木", 天輔: "木", 天禽: "土", 天心: "金", 天柱: "金", 天任: "土", 天英: "火" };
const qmRelation = (a, b) => (QM_ELEMENTS.indexOf(b) - QM_ELEMENTS.indexOf(a) + 5) % 5; // 0 比和、1 a 生 b、2 a 剋 b、3 b 剋 a、4 b 生 a
const qmStemElement = (s) => QM_STEM_ELEMENT[STEMS.indexOf(s)];
const qmNext = (p, step) => ((((p - 1 + step) % 9) + 9) % 9) + 1; // 洛書九宮數序上前後移動

// 二十四節氣的局數（從春分起，每 15 度一個）：[節氣, 上元, 中元, 下元]，正數陽遁、負數陰遁
const QM_TERMS = [
  ["春分", 3, 9, 6], ["清明", 4, 1, 7], ["穀雨", 5, 2, 8], ["立夏", 4, 1, 7], ["小滿", 5, 2, 8], ["芒種", 6, 3, 9],
  ["夏至", -9, -3, -6], ["小暑", -8, -2, -5], ["大暑", -7, -1, -4], ["立秋", -2, -5, -8], ["處暑", -1, -4, -7], ["白露", -9, -3, -6],
  ["秋分", -7, -1, -4], ["寒露", -6, -9, -3], ["霜降", -5, -8, -2], ["立冬", -6, -9, -3], ["小雪", -5, -8, -2], ["大雪", -4, -7, -1],
  ["冬至", 1, 7, 4], ["小寒", 2, 8, 5], ["大寒", 3, 9, 6], ["立春", 8, 5, 2], ["雨水", 9, 6, 3], ["驚蟄", 1, 7, 4],
];
const QM_TERM_MANGZHONG = 5, QM_TERM_XIAZHI = 6, QM_TERM_DAXUE = 17, QM_TERM_DONGZHI = 18;

// ── 吉凶資料：[分數, 白話] ──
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
  九地: [1, "穩守、慢慢累積"], 九天: [1, "高遠、適合主動進取"], 太常: [1, "宴會、婚禮、衣食，守成有福"],
  螣蛇: [-1, "虛驚、反覆、消息不實"], 玄武: [-1, "小人、欺騙、遺失"], 朱雀: [-1, "口舌、是非、文書爭議"],
  勾陳: [-1, "糾纏、拖延、田土官非"], 白虎: [-2, "衝突、凶險、傷災"],
};

// 十干克應：天盤干加地盤干。[名稱, 分數, 白話]
const QM_KEYING = {
  戊戊: ["伏吟", -1, "事情原地踏步，宜守不宜動"], 戊乙: ["青龍合會", 1, "吉門則吉、凶門則凶，有人相助"], 戊丙: ["青龍返首", 2, "大吉，做事順、有貴人"],
  戊丁: ["青龍耀明", 1, "求名、見貴人有利"], 戊己: ["貴人入獄", -1, "公事私事都受阻"], 戊庚: ["值符飛宮", -2, "好事變差、壞事更壞，主事者不穩"],
  戊辛: ["青龍折足", -1, "有吉門尚可謀，遇凶門防破財、腳傷"], 戊壬: ["青龍入天牢", -1, "事情被困，不宜求事"], 戊癸: ["青龍華蓋", 0, "吉門可得福，凶門多阻礙"],
  乙乙: ["日奇伏吟", -1, "不宜求官求名，安分守己為上"], 乙丙: ["奇儀順遂", 1, "順利，有升遷、進展"], 乙丁: ["奇儀相佐", 1, "文書、合作順利，百事可為"],
  乙戊: ["利陰害陽", 0, "利於私下進行、女性的事，明著做不利"], 乙己: ["日奇入霧", -1, "被事情蒙蔽、看不清，凶門更凶"], 乙庚: ["日奇被刑", -1, "爭財爭產，夫妻各有心思"],
  乙辛: ["青龍逃走", -2, "人財兩失、合作破裂"], 乙壬: ["日奇入地", -1, "上下失序，有官司是非"], 乙癸: ["華蓋逢星", 0, "適合退隱、避難，不宜張揚"],
  丙乙: ["日月並行", 1, "公事私事都順"], 丙丙: ["月奇悖師", -1, "文書催逼、有損耗遺失"], 丙丁: ["月奇朱雀", 1, "文書消息有利，貴人相助"],
  丙戊: ["飛鳥跌穴", 2, "大吉，主動出擊容易成功"], 丙己: ["火悖入刑", -1, "防刑罰官非，文書不通"], 丙庚: ["熒入太白", -1, "有是非、防盜，但對方會退"],
  丙辛: ["謀事就成", 1, "謀事能成，病人無大礙"], 丙壬: ["火入天羅", -1, "主動出擊不利，是非多"], 丙癸: ["華蓋悖師", -1, "小人暗害，災禍頻生"],
  丁乙: ["人遁吉格", 1, "貴人提拔，婚姻財物有喜"], 丁丙: ["星隨月轉", 1, "有人提拔；得意時防樂極生悲"], 丁丁: ["星奇伏吟", 1, "文書消息將至，喜事順心"],
  丁戊: ["青龍轉光", 2, "升遷有望，名利雙收"], 丁己: ["火入勾陳", -1, "私情、仇怨，事因女性而起"], 丁庚: ["文書阻隔", -1, "文書受阻、消息不通，出門的人會回來"],
  丁辛: ["朱雀入獄", -1, "在位者失位，受困者獲釋"], 丁壬: ["奇儀相合", 1, "貴人有恩，官司公平"], 丁癸: ["朱雀投江", -2, "文書出錯、消息落空、口舌官非"],
  己乙: ["墓神不明", -1, "事情不明朗，宜低調"], 己丙: ["火悖地戶", -1, "防被陷害、感情糾紛"], 己丁: ["朱雀入墓", 0, "文書官司先難後易"],
  己戊: ["犬遇青龍", 1, "吉門則謀事順、得上司賞識；凶門則白費心思"], 己己: ["地戶逢鬼", -2, "百事不順，病者危"], 己庚: ["刑格返名", -1, "先出手的人不利，防被暗算"],
  己辛: ["遊魂入墓", -1, "有說不清的困擾，家中不寧"], 己壬: ["地網高張", -1, "防私情、糾紛與傷害"], 己癸: ["地刑玄武", -2, "疾病沉重，或有官司牢獄"],
  庚乙: ["太白逢星", -1, "退守則吉、冒進則凶"], 庚丙: ["太白入熒", -1, "防小偷、被人算計"], 庚丁: ["亭亭之格", -1, "因私情惹官司，吉門可解"],
  庚戊: ["天乙伏宮", -2, "大環境、上司不利，百事難成"], 庚己: ["刑格", -2, "防官司、刑傷"], 庚庚: ["太白同宮", -2, "爭鬥激烈，有官災橫禍"],
  庚辛: ["白虎干格", -2, "不宜遠行，防交通意外"], 庚壬: ["小格", -1, "遠行迷路，消息難通"], 庚癸: ["大格", -2, "行動受阻，出門不利"],
  辛乙: ["白虎猖狂", -2, "破財、受傷、人際衝突"], 辛丙: ["干合悖師", 0, "吉門則吉、凶門則凶，防因財生事"], 辛丁: ["獄神得奇", 1, "做生意獲利，困境中得解"],
  辛戊: ["困龍被傷", -1, "防官司破財，安分尚可、妄動有禍"], 辛己: ["入獄自刑", -1, "下屬背離，有苦難言"], 辛庚: ["白虎出力", -2, "硬碰硬，兩敗俱傷"],
  辛辛: ["伏吟天庭", -1, "公事難成、私事可為"], 辛壬: ["凶蛇入獄", -1, "兩方爭奪，糾紛不斷"], 辛癸: ["天牢華蓋", -1, "看不清方向，容易誤入陷阱"],
  壬乙: ["小蛇得勢", 1, "柔中帶剛，女性得助、男性通達"], 壬丙: ["水蛇入火", -1, "官非刑罰接連不斷"], 壬丁: ["干合蛇刑", 0, "文書牽連，貴人匆忙，男吉女凶"],
  壬戊: ["小蛇化龍", 1, "有機會發達，喜事臨門"], 壬己: ["反吟蛇刑", -1, "大禍將至，安守可保平安"], 壬庚: ["太白擒蛇", 0, "官司公平，是非分明"],
  壬辛: ["螣蛇相纏", -1, "就算遇吉門也不安穩，防被欺瞞"], 壬壬: ["蛇入地羅", -1, "外有糾纏，內事不順"], 壬癸: ["幼女姦淫", -1, "防家醜外揚、感情是非"],
  癸乙: ["華蓋逢星", 1, "有地位的人祿位穩，一般人平安"], 癸丙: ["華蓋悖師", -1, "一般人不利，只有上位者見喜"], 癸丁: ["螣蛇夭矯", -2, "文書官司纏身，難以脫身"],
  癸戊: ["天乙會合", 1, "吉門宜求財、婚姻，有人促成"], 癸己: ["華蓋地戶", -1, "消息受阻，宜躲避"], 癸庚: ["太白入網", -1, "用強硬手段相爭，反而自招罪責"],
  癸辛: ["網蓋天牢", -2, "問病問官司大凶"], 癸壬: ["復見螣蛇", -1, "婚姻反覆，感情糾纏"], 癸癸: ["天網四張", -2, "處處受困，病訟皆不利"],
};
const QM_PUNISH = { 戊: 3, 己: 2, 庚: 8, 辛: 9, 壬: 4, 癸: 4 }; // 六儀擊刑：天盤儀落在這一宮
const QM_QI_TOMB = { 乙: 2, 丙: 6, 丁: 8 }; // 三奇入墓：乙臨坤、丙臨乾、丁臨艮
const QM_QI_USE = { 乙: "己辛", 丙: "戊庚", 丁: "壬癸" }; // 三奇得使：天盤奇加在這些地盤儀上
const QM_HOUR_TOMB = ["丙戌", "丁丑", "戊戌", "己丑", "壬辰", "癸未"]; // 時干入墓

// ── 流派設定（存在本機）──
const QM_METHOD_KEY = "ui-qimen";
function qmMethod() {
  try { const m = JSON.parse(localStorage.getItem(QM_METHOD_KEY) || "{}"); return { ju: m.ju === "zhirun" ? "zhirun" : "chaibu", pan: m.pan === "fei" ? "fei" : "zhuan" }; } catch { return { ju: "chaibu", pan: "zhuan" }; }
}
function qmSetMethod(m) {
  try { localStorage.setItem(QM_METHOD_KEY, JSON.stringify({ ...qmMethod(), ...m })); } catch {}
}
const QM_METHOD_LABEL = { chaibu: "拆補法", zhirun: "置閏法", zhuan: "轉盤", fei: "飛盤" };
const QM_KIND_LABEL = { hour: "時盤", day: "日盤", month: "月盤", year: "年盤" };

// ── 日數與節氣 ──
const qmDayNum = (date) => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) + (date.getHours() >= 23 ? 1 : 0); // 晚上 11 點後算隔天
const qmDayIndex = (dn) => (((dn + 2440588 + 49) % 60) + 60) % 60; // 這一天的干支序（甲子 = 0）
const qmPairIndex = (stem, branch) => [...Array(60).keys()].find((n) => n % 10 === stem && n % 12 === branch);
const qmPair = (n) => STEMS[n % 10] + BRANCHES[n % 12];

// 某一年（西元）裡所有節氣交接的時刻，算過就存起來
const QM_TERM_CACHE = {};
function qmTermsOfYear(year) {
  if (QM_TERM_CACHE[year]) return QM_TERM_CACHE[year];
  const list = [];
  const end = new Date(year + 1, 0, 1).getTime();
  let t = new Date(year, 0, 1).getTime() - 86400000;
  let target = Math.ceil(solarLongitudeAt(t) / 15) * 15;
  for (;;) {
    let guess = t + ((((target - solarLongitudeAt(t)) % 360) + 360) % 360) / 0.9856474 * 86400000;
    for (let i = 0; i < 5; i++) {
      const diff = ((target - solarLongitudeAt(guess) + 540) % 360) - 180;
      guess += (diff / 0.9856474) * 86400000;
      if (Math.abs(diff) < 1e-6) break;
    }
    if (guess >= end) break;
    if (guess >= new Date(year, 0, 1).getTime()) {
      const d = new Date(guess);
      list.push({ index: Math.round(target / 15) % 24, time: guess, day: qmDayNum(d) });
    }
    t = guess + 86400000;
    target = (target + 15) % 360;
  }
  QM_TERM_CACHE[year] = list;
  return list;
}
const qmTermsBetween = (fromYear, toYear) => { const out = []; for (let y = fromYear; y <= toYear; y++) out.push(...qmTermsOfYear(y)); return out; };

// ── 定局 ──
// 拆補法：節氣看實際交節時刻；上中下元看符頭（最近的甲日或己日）的地支
function qmJuChaibu(instant, gz) {
  const termIndex = Math.floor(solarLongitudeAt(instant) / 15) % 24;
  const fuTou = gz.dayIndex - (gz.dayIndex % 5);
  const yuan = [0, 3, 6, 9].includes(fuTou % 12) ? 0 : [2, 5, 8, 11].includes(fuTou % 12) ? 1 : 2;
  const v = QM_TERMS[termIndex][1 + yuan];
  return { termIndex, termName: QM_TERMS[termIndex][0], yuan, yang: v > 0, ju: Math.abs(v), fuTou: qmPair(fuTou) };
}

// 置閏法：上元符頭（甲子、己卯、甲午、己酉日）每 15 天一個，依序接下一個節氣。
// 符頭跑在節氣前面叫超神，落後叫接氣；到了芒種、大雪，如果下一個符頭還比下一個節氣早 9 天以上（含頭算 9 天、日數差 8 天），
// 就把芒種或大雪的上中下三元再用一次（閏奇），把符頭拉回來。依《奇門遁甲統宗》康熙五十七年的置閏實例核對。
const QM_ZHIRUN_CACHE = {};
function qmZhirunBlocks(year) {
  if (QM_ZHIRUN_CACHE[year]) return QM_ZHIRUN_CACHE[year];
  const terms = qmTermsBetween(year - 9, year + 1);
  const firstSolstice = terms.findIndex((t) => t.index === QM_TERM_XIAZHI || t.index === QM_TERM_DONGZHI);
  const t0 = terms[firstSolstice];
  // 起點：離這個至日最近、而且日數差在 -6 到 8 天之間的上元符頭；往後推幾次閏之後，起點的誤差就消失了
  let start = t0.day - ((qmDayIndex(t0.day) % 15) + 15) % 15;
  while (t0.day - start > 8) start += 15;
  while (t0.day - start < -6) start -= 15;
  const blocks = [{ start, term: firstSolstice, leap: false, gap: t0.day - start }];
  while (blocks[blocks.length - 1].start < terms[terms.length - 1].day) {
    const prev = blocks[blocks.length - 1];
    const next = prev.start + 15;
    const candidate = prev.term + 1;
    if (candidate >= terms.length) break;
    const gap = terms[candidate].day - next;
    const leapTerm = terms[prev.term].index === QM_TERM_MANGZHONG || terms[prev.term].index === QM_TERM_DAXUE;
    if (!prev.leap && leapTerm && gap >= 8) blocks.push({ start: next, term: prev.term, leap: true, gap: terms[prev.term].day - next });
    else blocks.push({ start: next, term: candidate, leap: false, gap });
  }
  const out = blocks.map((b) => ({ start: b.start, termIndex: terms[b.term].index, termDay: terms[b.term].day, leap: b.leap }));
  QM_ZHIRUN_CACHE[year] = out;
  return out;
}
function qmJuZhirun(date) {
  const dn = qmDayNum(date);
  const blocks = qmZhirunBlocks(date.getFullYear());
  const block = [...blocks].reverse().find((b) => b.start <= dn);
  const yuan = Math.min(2, Math.floor((dn - block.start) / 5));
  const v = QM_TERMS[block.termIndex][1 + yuan];
  const gap = block.termDay - block.start;
  return {
    termIndex: block.termIndex, termName: QM_TERMS[block.termIndex][0], yuan, yang: v > 0, ju: Math.abs(v), leap: block.leap,
    fuTou: qmPair(qmDayIndex(block.start)),
    chaojie: block.leap ? "閏奇" : gap > 0 ? `超神 ${gap} 天` : gap < 0 ? `接氣 ${-gap} 天` : "正授",
  };
}

// 日家奇門：離冬至最近的甲子日起陽遁一局，每 60 天換一元（一、七、四局）；離夏至最近的甲子日起陰遁九局（九、三、六局）
function qmJuDay(date) {
  const dn = qmDayNum(date);
  const y = date.getFullYear();
  const starts = qmTermsBetween(y - 1, y + 1).filter((t) => t.index === QM_TERM_DONGZHI || t.index === QM_TERM_XIAZHI).map((t) => {
    const before = t.day - qmDayIndex(t.day);
    return { start: t.day - before <= 30 ? before : before + 60, yang: t.index === QM_TERM_DONGZHI };
  });
  const s = starts.filter((x) => x.start <= dn).pop();
  const yuan = Math.floor((dn - s.start) / 60) % 3;
  return { yuan, yang: s.yang, ju: (s.yang ? [1, 7, 4] : [9, 3, 6])[yuan], termName: s.yang ? "冬至" : "夏至" };
}

// 月家奇門：以年的符頭（甲、己年）定元，每元五年（60 個月）。符頭年支子午卯酉為上元陰七局、寅申巳亥為中元陰一局、辰戌丑未為下元陰四局
function qmJuMonth(gz) {
  const fu = gz.yearIndex - (gz.yearIndex % 5);
  const b = fu % 12;
  const yuan = b % 3 === 0 ? 0 : b % 3 === 2 ? 1 : 2;
  return { yuan, yang: false, ju: [7, 1, 4][yuan], fuTou: qmPair(fu) };
}

// 年家奇門：六十年一元，1864 年甲子起上元陰一局，1924 中元陰四局，1984 下元陰七局
function qmJuYear(gz, date) {
  let y = date.getFullYear();
  if (((y - 4) % 60 + 60) % 60 !== gz.yearIndex) y -= 1;
  const yuan = ((Math.floor((y - 1864) / 60) % 3) + 3) % 3;
  return { yuan, yang: false, ju: [1, 4, 7][yuan], startYear: 1864 + Math.floor((y - 1864) / 60) * 60 };
}

// ── 排盤：給陰陽遁、局數、當值的干支序（時盤是時柱、日盤是日柱……），排出九宮 ──
function qmBuild(yang, ju, n, pan) {
  const earth = {};
  for (let k = 0; k < 9; k++) earth[qmNext(ju, yang ? k : -k)] = QM_QIYI[k];
  const earthPalace = (stem) => Number(Object.keys(earth).find((p) => earth[p] === stem));
  const xun = Math.floor(n / 10);
  const xunYi = QM_XUN_YI[xun];
  const fuPalace = earthPalace(xunYi); // 旬首所在的宮
  const stemChar = n % 10 === 0 ? xunYi : STEMS[n % 10]; // 甲遁在旬首儀下
  const steps = n % 10;
  const palaces = {};
  for (let p = 1; p <= 9; p++) {
    palaces[p] = { n: p, name: QM_PALACE[p][0], dir: QM_PALACE[p][1], element: QM_PALACE[p][2], earth: earth[p], earths: [earth[p]], heaven: [], stars: [], door: null, god: null, hidden: null };
  }
  let target, doorAt, leadStar, leadDoor, starShift = null, doorShift = null;
  if (pan === "fei") {
    // 飛盤：九星帶著原宮的地盤干，從值符所在的宮依洛書數序飛出去，陽遁順飛、陰遁逆飛；中五也有星、有神，但沒有門
    target = earthPalace(stemChar);
    leadStar = QM_STARS[fuPalace];
    for (let k = 0; k < 9; k++) {
      const from = qmNext(fuPalace, k);
      const dest = palaces[qmNext(target, yang ? k : -k)];
      dest.stars.push(QM_STARS[from]);
      dest.heaven.push(earth[from]);
    }
    // 值使：從旬首的宮每過一個干支走一宮（含中五）；落中五時陽遁寄艮八、陰遁寄坤二。其他門依序跟著飛，跳過中五
    const doorHome = fuPalace === 5 ? (yang ? 8 : 2) : fuPalace;
    leadDoor = QM_DOORS[doorHome];
    doorAt = qmNext(fuPalace, yang ? steps : -steps);
    if (doorAt === 5) doorAt = yang ? 8 : 2;
    const i0 = QM_DOOR_SEQ.indexOf(doorHome);
    let at = doorAt;
    for (let k = 0; k < 8; k++) {
      palaces[at].door = QM_DOORS[QM_DOOR_SEQ[(i0 + k) % 8]];
      at = qmNext(at, yang ? 1 : -1);
      if (at === 5) at = qmNext(at, yang ? 1 : -1);
    }
    const gods = QM_GODS_FEI[yang ? "yang" : "yin"];
    gods.forEach((g, k) => { palaces[qmNext(target, yang ? k : -k)].god = g; });
  } else {
    // 轉盤：值符星帶著原宮的地盤干轉到時干所在的宮，其他星沿外八宮依序跟著轉；天禽跟著天芮（中五寄坤二）
    const home = fuPalace === 5 ? 2 : fuPalace;
    leadStar = QM_STARS[fuPalace];
    leadDoor = QM_DOORS[home];
    target = earthPalace(stemChar);
    if (target === 5) target = 2;
    starShift = (QM_RING.indexOf(target) - QM_RING.indexOf(home) + 8) % 8;
    QM_RING.forEach((p, i) => {
      const dest = palaces[QM_RING[(i + starShift) % 8]];
      dest.stars.push(QM_STARS[p]);
      dest.heaven.push(earth[p]);
      if (p === 2) { dest.stars.push("天禽"); dest.heaven.push(earth[5]); }
    });
    palaces[2].earths.push(earth[5]); // 中五的地盤干寄在坤二
    doorAt = qmNext(fuPalace, yang ? steps : -steps);
    if (doorAt === 5) doorAt = 2;
    doorShift = (QM_RING.indexOf(doorAt) - QM_RING.indexOf(home) + 8) % 8;
    QM_RING.forEach((p, i) => { palaces[QM_RING[(i + doorShift) % 8]].door = QM_DOORS[p]; });
    const godStart = QM_RING.indexOf(target);
    QM_GODS_ZHUAN.forEach((g, k) => { palaces[QM_RING[(godStart + (yang ? k : -k) + 16) % 8]].god = g; });
  }
  // 暗干：值使門落的宮放當值的天干，其餘依六儀三奇的順序，陽遁順飛、陰遁逆飛
  const h0 = QM_QIYI.indexOf(stemChar);
  for (let k = 0; k < 9; k++) palaces[qmNext(doorAt, yang ? k : -k)].hidden = QM_QIYI[(h0 + k) % 9];

  const ring = pan === "fei" ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : QM_RING;
  const sameStars = ring.every((p) => palaces[p].stars[0] === QM_STARS[p] || (p === 5 && !palaces[p].stars.length));
  const oppStars = ring.filter((p) => p !== 5).every((p) => palaces[p].stars[0] === QM_STARS[10 - p]);
  const sameDoors = QM_RING.every((p) => palaces[p].door === QM_DOORS[p]);
  const oppDoors = QM_RING.every((p) => palaces[p].door === QM_DOORS[10 - p]);
  return {
    pan, yang, ju, n, earth, palaces, xunYi, xunName: QM_XUN_NAME[xun], fuPalace, stemChar, target, doorAt, leadStar, leadDoor,
    starStill: sameStars, starReverse: oppStars, doorStill: sameDoors, doorReverse: oppDoors,
    still: sameStars, reverse: oppStars,
  };
}

// ── 旺衰 ──
const qmSeason = (monthBranch) => "水土木木土火火土金金土水"[BRANCHES.indexOf(monthBranch)]; // 月令五行（四季月為土）
function qmDoorState(door, season) { // 八門：旺相休囚死
  const r = qmRelation(QM_DOOR_ELEMENT[door], season);
  return ["旺", "休", "囚", "死", "相"][r];
}
function qmStarState(star, season) { // 九星：我生者旺、同我者相、生我者休、剋我者囚、我剋者廢
  const r = qmRelation(QM_STAR_ELEMENT[star], season);
  return ["相", "旺", "廢", "囚", "休"][r];
}
const QM_STATE_TEXT = { 旺: "當令最強", 相: "得令有力", 休: "休息、力量普通", 囚: "受制、力量弱", 死: "失令、最弱", 廢: "失令、最弱" };

// 一個宮的完整分析與分數
function qmAnalyzePalace(p, chart) {
  const notes = [];
  let score = 0;
  const season = chart.season;
  // 八門
  if (p.door) {
    const [ds] = QM_DOOR_INFO[p.door];
    p.doorState = qmDoorState(p.door, season);
    score += ds;
    if (ds > 0 && "旺相".includes(p.doorState)) score += 1;
    if (ds < 0 && "旺相".includes(p.doorState)) score -= 1;
    const doorEl = QM_DOOR_ELEMENT[p.door];
    const r = qmRelation(doorEl, p.element);
    p.doorRel = r === 2 ? "迫" : r === 3 ? "制" : r === 1 ? "門生宮" : r === 4 ? "宮生門" : "比和";
    if (r === 2) { score -= 1; notes.push({ tone: "bad", text: `門迫（${p.door}${doorEl}剋${p.name}宮${p.element}）：${ds > 0 ? "吉門被迫，好事打折扣" : "凶門被迫，壞事更凶"}` }); }
    if (r === 3) notes.push({ tone: ds > 0 ? "caution" : "good", text: `門制（${p.name}宮${p.element}剋${p.door}${doorEl}）：${ds > 0 ? "吉門受制，好事難以全成" : "凶門受制，壞事發作不起來"}` });
    if (r === 4 && ds > 0) { score += 1; notes.push({ tone: "good", text: `宮生門（${p.name}宮${p.element}生${p.door}${doorEl}）：吉門得到幫助，力量加強` }); }
  }
  // 九星（取第一顆；轉盤坤宮多一顆天禽）
  const starScore = Math.max(...p.stars.map((s) => QM_STAR_INFO[s][0]));
  if (p.stars.length) {
    p.starState = qmStarState(p.stars[0], season);
    score += starScore;
    if (starScore > 0 && "旺相".includes(p.starState)) score += 1;
    if (starScore < 0 && "旺相".includes(p.starState)) score -= 1;
    if (starScore < 0 && "囚廢".includes(p.starState)) score += 1;
  }
  if (p.god) score += QM_GOD_INFO[p.god][0];
  // 十干克應
  p.patterns = [];
  for (const h of p.heaven) {
    for (const e of p.earths) {
      const k = QM_KEYING[h + e];
      if (k && !p.patterns.some((x) => x.key === h + e)) p.patterns.push({ key: h + e, heaven: h, earth: e, name: k[0], score: k[1], text: k[2] });
    }
  }
  if (p.patterns.length) {
    const sum = p.patterns.reduce((a, x) => a + x.score, 0);
    score += Math.max(-3, Math.min(3, sum));
  }
  // 三奇、擊刑、入墓、得使
  for (const h of p.heaven) {
    if ("乙丙丁".includes(h)) {
      if (QM_QI_TOMB[h] === p.n) { score -= 1; notes.push({ tone: "bad", text: `三奇入墓（天盤${h}落${p.name}宮）：有助力也用不上，事情被埋住` }); }
      else { score += 1; notes.push({ tone: "good", text: `得${h === "乙" ? "日" : h === "丙" ? "月" : "星"}奇（天盤${h}）：有轉機、有助力` }); }
      if (p.earths.some((e) => QM_QI_USE[h].includes(e))) { score += 1; notes.push({ tone: "good", text: `三奇得使（天盤${h}加地盤${p.earths.find((e) => QM_QI_USE[h].includes(e))}）：吉氣更足` }); }
    }
    if (QM_PUNISH[h] === p.n) { score -= 1; notes.push({ tone: "bad", text: `六儀擊刑（天盤${h}落${p.name}宮）：容易受挫、有損傷` }); }
  }
  if (p.n === chart.doorAt && p.earths.includes("丁")) { score += 1; notes.push({ tone: "good", text: "玉女守門（值使門臨地盤丁奇）：適合私下聚會、談感情、辦喜事" }); }
  if (p.empty) { score -= 1; notes.push({ tone: "caution", text: "空亡：事情容易落空或拖延，過了這個時段才實現" }); }
  if (p.horse) notes.push({ tone: "neutral", text: "馬星：變動快，適合移動、出門" });
  p.score = score;
  p.notes = notes;
  return p;
}

// ── 起局：kind 為 hour（時家）、day（日家）、month（月家）、year（年家） ──
// date 是當地鐘面時間；出生盤這類「別的時區的鐘面時間」另外用 opts.instant 給真正的時刻（算節氣用）
function qimenChart(date, opts = {}) {
  const kind = opts.kind || "hour";
  const method = { ...qmMethod(), ...(opts.method || {}) };
  const instant = opts.instant == null ? date.getTime() : opts.instant;
  const gz = ganzhiAt(date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), instant, true);
  const hourN = qmPairIndex(gz.hourIndex[0], gz.hourIndex[1]);
  const monthN = qmPairIndex(gz.monthIndex[0], gz.monthIndex[1]);
  let juInfo, n;
  if (kind === "year") { juInfo = qmJuYear(gz, date); n = gz.yearIndex; }
  else if (kind === "month") { juInfo = qmJuMonth(gz); n = monthN; }
  else if (kind === "day") { juInfo = qmJuDay(date); n = gz.dayIndex; }
  else { juInfo = method.ju === "zhirun" ? qmJuZhirun(date) : qmJuChaibu(instant, gz); n = hourN; }
  const base = qmBuild(juInfo.yang, juInfo.ju, n, method.pan);
  const chart = { ...base, ...juInfo, kind, method, date, gz, hourN, monthN, season: qmSeason(gz.monthBranch), pillar: qmPair(n) };
  chart.yuanName = "上中下"[juInfo.yuan];

  // 旬空與馬星（看當值的那一柱）
  const xunStart = n - (n % 10);
  const empty = [(xunStart + 10) % 12, (xunStart + 11) % 12];
  empty.forEach((b) => { chart.palaces[QM_BRANCH_PALACE[b]].empty = true; });
  const horse = [2, 11, 8, 5][(n % 12) % 4];
  chart.palaces[QM_BRANCH_PALACE[horse]].horse = true;
  chart.emptyBranches = empty.map((b) => BRANCHES[b]);
  chart.horseBranch = BRANCHES[horse];

  // 四柱的天干（甲遁在旬首儀下）各在哪一宮
  const hide = (idx) => (idx % 10 === 0 ? QM_XUN_YI[Math.floor(idx / 10)] : STEMS[idx % 10]);
  chart.stems = { year: hide(gz.yearIndex), month: hide(monthN), day: hide(gz.dayIndex), hour: hide(hourN) };
  chart.dayStemChar = chart.stems.day;
  chart.hourStemChar = chart.stems.hour;
  chart.stemPalace = (stem) => {
    const order = method.pan === "fei" ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : QM_RING;
    return order.find((p) => chart.palaces[p].heaven.includes(stem)) || null;
  };
  chart.mePalace = chart.stemPalace(chart.dayStemChar);

  const order = method.pan === "fei" ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : QM_RING;
  order.forEach((p) => qmAnalyzePalace(chart.palaces[p], chart));
  chart.order = order;

  // 整盤的格局
  const flags = [];
  if (base.starStill) flags.push({ tone: "caution", name: "伏吟", text: "九星都在原位不動：事情停滯、重複，宜守不宜攻。" });
  if (base.starReverse) flags.push({ tone: "caution", name: "反吟", text: "九星都轉到對面：事情反覆、來回變卦，做決定要留退路。" });
  if (base.doorStill && !base.starStill) flags.push({ tone: "caution", name: "門伏吟", text: "八門都在原位：人事不動，推不太動。" });
  if (base.doorReverse && !base.starReverse) flags.push({ tone: "caution", name: "門反吟", text: "八門都在對面：人事反覆。" });
  if (kind === "hour") {
    const hs = gz.hourIndex[0], ds = gz.dayStem;
    if (qmRelation(QM_STEM_ELEMENT[hs], QM_STEM_ELEMENT[ds]) === 2 && hs % 2 === ds % 2) flags.push({ tone: "bad", name: "五不遇時", text: `時干${STEMS[hs]}剋日干${STEMS[ds]}（同陰陽）：這個時辰百事不宜，重要的事避開。` });
    if (QM_HOUR_TOMB.includes(gz.hour)) flags.push({ tone: "bad", name: "時干入墓", text: `${gz.hour}時，時干坐墓：事情難以開展，宜等下個時辰。` });
  }
  chart.flags = flags;
  return chart;
}

// ── 問事判斷 ──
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
  other: { kind: "stem", name: "時干", why: "一般的事看時干（代表事情本身）落在哪一宮" },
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

const qmLucky = (chart) => chart.order.map((n) => chart.palaces[n]).filter((p) => ["開門", "休門", "生門"].includes(p.door)).sort((a, b) => b.score - a.score);

// meStem：代表問事者的天干（有出生資料時用年命；沒有就用日干）
function qimenJudge(chart, topic, meStem) {
  const use = QM_USE[topic] || QM_USE.other;
  const ring = chart.order.map((n) => chart.palaces[n]);
  const best = qmLucky(chart)[0];
  let palace;
  if (use.kind === "best") palace = best;
  else if (use.kind === "door") palace = ring.find((p) => p.door === use.name);
  else if (use.kind === "god") palace = ring.find((p) => p.god === use.name);
  else if (use.kind === "stem") palace = chart.palaces[chart.stemPalace(chart.hourStemChar) || chart.target];
  else palace = ring.find((p) => p.stars.includes(use.name));
  if (!palace) palace = chart.palaces[chart.target];

  const mePalace = (meStem && chart.stemPalace(meStem)) || chart.mePalace;
  const me = mePalace ? chart.palaces[mePalace] : null;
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
  const flagScore = chart.flags.reduce((a, f) => a + (f.tone === "bad" ? -2 : f.tone === "caution" ? -1 : 0), 0);
  let total, health = null;
  if (topic === "health") {
    // 問病：病星天芮越弱越好；天心（醫生）能剋住天芮的宮，病就治得好
    health = qmHealth(chart, palace, me);
    total = health.score + flagScore;
  } else {
    total = palace.score + relation.score + flagScore - (topic === "travel" ? 2 : 0); // 出門是挑最好的方位，分數先打折
  }
  const [g1, g2, g3] = topic === "health" ? [3, 1, -2] : [6, 2, -2]; // 問病的分數範圍比較窄
  const grade = total >= g1 ? "good" : total >= g2 ? "fair" : total >= g3 ? "flat" : "bad";
  return { use, palace, me, mePalace, relation, total, grade, best, chart, flagScore, health };
}

function qmHealth(chart, ill, me) {
  const notes = [];
  let score = 0;
  const st = ill.starState || qmStarState("天芮", chart.season);
  if ("旺相".includes(st)) { score -= 2; notes.push(`天芮病星${st}（${QM_STATE_TEXT[st]}）：病勢正強，要認真處理。`); }
  else if ("囚廢".includes(st)) { score += 2; notes.push(`天芮病星${st}（${QM_STATE_TEXT[st]}）：病勢不強，比較好控制。`); }
  else notes.push(`天芮病星${st}：病勢普通。`);
  if (ill.door === "死門") { score -= 2; notes.push("天芮遇死門：拖延不得，盡快就醫。"); }
  else if (["生門", "開門", "休門"].includes(ill.door)) { score += 1; notes.push(`天芮遇${ill.door}：有轉好的生機。`); }
  if (ill.god === "白虎") { score -= 1; notes.push("天芮遇白虎：防開刀、外傷。"); }
  if (ill.god === "值符" || ill.god === "九地") { score += 1; notes.push(`天芮遇${ill.god}：病情穩得住。`); }
  const doctor = chart.palaces[chart.order.find((n) => chart.palaces[n].stars.includes("天心"))];
  if (doctor && doctor.n !== ill.n) {
    const r = qmRelation(doctor.element, ill.element);
    if (r === 2) { score += 2; notes.push(`天心（醫生）在${doctor.dir}方${doctor.name}宮，剋住天芮的${ill.name}宮：找對醫生治得好，可以往${doctor.dir}方找醫院。`); }
    else if (r === 3) { score -= 2; notes.push(`天芮的${ill.name}宮反剋天心（醫生）的${doctor.name}宮：病不好治，多問幾位醫生。`); }
    else notes.push(`天心（醫生）在${doctor.dir}方${doctor.name}宮，看醫生可以往這個方向。`);
  }
  if (me && me.n !== ill.n) {
    const r = qmRelation(ill.element, me.element);
    if (r === 2) { score -= 1; notes.push("病星的宮剋你的宮：身體負擔重，別硬撐。"); }
    if (r === 3) { score += 1; notes.push("你的宮剋病星的宮：你壓得住這個病。"); }
  } else if (me) { score -= 1; notes.push("病星就在你的宮：病就在身上，要正視。"); }
  notes.push(`天芮落${ill.name}宮，對應身體的${QM_PALACE_BODY[ill.n]}，這些地方要多注意。`);
  return { score, notes, doctor };
}
const QM_GRADE = { good: ["吉", "good", "時機好，可以放手去做"], fair: ["小吉", "good", "大致順利，注意細節"], flat: ["平", "neutral", "不好不壞，看你怎麼做"], bad: ["不利", "bad", "時機不好，能等就等一等"] };

// 一個時辰的時間範圍：子時從 23 點起，每 2 小時一個
function qmHourStart(date) {
  const d = new Date(date);
  d.setMinutes(0, 0, 0);
  if (d.getHours() % 2 === 0) d.setHours(d.getHours() - 1);
  return d;
}
const qmHourName = (d) => `${BRANCHES[Math.floor(((d.getHours() + 1) % 24) / 2)]}時`;

// 接下來 12 個時辰裡，同一件事比較好的時段
function qimenBetterHours(date, topic, meStem) {
  const start = new Date(qmHourStart(date).getTime() + 7200000);
  const list = [];
  for (let i = 0; i < 12; i++) {
    const t = new Date(start.getTime() + i * 7200000);
    const j = qimenJudge(qimenChart(new Date(t.getTime() + 1800000)), topic, meStem);
    list.push({ t, j });
  }
  return list.filter((x) => x.j.grade === "good" || x.j.grade === "fair").sort((a, b) => b.j.total - a.j.total).slice(0, 3).sort((a, b) => a.t - b.t);
}

// 奇門擇時：指定日期範圍與時段，逐一時辰起局，再和農民曆的黃道吉時、當天宜忌一起比（需要 almanac.js）
const QM_ALMANAC_EVENT = { money: ["交易", "開市", "納財"], work: ["上任", "開市"], love: ["嫁娶", "訂盟", "納采"], study: ["入學"], health: ["求醫", "療病"], travel: ["出行"], other: [] };
function qimenPick(from, topic, meStem, opts = {}) {
  const days = opts.days || 7;
  const fromHour = opts.fromHour == null ? 7 : opts.fromHour;
  const toHour = opts.toHour == null ? 21 : opts.toHour;
  const dirs = opts.dirs || null; // 只要這些方位
  const start = new Date(qmHourStart(from).getTime() + (opts.includeNow ? 0 : 7200000));
  const words = QM_ALMANAC_EVENT[topic] || [];
  const dayCache = {};
  const list = [];
  for (let i = 0; i < days * 12; i++) {
    const t = new Date(start.getTime() + i * 7200000);
    const end = new Date(t.getTime() + 7200000);
    const h = t.getHours();
    if (!opts.allDay && !(h >= fromHour && h + 2 <= toHour)) continue; // 時辰要整個落在想要的時段裡
    const mid = new Date(t.getTime() + 1800000);
    const chart = qimenChart(mid, { method: opts.method });
    const j = qimenJudge(chart, topic, meStem);
    // 往哪走：用神的門是吉門、條件也不差，就往用神的方向；否則往當下最好的吉門
    const useGood = j.palace.door && QM_DOOR_INFO[j.palace.door][0] > 0 && j.palace.score >= 1;
    let dirPalace = topic === "travel" || useGood ? j.palace : j.best;
    if (dirs) {
      if (!dirs.includes(dirPalace.dir)) {
        const ok = qmLucky(chart).filter((p) => dirs.includes(p.dir));
        if (!ok.length) continue;
        dirPalace = ok[0];
      }
    }
    let total = j.total;
    let hourInfo = null, day = null, dayBad = false, dayGood = false;
    if (typeof almanacDay === "function") {
      const key = `${mid.getFullYear()}-${mid.getMonth() + 1}-${mid.getDate()}`;
      day = dayCache[key] || (dayCache[key] = almanacDay(mid.getFullYear(), mid.getMonth() + 1, mid.getDate()));
      hourInfo = day.hours[Math.floor(((mid.getHours() + 1) % 24) / 2)];
      dayBad = words.some((w) => day.ji.includes(w));
      dayGood = words.some((w) => day.yi.includes(w));
      total += (hourInfo.good ? 1 : 0) - (hourInfo.broken ? 2 : 0) - (dayBad ? 3 : 0) + (dayGood ? 1 : 0);
    }
    list.push({ t, end, chart, j, total, hourInfo, day, dayBad, dayGood, dirPalace });
  }
  const limit = opts.limit || 6;
  return list.filter((x) => (x.j.grade === "good" || x.j.grade === "fair") && !x.dayBad && !x.chart.flags.some((f) => f.tone === "bad")).sort((a, b) => b.total - a.total).slice(0, limit).sort((a, b) => a.t - b.t);
}

// ── 奇門命盤：出生時刻的時家盤 ──
const QM_STAR_TRAIT = {
  天蓬: "膽子大、腦筋快，敢冒險也敢花錢；適合需要魄力的工作，要防衝動破財。",
  天芮: "肯學、能忍、操心多，常替別人收拾問題；適合教學、醫護、顧問，要多照顧身體。",
  天衝: "急性子、行動派，說做就做；適合業務、運動、開拓新市場，要防沒想清楚就衝。",
  天輔: "斯文有禮、重學問，容易遇到貴人；適合教育、文化、行政。",
  天禽: "穩重中庸，能居中協調；適合管理、仲介、居中的角色。",
  天心: "精明有謀略，會規劃、會管人；適合管理、財務、醫藥、技術。",
  天柱: "口才好、愛辯論，敢打破舊規矩；適合法律、業務、講師，要防禍從口出。",
  天任: "忠厚穩健、慢熱耐操，重家庭與資產；適合不動產、農業、需要耐心的工作。",
  天英: "熱情外向、愛表現、重面子；適合傳播、設計、表演，要防急躁。",
};
const QM_DOOR_TRAIT = {
  開門: "做事主動、有領導欲，適合當主管、公職或自己開創。",
  休門: "隨和、重人際，懂得休養與協調，適合服務、人資、公關。",
  生門: "務實會賺錢，對錢敏感，適合做生意、業務、投資、不動產。",
  傷門: "衝勁大、好競爭，適合體育、業務、討債、需要硬碰硬的行業。",
  杜門: "謹慎保守、守口如瓶，適合技術、研究、保密、幕後工作。",
  景門: "有才華、愛表現，適合文化、設計、傳播、教育。",
  死門: "固執有毅力，一旦認定就堅持到底，適合穩定、長期、與土地或研究有關的工作。",
  驚門: "反應快、口才好也容易緊張，適合法律、諮詢、主持、銷售。",
};
const QM_GOD_TRAIT = {
  值符: "有領導氣質、貴人多，容易被長輩提拔。", 螣蛇: "想像力豐富，心思多、容易多慮。", 太陰: "心思細膩、低調，常有暗中的助力。",
  六合: "人緣好、善合作，靠人脈成事。", 白虎: "剛強有魄力，壓力大、做事硬。", 勾陳: "固執重實際，容易被瑣事牽絆。",
  玄武: "聰明點子多，要防小人、防被騙。", 朱雀: "口才好、愛表達，要防口舌是非。", 九地: "沉穩有耐心，能一點一滴累積。",
  九天: "志向高、好動，敢往外闖。", 太常: "重禮節、守本分，衣食有福。",
};
const QM_PALACE_BODY = { 1: "腎、耳朵、泌尿、血液循環", 2: "脾胃、腹部", 3: "肝、腳、神經", 4: "膽、大腿、呼吸道", 5: "脾胃", 6: "頭、肺、骨骼", 7: "口、牙齒、肺、呼吸", 8: "手、背、關節、脾胃", 9: "心臟、眼睛、血壓" };

// 兩宮之間的五行關係（a 是你，b 是對象），回傳 [分數, 白話]
function qmPalaceRelation(a, b, who) {
  if (!a || !b) return [0, ""];
  if (a.n === b.n) return [1, `${who}和你在同一宮，關係緊密、互相牽動。`];
  const r = qmRelation(b.element, a.element);
  const A = `你的${a.name}宮（${a.element}）`, B = `${who}的${b.name}宮（${b.element}）`;
  return [[1, 2, -2, 1, -1][r], [
    `${B}和${A}五行相同，互相幫襯。`,
    `${B}生${A}，對你有幫助、會照顧你。`,
    `${B}剋${A}，帶給你壓力或約束。`,
    `${A}剋${B}，你管得動、拿得到，但要付出心力。`,
    `${A}生${B}，你為它付出比較多。`,
  ][r]];
}

// 命盤解讀：日干是你，年干是父母長輩，月干是兄弟同事，時干是子女晚輩（也代表晚年與成果）
function qmNatal(chart, gender) {
  const P = (n) => (n ? chart.palaces[n] : null);
  const find = (test) => P(chart.order.find((n) => test(chart.palaces[n])));
  const me = P(chart.stemPalace(chart.stems.day)) || P(chart.target);
  const sections = [];
  const tone = (x) => (x >= 3 ? "good" : x <= -2 ? "bad" : "neutral");
  const describe = (p) => [
    p.stars.length ? `${p.stars.join("、")}${p.starState ? `（${p.starState}）` : ""}` : "",
    p.door ? `${p.door}${p.doorState ? `（${p.doorState}）` : ""}` : "沒有門",
    p.god || "",
  ].filter(Boolean).join("、");
  const patternText = (p) => p.patterns.map((x) => `${x.name}（天盤${x.heaven}加地盤${x.earth}）：${x.text}`).join("\n");

  // 你自己
  const star = me.stars[0];
  sections.push({ key: "self", short: "本命", title: "你是怎樣的人", palace: me.n, tone: tone(me.score), text: [
    `代表你的日干${chart.stems.day}落在${me.dir}方${me.name}宮（${me.element}），遇到${describe(me)}。`,
    star ? `${star}：${QM_STAR_TRAIT[star]}` : "",
    me.door ? `${me.door}：${QM_DOOR_TRAIT[me.door]}` : "",
    me.god ? `${me.god}：${QM_GOD_TRAIT[me.god]}` : "",
    patternText(me),
    me.empty ? "日干落空亡：常覺得使不上力、想法比做法多，凡事落實到行動才有結果。" : "",
    me.horse ? "日干遇馬星：一生變動多，適合常移動、跑外勤或在外地發展。" : "",
  ].filter(Boolean).join("\n") });

  // 事業
  const work = find((p) => p.door === "開門");
  const boss = P(chart.target);
  if (work) {
    const [ws, wt] = qmPalaceRelation(me, work, "事業");
    const [bs, bt] = qmPalaceRelation(me, boss, "貴人上司");
    sections.push({ key: "work", short: "事業", title: "事業", palace: work.n, tone: tone(work.score + ws), text: [
      `開門代表事業，落在${work.dir}方${work.name}宮，遇${describe(work)}。${wt}`,
      boss && boss.n !== me.n ? `值符代表貴人與上司，在${boss.dir}方。${bt}` : "值符和你同宮：自己就有領導的條件，貴人運強。",
      me.door ? `適合的工作型態：${QM_DOOR_TRAIT[me.door]}` : "",
      work.score >= 3 ? "開門的宮位條件好，事業容易有發展。" : work.score <= -1 ? "開門的宮位條件差，事業要多靠累積和耐心，避免頻繁跳槽。" : "",
    ].filter(Boolean).join("\n") });
  }

  // 財運
  const money = find((p) => p.door === "生門");
  const capital = P(chart.stemPalace("戊"));
  if (money) {
    const [ms, mt] = qmPalaceRelation(me, money, "財");
    sections.push({ key: "money", short: "財運", title: "財運", palace: money.n, tone: tone(money.score + ms), text: [
      `生門代表財，落在${money.dir}方${money.name}宮，遇${describe(money)}。${mt}`,
      capital ? `戊代表本錢與資本，在${capital.dir}方${capital.name}宮${capital.score >= 3 ? "，條件好，適合累積資產" : capital.score <= -1 ? "，條件差，投資理財宜保守" : ""}。` : "",
      money.empty ? "生門落空亡：錢來得快也去得快，要強迫儲蓄。" : "",
      `對你有利的求財方向：${money.dir}方。`,
    ].filter(Boolean).join("\n") });
  }

  // 感情婚姻
  const marry = find((p) => p.god === "六合");
  const spouseStem = gender === "female" ? "庚" : "乙";
  const spouse = P(chart.stemPalace(spouseStem));
  if (marry || spouse) {
    const [ss, st] = spouse ? qmPalaceRelation(me, spouse, "另一半") : [0, ""];
    sections.push({ key: "love", short: "婚姻", title: "感情婚姻", palace: (spouse || marry).n, tone: tone((spouse ? spouse.score : 0) + ss), text: [
      marry ? `六合代表婚姻與合作，落在${marry.dir}方${marry.name}宮，遇${describe(marry)}。` : "",
      spouse ? `${gender === "female" ? "女命看庚" : "男命看乙"}代表另一半，在${spouse.dir}方${spouse.name}宮。${st}` : "",
      spouse && spouse.empty ? "代表另一半的天干落空亡：感情容易聚少離多，或晚一點才定下來。" : "",
      spouse && spouse.patterns.some((x) => x.score < 0) ? `要注意：${spouse.patterns.filter((x) => x.score < 0).map((x) => x.name).join("、")}。` : "",
    ].filter(Boolean).join("\n") });
  }

  // 健康
  const ill = find((p) => p.stars.includes("天芮"));
  if (ill) sections.push({ key: "health", short: "健康", title: "健康", palace: ill.n, tone: ill.n === me.n ? "bad" : "neutral", text: [
    `天芮病星落在${ill.name}宮，對應身體的${QM_PALACE_BODY[ill.n]}，這些地方比較容易出狀況，平常多保養。`,
    ill.n === me.n ? "病星和你同宮：體質較敏感，作息要規律。" : "",
    `你的日干在${me.name}宮，也要留意${QM_PALACE_BODY[me.n]}。`,
  ].filter(Boolean).join("\n") });

  // 六親
  const kin = [["year", "父母長輩", "年干"], ["month", "兄弟姊妹、同事", "月干"], ["hour", "子女晚輩、晚年", "時干"]].map(([k, who, label]) => {
    const p = P(chart.stemPalace(chart.stems[k]));
    if (!p) return "";
    const [, t] = qmPalaceRelation(me, p, who);
    return `${who}（${label}${chart.stems[k]}）在${p.dir}方${p.name}宮，遇${describe(p)}。${t}`;
  }).filter(Boolean);
  sections.push({ key: "kin", title: "家人與身邊的人", tone: "neutral", text: kin.join("\n") });

  // 有利的方向：生你或和你同五行、又有吉門的宮
  const good = chart.order.map((n) => chart.palaces[n]).filter((p) => p.n !== 5 && p.door && QM_DOOR_INFO[p.door][0] > 0 && [0, 1].includes(qmRelation(p.element, me.element))).sort((a, b) => b.score - a.score);
  sections.push({ key: "dir", title: "對你有利的方位", tone: good.length ? "good" : "neutral", text: good.length
    ? `${good.map((p) => `${p.dir}方（${p.name}宮${p.door}）`).join("、")}：這些方位五行生你或和你相同，又有吉門。找工作、搬家、擺書桌可以優先考慮。`
    : `盤上沒有既生你又有吉門的方位。你的本命方是${me.dir}方，可以多利用。` });
  return { me, sections };
}

// 某個天干（代表一個人）在這張盤上的狀況，給流年、流月用
function qmStemFortune(chart, stem) {
  const n = chart.stemPalace(stem);
  if (!n) return null;
  const p = chart.palaces[n];
  const grade = p.score >= 4 ? "good" : p.score >= 1 ? "fair" : p.score >= -1 ? "flat" : "bad";
  return { palace: p, grade };
}
