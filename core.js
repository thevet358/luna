/* Луна: расчёты цикла. Чистая логика без интерфейса, работает и в браузере, и в Node (для тестов). */
(function (root) {
  'use strict';
  var DAY = 86400000;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // Все даты храним строками 'YYYY-MM-DD' и считаем в UTC, чтобы не ловить сдвиги часовых поясов.
  function toStr(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function parse(s) { var p = s.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function addDays(s, n) { return toStr(new Date(parse(s).getTime() + n * DAY)); }
  function diff(a, b) { return Math.round((parse(b) - parse(a)) / DAY); } // сколько дней от a до b
  function today() { var n = new Date(); return toStr(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()))); }
  function avg(arr) { return arr.reduce(function (s, x) { return s + x; }, 0) / arr.length; }

  /* Месячные = серии отмеченных дней. Пропуск в 1 день не разрывает серию (забыли отметить). */
  function getRuns(periodDays) {
    var days = Array.from(new Set(periodDays)).sort();
    var set = new Set(days);
    var runs = [];
    days.forEach(function (d) {
      if (runs.length && (set.has(addDays(d, -1)) || set.has(addDays(d, -2)))) {
        var r = runs[runs.length - 1];
        r.end = d; r.len = diff(r.start, d) + 1;
      } else {
        runs.push({ start: d, end: d, len: 1 });
      }
    });
    return runs;
  }

  /* Главный расчёт: статистика, прогноз и функция «что за день». */
  function analyze(db, todayStr) {
    var t = todayStr || today();
    var settings = db.settings || {};
    var periodSet = new Set(db.periodDays || []);
    var runs = getRuns(db.periodDays || []);

    var cycles = [];
    for (var i = 0; i < runs.length - 1; i++) {
      cycles.push({
        start: runs[i].start,
        end: addDays(runs[i + 1].start, -1),
        len: diff(runs[i].start, runs[i + 1].start),
        periodLen: runs[i].len
      });
    }
    // Для среднего берём последние 6 правдоподобных циклов (15-60 дней)
    var valid = cycles.filter(function (c) { return c.len >= 15 && c.len <= 60; }).slice(-6);
    var avgCycle = valid.length ? Math.round(avg(valid.map(function (c) { return c.len; }))) : (settings.cycleLen || 28);
    var finished = runs.filter(function (r) { return r.end < t; }).slice(-6);
    var avgPeriod = finished.length ? Math.round(avg(finished.map(function (r) { return r.len; }))) : (settings.periodLen || 5);
    avgPeriod = Math.max(1, Math.min(avgPeriod, 10));

    var lens = valid.map(function (c) { return c.len; });
    var minLen = lens.length ? Math.min.apply(null, lens) : null;
    var maxLen = lens.length ? Math.max.apply(null, lens) : null;
    var regular = lens.length >= 2 ? (maxLen - minLen) <= 7 : null;

    // Текущий цикл = последняя серия, начавшаяся не позже сегодня
    var curIdx = -1;
    for (var j = runs.length - 1; j >= 0; j--) { if (runs[j].start <= t) { curIdx = j; break; } }
    var current = curIdx >= 0 ? runs[curIdx] : null;
    var lastRun = runs.length ? runs[runs.length - 1] : null;

    var predictedNext = null, effectiveNext = null, delay = 0;
    if (lastRun) {
      predictedNext = addDays(lastRun.start, avgCycle);
      effectiveNext = predictedNext;
      // Задержка: прогноз уже наступил, а месячные не отмечены. Сдвигаем прогноз на сегодня.
      if (predictedNext <= t && !periodSet.has(t)) {
        delay = diff(predictedNext, t);
        effectiveNext = t;
      }
    }

    /* Рамка цикла для любой даты: начало, следующее начало, день цикла */
    function frame(d) {
      if (!runs.length) return null;
      var idx = -1;
      for (var k = runs.length - 1; k >= 0; k--) { if (runs[k].start <= d) { idx = k; break; } }
      if (idx < 0) return null;
      if (idx < runs.length - 1) {
        return { start: runs[idx].start, next: runs[idx + 1].start, periodLen: runs[idx].len, cd: diff(runs[idx].start, d) + 1, projected: false, actualNext: true };
      }
      var s = runs[idx].start;
      if (d < effectiveNext) {
        return { start: s, next: effectiveNext, periodLen: runs[idx].len, cd: diff(s, d) + 1, projected: false, actualNext: false };
      }
      // Будущие циклы по прогнозу
      var n = Math.floor(diff(effectiveNext, d) / avgCycle);
      var ps = addDays(effectiveNext, n * avgCycle);
      return { start: ps, next: addDays(ps, avgCycle), periodLen: avgPeriod, cd: diff(ps, d) + 1, projected: true, actualNext: false };
    }

    /* Информация о дне: тип для календаря, фаза, шанс беременности */
    function dayInfo(d) {
      var f = frame(d);
      var info = { date: d, isPeriod: periodSet.has(d), type: 'none', phase: null, cd: null, chance: null, ovulation: null };
      if (!f) { if (info.isPeriod) info.type = 'period'; return info; }
      var ov = addDays(f.next, -14);
      var fs = addDays(ov, -5), fe = addDays(ov, 1);
      info.cd = f.cd; info.ovulation = ov; info.cycleStart = f.start; info.cycleNext = f.next; info.projected = f.projected;

      if (info.isPeriod) info.type = 'period';
      else if (f.projected && f.cd <= avgPeriod) info.type = 'predPeriod';
      else if (d === ov) info.type = 'ovulation';
      else if (d >= fs && d <= fe) info.type = 'fertile';

      if (info.isPeriod || info.type === 'predPeriod' || (!f.projected && f.cd <= f.periodLen)) info.phase = 'menstrual';
      else if (d < fs) info.phase = 'follicular';
      else if (d <= fe) info.phase = 'ovulation';
      else info.phase = 'luteal';

      if (info.isPeriod || info.type === 'predPeriod') info.chance = 'low';
      else if (d >= addDays(ov, -2) && d <= ov) info.chance = 'high';
      else if (d >= fs && d <= fe) info.chance = 'medium';
      else info.chance = 'low';
      return info;
    }

    return {
      today: t, runs: runs, cycles: cycles, avgCycle: avgCycle, avgPeriod: avgPeriod,
      minLen: minLen, maxLen: maxLen, regular: regular,
      current: current, lastRun: lastRun, predictedNext: predictedNext, effectiveNext: effectiveNext,
      delay: delay, dayInfo: dayInfo, frame: frame, hasData: runs.length > 0
    };
  }

  root.Core = { DAY: DAY, toStr: toStr, parse: parse, addDays: addDays, diff: diff, today: today, getRuns: getRuns, analyze: analyze };
  if (typeof module !== 'undefined') module.exports = root.Core;
})(typeof window !== 'undefined' ? window : globalThis);
