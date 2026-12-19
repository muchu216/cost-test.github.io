/* 消费人格测试 · 激活码门禁（纯前端本地方案）
 * 说明：码采用「主体 + 校验位」结构，前端只内置算法与密钥，不存放明文码列表。
 * 本方案为本地弱校验：可挡住直接转发链接与普通用户，挡不住查看源码/清缓存的人。
 */
(function () {
  "use strict";

  var CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 去掉易混淆的 I O 0 1
  var SECRET = "cp2026-xhs-dwindy";               // 校验密钥（-generation 脚本需保持一致）
  var K_DEVICE = "cp_device_id_v1";
  var K_LICENSE = "cp_license_v1";

  function checksum(body) {
    var s = body + SECRET, h = 0;
    for (var i = 0; i < s.length; i++) {
      h = (h * 31 + s.charCodeAt(i)) >>> 0;
    }
    return CHARS.charAt(h % CHARS.length);
  }

  function normalize(code) {
    return String(code == null ? "" : code).toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function validate(code) {
    var raw = normalize(code);
    if (!/^CP[A-HJ-NP-Z2-9]{6}$/.test(raw)) return false;
    var body = raw.slice(2, 7);
    var check = raw.slice(7, 8);
    return checksum(body) === check;
  }

  function deviceId() {
    var id = null;
    try { id = localStorage.getItem(K_DEVICE); } catch (e) {}
    if (!id) {
      id = "d-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem(K_DEVICE, id); } catch (e) {}
    }
    return id;
  }

  function unlocked() {
    try {
      var lic = JSON.parse(localStorage.getItem(K_LICENSE) || "null");
      if (!lic || !lic.code || !lic.device) return false;
      if (!validate(lic.code)) return false;
      if (lic.device !== deviceId()) return false;
      return true;
    } catch (e) { return false; }
  }

  function grant(code) {
    if (!validate(code)) return false;
    try {
      localStorage.setItem(K_LICENSE, JSON.stringify({
        code: normalize(code), device: deviceId(), ts: Date.now()
      }));
      return true;
    } catch (e) { return false; }
  }

  window.CPGate = {
    validate: validate,
    normalize: normalize,
    unlocked: unlocked,
    grant: grant,
    deviceId: deviceId
  };

  /* ---------------- gate UI ---------------- */
  function renderGate() {
    var root = document.getElementById("gate-root");
    if (!root) return;
    root.innerHTML =
      '<div class="gate-mask">' +
        '<div class="gate-card">' +
          '<div class="gate-icon">🔒</div>' +
          '<h2 class="gate-title">请输入激活码</h2>' +
          '<p class="gate-sub">本测试为付费内容，每个激活码绑定一台设备，激活后永久有效</p>' +
          '<div class="gate-form">' +
            '<input id="gate-input" class="gate-input" type="text" placeholder="CP-XXXXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12">' +
            '<button id="gate-btn" class="btn btn-primary gate-btn" type="button">验证并进入</button>' +
          '</div>' +
          '<p id="gate-err" class="gate-err" role="alert"></p>' +
          '<p class="gate-foot">还没有激活码？前往我的小红书主页 ' +
            '<a href="https://www.xiaohongshu.com/user/profile/5e5b63cc000000000100628d" target="_blank" rel="noopener noreferrer">@Dwindy</a> 了解获取方式</p>' +
        '</div>' +
      '</div>';
    var input = document.getElementById("gate-input");
    var btn = document.getElementById("gate-btn");
    var err = document.getElementById("gate-err");

    function submit() {
      err.textContent = "";
      if (grant(input.value)) {
        try { location.reload(); } catch (e) { root.innerHTML = ""; }
      } else {
        err.textContent = "激活码无效，请核对后重试（格式：CP-XXXXXX）";
        input.focus();
        input.select();
      }
    }
    btn.addEventListener("click", submit);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); submit(); }
    });
    input.addEventListener("input", function () { err.textContent = ""; });
    setTimeout(function () { input.focus(); }, 120);
  }

  function boot() {
    if (unlocked()) {
      var root = document.getElementById("gate-root");
      if (root) root.innerHTML = "";
      return;
    }
    renderGate();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
  }
})();
