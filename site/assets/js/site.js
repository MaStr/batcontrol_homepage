/*
 * batcontrol homepage - progressive enhancement only.
 * No cookies, no storage, no network requests. Everything below is
 * illustrative and runs in the visitor's browser.
 */
(function () {
  'use strict';

  var LANG = (document.documentElement.lang || 'en').slice(0, 2);
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var T = {
    en: {
      modes: { charge: 'CHARGE FROM GRID', hold: 'AVOID DISCHARGE', discharge: 'ALLOW DISCHARGE', limit: 'LIMIT PV CHARGE' },
      legend: { charge: 'charge from grid', hold: 'avoid discharge', discharge: 'allow discharge', limit: 'limit PV charge rate', soc: 'state of charge', pv: 'solar' },
      msg: {
        charge: function (p, h) { return 'Grid recharge - ' + p + ' ct/kWh is one of the cheapest slots before the ' + h + ':00 peak. Charging the missing energy now.'; },
        hold: function (p, h) { return 'Avoid discharge - stored energy is worth more at ' + h + ':00 than now (' + p + ' ct/kWh). Holding it.'; },
        discharge: function () { return 'Discharge allowed - usable energy exceeds the reserve for upcoming more expensive hours.'; },
        limit: function () { return 'Limit PV charge rate - keeping free capacity so the midday solar peak is stored, not exported.'; }
      },
      reason: { charge: '[GRID_RECHARGE_REQUIRED]', hold: '[RESERVE_REQUIRED]', discharge: '[USABLE_ENERGY_EXCEEDS_RESERVE]', limit: '[PV_CHARGE_LIMITED]' },
      notes: {
        winter: 'Winter: little sun, two price peaks. batcontrol charges in the cheapest night hours (only as much as needed, max. 80 %), uses the battery for the morning peak, then holds the rest for the more expensive evening.',
        summer: 'Summer: the sun fills the battery for free, so there is no grid charging. With peak shaving the battery fills slowly and still has room at noon, when the most PV would otherwise be exported.',
        flat: 'Flat prices: the spread never exceeds the configured minimum (default 5 ct or 10 %). Charge and discharge losses would eat the gain, so batcontrol simply leaves the battery in normal mode.'
      },
      hour: 'h', perYear: 'per year', breakeven: 'Break-even spread',
      spreadLow: 'Below break-even: storing grid energy would lose money - batcontrol would not do this.',
      shifted: 'Energy shifted per year', gain: 'Net gain per shifted kWh', menu: 'MENU', close: 'CLOSE'
    },
    de: {
      modes: { charge: 'NETZLADEN', hold: 'ENTLADEN SPERREN', discharge: 'ENTLADEN ERLAUBT', limit: 'PV-LADUNG BEGRENZT' },
      legend: { charge: 'aus dem Netz laden', hold: 'Entladen sperren', discharge: 'Entladen erlaubt', limit: 'PV-Laderate begrenzt', soc: 'Ladestand', pv: 'Solar' },
      msg: {
        charge: function (p, h) { return 'Netzladen - ' + p + ' ct/kWh ist einer der günstigsten Slots vor der Spitze um ' + h + ':00. Die fehlende Energie wird jetzt geladen.'; },
        hold: function (p, h) { return 'Entladen sperren - gespeicherte Energie ist um ' + h + ':00 mehr wert als jetzt (' + p + ' ct/kWh). Sie wird zurückgehalten.'; },
        discharge: function () { return 'Entladen erlaubt - die nutzbare Energie übersteigt die Reserve für kommende teurere Stunden.'; },
        limit: function () { return 'PV-Laderate begrenzt - der Akku hält Platz frei, damit die Mittagsspitze gespeichert statt eingespeist wird.'; }
      },
      reason: { charge: '[GRID_RECHARGE_REQUIRED]', hold: '[RESERVE_REQUIRED]', discharge: '[USABLE_ENERGY_EXCEEDS_RESERVE]', limit: '[PV_CHARGE_LIMITED]' },
      notes: {
        winter: 'Winter: wenig Sonne, zwei Preisspitzen. batcontrol lädt in den günstigsten Nachtstunden (nur so viel wie nötig, max. 80 %), nutzt den Akku für die Morgenspitze und hält den Rest für den teureren Abend zurück.',
        summer: 'Sommer: Die Sonne füllt den Akku kostenlos, Netzladen ist unnötig. Mit Peak Shaving füllt sich der Akku langsam und hat mittags noch Platz, wenn sonst der meiste PV-Strom eingespeist würde.',
        flat: 'Flache Preise: Die Spreizung erreicht nie die eingestellte Mindestdifferenz (Standard 5 ct bzw. 10 %). Lade- und Entladeverluste würden den Gewinn auffressen, also bleibt der Akku einfach im Normalbetrieb.'
      },
      hour: 'h', perYear: 'pro Jahr', breakeven: 'Break-even-Spreizung',
      spreadLow: 'Unter dem Break-even: Netzstrom zu speichern würde Geld kosten - batcontrol würde das nicht tun.',
      shifted: 'Verschobene Energie pro Jahr', gain: 'Nettogewinn je verschobener kWh', menu: 'MENÜ', close: 'SCHLIESSEN'
    }
  };
  var L = T[LANG] || T.en;

  /*
   * Illustrative days (hourly). Not a simulation run - a hand-made picture of
   * the behaviour batcontrol shows in practice. m: c=charge h=hold d=discharge l=limit
   */
  var DAYS = {
    winter: {
      price: [26, 25, 23, 22, 21, 22, 28, 36, 38, 34, 30, 28, 27, 27, 28, 31, 36, 41, 42, 40, 35, 31, 29, 27],
      pv:    [0, 0, 0, 0, 0, 0, 0, 0, 2, 6, 10, 13, 14, 12, 8, 3, 0, 0, 0, 0, 0, 0, 0, 0],
      soc:   [30, 30, 30, 45, 62, 78, 80, 72, 64, 58, 58, 59, 61, 62, 62, 61, 54, 44, 34, 24, 16, 12, 10, 10],
      m:     'hhhcccddddhhhhhhdddddddd'
    },
    summer: {
      price: [28, 27, 26, 25, 25, 26, 28, 30, 26, 20, 14, 8, 5, 4, 6, 12, 22, 32, 38, 40, 36, 32, 30, 29],
      pv:    [0, 0, 0, 0, 0, 2, 8, 18, 32, 48, 62, 72, 76, 74, 66, 52, 36, 20, 8, 2, 0, 0, 0, 0],
      soc:   [58, 55, 52, 50, 48, 46, 45, 44, 46, 52, 58, 66, 74, 82, 90, 95, 95, 92, 84, 74, 66, 60, 56, 52],
      m:     'dddddddddllllllddddddddd'
    },
    flat: {
      price: [31, 30, 30, 29, 29, 30, 32, 33, 33, 32, 31, 31, 30, 30, 31, 32, 33, 34, 34, 33, 32, 32, 31, 31],
      pv:    [0, 0, 0, 0, 0, 0, 0, 2, 6, 12, 18, 22, 24, 22, 16, 8, 2, 0, 0, 0, 0, 0, 0, 0],
      soc:   [40, 37, 34, 31, 28, 25, 22, 18, 16, 18, 24, 32, 40, 46, 50, 50, 46, 40, 34, 28, 22, 18, 14, 12],
      m:     'dddddddddddddddddddddddd'
    }
  };
  var MODE_OF = { c: 'charge', h: 'hold', d: 'discharge', l: 'limit' };
  var COLOR = { charge: '#b6ffc9', hold: '#ffcc33', discharge: '#1f9e43', limit: '#b77cff' };

  /* ---------- mobile menu ---------- */
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? L.close : L.menu;
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A' && nav.classList.contains('open')) btn.click();
    });
  }

  /* ---------- hero: dashboard replay ---------- */
  function nextPeak(day, h) {
    var best = h, i;
    for (i = h + 1; i < 24; i++) if (day.price[i] > day.price[best]) best = i;
    return best;
  }

  var hero = document.getElementById('hero-panel');
  if (hero) {
    var day = DAYS.winter;
    var spark = hero.querySelector('.spark');
    var grid = hero.querySelector('.socgrid');
    var lineEl = hero.querySelector('.line .txt');
    var reasonEl = hero.querySelector('.reason');
    var modeEl = hero.querySelector('.mode');
    var socEl = hero.querySelector('.soc');
    var priceEl = hero.querySelector('.price-now');
    var clockEl = hero.querySelector('.clock');
    var max = Math.max.apply(null, day.price), min = Math.min.apply(null, day.price);
    var bars = [], cells = [], i;

    for (i = 0; i < 24; i++) {
      var b = document.createElement('i');
      b.style.height = (12 + 88 * (day.price[i] - min) / (max - min)) + '%';
      spark.appendChild(b); bars.push(b);
    }
    // 50 cells, top row first: cell k represents 2 % SoC (row 0 = 90-100 %)
    for (i = 0; i < 50; i++) {
      var c = document.createElement('div');
      c.className = 'cell'; grid.appendChild(c); cells.push(c);
    }

    var typer = null;
    function type(text) {
      clearInterval(typer);
      if (reduced) { lineEl.textContent = text; return; }
      var n = 0; lineEl.textContent = '';
      typer = setInterval(function () {
        n += 2; lineEl.textContent = text.slice(0, n);
        if (n >= text.length) clearInterval(typer);
      }, 22);
    }

    var hIdx = 2;
    function show(h) {
      var mode = MODE_OF[day.m[h]];
      var peak = nextPeak(day, h);
      bars.forEach(function (b, k) {
        b.className = k === h ? 'now' : (day.m[k] === 'c' ? 'cheap' : '');
      });
      var on = Math.round(day.soc[h] / 2);
      cells.forEach(function (c, k) {
        var level = (4 - Math.floor(k / 10)) * 10 + (k % 10); // bottom row = lowest
        var isOn = level < on;
        c.className = 'cell' + (isOn ? ' on' : '') + (level === on - 1 ? ' cur' : '');
      });
      modeEl.textContent = L.modes[mode];
      modeEl.className = 'big mode ' + mode;
      socEl.textContent = day.soc[h].toFixed(1) + ' %';
      priceEl.textContent = (day.price[h] / 100).toFixed(3);
      clockEl.textContent = (h < 10 ? '0' : '') + h + ':00';
      reasonEl.textContent = L.reason[mode];
      type(L.msg[mode](day.price[h], peak));
    }
    show(hIdx);
    if (!reduced) {
      setInterval(function () { hIdx = (hIdx + 1) % 24; show(hIdx); }, 3200);
    }
  }

  /* ---------- day chart ---------- */
  var chartBox = document.getElementById('daychart');
  if (chartBox) {
    var NS = 'http://www.w3.org/2000/svg';
    var W = 960, H = 320, P = { l: 44, r: 44, t: 16, b: 34 };
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('class', 'daychart');
    svg.setAttribute('role', 'img');
    chartBox.appendChild(svg);
    var note = document.getElementById('daychart-note');

    function el(name, attrs, text) {
      var e = document.createElementNS(NS, name);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      if (text != null) e.textContent = text;
      svg.appendChild(e); return e;
    }

    function draw(key) {
      var d = DAYS[key];
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var iw = W - P.l - P.r, ih = H - P.t - P.b, bw = iw / 24;
      var pMax = 45;
      var y = function (p) { return P.t + ih - ih * Math.max(p, 0) / pMax; };
      var ys = function (s) { return P.t + ih - ih * s / 100; };
      // grid
      [0, 15, 30, 45].forEach(function (p) {
        el('line', { x1: P.l, x2: W - P.r, y1: y(p), y2: y(p), stroke: '#0f4d22', 'stroke-dasharray': '2 4' });
        el('text', { x: P.l - 8, y: y(p) + 4, 'text-anchor': 'end' }, p + ' ct');
      });
      [0, 50, 100].forEach(function (s) {
        el('text', { x: W - P.r + 8, y: ys(s) + 4 }, s + '%');
      });
      // pv area
      var pvPath = 'M' + P.l + ' ' + (P.t + ih);
      d.pv.forEach(function (v, i) { pvPath += ' L' + (P.l + bw * (i + 0.5)) + ' ' + (P.t + ih - ih * v / 100); });
      pvPath += ' L' + (W - P.r) + ' ' + (P.t + ih) + ' Z';
      el('path', { d: pvPath, fill: 'rgba(255,204,51,0.08)', stroke: 'rgba(255,204,51,0.35)', 'stroke-width': 1 });
      // price bars colored by mode
      d.price.forEach(function (p, i) {
        var mode = MODE_OF[d.m[i]];
        var r = el('rect', { x: P.l + bw * i + 2, y: y(p), width: bw - 4, height: P.t + ih - y(p), fill: COLOR[mode], opacity: mode === 'discharge' ? 0.75 : 0.95 });
        var t = document.createElementNS(NS, 'title');
        t.textContent = (i < 10 ? '0' : '') + i + ':00 - ' + p + ' ct/kWh - ' + L.legend[mode] + ' - SoC ' + d.soc[i] + ' %';
        r.appendChild(t);
      });
      // soc line
      var sl = '';
      d.soc.forEach(function (s, i) { sl += (i ? ' L' : 'M') + (P.l + bw * (i + 0.5)) + ' ' + ys(s); });
      el('path', { d: sl, fill: 'none', stroke: '#33ff66', 'stroke-width': 2.5, style: 'filter:drop-shadow(0 0 4px rgba(51,255,102,.7))' });
      // x labels
      for (var h = 0; h <= 24; h += 3) {
        el('text', { x: P.l + bw * h, y: H - 10, 'text-anchor': 'middle' }, (h < 10 ? '0' : '') + h + ':00');
      }
      svg.setAttribute('aria-label', L.notes[key]);
      if (note) note.textContent = L.notes[key];
    }

    var tabs = document.querySelectorAll('[data-day]');
    Array.prototype.forEach.call(tabs, function (t) {
      t.addEventListener('click', function () {
        Array.prototype.forEach.call(tabs, function (o) { o.classList.remove('active'); o.setAttribute('aria-pressed', 'false'); });
        t.classList.add('active'); t.setAttribute('aria-pressed', 'true');
        draw(t.getAttribute('data-day'));
      });
    });
    draw('winter');
  }

  /* ---------- savings calculator ---------- */
  var calc = document.getElementById('calc');
  if (calc) {
    var fmt = new Intl.NumberFormat(LANG === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: 0 });
    var fmt2 = new Intl.NumberFormat(LANG === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    var ins = calc.querySelectorAll('input');
    function v(id) { return parseFloat(document.getElementById(id).value); }
    function update() {
      var cap = v('c-cap'), share = v('c-share') / 100, low = v('c-low'), high = v('c-high'),
          days = v('c-days'), eta = v('c-eta') / 100;
      Array.prototype.forEach.call(ins, function (i) {
        var o = calc.querySelector('output[for="' + i.id + '"]');
        if (o) o.textContent = fmt.format(parseFloat(i.value)) + (i.dataset.unit || '');
      });
      // buy 1 kWh at low price, get eta kWh back to replace grid power at high price
      var perKwh = (high * eta - low) / 100;          // EUR per kWh bought
      var kwhBought = cap * share * days;
      var year = kwhBought * perKwh;
      var be = low / eta - low;                       // ct needed above low price
      document.getElementById('c-result').textContent = year > 0 ? fmt.format(year) : '0';
      document.getElementById('c-kwh').textContent = fmt.format(kwhBought) + ' kWh';
      document.getElementById('c-gain').textContent = fmt2.format(perKwh * 100) + ' ct';
      document.getElementById('c-be').textContent = fmt2.format(be) + ' ct';
      document.getElementById('c-warn').hidden = perKwh > 0;
    }
    Array.prototype.forEach.call(ins, function (i) { i.addEventListener('input', update); });
    update();
  }
})();
