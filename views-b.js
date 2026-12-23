/* ============================================================
   MY LIFE OS — views-b.js  (weekly planner + monthly planner)
   ============================================================ */
(function () {
  'use strict';
  var App = window.App, L = window.LOS;
  var T = App.T, esc = App.esc, ico = App.ico, num = App.num;
  var state = App.state;

  function dateParam(p, fallback) {
    return (p && /^\d{4}-\d{2}-\d{2}$/.test(p)) ? p : fallback;
  }

  /* ---------------- weekly planner ---------------- */
  App.views.week = function () {
    var db = state.db, today = L.todayKey(), ws = db.profile.weekStart;
    var start = L.weekStartKey(dateParam(state.route.p[0], today), ws);
    var days = L.weekDayKeys(start, ws);
    var w = App.weekObj(start);
    var pva = L.planVsActual(db.tasks, days);
    var review = w.obj.review || {};
    var reviewFilled = ['wentWell', 'didntGo', 'goalsAchieved', 'habitsNeed', 'priorities']
      .filter(function (k) { return review[k] && String(review[k]).trim(); }).length;

    var cols = days.map(function (d) {
      var list = L.sortTasks(db.tasks.filter(function (t) { return t.date === d; }));
      var ds = L.dayStats(db.tasks, d, App.nowMin());
      var chips = list.map(function (t) {
        var cls = 'wday-task' + (t.status === 'done' ? ' is-done' : '') + ' is-' + (t.priority || 'medium');
        return '<div class="' + cls + '" data-task-id="' + t.id + '" data-drag="1" data-act="edit-task" data-id="' + t.id + '">' +
          esc(t.title) + (t.start ? '<span class="tiny dim num"> · ' + esc(t.start) + '</span>' : '') + '</div>';
      }).join('');
      return '<div class="wday' + (d === today ? ' is-today' : '') + '" data-drop-day="' + d + '">' +
        '<div class="wday-head"><b>' + esc(App.dowShort(d)) + '</b><span class="wday-num num">' + L.parseKey(d).getDate() + '</span></div>' +
        '<div class="bar sm" style="margin-bottom:4px"><i style="width:' + ds.completion + '%"></i></div>' +
        chips +
        '<button class="wday-add" data-act="add-task" data-date="' + d + '">+</button>' +
        '</div>';
    }).join('');

    return '' +
      '<div class="page-head"><div><h1>' + T('الخطة الأسبوعية') + '</h1>' +
      '<div class="page-sub">' + esc(App.fmtShort(start)) + ' — ' + esc(App.fmtShort(L.addDays(start, 6))) + '</div></div>' +
      '<div class="head-actions">' +
      '<button class="icon-btn" data-act="week-move" data-val="-7">' + ico('right', 16) + '</button>' +
      '<button class="btn sm" data-act="week-today">' + T('هذا الأسبوع') + '</button>' +
      '<button class="icon-btn" data-act="week-move" data-val="7">' + ico('left', 16) + '</button>' +
      '</div></div>' +

      '<div class="card" style="margin-bottom:14px"><div class="card-head"><div class="card-title">' + T('هدف الأسبوع') + '</div>' +
      '<span class="tiny dim" id="wk-flag">✓</span></div>' +
      '<textarea class="input" rows="2" data-live="weeks.' + w.key + '.objective" data-live-flag="wk-flag" placeholder="' + esc(T('اكتب هدف الأسبوع')) + '">' + esc(w.obj.objective || '') + '</textarea></div>' +

      '<div class="card" style="margin-bottom:14px"><div class="card-head"><div class="card-title">' + T('الأيام') + '</div>' +
      '<span class="card-sub">' + T('اسحب المهمة على يوم تاني لنقلها') + '</span></div>' +
      '<div class="week-grid">' + cols + '</div></div>' +

      '<div class="grid g-2">' +
      '<div class="card"><div class="card-head"><div class="card-title">' + T('المخطط مقابل الفعلي') + '</div></div>' +
      '<div class="stat-line"><span class="k">' + T('مهام مخطط لها') + '</span><span class="v num">' + num(pva.plannedCount) + '</span></div>' +
      '<div class="stat-line"><span class="k">' + T('خلصت') + '</span><span class="v num">' + num(pva.doneCount) + '</span></div>' +
      '<div class="stat-line"><span class="k">' + T('ساعات مخطط لها') + '</span><span class="v">' + App.dur(pva.plannedMin) + '</span></div>' +
      '<div class="stat-line"><span class="k">' + T('ساعات فعلية') + '</span><span class="v">' + App.dur(pva.actualMin) + '</span></div>' +
      '<div style="margin-top:12px"><div class="spread small"><span class="dim">' + T('نسبة إنجاز الأسبوع') + '</span><span class="num gold">' + pva.completion + '%</span></div>' +
      '<div class="bar" style="margin-top:6px"><i style="width:' + pva.completion + '%"></i></div></div>' +
      '<div class="tiny dim" style="margin-top:10px">' + T('الساعات الفعلية بتتحسب من «الوقت الفعلي» اللي بتسجله في المهمة، ولو مش مسجّل بياخد المدة المتوقعة.') + '</div>' +
      '</div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('مراجعة أسبوعية') + '</div>' +
      '<span class="card-sub">' + reviewFilled + '/5</span></div>' +
      '<div class="dim small">' + T('خمس أسئلة بتقفل الأسبوع وتفتح اللي بعده.') + '</div>' +
      '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="review-week" data-week="' + w.key + '">' + T('فتح المراجعة') + '</button></div></div>' +
      '</div>';
  };

  /* ---------------- monthly planner ---------------- */
  App.views.month = function () {
    var db = state.db, today = L.todayKey(), ws = db.profile.weekStart;
    var mk = (state.route.p[0] && /^\d{4}-\d{2}$/.test(state.route.p[0])) ? state.route.p[0] : L.monthKey(today);
    var m = App.monthObj(mk);
    var days = L.monthDays(mk);
    var pva = L.planVsActual(db.tasks, days);
    var slots = L.slotsInMonth(mk, ws);

    // best day + adherence average + reviews
    var best = { d: null, n: 0 };
    var adh = [];
    days.forEach(function (d) {
      var ds = L.dayStats(db.tasks, d, App.nowMin());
      if (ds.done > best.n) best = { d: d, n: ds.done };
      if (ds.adherence != null) adh.push(ds.adherence);
    });
    var avgAdh = adh.length ? Math.round(adh.reduce(function (a, b) { return a + b; }, 0) / adh.length) : null;
    var reviewsCount = Object.keys(db.reviews).filter(function (k) { return k.indexOf(mk) === 0; }).length;

    var goalsHTML = m.goals.length ? m.goals.map(function (g) {
      var ms = g.milestones || [];
      var doneMs = ms.filter(function (x) { return x.done; }).length;
      var linked = db.tasks.filter(function (t) { return t.goalId === g.id; });
      var linkedDone = linked.filter(function (t) { return t.status === 'done'; }).length;
      var pct = ms.length ? Math.round(100 * doneMs / ms.length) : (linked.length ? Math.round(100 * linkedDone / linked.length) : 0);
      return '<div class="goal">' +
        '<div class="goal-head"><div style="min-width:0">' +
        '<div class="goal-title">' + esc(g.title) + '</div>' +
        '<div class="task-meta" style="margin-top:4px">' + App.chip(App.catLabel(g.category), 'gold') +
        (linked.length ? App.chip(num(linkedDone) + '/' + num(linked.length) + ' ' + T('مهام مرتبطة')) : '') +
        '</div></div>' +
        '<div class="row" style="gap:2px">' +
        '<button class="icon-btn" data-act="add-milestone" data-goal="' + g.id + '" title="' + esc(T('إضافة مرحلة')) + '">' + ico('plus', 15) + '</button>' +
        '<button class="icon-btn danger" data-act="del-goal" data-goal="' + g.id + '" title="' + esc(T('حذف')) + '">' + ico('trash', 15) + '</button>' +
        '</div></div>' +
        '<div class="spread" style="margin-top:8px"><div class="bar" style="flex:1;margin-inline-end:10px"><i style="width:' + pct + '%"></i></div>' +
        '<span class="tiny num gold">' + pct + '%</span></div>' +
        (ms.length ? '<div style="margin-top:8px">' + ms.map(function (x) {
          return '<div class="milestone' + (x.done ? ' is-done' : '') + '">' +
            '<button class="check' + (x.done ? ' is-on' : '') + '" data-act="toggle-milestone" data-goal="' + g.id + '" data-ms="' + x.id + '">' + (x.done ? ico('check', 10) : '') + '</button>' +
            '<span>' + esc(x.title) + '</span>' +
            '<span class="slot">' + T('الأسبوع') + ' ' + App.bdi(num(x.week || 1)) + '</span>' +
            '<button class="icon-btn danger" data-act="del-milestone" data-goal="' + g.id + '" data-ms="' + x.id + '">' + ico('x', 13) + '</button>' +
            '</div>';
        }).join('') + '</div>' : '<div class="tiny dim" style="margin-top:6px">' + T('ضيف مراحل أسبوعية عشان تتابع التقدم.') + '</div>') +
        '</div>';
    }).join('') : App.emptyState('target', T('لا توجد أهداف لهذا الشهر'), T('أضف هدفًا واربطه بمراحل أسبوعية'), '');

    var slotOptions = '';
    for (var s = 1; s <= slots; s++) slotOptions += '<option value="' + s + '">' + T('الأسبوع') + ' ' + num(s) + '</option>';

    var review = m.review || {};
    var fields = [
      ['wentWell', 'ما الذي سار جيدًا؟'], ['didntGo', 'ما الذي لم يسر جيدًا؟'],
      ['goalsAchieved', 'أي أهداف حققتها؟'], ['habitsNeed', 'أي عادات تحتاج تحسين؟'],
      ['priorities', 'أولويات الأسبوع القادم']
    ];

    return '' +
      '<div class="page-head"><div><h1>' + T('الخطة الشهرية') + '</h1>' +
      '<div class="page-sub">' + esc(App.fmtMonth(mk)) + '</div></div>' +
      '<div class="head-actions">' +
      '<button class="icon-btn" data-act="month-move" data-val="-1">' + ico('right', 16) + '</button>' +
      '<button class="btn sm" data-act="month-today">' + T('هذا الشهر') + '</button>' +
      '<button class="icon-btn" data-act="month-move" data-val="1">' + ico('left', 16) + '</button>' +
      '</div></div>' +

      '<div class="grid g-dash">' +
      '<div class="stack">' +
      '<div class="card"><div class="card-head"><div class="card-title">' + T('أهداف الشهر') + '</div>' +
      '<span class="card-sub">' + num(m.goals.length) + '</span></div>' +
      '<div class="row" style="gap:8px;margin-bottom:12px">' +
      '<input class="input" id="goal-title" placeholder="' + esc(T('هدف الشهر')) + '" style="flex:1;min-width:130px">' +
      '<select class="input" id="goal-cat" style="width:120px">' + App.CATS.map(function (c) {
        return '<option value="' + c + '">' + esc(App.catLabel(c)) + '</option>';
      }).join('') + '</select>' +
      '<button class="btn primary" data-act="add-goal" data-month="' + mk + '">' + ico('plus', 15) + T('إضافة') + '</button>' +
      '</div>' +
      goalsHTML + '</div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('تقويم الشهر') + '</div>' +
      '<span class="card-sub">' + T('كل ما زاد اللون، زاد الإنجاز') + '</span></div>' +
      App.calendarHTML(mk, function () { return true; }) + '</div>' +
      '</div>' +

      '<div class="stack">' +
      '<div class="card"><div class="card-head"><div class="card-title">' + T('ملخص الأداء') + '</div></div>' +
      '<div class="stat-line"><span class="k">' + T('مهام الشهر') + '</span><span class="v num">' + num(pva.plannedCount) + '</span></div>' +
      '<div class="stat-line"><span class="k">' + T('خلصت') + '</span><span class="v num">' + num(pva.doneCount) + '</span></div>' +
      '<div class="stat-line"><span class="k">' + T('نسبة الإنجاز') + '</span><span class="v num gold">' + pva.completion + '%</span></div>' +
      '<div class="stat-line"><span class="k">' + T('أفضل يوم') + '</span><span class="v">' + (best.d ? esc(App.fmtShort(best.d)) + ' · ' + num(best.n) : '—') + '</span></div>' +
      '<div class="stat-line"><span class="k">' + T('متوسط الالتزام بالجدول') + '</span><span class="v num">' + (avgAdh == null ? '—' : avgAdh + '%') + '</span></div>' +
      '<div class="stat-line"><span class="k">' + T('مراجعات مكتوبة') + '</span><span class="v num">' + num(reviewsCount) + '</span></div>' +
      '<div class="stat-line"><span class="k">' + T('أهداف الشهر المنجزة') + '</span><span class="v num">' + num(m.goals.filter(function (g) {
        var ms = g.milestones || [];
        return ms.length && ms.every(function (x) { return x.done; });
      }).length) + '</span></div>' +
      '</div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('مراجعة شهرية') + '</div></div>' +
      fields.map(function (f) {
        return '<div class="review-q"><label>' + T(f[1]) + '</label>' +
          '<textarea class="input" rows="2" data-live="months.' + mk + '.review.' + f[0] + '" placeholder="—">' + esc(review[f[0]] || '') + '</textarea></div>';
      }).join('') +
      '</div>' +
      '</div></div>';
  };

  App.dateParam = dateParam;
})();
