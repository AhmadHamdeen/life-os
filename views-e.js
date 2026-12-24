/* ============================================================
   MY LIFE OS — views-e.js
   Phase 3: analytics, growth centre, monthly report.
   Every number here is computed from the user's own data.
   ============================================================ */
(function () {
  'use strict';
  var App = window.App, L = window.LOS;
  App.views = App.views || {};

  function T(s, v) { return App.T(s, v); }
  function esc(s) { return App.esc(s); }
  function num(n) { return App.num(n); }
  function ico(n, s) { return App.ico(n, s); }
  function chip(t, c) { return App.chip(t, c); }
  function bars(d, o) { return App.bars(d, o); }
  function state() { return App.state; }
  function lang() { return App.lang(); }

  function pct(v) { return num(Math.round(Number(v) || 0)) + '%'; }
  function hours(min) { return L.fmtDuration(min); }
  function txt(o) { return lang() === 'en' ? o.en : o.ar; }
  function dowName(i) { return lang() === 'en' ? L.DOW_EN[i] : L.DOW_AR[i]; }

  function kpi(label, value, foot, gold) {
    return '<div class="card kpi"><div class="kpi-label">' + esc(label) + '</div>' +
      '<div class="kpi-value' + (gold ? ' is-gold' : '') + '">' + value + '</div>' +
      (foot ? '<div class="kpi-foot">' + foot + '</div>' : '') + '</div>';
  }

  function emptyCard(icon, title, sub) {
    return App.emptyState(icon, title, sub, '');
  }

  /* ============================================================
     ANALYTICS
     ============================================================ */
  App.views.insights = function () {
    var db = state().db, today = L.todayKey(), ws = db.profile.weekStart;
    var nowMin = App.nowMin();
    var tasks = db.tasks || [];
    var days30 = L.completionSeries(tasks, today, 30, nowMin);
    var last30 = days30.filter(function (d) { return d.total > 0; });
    var done30 = last30.reduce(function (s, d) { return s + d.done; }, 0);
    var planned30 = last30.reduce(function (s, d) { return s + d.total; }, 0);
    var completion30 = planned30 ? Math.round(100 * done30 / planned30) : 0;

    var scores = L.disciplineSeries(tasks, today, 30, { weekStart: ws, habits: db.habits || [], reviews: db.reviews || {} })
      .filter(function (d) { return d.active; });
    var avgScore = scores.length ? Math.round(scores.reduce(function (s, d) { return s + d.score; }, 0) / scores.length) : null;
    var st = L.streak(tasks, { today: today, weekStart: ws, habits: db.habits || [], reviews: db.reviews || {} });

    var last7 = L.planVsActual(tasks, L.seriesDays(7, today));
    var adherence7 = (function () {
      var vals = L.seriesDays(7, today).map(function (d) { return L.dayStats(tasks, d, d === today ? nowMin : null); })
        .filter(function (x) { return x.adherence != null; });
      return vals.length ? Math.round(vals.reduce(function (s, x) { return s + x.adherence; }, 0) / vals.length) : null;
    })();

    var tt = trackedTime(tasks, 7);
    var kpis = '<div class="grid g-2 kpi-grid">' +
      kpi(T('إنجاز آخر ٣٠ يوم'), pct(completion30), App.ratio(num(done30), num(planned30)) + ' ' + T('مهمة'), true) +
      kpi(T('الالتزام بالجدول'), adherence7 == null ? '—' : pct(adherence7), T('آخر ٧ أيام'), false) +
      kpi(T('متوسط سكور الالتزام'), avgScore == null ? '—' : num(avgScore), T('آخر ٣٠ يوم'), false) +
      kpi(T('سلسلة الالتزام'), num(st.current), T('يوم متتالي بسكور ٦٠+'), false) +
      kpi(T('وقت حقيقي متسجل'), tt.min ? App.dur(tt.min) : '—', tt.sessions ? App.bdi(num(tt.sessions)) + ' ' + T('جلسة مؤقت') : T('لسه مفيش مؤقتات'), true) +
      '</div>';

    // daily trend
    var d14 = L.completionSeries(tasks, today, 14, nowMin);
    var dailyBars = bars(d14.map(function (d) {
      return { value: d.completion, hot: d.date === today, label: String(Number(d.date.slice(8))) };
    }), { w: 300, h: 84 });
    var bestDay = d14.filter(function (d) { return d.total; }).sort(function (a, b) { return b.completion - a.completion; })[0];
    var dailyCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('الاتجاه اليومي') + '</div>' +
      '<span class="card-sub">' + T('آخر ١٤ يوم') + '</span></div>' +
      (d14.some(function (d) { return d.total; }) ? dailyBars : emptyCard('chart', T('لسه مفيش بيانات'), T('سجّل مهام على أيام ورجع هنا.'))) +
      (bestDay ? '<div class="tiny dim" style="margin-top:6px">' + T('أحسن يوم') + ': ' + App.fmtShort(bestDay.date) + ' · ' + pct(bestDay.completion) + '</div>' : '') +
      '</div>';

    // weekly + monthly
    var w8 = L.weekSeries(tasks, today, 8, ws);
    var m6 = L.monthSeries(tasks, today, 6);
    var weeklyCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('الاتجاه الأسبوعي') + '</div>' +
      '<span class="card-sub">' + T('آخر ٨ أسابيع') + '</span></div>' +
      (w8.some(function (w) { return w.planned; }) ? bars(w8.map(function (w) {
        return { value: w.completion, hot: w.key === L.weekStartKey(today, ws) };
      }), { w: 300, h: 74 }) : emptyCard('chart', T('لسه مفيش بيانات'), T('خطط أسبوعك الأول.'))) +
      '</div>';
    var monthlyCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('الاتجاه الشهري') + '</div>' +
      '<span class="card-sub">' + T('آخر ٦ شهور') + '</span></div>' +
      (m6.some(function (m) { return m.planned; }) ? bars(m6.map(function (m) {
        return { value: m.completion, hot: m.key === L.monthKey(today) };
      }), { w: 300, h: 74 }) : emptyCard('chart', T('لسه مفيش بيانات'), T('أول شهر كامل هيبان هنا.'))) +
      '</div>';

    // planned vs actual (7 days)
    var pv = L.seriesDays(7, today).map(function (d) {
      var p = L.planVsActual(tasks, [d]);
      return { date: d, planned: p.plannedMin, actual: p.actualMin };
    });
    var maxMin = Math.max(1, Math.max.apply(null, pv.map(function (x) { return Math.max(x.planned, x.actual); })));
    var pvRows = pv.map(function (x) {
      return '<div class="pv-row">' +
        '<div class="pv-label">' + App.dowShort(x.date) + ' <span class="tiny dim num">' + esc(String(Number(x.date.slice(8)))) + '</span></div>' +
        '<div class="pv-bars">' +
        '<div class="pv-bar planned"><i style="width:' + Math.round(100 * x.planned / maxMin) + '%"></i></div>' +
        '<div class="pv-bar actual"><i style="width:' + Math.round(100 * x.actual / maxMin) + '%"></i></div>' +
        '</div>' +
        '<div class="pv-num tiny num">' + (x.planned ? hours(x.planned) : '—') + '</div>' +
        '</div>';
    }).join('');
    var timedTasks = tasks.filter(function (t) { return (tt.per[t.id] || 0) > 0; })
      .sort(function (a, b) { return (tt.per[b.id] || 0) - (tt.per[a.id] || 0); }).slice(0, 5);
    var timedRows = timedTasks.map(function (t) {
      var real = tt.per[t.id] || 0, est = Number(t.estimateMin) || 0;
      var over = est && real > est;
      return '<div class="wd-row"><div class="wd-name">' + esc(t.title) + '</div>' +
        '<div class="tiny num" style="min-width:96px;text-align:end' + (over ? ';color:var(--warn,#d08a3c)' : '') + '">' +
        esc(App.dur(real)) + (est ? ' / ' + esc(App.dur(est)) : '') + '</div></div>';
    }).join('');
    var pvCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('المخطط مقابل الفعلي') + '</div>' +
      '<span class="card-sub">' + T('آخر ٧ أيام') + '</span></div>' +
      (last7.plannedCount ? pvRows : emptyCard('clock', T('لسه مفيش ساعات مسجلة'), T('حدد مدة للمهام عشان تقارن.'))) +
      '<div class="divider"></div>' +
      '<div class="row" style="gap:14px;flex-wrap:wrap">' +
      '<div><div class="kpi-label">' + T('مخطط') + '</div><div class="strong num">' + (last7.plannedMin ? hours(last7.plannedMin) : '—') + '</div></div>' +
      '<div><div class="kpi-label">' + T('فعلي') + '</div><div class="strong num">' + (last7.actualMin ? hours(last7.actualMin) : '—') + '</div></div>' +
      '</div>' +
      (timedRows ? '<div class="divider"></div><div class="tiny dim" style="margin-bottom:6px">' + T('وقت المؤقت مقابل المقدر') + '</div>' + timedRows : '') +
      '</div>';

    // discipline history
    var ds = L.disciplineSeries(tasks, today, 30, { weekStart: ws, habits: db.habits || [], reviews: db.reviews || {} });
    var dsCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('تاريخ سكور الالتزام') + '</div>' +
      '<span class="card-sub">' + T('آخر ٣٠ يوم') + '</span></div>' +
      (scores.length ? bars(ds.map(function (d) {
        return { value: d.active ? d.score : 0, hot: d.date === today };
      }), { w: 300, h: 78 }) : emptyCard('chart', T('لسه مفيش سكور'), T('السكور بيبدأ يظهر لما يكون فيه مهام أو عادات.'))) +
      '</div>';

    // weekday
    var wd = L.weekdayStats(tasks, today, 56);
    var wdActive = wd.filter(function (w) { return w.total > 0; });
    var wdCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('أكتر أيام إنتاجية') + '</div>' +
      '<span class="card-sub">' + T('آخر ٨ أسابيع') + '</span></div>' +
      (wdActive.length ? wd.slice().sort(function (a, b) { return b.pct - a.pct; }).map(function (w) {
        return '<div class="wd-row"><div class="wd-name">' + esc(dowName(w.dow)) + '</div>' +
          '<div class="bar" style="flex:1"><i style="width:' + w.pct + '%"></i></div>' +
          '<div class="tiny num" style="min-width:52px;text-align:end">' + num(w.done) + '/' + num(w.total) + '</div></div>';
      }).join('') : emptyCard('calendar', T('لسه مفيش بيانات'), T('محتاج أسبوعين بيانات على الأقل.'))) +
      '</div>';

    // deferral
    var defs = L.deferRank(tasks, today, 5);
    var defCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('المهام اللي بتتأجل أكتر') + '</div></div>' +
      (defs.length ? defs.map(function (x) {
        return '<div class="def-row"><div style="min-width:0"><div class="def-title">' + esc(x.task.title) + '</div>' +
          '<div class="tiny dim">' +
          (x.moved ? T('اتأجلت') + ' ' + num(x.moved) + ' ' + T('مرة') : '') +
          (x.moved && x.lateDays ? ' · ' : '') +
          (x.lateDays ? T('متأخرة') + ' ' + num(x.lateDays) + ' ' + T('يوم') : '') +
          '</div></div>' +
          '<button class="btn sm ghost" data-act="ins-open-task" data-id="' + x.task.id + '">' + T('افتح') + '</button></div>';
      }).join('') : emptyCard('check', T('مفيش مهام بتتأجل'), T('كل مهامك ماشية في وقتها.'))) +
      '</div>';

    // suggestions
    var sug = L.suggestions(db, today, { weekStart: ws });
    var sugCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('اقتراحات من بياناتك') + '</div>' +
      '<span class="card-sub">' + T('مبنية على أرقامك') + '</span></div>' +
      (sug.length ? sug.map(function (s) {
        var cls = s.kind === 'warn' ? 'warn' : (s.kind === 'good' ? 'ok' : 'gold');
        return '<div class="sug-row"><span class="dot ' + cls + '"></span><div class="small">' + esc(txt(s.text)) + '</div></div>';
      }).join('') : emptyCard('sparkle', T('لسه مفيش اقتراحات'), T('كمّل بيانات أسبوع وهتلاقي ملاحظات هنا.'))) +
      '</div>';

    // habits consistency
    var habs = (db.habits || []).filter(function (h) { return h && !h.archived; });
    var habCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('انتظام العادات') + '</div>' +
      '<span class="card-sub">' + T('آخر ٤ فترات') + '</span></div>' +
      (habs.length ? habs.map(function (h) {
        var c = L.habitConsistency(h, today, ws, 4);
        return '<div class="wd-row"><div class="wd-name">' + esc(h.title) + '</div>' +
          '<div class="bar" style="flex:1"><i style="width:' + c + '%"></i></div>' +
          '<div class="tiny num" style="min-width:44px;text-align:end">' + c + '%</div></div>';
      }).join('') : emptyCard('flame', T('لسه مفيش عادات'), T('ضيف عادة من صفحة العادات.'))) +
      '</div>';

    return '<div class="page-head"><div><h1>' + T('التحليلات') + '</h1>' +
      '<div class="page-sub">' + T('كل رقم هنا محسوب من بياناتك') + '</div></div></div>' +
      kpis + motivationCard(db) +
      '<div class="grid g-2" style="margin-top:14px">' + dailyCard + weeklyCard + '</div>' +
      '<div class="grid g-2" style="margin-top:14px">' + monthlyCard + dsCard + '</div>' +
      '<div class="grid g-2" style="margin-top:14px">' + pvCard + wdCard + '</div>' +
      '<div class="grid g-2" style="margin-top:14px">' + defCard + habCard + '</div>' +
      '<div style="margin-top:14px">' + sugCard + '</div>';
  };

  /* ============================================================
     GROWTH CENTRE
     ============================================================ */
  var MESSAGES = [
    { ar: 'الشغل الصغير المتكرر بيغلب الشغل الكبير المتقطع.', en: 'Small repeated work beats big interrupted work.' },
    { ar: 'اللي بتقيسه هو اللي بيتحسن. سجّل، وشوف.', en: 'What you measure improves. Log it, then look.' },
    { ar: 'ابدأ بأصعب مهمة قبل ما الدنيا تفتح أبوابها.', en: 'Start with the hardest task before the world opens its doors.' },
    { ar: 'الخطة اللي مش مكتوبة، بتتنسى.', en: 'A plan you did not write down gets forgotten.' },
    { ar: 'الوقت اللي بتحميه هو الوقت اللي بتنتج فيه.', en: 'The time you protect is the time you produce in.' },
    { ar: 'مفيش يوم بيروح، حتى اليوم اللي مش عاجبك.', en: 'No day is wasted, not even the one you dislike.' },
    { ar: 'قلل الاختيارات، تزيد الطاقة.', en: 'Fewer choices, more energy.' },
    { ar: 'الالتزام مش حماس، الالتزام نظام.', en: 'Commitment is not motivation, it is a system.' },
    { ar: 'راجع أسبوعك، متسيبش الذاكرة تحكم.', en: 'Review your week; do not let memory judge it.' },
    { ar: 'الراحة جزء من الخطة مش استثناء منها.', en: 'Rest is part of the plan, not an exception to it.' },
    { ar: 'كل مرة بتأجل، بتخبر نفسك إنك مش جاد. اعكسها.', en: 'Every delay tells you that you are not serious. Reverse it.' },
    { ar: 'اللي بيبان صغير النهاردة، هو الفرق بعد سنة.', en: 'What looks small today is the difference in a year.' }
  ];

  function dailyMessage(today) {
    var n = L.diffDays('2026-01-01', today);
    return MESSAGES[((n % MESSAGES.length) + MESSAGES.length) % MESSAGES.length];
  }

  function listCard(title, sub, items, addId, addAct, delAct, ph, emptyTitle, emptySub) {
    return '<div class="card"><div class="card-head"><div class="card-title">' + esc(title) + '</div>' +
      '<span class="card-sub">' + num(items.length) + '</span></div>' +
      '<div class="row" style="gap:8px;margin-bottom:10px">' +
      '<input class="input" id="' + addId + '" placeholder="' + esc(ph) + '" maxlength="140" style="flex:1">' +
      '<button class="btn primary" data-act="' + addAct + '">' + ico('plus', 15) + '</button></div>' +
      (items.length ? items.map(function (w) {
        return '<div class="win-row"><div style="min-width:0"><div class="small">' + esc(w.text) + '</div>' +
          '<div class="tiny dim">' + App.fmtShort(w.date) + '</div></div>' +
          '<button class="icon-btn danger" data-act="' + delAct + '" data-id="' + w.id + '">' + ico('trash', 14) + '</button></div>';
      }).join('') : emptyCard('sparkle', emptyTitle, emptySub)) +
      '</div>';
  }


  /* ---------------- motivation: message from real data + verified videos ---------------- */
  var VIDEOS = [
    { id: 'AbPM7kVnsXY', ch: 'تحفيز بالعربي', ar: 'مهما كنت متأخراً، ٣ دقايق كفيلة ترجّعك', en: 'However late you are, 3 minutes reset you' },
    { id: 'Dd4Ts7bS9Ko', ch: 'شغف النجاح', ar: 'تحفيزي للنجاح: إزاي تحقق التغيير', en: 'Motivation for success: making change happen' },
    { id: '68IcEa2BRC8', ch: 'Motiversity', ar: 'لا تستسلم — كوتش باين', en: 'NEVER GIVE UP — Coach Pain' },
    { id: '1bumPyvzCyo', ch: 'MotivationHub', ar: 'خطاب أرنولد شوارزنيجر', en: 'Arnold Schwarzenegger speech' }
  ];


  /* real time from the task timer (last N days of timeLog entries) */
  function trackedTime(tasks, days) {
    var from = L.seriesDays(days || 7, L.todayKey())[0];
    var mins = 0, count = 0, per = {};
    (tasks || []).forEach(function (t) {
      (t.timeLog || []).forEach(function (e) {
        var day = String(e.to || e.from || '').slice(0, 10);
        if (!day || day < from) return;
        mins += Number(e.min) || 0;
        count++;
        per[t.id] = (per[t.id] || 0) + (Number(e.min) || 0);
      });
    });
    return { min: mins, sessions: count, per: per };
  }

  function motivationLine(db) {
    var today = L.todayKey(), ws = db.profile.weekStart;
    var tasks = db.tasks || [];
    var weeks = L.weekSeries(tasks, today, 2, ws);
    var cur = weeks[weeks.length - 1] || { planned: 0, completion: 0 };
    var prev = weeks[weeks.length - 2] || { planned: 0, completion: 0 };
    var overdue = tasks.filter(function (t) { return L.isOpen(t) && t.date && t.date < today; }).length;
    var streak = L.streak(tasks, { today: today, weekStart: ws, habits: db.habits || [], reviews: db.reviews || {} });
    var deferred = tasks.filter(function (t) { return L.isOpen(t) && Number(t.deferCount) > 0; });
    var worst = deferred.sort(function (a, b) { return (b.deferCount || 0) - (a.deferCount || 0); })[0];

    if (!tasks.length) return { tone: 'dim', ar: 'لسه مفيش بيانات. سجّل مهمة واحدة النهاردة وابدأ — البداية أهم من الكمال.', en: 'No data yet. Log one task today and start.' };
    if (overdue >= 3) return { tone: 'warn', ar: 'فيه ' + num(overdue) + ' مهام متراكمة. مش محتاج تلحق كل حاجة النهاردة — اختار أصغر واحدة وخلّصها، والباقي هيسهل بعدها.', en: overdue + ' overdue tasks. Pick the smallest one and finish it.' };
    if (prev.planned >= 3 && cur.planned >= 3 && cur.completion <= prev.completion - 8) return { tone: 'warn', ar: 'التزامك نزل ' + num(Math.round(prev.completion - cur.completion)) + ' نقطة عن الأسبوع اللي فات. مش كارثة — يوم واحد منظّم بيرجّع الإيقاع.', en: 'Your follow-through dropped ' + Math.round(prev.completion - cur.completion) + ' points vs last week. One organised day brings it back.' };
    if (prev.planned >= 3 && cur.planned >= 3 && cur.completion >= prev.completion + 8) return { tone: 'gold', ar: 'أحسن من الأسبوع اللي فات بـ ' + num(Math.round(cur.completion - prev.completion)) + ' نقطة. ده مش حظ، ده إيقاع — حافظ عليه.', en: 'Up ' + Math.round(cur.completion - prev.completion) + ' points on last week. Keep the rhythm.' };
    if (worst && worst.deferCount >= 3) return { tone: 'warn', ar: '«' + worst.title + '» اتأجلت ' + num(worst.deferCount) + ' مرات. يا إما تقسّمها لحاجة أصغر، يا إما تشيلها من قائمتك — التأجيل المتكرر بيتعب أكتر من التنفيذ.', en: '"' + worst.title + '" has been deferred ' + worst.deferCount + ' times. Split it or drop it.' };
    if (streak >= 3) return { tone: 'gold', ar: 'سلسلة ' + num(streak) + ' يوم ورا بعض. كمّل النهاردة كمان عشان السلسلة متتقطعش.', en: streak + ' day streak. Keep it alive today.' };
    if (cur.planned && cur.completion >= 70) return { tone: 'gold', ar: 'خلّصت ' + num(Math.round(cur.completion)) + '% من مهام الأسبوع. تمام — راجع اللي فاضل وحدد أهم حاجة بكرة.', en: 'You finished ' + Math.round(cur.completion) + '% this week. Review what is left.' };
    return { tone: 'dim', ar: 'اليوم صفحة جديدة. مهمة واحدة خلّصتها النهاردة أحسن من خطة كاملة مش هتتنفذ.', en: 'Today is a fresh page. One finished task beats a perfect plan.' };
  }

  function motivationCard(db) {
    var m = motivationLine(db);
    return '<div class="card motiv-card ' + (m.tone === 'gold' ? 'is-gold' : (m.tone === 'warn' ? 'is-warn' : '')) + '" style="margin-top:14px">' +
      '<div class="card-head"><div class="card-title">' + esc(T('كلمة من بياناتك')) + '</div>' +
      '<span class="card-sub">' + esc(T('مبنية على أداءك الفعلي')) + '</span></div>' +
      '<div class="small" style="line-height:1.9">' + esc(lang() === 'en' ? m.en : m.ar) + '</div></div>';
  }

  function videosCard() {
    return '<div class="card"><div class="card-head"><div class="card-title">' + esc(T('تحفيز')) + '</div>' +
      '<span class="card-sub">' + esc(T('فيديوهات قصيرة تفتح على يوتيوب')) + '</span></div>' +
      VIDEOS.map(function (v) {
        return '<a class="vid-row" href="https://www.youtube.com/watch?v=' + v.id + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="vid-ico">' + ico('sparkle', 16) + '</span>' +
          '<span class="vid-txt"><b>' + esc(lang() === 'en' ? v.en : v.ar) + '</b>' +
          '<span class="tiny dim">' + esc(v.ch) + '</span></span></a>';
      }).join('') +
      '</div>';
  }

  App.views.growth = function () {
    var db = state().db, today = L.todayKey(), ws = db.profile.weekStart;
    db.wins = db.wins || []; db.lessons = db.lessons || []; db.reflect = db.reflect || {};
    var msg = dailyMessage(today);
    var reflect = db.reflect[today] || {};
    var wkKey = L.weekStartKey(today, ws);
    var wk = db.weeks[wkKey] || {};
    var growth = wk.growth || {};
    var mk = L.monthKey(today);
    var mo = (db.months[mk] || {}).report || {};

    var wins = db.wins.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 12);
    var lessons = db.lessons.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 12);

    var msgCard = '<div class="card msg-card"><div class="tiny dim">' + App.fmtDate(today) + '</div>' +
      '<div class="msg-text">' + esc(lang() === 'en' ? msg.en : msg.ar) + '</div></div>';

    var reflectCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('تأمل النهاردة') + '</div>' +
      '<span class="card-sub" id="reflect-flag" style="opacity:.35;transition:opacity .3s">✓</span></div>' +
      '<div class="field" style="margin-bottom:10px"><label>' + T('إيه أحسن حاجة عملتها النهاردة؟') + '</label>' +
      '<textarea class="input" rows="2" data-live="reflect.' + today + '.q1" data-live-flag="reflect-flag" placeholder="' + esc(T('اكتب سطر')) + '">' + esc(reflect.q1 || '') + '</textarea></div>' +
      '<div class="field" style="margin-bottom:10px"><label>' + T('إيه اللي كان ممكن يكون أحسن؟') + '</label>' +
      '<textarea class="input" rows="2" data-live="reflect.' + today + '.q2" data-live-flag="reflect-flag" placeholder="' + esc(T('اكتب سطر')) + '">' + esc(reflect.q2 || '') + '</textarea></div>' +
      '<div class="field"><label>' + T('هتعمل إيه مختلف بكرة؟') + '</label>' +
      '<textarea class="input" rows="2" data-live="reflect.' + today + '.q3" data-live-flag="reflect-flag" placeholder="' + esc(T('اكتب سطر')) + '">' + esc(reflect.q3 || '') + '</textarea></div>' +
      '<div class="tiny dim" style="margin-top:8px">' + T('بيتحفظ لوحده وانت بتكتب.') + '</div></div>';

    var ratingRow = '<div class="seg" style="flex-wrap:wrap">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) {
        return '<button data-act="week-rating" data-val="' + n + '" class="' + (String(growth.rating) === String(n) ? 'is-on' : '') + '">' + num(n) + '</button>';
      }).join('') + '</div>';

    var weekCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('التقييم الأسبوعي') + '</div>' +
      '<span class="card-sub">' + T('أسبوع') + ' ' + App.fmtShort(wkKey) + '</span></div>' +
      '<div class="tiny dim" style="margin-bottom:6px">' + T('قيّم أسبوعك من ١٠') + '</div>' + ratingRow +
      '<div class="field" style="margin-top:12px;margin-bottom:10px"><label>' + T('إيه اللي مشي كويس؟') + '</label>' +
      '<textarea class="input" rows="2" data-live="weeks.' + wkKey + '.growth.good">' + esc(growth.good || '') + '</textarea></div>' +
      '<div class="field"><label>' + T('إيه اللي هتحسنه الأسبوع الجاي؟') + '</label>' +
      '<textarea class="input" rows="2" data-live="weeks.' + wkKey + '.growth.improve">' + esc(growth.improve || '') + '</textarea></div></div>';

    var monthCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('المراجعة الشهرية') + '</div>' +
      '<span class="card-sub">' + App.fmtMonth(mk) + '</span></div>' +
      '<div class="field" style="margin-bottom:10px"><label>' + T('أهم إنجاز في الشهر') + '</label>' +
      '<textarea class="input" rows="2" data-live="months.' + mk + '.report.wins">' + esc(mo.wins || '') + '</textarea></div>' +
      '<div class="field" style="margin-bottom:10px"><label>' + T('أهم درس') + '</label>' +
      '<textarea class="input" rows="2" data-live="months.' + mk + '.report.lessons">' + esc(mo.lessons || '') + '</textarea></div>' +
      '<div class="field"><label>' + T('تركيز الشهر الجاي') + '</label>' +
      '<textarea class="input" rows="2" data-live="months.' + mk + '.report.focus">' + esc(mo.focus || '') + '</textarea></div>' +
      '<div class="divider"></div>' +
      '<button class="btn" data-act="go" data-to="/report">' + ico('chart', 15) + T('افتح التقرير الشهري') + '</button></div>';

    return '<div class="page-head"><div><h1>' + T('مركز النمو') + '</h1>' +
      '<div class="page-sub">' + T('سجل صغير كل يوم، ومراجعة كل أسبوع وشهر') + '</div></div></div>' +
      '<div class="grid g-2">' +
      '<div class="stack">' + msgCard + reflectCard + '</div>' +
      '<div class="stack">' +
      listCard(T('دفتر الإنجازات'), '', wins, 'win-input', 'win-add', 'win-del', T('اكتب إنجاز'), T('لسه مفيش إنجازات مسجلة'), T('أول إنجاز تكتبه هيبان هنا.')) +
      listCard(T('دروس مستفادة'), '', lessons, 'lesson-input', 'lesson-add', 'lesson-del', T('اكتب درس'), T('لسه مفيش دروس'), T('الدرس اللي مش مكتوب بيتكرر.')) +
      '</div></div>' +
      '<div class="grid g-2" style="margin-top:14px">' + weekCard + monthCard + '</div>' +
      '<div style="margin-top:14px">' + videosCard() + '</div>';
  };

  /* ============================================================
     MONTHLY REPORT
     ============================================================ */
  App.views.report = function () {
    var db = state().db, today = L.todayKey(), ws = db.profile.weekStart;
    var mk = state().ui.reportMonth || L.monthKey(today);
    var r = L.monthReport(db, mk, today, { weekStart: ws });
    var isCurrent = mk === L.monthKey(today);
    var canNext = !isCurrent && mk < L.monthKey(today);

    var head = '<div class="page-head"><div><h1>' + T('التقرير الشهري') + '</h1>' +
      '<div class="page-sub">' + App.fmtMonth(mk) + '</div></div>' +
      '<div class="row" style="gap:6px">' +
      '<button class="icon-btn" data-act="report-month" data-dir="-1" title="' + esc(T('الشهر السابق')) + '">' + ico('right', 16) + '</button>' +
      '<button class="icon-btn" data-act="report-month" data-dir="1" title="' + esc(T('الشهر التالي')) + '"' + (canNext ? '' : ' disabled') + '>' + ico('left', 16) + '</button>' +
      '</div></div>';

    if (!r.planned && !r.wins.length && !r.lessons.length && !r.reviewDays) {
      return head + emptyCard('chart', T('الشهر ده لسه فاضي'), T('أول ما تسجل مهام أو مراجعات، التقرير هيتكوّن لوحده.'));
    }

    var kpis = '<div class="grid g-2 kpi-grid">' +
      kpi(T('مهام مخططة'), num(r.planned), num(r.activeDays) + ' ' + T('يوم فيه مهام'), false) +
      kpi(T('خلصت'), num(r.done), pct(r.completion) + ' ' + T('إنجاز'), true) +
      kpi(T('متوسط سكور الالتزام'), r.avgScore == null ? '—' : num(r.avgScore), T('على أيام الشهر'), false) +
      kpi(T('أيام مراجعة'), num(r.reviewDays), T('مراجعة يومية'), false) +
      '</div>';

    var timeCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('الوقت') + '</div></div>' +
      '<div class="row" style="gap:18px;flex-wrap:wrap">' +
      '<div><div class="kpi-label">' + T('مخطط') + '</div><div class="strong num">' + (r.plannedMin ? hours(r.plannedMin) : '—') + '</div></div>' +
      '<div><div class="kpi-label">' + T('فعلي') + '</div><div class="strong num">' + (r.actualMin ? hours(r.actualMin) : '—') + '</div></div>' +
      '<div><div class="kpi-label">' + T('أفضل أسبوع') + '</div><div class="strong num">' + (r.bestWeek ? pct(r.bestWeek.completion) : '—') + '</div>' +
      (r.bestWeek ? '<div class="tiny dim">' + App.fmtShort(r.bestWeek.key) + '</div>' : '') + '</div>' +
      '</div></div>';

    var habsCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('العادات') + '</div></div>' +
      (r.habits.length ? r.habits.map(function (h) {
        return '<div class="wd-row"><div class="wd-name">' + esc(h.title) + '</div>' +
          '<div class="bar" style="flex:1"><i style="width:' + h.consistency + '%"></i></div>' +
          '<div class="tiny num" style="min-width:44px;text-align:end">' + h.consistency + '%</div></div>';
      }).join('') : '<div class="dim small">' + T('مفيش عادات مسجلة.') + '</div>') +
      '</div>';

    var goalsCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('الأهداف') + '</div></div>' +
      (r.goals.length ? r.goals.map(function (g) {
        return '<div class="wd-row"><div class="wd-name">' + esc(g.title) + '</div>' +
          '<div class="bar" style="flex:1"><i style="width:' + g.progress + '%"></i></div>' +
          '<div class="tiny num" style="min-width:44px;text-align:end">' + g.progress + '%</div></div>';
      }).join('') : '<div class="dim small">' + T('مفيش أهداف مسجلة.') + '</div>') +
      '</div>';

    var winsCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('إنجازات الشهر') + '</div>' +
      '<span class="card-sub">' + num(r.wins.length) + '</span></div>' +
      (r.wins.length ? r.wins.map(function (w) {
        return '<div class="win-row"><div><div class="small">' + esc(w.text) + '</div><div class="tiny dim">' + App.fmtShort(w.date) + '</div></div></div>';
      }).join('') : '<div class="dim small">' + T('مفيش إنجازات مكتوبة الشهر ده.') + '</div>') +
      '</div>';

    var lessonsCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('دروس الشهر') + '</div>' +
      '<span class="card-sub">' + num(r.lessons.length) + '</span></div>' +
      (r.lessons.length ? r.lessons.map(function (w) {
        return '<div class="win-row"><div><div class="small">' + esc(w.text) + '</div><div class="tiny dim">' + App.fmtShort(w.date) + '</div></div></div>';
      }).join('') : '<div class="dim small">' + T('مفيش دروس مكتوبة الشهر ده.') + '</div>') +
      '</div>';

    var notes = r.saved || {};
    var notesCard = '<div class="card"><div class="card-head"><div class="card-title">' + T('ملاحظات الشهر') + '</div></div>' +
      '<div class="field" style="margin-bottom:10px"><label>' + T('أهم إنجاز في الشهر') + '</label>' +
      '<textarea class="input" rows="2" data-live="months.' + mk + '.report.wins">' + esc(notes.wins || '') + '</textarea></div>' +
      '<div class="field" style="margin-bottom:10px"><label>' + T('أهم درس') + '</label>' +
      '<textarea class="input" rows="2" data-live="months.' + mk + '.report.lessons">' + esc(notes.lessons || '') + '</textarea></div>' +
      '<div class="field"><label>' + T('تركيز الشهر الجاي') + '</label>' +
      '<textarea class="input" rows="2" data-live="months.' + mk + '.report.focus">' + esc(notes.focus || '') + '</textarea></div>' +
      '<div class="divider"></div>' +
      '<button class="btn primary" data-act="report-export" data-mk="' + mk + '">' + ico('download', 15) + T('تصدير التقرير') + '</button>' +
      '</div>';

    return head + kpis +
      '<div class="grid g-2" style="margin-top:14px">' + timeCard + notesCard + '</div>' +
      '<div class="grid g-2" style="margin-top:14px">' + habsCard + goalsCard + '</div>' +
      '<div class="grid g-2" style="margin-top:14px">' + winsCard + lessonsCard + '</div>';
  };

  /* ============================================================
     ACTIONS
     ============================================================ */
  function rerender() { App.render(); }

  App.actions['win-add'] = function () {
    var el = document.getElementById('win-input');
    var v = el ? String(el.value || '').trim() : '';
    if (!v) return;
    var db = state().db;
    db.wins = db.wins || [];
    db.wins.push({ id: L.uid('w'), date: L.todayKey(), text: v });
    App.save({ silent: true });
    rerender();
    App.toast(T('اتسجل في دفتر الإنجازات'));
  };
  App.actions['win-del'] = function (el) {
    var db = state().db, id = el.dataset.id;
    db.wins = (db.wins || []).filter(function (w) { return w.id !== id; });
    App.save({ silent: true });
    rerender();
  };
  App.actions['lesson-add'] = function () {
    var el = document.getElementById('lesson-input');
    var v = el ? String(el.value || '').trim() : '';
    if (!v) return;
    var db = state().db;
    db.lessons = db.lessons || [];
    db.lessons.push({ id: L.uid('l'), date: L.todayKey(), text: v });
    App.save({ silent: true });
    rerender();
    App.toast(T('اتسجل الدرس'));
  };
  App.actions['lesson-del'] = function (el) {
    var db = state().db, id = el.dataset.id;
    db.lessons = (db.lessons || []).filter(function (l) { return l.id !== id; });
    App.save({ silent: true });
    rerender();
  };
  App.actions['week-rating'] = function (el) {
    var db = state().db, ws = db.profile.weekStart;
    var k = L.weekStartKey(L.todayKey(), ws);
    db.weeks[k] = db.weeks[k] || {};
    db.weeks[k].growth = db.weeks[k].growth || {};
    db.weeks[k].growth.rating = Number(el.dataset.val) || null;
    App.save({ silent: true });
    rerender();
  };
  App.actions['report-month'] = function (el) {
    var ui = state().ui;
    var cur = ui.reportMonth || L.monthKey(L.todayKey());
    var next = L.addMonths(cur, Number(el.dataset.dir) || -1);
    if (next > L.monthKey(L.todayKey())) return;
    ui.reportMonth = next;
    rerender();
  };
  App.actions['ins-open-task'] = function (el) {
    var id = el.dataset.id;
    if (App.openTaskEditor) App.openTaskEditor(id);
    else { App.go('/tasks'); }
  };
  App.actions['report-export'] = function (el) {
    var db = state().db, mk = el.dataset.mk || L.monthKey(L.todayKey());
    var r = L.monthReport(db, mk, L.todayKey(), { weekStart: db.profile.weekStart });
    var lines = [];
    lines.push('LifeMax — ' + T('التقرير الشهري') + ' ' + App.fmtMonth(mk));
    lines.push('');
    lines.push(T('مهام مخططة') + ': ' + r.planned);
    lines.push(T('خلصت') + ': ' + r.done + ' (' + r.completion + '%)');
    lines.push(T('مخطط') + ': ' + L.fmtDuration(r.plannedMin) + ' · ' + T('فعلي') + ': ' + L.fmtDuration(r.actualMin));
    lines.push(T('متوسط سكور الالتزام') + ': ' + (r.avgScore == null ? '—' : r.avgScore));
    lines.push(T('أيام مراجعة') + ': ' + r.reviewDays);
    if (r.bestWeek) lines.push(T('أفضل أسبوع') + ': ' + r.bestWeek.key + ' (' + r.bestWeek.completion + '%)');
    lines.push('');
    lines.push(T('العادات') + ':');
    r.habits.forEach(function (h) { lines.push('- ' + h.title + ': ' + h.consistency + '%'); });
    lines.push('');
    lines.push(T('الأهداف') + ':');
    r.goals.forEach(function (g) { lines.push('- ' + g.title + ': ' + g.progress + '%'); });
    lines.push('');
    lines.push(T('إنجازات الشهر') + ':');
    r.wins.forEach(function (w) { lines.push('- ' + w.date + ' — ' + w.text); });
    lines.push('');
    lines.push(T('دروس الشهر') + ':');
    r.lessons.forEach(function (l) { lines.push('- ' + l.date + ' — ' + l.text); });
    var saved = ((db.months || {})[mk] || {}).report || {};
    ['wins', 'lessons', 'focus'].forEach(function (k) {
      if (saved[k]) { lines.push(''); lines.push(k === 'focus' ? T('تركيز الشهر الجاي') + ':' : (k === 'wins' ? T('أهم إنجاز في الشهر') + ':' : T('أهم درس') + ':')); lines.push(saved[k]); }
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'life-os-report-' + mk + '.txt';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    App.toast(T('التقرير اتصدّر'));
  };

  /* ---------------- "المزيد" hub ---------------- */
  var MORE_ITEMS = [
    { id: 'day', label: 'تخطيط اليوم', icon: 'calendar', sub: 'جدول اليوم بالساعات' },
    { id: 'week', label: 'الخطة الأسبوعية', icon: 'week', sub: 'هدف الأسبوع ومراجعته' },
    { id: 'month', label: 'الخطة الشهرية', icon: 'target', sub: 'أهداف الشهر والمراحل' },
    { id: 'goals', label: 'أهداف الحياة', icon: 'shield', sub: 'الأهداف الكبيرة وتقدمها' },
    { id: 'growth', label: 'مركز النمو', icon: 'sparkle', sub: 'انتصارات ودروس وتأمل يومي' },
    { id: 'report', label: 'التقرير الشهري', icon: 'doc', sub: 'ملخص الشهر وتصديره' },
    { id: 'review', label: 'المراجعة', icon: 'check', sub: 'مراجعة اليوم والأسبوع' },
    { id: 'assistant', label: 'المساعد', icon: 'sparkle', sub: 'اسأل عن يومك وبياناتك' },
    { id: 'settings', label: 'الإعدادات', icon: 'settings', sub: 'المظهر، النسخ الاحتياطي، القفل' }
  ];

  App.views.more = function () {
    var tiles = MORE_ITEMS.map(function (it) {
      return '<button class="more-tile" data-act="go" data-to="/' + it.id + '">' +
        '<span class="more-tile-ico">' + ico(it.icon, 20) + '</span>' +
        '<span class="more-tile-txt"><b>' + esc(T(it.label)) + '</b>' +
        '<span class="tiny dim">' + esc(T(it.sub)) + '</span></span>' +
        '</button>';
    }).join('');
    var up = App.reminders.upcoming(1);
    return '<div class="page-head"><div><h1>' + esc(T('كل الأقسام')) + '</h1>' +
      '<div class="dim small">' + esc(T('كل حاجة في التطبيق من مكان واحد.')) + '</div></div></div>' +
      (up.length ? '<div class="card" style="margin-top:12px"><div class="card-head"><div class="card-title">' + esc(T('تنبيهات قادمة')) + '</div></div>' +
        '<div class="list">' + up.slice(0, 3).map(function (it) {
          return '<div class="task" data-task-id="' + it.task.id + '"><div style="min-width:0">' +
            '<div class="task-title">' + esc(it.task.title) + '</div>' +
            '<div class="task-meta"><span class="chip gold">' + ico('bell', 12) + esc(it.task.reminder.at) + '</span></div></div></div>';
        }).join('') + '</div></div>' : '') +
      '<div class="more-tiles">' + tiles + '</div>';
  };


  /* ---------------- assistant (local, rule based, no server) ---------------- */
  function asstAnswer(q) {
    var db = state().db, today = L.todayKey(), ws = db.profile.weekStart;
    var tasks = db.tasks || [], open = tasks.filter(L.isOpen);
    var ql = App.toDigits(String(q || '')).toLowerCase();
    var todays = tasks.filter(function (t) { return t.date === today; });
    var overdue = open.filter(function (t) { return t.date && t.date < today; });
    var top = open.filter(function (t) { return t.priority === 'critical' || t.priority === 'high'; })
      .sort(function (a, b) { return (a.date || '9') < (b.date || '9') ? -1 : 1; })[0];
    var up = App.reminders.upcoming(1);

    function has() { for (var i = 0; i < arguments.length; i++) if (ql.indexOf(arguments[i]) >= 0) return true; return false; }

    if (!ql.trim()) return T('اكتب سؤالك الأول.');
    if (has('متأخر', 'متراكم', 'فايت', 'overdue'))
      return overdue.length
        ? T('عندك') + ' ' + num(overdue.length) + ' ' + T('مهمة متأخرة:') + ' ' + overdue.slice(0, 4).map(function (t) { return '«' + t.title + '»'; }).join('، ') + '. ' + T('ابدأ بأصغر واحدة.')
        : T('مفيش مهام متأخرة. تمام.');
    if (has('أهم', 'اهم', 'أول', 'ابدأ', 'top'))
      return top ? T('أهم حاجة عندك:') + ' «' + top.title + '»' + (top.start ? ' ' + T('الساعة') + ' ' + top.start : '') + (top.date ? ' · ' + App.fmtShort(top.date) : '') + '.'
        : T('مفيش مهام مفتوحة. تقدر تخطط بكرة.');
    if (has('عادات', 'عادة', 'habit')) {
      var hs = (db.habits || []).filter(function (h) { return h && !h.archived; });
      if (!hs.length) return T('لسه مفيش عادات مسجلة. ضيف عادة من صفحة العادات.');
      return T('عاداتك:') + ' ' + hs.map(function (h) {
        var c = L.habitConsistency(h, today, ws, 4);
        return h.title + ' (' + num(c) + '%)';
      }).join('، ') + '.';
    }
    if (has('التزام', 'سكور', 'score')) {
      var sc = L.discipline(tasks, today, { today: today, weekStart: ws, habits: db.habits || [], review: (db.reviews || {})[today] || null });
      return T('سكور الالتزام النهاردة') + ': ' + num(Math.round(sc && sc.score != null ? sc.score : 0)) + ' ' + T('من ١٠٠') + '.';
    }
    if (has('أسبوع', 'اسبوع', 'week')) {
      var w = L.weekSeries(tasks, today, 1, ws)[0] || { planned: 0, done: 0, completion: 0 };
      return w.planned ? T('الأسبوع ده:') + ' ' + num(w.done) + '/' + num(w.planned) + ' ' + T('مهمة') + ' (' + num(Math.round(w.completion)) + '%).'
        : T('لسه مفيش مهام متسجلة الأسبوع ده.');
    }
    if (has('تنبيه', 'تذكير', 'remind'))
      return up.length
        ? T('أقرب تنبيه:') + ' «' + up[0].task.title + '» ' + up[0].task.reminder.at + '.'
        : T('مفيش تنبيهات قريبة. تقدر تضيف تنبيه من محرر المهمة.');
    if (has('فاضل', 'متبقي', 'باقي', 'remaining'))
      return T('فاضل عندك') + ' ' + num(open.length) + ' ' + T('مهمة مفتوحة') + (todays.length ? '، ' + T('منهم') + ' ' + num(todays.filter(L.isOpen).length) + ' ' + T('النهاردة') : '') + '.';
    if (has('النهاردة', 'اليوم', 'today'))
      return todays.length
        ? T('النهاردة عندك') + ' ' + num(todays.length) + ' ' + T('مهمة') + '، ' + T('خلصت') + ' ' + num(todays.filter(function (t) { return t.status === 'done'; }).length) + '. ' + T('أولوياتك:') + ' ' + todays.filter(L.isOpen).slice(0, 3).map(function (t) { return '«' + t.title + '»'; }).join('، ')
        : T('مفيش مهام مسجلة النهاردة. تحب تضيف واحدة؟');
    if (has('تحفيز', 'motiv'))
      return motivationLine(db).ar;
    return T('مش فاهم السؤال ده لسه. جرّب: «النهاردة»، «متأخر»، «أهم حاجة»، «العادات»، «الالتزام»، «فاضل إيه»، «تنبيهاتي».');
  }

  function briefingCard() {
    var db = state().db, today = L.todayKey();
    var tasks = db.tasks || [];
    var todays = tasks.filter(function (t) { return t.date === today; });
    var done = todays.filter(function (t) { return t.status === 'done'; }).length;
    var overdue = tasks.filter(function (t) { return L.isOpen(t) && t.date && t.date < today; }).length;
    var up = App.reminders.upcoming(1);
    return '<div class="card"><div class="card-head"><div class="card-title">' + esc(T('ملخص النهاردة')) + '</div>' +
      '<span class="card-sub">' + esc(App.fmtDate(today)) + '</span></div>' +
      '<div class="small" style="line-height:2">' +
      (todays.length
        ? esc(T('عندك') + ' ' + num(todays.length) + ' ' + T('مهمة النهاردة، خلّصت') + ' ' + num(done) + '.')
        : esc(T('مفيش مهام مسجلة النهاردة.'))) + '<br>' +
      (overdue ? esc(T('وفيه') + ' ' + num(overdue) + ' ' + T('مهمة متأخرة محتاجة قرار.')) : esc(T('ومفيش حاجة متأخرة.'))) +
      (up.length ? '<br>' + esc(T('أقرب تنبيه') + ': ' + up[0].task.title + ' · ' + up[0].task.reminder.at) : '') +
      '</div></div>';
  }

  App.views.assistant = function () {
    var last = state().ui.asstLast || '';
    var q = state().ui.asstQ || '';
    return '<div class="page-head"><div><h1>' + esc(T('المساعد')) + '</h1>' +
      '<div class="page-sub">' + esc(T('بيجاوب من بياناتك على جهازك، من غير أي سيرفر')) + '</div></div></div>' +
      briefingCard() +
      suggestionsCard() +
      '<div class="card" style="margin-top:12px"><div class="card-head"><div class="card-title">' + esc(T('اسألني')) + '</div></div>' +
      '<div class="row" style="gap:8px">' +
      '<input class="input" id="asst-q" data-num="digits" style="flex:1" placeholder="' + esc(T('مثال: أهم حاجة النهاردة؟')) + '" value="' + esc(q) + '">' +
      '<button class="btn primary" data-act="asst-ask">' + esc(T('اسأل')) + '</button></div>' +
      '<label class="asst-search"><input type="checkbox" data-act="asst-search-toggle"' + ((state().ui.asstSearch === true) ? ' checked' : '') + '>' +
      '<span>' + esc(T('ابحث في النت')) + '</span></label>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">' +
      ['النهاردة', 'أهم حاجة', 'متأخر', 'فاضل إيه', 'العادات', 'الالتزام'].map(function (x) {
        return '<button class="btn sm ghost" data-act="asst-quick" data-q="' + esc(x) + '">' + esc(x) + '</button>';
      }).join('') + '</div>' +
      (state().ui.asstBusy ? '<div class="divider"></div><div class="small dim">' + esc(T('بيفكر…')) + '</div>' : '') +
      (last ? '<div class="divider"></div><div class="small" style="line-height:1.9;white-space:pre-wrap">' + esc(last) + '</div>' : '') +
      linksBlock() +
      (state().ui.asstSrc === 'ai' && state().ui.asstModel ? '<div class="tiny dim" style="margin-top:6px">' + esc(T('الموديل') + ': ' + state().ui.asstModel) + '</div>' : '') +
      '<div class="tiny dim" style="margin-top:8px">' + esc(state().ui.asstSrc === 'ai'
        ? T('الرد ده من المساعد الذكي، واللي اتبعت كان سؤالك بس — من غير أي أسماء أو أرقام من بياناتك.')
        : T('بيجاوب من بياناتك المحلية على الجهاز.')) + '</div>' +
      aiErrBox() +
      '</div>';
  };




  /* suggestions: computed locally, nothing sent until he taps one */
  function suggestions() {
    var db = state().db, today = L.todayKey(), ws = db.profile.weekStart;
    var tasks = db.tasks || [], open = tasks.filter(L.isOpen);
    var overdue = open.filter(function (t) { return t.date && t.date < today; });
    var score = (function () {
      try { var r = L.discipline(tasks, today, { today: today, weekStart: ws, habits: db.habits || [], review: (db.reviews || {})[today] || null }); return Math.round((r && r.score) || 0); } catch (e) { return null; }
    })();
    var weeks = (function () { try { return L.weekSeries(tasks, today, 2, ws); } catch (e) { return []; } })();
    var cur = weeks[weeks.length - 1] || null, prev = weeks[weeks.length - 2] || null;
    var stalledHabit = (db.habits || []).filter(function (h) {
      if (!h || h.archived) return false;
      try { return L.habitConsistency(h, today, ws, 2) === 0; } catch (e) { return false; }
    })[0];
    var studyGoal = (db.goals || []).filter(function (g) {
      return g && g.status !== 'archived' && g.category === 'learning' && !(Number(g.manualProgress) > 0) && !(g.milestones || []).some(function (m) { return m.done; });
    })[0];

    var out = [];
    if (overdue.length) out.push({ label: T('اعملي خطة النهاردة'), icon: 'calendar', ask: T('اعملي خطة عملية لليوم ترتب أولوياتي من غير ما أتشتت'), search: false });
    if (score != null && score < 50 && open.length) out.push({ label: T('نصايح لرفع الالتزام'), icon: 'chart', ask: T('اديني نصايح عملية أرفع بيها التزامي بمهامي اليوم'), search: false });
    if (cur && prev && prev.planned >= 3 && cur.planned >= 3 && cur.completion < prev.completion - 8) out.push({ label: T('فيديوهات تحفيز قصيرة'), icon: 'sparkle', ask: T('اقترح فيديوهات تحفيز قصيرة تساعدني أرجع للإيقاع'), search: true });
    if (stalledHabit) out.push({ label: T('رجّع عادة واقفة'), icon: 'flame', open: '/habits' });
    if (studyGoal) out.push({ label: T('فيديوهات تعليمية قصيرة'), icon: 'doc', ask: T('اقترح فيديوهات تعليمية قصيرة تساعدني أذاكر بتركيز'), search: true });
    if (!out.length) out.push({ label: T('ابدأ إزاي؟'), icon: 'check', ask: T('اديني خطوة واحدة أبدأ بيها دلوقتي'), search: false });
    return out.slice(0, 3);
  }

  function suggestionsCard() {
    var items = suggestions();
    return '<div class="card" style="margin-top:12px"><div class="card-head"><div class="card-title">' + esc(T('اقتراحات من بياناتك')) + '</div>' +
      '<span class="card-sub">' + esc(T('من غير ما يتبعت أي حاجة')) + '</span></div>' +
      items.map(function (it, i) {
        var attr = it.open ? 'data-act="go" data-to="' + it.open + '"' : 'data-act="asst-suggest" data-i="' + i + '"';
        return '<button class="vid-row sugg-row" ' + attr + '>' +
          '<span class="vid-ico">' + ico(it.icon, 16) + '</span>' +
          '<span class="vid-txt"><b>' + esc(it.label) + '</b>' +
          '<span class="tiny dim">' + esc(it.open ? T('افتح الصفحة') : T('اسأل المساعد')) + '</span></span></button>';
      }).join('') + '</div>';
  }

  function linksBlock() {
    var ui = state().ui, links = ui.asstLinks || [];
    if (!links.length) {
      if (ui.asstSearched && ui.asstSrc === 'ai') {
        var note = esc(ui.asstSearchRan
          ? T('بحث في النت ومرجّعش لينكات مفيدة للسؤال ده.')
          : T('الموديل مردش بنتايج بحث. دي فيديوهات محفوظة عندي وشغالة:'));
        var saved = looksForVideos(ui.asstQ) ? VIDEOS.slice(0, 3).map(function (v) {
          return '<a class="vid-row" href="https://www.youtube.com/watch?v=' + v.id + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="vid-ico">' + ico('sparkle', 16) + '</span>' +
            '<span class="vid-txt"><b>' + esc(lang() === 'en' ? v.en : v.ar) + '</b>' +
            '<span class="tiny dim">' + esc(v.ch) + '</span></span></a>';
        }).join('') : '';
        return '<div class="tiny dim" style="margin-top:8px">' + note + '</div>' + saved;
      }
      return '';
    }
    return '<div class="divider"></div><div class="tiny dim" style="margin-bottom:6px">' +
      esc(T('نتايج من النت')) + ' · ' + esc(num(links.length)) + '</div>' +
      links.map(function (l) {
        return '<a class="vid-row" href="' + esc(l.uri) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="vid-ico">' + ico('globe', 16) + '</span>' +
          '<span class="vid-txt"><b>' + esc(l.title) + '</b>' +
          '<span class="tiny dim">' + esc(l.host || '') + '</span></span></a>';
      }).join('');
  }

  function aiErrBox() {
    var e = state().ui.aiErr;
    if (!e) return '';
    var quota = e.status === 429 || e.status === 403;
    var head = quota
      ? T('خلصت الحصة المجانية للمفتاح النهاردة — بترجع ١٠ الصبح بتوقيت القاهرة')
      : T('فشل الاتصال بالموديل') + ': HTTP ' + (e.status || '—');
    var raw = 'HTTP ' + (e.status || '—') + ' · ' + (e.message || '—') + '\n' + T('الموديل') + ': ' + (e.model || '—') + '\nURL: ' + (e.url || '—');
    return '<div class="card" style="margin-top:10px;border-color:rgba(220,120,60,.5)">' +
      '<div class="card-head"><div class="card-title">' + esc(T('تفاصيل الخطأ')) + '</div>' +
      '<button class="btn sm ghost" data-act="ai-copy">' + esc(T('انسخ')) + '</button></div>' +
      '<div class="small" style="line-height:1.9">' + esc(head) + '</div>' +
      '<textarea class="input" id="ai-err-text" readonly rows="3" dir="ltr" style="font-size:10px;opacity:.75;margin-top:8px">' +
      esc(raw) + '</textarea>' +
      '</div>';
  }

  var VIDEO_WORDS = ['فيديو', 'فيديوهات', 'فديو', 'مقطع', 'مقاطع', 'يوتيوب', 'youtube', 'clip', 'video', 'كليب'];
  function looksForVideos(q) {
    var t = String(q || '').toLowerCase();
    return VIDEO_WORDS.some(function (w) { return t.indexOf(w) >= 0; });
  }

  function runAsk(q) {
    state().ui.asstQ = q;
    var ui = state().ui;
    if (!q || !String(q).trim()) { ui.asstLast = T('اكتب سؤالك الأول.'); ui.asstBusy = false; ui.asstSrc = 'local'; App.render(); return; }
    if (App.ai.ready()) {
      var search = ui.asstSearch === true || (ui.asstSearch == null && looksForVideos(q));
      ui.asstBusy = true; ui.asstLast = ''; ui.asstLinks = []; App.render();
      App.ai.ask(q, { search: search }).then(function (res) {
        ui.asstBusy = false; ui.asstSrc = 'ai'; ui.aiErr = null;
        ui.asstLast = res && res.text ? res.text : '';
        ui.asstLinks = (res && res.links) || [];
        ui.asstGrounded = !!(res && res.grounded);
        ui.asstSearched = search;
        ui.asstSearchRan = !!(res && res.searchRan);
        ui.asstModel = (res && res.model) || '';
        if (!ui.asstLast && !ui.asstLinks.length) ui.asstLast = T('مفيش نتيجة واضحة للسؤال ده.');
        App.render();
      }).catch(function (err) {
        ui.asstBusy = false; ui.asstSrc = 'local';
        ui.aiErr = { status: err.status || 0, message: err.message || '', url: err.url || '', model: err.model || '', quota: !!err.quota };
        ui.asstLast = asstAnswer(q) + '\n' + T('(الموديل مش متاح دلوقتي — جاوبت من بياناتك المحلية بس.)');
        ui.asstLinks = [];
        App.render();
      });
      return;
    }
    ui.asstBusy = false;
    ui.asstSrc = 'local';
    ui.asstLast = asstAnswer(q) + (App.ai.cfg().enabled && App.ai.cfg().key ? '\n' + T('(مفيش نت — جاوبت من بياناتك المحلية بس.)') : '');
    App.render();
  }

  App.actions['ai-copy'] = function () {
    var el = document.getElementById('ai-err-text');
    if (!el) return;
    el.removeAttribute('readonly'); el.select();
    try { document.execCommand('copy'); } catch (e) { }
    el.setAttribute('readonly', 'readonly');
    App.toast(T('اتنسخ'));
  };
  App.actions['asst-suggest'] = function (el) {
    var i = Number(el && el.dataset ? el.dataset.i : -1);
    var items = suggestions();
    var it = items[i];
    if (!it) return;
    state().ui.asstSearch = it.search ? true : false;
    state().ui.asstQ = it.ask || '';
    runAsk(it.ask || '');
  };
  App.actions['asst-search-toggle'] = function (el) {
    state().ui.asstSearch = !!(el && el.checked);
    App.render();
  };
  App.actions['asst-ask'] = function () {
    var el = document.getElementById('asst-q');
    runAsk(el ? el.value : '');
  };
  App.actions['asst-quick'] = function (el) { runAsk(el.dataset.q || ''); };

})();
