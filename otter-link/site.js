/* 水獭连接官网交互：
   - 背景环境层：<canvas id="ambient"> 加密隧道光纤流与数据包脉冲，颜色与流速随章节 data-tone 过渡
   - 3D 视差控制台舞台与高光扫过
   - ScrollTrigger 固定分镜：随滚动切换 4 个核心视图、小獭表情与画布色调
   - 交互式分流演练场：切换模式与域名，实时演示规则命中与包路径动画
   - 日夜主题拖拽对比滑块
*/
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  var BASE = "https://otter.oss-cn-beijing.aliyuncs.com/library/otter-link/";
  var mediaUrl = function (rel) {
    var u = window.otterMedia ? window.otterMedia(rel) : (BASE + rel);
    return u + (u.indexOf("?") >= 0 ? "&" : "?") + "v=3";
  };
  var exprDir = reduced ? "/still/270/" : "/anim/270/";
  var exprUrl = function (key) {
    return "https://otter.oss-cn-beijing.aliyuncs.com/library/expr" + exprDir + key + ".webp";
  };

  /* ── 1. 背景加密隧道光纤流 Canvas ── */
  var TONES = {
    live: { a: [47, 211, 154], b: [91, 140, 255], speed: 1.0 },
    nodes: { a: [91, 140, 255], b: [60, 207, 240], speed: 1.35 },
    rules: { a: [255, 192, 105], b: [47, 211, 154], speed: 1.15 },
    ai: { a: [155, 139, 232], b: [47, 211, 154], speed: 1.5 },
    ios: { a: [47, 211, 154], b: [143, 240, 200], speed: 0.9 },
    night: { a: [24, 143, 106], b: [91, 140, 255], speed: 0.75 }
  };

  var cv = $("#ambient");
  var cx = cv ? cv.getContext("2d") : null;
  var W = 0, H = 0, clock = 0, last = 0, raf = 0;
  var activeTone = "live";
  var cur = { a: [47, 211, 154], b: [91, 140, 255], speed: 1.0 };

  function mix(a, b, k) { return a + (b - a) * k; }
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a + ")"; }

  function resize() {
    if (!cv) return;
    W = cv.width = window.innerWidth;
    H = cv.height = window.innerHeight;
    if (reduced) draw(true);
  }

  function draw(snap) {
    if (!cx) return;
    var t = TONES[activeTone] || TONES.live;
    var k = snap ? 1 : 0.05;
    for (var i = 0; i < 3; i++) {
      cur.a[i] = mix(cur.a[i], t.a[i], k);
      cur.b[i] = mix(cur.b[i], t.b[i], k);
    }
    cur.speed = mix(cur.speed, t.speed, k);

    cx.fillStyle = "#0b0a12";
    cx.fillRect(0, 0, W, H);

    // 柔润环境光场
    var R = Math.max(W, H) * 0.56;
    var gx1 = W * (0.22 + 0.12 * Math.sin(clock * 0.18));
    var gy1 = H * (0.24 + 0.08 * Math.cos(clock * 0.14));
    var g1 = cx.createRadialGradient(gx1, gy1, 0, gx1, gy1, R);
    g1.addColorStop(0, rgba(cur.a, 0.15));
    g1.addColorStop(1, rgba(cur.a, 0));
    cx.fillStyle = g1;
    cx.fillRect(0, 0, W, H);

    var gx2 = W * (0.78 + 0.1 * Math.cos(clock * 0.15));
    var gy2 = H * (0.68 + 0.08 * Math.sin(clock * 0.12));
    var g2 = cx.createRadialGradient(gx2, gy2, 0, gx2, gy2, R * 0.9);
    g2.addColorStop(0, rgba(cur.b, 0.11));
    g2.addColorStop(1, rgba(cur.b, 0));
    cx.fillStyle = g2;
    cx.fillRect(0, 0, W, H);

    // 5 条贝塞尔加密隧道弧线 + 光点数据包
    for (var l = 0; l < 5; l++) {
      var y0 = H * (0.18 + l * 0.16);
      var y1 = H * (0.26 + l * 0.14) + Math.sin(clock * 0.35 + l) * 34;
      var cpx = W * 0.5 + Math.cos(clock * 0.25 + l * 1.1) * 90;
      var cpy = (y0 + y1) * 0.5 + Math.sin(clock * 0.4 + l * 0.8) * 65;

      cx.beginPath();
      cx.moveTo(-40, y0);
      cx.quadraticCurveTo(cpx, cpy, W + 40, y1);
      cx.strokeStyle = rgba(l % 2 === 0 ? cur.a : cur.b, 0.075);
      cx.lineWidth = 1.2;
      cx.stroke();

      if (!reduced) {
        var u = ((clock * 0.16 * cur.speed + l * 0.23) % 1);
        var mu = 1 - u;
        var px = mu * mu * (-40) + 2 * mu * u * cpx + u * u * (W + 40);
        var py = mu * mu * y0 + 2 * mu * u * cpy + u * u * y1;
        var pg = cx.createRadialGradient(px, py, 0, px, py, 14);
        pg.addColorStop(0, rgba(l % 2 === 0 ? cur.a : cur.b, 0.85));
        pg.addColorStop(1, rgba(l % 2 === 0 ? cur.a : cur.b, 0));
        cx.fillStyle = pg;
        cx.beginPath();
        cx.arc(px, py, 14, 0, Math.PI * 2);
        cx.fill();
      }
    }
  }

  function tick(ts) {
    if (!last) last = ts;
    var dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    clock += dt;
    draw(false);
    raf = requestAnimationFrame(tick);
  }

  if (cv && cx) {
    resize();
    window.addEventListener("resize", resize, { passive: true });
    if (reduced) draw(true);
    else raf = requestAnimationFrame(tick);
  }

  /* ── 2. 顶栏滚动态 & 首屏 3D 视差舞台 ── */
  var nav = $("#nav");
  var onScroll = function () { if (nav) nav.classList.toggle("solid", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var stageWrap = $("#hero-tilt");
  if (stageWrap && !reduced) {
    stageWrap.addEventListener("mousemove", function (e) {
      var r = stageWrap.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - 0.5;
      var dy = (e.clientY - r.top) / r.height - 0.5;
      stageWrap.style.setProperty("--rx", (-dy * 4.5).toFixed(2) + "deg");
      stageWrap.style.setProperty("--ry", (dx * 5.5).toFixed(2) + "deg");
      stageWrap.style.setProperty("--mx", ((dx + 0.5) * 100).toFixed(1) + "%");
      stageWrap.style.setProperty("--my", ((dy + 0.5) * 100).toFixed(1) + "%");
    });
    stageWrap.addEventListener("mouseleave", function () {
      stageWrap.style.setProperty("--rx", "0deg");
      stageWrap.style.setProperty("--ry", "0deg");
    });
  }

  /* ── 3. 活体小獭向导互动 ── */
  var hostFace = $("#host-face");
  var hostTitle = $("#host-title");
  var hostSay = $("#host-say");
  if (hostFace) hostFace.src = exprUrl("calm");

  var POKES = [
    ["cheer", "刚刚测完速，🇯🇵 东京 01 仅 28ms 绿灯满格！"],
    ["think", "需要公司内网直连？把域名交给我来加规则。"],
    ["calm", "通道稳着呢，我在控制台里帮你盯着流量与延迟。"]
  ];
  var pokeIdx = 0;
  var hostBtn = $("#otter-host");
  if (hostBtn) {
    hostBtn.addEventListener("click", function () {
      var item = POKES[pokeIdx % POKES.length];
      pokeIdx += 1;
      hostFace.src = exprUrl(item[0]);
      hostSay.textContent = item[1];
      if (window.gsap && !reduced) {
        gsap.fromTo(hostFace, { scale: 0.86, rotate: -7 }, { scale: 1, rotate: 0, duration: 0.34, ease: "back.out(2)" });
      }
    });
  }

  /* ── 4. 固定滚动分镜（4 步叙事） ── */
  var STEPS = {
    stage: { img: "shots/night-stage.webp", face: "calm", tone: "live", cap: "主舞台 · 28ms 东京 01 稳定在线" },
    nodes: { img: "shots/night-nodes.webp", face: "cheer", tone: "nodes", cap: "节点池 · 271 国旗识别与并发测速" },
    rules: { img: "shots/night-rules.webp", face: "think", tone: "rules", cap: "分流拓扑 · 自定义规则命中优先" },
    ai: { img: "shots/night-ai.webp", face: "happy", tone: "ai", cap: "小獭 AI · 实查实改先出确认卡" }
  };

  var pinImg = $("#pin-img");
  var pinFace = $("#pin-face");
  var pinCap = $("#pin-cap");
  function activateStep(key) {
    var d = STEPS[key];
    if (!d) return;
    activeTone = d.tone;
    $$(".step").forEach(function (el) { el.classList.toggle("on", el.dataset.step === key); });
    if (pinImg) pinImg.src = mediaUrl(d.img);
    if (pinFace) pinFace.src = exprUrl(d.face);
    if (pinCap) pinCap.textContent = d.cap;
  }

  $$(".step").forEach(function (el) {
    el.addEventListener("click", function () { activateStep(el.dataset.step); });
  });

  /* ── 5. 交互式分流演练场 ── */
  var pgMode = "rule";
  var pgDomain = "openai.com";
  var RULES_DB = {
    "oa.corp.com": { act: "direct", reason: "命中「小獭添加」公司内网直连规则，不绕远路。" },
    "openai.com": { act: "proxy", reason: "命中智能分流海外代理规则，走 🇯🇵 东京 01（28ms）。" },
    "github.com": { act: "proxy", reason: "命中代码仓库加速规则，走 🇯🇵 东京 01（28ms）。" },
    "bilibili.com": { act: "direct", reason: "命中第 2 层中国大陆直连规则，本地高速直出。" },
    "ads.tracker.net": { act: "block", reason: "命中广告屏蔽拦截规则，请求已在本地静默阻断。" }
  };

  function evalPlayground() {
    var outBadge = $("#pg-badge");
    var outTarget = $("#pg-target");
    var outReason = $("#pg-reason");
    var outFace = $("#pg-face");
    var outLine = $("#pg-line");
    var d = (pgDomain || "example.com").trim().toLowerCase();

    var hit = RULES_DB[d];
    var act;
    var reason;
    if (hit && hit.act === "block") {
      act = "block";
      reason = hit.reason;
    } else if (pgMode === "global") {
      act = "proxy";
      reason = "全局代理模式下，所有请求统一经 🇯🇵 东京 01（28ms）加密转发。";
    } else if (pgMode === "direct") {
      act = "direct";
      reason = "全部直连模式下，不经过代理服务器，直接由本机网络发出。";
    } else if (hit) {
      act = hit.act;
      reason = hit.reason;
    } else if (/\.cn$|\.lan$|localhost/.test(d)) {
      act = "direct";
      reason = "域名匹配本地/国内特征，智能分流自动直连。";
    } else {
      act = "proxy";
      reason = "未命中本地规则，兜底第 3 层走 🇯🇵 东京 01 加密隧道。";
    }

    if (act === "proxy") {
      outBadge.textContent = "PROXY · 走代理";
      outBadge.className = "pg-pill is-proxy";
      outTarget.textContent = "🇯🇵 东京 01 · IPLC (28ms)";
      outFace.src = exprUrl("cheer");
      if (outLine) outLine.setAttribute("stroke", "#2fd39a");
    } else if (act === "direct") {
      outBadge.textContent = "DIRECT · 直连";
      outBadge.className = "pg-pill is-direct";
      outTarget.textContent = "本地网络直出 (3ms)";
      outFace.src = exprUrl("calm");
      if (outLine) outLine.setAttribute("stroke", "#5b8cff");
    } else {
      outBadge.textContent = "BLOCK · 已拦截";
      outBadge.className = "pg-pill is-block";
      outTarget.textContent = "已于本地静默拒绝";
      outFace.src = exprUrl("sweat");
      if (outLine) outLine.setAttribute("stroke", "#ff7a6b");
    }
    outReason.textContent = d + " → " + reason;
  }

  $$("[data-pg-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      pgMode = btn.dataset.pgMode;
      $$("[data-pg-mode]").forEach(function (b) { b.classList.toggle("on", b === btn); });
      evalPlayground();
    });
  });

  $$("[data-pg-domain]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      pgDomain = btn.dataset.pgDomain;
      $$("[data-pg-domain]").forEach(function (b) { b.classList.toggle("on", b === btn); });
      var inp = $("#pg-input");
      if (inp) inp.value = pgDomain;
      evalPlayground();
    });
  });

  var pgInput = $("#pg-input");
  if (pgInput) {
    pgInput.addEventListener("input", function () {
      pgDomain = pgInput.value || "example.com";
      $$("[data-pg-domain]").forEach(function (b) { b.classList.toggle("on", b.dataset.pgDomain === pgDomain); });
      evalPlayground();
    });
  }
  evalPlayground();

  /* ── 6. 日夜主题拖拽对比滑块 ── */
  var cmp = $("#theme-cmp");
  var cmpTop = $("#cmp-top");
  var cmpBar = $("#cmp-bar");
  var cmpVal = 52;
  function setCmp(pct) {
    cmpVal = Math.max(8, Math.min(92, pct));
    if (cmpTop) cmpTop.style.clipPath = "inset(0 " + (100 - cmpVal) + "% 0 0)";
    if (cmpBar) cmpBar.style.left = cmpVal + "%";
  }
  if (cmp) {
    var dragging = false;
    var updateFromEvent = function (clientX) {
      var r = cmp.getBoundingClientRect();
      setCmp(((clientX - r.left) / r.width) * 100);
    };
    cmp.addEventListener("pointerdown", function (e) {
      dragging = true;
      cmp.setPointerCapture(e.pointerId);
      updateFromEvent(e.clientX);
    });
    cmp.addEventListener("pointermove", function (e) { if (dragging) updateFromEvent(e.clientX); });
    cmp.addEventListener("pointerup", function () { dragging = false; });
    setCmp(52);
  }

  /* ── 7. 表情静帧进视口切动图 ── */
  var faces = $$("img[data-face]");
  if (!reduced && "IntersectionObserver" in window) {
    var fio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.src = e.target.src.replace("/still/270/", "/anim/270/");
        fio.unobserve(e.target);
      });
    }, { rootMargin: "120px 0px" });
    faces.forEach(function (el) { fio.observe(el); });
  }

  /* ── 8. GSAP + ScrollTrigger 注册 ── */
  if (window.gsap) {
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
    var mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", function () {
      gsap.from(".hero-in", { y: 18, opacity: 0, duration: 0.55, stagger: 0.08, ease: "power3.out", clearProps: "transform,opacity" });
      if (window.ScrollTrigger) {
        $$("[data-tone]").forEach(function (sec) {
          ScrollTrigger.create({
            trigger: sec,
            start: "top 55%",
            end: "bottom 45%",
            onEnter: function () { activeTone = sec.dataset.tone; },
            onEnterBack: function () { activeTone = sec.dataset.tone; }
          });
        });
        $$(".step").forEach(function (stepEl) {
          ScrollTrigger.create({
            trigger: stepEl,
            start: "top 52%",
            end: "bottom 48%",
            onEnter: function () { activateStep(stepEl.dataset.step); },
            onEnterBack: function () { activateStep(stepEl.dataset.step); }
          });
        });
        ScrollTrigger.batch(".pillar, .mood, .dl-card", {
          start: "top 88%",
          once: true,
          onEnter: function (batch) {
            gsap.from(batch, { y: 16, opacity: 0, duration: 0.5, stagger: 0.07, ease: "power3.out", clearProps: "transform,opacity" });
          }
        });
      }
    });
  }
})();
