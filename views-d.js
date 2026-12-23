/* ============================================================
   MY LIFE OS — views-d.js  (Phase 2: habits + life goals)
   ============================================================ */
(function () {
  'use strict';
  var App = window.App, L = window.LOS;
  var T = App.T, esc = App.esc, ico = App.ico, num = App.num;
  var state = App.state;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  var CADENCE = { daily: 'يومية', weekly: 'أسبوعية', monthly: 'شهرية' };
  var CADENCE_EN = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };
  var GOAL_CATS = {
    career: 'المسيرة المهنية', business: 'المال والأعمال', learning: 'التعلم والتعليم',
    health: 'الصحة واللياقة', personal: 'التطوير الشخصي', family: 'الأسرة والمجتمع'
  };
  App.CADENCE = CADENCE; App.GOAL_CATS = GOAL_CATS;

  function cadLabel(c) { return App.lang() === 'en' ? (CADENCE_EN[c] || c) : T(CADENCE[c] || 'يومية'); }
  function catLabel(c) { return T(GOAL_CATS[c] || 'التطوير الشخصي'); }
  function habits() { return (state.db.habits || []).filter(function (h) { return !h.archived; }); }
  function goals() { return (state.db.goals || []).filter(function (g) { return g.status !== 'archived'; }); }

  function targetText(h) {
    var t = L.habitTarget(h);
    if (h.cadence === 'daily') return t > 1 ? num(t) + ' ' + T('في اليوم') : T('كل يوم');
    if (h.cadence === 'weekly') return num(t) + ' ' + T('في الأسبوع');
    return num(t) + ' ' + T('في الشهر');
  }

  /* ---------------- habits ---------------- */
  App.views.habits = function () {
    var db = state.db, today = L.todayKey(), ws = db.profile.weekStart;
    var list = habits();
    var met = L.habitsMetCount(list, today, ws);
    var bestStreak = 0, consSum = 0;
    list.forEach(function (h) {
      bestStreak = Math.max(bestStreak, L.habitStreak(h, today, ws));
      consSum += L.habitConsistency(h, today, ws);
    });
    var avgCons = list.length ? Math.round(consSum / list.length) : 0;
    var last7 = [];
    for (var i = 6; i >= 0; i--) {
      var d = L.addDays(today, -i);
      var m = L.habitsMetCount(list, d, ws);
      last7.push({ label: String(L.parseKey(d).getDate()), value: m.total ? Math.round(100 * m.met / m.total) : 0, hot: i === 0 });
    }

    var todayCard = list.length ? '<div class="card"><div class="card-head"><div class="card-title">' + T('عادات النهاردة') + '</div>' +
      '<span class="card-sub">' + num(met.met) + '/' + num(met.total) + '</span></div>' +
      '<div class="list">' + list.map(function (h) {
        var done = !!((h.log || {})[today]);
        var pc = L.habitPeriodCount(h, today, ws), tg = L.habitTarget(h);
        return '<div class="task" style="align-items:center">' +
          '<button class="check' + (done ? ' is-on' : '') + '" data-act="hab-check" data-id="' + h.id + '">' + (done ? ico('check', 13) : '') + '</button>' +
          '<div style="min-width:0"><div class="task-title">' + esc(h.title) + '</div>' +
          '<div class="task-meta"><span class="chip">' + esc(cadLabel(h.cadence)) + '</span>' +
          '<span class="chip ' + (pc >= tg ? 'ok' : '') + '">' + App.ratio(num(pc), num(tg)) + ' ' + T('في الفترة') + '</span>' +
          (L.habitStreak(h, today, ws) ? '<span class="chip gold">' + ico('flame', 12) + App.bdi(num(L.habitStreak(h, today, ws))) + '</span>' : '') +
          '</div></div>' +
          '<div class="task-actions">' +
          '<button class="icon-btn" data-act="hab-edit" data-id="' + h.id + '">' + ico('edit', 15) + '</button>' +
          '<button class="icon-btn danger" data-act="hab-del" data-id="' + h.id + '">' + ico('trash', 15) + '</button>' +
          '</div></div>';
      }).join('') + '</div></div>' :
      App.emptyState('flame', T('مفيش عادات لسه'), T('أول عادة صغيرة بتتحول لسلسلة بعد أسبوعين.'), '<button class="btn primary sm" data-act="hab-add">' + ico('plus', 15) + T('عادة جديدة') + '</button>');

    var allCards = list.length ? list.map(function (h) {
      var strip = L.habitHistory(h, today, 28).map(function (x) {
        return '<i class="' + (x.on ? 'on' : '') + '" title="' + esc(x.day) + '"></i>';
      }).join('');
      var streak = L.habitStreak(h, today, ws), best = L.habitBestStreak(h, today, ws);
      return '<div class="goal">' +
        '<div class="goal-head"><div style="min-width:0">' +
        '<div class="goal-title">' + esc(h.title) + '</div>' +
        '<div class="task-meta">' + App.chip(cadLabel(h.cadence), 'gold') + App.chip(targetText(h)) +
        '<span class="chip ' + (streak ? 'warn' : '') + '">' + App.bdi(num(streak)) + ' ' + T('سلسلة') + '</span>' +
        '<span class="chip">' + App.bdi(L.habitConsistency(h, today, ws) + '%') + ' ' + T('انتظام') + '</span>' +
        '<span class="chip">' + T('أطول سلسلة') + ' ' + App.bdi(num(best)) + '</span></div></div>' +
        '<div class="row" style="gap:2px">' +
        '<button class="icon-btn" data-act="hab-check" data-id="' + h.id + '" title="' + esc(T('تسجيل اليوم')) + '">' + ico('check', 15) + '</button>' +
        '<button class="icon-btn" data-act="hab-edit" data-id="' + h.id + '">' + ico('edit', 15) + '</button>' +
        '<button class="icon-btn danger" data-act="hab-del" data-id="' + h.id + '">' + ico('trash', 15) + '</button>' +
        '</div></div>' +
        '<div class="strip" style="margin-top:10px">' + strip + '</div>' +
        '<div class="tiny dim" style="margin-top:5px">' + T('آخر ٤ أسابيع') + '</div>' +
        '</div>';
    }).join('') : '';

    return '' +
      '<div class="page-head"><div><h1>' + T('العادات') + '</h1>' +
      '<div class="page-sub">' + num(list.length) + ' ' + T('عادة') + ' · ' + T('بتتحسب بوزن ٣٠٪ من سكور الالتزام') + '</div></div>' +
      '<div class="head-actions"><button class="btn primary" data-act="hab-add">' + ico('plus', 15) + T('عادة جديدة') + '</button></div></div>' +

      '<div class="grid g-4" style="margin-bottom:14px">' +
      '<div class="card kpi"><div class="kpi-label">' + T('عادات النهاردة') + '</div><div class="kpi-value num is-gold">' + num(met.met) + '<small>/' + num(met.total) + '</small></div></div>' +
      '<div class="card kpi"><div class="kpi-label">' + T('أطول سلسلة') + '</div><div class="kpi-value num">' + num(bestStreak) + '</div><div class="kpi-foot">' + T('فترة متتالية') + '</div></div>' +
      '<div class="card kpi"><div class="kpi-label">' + T('متوسط الانتظام') + '</div><div class="kpi-value num">' + avgCons + '%</div><div class="kpi-foot">' + T('آخر ٣٠ فترة') + '</div></div>' +
      '<div class="card kpi"><div class="kpi-label">' + T('آخر ٧ أيام') + '</div><div style="margin-top:6px">' + App.bars(last7, { w: 150, h: 40 }) + '</div></div>' +
      '</div>' +

      '<div class="grid g-dash">' +
      '<div class="stack">' + todayCard +
      '<div class="card"><div class="card-head"><div class="card-title">' + T('كل العادات') + '</div>' +
      '<span class="card-sub">' + num(list.length) + '</span></div>' +
      (allCards || '<div class="dim small">' + T('لسه مفيش عادات.') + '</div>') + '</div>' +
      '</div>' +
      '<div class="stack"><div class="card"><div class="card-head"><div class="card-title">' + T('إزاي بتتحسب') + '</div></div>' +
      '<div class="small muted" style="line-height:1.9">' +
      T('كل عادة ليها فترة (يوم/أسبوع/شهر) وهدف عدد مرات. تسجيل اليوم بيزوّد عدّاد الفترة. العادة بتتحقق لما توصل للهدف، والسلسلة بتزيد مع كل فترة متحققة.') +
      '</div><div class="divider"></div>' +
      '<div class="small muted" style="line-height:1.9">' +
      T('في سكور الالتزام: نسبة تحقق كل عادة في فترتها بتتوسط على كل العادات = وزن العادات (٣٠٪). يعني عادة أسبوعية هدفها ٣ ومحققت ٢ بتدي ٦٧٪ منها.') +
      '</div></div></div>' +
      '</div>';
  };

  /* ---------------- life goals ---------------- */
  App.views.goals = function () {
    var db = state.db, today = L.todayKey();
    var all = goals();
    var filter = state.ui.goalFilter || 'all';
    var list = filter === 'all' ? all : all.filter(function (g) { return g.category === filter; });
    var avg = all.length ? Math.round(all.reduce(function (s, g) { return s + L.goalProgress(g, db.tasks); }, 0) / all.length) : 0;
    var doneCount = all.filter(function (g) { return L.goalProgress(g, db.tasks) >= 100; }).length;

    var seg = '<div class="seg" style="flex-wrap:wrap">' +
      '<button data-act="lg-filter" data-val="all" class="' + (filter === 'all' ? 'is-on' : '') + '">' + T('الكل') + '</button>' +
      Object.keys(GOAL_CATS).map(function (c) {
        return '<button data-act="lg-filter" data-val="' + c + '" class="' + (filter === c ? 'is-on' : '') + '">' + esc(catLabel(c)) + '</button>';
      }).join('') + '</div>';

    var cards = list.length ? list.map(function (g) {
      var pct = L.goalProgress(g, db.tasks);
      var linked = L.goalLinkedTasks(g, db.tasks);
      var linkedDone = linked.filter(function (t) { return t.status === 'done'; }).length;
      var left = L.daysLeft(g.targetDate, today);
      var ms = g.milestones || [];
      return '<div class="goal">' +
        '<div class="goal-head"><div style="min-width:0">' +
        '<div class="goal-title">' + esc(g.title) + '</div>' +
        '<div class="task-meta" style="margin-top:4px">' + App.chip(catLabel(g.category), 'gold') +
        (g.startDate ? App.chip(T('من') + ' ' + App.fmtShort(g.startDate)) : '') +
        (g.targetDate ? App.chip(T('إلى') + ' ' + App.fmtShort(g.targetDate)) : '') +
        (left == null ? '' : App.chip(left >= 0 ? num(left) + ' ' + T('يوم باقي') : T('فات الموعد'), left >= 0 ? '' : 'bad')) +
        (linked.length ? App.chip(App.ratio(num(linkedDone), num(linked.length)) + ' ' + T('مهام مرتبطة')) : '') +
        '</div></div>' +
        '<div class="row" style="gap:2px">' +
        '<button class="icon-btn" data-act="lg-ms-add" data-id="' + g.id + '" title="' + esc(T('إضافة مرحلة')) + '">' + ico('plus', 15) + '</button>' +
        '<button class="icon-btn" data-act="lg-edit" data-id="' + g.id + '">' + ico('edit', 15) + '</button>' +
        '<button class="icon-btn danger" data-act="lg-del" data-id="' + g.id + '">' + ico('trash', 15) + '</button>' +
        '</div></div>' +
        (g.description ? '<div class="small muted" style="margin-top:6px">' + esc(g.description) + '</div>' : '') +
        (g.measure ? '<div class="tiny dim" style="margin-top:4px">' + T('مقياس النجاح') + ': ' + esc(g.measure) + '</div>' : '') +
        '<div class="spread" style="margin-top:10px"><div class="bar" style="flex:1;margin-inline-end:10px"><i style="width:' + pct + '%"></i></div>' +
        '<span class="tiny num gold">' + pct + '%</span></div>' +
        (ms.length ? '<div style="margin-top:8px">' + ms.map(function (x) {
          return '<div class="milestone' + (x.done ? ' is-done' : '') + '">' +
            '<button class="check' + (x.done ? ' is-on' : '') + '" data-act="lg-ms-toggle" data-id="' + g.id + '" data-ms="' + x.id + '">' + (x.done ? ico('check', 10) : '') + '</button>' +
            '<span>' + esc(x.title) + '</span>' +
            (x.due ? '<span class="slot">' + esc(App.fmtShort(x.due)) + '</span>' : '') +
            '<button class="icon-btn danger" data-act="lg-ms-del" data-id="' + g.id + '" data-ms="' + x.id + '">' + ico('x', 13) + '</button>' +
            '</div>';
        }).join('') + '</div>' : '') +
        '</div>';
    }).join('') : App.emptyState('target', T('مفيش أهداف لسه'), T('حدد هدف واحد بموعد ومقياس نجاح، وقسّمه لمراحل.'), '<button class="btn primary sm" data-act="lg-add">' + ico('plus', 15) + T('هدف جديد') + '</button>');

    return '' +
      '<div class="page-head"><div><h1>' + T('أهداف الحياة') + '</h1>' +
      '<div class="page-sub">' + num(all.length) + ' ' + T('هدف') + ' · ' + T('متوسط التقدم') + ' ' + avg + '%</div></div>' +
      '<div class="head-actions"><button class="btn primary" data-act="lg-add">' + ico('plus', 15) + T('هدف جديد') + '</button></div></div>' +
      '<div class="card tight" style="margin-bottom:12px"><div class="row" style="gap:22px;flex-wrap:wrap">' +
      '<div><div class="kpi-label">' + T('أهداف شغالة') + '</div><div class="kpi-value num">' + num(all.length) + '</div></div>' +
      '<div><div class="kpi-label">' + T('متوسط التقدم') + '</div><div class="kpi-value num is-gold">' + avg + '%</div></div>' +
      '<div><div class="kpi-label">' + T('أهداف اكتملت') + '</div><div class="kpi-value num">' + num(doneCount) + '</div></div>' +
      '</div></div>' +
      '<div class="card tight" style="margin-bottom:12px">' + seg + '</div>' +
      (cards ? '<div>' + cards + '</div>' : '');
  };

  /* ---------------- habit modal ---------------- */
  function openHabit(h) {
    var isNew = !h;
    var hab = h || { id: null, title: '', cadence: 'daily', target: 1 };
    var html = '<form id="hab-form">' +
      '<div class="modal-head"><h3>' + (isNew ? T('عادة جديدة') : T('تعديل العادة')) + '</h3>' +
      '<button type="button" class="icon-btn" data-act="close-modal">' + ico('x', 16) + '</button></div>' +
      '<div class="form-grid">' +
      '<div class="field full"><label>' + T('اسم العادة') + '</label>' +
      '<input class="input" name="title" required maxlength="80" value="' + esc(hab.title) + '" placeholder="' + esc(T('مثال: قراءة ٢٠ صفحة')) + '"></div>' +
      '<div class="field full"><label>' + T('التكرار') + '</label>' +
      '<div class="seg" data-cad>' +
      ['daily', 'weekly', 'monthly'].map(function (c) {
        return '<button type="button" data-act="hab-cad" data-val="' + c + '" class="' + (hab.cadence === c ? 'is-on' : '') + '">' + esc(cadLabel(c)) + '</button>';
      }).join('') + '</div>' +
      '<input type="hidden" name="cadence" value="' + esc(hab.cadence) + '"></div>' +
      '<div class="field"><label>' + T('عدد المرات في الفترة') + '</label>' +
      '<input class="input" type="text" inputmode="numeric" data-num="int" min="1" max="31" name="target" value="' + esc(L.habitTarget(hab)) + '"></div>' +
      '<div class="field"><label>' + T('الهدف') + '</label>' +
      '<div class="small dim" style="padding-top:8px">' + esc(targetText(hab)) + '</div></div>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn primary" type="submit">' + T('حفظ') + '</button>' +
      '<button class="btn ghost" type="button" data-act="close-modal">' + T('إلغاء') + '</button>' +
      (isNew ? '' : '<button class="btn danger" type="button" data-act="hab-del" data-id="' + hab.id + '">' + T('حذف') + '</button>') +
      '</div></form>';
    App.openModal(html);
    $('#hab-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var data = {
        title: String(fd.get('title') || '').trim(),
        cadence: fd.get('cadence') || 'daily',
        target: Math.max(1, App.toNum(fd.get('target')) || 1)
      };
      if (!data.title) return;
      state.db.habits = state.db.habits || [];
      if (isNew) {
        state.db.habits.push(Object.assign({ id: L.uid('h'), createdAt: App.isoNow(), log: {} }, data));
      } else {
        var cur = state.db.habits.filter(function (x) { return x.id === hab.id; })[0];
        if (cur) Object.assign(cur, data);
      }
      App.save();
      App.closeModal();
      App.render();
      App.toast(T('تم الحفظ'));
    });
  }

  /* ---------------- goal modal ---------------- */
  function openGoal(g) {
    var isNew = !g;
    var goal = g || { id: null, title: '', description: '', category: 'career', startDate: L.todayKey(), targetDate: '', measure: '', manualProgress: 0, milestones: [] };
    var opts = Object.keys(GOAL_CATS).map(function (c) {
      return '<option value="' + c + '"' + (goal.category === c ? ' selected' : '') + '>' + esc(catLabel(c)) + '</option>';
    }).join('');
    var ms = (goal.milestones || []).map(function (x) {
      return '<div class="sub-row row" style="gap:6px;margin-bottom:6px" data-ms="' + x.id + '">' +
        '<input type="checkbox" class="ms-done"' + (x.done ? ' checked' : '') + '>' +
        '<input class="input ms-title" style="flex:1" value="' + esc(x.title) + '">' +
        '<input class="input ms-due" type="date" style="width:135px" value="' + esc(x.due || '') + '">' +
        '<button type="button" class="icon-btn danger" data-act="lg-ms-row-del">' + ico('x', 14) + '</button></div>';
    }).join('');

    var html = '<form id="goal-form">' +
      '<div class="modal-head"><h3>' + (isNew ? T('هدف جديد') : T('تعديل الهدف')) + '</h3>' +
      '<button type="button" class="icon-btn" data-act="close-modal">' + ico('x', 16) + '</button></div>' +
      '<div class="form-grid">' +
      '<div class="field full"><label>' + T('عنوان الهدف') + '</label>' +
      '<input class="input" name="title" required maxlength="120" value="' + esc(goal.title) + '"></div>' +
      '<div class="field full"><label>' + T('الوصف') + '</label>' +
      '<textarea class="input" name="description" rows="2">' + esc(goal.description || '') + '</textarea></div>' +
      '<div class="field"><label>' + T('التصنيف') + '</label><select class="input" name="category">' + opts + '</select></div>' +
      '<div class="field"><label>' + T('مقياس النجاح') + '</label>' +
      '<input class="input" name="measure" maxlength="120" value="' + esc(goal.measure || '') + '" placeholder="' + esc(T('مثال: ١٠ عملاء جدد')) + '"></div>' +
      '<div class="field"><label>' + T('تاريخ البداية') + '</label>' +
      '<input class="input" type="date" name="startDate" value="' + esc(goal.startDate || '') + '"></div>' +
      '<div class="field"><label>' + T('التاريخ المستهدف') + '</label>' +
      '<input class="input" type="date" name="targetDate" value="' + esc(goal.targetDate || '') + '"></div>' +
      '<div class="field full"><label>' + T('نسبة التقدم اليدوية (لو مفيش مراحل أو مهام مرتبطة)') + '</label>' +
      '<input class="input" type="text" inputmode="numeric" data-num="int" min="0" max="100" name="manualProgress" value="' + esc(Number(goal.manualProgress) || 0) + '"></div>' +
      '<div class="field full"><label>' + T('المراحل') + '</label><div id="ms-list">' + ms + '</div>' +
      '<button type="button" class="btn sm ghost" data-act="lg-ms-row-add" style="align-self:flex-start">' + ico('plus', 14) + T('إضافة مرحلة') + '</button></div>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn primary" type="submit">' + T('حفظ') + '</button>' +
      '<button class="btn ghost" type="button" data-act="close-modal">' + T('إلغاء') + '</button>' +
      (isNew ? '' : '<button class="btn danger" type="button" data-act="lg-del" data-id="' + goal.id + '">' + T('حذف') + '</button>') +
      '</div></form>';
    App.openModal(html);
    $('#goal-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var milestones = $$('.sub-row', e.target).map(function (row) {
        var t = ($('.ms-title', row) || {}).value || '';
        var d = ($('.ms-due', row) || {}).value || '';
        var done = !!($('.ms-done', row) || {}).checked;
        return { id: row.dataset.ms || L.uid('m'), title: t.trim(), due: d, done: done };
      }).filter(function (x) { return x.title; });
      var data = {
        title: String(fd.get('title') || '').trim(),
        description: String(fd.get('description') || ''),
        category: fd.get('category') || 'career',
        measure: String(fd.get('measure') || ''),
        startDate: fd.get('startDate') || '',
        targetDate: fd.get('targetDate') || '',
        manualProgress: Math.max(0, Math.min(100, App.toNum(fd.get('manualProgress')))),
        milestones: milestones,
        updatedAt: App.isoNow()
      };
      if (!data.title) return;
      state.db.goals = state.db.goals || [];
      if (isNew) state.db.goals.push(Object.assign({ id: L.uid('lg'), createdAt: App.isoNow(), status: 'active' }, data));
      else {
        var cur = state.db.goals.filter(function (x) { return x.id === goal.id; })[0];
        if (cur) Object.assign(cur, data);
      }
      App.save();
      App.closeModal();
      App.render();
      App.toast(T('تم الحفظ'));
    });
  }

  /* ---------------- actions ---------------- */
  var A = App.actions;
  A['hab-add'] = function () { openHabit(null); };
  A['hab-edit'] = function (el) {
    var h = (state.db.habits || []).filter(function (x) { return x.id === el.dataset.id; })[0];
    if (h) openHabit(h);
  };
  A['hab-del'] = function (el) {
    var id = el.dataset.id;
    App.confirmModal(T('حذف العادة'), T('العادة وسجلها هيتشالوا نهائيًا.') + ' ' + T('متأكد؟'), function () {
      state.db.habits = (state.db.habits || []).filter(function (x) { return x.id !== id; });
      App.save(); App.closeModal(); App.render(); App.toast(T('تم الحذف'));
    });
  };
  A['hab-check'] = function (el) {
    var h = (state.db.habits || []).filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!h) return;
    var today = L.todayKey();
    h.log = h.log || {};
    if (h.log[today]) delete h.log[today];
    else h.log[today] = 1;
    App.save();
    App.render();
  };
  A['hab-cad'] = function (el) {
    var form = el.closest('form');
    if (!form) return;
    $$('[data-act="hab-cad"]', form).forEach(function (b) { b.classList.remove('is-on'); });
    el.classList.add('is-on');
    var hidden = form.querySelector('[name=cadence]');
    if (hidden) hidden.value = el.dataset.val;
  };

  A['lg-add'] = function () { openGoal(null); };
  A['lg-edit'] = function (el) {
    var g = (state.db.goals || []).filter(function (x) { return x.id === el.dataset.id; })[0];
    if (g) openGoal(g);
  };
  A['lg-del'] = function (el) {
    var id = el.dataset.id;
    App.confirmModal(T('حذف الهدف'), T('الهدف ومراحله هيتشالوا. المهام المرتبطة بيه مش هتتشال.') + ' ' + T('متأكد؟'), function () {
      state.db.goals = (state.db.goals || []).filter(function (x) { return x.id !== id; });
      (state.db.tasks || []).forEach(function (t) { if (t.lifeGoalId === id) t.lifeGoalId = ''; });
      App.save(); App.closeModal(); App.render(); App.toast(T('تم الحذف'));
    });
  };
  A['lg-filter'] = function (el) { state.ui.goalFilter = el.dataset.val; App.render(); };
  A['lg-ms-toggle'] = function (el) {
    var g = (state.db.goals || []).filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!g) return;
    var ms = (g.milestones || []).filter(function (x) { return x.id === el.dataset.ms; })[0];
    if (!ms) return;
    ms.done = !ms.done;
    ms.doneAt = ms.done ? App.isoNow() : null;
    App.save(); App.render();
  };
  A['lg-ms-del'] = function (el) {
    var g = (state.db.goals || []).filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!g) return;
    g.milestones = (g.milestones || []).filter(function (x) { return x.id !== el.dataset.ms; });
    App.save(); App.render();
  };
  A['lg-ms-add'] = function (el) {
    var gid = el.dataset.id;
    App.formModal(T('إضافة مرحلة'),
      '<div class="field" style="margin-bottom:10px"><label>' + T('المرحلة') + '</label>' +
      '<input class="input" name="title" required maxlength="120" placeholder="' + esc(T('مرحلة')) + '"></div>' +
      '<div class="field"><label>' + T('تاريخ مستهدف') + '</label><input class="input" type="date" name="due"></div>',
      function (fd) {
        var g = (state.db.goals || []).filter(function (x) { return x.id === gid; })[0];
        if (!g) return;
        g.milestones = g.milestones || [];
        g.milestones.push({ id: L.uid('m'), title: String(fd.get('title') || '').trim(), due: fd.get('due') || '', done: false });
        App.save(); App.closeModal(); App.render();
      });
  };
  A['lg-ms-row-add'] = function () {
    var list = $('#ms-list');
    if (!list) return;
    var row = document.createElement('div');
    row.className = 'sub-row row';
    row.style.cssText = 'gap:6px;margin-bottom:6px';
    row.innerHTML = '<input type="checkbox" class="ms-done">' +
      '<input class="input ms-title" style="flex:1" placeholder="' + esc(T('مرحلة')) + '">' +
      '<input class="input ms-due" type="date" style="width:135px">' +
      '<button type="button" class="icon-btn danger" data-act="lg-ms-row-del">' + ico('x', 14) + '</button>';
    list.appendChild(row);
    var inp = row.querySelector('input.ms-title');
    if (inp) inp.focus();
  };
  A['lg-ms-row-del'] = function (el) {
    var row = el.closest('.sub-row');
    if (row) row.remove();
  };

  // boot after every view file has registered (views-e.js loads after this one)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { App.boot(); });
  } else {
    App.boot();
  }
})();
