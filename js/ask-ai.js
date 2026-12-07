// 「問 AI」：想深入聊的時候，把這次的問題、抽到的卦／牌／籤和網站的規則解讀交給 Claude，寫一段更貼近處境的說明，還能接著追問。
// 平常的解讀都是免費的規則版；這裡是自選的付費功能，費用從使用者自己的 Anthropic 帳戶扣。
// 金鑰只存在這支手機的 localStorage（名稱不在備份字首裡，所以備份檔不會帶出去），由瀏覽器直接連到 Anthropic，不經過任何其他伺服器。
// SDK（js/vendor/anthropic-sdk.js，官方 @anthropic-ai/sdk 打包成一個檔）很大，按下按鈕才載入。

const AI_KEY_STORE = "aikey-anthropic";
const AI_MODEL = "claude-opus-5-5";
const AI_SDK_SRC = "js/vendor/anthropic-sdk.js";
// 用來估算這次花了多少錢（Claude Opus 5.5：輸入每百萬 token 4 美元、輸出 20 美元；匯率抓 32）
const AI_PRICE = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5, twd: 32 };

const AI_SYSTEM = `你是「觀象」網站裡的占卜解讀者，用台灣繁體中文回答。
使用者已經在網站上用易經、塔羅或媽祖靈籤問了一件事，網站也用固定規則寫了一段解讀。你的工作是在這個基礎上，把結果講得更貼近他的處境。

原則：
- 只根據提供給你的卦、牌或籤來解讀，不要自己換一個結果，也不要說「再抽一次」。
- 第一句就直接回答他問的事（會不會、該不該、選哪個、對方怎麼想），講白、不繞圈子；結果不好就直說，再說可以怎麼做。
- 接著用兩三段說明：為什麼這樣看（引用卦辭、爻辭、牌義或籤詩中的具體字句）、接下來實際可以做的一兩件事、要留意的地方。
- 網站的規則解讀可以參考，你看法不同時可以補充或修正，但要說出依據。
- 如果有提供他的八字喜忌或今年流年，自然地融進去，不要另外列一大段。
- 不要用 Markdown（不要 #、*、表格、條列符號），用一般段落，每段兩三句。第一次回答大約 300 到 500 字；之後的追問簡短回答，150 到 250 字。
- 占卜是參考，不是保證。不要嚇人，不要說「一定」。健康、法律、大筆金錢的事，提醒他也去問專業的人。
- 追問如果跟原本的問題無關，請他回到網站重新起卦或抽牌，這次的結果只回答這一件事。`;

const aiKey = () => { try { return localStorage.getItem(AI_KEY_STORE) || ""; } catch { return ""; } };
const aiSetKey = (key) => { try { key ? localStorage.setItem(AI_KEY_STORE, key) : localStorage.removeItem(AI_KEY_STORE); } catch { /* 存不了 */ } };

let aiSdkPromise = null;
function aiLoadSdk() {
  if (window.Anthropic) return Promise.resolve(window.Anthropic);
  if (!aiSdkPromise) {
    aiSdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = AI_SDK_SRC;
      script.onload = () => (window.Anthropic ? resolve(window.Anthropic) : reject(new Error("sdk")));
      script.onerror = () => { aiSdkPromise = null; reject(new Error("sdk")); };
      document.head.append(script);
    });
  }
  return aiSdkPromise;
}

// 錯誤換成看得懂的話
function aiErrorText(Anthropic, err) {
  if (err instanceof Anthropic.AuthenticationError) return "金鑰不對或已經停用。到「設定 → 問 AI」重新貼一次。";
  if (err instanceof Anthropic.PermissionDeniedError) return "這把金鑰沒有使用權限，請到 Anthropic 後台確認。";
  if (err instanceof Anthropic.RateLimitError) return "問得太快了，等一分鐘再試。";
  if (err instanceof Anthropic.BadRequestError && /credit|balance/i.test(err.message)) return "Anthropic 帳戶的餘額不足，要先儲值才能用。";
  if (err instanceof Anthropic.OverloadedError || err instanceof Anthropic.InternalServerError) return "AI 那邊現在太忙，等一下再試。";
  if (err instanceof Anthropic.APIConnectionError) return "連不上網路，確認手機有網路再試。";
  if (err instanceof Anthropic.APIError) return `AI 回了錯誤（${err.status || "?"}），等一下再試。`;
  return "出了點問題，等一下再試。";
}

function aiCost(usage) {
  if (!usage) return 0;
  const usd = ((usage.input_tokens || 0) * AI_PRICE.input + (usage.output_tokens || 0) * AI_PRICE.output
    + (usage.cache_read_input_tokens || 0) * AI_PRICE.cacheRead + (usage.cache_creation_input_tokens || 0) * AI_PRICE.cacheWrite) / 1e6;
  return usd * AI_PRICE.twd;
}

// 把這次的占卜整理成給 AI 的第一段話
function aiBrief(ctx, withChart) {
  const lines = [`占卜方式：${ctx.method}`, `問題：${ctx.question || "（沒有寫問題，看整體運勢）"}`, `抽到的結果：\n${ctx.drawn}`];
  if (ctx.reading) lines.push(`網站的規則解讀：\n${ctx.reading}`);
  if (withChart && ctx.chart) lines.push(`問的人的命盤（只有五行喜忌，沒有生日）：\n${ctx.chart}`);
  lines.push(`問事時間：${new Date(ctx.time || Date.now()).toLocaleDateString("zh-TW")}`);
  return lines.join("\n\n");
}

// 只送喜用、忌神和今年流年的十神，不送生日與名字
function aiChartSummary() {
  if (typeof personalContext !== "function") return "";
  const mine = personalContext();
  if (!mine) return "";
  const lines = [`八字喜用：${mine.favorable.join("、") || "無"}；忌：${mine.avoid.join("、") || "無"}`];
  if (typeof personalYearNote === "function") lines.push(personalYearNote(mine, new Date()).text);
  return lines.join("\n");
}

// 產生「問 AI」卡片。getContext() 回傳 { method, question, drawn, reading, time }
function aiPanel(getContext) {
  const card = el("section", "card ai-card no-fold");
  const title = el("h3", null, "問 AI，深入聊");
  if (!aiKey()) {
    const link = el("a", "ai-setup", "到設定貼上金鑰");
    link.href = "settings.html#ai";
    card.append(title,
      el("p", "hint", "想要更貼近你處境的說明、還能一直追問，可以接 Claude AI。這是自選的付費功能：要先有自己的 Anthropic 帳戶並儲值，每問一次大約 NT$1～3。不接也沒關係，上面的解讀都是免費的。"),
      link);
    return card;
  }
  const hasChart = !!aiChartSummary();
  const chartBox = hasChart ? el("label", "check", [el("input"), " 把我的八字喜忌和今年流年一起給 AI 參考（不送生日和名字）"]) : null;
  if (chartBox) chartBox.querySelector("input").type = "checkbox";
  const start = el("button", "primary", "請 AI 解讀這一次");
  start.type = "button";
  const log = el("div", "ai-log");
  const form = el("form", "ai-ask");
  const input = el("input");
  input.placeholder = "接著問，例如：那我下個月再提可以嗎？";
  input.maxLength = 200;
  const send = el("button", null, "追問");
  send.type = "submit";
  form.append(input, send);
  form.hidden = true;
  const cost = el("p", "hint ai-cost");
  card.append(title,
    el("p", "hint", "用 Claude 把這次的結果和你的問題一起看，寫得更貼近你的處境，也能接著追問。費用從你自己的 Anthropic 帳戶扣，每問一次大約 NT$1～3。"),
    ...(chartBox ? [chartBox] : []), start, log, form, cost);

  const messages = [];
  let spent = 0;
  let busy = false;

  async function ask(userText, showText) {
    if (busy) return;
    busy = true;
    start.disabled = send.disabled = true;
    if (showText) log.append(el("p", "ai-q", showText));
    const out = el("p", "ai-a", "");
    out.classList.add("thinking");
    out.textContent = "AI 正在看你的結果⋯⋯";
    log.append(out);
    messages.push({ role: "user", content: userText });
    let Anthropic;
    try {
      Anthropic = await aiLoadSdk();
    } catch {
      out.textContent = "AI 元件載入失敗，確認網路後再試。";
      messages.pop();
      busy = false; start.disabled = send.disabled = false;
      return;
    }
    try {
      const client = new Anthropic({ apiKey: aiKey(), dangerouslyAllowBrowser: true });
      const stream = client.beta.messages.stream({
        model: AI_MODEL,
        max_tokens: 16000,
        thinking: { type: "adaptive" },
        output_config: { effort: "medium" },
        cache_control: { type: "ephemeral" },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: AI_SYSTEM,
        messages,
      });
      let text = "";
      for await (const event of stream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          if (!text) out.classList.remove("thinking");
          text += event.delta.text;
          out.textContent = text;
        }
      }
      const final = await stream.finalMessage();
      if (final.stop_reason === "refusal") {
        out.classList.remove("thinking");
        out.textContent = "這個問題 AI 沒辦法回答，換個問法試試。";
        messages.pop();
      } else {
        // 整段回覆（含思考區塊）原樣放回對話，追問時 AI 才接得上
        messages.push({ role: "assistant", content: final.content });
        if (final.stop_reason === "max_tokens") out.textContent += "⋯⋯（太長被截斷了）";
        spent += aiCost(final.usage);
        cost.textContent = `這段對話目前大約花了 NT$${spent < 1 ? spent.toFixed(2) : spent.toFixed(1)}（估算，實際以 Anthropic 帳單為準）。`;
        form.hidden = false;
        start.hidden = true;
        if (chartBox) chartBox.hidden = true;
      }
    } catch (err) {
      out.classList.remove("thinking");
      out.textContent = aiErrorText(Anthropic, err);
      messages.pop();
    }
    busy = false;
    start.disabled = send.disabled = false;
  }

  start.addEventListener("click", () => {
    const ctx = getContext();
    ask(aiBrief(ctx, !!(chartBox && chartBox.querySelector("input").checked)), null);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    input.value = "";
    ask(q, q);
  });
  return card;
}

// 設定頁：貼上／移除金鑰
function renderAiSettings(root) {
  if (!root) return;
  const status = el("p", "hint");
  const input = el("input");
  input.type = "password";
  input.autocomplete = "off";
  input.placeholder = "sk-ant-⋯";
  const save = el("button", "primary", "儲存金鑰");
  save.type = "button";
  const remove = el("button", null, "移除金鑰");
  remove.type = "button";
  const show = () => {
    const key = aiKey();
    status.textContent = key ? `已設定（結尾 ⋯${key.slice(-4)}）。卜卦、塔羅、求籤的結果下面會出現「問 AI」。` : "還沒設定。沒設定也能正常使用，所有解讀都是免費的規則版。";
    remove.hidden = !key;
  };
  save.addEventListener("click", () => {
    const key = input.value.trim();
    if (!/^sk-ant-[\w-]{20,}$/.test(key)) { status.textContent = "這看起來不像 Anthropic 的金鑰，應該是 sk-ant- 開頭的一長串。"; return; }
    aiSetKey(key);
    input.value = "";
    show();
  });
  remove.addEventListener("click", () => { aiSetKey(""); show(); });
  root.append(
    el("h2", null, "問 AI（自選付費）"),
    el("p", "hint", "接上 Claude AI 後，卜卦、塔羅、求籤的結果下面可以請 AI 深入解讀、一直追問。要先在 console.anthropic.com 開帳戶、儲值（例如 5 美元），再建立一把 API 金鑰貼到這裡。每問一次大約 NT$1～3。"),
    el("p", "hint", "金鑰只存在這支手機，不會放進備份檔，也不會經過觀象的任何伺服器（觀象沒有伺服器）。不要把金鑰給別人；如果手機要給別人用，先按「移除金鑰」。建議在 Anthropic 後台幫這把金鑰設每月花費上限。"),
    input, el("div", "actions", [save, remove]), status,
  );
  show();
}

// 設定頁有 #ai 這一塊就畫出金鑰設定
renderAiSettings(document.querySelector("section#ai"));
