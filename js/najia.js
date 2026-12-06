// 六爻納甲（文王卦）：干支曆、八宮世應、納甲、六親、六神，以及用神的基本判讀。
// 規則依通行的《納甲歌》（見《增刪卜易》等）：
//   乾金甲子外壬午，坎水戊寅外戊申，艮土丙辰外丙戌，震木庚子外庚午，
//   巽木辛丑外辛未，離火己卯外己酉，坤土乙未外癸丑，兌金丁巳外丁亥。
// 六神依日干：甲乙起青龍，丙丁起朱雀，戊起勾陳，己起螣蛇，庚辛起白虎，壬癸起玄武，由初爻往上排。

// 每卦：[內卦天干, 外卦天干, 內卦三爻地支, 外卦三爻地支]（皆由下往上）
const NAJIA = {
  乾: ["甲", "壬", "子寅辰", "午申戌"],
  坤: ["乙", "癸", "未巳卯", "丑亥酉"],
  震: ["庚", "庚", "子寅辰", "午申戌"],
  巽: ["辛", "辛", "丑亥酉", "未巳卯"],
  坎: ["戊", "戊", "寅辰午", "申戌子"],
  離: ["己", "己", "卯丑亥", "酉未巳"],
  艮: ["丙", "丙", "辰午申", "戌子寅"],
  兌: ["丁", "丁", "巳卯丑", "亥酉未"],
};
const BRANCH_ELEMENTS = "水土木木土火火土金金土水"; // 子丑寅卯辰巳午未申酉戌亥
const GENERATES = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const SPIRITS = ["青龍", "朱雀", "勾陳", "螣蛇", "白虎", "玄武"];
const SPIRIT_START = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5]; // 依日干 甲乙丙丁戊己庚辛壬癸
const GENERATION_NAMES = ["八純", "一世", "二世", "三世", "四世", "五世", "游魂", "歸魂"];

const elementOfBranch = (branch) => BRANCH_ELEMENTS[BRANCHES.indexOf(branch)];
const controls = (a, b) => GENERATES[GENERATES[a]] === b; // a 剋 b

// 六親：以本宮五行為「我」
function relativeOf(palaceElement, element) {
  if (element === palaceElement) return "兄弟";
  if (GENERATES[palaceElement] === element) return "子孫";
  if (GENERATES[element] === palaceElement) return "父母";
  if (controls(palaceElement, element)) return "妻財";
  return "官鬼";
}

// ── 八宮 ── 由八純卦依序變初爻到五爻得一世到五世；五世卦四爻變回為游魂；游魂內卦全變回為歸魂。
// 世爻位置（0 為初爻）：八純在上爻，一世到五世在初爻到五爻，游魂在四爻，歸魂在三爻。
const PALACES = {};
(() => {
  const flipSets = [[], [0], [0, 1], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3, 4], [0, 1, 2, 4], [4]];
  const worlds = [5, 0, 1, 2, 3, 4, 3, 2];
  for (const [name, trigram] of Object.entries(TRIGRAMS)) {
    const pure = [...trigram.lines, ...trigram.lines];
    flipSets.forEach((flips, generation) => {
      const bits = pure.map((bit, i) => (flips.includes(i) ? 1 - bit : bit));
      PALACES[bits.join("")] = { palace: name, generation, world: worlds[generation] };
    });
  }
})();

// 一個卦六爻的干支（由下往上）
function najiaLines(hex) {
  const [innerStem, , innerBranches] = NAJIA[hex.lower];
  const [, outerStem, , outerBranches] = NAJIA[hex.upper];
  return [0, 1, 2, 3, 4, 5].map((i) => {
    const stem = i < 3 ? innerStem : outerStem;
    const branch = i < 3 ? innerBranches[i] : outerBranches[i - 3];
    return { stem, branch, element: elementOfBranch(branch) };
  });
}

// ── 干支曆 ──
// 太陽視黃經（度），用來定節氣。地球黃經取 VSOP87 理論的主要項（Meeus《天文算法》附錄），
// 再加章動、光行差，並把世界時換成力學時（ΔT）。節氣交接時刻和中央氣象署公布的誤差在一分鐘內。instant 是毫秒時間戳。
const VSOP_EARTH_L = [
  [[175347046, 0, 0], [3341656, 4.6692568, 6283.07585], [34894, 4.6261, 12566.1517], [3497, 2.7441, 5753.3849], [3418, 2.8289, 3.5231],
    [3136, 3.6277, 77713.7715], [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097], [1324, 0.7425, 11506.7698], [1273, 2.0371, 529.691],
    [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927], [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694],
    [753, 2.533, 5507.553], [505, 4.583, 18849.228], [492, 4.205, 775.523], [357, 2.92, 0.067], [317, 5.849, 11790.629],
    [284, 1.899, 796.298], [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314], [205, 1.869, 5573.143],
    [202, 2.458, 6069.777], [156, 0.833, 213.299], [132, 3.411, 2942.463], [126, 1.083, 20.775], [115, 0.645, 0.98],
    [103, 0.636, 4694.003], [102, 0.976, 15720.839], [102, 4.267, 7.114], [99, 6.21, 2146.17], [98, 0.68, 155.42],
    [86, 5.98, 161000.69], [85, 1.3, 6275.96], [85, 3.67, 71430.7], [80, 1.81, 17260.15], [79, 3.04, 12036.46],
    [75, 1.76, 5088.63], [74, 3.5, 3154.69], [74, 4.68, 801.82], [70, 0.83, 9437.76], [62, 3.98, 8827.39],
    [61, 1.82, 7084.9], [57, 2.78, 6286.6], [56, 4.39, 14143.5], [56, 3.47, 6279.55], [52, 0.19, 12139.55],
    [52, 1.33, 1748.02], [51, 0.28, 5856.48], [49, 0.49, 1194.45], [41, 5.37, 8429.24], [41, 2.4, 19651.05],
    [39, 6.17, 10447.39], [37, 6.04, 10213.29], [37, 2.57, 1059.38], [36, 1.71, 2352.87], [36, 1.78, 6812.77],
    [33, 0.59, 17789.85], [30, 0.44, 83996.85], [30, 2.74, 1349.87], [25, 3.16, 4690.48]],
  [[628331966747, 0, 0], [206059, 2.678235, 6283.07585], [4303, 2.6351, 12566.1517], [425, 1.59, 3.523], [119, 5.796, 26.298],
    [109, 2.966, 1577.344], [93, 2.59, 18849.23], [72, 1.14, 529.69], [68, 1.87, 398.15], [67, 4.41, 5507.55],
    [59, 2.89, 5223.69], [56, 2.17, 155.42], [45, 0.4, 796.3], [36, 0.47, 775.52], [29, 2.65, 7.11],
    [21, 5.34, 0.98], [19, 1.85, 5486.78], [19, 4.97, 213.3], [17, 2.99, 6275.96], [16, 0.03, 2544.31],
    [16, 1.43, 2146.17], [15, 1.21, 10977.08], [12, 2.83, 1748.02], [12, 3.26, 5088.63], [12, 5.27, 1194.45],
    [12, 2.08, 4694], [11, 0.77, 553.57], [10, 1.3, 6286.6], [10, 4.24, 1349.87], [9, 2.7, 242.73],
    [9, 5.64, 951.72], [8, 5.3, 2352.87], [6, 2.65, 9437.76], [6, 4.67, 4690.48]],
  [[52919, 0, 0], [8720, 1.0721, 6283.0758], [309, 0.867, 12566.152], [27, 0.05, 3.52], [16, 5.19, 26.3],
    [16, 3.68, 155.42], [10, 0.76, 18849.23], [9, 2.06, 77713.77], [7, 0.83, 775.52], [5, 4.66, 1577.34],
    [4, 1.03, 7.11], [4, 3.44, 5573.14], [3, 5.14, 796.3], [3, 6.05, 5507.55], [3, 1.19, 242.73],
    [3, 6.12, 529.69], [3, 0.31, 398.15], [3, 2.28, 553.57], [2, 4.38, 5223.69], [2, 3.75, 0.98]],
  [[289, 5.844, 6283.076], [35, 0, 0], [17, 5.49, 12566.15], [3, 5.2, 155.42], [1, 4.72, 3.52], [1, 5.3, 18849.23], [1, 5.97, 242.73]],
  [[114, 3.142, 0], [8, 4.13, 6283.08], [1, 3.84, 12566.15]],
  [[1, 3.14, 0]],
];
// ΔT（力學時比世界時快幾秒），每十年一個值，中間線性內插
const DELTA_T = [[1900, -2.8], [1910, 10.4], [1920, 21.2], [1930, 24], [1940, 24.3], [1950, 29.1], [1960, 33.2], [1970, 40.2],
  [1980, 50.5], [1990, 56.9], [2000, 63.8], [2010, 66.1], [2020, 69.4], [2030, 71], [2050, 75], [2100, 93]];
function deltaT(year) {
  if (year <= DELTA_T[0][0]) return DELTA_T[0][1];
  for (let i = 1; i < DELTA_T.length; i++) {
    const [y1, v1] = DELTA_T[i];
    if (year <= y1) { const [y0, v0] = DELTA_T[i - 1]; return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0); }
  }
  return DELTA_T[DELTA_T.length - 1][1];
}
function solarLongitudeAt(instant) {
  const jdUT = instant / 86400000 + 2440587.5;
  const jde = jdUT + deltaT(2000 + (jdUT - 2451545) / 365.25) / 86400;
  const tau = (jde - 2451545) / 365250; // 儒略千年
  let L = 0;
  VSOP_EARTH_L.forEach((series, power) => {
    let sum = 0;
    for (const [a, b, c] of series) sum += a * Math.cos(b + c * tau);
    L += sum * tau ** power;
  });
  const rad = Math.PI / 180;
  const T = tau * 10; // 儒略世紀
  const omega = (125.04452 - 1934.136261 * T) * rad;
  const sunMean = (280.4665 + 36000.7698 * T) * rad;
  const moonMean = (218.3165 + 481267.8813 * T) * rad;
  const anomaly = (357.52911 + 35999.05029 * T) * rad;
  const nutation = -17.2 * Math.sin(omega) - 1.32 * Math.sin(2 * sunMean) - 0.23 * Math.sin(2 * moonMean) + 0.21 * Math.sin(2 * omega); // 角秒
  const distance = 1.000140 - 0.016708 * Math.cos(anomaly) - 0.000141 * Math.cos(2 * anomaly); // 日地距離（天文單位）
  const longitude = (L / 1e8) / rad + 180 + (-0.09033 + nutation - 20.4898 / distance) / 3600;
  return ((longitude % 360) + 360) % 360;
}

// 找出最近的「節」（立春、驚蟄…每 30 度一個，交節才換月）的時刻。forward 為 true 找下一個，否則找上一個。
function nearestJie(instant, forward) {
  const longitude = solarLongitudeAt(instant);
  const offset = ((longitude - 15) % 30 + 30) % 30; // 距離上一個節過了幾度
  let target = instant + ((forward ? 30 - offset : -offset) / 0.9856474) * 86400000;
  for (let i = 0; i < 6; i++) {
    const boundary = Math.round((solarLongitudeAt(target) - 15) / 30) * 30 + 15;
    const diff = ((solarLongitudeAt(target) - boundary + 540) % 360) - 180;
    target -= (diff / 0.9856474) * 86400000;
  }
  return target;
}

// 由「當地鐘面時間」（年月日時）與絕對時刻算四柱。年以立春為界、月以節氣為界（不是農曆初一）。
// lateZi：晚上 11 點後日柱算隔天（八字的慣例）。
function ganzhiAt(y, m, d, hour, instant, lateZi = false) {
  const pair = (index) => STEMS[index % 10] + BRANCHES[index % 12];
  const longitude = solarLongitudeAt(instant);

  // 月支：立春（黃經 315 度）起寅月，每 30 度一個月
  const monthBranch = (Math.floor(((longitude + 45) % 360) / 30) + 2) % 12;

  // 年：一、二月且還沒到立春，算前一年
  const year = m <= 2 && longitude >= 270 && longitude < 315 ? y - 1 : y;
  const yearIndex = (((year - 4) % 60) + 60) % 60;

  // 月干：甲己之年丙作首（寅月起丙），依序往下
  const monthStem = ((yearIndex % 5) * 2 + 2 + ((monthBranch - 2 + 12) % 12)) % 10;

  // 日：儒略日推算（2000-01-01 為戊午日）
  const a = Math.floor((14 - m) / 12);
  const jdn = d + Math.floor((153 * (m + 12 * a - 3) + 2) / 5) + 365 * (y + 4800 - a)
    + Math.floor((y + 4800 - a) / 4) - Math.floor((y + 4800 - a) / 100) + Math.floor((y + 4800 - a) / 400) - 32045;
  const dayIndex = (jdn + 49 + (lateZi && hour >= 23 ? 1 : 0)) % 60;

  // 時：甲己日起甲子時
  const hourBranch = Math.floor(((hour + 1) % 24) / 2);
  const hourStem = ((dayIndex % 5) * 2 + hourBranch) % 10;

  // 旬空：日柱所在的一旬用不到的兩個地支
  const xunStart = dayIndex - (dayIndex % 10);
  const empty = [BRANCHES[(xunStart + 10) % 12], BRANCHES[(xunStart + 11) % 12]];

  return {
    year: pair(yearIndex),
    month: STEMS[monthStem] + BRANCHES[monthBranch],
    day: pair(dayIndex),
    hour: STEMS[hourStem] + BRANCHES[hourBranch],
    monthBranch: BRANCHES[monthBranch],
    dayStem: dayIndex % 10,
    dayBranch: BRANCHES[dayIndex % 12],
    yearIndex, monthIndex: [monthStem, monthBranch], dayIndex, hourIndex: [hourStem, hourBranch],
    empty,
  };
}

// 以這台裝置的當地時間算四柱（卜卦用）
function ganzhiDate(date) {
  return ganzhiAt(date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getTime());
}
// ── 裝卦 ──
function najiaChart(result, date) {
  const { primary, changed, moving } = result;
  const info = PALACES[primary.bits.join("")];
  const palaceElement = TRIGRAMS[info.palace].element;
  const calendar = ganzhiDate(date);
  const changedLines = changed ? najiaLines(changed) : null;

  const lines = najiaLines(primary).map((line, i) => {
    const row = {
      ...line,
      index: i,
      relative: relativeOf(palaceElement, line.element),
      spirit: SPIRITS[(SPIRIT_START[calendar.dayStem] + i) % 6],
      world: i === info.world,
      response: i === (info.world + 3) % 6,
      moving: moving.includes(i),
      empty: calendar.empty.includes(line.branch),
    };
    if (row.moving) {
      const to = changedLines[i];
      row.change = { ...to, relative: relativeOf(palaceElement, to.element) };
    }
    return row;
  });

  // 伏神：卦中缺的六親，藏在本宮八純卦同一爻位之下
  const present = new Set(lines.map((line) => line.relative));
  const pureTrigram = TRIGRAMS[info.palace];
  const pureLines = najiaLines({ lower: info.palace, upper: info.palace, bits: [...pureTrigram.lines, ...pureTrigram.lines] });
  const hidden = [];
  pureLines.forEach((line, i) => {
    const relative = relativeOf(palaceElement, line.element);
    if (!present.has(relative) && !hidden.some((h) => h.relative === relative)) {
      hidden.push({ ...line, relative, index: i });
    }
  });

  return { ...info, palaceElement, generationName: GENERATION_NAMES[info.generation], calendar, lines, hidden };
}

// ── 用神判讀 ──
// 各類問題取哪個六親為用神（null 表示看世爻）
const USE_GOD = {
  career: ["官鬼"], money: ["妻財"], study: ["父母"],
  love: ["妻財", "官鬼"], health: null, travel: null, general: null,
};
const USE_GOD_NOTE = {
  career: "問事業、工作、功名，以官鬼爻為用神。",
  money: "問財運、買賣、投資，以妻財爻為用神。",
  study: "問學業、考試、文書，以父母爻為用神。",
  love: "問感情，男占以妻財爻為用神，女占以官鬼爻為用神，兩者都列出，請看屬於你的那一個。",
  health: "問自己的健康，以世爻為主（世爻代表自己）；官鬼爻代表病症。",
  travel: "問出行，以世爻為主（世爻代表自己）。",
  general: "沒有指定問題類別時，以世爻為主（世爻代表自己）。",
};

// 月建或日辰對一個爻的作用
function influence(sourceBranch, line) {
  const source = elementOfBranch(sourceBranch);
  if (sourceBranch === line.branch) return { score: 2, text: "臨" };
  if (source === line.element) return { score: 1, text: "扶" };
  if (GENERATES[source] === line.element) return { score: 1, text: "生" };
  if (controls(source, line.element)) return { score: -1, text: "剋" };
  return { score: 0, text: "" };
}

// 評估一個爻的強弱，回傳 { score, notes }
function assessLine(line, calendar, label) {
  const position = `${POSITION_NAMES[line.index]}爻${line.stem}${line.branch}${line.element}`;
  const notes = [];
  let score = 0;

  const month = influence(calendar.monthBranch, line);
  const day = influence(calendar.dayBranch, line);
  score += month.score + day.score;
  notes.push(month.text
    ? `月建${calendar.monthBranch}${month.text}之${month.score > 0 ? "，得令有力" : "，失令受制"}`
    : `月建${calendar.monthBranch}對它無生無剋，休囚而氣弱`);
  if (day.text) notes.push(`日辰${calendar.dayBranch}${day.text}之${day.score > 0 ? "，有日辰幫扶" : "，被日辰所傷"}`);

  const clash = (BRANCHES.indexOf(calendar.dayBranch) + 6) % 12 === BRANCHES.indexOf(line.branch);
  if (clash && !line.moving) {
    if (score > 0) notes.push("靜爻逢日辰相沖而旺，是暗動，事情暗中在進行");
    else { score -= 1; notes.push("靜爻逢日辰相沖而衰，是日破，力量被沖散"); }
  }
  if (line.empty) { score -= 1; notes.push(`落在旬空（${calendar.empty.join("、")}空），眼前虛而不實，要等出空之後才算數`); }

  if (line.moving && line.change) {
    const to = line.change;
    if (GENERATES[to.element] === line.element) { score += 1; notes.push(`發動化出${to.branch}${to.element}，回頭生，越變越有力`); }
    else if (controls(to.element, line.element)) { score -= 2; notes.push(`發動化出${to.branch}${to.element}，回頭剋，自己壞了自己的事`); }
    else notes.push(`發動化出${to.relative}${to.branch}${to.element}，事情正在變動`);
  }
  return { score, text: `${label}在${position}：${notes.join("；")}。` };
}

// 回傳 { note, paragraphs, score }；score 為 null 表示無法判斷
function najiaReading(chart, topicKey) {
  const { lines, calendar, hidden } = chart;
  const wanted = USE_GOD[topicKey];
  const paragraphs = [];
  const scores = [];
  const targets = [];

  if (!wanted) {
    targets.push({ label: "世爻", line: lines.find((line) => line.world) });
  } else {
    for (const relative of wanted) {
      const found = lines.filter((line) => line.relative === relative);
      // 同一六親出現兩次時，取發動的；都不動就取持世的或第一個
      const pick = found.find((line) => line.moving) || found.find((line) => line.world) || found[0];
      if (pick) targets.push({ label: `用神${relative}`, line: pick });
      else {
        const under = hidden.find((h) => h.relative === relative);
        paragraphs.push(`用神${relative}不上卦，伏在${POSITION_NAMES[under.index]}爻之下（${under.stem}${under.branch}${under.element}）。`
          + "用神不現，表示你要的東西目前還沒有出現在局面上，時機未到。");
        scores.push(-1);
      }
    }
  }

  for (const { label, line } of targets) {
    const assessed = assessLine(line, calendar, label);
    let text = assessed.text;
    let score = assessed.score;

    // 原神（生用神者）與忌神（剋用神者）發動
    for (const other of lines.filter((l) => l.moving && l !== line)) {
      if (GENERATES[other.element] === line.element) { score += 1; text += `${POSITION_NAMES[other.index]}爻${other.relative}${other.branch}${other.element}發動來生，是原神相助。`; }
      else if (controls(other.element, line.element)) { score -= 1; text += `${POSITION_NAMES[other.index]}爻${other.relative}${other.branch}${other.element}發動來剋，是忌神為害。`; }
    }
    if (label !== "世爻" && line.world) text += "用神持世，這件事與你切身相關，主動權在你。";
    paragraphs.push(text);
    scores.push(score);
  }

  // 世應關係
  const world = lines.find((line) => line.world);
  const response = lines.find((line) => line.response);
  let relation;
  if (world.element === response.element) relation = "世應比和，雙方立場相近";
  else if (GENERATES[response.element] === world.element) relation = "應生世，對方或環境對你有利";
  else if (GENERATES[world.element] === response.element) relation = "世生應，是你在遷就、付出";
  else if (controls(world.element, response.element)) relation = "世剋應，你壓得住對方或局面";
  else relation = "應剋世，對方或環境壓著你";
  paragraphs.push(`世爻（自己）在${POSITION_NAMES[world.index]}爻${world.relative}${world.branch}${world.element}，`
    + `應爻（對方、所求之事）在${POSITION_NAMES[response.index]}爻${response.relative}${response.branch}${response.element}：${relation}。`);

  const score = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  let verdict;
  if (score === null) verdict = "";
  else if (score >= 2) verdict = "納甲來看，用神旺相有力，這件事成得了。";
  else if (score >= 1) verdict = "納甲來看，用神有氣，事情可成，但不是毫不費力。";
  else if (score > -1) verdict = "納甲來看，用神不旺不衰，成敗各半，要看後續的變化。";
  else if (score > -2) verdict = "納甲來看，用神無力，這件事難成，勉強去做也撐不久。";
  else verdict = "納甲來看，用神受剋又無援，這件事不成。";

  return { note: USE_GOD_NOTE[topicKey], paragraphs, verdict, score };
}

// 讓 Node 也能載入做測試；在瀏覽器裡這段不會執行
if (typeof module !== "undefined") {
  module.exports = { PALACES, najiaLines, ganzhiAt, ganzhiDate, nearestJie, najiaChart, najiaReading, solarLongitudeAt };
}
