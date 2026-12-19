/* 消费人格测试 · 原型应用逻辑（原生 JS，无依赖） */
(function () {
  "use strict";

  var app = document.getElementById("app");
  var toastEl = document.getElementById("toast");

  var K = {
    progress: "cp_progress_v1"
  };

  var state = {
    screen: "landing",
    index: 0,
    answers: [],
    finished: false,
    advancing: false,
    result: null,
    previewCode: null,
    modal: null
  };

  /* ---------------- storage ---------------- */
  function load() {
    try {
      var p = JSON.parse(localStorage.getItem(K.progress) || "null");
      if (p && Array.isArray(p.answers) && typeof p.index === "number") {
        state.answers = p.answers;
        state.index = Math.min(Math.max(0, p.index), QUESTIONS.length - 1);
        state.finished = !!p.finished;
      }
    } catch (e) { /* 忽略损坏的本地数据 */ }
  }
  function save() {
    try {
      localStorage.setItem(K.progress, JSON.stringify({
        answers: state.answers, index: state.index, finished: state.finished
      }));
    } catch (e) { /* 隐私模式等场景下静默失败 */ }
  }

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function hexA(hex, a) {
    var h = String(hex || "#ff2e4d").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2200);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function manualCopy(text) {
    openModal(
      '<button class="modal-close" data-action="modal-close" aria-label="关闭">✕</button>' +
      "<h3>手动复制</h3>" +
      '<p class="m-sub">浏览器没有放行自动复制，请长按或全选下面的文字复制：</p>' +
      '<textarea id="copy-fallback" readonly rows="9" style="width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:14px;padding:12px;font:inherit;font-size:14px;line-height:1.7;color:var(--ink);background:#fff;resize:none;outline:none">' + esc(text) + "</textarea>" +
      '<button class="btn btn-primary full" style="margin-top:14px" data-action="select-copy">全选文字</button>'
    );
    var ta = document.getElementById("copy-fallback");
    if (ta) setTimeout(function () { ta.focus(); ta.select(); }, 60);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error("copy failed"));
      } catch (e) {
        document.body.removeChild(ta);
        reject(e);
      }
    });
  }
  function linkBase() {
    if (location.protocol === "http:" || location.protocol === "https:") {
      return location.origin + location.pathname;
    }
    return location.href.split("?")[0].split("#")[0];
  }
  function shareLink(code) {
    return linkBase() + "?r=" + code;
  }
  function shareText(r) {
    var t = r.type, a = r.axes, lines = [];
    lines.push("🧾 我的消费人格是：「" + t.name + "」" + t.code.split("").join(" "));
    lines.push("「" + t.slogan + "」");
    lines.push("");
    for (var i = 0; i < ["q", "d", "n", "p"].length; i++) {
      var ax = a[["q", "d", "n", "p"][i]];
      lines.push("· " + ax.name + "：" + ax.label + " " + ax.pct + "%");
    }
    lines.push("");
    lines.push(t.summary);
    lines.push("");
    lines.push("32 道题，3 分钟，看懂你花钱的样子。你是哪一型？");
    lines.push("来测一测 → " + shareLink(r.code));
    return lines.join("\n");
  }
  function resultOf() {
    if (!state.result) state.result = CPScore.scoreAnswers(state.answers);
    return state.result;
  }

  /* ---------------- views ---------------- */
  function renderLanding() {
    var hasProgress = state.finished || state.answers.some(function (x) { return x !== undefined && x !== null; });
    var html = "";
    html += '<header class="topbar">' +
      '<div class="brand"><span class="brand-logo">消</span>消费人格测试<small>· 16 型</small></div>' +
      '<button class="nav-link" data-action="about">关于测试</button>' +
      "</header>";
    html += '<section class="hero">' +
      '<span class="hero-ribbon">🧾 32 道生活场景题 · 约 3 分钟</span>' +
      "<h1>你花钱的样子，<br>藏着你<span class=\"hl\">哪一面</span>？</h1>" +
      '<p class="hero-sub">32 道生活场景题，3 分钟测出你的消费人格。<br>是首发猎人、人间计算器，还是深夜捡漏王？</p>' +
      '<div class="hero-cta">' +
      (hasProgress
        ? '<button class="btn btn-primary" data-action="continue">继续上次测试</button>' +
          '<button class="btn btn-ghost" data-action="start">重新开始</button>'
        : '<button class="btn btn-primary" data-action="start">开始测试 →</button>') +
      "</div>" +
      '<div class="hero-meta"><span>⏱ 约 3 分钟</span><span>📝 32 道题</span><span>🎁 16 种消费人格</span></div>' +
      "</section>";
    html += renderStrip();
    html += '<section class="steps">' +
      '<div class="step"><div class="step-no">01 · 答题</div><h3>凭第一感觉选</h3><p>都是你熟悉的日常消费场景，没有标准答案，选更像你的那一个。</p></div>' +
      '<div class="step"><div class="step-no">02 · 出人格</div><h3>四轴组合成 16 型</h3><p>价值、决策、尝鲜、表达四个维度，组合成只属于你的消费人格。</p></div>' +
      '<div class="step"><div class="step-no">03 · 晒结果</div><h3>生成卡片分享</h3><p>一键保存你的结果长图，发到小红书，看看谁是和你同款的消费搭子。</p></div>' +
      "</section>";
    html += '<p class="landing-foot"><b>内测原型</b> · 答题与报告只保存在你的设备上 · 本测试为娱乐向消费倾向测评，不构成任何心理诊断或专业建议</p>';
    app.innerHTML = html;
  }

  function renderStrip() {
    var keys = Object.keys(TYPES);
    var cards = keys.map(function (code) {
      var t = TYPES[code];
      return '<div class="mini-type"><div class="mini-emoji" style="background:' + hexA(t.accent, 0.14) + '">' + t.emoji + "</div>" +
        '<div><div class="mini-name">' + esc(t.name) + '</div><div class="mini-code">' + t.code.split("").join(" ") + "</div></div></div>";
    }).join("");
    return '<div class="strip" aria-hidden="true"><div class="strip-track">' + cards + cards + "</div></div>";
  }

  function renderQuiz() {
    var idx = state.index;
    var q = QUESTIONS[idx];
    var total = QUESTIONS.length;
    var pct = Math.round((idx / total) * 100);
    var prev = state.answers[idx];
    var html = "";
    html += '<header class="topbar">' +
      '<div class="brand"><span class="brand-logo">消</span>消费人格测试</div>' +
      '<button class="nav-link" data-action="quit">返回首页</button>' +
      "</header>";
    html += '<div class="quiz-top"><div class="quiz-count"><b>' + (idx + 1) + "</b> / " + total + " 题</div>" +
      '<div class="quiz-count">已答 ' + state.answers.filter(function (x) { return x === 1 || x === -1; }).length + " 题</div></div>";
    html += '<div class="progress"><div class="progress-fill" style="width:' + pct + '%"></div></div>';
    html += '<div class="quiz-card card" id="quiz-card">' +
      '<span class="q-tag">' + esc(q.tag) + "</span>" +
      '<h2 class="q-title">' + esc(q.title) + "</h2>" +
      '<div class="options">' +
      optionHtml("A", q.a, prev === q.a.val, "a") +
      optionHtml("B", q.b, prev === q.b.val, "b") +
      "</div>" +
      (idx > 0 ? '<button class="quiz-back" data-action="back">← 上一题</button>' : "") +
      "</div>";
    html += '<p class="quiz-hint">凭第一感觉选择，没有对错 · 你的答案只保存在本机</p>';
    app.innerHTML = html;
  }
  function optionHtml(key, opt, selected, num) {
    return '<button class="option' + (selected ? " selected" : "") + '" data-action="answer" data-opt="' + num +
      '" aria-pressed="' + (selected ? "true" : "false") + '">' +
      '<span class="option-key">' + key + "</span><span>" + esc(opt.text) + "</span>" +
      (selected ? '<span class="option-check" aria-hidden="true">✓</span>' : "") + "</button>";
  }

  function renderAnalyzing() {
    app.innerHTML = '<div class="analyzing card" style="margin-top:30px"><div class="spinner"></div><h2>正在分析你的消费人格…</h2><p>四轴计分中，马上为你揭晓</p></div>';
  }

  function renderAxis(ax) {
    // 条形从中心朝「你偏向的那一极」生长，优势一极的标签 + 百分比也放在同一侧
    var posWin = ax.side === "pos";
    var w = Math.max(2, ax.pct / 2);
    var winName = esc(ax.label);
    var loseName = esc(ax.other.name);
    var badge = '<span class="val">' + ax.pct + '%</span>';
    return '<div class="axis">' +
      '<div class="axis-label' + (posWin ? " idle" : " win") + '">' + (posWin ? loseName : winName + badge) + "</div>" +
      '<div class="axis-track"><div class="axis-mid"></div><div class="axis-fill ' + (posWin ? "right" : "left") + '" style="width:' + w + '%"></div></div>' +
      '<div class="axis-label right ' + (posWin ? "win" : "idle") + '">' + (posWin ? badge + winName : loseName) + "</div>" +
      "</div>";
  }

  function renderResult() {
    var r = resultOf();
    if (!r) { state.screen = "landing"; render(); return; }
    var t = r.type, axes = r.axes, ac = t.accent;
    var html = "";
    html += '<header class="topbar">' +
      '<div class="brand"><span class="brand-logo">消</span>消费人格测试</div>' +
      '<button class="nav-link" data-action="restart">重新测试</button></header>';
    html += '<div class="result">';
    html += '<div class="result-head"><span>你的专属报告 · 已生成</span><span class="share-tip">✓ 完整报告</span></div>';
    // hero
    html += '<section class="result-hero" data-glyph="' + t.emoji + '" style="--accent:' + ac + '">' +
      '<span class="hero-kicker">YOUR CONSUMER PERSONA</span>' +
      '<span class="hero-emoji">' + t.emoji + "</span>" +
      "<h2>" + esc(t.name) + "</h2>" +
      '<div class="hero-code">' + t.code.split("").join(" · ") + "</div>" +
      '<p class="hero-slogan">「' + esc(t.slogan) + "」</p>" +
      '<div class="hero-tags">' + t.tags.map(function (g) { return "<span>#" + esc(g) + "</span>"; }).join("") + "</div>" +
      "</section>";
    // axes
    html += '<section class="section card"><h3 class="section-title"><span class="bar"></span>你的四轴坐标</h3>' +
      ["q", "d", "n", "p"].map(function (k) { return renderAxis(axes[k]); }).join("") +
      '<p class="muted" style="margin:14px 0 0;font-size:13px">「' + esc(t.cn) + "」= " +
      ["q", "d", "n", "p"].map(function (k) { return axes[k].name.slice(0, 2) + "·" + axes[k].label; }).join(" / ") + "</p></section>";
    // overview
    html += '<section class="section card"><h3 class="section-title"><span class="bar"></span>先看一眼你的消费底色</h3>' +
      '<div class="snippet-grid">' +
      '<div class="snippet"><h4>🧬 一句话画像</h4><p>' + esc(t.summary) + "</p></div>" +
      '<div class="snippet"><h4>🛍️ 你的消费日常</h4><p>' + esc(t.scene) + "</p></div>" +
      "</div></section>";

    html += renderFullReport(r);

    // actions
    html += '<div class="actions">' +
      '<button class="btn btn-primary" data-action="share-card">📸 保存结果卡片</button>' +
      '<button class="btn btn-ghost" data-action="copy-text">复制分享文案</button>' +
      "</div>";
    html += '<div class="share-bar card"><p>拉朋友一起测<small>把链接发给朋友，看看你的消费搭子是什么型</small></p>' +
      '<div class="btns"><button class="btn btn-ghost" data-action="copy-link">复制测试链接</button>' +
      '<button class="btn btn-ghost" data-action="share-card">保存卡片</button></div></div>';
    html += '<p class="disclaimer">* 本报告基于你的答题倾向生成，仅供娱乐与自我觉察参考，不构成心理诊断、医疗或投资建议。<br>原型演示版：答题与结果均在本机完成，不会上传你的答题数据。</p>';
    html += "</div>";
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  function pairingItem(code, tone, note) {
    var p = TYPES[code];
    if (!p) return "";
    return '<div class="pairing-item"><div class="pairing-emoji" style="background:' + hexA(p.accent, 0.16) + '">' + p.emoji + "</div>" +
      '<div><div class="pairing-name">' + esc(p.name) + ' <span class="pairing-code">' + p.code.split("").join(" ") + "</span></div>" +
      "<p>" + esc(note) + "</p></div></div>";
  }

  function renderFullReport(r) {
    var t = r.type, axes = r.axes;
    var html = "";
    html += '<div class="section-title" style="margin-top:26px;padding:0 4px"><span class="bar"></span>完整报告</div>';
    // deep profile
    html += '<section class="report-card card report-summary"><h3>🧬 人格深度解读</h3>' + t.profile.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</section>";
    // scene
    html += '<section class="report-card card"><h3>🛍️ 你的消费日常</h3><p>' + esc(t.scene) + "</p><p>" + esc(t.keywords) + "</p></section>";
    // traps
    html += '<section class="report-card card"><h3>⚠️ 最容易踩的消费陷阱</h3><p>' + esc(t.traps) + "</p></section>";
    // personalized tips
    var tips = CPScore.personalizedTips(r);
    html += '<section class="report-card card"><h3>🎯 为你的四轴量身定制的建议</h3><ol class="report-list">' +
      tips.map(function (tip) { return '<li><p>' + esc(tip) + "</p></li>"; }).join("") + "</ol></section>";
    // advice
    html += '<section class="report-card card"><h3>🧭 进阶行动清单</h3><div class="plan-list">' +
      t.advice.map(function (item, i) {
        return '<div class="plan-item"><div class="plan-num">' + (i + 1) + '</div><div><h4>' + esc(item.t) + "</h4><p>" + esc(item.d) + "</p></div></div>";
      }).join("") + "</div></section>";
    // pairings
    html += '<section class="report-card card"><h3>🤝 消费搭子匹配</h3><div class="pairing">' +
      pairingItem(t.best.code, "best", "💚 最佳消费搭子 · " + t.best.why) +
      pairingItem(t.caution.code, "warn", "🟡 谨慎同行 · " + t.caution.why) +
      "</div></section>";
    return html;
  }

  function renderPreview() {
    var code = state.previewCode;
    var t = TYPES[code];
    if (!t) { state.screen = "landing"; render(); return; }
    var html = "";
    html += '<header class="topbar"><div class="brand"><span class="brand-logo">消</span>消费人格测试<small>· 好友分享</small></div>' +
      '<button class="nav-link" data-action="home">我也要测</button></header>';
    html += '<div class="result">' +
      '<div class="result-head"><span>好友的消费人格</span><span class="share-tip">分享卡片</span></div>' +
      '<section class="result-hero" data-glyph="' + t.emoji + '" style="--accent:' + t.accent + '">' +
      '<span class="hero-kicker">CONSUMER PERSONA</span>' +
      '<span class="hero-emoji">' + t.emoji + "</span><h2>" + esc(t.name) + "</h2>" +
      '<div class="hero-code">' + t.code.split("").join(" · ") + "</div>" +
      '<p class="hero-slogan">「' + esc(t.slogan) + "」</p>" +
      '<div class="hero-tags">' + t.tags.map(function (g) { return "<span>#" + esc(g) + "</span>"; }).join("") + "</div></section>" +
      '<section class="section card"><h3 class="section-title"><span class="bar"></span>TA 的消费底色</h3><p style="margin:0;font-size:15.5px;line-height:1.85">' + esc(t.summary) + "</p></section>" +
      '<section class="locked-section card" style="min-height:230px"><div class="lock-cta"><div class="lock-icon">✨</div><h4>想知道你是哪一型？</h4><p>32 道题，3 分钟，测出你的专属消费人格</p>' +
      '<button class="btn btn-red" data-action="start">我也要测一测 →</button></div></section>' +
      '<p class="disclaimer">* 本测试为娱乐向消费倾向测评，不构成心理诊断或专业建议。</p></div>';
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  function render() {
    if (state.screen === "landing") renderLanding();
    else if (state.screen === "quiz") renderQuiz();
    else if (state.screen === "result") renderResult();
    else if (state.screen === "preview") renderPreview();
  }

  /* ---------------- modal ---------------- */
  function closeModal() {
    if (state.modal) { state.modal.remove(); state.modal = null; }
  }
  function openModal(html) {
    closeModal();
    var mask = document.createElement("div");
    mask.className = "modal-mask";
    mask.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + "</div>";
    mask.addEventListener("click", function (e) { if (e.target === mask) closeModal(); });
    document.body.appendChild(mask);
    state.modal = mask;
    return mask;
  }

  function openShare() {
    var r = resultOf();
    var mask = openModal(
      '<button class="modal-close" data-action="modal-close" aria-label="关闭">✕</button>' +
      '<h3>保存结果卡片</h3>' +
      '<p class="m-sub">点击下载高清长图，发到小红书或发给朋友</p>' +
      '<div class="share-preview"></div>' +
      '<div class="share-actions">' +
      '<button class="btn btn-primary" data-action="download-card">下载图片</button>' +
      '<button class="btn btn-ghost" data-action="copy-text">复制分享文案</button>' +
      "</div>" +
      '<p class="fine">发笔记时可以带上 #消费人格测试 #16型消费人格 #我的花钱人格 等话题</p>'
    );
    var canvas = CPShare.draw(r);
    canvas.setAttribute("aria-label", "消费人格结果卡片：" + r.type.name);
    mask.querySelector(".share-preview").appendChild(canvas);
  }

  function downloadCard() {
    var r = resultOf();
    var canvas = CPShare.draw(r);
    var done = function (url, revoke) {
      var a = document.createElement("a");
      a.href = url;
      a.download = "消费人格-" + r.type.name + "-" + r.code + ".png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revoke) setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast("卡片已开始下载 📥");
    };
    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        if (blob) done(URL.createObjectURL(blob), true);
        else done(canvas.toDataURL("image/png"), false);
      }, "image/png");
    } else {
      done(canvas.toDataURL("image/png"), false);
    }
  }

  /* ---------------- actions ---------------- */
  function clearShareParam() {
    try {
      if (location.search) history.replaceState(null, "", location.pathname);
    } catch (e) { /* file:// 下可能不允许，忽略 */ }
  }
  function startQuiz() {
    state.answers = new Array(QUESTIONS.length);
    state.index = 0;
    state.finished = false;
    state.advancing = false;
    state.result = null;
    state.screen = "quiz";
    clearShareParam();
    save();
    render();
  }
  function resumeQuiz() {
    if (state.finished) { state.screen = "result"; render(); return; }
    state.screen = "quiz";
    render();
  }
  function answer(which) {
    if (state.screen !== "quiz" || state.advancing) return;
    state.advancing = true;
    var idx = state.index;
    var q = QUESTIONS[idx];
    var stored = which === "a" ? q.a.val : q.b.val;
    state.answers[idx] = stored;
    save();
    var card = document.getElementById("quiz-card");
    if (card) card.classList.add("out");
    setTimeout(function () {
      state.advancing = false;
      if (state.index !== idx || state.screen !== "quiz") return;
      if (idx >= QUESTIONS.length - 1) {
        state.finished = true;
        state.result = null;
        save();
        state.screen = "result";
        renderAnalyzing();
        setTimeout(function () {
          if (state.finished) { renderResult(); }
        }, 1600);
      } else {
        state.index = idx + 1;
        save();
        renderQuiz();
      }
    }, 200);
  }
  function back() {
    if (state.advancing) return;
    if (state.index > 0) { state.index -= 1; save(); renderQuiz(); }
  }
  function quit() {
    state.screen = "landing";
    render();
  }
  function about() {
    var count = 0, per = 0;
    for (var k in QUESTION_BANK) if (Object.prototype.hasOwnProperty.call(QUESTION_BANK, k)) { count += QUESTION_BANK[k].length; per++; }
    openModal(
      '<button class="modal-close" data-action="modal-close" aria-label="关闭">✕</button>' +
      "<h3>关于这个测试</h3>" +
      '<p class="m-sub">「消费人格测试」是一套原创的娱乐向消费倾向测评</p>' +
      '<p style="margin:0 0 12px;font-size:14.5px;line-height:1.8">它用四个生活化的维度来描述你花钱时的样子：</p>' +
      AXES.map(function (a) { return '<p style="margin:0 0 8px;font-size:14px;line-height:1.7"><b>' + a.name + "</b>：" + a.pos.emoji + " " + a.pos.name + "（" + a.pos.desc + "） ↔ " + a.neg.emoji + " " + a.neg.name + "（" + a.neg.desc + "）</p>"; }).join("") +
      '<p style="margin:14px 0 0;font-size:13px;color:var(--muted);line-height:1.7">共 ' + per + " 个维度、" + count + " 道题，四维组合为 16 种消费人格。本测试与 MBTI® 无关，也不属于任何心理学量表，结果仅供娱乐与自我觉察参考。</p>"
    );
  }

  app.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-action]") : null;
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    if (action === "start") { startQuiz(); }
    else if (action === "continue") { resumeQuiz(); }
    else if (action === "answer") { answer(btn.getAttribute("data-opt")); }
    else if (action === "back") { back(); }
    else if (action === "quit") { quit(); }
    else if (action === "home") { clearShareParam(); state.screen = "landing"; render(); }
    else if (action === "about") { about(); }
    else if (action === "restart") { startQuiz(); }
    else if (action === "share-card") { openShare(); }
    else if (action === "copy-text") {
      copyText(shareText(resultOf())).then(function () { toast("分享文案已复制 ✓"); }).catch(function () { manualCopy(shareText(resultOf())); });
    }
    else if (action === "copy-link") {
      copyText(shareLink(resultOf().code)).then(function () { toast("测试链接已复制 ✓"); }).catch(function () { manualCopy(shareLink(resultOf().code)); });
    }
  });

  // modal 内部按钮（事件委托在 document 上，因为 modal 挂载在 body 下）
  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-action]") : null;
    if (!btn) return;
    if (btn.closest("#app")) return; // 主区域已处理
    var action = btn.getAttribute("data-action");
    if (action === "modal-close") closeModal();
    else if (action === "select-copy") {
      var ta = document.getElementById("copy-fallback");
      if (ta) { ta.focus(); ta.select(); try { ta.setSelectionRange(0, ta.value.length); } catch (e) {} }
    }
    else if (action === "download-card") downloadCard();
    else if (action === "copy-text") {
      copyText(shareText(resultOf())).then(function () { toast("分享文案已复制 ✓"); }).catch(function () { manualCopy(shareText(resultOf())); });
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeModal(); return; }
    if (state.screen !== "quiz" || state.modal) return;
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    var k = e.key.toUpperCase();
    if (k === "1" || k === "A") answer("a");
    else if (k === "2" || k === "B") answer("b");
  });

  /* ---------------- boot ---------------- */
  load();
  var params = new URLSearchParams(location.search);
  var r = params.get("r");
  if (r && TYPES[r.toUpperCase()]) {
    state.previewCode = r.toUpperCase();
    state.screen = "preview";
  } else if (state.finished) {
    state.screen = "result";
  }
  render();
})();
/* 消费人格测试 · 原型应用逻辑（原生 JS，无依赖） */
(function () {
  "use strict";

  var app = document.getElementById("app");
  var toastEl = document.getElementById("toast");

  var K = {
    progress: "cp_progress_v1"
  };

  var state = {
    screen: "landing",
    index: 0,
    answers: [],
    finished: false,
    advancing: false,
    result: null,
    previewCode: null,
    modal: null
  };

  /* ---------------- storage ---------------- */
  function load() {
    try {
      var p = JSON.parse(localStorage.getItem(K.progress) || "null");
      if (p && Array.isArray(p.answers) && typeof p.index === "number") {
        state.answers = p.answers;
        state.index = Math.min(Math.max(0, p.index), QUESTIONS.length - 1);
        state.finished = !!p.finished;
      }
    } catch (e) { /* 忽略损坏的本地数据 */ }
  }
  function save() {
    try {
      localStorage.setItem(K.progress, JSON.stringify({
        answers: state.answers, index: state.index, finished: state.finished
      }));
    } catch (e) { /* 隐私模式等场景下静默失败 */ }
  }

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function hexA(hex, a) {
    var h = String(hex || "#ff2e4d").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2200);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function manualCopy(text) {
    openModal(
      '<button class="modal-close" data-action="modal-close" aria-label="关闭">✕</button>' +
      "<h3>手动复制</h3>" +
      '<p class="m-sub">浏览器没有放行自动复制，请长按或全选下面的文字复制：</p>' +
      '<textarea id="copy-fallback" readonly rows="9" style="width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:14px;padding:12px;font:inherit;font-size:14px;line-height:1.7;color:var(--ink);background:#fff;resize:none;outline:none">' + esc(text) + "</textarea>" +
      '<button class="btn btn-primary full" style="margin-top:14px" data-action="select-copy">全选文字</button>'
    );
    var ta = document.getElementById("copy-fallback");
    if (ta) setTimeout(function () { ta.focus(); ta.select(); }, 60);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error("copy failed"));
      } catch (e) {
        document.body.removeChild(ta);
        reject(e);
      }
    });
  }
  function linkBase() {
    if (location.protocol === "http:" || location.protocol === "https:") {
      return location.origin + location.pathname;
    }
    return location.href.split("?")[0].split("#")[0];
  }
  function shareLink(code) {
    return linkBase() + "?r=" + code;
  }
  function shareText(r) {
    var t = r.type, a = r.axes, lines = [];
    lines.push("🧾 我的消费人格是：「" + t.name + "」" + t.code.split("").join(" "));
    lines.push("「" + t.slogan + "」");
    lines.push("");
    for (var i = 0; i < ["q", "d", "n", "p"].length; i++) {
      var ax = a[["q", "d", "n", "p"][i]];
      lines.push("· " + ax.name + "：" + ax.label + " " + ax.pct + "%");
    }
    lines.push("");
    lines.push(t.summary);
    lines.push("");
    lines.push("32 道题，3 分钟，看懂你花钱的样子。你是哪一型？");
    lines.push("来测一测 → " + shareLink(r.code));
    return lines.join("\n");
  }
  function resultOf() {
    if (!state.result) state.result = CPScore.scoreAnswers(state.answers);
    return state.result;
  }

  /* ---------------- views ---------------- */
  function renderLanding() {
    var hasProgress = state.finished || state.answers.some(function (x) { return x !== undefined && x !== null; });
    var html = "";
    html += '<header class="topbar">' +
      '<div class="brand"><span class="brand-logo">消</span>消费人格测试<small>· 16 型</small></div>' +
      '<button class="nav-link" data-action="about">关于测试</button>' +
      "</header>";
    html += '<section class="hero">' +
      '<span class="hero-ribbon">🧾 32 道生活场景题 · 约 3 分钟</span>' +
      "<h1>你花钱的样子，<br>藏着你<span class=\"hl\">哪一面</span>？</h1>" +
      '<p class="hero-sub">32 道生活场景题，3 分钟测出你的消费人格。<br>是首发猎人、人间计算器，还是深夜捡漏王？</p>' +
      '<div class="hero-cta">' +
      (hasProgress
        ? '<button class="btn btn-primary" data-action="continue">继续上次测试</button>' +
          '<button class="btn btn-ghost" data-action="start">重新开始</button>'
        : '<button class="btn btn-primary" data-action="start">开始测试 →</button>') +
      "</div>" +
      '<div class="hero-meta"><span>⏱ 约 3 分钟</span><span>📝 32 道题</span><span>🎁 16 种消费人格</span></div>' +
      "</section>";
    html += renderStrip();
    html += '<section class="steps">' +
      '<div class="step"><div class="step-no">01 · 答题</div><h3>凭第一感觉选</h3><p>都是你熟悉的日常消费场景，没有标准答案，选更像你的那一个。</p></div>' +
      '<div class="step"><div class="step-no">02 · 出人格</div><h3>四轴组合成 16 型</h3><p>价值、决策、尝鲜、表达四个维度，组合成只属于你的消费人格。</p></div>' +
      '<div class="step"><div class="step-no">03 · 晒结果</div><h3>生成卡片分享</h3><p>一键保存你的结果长图，发到小红书，看看谁是和你同款的消费搭子。</p></div>' +
      "</section>";
    html += '<p class="landing-foot"><b>内测原型</b> · 答题与报告只保存在你的设备上 · 本测试为娱乐向消费倾向测评，不构成任何心理诊断或专业建议</p>';
    app.innerHTML = html;
  }

  function renderStrip() {
    var keys = Object.keys(TYPES);
    var cards = keys.map(function (code) {
      var t = TYPES[code];
      return '<div class="mini-type"><div class="mini-emoji" style="background:' + hexA(t.accent, 0.14) + '">' + t.emoji + "</div>" +
        '<div><div class="mini-name">' + esc(t.name) + '</div><div class="mini-code">' + t.code.split("").join(" ") + "</div></div></div>";
    }).join("");
    return '<div class="strip" aria-hidden="true"><div class="strip-track">' + cards + cards + "</div></div>";
  }

  function renderQuiz() {
    var idx = state.index;
    var q = QUESTIONS[idx];
    var total = QUESTIONS.length;
    var pct = Math.round((idx / total) * 100);
    var prev = state.answers[idx];
    var html = "";
    html += '<header class="topbar">' +
      '<div class="brand"><span class="brand-logo">消</span>消费人格测试</div>' +
      '<button class="nav-link" data-action="quit">返回首页</button>' +
      "</header>";
    html += '<div class="quiz-top"><div class="quiz-count"><b>' + (idx + 1) + "</b> / " + total + " 题</div>" +
      '<div class="quiz-count">已答 ' + state.answers.filter(function (x) { return x === 1 || x === -1; }).length + " 题</div></div>";
    html += '<div class="progress"><div class="progress-fill" style="width:' + pct + '%"></div></div>';
    html += '<div class="quiz-card card" id="quiz-card">' +
      '<span class="q-tag">' + esc(q.tag) + "</span>" +
      '<h2 class="q-title">' + esc(q.title) + "</h2>" +
      '<div class="options">' +
      optionHtml("A", q.a, prev === q.a.val, "a") +
      optionHtml("B", q.b, prev === q.b.val, "b") +
      "</div>" +
      (idx > 0 ? '<button class="quiz-back" data-action="back">← 上一题</button>' : "") +
      "</div>";
    html += '<p class="quiz-hint">凭第一感觉选择，没有对错 · 你的答案只保存在本机</p>';
    app.innerHTML = html;
  }
  function optionHtml(key, opt, selected, num) {
    return '<button class="option' + (selected ? " selected" : "") + '" data-action="answer" data-opt="' + num + '">' +
      '<span class="option-key">' + key + "</span><span>" + esc(opt.text) + "</span></button>";
  }

  function renderAnalyzing() {
    app.innerHTML = '<div class="analyzing card" style="margin-top:30px"><div class="spinner"></div><h2>正在分析你的消费人格…</h2><p>四轴计分中，马上为你揭晓</p></div>';
  }

  function renderAxis(ax) {
    // 条形从中心朝「你偏向的那一极」生长，优势一极的标签 + 百分比也放在同一侧
    var posWin = ax.side === "pos";
    var w = Math.max(2, ax.pct / 2);
    var winName = esc(ax.label);
    var loseName = esc(ax.other.name);
    var badge = '<span class="val">' + ax.pct + '%</span>';
    return '<div class="axis">' +
      '<div class="axis-label' + (posWin ? " idle" : " win") + '">' + (posWin ? loseName : winName + badge) + "</div>" +
      '<div class="axis-track"><div class="axis-mid"></div><div class="axis-fill ' + (posWin ? "right" : "left") + '" style="width:' + w + '%"></div></div>' +
      '<div class="axis-label right ' + (posWin ? "win" : "idle") + '">' + (posWin ? badge + winName : loseName) + "</div>" +
      "</div>";
  }

  function renderResult() {
    var r = resultOf();
    if (!r) { state.screen = "landing"; render(); return; }
    var t = r.type, axes = r.axes, ac = t.accent;
    var html = "";
    html += '<header class="topbar">' +
      '<div class="brand"><span class="brand-logo">消</span>消费人格测试</div>' +
      '<button class="nav-link" data-action="restart">重新测试</button></header>';
    html += '<div class="result">';
    html += '<div class="result-head"><span>你的专属报告 · 已生成</span><span class="share-tip">✓ 完整报告</span></div>';
    // hero
    html += '<section class="result-hero" data-glyph="' + t.emoji + '" style="--accent:' + ac + '">' +
      '<span class="hero-kicker">YOUR CONSUMER PERSONA</span>' +
      '<span class="hero-emoji">' + t.emoji + "</span>" +
      "<h2>" + esc(t.name) + "</h2>" +
      '<div class="hero-code">' + t.code.split("").join(" · ") + "</div>" +
      '<p class="hero-slogan">「' + esc(t.slogan) + "」</p>" +
      '<div class="hero-tags">' + t.tags.map(function (g) { return "<span>#" + esc(g) + "</span>"; }).join("") + "</div>" +
      "</section>";
    // axes
    html += '<section class="section card"><h3 class="section-title"><span class="bar"></span>你的四轴坐标</h3>' +
      ["q", "d", "n", "p"].map(function (k) { return renderAxis(axes[k]); }).join("") +
      '<p class="muted" style="margin:14px 0 0;font-size:13px">「' + esc(t.cn) + "」= " +
      ["q", "d", "n", "p"].map(function (k) { return axes[k].name.slice(0, 2) + "·" + axes[k].label; }).join(" / ") + "</p></section>";
    // overview
    html += '<section class="section card"><h3 class="section-title"><span class="bar"></span>先看一眼你的消费底色</h3>' +
      '<div class="snippet-grid">' +
      '<div class="snippet"><h4>🧬 一句话画像</h4><p>' + esc(t.summary) + "</p></div>" +
      '<div class="snippet"><h4>🛍️ 你的消费日常</h4><p>' + esc(t.scene) + "</p></div>" +
      "</div></section>";

    html += renderFullReport(r);

    // actions
    html += '<div class="actions">' +
      '<button class="btn btn-primary" data-action="share-card">📸 保存结果卡片</button>' +
      '<button class="btn btn-ghost" data-action="copy-text">复制分享文案</button>' +
      "</div>";
    html += '<div class="share-bar card"><p>拉朋友一起测<small>把链接发给朋友，看看你的消费搭子是什么型</small></p>' +
      '<div class="btns"><button class="btn btn-ghost" data-action="copy-link">复制测试链接</button>' +
      '<button class="btn btn-ghost" data-action="share-card">保存卡片</button></div></div>';
    html += '<p class="disclaimer">* 本报告基于你的答题倾向生成，仅供娱乐与自我觉察参考，不构成心理诊断、医疗或投资建议。<br>原型演示版：答题与结果均在本机完成，不会上传你的答题数据。</p>';
    html += "</div>";
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  function pairingItem(code, tone, note) {
    var p = TYPES[code];
    if (!p) return "";
    return '<div class="pairing-item"><div class="pairing-emoji" style="background:' + hexA(p.accent, 0.16) + '">' + p.emoji + "</div>" +
      '<div><div class="pairing-name">' + esc(p.name) + ' <span class="pairing-code">' + p.code.split("").join(" ") + "</span></div>" +
      "<p>" + esc(note) + "</p></div></div>";
  }

  function renderFullReport(r) {
    var t = r.type, axes = r.axes;
    var html = "";
    html += '<div class="section-title" style="margin-top:26px;padding:0 4px"><span class="bar"></span>完整报告</div>';
    // deep profile
    html += '<section class="report-card card report-summary"><h3>🧬 人格深度解读</h3>' + t.profile.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</section>";
    // scene
    html += '<section class="report-card card"><h3>🛍️ 你的消费日常</h3><p>' + esc(t.scene) + "</p><p>" + esc(t.keywords) + "</p></section>";
    // traps
    html += '<section class="report-card card"><h3>⚠️ 最容易踩的消费陷阱</h3><p>' + esc(t.traps) + "</p></section>";
    // personalized tips
    var tips = CPScore.personalizedTips(r);
    html += '<section class="report-card card"><h3>🎯 为你的四轴量身定制的建议</h3><ol class="report-list">' +
      tips.map(function (tip) { return '<li><p>' + esc(tip) + "</p></li>"; }).join("") + "</ol></section>";
    // advice
    html += '<section class="report-card card"><h3>🧭 进阶行动清单</h3><div class="plan-list">' +
      t.advice.map(function (item, i) {
        return '<div class="plan-item"><div class="plan-num">' + (i + 1) + '</div><div><h4>' + esc(item.t) + "</h4><p>" + esc(item.d) + "</p></div></div>";
      }).join("") + "</div></section>";
    // pairings
    html += '<section class="report-card card"><h3>🤝 消费搭子匹配</h3><div class="pairing">' +
      pairingItem(t.best.code, "best", "💚 最佳消费搭子 · " + t.best.why) +
      pairingItem(t.caution.code, "warn", "🟡 谨慎同行 · " + t.caution.why) +
      "</div></section>";
    return html;
  }

  function renderPreview() {
    var code = state.previewCode;
    var t = TYPES[code];
    if (!t) { state.screen = "landing"; render(); return; }
    var html = "";
    html += '<header class="topbar"><div class="brand"><span class="brand-logo">消</span>消费人格测试<small>· 好友分享</small></div>' +
      '<button class="nav-link" data-action="home">我也要测</button></header>';
    html += '<div class="result">' +
      '<div class="result-head"><span>好友的消费人格</span><span class="share-tip">分享卡片</span></div>' +
      '<section class="result-hero" data-glyph="' + t.emoji + '" style="--accent:' + t.accent + '">' +
      '<span class="hero-kicker">CONSUMER PERSONA</span>' +
      '<span class="hero-emoji">' + t.emoji + "</span><h2>" + esc(t.name) + "</h2>" +
      '<div class="hero-code">' + t.code.split("").join(" · ") + "</div>" +
      '<p class="hero-slogan">「' + esc(t.slogan) + "」</p>" +
      '<div class="hero-tags">' + t.tags.map(function (g) { return "<span>#" + esc(g) + "</span>"; }).join("") + "</div></section>" +
      '<section class="section card"><h3 class="section-title"><span class="bar"></span>TA 的消费底色</h3><p style="margin:0;font-size:15.5px;line-height:1.85">' + esc(t.summary) + "</p></section>" +
      '<section class="locked-section card" style="min-height:230px"><div class="lock-cta"><div class="lock-icon">✨</div><h4>想知道你是哪一型？</h4><p>32 道题，3 分钟，测出你的专属消费人格</p>' +
      '<button class="btn btn-red" data-action="start">我也要测一测 →</button></div></section>' +
      '<p class="disclaimer">* 本测试为娱乐向消费倾向测评，不构成心理诊断或专业建议。</p></div>';
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  function render() {
    if (state.screen === "landing") renderLanding();
    else if (state.screen === "quiz") renderQuiz();
    else if (state.screen === "result") renderResult();
    else if (state.screen === "preview") renderPreview();
  }

  /* ---------------- modal ---------------- */
  function closeModal() {
    if (state.modal) { state.modal.remove(); state.modal = null; }
  }
  function openModal(html) {
    closeModal();
    var mask = document.createElement("div");
    mask.className = "modal-mask";
    mask.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + "</div>";
    mask.addEventListener("click", function (e) { if (e.target === mask) closeModal(); });
    document.body.appendChild(mask);
    state.modal = mask;
    return mask;
  }

  function openShare() {
    var r = resultOf();
    var mask = openModal(
      '<button class="modal-close" data-action="modal-close" aria-label="关闭">✕</button>' +
      '<h3>保存结果卡片</h3>' +
      '<p class="m-sub">点击下载高清长图，发到小红书或发给朋友</p>' +
      '<div class="share-preview"></div>' +
      '<div class="share-actions">' +
      '<button class="btn btn-primary" data-action="download-card">下载图片</button>' +
      '<button class="btn btn-ghost" data-action="copy-text">复制分享文案</button>' +
      "</div>" +
      '<p class="fine">发笔记时可以带上 #消费人格测试 #16型消费人格 #我的花钱人格 等话题</p>'
    );
    var canvas = CPShare.draw(r);
    canvas.setAttribute("aria-label", "消费人格结果卡片：" + r.type.name);
    mask.querySelector(".share-preview").appendChild(canvas);
  }

  function downloadCard() {
    var r = resultOf();
    var canvas = CPShare.draw(r);
    var done = function (url, revoke) {
      var a = document.createElement("a");
      a.href = url;
      a.download = "消费人格-" + r.type.name + "-" + r.code + ".png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revoke) setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast("卡片已开始下载 📥");
    };
    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        if (blob) done(URL.createObjectURL(blob), true);
        else done(canvas.toDataURL("image/png"), false);
      }, "image/png");
    } else {
      done(canvas.toDataURL("image/png"), false);
    }
  }

  /* ---------------- actions ---------------- */
  function clearShareParam() {
    try {
      if (location.search) history.replaceState(null, "", location.pathname);
    } catch (e) { /* file:// 下可能不允许，忽略 */ }
  }
  function startQuiz() {
    state.answers = new Array(QUESTIONS.length);
    state.index = 0;
    state.finished = false;
    state.advancing = false;
    state.result = null;
    state.screen = "quiz";
    clearShareParam();
    save();
    render();
  }
  function resumeQuiz() {
    if (state.finished) { state.screen = "result"; render(); return; }
    state.screen = "quiz";
    render();
  }
  function answer(which) {
    if (state.screen !== "quiz" || state.advancing) return;
    state.advancing = true;
    var idx = state.index;
    var q = QUESTIONS[idx];
    var stored = which === "a" ? q.a.val : q.b.val;
    state.answers[idx] = stored;
    save();
    var card = document.getElementById("quiz-card");
    if (card) card.classList.add("out");
    setTimeout(function () {
      state.advancing = false;
      if (state.index !== idx || state.screen !== "quiz") return;
      if (idx >= QUESTIONS.length - 1) {
        state.finished = true;
        state.result = null;
        save();
        state.screen = "result";
        renderAnalyzing();
        setTimeout(function () {
          if (state.finished) { renderResult(); }
        }, 1600);
      } else {
        state.index = idx + 1;
        save();
        renderQuiz();
      }
    }, 200);
  }
  function back() {
    if (state.advancing) return;
    if (state.index > 0) { state.index -= 1; save(); renderQuiz(); }
  }
  function quit() {
    state.screen = "landing";
    render();
  }
  function about() {
    var count = 0, per = 0;
    for (var k in QUESTION_BANK) if (Object.prototype.hasOwnProperty.call(QUESTION_BANK, k)) { count += QUESTION_BANK[k].length; per++; }
    openModal(
      '<button class="modal-close" data-action="modal-close" aria-label="关闭">✕</button>' +
      "<h3>关于这个测试</h3>" +
      '<p class="m-sub">「消费人格测试」是一套原创的娱乐向消费倾向测评</p>' +
      '<p style="margin:0 0 12px;font-size:14.5px;line-height:1.8">它用四个生活化的维度来描述你花钱时的样子：</p>' +
      AXES.map(function (a) { return '<p style="margin:0 0 8px;font-size:14px;line-height:1.7"><b>' + a.name + "</b>：" + a.pos.emoji + " " + a.pos.name + "（" + a.pos.desc + "） ↔ " + a.neg.emoji + " " + a.neg.name + "（" + a.neg.desc + "）</p>"; }).join("") +
      '<p style="margin:14px 0 0;font-size:13px;color:var(--muted);line-height:1.7">共 ' + per + " 个维度、" + count + " 道题，四维组合为 16 种消费人格。本测试与 MBTI® 无关，也不属于任何心理学量表，结果仅供娱乐与自我觉察参考。</p>"
    );
  }

  app.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-action]") : null;
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    if (action === "start") { startQuiz(); }
    else if (action === "continue") { resumeQuiz(); }
    else if (action === "answer") { answer(btn.getAttribute("data-opt")); }
    else if (action === "back") { back(); }
    else if (action === "quit") { quit(); }
    else if (action === "home") { clearShareParam(); state.screen = "landing"; render(); }
    else if (action === "about") { about(); }
    else if (action === "restart") { startQuiz(); }
    else if (action === "share-card") { openShare(); }
    else if (action === "copy-text") {
      copyText(shareText(resultOf())).then(function () { toast("分享文案已复制 ✓"); }).catch(function () { manualCopy(shareText(resultOf())); });
    }
    else if (action === "copy-link") {
      copyText(shareLink(resultOf().code)).then(function () { toast("测试链接已复制 ✓"); }).catch(function () { manualCopy(shareLink(resultOf().code)); });
    }
  });

  // modal 内部按钮（事件委托在 document 上，因为 modal 挂载在 body 下）
  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-action]") : null;
    if (!btn) return;
    if (btn.closest("#app")) return; // 主区域已处理
    var action = btn.getAttribute("data-action");
    if (action === "modal-close") closeModal();
    else if (action === "select-copy") {
      var ta = document.getElementById("copy-fallback");
      if (ta) { ta.focus(); ta.select(); try { ta.setSelectionRange(0, ta.value.length); } catch (e) {} }
    }
    else if (action === "download-card") downloadCard();
    else if (action === "copy-text") {
      copyText(shareText(resultOf())).then(function () { toast("分享文案已复制 ✓"); }).catch(function () { manualCopy(shareText(resultOf())); });
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeModal(); return; }
    if (state.screen !== "quiz" || state.modal) return;
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    var k = e.key.toUpperCase();
    if (k === "1" || k === "A") answer("a");
    else if (k === "2" || k === "B") answer("b");
  });

  /* ---------------- boot ---------------- */
  load();
  var params = new URLSearchParams(location.search);
  var r = params.get("r");
  if (r && TYPES[r.toUpperCase()]) {
    state.previewCode = r.toUpperCase();
    state.screen = "preview";
  } else if (state.finished) {
    state.screen = "result";
  }
  render();
})();
