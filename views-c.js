/* ============================================================
   MY LIFE OS — views-c.js
   review, settings, task editor, actions, boot
   ============================================================ */
(function () {
  'use strict';
  var App = window.App, L = window.LOS;
  var T = App.T, esc = App.esc, ico = App.ico, num = App.num;
  var state = App.state;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------------- review ---------------- */
  var DAILY = [
    ['a1', 'ماذا أنجزت اليوم؟ (١)'],
    ['a2', 'ماذا أنجزت اليوم؟ (٢)'],
    ['a3', 'ماذا أنجزت اليوم؟ (٣)'],
    ['failed', 'ما لم تنجزه ولماذا؟'],
    ['distractions', 'ما الذي شتتك؟'],
    ['learned', 'ماذا تعلمت اليوم؟'],
    ['improve', 'ما الذي ستحسّنه غدًا؟']
  ];
  var WEEKLY = [
    ['wentWell', 'ما الذي سار جيدًا؟'],
    ['didntGo', 'ما الذي لم يسر جيدًا؟'],
    ['goalsAchieved', 'أي أهداف حققتها؟'],
    ['habitsNeed', 'أي عادات تحتاج تحسين؟'],
    ['priorities', 'أولويات الأسبوع القادم']
  ];
  var MONTHLY = [
    ['wentWell', 'ما الذي سار جيدًا؟'],
    ['didntGo', 'ما الذي لم يسر جيدًا؟'],
    ['goalsAchieved', 'أي أهداف حققتها؟'],
    ['habitsNeed', 'أي عادات تحتاج تحسين؟'],
    ['priorities', 'أولويات الأسبوع القادم']
  ];

  App.views.review = function () {
    var db = state.db, today = L.todayKey(), ws = db.profile.weekStart;
    var tab = state.ui.reviewTab || 'daily';
    if (!state.ui.reviewDay) state.ui.reviewDay = today;
    if (!state.ui.reviewWeek) state.ui.reviewWeek = L.weekStartKey(today, ws);
    if (!state.ui.reviewMonth) state.ui.reviewMonth = L.monthKey(today);

    var tabs = [['daily', 'يومي'], ['weekly', 'أسبوعي'], ['monthly', 'شهري']].map(function (t) {
      return '<button data-act="review-tab" data-val="' + t[0] + '" class="' + (tab === t[0] ? 'is-on' : '') + '">' + T(t[1]) + '</button>';
    }).join('');

    var body = '', head = '';
    if (tab === 'daily') {
      var d = state.ui.reviewDay;
      var r = db.reviews[d] || {};
      head = '<div class="row"><button class="icon-btn" data-act="review-day-move" data-val="-1">' + ico('right', 16) + '</button>' +
        '<b style="font-size:13.5px">' + esc(App.fmtDate(d)) + '</b>' +
        '<button class="icon-btn" data-act="review-day-move" data-val="1">' + ico('left', 16) + '</button>' +
        '<button class="btn sm ghost" data-act="review-day-today">' + T('اليوم') + '</button></div>';
      var ach = ['a1', 'a2', 'a3'].map(function (k, i) {
        return '<textarea class="input" rows="1" style="margin-top:' + (i ? '6px' : '0') + '" data-live="reviews.' + d + '.' + k + '" placeholder="' + esc(T('إنجاز')) + ' ' + num(i + 1) + '">' + esc(r[k] || '') + '</textarea>';
      }).join('');
      body = '<div class="review-q"><label>' + T('ماذا أنجزت اليوم؟ (٣ حاجات)') + '</label>' + ach + '</div>' +
        DAILY.slice(3).map(function (f) {
          return '<div class="review-q"><label>' + T(f[1]) + '</label>' +
            '<textarea class="input" rows="2" data-live="reviews.' + d + '.' + f[0] + '" placeholder="—">' + esc(r[f[0]] || '') + '</textarea></div>';
        }).join('');
    } else if (tab === 'weekly') {
      var wk = state.ui.reviewWeek;
      var w = App.weekObj(wk);
      var wr = w.obj.review || {};
      head = '<div class="row"><button class="icon-btn" data-act="review-week-move" data-val="-7">' + ico('right', 16) + '</button>' +
        '<b style="font-size:13.5px">' + esc(App.fmtShort(wk)) + ' — ' + esc(App.fmtShort(L.addDays(wk, 6))) + '</b>' +
        '<button class="icon-btn" data-act="review-week-move" data-val="7">' + ico('left', 16) + '</button>' +
        '<button class="btn sm ghost" data-act="review-week-today">' + T('هذا الأسبوع') + '</button></div>';
      body = WEEKLY.map(function (f) {
        return '<div class="review-q"><label>' + T(f[1]) + '</label>' +
          '<textarea class="input" rows="2" data-live="weeks.' + w.key + '.review.' + f[0] + '" placeholder="—">' + esc(wr[f[0]] || '') + '</textarea></div>';
      }).join('');
    } else {
      var mk = state.ui.reviewMonth;
      var m = App.monthObj(mk);
      head = '<div class="row"><button class="icon-btn" data-act="review-month-move" data-val="-1">' + ico('right', 16) + '</button>' +
        '<b style="font-size:13.5px">' + esc(App.fmtMonth(mk)) + '</b>' +
        '<button class="icon-btn" data-act="review-month-move" data-val="1">' + ico('left', 16) + '</button>' +
        '<button class="btn sm ghost" data-act="review-month-today">' + T('هذا الشهر') + '</button></div>';
      body = MONTHLY.map(function (f) {
        return '<div class="review-q"><label>' + T(f[1]) + '</label>' +
          '<textarea class="input" rows="2" data-live="months.' + mk + '.review.' + f[0] + '" placeholder="—">' + esc(m.review[f[0]] || '') + '</textarea></div>';
      }).join('');
    }

    return '<div class="page-head"><div><h1>' + T('المراجعة') + '</h1>' +
      '<div class="page-sub">' + T('الكتابة هي اللي بتحوّل اليوم لتجربة مستفادة') + '</div></div></div>' +
      '<div class="tabs">' + tabs + '</div>' +
      '<div class="card"><div class="card-head">' + head + '<span class="tiny dim">' + T('بيتحفظ تلقائيًا') + '</span></div>' +
      body + '</div>';
  };

  /* ---------------- settings ---------------- */
  App.views.settings = function () {
    var db = state.db, p = db.profile;
    var rem = (db.settings && db.settings.reminders) || { plan: '08:00', review: '21:30', week: '20:00', enabled: false };
    var ai = App.ai.cfg();
    var bytes = 0;
    try { bytes = new Blob([JSON.stringify(db)]).size; } catch (e) { bytes = JSON.stringify(db).length; }
    var kb = (bytes / 1024).toFixed(1);

    return '' +
      '<div class="page-head"><div><h1>' + T('الإعدادات') + '</h1>' +
      '<div class="page-sub">' + T('بياناتك على جهازك') + '</div></div></div>' +
      '<div class="grid g-2">' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('الحساب') + '</div></div>' +
      '<div class="field" style="margin-bottom:12px"><label>' + T('الاسم') + '</label>' +
      '<input class="input" data-live="profile.name" value="' + esc(p.name || '') + '" maxlength="40"></div>' +
      '<div class="field" style="margin-bottom:12px"><label>' + T('اللغة') + '</label>' +
      '<div class="seg"><button data-act="lang-set" data-val="ar" class="' + (p.lang !== 'en' ? 'is-on' : '') + '">العربية</button>' +
      '<button data-act="lang-set" data-val="en" class="' + (p.lang === 'en' ? 'is-on' : '') + '">English</button></div></div>' +
      '<div class="field"><label>' + T('بداية الأسبوع') + '</label>' +
      '<select class="input" data-live="profile.weekStart">' +
      '<option value="6"' + (String(p.weekStart) === '6' ? ' selected' : '') + '>' + T('السبت') + '</option>' +
      '<option value="0"' + (String(p.weekStart) === '0' ? ' selected' : '') + '>' + T('الأحد') + '</option>' +
      '<option value="1"' + (String(p.weekStart) === '1' ? ' selected' : '') + '>' + T('الاثنين') + '</option>' +
      '</select></div></div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('الأمان') + '</div></div>' +
      '<div class="small muted" style="margin-bottom:12px">' + T('الرمز بيقفل التطبيق على الجهاز ده. التطبيق مش بيبعت بياناتك لأي سيرفر.') + '</div>' +
      (p.passcode
        ? '<div class="row"><button class="btn" data-act="change-pass">' + ico('lock', 15) + T('تغيير الرمز') + '</button>' +
        '<button class="btn danger" data-act="remove-pass">' + T('إزالة الرمز') + '</button>' +
        '<button class="btn ghost" data-act="lock-now">' + T('قفل الآن') + '</button></div>'
        : '<button class="btn primary" data-act="change-pass">' + ico('lock', 15) + T('تعيين رمز') + '</button>') +
      '</div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('النسخة الاحتياطية والاستعادة') + '</div>' +
      '<span class="card-sub num" dir="ltr">' + kb + ' KB</span></div>' +
      '<div class="row" style="gap:14px;flex-wrap:wrap;margin-bottom:12px">' +
      '<div><div class="kpi-label">' + T('مهام') + '</div><div class="strong num">' + num((db.tasks || []).length) + '</div></div>' +
      '<div><div class="kpi-label">' + T('عادات') + '</div><div class="strong num">' + num((db.habits || []).length) + '</div></div>' +
      '<div><div class="kpi-label">' + T('أهداف') + '</div><div class="strong num">' + num((db.goals || []).length) + '</div></div>' +
      '<div><div class="kpi-label">' + T('مراجعات') + '</div><div class="strong num">' + num(Object.keys(db.reviews || {}).length) + '</div></div>' +
      '</div>' +
      '<div class="tiny dim" style="margin-bottom:10px">' +
      (db.meta && db.meta.lastBackup ? T('آخر نسخة احتياطية') + ': ' + esc(App.fmtDate(String(db.meta.lastBackup).slice(0, 10))) : T('ما عملتش نسخة احتياطية قبل كده')) +
      '</div>' +
      '<div class="row" style="gap:8px">' +
      '<button class="btn primary" data-act="export-json">' + ico('download', 15) + T('نسخة احتياطية') + '</button>' +
      '<button class="btn" data-act="import-json">' + ico('upload', 15) + T('استعادة من نسخة') + '</button>' +
      '<button class="btn" data-act="export-csv">' + ico('download', 15) + T('تصدير CSV') + '</button>' +
      '</div>' +
      '<div class="divider"></div>' +
      '<div class="small muted" style="line-height:1.9">' +
      T('النسخة الاحتياطية ملف فيه كل حاجة: المهام والخطط والأهداف والعادات والمراجعات. الاستعادة بتستبدل كل اللي على الجهاز — وهتشوف الأول إيه اللي في الملف وإيه اللي هيتغير قبل ما تأكد.') +
      '</div>' +
      '<div class="divider"></div>' +
      '<div class="tiny dim" style="margin-bottom:8px">' + T('التطبيق بيحدّث نفسه: لو نزلت نسخة جديدة هيظهرلك شريط «فيه نسخة جديدة» وتحدّث بضغطة، وبياناتك مش بتتأثر.') + '</div>' +
      '<button class="btn danger" data-act="reset-data">' + ico('trash', 15) + T('مسح كل البيانات') + '</button>' +
      '<input type="file" id="import-file" accept="application/json,.json" style="display:none">' +
      '</div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('المساعد الذكي (اختياري)') + '</div>' +
      '<span class="card-sub">' + (ai.enabled && ai.key ? T('مفعّل') : T('مقفول')) + '</span></div>' +
      '<div class="small muted" style="margin-bottom:10px">' + T('لو فعّلته وحطيت مفتاح Google AI Studio، سؤالك بس هو اللي بيتبعت للموديل — من غير أي أسماء مهام أو عادات أو تنبيهات، ومن غير أي أرقام من بياناتك. المفتاح بيتحفظ على جهازك بس. لو المفتاح مش موجود أو النت قطع، المساعد بيرجع يجاوب من بياناتك المحلية.') + '</div>' +
      '<div class="field" style="margin-bottom:10px"><label>' + T('مفتاح Google AI Studio') + '</label>' +
      '<input class="input" type="password" autocomplete="off" id="ai-key" value="' + esc(ai.key || '') + '" placeholder="' + esc(T('الصق المفتاح هنا')) + '"></div>' +
      '<div class="field" style="margin-bottom:10px"><label>' + T('الموديل') + '</label>' +
      '<input class="input" id="ai-model" value="' + esc(ai.model || 'gemini-3.5-flash-lite') + '"></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' +
      '<button class="btn ' + (ai.enabled ? 'danger' : 'primary') + ' sm" data-act="ai-toggle">' + (ai.enabled ? T('اقفل المساعد الذكي') : T('فعّل المساعد الذكي')) + '</button>' +
      '<button class="btn sm" data-act="ai-save">' + T('حفظ المفتاح') + '</button>' +
      '<button class="btn sm ghost" data-act="ai-clear">' + T('مسح المفتاح') + '</button>' +
      '</div>' +
      '<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">' +
      '<button class="btn sm ghost" data-act="ai-test">' + T('اختبر الاتصال') + '</button>' +
      '</div>' +
      '<div class="divider"></div>' +
      '<div class="tiny dim" dir="ltr" style="text-align:start;word-break:break-all">' + esc('POST ' + App.ai.endpoint(ai.model)) + '</div>' +
      '<div class="tiny dim" dir="ltr" style="text-align:start;margin-top:4px">' + esc('x-goog-api-key: <المفتاح> · Content-Type: application/json') + '</div>' +
      '<div id="ai-test-out" class="small" style="margin-top:8px;white-space:pre-wrap">' +
      esc(state.ui.aiTest || '') + '</div>' +
      '<div class="tiny dim" style="margin-top:8px">' + esc(T('اللي بيتبعت بالظبط: نص سؤالك بس. مفيش أسماء مهام ولا عادات ولا تنبيهات ولا مواعيد ولا أي أرقام من بياناتك، ومفيش ملاحظاتك ولا نسختك الاحتياطية.')) + '</div>' +
      '</div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('تذكيرات ثابتة') + '</div>' +
      '<span class="card-sub">' + (rem.enabled ? T('مفعّلة') : T('مقفولة')) + '</span></div>' +
      '<div class="small muted" style="margin-bottom:10px">' + T('تذكيرات يومية بمواعيد تظبطها إنت: تخطيط اليوم قبل ما تبدأ، ومراجعة اليوم في آخره، ومراجعة الأسبوع أول يوم في أسبوعك.') + '</div>' +
      '<button class="btn ' + (rem.enabled ? 'danger' : 'primary') + ' sm" data-act="rem-enabled" style="margin-bottom:12px">' +
      (rem.enabled ? T('قفل التذكيرات') : T('فعّل التذكيرات')) + '</button>' +
      '<div class="grid g-3" style="gap:8px">' +
      '<div class="field"><label>' + T('تخطيط اليوم') + '</label><input class="input" type="time" data-live="settings.reminders.plan" value="' + esc(rem.plan || '08:00') + '"></div>' +
      '<div class="field"><label>' + T('مراجعة اليوم') + '</label><input class="input" type="time" data-live="settings.reminders.review" value="' + esc(rem.review || '21:30') + '"></div>' +
      '<div class="field"><label>' + T('مراجعة الأسبوع') + '</label><input class="input" type="time" data-live="settings.reminders.week" value="' + esc(rem.week || '20:00') + '"></div>' +
      '</div>' +
      '<div class="tiny dim" style="margin-top:8px">' + esc(App.reminders.notifyState() === 'granted'
        ? 'التذكيرات هتوصلك كإشعار على الموبايل، وكمان جوه التطبيق أول ما تفتحه.'
        : 'الإشعارات مش مفعّلة، فهنبهك جوه التطبيق أول ما تفتحه. تقدر تسمح بالإشعارات من إعدادات الآيفون.') + '</div>' +
      '</div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('المظهر') + '</div>' +
      '<span class="card-sub">' + T('بيتحفظ على الجهاز') + '</span></div>' +
      '<div class="seg"><button data-act="theme-set" data-val="auto" class="' + (App.theme.choice() === 'auto' ? 'is-on' : '') + '">' + T('تلقائي') + '</button>' +
      '<button data-act="theme-set" data-val="dark" class="' + (App.theme.choice() === 'dark' ? 'is-on' : '') + '">' + T('داكن') + '</button>' +
      '<button data-act="theme-set" data-val="light" class="' + (App.theme.choice() === 'light' ? 'is-on' : '') + '">' + T('فاتح') + '</button></div>' +
      '<div class="tiny dim" style="margin-top:10px;line-height:1.9">' + T('«تلقائي» بيمشي على إعداد الآيفون. الاختيار اليدوي بيتحفظ ويفضل زي ما هو.') + '</div>' +
      '</div>' +

      '<div class="card"><div class="card-head"><div class="card-title">' + T('حول') + '</div>' +
      '<span class="card-sub num" dir="ltr">v' + esc(App.version) + '</span></div>' +
      '<div class="small muted" style="line-height:1.9">' + T('LifeMax نسخة أولى شغالة على جهازك: مهام، تخطيط يومي وأسبوعي وشهري، أهداف شهرية، سكور التزام، ومراجعات.') + '</div>' +
      '<div class="divider"></div>' +
      '<div class="tiny dim" style="line-height:1.9">' +
      '<b class="gold">' + T('المرحلة التانية') + ':</b> ' + T('العادات وسلسلتها، وأهداف الحياة بالتصنيفات الستة.') + '<br>' +
      '<b class="gold">' + T('المرحلة التالتة') + ':</b> ' + T('تحليلات أعمق وتقارير شهرية.') + '<br>' +
      '<b class="gold">' + T('المرحلة الرابعة') + ':</b> ' + T('تنبيهات ومساعد شخصي.') +
      '</div>' +
      '<div class="divider"></div>' +
      '<div class="tiny dim">' + T('للحساب على أكتر من جهاز: التحويل لسيرفر جاهز في الخطة، ومحتاج حساب استضافة وداتابيز.') + '</div>' +
      '</div>' +

      '</div>';
  };

  function REM_LEAD_CUSTOM(t) {
    if (!t || !t.reminder) return false;
    var lead = Number(t.reminder.lead) || 0;
    return App.reminders.leads.indexOf(lead) === -1;
  }
  function REM_HINT() {
    var st = App.reminders.notifyState();
    if (st === 'granted') return 'الإشعار هيوصلك حتى لو التطبيق مقفول (لازم يكون متضاف على الشاشة الرئيسية).';
    if (st === 'denied') return 'الإشعارات مقفولة من إعدادات الآيفون، فهنبّهك جوه التطبيق أول ما تفتحه. تقدر تفتحها من Settings ← LifeMax ← Notifications.';
    if (st === 'unsupported') return 'المتصفح ده مش بيدعم الإشعارات، فهنبّهك جوه التطبيق أول ما تفتحه.';
    return 'أول ما تحفظ، هنطلب إذن الإشعارات. لو رفضت، هنبّهك جوه التطبيق أول ما تفتحه.';
  }

  /* ---------------- task editor ---------------- */
  function openEditor(task, defaults) {
    var db = state.db;
    var t = task || {
      id: null, title: '', category: 'work', priority: 'medium',
      date: (defaults && defaults.date) || L.todayKey(), start: '', end: '',
      estimateMin: '', actualMin: '', deadline: '', notes: '', status: 'todo', subtasks: []
    };
    var mk = L.monthKey(t.date || L.todayKey());
    var repRule = App.recur.rule(t) || { type: 'none', days: [] };
    var repDays = (repRule.type === 'weekdays' && repRule.days.length) ? repRule.days : [L.weekdayOf(t.date || L.todayKey())];
    var repOptions = ['none', 'daily', 'weekly', 'monthly', 'weekdays'].map(function (k) {
      return '<option value="' + k + '"' + (repRule.type === k ? ' selected' : '') + '>' + esc(T(App.recur.TYPES[k])) + '</option>';
    }).join('');
    var goals = (db.months[mk] && db.months[mk].goals) || [];
    var lifeGoals = (db.goals || []).filter(function (g) { return g.status !== 'archived'; });
    var opts = function (map, val) {
      return Object.keys(map).map(function (k) {
        return '<option value="' + k + '"' + (val === k ? ' selected' : '') + '>' + esc(T(map[k])) + '</option>';
      }).join('');
    };
    var subs = (t.subtasks || []).map(function (s) {
      return '<div class="sub-row row" style="gap:6px;margin-bottom:6px" data-sid="' + s.id + '">' +
        '<input type="checkbox" class="sub-done"' + (s.done ? ' checked' : '') + '>' +
        '<input class="input sub-title" style="flex:1" value="' + esc(s.title) + '">' +
        '<button type="button" class="icon-btn danger" data-act="del-sub-row">' + ico('x', 14) + '</button></div>';
    }).join('');

    var html = '<form id="task-form">' +
      '<div class="modal-head"><h3>' + (t.id ? T('تعديل المهمة') : T('مهمة جديدة')) + '</h3>' +
      '<button type="button" class="icon-btn" data-act="close-modal">' + ico('x', 16) + '</button></div>' +
      '<div class="form-grid">' +
      '<div class="field full"><label>' + T('العنوان') + '</label>' +
      '<input class="input" name="title" required maxlength="160" value="' + esc(t.title) + '" placeholder="' + esc(T('مهمة جديدة')) + '"></div>' +
      '<div class="field"><label>' + T('التصنيف') + '</label><select class="input" name="category">' + opts({
        work: 'عمل', study: 'دراسة', health: 'صحة', family: 'عائلة', personal: 'شخصي', finance: 'مالي', training: 'تدريب'
      }, t.category) + '</select></div>' +
      '<div class="field"><label>' + T('الأولوية') + '</label><select class="input" name="priority">' + opts({
        critical: 'حرجة', high: 'عالية', medium: 'متوسطة', low: 'منخفضة'
      }, t.priority) + '</select></div>' +
      '<div class="field"><label>' + T('التاريخ') + '</label><input class="input" type="date" name="date" value="' + esc(t.date || '') + '" required></div>' +
      '<div class="field"><label>' + T('الحالة') + '</label><select class="input" name="status">' + opts({
        todo: 'قيد التنفيذ', done: 'مكتمل', partial: 'جزئية', postponed: 'مؤجلة', missed: 'فائتة'
      }, t.status) + '</select></div>' +
      '<div class="field"><label>' + T('البداية') + '</label><input class="input" type="time" name="start" value="' + esc(t.start || '') + '"></div>' +
      '<div class="field"><label>' + T('النهاية') + '</label><input class="input" type="time" name="end" value="' + esc(t.end || '') + '"></div>' +
      '<div class="field"><label>' + T('المدة المتوقعة (دقيقة)') + '</label><input class="input" type="text" inputmode="numeric" data-num="int" min="0" step="5" name="estimateMin" value="' + esc(t.estimateMin || '') + '"></div>' +
      '<div class="field full"><label>' + T('المؤقت') + '</label>' +
      '<div class="row" style="gap:8px;align-items:center">' +
      ((t.id && App.timer.running() && App.timer.running().taskId === t.id)
        ? '<button type="button" class="btn danger sm" data-act="timer-toggle" data-id="' + t.id + '">' + ico('pause', 14) + T('وقّف المؤقت') + '</button>' +
          '<span class="chip gold" data-timer-live>' + App.dur(0) + '</span>'
        : (t.id ? '<button type="button" class="btn sm" data-act="timer-toggle" data-id="' + t.id + '">' + ico('play', 14) + T('ابدأ المؤقت') + '</button>' : '')) +
      '<span class="tiny dim">' + esc(T('الوقت بيتحسب حتى لو قفلت التطبيق، وبيتضاف على الوقت الفعلي.')) + '</span>' +
      '</div></div>' +
      '<div class="field"><label>' + T('الوقت الفعلي (دقيقة)') + '</label><input class="input" type="text" inputmode="numeric" data-num="int" min="0" step="5" name="actualMin" value="' + esc(t.actualMin || '') + '"></div>' +
      '<div class="field"><label>' + T('الموعد النهائي') + '</label><input class="input" type="date" name="deadline" value="' + esc(t.deadline || '') + '"></div>' +
      '<div class="field full"><label>' + T('التكرار') + '</label>' +
      '<select class="input" name="repeatType">' + repOptions + '</select>' +
      '<div class="rep-days" id="rep-days" style="display:' + (repRule.type === 'weekdays' ? 'flex' : 'none') + '">' +
      App.recur.WEEK.map(function (d) {
        return '<label class="rep-day"><input type="checkbox" name="repDays" value="' + d + '"' + (repDays.indexOf(d) >= 0 ? ' checked' : '') + '>' +
          '<span>' + esc(T(App.recur.DAY_NAMES[d])) + '</span></label>';
      }).join('') + '</div>' +
      '<div class="tiny dim" style="margin-top:2px">' + esc(T('المهمة المتكررة بترجع لوحدها في ميعادها الجاي أول ما تعلّم عليها خلصت.')) + '</div>' +
      '</div>' +
      (goals.length ? '<div class="field"><label>' + T('مرتبط بهدف الشهر') + '</label><select class="input" name="goalId">' +
        '<option value="">' + T('بدون') + '</option>' + goals.map(function (g) {
          return '<option value="' + g.id + '"' + (t.goalId === g.id ? ' selected' : '') + '>' + esc(g.title) + '</option>';
        }).join('') + '</select></div>' : '') +
      (lifeGoals.length ? '<div class="field"><label>' + T('مرتبط بهدف الحياة') + '</label><select class="input" name="lifeGoalId">' +
        '<option value="">' + T('بدون') + '</option>' + lifeGoals.map(function (g) {
          return '<option value="' + g.id + '"' + (t.lifeGoalId === g.id ? ' selected' : '') + '>' + esc(g.title) + '</option>';
        }).join('') + '</select></div>' : '') +
      '<div class="field full"><label>' + T('تنبيه للمهمة') + '</label>' +
      '<div class="rem-box">' +
      '<label class="rem-toggle"><input type="checkbox" name="remOn"' + (t.reminder && t.reminder.at ? ' checked' : '') + '><span>' + T('فعّل تنبيه') + '</span></label>' +
      '<div class="rem-fields">' +
      '<div class="field"><label>' + T('وقت التنبيه') + '</label><input class="input" type="time" name="remAt" value="' + esc((t.reminder && t.reminder.at) || t.start || '09:00') + '"></div>' +
      '<div class="field"><label>' + T('قبل الموعد بـ') + '</label><select class="input" name="remLead">' +
      [['0', 'في نفس الوقت'], ['10', '١٠ دقايق'], ['30', 'نص ساعة'], ['60', 'ساعة'], ['1440', 'يوم'], ['-1', 'مخصص']].map(function (o) {
        var cur = t.reminder ? Number(t.reminder.lead) || 0 : 30;
        var sel = (o[0] === '-1') ? (REM_LEAD_CUSTOM(t) ? ' selected' : '') : (cur === Number(o[0]) ? ' selected' : '');
        return '<option value="' + o[0] + '"' + sel + '>' + T(o[1]) + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>' + T('دقايق مخصصة') + '</label><input class="input" type="text" inputmode="numeric" data-num="int" min="0" step="5" name="remCustom" value="' + esc(REM_LEAD_CUSTOM(t) ? String(t.reminder.lead) : '') + '"></div>' +
      '</div>' +
      '<div class="tiny dim" style="margin-top:6px">' + esc(REM_HINT()) + '</div>' +
      '</div>' +
      '<div class="field full"><label>' + T('ملاحظات') + '</label><textarea class="input" name="notes" rows="2">' + esc(t.notes || '') + '</textarea></div>' +
      '<div class="field full"><label>' + T('مهام فرعية') + '</label><div id="sub-list">' + subs + '</div>' +
      '<button type="button" class="btn sm ghost" data-act="add-sub-row" style="align-self:flex-start">' + ico('plus', 14) + T('إضافة') + '</button></div>' +
      '</div>' +
      '<div class="modal-foot">' +
      '<button class="btn primary" type="submit">' + T('حفظ') + '</button>' +
      '<button class="btn ghost" type="button" data-act="close-modal">' + T('إلغاء') + '</button>' +
      (t.id ? '<button class="btn danger" type="button" data-act="del-task" data-id="' + t.id + '">' + T('حذف') + '</button>' : '') +
      '</div></form>';

    state.ui.editor = { id: t.id };
    App.openModal(html);
    var form = $('#task-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      saveTaskFromForm(form, t);
    });
    var repSel = form.querySelector('[name="repeatType"]');
    var repBox = $('#rep-days', form);
    function syncRep() {
      if (repBox) repBox.style.display = (repSel && repSel.value === 'weekdays') ? 'flex' : 'none';
    }
    if (repSel) { repSel.addEventListener('change', syncRep); syncRep(); }
  }
  App.openEditor = openEditor;

  function saveTaskFromForm(form, original) {
    var fd = new FormData(form);
    var subs = $$('.sub-row', form).map(function (row, i) {
      var titleEl = $('.sub-title', row);
      return {
        id: row.dataset.sid || L.uid('s'),
        title: (titleEl ? titleEl.value : '').trim(),
        done: !!($('.sub-done', row) || {}).checked
      };
    }).filter(function (s) { return s.title; });

    var data = {
      title: String(fd.get('title') || '').trim(),
      category: fd.get('category') || 'work',
      priority: fd.get('priority') || 'medium',
      date: fd.get('date') || L.todayKey(),
      status: fd.get('status') || 'todo',
      start: fd.get('start') || '',
      end: fd.get('end') || '',
      estimateMin: App.toNum(fd.get('estimateMin')),
      actualMin: App.toNum(fd.get('actualMin')),
      deadline: fd.get('deadline') || '',
      notes: String(fd.get('notes') || ''),
      goalId: fd.get('goalId') || '',
      lifeGoalId: fd.get('lifeGoalId') || '',
      subtasks: subs,
      updatedAt: App.isoNow()
    };
    var repType = String(fd.get('repeatType') || 'none');
    if (!App.recur.TYPES[repType] || repType === 'none') repType = 'none';
    var repPicked = $$('[name="repDays"]', form).filter(function (c) { return c.checked; })
      .map(function (c) { return Number(c.value); })
      .filter(function (d) { return d >= 0 && d <= 6; });
    if (repType === 'weekdays' && !repPicked.length) repPicked = [L.weekdayOf(data.date || L.todayKey())];
    data.repeat = null;
    if (repType !== 'none') {
      data.repeat = { type: repType, days: repType === 'weekdays' ? repPicked : [] };
      if (repType === 'monthly') data.repeat.anchorDay = Number(String(data.date).slice(8, 10)) || null;
      else if (original && original.repeat && Number(original.repeat.anchorDay)) data.repeat.anchorDay = Number(original.repeat.anchorDay);
      data.seriesId = (original && (original.seriesId || original.id)) || null;
    }
    var remOn = !!(form.querySelector('[name="remOn"]') || {}).checked;
    var leadSel = Number((form.querySelector('[name="remLead"]') || {}).value);
    var lead = leadSel === -1 ? Math.max(0, App.toNum((form.querySelector('[name="remCustom"]') || {}).value)) : (leadSel || 0);
    var remAt = String(fd.get('remAt') || '');
    var prev = original && original.reminder;
    var same = remOn && prev && prev.at === remAt && (Number(prev.lead) || 0) === lead && original.date === data.date;
    data.reminder = remOn && remAt ? { at: remAt, lead: lead, notifiedAt: same ? (prev.notifiedAt || null) : null } : null;
    if (!data.title) return;
    var db = state.db;
    if (original && original.id) {
      var t = App.getTask(original.id);
      if (t) {
        if (data.date && t.date && data.date > t.date) t.deferCount = (Number(t.deferCount) || 0) + 1;
        Object.assign(t, data);
        if (!t.seriesId && t.repeat) t.seriesId = t.id;
        if (data.status === 'done' && !t.completedAt) t.completedAt = App.isoNow();
        if (data.status !== 'done') t.completedAt = null;
        App.recur.afterStatus(t);
      }
    } else {
      var nt = Object.assign({ id: L.uid('t'), createdAt: App.isoNow(), order: 999 }, data);
      if (nt.repeat && !nt.seriesId) nt.seriesId = nt.id;
      if (nt.status === 'done') nt.completedAt = App.isoNow();
      db.tasks.push(nt);
      if (nt.status === 'done') App.recur.afterStatus(nt);
    }
    App.save();
    App.closeModal();
    App.render();
    if (data.reminder) App.reminders.ask();
    App.toast(T('تم الحفظ'));
  }

  /* ---------------- generic form modal ---------------- */
  function formModal(title, bodyHTML, onSave, extra) {
    var html = '<form id="mini-form"><div class="modal-head"><h3>' + esc(title) + '</h3>' +
      '<button type="button" class="icon-btn" data-act="close-modal">' + ico('x', 16) + '</button></div>' +
      bodyHTML +
      '<div class="modal-foot"><button class="btn primary" type="submit">' + T('حفظ') + '</button>' +
      '<button class="btn ghost" type="button" data-act="close-modal">' + T('إلغاء') + '</button>' +
      (extra || '') + '</div></form>';
    App.openModal(html);
    $('#mini-form').addEventListener('submit', function (e) {
      e.preventDefault();
      onSave(new FormData(e.target));
    });
  }
  App.formModal = formModal;

  function confirmModal(title, text, onYes) {
    var html = '<div class="modal-head"><h3>' + esc(title) + '</h3>' +
      '<button class="icon-btn" data-act="close-modal">' + ico('x', 16) + '</button></div>' +
      '<div class="small muted">' + esc(text) + '</div>' +
      '<div class="modal-foot"><button class="btn danger" id="confirm-yes">' + T('نعم') + '</button>' +
      '<button class="btn ghost" data-act="close-modal">' + T('إلغاء') + '</button></div>';
    App.openModal(html);
    $('#confirm-yes').addEventListener('click', function () { onYes(); });
  }
  App.confirmModal = confirmModal;

  /* ---------------- download / import ---------------- */
  function download(name, content, mime) {
    try {
      var blob = new Blob([content], { type: mime });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    } catch (e) { App.toast(T('تعذّر التصدير')); }
  }

  function tasksCsv() {
    var db = state.db;
    var rows = [['date', 'start', 'end', 'title', 'category', 'priority', 'status', 'estimate_min', 'actual_min', 'deadline', 'goal', 'notes', 'subtasks_done', 'subtasks_total']];
    L.sortTasks(db.tasks).forEach(function (t) {
      var g = '';
      Object.keys(db.months).forEach(function (mk) {
        (db.months[mk].goals || []).forEach(function (x) { if (x.id === t.goalId) g = x.title; });
      });
      var sc = (t.subtasks || []).filter(function (s) { return s.done; }).length;
      rows.push([t.date, t.start || '', t.end || '', t.title, App.catLabel(t.category), App.priLabel(t.priority),
        App.statusLabel(t.status), t.estimateMin || '', t.actualMin || '', t.deadline || '', g, t.notes || '',
        sc, (t.subtasks || []).length]);
    });
    return '\uFEFF' + L.toCsv(rows);
  }

  /* ---------------- actions ---------------- */
  var A = App.actions;
  A['nav'] = function (el) { App.go('/' + el.dataset.to); };
  A['lang-toggle'] = function () {
    state.db.profile.lang = state.db.profile.lang === 'en' ? 'ar' : 'en';
    App.save({ silent: true });
    App.render();
  };
  A['lang-set'] = function (el) {
    state.db.profile.lang = el.dataset.val === 'en' ? 'en' : 'ar';
    App.save({ silent: true });
    App.render();
  };
  A['gate-lang'] = function (el) {
    state.db.profile.lang = el.dataset.val === 'en' ? 'en' : 'ar';
    var nm = $('#gate-form') && $('[name=name]', $('#gate-form'));
    state.ui.gateName = nm ? nm.value : '';
    App.render();
  };
  A['lock-now'] = function () {
    if (!state.db.profile.passcode) return;
    state.locked = true;
    App.render();
  };

  A['timer-toggle'] = function (el) {
    var id = el && el.dataset ? el.dataset.id : '';
    if (!id) return;
    App.closeModal();
    App.timer.toggle(id);
  };
  A['add-task'] = function (el) { openEditor(null, { date: el.dataset.date || L.todayKey() }); };
  A['edit-task'] = function (el) {
    var t = App.getTask(el.dataset.id);
    if (t) openEditor(t);
  };
  A['toggle-task'] = function (el) {
    var t = App.getTask(el.dataset.id);
    if (!t) return;
    if (t.status === 'done') { t.status = 'todo'; t.completedAt = null; }
    else {
      t.status = 'done'; t.completedAt = App.isoNow();
      // finishing a task stops its timer and banks the time
      var run = App.timer.running();
      if (run && run.taskId === t.id) App.timer.stop(true);
    }
    t.updatedAt = App.isoNow();
    var next = App.recur.afterStatus(t);
    App.save();
    App.render();
    if (next) App.toast(T('هترجع تاني') + ' ' + App.fmtShort(next.date));
  };
  A['subtask-toggle'] = function (el) {
    var t = App.getTask(el.dataset.id);
    if (!t) return;
    var s = (t.subtasks || []).filter(function (x) { return x.id === el.dataset.sid; })[0];
    if (!s) return;
    s.done = !s.done;
    App.save();
    App.render();
  };
  A['del-task'] = function (el) {
    var id = el.dataset.id;
    App.confirmModal(T('حذف المهمة'), T('المهمة هتتشال نهائيًا من كل الخطط والمراجعات المرتبطة بها. مفيش رجوع.') + ' ' + T('متأكد؟'), function () {
      App.delTask(id);
      App.closeModal();
      App.render();
      App.toast(T('تم الحذف'));
    });
  };
  A['close-modal'] = function () { App.closeModal(); };
  A['add-sub-row'] = function () {
    var list = $('#sub-list');
    if (!list) return;
    var row = document.createElement('div');
    row.className = 'sub-row row';
    row.style.cssText = 'gap:6px;margin-bottom:6px';
    row.innerHTML = '<input type="checkbox" class="sub-done">' +
      '<input class="input sub-title" style="flex:1" placeholder="' + esc(T('مهمة فرعية')) + '">' +
      '<button type="button" class="icon-btn danger" data-act="del-sub-row">' + ico('x', 14) + '</button>';
    list.appendChild(row);
    var inp = row.querySelector('input.sub-title');
    if (inp) inp.focus();
  };
  A['del-sub-row'] = function (el) {
    var row = el.closest('.sub-row');
    if (row) row.remove();
  };

  A['task-filter'] = function (el) { state.ui.taskFilter = el.dataset.val; App.render(); };
  A['task-mode'] = function (el) { state.ui.taskMode = el.dataset.val; App.render(); };
  A['quick-add'] = function (el) {
    var inp = $('#quick-add');
    if (!inp || !inp.value.trim()) return;
    var t = {
      id: L.uid('t'), title: inp.value.trim(), category: 'work', priority: 'medium',
      date: el.dataset.date || L.todayKey(), start: '', end: '', estimateMin: 0,
      status: 'todo', subtasks: [], notes: '', createdAt: App.isoNow(), order: 999
    };
    state.db.tasks.push(t);
    App.save();
    App.render();
    var again = $('#quick-add');
    if (again) again.focus();
  };
  A['cal-day'] = function (el) { App.go('/day/' + el.dataset.date); };
  A['cal-prev'] = function () { state.ui.calMonth = L.addMonths(state.ui.calMonth, -1); App.render(); };
  A['cal-next'] = function () { state.ui.calMonth = L.addMonths(state.ui.calMonth, 1); App.render(); };
  A['day-move'] = function (el) {
    var d = (state.route.p[0] && /^\d{4}-\d{2}-\d{2}$/.test(state.route.p[0])) ? state.route.p[0] : L.todayKey();
    App.go('/day/' + L.addDays(d, Number(el.dataset.val)));
  };
  A['day-today'] = function () { App.go('/day/' + L.todayKey()); };
  A['week-move'] = function (el) {
    var start = L.weekStartKey(App.dateParam(state.route.p[0], L.todayKey()), state.db.profile.weekStart);
    App.go('/week/' + L.addDays(start, Number(el.dataset.val)));
  };
  A['week-today'] = function () { App.go('/week/' + L.todayKey()); };
  A['month-move'] = function (el) {
    var mk = (state.route.p[0] && /^\d{4}-\d{2}$/.test(state.route.p[0])) ? state.route.p[0] : L.monthKey(L.todayKey());
    App.go('/month/' + L.addMonths(mk, Number(el.dataset.val)));
  };
  A['month-today'] = function () { App.go('/month/' + L.monthKey(L.todayKey())); };

  A['add-goal'] = function (el) {
    var titleEl = $('#goal-title'), catEl = $('#goal-cat');
    var title = titleEl ? titleEl.value.trim() : '';
    if (!title) { App.toast(T('اكتب اسم الهدف')); return; }
    var m = App.monthObj(el.dataset.month);
    m.goals.push({ id: L.uid('g'), title: title, category: catEl ? catEl.value : 'work', milestones: [], createdAt: App.isoNow() });
    App.save();
    App.render();
  };
  A['del-goal'] = function (el) {
    var mk = state.route.p[0];
    var m = App.monthObj(mk);
    var g = m.goals.filter(function (x) { return x.id === el.dataset.goal; })[0];
    if (!g) return;
    App.confirmModal(T('حذف الهدف'), T('الهدف ومراحله هيتشالوا. المهام المرتبطة بيه مش هتتشال.') + ' ' + T('متأكد؟'), function () {
      m.goals = m.goals.filter(function (x) { return x.id !== g.id; });
      App.save(); App.closeModal(); App.render();
    });
  };
  A['add-milestone'] = function (el) {
    var goalId = el.dataset.goal;
    var mk = state.route.p[0] || L.monthKey(L.todayKey());
    var slots = L.slotsInMonth(mk, state.db.profile.weekStart);
    var sel = '';
    for (var i = 1; i <= slots; i++) sel += '<option value="' + i + '">' + T('الأسبوع') + ' ' + num(i) + '</option>';
    formModal(T('إضافة مرحلة'),
      '<div class="field" style="margin-bottom:10px"><label>' + T('المرحلة') + '</label>' +
      '<input class="input" name="title" required placeholder="' + esc(T('مرحلة')) + '"></div>' +
      '<div class="field"><label>' + T('الأسبوع') + '</label><select class="input" name="week">' + sel + '</select></div>',
      function (fd) {
        var m = App.monthObj(mk);
        var g = m.goals.filter(function (x) { return x.id === goalId; })[0];
        if (!g) return;
        g.milestones = g.milestones || [];
        g.milestones.push({ id: L.uid('m'), title: String(fd.get('title') || '').trim(), week: Number(fd.get('week')) || 1, done: false });
        App.save(); App.closeModal(); App.render();
      });
  };
  A['toggle-milestone'] = function (el) {
    var mk = state.route.p[0];
    var m = App.monthObj(mk);
    var g = m.goals.filter(function (x) { return x.id === el.dataset.goal; })[0];
    if (!g) return;
    var ms = (g.milestones || []).filter(function (x) { return x.id === el.dataset.ms; })[0];
    if (!ms) return;
    ms.done = !ms.done;
    ms.doneAt = ms.done ? App.isoNow() : null;
    App.save(); App.render();
  };
  A['del-milestone'] = function (el) {
    var mk = state.route.p[0];
    var m = App.monthObj(mk);
    var g = m.goals.filter(function (x) { return x.id === el.dataset.goal; })[0];
    if (!g) return;
    g.milestones = (g.milestones || []).filter(function (x) { return x.id !== el.dataset.ms; });
    App.save(); App.render();
  };

  A['review-tab'] = function (el) { state.ui.reviewTab = el.dataset.val; App.render(); };
  A['review-day-move'] = function (el) { state.ui.reviewDay = L.addDays(state.ui.reviewDay || L.todayKey(), Number(el.dataset.val)); App.render(); };
  A['review-day-today'] = function () { state.ui.reviewDay = L.todayKey(); App.render(); };
  A['review-week-move'] = function (el) { state.ui.reviewWeek = L.addDays(state.ui.reviewWeek, Number(el.dataset.val)); App.render(); };
  A['review-week-today'] = function () { state.ui.reviewWeek = L.weekStartKey(L.todayKey(), state.db.profile.weekStart); App.render(); };
  A['review-month-move'] = function (el) { state.ui.reviewMonth = L.addMonths(state.ui.reviewMonth, Number(el.dataset.val)); App.render(); };
  A['review-month-today'] = function () { state.ui.reviewMonth = L.monthKey(L.todayKey()); App.render(); };
  A['open-review'] = function (el) {
    state.ui.reviewTab = 'daily';
    state.ui.reviewDay = el.dataset.date || L.todayKey();
    App.go('/review');
  };
  A['review-week'] = function (el) {
    state.ui.reviewTab = 'weekly';
    state.ui.reviewWeek = el.dataset.week || L.weekStartKey(L.todayKey(), state.db.profile.weekStart);
    App.go('/review');
  };

  A['export-json'] = function () {
    var db = state.db;
    var name = 'life-os-backup-' + L.todayKey() + '.json';
    // the optional AI key never leaves this device: keep it out of the backup file
    var copy = JSON.parse(JSON.stringify(db));
    if (copy.settings && copy.settings.ai) { copy.settings.ai = { enabled: false, key: '', model: copy.settings.ai.model || 'gemini-3.5-flash-lite' }; }
    download(name, JSON.stringify(copy, null, 2), 'application/json');
    db.meta = db.meta || {};
    db.meta.lastBackup = App.isoNow();
    App.save({ silent: true });
    App.render();
    App.toast(T('تم تنزيل النسخة'));
  };
  A['export-csv'] = function () {
    download('life-os-tasks-' + L.todayKey() + '.csv', tasksCsv(), 'text/csv;charset=utf-8');
    App.toast(T('تم تنزيل الملف'));
  };
  A['import-json'] = function () {
    var inp = $('#import-file');
    if (inp) inp.click();
  };
  A['reset-data'] = function () {
    App.confirmModal(T('مسح كل البيانات'), T('هيتشال كل حاجة: المهام والخطط والأهداف والمراجعات. نزّل نسخة احتياطية الأول لو محتاجها.') + ' ' + T('متأكد؟'), function () {
      var name = state.db.profile.name;
      state.db = App.defaultDB(name);
      state.db.profile.onboarded = true;
      state.db.profile.passcode = null;
      App.save({ silent: true });
      App.closeModal();
      App.go('/dashboard');
      App.render();
      App.toast(T('تم المسح'));
    });
  };
  A['change-pass'] = function () {
    formModal(T(state.db.profile.passcode ? 'تغيير الرمز' : 'تعيين رمز'),
      '<div class="field" style="margin-bottom:10px"><label>' + T('رمز اختياري (٤ أرقام أو أكثر)') + '</label>' +
      '<input class="input" name="p1" type="password" inputmode="numeric" maxlength="24" required></div>' +
      '<div class="field"><label>' + T('تأكيد الرمز') + '</label>' +
      '<input class="input" name="p2" type="password" inputmode="numeric" maxlength="24" required></div>',
      function (fd) {
        var p1 = String(fd.get('p1') || ''), p2 = String(fd.get('p2') || '');
        if (p1.length < 4) { App.toast(T('رمز قصير')); return; }
        if (p1 !== p2) { App.toast(T('الرمز لا يطابق')); return; }
        var salt = (function () {
          var a = new Uint8Array(16);
          (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); });
          return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        })();
        App.hashPass(p1, salt).then(function (h) {
          state.db.profile.passcode = { salt: salt, hash: h, at: App.isoNow() };
          App.save({ silent: true });
          App.closeModal();
          App.render();
          App.toast(T('تم الحفظ'));
        });
      });
  };
  A['remove-pass'] = function () {
    App.confirmModal(T('إزالة الرمز'), T('التطبيق هيفتح من غير رمز على الجهاز ده.') + ' ' + T('متأكد؟'), function () {
      state.db.profile.passcode = null;
      App.save({ silent: true });
      App.closeModal();
      App.render();
    });
  };

  /* ---------------- extra listeners ---------------- */
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'task-q') {
      var pos = e.target.value.length;
      state.ui.taskQuery = e.target.value;
      App.render();
      var el = $('#task-q');
      if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (err) { } }
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && $('#modal-root') && $('#modal-root').innerHTML) { App.closeModal(); return; }
    if (e.key === 'Enter' && e.target && e.target.id === 'quick-add') {
      e.preventDefault();
      var btn = document.querySelector('[data-act="quick-add"]');
      if (btn) App.actions['quick-add'](btn);
      return;
    }
    if (e.key === 'Enter' && e.target && (e.target.id === 'goal-title')) {
      e.preventDefault();
      var gb = document.querySelector('[data-act="add-goal"]');
      if (gb) App.actions['add-goal'](gb);
    }
  });

  function backupCounts(d) {
    return {
      tasks: (d.tasks || []).length,
      habits: (d.habits || []).length,
      goals: (d.goals || []).length,
      reviews: Object.keys(d.reviews || {}).length
    };
  }

  function importPreview(data, fileName) {
    var cur = backupCounts(state.db), inc = backupCounts(data);
    var rows = [['مهام', 'tasks'], ['عادات', 'habits'], ['أهداف', 'goals'], ['مراجعات', 'reviews']].map(function (r) {
      return '<div class="stat-line"><span class="k">' + T(r[0]) + '</span>' +
        '<span class="v num">' + num(inc[r[1]]) + ' <span class="dim">← ' + num(cur[r[1]]) + '</span></span></div>';
    }).join('');
    var exportedAt = (data.meta && (data.meta.lastBackup || data.meta.created)) || '';
    var html = '<div class="modal-head"><h3>' + T('استعادة من نسخة') + '</h3>' +
      '<button class="icon-btn" data-act="close-modal">' + ico('x', 16) + '</button></div>' +
      '<div class="small muted">' + T('الملف') + ': ' + esc(fileName) + '</div>' +
      (exportedAt ? '<div class="tiny dim">' + T('تاريخ الملف') + ': ' + esc(App.fmtDate(String(exportedAt).slice(0, 10))) + '</div>' : '') +
      '<div class="divider"></div>' +
      '<div class="tiny dim" style="margin-bottom:6px">' + T('اللي في الملف ← اللي عندك دلوقتي') + '</div>' +
      rows +
      '<div class="divider"></div>' +
      '<div class="small" style="color:var(--warn);line-height:1.8">' + T('الاستعادة هتستبدل كل البيانات الحالية. البيانات الحالية بتتحفظ نسخة داخل المتصفح قبل الاستبدال.') + '</div>' +
      '<div class="modal-foot"><button class="btn primary" id="import-yes">' + T('استعادة') + '</button>' +
      '<button class="btn ghost" data-act="close-modal">' + T('إلغاء') + '</button></div>';
    App.openModal(html);
    var yes = $('#import-yes');
    if (yes) yes.addEventListener('click', function () {
      try { localStorage.setItem('lifeos.preimport', JSON.stringify(state.db)); } catch (err) { }
      data.v = App.schema || 2;
      if (App.migrate) data = App.migrate(data) || data;
      if (App.recur) App.recur.normalizeAll(data.tasks);
      state.db = data;
      state.db.profile = state.db.profile || {};
      state.db.profile.onboarded = true;
      App.save({ silent: true });
      App.closeModal();
      App.go('/dashboard');
      App.render();
      App.toast(T('تم الاستيراد'));
    });
  }

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'import-file' && e.target.files && e.target.files[0]) {
      var file = e.target.files[0];
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result));
          if (!data || !data.profile || !Array.isArray(data.tasks)) throw new Error('bad');
          importPreview(data, file.name);
        } catch (err) {
          App.toast(T('الملف مش نسخة صحيحة'));
        }
        e.target.value = '';
      };
      reader.readAsText(file);
    }
  });

  /* boot moved to views-d.js (last script) */

  App.actions['ai-toggle'] = function () {
    var c = state.db.settings.ai || (state.db.settings.ai = {});
    c.enabled = !c.enabled;
    App.save(); App.render();
    App.toast(c.enabled ? T('المساعد الذكي اتفعّل') : T('المساعد الذكي اتقفل'));
  };
  App.actions['ai-save'] = function () {
    var c = state.db.settings.ai || (state.db.settings.ai = {});
    var k = document.getElementById('ai-key');
    var m = document.getElementById('ai-model');
    c.key = k ? k.value.trim() : '';
    c.model = (m && m.value.trim()) || 'gemini-2.5-flash';
    App.save(); App.render();
    App.toast(c.key ? T('المفتاح اتحفظ على جهازك') : T('مفيش مفتاح'));
  };
  App.actions['ai-clear'] = function () {
    var c = state.db.settings.ai || (state.db.settings.ai = {});
    c.key = ''; c.enabled = false;
    App.save(); App.render();
    App.toast(T('المفتاح اتمسح'));
  };


  App.actions['ai-test'] = function () {
    var out = function (t) { state.ui.aiTest = t; App.render(); };
    var c = App.ai.cfg();
    if (!c.key) { out(T('مفيش مفتاح محفوظ. الصق المفتاح واضغط «حفظ المفتاح» الأول.')); return; }
    out(T('بجرّب…'));
    App.ai.ask('اختبار سريع')
      .then(function (txt) { out('✅ HTTP 200 · ' + T('الموديل رد') + ': ' + String(txt).slice(0, 120)); })
      .catch(function (err) {
        out('❌ HTTP ' + (err.status || '—') + '\n' + (err.message || '') + '\n' + T('الموديل') + ': ' + (err.model || c.model) + '\nURL: ' + (err.url || ''));
      });
  };

})();
