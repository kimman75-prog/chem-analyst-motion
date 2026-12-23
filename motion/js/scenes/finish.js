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
  var CHK = ['흑색 볼펜으로만 썼다', '흡광도 소수 셋째 자리 (0.105)', '농도·배수 둘째 자리 (14.29)', '계산과정과 단위를 적었다', '검량선이 원점(0, 0)에서 출발', '감독위원 날인을 다 받았다'];

  var S;
  function fresh() {
    S = { sheet: 1, chk: [0, 0, 0, 0, 0, 0], cell: 0, ck: [0, 0, 0, 0, 0, 0], cwash: 0, cst: 0, pip: 0, pg: 0, pf: 0, rg: { x: 1080, y: -45, rot: 0, show: 0, pose: 's', ly: G.PIP.L, tag: '' }, waste: 0, wv: 120, tilt: 0, mv: 0, open: 0, sinkX: 0, pipOk: 0, cwx: 49, pour: 0, jug: 30,
      sx: 0, sy: 0, sr: 0, ss: 1, tray: 0, stamp: 0, wb: 0 };
  }
  fresh();

  // v2.8 피펫 세척 = ① 에서 쓰던 손 + 필러 + 메스피펫 10 mL 로 정제수를 빨았다 폐액 비커에 버리기
  var rig = G.rig('fnRig'), PWX = 1080, PDX = 860, PUP = -45;
  var SVG = '<g id="fnBench"></g><g id="fnTray"></g><g id="fnSheet"><g id="fnSh">' + MG.spec.sheet({ graph: true, read: true, p2: { x: 650, y: 0 } }) + '</g><g id="fnChk"></g></g><g id="fnCell"></g><g id="fnPip"></g>' + rig.svg + '<g id="fnPipF"></g><g id="fnWaste"></g><g id="fnStamp"></g>';

  // v2.6 답안지 = ⑤·⑧ 에서 쓴 그 답안지(SP.sheet) + 모눈종이(별지). 검량선도 검은 선
  var SP = MG.spec, INKED = { shV0: '0.000', shV1: '0.075', shV2: '0.150', shV3: '0.225', shV4: '0.105', shV5: '1.050', shV6: '7.00 ppm',
    shV7: '7.00 ppm × 10 = 70.00 ppm (미지시료 원액)', shV8: '1,000 ppm ÷ 70.00 ppm = 14.285…', shV8r: '≒ 14.29', shV9: '14.29' };   // fix81 ⑧ 과 같게(반올림은 shV8 뒤 칸)
  function sheetSet() {
    var g = $('fnSheet'); g.style.display = S.sheet > .01 ? '' : 'none'; if (S.sheet <= .01) return;
    if ($('shV0') && !$('shV0').textContent) { Object.keys(INKED).forEach(function (k) { SP.write(k, 1, INKED[k]); }); [0, 1, 2, 3, 4, 5].forEach(function (n) { SP.stamp('shS' + n, 1); }); }
    SP.write('shV8r', 1, INKED.shV8r);   // fix81 shV8 글 길이를 다시 재 바로 뒤에(글꼴이 늦게 와도)
    $('fnSh').setAttribute('opacity', r2(S.sheet));
    $('fnSh').setAttribute('transform', 'translate(' + r1(760 + S.sx) + ' ' + r1(460 + S.sy) + ') rotate(' + r1(S.sr) + ') scale(' + r2(S.ss * .55) + ') translate(-635 -440)');   // v3.2 답안지 두 장을 나란히(1쪽 표·검량선 · 2쪽 3·4번)
    $('fnChk').style.display = S.sheet > .5 && S.tray < .01 ? '' : 'none';
    G.put($('fnChk'), chkSVG());
  }
  function chkSVG() {
    // v3.2 세로 화면은 검토 카드를 두 장 아래에 3줄 × 2칸으로 — 답안지 두 장을 크게 보이게
    var P = G.portrait(), cx = P ? 410 : 1130, cy = P ? 726 : 112, cw = P ? 700 : 370, chh = P ? 222 : 404;
    var s = '<rect x="' + cx + '" y="' + cy + '" width="' + cw + '" height="' + chh + '" rx="22" fill="#fff" stroke="#c9cdec" stroke-width="2.5" filter="url(#fSh)"/>' + T(cx + cw / 2, cy + 44, '제출 전 검토', 24, 800, '#4f57a8', 'middle');
    CHK.forEach(function (t, i) {
      var bx = P ? cx + 22 + (i > 2 ? 345 : 0) : cx + 20, y = P ? cy + 96 + (i % 3) * 46 : 204 + i * 54, k = S.chk[i];
      s += '<rect x="' + bx + '" y="' + (y - 20) + '" width="34" height="34" rx="8" fill="' + (k > .5 ? '#2c7a5b' : '#fff') + '" stroke="' + (k > .5 ? '#2c7a5b' : '#c9cdec') + '" stroke-width="2.5"/>';
      if (k > .01) s += '<path d="M' + (bx + 8) + ' ' + (y - 3) + ' l8 9 l14 -17" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" opacity="' + r2(k) + '"/>';
      s += T(bx + 46, y + 5, t, 19, 700, INK);
    });
    return s;   // v3.1 별지(검량선)는 답안지 2번에 붙였다 — 따로 그리던 카드는 뺐다
  }
  // v2.6 쓴 셀 여섯 개(Blank·5·10·15·미지 원액·희석)를 폐액 비커에 기울여 비우고 → 세척병으로 하나씩 헹군다
  var CPPM = [0, 5, 10, 15, 70, 7], CW = 17, CH = 140, CBX = 450;
  function cx0(i) { return 585 + i * 46; }
  function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function cellSVG() {
    if (S.cell < .01) return '';
    var s = '<g opacity="' + r2(S.cell) + '">', got = 0, by = TY - 40, top = '', mx = Math.max.apply(null, S.ck);
    S.ck.forEach(function (k) { got += sm((k - .44) / .2); });
    s += G.beaker({ x: CBX, y: TY, cap: 250, vol: 60 + got * 9, col: G.kmno4(40) }) + G.chip(CBX, TY + 40, '폐액 비커', { size: 19 });
    s += '<rect x="555" y="' + by + '" width="290" height="40" rx="8" fill="#fff" stroke="#8a90c8" stroke-width="3"/>' + G.chip(700, TY + 40, '셀 받침', { size: 19 });
    CPPM.forEach(function (ppm, i) {
      var k = S.ck[i], m = k < .4 ? sm(k / .4) : k < .66 ? 1 : 1 - sm((k - .66) / .34), rot = k < .4 ? -80 * m : k < .66 ? -80 - 45 * sm((k - .4) / .24) : -125 * m;
      var x = cx0(i) + (CBX + 118 - cx0(i)) * m, y = by + (500 - by) * Math.min(1, m * 1.7), lev = .72 * (1 - sm((k - .44) / .2)), col = G.kmno4(ppm);
      var g = '<g transform="translate(' + r1(x) + ' ' + r1(y) + ') rotate(' + r1(rot) + ')">';
      var d = G.tiltPoly([[-CW + 2, -CH], [CW - 2, -CH], [CW - 2, -4], [-CW + 2, -4]], rot, lev);
      if (d) g += '<path d="' + d + '" fill="' + col.l + '" opacity=".95"/>';
      g += '<path d="M' + -CW + ' ' + -CH + ' V-5 Q' + -CW + ' 0 ' + (-CW + 5) + ' 0 H' + (CW - 5) + ' Q' + CW + ' 0 ' + CW + ' -5 V' + -CH + '" fill="url(#cgGlass)" stroke="#8f97cf" stroke-width="3" stroke-linejoin="round"/>';
      g += '<path d="M-10 -128 V-14" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/></g>';
      if (k > .46 && k < .62) { var a = rot * Math.PI / 180, tx = x + CH * Math.sin(a) - CW * Math.cos(a), ty = y - CH * Math.cos(a) - CW * Math.sin(a); g = '<path d="M' + r1(tx) + ' ' + r1(ty) + ' Q' + r1(tx - 6) + ' ' + r1(ty + 14) + ' ' + r1(tx - 6) + ' ' + r1(ty + 40) + ' V' + (TY - 60) + '" fill="none" stroke="' + col.d + '" stroke-width="5" stroke-linecap="round" opacity=".85"/>' + g; }
      if (m > .01) top += g; else s += g;
    });
    s += top;
    if (S.wb > .01) s += '<g opacity="' + r2(S.wb) + '">' + G.wash({ x: 1060 + S.cwx, y: TY - 34 * S.cwash, s: .78, rot: -34 * S.cwash, sq: S.cst ? .8 : 0 }) + '</g>';
    if (S.cst && S.cwash > .95) s += '<path d="M' + r1(766 + S.cwx) + ' 561 Q' + r1(767 + S.cwx) + ' 580 ' + r1(767 + S.cwx) + ' 772" fill="none" stroke="#8cc6ea" stroke-width="5" stroke-linecap="round" opacity=".9"/>';
    return s + '</g>';
  }
  function pipSVG() {
    if (S.pip < .01) return '';
    var s = '<g opacity="' + r2(S.pip) + '">';
    // v2.7 피펫대(기둥 + 받침 + 꽂는 판)
    s += '<rect x="540" y="' + (TY - 14) + '" width="220" height="14" rx="6" fill="#e9ebf8" stroke="#8a90c8" stroke-width="3"/><rect x="643" y="400" width="14" height="' + (TY - 414) + '" fill="#e9ebf8" stroke="#8a90c8" stroke-width="3"/>';
    s += G.pipette({ x: 600, y: 330, kind: 'm2', ly: null, col: G.kmno4(0), label: false });
    if (S.pg < .99) s += '<g opacity="' + r2(1 - S.pg) + '">' + G.pipette({ x: 700, y: 330, kind: 'm10', ly: null, col: G.kmno4(0), label: false }) + '</g>';
    s += '<rect x="560" y="470" width="180" height="20" rx="8" fill="#fff" stroke="#8a90c8" stroke-width="3"/>';
    s += G.chip(650, TY + 40, S.pg > .5 ? '메스피펫 2 mL' : '메스피펫 2 mL · 10 mL', { size: 19 + 6 * S.pg });
    if (S.pg < .99) s += '<g opacity="' + r2(1 - S.pg) + '">' + G.filler({ x: 900, y: TY - 137, s: .55 }) + G.chip(900, TY + 40, S.pipOk ? '필러는 빼서 따로' : '필러', { size: 19 }) + '</g>';
    if (S.pg > .01) s += '<g opacity="' + r2(S.pg) + '">' + G.beaker({ x: PDX, y: TY, cap: 250, vol: 40, col: G.kmno4(6) }) + G.chip(PDX, TY + 40, '폐액 비커', { size: 25 }) + '</g>';
    s += G.beaker({ x: 1080, y: TY, cap: 250, vol: 150, col: G.kmno4(0) }) + G.chip(1080, TY + 40, '정제수', { size: 19 + 6 * S.pg });
    return s + '</g>';
  }
  function wasteSVG() {
    if (S.waste < .01) return '';
    var s = '<g opacity="' + r2(S.waste) + '">';
    // 폐액통(20 L 통) — v2.5 뚜껑을 열어 옆에 두고, 비커 주둥이를 입구 위에 대고 입구 안으로 붓는다
    s += '<path d="M940 ' + TY + ' L940 520 Q940 480 980 480 L1060 480 V440 H1130 V480 L1200 480 Q1240 480 1240 520 L1240 ' + TY + ' Z" fill="#f3f5fd" stroke="#8a90c8" stroke-width="3.5"/>';
    var lv = TY - S.jug * 2.6, op = S.open, m = S.mv;
    s += '<rect x="944" y="' + r1(lv) + '" width="292" height="' + r1(S.jug * 2.6 - 4) + '" fill="' + G.kmno4(60).l + '" opacity=".75"/>';
    var fx = 700 + 64.5, fy = TY - 167, lipX = fx + (1080 - fx) * m, lipY = fy + (265 + 149 * S.tilt - fy) * Math.min(1, m * 1.5);   // 먼저 들어 올리고 옆으로 · 기울일 때만 입구로 내려온다(폐액통·이름표를 가로지르지 않게)
    if (S.pour > .01) s += '<path d="M' + r1(lipX) + ' ' + r1(lipY) + ' Q1095 ' + r1(lipY + 2) + ' 1095 ' + r1(lipY + 40) + ' V' + r1(lv) + '" fill="none" stroke="' + G.kmno4(60).d + '" stroke-width="7" stroke-linecap="round" opacity="' + r2(S.pour) + '"/>';
    s += '<rect x="990" y="560" width="200" height="70" rx="12" fill="#fff" stroke="#c0505a" stroke-width="3"/>' + T(1090, 604, '폐액통', 28, 800, '#c0505a', 'middle');
    s += '<rect x="' + r1(1056 + 224 * op) + '" y="' + r1(428 + (TY - 42 - 428) * op - 90 * Math.sin(Math.PI * op)) + '" width="78" height="42" rx="8" fill="#ffd25e" stroke="#b58a1d" stroke-width="2.5"/>';
    s += G.chip(1090, TY + 40, '중금속(Mn) 폐액', { size: 19 });
    s += '<g transform="translate(' + r1(lipX) + ' ' + r1(lipY) + ') scale(-1 1)">' + G.pourBeaker({ sx: 0, sy: 0, k: S.tilt, vol: Math.max(4, S.wv), s: .68, plain: 1, fill: G.kmno4(60).l }) + '</g>';
    if (m < .05) s += G.chip(700, TY + 40, '폐액 비커', { size: 19 });
    // 싱크대 표시(× 표)
    s += '<g opacity=".95"><rect x="380" y="640" width="200" height="120" rx="14" fill="#eef0fb" stroke="#c9cdec" stroke-width="3"/>' + T(480, 690, '싱크대', 22, 800, '#666a85', 'middle') +
      (S.sinkX ? '<path d="M455 708 l50 40 M505 708 l-50 40" stroke="#c0505a" stroke-width="6" stroke-linecap="round"/>' : '<path d="M440 714 H520 Q520 746 494 746 H466 Q440 746 440 714 Z" fill="#fff" stroke="#8a90c8" stroke-width="3"/>') + '</g>';
    return s + '</g>';
  }
  function render() {
    // v3.2 세로 화면 답안 검토 때는 바닥을 내려 검토 카드 뒤를 깨끗하게(세척·폐액·제출로 가며 제자리로)
    var fy = TY + (G.portrait() ? Math.round(170 * Math.max(0, 1 - S.cell - S.pip - S.waste - S.tray)) : 0);
    G.put($('fnBench'), '<rect x="-3000" y="' + fy + '" width="8000" height="900" fill="#e3e6f6"/><path d="M-3000 ' + fy + ' H5000" stroke="#c9cdec" stroke-width="3"/>');
    G.put($('fnTray'), S.tray > .01 ? '<g opacity="' + r2(S.tray) + '"><rect x="1180" y="' + (TY - 60) + '" width="400" height="60" rx="10" fill="#fff" stroke="#8a90c8" stroke-width="3"/>' + G.chip(1380, TY + 40, '감독위원 제출함', { size: 20 }) + '</g>' : '');
    sheetSet();
    G.put($('fnCell'), cellSVG());
    G.put($('fnPip'), pipSVG());
    S.rg.kind = 'm10'; S.rg.col = G.kmno4(1); rig.set(S.rg);
    var ff = '';   // 비커 앞벽(피펫 끝이 비커 안에 든 것으로 보이게) · 흘러내리는 물
    if (S.pf > .01) ff = '<path d="M' + r1(S.rg.x) + ' ' + r1(S.rg.y + G.RIG_TIP) + ' V' + (TY - 24) + '" stroke="#d9a9cf" stroke-width="' + r1(5 * S.pf) + '" stroke-linecap="round" opacity=".9"/>';
    G.put($('fnPipF'), ff);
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
        say('흑색 볼펜 · 소수 자리 · 계산과정·단위 ·\n원점 출발 · 날인을 하나씩 확인해요.', 'ok');
        return p.then(function () { return wait(1200); });
      }
    },
    {
      id: 'cell', name: '셀 세척', cam: 'cell', setup: function () { S.sheet = 0; S.cell = 1; S.chk = [1, 1, 1, 1, 1, 1]; },
      enter: function () { tween(S, 'wb', 1, .5); return only('cell'); },
      guide: '다 쓴 셀들이에요.\n어떻게 정리할까요?',
      ch: [
        { t: '시료를 버리고 정제수로 헹궈 두기', ok: true },
        { t: '휴지로 안쪽까지 문질러 닦기', bad: '안쪽을 문지르면 흠집이 나\n빛이 흩어져요. 정제수로 헹궈요.' },
        { t: '시료가 든 채로 반납하기', bad: 'KMnO₄가 말라붙어 얼룩이 남아요.\n비우고 헹궈서 반납해요.' }
      ],
      run: function () {
        say('시료는 폐액 비커에 비우고\n정제수로 여러 번 헹궈요.', 'ok');
        return Promise.all(S.ck.map(function (v, i) { return wait(i * 420).then(function () { return tween(S.ck, i, 1, .55, function (t) { return t; }); }); }))
          .then(function () { S.cwx = 49; return tween(S, 'cwash', 1, .45); })
          .then(function () {
            var p = Promise.resolve();
            [5, 4, 3, 2, 1, 0].forEach(function (i) { p = p.then(function () { S.cst = 0; return tween(S, 'cwx', cx0(i) - 766, .1); }).then(function () { S.cst = 1; return wait(120); }); });
            return p;
          })
          .then(function () { S.cst = 0; tween(S, 'cwx', 49, .45); return tween(S, 'cwash', 0, .45); });
      }
    },
    {
      id: 'pip', name: '피펫 세척', cam: 'benchC', setup: function () { S.sheet = 0; S.pip = 1; S.pg = 0; S.rg.show = 0; },
      enter: function () { tween(S, 'wb', 0, .3); return only('pip'); },
      guide: '쓴 메스피펫(2 mL·10 mL)이에요.\n어떻게 정리할까요?',
      ch: [
        { t: '필러를 낀 채 물에 담가 두기', bad: '필러 안으로 물이 들어가 상해요.\n필러는 빼서 따로 둬요.' },
        { t: '정제수를 빨았다 버리기를 여러\u00a0번', ok: true },
        { t: '그대로 피펫꽂이에 꽂기', bad: 'KMnO₄가 말라붙어 얼룩이 남아요.\n정제수로 헹궈요.' }
      ],
      run: function () {
        S.pipOk = 0; S.rg.x = PWX; S.rg.y = PUP; S.rg.ly = G.PIP.L; S.rg.pose = 's';
        say('필러를 끼우고 정제수를 빨아올려\n안쪽 KMnO₄를 씻어요.', 'ok');
        camTo('pipw', .7);
        function once(q) {
          return mv(S.rg, { x: PWX, y: PUP }, .4 * q)
            .then(function () { return mv(S.rg, { y: 95 }, .45 * q); })
            .then(function () { S.rg.pose = 's'; S.rg.tag = 'S'; return tween(S.rg, 'ly', 190, .9 * q, easeOut); })
            .then(function () { S.rg.tag = ''; return mv(S.rg, { y: PUP }, .4 * q); })
            .then(function () { return mv(S.rg, { x: PDX }, .45 * q); })
            .then(function () { return mv(S.rg, { y: -5 }, .3 * q); })
            .then(function () { say('폐액 비커에 버려요.\n2~3번 되풀이해요.', 'ok'); S.rg.pose = 'e'; S.rg.tag = 'E'; tween(S, 'pf', 1, .15); return tween(S.rg, 'ly', G.PIP.L, .7 * q); })
            .then(function () { S.rg.tag = ''; S.rg.pose = 's'; tween(S, 'pf', 0, .15); return mv(S.rg, { y: PUP }, .3 * q); });
        }
        return Promise.all([tween(S, 'pg', 1, .5), tween(S.rg, 'show', 1, .5)])
          .then(function () { return once(.6); }).then(function () { return once(.36); })
          .then(function () { S.pipOk = 1; camTo('benchC', .7); say('2 mL 피펫도 똑같이 씻어요.\n필러는 빼서 따로 두고, 피펫은 피펫대에.', 'ok'); tween(S.rg, 'show', 0, .4); return tween(S, 'pg', 0, .45); })
          .then(function () { return wait(800); });
      }
    },
    {
      id: 'waste', name: '폐액', cam: 'bench', setup: function () { S.sheet = 0; S.waste = 1; S.sinkX = 0; },
      enter: function () { return only('waste'); },
      guide: '폐액 비커에 KMnO₄ 폐액이 모였어요.\n어디에 버릴까요?',
      ch: [
        { t: '싱크대에 물과 함께 흘려보내기', guard: function () { S.sinkX = 1; return { bad: '망간(Mn) 폐액은 하수로 못 버려요.\n지정된 폐액통에 모아요.' }; } },
        { t: '원액 비커에 도로 모으기', bad: '쓴 용액을 원액에 섞으면\n원액이 오염돼요.' },
        { t: '지정된 폐액통에 모아 버리기', ok: true }
      ],
      run: function () {
        S.sinkX = 1; say('폐액통 뚜껑을 열고\n폐액 비커를 비워요.', 'ok');
        return tween(S, 'open', 1, .45).then(function () { return tween(S, 'mv', 1, .8); }).then(function () { return tween(S, 'tilt', 1, .55); })
          .then(function () { tween(S, 'pour', 1, .3); tween(S, 'jug', 36, 1.4); return tween(S, 'wv', 0, 1.4); })
          .then(function () { tween(S, 'pour', 0, .3); say('폐액은 폐액통에 — 하수로 버리지 않아요.', 'ok'); tween(S, 'tilt', 0, .55); return tween(S, 'mv', .62, .5, easeOut); })   // v2.9 비커를 세우며 옆으로 비킨다(입구 위에 떠 있지 않게)
          .then(function () { return tween(S, 'mv', 0, .6); }).then(function () { return tween(S, 'open', 0, .45); })
          .then(function () { return wait(600); });
      }
    },
    {
      id: 'submit', name: '답안 제출', cam: 'submit', setup: function () { S.chk = [1, 1, 1, 1, 1, 1]; },
      enter: function () { tween(S, 'tray', 1, .5); return only('sheet'); },
      guide: '기구를 반납했어요.\n답안지는 어떻게 할까요?',
      ch: [
        { t: '책상 위에 두고 나가기', bad: '책상에 두면 분실될 수 있어요.\n감독위원에게 직접 제출해요.' },
        { t: '감독위원에게 답안지 제출', ok: true },
        { t: '답안지를 가지고 나가기', bad: '답안지는 시험장 밖으로 가져갈 수 없어요.\n반드시 제출해요.' }
      ],
      run: function () {
        say('답안지를 감독위원에게 내요.', 'ok');
        return mv(S, { sx: 580, sy: 150, sr: 4, ss: .42 }, 1)
          .then(function () { return tween(S, 'stamp', 1, .4, easeOut); })
          .then(function () { say('답안지를 제출했어요.\n수고했어요!', 'ok'); return wait(1300); });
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
      sheet: [395, 96, 1512, 724],   // v3.2 두 장 + 검토 카드에 꼭 맞게(아래 빈 곳을 줄여 답안지를 크게)
      bench: [360, 240, 1330, 870],
      pipw: [570, -100, 1320, 870],
      benchC: [360, 300, 1260, 870],   // 셀·피펫 세척(가로는 bench 와 같고 세로는 기구만 좁게)
      cell: [350, 320, 1260, 870],
      submit: [500, 100, 1620, 870],
      clear: [0, 0, 1600, 870]
    }, {   // 세로 화면(390×844 · 820×1180)용
      sheet: [398, 200, 1122, 962],   // v3.2 두 장 나란히 + 아래 검토 카드
      submit: [395, 150, 1600, 900],   // v3.2 두 장(왼쪽)이 잘리지 않게 — 제출함까지
      benchC: [540, 330, 1180, 910],
      cell: [360, 320, 1190, 910]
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
      return { chk: S.chk.map(r2), ck: S.ck.map(r2), jug: r1(S.jug), stamp: r2(S.stamp), sheet: r2(S.sheet),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
