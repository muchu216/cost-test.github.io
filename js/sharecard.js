/* 生成可保存/分享的结果卡片（canvas，无外部依赖） */
(function (global) {
  var W = 720, H = 960;

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var line = "", lines = 0;
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      if (ctx.measureText(test).width > maxWidth && line.length) {
        ctx.fillText(line, x, y);
        line = text[i];
        y += lineHeight;
        lines++;
        if (maxLines && lines >= maxLines - 1 && i < text.length - 1) {
          // 截断剩余
          var rest = text.slice(i);
          while (ctx.measureText(rest + "…").width > maxWidth && rest.length > 1) rest = rest.slice(0, -1);
          ctx.fillText(rest + "…", x, y);
          return y;
        }
      } else {
        line = test;
      }
    }
    if (line) { ctx.fillText(line, x, y); y += lineHeight; }
    return y;
  }

  function draw(result) {
    var t = result.type;
    var c = document.createElement("canvas");
    var dpr = 2;
    c.width = W * dpr; c.height = H * dpr;
    var ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);

    // 背景
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#1d1b18");
    bg.addColorStop(1, "#2c221b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 光晕
    var glow = ctx.createRadialGradient(W * 0.86, 30, 10, W * 0.86, 30, 520);
    glow.addColorStop(0, hexA(t.accent, 0.6));
    glow.addColorStop(1, hexA(t.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 细颗粒纹理
    ctx.globalAlpha = 0.06;
    for (var i = 0; i < 1100; i++) {
      ctx.fillStyle = i % 2 ? "#fff" : "#000";
      ctx.fillRect(Math.random() * W, Math.random() * H, 1.4, 1.4);
    }
    ctx.globalAlpha = 1;

    // 顶部品牌
    roundRect(ctx, 52, 46, 34, 34, 10);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.fillStyle = "#1d1b18";
    ctx.font = "800 17px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.textBaseline = "middle"; ctx.textAlign = "center";
    ctx.fillText("消", 69, 64);
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,.86)";
    ctx.font = "700 16px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText("消费人格测试", 98, 64);

    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.font = "500 13px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText("你的花钱人格报告", W - 52, 64);
    ctx.textAlign = "left";

    // 小标签
    ctx.fillStyle = "rgba(255,255,255,.14)";
    roundRect(ctx, 52, 126, 138, 30, 15); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.font = "600 13px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText("消费人格 · 16 型", 68, 142);

    // emoji
    ctx.font = "76px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(t.emoji, 44, 282);

    // 类型名
    ctx.fillStyle = "#fff";
    ctx.font = "900 82px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(t.name, 48, 396);

    // 字母组合
    ctx.fillStyle = t.accent;
    ctx.font = "800 24px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(t.code.split("").join("  "), 54, 446);

    // 口号
    ctx.fillStyle = "rgba(255,255,255,.94)";
    ctx.font = "700 29px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    wrapText(ctx, t.slogan, 52, 516, 616, 42, 2);

    // ----- 白色信息卡 -----
    var cardY = 630;
    roundRect(ctx, 40, cardY, W - 80, 214, 28);
    ctx.fillStyle = "rgba(255,253,248,.97)"; ctx.fill();

    // 四轴条
    var axisKeys = ["q", "d", "n", "p"];
    for (var a = 0; a < axisKeys.length; a++) {
      var ax = result.axes[axisKeys[a]];
      var y = cardY + 33 + a * 43;
      ctx.textAlign = "left";
      ctx.fillStyle = "#7a7268";
      ctx.font = "600 15px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillText(ax.name, 68, y + 8);
      ctx.fillStyle = "#1d1b18";
      ctx.font = "800 17px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillText(ax.label, 132, y + 8);

      // 进度条
      var barX = 298, barW = 290, barH = 10;
      roundRect(ctx, barX, y - 1, barW, barH, 5);
      ctx.fillStyle = "#eee6d9"; ctx.fill();
      var pct = Math.max(4, ax.pct);
      var fillW = (barW / 2) * (pct / 100);
      var fillX = ax.side === "pos" ? barX + barW / 2 : barX + barW / 2 - fillW;
      ctx.save();
      roundRect(ctx, barX, y - 1, barW, barH, 5);
      ctx.clip();
      roundRect(ctx, fillX, y - 1, fillW, barH, 5);
      ctx.fillStyle = t.accent; ctx.fill();
      ctx.restore();
      // 中点
      ctx.fillStyle = "#fff";
      ctx.fillRect(barX + barW / 2 - 1, y - 3, 2, 14);

      ctx.textAlign = "right";
      ctx.fillStyle = "#1d1b18";
      ctx.font = "800 16px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillText(pct + "%", W - 66, y + 8);
    }

    // 底部
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.font = "500 15px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText("32 道题，3 分钟，看懂你花钱的样子", 52, 918);
    ctx.textAlign = "right";
    ctx.fillStyle = t.accent;
    ctx.font = "800 15px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText("你也来测一测", W - 52, 918);

    return c;
  }

  function hexA(hex, alpha) {
    var h = String(hex || "#ff2e4d").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + alpha + ")";
  }

  global.CPShare = { draw: draw, W: W, H: H };
})(window);
