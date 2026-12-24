/* ============================================================
   MY LIFE OS — views-a.js
   Shared task UI, dashboard, task list, daily planner
   ============================================================ */
(function () {
  'use strict';
  var App = window.App, L = window.LOS;
  var T = App.T, esc = App.esc, ico = App.ico, num = App.num;
  var state = App.state;

  var CATS = ['work', 'study', 'health', 'family', 'personal', 'finance', 'training'];
  var CAT_LABEL = { work: 'عمل', study: 'دراسة', health: 'صحة', family: 'عائلة', personal: 'شخصي', finance: 'مالي', training: 'تدريب' };
  var PRIO_LABEL = { critical: 'حرجة', high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };
  var STATUS_LABEL = { todo: 'قيد التنفيذ', done: 'مكتمل', partial: 'جزئية', postponed: 'مؤجلة', missed: 'فائتة' };

  var MOTIV = [
    'الانتظام مش إنك تبدأ قوي، الانتظام إنك ترجع بعد ما تقع.',
    'الخطة اللي مش مكتوبة بتبقى أمنية. اكتبها وسيبها تتحاسب.',
    'اليوم اللي فيه مهمة واحدة خلصت أحسن من يوم كامل تفكير.',
    'مفيش وقت مثالي. فيه وقت متاح، وانت اللي بتختار تستخدمه.',
    'قلّل اللي بتوعد بيه، وزوّد اللي بتخلصه.',
    'الانضباط راحة: لما تعرف هتعمل إيه، دماغك بتبطّل تشيله.',
    'كل يوم بتبني فيه نظام، بتبني ثقة في نفسك.',
    'الشغل الصغير المتكرر بيغلب الشغل الكبير المتقطع.',
    'اللي بيتقاس بيتحسن. عشان كده بنسجّل كل يوم.',
    'ابدأ بأصعب حاجة، باقي اليوم بيبقى أسهل.',
    'مش لازم تكون في أحسن حال عشان تنجز. لازم تبدأ زي ما انت.',
    'الوقت اللي بتحسبه بيفضل ملكك. الوقت اللي بتسيبه بيضيع.',
    'التقدّم مش خط مستقيم، بس لازم يبان على الورق.',
    'الالتزام ٤٠ يوم بيبني عادة، والمراجعة بتخليها صح.'
  ];
  var MOTIV_EN = [
    'Consistency is not starting strong. It is coming back after you slip.',
    'A plan you do not write down is a wish. Write it and let it be measured.',
    'A day with one finished task beats a day of thinking about it.',
    'There is no perfect time. There is available time, and you choose.',
    'Promise less, finish more.',
    'Discipline is calm: when you know what is next, your head lets go of it.',
    'Every day you build a system, you build trust in yourself.',
    'Small repeated work beats big interrupted work.',
    'What gets measured gets better. That is why you log the day.',
    'Start with the hardest thing and the rest of the day gets lighter.',
    'You do not need your best state to start. Start as you are.',
    'Time you count stays yours. Time you ignore disappears.',
    'Progress is not a straight line, but it has to show on paper.',
    'Forty committed days build a habit. The review keeps it honest.'
  ];
  function motiv() {
    var d = L.parseKey(L.todayKey());
    var doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
    var list = App.lang() === 'en' ? MOTIV_EN : MOTIV;
    return list[doy % list.length];
  }
  App.motiv = motiv;

  function catLabel(c) { return c ? T(CAT_LABEL[c] || c) : T('بدون تصنيف'); }
  function prioLabel(p) { return T(PRIO_LABEL[p] || 'متوسطة'); }
  function statusLabel(s) { return T(STATUS_LABEL[s] || 'قيد التنفيذ'); }
  App.catLabel = catLabel; App.prioLabel = prioLabel; App.statusLabel = statusLabel;

  function greeting() {
    var h = new Date().getHours();
    if (h < 12) return T('صباح الخير');
    if (h < 17) return T('مساء الخير');
    return T('مساء الخير');
  }
  App.greeting = greeting;

  function subCount(t) {
    var done = (t.subtasks || []).filter(function (s) { return s.done; }).length;
    return { done: done, total: (t.subtasks || []).length };
  }

  /* ---------------- one task row ---------------- */
  function taskRow(t, opts) {
    opts = opts || {};
    var st = t.status || 'todo';
    var cls = st === 'done' ? ' is-done' : '';
    var checkIcon = st === 'done' ? ico('check', 13) : (st === 'partial'
      ? '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 12h12"/></svg>' : '');
    var checkCls = st === 'done' ? ' is-on' : (st === 'partial' ? ' is-partial' : '');
    var meta = [];
    if (t.start || t.end) {
      meta.push('<span class="chip">' + ico('clock', 12) + esc((t.start || '') + (t.end ? ' – ' + t.end : '')) + '</span>');
    }
    if (t.estimateMin) meta.push('<span class="chip">' + App.dur(t.estimateMin) + '</span>');
    if (t.category) meta.push('<span class="chip">' + esc(catLabel(t.category)) + '</span>');
    var repLabel = App.recur ? App.recur.label(t) : '';
    if (repLabel) {
      meta.push('<span class="chip rep" title="' + esc(App.recur.hint(t)) + '">' + ico('repeat', 12) + esc(repLabel) + '</span>');
    }
    if (t.deadline) {
      var late = t.deadline < L.todayKey() && L.isOpen(t);
      meta.push('<span class="chip ' + (late ? 'bad' : '') + '">' + ico('flag', 12) + esc(App.fmtShort(t.deadline)) + '</span>');
    }
    var run = App.timer && App.timer.running();
    if (run && run.taskId === t.id) {
      meta.push('<span class="chip gold timer-chip">' + ico('clock', 12) + '<span data-timer-live>00:00</span></span>');
    } else if (Number(t.actualMin) > 0) {
      meta.push('<span class="chip">' + ico('clock', 12) + esc(App.dur(t.actualMin)) + (t.estimateMin ? ' / ' + esc(App.dur(t.estimateMin)) : '') + '</span>');
    }
    if (t.reminder && t.reminder.at) {
      var rw = App.reminders.when(t);
      var fired = !!(t.reminder.notifiedAt);
      meta.push('<span class="chip ' + (fired ? '' : 'gold') + '">' + ico('bell', 12) + esc(t.reminder.at) + '</span>');
    }
    var sc = subCount(t);
    if (sc.total) meta.push('<span class="chip ' + (sc.done === sc.total ? 'ok' : '') + '">' + num(sc.done) + '/' + num(sc.total) + '</span>');
    if (opts.showDate) meta.push('<span class="chip gold">' + esc(App.fmtShort(t.date)) + '</span>');
    if (st === 'postponed' || st === 'missed') meta.push('<span class="chip warn">' + esc(statusLabel(st)) + '</span>');
    var subs = '';
    if (opts.showSubtasks !== false && (t.subtasks || []).length) {
      subs = '<div class="subtasks">' + t.subtasks.map(function (s) {
        return '<div class="subtask' + (s.done ? ' is-done' : '') + '">' +
          '<button class="check' + (s.done ? ' is-on' : '') + '" data-act="subtask-toggle" data-id="' + t.id + '" data-sid="' + s.id + '">' + (s.done ? ico('check', 10) : '') + '</button>' +
          '<span>' + esc(s.title) + '</span></div>';
      }).join('') + '</div>';
    }
    return '<div class="task' + cls + '" data-task-id="' + t.id + '">' +
      '<button class="check' + checkCls + '" data-act="toggle-task" data-id="' + t.id + '" aria-label="' + esc(T('مكتمل')) + '">' + checkIcon + '</button>' +
      '<div style="min-width:0">' +
      '<div class="task-title">' + esc(t.title) + '</div>' +
      (meta.length ? '<div class="task-meta">' + meta.join('') + '</div>' : '') +
      subs +
      '</div>' +
      '<div class="task-actions">' +
      '<button class="icon-btn timer-btn' + (run && run.taskId === t.id ? ' is-on' : '') + '" data-act="timer-toggle" data-id="' + t.id + '" title="' + esc(run && run.taskId === t.id ? T('وقّف المؤقت') : T('ابدأ المؤقت')) + '">' + ico(run && run.taskId === t.id ? 'pause' : 'play', 15) + '</button>' +
      '<button class="icon-btn" data-drag="1" data-id="' + t.id + '" title="' + esc(T('ترتيب')) + '">' + ico('drag', 15) + '</button>' +
      '<button class="icon-btn" data-act="edit-task" data-id="' + t.id + '" title="' + esc(T('تعديل')) + '">' + ico('edit', 15) + '</button>' +
      '<button class="icon-btn danger" data-act="del-task" data-id="' + t.id + '" title="' + esc(T('حذف')) + '">' + ico('trash', 15) + '</button>' +
      '</div></div>';
  }
  App.taskRow = taskRow;

  function REM_CARD() {
    var up = App.reminders.upcoming(2);
    if (!up.length) return '';
    var now = Date.now();
    return '<div class="card"><div class="card-head"><div class="card-title">' + T('تنبيهات قادمة') + '</div>' +
      '<span class="card-sub">' + App.bdi(num(up.length)) + '</span></div>' +
      '<div class="list">' + up.slice(0, 4).map(function (it) {
        var mins = Math.round((it.when.getTime() - now) / 60000);
        var when = mins <= 0 ? T('دلوقتي') : (mins < 60 ? App.bdi(num(mins)) + ' ' + T('دقيقة') : App.bdi(num(Math.round(mins / 60))) + ' ' + T('ساعة'));
        return '<div class="task rem-item" data-task-id="' + it.task.id + '">' +
          '<div class="rem-ico">' + ico('bell', 14) + '</div>' +
          '<div style="min-width:0"><div class="task-title">' + esc(it.task.title) + '</div>' +
          '<div class="task-meta"><span class="chip gold">' + esc(it.task.reminder.at) + '</span>' +
          '<span class="chip">' + when + '</span></div></div>' +
          '<div class="task-actions"><button class="icon-btn" data-act="edit-task" data-id="' + it.task.id + '">' + ico('edit', 15) + '</button></div>' +
          '</div>';
      }).join('') + '</div></div>';
  }

  function taskListHTML(list, opts) {
    if (!list.length) {
      return App.emptyState('check', T('لا توجد مهام'), T('ابدأ بإضافة أول مهمة'),
        '<button class="btn primary sm" data-act="add-task" data-date="' + ((opts && opts.date) || L.todayKey()) + '">' + ico('plus', 15) + T('إضافة مهمة') + '</button>');
    }
    return '<div class="list">' + list.map(function (t) { return taskRow(t, opts); }).join('') + '</div>';
  }
  App.taskListHTML = taskListHTML;

  /* ---------------- dashboard ---------------- */
  App.views.dashboard = function () {
    var db = state.db, today = L.todayKey(), nMin = App.nowMin();
    var st = L.dayStats(db.tasks, today, nMin);
    var review = db.reviews[today];
    var ws = db.profile.weekStart;
    var disc = L.discipline(db.tasks, today, { nowMin: nMin, today: today, review: review, habits: db.habits, weekStart: ws });
    var streak = L.streak(db.tasks, { today: today, nowMin: nMin, reviews: db.reviews, habits: db.habits, weekStart: ws });
    var overdue = db.tasks.filter(function (t) { return L.isOverdue(t, today); });
    var todayList = L.sortTasks(db.tasks.filter(function (t) { return t.date === today; }));
    var scheduled = todayList.filter(function (t) { return t.start; });
    var priorities = todayList.filter(function (t) { return L.isOpen(t) && (t.priority === 'critical' || t.priority === 'high'); })
      .concat(overdue.filter(function (t) { return t.date !== today; })).slice(0, 5);

    var habitList = (db.habits || []).filter(function (h) { return !h.archived; });
    var habMet = L.habitsMetCount(habitList, today, ws);
    var habStreak = 0;
    habitList.forEach(function (h) { habStreak = Math.max(habStreak, L.habitStreak(h, today, ws)); });
    var goalList = (db.goals || []).filter(function (g) { return g.status !== 'archived'; });
    var goalAvg = goalList.length ? Math.round(goalList.reduce(function (sum, g) { return sum + L.goalProgress(g, db.tasks); }, 0) / goalList.length) : 0;
    var wk = L.weekStartKey(today, db.profile.weekStart);
    var weekDays = L.weekDayKeys(today, db.profile.weekStart);
    var weekPva = L.planVsActual(db.tasks, weekDays);
    var mk = L.monthKey(today);
    var monthPva = L.planVsActual(db.tasks, L.monthDays(mk));

    var trend = [];
    for (var i = 6; i >= 0; i--) {
      var dk = L.addDays(today, -i);
      var sc = L.discipline(db.tasks, dk, { today: today, review: db.reviews[dk], habits: db.habits, weekStart: ws, nowMin: i === 0 ? nMin : null }).score;
      trend.push({ label: App.dowShort(dk).replace(/^[^.]+\.?\s?/, ''), value: sc, hot: i === 0 });
    }

    var kpi = function (label, value, foot, cls) {
      return '<div class="card kpi"><div class="kpi-label">' + esc(T(label)) + '</div>' +
        '<div class="kpi-value num ' + (cls || '') + '">' + value + '</div>' +
        (foot ? '<div class="kpi-foot">' + esc(foot) + '</div>' : '') + '</div>';
    };

    var timeline = scheduled.length ? scheduled.map(function (t) {
      var isNow = false;
      if (t.start && t.end) {
        var a = L.hhmmToMin(t.start), b = L.hhmmToMin(t.end);
        isNow = nMin >= a && nMin <= b;
      }
      var runT = App.timer && App.timer.running();
      var isRunning = !!(runT && runT.taskId === t.id);
      return '<div class="tl-row' + (t.status === 'done' ? ' is-done' : '') + (isNow ? ' is-now' : '') + (isRunning ? ' is-running' : '') + '">' +
        '<div class="tl-time num">' + esc(t.start || '') + '</div>' +
        '<div class="tl-body"><div class="task-title" style="font-size:13.5px">' + esc(t.title) + '</div>' +
        '<div class="task-meta"><span class="chip">' + esc(statusLabel(t.status)) + '</span>' +
        (t.end ? '<span class="chip">→ ' + esc(t.end) + '</span>' : '') +
        (isRunning ? '<span class="chip gold timer-chip">' + ico('clock', 12) + '<span data-timer-live>00:00</span></span>'
          : (Number(t.actualMin) > 0 ? '<span class="chip">' + ico('clock', 12) + esc(App.dur(t.actualMin)) + '</span>' : '')) +
        '</div></div>' +
        '<button class="icon-btn timer-btn' + (isRunning ? ' is-on' : '') + '" data-act="timer-toggle" data-id="' + t.id + '">' +
        ico(isRunning ? 'pause' : 'play', 15) + '</button></div>';
    }).join('') : '<div class="dim small">' + T('مفيش مواعيد محددة النهاردة — ضيف مهمة بوقت وهتظهر هنا.') + '</div>';

    // every score part opens the page it is about
    var chev = function () { return '<span class="chev">' + ico(App.lang() === 'en' ? 'right' : 'left', 15) + '</span>'; };
    var statLink = function (k, v, to) {
      return '<button class="stat-line tap-row" data-act="nav" data-to="' + to + '">' +
        '<span class="k">' + esc(k) + '</span>' +
        '<span class="v-end"><span class="v num">' + v + '</span>' + chev() + '</span></button>';
    };
    var comps = disc.components.map(function (c) {
      var name = c.key === 'tasks' ? T('المهام') : c.key === 'habits' ? T('عادات')
        : c.key === 'adherence' ? T('الالتزام بالجدول') : T('مراجعة اليوم');
      var to = c.key === 'tasks' ? 'tasks' : c.key === 'habits' ? 'habits'
        : c.key === 'adherence' ? 'day' : 'review';
      var val = c.active ? Math.round(c.raw * 100) + '%' : '—';
      var note = c.active ? (Math.round(c.effective * 100) + '%') : T('لسه');
      return '<button class="comp tap-row" data-act="nav" data-to="' + to + '">' +
        '<div class="comp-top"><span class="comp-name">' + esc(name) + '</span>' +
        '<span class="comp-end"><span class="comp-pct">' + esc(val) + ' · ' + esc(note) + '</span>' + chev() + '</span></div>' +
        '<div class="bar sm" style="grid-column:1/-1"><i style="width:' + (c.active ? Math.round(c.raw * 100) : 0) + '%"></i></div></button>';
    }).join('');

    return '' +
      '<div class="hero">' +
      '<div><div class="hero-date">' + esc(App.fmtDate(today)) + '</div>' +
      '<h2>' + esc(greeting()) + (App.lang() === 'en' ? ', ' : '، ') + esc(db.profile.name || '') + '</h2>' +
      '<div class="hero-quote">' + esc(motiv()) + '</div>' +
      '<div class="row" style="margin-top:14px">' +
      '<button class="btn primary" data-act="add-task" data-date="' + today + '">' + ico('plus', 15) + T('إضافة مهمة') + '</button>' +
      '<button class="btn" data-act="nav" data-to="day">' + ico('calendar', 15) + T('تخطيط اليوم') + '</button>' +
      '</div></div>' +
      '<div class="ring-wrap">' + App.ring(st.completion, { size: 104, stroke: 8, label: st.completion + '%', cap: T('نسبة الإنجاز') }) + '</div>' +
      '</div>' +

      '<div class="grid g-4" style="margin-top:14px">' +
      kpi('إجمالي مهام اليوم', num(st.total)) +
      kpi('مكتمل', num(st.done), st.partial ? num(st.partial) + ' ' + T('جزئية') : '', 'is-gold') +
      kpi('متبقي', num(st.pending + st.postponed)) +
      kpi('متأخر', num(overdue.length), overdue.length ? T('محتاج قرار') : T('كل شيء تحت السيطرة')) +
      '</div>' +

      '<div class="grid g-dash" style="margin-top:14px">' +
      '<div class="stack">' +
      '<div class="card"><div class="card-head"><div class="card-title">' + T('جدول اليوم') + '</div>' +
      '<span class="card-sub">' + App.bdi(num(scheduled.length)) + ' ' + T('بمواعيد') + '</span></div>' +
      '<div class="timeline">' + timeline + '</div></div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('أولويات اليوم') + '</div>' +
      '<button class="btn sm ghost" data-act="nav" data-to="tasks">' + T('كل المهام') + '</button></div>' +
      (priorities.length ? '<div class="list">' + priorities.map(function (t) { return taskRow(t, { showDate: t.date !== today }); }).join('') + '</div>'
        : '<div class="dim small">' + T('مفيش أولويات حرجة مسجّلة. ') + '<a href="#" data-act="add-task" data-date="' + today + '">' + T('ضيف واحدة') + '</a></div>') +
      '</div>' +

      REM_CARD() +
      '<div class="card"><div class="card-head"><div class="card-title">' + T('مراجعة اليوم') + '</div>' +
      '<span class="card-sub">' + (review ? Math.round(L.reviewCompletion(review) * 100) + '%' : T('لم تُكتب بعد')) + '</span></div>' +
      (review ? '<div class="motiv">' + esc((review.a1 || '').slice(0, 160) || '—') + '</div>' +
        '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="nav" data-to="review">' + T('فتح المراجعة') + '</button></div>'
        : '<div class="dim small">' + T('خمس أسئلة قصيرة في آخر اليوم بتخلي السكور أدق.') + '</div>' +
        '<div class="row" style="margin-top:10px"><button class="btn sm primary" data-act="nav" data-to="review">' + T('اكتب مراجعة اليوم') + '</button></div>') +
      '</div>' +
      '</div>' +

      '<div class="stack">' +
      '<div class="card score-panel"><div class="card-head"><div class="card-title">' + T('سكور الالتزام') + '</div>' +
      '<span class="card-sub">' + T('من ١٠٠') + '</span></div>' +
      '<div class="row" style="gap:14px;align-items:center">' +
      App.ring(disc.score, { size: 92, stroke: 8, label: num(disc.score), cap: T('اليوم') }) +
      '<div style="flex:1;min-width:0">' +
      '<div class="strong" style="font-size:13px">' + esc(scoreWord(disc.score)) + '</div>' +
      '<div class="tiny dim" style="margin-top:2px">' + (habMet.total ? T('عادات النهاردة') + ' ' + App.bdi(num(habMet.met) + '/' + num(habMet.total)) : T('ضيف عادة عشان وزن الـ٣٠٪ يتفعّل')) + '</div>' +
      '</div></div>' +
      '<div class="divider"></div>' + comps +
      '<details style="margin-top:8px"><summary class="tiny dim" style="cursor:pointer">' + T('كيف يُحسب السكور؟') + '</summary>' +
      '<div class="tiny dim" style="margin-top:6px;line-height:1.8">' +
      T('المهام ٤٠٪ (المكتمل = ١، الجزئي = ٠٫٥) · الالتزام بالجدول ٢٠٪ (خلّصت في وقتها ولا بعد) · مراجعة اليوم ١٠٪ · العادات ٣٠٪ (المرحلة التانية). المكوّن اللي مالوش بيانات بيُستثنى وبيتوزّع وزنه على الباقي، عشان السكور يفضل من ١٠٠.') +
      '</div></details></div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('سلسلة الالتزام') + '</div></div>' +
      '<div class="row" style="gap:12px;align-items:center">' +
      '<div style="font-size:34px;font-weight:700;color:var(--gold);line-height:1" class="num">' + num(streak) + '</div>' +
      '<div class="small dim">' + T('يوم متتالي بسكور ٦٠ أو أكتر') + '</div></div>' +
      '<div class="divider"></div>' +
      statLink(T('أطول سلسلة عادة'), num(habStreak) + ' ' + T('فترة'), 'habits') +
      statLink(T('عادات النهاردة'), num(habMet.met) + '/' + num(habMet.total), 'habits') +
      statLink(T('متوسط تقدم الأهداف'), goalAvg + '%', 'goals') +
      '<div class="row" style="margin-top:10px;gap:6px">' +
      '<button class="btn sm ghost" data-act="nav" data-to="habits">' + T('العادات') + '</button>' +
      '<button class="btn sm ghost" data-act="nav" data-to="goals">' + T('الأهداف') + '</button>' +
      '</div>' +
      '<div class="divider"></div>' +
      statLink(T('تقدم الأسبوع'), weekPva.completion + '%', 'week') +
      '<div class="bar sm" style="margin-bottom:8px"><i style="width:' + weekPva.completion + '%"></i></div>' +
      statLink(T('تقدم الشهر'), monthPva.completion + '%', 'month') +
      '<div class="bar sm"><i style="width:' + monthPva.completion + '%"></i></div>' +
      '<div class="row" style="margin-top:12px;gap:6px">' +
      '<button class="btn sm ghost" data-act="nav" data-to="week">' + T('الأسبوع') + '</button>' +
      '<button class="btn sm ghost" data-act="nav" data-to="month">' + T('الشهر') + '</button>' +
      '</div></div>' +

      (habitList.length ? '<div class="card"><div class="card-head"><div class="card-title">' + T('عادات النهاردة') + '</div>' +
        '<span class="card-sub">' + num(habMet.met) + '/' + num(habMet.total) + '</span></div>' +
        '<div class="list">' + habitList.slice(0, 6).map(function (h) {
          var on = !!((h.log || {})[today]);
          var stk = L.habitStreak(h, today, ws);
          return '<div class="task" style="align-items:center;padding:8px 10px">' +
            '<button class="check' + (on ? ' is-on' : '') + '" data-act="hab-check" data-id="' + h.id + '">' + (on ? ico('check', 13) : '') + '</button>' +
            '<div style="min-width:0"><div class="task-title" style="font-size:13.5px">' + esc(h.title) + '</div>' +
            (stk ? '<div class="task-meta"><span class="chip gold">' + ico('flame', 12) + App.bdi(num(stk)) + '</span></div>' : '') +
            '</div><div></div></div>';
        }).join('') + '</div>' +
        '<div class="row" style="margin-top:10px"><button class="btn sm ghost" data-act="nav" data-to="habits">' + T('كل العادات') + '</button></div></div>' : '') +

      '<div class="card"><button class="card-head tap-row" data-act="nav" data-to="insights">' +
      '<span class="card-title">' + T('آخر ٧ أيام') + '</span>' +
      '<span class="comp-end"><span class="card-sub">' + T('سكور الالتزام') + '</span>' + chev() + '</span></button>' +
      App.bars(trend, { w: 240, h: 70 }) + '</div>' +
      '</div></div>';
  };

  function scoreWord(s) {
    if (s >= 85) return T('يوم ممتاز — كمّل بنفس النمط');
    if (s >= 70) return T('يوم قوي');
    if (s >= 50) return T('مقبول — فيه مجال أحسن');
    if (s > 0) return T('يوم ضعيف — ابدأ بحاجة واحدة');
    return T('لسه مفيش بيانات النهاردة');
  }

  /* ---------------- task list view ---------------- */
  App.views.tasks = function () {
    var db = state.db, today = L.todayKey();
    var ui = state.ui;
    var f = ui.taskFilter, q = (ui.taskQuery || '').trim().toLowerCase();
    var weekDays = L.weekDayKeys(today, db.profile.weekStart);
    var list = db.tasks.slice();
    if (f === 'today') list = list.filter(function (t) { return t.date === today; });
    else if (f === 'week') list = list.filter(function (t) { return weekDays.indexOf(t.date) >= 0; });
    else if (f === 'overdue') list = list.filter(function (t) { return L.isOverdue(t, today); });
    else if (f === 'done') list = list.filter(function (t) { return t.status === 'done'; });
    if (q) list = list.filter(function (t) {
      return (t.title + ' ' + (t.notes || '') + ' ' + catLabel(t.category)).toLowerCase().indexOf(q) >= 0;
    });
    var groups = {};
    list.forEach(function (t) { (groups[t.date] = groups[t.date] || []).push(t); });
    var dates = Object.keys(groups).sort();

    var body;
    if (ui.taskMode === 'calendar') {
      body = calendarHTML(ui.calMonth || L.monthKey(today), function (t) { return true; });
    } else if (!dates.length) {
      body = App.emptyState('check', T('لا توجد مهام'), T('مفيش مهام مطابقة للفلتر ده.'), '<button class="btn primary sm" data-act="add-task" data-date="' + today + '">' + ico('plus', 15) + T('إضافة مهمة') + '</button>');
    } else {
      body = dates.map(function (d) {
        var dayList = L.sortTasks(groups[d]);
        var ds = L.dayStats(db.tasks, d, App.nowMin());
        return '<div class="card tight" style="margin-bottom:10px">' +
          '<div class="spread" style="margin-bottom:9px">' +
          '<div class="row" style="gap:8px"><b style="font-size:13px">' + esc(App.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })) + '</b>' +
          (d === today ? '<span class="chip gold">' + T('اليوم') + '</span>' : '') + '</div>' +
          '<span class="tiny dim num">' + num(ds.done) + '/' + num(ds.total) + '</span></div>' +
          '<div class="list">' + dayList.map(function (t) { return taskRow(t); }).join('') + '</div></div>';
      }).join('');
    }

    var seg = [['today', 'اليوم'], ['week', 'مهام الأسبوع'], ['all', 'الكل'], ['overdue', 'متأخرة'], ['done', 'مكتملة']]
      .map(function (p) {
        return '<button data-act="task-filter" data-val="' + p[0] + '" class="' + (f === p[0] ? 'is-on' : '') + '">' + T(p[1]) + '</button>';
      }).join('');

    return '' +
      '<div class="page-head"><div><h1>' + T('مهامي') + '</h1>' +
      '<div class="page-sub">' + num(list.length) + ' ' + T('مهمة') + '</div></div>' +
      '<div class="head-actions">' +
      '<div class="seg"><button data-act="task-mode" data-val="list" class="' + (ui.taskMode === 'list' ? 'is-on' : '') + '">' + T('قائمة') + '</button>' +
      '<button data-act="task-mode" data-val="calendar" class="' + (ui.taskMode === 'calendar' ? 'is-on' : '') + '">' + T('تقويم') + '</button></div>' +
      '<button class="btn primary" data-act="add-task" data-date="' + today + '">' + ico('plus', 15) + T('إضافة مهمة') + '</button>' +
      '</div></div>' +
      '<div class="card tight" style="margin-bottom:12px"><div class="row" style="gap:8px">' +
      '<div class="seg">' + seg + '</div>' +
      '<div style="flex:1;min-width:140px;position:relative">' +
      '<input class="input" id="task-q" data-num="digits" placeholder="' + esc(T('بحث')) + '" value="' + esc(ui.taskQuery) + '" data-act="task-query" style="padding-inline-start:34px">' +
      '<span style="position:absolute;inset-inline-start:11px;top:9px;color:var(--ink-3)">' + ico('search', 15) + '</span></div>' +
      '</div></div>' + body;
  };

  /* ---------------- calendar (month grid) ---------------- */
  function calendarHTML(mk, filterFn) {
    var db = state.db, today = L.todayKey(), ws = db.profile.weekStart;
    var days = L.monthDays(mk);
    var first = days[0];
    var lead = (L.weekdayOf(first) - ws + 7) % 7;
    var cells = [];
    for (var i = 0; i < lead; i++) cells.push(null);
    days.forEach(function (d) { cells.push(d); });
    while (cells.length % 7) cells.push(null);
    var counts = {};
    db.tasks.forEach(function (t) { if (filterFn(t)) counts[t.date] = (counts[t.date] || 0) + 1; });
    var doneCounts = {};
    db.tasks.forEach(function (t) { if (t.status === 'done') doneCounts[t.date] = (doneCounts[t.date] || 0) + 1; });

    var head = '';
    for (var k = 0; k < 7; k++) head += '<div class="cal-dow">' + esc(App.dowShort(L.addDays(L.weekStartKey(today, ws), k))) + '</div>';

    var grid = cells.map(function (d) {
      if (!d) return '<div></div>';
      var c = counts[d] || 0, dn = doneCounts[d] || 0;
      var lvl = dn === 0 ? 0 : dn >= 6 ? 4 : dn >= 4 ? 3 : dn >= 2 ? 2 : 1;
      return '<div class="cal-day' + (d === today ? ' is-today' : '') + (lvl ? ' lvl-' + lvl : '') + '" data-act="cal-day" data-date="' + d + '">' +
        '<span class="num">' + L.parseKey(d).getDate() + '</span>' +
        (c ? '<span class="cnt num">' + num(c) + '</span>' : '') + '</div>';
    }).join('');

    return '<div class="card"><div class="card-head"><div class="card-title">' + esc(App.fmtMonth(mk)) + '</div>' +
      '<div class="row" style="gap:2px">' +
      '<button class="icon-btn" data-act="cal-prev">' + ico('right', 15) + '</button>' +
      '<button class="icon-btn" data-act="cal-next">' + ico('left', 15) + '</button></div></div>' +
      '<div class="cal">' + head + grid + '</div></div>';
  }
  App.calendarHTML = calendarHTML;

  /* ---------------- daily planner ---------------- */
  App.views.day = function () {
    var db = state.db;
    var d = (state.route.p[0] && /^\d{4}-\d{2}-\d{2}$/.test(state.route.p[0])) ? state.route.p[0] : L.todayKey();
    var today = L.todayKey();
    var st = L.dayStats(db.tasks, d, App.nowMin());
    var list = L.sortTasks(db.tasks.filter(function (t) { return t.date === d; }));
    var scheduled = list.filter(function (t) { return t.start; });
    var unscheduled = list.filter(function (t) { return !t.start; });
    var review = db.reviews[d];

    return '' +
      '<div class="page-head"><div><h1>' + T('تخطيط اليوم') + '</h1>' +
      '<div class="page-sub">' + esc(App.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</div></div>' +
      '<div class="head-actions">' +
      '<button class="icon-btn" data-act="day-move" data-val="-1">' + ico('right', 16) + '</button>' +
      '<button class="btn sm" data-act="day-today">' + T('اليوم') + '</button>' +
      '<button class="icon-btn" data-act="day-move" data-val="1">' + ico('left', 16) + '</button>' +
      '<button class="btn primary" data-act="add-task" data-date="' + d + '">' + ico('plus', 15) + T('إضافة مهمة') + '</button>' +
      '</div></div>' +

      '<div class="grid g-4" style="margin-bottom:14px">' +
      '<div class="card kpi"><div class="kpi-label">' + T('إجمالي') + '</div><div class="kpi-value num">' + num(st.total) + '</div></div>' +
      '<div class="card kpi"><div class="kpi-label">' + T('مكتمل') + '</div><div class="kpi-value num is-gold">' + num(st.done) + '</div></div>' +
      '<div class="card kpi"><div class="kpi-label">' + T('نسبة الإنجاز') + '</div><div class="kpi-value num">' + st.completion + '%</div></div>' +
      '<div class="card kpi"><div class="kpi-label">' + T('الالتزام بالجدول') + '</div><div class="kpi-value num">' + (st.adherence == null ? '—' : st.adherence + '%') + '</div></div>' +
      '</div>' +

      '<div class="grid g-dash">' +
      '<div class="stack">' +
      '<div class="card"><div class="card-head"><div class="card-title">' + T('الجدول') + '</div>' +
      '<span class="card-sub">' + App.bdi(num(scheduled.length)) + ' ' + T('بمواعيد') + '</span></div>' +
      '<div id="day-list">' + (list.length ? '<div class="list">' + list.map(function (t) { return taskRow(t); }).join('') + '</div>'
        : App.emptyState('calendar', T('لا توجد مهام في هذا اليوم'), T('ابدأ بإضافة أول مهمة'), '<button class="btn primary sm" data-act="add-task" data-date="' + d + '">' + ico('plus', 15) + T('إضافة مهمة') + '</button>')) +
      '</div></div>' +
      '</div>' +
      '<div class="stack">' +
      '<div class="card"><div class="card-title" style="margin-bottom:10px">' + T('ملاحظة سريعة') + '</div>' +
      '<div class="row" style="gap:8px">' +
      '<input class="input" id="quick-add" placeholder="' + esc(T('اكتب مهمة واضغط Enter')) + '" style="flex:1">' +
      '<button class="btn primary" data-act="quick-add" data-date="' + d + '">' + T('أضف') + '</button>' +
      '</div></div>' +
      '<div class="card"><div class="card-head"><div class="card-title">' + T('مراجعة اليوم') + '</div>' +
      '<span class="card-sub">' + (review ? Math.round(L.reviewCompletion(review) * 100) + '%' : T('لم تُكتب بعد')) + '</span></div>' +
      '<div class="dim small">' + T('خمس أسئلة قصيرة بتخلي سكور اليوم أدق.') + '</div>' +
      '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="open-review" data-date="' + d + '">' + T('فتح المراجعة') + '</button></div></div>' +
      (unscheduled.length ? '<div class="card"><div class="card-head"><div class="card-title">' + T('بدون وقت') + '</div>' +
        '<span class="card-sub">' + num(unscheduled.length) + '</span></div>' +
        '<div class="dim small">' + T('مهام اليوم اللي لسه من غير مواعيد — اسحبها أو عدّلها وحدّد لها وقت.') + '</div></div>' : '') +
      '</div></div>';
  };

  App.CATS = CATS;
})();
