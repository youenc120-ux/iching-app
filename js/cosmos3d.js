// 首頁的 3D 渾天儀：星點組成的球、三道星軌、繞著轉的八卦。
// 不用任何外部套件，2D canvas 自己做透視投影，手機也跑得動。
// 手指拖曳可以轉動；往下捲動時球會散開、星軌傾斜，像穿過星空。
// 減少動態效果（系統設定或長輩模式）時只畫一張靜止的圖。

// 樣式跟著這支檔案走，試看頁不用動到共用的 style.css
document.head.append(Object.assign(document.createElement("style"), { textContent: `
/* ── 首頁 3D 渾天儀（js/cosmos3d.js） ── */
.hello.has-cosmos { position: relative; }
.cosmos3d { display: block; width: 100%; touch-action: pan-y; cursor: grab; }
.cosmos3d:active { cursor: grabbing; }
/* 日期浮在球的正中間；往下捲時跟著淡出、縮小 */
.hello.has-cosmos .orb { position: absolute; left: 50%; top: 0; width: 100%; max-width: none; margin: 0; height: var(--cosmos-h, 320px); aspect-ratio: auto; transform: translateX(-50%) scale(calc(1 - var(--cosmos-p, 0) * 0.25)); opacity: calc(1 - var(--cosmos-p, 0) * 1.4); pointer-events: none; }
.hello.has-cosmos .orb::before, .hello.has-cosmos .orb::after { display: none; }
.hello.has-cosmos .orb-face { padding: 14px 22px; border-radius: 24px; background: radial-gradient(closest-side, rgba(4, 10, 20, 0.72), rgba(4, 10, 20, 0)); }
:root[data-mode="light"] .hello.has-cosmos .orb-face { background: radial-gradient(closest-side, rgba(238, 244, 247, 0.85), rgba(238, 244, 247, 0)); }
.hello.has-cosmos .orb-day { font-size: clamp(3.2rem, 15vw, 4.2rem); }
.hello.has-cosmos .hello-greet { margin-top: -6px; }

/* 卡片從深處浮上來 */
.depth-in { opacity: 0; transform: perspective(900px) translateZ(-120px) translateY(26px) rotateX(10deg); transition: opacity 0.7s var(--ease), transform 0.8s var(--ease); }
.depth-in.in-view { opacity: 1; transform: perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); }
.tiles .cover.in-view { transition: opacity 0.7s var(--ease), transform 0.25s ease-out; }
.tiles .cover:nth-child(2) { transition-delay: 0.06s; }
.tiles .cover:nth-child(3) { transition-delay: 0.12s; }
.tiles .cover:nth-child(4) { transition-delay: 0.18s; }
.tiles .cover.in-view { transition-delay: 0s; }
/* 滑鼠移過去時，卡片上有一點跟著游標的光 */
.tiles .cover::before { content: ""; position: absolute; inset: 0; z-index: 1; pointer-events: none; opacity: 0; transition: opacity 0.3s; background: radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(124, 232, 255, 0.22), transparent 55%); }
.tiles .cover:hover::before { opacity: 1; }
@media (prefers-reduced-motion: reduce) { .depth-in { opacity: 1; transform: none; } }
` }));

(() => {
  const host = document.querySelector("#hello");
  if (!host || !window.HTMLCanvasElement) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.elder === "1";

  const canvas = document.createElement("canvas");
  canvas.className = "cosmos3d";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);
  host.classList.add("has-cosmos");
  const ctx = canvas.getContext("2d");

  // 顏色跟著深淺模式走
  const light = () => document.documentElement.dataset.mode === "light";
  const tint = () => (light() ? [11, 114, 133] : [124, 232, 255]);

  // 球面上平均分布的點（費氏螺旋）
  const N = 700;
  const sphere = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = golden * i;
    // 每顆星散開的方向和速度不一樣
    const spread = 0.6 + ((i * 7919) % 100) / 100 * 1.6;
    sphere.push({ x: Math.cos(t) * r, y, z: Math.sin(t) * r, s: spread, tw: (i * 13) % 628 / 100 });
  }
  // 三道星軌：赤道、黃道（斜 23.4 度）、子午圈
  const rings = [
    { tiltX: 0, tiltZ: 0, r: 1.32, dash: false },
    { tiltX: 0.41, tiltZ: 0.2, r: 1.42, dash: true },
    { tiltX: Math.PI / 2, tiltZ: 0.5, r: 1.18, dash: false },
  ];
  const TRIGRAMS = ["☰", "☱", "☲", "☳", "☴", "☵", "☶", "☷"];

  let W = 0, H = 0, dpr = 1;
  function resize() {
    const box = host.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = box.width;
    H = Math.min(box.width, 420);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.height = `${H}px`;
    host.style.setProperty("--cosmos-h", `${H}px`);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // 旋轉：自轉角度 + 拖曳造成的角速度
  let rotY = 0.6, rotX = -0.32, velY = calm ? 0 : 0.0032, velX = 0;
  let dragging = false, lastX = 0, lastY = 0;
  canvas.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    velY = dx * 0.006; velX = dy * 0.004;
    if (calm) draw(performance.now());
  });
  const stop = () => { dragging = false; };
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);

  // 捲動進度：0 = 頁頂，1 = 球已經捲出畫面
  let scrollP = 0;
  const onScroll = () => {
    scrollP = calm ? 0 : Math.min(1, Math.max(0, scrollY / Math.max(1, H * 0.9)));
    host.style.setProperty("--cosmos-p", scrollP.toFixed(3));
  };
  addEventListener("scroll", onScroll, { passive: true });

  function rotate(p, ax, ay) {
    // 先繞 X 再繞 Y
    const cy = Math.cos(ax), sy = Math.sin(ax);
    let y = p.y * cy - p.z * sy, z = p.y * sy + p.z * cy;
    const cx = Math.cos(ay), sx = Math.sin(ay);
    const x = p.x * cx + z * sx;
    z = -p.x * sx + z * cx;
    return { x, y, z };
  }

  function draw(now) {
    const [r, g, b] = tint();
    ctx.clearRect(0, 0, W, H);
    const R = Math.min(W, H) * 0.27;
    const cx = W / 2, cy = H / 2;
    const cam = 3.2;
    // 捲動時：球散開、整體往後退、星軌倒向觀看者
    const burst = scrollP * scrollP * 2.4;
    const tiltExtra = scrollP * 0.9;
    const project = (p) => {
      const k = cam / (cam - p.z);
      return { x: cx + p.x * R * k, y: cy + p.y * R * k, k, z: p.z };
    };

    // 中心的光暈
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.6);
    glow.addColorStop(0, `rgba(${r},${g},${b},${light() ? 0.12 : 0.22})`);
    glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 星點：後面的小而暗，前面的大而亮
    const pts = sphere.map((p) => {
      const q = rotate({ x: p.x * (1 + burst * p.s), y: p.y * (1 + burst * p.s), z: p.z * (1 + burst * p.s) }, rotX - tiltExtra * 0.4, rotY);
      return { ...project(q), tw: p.tw };
    }).sort((a, c) => a.z - c.z);
    for (const p of pts) {
      const depth = Math.min(1, Math.max(0, (p.z + 1) / 2)); // 0 後 → 1 前（散開時會超出範圍，夾住）
      const twinkle = calm ? 1 : 0.75 + 0.25 * Math.sin(now / 600 + p.tw);
      const a = (0.18 + depth * 0.75) * twinkle * (1 - scrollP * 0.5);
      const size = Math.min(3.2, Math.max(0.2, (0.35 + depth * 1.25) * p.k));
      ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    // 星軌和八卦
    rings.forEach((ring, ri) => {
      const pts = [];
      for (let i = 0; i <= 96; i++) {
        const t = (i / 96) * Math.PI * 2;
        let p = { x: Math.cos(t) * ring.r, y: 0, z: Math.sin(t) * ring.r };
        p = rotate(p, ring.tiltX + tiltExtra, ring.tiltZ);
        p = rotate(p, rotX, rotY * (ri === 1 ? 0.6 : 1));
        pts.push(project(p));
      }
      // 分段畫，前面的段比較亮
      for (let i = 0; i < pts.length - 1; i++) {
        if (ring.dash && i % 3 === 2) continue;
        const depth = Math.min(1, Math.max(0, (pts[i].z + 1.5) / 3));
        ctx.strokeStyle = `rgba(${r},${g},${b},${(0.12 + depth * 0.5).toFixed(3)})`;
        ctx.lineWidth = 0.6 + depth * 1.2;
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
        ctx.stroke();
      }
      // 八卦沿著黃道慢慢繞
      if (ri === 1) {
        TRIGRAMS.forEach((sym, k) => {
          const t = (k / 8) * Math.PI * 2 + now / (calm ? Infinity : 9000);
          let p = { x: Math.cos(t) * ring.r, y: 0, z: Math.sin(t) * ring.r };
          p = rotate(p, ring.tiltX + tiltExtra, ring.tiltZ);
          p = rotate(p, rotX, rotY * 0.6);
          const s = project(p);
          const depth = Math.min(1, Math.max(0, (s.z + 1.5) / 3));
          ctx.font = `${Math.round(11 + depth * 9)}px "Noto Sans TC", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = `rgba(${r},${g},${b},${(0.3 + depth * 0.7).toFixed(3)})`;
          ctx.shadowColor = `rgba(${r},${g},${b},0.8)`;
          ctx.shadowBlur = light() ? 0 : 8 * depth;
          ctx.fillText(sym, s.x, s.y);
          ctx.shadowBlur = 0;
        });
      }
    });
  }

  let raf = 0, visible = true;
  function loop(now) {
    rotY += velY;
    rotX = Math.max(-1.1, Math.min(1.1, rotX + velX));
    if (!dragging) {
      velY += ((calm ? 0 : 0.0032) - velY) * 0.03; // 慢慢回到自轉速度
      velX *= 0.92;
    }
    try { draw(now); } catch { /* 一格畫壞了就跳過，不要讓動畫停掉 */ }
    raf = visible ? requestAnimationFrame(loop) : 0;
  }
  // 捲出畫面或切到別的分頁就停，省電
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting && !document.hidden;
    if (visible && !raf && !calm) raf = requestAnimationFrame(loop);
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => {
    visible = !document.hidden;
    if (visible && !raf && !calm) raf = requestAnimationFrame(loop);
  });

  resize();
  onScroll();
  addEventListener("resize", () => { resize(); draw(performance.now()); });
  if (calm) draw(performance.now());
  else raf = requestAnimationFrame(loop);
})();

// 卡片的立體感：手指或滑鼠移過去時微微傾斜，捲進畫面時從深處浮上來
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.elder === "1") return;
  const cards = document.querySelectorAll(".home .cover, .home .today-card, .home .people-card, .home .rail-cards .card");
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in-view"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  cards.forEach((c) => { c.classList.add("depth-in"); io.observe(c); });
  document.querySelectorAll(".home .cover").forEach((c) => {
    c.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const b = c.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
      c.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
      c.style.setProperty("--ry", `${(x * 12).toFixed(2)}deg`);
      c.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
      c.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(1)}%`);
    });
    c.addEventListener("pointerleave", () => { c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); });
  });
})();
