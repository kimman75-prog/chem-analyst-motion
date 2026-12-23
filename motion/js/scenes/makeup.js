/* 파트 2 표선 맞추기 — 원액 0.5·1.0·1.5 mL 가 든 100 mL 메스플라스크 3개에 정제수를 채워 표선 맞추고, 마개 닫아 뒤집어 섞기
 *  - 근거: 설계서 00_장면설계.md P4(S10 v2.4 사용자 확정: 비커로 부어 병목 아래까지 → 병목에 묻은 원액을 씻어 내릴 때부터 세척병. 절대로 세척병으로 처음부터 넣지 않음 · S11 한 방울씩·눈높이·메니스커스 밑면 · S12 마개 누르고 뒤집기) · 1절 숫자.
 *  - 그림: js/chem_glass.js(MG.glass) 메스플라스크·세척병·확대경. 색 = KMnO₄ 5 < 10 < 15 ppm(섞기 전엔 아래가 진한 층).
 */
(function (MG) {
  'use strict';
  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out;
  var G = MG.glass;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function mv(o, p, sec, ez) { return Promise.all(Object.keys(p).map(function (k) { return tween(o, k, p[k], sec, ez || easeIO); })); }

  var TY = 820, FS = 1.25, FX = [560, 860, 1160], PPM = [5, 10, 15], ML = [.5, 1, 1.5];
  var FO = function (i) { return { x: FX[i], y: TY, s: FS }; };
  var MOUTH = G.flaskTopY(FO(0)), MARK = G.flaskMarkY(FO(0));
  var WS = .9, WROT = -28;
  var NEAR = 99.3;   // 세척병으로 병목을 씻으며 채우는 끝(표선 아래)
  var BEAK = G.volOfH(74);   // v2.4 비커로 붓는 끝(병목 바로 아래)

  var S;
  function fresh() {
    S = {
      vol: ML.slice(), strat: [1, 1, 1], stop: [0, 0, 0], lift: [70, 70, 70], ang: 0, ring: 0,
      wb: { x: 1500, y: TY, rot: 0, show: 0, sq: 0 }, at: 0, stream: 0, dp: -1,
      bk: { sx: 1500, sy: 300, k: 0, show: 0, vol: 420, on: -1, v0: 0, f0: 0 }, pour: 0, nk: [1, 1, 1],   // v2.4 붓는 비커 · 병목에 묻은 원액(1 → 0)
      ln: { on: 0, eye: 0 }, cmp: 0
    };
  }
  fresh();

  function wtip(wb) {   // 세척병 노즐 끝(세계)
    var a = wb.rot * Math.PI / 180, lx = G.WTIP[0] * WS, ly = G.WTIP[1] * WS;
    return [wb.x + Math.cos(a) * lx - Math.sin(a) * ly, wb.y + Math.sin(a) * lx + Math.cos(a) * ly];
  }
  function wbAt(i) {   // 노즐 끝이 플라스크 i 입구 바로 위(닿지 않게)에 오도록 병 자리
    var t = wtip({ x: 0, y: 0, rot: WROT });
    return { x: FX[i] + 4 - t[0], y: MOUTH - 26 - t[1] };
  }
  function ppmOf(i) { return Math.min(1000, 1000 * ML[i] / Math.max(.5, S.vol[i])); }

  var SVG = '<g id="mkBench"></g><g id="mkFl"></g><g id="mkWater"></g><g id="mkBk"></g><g id="mkWb"></g><g id="mkLens"></g><g id="mkCmp"></g>';

  function render() {
    G.put($('mkBench'), '<rect x="-3000" y="' + TY + '" width="8000" height="900" fill="#e3e6f6"/><path d="M-3000 ' + TY + ' H5000" stroke="#c9cdec" stroke-width="3"/>');
    var s = '';
    FX.forEach(function (x, i) {
      var o = { id: 'mkF' + i, x: 0, y: 0, s: FS, vol: S.vol[i], ppm: ppmOf(i), strat: S.strat[i], label: G.aboveBand(TY - 40) > .5 ? PPM[i] + ' ppm' : '', sub: '원액 ' + ML[i].toFixed(1) + ' mL', vlab: G.aboveBand(TY - 10) > .5,   // v2 F: 자막 띠 밑이면 라벨·「100 mL」 생략
       
        stopper: S.stop[i], lift: S.lift[i], ring: i === 0 ? S.ring : 0, tilt: i === 0 ? S.ang : 0, press: i === 0 ? S.press || 0 : 0 };
      var cy = -200, up = i === 0 ? 110 * (1 - Math.cos(S.ang * Math.PI / 180)) / 2 : 0, tf = 'translate(' + x + ' ' + r1(TY - up) + ')' + (i === 0 && S.ang ? ' rotate(' + r1(S.ang) + ' 0 ' + cy + ')' : '');
      var op = i ? r2(G.edge(x - 88, x + 88) * (1 - Math.min(1, Math.abs(S.ang) / 30)) * (i === S.at + 1 && S.wb.show > .01 ? 1 - S.wb.show : 1)) : 1;   // v2.9 뒤집는 동안 옆 플라스크는 감추고, 세척병이 앞을 가리는 옆 플라스크는 흐리게   // v2.9 옆 플라스크가 화면 가장자리에서 잘리면 감춘다
      if (op < .01) return;
      s += '<g opacity="' + op + '"><g transform="' + tf + '">' + G.flask(o);
      if (S.vol[i] < 4 && !(i === 0 && S.ang)) s += '<ellipse cx="0" cy="-8" rx="' + r1(20 + 14 * ML[i]) + '" ry="' + r1(3.5 + 1.6 * ML[i]) + '" fill="' + G.kmno4(1000).d + '" opacity=".9"/>';
      s += '</g>';
      if (!(i === 0 && S.ang)) s += G.neckDrops(FO(i), S.nk[i]);
      s += '</g>';
    });
    G.put($('mkFl'), s);
    // 물줄기 · 물방울
    var w = '';
    if (S.bk.on >= 0) S.bk.vol = S.bk.v0 - (S.vol[S.bk.on] - S.bk.f0);   // 부은 만큼 비커에서 줄어듦
    if (S.pour > .01) {   // v2.4 비커에서 붓는 물(입구 가운데로)
      var px = FX[S.at], pl = G.flaskLevelY({ x: px, y: TY, s: FS, vol: S.vol[S.at] });
      w += '<path d="M' + r1(S.bk.sx) + ' ' + r1(S.bk.sy) + ' Q' + r1(px - 3) + ' ' + r1(S.bk.sy + 6) + ' ' + r1(px - 3) + ' ' + r1(MOUTH + 30) + ' L' + r1(px - 3) + ' ' + r1(pl) + '" fill="none" stroke="#8cc6ea" stroke-width="' + r1(11 * S.pour) + '" stroke-linecap="round" opacity=".9"/>';
    }
    if (S.stream > .01 || S.dp >= 0) {
      var t = wtip(S.wb), i0 = S.at, lv = G.flaskLevelY({ x: FX[i0], y: TY, s: FS, vol: S.vol[i0] });
      if (S.stream > .01) w += '<path d="M' + r1(t[0]) + ' ' + r1(t[1]) + ' Q' + r1(t[0] - 4) + ' ' + r1(t[1] + 30) + ' ' + r1(FX[i0] - 11) + ' ' + r1(MOUTH + 34) + ' L' + r1(FX[i0] - 11) + ' ' + r1(lv) + '" fill="none" stroke="#8cc6ea" stroke-width="' + r1(7 * S.stream) + '" stroke-linecap="round" opacity=".9"/>';
      if (S.dp >= 0) { var dy = t[1] + 8 + (lv - t[1] - 8) * S.dp; w += '<path d="M' + r1(t[0]) + ' ' + r1(dy - 13) + ' Q' + r1(t[0] + 7) + ' ' + r1(dy) + ' ' + r1(t[0]) + ' ' + r1(dy + 6) + ' Q' + r1(t[0] - 7) + ' ' + r1(dy) + ' ' + r1(t[0]) + ' ' + r1(dy - 13) + 'Z" fill="#8cc6ea" stroke="#5c9fcf" stroke-width="1.5"/>'; }
    }
    if (w) w += G.flaskFront({ x: FX[S.at], y: TY, s: FS, label: G.aboveBand(TY - 40) > .5 ? PPM[S.at] + ' ppm' : '', sub: '원액 ' + ML[S.at].toFixed(1) + ' mL', vlab: G.aboveBand(TY - 10) > .5 });   // v2.3 물도 입구 구멍 안으로 들어가 보이게
    G.put($('mkWater'), w);
    G.put($('mkBk'), S.bk.show > .01 ? '<g opacity="' + r2(S.bk.show) + '">' + G.pourBeaker({ sx: S.bk.sx, sy: S.bk.sy, k: S.bk.k, vol: S.bk.vol }) + '</g>' : '');
    G.put($('mkWb'), S.wb.show > .01 ? '<g opacity="' + r2(S.wb.show) + '">' + G.wash({ x: S.wb.x, y: S.wb.y, s: WS, rot: S.wb.rot, sq: S.wb.sq }) +
      (S.wb.sq > .05 ? '<g fill="none" stroke="#4f57a8" stroke-width="4" stroke-linecap="round" opacity="' + r2(S.wb.sq) + '" transform="translate(' + r1(S.wb.x) + ' ' + r1(S.wb.y) + ') rotate(' + r1(S.wb.rot) + ') translate(0 ' + r1(-160 * WS) + ')"><path d="M-112 0 H-86 M-94 -8 L-86 0 L-94 8"/><path d="M112 0 H86 M94 -8 L86 0 L94 8"/></g>' : '') + '</g>' : '');
    // 확대경(플라스크 0 목 · 표선)
    var dmm = G.hOfVol(S.vol[0]) - 140;
    G.put($('mkLens'), S.ln.on > .01 ? '<g opacity="' + r2(S.ln.on) + '">' + G.lens({ id: 'mkL', x: FX[0] - 262, y: MARK, r: 124, mode: 'flask', dmm: dmm, col: G.kmno4(ppmOf(0) * (S.strat[0] > .5 ? .6 : 1)), eye: S.ln.eye, title: '표선 확대', lx: FX[0], ly: MARK }) + '</g>' : '');
    var c = '';
    if (S.cmp > .01) FX.forEach(function (x, i) { c += '<g opacity="' + r2(S.cmp) + '">' + G.chip(x, TY + 44, '원액 ' + ML[i].toFixed(1) + ' mL → 100 mL', { size: 19 }) + '</g>'; });
    G.put($('mkCmp'), c);
  }

  // ───────────────────────────── 동작 조각
  var A = {
    wbTo: function (i, sec) { var p = wbAt(i); S.at = i; return mv(S.wb, { x: p.x, y: p.y, rot: WROT }, sec || 1); },
    pour: function (i, sec, q) {   // q = 준비 동작 빠르기(둘째·셋째는 .55)
      q = q || 1;   // v2.4 비커로 플라스크 i 에 병목 아래까지 붓기
      var x = FX[i] + 5;
      return mv(S.bk, { sx: x + 26, sy: MOUTH - 60 }, .8 * q)
        .then(function () { S.at = i; S.bk.v0 = S.bk.vol; S.bk.f0 = S.vol[i]; return mv(S.bk, { sx: x, sy: MOUTH - 30, k: 1 }, .7 * q); })
        .then(function () { S.bk.on = i; tween(S, 'pour', 1, .25); return tween(S.vol, i, BEAK, sec || 2.6, easeIO); })
        .then(function () { S.bk.vol = S.bk.v0 - (S.vol[i] - S.bk.f0); S.bk.on = -1; tween(S.bk, 'k', .6, .4); return tween(S, 'pour', 0, .2); })
        .then(function () { return mv(S.bk, { sx: x + 26, sy: MOUTH - 60 }, .4); });
    },
    rinse: function (i, sec) { tween(S.nk, i, 0, (sec || 2.4) * .85, easeIO); return A.fill(i, NEAR, sec || 2.4); },   // v2.4 병목 안쪽을 씻어 내리며 표선 아래까지
    fill: function (i, to, sec) {
      S.at = i; tween(S.wb, 'sq', 1, .3); tween(S, 'stream', 1, .3);
      return tween(S.vol, i, to, sec || 2.4, easeIO).then(function () { tween(S.wb, 'sq', 0, .3); return tween(S, 'stream', 0, .25); });
    },
    drip: function (i, n, to) {   // 한 방울씩 n 번 → 마지막에 to
      var p = Promise.resolve(), v0 = S.vol[i];
      for (var k = 1; k <= n; k++) (function (k) {
        p = p.then(function () { S.at = i; S.wb.sq = .35; S.dp = 0; return tween(S, 'dp', 1, .42, easeIO); })
          .then(function () { S.dp = -1; S.wb.sq = 0; S.vol[i] = v0 + (to - v0) * k / n; return wait(260); });
      })(k);
      return p;
    },
    invert: function () { return tween(S, 'ang', 180, .65, easeIO).then(function () { return wait(120); }).then(function () { return tween(S, 'ang', 0, .65, easeIO); }); }
  };
  function setVol(v) { S.vol = [v, v, v]; S.nk = [0, 0, 0]; }
  var BAD_EYE = '눈이 표선 높이에 있지 않으면\n시차 때문에 표선을 잘못 맞춰요.';

  // ───────────────────────────── 단계(정답 자리 2 3 1 3 2 3 1)
  var STEPS = [
    {
      id: 'water', name: '정제수 채우기', cam: 'row',
      guide: '원액을 넣은 메스플라스크 3개예요.\n정제수를 어떻게 채울까요?',
      ch: [
        { t: '세척병으로 처음부터 채우기', bad: '처음부터 세척병으로 넣지 않아요.\n비커로 병목 아래까지 먼저 부어요.' },
        { t: '비커로 부어 병목 아래까지', ok: true },
        { t: '비커로 표선까지 한 번에', bad: '병목은 좁아 금세 표선을 넘어요.\n비커로는 병목 아래까지만 부어요.' }
      ],
      run: function () {
        S.bk.sx = FX[0] + 150; S.bk.sy = MOUTH - 60; S.bk.k = 0;
        tween(S.bk, 'show', 1, .4); say('비커로 정제수를 부어요.\n병목 아래까지만 채워요.', 'ok');
        return camTo('p0', .9).then(function () { return A.pour(0, 2.8); })
          .then(function () { camTo('p1', .6); return A.pour(1, 1.1, .55); })
          .then(function () { camTo('p2', .6); return A.pour(2, 1.1, .55); })
          .then(function () { say('세 플라스크 모두 병목 아래까지 채웠어요.\n비커는 여기까지예요.', 'ok'); return mv(S.bk, { sx: S.bk.sx + 160, k: 0, show: 0 }, .8); })
          .then(function () { return wait(900); });
      }
    },
    {
      id: 'rinse', name: '병목 씻어 내리기', cam: 'f0', setup: function () { setVol(BEAK); S.nk = [1, 1, 1]; },
      guide: '병목 안쪽에 원액이 묻어 있어요.\n이제 어떻게 채울까요?',
      ch: [
        { t: '비커로 계속 붓기', bad: '병목은 좁아 금세 표선을 넘어요.\n병목부터는 세척병을 써요.' },
        { t: '휴지로 병목을 닦고 채우기', bad: '닦아 내면 원액이 줄어\n농도가 옅어져요. 씻어 내려요.' },
        { t: '세척병으로 병목을 씻어 내리며 표선 아래까지', ok: true }
      ],
      run: function () {
        var p0 = wbAt(0); S.wb.x = p0.x + 160; S.wb.y = p0.y; S.wb.rot = 0; S.wb.show = 0;
        tween(S.wb, 'show', 1, .4);
        say('비커는 내려놓고 세척병을 들어요.', 'ok');
        return A.wbTo(0, .7)
          .then(function () { say('이제부터 세척병이에요. 병목에 묻은\n원액을 씻어 내려 모두 녹여 넣어요.', 'ok'); return A.rinse(0, 1.8); })
          .then(function () { return camTo('row', .5); })
          .then(function () { return A.wbTo(1, .35); }).then(function () { return A.rinse(1, .6); })
          .then(function () { return A.wbTo(2, .35); }).then(function () { return A.rinse(2, .6); })
          .then(function () { say('세 플라스크 모두 표선 조금 아래까지 채웠어요.', 'ok'); return A.wbTo(0, .6); })
          .then(function () { return wait(300); });
      }
    },
    {
      id: 'drop', name: '한 방울씩', cam: 'f0', setup: function () { setVol(NEAR); S.wb.show = 1; var p = wbAt(0); S.wb.x = p.x; S.wb.y = p.y; S.wb.rot = WROT; },
      guide: '표선 가까이 왔어요.\n마지막은 어떻게 채울까요?',
      ch: [
        { t: '세척병을 살짝 눌러 한 방울씩', ok: true },
        { t: '세척병을 세게 짜서 한 번에', bad: '한꺼번에 들어가 표선을 넘기 쉬워요.\n마지막은 한 방울씩.' },
        { t: '비커로 조금 부어서', bad: '비커로 부으면 양을 조절할 수 없어\n표선을 넘기 쉬워요.' }
      ],
      run: function () {
        tween(S, 'ring', 1, .4);
        say('한 방울씩 떨어뜨리며\n표선에 다가가요.', 'ok');
        return A.drip(0, 4, 99.7).then(function () { return wait(500); });
      }
    },
    {
      id: 'eye', name: '눈높이·메니스커스', cam: 'neck', setup: function () { setVol(NEAR); S.vol[0] = 99.7; S.ring = 1; S.wb.show = 1; var p = wbAt(0); S.wb.x = p.x; S.wb.y = p.y; S.wb.rot = WROT; },
      enter: function () { S.ln.eye = -1; tween(S.wb, 'show', 0, .35); return tween(S.ln, 'on', 1, .45); },
      guide: '거의 다 찼어요.\n표선에 맞았는지 어떻게 볼까요?',
      ch: [
        { t: '위에서 내려다보기', guard: function () { tween(S.ln, 'eye', -1, .4); return { bad: BAD_EYE }; } },
        { t: '메니스커스 윗가장자리를 표선에', guard: function () { tween(S.ln, 'eye', 0, .4); tween(S.vol, 0, G.volOfH(138.8), .6); return { bad: '윗가장자리에 맞추면 물이 모자라요.\n오목한 밑면을 표선에 맞춰요.' }; } },
        { t: '눈을 표선 높이에 — 밑면이 표선에', ok: true }
      ],
      run: function () {
        tween(S.wb, 'show', 1, .4); camTo('neckw', .5);
        return tween(S.ln, 'eye', 0, .5)
          .then(function () { say('눈을 표선 높이에 두고\n한 방울씩 더해요.', 'ok'); return A.drip(0, 2, 100); })
          .then(function () { say('메니스커스 밑면이 표선에 닿았어요.\n딱 100 mL예요.', 'ok'); return wait(1100); })
          .then(function () { tween(S.ln, 'on', 0, .3); tween(S, 'ring', 0, .3); tween(S.wb, 'show', 0, .3); say('나머지 두 플라스크도\n같은 방법으로 맞춰요.', 'ok'); return camTo('row', .6); })
          .then(function () { tween(S.vol, 1, 100, .5); return tween(S.vol, 2, 100, .5); })   // v2.9 같은 동작은 되풀이해 보여 주지 않고 결과만
          .then(function () { return wait(600); });
      }
    },
    {
      id: 'stopper', name: '마개 닫기', cam: 'f0z', setup: function () { setVol(100); },
      guide: '세 플라스크 모두 100 mL예요.\n섞기 전에 무엇을 할까요?',
      ch: [
        { t: '입구를 손바닥으로 막기', bad: '손에 용액이 묻어 줄고 오염돼요.\n마개를 닫아요.' },
        { t: '마개를 닫고 손가락으로 눌러 잡기', ok: true },
        { t: '마개 없이 살살 흔들기', bad: '흔들면 입구로 넘쳐 나와요.\n마개부터 닫아요.' }
      ],
      run: function () {
        say('마개를 끼워요.', 'ok');
        tween(S.stop, 0, 1, .3);
        return tween(S.lift, 0, 0, .8, easeOut)
          .then(function () { say('마개를 꼭 닫고\n뒤집을 때는 손가락으로 눌러 잡아요.', 'ok'); [1, 2].forEach(function (i) { tween(S.stop, i, 1, .3); tween(S.lift, i, 0, .8, easeOut); }); return wait(1500); });
      }
    },
    {
      id: 'mix', name: '뒤집어 섞기', cam: 'mix', setup: function () { setVol(100); S.stop = [1, 1, 1]; S.lift = [0, 0, 0]; },
      guide: '마개를 닫았어요.\n어떻게 섞을까요?',
      ch: [
        { t: '유리막대를 넣어 젓기', bad: '막대에 묻어 나가 양이 줄어요.\n표선을 맞춘 뒤엔 뒤집어 섞어요.' },
        { t: '한두 번 흔들고 끝', bad: '아래 진한 층이 남아\n농도가 고르지 않아요. 여러 번 뒤집어요.' },
        { t: '뒤집었다 세우기를 여러\u00a0번', ok: true }
      ],
      run: function () {
        say('마개를 누른 채 뒤집었다 세우기 —\n여러 번 되풀이해요.', 'ok');
        S.press = 0; tween(S, 'press', 1, .3); tween(S.strat, 0, 0, 2.6, easeIO);
        return wait(200).then(A.invert).then(A.invert)
          .then(function () { tween(S, 'press', 0, .3); say('위아래 색이 고르게 됐어요.\n나머지도 같은 방법으로 섞어요.', 'ok'); tween(S.strat, 1, 0, .9); tween(S.strat, 2, 0, 1.2); return wait(1700); });
      }
    },
    {
      id: 'compare', name: '세 용액 색', cam: 'row', setup: function () { setVol(100); S.stop = [1, 1, 1]; S.lift = [0, 0, 0]; S.strat = [0, 0, 0]; },
      guide: '5·10·15 ppm 표준용액을 다 만들었어요.\n세 용액의 색은 어떤가요?',
      ch: [
        { t: '5 < 10 < 15 ppm 순으로 진해요', ok: true },
        { t: '셋 다 같은 색이에요', bad: '원액 양이 다르니 진하기도 달라요.\n원액이 많을수록 진해요.' },
        { t: '5 ppm이 가장 진해요', bad: '5 ppm은 원액이 가장 적어(0.5 mL)\n가장 옅어요.' }
      ],
      run: function () {
        tween(S, 'cmp', 1, .6);
        say('원액이 많을수록 KMnO₄ 분홍색이 진해요.\n5 < 10 < 15 ppm.', 'ok');
        return wait(2600);
      }
    }
  ];

  var CAMS = {
    wide: [300, 40, 1460, 880],
    row: [370, 300, 1350, 880],
    f0: [FX[0] - 250, 270, FX[0] + 480, 860],                // 플라스크 + 세척병
    p0: [370, 215, 1470, 880], p1: [370, 215, 1470, 880], p2: [370, 215, 1470, 880],   // v2.4 비커로 붓기
    f0z: [400, 270, 1320, 870],                            // v2.5 세 플라스크가 다 보이게(15 ppm 이 화면 밖으로 잘렸다)
    neck: [FX[0] - 415, MARK - 190, FX[0] + 420, MARK + 230],
    neckw: [FX[0] - 415, MARK - 190, FX[0] + 420, MARK + 230], // 목·표선 + 확대경
    mix: [FX[0] - 330, 140, FX[0] + 330, 875],   // v3.0 거꾸로 든 병 바닥이 잘렸다 · v2.9 뒤집을 때 들어 올리므로 위까지
    clear: [370, 130, 1350, 880]
  };
  // 세로 화면(390×844 · 820×1180)용 상자 — 없는 이름은 가로 상자 그대로
  var PORT = {
    row: [440, 300, 1280, 880],
    f0: [FX[0] - 100, 260, FX[0] + 400, 860],
    p0: [FX[0] - 110, 215, FX[0] + 290, 870], p1: [FX[1] - 110, 215, FX[1] + 290, 870], p2: [FX[2] - 110, 215, FX[2] + 290, 870],
    f0z: [FX[0] - 120, 380, FX[0] + 120, 860],
    neck: [FX[0] - 400, MARK - 190, FX[0] + 110, MARK + 230],
    neckw: [FX[0] - 395, MARK - 200, FX[0] + 385, MARK + 340],   // v2.9 세척병까지 다 보이게
    mix: [FX[0] - 230, 240, FX[0] + 230, 870]
  };

  MG.scene({
    id: 'makeup',
    part: 2,
    docTitle: '표선 맞추기 모션그래픽',
    brand: '흡광광도법 · ② 표선 맞추기',
    label: '표선 맞추기 장면',
    defs: '',
    svg: SVG,
    cams: G.cams(CAMS, PORT),
    home: 'wide',
    title: { x: 330, y: 170, h: '2 표선 맞추기', sub: '정제수로 100 mL · 마개 닫고 뒤집어 섞기', end: { x: 380, y: 215 } },
    done: {
      label: '표선 맞추기 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 5 · 10 · 15 ppm 표준용액 100 mL'; },
      say: function (miss) { return miss ? '잘했어요. 틀린 동작은\n다시 하며 익혀 봐요.' : '한 번도 틀리지 않았어요.\n다음은 분광광도계예요.'; }
    },
    next: { k: '3', t: '분광광도계 · 다음 파트', scene: 'photometer' },
    steps: STEPS,
    fresh: function () { fresh(); },
    mount: function () { $('app').classList.add('sc-mk'); },
    render: render,
    outro: function () { tween(S, 'cmp', 1, .5); return camTo('clear', 1.4); },
    inspect: function () {
      return { vol: S.vol.map(r1), nk: S.nk.map(r2), bk: r1(S.bk.vol), strat: S.strat.map(r2), stop: S.stop.map(r2), ang: r1(S.ang), lens: r2(S.ln.on), dmm: r2(G.hOfVol(S.vol[0]) - 140),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
