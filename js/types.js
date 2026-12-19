/* 计分与结果生成（纯函数） */
(function (global) {
  var AXIS_ORDER = ["q", "d", "n", "p"];

  function scoreAnswers(answers) {
    var sums = { q: 0, d: 0, n: 0, p: 0 };
    var counts = { q: 0, d: 0, n: 0, p: 0 };
    for (var i = 0; i < QUESTIONS.length; i++) {
      var q = QUESTIONS[i];
      var v = answers[i];
      if (v === undefined || v === null) continue;
      sums[q.axis] += v;
      counts[q.axis] += 1;
    }
    var code = "";
    var axes = {};
    for (var a = 0; a < AXIS_ORDER.length; a++) {
      var key = AXIS_ORDER[a];
      var def = AXIS_DEF[key];
      var sum = sums[key];
      var total = counts[key] || 1;
      var pct = Math.round((Math.abs(sum) / total) * 100);
      var pos = sum > 0;
      var letter = pos ? def.pos.letter : def.neg.letter;
      code += letter;
      axes[key] = {
        key: key, name: def.name, sum: sum, total: total,
        pct: pct, letter: letter,
        side: pos ? "pos" : "neg",
        label: pos ? def.pos.name : def.neg.name,
        emoji: pos ? def.pos.emoji : def.neg.emoji,
        other: pos ? def.neg : def.pos
      };
    }
    var type = TYPES[code] || TYPES.FRCD;
    return { code: code, type: type, axes: axes, answers: answers.slice() };
  }

  var AXIS_DEF = {};
  for (var i = 0; i < AXES.length; i++) AXIS_DEF[AXES[i].key] = AXES[i];

  function personalizedTips(result) {
    var tips = [];
    var a = result.axes;
    if (a.q.side === "pos") {
      tips.push("你的「价值轴」偏向" + a.q.label + "：你愿意为品质和体验付出溢价。下次下单前多问一句——我是为体验买单，还是为「贵就是好」的感觉买单？");
    } else {
      tips.push("你的「价值轴」偏向" + a.q.label + "：你很擅长把钱花在刀刃上。不过偶尔为一次真正想要的体验多花一点，并不算浪费。");
    }
    if (a.d.side === "pos") {
      tips.push("你的「决策轴」偏向" + a.d.label + "：冲动是你体验快乐的加速器，也是最后悔的来源。给超过设定金额的订单留一个「隔夜冷静」的机会。");
    } else {
      tips.push("你的「决策轴」偏向" + a.d.label + "：你很少买错，但有时「再想想」也让你错过了真正心动的东西。给选择设一个截止时间。");
    }
    if (a.n.side === "pos") {
      tips.push("你的「尝鲜轴」偏向" + a.n.label + "：新品让你保持好奇。可以设一个专门的「尝鲜预算」，让探索欲有边界、不心疼。");
    } else {
      tips.push("你的「尝鲜轴」偏向" + a.n.label + "：经典让你安心。偶尔试一次新品牌或新品类，也许会发现更合拍的选择。");
    }
    if (a.p.side === "pos") {
      tips.push("你的「表达轴」偏向" + a.p.label + "：分享让你快乐，也放大了你的消费欲。晒单之前先分清：这件东西我真喜欢，还是我只是想发出去？");
    } else {
      tips.push("你的「表达轴」偏向" + a.p.label + "：你消费很独立，不需要别人的眼光来确认。偶尔把好经验说出来，也能帮朋友少踩坑。");
    }
    return tips;
  }

  global.CPScore = { scoreAnswers: scoreAnswers, personalizedTips: personalizedTips };
})(window);
