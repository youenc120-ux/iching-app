// Service worker：讓換頁像 app 一樣快。
// 每次網站更新會換一個 CACHE 名稱：新版 service worker 安裝時一次把所有檔案（繞過瀏覽器暫存）抓齊，
// 之後換頁直接從手機裡的快取拿，不用等網路；下次開啟時就換成新版，新舊檔案不會混在一起。
// 本機開發（localhost）時一律先拿網路上的最新檔，改了檔案重新整理就看得到。
const CACHE = "iching-v51";
const FILES = [
  "./", "index.html", "iching.html", "name.html", "numerology.html", "almanac.html", "qian.html", "tarot.html", "catalog.html", "bazi.html", "ziwei.html", "astro.html", "compat.html", "about.html", "palm.html", "taisui.html", "settings.html", "profile.html", "qimen.html", "qimen-pan.html", "qimen-pick.html", "qimen-ming.html", "year.html", "images/palm-cover.svg",
  "style.css", "manifest.webmanifest",
  "js/hexagrams-1.js", "js/hexagrams-2.js", "js/lunar-data.js", "js/divination.js", "js/texts.js", "js/reading.js",
  "js/scenes-1.js", "js/scenes-2.js", "js/advice.js", "js/scene.js",
  "js/najia.js", "js/app.js", "js/catalog.js", "js/birth.js", "js/poster.js", "js/bazi.js", "js/ziwei-texts.js", "js/ziwei.js", "js/astro-texts.js", "js/astro.js",
  "js/compat.js", "js/qian-data.js", "js/qian.js", "js/tarot-cards.js", "js/tarot-minor.js", "js/tarot.js", "js/almanac.js", "js/almanac-page.js", "js/numerology.js", "js/numerology-page.js", "js/name-strokes.js", "js/name.js", "js/name-page.js", "js/palm-data.js", "js/palm-auto.js", "js/palm.js", "js/taisui.js", "js/prefs.js", "js/settings.js", "js/profile.js", "js/qimen-core.js", "js/qimen-ui.js", "js/qimen.js", "js/qimen-pan.js", "js/qimen-pick.js", "js/qimen-ming.js", "js/sound.js", "js/cinema.js", "js/home-cinema.js", "js/personal.js", "js/ask-ai.js", "js/compass.js", "js/year.js", "js/glossary.js", "js/ask-router.js", "js/home.js", "js/share.js", "js/flow.js", "js/pwa.js",
  "images/cinema/dawn.webp", "images/cinema/disc.webp", "images/cinema/dusk.webp", "images/cinema/gate.webp", "images/cinema/leaf-l.webp", "images/cinema/leaf-r.webp", "images/cinema/night.webp", "images/cinema/noon.webp",
  "icons/icon-192.png", "icons/icon-512.png",
];
const FONT_CACHE = "iching-fonts"; // Google 字型另外存，網站更新時不用重抓
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const DEV = ["localhost", "127.0.0.1"].includes(location.hostname);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE && key !== FONT_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

const fromNetwork = (request) => fetch(request.url, { cache: "no-cache" }).then((response) => {
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // 字型：有存就直接用（字型檔內容不會變；字型的 CSS 背景再更新一次）
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(caches.open(FONT_CACHE).then(async (cache) => {
      const hit = await cache.match(request);
      const refresh = () => fetch(request).then((response) => {
        if (response.ok || response.type === "opaque") cache.put(request, response.clone());
        return response;
      });
      if (!hit) return refresh();
      if (url.hostname === "fonts.googleapis.com") refresh().catch(() => {});
      return hit;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  if (DEV) {
    event.respondWith(fromNetwork(request).catch(() => caches.match(request, { ignoreSearch: true })));
    return;
  }
  // 先用快取（網址的 ?q= 這類參數不影響檔案內容），快取沒有才上網抓
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((hit) => hit || fromNetwork(request))
  );
});
