// 把結果存成圖片：共用的畫布、主題配色、文字換行與分享／下載。各頁只負責畫自己的內容。

const SITE_NAME = "觀象";
// 圖片和網站同一套：雲海、墨色底、淡玉色重點
let posterScene = null; // 有「存成圖片」按鈕時才載入
const POSTER_PAPER = { top: "#141c1d", bottom: "#0d1314", ink: "#edf1ee", muted: "#a3b0ad", accent: "#bfeed6", line: "rgba(255,255,255,0.18)", panel: "rgba(255,255,255,0.07)" };
const POSTER_THEMES = Object.fromEntries(["iching","bazi","ziwei","astro","qian","almanac","numero","name","tarot","compat"].map((key) => [key, POSTER_PAPER]));
const POSTER_ELEMENT_COLORS = { 木: "#6fd3a0", 火: "#ff8a6e", 土: "#e8c070", 金: "#c3cad8", 水: "#7cb8ff" };
const POSTER_SERIF = '"Noto Serif TC", "Songti TC", "PMingLiU", serif';
const POSTER_SANS = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

// 建立 1080×1350 的畫布，畫好背景、外框、頁首與頁尾。回傳 { canvas, ctx, colors }
function createPoster(themeName, heading) {
  const colors = POSTER_THEMES[themeName];
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, 1350);
  gradient.addColorStop(0, colors.top);
  gradient.addColorStop(1, colors.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1080, 1350);
  // 上方是夜裡的雲海，往下融進墨色（照片還沒載好就只用底色）
  if (posterScene && posterScene.complete && posterScene.naturalWidth) {
    ctx.globalAlpha = 0.75;
    ctx.drawImage(posterScene, 0, 620, 1080, 900, 0, 0, 1080, 900);
    ctx.globalAlpha = 1;
    const fade = ctx.createLinearGradient(0, 0, 0, 900);
    fade.addColorStop(0, "rgba(13,19,20,0.45)");
    fade.addColorStop(0.35, "rgba(13,19,20,0.62)");
    fade.addColorStop(1, colors.bottom);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 1080, 902);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = colors.accent;
  ctx.font = `700 34px ${POSTER_SERIF}`;
  ctx.fillText(`${SITE_NAME}　${heading}`, 540, 118);
  ctx.fillStyle = colors.muted;
  ctx.font = `24px ${POSTER_SANS}`;
  ctx.fillText("僅供參考，重要決定請自己判斷", 540, 1272);
  return { canvas, ctx, colors };
}

function posterRoundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

// 一塊內容的開頭：上面一條細線，不裝框
function posterPanel(ctx, colors, x, y, width, height) {
  ctx.fillStyle = colors.line;
  ctx.fillRect(x, y, width, 2);
}

// 中文逐字換行，回傳畫完後的 y 座標
function posterWrap(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  let line = "";
  let lines = 0;
  for (const char of text) {
    if (char === "\n" || ctx.measureText(line + char).width > maxWidth) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = char === "\n" ? "" : char;
      if (++lines >= maxLines) return y;
    } else {
      line += char;
    }
  }
  if (line) { ctx.fillText(line, x, y); y += lineHeight; }
  return y;
}

function downloadBlob(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// 手機上直接叫出分享選單；不支援就下載檔案
async function savePoster(canvas, name) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: SITE_NAME });
      return;
    } catch (err) {
      if (err.name === "AbortError") return; // 使用者自己取消
    }
  }
  downloadBlob(blob, name);
}

// 產生一顆「存成圖片」按鈕；draw 回傳畫好的 canvas
function posterButton(draw, name) {
  if (!posterScene) { posterScene = new Image(); posterScene.src = "images/cinema/night.webp"; }
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "存成圖片";
  button.addEventListener("click", async () => {
    // 先等網頁字體載完，圖上的字才不會退回系統字體
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await posterScene.decode().catch(() => { /* 沒有照片就用底色 */ });
    savePoster(draw(), name);
  });
  return button;
}
