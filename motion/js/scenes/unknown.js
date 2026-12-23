/* 파트 7 희석 — 미지 원액(흡광도 1.050, 범위 밖)을 10배 희석: 메스피펫 10 mL 로 미지 원액 10 mL(0 → 10 mL 눈금) → 100 mL 메스플라스크 → 표선 → 섞기
 *  - v2 F: 사용자 기구 목록(메스피펫 1·2·10 mL · 홀피펫 1·2·5 mL — 10 mL 홀피펫 없음)에 맞춰 홀피펫 10 mL → 메스피펫 10 mL. 책 Win-Q 663~668쪽(10배 = 10 mL + 물 → 100 mL).
 *  - 근거: 설계서 00_장면설계.md 1절(1.050 → 10배 → 0.105 · 5배면 20 mL) · P10(S33 배수 고르기: 5배 = 안내(실수 아님) · S34 공세척 → 가득 → 10 mL → 표선·섞기).
 *  - 그림: js/chem_glass.js(MG.glass) · 손은 img/hands/pf_*.png 만.
 */
(function (MG) {
  'use strict';
  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out;
  var G = MG.glass;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function mv(o, p, sec, ez) { return Promise.all(Object.keys(p).map(function (k) { return tween(o, k, p[k], sec, ez || easeIO); })); }

  var TY = 820, STK = 250, WST = 520, FX = 920, KIND = 'm10';
  var EMPTY = G.PIP.L, ZERO = G.pipY(KIND, 0), TEN = G.pipY(KIND, 10);   // 메스피펫 0 눈금 · 10 mL 눈금(피펫 좌표 y)
  var FS = 1.15, RY_UP = -20, RY_DIP = 95, RY_WIN = -40, RY_F = Math.round(TY - 170 * 2 * FS + 60 - G.RIG_TIP);
  var RY_LIFT = Math.round(TY - 170 * 2 * FS - 40 - G.RIG_TIP);   // v2.2 옆으로 옮길 때 높이 — 피펫 끝이 입구보다 40 위
  var UNK = G.kmno4(70), FO = { x: FX, y: TY, s: FS }, MOUTH = G.flaskTopY(FO), FMARK = G.flaskMarkY(FO);
  var WS = .8, WROT = -28;
  var BEAK = G.volOfH(74);   // v2.4 비커로 붓는 끝(병목 바로 아래)

  var S;
  function fresh() {
    S = {
      pan: 1, fac: 0, pick: 0, pickSel: 0,
      rg: { x: STK, y: RY_UP, rot: 0, show: 0, pose: 's', ly: EMPTY, tag: '' },
      ln: { on: 0, eye: 0, x: 0, y: 0, at: 0, mark: 0 }, stock: 40, waste: 30, flow: 0, flowTo: [0, 0], wall: 0,
      fv: 0, strat: 1, stop: 0, lift: 60, ang: 0, ring: 0, fln: 0,
      wb: { x: 1500, y: TY, rot: 0, show: 0, sq: 0 }, stream: 0, dp: -1,
      bk: { sx: 1400, sy: 300, k: 0, show: 0, vol: 300, on: 0 }, pour: 0, nk: 0   // v2.4 붓는 비커 · 병목에 묻은 미지 원액
    };
  }
  fresh();

  var rig = G.rig('ukRig');
  var SVG = '<g id="ukBench"></g><g id="ukFl"></g><g id="ukFlow"></g>' + rig.svg + '<g id="ukFront"></g><g id="ukBk"></g><g id="ukWb"></g><g id="ukLens"></g><g id="ukPan"></g><g id="ukPick"></g>';

  function wtip(wb) { var a = wb.rot * Math.PI / 180, lx = G.WTIP[0] * WS, ly = G.WTIP[1] * WS; return [wb.x + Math.cos(a) * lx - Math.sin(a) * ly, wb.y + Math.sin(a) * lx + Math.cos(a) * ly]; }
  function wbAt() { var t = wtip({ x: 0, y: 0, rot: WROT }); return { x: FX + 4 - t[0], y: MOUTH - 24 - t[1] }; }

  function panelSVG() {
    if (S.pan < .01) return '';
    var s = '<g opacity="' + r2(S.pan) + '"><rect x="380" y="150" width="840" height="' + r1(470 + 170 * S.fac) + '" rx="30" fill="#fff" stroke="#c9cdec" stroke-width="2.5" filter="url(#fSh)"/>';
    s += '<text x="800" y="206" text-anchor="middle" style="font-size:26px;font-weight:800;fill:#4f57a8">미지 원액(희석 전) 흡광도</text>';
    s += '<rect x="610" y="236" width="380" height="120" rx="18" fill="#2f4a3a"/><text x="800" y="320" text-anchor="middle" style="font-size:72px;font-weight:800;fill:#9ff0b8;font-variant-numeric:tabular-nums">1.050</text>';
    // 흡광도 축 0 ~ 0.30 (표준 범위 0.075 ~ 0.225)
    var X0 = 460, X1 = 1140, ax = function (v) { return X0 + (X1 - X0) * v / .3; }, Y = 520;
    s += '<rect x="' + ax(.075) + '" y="' + (Y - 34) + '" width="' + (ax(.225) - ax(.075)) + '" height="68" rx="10" fill="#dff3e8"/>';
    s += '<text x="' + ax(.15) + '" y="' + (Y - 46) + '" text-anchor="middle" style="font-size:20px;font-weight:800;fill:#2c7a5b">표준 범위 0.075 ~ 0.225</text>';
    s += '<path d="M' + X0 + ' ' + Y + ' H' + (X1 + 20) + '" stroke="#34374e" stroke-width="3"/>';
    [0, .075, .15, .225, .3].forEach(function (v) { s += '<path d="M' + ax(v) + ' ' + (Y - 10) + ' V' + (Y + 10) + '" stroke="#34374e" stroke-width="2.5"/><text x="' + ax(v) + '" y="' + (Y + 40) + '" text-anchor="middle" style="font-size:19px;font-weight:700;fill:#34374e">' + v.toFixed(3) + '</text>'; });
    s += '<path d="M' + (X1 + 26) + ' ' + Y + ' l-14 -9 v18 Z" fill="#34374e"/>';
    s += '<g><path d="M1040 410 L1150 410" stroke="#c0505a" stroke-width="4"/><path d="M1162 410 l-16 -10 v20 Z" fill="#c0505a"/><text x="1030" y="418" text-anchor="end" style="font-size:22px;font-weight:800;fill:#c0505a">1.050 → 범위 밖(오른쪽 훨씬 너머)</text></g>';
    if (S.fac > .01) {
      [[.21, '5배 0.210'], [.105, '10배 0.105'], [.0525, '20배 0.053']].forEach(function (m, i) {
        var x = ax(m[0]), ok = i === 1;
        s += '<g opacity="' + r2(S.fac) + '"><circle cx="' + x + '" cy="' + Y + '" r="' + (ok ? 13 : 9) + '" fill="' + (ok ? '#2c7a5b' : '#c9cdec') + '" stroke="#fff" stroke-width="3"/>' +
          '<text x="' + x + '" y="' + (Y + (i === 1 ? 104 : 80)) + '" text-anchor="middle" style="font-size:' + (ok ? 24 : 19) + 'px;font-weight:800;fill:' + (ok ? '#2c7a5b' : '#666a85') + '">' + m[1] + '</text></g>';
      });
      s += '<text x="800" y="740" text-anchor="middle" opacity="' + r2(S.fac) + '" style="font-size:24px;font-weight:800;fill:#34374e">미지 원액 10 mL + 정제수 → 100 mL (10배)</text>';
    }
    return s + '</g>';
  }
  function pickSVG() {
    if (S.pick < .01) return '';
    var s = '<g opacity="' + r2(S.pick) + '"><rect x="400" y="170" width="800" height="640" rx="30" fill="#fff" stroke="#c9cdec" stroke-width="2.5" filter="url(#fSh)"/>';
    s += '<text x="800" y="222" text-anchor="middle" style="font-size:26px;font-weight:800;fill:#4f57a8">미지 원액 10 mL를 옮길 기구</text>';
    [['m2', 560], ['cyl10', 800], ['m10', 1040]].forEach(function (p) { s += '<g opacity="' + (S.pickSel && p[0] !== 'm10' ? .22 : 1) + '">' + G.pipette({ x: p[1], y: 250, kind: p[0] }) + '</g>'; });
    if (S.pickSel) s += '<rect x="966" y="236" width="148" height="566" rx="22" fill="none" stroke="#2c7a5b" stroke-width="4.5"/>';
    return s + '</g>';
  }
  // v2 F: 비커 가운데 높이가 자막 띠 밑으로 들어가면(세로 화면 등) 비커를 감춘다 — 눈금 숫자가 자막 밑에 비치지 않게
  function bk(svg, mid, x0, x1) { return '<g opacity="' + r2(G.aboveBand(TY - mid, 50) * G.edge(x0, x1)) + '">' + svg + '</g>'; }
  function render() {
    G.put($('ukBench'), '<rect x="-3000" y="' + TY + '" width="8000" height="900" fill="#e3e6f6"/><path d="M-3000 ' + TY + ' H5000" stroke="#c9cdec" stroke-width="3"/>' +
      bk(G.beaker({ x: STK, y: TY, cap: 50, vol: S.stock, col: UNK }), 60, STK - 50, STK + 46) + '<g opacity="' + r2(G.aboveBand(TY + 58) * G.edge(STK - 56, STK + 56)) + '">' + G.chip(STK, TY + 40, '미지 원액', { size: 20 }) + '</g>' +   // v2 F: 자막 띠에 닿으면 라벨을 감춘다
      bk(G.beaker({ x: WST, y: TY, cap: 250, vol: S.waste, col: G.kmno4(40) }), 95, WST - 78, WST + 74) + '<g opacity="' + r2(G.aboveBand(TY + 58) * G.edge(WST - 78, WST + 74)) + '">' + G.chip(WST, TY + 40, '폐액', { size: 20 }) + '</g>');
    var ppm = S.fv > .2 ? Math.min(70, 70 * 10 / S.fv) : 70;
    var fl = G.flask({ id: 'ukF', x: 0, y: 0, s: FS, vol: S.fv, ppm: ppm, strat: S.fv > 12 ? S.strat : 0, label: G.aboveBand(TY - 40) > .5 ? '미지' : '', sub: '10배 희석', vlab: G.aboveBand(TY - 10) > .5, stopper: S.stop, lift: S.lift, ring: S.ring, tilt: S.ang, press: S.press || 0 });
    G.put($('ukFl'), '<g transform="translate(' + FX + ' ' + r1(TY - 110 * (1 - Math.cos(S.ang * Math.PI / 180)) / 2) + ')' + (S.ang ? ' rotate(' + r1(S.ang) + ' 0 -195)' : '') + '">' + fl + '</g>' + (S.ang ? '' : G.neckDrops(FO, S.nk, UNK)));
    var f = '';
    if (S.flow > .01) {
      var t = rig.tip(S.rg), to = S.flowTo;
      f += '<path d="' + (S.wall ? 'M' + r1(t[0]) + ' ' + r1(t[1]) + ' L' + r1(t[0]) + ' ' + (TY - 150) + ' Q' + r1(t[0] - 10) + ' ' + (TY - 60) + ' ' + to[0] + ' ' + to[1] : 'M' + r1(t[0]) + ' ' + r1(t[1]) + ' L' + to[0] + ' ' + to[1]) + '" fill="none" stroke="' + UNK.d + '" stroke-width="4" stroke-linecap="round" opacity="' + r2(S.flow * .9) + '"/>';
    }
    if (S.bk.on) S.bk.vol = 300 - (S.fv - 10);
    if (S.pour > .01) {   // v2.4 비커에서 붓는 물
      f += '<path d="M' + r1(S.bk.sx) + ' ' + r1(S.bk.sy) + ' Q' + (FX - 3) + ' ' + r1(S.bk.sy + 6) + ' ' + (FX - 3) + ' ' + r1(MOUTH + 30) + ' L' + (FX - 3) + ' ' + r1(G.flaskLevelY({ x: FX, y: TY, s: FS, vol: S.fv })) + '" fill="none" stroke="#8cc6ea" stroke-width="' + r1(10 * S.pour) + '" stroke-linecap="round" opacity=".9"/>';
    }
    if (S.stream > .01 || S.dp >= 0) {
      var w = wtip(S.wb), lv = G.flaskLevelY({ x: FX, y: TY, s: FS, vol: S.fv });
      if (S.stream > .01) f += '<path d="M' + r1(w[0]) + ' ' + r1(w[1]) + ' Q' + r1(w[0] - 4) + ' ' + r1(w[1] + 30) + ' ' + (FX - 10) + ' ' + r1(MOUTH + 34) + ' L' + (FX - 10) + ' ' + r1(lv) + '" fill="none" stroke="#8cc6ea" stroke-width="' + r1(6 * S.stream) + '" stroke-linecap="round"/>';
      if (S.dp >= 0) { var dy = w[1] + 8 + (lv - w[1] - 8) * S.dp; f += '<path d="M' + r1(w[0]) + ' ' + r1(dy - 12) + ' Q' + r1(w[0] + 6) + ' ' + r1(dy) + ' ' + r1(w[0]) + ' ' + r1(dy + 5) + ' Q' + r1(w[0] - 6) + ' ' + r1(dy) + ' ' + r1(w[0]) + ' ' + r1(dy - 12) + 'Z" fill="#8cc6ea" stroke="#5c9fcf" stroke-width="1.5"/>'; }
    }
    if (S.pour > .01 || S.stream > .01 || S.dp >= 0) f += G.flaskFront(frontO());   // v2.3 물도 입구 구멍 안으로 들어가 보이게
    G.put($('ukFlow'), f);
    G.put($('ukBk'), S.bk.show > .01 ? '<g opacity="' + r2(S.bk.show) + '">' + G.pourBeaker({ sx: S.bk.sx, sy: S.bk.sy, k: S.bk.k, vol: S.bk.vol }) + '</g>' : '');
    G.put($('ukWb'), S.wb.show > .01 ? '<g opacity="' + r2(S.wb.show) + '">' + G.wash({ x: S.wb.x, y: S.wb.y, s: WS, rot: S.wb.rot, sq: S.wb.sq }) + '</g>' : '');
    var L = '';
    if (S.ln.on > .01) L = '<g opacity="' + r2(S.ln.on) + '">' + G.lens({ id: 'ukL', x: S.ln.x, y: S.ln.y, r: 124, mode: 'pip', kind: KIND, read: (S.rg.ly - G.PIP.G0) / (G.PIP.GL / 10), at: S.ln.at, mark: S.ln.mark, col: UNK, eye: S.ln.eye, title: '눈금 확대', lx: S.rg.x, ly: S.rg.y + G.JOINT + S.rg.ly }) + '</g>';
    else if (S.fln > .01) { var vb = $('sv').viewBox.baseVal, lx = FX - 232, ly = FMARK;   // v2.9 세로 화면에서 확대경이 왼쪽 가장자리에 잘렸다 → 화면 안으로(모자라면 위로)
      if (vb && vb.width && lx - 124 < vb.x + 6) { lx = Math.min(FX - 150, vb.x + 130); if (lx - 124 < vb.x + 6) { lx = vb.x + 130; ly = FMARK - 170; } }
      L = '<g opacity="' + r2(S.fln) + '">' + G.lens({ id: 'ukL2', x: lx, y: ly, r: 118, mode: 'flask', dmm: G.hOfVol(S.fv) - 140, col: G.kmno4(7), eye: 0, title: '표선 확대', lx: FX, ly: FMARK }) + '</g>'; }
    G.put($('ukLens'), L);
    G.put($('ukPan'), panelSVG());
    G.put($('ukPick'), pickSVG());
    var r = S.rg; r.kind = KIND; r.col = UNK; r.gcut = G.bandY(); rig.set(r);   // v2 F: 자막 띠 밑으로 내려간 눈금·숫자는 그리지 않음
    var tp = rig.tip(r);   // v2.2 피펫 끝이 목 안이면 목 앞 유리를 피펫 위에 덧그림
    G.put($('ukFront'), r.show > .01 && !S.ang && S.stop < .01 && Math.abs(tp[0] - FX) < 30 && tp[1] > MOUTH - 4 ? G.flaskFront(frontO()) : '');
  }

  function frontO() { return { x: FX, y: TY, s: FS, label: G.aboveBand(TY - 40) > .5 ? '미지' : '', sub: '10배 희석', vlab: G.aboveBand(TY - 10) > .5 }; }   // v2.3 앞 유리 + 이름표
  var A = {
    // v2.2(사용자 「병 위에서 넣어야 · 옆에서 이동시키면 병 목을 통과」) — 옆으로 옮길 때 끝이 낮으면 곧게 들어 → 입구 위 높이로 옆 이동 → 곧게 내림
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
      S.rg.pose = 'e'; S.rg.tag = 'E'; S.flowTo = to; S.wall = wall ? 1 : 0; tween(S, 'flow', 1, .25);
      return tween(S.rg, 'ly', ly, sec || 2, easeIO).then(function () { S.rg.tag = ''; return tween(S, 'flow', 0, .25); }).then(function () { S.rg.pose = 's'; });
    },
    drip: function (n, to) {
      var p = Promise.resolve(), v0 = S.fv;
      for (var k = 1; k <= n; k++) (function (k) {
        p = p.then(function () { S.wb.sq = .35; S.dp = 0; return tween(S, 'dp', 1, .42); }).then(function () { S.dp = -1; S.wb.sq = 0; S.fv = v0 + (to - v0) * k / n; return wait(240); });
      })(k);
      return p;
    },
    lensOn: function (x, y, at, eye) { S.ln.x = x; S.ln.y = y; S.ln.at = at; S.ln.mark = at; S.ln.eye = eye || 0; return tween(S.ln, 'on', 1, .45); },
    invert: function () { return tween(S, 'ang', 180, .75).then(function () { return wait(150); }).then(function () { return tween(S, 'ang', 0, .75); }); }
  };
  function held(ly, x, y) { S.pan = 0; S.pick = 0; S.pickSel = 1; S.rg.show = 1; S.rg.ly = ly; S.rg.x = x == null ? STK : x; S.rg.y = y == null ? RY_UP : y; }

  // ───────────────────────────── 단계(정답 자리 2 3 1 3 2 1 2 3)
  var STEPS = [
    {
      id: 'factor', name: '희석 배수', cam: 'panel',
      guide: '미지 원액 1.050 — 표준 범위 밖이에요.\n몇 배로 희석할까요?',
      ch: [
        { t: '5배 (20 mL → 100 mL)', guard: function () { tween(S, 'fac', 1, .4); return { info: '5배면 0.210 — 범위 안이지만 위 끝(0.225)에\n바짝 붙어요. 끝에서 더 떨어진 배수가 안전해요.' }; } },
        { t: '10배 (10 mL → 100 mL)', ok: true },
        { t: '20배 (5 mL → 100 mL)', bad: '20배면 0.053 — 가장 묽은 5 ppm(0.075)보다\n아래로 벗어나요.' }
      ],
      run: function () {
        tween(S, 'fac', 1, .5);
        say('10배면 0.105 — 표준 범위 안이에요.\n미지 원액 10 mL를 100 mL로.', 'ok');
        return wait(2600).then(function () { tween(S, 'pan', 0, .5); return tween(S, 'pick', 1, .5); });
      }
    },
    {
      id: 'pick', name: '피펫 고르기', cam: 'panel', setup: function () { S.pan = 0; S.pick = 1; },
      guide: '미지 원액 10 mL를 정확히 옮겨요.\n어느 기구로 잴까요?',
      ch: [
        { t: '메스피펫 2 mL로 다섯 번', bad: '여러 번 나눠 재면 오차가 쌓여요.\n한 번에 10 mL를 재요.' },
        { t: '메스실린더 10 mL', bad: '메스실린더는 정확도가 낮아\n희석에 쓰지 않아요.' },
        { t: '메스피펫 10 mL', ok: true }
      ],
      run: function () {
        S.pickSel = 1;
        say('0에서 10 mL 눈금까지 한 번에 재는\n메스피펫 10 mL예요. 필러를 끼워요.', 'ok');
        return wait(1600).then(function () { tween(S, 'pick', 0, .5); camTo('dip', 1); return tween(S.rg, 'show', 1, .8); });
      }
    },
    {
      id: 'rinse', name: '공세척', cam: 'dip', setup: function () { held(EMPTY); },
      guide: '메스피펫을 쓰기 전에 공세척해요.\n무엇으로 헹굴까요?',
      ch: [
        { t: '미지 원액으로 2~3번', ok: true },
        { t: '표준 원액(1,000 ppm)으로', bad: '다른 용액이 남아\n미지 농도가 바뀌어요.' },
        { t: '정제수로만', bad: '물이 남아 미지 원액이 묽어져요.\n옮길 용액으로 헹궈요.' }
      ],
      run: function () {
        say('미지 원액을 조금만 빨아올려요.', 'ok');
        return A.to(STK, RY_DIP, .55)
          .then(function () { S.rg.tag = 'A'; return wait(120); })
          .then(function () { S.stock -= 2; return A.suck(330, .6); })
          .then(function () { return A.to(STK, RY_UP, .5); })
          .then(function () { camTo('tilt', .6); wait(350).then(function () { say('피펫을 눕혀 돌리며\n안쪽 벽을 미지 원액으로 적셔요.', 'ok'); }); return tween(S.rg, 'rot', -64, .75); })
          .then(function () { return tween(S.rg, 'rot', -52, .35); })
          .then(function () { camTo('dip', .5); return tween(S.rg, 'rot', 0, .45); })
          .then(function () { say('헹군 액은 폐액 비커에 버려요.\n2~3번 되풀이해요.', 'ok'); return A.to(WST, RY_WIN, .7); })
          .then(function () { S.waste += 2; return A.give(EMPTY, .6, [WST, TY - 30], 0); });
      }
    },
    {
      id: 'mark', name: '0 눈금 맞추기', cam: 'mark', setup: function () { held(EMPTY); },
      enter: function () {
        return A.to(STK, RY_DIP, .55).then(function () { S.stock -= 11; return A.suck(ZERO - 14, 1); })
          .then(function () { return A.to(STK, RY_UP, .4); })
          .then(function () { return A.lensOn(STK + 205, RY_UP + G.JOINT + ZERO, 0, -1); });
      },
      guide: '0 눈금보다 조금 위까지 빨아올렸어요.\n0 눈금은 어떻게 맞출까요?',
      ch: [
        { t: '위에서 내려다보며 E로', guard: function () { tween(S.ln, 'eye', -1, .4); return { bad: '위에서 보면 시차로 눈금을 잘못 맞춰요.\n눈을 0 눈금 높이에.' }; } },
        { t: 'E를 꾹 눌러 한 번에', bad: '0 눈금 아래로 내려가 버려요.\nE를 살짝살짝 눌러요.' },
        { t: '눈을 0 눈금 높이에 — E로 밑면을 0에', ok: true }
      ],
      run: function () {
        return tween(S.ln, 'eye', 0, .5)
          .then(function () { say('E를 살짝살짝 — 한 방울씩 내려요.', 'ok'); return A.give(ZERO, 1.7, [STK, TY - 70], 0); })
          .then(function () { say('메니스커스 밑면이 0 눈금에 닿았어요.\n여기서부터 10 mL를 내보내요.', 'ok'); return wait(1100); })
          .then(function () { return tween(S.ln, 'on', 0, .35); });
      }
    },
    {
      id: 'move', name: '플라스크로 옮기기', cam: 'f', setup: function () { held(ZERO); },
      enter: function () { return A.to(FX - 8, RY_F, 1.4); },   // v2.2 입구 위로 들어 옮긴 뒤 곧게 내려 목 안으로
      guide: '「미지」 100 mL 플라스크 입구예요.\n0 눈금에서 10 mL를 어떻게 넣을까요?',
      ch: [
        { t: '플라스크 위 공중에서 E로', bad: '공중에서 떨어뜨리면 튀어서\n양이 줄어요. 끝을 목 벽에 대요.' },
        { t: '끝을 목 안쪽 벽에 대고 E로 10 mL 눈금까지', ok: true },
        { t: 'E를 끝까지 눌러 다 내보내기', bad: '눈금은 10 mL에서 끝나요. 끝까지 내보내면\n10 mL보다 많이 들어가요. 10 눈금에서 멈춰요.' }
      ],
      run: function () {
        say('끝을 목 안쪽 벽에 대요.', 'ok');
        return camTo('z', .7)
          .then(function () { return A.lensOn(FX + 190, RY_F + G.JOINT + TEN, 10, 0); })
          .then(function () {
            say('끝을 벽에 댄 채 E로 내려요.\n밑면이 10 눈금에 닿으면 멈춰요.', 'ok');
            tween(S, 'fv', 10, 2.4);
            return A.give(TEN, 2.4, [FX - 26, TY - 10], 1);
          })
          .then(function () { say('메니스커스 밑면이 10 mL 눈금에 닿았어요.\n미지 원액 10 mL가 들어갔어요.', 'ok'); return wait(1000); })
          .then(function () { return tween(S.ln, 'on', 0, .35); })
          .then(function () { tween(S, 'nk', 1, .4); return mv(S.rg, { y: RY_UP - 200, show: 0 }, .6); });
      }
    },
    {
      id: 'water', name: '비커로 붓기', cam: 'pour', setup: function () { S.pan = 0; S.pick = 0; S.fv = 10; S.nk = 1; },
      guide: '이제 정제수를 채워요.\n처음에는 어떻게 넣을까요?',
      ch: [
        { t: '비커로 부어 병목 아래까지', ok: true },
        { t: '세척병으로 처음부터 채우기', bad: '처음부터 세척병으로 넣지 않아요.\n비커로 병목 아래까지 먼저 부어요.' },
        { t: '비커로 표선까지 한 번에', bad: '병목은 좁아 금세 표선을 넘어요.\n비커로는 병목 아래까지만 부어요.' }
      ],
      run: function () {
        var x = FX + 5;
        S.bk.sx = x + 150; S.bk.sy = MOUTH - 60; S.bk.k = 0; tween(S.bk, 'show', 1, .4);
        say('비커로 정제수를 부어요.\n병목 아래까지만 채워요.', 'ok');
        return mv(S.bk, { sx: x + 26 }, .55)
          .then(function () { return mv(S.bk, { sx: x, sy: MOUTH - 30, k: 1 }, .6); })
          .then(function () { S.bk.on = 1; tween(S, 'pour', 1, .25); return tween(S, 'fv', BEAK, 1.8); })
          .then(function () { tween(S.bk, 'k', .6, .4); return tween(S, 'pour', 0, .2); })
          .then(function () { S.bk.on = 0; return mv(S.bk, { sx: x + 26, sy: MOUTH - 60 }, .4); })
          .then(function () { say('병목 아래까지 찼어요.\n비커는 여기까지예요.', 'ok'); return mv(S.bk, { sx: x + 190, k: 0, show: 0 }, .6); })
          .then(function () { return wait(300); });
      }
    },
    {
      id: 'neck', name: '병목 씻고 표선', cam: 'water', setup: function () { S.pan = 0; S.pick = 0; S.fv = BEAK; S.nk = 1; },
      guide: '병목 안쪽에 미지 원액이 묻어 있어요.\n표선까지는 어떻게 채울까요?',
      ch: [
        { t: '비커로 마저 붓기', bad: '병목은 좁아 금세 표선을 넘어요.\n병목부터는 세척병을 써요.' },
        { t: '세척병으로 씻어 내리고 끝은 한 방울씩', ok: true },
        { t: '표선을 조금 넘겨도 괜찮아요', bad: '표선을 넘으면 묽어져\n처음부터 다시 만들어요.' }
      ],
      run: function () {
        var p = wbAt(); S.wb.x = p.x + 180; S.wb.y = p.y; S.wb.rot = 0; tween(S.wb, 'show', 1, .4);
        say('비커는 내려놓고 세척병을 들어요.', 'ok');
        return mv(S.wb, { x: p.x, y: p.y, rot: WROT }, .7)
          .then(function () {
            say('이제부터 세척병이에요. 병목에 묻은\n원액을 씻어 내려 모두 녹여 넣어요.', 'ok');
            S.wb.sq = 1; tween(S, 'stream', 1, .3); tween(S, 'nk', 0, 1.6); return tween(S, 'fv', 99.3, 1.9);
          })
          .then(function () { S.wb.sq = 0; return tween(S, 'stream', 0, .25); })
          .then(function () { camTo('fl', .7); tween(S, 'ring', 1, .3); tween(S, 'fln', 1, .4); say('마지막은 눈을 표선 높이에 두고\n한 방울씩.', 'ok'); return A.drip(3, 100); })
          .then(function () { say('밑면이 표선에 닿았어요.', 'ok'); return wait(900); })
          .then(function () { tween(S, 'fln', 0, .35); tween(S, 'ring', 0, .3); return mv(S.wb, { x: S.wb.x + 200, show: 0 }, .6); });
      }
    },
    {
      id: 'mix', name: '섞기', cam: 'mix', setup: function () { S.pan = 0; S.pick = 0; S.fv = 100; },
      guide: '100 mL를 맞췄어요.\n어떻게 섞을까요?',
      ch: [
        { t: '마개 없이 흔들기', bad: '마개 없이 흔들면 넘쳐 나와요.\n마개부터 닫아요.' },
        { t: '마개 닫고 한 번만 뒤집기', bad: '한 번으로는 아래 진한 층이 남아요.\n여러 번 뒤집어요.' },
        { t: '마개 누르고 여러\u00a0번 뒤집기', ok: true }
      ],
      run: function () {
        say('마개를 닫고, 누른 채\n여러 번 뒤집었다 세워요.', 'ok');
        tween(S, 'stop', 1, .3); S.press = 0;
        return tween(S, 'lift', 0, .7, easeOut)
          .then(function () { return tween(S, 'press', 1, .3); })
          .then(function () { tween(S, 'strat', 0, 3.4); return A.invert(); }).then(A.invert).then(A.invert)
          .then(function () { tween(S, 'press', 0, .3); say('10배 희석한 미지시료 완성 —\n이 용액을 셀에 담아 측정해요.', 'ok'); return wait(2200); });
      }
    }
  ];

  MG.scene({
    id: 'unknown',
    part: 7,
    docTitle: '미지시료 희석 모션그래픽',
    brand: '흡광광도법 · ⑦ 희석',
    label: '미지시료 희석 장면',
    defs: '',
    svg: SVG,
    cams: G.cams({
      wide: [40, -150, 1560, 840],
      panel: [370, 140, 1230, 820],
      stock: [20, -150, 780, 840],
      dip: [0, 300, 640, 860],
      mark: [60, 30, 640, 520],
      tilt: [130, -150, 930, 390],   // v2.5 공세척에서 피펫을 눕혀 돌리는 동안 — 피펫이 화면 위로 나가 보이지 않았다
      f: [FX - 230, 290, FX + 230, 850],
      z: [FX - 190, 200, FX + 330, 600],          // v2 F: 10 mL 눈금 확대경 + 피펫 끝(목 안)
      water: [FX - 240, 300, FX + 440, 860],
      fl: [FX - 370, 285, FX + 440, 860],         // v2.7 표선 확대경은 왼쪽 — 오른쪽 세척병을 가리지 않게
      pour: [FX - 260, 235, FX + 440, 860],
      mix: [FX - 270, 140, FX + 270, 870],   // v3.0 · v2.9 뒤집을 때 들어 올리므로 위까지
      clear: [40, 230, 1300, 860]
    }, {   // 세로 화면(390×844 · 820×1180)용 — 주인공을 좁게 잡아 무대 폭을 채운다
      stock: [90, 330, 600, 860],
      dip: [130, 360, 630, 860],
      mark: [60, 30, 640, 510],
      f: [FX - 120, 300, FX + 120, 845],
      z: [FX - 60, 210, FX + 330, 580],
      water: [FX - 80, 290, FX + 360, 850],
      fl: [FX - 360, 270, FX + 330, 850],         // v2.9 세척병까지 다 보이게
      pour: [FX - 110, 250, FX + 290, 850],
      mix: [FX - 220, 250, FX + 220, 870]
    }),
    home: 'wide',
    title: { x: 80, y: 20, h: '7 희석', sub: '범위 밖 미지 원액 1.050 → 범위 안으로 희석',   /* fix83 첫 물음(몇 배?)의 답을 제목에 보이지 않는다 */ end: { x: 80, y: 330 } },
    done: {
      label: '희석 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 미지 원액 10 mL → 100 mL (10배)'; },
      say: function (miss) { return miss ? '잘했어요. 틀린 동작은\n다시 하며 익혀 봐요.' : '한 번도 틀리지 않았어요.\n다음은 희석 시료 측정·농도 계산이에요.'; }
    },
    next: { k: '8', t: '농도 계산 · 다음 파트', scene: 'answer' },
    steps: STEPS,
    fresh: function () { fresh(); },
    mount: function () { $('app').classList.add('sc-unk'); },
    render: render,
    outro: function () { return camTo('clear', 1.5); },
    inspect: function () {
      return { nk: r2(S.nk), bk: r1(S.bk.vol), ly: r1(S.rg.ly), rx: r1(S.rg.x), ry: r1(S.rg.y), fv: r1(S.fv), strat: r2(S.strat), stop: r2(S.stop), lens: r2(S.ln.on),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
