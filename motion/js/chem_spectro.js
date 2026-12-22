/* 공용 그림 — 분광광도계·셀·셀받침·킴와이프·기록지(답안지)·모눈 그래프·볼펜·도장 (MG.spec.*)
 *  - 파트 3 photometer · 4 cell · 5 measure · 6 curve · 8 answer 가 같이 쓴다. 엔진(js/engine.js) 뒤에 싣는다
 *    (index.html: props.js 다음 줄 <script src="js/chem_spectro.js">).
 *  - 그림은 모두 코드 SVG. 글자 크기·색은 속성(style)으로 직접 적는다 — 장면 css 에 기대지 않는다.
 *  - 좌표: 무대 1600×900 기준 「기본 자리」에 그린다. 다른 크기·자리가 필요하면 장면이 <g transform> 으로 감싼다.
 *  - 숫자 근거: 00_장면설계.md 1절(파장 540 nm · 표준 0.000/0.075/0.150/0.225 · 모눈 x 작은 칸 0.2 ppm · y 작은 칸 0.005).
 */
(function (MG) {
  'use strict';
  if (!MG) return;

  var LAV = '#8f97cf', INK = '#34374e', DEEP = '#4f57a8';
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function st(size, weight, fill, more) { return 'font-size:' + size + 'px;font-weight:' + weight + ';fill:' + fill + (more ? ';' + more : ''); }
  function T(x, y, s, style, extra) { return '<text x="' + x + '" y="' + y + '" style="' + style + '"' + (extra || '') + '>' + s + '</text>'; }
  function $(id) { return document.getElementById(id); }

  // ───────────────────────────── KMnO₄ 색(농도 ppm → 색). 0 = 정제수, 5<10<15 진해짐, 70 = 미지 원액(진한 자주)
  var STOPS = [[0, [236, 243, 252]], [5, [245, 188, 214]], [7, [240, 160, 200]], [10, [231, 130, 182]], [15, [212, 88, 156]], [70, [122, 29, 106]]];
  function color(ppm) {
    if (ppm <= 0) return 'rgb(236,243,252)';
    for (var i = 1; i < STOPS.length; i++) {
      if (ppm <= STOPS[i][0]) {
        var a = STOPS[i - 1], b = STOPS[i], k = (ppm - a[0]) / (b[0] - a[0]);
        return 'rgb(' + [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * k); }).join(',') + ')';
      }
    }
    return 'rgb(122,29,106)';
  }

  // ───────────────────────────── defs(장면 defs 앞에 붙여 쓴다)
  var DEFS = [
    '<linearGradient id="spBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9ebf8"/></linearGradient>',
    '<linearGradient id="spLcdG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3f4ec"/><stop offset="1" stop-color="#cfe9dd"/></linearGradient>',
    '<linearGradient id="spGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".65"/><stop offset=".5" stop-color="#eef0fb" stop-opacity=".25"/><stop offset="1" stop-color="#ffffff" stop-opacity=".55"/></linearGradient>',
    '<pattern id="spFrost" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#f4f5fc"/><circle cx="1.5" cy="1.5" r=".9" fill="#dfe2f2"/><circle cx="4.5" cy="4.2" r=".8" fill="#e6e8f6"/></pattern>'
  ].join('\n');

  // ───────────────────────────── 분광광도계(정면) — 기본 자리: 몸체 x 260–1340 · y 330–770, 셀칸 가운데 x 1070
  var KEYS = {};
  (function () {
    var cx = [838, 952, 1066, 1180], kw = 101, kh = 58;   // v2.9 3D 기계와 같은 배열(4줄 · ▲▼ · 아래 ENTER)
    [['7', 0, 394], ['8', 1, 394], ['9', 2, 394], ['ESC', 3, 394],
     ['4', 0, 466], ['5', 1, 466], ['6', 2, 466], ['ZERO', 3, 466],
     ['1', 0, 536], ['2', 1, 536], ['3', 2, 536], ['READ', 3, 536],
     ['0', 0, 606], ['dot', 1, 606], ['up', 2, 606], ['dn', 3, 606],
     ['ENT', 0, 676, 443]].forEach(function (k) {
      var w = k[3] || kw;
      KEYS[k[0]] = { x: cx[k[1]], y: k[2], w: w, h: kh, cx: cx[k[1]] + w / 2, cy: k[2] + kh / 2 };
    });
  })();
  var KEYLAB = { dot: '.', ENT: 'ENTER', up: '▲', dn: '▼' };
  var SLOT = { x: 1070, top: 330 };   // 셀칸 입구(셀이 이 x 로 내려간다)

  function key(name) {
    var k = KEYS[name], fill = '#ffffff', ink = INK, sw = '#c9cdec';
    if (name === 'ZERO') { fill = '#6e76c8'; ink = '#fff'; sw = '#5961b4'; }
    if (name === 'READ') { fill = '#4f57a8'; ink = '#fff'; sw = '#3f4690'; }
    if (name === 'ENT') { fill = '#8a90c8'; ink = '#fff'; sw = '#7178b8'; }
    var fs = name.length > 2 ? 22 : 30;
    return '<g id="spK_' + name + '">' +
      '<rect x="' + k.x + '" y="' + (k.y + 5) + '" width="' + k.w + '" height="' + k.h + '" rx="14" fill="#c4c8e6"/>' +
      '<rect class="sp-kt" x="' + k.x + '" y="' + k.y + '" width="' + k.w + '" height="' + k.h + '" rx="14" fill="' + fill + '" stroke="' + sw + '" stroke-width="2"/>' +
      T(k.cx, k.cy + fs * .36, KEYLAB[name] || name, st(fs, 800, ink, 'text-anchor:middle;letter-spacing:.02em'), ' class="sp-kl"') +
      '</g>';
  }

  /** 분광광도계 정면. inner = 셀칸에 들어가는 그림(셀) 자리 — 뚜껑 뒤 · 몸체 앞판 앞에 끼운다 */
  function meter(inner) {
    var s = [];
    s.push('<g id="spMeter">');
    s.push('<ellipse cx="800" cy="786" rx="580" ry="18" fill="#3d4280" opacity=".08"/>');
    s.push('<rect x="318" y="760" width="70" height="20" rx="6" fill="#b9bfe4"/><rect x="1212" y="760" width="70" height="20" rx="6" fill="#b9bfe4"/>');
    // 뚜껑(열림 = 뒤로 세워짐) · 셀칸 입구
    s.push('<g id="spLid">');
    s.push('<rect id="spLidR" x="940" y="286" width="260" height="48" rx="12" fill="#e4e6f6" stroke="#b9bfe4" stroke-width="3"/>');
    s.push('<rect id="spLidH" x="1030" y="296" width="80" height="10" rx="5" fill="#b9bfe4"/>');
    s.push(T(1070, 326, 'CELL', st(15, 800, '#8a90c8', 'text-anchor:middle;letter-spacing:.12em'), ' id="spLidT"'));
    s.push('</g>');
    s.push('<rect id="spSlot" x="990" y="322" width="160" height="14" rx="5" fill="#3a3f5c" opacity="0"/>');
    s.push('<g id="spInner">' + (inner || '') + '</g>');
    // 몸체
    s.push('<rect x="260" y="330" width="1080" height="440" rx="34" fill="url(#spBody)" stroke="#b9bfe4" stroke-width="3" filter="url(#fSh)"/>');
    s.push('<path d="M294 331 H1306" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".9"/>');
    s.push(T(312, 366, 'UV-VIS SPECTROPHOTOMETER', st(15, 800, '#8a90c8', 'letter-spacing:.14em')));
    // LCD
    s.push('<rect x="306" y="378" width="478" height="276" rx="20" fill="#3a3f5c"/>');
    s.push('<rect x="326" y="396" width="438" height="240" rx="10" fill="url(#spLcdG)"/>');
    s.push('<rect id="spHiL" x="338" y="0" width="414" height="38" rx="6" fill="#9fd4bd" opacity="0"/>');
    s.push('<rect id="spHiAbs" x="338" y="520" width="414" height="62" rx="8" fill="none" stroke="#c0505a" stroke-width="4" opacity="0"/>');
    s.push('<rect id="spHiT" x="338" y="586" width="414" height="40" rx="8" fill="none" stroke="#8a90c8" stroke-width="3" stroke-dasharray="7 6" opacity="0"/>');
    var lc = '#1f3b33';
    s.push(T(346, 432, '', st(24, 800, lc), ' id="spL1"'));
    s.push(T(346, 474, '', st(26, 700, lc), ' id="spL2"'));
    s.push(T(346, 514, '', st(26, 700, lc), ' id="spL3"'));
    s.push(T(346, 554, '', st(26, 700, lc), ' id="spL4"'));
    s.push(T(350, 566, '', st(26, 800, lc), ' id="spAbsK"'));
    s.push(T(744, 574, '', st(64, 800, lc, 'text-anchor:end;font-variant-numeric:tabular-nums'), ' id="spAbs"'));
    s.push(T(350, 614, '', st(22, 700, '#3d6a5c'), ' id="spTK"'));
    s.push(T(744, 614, '', st(24, 700, '#3d6a5c', 'text-anchor:end;font-variant-numeric:tabular-nums'), ' id="spT"'));
    s.push('<rect id="spBarF" x="346" y="560" width="398" height="18" rx="9" fill="none" stroke="#3d6a5c" stroke-width="2" opacity="0"/>');
    s.push('<rect id="spBar" x="350" y="564" width="0" height="10" rx="5" fill="#3d6a5c" opacity="0"/>');
    s.push('<rect id="spOff" x="326" y="396" width="438" height="240" rx="10" fill="#2c3135"/>');
    s.push('<path d="M340 406 L420 406 L360 470 Z" fill="#ffffff" opacity=".06"/>');
    // 전원
    s.push('<rect x="312" y="676" width="84" height="56" rx="12" fill="#e4e6f6" stroke="#b9bfe4" stroke-width="2"/>');
    s.push('<g id="spPow"><rect x="322" y="684" width="64" height="40" rx="8" fill="#ffffff" stroke="#8f97cf" stroke-width="2.5"/>');
    s.push('<rect id="spPowR" x="322" y="684" width="32" height="40" rx="8" fill="#c9cdec"/></g>');
    s.push('<circle id="spLed" cx="424" cy="704" r="10" fill="#c9cdec" stroke="#b9bfe4" stroke-width="2"/>');
    s.push(T(312, 754, 'POWER', st(14, 800, '#8a90c8', 'letter-spacing:.1em')));
    // 키패드
    s.push('<rect x="820" y="378" width="480" height="372" rx="20" fill="#eef0fb" stroke="#d6d9f0" stroke-width="2"/>');
    Object.keys(KEYS).forEach(function (n) { s.push(key(n)); });
    s.push('</g>');
    return s.join('\n');
  }

  /** LCD 글자 바꾸기. o = {on, l1..l4, absK, abs, tK, t, bar(0–1 또는 null), hi(줄 번호 1–4 또는 0)} */
  function lcd(o) {
    ['l1', 'l2', 'l3', 'l4'].forEach(function (k, i) { var e = $('spL' + (i + 1)); if (e) e.textContent = o[k] || ''; });
    var m = { absK: 'spAbsK', abs: 'spAbs', tK: 'spTK', t: 'spT' };
    Object.keys(m).forEach(function (k) { var e = $(m[k]); if (e) e.textContent = o[k] || ''; });
    var on = o.on == null ? 1 : o.on;
    if ($('spOff')) $('spOff').style.opacity = r2(1 - on);
    var hasBar = o.bar != null;
    if ($('spBar')) { $('spBar').style.opacity = hasBar ? 1 : 0; $('spBar').setAttribute('width', r1(390 * (o.bar || 0))); }
    if ($('spBarF')) $('spBarF').style.opacity = hasBar ? 1 : 0;
    var hl = $('spHiL');
    if (hl) { hl.style.opacity = o.hi ? .85 : 0; if (o.hi) hl.setAttribute('y', [0, 404, 446, 486, 526][o.hi]); }
  }
  /** 뚜껑 열림 0–1 · 전원 0–1 · 키 눌림(이름, 0–1) */
  function lid(v) {
    var r = $('spLidR'); if (!r) return;
    r.setAttribute('y', r1(286 - 130 * v)); r.setAttribute('height', r1(48 + 130 * v));
    r.setAttribute('fill', v > .5 ? '#d3d6ee' : '#e4e6f6');
    $('spLidH').setAttribute('y', r1(296 - 120 * v));
    $('spLidT').setAttribute('y', r1(326 - 100 * v));
    $('spSlot').style.opacity = r2(Math.min(1, v * 1.5));
  }
  function power(v) {
    var p = $('spPowR'); if (!p) return;
    p.setAttribute('x', r1(322 + 32 * v)); p.setAttribute('fill', v > .5 ? '#6e76c8' : '#c9cdec');
    $('spLed').setAttribute('fill', v > .5 ? '#3cc47c' : '#c9cdec');
  }
  function press(name, v) {
    Object.keys(KEYS).forEach(function (n) {
      var g = $('spK_' + n); if (!g) return;
      var d = n === name ? v : 0;
      g.setAttribute('transform', d ? 'translate(0 ' + r1(5 * d) + ')' : '');
    });
  }

  // ───────────────────────────── 셀(큐벳, 정면) — 12.5 × 12.5 × 45 mm 비율. (x, y) = 바닥 가운데, s = 배율(1 = 폭 60 · 높이 216)
  function cell(id, x, y, s, fill, opt) {
    opt = opt || {};
    var o = [];
    o.push('<g id="' + id + '" transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')">');
    o.push('<rect id="' + id + 'Bd" x="-40" y="-162" width="80" height="17.3" fill="#dff1e7" stroke="#2c7a5b" stroke-width="1.6" stroke-dasharray="5 4" opacity="0"/>');
    o.push('<rect id="' + id + 'Liq" x="-26" y="-4" width="52" height="0" fill="' + (fill || color(5)) + '"/>');
    o.push('<rect id="' + id + 'Men" x="-26" y="-4" width="52" height="3" fill="#ffffff" opacity="0"/>');
    o.push('<rect x="-30" y="-216" width="60" height="216" rx="5" fill="url(#spGlass)" stroke="' + LAV + '" stroke-width="3"/>');
    o.push('<rect x="-26" y="-212" width="52" height="208" rx="3" fill="none" stroke="#c9cdec" stroke-width="1.2"/>');
    o.push('<rect x="-30" y="-9" width="60" height="9" rx="3" fill="#dfe2f5" stroke="' + LAV + '" stroke-width="2"/>');
    o.push('<g id="' + id + 'Fr" opacity="' + (opt.frost ? 1 : 0) + '"><rect x="-28.5" y="-214.5" width="57" height="205" rx="4" fill="url(#spFrost)" opacity=".5"/>' +
      '<path d="M-9 -205 L11 -195 L-9 -185 Z" fill="#4f57a8" stroke="#4f57a8" stroke-width="2" stroke-linejoin="round"/></g>');
    o.push('<g id="' + id + 'Bu" opacity="0"><circle cx="-10" cy="-22" r="6" fill="#fff" stroke="#8f97cf" stroke-width="1.6"/><circle cx="10" cy="-34" r="4.6" fill="#fff" stroke="#8f97cf" stroke-width="1.6"/><circle cx="-2" cy="-52" r="3.6" fill="#fff" stroke="#8f97cf" stroke-width="1.6"/></g>');
    o.push('<path d="M-19 -200 V-30" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".75"/>');
    o.push('<g id="' + id + 'Dr" opacity="0">' +
      '<path d="' + drop(-22, -120, 6) + '" fill="#dbe6f7" stroke="#8f97cf" stroke-width="1.4"/>' +
      '<path d="' + drop(18, -84, 5) + '" fill="#dbe6f7" stroke="#8f97cf" stroke-width="1.4"/>' +
      '<path d="' + drop(-6, -40, 4.5) + '" fill="#dbe6f7" stroke="#8f97cf" stroke-width="1.4"/></g>');
    if (opt.label) o.push('<rect x="-22" y="-252" width="44" height="28" rx="7" fill="#fff" stroke="#c9cdec" stroke-width="1.6"/>' + T(0, -232, opt.label, st(16, 800, INK, 'text-anchor:middle')));
    o.push('</g>');
    return o.join('');
  }
  function drop(x, y, r) { var h = r * 1.6; return 'M' + r1(x) + ' ' + r1(y - h) + ' Q' + r1(x + r) + ' ' + r1(y) + ' ' + r1(x) + ' ' + r1(y + r) + ' Q' + r1(x - r) + ' ' + r1(y) + ' ' + r1(x) + ' ' + r1(y - h) + 'Z'; }
  /** 셀 액 높이(셀 높이에 대한 비율 0–1) · 색 */
  function cellLevel(id, f, fill) {
    var L = $(id + 'Liq'); if (!L) return;
    var h = Math.max(0, Math.min(208, 216 * f - 4));
    L.setAttribute('y', r1(-4 - h)); L.setAttribute('height', r1(h));
    if (fill) L.setAttribute('fill', fill);
    var M = $(id + 'Men'); M.setAttribute('y', r1(-4 - h)); M.style.opacity = h > 3 ? .55 : 0;
  }

  /** 셀받침(정면) — 칸 n 개, (x, y) = 왼쪽 위, 칸 간격 gap. 칸 가운데 x 를 돌려준다 */
  function rack(x, y, n, gap, labels) {
    var w = gap * n + 30, o = ['<g class="sp-rack">'];
    o.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="64" rx="14" fill="#dfe2f5" stroke="#b9bfe4" stroke-width="3"/>');
    o.push('<rect x="' + (x + 8) + '" y="' + (y + 6) + '" width="' + (w - 16) + '" height="10" rx="5" fill="#ffffff" opacity=".7"/>');
    var xs = [];
    for (var i = 0; i < n; i++) {
      var cx = x + 15 + gap * i + gap / 2; xs.push(cx);
      o.push('<rect x="' + (cx - 34) + '" y="' + (y - 4) + '" width="68" height="14" rx="5" fill="#a9afd8"/>');
      if (labels && labels[i]) o.push(T(cx, y + 50, labels[i], st(20, 800, DEEP, 'text-anchor:middle')));
    }
    o.push('</g>');
    return { svg: o.join(''), xs: xs };
  }

  /** 킴와이프 상자(정면) — (x, y) = 왼쪽 위, 폭 240 */
  function wipes(x, y) {
    return '<g class="sp-wipes">' +
      '<rect x="' + x + '" y="' + y + '" width="240" height="130" rx="16" fill="#ffffff" stroke="' + LAV + '" stroke-width="3" filter="url(#fShS)"/>' +
      '<rect x="' + (x + 16) + '" y="' + (y + 40) + '" width="208" height="74" rx="10" fill="#eef0fb"/>' +
      '<path d="M' + (x + 80) + ' ' + (y + 2) + ' Q' + (x + 100) + ' ' + (y - 46) + ' ' + (x + 120) + ' ' + (y - 20) + ' Q' + (x + 140) + ' ' + (y - 58) + ' ' + (x + 162) + ' ' + (y + 2) + ' Z" fill="#ffffff" stroke="#b9bfe4" stroke-width="2.4" stroke-linejoin="round"/>' +
      T(x + 120, y + 86, '킴와이프', st(26, 800, DEEP, 'text-anchor:middle')) +
      T(x + 120, y + 106, '보풀 없는 닦개', st(14, 700, '#8a90c8', 'text-anchor:middle')) +
      '</g>';
  }
  /** 손에 든 킴와이프 한 장(가운데 0,0) */
  function tissue(id) {
    return '<g id="' + id + '" opacity="0"><path d="M-46 -34 Q-10 -50 40 -36 Q54 0 42 38 Q0 50 -44 36 Q-56 0 -46 -34 Z" fill="#ffffff" stroke="#b9bfe4" stroke-width="2.4"/>' +
      '<path d="M-26 -14 Q0 -22 24 -12 M-24 10 Q2 2 26 12" fill="none" stroke="#e0e3f3" stroke-width="2"/></g>';
  }

  /** 간단 플라스크·비커(MG.glass 가 없을 때 대신). (x, y) = 바닥 가운데 */
  function flask(id, x, y, s, fill, label) {
    return '<g id="' + id + '" transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')">' +
      '<path d="M-16 -300 V-150 Q-90 -130 -90 -62 Q-90 0 0 0 Q90 0 90 -62 Q90 -130 16 -150 V-300 Z" fill="url(#spGlass)" stroke="' + LAV + '" stroke-width="3.2"/>' +
      '<path d="M-84 -60 Q-84 -8 0 -6 Q84 -8 84 -60 Q84 -102 40 -122 H-40 Q-84 -102 -84 -60 Z" fill="' + fill + '"/>' +
      '<path d="M-28 -214 H28" stroke="#4f57a8" stroke-width="2.4"/>' +
      '<rect x="-20" y="-318" width="40" height="22" rx="6" fill="#c9cdec" stroke="' + LAV + '" stroke-width="2"/>' +
      '<path d="M-60 -96 Q-66 -60 -50 -36" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>' +
      (label ? '<rect x="-46" y="-90" width="92" height="40" rx="10" fill="#fff" stroke="#c9cdec" stroke-width="1.8"/>' + T(0, -62, label, st(20, 800, INK, 'text-anchor:middle')) : '') +
      '</g>';
  }
  function beaker(id, x, y, s, fill, label, lev) {
    var h = 150 * (lev == null ? .4 : lev);
    return '<g id="' + id + '" transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')">' +
      '<rect x="-66" y="' + r1(-4 - h) + '" width="132" height="' + r1(h) + '" fill="' + fill + '"/>' +
      '<path d="M-76 -176 L-70 -170 V-8 Q-70 0 -62 0 H62 Q70 0 70 -8 V-176" fill="url(#spGlass)" stroke="' + LAV + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M-54 -150 V-24" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>' +
      (label ? '<rect x="-48" y="-120" width="96" height="38" rx="10" fill="#fff" stroke="#c9cdec" stroke-width="1.8"/>' + T(0, -93, label, st(19, 800, INK, 'text-anchor:middle')) : '') +
      '</g>';
  }

  // ───────────────────────────── 답안지(기록지) — 지역 좌표 (0,0)–(620,800). 장면이 <g transform> 으로 놓는다
  //  칸 값 id: shV0 Blank · shV1 5 · shV2 10 · shV3 15 · shV4 미지(최종값) · shV5 범위 밖 · shV6 검량선 농도 · shV7 원액 농도 · shV8 희석배수 계산 · shV9 답
  //  감독 날인 id: shS0–shS5(표) · shS6(범위 밖)
  var SH = {};
  function wfield(k, x, y, w, size, anchor) {
    SH[k] = { x: x, y: y, w: w };
    return '<clipPath id="' + k + 'C"><rect id="' + k + 'R" x="' + (x - 4) + '" y="' + (y - size - 6) + '" width="0" height="' + (size + 16) + '"/></clipPath>' +
      '<text id="' + k + '" x="' + x + '" y="' + y + '" clip-path="url(#' + k + 'C)" style="' + st(size, 700, '#1a1a1a', 'font-variant-numeric:tabular-nums;font-family:\'Noto Sans KR\',sans-serif' + (anchor ? ';text-anchor:' + anchor : '')) + '"></text>';
  }
  function sstamp(id, x, y) {
    SH[id] = { x: x, y: y };
    return '<g id="' + id + '" opacity="0" transform="translate(' + x + ' ' + y + ') rotate(-10)">' +
      '<circle r="17" fill="#fff" fill-opacity=".4" stroke="#c0505a" stroke-width="2.4"/>' +
      T(0, 5.5, '감독', st(13, 800, '#c0505a', 'text-anchor:middle')) + '</g>';
  }
  function sheet() {
    var o = [], k = [];
    o.push('<rect x="0" y="0" width="620" height="800" rx="18" fill="#ffffff" stroke="#d6d9f0" stroke-width="2.5" filter="url(#fSh)"/>');
    o.push('<rect x="18" y="0" width="584" height="9" rx="4.5" fill="#8a90c8"/>');
    o.push(T(28, 48, '화학분석기능사 실기 · 흡광광도법(KMnO₄)', st(15, 700, '#8a90c8')));
    o.push(T(28, 86, '답 안 지', st(30, 800, INK, 'letter-spacing:.2em')));
    o.push('<rect x="452" y="54" width="140" height="40" rx="10" fill="#eef0fb" stroke="#c9cdec" stroke-width="1.8"/>' + T(522, 81, '비번호 07', st(18, 800, DEEP, 'text-anchor:middle')));
    o.push('<rect x="28" y="104" width="564" height="2" fill="#e9ebf7"/>');
    // 1. 표
    o.push(T(28, 140, '1. 흡광도 측정 결과', st(19, 800, DEEP)));
    var cols = [[28, 96, '구분'], [124, 82, 'Blank'], [206, 82, '5 ppm'], [288, 82, '10 ppm'], [370, 82, '15 ppm'], [452, 140, '미지시료(최종값)']];
    var ty = 156, rh = [44, 58, 50];
    o.push('<rect x="28" y="' + ty + '" width="564" height="' + (rh[0] + rh[1] + rh[2]) + '" fill="none" stroke="#9aa0cf" stroke-width="2"/>');
    o.push('<rect x="28" y="' + ty + '" width="564" height="' + rh[0] + '" fill="#f4f5fc"/>');
    o.push('<path d="M28 ' + (ty + rh[0]) + ' H592 M28 ' + (ty + rh[0] + rh[1]) + ' H592" stroke="#9aa0cf" stroke-width="1.6"/>');
    cols.forEach(function (c, i) {
      if (i) o.push('<path d="M' + c[0] + ' ' + ty + ' V' + (ty + rh[0] + rh[1] + rh[2]) + '" stroke="#9aa0cf" stroke-width="1.6"/>');
      o.push(T(c[0] + c[1] / 2, ty + 28, c[2], st(i === 5 ? 15 : 16, 800, INK, 'text-anchor:middle')));
    });
    o.push(T(76, ty + rh[0] + 36, '흡광도', st(16, 800, INK, 'text-anchor:middle')));
    o.push(T(76, ty + rh[0] + rh[1] + 31, '감독 확인', st(15, 800, INK, 'text-anchor:middle')));
    for (var i = 1; i < 6; i++) {
      var c = cols[i], cx = c[0] + c[1] / 2;
      k.push(wfield('shV' + (i - 1), cx, ty + rh[0] + 38, c[1] - 8, 24, 'middle'));
      k.push(sstamp('shS' + (i - 1), cx, ty + rh[0] + rh[1] + 25));
    }
    // 범위 밖
    var by = ty + rh[0] + rh[1] + rh[2] + 18;
    o.push('<g id="shOut">');
    o.push('<rect x="28" y="' + by + '" width="564" height="56" fill="none" stroke="#9aa0cf" stroke-width="2"/>');
    o.push('<rect x="28" y="' + by + '" width="250" height="56" fill="#f4f5fc"/>');
    o.push('<path d="M278 ' + by + ' V' + (by + 56) + ' M452 ' + by + ' V' + (by + 56) + '" stroke="#9aa0cf" stroke-width="1.6"/>');
    o.push(T(153, by + 24, '표준용액의 범위를', st(15, 800, INK, 'text-anchor:middle')));
    o.push(T(153, by + 44, '벗어난 경우(흡광도)', st(15, 800, INK, 'text-anchor:middle')));
    o.push(T(462, by + 34, '감독', st(14, 800, '#8a90c8')));
    o.push('</g>');
    k.push(wfield('shV5', 365, by + 38, 160, 24, 'middle'));
    k.push(sstamp('shS5', 540, by + 28));
    // 2. 검량선
    var gy = by + 100;
    o.push(T(28, gy, '2. 검량선 — 모눈종이(별지)에 작성', st(19, 800, DEEP)));
    // 3. 농도
    var cy3 = gy + 50;
    o.push(T(28, cy3, '3. 검량선에서 읽은 농도', st(19, 800, DEEP)));
    o.push('<rect x="28" y="' + (cy3 + 14) + '" width="564" height="56" fill="none" stroke="#9aa0cf" stroke-width="2"/>');
    o.push('<path d="M300 ' + (cy3 + 14) + ' V' + (cy3 + 70) + '" stroke="#9aa0cf" stroke-width="1.6"/>');
    o.push(T(44, cy3 + 50, '흡광도', st(16, 800, '#8a90c8')));
    o.push('<g id="shV4b" opacity="0">' + T(130, cy3 + 51, '0.105', st(24, 700, '#1a1a1a', 'font-variant-numeric:tabular-nums')) + '</g>');   // 희석 시료를 재서 최종값을 적은 뒤에만 보인다
    o.push(T(316, cy3 + 50, '농도', st(16, 800, '#8a90c8')));
    o.push(T(560, cy3 + 50, 'ppm', st(17, 700, INK, 'text-anchor:end')));
    k.push(wfield('shV6', 380, cy3 + 51, 110, 24));
    // 4. 희석배수
    var dy = cy3 + 120;
    o.push(T(28, dy, '4. 미지시료 농도 · 희석배수', st(19, 800, DEEP)));
    o.push('<rect x="28" y="' + (dy + 14) + '" width="564" height="150" fill="none" stroke="#9aa0cf" stroke-width="2"/>');
    o.push('<path d="M28 ' + (dy + 108) + ' H592" stroke="#9aa0cf" stroke-width="1.6"/>');
    o.push(T(44, dy + 42, '계산과정', st(15, 800, '#8a90c8')));
    k.push(wfield('shV7', 44, dy + 70, 540, 21));
    k.push(wfield('shV8', 44, dy + 98, 540, 21));
    o.push(T(44, dy + 142, '답', st(16, 800, '#8a90c8')));
    o.push(T(560, dy + 142, '배', st(17, 700, INK, 'text-anchor:end')));
    k.push(wfield('shV9', 380, dy + 143, 120, 24));
    o.push('<rect id="shHi" x="0" y="0" width="0" height="0" rx="10" fill="none" stroke="#6e76c8" stroke-width="3.4" opacity="0"/>');
    return o.join('\n') + '\n' + k.join('\n');
  }
  /** 칸에 쓰기: v 0–1(글자가 왼쪽부터 드러남). text 를 주면 글자를 바꾼다 */
  function write(k, v, text) {
    var t = $(k), R = $(k + 'R'), f = SH[k]; if (!t || !R || !f) return;
    if (text != null && t.textContent !== text) t.textContent = text;
    if (k === 'shV4' && $('shV4b')) $('shV4b').setAttribute('opacity', v >= 1 ? 1 : 0);
    var anchorMid = t.style.textAnchor === 'middle';
    var x0 = anchorMid ? f.x - f.w / 2 : f.x;
    R.setAttribute('x', r1(x0 - 4)); R.setAttribute('width', r1((f.w + 8) * Math.max(0, Math.min(1, v))));
  }
  /** 펜 끝 자리(쓰는 중 v) — 지역 좌표 */
  function penAt(k, v) {
    var f = SH[k]; if (!f) return { x: 0, y: 0 };
    var x0 = $(k) && $(k).style.textAnchor === 'middle' ? f.x - f.w / 2 : f.x;
    var tw = 0; try { tw = Math.min(f.w, $(k).getComputedTextLength()); } catch (e) { tw = f.w * .6; }
    if (x0 !== f.x) x0 = f.x - tw / 2;
    return { x: x0 + tw * v, y: f.y + 2 };
  }
  function stampSet(k, v, land) {
    var g = $(k), f = SH[k]; if (!g || !f) return;
    g.style.opacity = r2(Math.min(1, v * 2.4));
    g.setAttribute('transform', 'translate(' + f.x + ' ' + f.y + ') rotate(-10) scale(' + r2(2 - v) + ')');
  }
  function hi(box, v) {
    var h = $('shHi'); if (!h) return;
    if (box) { h.setAttribute('x', box[0]); h.setAttribute('y', box[1]); h.setAttribute('width', box[2]); h.setAttribute('height', box[3]); }
    h.style.opacity = r2(v);
  }

  // ───────────────────────────── 모눈(검량선) — 기본 자리: 원점 (420, 760) · x 0–16 ppm(작은 칸 0.2 ppm = 10 px) · y 0–0.25(작은 칸 0.005 = 10 px)
  var G = { ox: 420, oy: 760, sx: 50, sy: 2000, w: 800, h: 500 };
  function gx(ppm) { return G.ox + ppm * G.sx; }
  function gy(a) { return G.oy - a * G.sy; }
  function grid() {
    var o = [];
    o.push('<rect x="290" y="168" width="1020" height="700" rx="18" fill="#ffffff" stroke="#d6d9f0" stroke-width="2.5" filter="url(#fSh)"/>');
    o.push(T(314, 204, '2. 검량선', st(20, 800, DEEP)));
    o.push(T(1286, 204, '흑색 볼펜만 · 정정은 두 줄', st(15, 700, '#8a90c8', 'text-anchor:end')));
    var a = [], b = [], c = [];
    for (var i = 0; i <= 80; i++) {
      var x = G.ox + i * 10, d = 'M' + x + ' ' + (G.oy - G.h) + ' V' + G.oy;
      (i % 10 === 0 ? c : i % 5 === 0 ? b : a).push(d);
    }
    for (var j = 0; j <= 50; j++) {
      var y = G.oy - j * 10, e = 'M' + G.ox + ' ' + y + ' H' + (G.ox + G.w);
      (j % 10 === 0 ? c : j % 5 === 0 ? b : a).push(e);
    }
    o.push('<path d="' + a.join(' ') + '" stroke="#f2dccf" stroke-width="1"/>');
    o.push('<path d="' + b.join(' ') + '" stroke="#ecc3ad" stroke-width="1.3"/>');
    o.push('<path d="' + c.join(' ') + '" stroke="#e0a688" stroke-width="1.8"/>');
    // 축(수험자가 그린 선 — 볼펜 검정)
    o.push('<path d="M' + G.ox + ' ' + G.oy + ' H' + (G.ox + G.w + 26) + ' M' + (G.ox + G.w + 14) + ' ' + (G.oy - 8) + ' L' + (G.ox + G.w + 26) + ' ' + G.oy + ' L' + (G.ox + G.w + 14) + ' ' + (G.oy + 8) + '" fill="none" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>');
    o.push('<path d="M' + G.ox + ' ' + G.oy + ' V' + (G.oy - G.h - 26) + ' M' + (G.ox - 8) + ' ' + (G.oy - G.h - 14) + ' L' + G.ox + ' ' + (G.oy - G.h - 26) + ' L' + (G.ox + 8) + ' ' + (G.oy - G.h - 14) + '" fill="none" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>');
    [0, 5, 10, 15].forEach(function (p) { o.push(T(gx(p), G.oy + 32, String(p), st(24, 800, INK, 'text-anchor:middle'))); });
    return o.join('\n');
  }

  // ───────────────────────────── 볼펜(검정) · 자 · 감독 도장(큰 것)
  function pen(id, ang) {
    return '<g id="' + id + '" opacity="0"><g transform="rotate(' + (ang || -36) + ')">' +
      '<rect x="-7" y="-176" width="14" height="150" rx="7" fill="#2b2d3a"/>' +
      '<rect x="-7" y="-186" width="14" height="16" rx="5" fill="#4f57a8"/>' +
      '<rect x="-9" y="-150" width="4" height="60" rx="2" fill="#4f57a8"/>' +
      '<path d="M-7 -26 L7 -26 L1.5 -2 L-1.5 -2 Z" fill="#9aa0bf"/><circle cx="0" cy="-1" r="2" fill="#1a1a1a"/>' +
      '</g></g>';
  }
  function ruler(id, len) {
    var t = [];
    for (var i = 0; i <= len; i += 10) t.push('M' + i + ' 0 V' + (i % 50 === 0 ? 16 : 9));
    return '<g id="' + id + '" opacity="0"><rect x="-20" y="-6" width="' + (len + 40) + '" height="54" rx="8" fill="#dfe8f8" fill-opacity=".62" stroke="#8f97cf" stroke-width="2"/>' +
      '<path d="' + t.join(' ') + '" stroke="#6e76c8" stroke-width="1.6"/></g>';
  }

  /** 무대 크기가 바뀌면(보기 띠가 두 줄로 접힐 때 등) 카메라를 같은 자리에 다시 맞춘다 — report.js mount 와 같은 방식 */
  var RO = null;
  function autoFit(cams, phone) {
    var base = {}; Object.keys(cams).forEach(function (k) { base[k] = cams[k].slice(); });
    function use() {
      if (!phone) return;
      if (phone.portrait) {   // v2: 세로 무대(폭/높이 < .9)에서만 바꿔 끼우는 카메라 {small(폭 ≤ 560), big} — 가로 화면은 원래 카메라 그대로
        var sg = $('stage'), tall = sg && sg.clientWidth / Math.max(1, sg.clientHeight) < .9;
        var pp = tall ? (window.innerWidth <= 560 ? phone.portrait.small : phone.portrait.big) || {} : {};
        Object.keys(base).forEach(function (k) { cams[k] = (pp[k] || base[k]).slice(); });
        return;
      }
      var src = window.innerWidth <= 560 ? phone.small : phone.big;
      Object.keys(src).forEach(function (k) { cams[k] = src[k].slice(); });
    }
    function refit() { var n = $('sv').getAttribute('data-cam'); if (n && cams[n]) MG.camTo(n, .06); }
    use();
    window.addEventListener('resize', function () { use(); refit(); });
    var stage = $('stage'), lw = stage.clientWidth, lh = stage.clientHeight;
    if (window.ResizeObserver) {
      RO = new ResizeObserver(function () {
        var w = stage.clientWidth, h = stage.clientHeight;
        if (Math.abs(w - lw) > 4 || Math.abs(h - lh) > 4) { lw = w; lh = h; use(); refit(); }
      });
      RO.observe(stage);
    }
    [320, 800, 1500].forEach(function (ms) { setTimeout(refit, ms); });
  }

  /** 맞는 보기(배열 첫 칸에 적어 둠)를 단계마다 다른 자리로 옮긴다 — 1·2·3 번이 고루 정답이 되게 */
  function mix(steps) {
    steps.forEach(function (s, i) {
      if (!s.ch || s.ch.length !== 3 || !s.ch[0].ok) return;
      var p = (i * 2 + 1) % 3, ok = s.ch.shift();
      s.ch.splice(p, 0, ok);
    });
    return steps;
  }

  MG.spec = {
    DEFS: DEFS, color: color, autoFit: autoFit, mix: mix,
    meter: meter, lcd: lcd, lid: lid, power: power, press: press, KEYS: KEYS, SLOT: SLOT,
    cell: cell, cellLevel: cellLevel, rack: rack, wipes: wipes, tissue: tissue, flask: flask, beaker: beaker,
    sheet: sheet, write: write, penAt: penAt, stamp: stampSet, hi: hi, SH: SH,
    grid: grid, G: G, gx: gx, gy: gy, pen: pen, ruler: ruler,
    T: T, st: st
  };
})(window.MG);
