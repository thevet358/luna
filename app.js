/* Луна: интерфейс. Данные хранятся только на устройстве. */
(function () {
  'use strict';
  var C = window.Core;
  var KEY = 'luna-data-v1';
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var MONTHS_N = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  var MONTHS_S = ['янв.', 'февр.', 'мар.', 'апр.', 'мая', 'июн.', 'июл.', 'авг.', 'сент.', 'окт.', 'нояб.', 'дек.'];
  var DOW = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС'];

  /* Категории отметок. single: можно выбрать только один вариант */
  var CATS = [
    { id: 'symptoms', title: 'Симптомы', icon: '🩺', cls: '', items: ['Все в порядке', 'Боли внизу живота', 'Чувствительная грудь', 'Головная боль', 'Прыщи', 'Боль в спине', 'Усталость', 'Повышенный аппетит', 'Бессонница', 'Боль в животе', 'Зуд во влагалище', 'Сухость во влагалище'] },
    { id: 'mood', title: 'Настроение', icon: '😊', cls: 'cat-mood', items: ['Спокойствие', 'Радость', 'Много энергии', 'Игривость', 'Перепады настроения', 'Раздражение', 'Грусть', 'Тревога', 'Подавленность', 'Чувство вины', 'Навязчивые мысли', 'Мало энергии', 'Апатия', 'Растерянность', 'Жесткая самокритика'] },
    { id: 'flow', title: 'Обильность месячных', icon: '🩸', cls: 'cat-sex', single: true, items: ['Скудные', 'Умеренные', 'Обильные', 'Очень обильные'] },
    { id: 'sex', title: 'Секс и сексуальное желание', icon: '❤️', cls: 'cat-sex', items: ['Секса не было', 'Секс с защитой', 'Секс без защиты', 'Оральный секс', 'Анальный секс', 'Мастурбация', 'Интимные прикосновения', 'Секс-игрушки', 'Оргазм', 'Сильное желание', 'Среднее желание', 'Слабое желание'] },
    { id: 'discharge', title: 'Вагинальные выделения', icon: '💧', cls: 'cat-dis', items: ['Выделений нет', 'Кремообразные', 'Водянистые', 'Липкие', 'Слизистые', 'Кровомажущие', 'Нетипичные', 'Белые, комковатые', 'Серые'] },
    { id: 'digestion', title: 'Пищеварение и стул', icon: '🫧', cls: '', items: ['Тошнота', 'Вздутие живота', 'Запор', 'Диарея'] },
    { id: 'pregtest', title: 'Тест на беременность', icon: '🧪', cls: 'cat-pill', single: true, items: ['Не делала', 'Положительный', 'Отрицательный', 'Бледная полоска'] },
    { id: 'ovutest', title: 'Тест на овуляцию', icon: '🥚', cls: 'cat-pill', single: true, items: ['Не делала', 'Положительный', 'Отрицательный'] },
    { id: 'other', title: 'Другое', icon: '✨', cls: '', items: ['Путешествие', 'Стресс', 'Медитация', 'Ведение дневника', 'Упражнения Кегеля', 'Дыхательные упражнения', 'Болезнь или травма', 'Алкоголь'] },
    { id: 'activity', title: 'Физическая активность', icon: '🏃‍♀️', cls: 'cat-act', items: ['Тренировки не было', 'Йога', 'Тренажерный зал', 'Аэробика и танцы', 'Плавание', 'Командный спорт', 'Бег', 'Велосипед', 'Ходьба'] },
    { id: 'pill', title: 'Оральные контрацептивы', icon: '💊', cls: 'cat-pill', single: true, items: ['Принята вовремя', 'Принята с опозданием', 'Пропущена'] }
  ];

  /* ---------- Хранение ---------- */
  var DB;
  function defaultDB() { return { v: 1, periodDays: [], logs: {}, partner: null, settings: { cycleLen: 28, periodLen: 5, pin: '', onboarded: false, name: '', view: 'me' } }; }
  function load() {
    var raw = null;
    try { if (window.Android && Android.load) raw = Android.load(); } catch (e) {}
    if (!raw) { try { raw = localStorage.getItem(KEY); } catch (e) {} }
    var d = null;
    try { d = raw ? JSON.parse(raw) : null; } catch (e) { d = null; }
    DB = normalize(d);
  }
  function normalize(d) {
    var def = defaultDB();
    if (!d || typeof d !== 'object') return def;
    d.periodDays = Array.isArray(d.periodDays) ? d.periodDays.filter(function (x) { return /^\d{4}-\d{2}-\d{2}$/.test(x); }) : [];
    d.logs = d.logs && typeof d.logs === 'object' ? d.logs : {};
    d.settings = Object.assign(def.settings, d.settings || {});
    if (!d.partner || !d.partner.data || !Array.isArray(d.partner.data.periodDays)) d.partner = null;
    d.v = 1;
    return d;
  }
  function save() {
    DB.periodDays = Array.from(new Set(DB.periodDays)).sort();
    var s = JSON.stringify(DB);
    try { localStorage.setItem(KEY, s); } catch (e) {}
    try { if (window.Android && Android.save) Android.save(s); } catch (e) {}
    A = null;
  }

  /* Кэш расчётов, сбрасывается при сохранении */
  var A = null, AV = null;
  /* Режим просмотра: свои данные или данные партнёра (только чтение) */
  function view() { return (DB.settings.view === 'partner' && DB.partner) ? 'partner' : 'me'; }
  function vdb() { return view() === 'partner' ? DB.partner.data : DB; }
  function ro() { return view() === 'partner'; }
  function pname() { return (DB.partner && DB.partner.name) || 'Партнёр'; }
  function an() { var v = view(); if (!A || A.today !== C.today() || AV !== v) { A = C.analyze(vdb()); AV = v; } return A; }

  /* ---------- Утилиты ---------- */
  var $ = function (s, el) { return (el || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plural(n, one, few, many) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }
  function days(n) { return n + ' ' + plural(n, 'день', 'дня', 'дней'); }
  function fmt(s) { var d = C.parse(s); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }
  function fmtS(s) { var d = C.parse(s); return d.getUTCDate() + ' ' + MONTHS_S[d.getUTCMonth()]; }
  function dowIdx(s) { return (C.parse(s).getUTCDay() + 6) % 7; }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.add('hidden'); }, 2200);
  }
  function hasLog(d) {
    var l = vdb().logs[d]; if (!l) return false;
    return Object.keys(l).some(function (k) { var v = l[k]; return Array.isArray(v) ? v.length : !!v; });
  }

  /* ---------- Модальные окна (вместо alert/confirm, которые не работают в WebView) ---------- */
  function modal(html, bind) {
    var m = $('#modal');
    m.innerHTML = '<div class="mbox">' + html + '</div>';
    m.classList.remove('hidden');
    m.onclick = function (e) { if (e.target === m) closeModal(); };
    if (bind) bind(m);
  }
  function closeModal() { var m = $('#modal'); m.classList.add('hidden'); m.innerHTML = ''; }
  function confirmBox(title, text, okText, danger, cb) {
    modal('<h3>' + esc(title) + '</h3><p class="muted">' + esc(text) + '</p>' +
      '<button class="btn ' + (danger ? 'danger' : '') + '" id="mOk">' + esc(okText) + '</button>' +
      '<button class="btn ghost" id="mNo">Отмена</button>', function (m) {
      $('#mOk', m).onclick = function () { closeModal(); cb(); };
      $('#mNo', m).onclick = closeModal;
    });
  }

  /* ---------- Навигация ---------- */
  var tab = 'today', calMonth = null, calEdit = false, tipsWho = 'him', tipsPhase = null;
  function go(t) { tab = t; calEdit = false; render(); $('#screen').scrollTop = 0; }
  document.querySelectorAll('#tabs button').forEach(function (b) { b.onclick = function () { go(b.dataset.tab); }; });

  function render() {
    document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === tab); });
    if (!DB.settings.onboarded) { $('#tabs').classList.add('hidden'); return renderOnboarding(); }
    $('#tabs').classList.remove('hidden');
    ({ today: renderToday, calendar: renderCalendar, history: renderHistory, tips: renderTips, settings: renderSettings })[tab]();
    if (DB.partner && tab !== 'settings') {
      $('#screen').insertAdjacentHTML('afterbegin', '<div class="seg vsw"><button data-v="me" class="' + (view() === 'me' ? 'on' : '') + '">👤 Мои данные</button>' +
        '<button data-v="partner" class="' + (view() === 'partner' ? 'on' : '') + '">💞 ' + esc(pname()) + '</button></div>');
      document.querySelectorAll('.vsw button').forEach(function (b) {
        b.onclick = function () { DB.settings.view = b.dataset.v; calEdit = false; save(); render(); };
      });
    }
  }

  /* ---------- Первый запуск ---------- */
  function renderOnboarding() {
    var t = C.today();
    $('#screen').innerHTML =
      '<div class="onb"><div class="logo">🌙</div><h1 style="text-align:center">Луна</h1>' +
      '<p class="muted" style="text-align:center;margin-top:0">Календарь цикла, который работает без интернета.<br>Все данные хранятся только на этом телефоне.</p>' +
      '<div class="card"><h3>Когда начались последние месячные?</h3>' +
      '<input type="date" class="inp" id="oStart" max="' + t + '" value="' + C.addDays(t, -14) + '">' +
      '<div class="field" style="margin-top:12px"><label>Обычная длина цикла, дней<input type="number" id="oCycle" min="15" max="60" value="28" inputmode="numeric"></label>' +
      '<label>Длительность месячных, дней<input type="number" id="oPer" min="1" max="10" value="5" inputmode="numeric"></label></div>' +
      '<p class="disclaimer">Не знаешь точно? Оставь 28 и 5, приложение уточнит прогноз после 2-3 циклов.</p></div>' +
      '<button class="btn" id="oGo">Начать</button>' +
      '<button class="btn ghost" id="oSkip">Пропустить</button>' +
      '<button class="btn ghost" id="oPartner">💞 Я парень: хочу видеть данные девушки</button></div>';
    $('#oGo').onclick = function () {
      var s = $('#oStart').value, cl = +$('#oCycle').value || 28, pl = +$('#oPer').value || 5;
      DB.settings.cycleLen = Math.min(60, Math.max(15, cl));
      DB.settings.periodLen = Math.min(10, Math.max(1, pl));
      if (s && s <= t) for (var i = 0; i < DB.settings.periodLen; i++) { var d = C.addDays(s, i); if (d <= t) DB.periodDays.push(d); }
      DB.settings.onboarded = true; save(); go('today');
    };
    $('#oSkip').onclick = function () { DB.settings.onboarded = true; save(); go('today'); };
    $('#oPartner').onclick = function () { DB.settings.onboarded = true; DB.settings.view = 'partner'; save(); go('settings'); importPartner(); };
  }

  /* ---------- Сегодня ---------- */
  function renderToday() {
    var a = an(), t = a.today, info = a.dayInfo(t);
    var weekStart = C.addDays(t, -1);
    var week = '';
    for (var i = 0; i < 7; i++) {
      var d = C.addDays(weekStart, i), di = a.dayInfo(d);
      week += '<div class="wd ' + (d === t ? 'today' : '') + '" data-d="' + d + '"><span class="l">' + (d === t ? 'сегодня' : DOW[dowIdx(d)]) + '</span>' +
        '<span class="n t-' + di.type + '">' + C.parse(d).getUTCDate() + '</span></div>';
    }

    var pre = '', big = '', sub = '', ringColor = 'var(--primary)', ringP = 0;
    if (!a.hasData) {
      pre = 'Добро пожаловать'; big = 'Нет данных'; sub = 'Отметь начало месячных';
    } else if (info.isPeriod) {
      var run = a.runs.filter(function (r) { return r.start <= t && r.end >= t; })[0] || a.current;
      pre = 'Месячные'; big = 'День ' + (C.diff(run.start, t) + 1); sub = 'Следующий цикл ~' + fmtS(C.addDays(run.start, a.avgCycle));
      ringColor = 'var(--period)';
    } else if (a.delay > 0) {
      pre = 'Задержка'; big = days(a.delay); sub = 'Ожидались ' + fmt(a.predictedNext); ringColor = 'var(--luteal)'; ringP = 100;
    } else if (a.effectiveNext === t) {
      pre = 'Месячные'; big = 'Сегодня'; sub = 'по прогнозу'; ringColor = 'var(--period)'; ringP = 100;
    } else {
      var left = C.diff(t, a.effectiveNext);
      pre = 'Месячные через'; big = days(left); sub = fmt(a.effectiveNext);
      if (info.ovulation && t < info.ovulation) sub += ' · овуляция через ' + days(C.diff(t, info.ovulation));
      else if (info.ovulation === t) sub = 'Сегодня день овуляции';
    }
    if (a.hasData && info.cd) ringP = ringP || Math.min(100, Math.round(info.cd / C.diff(info.cycleStart, info.cycleNext) * 100));
    if (info.type === 'ovulation' || info.type === 'fertile') ringColor = 'var(--fertile)';

    var phase = info.phase ? PHASES[info.phase] : null;
    var chanceTxt = { low: 'Низкая вероятность забеременеть', medium: 'Средняя вероятность забеременеть', high: 'Высокая вероятность забеременеть' }[info.chance];

    var log = vdb().logs[t] || {}, tags = [];
    CATS.forEach(function (c) { var v = log[c.id]; if (Array.isArray(v)) tags = tags.concat(v); else if (v) tags.push(v); });

    var tipHim = '', tipHer = '', partnerInfo2 = '';
    if (phase) {
      var dayIdx = Math.floor(C.parse(t) / C.DAY);
      tipHim = phase.him[dayIdx % phase.him.length];
      tipHer = phase.her[dayIdx % phase.her.length];
    }

    var partnerInfo = '';
    if (ro()) {
      var age = C.diff(DB.partner.updatedAt.slice(0, 10), t);
      partnerInfo = '<div class="card small ' + (age >= 3 ? 'stale' : '') + '">💞 ' + esc(pname()) + ': данные обновлены ' +
        (age <= 0 ? 'сегодня' : age === 1 ? 'вчера' : days(age) + ' назад') + ' в ' + DB.partner.updatedAt.slice(11, 16) +
        (age >= 3 ? '. Попроси прислать свежий код.' : '') + '</div>';
      var recent = '';
      for (var r = 0; r < 7; r++) {
        var rd = C.addDays(t, -r), rl = vdb().logs[rd]; if (!rl) continue;
        var rt = [];
        CATS.forEach(function (c) { var v = rl[c.id]; if (Array.isArray(v)) rt = rt.concat(v); else if (v) rt.push(v); });
        if (rl.note) rt.push('📝 ' + rl.note);
        if (rt.length) recent += '<div class="cyc" data-d="' + rd + '"><b>' + (r === 0 ? 'Сегодня' : r === 1 ? 'Вчера' : fmt(rd)) + '</b><div class="logged" style="margin-top:6px">' +
          rt.map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</div></div>';
      }
      partnerInfo2 = recent ? '<h2>Последние отметки</h2><div class="card">' + recent + '</div>' : '<div class="card muted small">За последнюю неделю отметок нет.</div>';
    }
    $('#screen').innerHTML = partnerInfo +
      '<div class="topbar"><span class="date">' + fmt(t) + '</span><span class="muted small">' + (info.cd ? 'День цикла ' + info.cd : '') + '</span></div>' +
      '<div class="week">' + week + '</div>' +
      '<div class="hero"><div class="ring" style="--ring-color:' + ringColor + ';--ring-p:' + ringP + '%"><div class="pre">' + pre + '</div><div class="big">' + big + '</div><div class="sub">' + sub + '</div></div>' +
      (phase ? '<span class="phase-pill" style="background:' + phase.color + '">' + phase.emoji + ' ' + phase.name + '</span>' : '') +
      (chanceTxt && a.hasData ? '<div class="chance ' + info.chance + '">' + chanceTxt + ' *</div>' : '') + '</div>' +
      (a.hasData ? '<div style="height:14px"></div>' + energyCard(t) : '') +
      (ro() ? partnerInfo2 : '<div class="actions">' +
      '<button class="act p" id="bPeriod"><span class="ic">🩸</span>' + (info.isPeriod ? 'Месячные закончились' : 'Месячные начались') + '</button>' +
      '<button class="act" id="bLog"><span class="ic">✏️</span>Отметить самочувствие</button></div>') +
      (tags.length && !ro() ? '<div class="card"><h3>Отмечено сегодня</h3><div class="logged">' + tags.map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</div></div>' : '') +
      (phase ? '<div class="card tipcard" style="border-color:' + phase.color + '"><div class="who">💙 Совет для него</div>' + esc(tipHim) + '</div>' +
        '<div class="card tipcard" style="border-color:' + phase.color + '"><div class="who">💗 Совет для неё</div>' + esc(tipHer) + '</div>' +
        '<button class="btn ghost" id="bTips">Все советы для этой фазы</button>' : '') +
      '<p class="disclaimer">* Прогноз основан на календарном методе и является оценкой. Не используйте его как способ контрацепции. Приложение не ставит диагнозы.</p>';

    document.querySelectorAll('.wd').forEach(function (el) { el.onclick = function () { if (el.dataset.d <= t) openLog(el.dataset.d); }; });
    if ($('#bLog')) $('#bLog').onclick = function () { openLog(t); };
    if ($('#bPeriod')) $('#bPeriod').onclick = function () { info.isPeriod ? endPeriod(t) : startPeriod(t); };
    document.querySelectorAll('.cyc[data-d]').forEach(function (el) { el.onclick = function () { openLog(el.dataset.d); }; });
    if ($('#bTips')) $('#bTips').onclick = function () { tipsPhase = info.phase; go('tips'); };
  }

  function startPeriod(d) {
    var len = an().avgPeriod, t = C.today();
    for (var i = 0; i < len; i++) { var x = C.addDays(d, i); if (x <= C.addDays(t, len)) DB.periodDays.push(x); }
    save(); render();
    toast('Отмечено ' + days(len) + '. Даты можно поправить в календаре');
  }
  function endPeriod(d) {
    // Убираем дни текущей серии после d
    var run = an().runs.filter(function (r) { return r.start <= d && r.end >= d; })[0];
    if (run) DB.periodDays = DB.periodDays.filter(function (x) { return !(x > d && x <= run.end); });
    save(); render(); toast('Готово, месячные закончились ' + fmt(d));
  }

  /* ---------- Календарь ---------- */
  function renderCalendar() {
    var a = an(), t = a.today;
    if (!calMonth) calMonth = t.slice(0, 7);
    var y = +calMonth.slice(0, 4), m = +calMonth.slice(5, 7);
    var first = calMonth + '-01';
    var offset = dowIdx(first);
    var dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var set = new Set(vdb().periodDays);
    var cells = DOW.map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < offset; i++) cells += '<div class="cd out"></div>';
    for (var dn = 1; dn <= dim; dn++) {
      var d = calMonth + '-' + (dn < 10 ? '0' : '') + dn;
      var info = a.dayInfo(d);
      var type = calEdit ? (set.has(d) ? 'period' : 'none') : info.type;
      cells += '<button class="cd t-' + type + (d === t ? ' today' : '') + (d > t ? ' future' : '') + '" data-d="' + d + '">' + dn +
        (!calEdit && hasLog(d) ? '<span class="dot"></span>' : '') + '</button>';
    }
    $('#screen').innerHTML =
      '<h1>Календарь</h1>' +
      (calEdit ? '<div class="editbar">✏️ Нажимай на дни, чтобы отметить или снять месячные. Потом нажми «Готово».</div>' : '') +
      '<div class="card"><div class="cal-head"><button id="pm">‹</button><b>' + MONTHS_N[m - 1] + ' ' + y + '</b><button id="nm">›</button></div>' +
      '<div class="cal-grid">' + cells + '</div>' +
      (calEdit ? '' : '<div class="legend"><span><i style="background:var(--period)"></i>Месячные</span><span><i style="border:2px dashed var(--period)"></i>Прогноз</span>' +
        '<span><i style="background:var(--fertile-soft);border:1px solid var(--fertile)"></i>Фертильные дни</span><span><i style="background:var(--ov)"></i>Овуляция</span>' +
        '<span><i style="background:var(--primary);width:6px;height:6px"></i>Есть отметки</span></div>') + '</div>' +
      (ro() ? '' : '<button class="btn ' + (calEdit ? '' : 'period') + '" id="edit">' + (calEdit ? 'Готово' : 'Изменить даты месячных') + '</button>') +
      (calEdit ? '' : '<button class="btn ghost" id="toToday">К сегодняшнему дню</button><p class="muted small">Нажми на день, чтобы посмотреть или добавить отметки.</p>');

    $('#pm').onclick = function () { calMonth = shiftMonth(calMonth, -1); renderCalendar(); };
    $('#nm').onclick = function () { calMonth = shiftMonth(calMonth, 1); renderCalendar(); };
    if ($('#edit')) $('#edit').onclick = function () { calEdit = !calEdit; renderCalendar(); };
    if ($('#toToday')) $('#toToday').onclick = function () { calMonth = t.slice(0, 7); renderCalendar(); };
    document.querySelectorAll('.cd[data-d]').forEach(function (el) {
      el.onclick = function () {
        var d = el.dataset.d;
        if (calEdit) {
          if (d > C.addDays(t, 10)) return toast('Нельзя отметить так далеко в будущем');
          if (set.has(d)) DB.periodDays = DB.periodDays.filter(function (x) { return x !== d; }); else DB.periodDays.push(d);
          save(); renderCalendar();
        } else if (d <= t) openLog(d);
        else { var i = a.dayInfo(d); toast(fmt(d) + ': ' + ({ predPeriod: 'ожидаются месячные', ovulation: 'ожидается овуляция', fertile: 'фертильный день', none: 'прогноз', period: 'месячные' })[i.type]); }
      };
    });
  }
  function shiftMonth(ym, n) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n;
    var d = new Date(Date.UTC(y, m, 1));
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2);
  }

  /* ---------- Отметки дня ---------- */
  var logDate = null;
  function openLog(d) { logDate = d; renderLog(); $('#sheet').classList.remove('hidden'); }
  function closeLog() { $('#sheet').classList.add('hidden'); $('#sheet').innerHTML = ''; render(); }
  function renderLog() {
    var t = C.today(), d = logDate, a = an(), info = a.dayInfo(d);
    var log = vdb().logs[d] || {}, RO = ro();
    var title = d === t ? 'Сегодня' : (d === C.addDays(t, -1) ? 'Вчера' : fmt(d));
    var html = '<div class="sh-head"><button id="lPrev">‹</button><div class="sh-title"><b>' + title + '</b><span class="muted small">' +
      (info.cd ? info.cd + '-й день цикла' : '') + '</span></div><button id="lNext" ' + (d >= t ? 'disabled' : '') + '>›</button></div><div class="sh-body">';
    if (RO) {
      html += '<div class="card small">💞 ' + esc(pname()) + ': отметки (только просмотр)</div>' +
        '<div class="card"><b>Месячные:</b> ' + (info.isPeriod ? '🩸 да' : 'нет') + '</div>';
      var any = false;
      CATS.forEach(function (c) {
        var v = log[c.id], arr = Array.isArray(v) ? v : (v ? [v] : []);
        if (!arr.length) return; any = true;
        html += '<div class="card ' + c.cls + '"><h3>' + c.icon + ' ' + c.title + '</h3><div class="chips">' +
          arr.map(function (it) { return '<span class="chip on">' + esc(it) + '</span>'; }).join('') + '</div></div>';
      });
      if (log.weight || log.temp) { any = true; html += '<div class="card"><h3>📏 Показатели</h3>' + (log.weight ? 'Вес: ' + esc(log.weight) + ' кг<br>' : '') + (log.temp ? 'Базальная t°: ' + esc(log.temp) : '') + '</div>'; }
      if (log.note) { any = true; html += '<div class="card"><h3>📝 Заметка</h3><div style="white-space:pre-wrap;line-height:1.4">' + esc(log.note) + '</div></div>'; }
      if (!any) html += '<div class="card muted">В этот день отметок нет.</div>';
      html += '<button class="btn" id="lDone">Закрыть</button></div>';
      $('#sheet').innerHTML = html;
      $('#lPrev').onclick = function () { logDate = C.addDays(d, -1); renderLog(); };
      $('#lNext').onclick = function () { if (d < t) { logDate = C.addDays(d, 1); renderLog(); } };
      $('#lDone').onclick = closeLog;
      return;
    }
    html += '<div class="card"><div class="row"><div><b>Месячные в этот день</b><div class="muted small">' + (info.isPeriod ? 'Отмечены' : 'Не отмечены') + '</div></div>' +
      '<button class="chip ' + (info.isPeriod ? 'on' : '') + '" id="lPer" style="' + (info.isPeriod ? 'background:var(--period);color:#fff;border-color:var(--period)' : '') + '">🩸 ' + (info.isPeriod ? 'Да' : 'Отметить') + '</button></div></div>';
    CATS.forEach(function (c) {
      if (c.id === 'flow' && !info.isPeriod) return;
      var val = log[c.id];
      html += '<div class="card ' + c.cls + '"><h3>' + c.icon + ' ' + c.title + '</h3><div class="chips">' +
        c.items.map(function (it) {
          var on = c.single ? val === it : (Array.isArray(val) && val.indexOf(it) >= 0);
          return '<button class="chip ' + (on ? 'on' : '') + '" data-c="' + c.id + '" data-v="' + esc(it) + '">' + esc(it) + '</button>';
        }).join('') + '</div></div>';
    });
    html += '<div class="card"><h3>📏 Показатели</h3><div class="field">' +
      '<label>Вес, кг<input type="number" step="0.1" inputmode="decimal" id="lW" value="' + esc(log.weight || '') + '"></label>' +
      '<label>Базальная t°<input type="number" step="0.01" inputmode="decimal" id="lT" value="' + esc(log.temp || '') + '"></label></div></div>' +
      '<div class="card"><h3>📝 Заметка</h3><textarea id="lN" placeholder="Как прошёл день?">' + esc(log.note || '') + '</textarea></div>' +
      '<button class="btn" id="lDone">Готово</button></div>';
    var sh = $('#sheet'); sh.innerHTML = html;

    $('#lPrev').onclick = function () { logDate = C.addDays(d, -1); renderLog(); };
    $('#lNext').onclick = function () { if (d < t) { logDate = C.addDays(d, 1); renderLog(); } };
    $('#lDone').onclick = closeLog;
    $('#lPer').onclick = function () {
      if (info.isPeriod) DB.periodDays = DB.periodDays.filter(function (x) { return x !== d; }); else DB.periodDays.push(d);
      save(); renderLog();
    };
    sh.querySelectorAll('.chip[data-c]').forEach(function (b) {
      b.onclick = function () {
        var cat = CATS.filter(function (c) { return c.id === b.dataset.c; })[0], v = b.dataset.v;
        var l = DB.logs[d] || (DB.logs[d] = {});
        if (cat.single) l[cat.id] = l[cat.id] === v ? '' : v;
        else {
          var arr = l[cat.id] || (l[cat.id] = []);
          var i = arr.indexOf(v);
          if (i >= 0) arr.splice(i, 1); else arr.push(v);
        }
        b.classList.toggle('on');
        if (cat.single) sh.querySelectorAll('.chip[data-c="' + cat.id + '"]').forEach(function (o) { if (o !== b) o.classList.remove('on'); });
        save();
      };
    });
    function bindInput(id, key) {
      $(id, sh).oninput = function () { var l = DB.logs[d] || (DB.logs[d] = {}); l[key] = this.value; save(); };
    }
    bindInput('#lW', 'weight'); bindInput('#lT', 'temp'); bindInput('#lN', 'note');
  }

  /* ---------- Циклы и статистика ---------- */
  function renderHistory() {
    var a = an(), t = a.today;
    if (!a.hasData) {
      $('#screen').innerHTML = '<h1>Мои циклы</h1><div class="card"><p class="muted">Пока нет данных. Отметь месячные на главном экране или в календаре.</p></div>';
      return;
    }
    var last = a.cycles[a.cycles.length - 1];
    var lastPer = a.runs.filter(function (r) { return r.end < t; }).slice(-1)[0];
    function badge(ok) { return ok == null ? '' : (ok ? '<span class="badge ok">✓ НОРМА</span>' : '<span class="badge warn">! ВНЕ НОРМЫ</span>'); }
    var html = '<h1>Мои циклы</h1><div class="card">' +
      '<div class="stat"><div><div class="muted small">Длина предыдущего цикла</div><div class="v">' + (last ? days(last.len) : '-') + '</div></div>' + (last ? badge(last.len >= 21 && last.len <= 35) : '') + '</div>' +
      '<div class="stat"><div><div class="muted small">Длина предыдущих месячных</div><div class="v">' + (lastPer ? days(lastPer.len) : '-') + '</div></div>' + (lastPer ? badge(lastPer.len >= 2 && lastPer.len <= 7) : '') + '</div>' +
      '<div class="stat"><div><div class="muted small">Колебания длины цикла</div><div class="v">' + (a.minLen != null && a.cycles.length >= 2 ? a.minLen + '-' + a.maxLen + ' ' + plural(a.maxLen, 'день', 'дня', 'дней') : '-') + '</div></div>' +
      (a.regular == null ? '<span class="muted small">нужно 2+ цикла</span>' : (a.regular ? '<span class="badge ok">✓ РЕГУЛЯРНЫЙ</span>' : '<span class="badge warn">! НЕРЕГУЛЯРНЫЙ</span>')) + '</div>' +
      '<div class="stat"><div><div class="muted small">Средний цикл / месячные (для прогноза)</div><div class="v">' + a.avgCycle + ' / ' + a.avgPeriod + ' дн.</div></div></div></div>';

    html += '<h2>История циклов</h2><div class="card">';
    var cur = a.current;
    if (cur) {
      var curLen = C.diff(cur.start, t) + 1;
      html += '<div class="cyc"><div class="row"><b>Текущий цикл: ' + days(curLen) + '</b></div><div class="muted small">Начался ' + fmtS(cur.start) + '</div>' + dotsFor(cur.start, curLen, a) + '</div>';
    }
    a.cycles.slice().reverse().forEach(function (c) {
      html += '<div class="cyc"><b>' + days(c.len) + '</b><div class="muted small">' + fmtS(c.start) + ' - ' + fmtS(c.end) + '</div>' + dotsFor(c.start, c.len, a) + '</div>';
    });
    html += '</div>';

    // Частые симптомы по фазам за всё время
    var counts = {};
    var VL = vdb().logs;
    Object.keys(VL).forEach(function (d) {
      var ph = a.dayInfo(d).phase; if (!ph) return;
      var l = VL[d];
      ['symptoms', 'mood'].forEach(function (k) {
        (l[k] || []).forEach(function (v) { if (v === 'Все в порядке') return; counts[ph] = counts[ph] || {}; counts[ph][v] = (counts[ph][v] || 0) + 1; });
      });
    });
    var phs = PHASE_ORDER.filter(function (p) { return counts[p]; });
    if (phs.length) {
      html += '<h2>Что чаще бывает в каждой фазе</h2><div class="card">';
      phs.forEach(function (p) {
        var top = Object.keys(counts[p]).sort(function (x, y) { return counts[p][y] - counts[p][x]; }).slice(0, 5);
        html += '<div class="cyc"><b>' + PHASES[p].emoji + ' ' + PHASES[p].name + '</b><div class="logged" style="margin-top:8px">' +
          top.map(function (x) { return '<span class="tag">' + esc(x) + ' ×' + counts[p][x] + '</span>'; }).join('') + '</div></div>';
      });
      html += '</div>';
    }
    html += '<p class="disclaimer">Норма длины цикла у взрослых обычно 21-35 дней, месячных 2-7 дней. Если цикл резко изменился, месячных нет больше 90 дней или есть сильная боль, обратитесь к гинекологу.</p>';
    $('#screen').innerHTML = html;
  }
  function dotsFor(start, len, a) {
    var s = '<div class="dots">';
    for (var i = 0; i < len; i++) {
      var inf = a.dayInfo(C.addDays(start, i));
      s += '<i class="' + (inf.isPeriod ? 'p' : inf.type === 'ovulation' ? 'o' : inf.type === 'fertile' ? 'f' : '') + '"></i>';
    }
    return s + '</div>';
  }

  /* ---------- Советы ---------- */
  function renderTips() {
    var a = an(), curPhase = a.hasData ? a.dayInfo(a.today).phase : null;
    var p = tipsPhase || curPhase || 'menstrual';
    var ph = PHASES[p];
    $('#screen').innerHTML = '<h1>Советы по фазам</h1>' +
      '<div class="seg"><button data-w="him" class="' + (tipsWho === 'him' ? 'on' : '') + '">💙 Для него</button><button data-w="her" class="' + (tipsWho === 'her' ? 'on' : '') + '">💗 Для неё</button></div>' +
      '<div class="phases">' + PHASE_ORDER.map(function (k) {
        return '<button data-p="' + k + '" class="' + (k === p ? 'on' : '') + '">' + PHASES[k].emoji + ' ' + PHASES[k].name.split(' (')[0] + (k === curPhase ? '<span class="now">сейчас</span>' : '') + '</button>';
      }).join('') + '</div>' +
      '<div class="card" style="border-top:4px solid ' + ph.color + '"><h3>' + ph.emoji + ' ' + ph.name + '</h3><p class="muted" style="margin:0;line-height:1.45">' + ph.about + '</p></div>' +
      '<div class="card"><h3>' + (tipsWho === 'him' ? 'Что лучше делать парню' : 'Как вести себя с парнем и заботиться о себе') + '</h3><ul class="tips">' +
      ph[tipsWho].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<p class="disclaimer">Это общие тенденции. У каждой цикл ощущается по-своему, поэтому лучший совет: разговаривать друг с другом и замечать закономерности в отметках.</p>';
    document.querySelectorAll('.seg button').forEach(function (b) { b.onclick = function () { tipsWho = b.dataset.w; renderTips(); }; });
    document.querySelectorAll('.phases button').forEach(function (b) { b.onclick = function () { tipsPhase = b.dataset.p; renderTips(); }; });
    var on = $('.phases button.on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 16;
  }

  /* ---------- Настройки ---------- */
  function renderSettings() {
    var s = DB.settings;
    $('#screen').innerHTML = '<h1>Настройки</h1>' +
      '<div class="card"><h3>Цикл</h3><p class="muted small" style="margin-top:0">Используется, пока не накопится 2+ цикла. Потом прогноз считается по твоей истории.</p>' +
      '<div class="field"><label>Длина цикла<input type="number" id="sC" min="15" max="60" value="' + s.cycleLen + '"></label>' +
      '<label>Длина месячных<input type="number" id="sP" min="1" max="10" value="' + s.periodLen + '"></label></div></div>' +
      '<div class="card"><h3>💞 Партнёр</h3>' +
      '<p class="muted small" style="margin-top:0">Отправь код партнёру в Telegram, он вставит его у себя и увидит твой календарь, прогноз и отметки за последние 2 месяца. Чтобы обновить данные у партнёра, просто пришли новый код.</p>' +
      '<label class="small muted">Твоё имя (так тебя увидит партнёр)<input class="inp" id="sName" maxlength="20" placeholder="Например, Настя" value="' + esc(s.name) + '"></label>' +
      '<button class="btn" id="sShare" style="margin-top:12px">📤 Отправить данные партнёру</button>' +
      '<button class="btn ghost" id="sRecv">📥 Вставить код от партнёра</button>' +
      (DB.partner ? '<p class="small muted">Сейчас загружены данные: <b>' + esc(pname()) + '</b>, обновлены ' + fmt(DB.partner.updatedAt.slice(0, 10)) + ' в ' + DB.partner.updatedAt.slice(11, 16) + '.</p>' +
        '<button class="btn danger" id="sPDel">Удалить данные партнёра</button>' : '') + '</div>' +
      '<div class="card"><h3>🔒 Защита PIN-кодом</h3><p class="muted small" style="margin-top:0">' + (s.pin ? 'PIN-код включён.' : 'Приложение откроется только после ввода 4 цифр.') + '</p>' +
      '<button class="btn ghost" id="sPin">' + (s.pin ? 'Отключить PIN-код' : 'Установить PIN-код') + '</button></div>' +
      '<div class="card"><h3>💾 Резервная копия</h3><p class="muted small" style="margin-top:0">Данные хранятся только на этом телефоне. Делай копию раз в месяц и сохраняй файл в «Файлы» или в «Избранное» Telegram. Так данные не пропадут при смене телефона или переустановке.</p>' +
      '<button class="btn ghost" id="sExp">Сохранить копию</button><button class="btn ghost" id="sImp">Восстановить из копии</button></div>' +
      '<div class="card"><h3>О приложении</h3><p class="muted small" style="margin:0;line-height:1.45">Луна 1.3. Работает полностью офлайн, ничего не отправляет в интернет. Прогнозы основаны на календарном методе и не заменяют врача и контрацепцию.</p></div>' +
      '<button class="btn danger" id="sDel">Удалить все данные</button>';

    function num(id, key, min, max) {
      $(id).onchange = function () { var v = Math.round(+this.value); if (v >= min && v <= max) { DB.settings[key] = v; save(); toast('Сохранено'); } else { this.value = DB.settings[key]; toast('Допустимо ' + min + '-' + max); } };
    }
    num('#sC', 'cycleLen', 15, 60); num('#sP', 'periodLen', 1, 10);
    $('#sPin').onclick = function () {
      if (s.pin) { confirmBox('Отключить PIN?', 'Приложение будет открываться без кода.', 'Отключить', false, function () { DB.settings.pin = ''; save(); renderSettings(); }); }
      else setPin();
    };
    $('#sExp').onclick = exportData;
    $('#sName').onchange = function () { DB.settings.name = this.value.trim(); save(); toast('Сохранено'); };
    $('#sShare').onclick = function () { DB.settings.name = $('#sName').value.trim(); save(); sharePartner(); };
    $('#sRecv').onclick = importPartner;
    if ($('#sPDel')) $('#sPDel').onclick = function () {
      confirmBox('Удалить данные партнёра?', 'Календарь и отметки партнёра исчезнут с этого телефона. Твои собственные данные останутся.', 'Удалить', true, function () {
        DB.partner = null; DB.settings.view = 'me'; save(); renderSettings(); toast('Данные партнёра удалены');
      });
    };
    $('#sImp').onclick = importData;
    $('#sDel').onclick = function () {
      confirmBox('Удалить все данные?', 'Все отметки и история циклов будут удалены без возможности восстановления. Сначала лучше сохранить копию.', 'Удалить навсегда', true, function () {
        DB = defaultDB(); save(); tab = 'today'; render();
      });
    };
  }

  /* Резервная копия: сжатый код, сохраняется файлом или текстом */
  var BPREFIX = 'LUNA_BACKUP2:';
  function exportData() {
    var fname = 'luna-backup-' + C.today() + '.txt';
    pack(DB, BPREFIX).then(function (text) {
      if (window.Android && Android.saveFile) { Android.saveFile(fname, text); return; }
      if (window.Android && Android.share) { Android.share(text); return; }
      var file = null;
      try { file = new File([text], fname, { type: 'text/plain' }); } catch (e) {}
      var canFile = file && navigator.canShare && navigator.canShare({ files: [file] });
      modal('<h3>💾 Резервная копия</h3><p class="muted small">Сохрани файл в «Файлы» (кнопка «Сохранить в Файлы») или отправь себе в Telegram. Чтобы восстановить: «Ещё» → «Восстановить из копии» → «Выбрать файл».</p>' +
        '<button class="btn" id="eFile">📁 Сохранить файлом</button>' +
        '<button class="btn ghost" id="eCopy">Скопировать текстом</button><button class="btn ghost" id="eClose">Закрыть</button>', function (m) {
        $('#eFile', m).onclick = function () {
          if (canFile) { navigator.share({ files: [file], title: 'Луна: резервная копия' }).catch(function () {}); return; }
          var url = URL.createObjectURL(new Blob([text], { type: 'text/plain' })), aEl = document.createElement('a');
          aEl.href = url; aEl.download = fname; document.body.appendChild(aEl); aEl.click(); aEl.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
        };
        $('#eCopy', m).onclick = function () {
          var ok = false;
          try { if (navigator.clipboard) { navigator.clipboard.writeText(text); ok = true; } } catch (e) {}
          if (!ok) { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); }
          toast(ok ? 'Скопировано' : 'Не получилось скопировать, сохрани файлом');
        };
        $('#eClose', m).onclick = closeModal;
      });
    }).catch(function () { toast('Не получилось создать копию'); });
  }
  function restoreFromText(v) {
    v = (v || '').trim();
    var p;
    if (v.indexOf(BPREFIX) >= 0) p = unpack(v, BPREFIX);
    else p = Promise.resolve().then(function () { return JSON.parse(v.slice(v.indexOf('{'))); }); // старый формат LUNA_BACKUP:{...}
    return p.then(function (d) {
      if (!d || !Array.isArray(d.periodDays)) throw new Error('bad');
      var keepView = DB.settings.view;
      DB = normalize(d); DB.settings.onboarded = true; if (!DB.partner) DB.settings.view = 'me';
      save(); closeModal(); tab = 'today'; render(); toast('Данные восстановлены');
    });
  }
  function importData() {
    modal('<h3>Восстановить из копии</h3><p class="muted small">Выбери сохранённый файл копии или вставь её текст. Текущие данные на этом телефоне будут заменены.</p>' +
      '<button class="btn" id="iFileBtn">📁 Выбрать файл</button><input type="file" id="iFile" accept=".txt,.json,text/plain,application/json" style="display:none">' +
      '<textarea id="iT" placeholder="или вставь текст копии сюда" style="margin-top:12px"></textarea>' +
      '<button class="btn ghost" id="iGo">Восстановить из текста</button><button class="btn ghost" id="iNo">Отмена</button>', function (m) {
      function fail() { toast('Не получилось прочитать копию. Проверь, что это файл копии Луны'); }
      $('#iNo', m).onclick = closeModal;
      $('#iFileBtn', m).onclick = function () { $('#iFile', m).click(); };
      $('#iFile', m).onchange = function () {
        var f = this.files && this.files[0]; if (!f) return;
        var r = new FileReader();
        r.onload = function () { restoreFromText(String(r.result)).catch(fail); };
        r.onerror = fail;
        r.readAsText(f);
      };
      $('#iGo', m).onclick = function () { restoreFromText($('#iT', m).value).catch(fail); };
    });
  }
  /* ---------- Уровень сил ---------- */
  // Влияние отметок на силы (в процентах)
  var EN_MOD = {
    'Усталость': -12, 'Мало энергии': -15, 'Апатия': -10, 'Подавленность': -10, 'Бессонница': -10,
    'Боли внизу живота': -8, 'Боль в животе': -8, 'Головная боль': -8, 'Боль в спине': -6, 'Чувствительная грудь': -3,
    'Тошнота': -8, 'Диарея': -6, 'Вздутие живота': -4, 'Запор': -3,
    'Перепады настроения': -5, 'Тревога': -6, 'Грусть': -5, 'Раздражение': -4, 'Растерянность': -4,
    'Чувство вины': -4, 'Навязчивые мысли': -4, 'Жесткая самокритика': -4,
    'Болезнь или травма': -15, 'Стресс': -8, 'Алкоголь': -5,
    'Обильные': -6, 'Очень обильные': -10,
    'Много энергии': 15, 'Радость': 6, 'Спокойствие': 5, 'Игривость': 5, 'Все в порядке': 5,
    'Медитация': 3, 'Дыхательные упражнения': 2, 'Йога': 3, 'Ходьба': 2
  };
  // Базовый уровень по фазе: ниже в месячные, растёт к овуляции, падает к концу цикла
  function phaseBase(info) {
    var len = C.diff(info.cycleStart, info.cycleNext), cd = info.cd, ovcd = C.diff(info.cycleStart, info.ovulation) + 1;
    if (info.phase === 'menstrual') return 42 + Math.min(cd, 6) * 3;
    if (info.phase === 'follicular') return 62 + 18 * Math.min(1, cd / Math.max(1, ovcd - 5));
    if (info.phase === 'ovulation') return 85;
    return 75 - 25 * Math.min(1, Math.max(0, (cd - ovcd) / Math.max(1, len - ovcd)));
  }
  function energy(d) {
    var info = an().dayInfo(d); if (!info.phase) return null;
    var base = Math.round(phaseBase(info)), l = vdb().logs[d] || {}, reasons = [], delta = 0;
    ['symptoms', 'mood', 'flow', 'digestion', 'other', 'activity'].forEach(function (k) {
      var v = l[k], arr = Array.isArray(v) ? v : (v ? [v] : []);
      arr.forEach(function (x) { if (EN_MOD[x]) { delta += EN_MOD[x]; reasons.push([x, EN_MOD[x]]); } });
    });
    delta = Math.max(-55, Math.min(25, delta));
    return { v: Math.max(5, Math.min(100, base + delta)), base: base, reasons: reasons, phase: info.phase };
  }
  function enColor(v) { return v < 35 ? '#e8506b' : v < 55 ? '#e0904a' : v < 75 ? '#c9a227' : '#2bb3a3'; }
  function energyText(e) {
    var me = !ro(), n = pname();
    if (e.v < 35) return me ? 'Сил совсем мало. Разреши себе отдых, тепло и ранний сон.' : n + ' сегодня без сил. Возьми на себя быт и дай ей отдохнуть.';
    if (e.v < 55) {
      if (!me) return n + ': сил меньше обычного. Мягкость и мелкая забота сейчас особенно кстати.';
      return e.phase === 'menstrual' ? 'Чувствуешь усталость? В месячные это нормально, не перегружай себя.' :
        e.phase === 'luteal' ? 'Сил меньше обычного: так бывает перед месячными. Сон и прогулка помогут.' : 'Сил средне. Планируй день без перегрузок.';
    }
    if (e.v < 75) return me ? 'Нормальный уровень сил. Хороший день для обычных дел.' : n + ' в ресурсе. Хороший день для совместных планов.';
    return me ? 'Много сил! Отличный день для спорта, новых дел и встреч.' : n + ' полна сил. Самое время для свидания или активного отдыха.';
  }
  // Луна, которая наполняется светом снизу вверх
  function moonSVG(p) {
    var y = 4 + 92 * (1 - p / 100);
    var wave = function (yy) { return 'M-10 ' + yy + ' Q 15 ' + (yy - 5) + ' 40 ' + yy + ' T 90 ' + yy + ' T 140 ' + yy + ' V 110 H -10 Z'; };
    var craters = [[34, 30, 8], [64, 44, 6], [42, 66, 10], [70, 70, 5], [24, 52, 4]];
    return '<svg viewBox="0 0 100 100" class="moon"><defs>' +
      '<radialGradient id="mLit" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#fffbe6"/><stop offset=".6" stop-color="#ffe08a"/><stop offset="1" stop-color="#f5b942"/></radialGradient>' +
      '<radialGradient id="mDark" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#3d3166"/><stop offset="1" stop-color="#1f1838"/></radialGradient>' +
      '<clipPath id="mClip"><circle cx="50" cy="50" r="46"/></clipPath></defs>' +
      '<circle cx="50" cy="50" r="46" fill="url(#mDark)"/>' +
      '<g clip-path="url(#mClip)"><path d="' + wave(y) + '" fill="url(#mLit)">' +
      '<animate attributeName="d" dur="1.1s" fill="freeze" calcMode="spline" keySplines=".2 .8 .3 1" from="' + wave(100) + '" to="' + wave(y) + '"/></path>' +
      craters.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#000" opacity=".07"/>'; }).join('') + '</g>' +
      '<circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,224,138,.55)" stroke-width="1.5"/></svg>';
  }
  // График сил за 7 дней
  function energyChart(t) {
    var pts = [], W = 340, H = 118, i;
    for (i = 0; i < 7; i++) {
      var d = C.addDays(t, i - 6), e = energy(d);
      pts.push({ d: d, e: e, x: 28 + i * (W - 56) / 6, y: e ? 26 + (100 - e.v) * 0.58 : null });
    }
    var ok = pts.filter(function (p) { return p.e; });
    if (ok.length < 2) return '';
    var path = 'M' + ok[0].x + ' ' + ok[0].y;
    for (i = 1; i < ok.length; i++) {
      var p0 = ok[i - 2] || ok[i - 1], p1 = ok[i - 1], p2 = ok[i], p3 = ok[i + 1] || p2;
      path += ' C' + (p1.x + (p2.x - p0.x) / 6) + ' ' + (p1.y + (p2.y - p0.y) / 6) + ' ' + (p2.x - (p3.x - p1.x) / 6) + ' ' + (p2.y - (p3.y - p1.y) / 6) + ' ' + p2.x + ' ' + p2.y;
    }
    var stops = ok.map(function (p) { return '<stop offset="' + ((p.x - ok[0].x) / (ok[ok.length - 1].x - ok[0].x) * 100).toFixed(1) + '%" stop-color="' + enColor(p.e.v) + '"/>'; }).join('');
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="en-chart"><defs><linearGradient id="enG" x1="' + ok[0].x + '" x2="' + ok[ok.length - 1].x + '" gradientUnits="userSpaceOnUse">' + stops + '</linearGradient></defs>' +
      '<path d="' + path + '" fill="none" stroke="url(#enG)" stroke-width="4" stroke-linecap="round"/>';
    pts.forEach(function (p, k) {
      var isT = k === 6, c = p.e ? enColor(p.e.v) : '#ccc';
      if (p.e) svg += '<text x="' + p.x + '" y="' + (p.y - 11) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + c + '">' + p.e.v + '</text>' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (isT ? 7 : 4.5) + '" fill="' + c + '" stroke="#fff" stroke-width="' + (isT ? 3 : 2) + '"/>';
      svg += '<text x="' + p.x + '" y="' + (H - 4) + '" text-anchor="middle" font-size="11" fill="' + (isT ? '#1f1830' : '#7a7290') + '" font-weight="' + (isT ? 700 : 400) + '">' +
        (isT ? 'сегодня' : DOW[dowIdx(p.d)].toLowerCase() + ' ' + C.parse(p.d).getUTCDate()) + '</text>';
    });
    return svg + '</svg>';
  }
  function energyCard(t) {
    var e = energy(t); if (!e) return '';
    var glow = Math.round(4 + e.v / 6);
    var why = '<span class="tag">' + PHASES[e.phase].emoji + ' фаза: ' + e.base + '%</span>' +
      e.reasons.map(function (r) { return '<span class="tag ' + (r[1] < 0 ? 'neg' : 'pos') + '">' + esc(r[0]) + ' ' + (r[1] > 0 ? '+' : '') + r[1] + '</span>'; }).join('');
    return '<div class="card en"><div class="en-top"><div class="en-moon" style="filter:drop-shadow(0 0 ' + glow + 'px rgba(255,200,90,' + (0.25 + e.v / 200).toFixed(2) + '))">' + moonSVG(e.v) + '</div>' +
      '<div class="en-info"><div class="muted small">Уровень сил' + (ro() ? ': ' + esc(pname()) : '') + '</div><div class="en-v" style="color:' + enColor(e.v) + '">' + e.v + '%</div>' +
      '<div class="en-t">' + energyText(e) + '</div></div></div>' +
      '<div class="logged en-why">' + why + '</div>' +
      (e.reasons.length || ro() ? '' : '<div class="muted small" style="margin-top:8px">Отметь самочувствие, и уровень сил станет точнее.</div>') +
      energyChart(t) + '</div>';
  }

  /* ---------- Обмен с партнёром: компактный сжатый код ---------- */
  var PREFIX = 'LUNA_P1:';
  function epochDay(s) { return Math.round(C.parse(s) / C.DAY); }
  function fromEpoch(n) { return C.toStr(new Date(n * C.DAY)); }
  function bytesToB64(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64ToBytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function pipe(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function pack(obj, pre) {
    pre = pre || PREFIX;
    var raw = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === 'undefined') return Promise.resolve(pre + 'j' + bytesToB64(raw));
    return pipe(raw, new CompressionStream('deflate-raw')).then(function (z) { return pre + 'z' + bytesToB64(z); });
  }
  function unpack(text, pre) {
    pre = pre || PREFIX;
    var i = text.indexOf(pre); if (i < 0) return Promise.reject(new Error('nocode'));
    var body = text.slice(i + pre.length).replace(/\s+/g, ''), kind = body[0], bytes = b64ToBytes(body.slice(1));
    var p = kind === 'z' ? pipe(bytes, new DecompressionStream('deflate-raw')) : Promise.resolve(bytes);
    return p.then(function (b) { return JSON.parse(new TextDecoder().decode(b)); });
  }

  /* Свои данные -> компактный объект: варианты кодируются номерами, даты смещениями */
  function buildPayload(windowDays) {
    var t = C.today(), from = C.addDays(t, -windowDays + 1), base = epochDay(from);
    var pd = Array.from(new Set(DB.periodDays)).sort().map(epochDay), deltas = [];
    pd.forEach(function (n, i) { deltas.push(i ? n - pd[i - 1] : n); });
    var logs = [];
    Object.keys(DB.logs).sort().forEach(function (d) {
      if (d < from || d > t) return;
      var l = DB.logs[d], e = { o: epochDay(d) - base }, has = false;
      CATS.forEach(function (c, ci) {
        var v = l[c.id], arr = Array.isArray(v) ? v : (v ? [v] : []);
        var idx = arr.map(function (x) { return c.items.indexOf(x); }).filter(function (x) { return x >= 0; });
        if (idx.length) { e[ci] = idx; has = true; }
      });
      if (l.weight) { e.w = l.weight; has = true; }
      if (l.temp) { e.t = l.temp; has = true; }
      if (l.note) { e.n = l.note.slice(0, 300); has = true; }
      if (has) logs.push(e);
    });
    var now = new Date();
    return { v: 1, n: DB.settings.name || '', u: t + 'T' + ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2),
      cl: DB.settings.cycleLen, pl: DB.settings.periodLen, p: deltas, f: from, l: logs };
  }
  function payloadToData(o) {
    var days = [], acc = 0;
    (o.p || []).forEach(function (d, i) { acc = i ? acc + d : d; days.push(fromEpoch(acc)); });
    var base = epochDay(o.f), logs = {};
    (o.l || []).forEach(function (e) {
      var d = fromEpoch(base + e.o), l = {};
      CATS.forEach(function (c, ci) {
        var idx = e[ci]; if (!idx) return;
        var vals = idx.map(function (k) { return c.items[k]; }).filter(Boolean);
        l[c.id] = c.single ? (vals[0] || '') : vals;
      });
      if (e.w) l.weight = e.w; if (e.t) l.temp = e.t; if (e.n) l.note = e.n;
      logs[d] = l;
    });
    return { name: o.n || '', updatedAt: o.u, from: o.f, periodDays: days, logs: logs, cycleLen: o.cl || 28, periodLen: o.pl || 5 };
  }
  window.LunaPartner = { buildPayload: buildPayload, pack: pack, unpack: unpack, payloadToData: payloadToData, restore: restoreFromText, getDB: function () { return DB; } }; // для тестов

  function sharePartner() {
    if (!DB.periodDays.length && !Object.keys(DB.logs).length) return toast('Пока нечего отправлять: сначала отметь месячные');
    // Держим код коротким, чтобы он влез в одно сообщение Telegram (до 4096 символов)
    var tries = [60, 30, 14, 7];
    (function attempt(k) {
      pack(buildPayload(tries[k])).then(function (code) {
        if (code.length > 3700 && k < tries.length - 1) return attempt(k + 1);
        var who = DB.settings.name ? DB.settings.name : 'партнёра';
        var msg = '🌙 Луна: данные от ' + who + ' (' + fmt(C.today()) + ').\nОткрой Луну → Ещё → Партнёр → «Вставить код от партнёра» и вставь всё это сообщение.\n\n' + code;
        if (window.Android && Android.share) { Android.share(msg); return; }
        if (navigator.share) { navigator.share({ text: msg }).catch(function () {}); return; }
        modal('<h3>Код для партнёра</h3><p class="muted small">Скопируй и отправь партнёру в Telegram.</p><textarea id="pT" readonly style="font-size:12px">' + esc(msg) + '</textarea>' +
          '<button class="btn" id="pC">Скопировать</button><button class="btn ghost" id="pX">Закрыть</button>', function (m) {
          $('#pC', m).onclick = function () {
            var ta = $('#pT', m); ta.select(); var ok = false;
            try { if (navigator.clipboard) { navigator.clipboard.writeText(msg); ok = true; } } catch (e) {}
            if (!ok) try { ok = document.execCommand('copy'); } catch (e) {}
            toast(ok ? 'Скопировано' : 'Выдели текст и скопируй вручную');
          };
          $('#pX', m).onclick = closeModal;
        });
      }).catch(function () { toast('Не получилось создать код'); });
    })(0);
  }

  function importPartner() {
    modal('<h3>📥 Код от партнёра</h3><p class="muted small">Скопируй сообщение с кодом из Telegram и вставь сюда целиком (долгое нажатие → «Вставить»).</p>' +
      '<textarea id="pI" placeholder="LUNA_P1:..."></textarea><button class="btn" id="pGo">Загрузить</button><button class="btn ghost" id="pNo">Отмена</button>', function (m) {
      $('#pNo', m).onclick = closeModal;
      $('#pGo', m).onclick = function () {
        unpack($('#pI', m).value).then(function (o) {
          if (!o || o.v !== 1 || !o.f || !o.u) throw new Error('bad');
          var inc = payloadToData(o), old = DB.partner;
          // Объединяем: старые отметки до начала окна сохраняем, внутри окна берём свежие
          var logs = {};
          if (old && old.data) Object.keys(old.data.logs).forEach(function (d) { if (d < inc.from) logs[d] = old.data.logs[d]; });
          Object.keys(inc.logs).forEach(function (d) { logs[d] = inc.logs[d]; });
          DB.partner = { name: inc.name, updatedAt: inc.updatedAt, data: { periodDays: inc.periodDays, logs: logs, settings: { cycleLen: inc.cycleLen, periodLen: inc.periodLen } } };
          DB.settings.view = 'partner';
          save(); closeModal(); tab = 'today'; render();
          toast((inc.name || 'Партнёр') + ': данные загружены');
        }).catch(function () { toast('Код не распознан. Скопируй сообщение полностью'); });
      };
    });
  }

  /* ---------- PIN ---------- */
  function pinPad(title, onDone) {
    var L = $('#lock'), code = '';
    L.innerHTML = '<div style="font-size:44px">🌙</div><b style="font-size:18px">' + title + '</b><div class="pin-dots"><i></i><i></i><i></i><i></i></div>' +
      '<div class="pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(function (k) { return k === '' ? '<span></span>' : '<button data-k="' + k + '">' + k + '</button>'; }).join('') + '</div>';
    L.classList.remove('hidden');
    function upd() { L.querySelectorAll('.pin-dots i').forEach(function (el, i) { el.classList.toggle('on', i < code.length); }); }
    L.querySelectorAll('.pad button').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k;
        if (k === '⌫') code = code.slice(0, -1); else if (code.length < 4) code += k;
        upd();
        if (code.length === 4) setTimeout(function () {
          if (onDone(code) === false) { var dots = $('.pin-dots', L); dots.classList.add('shake'); setTimeout(function () { dots.classList.remove('shake'); }, 300); code = ''; upd(); }
        }, 120);
      };
    });
  }
  function unlock() { $('#lock').classList.add('hidden'); $('#lock').innerHTML = ''; }
  function askPin() { pinPad('Введите PIN-код', function (c) { if (c === DB.settings.pin) { unlock(); return true; } return false; }); }
  function setPin() {
    pinPad('Придумайте PIN-код', function (c1) {
      pinPad('Повторите PIN-код', function (c2) {
        if (c1 !== c2) { unlock(); toast('Коды не совпали, попробуй ещё раз'); return true; }
        DB.settings.pin = c1; save(); unlock(); renderSettings(); toast('PIN-код установлен. Не забудь его: сбросить можно только удалив данные');
        return true;
      });
      return true;
    });
  }

  /* ---------- Кнопка «Назад» на Android ---------- */
  window.onAndroidBack = function () {
    if (!$('#lock').classList.contains('hidden')) return false;
    if (!$('#modal').classList.contains('hidden')) { closeModal(); return true; }
    if (!$('#sheet').classList.contains('hidden')) { closeLog(); return true; }
    if (calEdit) { calEdit = false; render(); return true; }
    if (tab !== 'today' && DB.settings.onboarded) { go('today'); return true; }
    return false;
  };

  /* ---------- Старт ---------- */
  load();
  render();
  if (DB.settings.pin) askPin();
  // Обновить экран, если приложение открыли на следующий день
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { A = null; if ($('#sheet').classList.contains('hidden')) render(); } });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
