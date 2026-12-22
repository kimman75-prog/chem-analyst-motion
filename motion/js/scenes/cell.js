/* 4 셀 준비 — 잡는 자리 · 시료로 헹굼 · 2/3~3/4 채우기 · 킴와이프로 닦기 · 기포 빼기 · 빛 방향
 *  - 근거: 00_장면설계.md P6(S17 셀 잡기·방향 · 셀 3점 검사 = 양 70 % · 겉면 · 기포 · S18·S19 헹굼·채우기)
 *  - 그림: MG.spec.cell(큐벳 12.5×12.5×45 mm 비율) · 킴와이프 · 플라스크·비커 = MG.glass(유리 결 통일, E) · 스포이트는 이 파일에서 MG.glass 선·채움·고무색으로 그린다.
 *  - 셀 하나를 크게(높이 = 무대의 약 53 %) 가운데 세우고, 둘레에 쓰는 물건 3개만 둔다.
 */
(function (MG) {
  'use strict';
  if (!MG || !MG.spec) { if (window.console) console.warn('cell: js/chem_spectro.js가 먼저 실려야 해요'); return; }

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo, SP = MG.spec;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  var K = 2.2, HALF = 216 * K / 2;          // 셀 배율 · 셀 높이의 반(가운데 기준 회전)
  var HOME = { x: 800, y: 760 - HALF };      // 셀 가운데(바닥 y 760)
  var POUR = { x: 880, y: 480, r: 110 };     // 폐액 비커로 기울인 자세
  var WK = .45;                               // v2.9 헹굼(C02)에서는 셀을 덜 키워 그린다 — 크게 본 셀이 폐액 비커보다 커서 이상했다
  function halfE() { return 216 * K * (S ? S.ks : 1) / 2; }
  function homeY() { return 760 - halfE(); }
  var PINK = SP.color(5);
  var G = MG.glass;                          // 공용 유리기구 그림(js/chem_glass.js)
  var FL = { id: 'clFl', x: 360, y: 770, s: 1, vol: 100, ppm: 5, label: '5 ppm', stopper: 0 };   // 100 mL 메스플라스크(마개 뺀 것)
  var FL_TIP = G ? G.flaskLevelY(FL) + 16 : 420;   // 스포이트 끝을 담그는 깊이(액면 밑)

  var CAM = {
    all: [220, 120, 1520, 800],
    cell: [540, 180, 1060, 800],
    beam: [460, 190, 1156, 800],   // v2.9 광원 → 셀 → 검출기가 다 보이게
    wash: [240, 170, 1240, 800],
    wipe: [240, 180, 1520, 800]   // v2: 왼쪽 5 ppm 플라스크(x 270–450)가 1180×820 에서 가장자리에 잘리던 것 → 상자에 넣음(가로는 높이가 배율을 정해 확대율 같음)
  };
  // v2 세로 화면 카메라: 폰(≤560)은 셀만 · 태블릿 세로는 셀+폐액 비커가 다 들어오게(가장자리 잘림 없음)
  // v2.1(사용자 「셀 장면 세로 화면도 고쳐」): 셀 상자를 셀(x 734–866, y 285–770) + 오른쪽 이름표(~x 1100)만 들어가게 좁혀 셀을 크게
  //   상자 오른쪽(x 1120)에 걸리는 폐액 비커(x 1016~)는 세로 화면의 셀 단계(C01·C03·C05)에서만 흐리게 감춘다(render 의 portHide) — 헹굼·닦기·빛 방향 단계에서는 그대로 보임
  var CAMP = { small: { cell: [690, 230, 1120, 790], wipe: [600, 200, 1460, 800] }, big: { cell: [660, 220, 1140, 792], wipe: [560, 180, 1520, 800] } };
  var HIDE_AT = { C01: 1, C03: 1, C05: 1 };
  var wasteOp = 1;
  function portHide(dt) {
    var s = document.getElementById('stage'), w = $('clWaste'); if (!s || !w || !s.clientWidth) return;
    var port = s.clientWidth / s.clientHeight < .9;               // SP.autoFit 의 세로 판정과 같은 기준
    var id = window.__mg && __mg.state ? __mg.state().id : '';
    var want = port && HIDE_AT[id] ? 0 : 1;
    var sec = !dt ? .016 : dt > 1 ? dt / 1000 : dt;               // 엔진 dt 가 초·ms 어느 쪽이어도 약 0.2 초에 바뀜
    wasteOp += (want - wasteOp) * Math.min(1, sec / .2);
    if (Math.abs(want - wasteOp) < .01) wasteOp = want;
    w.style.opacity = r2(wasteOp * (1 - Math.min(1, (S && S.beam || 0) * 1.2)));   // 빛 길 단계에서는 검출기와 겹치지 않게
  }

  var DEFS = SP.DEFS;
  var SVG = [
    '<rect x="-900" y="770" width="3400" height="6" fill="#e6e8f6"/>',
    '<rect x="-900" y="776" width="3400" height="500" fill="#f5f6fd"/>',
    // 빛 길(방향 단계)
    '<g id="clBeam" opacity="0">',
    '<rect x="470" y="512" width="90" height="60" rx="12" fill="#fff" stroke="#c9cdec" stroke-width="2"/><text x="515" y="550" style="font-size:20px;font-weight:800;fill:#4f57a8;text-anchor:middle">광원</text>',
    '<rect x="1040" y="512" width="104" height="60" rx="12" fill="#fff" stroke="#c9cdec" stroke-width="2"/><text x="1092" y="550" style="font-size:20px;font-weight:800;fill:#4f57a8;text-anchor:middle">검출기</text>',
    '<path id="clRay" d="M560 542 H1034" stroke="#e9b949" stroke-width="10" stroke-linecap="round" stroke-dasharray="26 16" opacity=".85"/>',
    '<path d="M1012 528 L1036 542 L1012 556" fill="none" stroke="#d9a53a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    '</g>',
    G ? '<g id="clFlask">' + G.flask(FL) + '</g>' : SP.flask('clFlask', 360, 770, 1, PINK, '5 ppm'),
    G ? '<g id="clWaste">' + G.beaker({ x: 1100, y: 770, s: 1.25, cap: 1000, vol: 120, ppm: 4, label: '폐액' }) + '</g>' : SP.beaker('clWaste', 1100, 770, 1, '#f3d4e3', '폐액', .25),   // v2.9 큰 폐액 비커(셀이 비커보다 커 보이지 않게)
    '<path id="clStream" d="M1101 517 Q1105 548 1100 590" fill="none" stroke="' + PINK + '" stroke-width="6" stroke-linecap="round" opacity="0"/>',   // v2.9 입구(비커 테 위) → 비커 안으로 짧게
    SP.wipes(1250, 640),
    SP.cell('clCell', 0, 0, K, PINK, { frost: true }),
    // 표시(잡는 곳 · 투명면)
    '<g id="clOk" opacity="0" transform="translate(0 84)"><circle cx="800" cy="372" r="34" fill="#eaf6f0" fill-opacity=".9" stroke="#2c7a5b" stroke-width="3.4"/>' +
    '<path d="M786 372 L796 383 L815 360" fill="none" stroke="#2c7a5b" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<g id="clOkL"><rect x="886" y="346" width="200" height="52" rx="12" fill="#fff" stroke="#2c7a5b" stroke-width="2.4"/><text x="986" y="380" style="font-size:21px;font-weight:800;fill:#2c7a5b;text-anchor:middle">잡는 곳 · 젖빛 면</text></g></g>',
    '<g id="clNo" opacity="0"><path d="M776 420 L824 468 M824 420 L776 468" stroke="#c0505a" stroke-width="7" stroke-linecap="round"/>' +
    '<g id="clNoL"><rect x="886" y="418" width="214" height="52" rx="12" fill="#fff" stroke="#c0505a" stroke-width="2.4"/><text x="993" y="452" style="font-size:21px;font-weight:800;fill:#c0505a;text-anchor:middle">투명면 · 빛 지나는 면</text></g></g>',
    // 70 % 띠 이름표
    '<g id="clBand" opacity="0"><g id="clBandL"><rect x="904" y="388" width="196" height="50" rx="12" fill="#fff" stroke="#2c7a5b" stroke-width="2.2"/><text x="1002" y="421" style="font-size:20px;font-weight:800;fill:#2c7a5b;text-anchor:middle">2/3 ~ 3/4 (약 70 %)</text></g></g>',
    // 헹굼 횟수
    '<g id="clCnt" opacity="0"><rect x="600" y="190" width="160" height="52" rx="14" fill="#fff" stroke="#c9cdec" stroke-width="2"/><text id="clCntT" x="680" y="225" style="font-size:22px;font-weight:800;fill:#4f57a8;text-anchor:middle">헹굼 1회</text></g>',
    // 스포이트(유리관 + 고무 꼭지). (0,0) = 끝
    '<g id="clDrop" opacity="0">' +
    '<path d="M-5 -6 L-7 -70 H7 L5 -6 Z" fill="' + PINK + '"/>' +
    '<path d="M-4 0 L-9 -60 V-150 H9 V-60 L4 0 Z" fill="url(#cgGlass)" stroke="' + (G ? G.LINE : '#8f97cf') + '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<path d="M-4 -140 V-74" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>' +
    '<path d="M-13 -150 H13 V-176 Q13 -216 0 -216 Q-13 -216 -13 -176 Z" fill="url(#cgRub)" stroke="#a8221f" stroke-width="2.2"/>' +
    '<path d="M-6 -200 Q-6 -208 -1 -210" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/>' +
    '</g>',
    '<path id="clDp" d="M0 -10 Q6 0 0 6 Q-6 0 0 -10 Z" fill="' + PINK + '" opacity="0"/>',
    '<g id="clMag"><rect x="736" y="786" width="128" height="34" rx="10" fill="#fff" stroke="#c9cdec" stroke-width="2"/><text x="800" y="810" style="font-size:19px;font-weight:800;fill:#4f57a8;text-anchor:middle">셀 (크게 봄)</text></g>',
    SP.tissue('clTis'),
    // 톡톡(기포 단계)
    '<g id="clTap" opacity="0"><path d="M700 778 L670 790 M900 778 L930 790 M800 786 V804" stroke="#8a90c8" stroke-width="4" stroke-linecap="round"/></g>'
  ].join('\n');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    S = { ks: 1, t: 0, cx: HOME.x, cy: HOME.y, rot: 0, bounce: 0, lev: 0, frost: 1, ok: 0, no: 0, band: 0, bandL: 0,
      dV: 0, dx: 800, dy: 250, drip: 0, stream: 0, cnt: 0, cntT: '', dr: 0, tisV: 0, tx: 1370, ty: 600,
      bu: 0, buUp: 0, tapV: 0, beam: 0, rayOff: 0 };
  }
  function put(o) { Object.keys(o).forEach(function (k) { S[k] = o[k]; }); }

  function render(dt) {
    S.t += dt;
    portHide(dt);
    if (G) { $('clFlask').style.opacity = r2(G.edge(286, 434)); var wp = document.querySelector('.sp-wipes'); if (wp) wp.style.opacity = r2(G.edge(1245, 1500)); }   // v2.9 가장자리에 잘리면 감춘다
    var c = $('clCell');
    $('clMag').style.opacity = r2(Math.max(0, (S.ks - .6) / .4));   // v2.9 작게 그린 헹굼 때는 「크게 봄」 이름표를 감춘다
    c.setAttribute('transform', 'translate(' + r1(S.cx) + ' ' + r1(S.cy - S.bounce) + ') rotate(' + r1(S.rot) + ') translate(0 ' + r1(halfE()) + ') scale(' + r2(K * S.ks) + ')');
    SP.cellLevel('clCell', S.lev);
    $('clCellFr').style.opacity = r2(S.frost);
    $('clCellBd').style.opacity = r2(S.band);
    $('clCellDr').style.opacity = r2(S.dr);
    var bu = $('clCellBu'); bu.style.opacity = r2(S.bu); bu.setAttribute('transform', 'translate(0 ' + r1(-60 * S.buUp) + ')');
    $('clOk').style.opacity = r2(S.ok);
    $('clNo').style.opacity = r2(S.no);
    $('clBand').style.opacity = r2(S.bandL);
    $('clCnt').style.opacity = r2(S.cnt);
    if ($('clCntT').textContent !== S.cntT) $('clCntT').textContent = S.cntT;
    var d = $('clDrop'); d.style.opacity = r2(S.dV); d.setAttribute('transform', 'translate(' + r1(S.dx) + ' ' + r1(S.dy) + ')');
    // 방울: 스포이트 끝에서 액면까지 되풀이해 떨어짐
    var dp = $('clDp');
    if (S.drip > 0) {
      var surf = 760 - 216 * K * S.ks * S.lev, k = (S.t * 2.2) % 1;
      dp.style.opacity = .95; dp.setAttribute('transform', 'translate(' + r1(S.dx) + ' ' + r1(S.dy + 12 + (surf - S.dy - 12) * k * k) + ')');
    } else dp.style.opacity = 0;
    $('clStream').style.opacity = r2(S.stream);
    var ti = $('clTis'); ti.style.opacity = r2(S.tisV); ti.setAttribute('transform', 'translate(' + r1(S.tx) + ' ' + r1(S.ty) + ')');
    $('clTap').style.opacity = r2(S.tapV);
    $('clBeam').style.opacity = r2(S.beam);
    $('clRay').setAttribute('stroke-dashoffset', r1(-S.t * 60));
  }

  // ───────────────────────────── 동작 조각
  /** 스포이트로 채우기: 플라스크 → 셀 위 → 방울 → 액 높이 to */
  function fill(to, sec, q) {   // q = 되풀이할 때 옮기기 빠르기
    q = q || .9;
    S.dx = 360; S.dy = FL_TIP;
    return tween(S, 'dV', 1, .3)
      .then(function () { return Promise.all([tween(S, 'dx', 800, q, easeIO), tween(S, 'dy', 760 - 2 * halfE() - 49, q, easeIO)]); })
      .then(function () { S.drip = 1; return tween(S, 'lev', to, sec, easeIO); })
      .then(function () { S.drip = 0; return tween(S, 'dV', 0, .3); });
  }
  /** 폐액 비커로 기울여 버리기 */
  function dump(q) {   // q = 두 번째 헹굼은 빠르게
    q = q > 0 ? q : 1;
    var he = halfE();   // 입구가 늘 (1100, 515) — 비커 테 위 — 에 오게
    return Promise.all([tween(S, 'cx', 1100 - .94 * he, .65 * q, easeIO), tween(S, 'cy', 515 - .342 * he, .65 * q, easeIO), tween(S, 'rot', POUR.r, .65 * q, easeIO)])
      .then(function () { S.stream = 1; return tween(S, 'lev', 0, .55 * q); })
      .then(function () { S.stream = 0; return Promise.all([tween(S, 'cx', HOME.x, .55 * q, easeIO), tween(S, 'cy', homeY(), .55 * q, easeIO), tween(S, 'rot', 0, .55 * q, easeIO)]); });
  }

  var SETUP = {
    C01: function () { fresh(); },
    C02: function () { fresh(); S.ks = WK; S.cy = homeY(); },
    C03: function () { fresh(); },
    C04: function () { fresh(); put({ lev: .71 }); },
    C05: function () { fresh(); put({ lev: .71 }); },
    C06: function () { fresh(); put({ lev: .71 }); }
  };

  var STEPS = [
    {
      id: 'C01', name: '셀 잡기', cam: 'cell',
      guide: '셀(큐벳)을 집어요.\n어디를 잡을까요?',
      ch: [
        { t: '젖빛(불투명) 면을 잡아요', ok: true },
        { t: '투명한 면을 잡아요', bad: '투명면은 빛이 지나가는 면이에요.\n지문이 묻으면 값이 틀려요.' },
        { t: '셀 입구 안쪽에 손가락을 넣어 잡아요', bad: '셀 안이 오염돼요.\n바깥 젖빛 면을 잡아요.' }
      ],
      setup: SETUP.C01,
      run: function () {
        say('셀은 두 면이 투명, 두 면이 젖빛이에요.', 'ok');
        return tween(S, 'frost', 0, .6)
          .then(function () { return tween(S, 'no', 1, .4, easeOut); })
          .then(function () { say('투명면 — 빛이 지나가는 면은 잡지 않아요.', 'ok'); return wait(1500); })
          .then(function () { tween(S, 'no', 0, .3); return tween(S, 'frost', 1, .6); })
          .then(function () { return tween(S, 'ok', 1, .45, easeBack); })
          .then(function () { say('젖빛 면을 잡아요.', 'ok'); return wait(1400); })
          .then(function () { return tween(S, 'ok', 0, .4); });
      }
    },
    {
      id: 'C02', name: '시료로 헹굼', cam: 'wash',
      enter: function () { return Promise.all([tween(S, 'ks', WK, .6, easeIO), tween(S, 'cy', 760 - 216 * K * WK / 2, .6, easeIO)]); },
      guide: '5 ppm 용액을 넣기 전에\n셀을 어떻게 헹굴까요?',
      ch: [
        { t: '넣을 5 ppm 용액으로 2~3번 헹궈 버려요', ok: true },
        { t: '정제수로만 헹구고 바로 채워요', bad: '셀에 남은 물이 시료를 묽게 해요.\n넣을 용액으로 헹궈요.' },
        { t: '헹구지 않고 바로 채워요', bad: '앞에 든 용액이 섞여요.\n넣을 용액으로 2~3번 헹궈요.' }
      ],
      setup: SETUP.C02,
      run: function () {
        say('5 ppm 용액을 조금 넣고, 흔들어 폐액에 버려요.', 'ok');
        S.cntT = '헹굼 1회';
        return tween(S, 'cnt', 1, .3)
          .then(function () { return fill(.22, .5, .55); })
          .then(function () { return dump(.65); })
          .then(function () { S.cntT = '헹굼 2회'; return fill(.22, .3, .3); })
          .then(function () { return dump(.4); })
          .then(function () { say('같은 용액으로 2~3번 — 셀 속이 그 용액으로 바뀌어요.', 'ok'); return wait(800); })
          .then(function () { return tween(S, 'cnt', 0, .3); });
      }
    },
    {
      id: 'C03', name: '채우기', cam: 'cell',
      enter: function () { if (S.ks > .99) return; return Promise.all([tween(S, 'ks', 1, .6, easeIO), tween(S, 'cy', HOME.y, .6, easeIO)]); },
      guide: '셀에 얼마나 채울까요?',
      ch: [
        { t: '셀 높이의 2/3 ~ 3/4 (약 70 %)', ok: true },
        { t: '입구까지 가득', bad: '넘쳐서 셀칸과 겉면이 젖어요.\n2/3 ~ 3/4만 채워요.' },
        { t: '바닥에 조금(1/4)', bad: '빛이 지나가는 높이까지 차야 해요.\n2/3 ~ 3/4를 채워요.' }
      ],
      setup: SETUP.C03,
      run: function () {
        tween(S, 'band', 1, .4); tween(S, 'bandL', 1, .4);
        say('초록 띠(2/3 ~ 3/4)까지 채워요.', 'ok');
        return fill(.71, 1.25)
          .then(function () { say('약 70 % — 빛 길을 넉넉히 덮어요.', 'ok'); return wait(1200); })
          .then(function () { tween(S, 'bandL', 0, .4); return tween(S, 'band', 0, .4); });
      }
    },
    {
      id: 'C04', name: '겉면 닦기', cam: 'wipe',
      guide: '셀 겉면에 방울이 묻었어요.\n어떻게 할까요?',
      enter: function () { return tween(S, 'dr', 1, .5, easeOut); },
      ch: [
        { t: '킴와이프로 가볍게 닦아요(투명면까지)', ok: true },
        { t: '일반 휴지나 옷소매로 문질러요', bad: '보풀·흠집이 생겨 빛이 흩어져요.\n보풀 없는 킴와이프로 닦아요.' },
        { t: '그대로 셀칸에 넣어요', bad: '방울이 빛을 흩어 값이 틀려지고\n셀칸도 젖어요.' }
      ],
      setup: SETUP.C04,
      run: function () {
        say('킴와이프 한 장으로 겉면을 가볍게 닦아요.', 'ok');
        S.tx = 1370; S.ty = 600;
        return tween(S, 'tisV', 1, .3)
          .then(function () { return Promise.all([tween(S, 'tx', 800, .8, easeIO), tween(S, 'ty', 420, .8, easeIO)]); })
          .then(function () { return tween(S, 'ty', 680, .6, easeIO); })
          .then(function () { tween(S, 'dr', 0, .9); return tween(S, 'ty', 440, .6, easeIO); })
          .then(function () { return tween(S, 'ty', 660, .5, easeIO); })
          .then(function () { return Promise.all([tween(S, 'tx', 1370, .7, easeIO), tween(S, 'ty', 600, .7, easeIO), tween(S, 'tisV', 0, .7)]); })
          .then(function () { say('겉면이 마르고 깨끗해요.', 'ok'); return wait(1200); });
      }
    },
    {
      id: 'C05', name: '기포 빼기', cam: 'cell',
      guide: '셀 안 바닥에 작은 기포가 보여요.\n어떻게 할까요?',
      enter: function () { S.buUp = 0; return tween(S, 'bu', 1, .5, easeOut); },
      ch: [
        { t: '셀 바닥을 책상에 살짝 톡톡 쳐요', ok: true },
        { t: '세게 탁탁 내리쳐요', bad: '셀이 깨질 수 있어요(파손은 감점).\n아주 살짝만 톡톡.' },
        { t: '기포는 그냥 두고 재요', bad: '기포가 빛을 흩어 흡광도가 틀려져요.\n빼고 재요.' }
      ],
      setup: SETUP.C05,
      run: function () {
        say('살짝 톡톡 — 두세 번.', 'ok');
        var p = Promise.resolve();
        [0, 1, 2].forEach(function () {
          p = p.then(function () { return tween(S, 'bounce', 14, .14, easeOut); })
            .then(function () { S.tapV = 1; tween(S, 'tapV', 0, .4); return tween(S, 'bounce', 0, .12); })
            .then(function () { return wait(180); });
        });
        return p
          .then(function () { tween(S, 'buUp', 1, .9, easeIO); return tween(S, 'bu', 0, .9); })
          .then(function () { say('기포가 올라가 빠졌어요.', 'ok'); return wait(1300); });
      }
    },
    {
      id: 'C06', name: '빛 방향', cam: 'all',
      guide: '빛은 왼쪽 광원에서 오른쪽 검출기로 가요.\n셀은 어느 방향으로 넣을까요?',
      enter: function () { return tween(S, 'beam', 1, .6); },
      ch: [
        { t: '투명면 두 개가 빛 길에 — ▶ 표시를 빛 방향으로', ok: true },
        { t: '젖빛 면이 빛 길에 오게', bad: '빛이 젖빛 면을 지나면 흐려져\n흡광도가 크게 나와요.' },
        { t: '방향은 상관없어요', bad: '빛은 투명면 두 개를 지나야 해요.\n▶ 표시를 빛 방향에 맞춰요.' }
      ],
      setup: SETUP.C06,
      run: function () {
        say('▶ 표시가 빛 방향 — 빛이 투명면 두 개를 지나요.', 'ok');
        return tween(S, 'ok', 0, .1)
          .then(function () { return camTo('beam', .8); })
          .then(function () { return wait(1500); })
          .then(function () { say('셀 준비 끝: 헹굼 · 70 % · 겉면 · 기포 · 방향.', 'ok'); return camTo('all', 1); })
          .then(function () { return wait(1500); });
      }
    }
  ];

  MG.scene({
    id: 'cell',
    part: 4,
    docTitle: '셀 준비 모션그래픽',
    brand: '흡광광도법 · ④ 셀 준비',
    label: '셀 준비 장면',
    defs: DEFS,
    svg: SVG,
    cams: CAM,
    home: 'all',
    title: { x: 230, y: 215, h: '④ 셀 준비', sub: '잡는 자리 · 헹굼 · 70 % · 닦기 · 기포 · 방향' },
    done: {
      label: '셀 준비 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 셀 3점 검사(양 · 겉면 · 기포)'; },
      say: function (miss) { return (miss ? '틀린 동작은 다시 하며 익혔어요.\n' : '한 번도 틀리지 않았어요.\n') + '다음은 표준용액 측정이에요.'; }
    },
    next: { k: '→', t: '⑤ 측정 ⇄ 기록', scene: 'measure' },
    steps: SP.mix(STEPS),
    fresh: fresh,
    mount: function () { $('app').classList.add('sc-cl'); wasteOp = 1; SP.autoFit(CAM, { portrait: CAMP }); },
    render: render,
    outro: function () { return camTo('all', 1.4); },
    inspect: function () {
      return { lev: r2(S.lev), frost: r2(S.frost), dr: r2(S.dr), bu: r2(S.bu), rot: r1(S.rot),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
