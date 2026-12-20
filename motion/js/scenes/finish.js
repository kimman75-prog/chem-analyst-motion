/* 파트 9 정리·제출 — 답안 검토 → 셀 세척 → 피펫 세척 → 폐액 → 답안 제출
 *  - 근거: 설계서 00_장면설계.md P14(S42 검토 체크리스트: 흑색 볼펜·소수 자리·단위·검량선 0 출발·날인 · S43 세척·폐액·제출) · 1절 출제기준(흑색 필기구만, 정정은 두 줄).
 *  - 그림: js/chem_glass.js(MG.glass) 피펫·비커·세척병 + 이 파일의 답안지·셀·폐액통(코드 SVG).
 */
(function (MG) {
  'use strict';
  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out;
  var G = MG.glass, INK = G.INK;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function mv(o, p, sec, ez) { return Promise.all(Object.keys(p).map(function (k) { return tween(o, k, p[k], sec, ez || easeIO); })); }
  function T(x, y, t, fs, w, fill, anc) { return '<text x="' + x + '" y="' + y + '"' + (anc ? ' text-anchor="' + anc + '"' : '') + ' style="font-size:' + fs + 'px;font-weight:' + (w || 700) + ';fill:' + (fill || INK) + '">' + G.esc(t) + '</text>'; }

  var TY = 820;
  var CHK = ['흑색 볼펜으로만 썼다', '소수 둘째 자리 (7.00 · 70.00)', '단위 ppm 을 붙였다', '검량선이 원점(0, 0)에서 출발', '감독위원 날인 받았다'];

  var S;
  function fresh() {
    S = { sheet: 1, chk: [0, 0, 0, 0, 0], cell: 0, cellW: [1, 1], cwash: 0, pip: 0, pw: 0, waste: 0, wv: 120, tilt: 0, pour: 0, jug: 30,
      sx: 0, sy: 0, sr: 0, ss: 1, tray: 0, stamp: 0, wb: 0 };
  }
  fresh();

  var SVG = '<g id="fnBench"></g><g id="fnTray"></g><g id="fnSheet"></g><g id="fnCell"></g><g id="fnPip"></g><g id="fnWaste"></g><g id="fnStamp"></g>';

  function sheetSVG() {
    var s = '<g transform="translate(' + r1(800 + S.sx) + ' ' + r1(460 + S.sy) + ') rotate(' + r1(S.sr) + ') scale(' + r2(S.ss) + ') translate(-800 -460)">';
    s += '<rect x="520" y="110" width="560" height="700" rx="10" fill="#fff" stroke="#c9cdec" stroke-width="2.5" filter="url(#fSh)"/>';
    s += T(800, 164, '답안지 — 흡광광도법', 28, 800, INK, 'middle') + '<path d="M560 182 H1040" stroke="#34374e" stroke-width="2"/>';
    var rows = [['시료', '흡광도'], ['5 ppm', '0.075'], ['10 ppm', '0.150'], ['15 ppm', '0.225'], ['미지시료(최종값)', '0.105']];
    rows.forEach(function (r, i) {
      var y = 220 + i * 44;
      s += '<rect x="560" y="' + (y - 28) + '" width="480" height="44" fill="' + (i ? '#fff' : '#eef0fb') + '" stroke="#c9cdec" stroke-width="1.5"/>';
      s += T(690, y + 2, r[0], 20, i ? 600 : 800, INK, 'middle') + T(930, y + 2, r[1], 21, 800, i ? '#1a1a1a' : INK, 'middle');
    });
    s += '<path d="M820 192 V412" stroke="#c9cdec" stroke-width="1.5"/>';
    // 작은 검량선
    s += '<rect x="560" y="440" width="230" height="190" fill="#fbfcff" stroke="#c9cdec" stroke-width="1.5"/><path d="M580 610 H770 M580 610 V456" stroke="#34374e" stroke-width="2"/>' +
      '<path d="M580 610 L760 466" stroke="#4f57a8" stroke-width="2.6"/><circle cx="640" cy="562" r="4.5" fill="#1a1a1a"/><circle cx="700" cy="514" r="4.5" fill="#1a1a1a"/><circle cx="760" cy="466" r="4.5" fill="#1a1a1a"/>' + T(675, 650, '검량선', 17, 700, '#666a85', 'middle');
    s += T(815, 476, '농도 (검량선)', 18, 700, '#666a85') + T(815, 512, '0.105 → 7.00 ppm', 22, 800, '#1a1a1a');
    s += T(815, 560, '희석배수 10', 18, 700, '#666a85') + T(815, 596, '7.00 × 10 = 70.00 ppm', 22, 800, '#1a1a1a');
    s += '<circle cx="1000" cy="730" r="34" fill="none" stroke="#c0505a" stroke-width="3.5" opacity=".85"/>' + T(1000, 738, '감독', 19, 800, '#c0505a', 'middle');
    s += T(580, 740, '비번호 07', 22, 800, INK);
    s += '</g>';
    if (S.sheet < 1) s = '<g opacity="' + r2(S.sheet) + '">' + s + '</g>';
    // 체크리스트 카드
    var c = S.chk.reduce(function (a, b) { return a + b; }, 0);
    if (S.sheet > .5 && S.tray < .01) {
      s += '<g><rect x="1110" y="200" width="360" height="380" rx="22" fill="#fff" stroke="#c9cdec" stroke-width="2.5" filter="url(#fSh)"/>' + T(1290, 246, '제출 전 검토', 24, 800, '#4f57a8', 'middle');
      CHK.forEach(function (t, i) {
        var y = 296 + i * 60, k = S.chk[i];
        s += '<rect x="1134" y="' + (y - 20) + '" width="34" height="34" rx="8" fill="' + (k > .5 ? '#2c7a5b' : '#fff') + '" stroke="' + (k > .5 ? '#2c7a5b' : '#c9cdec') + '" stroke-width="2.5"/>';
        if (k > .01) s += '<path d="M1142 ' + (y - 3) + ' l8 9 l14 -17" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" opacity="' + r2(k) + '"/>';
        s += T(1182, y + 6, t, 18, 700, INK);
      });
      s += '</g>';
    }
    return s;
  }
  function cellSVG() {
    if (S.cell < .01) return '';
    var s = '<g opacity="' + r2(S.cell) + '">';
    s += '<rect x="560" y="' + (TY - 40) + '" width="300" height="40" rx="8" fill="#fff" stroke="#8a90c8" stroke-width="3"/>' + G.chip(710, TY + 40, '셀 받침', { size: 19 });
    [650, 770].forEach(function (x, i) {
      var y0 = TY - 40 - 190, lv = 190 * .72 * S.cellW[i];
      s += '<g>';
      s += '<rect x="' + (x - 26) + '" y="' + y0 + '" width="52" height="190" rx="5" fill="url(#cgGlass)" stroke="#8f97cf" stroke-width="3"/>';
      if (lv > 2) s += '<rect x="' + (x - 23) + '" y="' + r1(y0 + 187 - lv) + '" width="46" height="' + r1(lv) + '" fill="' + G.kmno4(10).l + '"/>';
      s += '<rect x="' + (x - 26) + '" y="' + y0 + '" width="11" height="190" fill="#c9cdec" opacity=".75"/><rect x="' + (x + 15) + '" y="' + y0 + '" width="11" height="190" fill="#c9cdec" opacity=".75"/>';
      s += '<path d="M' + (x - 4) + ' ' + (y0 + 14) + ' V' + (y0 + 170) + '" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>';
    });
    s += T(580, TY - 270, '젖빛 면(잡는 곳) · 투명 면(빛 지나는 곳)', 18, 700, '#666a85');
    if (S.wb > .01) s += '<g opacity="' + r2(S.wb) + '">' + G.wash({ x: 1060, y: TY, s: .78, rot: -34 * S.cwash, sq: S.cwash > .5 ? .8 : 0 }) + '</g>';
    if (S.cwash > .6) s += '<path d="M' + 806 + ' ' + 470 + ' Q790 500 770 560" fill="none" stroke="#8cc6ea" stroke-width="5" stroke-linecap="round" opacity="' + r2((S.cwash - .6) * 2.5) + '"/>';
    return s + '</g>';
  }
  function pipSVG() {
    if (S.pip < .01) return '';
    var s = '<g opacity="' + r2(S.pip) + '">';
    s += G.pipette({ x: 600, y: 330 - 80 * S.pw, kind: 'm2', ly: S.pw > .3 && S.pw < .9 ? 260 : null, col: G.kmno4(0), label: false });
    s += G.pipette({ x: 700, y: 330 - 80 * S.pw, kind: 'm10', ly: S.pw > .3 && S.pw < .9 ? 200 : null, col: G.kmno4(0), label: false });
    s += G.chip(650, TY + 40, '메스피펫 2 mL · 10 mL', { size: 19 });
    s += G.filler({ x: 900, y: TY - 46, s: .55 }) + G.chip(900, TY + 40, '필러는 빼서 따로', { size: 19 });
    s += G.beaker({ x: 1080, y: TY, cap: 250, vol: 150, col: G.kmno4(0) }) + G.chip(1080, TY + 40, '정제수', { size: 19 });
    return s + '</g>';
  }
  function wasteSVG() {
    if (S.waste < .01) return '';
    var s = '<g opacity="' + r2(S.waste) + '">';
    // 폐액통(20 L 통)
    s += '<path d="M940 ' + TY + ' L940 520 Q940 480 980 480 L1200 480 Q1240 480 1240 520 L1240 ' + TY + ' Z" fill="#f3f5fd" stroke="#8a90c8" stroke-width="3.5"/>';
    s += '<rect x="1060" y="440" width="70" height="44" rx="8" fill="#ffd25e" stroke="#b58a1d" stroke-width="2.5"/>';
    s += '<rect x="944" y="' + r1(TY - S.jug * 2.6) + '" width="292" height="' + r1(S.jug * 2.6 - 4) + '" fill="' + G.kmno4(60).l + '" opacity=".75"/>';
    s += '<rect x="990" y="560" width="200" height="70" rx="12" fill="#fff" stroke="#c0505a" stroke-width="3"/>' + T(1090, 604, '폐액통', 28, 800, '#c0505a', 'middle');
    s += G.chip(1090, TY + 40, '중금속(Mn) 폐액', { size: 19 });
    var bx = 700 + 330 * S.tilt, by = TY - 230 * S.tilt;
    s += '<g transform="translate(' + r1(bx) + ' ' + r1(by) + ') rotate(' + r1(100 * S.tilt) + ')">' + G.beaker({ x: 0, y: 0, cap: 250, vol: S.wv, col: G.kmno4(60) }) + '</g>';
    if (S.tilt < .2) s += G.chip(700, TY + 40, '폐액 비커', { size: 19 });
    if (S.pour > .01) s += '<path d="M1048 ' + r1(by - 150) + ' Q1080 ' + r1(by - 120) + ' 1080 ' + (TY - S.jug * 2.6) + '" fill="none" stroke="' + G.kmno4(60).d + '" stroke-width="7" stroke-linecap="round" opacity="' + r2(S.pour) + '"/>';
    // 싱크대 표시(× 표)
    s += '<g opacity=".95"><rect x="380" y="640" width="200" height="120" rx="14" fill="#eef0fb" stroke="#c9cdec" stroke-width="3"/>' + T(480, 690, '싱크대', 22, 800, '#666a85', 'middle') +
      '<path d="M455 708 l50 40 M505 708 l-50 40" stroke="#c0505a" stroke-width="6" stroke-linecap="round"/></g>';
    return s + '</g>';
  }
  function render() {
    G.put($('fnBench'), '<rect x="-3000" y="' + TY + '" width="8000" height="900" fill="#e3e6f6"/><path d="M-3000 ' + TY + ' H5000" stroke="#c9cdec" stroke-width="3"/>');
    G.put($('fnTray'), S.tray > .01 ? '<g opacity="' + r2(S.tray) + '"><rect x="1180" y="' + (TY - 60) + '" width="400" height="60" rx="10" fill="#fff" stroke="#8a90c8" stroke-width="3"/>' + G.chip(1380, TY + 40, '감독위원 제출함', { size: 20 }) + '</g>' : '');
    G.put($('fnSheet'), S.sheet > .01 ? sheetSVG() : '');
    G.put($('fnCell'), cellSVG());
    G.put($('fnPip'), pipSVG());
    G.put($('fnWaste'), wasteSVG());
    G.put($('fnStamp'), S.stamp > .01 ? '<g opacity="' + r2(S.stamp) + '" transform="translate(1380 560) rotate(-8)"><rect x="-150" y="-50" width="300" height="100" rx="16" fill="#fff" stroke="#2c7a5b" stroke-width="6"/>' + T(0, 16, '제출 완료', 46, 800, '#2c7a5b', 'middle') + '</g>' : '');
  }
  function only(k) {   // 이 단계의 물건만 보이게
    var all = ['sheet', 'cell', 'pip', 'waste'];
    return Promise.all(all.map(function (n) { return tween(S, n, n === k ? 1 : 0, .5); }));
  }

  // ───────────────────────────── 단계(정답 자리 3 1 2 3 2)
  var STEPS = [
    {
      id: 'review', name: '답안 검토', cam: 'sheet',
      guide: '측정과 계산을 다 마쳤어요.\n제출 전에 답안지는?',
      ch: [
        { t: '연필로 쓴 칸은 그대로 두기', bad: '연필·색 펜으로 쓰면 0점이에요.\n흑색 필기구로만 써요.' },
        { t: '틀린 곳은 수정테이프로 고치기', bad: '수정테이프는 0점이에요.\n두 줄을 긋고 옆에 다시 써요.' },
        { t: '흑색 볼펜·소수 자리·단위·날인 확인', ok: true }
      ],
      run: function () {
        var p = Promise.resolve();
        CHK.forEach(function (t, i) { p = p.then(function () { return tween(S.chk, i, 1, .35, easeOut); }).then(function () { return wait(260); }); });
        say('흑색 볼펜 · 소수 둘째 자리 · 단위 ·\n원점 출발 · 날인을 하나씩 확인해요.', 'ok');
        return p.then(function () { return wait(1200); });
      }
    },
    {
      id: 'cell', name: '셀 세척', cam: 'benchC', setup: function () { S.sheet = 0; S.cell = 1; S.chk = [1, 1, 1, 1, 1]; },
      enter: function () { tween(S, 'wb', 1, .5); return only('cell'); },
      guide: '다 쓴 셀 2개예요.\n어떻게 정리할까요?',
      ch: [
        { t: '시료를 버리고 정제수로 헹궈 두기', ok: true },
        { t: '휴지로 안쪽까지 문질러 닦기', bad: '안쪽을 문지르면 흠집이 나\n빛이 흩어져요. 정제수로 헹궈요.' },
        { t: '시료가 든 채로 반납하기', bad: 'KMnO₄가 말라붙어 얼룩이 남아요.\n비우고 헹궈서 반납해요.' }
      ],
      run: function () {
        return mv(S.cellW, { 0: 0, 1: 0 }, .9)
          .then(function () { say('시료는 폐액 비커에 버리고\n정제수로 여러 번 헹궈요.', 'ok'); return tween(S, 'cwash', 1, .8); })
          .then(function () { return wait(1400); }).then(function () { return tween(S, 'cwash', 0, .6); });
      }
    },
    {
      id: 'pip', name: '피펫 세척', cam: 'benchC', setup: function () { S.sheet = 0; S.pip = 1; },
      enter: function () { tween(S, 'wb', 0, .3); return only('pip'); },
      guide: '쓴 메스피펫(2 mL·10 mL)이에요.\n어떻게 정리할까요?',
      ch: [
        { t: '필러를 낀 채 물에 담가 두기', bad: '필러 안으로 물이 들어가 상해요.\n필러는 빼서 따로 둬요.' },
        { t: '정제수를 빨았다 버리기를 여러 번', ok: true },
        { t: '그대로 피펫꽂이에 꽂기', bad: 'KMnO₄가 말라붙어 얼룩이 남아요.\n정제수로 헹궈요.' }
      ],
      run: function () {
        say('정제수를 빨았다 버리기를 되풀이해\n안쪽 KMnO₄를 씻어 내요.', 'ok');
        return tween(S, 'pw', 1, 2.4).then(function () { return tween(S, 'pw', 0, .8); }).then(function () { return wait(900); });
      }
    },
    {
      id: 'waste', name: '폐액', cam: 'bench', setup: function () { S.sheet = 0; S.waste = 1; },
      enter: function () { return only('waste'); },
      guide: '폐액 비커에 KMnO₄ 폐액이 모였어요.\n어디에 버릴까요?',
      ch: [
        { t: '싱크대에 물과 함께 흘려보내기', bad: '망간(Mn)이 든 폐액은 하수로 버리지 않아요.\n지정된 폐액통에.' },
        { t: '원액 비커에 도로 모으기', bad: '쓴 용액을 원액에 섞으면\n원액이 오염돼요.' },
        { t: '지정된 폐액통에 모아 버리기', ok: true }
      ],
      run: function () {
        return tween(S, 'tilt', 1, 1.1)
          .then(function () { tween(S, 'pour', 1, .3); tween(S, 'jug', 60, 1.8); return tween(S, 'wv', 0, 1.8); })
          .then(function () { tween(S, 'pour', 0, .3); say('폐액은 폐액통에 — 하수로 버리지 않아요.', 'ok'); return tween(S, 'tilt', 0, 1); })
          .then(function () { return wait(900); });
      }
    },
    {
      id: 'submit', name: '답안 제출', cam: 'submit', setup: function () { S.chk = [1, 1, 1, 1, 1]; },
      enter: function () { tween(S, 'tray', 1, .5); return only('sheet'); },
      guide: '기구를 반납했어요.\n답안지는 어떻게 할까요?',
      ch: [
        { t: '책상 위에 두고 나가기', bad: '책상에 두면 분실될 수 있어요.\n감독위원에게 직접 제출해요.' },
        { t: '감독위원에게 답안지 제출', ok: true },
        { t: '답안지를 가지고 나가기', bad: '답안지는 시험장 밖으로 가져갈 수 없어요.\n반드시 제출해요.' }
      ],
      run: function () {
        return mv(S, { sx: 580, sy: 150, sr: 4, ss: .42 }, 1.3)
          .then(function () { return tween(S, 'stamp', 1, .4, easeOut); })
          .then(function () { say('답안지를 제출했어요.\n수고했어요!', 'ok'); return wait(1800); });
      }
    }
  ];

  MG.scene({
    id: 'finish',
    part: 9,
    docTitle: '정리·제출 모션그래픽',
    brand: '흡광광도법 · ⑨ 정리·제출',
    label: '정리·제출 장면',
    defs: '',
    svg: SVG,
    cams: G.cams({
      wide: [0, 0, 1500, 860],
      sheet: [480, 90, 1490, 830],
      bench: [360, 300, 1260, 870],
      benchC: [360, 300, 1260, 870],   // 셀·피펫 세척(가로는 bench 와 같고 세로는 기구만 좁게)
      submit: [500, 100, 1620, 870],
      clear: [0, 0, 1600, 870]
    }, {   // 세로 화면(390×844 · 820×1180)용
      benchC: [540, 330, 1180, 910]
    }),
    home: 'wide',
    title: { x: 40, y: 90, h: '9 정리·제출', sub: '답안 검토 · 세척 · 폐액 · 제출' },
    done: {
      label: '실기 작업형 끝',
      sub: function (miss) { return '실수 ' + miss + '번 · 표준용액부터 답안 제출까지'; },
      say: function (miss) { return miss ? '끝까지 왔어요. 틀린 동작은\n다시 하며 익혀 봐요.' : '한 번도 틀리지 않았어요.\n실기 준비 끝!'; }
    },
    next: { k: '←', t: '처음으로', home: true },
    steps: STEPS,
    fresh: function () { fresh(); },
    mount: function () { $('app').classList.add('sc-fin'); },
    render: render,
    outro: function () { return camTo('clear', 1.2); },
    inspect: function () {
      return { chk: S.chk.map(r2), cellW: S.cellW.map(r2), jug: r1(S.jug), stamp: r2(S.stamp), sheet: r2(S.sheet),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
