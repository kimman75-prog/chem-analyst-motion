/* 파트 1 표준용액 만들기 — 메스피펫 2 mL + 필러(손 그림 pf_s·pf_e)로 1,000 ppm 원액 0.5·1.0·1.5 mL 를 100 mL 메스플라스크 3개에
 *  - 근거: 설계서 00_장면설계.md 1절(숫자) · P3(S06 공세척 · S07 가득 → 0 눈금 · S08 플라스크마다 다시 채워 0.5/1.0/1.5 · S09 남은 액은 폐액).
 *  - 그림: 유리기구·확대경은 js/chem_glass.js(MG.glass) · 손은 img/hands/pf_*.png 만(환경기능사 reagent.js 와 같은 그림·맞춤).
 *  - 엔진 규약: MG.scene({...}) 한 번 · 단계 = {id, name, cam, guide, ch[3], enter?, setup?, run} · 점검 __mg.state().
 */
(function (MG) {
  'use strict';
  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out;
  var G = MG.glass;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function mv(o, p, sec, ez) { return Promise.all(Object.keys(p).map(function (k) { return tween(o, k, p[k], sec, ez || easeIO); })); }

  // ───────────────────────────── 자리(세계 좌표 · 책상 윗면 y 820)
  var TY = 820, STK = 250, WST = 520, FX = [900, 1150, 1400], PPM = [5, 10, 15], ML = [.5, 1, 1.5], FS = 1.15;   // FS = 플라스크 배율(높이 391)
  var EMPTY = G.PIP.L, KIND = 'm2';
  var RY_UP = -20, RY_DIP = 95, RY_WIN = -40, RY_F = Math.round(TY - 170 * 2 * 1.15 + 60 - G.RIG_TIP);     // 고무구 가운데 y: 원액 비커 위 · 원액 속 · 폐액 비커 안 · 플라스크 목 안(끝이 목 안쪽 벽)
  var RY_LIFT = Math.round(TY - 170 * 2 * 1.15 - 40 - G.RIG_TIP);   // v2.2 옆으로 옮길 때 높이 — 피펫 끝이 플라스크 입구보다 40 위
  function LY(read) { return G.pipY(KIND, read); }             // 눈금 읽음 → 피펫 안 액면 y
  var STOCK = G.kmno4(1000);

  var S;
  function fresh() {
    S = {
      pick: 1, pickSel: 0,                                     // 고르기 판(1 = 보임) · 고른 뒤 나머지 흐리게
      rg: { x: STK, y: RY_UP, rot: 0, show: 0, pose: 's', ly: EMPTY, tag: '' },
      ln: { on: 0, x: 0, y: 0, at: 0, mark: 0, eye: 0, eyeOn: 0 },
      stock: 40, waste: 30, fv: [0, 0, 0], flow: 0, flowTo: [0, 0], wall: 0, calc: 0, done: 0
    };
  }
  fresh();

  // ───────────────────────────── 그림
  var rig = G.rig('stRig');
  var SVG = [
    '<g id="stBench"></g>',
    '<g id="stFlow"></g>',
    rig.svg,
    '<g id="stFront"></g>',                                    // v2.2 피펫이 목 안에 들 때 목 앞 유리를 피펫 위에 덧그림(병 안으로 들어간 것처럼)
    '<g id="stLens"></g>',
    '<g id="stCalc" opacity="0"></g>',
    '<g id="stPick"></g>'
  ].join('');

  // v2 F: 비커 가운데 높이가 자막 띠 밑으로 들어가면(세로 화면 등) 비커를 감춘다 — 눈금 숫자가 자막 밑에 비치지 않게
  function bk(svg, mid, x0, x1) { return '<g opacity="' + r2(G.aboveBand(TY - mid, 50) * G.edge(x0, x1)) + '">' + svg + '</g>'; }
  function flO(i) { return { id: 'stF' + i, x: FX[i], y: TY, s: FS, vol: 0, vlab: G.aboveBand(TY - 10) > .5, label: G.aboveBand(TY - 40) > .5 ? PPM[i] + ' ppm' : '', sub: S.fv[i] > 0 ? '원액 ' + S.fv[i].toFixed(1) + ' mL' : '' }; }
  function benchSVG() {
    var s = '<rect x="-3000" y="' + TY + '" width="8000" height="900" fill="#e3e6f6"/><path d="M-3000 ' + TY + ' H5000" stroke="#c9cdec" stroke-width="3"/>';
    s += bk(G.beaker({ x: STK, y: TY, cap: 50, vol: S.stock, ppm: 1000 }), 60, STK - 50, STK + 46) + '<g opacity="' + r2(G.aboveBand(TY + 58) * G.edge(STK - 78, STK + 78)) + '">' + G.chip(STK, TY + 40, '원액 1,000 ppm', { size: 20 }) + '</g>';   // v2 F: 자막 띠에 닿으면 라벨을 감춘다
    s += bk(G.beaker({ x: WST, y: TY, cap: 250, vol: S.waste, col: G.kmno4(120) }), 95, WST - 78, WST + 74) + '<g opacity="' + r2(G.aboveBand(TY + 58) * G.edge(WST - 78, WST + 74)) + '">' + G.chip(WST, TY + 40, '폐액', { size: 20 }) + '</g>';
    FX.forEach(function (x, i) {
      s += '<g opacity="' + r2(G.edge(x - 66, x + 66)) + '">' + G.flask(flO(i));
      if (S.fv[i] > 0) s += '<ellipse cx="' + x + '" cy="' + (TY - 7) + '" rx="' + r1(16 + 12 * S.fv[i]) + '" ry="' + r1(3 + 1.4 * S.fv[i]) + '" fill="' + STOCK.d + '" opacity=".9"/>';
      s += '</g>';
    });
    return s;
  }
  function pickSVG() {
    if (S.pick < .01) return '';
    var dim = function (k) { return S.pickSel && k !== 'm2' ? .22 : 1; };
    var s = '<g opacity="' + r2(S.pick) + '"><rect x="400" y="170" width="800" height="640" rx="30" fill="#ffffff" stroke="#c9cdec" stroke-width="2.5" filter="url(#fSh)"/>';
    s += '<text x="800" y="222" text-anchor="middle" style="font-size:26px;font-weight:800;fill:#4f57a8">원액 0.5 · 1.0 · 1.5 mL를 잴 기구</text>';
    [['v5', 560], ['m2', 800], ['cyl10', 1040]].forEach(   // v2.9 보기 차례(홀 5 · 메스 2 · 실린더 10)와 같은 차례로
    function (p) {
      s += '<g opacity="' + dim(p[0]) + '">' + G.pipette({ x: p[1], y: 250, kind: p[0] }) + '</g>';
    });
    if (S.pickSel) s += '<rect x="726" y="236" width="148" height="566" rx="22" fill="none" stroke="#2c7a5b" stroke-width="4.5"/>';
    return s + '</g>';
  }
  function lensSVG() {
    if (S.ln.on < .01) return '';
    var read = (S.rg.ly - G.PIP.G0) / (G.PIP.GL / 2), my = S.rg.y + G.JOINT + S.rg.ly;
    return '<g opacity="' + r2(S.ln.on) + '">' + G.lens({ id: 'stL', x: S.ln.x, y: S.ln.y, r: 124, mode: 'pip', kind: KIND, read: read, at: S.ln.at, mark: S.ln.mark,
      col: STOCK, eye: S.ln.eyeOn ? S.ln.eye : null, title: '눈금 확대', lx: S.rg.x, ly: my }) + '</g>';
  }
  function flowSVG() {
    if (S.flow < .01) return '';
    var t = rig.tip(S.rg), to = S.flowTo;
    var d = S.wall ? 'M' + r1(t[0]) + ' ' + r1(t[1]) + ' L' + r1(t[0]) + ' ' + r1(TY - 150) + ' Q' + r1(t[0] - 10) + ' ' + r1(TY - 60) + ' ' + r1(to[0]) + ' ' + r1(to[1])
      : 'M' + r1(t[0]) + ' ' + r1(t[1]) + ' L' + r1(to[0]) + ' ' + r1(to[1]);
    return '<path d="' + d + '" fill="none" stroke="' + STOCK.d + '" stroke-width="3" stroke-linecap="round" opacity="' + r2(S.flow * .9) + '"/>';
  }
  function calcSVG() {
    return '<rect x="-3000" y="-3000" width="8000" height="8000" fill="#f0f2fb" opacity=".93"/>' +   // v2 F: 계산 카드 뒤 장면을 가려 아래 플라스크 라벨이 자막 띠 밑에 비치지 않게
      '<rect x="470" y="230" width="660" height="330" rx="28" fill="#fff" stroke="#c9cdec" stroke-width="2.5" filter="url(#fSh)"/>' +
      '<text x="800" y="296" text-anchor="middle" style="font-size:26px;font-weight:800;fill:#4f57a8">원액 몇 mL? (묽힘 전후 용질의 양은 같다)</text>' +
      '<text x="800" y="380" text-anchor="middle" style="font-size:35px;font-weight:800;fill:#34374e">1,000 ppm × V = 15 ppm × 100 mL</text>' +
      '<text x="800" y="470" text-anchor="middle" opacity="' + r2(S.eqV || 0) + '" style="font-size:52px;font-weight:800;fill:#2c7a5b">V = 1.5 mL</text>' +
      '<text x="800" y="470" text-anchor="middle" opacity="' + r2(1 - (S.eqV || 0)) + '" style="font-size:52px;font-weight:800;fill:#c9cdec">V = ?</text>' +
      '<text x="800" y="526" text-anchor="middle" style="font-size:22px;font-weight:700;fill:#666a85">5 ppm → 0.5 mL · 10 ppm → 1.0 mL · 15 ppm → ' + (S.eqV > .5 ? '1.5 mL' : '?') + '</text>';
  }
  function render() {
    G.put($('stBench'), benchSVG());
    G.put($('stPick'), pickSVG());
    G.put($('stFlow'), flowSVG());
    G.put($('stLens'), lensSVG());
    G.put($('stCalc'), S.calc > .01 ? calcSVG() : '');
    $('stCalc').setAttribute('opacity', r2(S.calc));
    var r = S.rg; r.kind = KIND; r.col = STOCK; r.gcut = G.bandY();   // v2 F: 자막 띠 밑으로 내려간 눈금·숫자는 그리지 않음
    rig.set(r);
    var fr = '', tp = rig.tip(r);
    FX.forEach(function (x, i) { if (r.show > .01 && Math.abs(tp[0] - x) < 30 && tp[1] > G.flaskTopY({ x: x, y: TY, s: FS }) - 4) fr += '<g opacity="' + r2(G.edge(x - 66, x + 66)) + '">' + G.flaskFront(flO(i)) + '</g>'; });   // v2.9 몸통과 같이 감춘다(입구·이름표만 떠 보이지 않게)
    G.put($('stFront'), fr);
  }

  // ───────────────────────────── 동작 조각
  var A = {
    // v2.2(사용자 「병 위에서 넣어야 · 옆에서 이동시키면 병 목을 통과」) — 옆으로 옮길 때 끝이 낮으면(입구보다 아래)
    //   ① 곧게 들어 올려 끝을 입구 위로 → ② 그 높이로 옆 이동 → ③ 곧게 내려 넣는다. 세로로만 움직이면 그대로
    to: function (x, y, sec) {
      sec = sec || 1;
      var r = S.rg, low = function (yy) { return yy > RY_LIFT + 1; };
      if (Math.abs(x - r.x) < 2 || (!low(r.y) && !low(y))) return mv(r, { x: x, y: y }, sec);
      var p = low(r.y) ? mv(r, { y: RY_LIFT }, sec * .3) : Promise.resolve();
      return p.then(function () { return mv(r, { x: x, y: low(y) ? RY_LIFT : y }, sec * .52); })
        .then(function () { return low(y) ? mv(r, { y: y }, sec * .45) : null; });
    },
    suck: function (ly, sec) { S.rg.pose = 's'; S.rg.tag = 'S'; return tween(S.rg, 'ly', ly, sec || 2, easeOut).then(function () { S.rg.tag = ''; }); },
    give: function (ly, sec, to, wall) {
      S.rg.pose = 'e'; S.rg.tag = 'E'; S.flowTo = to; S.wall = wall ? 1 : 0;
      tween(S, 'flow', 1, .25);
      return tween(S.rg, 'ly', ly, sec || 2, easeIO).then(function () { S.rg.tag = ''; return tween(S, 'flow', 0, .25); }).then(function () { S.rg.pose = 's'; });
    },
    lensOn: function (x, y, at, mark, eye) { S.ln.x = x; S.ln.y = y; S.ln.at = at; S.ln.mark = mark; S.ln.eye = eye == null ? 0 : eye; S.ln.eyeOn = eye == null ? 0 : 1; return tween(S.ln, 'on', 1, .45); },
    lensOff: function () { return tween(S.ln, 'on', 0, .35); },
    refill: function (q) {   // q = 빠르기(이미 본 동작을 되풀이할 때 .6)
      q = q || 1;   // 원액 비커로 가서 0 위까지 빨고 → 0 에 맞춘 뒤 들어 올림
      return A.to(STK, RY_UP, .9 * q).then(function () { return A.to(STK, RY_DIP, .5 * q); })
        .then(function () { S.stock -= .6; return A.suck(LY(-.1), q); })
        .then(function () { return A.to(STK, RY_UP, .4 * q); })
        .then(function () { return A.give(LY(0), .7 * q, [STK, TY - 70], 0); });
    },
    toFlask: function (i, q) { return A.to(FX[i] - 8, RY_F, 1.4 * (q || 1)); },   // v2.2 입구 위로 들어 옮긴 뒤 곧게 내려 목 안으로
    deliver: function (i, ml, q) {   // 플라스크 i 에 ml 만큼(0 → ml 눈금) — 확대경으로 눈금을 보며
      var lx = FX[i] + 190, ly = RY_F + G.JOINT + LY(ml);
      q = q || 1;
      say('E를 눌러 천천히 내려요.\n밑면이 ' + ml.toFixed(1) + ' 눈금에 닿으면 멈춰요.', 'ok');
      return camTo('z' + i, q).then(function () { return A.lensOn(lx, ly, ml, ml, 0); })
        .then(function () { return A.give(LY(ml), (1.2 + ml) * q, [FX[i] - 30, TY - 10], 1); })
        .then(function () { S.fv[i] = ml; say('메니스커스 밑면이 ' + ml.toFixed(1) + ' 눈금에 닿았어요.\n원액 ' + ml.toFixed(1) + ' mL가 들어갔어요.', 'ok'); return wait(q < 1 ? 750 : 1500); })
        .then(function () { return A.lensOff(); });
    }
  };

  // 단계 시작 상태(?step= 로 바로 들어갈 때)
  function held(ly, x, y) { S.pick = 0; S.pickSel = 1; S.rg.show = 1; S.rg.ly = ly; S.rg.x = x == null ? STK : x; S.rg.y = y == null ? RY_UP : y; }
  var BAD_PAR = '눈이 액면과 수평이 아니면\n시차 때문에 눈금이 틀리게 읽혀요.';

  // ───────────────────────────── 단계(정답 자리 2 1 3 1 2 3 1 3 2 — 같은 자리가 이어지지 않게)
  var STEPS = [
    {
      id: 'pick', name: '피펫 고르기', cam: 'pick',
      guide: '원액 0.5·1.0·1.5 mL를 정확히 옮겨요.\n어느 기구로 잴까요?',
      ch: [
        { t: '홀피펫 5 mL', bad: '홀피펫은 표선이 하나라 5 mL만 재요.\n0.5·1.0·1.5 mL는 눈금이 있는 메스피펫으로.' },
        { t: '메스피펫 2 mL', ok: true },
        { t: '메스실린더 10 mL', bad: '메스실린더는 눈금이 굵어\n0.5 mL를 정확히 잴 수 없어요.' }
      ],
      run: function () {
        S.pickSel = 1;
        say('0.5·1.0·1.5 mL를 눈금으로 잴 수 있는\n메스피펫 2 mL예요. 필러를 끼워 쥐어요.', 'ok');
        return wait(1600).then(function () { tween(S, 'pick', 0, .5); S.rg.show = 0; camTo('hand', 1); return tween(S.rg, 'show', 1, .8); });
      }
    },
    {
      id: 'air', name: 'A 공기 빼기', cam: 'hand', setup: function () { held(EMPTY); },
      guide: '메스피펫에 필러를 끼웠어요.\n빨아올리기 전에 먼저 할 일은?',
      ch: [
        { t: 'A 누르며 고무구 짜서 공기 빼기', ok: true },
        { t: 'S부터 눌러 빨아올리기', bad: '고무구에 공기가 차 있어 빨리지 않아요.\nA로 먼저 공기를 빼요.' },
        { t: 'E를 눌러 두기', bad: 'E는 액을 내보낼 때 눌러요.\n지금은 피펫이 비어 있어요.' }
      ],
      run: function () {
        S.rg.tag = 'A';
        say('A를 누른 채 고무구를 꾹 짜요.\n고무구가 납작해지면 손을 떼요.', 'ok');
        return wait(2200).then(function () { S.rg.tag = ''; return wait(300); });
      }
    },
    {
      id: 'rinse', name: '공세척', cam: 'dip', setup: function () { held(EMPTY); },
      guide: '피펫 안은 정제수로 씻어 젖어 있어요.\n원액을 재기 전에?',
      ch: [
        { t: '그대로 바로 원액 재기', bad: '안에 남은 물이 원액을 묽게 해요.\n쓸 용액으로 먼저 헹궈요(공세척).' },
        { t: '털어서 말린 뒤 재기', bad: '털어도 물방울이 남아요.\n쓸 원액으로 2~3번 헹궈요(공세척).' },
        { t: '원액을 조금 빨아 돌려 적시고 버리기', ok: true }
      ],
      run: function () {
        say('원액을 조금만 빨아올려요.', 'ok');
        return A.to(STK, RY_DIP, .55)
          .then(function () { S.stock -= .5; return A.suck(LY(1.6), .75); })
          .then(function () { return A.to(STK, RY_UP, .4); })
          .then(function () { say('피펫을 눕혀 돌리며\n안쪽 벽을 원액으로 적셔요.', 'ok'); camTo('tilt', .8); return tween(S.rg, 'rot', -62, .85); })
          .then(function () { return tween(S.rg, 'ly', LY(.6), .5); })
          .then(function () { return tween(S.rg, 'rot', -50, .35); })
          .then(function () { return tween(S.rg, 'rot', -66, .35); })
          .then(function () { return mv(S.rg, { rot: 0, ly: LY(1.6) }, .65); })
          .then(function () { camTo('dip', .7); return A.to(WST, RY_WIN, .85); })
          .then(function () { S.waste += .5; say('헹군 액은 폐액 비커에 버려요.\n이것을 2~3번 되풀이해요(공세척).', 'ok'); return A.give(EMPTY, .8, [WST, TY - 30], 0); })
          .then(function () { return A.to(STK, RY_UP, .7); });
      }
    },
    {
      id: 'suck', name: 'S 빨아올리기', cam: 'dip', setup: function () { held(EMPTY); },
      guide: '공세척을 마쳤어요.\nS로 어디까지 빨아올릴까요?',
      ch: [
        { t: '0 눈금보다 조금 위까지', ok: true },
        { t: '필요한 0.5 mL만큼만', bad: '모자라게 빨면 0에 맞출 수 없어요.\n0 위까지 채운 뒤 내보내며 재요.' },
        { t: '필러 안까지 가득', bad: '원액이 필러로 들어가면\n필러가 상하고 원액이 오염돼요.' }
      ],
      run: function () {
        say('끝을 원액 속에 담가요.', 'ok');
        return A.to(STK, RY_DIP, .7)
          .then(function () { S.stock -= .6; say('끝을 원액에 담근 채 S를 눌러요.\n0 눈금을 조금 넘으면 손을 떼요.', 'ok'); return A.suck(LY(-.1), 2.4); })
          .then(function () { return A.to(STK, RY_UP, .6); });
      }
    },
    {
      id: 'zero', name: '0 눈금 맞추기', cam: 'zero', setup: function () { held(LY(-.1)); },
      enter: function () { return A.lensOn(STK + 205, RY_UP + G.JOINT + LY(0), 0, 0, -1); },
      guide: '0 눈금보다 조금 위까지 올라왔어요.\n0에 맞출 때 눈은 어디에 둘까요?',
      ch: [
        { t: '위에서 내려다보며', guard: function () { tween(S.ln, 'eye', -1, .4); return { bad: BAD_PAR }; } },
        { t: '메니스커스 밑면과 눈높이를 수평으로', ok: true },
        { t: '아래에서 올려다보며', guard: function () { tween(S.ln, 'eye', 1, .4); return { bad: BAD_PAR }; } }
      ],
      run: function () {
        return tween(S.ln, 'eye', 0, .5)
          .then(function () { say('눈을 액면 높이에 맞췄어요.\nE를 살짝살짝 눌러 한 방울씩 내려요.', 'ok'); return A.give(LY(0), 2.2, [STK, TY - 70], 0); })
          .then(function () { say('메니스커스 밑면이 0 눈금에 닿았어요.', 'ok'); return wait(1500); })
          .then(function () { return A.lensOff(); });
      }
    },
    {
      id: 'f5', name: '5 ppm — 0.5 mL', cam: 'f0', setup: function () { held(LY(0)); },
      enter: function () { return A.toFlask(0); },
      guide: '5 ppm 플라스크 입구에 왔어요.\n원액 0.5 mL는 어떻게 넣을까요?',
      ch: [
        { t: 'E를 끝까지 눌러 다 내보내기', bad: '끝까지 다 내보내면 0.5 mL보다 훨씬 많이 들어가요.\n0.5 눈금에서 멈춰요.' },
        { t: '끝을 공중에 두고 0.5 눈금까지', bad: '공중에서 떨어뜨리면 튀거나\n끝에 방울이 남아요. 끝을 목 벽에 대요.' },
        { t: '끝을 목 안쪽 벽에 대고 E로 0.5 눈금까지', ok: true }
      ],
      run: function () { return A.deliver(0, .5); }
    },
    {
      id: 'f10', name: '10 ppm — 1.0 mL', cam: 'f1', setup: function () { held(LY(.5), FX[0] - 8, RY_F); S.fv[0] = .5; },
      guide: '5 ppm에 0.5 mL를 넣었어요.\n10 ppm 플라스크에는 어떻게?',
      ch: [
        { t: '다시 0까지 채운 뒤 1.0 눈금까지', ok: true },
        { t: '남은 1.5 mL를 모두 넣기', bad: '1.5 mL가 들어가면 15 ppm이 돼요.\n10 ppm은 1.0 mL예요.' },
        { t: '눈대중으로 반쯤 넣기', bad: '눈대중은 안 돼요.\n눈금으로 1.0 mL를 정확히 재요.' }
      ],
      run: function () {
        say('플라스크마다 0에서 다시 시작해요.\n원액으로 0까지 채워요.', 'ok');
        return camTo('refill', .45).then(function () { return A.refill(.32); })
          .then(function () { camTo('f1', .45); return A.toFlask(1, .4); })
          .then(function () { return A.deliver(1, 1, .38); });
      }
    },
    MG.calc.step({   // v3.2 사용자 「계산할 때 계산기도 넣어서 직접 계산하게 해」 — 보기 셋 대신 화면 계산기(js/calc.js)로 V 를 직접 구한다
      id: 'f15', name: '15 ppm — 몇 mL?', cam: 'calc', setup: function () { held(LY(1), FX[1] - 8, RY_F); S.fv[0] = .5; S.fv[1] = 1; },
      enter: function () { S.eqV = 0; return tween(S, 'calc', 1, .5); },
      guide: '15 ppm 100 mL에 원액이 몇 mL 필요할까요?\n계산기로 직접 계산해요.',
      task: '1,000 × V = 15 × 100 → V = ?',
      want: 1.5,
      seq: ['1', '5', '×', '1', '0', '0', '÷', '1', '0', '0', '0', '='],
      wrong: [
        { test: function (r) { return MG.calc.near(r, 15); }, msg: '15 mL면 150 ppm이 돼요.\n1,000 × V = 15 × 100 → V = 15 × 100 ÷ 1,000.' },
        { test: function (r) { return [1500, 15000, 150000, 1500000].some(function (v) { return MG.calc.near(r, v); }); }, msg: '곱하기만 했어요 — 1,000으로 나눠요.\nV = 15 × 100 ÷ 1,000.' },
        { test: function (r) { return MG.calc.near(r, .15) || MG.calc.near(r, .015); }, msg: '자릿수가 달라요 — 0의 개수와 순서를 확인해요.\nV = 15 × 100 ÷ 1,000.' }
      ],
      miss: '1,000 × V = 15 × 100 →\nV = 15 × 100 ÷ 1,000 을 눌러 봐요.',
      ok: '맞아요. 15 × 100 ÷ 1,000 = 1.5\n원액 1.5 mL가 필요해요.',
      run: function () {
        say('1,000 ppm × V = 15 ppm × 100 mL\nV = 1.5 mL예요.', 'ok');
        return tween(S, 'eqV', 1, .4).then(function () { return wait(400); }).then(function () { tween(S, 'calc', 0, .3); say('다시 0까지 채우고\n15 ppm 플라스크로 가요.', 'ok'); return camTo('refill', .4); })
          .then(function () { return A.refill(.3); })
          .then(function () { camTo('f2', .45); return A.toFlask(2, .38); })
          .then(function () { return A.deliver(2, 1.5, .34); });
      }
    }),
    {
      id: 'left', name: '남은 원액', cam: 'waste', setup: function () { held(LY(1.5), FX[2] - 8, RY_F); S.fv = [.5, 1, 1.5]; },
      enter: function () { return A.to(WST, RY_WIN, 1); },   // 폐액 비커 안으로
      guide: '피펫에 원액이 0.5 mL 남았어요.\n남은 원액은 어떻게 할까요?',
      ch: [
        { t: '원액 비커에 도로 넣기', bad: '쓴 피펫의 액을 되돌리면\n원액이 오염돼요.' },
        { t: '폐액 비커에 E로 다 내보내기', ok: true },
        { t: '피펫에 넣은 채 세워 두기', bad: '필러 안으로 흘러 들어가거나\n떨어져 책상을 더럽혀요.' }
      ],
      run: function () {
        S.waste += .5;
        return A.give(EMPTY, 1.2, [WST, TY - 30], 0)
          .then(function () { say('쓴 용액은 원액에 다시 넣지 않아요.\n폐액 비커에 버려요.', 'ok'); return wait(1500); })
          .then(function () { return tween(S.rg, 'show', 0, .6); });
      }
    }
  ];

  function mount() { $('app').classList.add('sc-std'); }

  var CAMS = {
    wide: [40, -150, 1560, 840],
    pick: [390, 160, 1210, 820],
    stock: [20, -150, 780, 840],
    refill: [40, 190, 660, 860],                            // v2.9 되풀이 채우기 — 눈금 숫자가 읽히게 가까이
    hand: [-90, -150, 520, 300],                             // 손·필러(A·S·E) 크게
    dip: [0, 300, 640, 860],                               // 눈금 + 원액 비커
    zero: [60, 30, 640, 470],
    tilt: [130, -150, 930, 390],   // v2.5 공세척에서 피펫을 눕혀 돌리는 동안 — 피펫이 화면 위로 나가 보이지 않았다
    waste: [WST - 270, 280, WST + 270, 860],
    get calc() { return MG.calc.room([440, 170, 1160, 620]); },   // v3.2 f15 계산 카드 — 오른쪽 계산기 판이 덮지 않는 자리에(js/calc.js)
    clear: [620, 130, 1620, 840]
  };
  // 세로 화면(390×844 · 820×1180)용 상자 — 주인공(손·피펫·확대경·플라스크)을 좁게 잡아 무대 폭을 채운다. 없는 이름은 가로 상자 그대로
  var PORT = {
    stock: [90, 330, 600, 860],
    refill: [90, 330, 600, 860],
    hand: [30, -130, 490, 250],
    dip: [130, 360, 630, 860],
    zero: [60, 30, 640, 500],
    waste: [WST - 170, 380, WST + 170, 860],
    get calc() { return MG.calc.room([450, 200, 1150, 590]); }      // v3.2 계산기 판이 아래 절반 — 카드는 위 절반에
  };
  FX.forEach(function (x, i) {
    CAMS['f' + i] = [x - 230, 290, x + 230, 850];       // 플라스크 전체 + 피펫 아랫부분(손은 위로 벗어남)
    CAMS['z' + i] = [x - 190, -40, x + 360, 540];        // 눈금 확대경 + 피펫 끝(목 안)
    PORT['f' + i] = [x - 120, 300, x + 120, 845];
    PORT['z' + i] = [x - 60, 0, x + 330, 510];
  });

  PORT.f1 = PORT.f2 = [FX[0] - 110, 300, FX[2] + 110, 845];   // v2.6 둘째·셋째는 세 플라스크를 다 보인다(양옆이 잘리지 않게)

  MG.scene({
    id: 'standards',
    part: 1,
    docTitle: '표준용액 만들기 모션그래픽',
    brand: '흡광광도법 · ① 표준용액',
    label: '표준용액 만들기 장면',
    defs: '',
    svg: SVG,
    cams: G.cams(CAMS, PORT),
    home: 'wide',
    title: { x: 80, y: 20, h: '1 표준용액 만들기', sub: '1,000 ppm 원액 0.5 · 1.0 · 1.5 mL → 100 mL 메스플라스크', end: { x: 640, y: 215 } },
    done: {
      label: '표준용액 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 원액 0.5 · 1.0 · 1.5 mL → 5 · 10 · 15 ppm'; },
      say: function (miss) { return miss ? '잘했어요. 틀린 동작은\n다시 하며 익혀 봐요.' : '한 번도 틀리지 않았어요.\n다음은 정제수로 표선 맞추기예요.'; }
    },
    next: { k: '2', t: '표선 맞추기 · 다음 파트', scene: 'makeup' },
    steps: STEPS,
    fresh: function () { fresh(); },
    mount: mount,
    render: render,
    outro: function () { return camTo('clear', 1.6); },
    inspect: function () {
      return { ly: r1(S.rg.ly), read: r2((S.rg.ly - G.PIP.G0) / 150), rx: r1(S.rg.x), ry: r1(S.rg.y), show: r2(S.rg.show), fv: S.fv.slice(), lens: r2(S.ln.on),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
