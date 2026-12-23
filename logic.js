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
    uid: uid, toCsv: toCsv, csvCell: csvCell
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LOS = api;
})(typeof window !== 'undefined' ? window : globalThis);
