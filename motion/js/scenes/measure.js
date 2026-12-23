/* 5 측정 ⇄ 기록 — Blank 0.000 기록 → 5·10·15 ppm 측정·기록·감독 확인 → 미지 원액 1.050 = 범위 밖 판단
 *  - 근거: 00_장면설계.md 1절(표준 흡광도 0.000 · 0.075 · 0.150 · 0.225 · 미지 원액 1.050) · P7(S21–S24) · P9(S32)
 *    출제기준: 표준 흡광도 측정은 원칙 1회 · 흑색 필기구만 · 정정은 두 줄(수정테이프 0점)
 *  - v2(2026-12-20): 측정은 3D 분광광도계(../spectro3d iframe, MG.s3d · cells=blank,5,10,15,unk_raw)에서 직접 — M00 영점 · M02a/M03a/M04a/M05a READ.
 *    값이 0.075·0.150·0.225·1.050 이 아니면(빈 칸·다른 셀·다른 값) 다시. 기록·판단 3지선다는 그대로, 2D 기계는 LCD 값 카드로만.
 *  - 왼쪽 = 분광광도계(MG.spec.meter, 0.66 배) + 셀받침의 셀 5개 · 오른쪽 = 답안지(MG.spec.sheet). 측정과 기록을 번갈아 보여 준다.
 */
(function (MG) {
  'use strict';
  if (!MG || !MG.spec || !MG.s3d) { if (window.console) console.warn('measure: js/chem_spectro.js · js/spectro3d_embed.js가 먼저 실려야 해요'); return; }

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo, SP = MG.spec;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  // 시료: 이름 · 농도(색) · 흡광도 · %T(= 10^−A × 100)
  var SM = [
    { k: 'B', ppm: 0, a: '0.000', t: '100.0' },
    { k: '5', ppm: 5, a: '0.075', t: '84.1' },
    { k: '10', ppm: 10, a: '0.150', t: '70.8' },
    { k: '15', ppm: 15, a: '0.225', t: '59.6' },
    { k: '미지', ppm: 70, a: '1.050', t: '8.9' }
  ];
  var MS = .66, MX = 70 - 260 * MS, MY = 180 - 286 * MS;     // 기계 배율·자리(몸체 x 70–783 · y 180–510)
  var SX = 880, SY = 50, SS = .98;                            // 답안지 자리
  var RACK = SP.rack(84, 766, 5, 104, null);

  var CAM = {
    all: [40, 30, 1520, 860],
    meter: [40, 40, 1515, 830],   // v2.9 가로 화면: 기계와 답안지를 함께(답안지가 잘리지 않게) — 세로는 mount 에서 기계만
    sheet: [860, 40, 1510, 486]   // v3.3 범위 밖 표(안내 글 아래)까지
  };

  var TXT = { shV0: '0.000', shV1: '0.075', shV2: '0.150', shV3: '0.225', shV5: '1.050' };

  var DEFS = SP.DEFS;
  var SVG = [
    '<rect x="-900" y="790" width="3400" height="6" fill="#e6e8f6"/>',
    '<rect x="-900" y="796" width="3400" height="500" fill="#f5f6fd"/>',
    '<g id="msMeter" transform="translate(' + r1(MX) + ' ' + r1(MY) + ') scale(' + MS + ')">' + SP.meter(SP.cell('msIn', 1070, 300, .9, SP.color(0), { frost: true })) +
    '<g id="msTap" opacity="0"><circle r="36" fill="#6e76c8" fill-opacity=".16" stroke="#6e76c8" stroke-width="3.5"/><circle r="11" fill="#6e76c8"/></g></g>',
    RACK.svg,
    SM.map(function (s, i) { return SP.cell('msR' + i, RACK.xs[i], 770, .5, SP.color(s.ppm), { label: s.k }); }).join('\n'),
    // 범위 막대(미지 원액 판단)
    '<g id="msRange" opacity="0">',
    '<rect x="70" y="528" width="716" height="104" rx="16" fill="#ffffff" stroke="#d6d9f0" stroke-width="2" filter="url(#fShS)"/>',
    '<path d="M100 592 H760" stroke="#c9cdec" stroke-width="8" stroke-linecap="round"/>',
    '<rect x="141" y="580" width="83" height="24" rx="6" fill="#bfe3cf" stroke="#2c7a5b" stroke-width="2"/>',
    '<text x="182" y="565" style="font-size:17px;font-weight:800;fill:#2c7a5b;text-anchor:middle">표준 범위 0.075 ~ 0.225</text>',
    '<text x="100" y="624" style="font-size:16px;font-weight:700;fill:#8a90c8;text-anchor:middle">0</text>',
    '<text x="650" y="624" style="font-size:16px;font-weight:700;fill:#8a90c8;text-anchor:middle">1.0</text>',
    '<path d="M677 572 V612" stroke="#c0505a" stroke-width="6" stroke-linecap="round"/>',
    '<text x="677" y="562" style="font-size:19px;font-weight:800;fill:#c0505a;text-anchor:middle">1.050 범위 밖</text>',
    '</g>',
    '<g transform="translate(' + SX + ' ' + SY + ') scale(' + SS + ')">' + SP.sheet() + SP.pen('msPen') + '</g>'
  ].join('\n');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    if (MG.s3d) { MG.s3d.hide(); MG.s3d.reset(); }
    S = { t: 0, inC: 0, cellY: 1, cellV: 1, lid: 0, abs: '0.000', tv: '100.0', key: '', keyV: 0, tx: 0, ty: 0, tapV: 1,
      rk: [0, 1, 1, 1, 1], w: { shV0: 0, shV1: 0, shV2: 0, shV3: 0, shV5: 0 }, s: { shS0: 0, shS1: 0, shS2: 0, shS3: 0, shS5: 0 },
      penK: 'shV0', penV: 0, range: 0, hi: 0, hiBox: null };
  }
  function put(o) { Object.keys(o).forEach(function (k) { S[k] = o[k]; }); }

  function render(dt) {
    S.t += dt;
    SP.power(1);
    SP.lcd({ l1: 'Photometric', l2: 'λ = 540 nm', absK: 'Abs', abs: S.abs, tK: '%T', t: S.tv });
    SP.lid(S.lid);
    SP.press(S.key, S.keyV);
    var c = $('msIn');
    c.style.opacity = r2(S.cellV);
    c.setAttribute('transform', 'translate(1070 ' + r1(300 + 262 * S.cellY) + ') scale(.9)');
    SP.cellLevel('msIn', .71, SP.color(SM[S.inC].ppm));
    var tp = $('msTap');
    tp.style.opacity = r2(Math.max(0, 1 - S.tapV));
    tp.setAttribute('transform', 'translate(' + S.tx + ' ' + S.ty + ') scale(' + r2(.7 + .6 * S.tapV) + ')');
    SM.forEach(function (s, i) { $('msR' + i).style.opacity = r2(S.rk[i]); SP.cellLevel('msR' + i, .71); });
    Object.keys(S.w).forEach(function (k) { SP.write(k, S.w[k], TXT[k]); });
    Object.keys(S.s).forEach(function (k) { SP.stamp(k, S.s[k]); });
    var pn = $('msPen'); pn.style.opacity = r2(S.penV);
    if (S.penV > .01) { var p = SP.penAt(S.penK, S.w[S.penK]); pn.setAttribute('transform', 'translate(' + r1(p.x) + ' ' + r1(p.y + 2 * Math.sin(S.t * 9)) + ')'); }
    var ed = MG.glass.edge(70, 786); $('msMeter').style.opacity = r2(ed); $('msRange').style.opacity = r2(S.range * ed);   // fix83 기계·범위 막대가 화면 끝에 잘리면 흐리게(가로 sheet 시점에서 키패드 조각이 보였다)
    SP.hi(S.hiBox, S.hi);
  }

  // ───────────────────────────── 동작 조각
  function hit(name) {
    var k = SP.KEYS[name];
    S.key = name; S.keyV = 1; S.tx = k.cx; S.ty = k.cy; S.tapV = 0; tween(S, 'tapV', 1, .55, easeOut);
    return wait(170).then(function () { return tween(S, 'keyV', 0, .18); });
  }
  /** 셀칸의 셀을 i 번 시료로 바꾸고 READ */
  function measure(i) {
    return tween(S, 'lid', 1, .5, easeOut)
      .then(function () { return tween(S, 'cellY', 0, .6, easeIO); })
      .then(function () { tween(S.rk, S.inC, 1, .3); return tween(S, 'cellV', 0, .25); })
      .then(function () { S.inC = i; S.abs = '-.---'; S.tv = '---.-'; tween(S.rk, i, 0, .3); return tween(S, 'cellV', 1, .25); })
      .then(function () { return tween(S, 'cellY', 1, .7, easeIO); })
      .then(function () { return tween(S, 'lid', 0, .45, easeIO); })
      .then(function () { return hit('READ'); })
      .then(function () { S.abs = SM[i].a; S.tv = SM[i].t; return wait(700); });
  }
  /** 답안지 칸에 쓰고 감독 확인 */
  function record(v, st) {
    S.penK = v; S.penV = 1;
    return wait(200)
      .then(function () { return tween(S.w, v, 1, 1.1, easeIO); })
      .then(function () { tween(S, 'penV', 0, .3); return wait(250); })
      .then(function () { return tween(S.s, st, 1, .5, easeBack); })
      .then(function () { return wait(400); });
  }

  var SETUP = {
    M00: function () { fresh(); put({ abs: '-.---', tv: '---.-' }); },
    M01: function () { fresh(); },
    M02a: function () { fresh(); put({ w: { shV0: 1, shV1: 0, shV2: 0, shV3: 0, shV5: 0 }, s: { shS0: 1, shS1: 0, shS2: 0, shS3: 0, shS5: 0 } }); },
    M02: function () { SETUP.M02a(); seat(1); },
    M03: function () { SETUP.M02(); S.w.shV1 = 1; S.s.shS1 = 1; },
    M04a: function () { SETUP.M03(); seat(2); S.w.shV2 = 1; S.s.shS2 = 1; },
    M04: function () { SETUP.M04a(); seat(3); },
    M05a: function () { SETUP.M04(); S.w.shV3 = 1; S.s.shS3 = 1; },
    M05: function () { SETUP.M05a(); seat(4); }
  };
  SETUP.M03a = SETUP.M03;
  /** 3D 에서 잰 값을 왼쪽 2D 기계 카드(LCD)에 그대로 옮긴다 */
  function seat(i) { var rk = [1, 1, 1, 1, 1]; rk[i] = 0; put({ inC: i, rk: rk, abs: SM[i].a, tv: SM[i].t, cellY: 1, cellV: 1, lid: 0 }); }

  var CELLS = ['blank', '5', '10', '15', 'unk_raw'];
  var CODE = { 1: '5', 2: '10', 3: '15', 4: 'unk_raw' }, LABEL = { 1: '5 ppm', 2: '10 ppm', 3: '15 ppm', 4: '미지 원액' };
  /** 3D 읽기 단계: i 번 시료를 1 칸에 꽂고 READ → 값이 맞으면 2D 카드에 옮기고 then() */
  function read3d(id, i, guide, then) {
    var want = CODE[i], a = Number(SM[i].a);
    return MG.s3d.step({
      id: id, name: LABEL[i] + ' 3D 측정', cam: 'meter', cells: CELLS, guide: guide, want: want,
      tasks: (i > 1 ? [MG.s3d.outTask(CODE[i - 1], LABEL[i - 1])] : []).concat([{ k: 'in', t: LABEL[i] + ' → 1 칸', say: LABEL[i] + ' 셀을 1 칸에 넣어요.\n셀 위 화살표는 연보라 선과 나란하게.' }, { k: 'read', t: '뚜껑 닫고 READ', say: '뚜껑을 눌러 닫고\nREAD를 눌러요.' }]),
      msg: function (d, c) { return MG.s3d.judgeRead(d, c, want, a, LABEL[i]); },
      demo: MG.s3d.demoRead(want, a),
      setup: SETUP[id],
      run: function () { seat(i); return then ? then() : wait(300); }
    });
  }

  var STEPS = [
    MG.s3d.step({
      id: 'M00', name: '3D 영점', cam: 'meter', cells: CELLS,
      guide: '3D 기계로 영점부터 맞춰요.\n앞면 오른쪽 연보라 전원 스위치를 눌러요.',
      warmGuide: '기계는 켜서 540 nm로 맞춰 두었어요.\n뚜껑을 열고 Blank 셀을 B 칸에 넣어요.',
      tasks: MG.s3d.zeroTasks(),
      msg: function (d, c) {
        if (d.type === 'cellIn' && d.cell === 'blank' && d.slot === 'B') { c.check('cell'); c.api.ok('Blank 셀이 B 칸에 — 뚜껑을 닫고 ZERO.'); }
        if (d.type === 'zero') { MG.s3d.zeroDone(c); c.api.ok('Abs 0.000 — 영점이 맞았어요.'); return true; }
        return false;
      },
      demo: MG.s3d.demoZero(),
      setup: SETUP.M00,
      run: function () { put({ inC: 0, abs: '0.000', tv: '100.0' }); return wait(300); }
    }),
    {
      id: 'M01', name: 'Blank 기록', cam: 'meter',
      guide: 'Blank로 맞춘 화면 — Abs 0.000.\n답안지 Blank 칸에 어떻게 적을까요?',
      ch: [
        { t: '0.000', ok: true },
        { t: '0', bad: '흡광도는 소수 셋째 자리까지 —\n0.000으로 적어요.' },
        { t: '100.0', bad: '100.0은 %T(투과율)예요.\nAbs 값을 적어요.' }
      ],
      setup: SETUP.M01,
      run: function () {
        say('흑색 볼펜으로 0.000.', 'ok');
        return camTo('sheet', 1.1)
          .then(function () { return record('shV0', 'shS0'); })
          .then(function () { say('적을 때마다 감독 확인(날인)을 받아요.', 'ok'); return wait(1500); });
      }
    },
    read3d('M02a', 1, '뚜껑을 열고 5 ppm 셀을 1 칸에 넣어요.\n셀을 톡 누르면 화살표 방향이 돌아가요.'),
    {
      id: 'M02', name: '5 ppm', cam: 'meter',
      guide: '5 ppm 셀로 바꿔 READ — 화면 0.075.\n답안지에는 어떻게 적을까요?',
      ch: [
        { t: '0.075 — 화면 그대로', ok: true },
        { t: '0.08 — 보기 좋게 반올림', bad: '기기 값 그대로, 소수 셋째 자리 —\n0.075예요.' },
        { t: '0.070 — 5 ppm에 맞게 고쳐서', bad: '화면과 다른 숫자를 쓰면 실격이에요.\n값은 고치지 않아요.' }
      ],
      setup: SETUP.M02,
      run: function () {
        say('0.075 — 바로 적고 확인받아요.', 'ok');
        return camTo('sheet', 1.1)
          .then(function () { return record('shV1', 'shS1'); })
          .then(function () { return wait(900); });
      }
    },
    {
      id: 'M03', name: '10 ppm', cam: 'meter',
      guide: '다음은 10 ppm.\n셀은 어떻게 할까요?',
      ch: [
        { t: '10 ppm으로 헹군 셀에 채워 READ', ok: true },
        { t: '5 ppm 셀에 10 ppm을 그대로 부어요', bad: '앞 용액이 섞여 값이 틀려요.\n10 ppm으로 헹구고 채워요.' },
        { t: '5 ppm을 한 번 더 재서 평균을 내요', bad: '표준용액 흡광도 측정은\n원칙 1회예요.' }
      ],
      setup: SETUP.M03,
      run: function () { say('이번엔 10 ppm을 3D 기계로 재요.', 'ok'); return wait(1200); }
    },
    read3d('M03a', 2, '이번엔 10 ppm이에요. 뚜껑을 눌러 열고\n5 ppm 셀을 끌어 트레이로 빼내요.', function () {
      say('0.150 — 5 ppm의 두 배예요.', 'ok');
      return camTo('sheet', 1.1)
        .then(function () { return record('shV2', 'shS2'); })
        .then(function () { return wait(800); });
    }),
    read3d('M04a', 3, '이번엔 15 ppm이에요. 뚜껑을 눌러 열고\n10 ppm 셀을 끌어 트레이로 빼내요.'),
    {
      id: 'M04', name: '15 ppm', cam: 'meter',
      guide: '15 ppm — 화면 0.225.\n기록은 언제, 무엇으로 할까요?',
      ch: [
        { t: '바로 흑색 볼펜으로 적고 감독 확인', ok: true },
        { t: '다 잰 뒤 한꺼번에 연필로', bad: '연필·색 필기구는 0점이에요.\n흑색 볼펜으로 바로 적어요.' },
        { t: '틀리면 수정테이프로 고치게 연하게', bad: '수정테이프는 0점 —\n정정은 두 줄을 긋고 다시 써요.' }
      ],
      setup: SETUP.M04,
      run: function () {
        say('0.225 — 흑색 볼펜으로 바로.', 'ok');
        return camTo('sheet', 1.1)
          .then(function () { return record('shV3', 'shS3'); })
          .then(function () { say('5 → 0.075 · 10 → 0.150 · 15 → 0.225\n농도에 비례해요.', 'ok'); return wait(2000); });
      }
    },
    read3d('M05a', 4, '미지시료 원액 차례예요. 뚜껑을 열고\n15 ppm 셀을 끌어 트레이로 빼내요.'),
    {
      id: 'M05', name: '미지 원액', cam: 'meter',
      guide: '미지시료 원액을 재니 1.050.\n어떻게 할까요?',
      enter: function () { return tween(S, 'range', 1, .5, easeOut); },
      ch: [
        { t: '범위 밖 — 「범위를 벗어난 경우」 칸에 적고 희석해요', ok: true },
        { t: '표의 「미지시료(최종값)」 칸에 1.050', bad: '범위 밖 값은 아래 칸에 적어요.\n최종값은 희석한 뒤에 재요.' },
        { t: '검량선을 1.050까지 늘려 읽어요', bad: '검량선은 표준 범위 안에서만 믿을 수 있어요.\n희석해서 다시 재요.' }
      ],
      setup: SETUP.M05,
      run: function () {
        say('1.050은 0.225보다 훨씬 커요 — 범위 밖.', 'ok');
        return wait(900)
          .then(function () { tween(S, 'range', 0, .4); return camTo('sheet', 1.1); })
          .then(function () { S.hiBox = [20, 312, 580, 124]; /* v3.3 흑백 답안지: 안내 글 + 범위 밖 표 */ return tween(S, 'hi', 1, .4); })
          .then(function () { return record('shV5', 'shS5'); })
          .then(function () { tween(S, 'hi', 0, .4); say('미지시료를 10배 희석해 다시 재요(⑦ 희석).\n그 값이 최종값이에요.', 'ok'); return wait(2200); });
      }
    }
  ];

  MG.scene({
    id: 'measure',
    part: 5,
    docTitle: '측정·기록 모션그래픽',
    brand: '흡광광도법 · ⑤ 측정 ⇄ 기록',
    label: '측정과 기록 장면',
    defs: DEFS,
    svg: SVG,
    cams: CAM,
    home: 'all',
    title: { x: 96, y: 120, h: '⑤ 측정 ⇄ 기록', sub: 'Blank · 5 · 10 · 15 ppm · 미지 원액' },
    done: {
      label: '표준 측정 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 0.000 / 0.075 / 0.150 / 0.225'; },
      say: function (miss) { return (miss ? '틀린 동작은 다시 하며 익혔어요.\n' : '한 번도 틀리지 않았어요.\n') + '다음은 검량선 그리기예요.'; }
    },
    next: { k: '→', t: '⑥ 검량선', scene: 'curve' },
    steps: SP.mix(STEPS),
    fresh: fresh,
    mount: function () { $('app').classList.add('sc-ms'); SP.autoFit(CAM, { portrait: { small: { meter: [40, 150, 810, 800] }, big: { meter: [40, 150, 810, 800] } } }); MG.s3d.preload(CELLS, true); },
    render: render,
    outro: function () { return camTo('all', 1.4); },
    inspect: function () {
      return { inC: S.inC, abs: S.abs, lid: r2(S.lid), w: Object.keys(S.w).map(function (k) { return r2(S.w[k]); }).join(','),
        s: Object.keys(S.s).map(function (k) { return r2(S.s[k]); }).join(','),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
