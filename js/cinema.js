// 電影感東方：每一頁共用的雲海背景、頂列、開場動態與聲音開關。放在 <body> 最前面。
// 照片裡的雲用光流讓它真的在動；換頁、換時段時，新的風景像墨一樣暈開。
// 減少動態效果（系統設定或長輩模式）時只畫一張靜止的圖。沒有 WebGL 就顯示照片。
const CINE = (() => {
  const root = document.documentElement, body = document.body;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || root.dataset.elder === "1";
  const home = body.classList.contains("film-home");

  // ── 動態工具 ──
  // 彈簧：可以隨時改目標，會接著現在的速度走，不會跳
  const spring = (x, k = 90, d = 1) => ({ x, v: 0, to: x, k, step(dt) {
    if (calm) { this.x = this.to; this.v = 0; return; }
    const c = 2 * Math.sqrt(this.k) * d, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (this.k * (this.to - this.x) - c * this.v) * h; this.x += this.v * h; }
  } });
  // 角度走最近的那一邊
  const near = (from, to) => { const T = Math.PI * 2; return from + ((((to - from) % T) + T * 1.5) % T) - Math.PI; };
  // 一個舞台一個迴圈：離開畫面就停；跟不上就自動降解析度
  function stage(canvas, draw, { max = 2, min = 1 } = {}) {
    let on = true, last = 0, slow = 0, q = Math.min(devicePixelRatio || 1, max), W = 0, H = 0, seen = true;
    const size = () => { const r = canvas.parentElement; W = r.clientWidth; H = r.clientHeight; canvas.width = Math.max(1, Math.round(W * q)); canvas.height = Math.max(1, Math.round(H * q)); draw(0, performance.now() / 1000, W, H, q, true); };
    const frame = (now) => {
      if (!on) return;
      const raw = last ? (now - last) / 1000 : 0.016; last = now;
      if (raw < 0.1) { slow = slow * 0.95 + (raw > 0.024 ? 0.05 : 0); if (slow > 0.6 && q > min) { q = Math.max(min, q - 0.25); slow = 0; size(); } }
      draw(Math.min(raw, 0.05), now / 1000, W, H, q, false);
      requestAnimationFrame(frame);
    };
    const run = (v) => { if (v && !on) { on = true; last = 0; requestAnimationFrame(frame); } else if (!v) on = false; };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(seen && !document.hidden); }).observe(canvas);
    document.addEventListener("visibilitychange", () => run(seen && !document.hidden));
    new ResizeObserver(() => { const r = canvas.parentElement; if (r.clientWidth !== W || r.clientHeight !== H) size(); }).observe(canvas.parentElement);
    size(); requestAnimationFrame(frame);
  }
  // 橫向拖曳：直向捲動照常
  function drag(node, { move, end, tap }) {
    let id = null, x0, y0, x, t, v, moved;
    node.style.touchAction = "pan-y";
    node.addEventListener("pointerdown", (e) => { if (id !== null || e.target.closest("button,a,input")) return; id = e.pointerId; x0 = x = e.clientX; y0 = e.clientY; t = e.timeStamp; v = 0; moved = false; node.setPointerCapture(id); });
    node.addEventListener("pointermove", (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x, dt = Math.max(1, e.timeStamp - t); v = v * 0.6 + (dx / dt) * 400; x = e.clientX; t = e.timeStamp; if (Math.hypot(e.clientX - x0, e.clientY - y0) > 6) moved = true; if (moved) move(dx, e); });
    const up = (e) => { if (e.pointerId !== id) return; id = null; if (moved) end(v); else if (e.type === "pointerup" && tap) tap(e); };
    node.addEventListener("pointerup", up); node.addEventListener("pointercancel", up);
  }
  // 大字逐字浮上來；讀螢幕的軟體仍讀整句
  function say(node, text) {
    if (node.dataset.t === text) return; node.dataset.t = text;
    const full = Object.assign(document.createElement("span"), { className: "sr-only", textContent: text });
    const show = Object.assign(document.createElement("span"), { ariaHidden: "true" });
    [...text].forEach((ch, i) => { const s = Object.assign(document.createElement("span"), { className: "ch", textContent: ch }); s.style.setProperty("--i", i); show.append(s); });
    node.replaceChildren(full, show);
  }

  // ── 背景 ──
  const SC = { dawn: { lo: .42, hi: .62, tint: [.80, .84, .88] }, noon: { lo: .66, hi: .86, tint: [.93, .95, .95] }, dusk: { lo: .36, hi: .6, tint: [.86, .80, .76] }, night: { lo: .15, hi: .34, tint: [.34, .37, .44] } };
  const sceneOf = (t) => { const h = t.getHours(); return h >= 3 && h < 9 ? "dawn" : h >= 9 && h < 17 ? "noon" : h >= 17 && h < 21 ? "dusk" : "night"; };
  // 每一頁的時段與取景：全景、涼亭、右邊的山、左邊的松、雲海
  const F = { wide: [1, .5, .53], pavilion: [1.75, .56, .69], ridge: [1.5, .72, .5], pines: [1.45, .27, .62], sea: [1.3, .42, .47] };
  const PAGES = { qimen: [null, "wide"], "qimen-pick": [null, "ridge"], "qimen-pan": [null, "sea"], "qimen-ming": ["night", "pavilion"], iching: ["dawn", "wide"], qian: ["dusk", "pavilion"], tarot: ["night", "sea"], profile: ["night", "wide"], year: ["dawn", "ridge"], bazi: ["dusk", "pines"], ziwei: ["night", "ridge"], astro: ["night", "wide"], compat: ["dusk", "ridge"], numerology: ["noon", "sea"], name: ["noon", "pines"], palm: ["dawn", "pines"], almanac: ["dawn", "pavilion"], taisui: ["dusk", "wide"], catalog: ["noon", "ridge"], about: ["noon", "pavilion"], settings: [null, "pines"] };
  // 淺色主題的內頁一律用白天的雲海，才接得上淺色的底
  const light = (n) => (!home && root.dataset.mode === "light" && (n === "night" || n === "dawn") ? "noon" : n);
  const page = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
  const [when, frameName] = PAGES[page] || [null, "wide"], view = F[home ? "wide" : frameName];
  const cam = { zoom: spring(calm ? 1 : 1.16, 5, 1), pan: spring(0, 14, 1), gust: spring(calm ? 0 : .8, 5, 1), px: spring(0, 20, 1), fast: false };
  const box = Object.assign(document.createElement("div"), { id: "scene", ariaHidden: "true" }), cv = document.createElement("canvas");
  box.append(cv); body.prepend(box);
  let lastScene = null; try { lastScene = sessionStorage.getItem("film-scene"); } catch { /* 沒有就直接顯示 */ }
  if (!SC[lastScene]) lastScene = null;
  const url = (n) => `images/cinema/${n}.webp`;
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  let cur = null, next = null, want = null, mix = 1, from = [.5, .5], drawn = false, skip = false; const tex = {};
  const load = (n) => (tex[n] ||= new Promise((ok, no) => { const im = new Image(); im.onerror = () => { delete tex[n]; no(); }; im.onload = async () => { try { await im.decode(); } catch { /* 解不了就照樣上傳 */ } const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); ok({ t, ...SC[n] }); }; im.src = url(n); }));
  async function set(n, prev) {
    if (want === n) return; want = n; root.dataset.scene = n; try { sessionStorage.setItem("film-scene", n); } catch { /* 存不了就不接續 */ }
    if (!gl || !box.style.backgroundImage) box.style.backgroundImage = `url(${url(prev || n)})`;
    if (!gl) { box.style.backgroundImage = `url(${url(n)})`; return; }
    try { const [a, s] = await Promise.all([prev && prev !== n ? load(prev) : null, load(n)]); if (want !== n) return; cur = a || next || s; next = s; mix = calm || cur === s ? 1 : 0; drawn = false; from = [.25 + Math.random() * .5, .35 + Math.random() * .3]; } catch { box.style.backgroundImage = `url(${url(n)})`; }
  }
  if (gl) {
    const VS = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}", FS = `precision highp float;varying vec2 u;uniform sampler2D A,B;uniform vec2 R,O,LA,LB,F;uniform vec3 CA,CB;uniform float t,m,Z,P,G,S;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){return .55*n(p)+.28*n(p*2.03+7.1)+.17*n(p*4.1+3.7);}
    vec3 pic(sampler2D I,vec2 L,vec2 v){vec3 Y=vec3(.3,.59,.11),c=texture2D(I,v).rgb;float w=smoothstep(L.x,L.y,dot(c,Y))*smoothstep(.36,.46,v.y)*(1.-smoothstep(.74,.86,v.y));if(w<.01)return c;
      vec2 f=vec2(.030,-.007*sin(v.x*9.+v.y*14.));float a=fract(t*.055),b=fract(a+.5);vec3 x=texture2D(I,v-f*(a-.5)).rgb,y=texture2D(I,v-f*(b-.5)).rgb;x=mix(c,x,smoothstep(L.x,L.y,dot(x,Y)));y=mix(c,y,smoothstep(L.x,L.y,dot(y,Y)));return mix(c,mix(x,y,abs(a*2.-1.)),w);}
    void main(){float r=R.x/R.y,a=.5581;vec2 q=u-.5,e0=r<a?vec2(r/a,1.):vec2(1.,a/r);q.y=-q.y;q*=e0;float near=smoothstep(.45,.95,u.y<.5?1.-u.y:.45);q=q/(1.06*Z*(1.+near*(Z-1.)*.12));q.x+=P*(.008+.022*near);vec2 hf=min(e0*.5/(1.06*Z),.5);vec2 v=clamp(q+clamp(F,hf,1.-hf),.001,.999);
    vec3 c;vec3 K=mix(CA,CB,m);if(m>.999)c=pic(B,LB,v);else{vec2 s=vec2(u.x*r,u.y);float d=length(vec2((u.x-O.x)*r,u.y-O.y))/max(1.,r),nn=fb(s*4.5),e=m*1.8-d-(nn-.5)*.7,k=smoothstep(0.,.22,e);c=mix(pic(A,LA,v),pic(B,LB,v),k);float ed=smoothstep(-.12,.03,e)*(1.-smoothstep(.03,.34,e));c=mix(c,K*.32,ed*(.25+.55*nn));}
    float f=fb(vec2(u.x*r*1.5+t*.03,u.y*3.2-t*.008)),band=exp(-pow((u.y-.30)*4.2,2.));c=mix(c,K,smoothstep(.46,.86,f)*(band*.5+G*.75));
    c*=1.-.62*S;c+=(h(u*R+fract(t)*61.)-.5)*.022;gl_FragColor=vec4(c,1);}`;
    const pr = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const lp = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries("A B R O LA LB F CA CB t m Z P G S".split(" ").map((k) => [k, gl.getUniformLocation(pr, k)])); gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
    cv.addEventListener("webglcontextlost", () => { cv.style.display = "none"; box.style.backgroundImage = `url(${url(want)})`; });
    stage(cv, (dt, t, W, H, q, resized) => {
      if (resized) drawn = false; Object.values(cam).forEach((s) => s.step && s.step(dt)); if (!next) return;
      const sc = home ? Math.min(1, scrollY / innerHeight) : 0; if (drawn && (calm || (sc >= 1 && mix >= 1 && !cam.fast))) return;
      // 只剩雲在慢慢飄時，每兩格畫一次就夠，省電
      skip = !skip; if (drawn && skip && mix >= 1 && !cam.fast && Math.abs(cam.pan.v) + Math.abs(cam.px.v) + Math.abs(cam.zoom.v) + Math.abs(cam.gust.v) < .02) return;
      mix = Math.min(1, mix + dt / (home ? 2.6 : 2)); const m = 1 - Math.pow(1 - mix, 1.8);
      gl.viewport(0, 0, cv.width, cv.height); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cur.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, next.t);
      gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.O, ...from); gl.uniform2f(U.F, view[1], view[2]); gl.uniform2f(U.LA, cur.lo, cur.hi); gl.uniform2f(U.LB, next.lo, next.hi); gl.uniform3f(U.CA, ...cur.tint); gl.uniform3f(U.CB, ...next.tint);
      gl.uniform1f(U.t, calm ? 0 : t % 3600); gl.uniform1f(U.m, m); gl.uniform1f(U.Z, view[0] * (cam.zoom.x + sc * .3)); gl.uniform1f(U.P, cam.pan.x + cam.px.x); gl.uniform1f(U.G, Math.max(0, cam.gust.x)); gl.uniform1f(U.S, sc); gl.drawArrays(gl.TRIANGLES, 0, 3); drawn = true;
    }, { max: 1.5, min: .75 });
  }
  cam.zoom.to = 1; cam.gust.to = 0;
  if (home) root.dataset.scene = sceneOf(new Date()); // 內容出現前先定好字色，才不會先白後黑
  if (!home) set(light(when || sceneOf(new Date())), lastScene);

  // ── 頂列：疊在風景上是透明的，捲下去才有底 ──
  const snd = typeof SOUND === "undefined" ? null : SOUND;
  const play = (...a) => snd && snd.play(...a);
  const quiet = home ? 1 : .55;
  if (snd) { snd.scene(when || sceneOf(new Date())); snd.depth(quiet); }
  document.addEventListener("DOMContentLoaded", () => {
    const bar = document.querySelector(".topbar"), btn = document.querySelector(".menu-btn"), h1 = document.querySelector(".page-head h1");
    if (h1 && !calm) say(h1, h1.textContent);
    if (snd && btn) {
      const b = Object.assign(document.createElement("button"), { type: "button", className: "snd-btn" }), label = () => { b.textContent = snd.on ? "聲音開" : "聲音關"; b.setAttribute("aria-pressed", String(snd.on)); };
      b.addEventListener("click", () => { snd.set(!snd.on); label(); if (snd.on) setTimeout(() => play("tick", { gain: .4 }), 150); }); addEventListener("storage", label); label(); btn.before(b);
    }
    const onScroll = () => { const y = scrollY; if (bar) bar.classList.toggle("solid", y > (home ? innerHeight * .8 : 90)); if (snd) snd.depth(Math.round(quiet * (1 - .75 * Math.min(1, y / innerHeight)) * 20) / 20); if (!home && !calm && y < innerHeight) cv.style.transform = `translate3d(0,${(y * .32).toFixed(1)}px,0)`; };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    // 結果出現：一聲鐘，雲湧一下
    const result = document.querySelector("#result");
    if (result) { let shown = !result.hidden; new MutationObserver(() => { if (shown === !result.hidden) return; shown = !result.hidden; if (shown) { play("bell", { gain: .3, echo: .5, gap: 1.5 }); if (!calm) cam.gust.v = 1.6; } }).observe(result, { attributes: true, attributeFilter: ["hidden"] }); }
    // 進到畫面才浮上來的區塊
    const rv = document.querySelectorAll(".rv");
    if (rv.length) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" }); rv.forEach((n) => { [...n.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 6))); io.observe(n); }); }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest(".menu-btn")) play("gust", { gain: .2, rate: 1.25, echo: .15 });
    else if (e.target.closest("button.primary")) play("settle", { gain: .26, echo: .3 });
    else if (e.target.closest(".choices button, .tab, .seg button, .chip, .qm-cell, .fold-handle, .flow-nav button")) play("tick", { gain: .26, echo: .1, rate: .94 + Math.random() * .12 });
  });
  return { calm, home, spring, near, stage, drag, say, cam, set, load, sceneOf, url, play, sound: snd, last: lastScene, scenes: Object.keys(SC), hasGL: !!gl };
})();
