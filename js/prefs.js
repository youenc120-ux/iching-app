// 顯示設定（字體大小、淺色主題、長輩模式）：放在 <head>，畫面出現前就套用，避免閃一下。
// 設定存在這台裝置的 localStorage「ui-prefs」，在「設定」頁修改。
const UI_PREFS_KEY = "ui-prefs";
function readUiPrefs() {
  try { return JSON.parse(localStorage.getItem(UI_PREFS_KEY)) || {}; } catch { return {}; }
}
function applyUiPrefs(prefs = readUiPrefs()) {
  const root = document.documentElement;
  root.dataset.font = prefs.font || "m";
  root.dataset.mode = prefs.mode || "night";
  if (prefs.elder) root.dataset.elder = "1";
  else delete root.dataset.elder;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = root.dataset.mode === "light" ? "#eceeeb" : "#0d1314";
}
applyUiPrefs();

// 換頁動畫（style.css 的 @view-transition）：被打斷時瀏覽器會丟出錯誤，接住就好，不影響換頁
const quietTransition = (event) => {
  const t = event.viewTransition;
  if (t) [t.ready, t.finished, t.updateCallbackDone].forEach((p) => p && p.catch(() => {}));
};
addEventListener("pagereveal", quietTransition);
addEventListener("pageswap", quietTransition);

// 「全部功能」選單：右上角的按鈕打開，分成奇門遁甲、其他占卜、看自己的命、挑日子、其他五組
(() => {
  const toggle = (open) => {
    const btn = document.querySelector(".menu-btn");
    const menu = document.querySelector("#site-menu");
    if (!btn || !menu) return;
    open = open ?? menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    btn.querySelector("span").textContent = open ? "關閉" : "全部功能";
    document.documentElement.classList.toggle("menu-open", open);
    if (open) (menu.querySelector(".current") || menu.querySelector("a")).focus({ preventScroll: true });
  };
  document.addEventListener("click", (e) => {
    if (e.target.closest(".menu-btn")) toggle();
    else if (e.target.closest("#site-menu a")) toggle(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.documentElement.classList.contains("menu-open")) { toggle(false); document.querySelector(".menu-btn").focus(); }
  });
  // 從別頁按上一頁回來時，選單不要還開著
  addEventListener("pageshow", () => toggle(false));
})();
