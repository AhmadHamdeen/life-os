/* ============================================================
   MY LIFE OS — logic.js
   Pure helpers: dates, weeks, months, stats, discipline score.
   No DOM, no storage. Works in the browser (window.LOS) and in
   Node (module.exports) so it can be unit-tested.
   ============================================================ */
(function (root) {
  'use strict';

  var DAY_MS = 86400000;
  var GRACE_MIN = 10; // grace window for "on time"

  function pad(n) { return String(n).padStart(2, '0'); }
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function round(n) { return Math.round(n); }

  /* ---------- dates ---------- */
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey(now) { return keyOf(now instanceof Date ? now : new Date()); }
  function parseKey(k) { var p = String(k).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(k, n) { var d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
  function diffDays(a, b) { return Math.round((parseKey(b) - parseKey(a)) / DAY_MS); }
  function weekdayOf(k) { return parseKey(k).getDay(); } // 0 Sun .. 6 Sat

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
  // which week-slot of the month (1..5) a date falls in, given a week start day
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
  // value of a task for completion maths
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
      var sa = a.start == null ? 1 : 0, sb = b.start == null ? 1 : 0;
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
    // schedule adherence over scheduled tasks whose window is over (or that are done)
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
      value: value,
      plannedMin: plannedMin,
      adherence: evaluable ? round(100 * points / evaluable) : null,
      adherenceCount: evaluable
    };
  }

  /* ---------- discipline score ----------
     weights follow the spec: tasks 40, habits 30, schedule 20, review 10.
     A component that cannot be measured yet is excluded and the remaining
     weights are renormalised, so the score stays a true 0..100. */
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
    var st = dayStats(tasks, day, nowMin);
    var review = opts.review || null;
    var habits = opts.habits || [];
    var habitDone = opts.habitDone || 0;

    var comps = [];
    comps.push({
      key: 'tasks', weight: WEIGHTS.tasks,
      active: st.total > 0,
      raw: st.total ? st.completion / 100 : 0,
      detail: { total: st.total, done: st.done, partial: st.partial }
    });
    comps.push({
      key: 'habits', weight: WEIGHTS.habits,
      active: habits.length > 0,
      raw: habits.length ? clamp(habitDone / habits.length, 0, 1) : 0,
      detail: { total: habits.length, done: habitDone }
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

  function dayScore(tasks, day, opts) {
    return discipline(tasks, day, opts).score;
  }

  // consecutive days (ending today, or yesterday when today is still empty)
  // whose score reaches the bar
  function streak(tasks, opts) {
    opts = opts || {};
    var bar = opts.bar == null ? 60 : opts.bar;
    var today = opts.today || todayKey();
    var reviews = opts.reviews || {};
    var habits = opts.habits || [];
    var nowMin = opts.nowMin == null ? null : opts.nowMin;
    var cur = today;
    var first = true, count = 0;
    for (var i = 0; i < 400; i++) {
      var hasActivity = tasks.some(function (t) { return t.date === cur; }) || !!reviews[cur];
      var sc = discipline(tasks, cur, {
        today: today, review: reviews[cur] || null, habits: habits,
        nowMin: cur === today ? nowMin : null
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
    uid: uid, toCsv: toCsv, csvCell: csvCell
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LOS = api;
})(typeof window !== 'undefined' ? window : globalThis);
