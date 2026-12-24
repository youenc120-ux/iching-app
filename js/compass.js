// 手機羅盤：把奇門的吉方、農民曆的喜神財神方位直接指給你看。
// 用手機的方向感應器；iPhone 第一次使用要按「允許」動作與方向。電腦沒有感應器時，顯示一張上北下南的方位圖。
// 需要 birth.js 或各頁自己的 el()。

const COMPASS_BEARING = { 北: 0, 正北: 0, 東北: 45, 東: 90, 正東: 90, 東南: 135, 南: 180, 正南: 180, 西南: 225, 西: 270, 正西: 270, 西北: 315 };

function compassButton(direction, label, text) {
  const b = el("button", "compass-open", text || `用手機羅盤指出${direction}方`);
  b.type = "button";
  b.addEventListener("click", () => openCompass(direction, label));
  return b;
}

async function openCompass(direction, label) {
  const target = COMPASS_BEARING[direction.replace(/方$/, "")];
  if (target == null) return;
  const NS = "http://www.w3.org/2000/svg";
  const svg = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };

  // 錶盤：外圈刻度與東南西北，整個跟著手機轉；箭頭指向目標方位
  const dial = svg("g", { class: "compass-dial" });
  dial.append(svg("circle", { cx: 0, cy: 0, r: 92, class: "compass-ring" }));
  for (let d = 0; d < 360; d += 15) {
    const long = d % 45 === 0;
    const r1 = long ? 78 : 84;
    const a = (d * Math.PI) / 180;
    dial.append(svg("line", { x1: Math.sin(a) * r1, y1: -Math.cos(a) * r1, x2: Math.sin(a) * 90, y2: -Math.cos(a) * 90, class: long ? "tick long" : "tick" }));
  }
  [["北", 0], ["東", 90], ["南", 180], ["西", 270]].forEach(([t, d]) => {
    const a = (d * Math.PI) / 180;
    const text = svg("text", { x: Math.sin(a) * 64, y: -Math.cos(a) * 64 + 7, class: `compass-letter${t === "北" ? " north" : ""}` });
    text.textContent = t;
    dial.append(text);
  });
  const arrow = svg("g", { class: "compass-arrow" });
  arrow.append(svg("path", { d: "M0,-74 L11,-40 L3,-44 L3,36 L-3,36 L-3,-44 L-11,-40 Z" }));
  const marker = svg("circle", { cx: 0, cy: -100, r: 6, class: "compass-target" });
  const face = svg("svg", { viewBox: "-110 -110 220 220", class: "compass-face", role: "img", "aria-label": `${direction}方` });
  face.append(dial, arrow, svg("circle", { cx: 0, cy: 0, r: 5, class: "compass-hub" }));
  dial.append(marker);
  marker.setAttribute("cx", Math.sin((target * Math.PI) / 180) * 100);
  marker.setAttribute("cy", -Math.cos((target * Math.PI) / 180) * 100);

  const status = el("p", "compass-status", "把手機平放，慢慢轉身，箭頭會指向" + direction + "方。");
  const close = el("button", "primary", "關閉");
  close.type = "button";
  const dialog = el("dialog", "compass-dialog", [
    el("h2", null, `${label}：${direction}方`),
    face, status,
    el("p", "hint", "羅盤指的是磁北，台灣和真北只差約 4 度，不影響判斷。手機旁邊有磁鐵或金屬時會不準，可以拿遠一點、畫 8 字校正。"),
    el("div", "actions", [close]),
  ]);
  document.body.append(dialog);
  dialog.showModal(); dialog.scrollTop = 0;

  let heading = null;
  const draw = () => {
    const h = heading == null ? 0 : heading;
    dial.setAttribute("transform", `rotate(${-h})`);
    arrow.setAttribute("transform", `rotate(${target - h})`);
    if (heading == null) return;
    const off = ((target - heading + 540) % 360) - 180;
    const on = Math.abs(off) < 12;
    dialog.classList.toggle("on-target", on);
    status.textContent = on ? `就是這個方向：${direction}方` : `再往${off > 0 ? "右" : "左"}轉 ${Math.round(Math.abs(off))} 度`;
  };
  const onOrientation = (e) => {
    let h = null;
    if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;
    else if (e.absolute || e.type === "deviceorientationabsolute") h = e.alpha == null ? null : 360 - e.alpha;
    if (h == null) return;
    const screenAngle = (screen.orientation && screen.orientation.angle) || 0;
    heading = (h + screenAngle + 360) % 360;
    requestAnimationFrame(draw);
  };
  const eventName = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
  const stop = () => { removeEventListener(eventName, onOrientation); dialog.remove(); };
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", stop);
  draw();

  try {
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      const answer = await DeviceOrientationEvent.requestPermission();
      if (answer !== "granted") { status.textContent = "沒有取得方向感應器的權限（iPhone 要在跳出的視窗按「允許」）。先照上面的方位圖：上方是北，紅點是" + direction + "方。"; return; }
    }
    addEventListener(eventName, onOrientation);
  } catch {
    status.textContent = "這台裝置不能用羅盤。上面是方位圖：上方是北，紅點是" + direction + "方。";
    return;
  }
  setTimeout(() => {
    if (heading == null && dialog.open) status.textContent = "這台裝置沒有羅盤感應器（電腦通常沒有），用手機打開這一頁就能指方向。上面是方位圖：上方是北，紅點是" + direction + "方。";
  }, 2500);
}
