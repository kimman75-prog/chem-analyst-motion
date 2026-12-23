/* 8 답안 — 희석 시료 0.105 기록 → 검량선에서 7.00 ppm 읽기 → × 10 = 70.00 ppm → 희석배수 14.29
 *  - 근거: 00_장면설계.md 1절(희석 미지시료 0.105 · 검량선 판독 7.00 ppm · 7.00 × 10 = 70.00 ppm · 1,000 / 70.00 = 14.285 ≒ 14.29배)
 *          P11(S35 최종값 칸) · P12(S36–S39 y 0.105 에서 가로 → 만난 점에서 아래 → 7.00) · P13(S40·S41 계산과정·반올림)
 *  - 왼쪽 위 = 기기 화면 카드 · 왼쪽 = 검량선(MG.spec.grid 0.62 배) · 오른쪽 = 답안지(MG.spec.sheet).
 */
(function (MG) {
  'use strict';
  if (!MG || !MG.spec || !MG.s3d) { if (window.console) console.warn('answer: js/chem_spectro.js · js/spectro3d_embed.js가 먼저 실려야 해요'); return; }

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo, SP = MG.spec;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  var X = SP.gx, Y = SP.gy, T = SP.T, st = SP.st;

  var GS = .8, GX = 40 - 290 * GS, GY = 240 - 168 * GS;       // 그래프 배율·자리(용지 x 40–856 · y 240–800)
  var SX = 900, SY = 40, SS = .9;   // v3.2 답안지 두 장(1쪽 = 표 · 붙인 검량선 / 2쪽 = 3·4번) — 2쪽은 같은 자리에 겹쳐 두고 3번을 쓸 때 넘겨 올린다
  var YA = .105, XR = 7, HX = X(XR), HY = Y(YA);

  var CAM = {
    all: [20, 30, 1480, 845],
    end: [20, -140, 1480, 845],   // 끝 화면 — 제목을 답안 위 빈자리에
    lcd: [20, 40, 720, 300],
    sheetT: [885, 90, 1475, 422],
    rec: [20, 30, 1480, 845],   // v2.9 A01 — 측정값과 답안지를 함께
    conc: [20, 30, 1480, 845],
    graph: [20, 30, 1480, 845],   // v2.9 가로 화면: 기계·그래프·답안지를 다(반쯤 걸려 잘리는 것 없이)
    calc: [885, 72, 1475, 470],   // v3.3 2쪽 3번 표(7.00 ppm) + 4번 계산과정 — 계산기 판이 덮지 않는 자리에(mount 의 roomCam)
    ans: [885, 200, 1475, 800]     // v3.3 2쪽 4번 전체(계산과정 빈칸 · 답 칸)
  };

  var TXT = { shV0: '0.000', shV1: '0.075', shV2: '0.150', shV3: '0.225', shV5: '1.050', shV4: '0.105', shV6: '7.00 ppm',
    shV7: '7.00 ppm × 10 = 70.00 ppm (미지시료 원액)', shV8: '1,000 ppm ÷ 70.00 ppm = 14.285…', shV8r: '≒ 14.29', shV9: '14.29' };   // fix81 반올림은 A06 에서(미리 보이면 A06 답이 보인다)

  // 그래프(지역 좌표 = 무대 기본 자리)
  var g = [SP.grid(),
    T(1224, 823, '농도(ppm)', st(22, 800, '#1a1a1a', 'text-anchor:middle')),
    T(520, 245, '흡광도(A)', st(22, 800, '#1a1a1a', 'text-anchor:middle'))];
  ['0.05', '0.10', '0.15', '0.20', '0.25'].forEach(function (s, i) { g.push(T(406, Y(.05 * (i + 1)) + 8, s, st(21, 800, '#1a1a1a', 'text-anchor:end'))); });
  [[5, .075], [10, .15], [15, .225]].forEach(function (p) { g.push('<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="8" fill="#1a1a1a"/>'); });
  g.push('<path d="M' + X(0) + ' ' + Y(0) + ' L' + X(15) + ' ' + Y(.225) + '" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round"/>');
  // 읽기 표시
  g.push('<g id="anYA" opacity="0"><path d="M' + (X(0) + 4) + ' ' + (HY - 9) + ' L' + (X(0) + 18) + ' ' + HY + ' L' + (X(0) + 4) + ' ' + (HY + 9) + '" fill="none" stroke="#c0505a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="430" y="' + (HY - 46) + '" width="96" height="34" rx="9" fill="#fff" stroke="#c0505a" stroke-width="2.4"/>' + T(478, HY - 22, '0.105', st(21, 800, '#c0505a', 'text-anchor:middle')) + '</g>');
  g.push('<line id="anH" x1="' + X(0) + '" y1="' + HY + '" x2="' + X(0) + '" y2="' + HY + '" stroke="#c0505a" stroke-width="3.4" stroke-dasharray="10 7"/>');
  g.push('<line id="anV" x1="' + HX + '" y1="' + HY + '" x2="' + HX + '" y2="' + HY + '" stroke="#c0505a" stroke-width="3.4" stroke-dasharray="10 7"/>');
  g.push('<circle id="anX" cx="' + HX + '" cy="' + HY + '" r="10" fill="#c0505a" opacity="0"/>');
  g.push('<g id="anXR" opacity="0"><rect x="' + (HX - 46) + '" y="' + (Y(0) + 40) + '" width="92" height="36" rx="9" fill="#fff" stroke="#c0505a" stroke-width="2.4"/>' + T(HX, Y(0) + 66, '7.00', st(22, 800, '#c0505a', 'text-anchor:middle')) + '</g>');

  // 확대 띠(x 5 → 7: 작은 칸 10개)
  //  그래프 지역 좌표의 빈 왼쪽 위(검량선 위쪽)에 띄운다
  var L = ['<g id="anLp" opacity="0"><rect x="436" y="272" width="470" height="176" rx="16" fill="#fff" stroke="#4f57a8" stroke-width="2.6" filter="url(#fShS)"/>'];
  for (var i = 0; i <= 12; i++) { var lx = 476 + i * 32; L.push('<path d="M' + lx + ' 318 V' + (i % 5 === 0 ? 368 : 352) + '" stroke="' + (i % 5 === 0 ? '#96969f' : '#bdbdc4') + '" stroke-width="' + (i % 5 === 0 ? 2.6 : 1.8) + '"/>'); }
  L.push('<path d="M476 352 H860" stroke="#1a1a1a" stroke-width="3"/>');
  L.push('<rect id="anLpB" x="476" y="326" width="0" height="20" fill="#6e76c8" opacity=".25"/>');
  L.push(T(476, 394, '5', st(24, 800, '#34374e', 'text-anchor:middle')));
  L.push('<path d="M796 304 V370" stroke="#c0505a" stroke-width="4"/>' + '<g id="anLp7" opacity="0">' + T(796, 300, '7.0', st(24, 800, '#c0505a', 'text-anchor:middle')) + '</g>');
  L.push('<g id="anLpQ">' + T(671, 432, '5에서 작은 칸 10개 · 한 칸 0.2 ppm', st(23, 800, '#4f57a8', 'text-anchor:middle')) + '</g>');
  L.push('<g id="anLpA" opacity="0">' + T(671, 432, '5 + 작은 칸 10개 × 0.2 = 7.0 → 7.00 ppm', st(23, 800, '#4f57a8', 'text-anchor:middle')) + '</g>');
  L.push('</g>');

  var DEFS = SP.DEFS;
  var SVG = [
    '<rect x="-900" y="880" width="3400" height="6" fill="#e6e8f6"/>',
    // 기기 화면 카드
    '<g id="anCard">',
    '<rect x="40" y="56" width="632" height="170" rx="22" fill="#ffffff" stroke="#d6d9f0" stroke-width="2.5" filter="url(#fSh)"/>',
    '<rect x="196" y="76" width="456" height="130" rx="14" fill="#3a3f5c"/>',
    '<rect x="210" y="88" width="428" height="106" rx="9" fill="url(#spLcdG)"/>',
    T(226, 118, 'Photometric · λ = 540 nm', st(19, 800, '#1f3b33')),
    T(226, 176, 'Abs', st(24, 800, '#1f3b33')),
    T(620, 182, '0.105', st(56, 800, '#1f3b33', 'text-anchor:end;font-variant-numeric:tabular-nums')),
    SP.cell('anCell', 116, 206, .55, SP.color(7), { frost: false }),
    T(116, 76, '희석 시료', st(15, 800, '#8a90c8', 'text-anchor:middle')),
    '</g>',
    '<g id="anGr" transform="translate(' + r1(GX) + ' ' + r1(GY) + ') scale(' + GS + ')">' + g.join('\n') + L.join('\n') + '</g>',
    '<rect id="anTCard" x="56" y="262" width="560" height="146" rx="20" fill="#ffffff" fill-opacity=".95" stroke="#d6d9f0" stroke-width="2" opacity="0"/>',
    '<g id="anSh" transform="translate(' + SX + ' ' + SY + ') scale(' + SS + ')">' + SP.sheet({ graph: true, p2: { x: 0, y: 0 } }) + SP.pen('anPen') + '</g>'
  ].join('\n');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    if (MG.s3d) { MG.s3d.hide(); MG.s3d.reset(); }
    S = { t: 0, w: { shV0: 1, shV1: 1, shV2: 1, shV3: 1, shV5: 1, shV4: 0, shV6: 0, shV7: 0, shV8: 0, shV8r: 0, shV9: 0 },
      s: { shS0: 1, shS1: 1, shS2: 1, shS3: 1, shS5: 1, shS4: 0 }, penK: 'shV4', penV: 0, hi: 0, hiBox: null,
      ya: 0, h: 0, v: 0, x: 0, xr: 0, lp: 0, lpB: 0, card: 0, pg: 0, rd: 0 };
  }
  function put(o) { Object.keys(o).forEach(function (k) { S[k] = o[k]; }); }

  function render(dt) {
    S.t += dt;
    SP.cellLevel('anCell', .71);
    Object.keys(S.w).forEach(function (k) { SP.write(k, S.w[k], TXT[k]); });
    Object.keys(S.s).forEach(function (k) { SP.stamp(k, S.s[k]); });
    var pn = $('anPen'); pn.style.opacity = r2(S.penV);
    if (S.penV > .01) { var p = SP.penAt(S.penK, S.w[S.penK]); pn.setAttribute('transform', 'translate(' + r1(p.x) + ' ' + r1(p.y + 2 * Math.sin(S.t * 9)) + ')'); }
    SP.hi(S.hiBox, S.hi);
    $('anGr').style.opacity = r2(MG.glass.edge(40, 856));
    $('anCard').style.opacity = r2(MG.glass.edge(40, 672));   // fix82 기기 화면 카드도 잘리면 흐리게(A06 'ans' · 넓은 화면 계산기 시점)
    $('anSh').style.opacity = r2(MG.glass.edge(890, 1470));   // v3.2 답안지 폭(900–1458)에 맞춤
    var p2 = $('shP2'); if (p2) { p2.setAttribute('transform', S.pg < .999 ? 'translate(' + r1((1 - S.pg) * 260) + ' ' + r1((1 - S.pg) * -30) + ') rotate(' + r1((1 - S.pg) * 6) + ' 310 440)' : ''); p2.style.opacity = r2(S.pg); }   // 2쪽 넘겨 올리기   // v2.9 세로 화면에서 답안지를 볼 때 옆 그래프가 반쯤 걸리면 감춘다
    $('anYA').style.opacity = r2(S.ya);
    $('anH').setAttribute('x2', r1(X(0) + (HX - X(0)) * S.h));
    $('anV').setAttribute('y2', r1(HY + (Y(0) - HY) * S.v));
    $('anX').style.opacity = r2(S.x);
    $('anXR').style.opacity = r2(S.xr);
    var rd = $('shRd'); if (rd) rd.style.opacity = r2(S.rd);   // fix81 답안지 2번 그래프의 읽기 점선
    $('anLp').style.opacity = r2(S.lp);
    $('anLpQ').setAttribute('opacity', r2(1 - S.xr)); $('anLpA').setAttribute('opacity', r2(S.xr)); $('anLp7').setAttribute('opacity', r2(S.xr));
    $('anLpB').setAttribute('width', r1(320 * S.lpB));
    $('anTCard').style.opacity = r2(S.card);
  }

  function record(v, st0, sec) {
    S.penK = v; S.penV = 1;
    return wait(200)
      .then(function () { return tween(S.w, v, 1, sec || 1.1, easeIO); })
      .then(function () { tween(S, 'penV', 0, .3); return wait(250); })
      .then(function () { return st0 ? tween(S.s, st0, 1, .5, easeBack) : null; })
      .then(function () { return wait(300); });
  }

  var SETUP = {
    A00: function () { fresh(); },
    A01: function () { fresh(); },
    A02: function () { fresh(); S.w.shV4 = 1; S.s.shS4 = 1; },
    A03: function () { SETUP.A02(); put({ ya: 1, h: 1, x: 1 }); },
    A04: function () { SETUP.A03(); put({ v: 1, xr: 1, pg: 1, rd: 1 }); S.w.shV6 = 1; },
    A05: function () { SETUP.A04(); S.w.shV7 = 1; },
    A06: function () { SETUP.A05(); S.w.shV8 = 1; }
  };

  var STEPS = [
    // v2: 희석 시료 측정은 3D 분광광도계(cells=blank,unk_dil)에서 직접 — 영점(ZERO) 뒤 READ 0.105 가 와야 다음
    MG.s3d.step({
      id: 'A00', name: '3D 희석 시료 측정', cam: 'lcd', cells: ['blank', 'unk_dil'], want: 'unk_dil',
      warmGuide: '기계는 540 nm 그대로예요. 영점부터 맞춰요.\n뚜껑을 열고 Blank 셀을 B 칸에 넣어요.',
      guide: '10배 희석한 미지시료를 3D 기계로 재요.\n앞면 오른쪽 연보라 전원을 눌러요.',
      tasks: MG.s3d.zeroTasks().concat([{ k: 'in', t: '희석 시료 → 1 칸', say: '뚜껑을 열고 희석 시료 셀을 1 칸에 넣어요.\n셀 위 화살표는 연보라 선과 나란하게.' }, { k: 'read', t: 'READ', say: '뚜껑을 눌러 닫고\nREAD를 눌러요.' }]),
      msg: function (d, c) {
        if (d.type === 'zero') { MG.s3d.zeroDone(c); c.api.ok('영점 0.000이에요. 이제 뚜껑을 열고\n희석 시료 셀을 1 칸에 넣어요.'); return false; }
        return MG.s3d.judgeRead(d, c, 'unk_dil', YA, '희석 시료');
      },
      demo: MG.s3d.demoZero().concat(MG.s3d.demoRead('unk_dil', YA)),
      setup: SETUP.A00,
      run: function () { return wait(300); }
    }),
    {
      id: 'A01', name: '최종값 기록', cam: 'rec',
      guide: '10배 희석한 미지시료를 재니 0.105.\n답안지 어디에 적을까요?',
      ch: [
        { t: '표의 「미지시료(최종값)」 칸', ok: true },
        { t: '「범위를 벗어난 경우」 칸', bad: '0.105는 범위(0.075 ~ 0.225) 안이에요.\n최종값 칸에 적어요.' },
        { t: '× 10 해서 1.050으로 적어요', bad: '흡광도는 기기 값 그대로 — 0.105.\n10배 희석은 농도에서 곱해요.' }   // fix83 ⑧ 의 '희석배수'는 4번 답(14.29)만
      ],
      setup: SETUP.A01,
      run: function () {
        say('0.105 — 범위 안. 최종값 칸에 적고 확인받아요.', 'ok');
        S.hiBox = [446, 150, 152, 164];
        return camTo('sheetT', 1.1).then(function () { return tween(S, 'hi', 1, .4); })
          .then(function () { return record('shV4', 'shS4'); })
          .then(function () { tween(S, 'hi', 0, .4); return wait(1200); });
      }
    },
    {
      id: 'A02', name: 'y에서 가로로', cam: 'graph',
      guide: '검량선에서 0.105의 농도를 읽어요.\n어디서 출발할까요?',
      ch: [
        { t: '세로축(흡광도) 0.105에서 가로로', ok: true },
        { t: '가로축 0.105에서 위로', bad: '가로축은 농도예요.\n흡광도 0.105는 세로축에서 출발해요.' },
        { t: '두 점 사이를 눈대중으로 짐작해요', bad: '자를 대고 점선으로 —\n읽은 자리가 답안에 보여야 해요.' }
      ],
      setup: SETUP.A02,
      run: function () {
        say('0.10에서 작은 칸 1개(0.005) 위 — 0.105.', 'ok');
        return tween(S, 'ya', 1, .45, easeBack)
          .then(function () { return wait(500); })
          .then(function () { return tween(S, 'h', 1, 1.3, easeIO); })
          .then(function () { return tween(S, 'x', 1, .35, easeBack); })
          .then(function () { say('가로 점선이 검량선과 만났어요.', 'ok'); return wait(1300); });
      }
    },
    {
      id: 'A03', name: '농도 읽기', cam: 'graph',
      guide: '만난 점에서 가로축으로 내려왔어요.\n농도는 얼마로 적을까요?',
      enter: function () { return tween(S, 'v', 1, 1, easeIO).then(function () { return tween(S, 'lp', 1, .5); }).then(function () { return tween(S, 'lpB', 1, 1.1, easeIO); }); },
      ch: [
        { t: '7.00 ppm', ok: true },
        { t: '7 ppm', bad: '둘째 자리가 0 이어도 적어요 —\n7.00 ppm.' },
        { t: '7.5 ppm', bad: '5에서 작은 칸 10개(0.2 × 10 = 2.0) —\n7.00이에요.' }
      ],
      setup: SETUP.A03,
      run: function () {
        say('7.00 ppm — 소수 둘째 자리까지.', 'ok');
        return tween(S, 'xr', 1, .4, easeOut).then(function () { return wait(700); }).then(function () { return camTo('conc', .8); })
          .then(function () { say('읽은 자리는 답안지 2번 그래프에도\n점선으로 남겨요.', 'ok'); return tween(S, 'rd', 1, .8, easeIO); })   // fix81 책 모범답안처럼 (0.105) → (7.00)
          .then(function () { return wait(900); })
          .then(function () { say('3번은 다음 장(2쪽)에 적어요.', 'ok'); return tween(S, 'pg', 1, .8, easeOut); })
          .then(function () { S.hiBox = [20, 74, 580, 92]; return tween(S, 'hi', 1, .4); })
          .then(function () { return record('shV6', null); })
          .then(function () { tween(S, 'hi', 0, .4); return wait(800); });
      }
    },
    // v3.3 계산은 계산기로 직접(사용자 2026-12-22 「계산할때 계산기도 넣어서 직접 계산하게 해」) — 판은 js/calc.js
    MG.calc.step({
      id: 'A04', name: '원액 농도', cam: 'calc', setup: SETUP.A04,
      guide: '희석 시료는 7.00 ppm, 10배 희석했어요.\n미지시료 원액의 농도를 계산기로 구해요.',
      task: '미지시료 원액 농도 = ? (ppm)',
      want: 70, seq: ['7', '.', '0', '0', '×', '1', '0', '='],
      wrong: [
        { test: function (r) { return MG.calc.near(r, .7); }, msg: '10배 묽혔으니 미지시료 원액은\n10배 진해요 — 곱해요.' },
        { test: function (r) { return MG.calc.near(r, 7); }, msg: '10배 희석했으니 10을 곱해야\n미지시료 원액 농도예요.' }
      ],
      miss: '희석 시료 농도 × 10(10배 희석) —\n7.00 × 10 을 눌러 봐요.',
      ok: '맞아요. 7.00 × 10 = 70.00 ppm',
      keep: true,
      run: function () {
        say('7.00 ppm × 10 = 70.00 ppm —\n계산과정에 적어요.', 'ok');
        return record('shV7', null, 1.8).then(function () { return wait(1000); });
      }
    }),
    MG.calc.step({
      id: 'A05', name: '희석배수', cam: 'calc', setup: SETUP.A05,
      guide: '표준용액 1,000 ppm 기준, 미지시료 원액\n70.00 ppm은 몇 배 희석됐을까요?',   // fix81 '원액'은 미지시료 원액(70.00)만 — 1,000 ppm 은 표준용액(책 586쪽 4번)
      task: '희석배수 = ? (배)',
      want: 1000 / 70, tol: .005, seq: ['1', '0', '0', '0', '÷', '7', '0', '='],   // 14.2857… 또는 14.29 를 쳐도 맞음 · 14.28 · 14.3 은 아님
      wrong: [
        { test: function (r) { return MG.calc.near(r, .07); }, msg: '거꾸로 나눴어요 —\n표준용액 1,000 ÷ 미지시료 70.00.' },
        { test: function (r) { return MG.calc.near(r, 1000 / 7); }, msg: '희석한 7.00 ppm 말고\n미지시료 원액 70.00 ppm으로 나눠요.' },
        { test: function (r) { return MG.calc.near(r, 70000); }, msg: '곱하지 말고 나눠요 —\n1,000 ÷ 70.00.' },
        { test: function (r) { return MG.calc.near(r, 14.28); }, msg: '셋째 자리 5는 올려요 — 14.29.\n반올림을 틀리면 감점돼요.' },
        { test: function (r) { return MG.calc.near(r, 14.3); }, msg: '소수 둘째 자리까지 —\n14.29 배예요.' }
      ],
      miss: '표준용액 농도 ÷ 미지시료 원액 농도 —\n1,000 ÷ 70.00 을 눌러 봐요.',
      ok: '맞아요. 1,000 ÷ 70.00 = 14.2857…',
      keep: true,
      run: function () {
        say('1,000 ppm ÷ 70.00 ppm = 14.285… —\n계산과정에 적어요.', 'ok');
        return record('shV8', null, 2).then(function () { return wait(800); });
      }
    }),
    {
      id: 'A06', name: '답 반올림', cam: 'ans',
      guide: '계산기 값은 14.2857…\n답 칸에는 몇 배라고 적을까요?',
      ch: [
        { t: '14.29\u00a0배', ok: true },
        { t: '14.28\u00a0배', bad: '셋째 자리 5는 올려요 — 14.29.\n반올림을 틀리면 감점돼요.' },
        { t: '14.3\u00a0배', bad: '소수 둘째 자리까지 —\n14.29 배로 적어요.' }
      ],
      setup: SETUP.A06,
      run: function () {
        say('≒ 14.29 — 소수 둘째 자리까지 반올림해\n계산과정 끝에도 적어요.', 'ok');   // fix81
        return record('shV8r', null, .7)
          .then(function () { say('답 : 14.29 배', 'ok'); return record('shV9', null, .8); })
          .then(function () { say('계산과정과 답이 같아야 해요 — 다르면 0점.', 'ok'); return wait(2000); });
      }
    }
  ];

  MG.scene({
    id: 'answer',
    part: 8,
    docTitle: '답안 작성 모션그래픽',
    brand: '흡광광도법 · ⑧ 답안',
    label: '답안 작성 장면',
    defs: DEFS,
    svg: SVG,
    cams: CAM,
    home: 'all',
    title: { x: 80, y: 336, h: '⑧ 답안 작성', sub: '최종값 기록 → 농도 읽기 → 계산기로 희석배수', end: { x: 40, y: -58 } },   // fix83 제목에 답(7.00 · 70.00 · 14.29)을 미리 보이지 않는다
    done: {
      label: '답안 완성',
      sub: function (miss) { return '실수 ' + miss + '번 · 70.00 ppm · 희석배수 14.29'; },
      say: function (miss) { return (miss ? '틀린 동작은 다시 하며 익혔어요.\n' : '한 번도 틀리지 않았어요.\n') + '다음은 정리·제출이에요.'; }
    },
    next: { k: '→', t: '⑨ 정리·제출', scene: 'finish' },
    steps: SP.mix(STEPS),
    fresh: fresh,
    mount: function () { $('app').classList.add('sc-an'); var P = { lcd: [20, 40, 870, 810], rec: [885, 30, 1475, 845], conc: [885, 30, 1475, 845], graph: [30, 230, 870, 810], calc: [885, 72, 1475, 470], ans: [885, 200, 1475, 800] };   // v2.9 세로 화면은 답안지 한 장을 통째로(빈 띠·잘린 제목 없이)
      SP.autoFit(CAM, { portrait: { small: P, big: P } }); MG.calc.roomCam(CAM, 'calc'); MG.s3d.preload(['blank', 'unk_dil'], true); },
    render: render,
    outro: function () { tween(S, 'lp', 0, .4); return camTo('end', 1.4); },
    inspect: function () {
      return { h: r2(S.h), v: r2(S.v), w: Object.keys(S.w).map(function (k) { return r2(S.w[k]); }).join(','),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
