// 註冊 service worker，讓 app 可以「加入主畫面」並離線使用。
// 只有透過 http(s) 開啟時才有效；直接雙擊 index.html（file://）時會略過。
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  // 網站更新後，新版在背景裝好會接手；這時提示一下，按了就換成新版（不按也沒關係，下次打開就是新版）
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || document.querySelector(".update-bar")) return;
    const bar = Object.assign(document.createElement("button"), { type: "button", className: "update-bar", textContent: "觀象有新版本，點這裡更新" });
    bar.addEventListener("click", () => location.reload());
    document.body.append(bar);
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* 註冊失敗不影響使用 */ });
  });
}

// 手機上選單比螢幕寬，要左右滑。載入時把目前這一頁捲到中間，才看得出自己在哪一頁。
(() => {
  const nav = document.querySelector(".nav");
  const current = nav && nav.querySelector(".current");
  if (current) nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
})();
