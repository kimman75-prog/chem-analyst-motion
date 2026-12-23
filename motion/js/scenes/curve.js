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
  // v3.1 TALL 이면 세로로 긴 모눈(세로 작은 칸 0.0025) — 지금은 쓰지 않는다
  var TALL = false;   // 사용자 결정(2026-12-22): 시험 모눈종이는 가로 — 세로 화면도 가로 모눈(폭 꽉 + 두 손가락 확대). 세로로 긴 모눈은 꺼 둔다
  var SYV = TALL ? 4000 : 2000, SQ = TALL ? .0025 : .005, SQT = TALL ? '0.0025' : '0.005', DY = TALL ? 500 : 0;
  var X = SP.gx, Y = function (a) { return SP.G.oy - a * SYV; }, T = SP.T, st = SP.st;

  var PTS = [[5, .075, '(5, 0.075)'], [10, .15, '(10, 0.150)'], [15, .225, '(15, 0.225)']];
  var YL = ['0.05', '0.10', '0.15', '0.20', '0.25'];
  var PP = [[3, .05, '(3, 0.050)'], [8.4, .12, '(8.4, 0.120)'], [12.6, .19, '(12.6, 0.190)']];   // v3.0 연습 점(실제 측정값과 다른 자리 — 칸 읽기를 익힌다)
  var LR = 84, LZ = 3;   // 돋보기 반지름 · 배율
  var LEND = [15, .225], LLEN = Math.hypot(X(LEND[0]) - X(0), Y(LEND[1]) - Y(0)), ANG = Math.atan2(Y(LEND[1]) - Y(0), X(LEND[0]) - X(0)) * 180 / Math.PI;

  var CAM = {
    all: [270, 150 - DY, 1330, 890],
    end: [1390, -130, 1980, 880],   // v3.1 끝 화면 = 검량선을 붙인 답안지(제목은 그 위)
    paste: [250, 20, 1990, 900],
    pasted: [1390, 40, 1980, 880],   // 끝 화면 — 제목을 그래프 위 빈자리에
    xaxis: [390, 560, 1290, 830],
    yaxis: [300, 190 - DY, 860, 800],
    plot: [330, 190 - DY, 1300, 830],
    dot: TALL ? [330, -322, 1276, 850] : [330, 228, 1276, 848]   // v3.0 축 이름(흡광도(A)·농도(ppm))까지 · 점 찍기 — 모눈을 크게(0.25 위 빈자리를 잘라 냄)
  };

  var DEFS = SP.DEFS;
  var svg = [
    '<rect x="-2600" y="880" width="7000" height="6" fill="#e6e8f6"/>',   // fix80 끝 화면(답안지 쪽)까지 바닥 선
    '<g id="cvGrid">' + SP.grid({ sy: SYV }) + '</g>',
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
    '<rect id="cvSy" x="440" y="' + (Y(.25) - 46) + '" width="160" height="44" rx="12" fill="#fbfbfe" stroke="#b9bfe4" stroke-width="2" stroke-dasharray="7 6"/>',
    T(520, Y(.25) - 15, '흡광도(A)', st(22, 800, '#1a1a1a', 'text-anchor:middle'), ' id="cvYN" opacity="0"')
  ];
  YL.forEach(function (s, i) {
    var y = Y(.05 * (i + 1));
    svg.push('<rect id="cvSl' + i + '" x="336" y="' + (y - 18) + '" width="76" height="36" rx="9" fill="#fbfbfe" stroke="#b9bfe4" stroke-width="2" stroke-dasharray="6 5"/>');
    svg.push(T(406, y + 8, s, st(21, 800, '#1a1a1a', 'text-anchor:end'), ' id="cvYl' + i + '" opacity="0"'));
  });
  svg.push('<rect id="cvHit" x="420" y="' + Y(.25) + '" width="800" height="' + (.25 * SYV) + '" fill="transparent"/>');
  // 점 · 좌표 · 안내 점선
  svg.push('<g id="cvPs">');
  PTS.forEach(function (p, i) {
    var x = X(p[0]), y = Y(p[1]);
    svg.push('<g id="cvP' + i + '" opacity="0">' +
      '<path d="M' + X(0) + ' ' + y + ' H' + x + ' V' + Y(0) + '" fill="none" stroke="#6e76c8" stroke-width="2" stroke-dasharray="6 5"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="8" fill="#1a1a1a"/>' +
      '<rect x="' + (x - 128) + '" y="' + (y - 50) + '" width="118" height="34" rx="9" fill="#fff" fill-opacity=".92"/>' +
      T(x - 69, y - 26, p[2], st(19, 800, '#1a1a1a', 'text-anchor:middle')) + '</g>');
    svg.push('<circle id="cvRing' + i + '" cx="' + x + '" cy="' + y + '" r="22" fill="none" stroke="#6e76c8" stroke-width="3" opacity="0"/>');
  });
  svg.push('</g>');
  // v3.0 점 찍기 연습(빨간 점) · 찍은 점 · 틀린 자리 · 도움선 · 십자선 · 위치 숫자 · 볼펜 · 돋보기
  svg.push('<g id="cvMarks">' + PP.map(function (p, i) {
    var x = X(p[0]), y = Y(p[1]);
    return '<g id="cvR' + i + '" opacity="0"><circle id="cvRr' + i + '" cx="' + x + '" cy="' + y + '" r="18" fill="none" stroke="#e0474c" stroke-width="2.6"/><circle cx="' + x + '" cy="' + y + '" r="6.5" fill="#e0474c"/></g>' +
      '<circle id="cvQ' + i + '" cx="' + x + '" cy="' + y + '" r="7" fill="#1a1a1a" opacity="0"/>';
  }).join('') + '<path id="cvMs" d="" fill="none" stroke="#c0505a" stroke-width="3.2" stroke-linecap="round" opacity="0"/></g>');
  svg.push('<path id="cvHelp" d="" fill="none" stroke="#e0474c" stroke-width="2.4" stroke-dasharray="7 5" opacity="0"/>');
  svg.push('<path id="cvXh" d="" fill="none" stroke="#4f57a8" stroke-width="1.8" stroke-dasharray="6 4" opacity="0"/>');
  svg.push('<g id="cvRd" opacity="0"><rect x="0" y="0" width="150" height="36" rx="10" fill="#fff" stroke="#4f57a8" stroke-width="2"/>' + T(75, 25, '', st(19, 800, '#4f57a8', 'text-anchor:middle'), ' id="cvRdT"') + '</g>');
  svg.push(SP.pen('cvDPen', -36));
  svg.push('<clipPath id="cvLc" clipPathUnits="userSpaceOnUse"><circle id="cvLcc" cx="0" cy="0" r="' + LR + '"/></clipPath>' +
    '<g id="cvLoupe" opacity="0" pointer-events="none"><circle id="cvLsh" cx="0" cy="0" r="' + (LR + 6) + '" fill="#4f57a8" opacity=".16"/>' +
    '<g clip-path="url(#cvLc)"><circle id="cvLbg" cx="0" cy="0" r="' + LR + '" fill="#fff"/><g id="cvLz"><use href="#cvGrid"/><use href="#cvPs"/><use href="#cvMarks"/><use href="#cvXh"/></g></g>' +
    '<circle id="cvLr" cx="0" cy="0" r="' + LR + '" fill="none" stroke="#4f57a8" stroke-width="3"/><circle id="cvLt" cx="0" cy="0" r="5" fill="none" stroke="#4f57a8" stroke-width="2"/></g>');
  svg.push('<path id="cvLine" d="M' + X(0) + ' ' + Y(0) + ' L' + r1(X(LEND[0])) + ' ' + r1(Y(LEND[1])) + '" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + r1(LLEN) + '" stroke-dashoffset="' + r1(LLEN) + '"/>');
  svg.push('<g id="cvO" opacity="0"><circle cx="420" cy="760" r="18" fill="none" stroke="#c0505a" stroke-width="3.4"/>' +
    '<rect x="444" y="770" width="130" height="38" rx="10" fill="#fff" stroke="#c0505a" stroke-width="2"/>' + T(509, 796, '(0, 0) 출발', st(18, 800, '#c0505a', 'text-anchor:middle')) + '</g>');
  svg.push('<g id="cvSlope" opacity="0"><rect x="930" y="520" width="270" height="76" rx="14" fill="#fff" stroke="#4f57a8" stroke-width="2.4"/>' +
    T(1065, 552, '기울기 0.015 / ppm', st(21, 800, '#4f57a8', 'text-anchor:middle')) +
    T(1065, 580, '0.225 ÷ 15 = 0.015', st(17, 700, '#5b5f78', 'text-anchor:middle')) + '</g>');
  svg.push('<g id="cvRulG">' + SP.ruler('cvRul', TALL ? 1200 : 900) +
    '<g id="cvRz" opacity="0"><path d="M0 -3 l-10 -18 h20 z" fill="#e0474c"/></g>' +   // v3.0 자의 0 — 원점에 맞출 자리(fix82 id cvR0 → cvRz: 연습 점 cvR0 과 겹쳐 한 번도 안 보였다)
    '<g id="cvRh" opacity="0" transform="translate(' + (TALL ? 880 : 860) + ' 21)"><circle r="28" fill="#4f57a8" opacity=".92"/><path d="M-11 5 A12 12 0 1 1 -2 12" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><path d="M-16 -1 l5 7 l7 -5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></g></g>');
  svg.push(SP.pen('cvPen', 34));
  svg.push('<rect id="cvCard" x="430" y="' + (Y(.25) + 2) + '" width="500" height="150" rx="20" fill="#ffffff" fill-opacity=".94" stroke="#d6d9f0" stroke-width="2" opacity="0"/>');
  svg.push('<g id="cvChk" opacity="0"><rect x="870" y="548" width="340" height="190" rx="16" fill="#fff" stroke="#2c7a5b" stroke-width="2.4" filter="url(#fShS)"/>' +
    ['흑색 볼펜', '(0, 0) 출발 한 직선', '점 좌표 표기', '축 이름 · 단위'].map(function (s, i) {
      return '<g id="cvC' + i + '" opacity="0"><circle cx="900" cy="' + (586 + i * 40) + '" r="12" fill="#eaf6f0" stroke="#2c7a5b" stroke-width="2"/>' +
        '<path d="M894 ' + (586 + i * 40) + ' l4 5 l8 -10" fill="none" stroke="#2c7a5b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
        T(924, 593 + i * 40, s, st(20, 800, '#2c7a5b')) + '</g>';
    }).join('') + '</g>');
  // v3.1 다 그린 검량선을 오려 답안지 2번 칸에 붙인다(G06 확인 뒤) — 답안지는 모눈 오른쪽에
  var PX = 1420, PY = 60, PS = .85;
  var SHEETG = '<g id="cvSheet" opacity="0" transform="translate(' + PX + ' ' + PY + ') scale(' + PS + ')">' + SP.sheet({ graph: true }) + '</g>';
  var SL = SP.slot(), PTX = PX + PS * SL.x, PTY = PY + PS * SL.y, PK = PS * SL.s, FR = null;   // FR = 카드 바탕·머리글(gFrame) — 들어가며 먼저 사라진다
  var SVG = svg[0] + '\n' + SHEETG + '\n<g id="cvAll">' + svg.slice(1).join('\n') + '</g>';

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    S = { t: 0, slot: 0, hx: 0, xn: 1, yn: 1, yl: [1, 1, 1, 1, 1], p: [0, 0, 0],   // v3.0 축 이름·눈금 숫자는 미리 적어 둔다(준비 단계를 뺐다)
      act: '', line: 0, o: 0, slope: 0,
      rul: 0, rulS: 0, penV: 0, penP: 0, chk: 0, c: [0, 0, 0, 0], card: 0, pr: [0, 0, 0], pq: [0, 0, 0], cur: -1, rm: 0, rx: 0, ry: 0, ra: 0, sheet: 0, paste: 0, pasted: 0 };
    if (ROT && !ROT.allow) rotAllow(true);   // 이 파트 다시 — 다시 가로로
    ['cvRz', 'cvRh'].forEach(function (id) { var e = $(id); if (e) e.style.opacity = 0; });   // fix83 자 표시(빨간 0 · 돌리기 손잡이)는 단계 띠만 끄므로 새 판에서 끈다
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
    for (var q = 0; q < 3; q++) {
      $('cvR' + q).style.opacity = r2(S.pr[q]); $('cvQ' + q).style.opacity = r2(S.pq[q]);
      $('cvRr' + q).setAttribute('r', q === S.cur ? r1(14 + 8 * pulse) : 18);
    }
    $('cvLine').setAttribute('stroke-dashoffset', r1(LLEN * (1 - S.line)));
    $('cvLine').style.opacity = S.line > .004 ? 1 : 0;   // v2.9 아직 안 그은 선의 둥근 끝이 (15, 0.225)에 점으로 보였다
    if (GH && (GH._s !== TS || !GH._b.isConnected)) { GH.remove(); GH = null; }   // v2.9 끄는 도중 단계가 넘어가 칩이 사라지면 끌던 모양이 화면에 남았다
    $('cvO').style.opacity = r2(S.o);
    $('cvSlope').style.opacity = r2(S.slope);
    var u = S.paste, pk = 1 + (PK - 1) * u, ca = $('cvAll');
    if (u > .001) ca.setAttribute('transform', 'translate(' + r1(290 + (PTX - 290) * u) + ' ' + r1(168 + (PTY - 168) * u) + ') scale(' + pk.toFixed(4) + ') translate(-290 -168)'); else ca.removeAttribute('transform');
    ca.style.opacity = r2(1 - S.pasted); $('cvSheet').style.opacity = r2(S.sheet); $('shG').style.opacity = r2(S.pasted);
    if (!FR || (FR[0] && !FR[0].isConnected)) FR = [].slice.call(document.querySelectorAll('#cvAll .gFrame'));
    FR.forEach(function (g) { g.style.opacity = r2(1 - Math.min(1, u * 1.6)); });   // v3.3 흑백 답안지의 인쇄된 모눈 위로 그림만 들어간다
    var rg = $('cvRulG');
    if (S.rm) rg.setAttribute('transform', 'translate(' + r1(S.rx) + ' ' + r1(S.ry) + ') rotate(' + r2(S.ra) + ')');   // v3.0 손으로 옮기는 자
    else rg.setAttribute('transform', 'translate(' + r1(X(0) + 200 * (1 - S.rulS)) + ' ' + r1(Y(0) + 120 * (1 - S.rulS)) + ') rotate(' + r1(ANG * S.rulS) + ') translate(-40 0)');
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

  // v3.0 모눈 크게 보기 — 두 손가락으로 벌리고 옮긴다(마우스는 휠). 한 손가락·펜은 찍기·긋기.
  // v3.1 세로로 든 태블릿에서는 이 파트만 화면을 90° 돌려 가로 모눈으로 보인다(html.rot) — 손가락 자리는 돌리기 전 좌표로 바꿔 계산한다
  function rotOn() { return document.documentElement.classList.contains('rot'); }
  function c2l(cx, cy) { return rotOn() ? { x: cy, y: window.innerWidth - cx } : { x: cx, y: cy }; }
  function l2c(x, y) { return rotOn() ? { x: window.innerWidth - y, y: x } : { x: x, y: y }; }
  function svBox() { var r = $('sv').getBoundingClientRect(); return rotOn() ? { left: r.top, top: window.innerWidth - r.right, width: r.height, height: r.width } : { left: r.left, top: r.top, width: r.width, height: r.height }; }
  function vbMap() {   // viewBox(xMidYMid meet) → 돌리기 전 화면 좌표
    var r = svBox(), vb = $('sv').viewBox.baseVal; if (!r.width || !vb || !vb.width) return null;
    var k = Math.min(r.width / vb.width, r.height / vb.height);
    return { k: k, ox: r.left + (r.width - vb.width * k) / 2 - vb.x * k, oy: r.top + (r.height - vb.height * k) / 2 - vb.y * k };
  }
  function toG(cx, cy) { var m = vbMap(); if (!m) return null; var l = c2l(cx, cy); return { x: (l.x - m.ox) / m.k, y: (l.y - m.oy) / m.k }; }
  function toC(x, y) { var m = vbMap(); if (!m) return null; return l2c(m.ox + x * m.k, m.oy + y * m.k); }
  var ROT = { allow: true, upd: null };   // 답안지에 붙인 뒤에는 다시 세로(나머지 파트는 세로 기준)
  function rotAllow(a) { ROT.allow = a; if (ROT.upd) ROT.upd(); }
  function turnNote(html) {
    var n = document.createElement('div'); n.className = 'cv-turn'; n.innerHTML = html;
    n.addEventListener('click', function () { n.remove(); });
    document.body.appendChild(n); setTimeout(function () { n.classList.add('out'); setTimeout(function () { n.remove(); }, 600); }, 3200);
  }
  function rotWatch() {
    var el = document.documentElement, told = false;
    function upd() {
      var w = window.innerWidth, h = window.innerHeight, tab = h > w * 1.1 && Math.min(w, h) >= 600, on = ROT.allow && tab;   // 태블릿 세로만(폰은 그대로)
      if (el.classList.contains('rot') === on) return;
      el.classList.toggle('rot', on);
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 0);
      if (on && !told) { told = true; turnNote('<b>↺</b><span>태블릿을 왼쪽으로 돌려 주세요</span><small>검량선은 가로 모눈종이에 그려요</small>'); }
      if (!on && tab) turnNote('<b>↻</b><span>태블릿을 다시 세로로 돌려 주세요</span><small>검량선을 답안지 1쪽에 넣었어요</small>');
    }
    ROT.upd = upd; upd(); window.addEventListener('resize', upd);
  }
  function zoomer(box) {   // v3.1 확대 단추는 아래 띠(box)에 — 무대 오른쪽 위에 두면 세로 모눈의 머리글을 가렸다
    var sv = $('sv'), P = {}, pin = null, B = MG.camNow(), s = 1;
    var rb = document.createElement('button'); rb.type = 'button'; rb.className = 'cv-zoom';
    function lab() { rb.classList.toggle('on', s > 1.02); rb.textContent = s > 1.02 ? '전체 보기' : (matchMedia('(pointer: coarse)').matches ? '두 손가락으로 벌려 크게' : '휠로 크게 · 끌어 찍기'); }
    rb.addEventListener('click', function () { set(1, B.x + B.w / 2, B.y + B.h / 2, null); });
    (box || $('stage')).appendChild(rb); lab();
    function set(ns, px, py, M) {   // 배율 ns · svg 점 (px, py)를 화면 점 M(없으면 가운데)에 둔다
      var r = svBox(), k = r.width / B.w * ns, w = r.width / k, h = r.height / k;
      var x = px - (M ? M.x - r.left : r.width / 2) / k, y = py - (M ? M.y - r.top : r.height / 2) / k;
      x = Math.max(B.x, Math.min(B.x + B.w - w, x)); y = Math.max(B.y, Math.min(B.y + B.h - h, y));
      s = ns; MG.camView(x, y, w, h); lab();
    }
    function vbPt(lx, ly) { var c = MG.camNow(), r = svBox(); return { x: c.x + (lx - r.left) * c.w / r.width, y: c.y + (ly - r.top) * c.h / r.height }; }   // 돌리기 전 좌표
    function pts() { return Object.keys(P).slice(0, 2).map(function (k) { return P[k]; }); }
    function mid(a) { return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; }
    function dist(a) { return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
    function wh(e) { e.preventDefault(); var l = c2l(e.clientX, e.clientY), p = vbPt(l.x, l.y); set(Math.max(1, Math.min(4, s * Math.pow(1.0018, -e.deltaY))), p.x, p.y, l); }
    sv.addEventListener('wheel', wh, { passive: false });
    return {
      down: function (e) {
        P[e.pointerId] = c2l(e.clientX, e.clientY);
        if (Object.keys(P).length === 2) { var a = pts(), m = mid(a); pin = { d0: Math.max(20, dist(a)), s0: s, p0: vbPt(m.x, m.y) }; return true; }
        return !!pin;
      },
      move: function (e) {
        if (!P[e.pointerId]) return false;
        P[e.pointerId] = c2l(e.clientX, e.clientY);
        if (!pin) return false;
        var a = pts(); set(Math.max(1, Math.min(4, pin.s0 * dist(a) / pin.d0)), pin.p0.x, pin.p0.y, mid(a)); return true;
      },
      up: function (e) { var was = !!pin; delete P[e.pointerId]; if (Object.keys(P).length < 2) pin = null; return was; },
      off: function () { sv.removeEventListener('wheel', wh); rb.remove(); }
    };
  }

  // ───────────────────────────── v3.0 볼펜으로 점 찍기(연습 = 빨간 점을 보고 · 실제 = 혼자)
  //  모눈을 누르면 볼펜·십자선·돋보기(3배)가 따라오고, 떼는 자리에 점이 찍힌다. 작은 칸 1칸(0.2 ppm · 0.005) 안이면 맞음.
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmtX(n) { return n % 5 === 0 ? String(n / 5) : (n * .2).toFixed(1); }
  function done6() { try { return JSON.parse(localStorage.getItem('chem_motion_done') || '[]').indexOf(6) >= 0; } catch (e) { return false; } }
  var DOT = null;   // 지금 점 찍기 단계(테스트·시연이 목표 자리를 묻는다)
  function dotStep(o) {
    var step = {
      id: o.id, name: o.name, cam: 'dot', ch: [], setup: o.setup, guide: o.guide(0),
      enter: function () { step.guide = o.guide(0); S.act = ''; if (o.practice) { S.cur = 0; return tween(S.pr, 0, 1, .3); } return null; },
      run: o.run,
      demoTray: function () { if (DEMO_FN) DEMO_FN(); }
    };
    step.tray = function (box, api) {
      var sess = ++TS, k = 0, tries = 0, drag = null, sv = $('sv'), live = true;
      var bar = document.createElement('div'); bar.className = 'cv-dot';
      function label() {
        bar.innerHTML = '';
        var s = document.createElement('span'); s.className = 'cv-dot-k'; s.textContent = (o.practice ? '연습 ' : '실제 ') + Math.min(k + 1, 3) + ' / 3';
        var t = document.createElement('b'); t.textContent = o.targets[Math.min(k, 2)][2];
        bar.appendChild(s); bar.appendChild(t);
        if (o.practice && done6()) {
          var sk = document.createElement('button'); sk.type = 'button'; sk.className = 'cv-dot-skip'; sk.textContent = '연습 건너뛰기';
          sk.addEventListener('click', function () { if (alive()) { k = 3; end(); } });
          bar.appendChild(sk);
        }
      }
      function alive() {
        if (!live) return false;
        var m = window.__mg, ok = sess === TS && m && m.scene() === 'curve' && m.state().id === o.id;
        if (!ok) off();
        return ok;
      }
      function off() {
        live = false; DOT = null; hideTools(); Z.off();
        sv.removeEventListener('pointerdown', down); sv.removeEventListener('pointermove', move);
        sv.removeEventListener('pointerup', up); sv.removeEventListener('pointercancel', up);
        sv.style.touchAction = '';
      }
      var Z = zoomer(box);
      function down(e) {
        if (!alive()) return;
        if (window.__mg.state().busy) return;   // v3.1 장면이 움직이는 동안의 톡은 「빨리 보기」— 점으로 세지 않는다
        e.stopPropagation();   // 무대의 「누르면 물음으로 돌아가기」가 방금 띄운 까닭을 바로 덮지 않게
        if (Z.down(e)) { if (drag) { drag = null; hideTools(); } return; }
        if (k >= 3 || e.button > 0) return;
        var g = toG(e.clientX, e.clientY); if (!g) return;
        if (g.x < X(0) - 30 || g.x > X(16) + 30 || g.y < Y(.25) - 30 || g.y > Y(0) + 30) return;
        e.preventDefault(); drag = { id: e.pointerId };
        try { sv.setPointerCapture(e.pointerId); } catch (_) { }
        move(e);
      }
      function move(e) {
        if (Z.move(e)) return;
        if (!drag || e.pointerId !== drag.id || !alive()) return;
        var g = toG(e.clientX, e.clientY); if (!g) return;
        drag.x = clamp(g.x, X(0), X(16)); drag.y = clamp(g.y, Y(.25), Y(0));
        show(drag.x, drag.y);
      }
      function up(e) {
        if (Z.up(e)) return;
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag; drag = null; hideTools();
        if (!alive() || d.x == null) return;
        judge(d.x, d.y);
      }
      function show(px, py) {
        var pn = $('cvDPen'); pn.style.opacity = 1; pn.setAttribute('transform', 'translate(' + r1(px) + ' ' + r1(py) + ')');
        var xh = $('cvXh'); xh.setAttribute('d', 'M' + X(0) + ' ' + r1(py) + ' H' + r1(px) + ' V' + Y(0)); xh.style.opacity = 1;
        if (o.practice) {
          var sx = Math.round((px - X(0)) / 10), sy = Math.round((Y(0) - py) / 10), rd = $('cvRd');
          $('cvRdT').textContent = '(' + fmtX(sx) + ', ' + (sy * SQ).toFixed(TALL ? 4 : 3) + ')';
          rd.setAttribute('transform', 'translate(' + r1(px > X(11) ? px - 170 : px + 20) + ' ' + r1(Math.max(Y(.25), py - 58)) + ')'); rd.style.opacity = 1;
        }
        var lx = px + (px > X(8) ? -170 : 170), ly = clamp(py - 110, Y(.25) + 20, Y(0) - 60);
        ['cvLcc', 'cvLsh', 'cvLbg', 'cvLr', 'cvLt'].forEach(function (id) { var c = $(id); c.setAttribute('cx', r1(lx)); c.setAttribute('cy', r1(ly)); });
        $('cvLz').setAttribute('transform', 'translate(' + r1(lx) + ' ' + r1(ly) + ') scale(' + LZ + ') translate(' + r1(-px) + ' ' + r1(-py) + ')');
        $('cvLoupe').style.opacity = 1;
      }
      function hideTools() { ['cvDPen', 'cvXh', 'cvRd', 'cvLoupe'].forEach(function (id) { $(id).style.opacity = 0; }); }
      function judge(px, py) {
        var t = o.targets[k], tx = Math.round(t[0] / .2), ty = Math.round(t[1] / SQ);
        var sx = Math.round((px - X(0)) / 10), sy = Math.round((Y(0) - py) / 10), dx = sx - tx, dy = sy - ty;
        if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
          $('cvMs').style.opacity = 0; $('cvHelp').style.opacity = 0; tries = 0;
          o.put(k); var msg = o.ok(t, tx, ty); k++;
          if (k < 3) { step.guide = o.guide(k); api.ok(msg); label(); if (o.practice) { S.cur = k; tween(S.pr, k, 1, .3); } }
          else { api.ok(msg); end(); }
          return;
        }
        tries++;
        var ms = $('cvMs'); ms.setAttribute('d', 'M' + r1(px - 7) + ' ' + r1(py - 7) + ' l14 14 M' + r1(px + 7) + ' ' + r1(py - 7) + ' l-14 14'); ms.style.opacity = 1;
        var w = [];
        if (dx) w.push((dx > 0 ? '오른쪽으로 ' : '왼쪽으로 ') + Math.abs(dx) + '칸');
        if (dy) w.push((dy > 0 ? '위로 ' : '아래로 ') + Math.abs(dy) + '칸');
        var why = '찍은 자리가 ' + w.join(' · ') + ' 어긋났어요.\n' + t[2] + ' = 가로 ' + tx + '칸 · 세로 ' + ty + '칸.';
        if (o.practice) api.info(why);
        else {
          api.bad(why);
          if (tries >= 2) { var h = $('cvHelp'); h.setAttribute('d', 'M' + X(0) + ' ' + Y(t[1]) + ' H' + X(t[0]) + ' V' + Y(0)); h.style.opacity = 1; }
        }
      }
      function end() { bar.classList.add('fin'); off(); live = false; MG.later(function () { api.done(); }, 700); }
      sv.addEventListener('pointerdown', down); sv.addEventListener('pointermove', move);
      sv.addEventListener('pointerup', up); sv.addEventListener('pointercancel', up);
      sv.style.touchAction = 'none';
      label(); box.appendChild(bar);
      requestAnimationFrame(function () { bar.classList.add('in'); });
      DOT = function () { if (!alive() || k >= 3) return null; var t = o.targets[k]; return toC(X(t[0]), Y(t[1])); };
      DEMO_FN = function () {
        (function nxt() {
          if (!alive() || k >= 3) return;
          var t = o.targets[k];
          MG.later(function () { if (!alive()) return; show(X(t[0]), Y(t[1])); MG.later(function () { if (!alive()) return; hideTools(); judge(X(t[0]), Y(t[1])); nxt(); }, 700); }, k ? 600 : 300);
        })();
      };
    };
    return step;
  }
  MG.cvDot = function () { return DOT ? DOT() : null; };   // 점검용: 지금 찍을 자리(화면 좌표)

  // ───────────────────────────── v3.0 자를 옮겨 맞추고 볼펜으로 긋기(사용자: 자를 손가락으로 옮기고, 펜으로 영점부터 그리면 자 위에서 일직선)
  var LINE = null;
  function lineStep() {
    var G1 = '자를 끌어 빨간 표시(0)를 원점 (0, 0)에 맞춰요.', G2 = '자를 돌려 가장자리가 (15, 0.225)를 지나게 해요.\n자의 아무 곳이나 끌면 원점을 축으로 돌아요.', G3 = '볼펜으로 원점 (0, 0)부터 자를 따라 (15, 0.225)까지 그어요.';
    var step = {
      id: 'G05', name: '직선 긋기', cam: 'dot', ch: [], setup: SETUP.G05, guide: G1,
      enter: function () { step.guide = G1; S.rm = 1; S.rx = TALL ? X(2.4) : X(1.6); S.ry = TALL ? Y(.02) : Y(.205); S.ra = TALL ? -72 : -6; S.line = 0; S.act = ''; return tween(S, 'rul', 1, .4); },
      run: function () {
        S.act = ''; say('원점에서 (15, 0.225)까지 한 직선 — 세 점이 다 지나요.', 'ok');
        return tween(S, 'rul', 0, .4).then(function () { S.rm = 0; return tween(S, 'slope', 1, .5, easeOut); })
          .then(function () { say('기울기 0.015 / ppm — 검량선 완성.', 'ok'); return wait(1500); })
          .then(function () { return tween(S, 'slope', 0, .4); });
      },
      demoTray: function () { if (DEMO_FN) DEMO_FN(); }
    };
    step.tray = function (box, api) {
      var sess = ++TS, sv = $('sv'), live = true, ph = 'move', drag = null, drawn = 0, Z = zoomer(box);
      var OX = X(0), OY = Y(0), AR = ANG * Math.PI / 180, CA = Math.cos(AR), SA = Math.sin(AR), LL = LLEN;
      var bar = document.createElement('div'); bar.className = 'cv-dot';
      function label() { bar.innerHTML = ''; var a = document.createElement('span'); a.className = 'cv-dot-k'; a.textContent = { move: '1 자 놓기', rot: '2 자 돌리기', pen: '3 긋기' }[ph]; var b = document.createElement('b'); b.textContent = { move: '0 → (0, 0)', rot: '→ (15, 0.225)', pen: '(0, 0) → (15, 0.225)' }[ph]; bar.appendChild(a); bar.appendChild(b); }
      function marks() { $('cvRz').style.opacity = ph === 'move' ? 1 : 0; $('cvRh').style.opacity = ph === 'rot' ? 1 : 0; S.act = ph === 'rot' ? 'p2' : ''; }
      function alive() { if (!live) return false; var m = window.__mg, ok = sess === TS && m && m.scene() === 'curve' && m.state().id === 'G05'; if (!ok) off(); return ok; }
      function off() {
        live = false; LINE = null; Z.off(); $('cvDPen').style.opacity = 0; $('cvRz').style.opacity = 0; $('cvRh').style.opacity = 0;
        sv.removeEventListener('pointerdown', down); sv.removeEventListener('pointermove', move); sv.removeEventListener('pointerup', up); sv.removeEventListener('pointercancel', up);
        sv.style.touchAction = '';
      }
      function local(g) { var a = S.ra * Math.PI / 180, dx = g.x - S.rx, dy = g.y - S.ry; return { x: dx * Math.cos(a) + dy * Math.sin(a), y: -dx * Math.sin(a) + dy * Math.cos(a) }; }
      function world(lx, ly, ra, rx, ry) { var a = ra * Math.PI / 180; return { x: rx + lx * Math.cos(a) - ly * Math.sin(a), y: ry + lx * Math.sin(a) + ly * Math.cos(a) }; }
      function onRuler(g) { var l = local(g); return l.x > -40 && l.x < (TALL ? 1250 : 950) && l.y > -36 && l.y < 80; }
      function angOf(g) { return Math.atan2(g.y - OY, g.x - OX) * 180 / Math.PI; }
      function pen(u) { var p = $('cvDPen'); p.style.opacity = 1; p.setAttribute('transform', 'translate(' + r1(OX + u * CA) + ' ' + r1(OY + u * SA) + ')'); }
      function down(e) {
        if (!alive()) return;
        if (window.__mg.state().busy) return;   // v3.1 장면이 움직이는 동안의 톡은 「빨리 보기」— 자·펜으로 세지 않는다
        e.stopPropagation();   // 무대의 「누르면 물음으로 돌아가기」가 방금 띄운 까닭을 바로 덮지 않게
        if (Z.down(e)) { drag = null; $('cvDPen').style.opacity = 0; return; }
        if (e.button > 0) return;
        var g = toG(e.clientX, e.clientY); if (!g) return;
        if (ph === 'move') { if (!onRuler(g)) return; drag = { id: e.pointerId, gx: g.x, gy: g.y, rx: S.rx, ry: S.ry }; }
        else if (ph === 'rot') { if (!onRuler(g) || Math.hypot(g.x - OX, g.y - OY) < 60) return; drag = { id: e.pointerId, a0: S.ra - angOf(g) }; }
        else {
          var u = (g.x - OX) * CA + (g.y - OY) * SA, v = -(g.x - OX) * SA + (g.y - OY) * CA;
          if (!drawn) {
            if (Math.hypot(g.x - OX, g.y - OY) > 36) {
              var near = PTS.some(function (p) { return Math.hypot(g.x - X(p[0]), g.y - Y(p[1])) < 36; });
              if (near) api.bad('반드시 0에서 시작 — Blank가 (0, 0)이에요.\n원점에 볼펜을 대요.'); else api.info('원점 (0, 0)에 볼펜을 대고 시작해요.');
              return;
            }
          } else if (Math.abs(u - drawn) > 48 || Math.abs(v) > 64) { api.info('그리던 선 끝에 볼펜을 대고 이어 그어요.'); return; }
          drag = { id: e.pointerId }; pen(Math.max(0, Math.min(LL, u)));
        }
        e.preventDefault(); try { sv.setPointerCapture(e.pointerId); } catch (_) { }
      }
      function move(e) {
        if (Z.move(e)) return;
        if (!drag || e.pointerId !== drag.id || !alive()) return;
        var g = toG(e.clientX, e.clientY); if (!g) return;
        if (ph === 'move') {
          S.rx = drag.rx + g.x - drag.gx; S.ry = drag.ry + g.y - drag.gy;
          if (Math.hypot(S.rx - OX, S.ry - OY) < 14) { S.rx = OX; S.ry = OY; }
        } else if (ph === 'rot') {
          S.ra = Math.max(-80, Math.min(10, angOf(g) + drag.a0));
          if (Math.abs(S.ra - ANG) < .7) S.ra = ANG;
        } else {
          var u = Math.max(0, Math.min(LL, (g.x - OX) * CA + (g.y - OY) * SA));
          if (u > drawn) drawn = Math.min(u, drawn + 90);
          S.line = drawn / LL; pen(u);
        }
      }
      function up(e) {
        if (Z.up(e)) return;
        if (!drag || e.pointerId !== drag.id) return;
        drag = null; if (!alive()) return;
        if (ph === 'move') {
          if (Math.hypot(S.rx - OX, S.ry - OY) <= 30) { S.rx = OX; S.ry = OY; ph = 'rot'; step.guide = G2; api.ok('자의 0을 원점 (0, 0)에 맞췄어요.'); label(); marks(); }
          else api.info('자의 빨간 표시(0)를 원점 (0, 0)에 끌어다 놓아요.');
        } else if (ph === 'rot') {
          if (Math.abs(S.ra - ANG) <= 1.5) { S.ra = ANG; ph = 'pen'; step.guide = G3; api.ok('자 가장자리가 (0, 0)과 세 점을 모두 지나요.'); label(); marks(); }
          else api.info('자 가장자리가 (15, 0.225)를 지나게 —\n' + (S.ra > ANG ? '조금 더 위로 돌려요.' : '조금 아래로 돌려요.'));
        } else {
          $('cvDPen').style.opacity = 0;
          if (drawn >= LL - 14) { drawn = LL; S.line = 1; bar.classList.add('fin'); off(); MG.later(function () { api.done(); }, 500); }
          else api.info('(15, 0.225)까지 이어 그어요 —\n선 끝을 눌러 이어 그리면 돼요.');
        }
      }
      sv.addEventListener('pointerdown', down); sv.addEventListener('pointermove', move); sv.addEventListener('pointerup', up); sv.addEventListener('pointercancel', up);
      sv.style.touchAction = 'none';
      label(); marks(); box.appendChild(bar); requestAnimationFrame(function () { bar.classList.add('in'); });
      LINE = function () {   // 점검용: 지금 끌 자리(화면 좌표 a → b)
        if (!alive()) return null;
        var a, b;
        if (ph === 'move') { a = world(120, 24, S.ra, S.rx, S.ry); b = world(120, 24, S.ra, OX, OY); }
        else if (ph === 'rot') { a = world(700, 24, S.ra, S.rx, S.ry); b = world(700, 24, ANG, OX, OY); }
        else { a = { x: OX, y: OY }; b = { x: X(15), y: Y(.225) }; }
        return { ph: ph, a: toC(a.x, a.y), b: toC(b.x, b.y) };
      };
      DEMO_FN = function () {
        if (!alive()) return;
        tween(S, 'rx', OX, .6, easeIO); tween(S, 'ry', OY, .6, easeIO).then(function () {
          if (!alive()) return; ph = 'rot'; marks(); return tween(S, 'ra', ANG, .6, easeIO);
        }).then(function () {
          if (!alive()) return; ph = 'pen'; marks(); S.penV = 1; S.penP = 0;
          return Promise.all([tween(S, 'line', 1, 1, easeIO), tween(S, 'penP', 1, 1, easeIO)]);
        }).then(function () { if (!alive()) return; S.penV = 0; off(); api.done(); });
      };
    };
    return step;
  }
  MG.cvLine = function () { return LINE ? LINE() : null; };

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
    dotStep({
      id: 'G04p', name: '점 찍기 연습', setup: SETUP.G04, practice: true, targets: PP,
      guide: function (i) { return i ? '다음 빨간 점 ' + PP[i][2] + '.\n가로 작은 칸 0.2 ppm · 세로 작은 칸 ' + SQT + '.' : '볼펜으로 점 찍기 연습 — 빨간 점을 눌러요.\n누른 채 움직이면 돋보기로 맞추고, 떼면 찍혀요.'; },
      ok: function (t, tx, ty) { return t[2] + ' — 가로 ' + tx + '칸 · 세로 ' + ty + '칸, 잘 찍었어요.'; },
      put: function (i) { tween(S.pq, i, 1, .3, easeBack); tween(S.pr, i, 0, .3); },
      run: function () {
        S.cur = -1; say('연습 끝 — 이제 실제로, 빨간 점 없이 찍어요.', 'ok');
        [0, 1, 2].forEach(function (i) { tween(S.pq, i, 0, .5); tween(S.pr, i, 0, .3); });
        return wait(1300);
      }
    }),
    dotStep({
      id: 'G04', name: '점 찍기', setup: SETUP.G04, targets: PTS,
      guide: function (i) { return i ? '다음은 ' + PTS[i][2] + '.\n가로 작은 칸 0.2 ppm · 세로 작은 칸 ' + SQT + '.' : '이번엔 실제 — 빨간 점 없이 (5, 0.075)에 찍어요.\n가로 작은 칸 0.2 ppm · 세로 작은 칸 ' + SQT + '.'; },
      ok: function (t, tx, ty) { return t[2] + ' — 가로 ' + tx + '칸, 세로 ' + ty + '칸.'; },
      put: function (i) { tween(S.p, i, 1, .5, easeBack); },
      run: function () { say('점 세 개 — 좌표도 점 옆에 적었어요.', 'ok'); return wait(1300); }
    }),
    null,   // G05 = lineStep() — SETUP 뒤에 만든다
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
        return p.then(function () { say('검량선 완성 — 답안 2번.', 'ok'); return wait(1200); })
          .then(function () { return tween(S, 'chk', 0, .4); })
          .then(function () { say('다 그린 검량선을\n답안지 1쪽 2번 모눈에 넣어요.', 'ok'); camTo('paste', 1.1); return tween(S, 'sheet', 1, .6); })   // v3.1 확인을 마치면 답안지에 넣는다
          .then(function () { return wait(500); })
          .then(function () { return tween(S, 'paste', 1, 2.4, easeIO); })
          .then(function () { return tween(S, 'pasted', 1, .4); })
          .then(function () { say('답안지 1쪽 2번에\n검량선이 들어갔어요.', 'ok'); rotAllow(false); return camTo('pasted', 1); })
          .then(function () { return wait(1500); });
      }
    }
  ];

  STEPS[STEPS.indexOf(null)] = lineStep();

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
    title: { x: 456, y: 336, h: '⑥ 검량선 그리기', sub: '점 찍기 연습 · 실제로 찍기 · 원점에서 한 직선', end: { x: 1410, y: -50 } },
    done: {
      label: '검량선 완성',
      sub: function (miss) { return '실수 ' + miss + '번 · (0, 0) – (15, 0.225) 한 직선'; },
      say: function (miss) { return (miss ? '틀린 동작은 다시 하며 익혔어요.\n' : '한 번도 틀리지 않았어요.\n') + '다음은 미지시료 희석이에요.'; }
    },
    next: { k: '→', t: '⑦ 희석', scene: 'unknown' },
    steps: SP.mix(STEPS),
    fresh: fresh,
    mount: function () { $('app').classList.add('sc-cv'); rotWatch();
      [['shV0', '0.000'], ['shV1', '0.075'], ['shV2', '0.150'], ['shV3', '0.225'], ['shV5', '1.050']].forEach(function (w) { SP.write(w[0], 1, w[1]); });   // ⑤ 에서 적은 값
      [0, 1, 2, 3, 5].forEach(function (n) { SP.stamp('shS' + n, 1); });
      var P = { xaxis: [330, 190, 1300, 830] }; SP.autoFit(CAM, { portrait: { small: P, big: P } }); },
    render: render,
    outro: function () { return camTo('end', 1.4); },
    inspect: function () {
      return { xn: r2(S.xn), yn: r2(S.yn), yl: S.yl.map(r2).join(','), p: S.p.map(r2).join(','), line: r2(S.line), act: S.act,
        ans: STEPS.map(function (s) { if (s.tray) return 'tray'; var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
