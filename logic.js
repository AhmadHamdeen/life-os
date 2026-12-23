/* ============================================================
   MY LIFE OS — logic.js  (v2: + habits + life goals)
   Pure helpers: dates, weeks, months, stats, discipline score,
   habit streaks/consistency, goal progress. No DOM, no storage.
   Works in the browser (window.LOS) and in Node (module.exports).
   ============================================================ */
(function (root) {
  'use strict';

  var DAY_MS = 86400000;
  var GRACE_MIN = 10;

  function pad(n) { return String(n).padStart(2, '0'); }
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function round(n) { return Math.round(n); }

  /* ---------- dates ---------- */
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey(now) { return keyOf(now instanceof Date ? now : new Date()); }
  function parseKey(k) { var p = String(k).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(k, n) { var d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
  function diffDays(a, b) { return Math.round((parseKey(b) - parseKey(a)) / DAY_MS); }
  function weekdayOf(k) { return parseKey(k).getDay(); }

  function weekStartKey(k, firstDay) {
    firstDay = firstDay == null ? 6 : firstDay;
    var back = (weekdayOf(k) - firstDay + 7) % 7;
    return addDays(k, -back);
  }
  function weekDayKeys(k, firstDay) {
    var s = weekStartKey(k, firstDay);
    return [0, 1, 2, 3, 4, 5, 6].map(function (i) { return addDays(s, i); });
  }
  function monthKey(k) { return String(k).slice(0, 7); }
  function monthDays(mk) {
    var p = mk.split('-').map(Number);
    var n = new Date(p[0], p[1], 0).getDate();
    var out = [];
    for (var i = 1; i <= n; i++) out.push(p[0] + '-' + pad(p[1]) + '-' + pad(i));
    return out;
  }
  function addMonths(mk, n) {
    var p = mk.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1 + n, 1);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1);
  }
  function daysInMonth(mk) { var p = mk.split('-').map(Number); return new Date(p[0], p[1], 0).getDate(); }
  function weekSlotOfMonth(k, firstDay) {
    var first = monthKey(k) + '-01';
    var start = weekStartKey(first, firstDay);
    return Math.floor(diffDays(start, k) / 7) + 1;
  }
  function slotsInMonth(mk, firstDay) {
    var last = mk + '-' + pad(daysInMonth(mk));
    return weekSlotOfMonth(last, firstDay);
  }

  /* ---------- time ---------- */
  function hhmmToMin(s) {
    if (!s || typeof s !== 'string') return null;
    var p = s.split(':');
    var h = Number(p[0]), m = Number(p[1]);
    if (isNaN(h) || isNaN(m)) return null;
    return h * 60 + m;
  }
  function minToHHMM(x) { x = Math.round(x); return pad(Math.floor(x / 60) % 24) + ':' + pad(x % 60); }
  function minutesOfDay(now) { return now.getHours() * 60 + now.getMinutes(); }

  /* ---------- tasks ---------- */
  function taskValue(t) {
    if (!t) return 0;
    if (t.status === 'done') return 1;
    if (t.status === 'partial') return 0.5;
    return 0;
  }
  function isOpen(t) { return t.status !== 'done' && t.status !== 'partial'; }
  function isOverdue(t, today) {
    if (!isOpen(t)) return false;
    if (t.deadline && t.deadline < today) return true;
    if (t.date < today) return true;
    return false;
  }
  function sortTasks(list) {
    var pr = { critical: 0, high: 1, medium: 2, low: 3 };
    return list.slice().sort(function (a, b) {
      var sa = a.start == null || a.start === '' ? 1 : 0, sb = b.start == null || b.start === '' ? 1 : 0;
      if (sa !== sb) return sa - sb;
      if (sa === 0 && a.start !== b.start) return a.start < b.start ? -1 : 1;
      var pa = pr[a.priority] == null ? 2 : pr[a.priority];
      var pb = pr[b.priority] == null ? 2 : pr[b.priority];
      if (pa !== pb) return pa - pb;
      var oa = a.order == null ? 0 : a.order, ob = b.order == null ? 0 : b.order;
      if (oa !== ob) return oa - ob;
      return (a.createdAt || '') < (b.createdAt || '') ? -1 : 1;
    });
  }

  /* ---------- day stats ---------- */
  function dayStats(tasks, day, nowMin) {
    var list = tasks.filter(function (t) { return t.date === day; });
    var done = 0, partial = 0, postponed = 0, missed = 0, pending = 0, value = 0, plannedMin = 0;
    list.forEach(function (t) {
      value += taskValue(t);
      plannedMin += Number(t.estimateMin) || 0;
      if (t.status === 'done') done++;
      else if (t.status === 'partial') partial++;
      else if (t.status === 'postponed') postponed++;
      else if (t.status === 'missed') missed++;
      else pending++;
    });
    var total = list.length;
    var evaluable = 0, points = 0;
    list.forEach(function (t) {
      var end = hhmmToMin(t.end);
      if (end == null) return;
      if (t.status === 'done') {
        var at = t.completedAt ? hhmmToMin(String(t.completedAt).slice(11, 16)) : null;
        evaluable++;
        points += (at == null || at <= end + GRACE_MIN) ? 1 : 0.5;
      } else if (nowMin != null && nowMin > end + GRACE_MIN) {
        evaluable++;
        points += 0;
      }
    });
    return {
      total: total, done: done, partial: partial, pending: pending,
      postponed: postponed, missed: missed,
      completion: total ? round(100 * value / total) : 0,
      value: value, plannedMin: plannedMin,
      adherence: evaluable ? round(100 * points / evaluable) : null,
      adherenceCount: evaluable
    };
  }

  /* ---------- habits ---------- */
  // cadence: 'daily' | 'weekly' | 'monthly'
  function habitTarget(h) { return Math.max(1, Number(h && h.target) || 1); }
  function habitPeriodDays(h, day, weekStart) {
    if (h.cadence === 'weekly') return weekDayKeys(day, weekStart);
    if (h.cadence === 'monthly') return monthDays(monthKey(day));
    return [day];
  }
  function habitPeriodKey(h, day, weekStart) {
    if (h.cadence === 'weekly') return 'W' + weekStartKey(day, weekStart);
    if (h.cadence === 'monthly') return 'M' + monthKey(day);
    return 'D' + day;
  }
  function habitCountIn(h, days) {
    var log = (h && h.log) || {};
    return days.filter(function (d) { return !!log[d]; }).length;
  }
  function habitPeriodCount(h, day, weekStart) {
    return habitCountIn(h, habitPeriodDays(h, day, weekStart));
  }
  function habitPeriodMet(h, day, weekStart) {
    return habitPeriodCount(h, day, weekStart) >= habitTarget(h);
  }
  // partial credit 0..1 for the period containing `day`
  function habitValue(h, day, weekStart) {
    return clamp(habitPeriodCount(h, day, weekStart) / habitTarget(h), 0, 1);
  }
  function prevPeriodAnchor(h, day, weekStart) {
    if (h.cadence === 'weekly') return addDays(day, -7);
    if (h.cadence === 'monthly') return addMonths(monthKey(day), -1) + '-01';
    return addDays(day, -1);
  }
  function habitStreak(h, today, weekStart) {
    var cur = today, n = 0, i = 0, skippedCurrent = false;
    var currentKey = habitPeriodKey(h, today, weekStart);
    while (i++ < 500) {
      var isCurrent = habitPeriodKey(h, cur, weekStart) === currentKey;
      var met = habitPeriodMet(h, cur, weekStart);
      if (!met && isCurrent && !skippedCurrent) {
        skippedCurrent = true;
        cur = prevPeriodAnchor(h, cur, weekStart);
        continue;
      }
      if (!met) break;
      n++;
      cur = prevPeriodAnchor(h, cur, weekStart);
    }
    return n;
  }
  function habitBestStreak(h, today, weekStart) {
    var start = h.createdAt ? String(h.createdAt).slice(0, 10) : addDays(today, -90);
    var cur = start, best = 0, run = 0, i = 0;
    while (i++ < 800) {
      var met = habitPeriodMet(h, cur, weekStart);
      run = met ? run + 1 : 0;
      if (run > best) best = run;
      if (diffDays(cur, today) <= 0 && cur >= today) break;
      var next = h.cadence === 'weekly' ? addDays(cur, 7)
        : h.cadence === 'monthly' ? addMonths(monthKey(cur), 1) + '-01'
          : addDays(cur, 1);
      if (diffDays(next, today) < 0 && i > 500) break;
      cur = next;
      if (cur > today) break;
    }
    return best;
  }
  function habitConsistency(h, today, weekStart, periods) {
    var n = periods || (h.cadence === 'weekly' ? 12 : h.cadence === 'monthly' ? 6 : 30);
    var cur = today, met = 0, i = 0;
    var currentKey = habitPeriodKey(h, today, weekStart);
    while (i++ < n) {
      if (habitPeriodKey(h, cur, weekStart) !== currentKey && habitPeriodMet(h, cur, weekStart)) met++;
      cur = prevPeriodAnchor(h, cur, weekStart);
    }
    return round(100 * met / n);
  }
  function habitsValue(habits, day, weekStart) {
    var list = (habits || []).filter(function (h) { return h && !h.archived; });
    if (!list.length) return null;
    var sum = 0;
    list.forEach(function (h) { sum += habitValue(h, day, weekStart); });
    return sum / list.length;
  }
  function habitsMetCount(habits, day, weekStart) {
    var list = (habits || []).filter(function (h) { return h && !h.archived; });
    var met = 0;
    list.forEach(function (h) { if (habitPeriodMet(h, day, weekStart)) met++; });
    return { met: met, total: list.length };
  }
  // the N most recent days of a habit's log, for the strip chart
  function habitHistory(h, today, days) {
    var out = [];
    for (var i = days - 1; i >= 0; i--) {
      var d = addDays(today, -i);
      out.push({ day: d, on: !!((h.log || {})[d]) });
    }
    return out;
  }

  /* ---------- discipline score ---------- */
  var WEIGHTS = { tasks: 40, habits: 30, adherence: 20, review: 10 };
  var REVIEW_FIELDS = ['a1', 'a2', 'a3', 'failed', 'distractions', 'learned', 'improve'];

  function reviewCompletion(review) {
    if (!review) return 0;
    var filled = 0;
    REVIEW_FIELDS.forEach(function (f) { if (review[f] && String(review[f]).trim()) filled++; });
    return clamp(filled / REVIEW_FIELDS.length, 0, 1);
  }

  function discipline(tasks, day, opts) {
    opts = opts || {};
    var nowMin = opts.nowMin == null ? null : opts.nowMin;
    var today = opts.today || day;
    var weekStart = opts.weekStart == null ? 6 : opts.weekStart;
    var st = dayStats(tasks, day, nowMin);
    var review = opts.review || null;
    var habits = (opts.habits || []).filter(function (h) { return h && !h.archived; });

    var comps = [];
    comps.push({
      key: 'tasks', weight: WEIGHTS.tasks,
      active: st.total > 0,
      raw: st.total ? st.completion / 100 : 0,
      detail: { total: st.total, done: st.done, partial: st.partial }
    });
    var hVal = habits.length ? habitsValue(habits, day, weekStart) : null;
    var hMet = habitsMetCount(habits, day, weekStart);
    comps.push({
      key: 'habits', weight: WEIGHTS.habits,
      active: hVal != null,
      raw: hVal == null ? 0 : hVal,
      detail: { total: hMet.total, done: hMet.met }
    });
    comps.push({
      key: 'adherence', weight: WEIGHTS.adherence,
      active: st.adherence != null,
      raw: st.adherence != null ? st.adherence / 100 : 0,
      detail: { count: st.adherenceCount }
    });
    var reviewActive = !!review || (today && day < today);
    comps.push({
      key: 'review', weight: WEIGHTS.review,
      active: reviewActive,
      raw: reviewActive ? reviewCompletion(review) : 0,
      detail: {}
    });

    var wsum = 0, acc = 0;
    comps.forEach(function (c) {
      c.effective = 0;
      if (c.active) { wsum += c.weight; acc += c.weight * c.raw; }
    });
    comps.forEach(function (c) { c.effective = wsum && c.active ? c.weight / wsum : 0; });
    var score = wsum ? round(100 * acc / wsum) : 0;
    return { score: score, components: comps, weightsSum: wsum, stats: st };
  }

  function dayScore(tasks, day, opts) { return discipline(tasks, day, opts).score; }

  function streak(tasks, opts) {
    opts = opts || {};
    var bar = opts.bar == null ? 60 : opts.bar;
    var today = opts.today || todayKey();
    var reviews = opts.reviews || {};
    var habits = opts.habits || [];
    var weekStart = opts.weekStart == null ? 6 : opts.weekStart;
    var nowMin = opts.nowMin == null ? null : opts.nowMin;
    var cur = today, first = true, count = 0;
    for (var i = 0; i < 400; i++) {
      var hasActivity = tasks.some(function (t) { return t.date === cur; }) || !!reviews[cur];
      var sc = discipline(tasks, cur, {
        today: today, review: reviews[cur] || null, habits: habits,
        weekStart: weekStart, nowMin: cur === today ? nowMin : null
      }).score;
      if (first && !hasActivity && sc < bar) { cur = addDays(cur, -1); first = false; continue; }
      first = false;
      if (hasActivity && sc >= bar) { count++; cur = addDays(cur, -1); }
      else break;
    }
    return count;
  }

  /* ---------- planned vs actual ---------- */
  function planVsActual(tasks, days) {
    var set = {}; days.forEach(function (d) { set[d] = 1; });
    var planned = tasks.filter(function (t) { return set[t.date]; });
    var done = planned.filter(function (t) { return t.status === 'done'; });
    var plannedMin = 0, actualMin = 0;
    planned.forEach(function (t) { plannedMin += Number(t.estimateMin) || 0; });
    done.forEach(function (t) { actualMin += Number(t.actualMin) || Number(t.estimateMin) || 0; });
    var value = planned.reduce(function (s, t) { return s + taskValue(t); }, 0);
    return {
      plannedCount: planned.length, doneCount: done.length,
      plannedMin: plannedMin, actualMin: actualMin,
      completion: planned.length ? round(100 * value / planned.length) : 0,
      planned: planned
    };
  }

  function fmtDuration(min) {
    min = Number(min) || 0;
    if (min <= 0) return '—';
    var h = Math.floor(min / 60), m = min % 60;
    if (h && m) return h + 'س ' + m + 'د';
    if (h) return h + ' س';
    return m + ' د';
  }

  /* ---------- life goals (SMART) ---------- */
  function goalProgress(g, tasks) {
    var ms = (g && g.milestones) || [];
    if (ms.length) return round(100 * ms.filter(function (x) { return x.done; }).length / ms.length);
    var linked = (tasks || []).filter(function (t) { return t.lifeGoalId === g.id; });
    if (linked.length) {
      var v = linked.reduce(function (s, t) { return s + taskValue(t); }, 0);
      return round(100 * v / linked.length);
    }
    return clamp(Number(g.manualProgress) || 0, 0, 100);
  }
  function goalLinkedTasks(g, tasks) {
    return (tasks || []).filter(function (t) { return t.lifeGoalId === g.id; });
  }
  function daysLeft(dateKey, today) {
    if (!dateKey) return null;
    return diffDays(today || todayKey(), dateKey);
  }

  /* ---------- misc ---------- */
  var UID_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
  function uid(prefix) {
    var s = '';
    for (var i = 0; i < 10; i++) s += UID_CHARS[Math.floor(Math.random() * UID_CHARS.length)];
    return (prefix || 'id') + '_' + Date.now().toString(36) + s;
  }
  function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/[",\n;]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function toCsv(rows) { return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n'); }


  /* ---------- analytics (all numbers come from the real data) ---------- */
  function seriesDays(n, today) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) out.push(addDays(today, -i));
    return out;
  }

  function completionSeries(tasks, today, n, nowMin) {
    return seriesDays(n, today).map(function (d) {
      var st = dayStats(tasks, d, d === today ? nowMin : null);
      return { date: d, total: st.total, done: st.done, partial: st.partial, completion: st.completion, plannedMin: st.plannedMin };
    });
  }

  function weekSeries(tasks, today, n, weekStart) {
    var ws = weekStart == null ? 6 : weekStart;
    var cur = weekStartKey(today, ws), out = [];
    for (var i = n - 1; i >= 0; i--) {
      var wk = addDays(cur, -7 * i);
      var p = planVsActual(tasks, weekDayKeys(wk, ws));
      out.push({ key: wk, planned: p.plannedCount, done: p.doneCount, completion: p.completion, plannedMin: p.plannedMin, actualMin: p.actualMin });
    }
    return out;
  }

  function monthSeries(tasks, today, n) {
    var mk = monthKey(today), out = [];
    for (var i = n - 1; i >= 0; i--) {
      var m = addMonths(mk, -i);
      var p = planVsActual(tasks, monthDays(m));
      out.push({ key: m, planned: p.plannedCount, done: p.doneCount, completion: p.completion, plannedMin: p.plannedMin, actualMin: p.actualMin });
    }
    return out;
  }

  function disciplineSeries(tasks, today, n, opts) {
    opts = opts || {};
    var ws = opts.weekStart == null ? 6 : opts.weekStart;
    var habits = opts.habits || [], reviews = opts.reviews || {};
    return seriesDays(n, today).map(function (d) {
      var r = discipline(tasks, d, { today: today, weekStart: ws, habits: habits, review: reviews[d] || null });
      return { date: d, score: r.score, active: r.weightsSum > 0 };
    });
  }

  function weekdayStats(tasks, today, n) {
    var acc = [0, 1, 2, 3, 4, 5, 6].map(function () { return { total: 0, done: 0, plannedMin: 0 }; });
    seriesDays(n || 56, today).forEach(function (d) {
      var st = dayStats(tasks, d, null);
      if (!st.total) return;
      var w = weekdayOf(d);
      acc[w].total += st.total;
      acc[w].done += st.done;
      acc[w].plannedMin += st.plannedMin;
    });
    return acc.map(function (a, i) {
      return { dow: i, total: a.total, done: a.done, pct: a.total ? round(100 * a.done / a.total) : 0, plannedMin: a.plannedMin };
    });
  }

  // tasks that keep slipping: moved forward by hand, or still open past their day
  function deferRank(tasks, today, limit) {
    var list = tasks.filter(function (t) {
      return (Number(t.deferCount) || 0) > 0 || (isOpen(t) && t.date && t.date < today);
    }).map(function (t) {
      var late = (isOpen(t) && t.date && t.date < today) ? diffDays(t.date, today) : 0;
      return { task: t, moved: Number(t.deferCount) || 0, lateDays: late, weight: (Number(t.deferCount) || 0) * 3 + late };
    }).sort(function (a, b) { return b.weight - a.weight; });
    return list.slice(0, limit || 5);
  }

  function suggestions(db, today, opts) {
    opts = opts || {};
    var ws = opts.weekStart == null ? 6 : opts.weekStart;
    var tasks = db.tasks || [], habits = (db.habits || []).filter(function (h) { return h && !h.archived; });
    var out = [];

    var overdue = tasks.filter(function (t) { return isOpen(t) && isOverdue(t, today); });
    if (overdue.length >= 2) {
      out.push({ kind: 'warn', text: { ar: 'عندك ' + overdue.length + ' مهمة متأخرة. ابدأ بأقدم واحدة: «' + overdue[0].title + '».', en: overdue.length + ' overdue tasks. Start with the oldest: "' + overdue[0].title + '".' } });
    }

    var wd = weekdayStats(tasks, today, 56);
    var active = wd.filter(function (w) { return w.total >= 4; });
    if (active.length >= 3) {
      var best = active.slice().sort(function (a, b) { return b.pct - a.pct; })[0];
      var worst = active.slice().sort(function (a, b) { return a.pct - b.pct; })[0];
      if (best.pct >= 60) out.push({ kind: 'good', text: { ar: 'أكتر يوم بتخلص فيه مهام هو ' + DOW_AR[best.dow] + ' (' + best.pct + '٪). حط المهام التقيلة فيه.', en: 'Your strongest day is ' + DOW_EN[best.dow] + ' (' + best.pct + '%). Put the heavy tasks there.' } });
      if (worst.pct <= 40 && worst.dow !== best.dow) out.push({ kind: 'tip', text: { ar: DOW_AR[worst.dow] + ' أضعف يوم عندك (' + worst.pct + '٪). خفف الجدول فيه أو خليه للمهام الخفيفة.', en: DOW_EN[worst.dow] + ' is your weakest day (' + worst.pct + '%). Lighten the plan there.' } });
    }

    var last7 = planVsActual(tasks, seriesDays(7, today));
    if (last7.plannedCount >= 5 && last7.completion < 50) {
      out.push({ kind: 'tip', text: { ar: 'آخر ٧ أيام خططت ' + last7.plannedCount + ' مهمة وخلصت ' + last7.doneCount + '. قلل عدد المهام اليومي وحدد ٣ أساسيات.', en: 'Last 7 days you planned ' + last7.plannedCount + ' tasks and finished ' + last7.doneCount + '. Plan fewer, pick 3 essentials.' } });
    }
    var avgPlanned = last7.plannedCount ? Math.round(last7.plannedMin / 7) : 0;
    if (avgPlanned > 480) {
      out.push({ kind: 'tip', text: { ar: 'خطتك اليومية بتوصل ' + fmtDuration(avgPlanned) + ' في المتوسط. سيب مساحة للطوارئ.', en: 'Your daily plan averages ' + fmtDuration(avgPlanned) + '. Leave room for surprises.' } });
    }

    var lowHabit = habits.map(function (h) {
      return { h: h, c: habitConsistency(h, today, ws, 4) };
    }).filter(function (x) { return x.c < 40 && diffDays(String(x.h.createdAt || today).slice(0, 10), today) >= 14; })
      .sort(function (a, b) { return a.c - b.c; })[0];
    if (lowHabit) {
      out.push({ kind: 'warn', text: { ar: 'انتظام «' + lowHabit.h.title + '» ' + lowHabit.c + '٪ في آخر ٤ فترات. صغّر الهدف أو غيّر وقته.', en: '"' + lowHabit.h.title + '" consistency is ' + lowHabit.c + '% over the last 4 periods. Shrink the target or move the time.' } });
    }

    var st = streak(tasks, { today: today, weekStart: ws, habits: habits, reviews: db.reviews || {} });
    if (st && st.current >= 3) {
      out.push({ kind: 'good', text: { ar: st.current + ' يوم متتالي بسكور ٦٠ أو أكتر. كمّل بنفس النمط.', en: st.current + ' days in a row scoring 60+. Keep the pattern.' } });
    }

    var idleGoal = (db.goals || []).filter(function (g) { return goalLinkedTasks(g, tasks).length === 0 && goalProgress(g, tasks) < 100; })[0];
    if (idleGoal) {
      out.push({ kind: 'tip', text: { ar: 'هدف «' + idleGoal.title + '» مفيهوش مهام مرتبطة. ضيف مهمة واحدة الأسبوع ده تقرّبه.', en: '"' + idleGoal.title + '" has no linked tasks. Add one task this week to move it.' } });
    }

    var lastReview = Object.keys(db.reviews || {}).sort().pop();
    if (lastReview) {
      var gap = diffDays(lastReview, today);
      if (gap >= 3) out.push({ kind: 'tip', text: { ar: 'آخر مراجعة يومية من ' + gap + ' أيام. ٣ دقايق النهاردة ترجعك للمسار.', en: 'Last daily review was ' + gap + ' days ago. Three minutes today gets you back on track.' } });
    } else if (tasks.length >= 3) {
      out.push({ kind: 'tip', text: { ar: 'لسه مفيش مراجعة يومية. جرّب تكتب سطر واحد آخر اليوم.', en: 'No daily review yet. Try one line at the end of today.' } });
    }

    if (!habits.length) {
      out.push({ kind: 'tip', text: { ar: 'ضيف عادة واحدة عشان سكور الالتزام يبقى أدق.', en: 'Add one habit so the discipline score gets sharper.' } });
    }

    return out.slice(0, 6);
  }

  var DOW_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var DOW_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function monthReport(db, mk, today, opts) {
    opts = opts || {};
    var ws = opts.weekStart == null ? 6 : opts.weekStart;
    var tasks = (db.tasks || []).filter(function (t) { return monthKey(t.date) === mk; });
    var days = monthDays(mk);
    var set = {}; days.forEach(function (d) { set[d] = 1; });
    var p = planVsActual(db.tasks || [], days);
    var weeks = weekSeries(db.tasks || [], today, 8, ws).filter(function (w) { return monthKey(w.key) === mk || w.key < mk; });
    var bestWeek = null;
    weekSeries(db.tasks || [], today, 10, ws).forEach(function (w) {
      if (monthKey(w.key) !== mk || !w.planned) return;
      if (!bestWeek || w.completion > bestWeek.completion) bestWeek = w;
    });
    var wins = (db.wins || []).filter(function (w) { return monthKey(w.date) === mk; });
    var lessons = (db.lessons || []).filter(function (l) { return monthKey(l.date) === mk; });
    var scores = [];
    days.forEach(function (d) {
      if (d > today) return;
      var r = discipline(db.tasks || [], d, { today: today, weekStart: ws, habits: db.habits || [], review: (db.reviews || {})[d] || null });
      if (r.weightsSum > 0) scores.push(r.score);
    });
    var reviewDays = Object.keys(db.reviews || {}).filter(function (d) { return monthKey(d) === mk; }).length;
    var activeDays = {};
    tasks.forEach(function (t) { activeDays[t.date] = 1; });
    var habits = (db.habits || []).filter(function (h) { return h && !h.archived; }).map(function (h) {
      return { id: h.id, title: h.title, consistency: habitConsistency(h, today, ws, 4) };
    });
    var goals = (db.goals || []).map(function (g) {
      return { id: g.id, title: g.title, progress: goalProgress(g, db.tasks || []) };
    });
    return {
      mk: mk, planned: p.plannedCount, done: p.doneCount, completion: p.completion,
      plannedMin: p.plannedMin, actualMin: p.actualMin,
      bestWeek: bestWeek, wins: wins, lessons: lessons,
      avgScore: scores.length ? round(scores.reduce(function (a, b) { return a + b; }, 0) / scores.length) : null,
      reviewDays: reviewDays, activeDays: Object.keys(activeDays).length,
      habits: habits, goals: goals,
      saved: ((db.months || {})[mk] || {}).report || null
    };
  }

  var api = {
    DAY_MS: DAY_MS, WEIGHTS: WEIGHTS, REVIEW_FIELDS: REVIEW_FIELDS,
    pad: pad, clamp: clamp, round: round,
    keyOf: keyOf, todayKey: todayKey, parseKey: parseKey, addDays: addDays, diffDays: diffDays,
    weekdayOf: weekdayOf, weekStartKey: weekStartKey, weekDayKeys: weekDayKeys,
    monthKey: monthKey, monthDays: monthDays, addMonths: addMonths, daysInMonth: daysInMonth,
    weekSlotOfMonth: weekSlotOfMonth, slotsInMonth: slotsInMonth,
    hhmmToMin: hhmmToMin, minToHHMM: minToHHMM, minutesOfDay: minutesOfDay,
    taskValue: taskValue, isOpen: isOpen, isOverdue: isOverdue, sortTasks: sortTasks,
    dayStats: dayStats, discipline: discipline, dayScore: dayScore, streak: streak,
    reviewCompletion: reviewCompletion, planVsActual: planVsActual, fmtDuration: fmtDuration,
    habitTarget: habitTarget, habitPeriodDays: habitPeriodDays, habitPeriodKey: habitPeriodKey,
    habitCountIn: habitCountIn, habitPeriodCount: habitPeriodCount, habitPeriodMet: habitPeriodMet,
    habitValue: habitValue, habitStreak: habitStreak, habitBestStreak: habitBestStreak,
    habitConsistency: habitConsistency, habitsValue: habitsValue, habitsMetCount: habitsMetCount,
    habitHistory: habitHistory, prevPeriodAnchor: prevPeriodAnchor,
    goalProgress: goalProgress, goalLinkedTasks: goalLinkedTasks, daysLeft: daysLeft,
    seriesDays: seriesDays, completionSeries: completionSeries, weekSeries: weekSeries,
    monthSeries: monthSeries, disciplineSeries: disciplineSeries, weekdayStats: weekdayStats,
    deferRank: deferRank, suggestions: suggestions, monthReport: monthReport,
    DOW_AR: DOW_AR, DOW_EN: DOW_EN,
    uid: uid, toCsv: toCsv, csvCell: csvCell
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LOS = api;
})(typeof window !== 'undefined' ? window : globalThis);
