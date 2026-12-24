// 觀象的聲音：全部在裝置上算出來，沒有音檔。
// 每個聲音先算成一段波形，播放時只是放出來，所以不會拖慢動畫。
const SOUND = (() => {
  const SR = 32000, TAU = Math.PI * 2;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const buf = (sec) => new Float32Array(Math.round(sec * SR));
  // 共振模態：[頻率, 音量, 衰減到 1/1000 的秒數]
  const ring = (out, modes, at = 0, amp = 1, attack = .002) => { const s = Math.round(at * SR), at0 = attack * SR; for (const [f, a, d] of modes) { if (f > SR * .45) continue; const w = TAU * f / SR, k = 2 * Math.cos(w), dec = Math.exp(-6.9 / (d * SR)), n = Math.min(out.length - s, Math.round(d * SR * 1.1)); let y1 = 0, y2 = -Math.sin(w), e = a * amp; for (let i = 0; i < n; i++) { const y = k * y1 - y2; y2 = y1; y1 = y; e *= dec; out[s + i] += y * e * (i < at0 ? i / at0 : 1); } } return out; };
  // 帶通濾波，頻率可以隨時間變
  const band = (inp, freq, q) => { const out = new Float32Array(inp.length); let lo = 0, bp = 0, f = 0; for (let i = 0; i < inp.length; i++) { if (!(i & 63)) f = 2 * Math.sin(Math.PI * Math.min(.16, (typeof freq === "function" ? freq(i / SR, i / inp.length) : freq) / SR)); lo += f * bp; const hi = inp[i] - lo - bp / q; bp += f * hi; out[i] = bp; } return out; };
  const noise = (sec) => { const b = buf(sec); for (let i = 0; i < b.length; i++) b[i] = rnd(); return b; };
  const shape = (b, fn) => { for (let i = 0; i < b.length; i++) b[i] *= fn(i / b.length, i / SR); return b; };
  const add = (a, b, g = 1, at = 0) => { const s = Math.round(at * SR); for (let i = 0; i < b.length && s + i < a.length; i++) a[s + i] += b[i] * g; return a; };
  const done = (b, peak, looped) => { let dc = 0; for (const v of b) dc += v; dc /= b.length; let m = 0; for (let i = 0; i < b.length; i++) { b[i] -= dc; m = Math.max(m, Math.abs(b[i])); } const g = peak / (m || 1), e = Math.min(b.length >> 2, SR * .03); for (let i = 0; i < b.length; i++) b[i] *= looped ? g : g * Math.min(1, (b.length - 1 - i) / e); return b; };
  // 頭尾交疊，讓長音可以無縫重複
  const loop = (b, fade) => { const f = Math.round(fade * SR), n = b.length - f, o = b.slice(0, n); for (let i = 0; i < f; i++) { const x = i / f; o[i] = b[i] * Math.sqrt(x) + b[n + i] * Math.sqrt(1 - x); } return o; };
  const bell = (f, d) => [[f * .5, .5, d], [f * .502, .3, d * .9], [f, .8, d * .7], [f * 1.004, .4, d * .65], [f * 1.19, .42, d * .5], [f * 1.7, .2, d * .36], [f * 2, .3, d * .34], [f * 2.74, .2, d * .22], [f * 3.76, .11, d * .14], [f * 5.4, .06, d * .08]];
  const pluck = (f, sec, bright) => { const o = buf(sec), n = Math.round(SR / f), d = new Float32Array(n); let l = 0; for (let i = 0; i < n; i++) { l += (rnd() - l) * bright; d[i] = l; } let p = 0, last = 0; for (let i = 0; i < o.length; i++) { const v = d[p]; o[i] = v; d[p] = (v * .62 + last * .38) * .9985; last = v; p = (p + 1) % n; } return ring(o, [[92, .05, .3], [188, .05, .22]]); };

  const make = {
    // 風：兩層噪音，強弱慢慢起伏
    wind() { const a = noise(14), l = band(a, (t) => 230 + 90 * Math.sin(t * .9) + 60 * Math.sin(t * .37 + 1), 1.1), h = band(noise(14), (t) => 620 + 240 * Math.sin(t * .53 + 2), 1.8); shape(l, (x, t) => .7 + .3 * Math.sin(t * .62)); shape(h, (x, t) => .22 + .16 * Math.sin(t * .81 + 1)); return done(loop(add(l, h), 2), .5, true); },
    // 夜裡的蟲聲
    crickets() { const o = buf(12); for (const [f, gap, g, off] of [[4150, .92, 1, 0], [4480, 1.27, .5, .4], [3890, 1.61, .35, .9]]) for (let t = off; t < 11.4; t += gap * (1 + rnd() * .12)) for (let k = 0; k < 4; k++) { const s = Math.round((t + k * .034) * SR), n = Math.round(.022 * SR); for (let i = 0; i < n && s + i < o.length; i++) o[s + i] += Math.sin(TAU * f * i / SR) * Math.sin(Math.PI * i / n) ** 2 * g * (.6 + k * .13); } return done(o, .4); },
    // 羅盤過一格：青銅卡榫
    tick() { const o = ring(buf(.32), [[1180, .5, .16], [1893, .5, .12], [2710, .34, .09], [4120, .2, .05], [310, .3, .05]], 0, 1, .0006); return done(add(o, shape(band(noise(.02), 3400, 1.2), (x) => (1 - x) ** 3), .5), .6); },
    // 羅盤躺回去
    settle() { return done(ring(buf(1.6), [[96, .7, .5], [171, .6, .7], [302, .6, 1.1], [517, .4, 1.3], [811, .2, .9]], 0, 1, .012), .6); },
    // 換景：低沉的鐘
    bell() { return done(add(ring(buf(7), bell(196, 6.6), 0, 1, .006), shape(band(noise(.05), 900, 1), (x) => (1 - x) ** 2), .25), .75); },
    // 墨暈開、雲湧過來
    gust() { return done(shape(band(noise(2.6), (t, x) => 260 + 900 * Math.sin(Math.PI * Math.min(1, x * 1.15)) ** 2, 1.3), (x) => Math.sin(Math.PI * x ** .7) ** 2), .6); },
    // 城門推開：木軸一黏一滑的摩擦聲，經過厚木板共鳴
    creak() { const o = buf(1.75), src = buf(1.75); let t = .04; while (t < 1.55) { const x = t / 1.55, rate = 26 + 62 * Math.sin(Math.PI * x) ** 1.5 + 14 * Math.sin(x * 23); src[Math.round(t * SR)] = (.5 + .5 * Math.sin(Math.PI * x)) * (1 + rnd() * .35); t += (1 / rate) * (1 + rnd() * .13); }
      for (const [f, q, g] of [[148, 9, 1], [263, 12, .9], [417, 16, .8], [688, 18, .55], [1120, 20, .32], [1760, 18, .14]]) add(o, band(src, (s, x) => f * (1 + .1 * Math.sin(Math.PI * x)), q), g); add(o, shape(band(noise(1.75), 210, 1.2), (x) => Math.sin(Math.PI * x) ** 2), .05); return done(shape(o, (x) => Math.min(1, x * 12)), .62); },
    // 門開到底
    thud() { return done(add(ring(buf(1.1), [[54, 1, .5], [83, .8, .4], [131, .7, .3], [214, .7, .24], [390, .45, .16], [640, .2, .1]], 0, 1, .003), shape(band(noise(.09), 420, .9), (x) => (1 - x) ** 2), .5), .8); },
    // 凶門推不開：兩下悶撞，門環跟著響
    shut() { const o = buf(1.5), k = [[71, 1, .3], [118, .9, .24], [203, .9, .2], [344, .6, .14], [560, .28, .09]], m = [[1460, .1, .5], [2235, .09, .4], [3190, .06, .3], [4380, .03, .2]]; ring(o, k, 0, 1); ring(o, m, .02, .8); add(o, shape(band(noise(.06), 520, .8), (x) => (1 - x) ** 2), .4); ring(o, k, .3, .62); ring(o, m, .33, .6); ring(o, m, .43, .3); return done(o, .8); },
    // 走過城門的一陣風
    pass() { return done(shape(band(noise(1.9), (t, x) => 340 + 1300 * x * x, 1), (x) => (x < .62 ? (x / .62) ** 2.4 : ((1 - x) / .38) ** 1.6)), .6); },
    // 詳解出現：古琴。吉是往上三個音，凶是一個低音
    good() { const o = buf(4.2); [[146.8, 0, .9], [220, .17, .8], [293.7, .36, .85]].forEach(([f, t, g]) => add(o, pluck(f, 3.6, .42), g, t)); return done(o, .62); },
    bad() { return done(add(pluck(73.4, 3.4, .22), pluck(77.8, 3, .16), .35), .6); },
  };

  // ── 播放 ──
  const ORDER = ["tick", "creak", "thud", "shut", "pass", "gust", "good", "bad", "settle", "bell", "wind", "crickets"];
  if (typeof importScripts === "function") { for (const k of ORDER) { const w = make[k](); postMessage([k, w], [w.buffer]); } close(); return; }
  const raw = {}; let sync = false;
  if (globalThis.document) { const src = document.currentScript.src, go = () => { try { const w = new Worker(src); w.onmessage = ({ data: [k, b] }) => { raw[k] = b; if (ctx && (k === "wind" || k === "crickets")) bed(k); }; w.onerror = () => { sync = true; }; } catch { sync = true; } }; addEventListener("load", () => setTimeout(go, 300)); }
  let ctx = null, woke = 0, master, dry, wet, amb, ambLow, cricket, on = true, group = null, scene = "noon", depth = 1, muffled = false;
  const KEY = "guanxiang-sound", bank = {}, last = {};
  try { on = (localStorage.getItem(KEY) || localStorage.getItem("iching-sound")) !== "off"; } catch {}
  const get = (n) => { if (!bank[n]) { const w = raw[n] || (sync && make[n]()); if (!w) return null; const b = ctx.createBuffer(1, w.length, SR); b.getChannelData(0).set(w); bank[n] = b; } return bank[n]; };
  const ramp = (p, v, t = .4) => p.setTargetAtTime(v, ctx.currentTime, t / 3);
  const AMB = { dawn: [.13, 900, .004], noon: [.17, 1300, 0], dusk: [.13, 800, .006], night: [.085, 520, .03] };
  const mix = (t = 1.6) => { if (!ctx || !amb) return; const [v, f, c] = AMB[scene]; ramp(amb.gain, v * depth, t); ramp(ambLow.frequency, muffled ? 190 : f, t * .5); ramp(cricket.gain, muffled ? 0 : c * depth, t); };
  function start() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC || ctx) return;
    try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {} // iPhone：跟著靜音鍵，也不打斷正在放的音樂
    ctx = new AC({ latencyHint: "interactive" });
    master = ctx.createGain(); master.gain.value = on ? .8 : 0; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .2; master.connect(lim).connect(ctx.destination);
    dry = ctx.createGain(); dry.connect(master);
    // 山谷的回音：會衰減的噪音就是一個空間
    const n = Math.round(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let l = 0; for (let i = Math.round(ctx.sampleRate * .018); i < n; i++) { const x = i / n; l += (Math.random() * 2 - 1 - l) * (.55 - .42 * x); d[i] = l * (1 - x) ** 3.2; } }
    const cv = ctx.createConvolver(); cv.buffer = ir; wet = ctx.createGain(); wet.connect(cv).connect(master);
    for (const k of ["wind", "crickets"]) if (raw[k] || sync) bed(k);
  }
  function bed(k) { const s = ctx.createBufferSource(); s.buffer = get(k); s.loop = true; const g = ctx.createGain(); g.gain.value = 0; if (k === "wind") { ambLow = ctx.createBiquadFilter(); ambLow.type = "lowpass"; ambLow.frequency.value = 400; amb = g; cricket ||= ctx.createGain(); cricket.gain.value = 0; s.connect(ambLow).connect(g).connect(master); } else { cricket = g; s.connect(g).connect(master); } s.start(); mix(3); }
  function play(name, { gain = 1, rate = 1, delay = 0, pan = 0, echo = .25, gap = 0, grouped = false } = {}) {
    if (!ctx || !on || (ctx.state !== "running" && performance.now() - woke > 700) || !get(name)) return; const now = ctx.currentTime; if (gap && now - (last[name] || -9) < gap) return; last[name] = now;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = get(name); s.playbackRate.value = rate; g.gain.value = gain; let tail = g; if (pan && ctx.createStereoPanner) { tail = ctx.createStereoPanner(); tail.pan.value = pan; g.connect(tail); }
    s.connect(g); const to = grouped && group ? group : dry; tail.connect(to); if (echo) { const e = ctx.createGain(); e.gain.value = echo; tail.connect(e).connect(wet); if (grouped && group) (group.sends ||= []).push(e); } s.start(now + delay); s.onended = () => { g.disconnect(); };
  }
  const cut = () => { if (group) { const o = group; group = null; ramp(o.gain, 0, .15); (o.sends || []).forEach((e) => ramp(e.gain, 0, .15)); setTimeout(() => o.disconnect(), 900); } };
  if (globalThis.document) {
    const wake = () => { if (!on) return; start(); if (ctx && ctx.state !== "running") { woke = performance.now(); ctx.resume().catch(() => {}); } };
    ["pointerup", "touchend", "click", "keydown"].forEach((e) => addEventListener(e, wake, { capture: true, passive: true }));
    document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume().catch(() => {}); });
  }
  return {
    SR, make, play, cut, get on() { return on; }, get state() { return ctx ? ctx.state : "none"; },
    tap(analyser) { master.connect(analyser); return ctx; }, get ctx() { return ctx; },
    set(v) { on = v; try { localStorage.setItem(KEY, v ? "on" : "off"); } catch {} if (v) { start(); ctx && ctx.resume().catch(() => {}); } if (ctx) ramp(master.gain, v ? .8 : 0, .25); },
    scene(s) { scene = s; mix(); }, depth(v) { if (Math.abs(v - depth) < .04 && v !== 0 && v !== 1) return; if (v === depth) return; depth = v; mix(.5); }, muffle(v, t = .5) { muffled = v; mix(t); },
    // 城門：時間跟畫面同步；rate 是動畫的播放速度
    gate(shut, rate) { cut(); if (!ctx || !on) return; group = ctx.createGain(); group.connect(dry); const o = { grouped: true }; this.muffle(true, .3); play("gust", { ...o, gain: .35, rate: .8 });
      if (shut) { play("shut", { ...o, gain: .85, delay: .68 / rate, echo: .4 }); return; }
      play("creak", { ...o, gain: .5, delay: .58 / rate, rate: .94 * rate, pan: -.35, echo: .35 }); play("creak", { ...o, gain: .42, delay: .64 / rate, rate: 1.07 * rate, pan: .35, echo: .35 }); play("thud", { ...o, gain: .6, delay: 1.72 / rate, echo: .5 }); play("pass", { ...o, gain: .5, delay: 1.2 / rate, rate }); },
  };
})();
if (typeof module !== "undefined") module.exports = SOUND;
