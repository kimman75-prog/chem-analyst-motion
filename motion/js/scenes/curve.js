/* 6 검량선 그리기(답안 2번) — 모눈 읽기 · 축 이름 · y 눈금 · 점 찍기 · 원점에서 한 직선 · 점검   ★ 사용자 강조
 *  - 근거: 00_장면설계.md 1절(모눈 x 작은 칸 0.2 ppm, 0·5·10·15 만 인쇄 · y 작은 칸 0.005, 숫자는 수험자가 손으로)
 *          P8(S25 모눈 확대 · S26 축 이름 칩 끌기 · S27 y 눈금 칩 끌기 · S28 점 찍기 · S29 자를 (0,0)–(15, 0.225)에 맞춰 직선)
 *  - 끌어놓기 단계(G02·G03·G04)는 환경기능사 oral.js 의 tray 방식: 아래 띠의 칩을 끌어 칸에 놓거나 짧게 눌러 지금 칸에 놓는다.
 *  - 그림: MG.spec.grid(모눈 · 원점 420,760 · 1 ppm = 50 px · 흡광도 1 = 2000 px) · 자 · 볼펜.
 */
(function (MG) {
  'use strict';
  if (!MG || !MG.spec) { if (window.console) console.warn('curve: js/chem_spectro.js가 먼저 실려야 해요'); return; }

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo, SP = MG.spec;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  var X = SP.gx, Y = SP.gy, T = SP.T, st = SP.st;

  var PTS = [[5, .075, '(5, 0.075)'], [10, .15, '(10, 0.150)'], [15, .225, '(15, 0.225)']];
  var YL = ['0.05', '0.10', '0.15', '0.20', '0.25'];
  var LEND = [15, .225], LLEN = Math.hypot(X(LEND[0]) - X(0), Y(LEND[1]) - Y(0)), ANG = Math.atan2(Y(LEND[1]) - Y(0), X(LEND[0]) - X(0)) * 180 / Math.PI;

  var CAM = {
    all: [270, 150, 1330, 890],
    end: [270, -20, 1330, 890],   // 끝 화면 — 제목을 그래프 위 빈자리에
    xaxis: [390, 560, 1290, 830],
    yaxis: [300, 190, 860, 800],
    plot: [330, 190, 1300, 830]
  };

  var DEFS = SP.DEFS;
  var svg = [
    '<rect x="-900" y="880" width="3400" height="6" fill="#e6e8f6"/>',
    SP.grid(),
    // 칸 읽기 강조(0–5 ppm = 작은 칸 25개)
    '<g id="cvHx" opacity="0"><rect x="420" y="748" width="250" height="24" rx="4" fill="#6e76c8" opacity=".22"/>',
    '<path d="M420 736 V744 H670 V736" fill="none" stroke="#4f57a8" stroke-width="3"/>',
    '<rect x="420" y="664" width="250" height="62" rx="14" fill="#fff" stroke="#4f57a8" stroke-width="2.4"/>',
    T(545, 690, '작은 칸 25개 = 5 ppm', st(19, 800, '#4f57a8', 'text-anchor:middle')),
    T(545, 715, '→ 작은 칸 1개 = 0.2 ppm', st(17, 700, '#4f57a8', 'text-anchor:middle')),
    '</g>',
    // 축 이름 칸
    '<rect id="cvSx" x="1140" y="803" width="168" height="44" rx="12" fill="#fbfbfe" stroke="#b9bfe4" stroke-width="2" stroke-dasharray="7 6"/>',
    T(1224, 832, '농도(ppm)', st(22, 800, '#1a1a1a', 'text-anchor:middle'), ' id="cvXN" opacity="0"'),
    '<rect id="cvSy" x="440" y="214" width="160" height="44" rx="12" fill="#fbfbfe" stroke="#b9bfe4" stroke-width="2" stroke-dasharray="7 6"/>',
    T(520, 245, '흡광도(A)', st(22, 800, '#1a1a1a', 'text-anchor:middle'), ' id="cvYN" opacity="0"')
  ];
  YL.forEach(function (s, i) {
    var y = Y(.05 * (i + 1));
    svg.push('<rect id="cvSl' + i + '" x="336" y="' + (y - 18) + '" width="76" height="36" rx="9" fill="#fbfbfe" stroke="#b9bfe4" stroke-width="2" stroke-dasharray="6 5"/>');
    svg.push(T(406, y + 8, s, st(21, 800, '#1a1a1a', 'text-anchor:end'), ' id="cvYl' + i + '" opacity="0"'));
  });
  svg.push('<rect id="cvHit" x="420" y="260" width="800" height="500" fill="transparent"/>');
  // 점 · 좌표 · 안내 점선
  PTS.forEach(function (p, i) {
    var x = X(p[0]), y = Y(p[1]);
    svg.push('<g id="cvP' + i + '" opacity="0">' +
      '<path d="M' + X(0) + ' ' + y + ' H' + x + ' V' + Y(0) + '" fill="none" stroke="#6e76c8" stroke-width="2" stroke-dasharray="6 5"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="8" fill="#1a1a1a"/>' +
      '<rect x="' + (x - 128) + '" y="' + (y - 50) + '" width="118" height="34" rx="9" fill="#fff" fill-opacity=".92"/>' +
      T(x - 69, y - 26, p[2], st(19, 800, '#1a1a1a', 'text-anchor:middle')) + '</g>');
    svg.push('<circle id="cvRing' + i + '" cx="' + x + '" cy="' + y + '" r="22" fill="none" stroke="#6e76c8" stroke-width="3" opacity="0"/>');
  });
  svg.push('<path id="cvLine" d="M' + X(0) + ' ' + Y(0) + ' L' + r1(X(LEND[0])) + ' ' + r1(Y(LEND[1])) + '" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + r1(LLEN) + '" stroke-dashoffset="' + r1(LLEN) + '"/>');
  svg.push('<g id="cvO" opacity="0"><circle cx="420" cy="760" r="18" fill="none" stroke="#c0505a" stroke-width="3.4"/>' +
    '<rect x="444" y="770" width="130" height="38" rx="10" fill="#fff" stroke="#c0505a" stroke-width="2"/>' + T(509, 796, '(0, 0) 출발', st(18, 800, '#c0505a', 'text-anchor:middle')) + '</g>');
  svg.push('<g id="cvSlope" opacity="0"><rect x="930" y="520" width="270" height="76" rx="14" fill="#fff" stroke="#4f57a8" stroke-width="2.4"/>' +
    T(1065, 552, '기울기 0.015 / ppm', st(21, 800, '#4f57a8', 'text-anchor:middle')) +
    T(1065, 580, '0.225 ÷ 15 = 0.015', st(17, 700, '#5b5f78', 'text-anchor:middle')) + '</g>');
  svg.push('<g id="cvRulG">' + SP.ruler('cvRul', 900) + '</g>');
  svg.push(SP.pen('cvPen', 34));
  svg.push('<rect id="cvCard" x="430" y="262" width="500" height="150" rx="20" fill="#ffffff" fill-opacity=".94" stroke="#d6d9f0" stroke-width="2" opacity="0"/>');
  svg.push('<g id="cvChk" opacity="0"><rect x="870" y="548" width="340" height="190" rx="16" fill="#fff" stroke="#2c7a5b" stroke-width="2.4" filter="url(#fShS)"/>' +
    ['흑색 볼펜', '(0, 0) 출발 한 직선', '점 좌표 표기', '축 이름 · 단위'].map(function (s, i) {
      return '<g id="cvC' + i + '" opacity="0"><circle cx="900" cy="' + (586 + i * 40) + '" r="12" fill="#eaf6f0" stroke="#2c7a5b" stroke-width="2"/>' +
        '<path d="M894 ' + (586 + i * 40) + ' l4 5 l8 -10" fill="none" stroke="#2c7a5b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
        T(924, 593 + i * 40, s, st(20, 800, '#2c7a5b')) + '</g>';
    }).join('') + '</g>');
  var SVG = svg.join('\n');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    S = { t: 0, slot: 0, hx: 0, xn: 0, yn: 0, yl: [0, 0, 0, 0, 0], p: [0, 0, 0], act: '', line: 0, o: 0, slope: 0,
      rul: 0, rulS: 0, penV: 0, penP: 0, chk: 0, c: [0, 0, 0, 0], card: 0 };
  }
  function put(o) { Object.keys(o).forEach(function (k) { S[k] = o[k]; }); }

  function slotBox(id, v, on) {
    var e = $(id); if (!e) return;
    e.style.opacity = v > .5 || !S.slot ? 0 : 1;   // v2.5 모눈 읽기(첫 물음)에서는 빈칸 상자를 감춘다 — 가로축 15 를 가렸다
    e.setAttribute('stroke', on ? '#6e76c8' : '#b9bfe4');
    e.setAttribute('stroke-width', on ? 3.2 : 2);
    e.setAttribute('fill', on ? '#eef0fb' : '#fbfbfe');
  }
  function render(dt) {
    S.t += dt;
    var pulse = .55 + .45 * Math.sin(S.t * 5);
    $('cvHx').style.opacity = r2(S.hx);
    slotBox('cvSx', S.xn, S.act === 'x'); $('cvXN').style.opacity = r2(S.xn);
    slotBox('cvSy', S.yn, S.act === 'y'); $('cvYN').style.opacity = r2(S.yn);
    for (var i = 0; i < 5; i++) { slotBox('cvSl' + i, S.yl[i], S.act === 'l' + i); $('cvYl' + i).style.opacity = r2(S.yl[i]); }
    for (var j = 0; j < 3; j++) {
      var g = $('cvP' + j); g.style.opacity = r2(Math.min(1, S.p[j] * 1.5));
      $('cvRing' + j).style.opacity = S.act === 'p' + j ? r2(pulse) : 0;
    }
    $('cvLine').setAttribute('stroke-dashoffset', r1(LLEN * (1 - S.line)));
    $('cvLine').style.opacity = S.line > .004 ? 1 : 0;   // v2.9 아직 안 그은 선의 둥근 끝이 (15, 0.225)에 점으로 보였다
    if (GH && (GH._s !== TS || !GH._b.isConnected)) { GH.remove(); GH = null; }   // v2.9 끄는 도중 단계가 넘어가 칩이 사라지면 끌던 모양이 화면에 남았다
    $('cvO').style.opacity = r2(S.o);
    $('cvSlope').style.opacity = r2(S.slope);
    var rg = $('cvRulG');
    rg.setAttribute('transform', 'translate(' + r1(X(0) + 200 * (1 - S.rulS)) + ' ' + r1(Y(0) + 120 * (1 - S.rulS)) + ') rotate(' + r1(ANG * S.rulS) + ') translate(-40 0)');
    $('cvRul').style.opacity = r2(S.rul);
    var pn = $('cvPen'); pn.style.opacity = r2(S.penV);
    if (S.penV > .01) pn.setAttribute('transform', 'translate(' + r1(X(0) + (X(LEND[0]) - X(0)) * S.penP) + ' ' + r1(Y(0) + (Y(LEND[1]) - Y(0)) * S.penP) + ')');
    $('cvChk').style.opacity = r2(S.chk);
    $('cvCard').style.opacity = r2(S.card);
    for (var k = 0; k < 4; k++) $('cvC' + k).style.opacity = r2(S.c[k]);
  }

  // ───────────────────────────── 끌어놓기(아래 띠) — oral.js dropTray 와 같은 규칙
  var TS = 0, DEMO_FN = null, GH = null;
  function shuffle(a, seed) { var b = a.slice(), s = seed; for (var i = b.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; var j = Math.floor(s / 233280 * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
  function dropTray(cfg) {
    return function (box, api) {
      var sess = ++TS, placed = 0, chips = [], wrap = document.createElement('div');
      wrap.className = 'cv-tray'; S.act = cfg.slots[0].act;
      function slotAt(x, y) {
        for (var i = 0; i < cfg.slots.length; i++) {
          var h = $(cfg.slots[i].hit); if (!h) continue; var r = h.getBoundingClientRect();
          if (x >= r.left - 14 && x <= r.right + 14 && y >= r.top - 14 && y <= r.bottom + 14) return i;
        }
        return -1;
      }
      function place(b) {
        if (sess !== TS || placed >= cfg.slots.length || b.classList.contains('gone')) return;
        var sl = cfg.slots[placed], label = b.getAttribute('data-n');
        if (label !== sl.accept) { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); api.bad(cfg.wrong(label, placed)); return; }
        b.classList.add('gone'); sl.put();
        placed++; S.act = placed < cfg.slots.length ? cfg.slots[placed].act : '';
        if (placed < cfg.slots.length) { api.ok(sl.ok); cfg.step.guide = cfg.slots[placed].guide; }
        else { api.ok(sl.ok); MG.later(function () { api.done(); }, 900); }
      }
      function wire(b) {
        b.addEventListener('pointerdown', function (e) {
          if (sess !== TS) return; e.preventDefault();
          var sx = e.clientX, sy = e.clientY, ghost = null, moved = false;
          try { b.setPointerCapture(e.pointerId); } catch (_) { }
          function mv(ev) {
            if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) {
              moved = true; ghost = document.createElement('div'); ghost.className = 'cv-chip cv-ghost'; ghost.textContent = b.textContent;
              document.body.appendChild(ghost); b.classList.add('drag'); ghost._s = sess; ghost._b = b; GH = ghost;
            }
            if (ghost) { ghost.style.left = (ev.clientX - ghost.offsetWidth / 2) + 'px'; ghost.style.top = (ev.clientY - ghost.offsetHeight - 8) + 'px'; }
          }
          function up(ev) {
            b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up);
            if (ghost) { ghost.remove(); if (GH === ghost) GH = null; } b.classList.remove('drag');
            if (!moved) { place(b); return; }
            var hit = slotAt(ev.clientX, ev.clientY);
            if (hit < 0 || sess !== TS || placed >= cfg.slots.length) return;   // 다 놓은 뒤 남은 칩을 끌어 놓으면 오류가 났다
            if (hit !== placed && cfg.slots[hit].hit !== cfg.slots[placed].hit) { api.info('지금은 ' + cfg.slots[placed].name + ' 차례예요.'); return; }
            place(b);
          }
          b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        });
      }
      shuffle(cfg.chips, cfg.seed || 7).forEach(function (label) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'cv-chip'; b.textContent = label; b.setAttribute('data-n', label);
        wrap.appendChild(b); chips.push(b); wire(b);
      });
      box.appendChild(wrap);
      requestAnimationFrame(function () { wrap.classList.add('in'); });
      DEMO_FN = function () {
        var i = 0;
        (function nxt() {
          if (sess !== TS || i >= cfg.slots.length) return;
          var need = cfg.slots[i].accept, b = chips.filter(function (c) { return !c.classList.contains('gone') && c.getAttribute('data-n') === need; })[0];
          MG.later(function () { if (sess !== TS) return; if (b) place(b); i++; nxt(); }, i ? 1000 : 300);
        })();
      };
    };
  }
  function trayStep(o) {
    var g0 = o.slots[0].guide;
    var step = {
      id: o.id, name: o.name, cam: o.cam, guide: g0, ch: [], setup: o.setup,
      enter: function () { step.guide = g0; S.act = ''; S.slot = 1; return o.enter ? o.enter() : null; },
      run: function () { S.act = ''; say(o.done, 'ok'); return wait(o.wait || 1700); },
      demoTray: function () { if (DEMO_FN) DEMO_FN(); }
    };
    o.step = step;
    step.tray = dropTray(o);
    return step;
  }

  // ───────────────────────────── 단계별 시작 상태
  var SETUP = {
    G01: function () { fresh(); },
    G02: function () { fresh(); },
    G03: function () { fresh(); put({ xn: 1, yn: 1 }); },
    G04: function () { fresh(); put({ xn: 1, yn: 1, yl: [1, 1, 1, 1, 1] }); },
    G05: function () { fresh(); put({ xn: 1, yn: 1, yl: [1, 1, 1, 1, 1], p: [1, 1, 1] }); },
    G06: function () { fresh(); put({ xn: 1, yn: 1, yl: [1, 1, 1, 1, 1], p: [1, 1, 1], line: 1 }); }
  };

  var STEPS = [
    {
      id: 'G01', name: '모눈 읽기', cam: 'xaxis',
      guide: '가로축에는 0 · 5 · 10 · 15만 인쇄돼 있어요.\n작은 칸 하나는 몇 ppm일까요?',
      ch: [
        { t: '0.2 ppm (5 ppm = 작은 칸 25개)', ok: true },
        { t: '1 ppm (5 ppm = 작은 칸 5개)', bad: '0에서 5까지 작은 칸이 25개 —\n5 ÷ 25 = 0.2 ppm이에요.' },
        { t: '0.5 ppm (5 ppm = 작은 칸 10개)', bad: '0에서 5까지 작은 칸을 세어 봐요. 25개 —\n한 칸은 0.2 ppm.' }
      ],
      setup: SETUP.G01,
      run: function () {
        return tween(S, 'hx', 1, .5, easeOut)
          .then(function () { say('5 ppm이 작은 칸 25개 — 한 칸 0.2 ppm.\n세로축은 작은 칸 하나가 0.005예요.', 'ok'); return wait(2600); })
          .then(function () { return tween(S, 'hx', 0, .4); });
      }
    },
    trayStep({
      id: 'G02', name: '축 이름', cam: 'plot', setup: SETUP.G02, seed: 11,
      chips: ['농도(ppm)', '흡광도(A)', '시간(min)', '투과율(%T)'],
      slots: [
        { act: 'x', hit: 'cvSx', name: '가로축', accept: '농도(ppm)', guide: '축 이름 칩을 끌어다 놓아요.\n먼저 가로축(x) 끝 칸.', ok: '가로축 = 농도(ppm).', put: function () { tween(S, 'xn', 1, .5, easeBack); } },
        { act: 'y', hit: 'cvSy', name: '세로축', accept: '흡광도(A)', guide: '이번엔 세로축(y) 끝 칸.\n어떤 이름일까요?', ok: '세로축 = 흡광도(A).', put: function () { tween(S, 'yn', 1, .5, easeBack); } }
      ],
      wrong: function (l, i) {
        if (l === '흡광도(A)') return '흡광도는 세로축(y)이에요.\n가로축은 농도.';
        if (l === '농도(ppm)') return '농도는 이미 가로축에 있어요.\n세로축은 흡광도.';
        if (l === '투과율(%T)') return '답안은 %T가 아니라 흡광도로 그려요.';
        return '이 실험에서 시간은 재지 않아요.\n' + (i ? '세로축은 흡광도.' : '가로축은 농도.');
      },
      done: '축 이름과 단위까지 — (ppm) · (A).'
    }),
    trayStep({
      id: 'G03', name: 'y 눈금 숫자', cam: 'yaxis', setup: SETUP.G03, seed: 5,
      chips: ['0.05', '0.10', '0.15', '0.20', '0.25', '0.5', '0.01'],
      slots: YL.map(function (s, i) {
        return { act: 'l' + i, hit: 'cvSl' + i, name: (i + 1) + '번째 굵은 선', accept: s,
          guide: i ? '다음 굵은 선(' + (i + 1) + '번째)에는?' : '세로축 숫자는 직접 적어요. 작은 칸 0.005.\n아래 첫 굵은 선(10칸)에는?',
          ok: s + ' — 작은 칸 ' + (10 * (i + 1)) + '개.', put: function () { tween(S.yl, i, 1, .45, easeBack); } };
      }),
      wrong: function (l, i) {
        if (l === '0.5' || l === '0.01') return '작은 칸 하나가 0.005 —\n굵은 선(10칸)마다 0.05 씩이에요.';
        return '아래에서부터 차례로 —\n지금 칸은 ' + YL[i] + '.';
      },
      done: '0.05 · 0.10 · 0.15 · 0.20 · 0.25 — 굵은 선마다 0.05.'
    }),
    trayStep({
      id: 'G04', name: '점 찍기', cam: 'plot', setup: SETUP.G04, seed: 3,
      chips: ['(5, 0.075)', '(10, 0.150)', '(15, 0.225)', '(5, 0.75)', '(0.075, 5)'],
      slots: PTS.map(function (p, i) {
        return { act: 'p' + i, hit: 'cvHit', name: (i + 1) + '번째 점', accept: p[2],
          guide: i ? '다음 점은? (' + p[0] + ' ppm)' : '측정값을 점으로 찍어요. 칩을 모눈에 끌어 놓아요.\n먼저 5 ppm의 점.',
          ok: p[2] + ' — 가로 ' + (p[0] * 5) + '칸, 세로 ' + Math.round(p[1] / .005) + '칸.', put: function () { tween(S.p, i, 1, .5, easeBack); } };
      }),
      wrong: function (l, i) {
        if (l === '(5, 0.75)') return '0.75가 아니라 0.075 —\n소수 자리를 확인해요.';
        if (l === '(0.075, 5)') return '(농도, 흡광도) 순서예요 —\n앞이 x(농도).';
        return '낮은 농도부터 차례로 —\n지금은 ' + PTS[i][2] + '.';
      },
      done: '점 세 개 — 좌표도 점 옆에 적었어요.'
    }),
    {
      id: 'G05', name: '직선 긋기', cam: 'plot',
      guide: '점 세 개를 이어 검량선을 그어요.\n어떻게 그을까요?',
      ch: [
        { t: '자를 대고 원점(0, 0)부터 한 직선', ok: true },
        { t: '점과 점을 꺾은선으로 이어요', bad: '검량선은 한 직선이에요.\n자를 대고 그어요.' },
        { t: '첫 점 (5, 0.075)에서 시작해요', bad: '반드시 0에서 시작 —\nBlank가 (0, 0)이에요.' }
      ],
      setup: SETUP.G05,
      run: function () {
        say('Blank가 (0, 0) — 원점에서 출발해요.', 'ok');
        return tween(S, 'o', 1, .4, easeBack)
          .then(function () { tween(S, 'rul', 1, .3); return tween(S, 'rulS', 1, .8, easeIO); })
          .then(function () { say('자를 (0, 0)과 (15, 0.225)에 맞추고 볼펜으로 쭉.', 'ok'); S.penV = 1; S.penP = 0; return wait(300); })
          .then(function () { return Promise.all([tween(S, 'line', 1, 1.4, easeIO), tween(S, 'penP', 1, 1.4, easeIO)]); })
          .then(function () { tween(S, 'penV', 0, .3); tween(S, 'rul', 0, .4); return tween(S, 'o', 0, .4); })
          .then(function () { return tween(S, 'slope', 1, .5, easeOut); })
          .then(function () { say('세 점이 한 직선 위에 — 기울기 0.015 / ppm.', 'ok'); return wait(1500); })
          .then(function () { return tween(S, 'slope', 0, .4); });
      }
    },
    {
      id: 'G06', name: '점검', cam: 'all',
      guide: '검량선을 다 그렸어요.\n내기 전에 확인할 것은?',
      ch: [
        { t: '흑색 볼펜 · (0, 0) 출발 · 점 좌표 · 축 이름과 단위', ok: true },
        { t: '보기 좋게 색연필로 덧칠해요', bad: '흑색 필기구만 — 색 필기구는 0점이에요.' },
        { t: '틀린 선은 수정테이프로 지워요', bad: '수정테이프는 0점 —\n정정은 두 줄을 그어요.' }
      ],
      setup: SETUP.G06,
      run: function () {
        say('흑색 · 원점 · 점 좌표 · 축 이름을\n하나씩 확인해요.', 'ok');
        tween(S, 'chk', 1, .4);
        var p = wait(300);
        [0, 1, 2, 3].forEach(function (i) { p = p.then(function () { return tween(S.c, i, 1, .35, easeBack); }).then(function () { return wait(250); }); });
        return p.then(function () { say('검량선 완성 — 답안 2번.', 'ok'); return wait(1800); })
          .then(function () { return tween(S, 'chk', 0, .4); });
      }
    }
  ];

  MG.scene({
    id: 'curve',
    part: 6,
    docTitle: '검량선 모션그래픽',
    brand: '흡광광도법 · ⑥ 검량선',
    label: '검량선 그리기 장면',
    defs: DEFS,
    svg: SVG,
    cams: CAM,
    home: 'all',
    title: { x: 456, y: 336, h: '⑥ 검량선 그리기', sub: '모눈 · 축 이름 · 눈금 · 점 · 원점에서 한 직선', end: { x: 290, y: 62 } },
    done: {
      label: '검량선 완성',
      sub: function (miss) { return '실수 ' + miss + '번 · (0, 0) – (15, 0.225) 한 직선'; },
      say: function (miss) { return (miss ? '틀린 동작은 다시 하며 익혔어요.\n' : '한 번도 틀리지 않았어요.\n') + '다음은 미지시료 희석이에요.'; }
    },
    next: { k: '→', t: '⑦ 희석', scene: 'unknown' },
    steps: SP.mix(STEPS),
    fresh: fresh,
    mount: function () { $('app').classList.add('sc-cv'); var P = { xaxis: [330, 190, 1300, 830] }; SP.autoFit(CAM, { portrait: { small: P, big: P } }); },
    render: render,
    outro: function () { return camTo('end', 1.4); },
    inspect: function () {
      return { xn: r2(S.xn), yn: r2(S.yn), yl: S.yl.map(r2).join(','), p: S.p.map(r2).join(','), line: r2(S.line), act: S.act,
        ans: STEPS.map(function (s) { if (s.tray) return 'tray'; var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
