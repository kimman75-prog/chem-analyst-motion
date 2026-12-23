/* 화면 계산기 단계 — 학습자가 계산기로 직접 계산하고 「=」을 누르면 채점한다(사용자 2026-12-22 「계산할 때 계산기도 넣어서 직접 계산하게 해」)
 *  - 쓰는 법: 장면 STEPS 에 MG.calc.step(cfg) 를 그대로 넣는다(엔진 단계 객체를 돌려준다). 엔진 규약 = js/engine.js 의 step.tray · step.demoTray · trayApi.
 *      cfg = { id, name, cam, guide, setup, enter,             엔진 단계 값 그대로
 *              want: 1.5, tol: 1e-3,                            맞는 값 · 허용 오차(절댓값 — 없으면 |want| × 1e-6)
 *              seq: ['1','5','×','1','0','0','÷','1','0','0','0','='],   시연 보기·점검 로봇이 누르는 차례('*' '/' '-' 도 됨)
 *              wrong: [{ test: function (r) { return MG.calc.near(r, 15); }, msg: '…\n…' }],   틀린 값별 까닭(위에서부터 처음 맞는 것)
 *              miss: '…\n…',                                    어느 wrong 에도 안 맞을 때(글 또는 function (r))
 *              ok: function (r) { return '…'; },                맞았을 때 초록 자막(글이어도 됨)
 *              run: function (r) { return Promise; },           맞은 뒤 장면 동작 — r = 계산 결과. 끝나면 엔진이 다음 단계로
 *              task: '1,000 × V = 15 × 100 → V = ?',            아래 띠 글(없으면 「계산하고 = 을 눌러요」)
 *              keep: false, okWait: 900 }                       keep = 맞은 뒤에도 판을 남김(다음 단계가 열릴 때 치움) · okWait = 맞음 → 다음까지 ms
 *  - 셈 순서: × ÷ 를 + − 보다 먼저 한다(휴대폰·공학용 계산기, 수식과 같은 순서). 2 + 3 × 4 = 14. 결과는 유효숫자 10자리(14.28571429).
 *  - 채점은 「=」을 누를 때만. 맞으면 창이 초록 → okWait 뒤 api.done(). 틀리면 빨강 + api.bad(까닭) — 판은 그대로 써서 다시 한다.
 *    0으로 나누기는 실수로 세지 않고 안내만(api.info).
 *  - 판 자리: 가로 무대 = 오른쪽(자막 띠 위 세로 가운데, 단추 52~60 px) · 세로 무대 = 자막 바로 위 아래 절반(위 절반은 늘 그림, 폰은 거의 꽉 찬 폭.
 *            키 낮은 폰(360×780 등)만 단추 44 px 를 지키려고 무대 높이 42 %까지 올라온다 — 카드는 room() 으로 그 위 빈 자리에 맞춰 가리지 않는다).
 *    카메라: MG.calc.room(상자) = 판이 덮는 곳을 뺀 빈 자리에 피사체 상자가 오도록 고친 상자. 장면 cams 에 getter 로 쓴다
 *            예) get calc() { return MG.calc.room([440, 170, 1160, 620]); }   (엔진은 CAM[이름] 을 그때그때 읽는다 — 화면을 돌려도 맞음)
 *            카메라 칸을 다른 코드가 바꿔 넣는 장면(SP.autoFit)은 그 뒤에 MG.calc.roomCam(CAM, 'calc') — 넣은 상자를 읽을 때마다 room() 으로
 *  - 입력: 마우스·손가락·펜은 pointerdown 에서 바로(두 손가락으로 빨리 눌러도 빠지지 않게) · 키보드 숫자 . + - * / Enter = Backspace Escape
 *  - 점검: MG.calcHook() → null(계산기 없음) | { id, seq, keys: { '7': {x, y}, … }(화면 좌표 가운데), expr, out, ready, rect }
 *          ready = 들어오는 움직임이 끝났고 누를 수 있음(맞힌 뒤·장면이 움직이는 동안은 false)
 */
(function (MG) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

  // ───────────────────────────── 단추 [글, 자리(grid-area), 종류] — 가로 판 4칸×5줄 · 세로 판 5칸×4줄(배치는 css/calc.css)
  var KEYS = [
    ['C', 'kc', 'fn'], ['⌫', 'kb', 'fn'], ['÷', 'kd', 'op'], ['×', 'km', 'op'],
    ['7', 'k7', 'n'], ['8', 'k8', 'n'], ['9', 'k9', 'n'], ['−', 'ks', 'op'],
    ['4', 'k4', 'n'], ['5', 'k5', 'n'], ['6', 'k6', 'n'], ['+', 'ka', 'op'],
    ['1', 'k1', 'n'], ['2', 'k2', 'n'], ['3', 'k3', 'n'], ['=', 'ke', 'eq'],
    ['0', 'k0', 'n'], ['.', 'kp', 'n']
  ];
  var SAY = { 'C': '모두 지우기', '⌫': '한 글자 지우기', '÷': '나누기', '×': '곱하기', '−': '빼기', '+': '더하기', '=': '계산', '.': '소수점' };
  var BS = '<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" aria-hidden="true"><path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  // 글쇠·seq 표기 → 단추 글
  var ALIAS = { '-': '−', '*': '×', 'x': '×', 'X': '×', '/': '÷', 'Enter': '=', 'Backspace': '⌫', 'Escape': 'C', 'Delete': 'C', 'c': 'C' };
  var VALID = {}; KEYS.forEach(function (k) { VALID[k[0]] = 1; });
  function norm(k) { k = String(k); k = ALIAS[k] || k; return VALID[k] ? k : null; }
  function isOp(c) { return c === '+' || c === '−' || c === '×' || c === '÷'; }
  /** wrong[].test 에 쓰는 「거의 같다」(상대 오차, 기본 1e-6) */
  function near(a, b, rel) { return Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * (rel || 1e-6)); }

  // ───────────────────────────── 수 · 셈
  function clean(x) { return isFinite(x) ? parseFloat(x.toPrecision(12)) : x; }   // 0.1 + 0.2 같은 끝자리 오차를 지운다
  function raw10(x) { return String(parseFloat(x.toPrecision(10))); }           // 화면에 보이는 자릿수(유효숫자 10)
  function group(t) { var m = /^(-?)(\d*)(.*)$/.exec(t); return m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + m[3]; }   // 1000 → 1,000
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  function huge(x) { var a = Math.abs(x); return a !== 0 && (a >= 1e12 || a < 1e-6); }   // 창에 10의 거듭제곱으로 보이는 수
  function fmtNum(x) {
    if (!isFinite(x)) return '오류';
    if (huge(x)) {   // 1.21933 × 10²¹ (e+21 보다 읽기 쉽게)
      var e = x.toExponential(5).split('e');
      return String(parseFloat(e[0])).replace(/-/g, '−') + ' × 10' + String(parseInt(e[1], 10)).replace(/./g, function (c) { return SUP[c] || c; });
    }
    return group(raw10(x)).replace(/-/g, '−');
  }
  function fmtExpr(s) { return s.split(/([+−×÷])/).map(function (t) { return isOp(t) ? ' ' + t + ' ' : group(t).replace(/-/g, '−'); }).join('').trim(); }
  function tail(s) { return /[^+−×÷]*$/.exec(s)[0]; }   // 맨 끝에서 치고 있는 수(연산 기호 바로 뒤면 빈 글)
  function num(t) { var n = parseFloat(t); return isNaN(n) ? 0 : n; }
  // 셈 순서: × ÷ 를 먼저 그 자리에서 묶고(왼쪽부터), 남은 + − 를 왼쪽부터 — 2 + 3 × 4 = 14 · 15 × 100 ÷ 1,000 = 1.5
  function evaluate(s) {
    var p = s.split(/([+−×÷])/), v = [num(p[0])], o = [];
    for (var i = 1; i < p.length; i += 2) {
      var b = num(p[i + 1]);
      if (p[i] === '×') v[v.length - 1] *= b;
      else if (p[i] === '÷') v[v.length - 1] /= b;
      else { o.push(p[i]); v.push(b); }
    }
    var r = v[0];
    for (var j = 0; j < o.length; j++) r = o[j] === '+' ? r + v[j + 1] : r - v[j + 1];
    return r;
  }

  // ───────────────────────────── 판 크기·자리(무대 px) — 판과 카메라(room)가 같은 값을 쓴다
  //  가로 무대: 오른쪽 4칸 판 · 단추 52~60(무대 폭의 1/4 안팎) · 자막 띠 위에서 세로 가운데
  //  세로 무대: 자막 두 줄 바로 위 5칸 판 · 위 절반은 늘 그림 자리 · 폰(폭 < 560)은 거의 꽉 찬 폭
  function geom() {
    var st = $('stage'), cap = $('capT'); if (!st || !cap) return null;
    var W = st.clientWidth, H = st.clientHeight; if (!W || !H) return null;
    var fs = parseFloat(getComputedStyle(cap).fontSize) || 16;
    var band = fs * 3 + H * .02 + 28;                     // 엔진 fit() 이 그림을 비워 두는 자막 띠(같은 식)
    var o = { W: W, H: H, band: band, side: W >= H * .95, cols: 4 }, K, g, p, d;   // .95 = MG.glass.portrait() 와 같은 기준
    if (o.side) {
      g = 8; p = 14;
      var av = H - band - 20;
      K = Math.min(60, (av - 2 * p - 5 * g) / 6.4, Math.max(52, (W * .25 - 2 * p - 3 * g) / 4));   // 4칸×5줄(창 1.4K)
      if (K >= 44) { K = Math.floor(K); d = Math.round(K * 1.4); o.w = 2 * p + 4 * K + 3 * g; o.h = 2 * p + d + g + 5 * K + 4 * g; }
      else {   // 키가 낮은 가로 무대(가로로 든 폰 등): 5칸×4줄 넓은 판 — 단추가 모두 무대 안에 들게
        o.cols = 5; K = Math.floor(Math.max(34, Math.min(60, (av - 2 * p - 4 * g) / 5.25))); d = Math.round(K * 1.25);
        o.w = 2 * p + 5 * Math.round(K * 1.3) + 4 * g; o.h = 2 * p + d + g + 4 * K + 3 * g;
      }
      o.x = W - o.w - (W < 900 ? 12 : 16); o.y = Math.max(8, Math.min((H - band - o.h) / 2, H - 8 - o.h));
      o.free = [0, 0, o.x - 12, H - band];
    } else {
      o.cols = 5;
      var ph = W < 560, lines = W < 380 ? 3 : 2;                     // 폭 380 아래 폰은 긴 까닭이 세 줄로 접힐 수 있다
      var bot = H - H * .02 - fs * 1.5 * lines - 8, top = H / 2;      // 자막 위 · 무대 위 절반 아래
      g = ph ? 6 : 8; p = ph ? 10 : 14;
      var fix = 2 * p + 4 * g;                                       // 판 높이 = 5.25K + fix(창 1.25K)
      if ((bot - top - fix) / 5.25 < 44) top = Math.max(H * .42, bot - (44 * 5.25 + fix));   // 키 낮은 폰(360×780 등): 위 절반을 무대 높이 42 %까지만 내주어 단추 44 px — 까닭 자막은 가리지 않는다
      K = Math.floor(Math.max(30, Math.min(64, (bot - top - fix) / 5.25))); d = Math.round(K * 1.25);
      o.w = Math.min(W - (ph ? 16 : 40), 560); o.h = 2 * p + d + g + 4 * K + 3 * g;
      o.x = (W - o.w) / 2; o.y = Math.max(top, bot - o.h);
      o.free = [0, 0, W, o.y - 8];
    }
    o.k = K; o.g = g; o.p = p; o.d = d;
    return o;
  }
  /** 카메라 상자 고치기: 피사체 상자 box 가 판이 덮지 않는 빈 자리 가운데에 오도록(엔진 fit() 과 같은 여백 .92 · .95) */
  function room(box) {
    var o = geom(); if (!o) return box;
    var f = o.free, fw = f[2] - f[0], fh = f[3] - f[1]; if (fw < 60 || fh < 60) return box;
    var bw = box[2] - box[0], bh = box[3] - box[1], kf = box[4] || .95;
    var k = Math.min(fw * .92 / bw, fh * kf / bh);
    // 엔진 fit(): k = min(W·.92 / 상자 폭, (H − 띠)·kf / 상자 높이) · 상자 가운데 → 화면 (W/2, (H − 띠)/2)
    var BW = o.W * .92 / k, BH = (o.H - o.band) * kf / k;
    var cx = (box[0] + box[2]) / 2 + (o.W / 2 - (f[0] + f[2]) / 2) / k;
    var cy = (box[1] + box[3]) / 2 + ((o.H - o.band) / 2 - (f[1] + f[3]) / 2) / k;
    return [cx - BW / 2, cy - BH / 2, cx + BW / 2, cy + BH / 2, kf];
  }
  /** 카메라 표(cams)의 name 칸을 「읽을 때마다 room() 을 거치는 칸」으로 바꾼다. 그 칸에 새 상자를 넣어도 된다(SP.autoFit 의 다시 넣기와 함께 쓰기) */
  function roomCam(cams, name) {
    var base = cams[name];
    Object.defineProperty(cams, name, { enumerable: true, configurable: true, get: function () { return room(base); }, set: function (b) { base = b; } });
    return cams;
  }

  // ───────────────────────────── 단계
  var TS = 0, CUR = null;   // TS = 판 세대(새 판이 열리면 앞 판은 죽음) · CUR = 지금 판

  function step(cfg) {
    var st = {
      id: cfg.id, name: cfg.name, cam: cfg.cam, guide: cfg.guide, setup: cfg.setup, enter: cfg.enter,
      ch: [],   // 보기는 없다 — 비워 두면 엔진(1·2·3 글쇠)·장면 inspect·보기 섞기가 이 단계를 그냥 지나간다
      result: null,
      run: function () { return Promise.resolve(cfg.run ? cfg.run(st.result) : null); },
      demoTray: function () { if (CUR && CUR.st === st) CUR.demo(); },
      tray: function (box, api) { open(st, cfg, box, api); }
    };
    return st;
  }

  function open(st, cfg, box, api) {
    if (CUR) CUR.off();   // 앞 계산기(keep)가 남아 있으면 치운다
    var sess = ++TS, live = true, lock = false, shown = false, dTok = 0;
    var m0 = window.__mg, scn = m0 ? m0.scene() : null, stage = $('stage');
    var seq = (cfg.seq || []).map(norm).filter(Boolean);
    var tol = cfg.tol != null ? cfg.tol : Math.max(1e-9, Math.abs(cfg.want) * 1e-6);
    var s = '', done = false, res = null, tone = '';   // s = 친 식(× ÷ − 는 그 기호 그대로) · done = 「=」 바로 뒤 · tone = 창 빛깔

    // 아래 띠 이름표(띠가 비지 않게 — curve.js .cv-dot 과 같은 결)
    var bar = el('div', 'calc-bar'), tg = el('span', 'calc-bar-k'), tx = el('b');
    tg.textContent = '계산기'; tx.textContent = cfg.task || '계산하고 = 을 눌러요';
    bar.appendChild(tg); bar.appendChild(tx); box.appendChild(bar);

    // 판: 창(식 한 줄 + 결과 크게) + 단추
    var pad = el('div', 'calc'), scr = el('div', 'calc-scr'), ex = el('div', 'calc-ex'), exT = el('span'), out = el('div', 'calc-out'), kw = el('div', 'calc-keys'), keys = {};
    pad.setAttribute('role', 'group'); pad.setAttribute('aria-label', '계산기');
    ex.appendChild(exT); scr.appendChild(ex); scr.appendChild(out); pad.appendChild(scr); pad.appendChild(kw);
    KEYS.forEach(function (k) {
      var b = el('button', 'calc-k calc-' + k[2]);
      b.type = 'button'; b.tabIndex = -1; b.setAttribute('data-k', k[0]); b.style.gridArea = k[1];
      if (k[0] === '⌫') b.innerHTML = BS; else b.textContent = k[0];
      if (SAY[k[0]]) b.setAttribute('aria-label', SAY[k[0]]);
      keys[k[0]] = b; kw.appendChild(b);
    });
    stage.appendChild(pad);

    function busy() { var m = window.__mg; return !m || !!m.state().busy; }
    function alive() {
      if (!live) return false;
      var m = window.__mg, ok = sess === TS && bar.isConnected && !!m && m.scene() === scn && m.state().id === cfg.id;
      if (!ok) off();
      return ok;
    }
    function off() {
      if (!live) return;
      live = false; lock = true; dTok++;
      document.removeEventListener('keydown', onKey);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', layout);
      if (mo) mo.disconnect();
      if (CUR === inst) CUR = null;
      pad.classList.remove('in'); pad.classList.add('out');
      setTimeout(function () { if (pad.parentNode) pad.parentNode.removeChild(pad); }, 320);
    }

    // ── 화면
    function fitOut() {   // 결과가 창보다 길면 글자를 줄인다
      out.style.fontSize = '';
      var cw = out.clientWidth, sw = out.scrollWidth;
      if (cw > 0 && sw > cw + 1) out.style.fontSize = Math.max(11, Math.floor(parseFloat(getComputedStyle(out).fontSize) * cw / sw)) + 'px';
    }
    function draw() {
      exT.textContent = fmtExpr(s) + (done ? ' =' : '');
      var t = tail(s); if (t === '' && s) t = tail(s.slice(0, -1));   // 연산 기호 뒤에서는 바로 앞 수를 그대로 보인다
      out.textContent = done ? fmtNum(res) : t === '' ? '0' : group(t).replace(/-/g, '−');
      scr.className = 'calc-scr' + (tone ? ' ' + tone : '');
      fitOut();
    }
    function layout() {
      if (!live) return;
      var o = geom(); if (!o) return;
      var ps = pad.style;
      pad.classList.toggle('bottom', !o.side); pad.classList.toggle('c5', o.cols === 5);
      ps.left = Math.round(o.x) + 'px'; ps.top = Math.round(o.y) + 'px'; ps.width = Math.round(o.w) + 'px';
      ps.setProperty('--ck', o.k + 'px'); ps.setProperty('--cg', o.g + 'px'); ps.setProperty('--cp', o.p + 'px'); ps.setProperty('--cd', o.d + 'px');
      ps.setProperty('--ckf', Math.round(Math.max(17, Math.min(26, o.k * .42))) + 'px');
      ps.setProperty('--cex', Math.round(Math.max(13, Math.min(18, o.k * .28))) + 'px');
      ps.setProperty('--cof', Math.round(Math.max(24, Math.min(40, o.k * .6))) + 'px');
      fitOut();
    }
    function hit(k) {   // 눌린 모습(손가락·펜·키보드·시연 모두)
      var b = keys[k]; if (!b) return;
      b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
      clearTimeout(b._t); b._t = setTimeout(function () { b.classList.remove('on'); }, 160);
    }

    // ── 셈
    function press(k) {
      if (!live || lock) return;
      if (done && k === '=') return;            // 같은 식을 두 번 채점하지 않는다
      tone = '';
      if (k === 'C') { s = ''; done = false; res = null; return draw(); }
      if (done) {                               // 「=」 뒤: 연산 기호 = 앞 답에 이어서 · ⌫ = 식 고치기 · 숫자 = 새 계산
        done = false;
        if (isOp(k)) { if (!isFinite(res) || huge(res)) { s = ''; res = null; return draw(); } s = raw10(res); }   // 오류·거듭제곱 수는 이어 하지 않고 새로
        else if (k !== '⌫') s = '';
        res = null;
      }
      if (k === '⌫') { s = s.slice(0, -1); return draw(); }
      var t = tail(s);
      if (k === '.') {
        if (/[.e]/.test(t)) return;
        s += t === '' || t === '-' ? '0.' : '.';
        return draw();
      }
      if (isOp(k)) {
        if (s === '' || s === '-') return;      // 앞에 수가 없으면 무시
        var last = s.slice(-1);
        if (isOp(last) || last === '.') s = s.slice(0, -1);   // 연산 기호 바꾸기 · 「5.」 → 「5」
        if (s === '' || isOp(s.slice(-1))) return;
        s += k; return draw();
      }
      if (k === '=') {
        var e = s; while (e && (isOp(e.slice(-1)) || e.slice(-1) === '.')) e = e.slice(0, -1);
        if (!e || e === '-') return;
        s = e; res = clean(evaluate(e)); done = true; draw(); judge(res);
        return;
      }
      if (s.length >= 40 || t.replace(/\D/g, '').length >= 12) return;   // 숫자 — 한 수 12자리까지
      if (t === '0' || t === '-0') s = s.slice(0, -1);                     // 앞자리 0 은 바꿔 쓴다(0 → 5)
      s += k; draw();
    }
    function txt(v, r, d) { return typeof v === 'function' ? v(r) : v || d; }
    function judge(r) {
      if (!isFinite(r)) { tone = 'err'; draw(); api.info('0으로는 나눌 수 없어요.\nC를 누르고 다시 계산해요.'); return; }
      if (Math.abs(r - cfg.want) <= tol) {
        lock = true; tone = 'ok'; draw(); st.result = r;
        bar.classList.add('fin');
        api.ok(txt(cfg.ok, r, '맞아요.'));
        MG.later(function () {
          if (!alive()) return;
          if (cfg.keep) pad.classList.add('fin'); else off();
          api.done();
        }, cfg.okWait || 900);
        return;
      }
      tone = 'bad'; draw();
      scr.classList.remove('shake'); void scr.offsetWidth; scr.classList.add('shake');
      var w = null;
      (cfg.wrong || []).some(function (x) { var y = false; try { y = !!x.test(r); } catch (_) { /* 잘못 쓴 test 는 건너뜀 */ } if (y) w = x; return y; });
      api.bad(w ? w.msg : txt(cfg.miss, r, '다시 계산해 봐요.'));
    }
    function key(k) { if (!k || lock) return; hit(k); press(k); }

    // ── 입력: 마우스·손가락·펜 = pointerdown 에서 바로 · 키보드
    pad.addEventListener('pointerdown', function (e) {
      if (!alive() || busy()) return;           // 장면이 움직이는 동안의 톡은 무대(빨리 보기)로 넘긴다
      e.stopPropagation();                      // 무대의 「누르면 물음으로 돌아가기」가 방금 띄운 까닭을 덮지 않게
      var b = e.target.closest ? e.target.closest('.calc-k') : null;
      if (!b || e.button > 0) return;
      e.preventDefault();                       // 글자 고르기·길게 누름 메뉴 없이
      key(b.getAttribute('data-k'));
    });
    pad.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || !alive()) return;
      var k = norm(e.key); if (!k) return;
      e.preventDefault();                       // Enter 가 눌려 있던 도구 단추를 누르지 않게 · '/' 빠른 찾기 막기
      if (e.repeat && k !== '⌫') return;
      if (busy()) return;
      key(k);
    }
    document.addEventListener('keydown', onKey);

    // ── 시연 보기: seq 를 한 글쇠씩(0.3 초) 눌러 보이고, 채점은 보통 길로
    function demoOn() { var b = $('btnDemo'); return !b || b.classList.contains('on'); }
    function demo() {
      if (!alive() || lock) return;
      var my = ++dTok, q = (s || done ? ['C'] : []).concat(seq), i = 0;
      (function nxt() {
        MG.later(function () {
          if (my !== dTok || !alive() || lock || !demoOn()) return;   // 시연 보기를 끄면 멈춘다
          key(q[i++]);
          if (i < q.length) nxt();
        }, i ? 300 : 150);
      })();
    }

    var inst = { st: st, id: cfg.id, seq: seq, keys: keys, pad: pad, exT: exT, out: out, alive: alive, off: off, demo: demo,
      ready: function () { return live && shown && !lock && !busy(); } };
    CUR = inst;

    // 단계가 바뀌면(엔진이 아래 띠를 비움: 다음 단계 · 이 파트 다시 · 끝) 판·글쇠 듣기를 치운다
    var mo = new MutationObserver(function () { if (!bar.isConnected) off(); });
    mo.observe(box, { childList: true });
    var ro = window.ResizeObserver ? new ResizeObserver(function () { layout(); }) : null;
    if (ro) ro.observe(stage); else window.addEventListener('resize', layout);

    draw(); layout();
    // 아래 띠 높이가 바뀌어(폰: 세 줄 보기 → 이름표 한 줄) 무대가 커졌으면 카메라를 지금 무대에 다시 맞춘다(엔진은 창 크기만 본다)
    var c = MG.camNow(), W = stage.clientWidth, H = stage.clientHeight, cn = $('sv').getAttribute('data-cam');
    if (cn && W && H && c.w && c.h && Math.abs(c.w / c.h - W / H) > .005 * W / H) MG.camSet(cn);
    void pad.offsetWidth; pad.classList.add('in'); bar.classList.add('in');
    setTimeout(function () { shown = true; }, 450);
  }

  /** 점검용: 지금 계산기의 단추 가운데(화면 좌표) · 누를 차례 · 창 글. 계산기가 없으면 null */
  MG.calcHook = function () {
    var c = CUR; if (!c || !c.alive()) return null;
    var keys = {}, pr = c.pad.getBoundingClientRect();
    Object.keys(c.keys).forEach(function (k) { var r = c.keys[k].getBoundingClientRect(); keys[k] = { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
    return { id: c.id, seq: c.seq.slice(), keys: keys, expr: c.exT.textContent, out: c.out.textContent, ready: c.ready(),
      rect: { x: Math.round(pr.left), y: Math.round(pr.top), w: Math.round(pr.width), h: Math.round(pr.height) } };
  };
  MG.calc = { step: step, room: room, roomCam: roomCam, near: near, geom: geom, evaluate: evaluate };
})(window.MG);
