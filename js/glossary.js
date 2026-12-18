// 名詞小幫手：結果裡的專有名詞（用神、值符、化忌……）自動加上虛線，點一下從下方跳出白話解釋。
// 每一張卡片裡同一個名詞只標第一次，避免整頁都是虛線。可以在「設定」關掉（ui-prefs 的 terms: "off"）。
// 不需要其他檔案；放在每一頁最後載入。

// 同一個名詞在不同方法裡意思不同時，用物件依頁面主題（<html data-theme>）挑解釋
const GLOSSARY = {
  // ── 八字 ──
  日主: "八字裡代表「你自己」的那個字，就是出生那天的天干。其他七個字都是看它和日主的關係。",
  用神: {
    default: "八字裡對你最有幫助的五行。日主太弱就補它、太強就洩它，讓整個命盤平衡。走到用神的年份通常比較順。",
    qimen: "奇門裡代表「你問的這件事」的符號。求財看生門、工作看開門、感情看六合……用神落在哪一宮、遇到什麼，就看出這件事的好壞。",
    iching: "六爻裡代表你問的事的那一爻。問錢看妻財爻、問工作看官鬼爻、問考試看父母爻。",
  },
  喜神: {
    default: "八字裡第二重要的好五行，用來幫助用神（例如生用神的那個五行）。",
    almanac: "民俗中帶來喜氣的神明所在的方位，每天依日干不同。拜拜、出門、迎娶時面向或往喜神方，求個好兆頭。",
  },
  忌神: "八字裡對你不利的五行，會讓命盤更不平衡。走到忌神當旺的年份，做事容易卡、要保守一點。",
  喜用: "「喜神」和「用神」的合稱，就是對你有幫助的五行。",
  調候: "依出生季節調整冷暖：冬天生的人命局偏寒，需要火來暖；夏天生的人偏燥熱，需要水來潤。",
  十神: "日主和其他字的十種關係：比肩、劫財、食神、傷官、正財、偏財、正官、七殺、正印、偏印。用來看個性與人生面向。",
  比肩: "和日主同五行、同陰陽。代表朋友、同儕、兄弟，也代表自我、獨立。",
  劫財: "和日主同五行、不同陰陽。代表競爭者、合夥人，也有破財、被分走的意思。",
  食神: "日主生出來、同陰陽。代表才華、享受、口福、表達，個性溫和。",
  傷官: "日主生出來、不同陰陽。代表聰明、創意、口才，也代表叛逆、不服管。",
  正財: "日主剋的、不同陰陽。代表穩定的收入、薪水、儲蓄；男命也代表妻子。",
  偏財: "日主剋的、同陰陽。代表額外收入、投資、生意、人緣；男命也代表父親。",
  正官: "剋日主、不同陰陽。代表工作、上司、名聲、規矩；女命也代表丈夫。",
  七殺: {
    default: "剋日主、同陰陽。代表壓力、挑戰、魄力、權力；女命也代表男友或丈夫。",
    ziwei: "紫微斗數的十四主星之一，代表衝勁、魄力、獨當一面，人生起伏和變動比較大。",
  },
  正印: "生日主、不同陰陽。代表母親、學業、證照、貴人、保護。",
  偏印: "生日主、同陰陽。代表特殊專長、宗教玄學、獨到的想法，也叫「梟神」。",
  格局: {
    default: "看月令（出生月份）透出的十神，決定這個命的大方向，例如「正官格」就是以事業名聲為重。",
    ziwei: "命宮與三方四正的主星組合成的固定格局，例如「紫府同宮」「機月同梁」，代表一種典型的人生樣貌。",
  },
  大運: "每十年換一次的人生大環境，從月柱推出來。好的大運像順風，差的大運像逆風。",
  流年: "每一年的干支（例如 2027 是丁未年）和你的命盤互動，看那一年的運勢。",
  流月: "每個月的干支和你的命盤互動，看那個月的運勢。八字的月份從節氣算，不是從農曆初一。",
  通根: "天干在地支裡找到同五行的字，像樹有根，代表力量穩。沒有根就叫虛浮。",
  透干: "地支裡藏的字，也出現在天干上，代表這股力量浮上檯面、比較明顯。",
  從格: "日主極弱或極強、無法平衡時，乾脆順著最強的力量走，喜忌會和一般命盤相反。",
  身強: "日主得到的幫助多（得令、有根、比劫印多），能扛事，適合用財官食傷來洩耗。",
  身弱: "日主得到的幫助少，扛不住太多財官，適合用比劫、印來幫身。",
  // ── 地支關係 ──
  三合: "三個地支合成一股五行力量，例如申子辰合水。代表貴人、合作、順勢。",
  六合: "兩個地支互相吸引結合，例如子丑合。代表人和、感情融洽、談得攏。",
  三會: "同一季的三個地支聚在一起（例如巳午未），那個季節的五行力量會非常強。",
  六沖: "兩個地支正對面互相衝撞，例如子午沖。代表變動、搬遷、衝突。",
  相刑: "地支之間的刑剋，代表是非、口角、官司、身體小毛病。",
  // ── 犯太歲 ──
  太歲: "每一年的值年神明，對應那一年的地支。生肖和流年地支有沖、刑、害、破，或同一個地支，就叫犯太歲。",
  值太歲: "流年地支和你的生肖一樣（本命年），容易心情起伏、事情反覆。",
  沖太歲: "生肖和流年地支相沖，犯太歲裡最重的一種，變動最多：搬家、換工作、人事變化。",
  刑太歲: "生肖和流年地支相刑，容易有是非、口舌、官司或小病痛。",
  害太歲: "生肖和流年地支相害，容易被小人拖累、人際有暗傷。",
  破太歲: "生肖和流年地支相破，計畫容易被打亂、破財。",
  安太歲: "犯太歲的人，習俗上在農曆年後到廟裡點太歲燈、安太歲，求一年平安心安。",
  驛馬: "代表奔波、出遠門、搬動的神煞。驛馬被沖時，民間說要特別注意交通。",
  // ── 紫微 ──
  四化: "流年或出生年的天干讓四顆星變化：化祿（得、順）、化權（掌控、忙）、化科（名聲、貴人）、化忌（卡、執著、損失）。",
  化祿: "四化之一，代表財、順利、好緣分。化祿進哪一宮，那方面就比較順。",
  化權: "四化之一，代表權力、掌控、能幹，但也忙碌、壓力大。",
  化科: "四化之一，代表名聲、考試、貴人、有好評。",
  化忌: "四化之一，代表卡住、執著、損失、放不下。化忌進哪一宮，那方面要多留意。",
  命宮: "紫微十二宮的第一宮，代表你的個性、天賦和一生的基調。",
  身宮: "代表中年以後的重心，以及你在後天努力的方向。",
  // ── 卜卦 ──
  本卦: "起卦得到的卦，代表事情現在的狀況。",
  變卦: "本卦的動爻變了之後得到的卦，代表事情接下來的走向或結果。",
  動爻: "起卦時「老陰」或「老陽」的爻，會變成相反的爻，代表事情的變化點，解卦時最重要。",
  世爻: "六爻裡代表你自己的那一爻。",
  應爻: "六爻裡代表對方、對象或環境的那一爻。",
  六親: "六爻裡用五行生剋把每一爻分成父母、兄弟、子孫、妻財、官鬼，代表不同的人事物。",
  // ── 奇門 ──
  值符: "奇門盤裡的「領頭」星，代表貴人、上級、權威。值符落在哪裡，那裡就有助力。",
  值使: "奇門盤裡當值的門，代表這個時辰做事的主要力量。",
  八門: "休、生、傷、杜、景、死、驚、開八道門，代表人事。開、休、生是三吉門，死、驚、傷是凶門。",
  九星: "天蓬、天芮、天衝、天輔、天禽、天心、天柱、天任、天英，代表天時與性格。",
  八神: "值符、螣蛇、太陰、六合、白虎、玄武、九地、九天，代表暗中的助力或阻力。",
  旬空: "也叫空亡。用神落在旬空的宮，代表事情虛而不實、還沒到時候。",
  馬星: "代表變動、出行、快速。用神遇馬星，事情動得快。",
  陽遁: "冬至到夏至之間用陽遁，九宮順著排。",
  陰遁: "夏至到冬至之間用陰遁，九宮逆著排。",
  年命: "用你出生年的天干代表你自己，看它在奇門盤裡落在哪一宮、和事情是生還是剋。",
  暗干: "奇門盤裡藏在檯面下的天干，從值使門所在的宮起排，代表暗中的因素、私下的人事。",
  拆補: "拆補法：奇門定局的一派，節氣照實際交節時刻換，上中下元看符頭（甲、己日）的地支。台灣最常用。",
  置閏: "置閏法：奇門定局的另一派，讓符頭和節氣大致同步，差太多時在芒種或大雪重複一次（閏奇）。",
  轉盤: "轉盤：奇門排盤的主流方式，九星、八門、八神沿著外圈八宮一起轉。",
  飛盤: "飛盤：奇門排盤的另一派，九星、九神依洛書數字順序飛到九宮，中宮也有星和神。",
  門迫: "八門的五行剋所在宮的五行。吉門被迫好事打折，凶門被迫壞事更凶。",
  擊刑: "六儀（戊己庚辛壬癸）落在和它地支相刑的宮，代表受挫、損傷。",
  入墓: "三奇或時干落在自己的墓庫，像被埋住，有力量也發揮不出來。",
  伏吟: "奇門盤的星或門都在原本的位置不動，事情停滯、重複。",
  反吟: "奇門盤的星或門都轉到正對面，事情反覆、來回變卦。",
  五不遇時: "時干剋日干（同陰陽）的時辰，奇門認為百事不宜。",
  十干克應: "奇門盤上天盤干加在地盤干上的組合，各有名稱與吉凶，例如丙加戊叫「飛鳥跌穴」，大吉。",
  旺相休囚: "依季節看星或門的力量：旺最強、相次之、休普通、囚和死（廢）最弱。",
  年家: "年家奇門：一年一局的奇門盤，看整年的大環境。",
  月家: "月家奇門：一個月一局的奇門盤，看一個月的趨勢。",
  日家: "日家奇門：一天一局的奇門盤，看一整天的大方向。",
  三吉門: "開門、休門、生門，奇門裡最好的三道門。出門、辦事往它們所在的方向比較順。",
  // ── 農民曆 ──
  黃道吉日: "當天的值神是六個黃道神之一（青龍、明堂、金匱、天德、玉堂、司命），做事比較順。",
  黑道日: "當天的值神是黑道神（天刑、朱雀、白虎、天牢、玄武、勾陳），大事最好避開。",
  建除: "十二個依序輪流的日子：建、除、滿、平、定、執、破、危、成、收、開、閉，各有適合做的事。",
  天赦: "一季只有一天的大吉日，傳統上能化解過錯，最適合祈福、求醫、和解。",
  天德: "吉神。農民曆神煞的「天德日」是當月最有福德的日子，諸事有天助；黃道十二值神裡也有一位天德，是黃道吉神。",
  月德: "當月的吉神日，做事有人幫、不易出錯。",
  四離: "春分、秋分、夏至、冬至的前一天，傳統上不宜出行、嫁娶。",
  四絕: "立春、立夏、立秋、立冬的前一天，傳統上不宜做大事。",
  楊公忌: "楊救貧傳下來的十三個忌日，傳統上諸事不宜，特別是開工、出行、嫁娶。",
  彭祖百忌: "依當天的天干地支，說這天不適合做哪些事，例如「甲不開倉」。",
  沖煞: "當天的地支沖到哪個生肖，那個生肖的人這天做大事要小心；煞是當天的凶方。",
  財神: "民俗中掌管財富的神明所在的方位，每天不同。求財、談生意可以面向或往這個方向。",
  節氣: "依太陽位置把一年分成二十四段。八字、農民曆的月份從節氣起算，例如立春才換年。",
  // ── 星盤 ──
  上升星座: "出生那一刻東方地平線上的星座，代表你給人的第一印象和面對世界的方式，需要準確的出生時間。",
  宮位: "星盤分成十二宮，每一宮代表一個人生領域，例如第 7 宮是伴侶、第 10 宮是事業。",
  相位: "兩顆行星之間的角度。三分、六分比較和諧；四分、對分代表張力和課題。",
  行運: "現在天上行星的位置和你的出生星盤互動，看最近的運勢。",
  // ── 其他 ──
  真太陽時: "依出生地的經度和地球公轉修正鐘面時間，算出當地真正的太陽時間。時辰交界附近出生的人特別要看。",
  生命靈數: "把生日的數字一直相加到個位數，用 1 到 9（和 11、22、33）看個性與人生課題。",
  三才: "姓名學裡的天格、人格、地格三者的五行關係，看名字整體是否順。",
};

(() => {
  try {
    if ((JSON.parse(localStorage.getItem("ui-prefs")) || {}).terms === "off") return;
  } catch { /* 讀不到設定就照預設開啟 */ }
  const main = document.querySelector("main");
  if (!main || /(about|catalog).html$/.test(location.pathname)) return; // 說明頁本身就在解釋名詞，不再加虛線
  const theme = document.documentElement.dataset.theme || "";
  const explain = (term) => {
    const g = GLOSSARY[term];
    return typeof g === "string" ? g : g[theme] || g.default;
  };
  const terms = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(terms.join("|"), "g");
  const SKIP = "button, a, input, textarea, select, label, h1, h2, nav, header, footer, svg, dialog, .term, .tabs, .chips, .hours, .qm-board, .qm-tags, .pillars, .ziwei-board, .wheel, .tag, .tone, .day-star, .cover, .rail, .mday, .month-grid, .hex-card, .flow-steps, table, [contenteditable]";
  const seen = new WeakMap(); // 卡片 → 已標過的名詞

  // 下方跳出的說明
  const sheet = document.createElement("div");
  sheet.className = "term-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-live", "polite");
  sheet.hidden = true;
  const title = document.createElement("b");
  const body = document.createElement("p");
  const close = document.createElement("button");
  close.type = "button";
  close.className = "term-close";
  close.textContent = "知道了";
  sheet.append(title, body, close);
  document.body.append(sheet);
  let opener = null;
  const hide = () => { sheet.hidden = true; if (opener) opener.setAttribute("aria-expanded", "false"); opener = null; };
  close.addEventListener("click", hide);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) hide(); });
  document.addEventListener("click", (e) => {
    const t = e.target.closest(".term");
    if (t) {
      if (opener === t) return hide();
      if (opener) opener.setAttribute("aria-expanded", "false");
      opener = t;
      t.setAttribute("aria-expanded", "true");
      title.textContent = t.dataset.term;
      body.textContent = explain(t.dataset.term);
      sheet.hidden = false;
      return;
    }
    if (!sheet.hidden && !sheet.contains(e.target)) hide();
  });

  const wrap = (node) => {
    const text = node.nodeValue;
    pattern.lastIndex = 0;
    if (!pattern.test(text)) return;
    const box = node.parentElement.closest(".card, section, li") || main;
    let used = seen.get(box);
    if (!used) seen.set(box, (used = new Set()));
    const frag = document.createDocumentFragment();
    let last = 0;
    let changed = false;
    pattern.lastIndex = 0;
    for (const m of text.matchAll(pattern)) {
      if (used.has(m[0])) continue;
      used.add(m[0]);
      changed = true;
      if (m.index > last) frag.append(text.slice(last, m.index));
      const b = document.createElement("button");
      b.type = "button";
      b.className = "term";
      b.dataset.term = m[0];
      b.setAttribute("aria-expanded", "false");
      b.textContent = m[0];
      frag.append(b);
      last = m.index + m[0].length;
    }
    if (!changed) return;
    if (last < text.length) frag.append(text.slice(last));
    node.replaceWith(frag);
  };

  const scan = () => {
    observer.disconnect();
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue.trim().length < 2 || n.parentElement.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(wrap);
    observer.observe(main, { childList: true, subtree: true });
  };
  let timer = 0;
  const observer = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(scan, 150); });
  scan();
})();
