/* 공용 유리기구 그림 — MG.glass (화학분석기능사 실기 · 담당 A · 2026-12-20)
 *  싣는 자리: index.html 에서 props.js 다음 줄(엔진 뒤 · 장면 파일 앞). 그림은 전부 코드 SVG(남의 그림·책 사진 없음), 손만 img/hands/pf_*.png.
 *  색·선은 환경기능사 앱과 같은 결: 유리 선 #8f97cf 3.2 · 반투명 채움 url(#cgGlass) · 흰 하이라이트 줄 · 라벨 = 흰 둥근 사각 + 굵은 글자.
 *  모든 함수는 SVG 글자열을 돌려준다(장면이 innerHTML 로 넣는다). 매 프레임 다시 그릴 때는 MG.glass.put(el, html) — 바뀐 때만 넣는다.
 *
 *  ── 함수 목록 ──────────────────────────────────────────────────────────────
 *  MG.glass.kmno4(ppm)            KMnO₄ 용액 색 {l 밝은 쪽, d 진한 쪽} — 0 ppm(물)·5<10<15 ppm·1,000 ppm(원액 진한 자주)
 *  MG.glass.flask(o)              100 mL 메스플라스크. o = {id, x, y(바닥), s(배율 1 = 1 mm→2 단위, 높이 340), vol(mL), ppm, strat(0~1 섞기 전 층),
 *                                   label('5 ppm'), sub, stopper(0~1), lift(마개 들린 높이), ring(표선 강조 0~1)}
 *  MG.glass.flaskLevelY(o)        그 플라스크의 액면(메니스커스 밑면) 세계 y · flaskMarkY(o) = 표선 세계 y · flaskTopY(o) = 입구 y
 *  MG.glass.beaker(o)             비커 50/250 mL. o = {x, y(바닥), s, cap:50|250, vol, ppm 또는 col{l,d}, label, sub}
 *  MG.glass.pipette(o)            피펫(손 없이 세운 그림). o = {x, y(위 끝), kind:'m2'|'m1'|'m10'|'v1'|'v2'|'v5'|'v10'|'cyl10', ly(액면 y, 없으면 빔), col, label}
 *                                   메스피펫 m* = 눈금 0(위)~용량(아래) · 홀피펫 v* = 배 + 표선 하나 · cyl10 = 메스실린더 10 mL(비교용)
 *  MG.glass.pipY(kind, read)      피펫 안 눈금 읽음(mL, 메스피펫은 위 0) → 피펫 좌표 y. 홀피펫은 read 무시하고 표선 y
 *  MG.glass.PIP                   피펫 치수 {G0 0눈금 y, GL 눈금 길이, L 전체 길이(끝 y), W 바깥 반폭}
 *  MG.glass.filler(o)             필러(코드 그림 — 손 없이 놓인 것). o = {x, y(고무구 가운데), s}
 *  MG.glass.wash(o)               세척병(정제수). o = {x, y(바닥), s, sq(짜기 0~1), rot(도)} · MG.glass.WTIP = 노즐 끝(로컬 좌표, s=1)
 *  MG.glass.pourBeaker(o)         (v2.4) 기울여 붓는 정제수 비커 500 mL · neckDrops(o,k,col) 병목에 묻은 원액 · volOfH(h) 높이 → 부피
 *  MG.glass.rig(id)               손(pf_s/e/d 그림)+필러+피펫 한 덩어리. 돌려주는 값 {svg, set(st), tip(st)}
 *                                   st = {x, y(고무구 가운데), rot, show(0~1), pose:'s'|'e'|'d', kind, ly(피펫 액면 y), col, tag:''|'A'|'S'|'E'}
 *                                   피펫 끝 = 로컬 (0, RIG_TIP). rig.tip(st) → 세계 [x, y]
 *  MG.glass.lens(o)               확대경(눈높이 창). o = {id, x, y, r, mode:'pip'|'flask', kind, read(메니스커스 밑면 읽음 mL), at(창 가운데 읽음),
 *                                   mark(맞출 눈금 mL — 빨간 강조), dmm(flask: 표선 대비 액면 mm, +위), col, eye(-1 위·0 수평·1 아래), title, lx, ly(지시선 끝)}
 *  MG.glass.chip(x, y, text, o)   흰 둥근 사각 라벨(o.size, o.fill, o.ink, o.anchor)
 *  MG.glass.put(el, html)         html 이 바뀐 때만 el.innerHTML 교체
 *  MG.glass.RIG_TIP, MG.glass.INK, MG.glass.LINE
 *  MG.glass.cams(land, port)      (v2 추가) 카메라 표 — 무대가 세로면 port[이름], 아니면 land[이름] 상자를 돌려준다(엔진 수정 없이 세로용 카메라)
 *  MG.glass.portrait()            (v2 추가) 지금 무대가 세로로 긴가(폭 < 높이 × .95)
 *  MG.glass.bandY()               (v2 F 추가) 지금 화면에서 자막 띠가 시작하는 세계 y(엔진 fit 의 band 와 같은 식)
 *  MG.glass.aboveBand(y, f)       (v2 F 추가) y 가 자막 띠 위면 1, 띠에 닿으면 0(경계 f 단위 동안 서서히) — 라벨 불투명도용
 *  rig.set(st) 의 st.gcut         (v2 F 추가 · 선택) 세계 y — 그 아래로 내려간 메스피펫 눈금·숫자는 그리지 않음(보통 bandY())
 *  defs(cgGlass·cgShine·cgWash·cgRub)는 이 파일이 실릴 때 #sv defs 에 한 번 붙인다 → 어느 장면이든 url(#cgGlass) 를 쓸 수 있다.
 */
(function () {
  'use strict';
  var LINE = '#8f97cf', INK = '#34374e', SW = 3.2;
  function r1(v) { return Math.round(v * 10) / 10; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ───────────────────────────── 공통 defs
  var DEFS =
    '<linearGradient id="cgGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".6"/><stop offset=".5" stop-color="#eef0fb" stop-opacity=".22"/><stop offset="1" stop-color="#c9cdef" stop-opacity=".5"/></linearGradient>' +
    '<linearGradient id="cgNeck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f3fd" stop-opacity=".42"/><stop offset=".6" stop-color="#f1f3fd" stop-opacity=".34"/><stop offset="1" stop-color="#f1f3fd" stop-opacity="0"/></linearGradient>' +   // v2.2 목 앞 유리(아래로 갈수록 사라져 끝선이 안 보임)
    '<linearGradient id="cgWash" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f3f5fd"/><stop offset="1" stop-color="#dfe3f6"/></linearGradient>' +
    '<radialGradient id="cgRub" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff8a80"/><stop offset=".55" stop-color="#e0403a"/><stop offset="1" stop-color="#a8221f"/></radialGradient>' +
    '<linearGradient id="cgShine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
  (function inject() {
    var sv = document.getElementById('sv');
    if (sv && sv.querySelector('defs')) sv.querySelector('defs').insertAdjacentHTML('beforeend', DEFS);
  })();

  // ───────────────────────────── 색
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }); }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); }
  var C0 = [226, 239, 250], C15 = [205, 74, 160], C1000 = [86, 14, 82];
  /** KMnO₄ 용액 색. 0 = 물(옅은 하늘), 15 ppm = 선명한 자홍, 1,000 ppm = 진한 자주 */
  function kmno4(ppm) {
    var c;
    if (ppm <= 0) c = C0;
    else if (ppm <= 15) c = mix(C0, C15, Math.pow(ppm / 15, .8));
    else c = mix(C15, C1000, Math.min(1, Math.log(ppm / 15) / Math.log(1000 / 15)));
    return { l: hex(mix(c, [255, 255, 255], .22)), d: hex(mix(c, [40, 10, 50], .12)) };
  }

  function chip(x, y, text, o) {
    o = o || {};
    var fs = o.size || 20, tw = 0, h = fs * 1.7, w;
    String(text).split('').forEach(function (ch) { tw += ch === ' ' ? .28 : ch.charCodeAt(0) > 0x2e7f ? .94 : .6; });   // v2.7 한글은 넓게(글자가 상자 밖으로 나오지 않게)
    w = Math.max(fs * 1.6, tw * fs + fs * 1.1);
    var ax = o.anchor === 'start' ? x : o.anchor === 'end' ? x - w : x - w / 2;
    return '<g class="cg-chip"><rect x="' + r1(ax) + '" y="' + r1(y - h / 2) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + r1(h * .32) + '" fill="' + (o.fill || '#ffffff') + '" stroke="' + (o.stroke || '#c9cdec') + '" stroke-width="2"/>' +
      '<text x="' + r1(ax + w / 2) + '" y="' + r1(y + fs * .36) + '" text-anchor="middle" style="font-size:' + fs + 'px;font-weight:800;fill:' + (o.ink || INK) + '">' + esc(text) + '</text></g>';
  }
  function put(el, html) { if (el && el.__cg !== html) { el.__cg = html; el.innerHTML = html; } }

  // ───────────────────────────── 100 mL 메스플라스크(실물 mm: 높이 170, 몸통 지름 64, 목 안지름 11, 표선 140 mm)
  var FH = 170, F_MARK = 140, F_NECK = 6.5, F_LIP0 = 165;
  function fr(h) {   // 높이 h(mm, 바닥 0)의 바깥 반지름(mm)
    // v2.3(사용자 「병이 중간이 휘었음」) — 높이 34 에서 아래·위 곡선의 폭이 달라(32 ↔ 32.65) 턱이 졌다. 폭·기울기가 이어지게 하고, 어깨 → 목 · 목 → 입구도 매끈하게
    if (h < 34) return 32 * Math.sqrt(Math.max(0, 1 - Math.pow((34 - h) / 48, 2)));
    var t = Math.min(1, (h - 34) / 48), g = Math.pow(1 - t * t, 1.75);          // t = 1(높이 82)에서 목으로 기울기 0 으로 이어짐
    var r = F_NECK + (32 - F_NECK) * g;
    var u = Math.max(0, Math.min(1, (h - (F_LIP0 - 5)) / 6));                    // 입구 벌어짐
    return r + (8.2 - F_NECK) * u * u * (3 - 2 * u);
  }
  // 부피표: 안쪽 반지름(바깥 −1.1 mm)으로 적분해 표선에서 100 mL 가 되게 맞춘다 → vol(mL) ↔ 높이(mm)
  var VT = (function () {
    var t = [0], acc = 0, h;
    for (h = 0; h < FH; h += .5) { var ri = Math.max(0, fr(h + .25) - 1.1); acc += Math.PI * ri * ri * .5; t.push(acc); }
    var k = 100 / t[F_MARK * 2];
    return t.map(function (v) { return v * k; });
  })();
  function hOfVol(v) {
    if (v <= 0) return 0;
    for (var i = 1; i < VT.length; i++) if (VT[i] >= v) return (i - 1 + (v - VT[i - 1]) / (VT[i] - VT[i - 1])) * .5;
    return FH;
  }
  function flaskK(o) { return 2 * (o.s || 1); }
  function profD(K, h0, h1, inset) {   // 윤곽(오른쪽 아래→위, 왼쪽 위→아래) — 단위 = 로컬(바닥 가운데 0,0, 위가 −)
    var R = [], L = [], h;
    for (h = h0; h <= h1 + .001; h += (h > 84 && h < 156 ? 4 : 1)) {
      var r = Math.max(.6, fr(Math.min(h, h1)) - inset);
      R.push(r1(r * K) + ' ' + r1(-Math.min(h, h1) * K)); L.unshift(r1(-r * K) + ' ' + r1(-Math.min(h, h1) * K));
    }
    return { R: R, L: L };
  }
  var FOUT = {};
  function flaskOutline(K) {
    if (FOUT[K]) return FOUT[K];
    var p = profD(K, 0, FH, 0), b = r1(fr(0) * K);
    return (FOUT[K] = 'M' + (-b + 10) + ' 0 Q' + (-b) + ' 0 ' + p.L[p.L.length - 1] + ' L' + p.L.slice().reverse().join(' L').replace(/^/, '') +
      ' L' + p.R.slice().reverse().join(' L') + ' Q' + b + ' 0 ' + (b - 10) + ' 0 Z');
  }
  function liquidD(K, hL, men) {   // 바닥~hL 까지 안쪽 액 모양 + 오목한 메니스커스(가장자리가 men mm 높다)
    if (hL <= .3) return '';
    var p = profD(K, 0, hL, 1.3), top = -hL * K, ri = Math.max(.6, fr(hL) - 1.3) * K, m = Math.min(men, 2.2) * K;
    return 'M' + p.R.join(' L') + ' L' + r1(ri) + ' ' + r1(top - m) + ' Q0 ' + r1(top + m * .9) + ' ' + r1(-ri) + ' ' + r1(top - m) + ' L' + p.L.join(' L') + ' Z';
  }
  function flaskY0(o) { return o.y; }
  function flaskLevelY(o) { return flaskY0(o) - hOfVol(o.vol || 0) * flaskK(o); }
  function flaskMarkY(o) { return flaskY0(o) - F_MARK * flaskK(o); }
  function flaskTopY(o) { return flaskY0(o) - FH * flaskK(o); }

  function flaskLabel(o, K) {   // 「100 mL」 글자 + 이름표(flask · flaskFront 공용)
    var s = '';
    if (o.vlab !== false) s += '<text x="' + r1(-fr(30) * K * .02) + '" y="' + r1(-10 * K) + '" text-anchor="middle" style="font-size:' + r1(5.2 * K) + 'px;font-weight:700;fill:#6e76c8">100 mL</text>';   // o.vlab === false(v2 F 추가) → 「100 mL」 글자 생략
    if (o.label) {
      var ly = -38 * K;
      s += '<rect x="' + r1(-19 * K) + '" y="' + r1(ly - 8 * K) + '" width="' + r1(38 * K) + '" height="' + r1((o.sub ? 18.6 : 12) * K) + '" rx="' + r1(3 * K) + '" fill="#ffffff" fill-opacity=".94" stroke="#c9cdec" stroke-width="2"/>';
      s += '<text x="0" y="' + r1(ly + 1.6 * K) + '" text-anchor="middle" style="font-size:' + r1(7.4 * K) + 'px;font-weight:800;fill:' + INK + '">' + esc(o.label) + '</text>';
      if (o.sub) s += '<text x="0" y="' + r1(ly + 7.8 * K) + '" text-anchor="middle" style="font-size:' + r1(5.3 * K) + 'px;font-weight:700;fill:#565a78">' + esc(o.sub) + '</text>';
    }
    return s;
  }
  // v2.6 기울인 그릇의 액 — 윗면은 늘 수평(뒤집으면 마개까지 액이 차고 빈 곳은 위로 간다)
  function keepLow(P, a, c) {   // 세계 높이 c 아래쪽만 남긴 다각형
    var sn = Math.sin(a), cs = Math.cos(a), out = [];
    P.forEach(function (p, i) {
      var q = P[(i + 1) % P.length], u = p[0] * sn + p[1] * cs, v = q[0] * sn + q[1] * cs;
      if (u >= c) out.push(p);
      if ((u >= c) !== (v >= c)) { var t = (c - u) / (v - u); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    return out;
  }
  function polyD(P) { return P.length > 2 ? 'M' + P.map(function (p) { return r1(p[0]) + ' ' + r1(p[1]); }).join(' L') + ' Z' : ''; }
  var TS = null;
  function flaskTiltD(K, deg, vol) {
    var h, x, r, a = deg * Math.PI / 180, sn = Math.sin(a), cs = Math.cos(a);
    if (!TS) { TS = { p: [], w: 0, in: [] }; for (h = 1; h < FH; h += 2) { r = fr(h) - 1.3; for (x = -r + 1; x <= r; x += 2) { TS.p.push([x, -h]); TS.w += Math.abs(x); } }
      var R = [], L = []; for (h = .8; h <= FH - 1; h += (h > 84 && h < 156 ? 4 : 1)) { r = fr(h) - 1.3; R.push([r, -h]); L.unshift([-r, -h]); } TS.in = R.concat(L); }
    var a1 = TS.p.map(function (p) { return [p[0] * sn + p[1] * cs, Math.abs(p[0])]; }).sort(function (m, n) { return n[0] - m[0]; });
    var want = Math.min(1, vol / VT[VT.length - 1]) * TS.w, s = 0, i = 0;
    while (i < a1.length - 1 && s < want) s += a1[i++][1];
    return polyD(keepLow(TS.in, a, a1[i][0]).map(function (p) { return [p[0] * K, p[1] * K]; }));
  }
  /** 볼록한 그릇(다각형 P) 안에 f(0~1)만큼 찬 액 — deg 만큼 기울였을 때의 모양 */
  function tiltPoly(P, deg, f) {
    var a = deg * Math.PI / 180, area = function (Q) { var s = 0; Q.forEach(function (p, i) { var q = Q[(i + 1) % Q.length]; s += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(s) / 2; };
    if (f < .01) return '';
    var ys = P.map(function (p) { return p[0] * Math.sin(a) + p[1] * Math.cos(a); }), lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys), want = area(P) * Math.min(1, f);
    for (var n = 0; n < 16; n++) { var m = (lo + hi) / 2; if (area(keepLow(P, a, m)) > want) lo = m; else hi = m; }
    return polyD(keepLow(P, a, (lo + hi) / 2));
  }
  function flask(o) {
    var K = flaskK(o), id = o.id || 'f', c = kmno4(o.ppm || 0), hL = hOfVol(o.vol || 0), st = Math.max(0, Math.min(1, o.strat || 0));
    var s = '<g transform="translate(' + r1(o.x) + ' ' + r1(o.y) + ')">';
    s += '<ellipse cx="0" cy="4" rx="' + r1(fr(0) * K * 1.05) + '" ry="' + r1(5 * K / 2) + '" fill="#3d4280" opacity=".08"/>';
    if (hL > .3) {
      var fill = c.l;
      if (st > .01) {   // 섞기 전: 위는 거의 물, 아래로 갈수록 진함
        var w = kmno4(0), dk = kmno4((o.ppm || 0) * (1 + 2.5 * st));
        s += '<defs><linearGradient id="' + id + 'G" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + hex(mix(hexRGB(c.l), hexRGB(w.l), st * .9)) + '"/><stop offset="' + r1(.55 - .25 * st) + '" stop-color="' + c.l + '"/><stop offset="1" stop-color="' + dk.d + '"/></linearGradient></defs>';
        fill = 'url(#' + id + 'G)';
      }
      s += '<path d="' + (o.tilt ? flaskTiltD(K, o.tilt, o.vol) : liquidD(K, hL, hL > 70 ? 1.6 : 1)) + '" fill="' + fill + '" opacity=".93"/>';
      var ab = o.tilt ? Math.max(0, Math.min(1, (Math.abs(o.tilt) - 100) / 60)) : 0;   // v2.9 거꾸로 서면 목의 공기가 바닥(위)으로 올라간 방울
      if (ab > .01 && hL > 120) s += '<ellipse cx="0" cy="' + r1(-7 * K) + '" rx="' + r1(fr(7) * K * .62) + '" ry="' + r1(4.2 * K) + '" fill="#ffffff" opacity="' + r1(.85 * ab) + '"/>';
    }
    s += '<path d="' + flaskOutline(K) + '" fill="url(#cgGlass)" stroke="' + LINE + '" stroke-width="' + SW + '" stroke-linejoin="round"/>';
    // v2.2 입구를 둥근 구멍(타원 테)으로 — 윤곽의 윗변 직선을 덮는다. 앞쪽 테(아래 반원)는 피펫이 들어갈 때 flaskFront 가 피펫 앞에 다시 그린다
    s += '<ellipse cx="0" cy="' + r1(-FH * K) + '" rx="' + r1(8.2 * K - SW / 2) + '" ry="' + r1(2.2 * K) + '" fill="#e9ecf9" stroke="' + LINE + '" stroke-width="' + SW + '"/>';
    // 하이라이트
    s += '<path d="M' + r1(-fr(30) * K * .72) + ' ' + r1(-14 * K) + ' Q' + r1(-fr(30) * K * .86) + ' ' + r1(-34 * K) + ' ' + r1(-fr(50) * K * .7) + ' ' + r1(-54 * K) + '" fill="none" stroke="#fff" stroke-width="' + r1(3.2 * K / 2) + '" stroke-linecap="round" opacity=".85"/>';
    s += '<path d="M' + r1(-F_NECK * K * .45) + ' ' + r1(-80 * K) + ' V' + r1(-128 * K) + '" stroke="#fff" stroke-width="' + r1(1.6 * K / 2 + 1) + '" stroke-linecap="round" opacity=".8"/>';
    // 표선(목을 한 바퀴 두른 가는 선) + 강조
    var my = r1(-F_MARK * K), nx = r1((F_NECK + .3) * K);
    if (o.ring) s += '<rect x="' + r1(-nx - 14) + '" y="' + r1(my - 9) + '" width="' + r1(2 * nx + 28) + '" height="18" rx="9" fill="#ffd84d" opacity="' + r1(o.ring * .55) + '"/>';
    s += '<path d="M' + (-nx) + ' ' + my + ' H' + nx + '" stroke="' + INK + '" stroke-width="2.4"/>';
    s += flaskLabel(o, K);
    // 마개(흰 플라스틱, 들림 lift)
    var sp = o.stopper == null ? 0 : o.stopper;
    if (sp > .01) {
      var ty = -FH * K - (o.lift || 0) * K, sw = 9.5 * K;
      s += '<g opacity="' + r1(sp) + '"><path d="M' + r1(-F_NECK * K + 1) + ' ' + r1(ty + 9 * K) + ' L' + r1(-sw / 2) + ' ' + r1(ty - 1 * K) + ' L' + r1(-sw / 2 - 2 * K) + ' ' + r1(ty - 2 * K) + ' L' + r1(-sw / 2 - 2 * K) + ' ' + r1(ty - 12 * K) +
        ' Q' + r1(-sw / 2 - 2 * K) + ' ' + r1(ty - 14 * K) + ' ' + r1(-sw / 2) + ' ' + r1(ty - 14 * K) + ' L' + r1(sw / 2) + ' ' + r1(ty - 14 * K) + ' Q' + r1(sw / 2 + 2 * K) + ' ' + r1(ty - 14 * K) + ' ' + r1(sw / 2 + 2 * K) + ' ' + r1(ty - 12 * K) +
        ' L' + r1(sw / 2 + 2 * K) + ' ' + r1(ty - 2 * K) + ' L' + r1(sw / 2) + ' ' + r1(ty - 1 * K) + ' L' + r1(F_NECK * K - 1) + ' ' + r1(ty + 9 * K) + ' Z" fill="#f4f5fd" stroke="' + LINE + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M' + r1(-sw / 2 + 2) + ' ' + r1(ty - 8 * K) + ' H' + r1(sw / 2 - 2) + '" stroke="#c9cdec" stroke-width="2"/></g>';
      if (o.press > .01 && o.tilt) {   // v2.9 뒤집을 때 몸통을 감싸 쥔 손(손바닥 + 네 손가락) — 손끝만 떠 보였다
        var hr = fr(40) * K, hs = '<g opacity="' + r1(o.press * Math.min(1, Math.abs(o.tilt) / 20)) + '">';
        hs += '<ellipse cx="' + r1(hr * .98) + '" cy="' + r1(-19 * K) + '" rx="' + r1(11 * K) + '" ry="' + r1(21 * K) + '" fill="#f9cfae" stroke="#b9764c" stroke-width="2.6"/>';
        [-7, -14.5, -22, -29.5].forEach(function (yy, j) {   // v2.9 바닥 쪽을 쥔다 — 이름표를 가리지 않게
          var x0 = -hr * (.18 + .08 * (j % 2)), x1 = hr * 1.02;
          hs += '<rect x="' + r1(x0) + '" y="' + r1(yy * K - 3.6 * K) + '" width="' + r1(x1 - x0) + '" height="' + r1(7.2 * K) + '" rx="' + r1(3.6 * K) + '" fill="#f9cfae" stroke="#b9764c" stroke-width="2.2"/>';
        });
        s += hs + '</g>';
      }
      if (o.press > .01 && o.tilt) {   // v2.9 마개 쪽을 누르는 다른 손(주먹) — 손끝만 떠 보였다
        var fy = ty - 14.5 * K;
        s += '<g opacity="' + r1(o.press * Math.min(1, Math.abs(o.tilt) / 20)) + '"><path d="M' + r1(-15 * K) + ' ' + r1(fy - 6 * K) + ' Q' + r1(-17 * K) + ' ' + r1(fy - 26 * K) + ' 0 ' + r1(fy - 27 * K) + ' Q' + r1(17 * K) + ' ' + r1(fy - 26 * K) + ' ' + r1(15 * K) + ' ' + r1(fy - 6 * K) + ' Q' + r1(10 * K) + ' ' + r1(fy - 1 * K) + ' ' + r1(6 * K) + ' ' + r1(fy - 3 * K) + ' L' + r1(-6 * K) + ' ' + r1(fy - 3 * K) + ' Q' + r1(-10 * K) + ' ' + r1(fy - 1 * K) + ' ' + r1(-15 * K) + ' ' + r1(fy - 6 * K) + ' Z" fill="#f9cfae" stroke="#b9764c" stroke-width="2.6" stroke-linejoin="round"/>' +
          '<path d="M' + r1(-8 * K) + ' ' + r1(fy - 14 * K) + ' Q' + r1(-4 * K) + ' ' + r1(fy - 10 * K) + ' 0 ' + r1(fy - 14 * K) + ' M0 ' + r1(fy - 14 * K) + ' Q' + r1(4 * K) + ' ' + r1(fy - 10 * K) + ' ' + r1(8 * K) + ' ' + r1(fy - 14 * K) + '" fill="none" stroke="#b9764c" stroke-width="2" stroke-linecap="round"/></g>';
      }
      if (o.press > .01) {   // v2.7 마개를 누르는 손가락(병과 함께 돈다)
        var ft = ty - 14.5 * K, fw = 5.4 * K;
        s += '<g opacity="' + r1(o.press) + '"><path d="M' + r1(-fw) + ' ' + r1(ft - 17 * K) + ' V' + r1(ft - fw) + ' Q' + r1(-fw) + ' ' + r1(ft) + ' 0 ' + r1(ft) + ' Q' + r1(fw) + ' ' + r1(ft) + ' ' + r1(fw) + ' ' + r1(ft - fw) + ' V' + r1(ft - 17 * K) + ' Q0 ' + r1(ft - 20 * K) + ' ' + r1(-fw) + ' ' + r1(ft - 17 * K) + ' Z" fill="#f9cfae" stroke="#b9764c" stroke-width="2.6" stroke-linejoin="round"/>' +
          '<path d="M' + r1(-fw * .5) + ' ' + r1(ft - 8 * K) + ' Q0 ' + r1(ft - 9.4 * K) + ' ' + r1(fw * .5) + ' ' + r1(ft - 8 * K) + '" fill="none" stroke="#b9764c" stroke-width="2" stroke-linecap="round"/></g>';
      }
    }
    return s + '</g>';
  }
  // v2.2(사용자 「메스플라스크 병 안으로 들어가야 하는데 밖에서 넣는 것처럼 보임」) — 목 앞 유리 덧그림.
  //   장면이 피펫(손 rig) 그림 다음에 한 겹 더 그린다(피펫보다 앞): 목 유리 채움(cgNeck) + 양쪽 벽 선 + 하이라이트 + 표선 + 입구 앞쪽 테(아래 반원).
  //   → 목 안에 든 피펫 끝이 유리 너머로 비쳐 보이고, 입구 테가 피펫 앞을 지나 "병 안으로 들어간" 것처럼 보인다. o = flask 와 같은 {x, y, s}, o.op(0~1)
  function flaskFront(o) {
    var K = flaskK(o), h0 = 120, p = profD(K, h0, FH, 0), pi = profD(K, h0, FH, 1.1), top = r1(-FH * K), rx = r1(8.2 * K - SW / 2), ry = r1(2.2 * K);
    var my = r1(-F_MARK * K), nx = r1((F_NECK + .3) * K);
    var s = '<g transform="translate(' + r1(o.x) + ' ' + r1(o.y) + ')" opacity="' + r1((o.op == null ? 1 : o.op) * 100) / 100 + '">';
    s += '<path d="M' + pi.R.join(' L') + ' L' + pi.L.join(' L') + ' Z" fill="url(#cgNeck)"/>';
    s += '<path d="M' + p.R.join(' L') + ' M' + p.L.join(' L') + '" fill="none" stroke="' + LINE + '" stroke-width="' + SW + '" stroke-linejoin="round"/>';
    s += '<path d="M' + r1(-F_NECK * K * .45) + ' ' + r1(-h0 * K) + ' V' + r1(-128 * K) + '" stroke="#fff" stroke-width="' + r1(1.6 * K / 2 + 1) + '" stroke-linecap="round" opacity=".8"/>';
    s += '<path d="M' + (-nx) + ' ' + my + ' H' + nx + '" stroke="' + INK + '" stroke-width="2.4"/>';
    s += '<path d="M' + (-rx) + ' ' + top + ' Q0 ' + r1(+top + ry * 2) + ' ' + rx + ' ' + top + '" fill="none" stroke="' + LINE + '" stroke-width="' + SW + '" stroke-linecap="round"/>';
    if (o.label) s += flaskLabel(o, K);   // v2.3 이름표를 물줄기·원액 줄기 앞에 — 줄기가 병 안을 흐르는 것처럼
    return s + '</g>';
  }
  function hexRGB(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }

  // ───────────────────────────── 비커(50 mL: 지름 42, 높이 60 mm · 250 mL: 지름 70, 높이 95 mm)
  function beaker(o) {
    var K = 2 * (o.s || 1), cap = o.cap || 50, R = (cap >= 250 ? 35 : 21) * K, H = (cap >= 250 ? 95 : 60) * K;
    var c = o.col || kmno4(o.ppm || 0), vol = Math.max(0, Math.min(cap * 1.1, o.vol || 0));
    var hL = vol * 1000 / (Math.PI * Math.pow(R / K - 1.2, 2)) * K;
    var s = '<g transform="translate(' + r1(o.x) + ' ' + r1(o.y) + ')">';
    s += '<ellipse cx="0" cy="4" rx="' + r1(R * 1.02) + '" ry="' + r1(3 * K) + '" fill="#3d4280" opacity=".08"/>';
    if (hL > 1) s += '<path d="M' + r1(-R + 3) + ' ' + r1(-hL) + ' Q0 ' + r1(-hL + 4) + ' ' + r1(R - 3) + ' ' + r1(-hL) + ' L' + r1(R - 3) + ' -8 Q' + r1(R - 3) + ' -3 ' + r1(R - 8) + ' -3 L' + r1(-R + 8) + ' -3 Q' + r1(-R + 3) + ' -3 ' + r1(-R + 3) + ' -8 Z" fill="' + c.l + '" opacity=".92"/>';
    s += '<path d="M' + r1(-R - 6) + ' ' + r1(-H - 4) + ' Q' + r1(-R) + ' ' + r1(-H) + ' ' + r1(-R) + ' ' + r1(-H + 8) + ' L' + r1(-R) + ' -10 Q' + r1(-R) + ' 0 ' + r1(-R + 10) + ' 0 L' + r1(R - 10) + ' 0 Q' + r1(R) + ' 0 ' + r1(R) + ' -10 L' + r1(R) + ' ' + r1(-H) + '" fill="url(#cgGlass)" stroke="' + LINE + '" stroke-width="' + SW + '" stroke-linecap="round" stroke-linejoin="round"/>';
    if (hL > 1 && (o.ppm || 0) >= 300) s += '<path d="M' + r1(-R + 4) + ' ' + r1(-hL + 1) + ' Q0 ' + r1(-hL + 5) + ' ' + r1(R - 4) + ' ' + r1(-hL + 1) + ' V-9 Q' + r1(R - 4) + ' -4 ' + r1(R - 9) + ' -4 H' + r1(-R + 9) + ' Q' + r1(-R + 4) + ' -4 ' + r1(-R + 4) + ' -9 Z" fill="' + c.d + '" opacity=".72"/>';   // v2.7 진한 원액: 넓은 비커에서는 피펫 속보다 옅어 보이지 않게
    s += '<path d="M' + r1(-R + 9) + ' ' + r1(-H * .82) + ' V' + r1(-H * .25) + '" stroke="#fff" stroke-width="' + r1(K * 2.4) + '" stroke-linecap="round" opacity=".85"/>';
    var n = cap >= 250 ? 5 : 5;   // 눈금(대략 — 비커는 정확한 부피 기구가 아님)
    for (var i = 1; i <= n - 1; i++) {
      var gy = -(cap * i / n) * 1000 / (Math.PI * Math.pow(R / K - 1.2, 2)) * K;
      if (-gy > H * .92) break;
      var sm = cap < 250; s += '<path d="M' + r1(R * (sm ? .1 : .35)) + ' ' + r1(gy) + ' H' + r1(R * (sm ? .36 : .62)) + '" stroke="' + LINE + '" stroke-width="2"/>';
      if (i % 2 === 0) s += '<text x="' + r1(R * (sm ? .42 : .66)) + '" y="' + r1(gy + 5) + '" style="font-size:' + r1(Math.max(11, K * 5)) + 'px;font-weight:700;fill:#6e76c8">' + Math.round(cap * i / n) + '</text>';
    }
    if (o.label) s += chip(0, -H * .5 + (o.sub ? -10 : 0), o.label, { size: o.lsize || Math.max(16, Math.min(26, K * 7)) });
    if (o.sub) s += '<text x="0" y="' + r1(-H * .5 + (o.lsize || 20) * 1.35) + '" text-anchor="middle" style="font-size:' + r1((o.lsize || 20) * .78) + 'px;font-weight:700;fill:#666a85">' + esc(o.sub) + '</text>';
    s += '<text x="' + r1(-R + 12) + '" y="-14" style="font-size:' + r1(Math.max(11, K * 4.4)) + 'px;font-weight:700;fill:#8f97cf">' + cap + ' mL</text>';
    return s + '</g>';
  }

  // ───────────────────────────── v2.4 붓는 비커(정제수 500 mL: 지름 86, 높이 120 mm) — 사용자 「세척병으로 처음부터 넣지 않음 · 비커로 붓고 병목부터 세척병」
  //   기울여도 물 윗면은 늘 수평. o = {sx, sy(주둥이 끝 세계 좌표), k(기울임 0~1 — 1 이면 물이 주둥이에 딱 닿는 각도), vol(mL), s}
  function pbDim(s) { var K = 2 * (s || .85), R = 43 * K, H = 120 * K; return { K: K, R: R, H: H, w: 2 * R - 6, q: Math.PI * 41.8 * 41.8 * 120 / 1000 }; }
  function pourDeg(vol, s) {   // 물이 주둥이(왼쪽 위)에 닿는 기울기(도)
    var d = pbDim(s), f = Math.max(.02, Math.min(.98, vol / d.q)), t = (1 - f) * 2 * d.H / d.w;
    if (d.w * t > d.H) t = d.H / (2 * d.w * f);
    return Math.atan(t) * 180 / Math.PI;
  }
  function pourBeaker(o) {
    var d = pbDim(o.s), R = d.R, H = d.H, K = d.K, deg = -(o.k || 0) * pourDeg(o.vol, o.s), a = deg * Math.PI / 180, sn = Math.sin(a), cs = Math.cos(a);
    var lx = -R - 6, ly = -H - 4, X = o.sx - (lx * cs - ly * sn), Y = o.sy - (lx * sn + ly * cs);
    var box = [[-R + 3, -H], [R - 3, -H], [R - 3, -3], [-R + 3, -3]], wy = function (p) { return p[0] * sn + p[1] * cs; };
    function cut(c) {   // 세계 높이 c 아래쪽만 남긴 물 모양
      var out = [];
      box.forEach(function (p, i) {
        var q = box[(i + 1) % 4], u = wy(p), v = wy(q);
        if (u >= c) out.push(p);
        if ((u >= c) !== (v >= c)) { var t = (c - u) / (v - u); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      });
      return out;
    }
    function area(P) { var s = 0; P.forEach(function (p, i) { var q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(s) / 2; }
    var ys = box.map(wy), lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys), want = d.w * (H - 3) * Math.max(0, Math.min(1, o.vol / d.q)), n = 0;
    while (n++ < 18) { var m = (lo + hi) / 2; if (area(cut(m)) > want) lo = m; else hi = m; }
    var W = cut((lo + hi) / 2), c = kmno4(0), s = '<g transform="translate(' + r1(X) + ' ' + r1(Y) + ') rotate(' + r1(deg) + ')">';
    if (W.length > 2) s += '<path d="M' + W.map(function (p) { return r1(p[0]) + ' ' + r1(p[1]); }).join(' L') + ' Z" fill="' + (o.fill || '#cfe6f5') + '" stroke="' + (o.fill || '#8cc6ea') + '" stroke-width="2" stroke-linejoin="round"/>';
    s += '<path d="M' + r1(lx) + ' ' + r1(ly) + ' Q' + r1(-R) + ' ' + r1(-H) + ' ' + r1(-R) + ' ' + r1(-H + 8) + ' L' + r1(-R) + ' -10 Q' + r1(-R) + ' 0 ' + r1(-R + 10) + ' 0 L' + r1(R - 10) + ' 0 Q' + r1(R) + ' 0 ' + r1(R) + ' -10 L' + r1(R) + ' ' + r1(-H) + '" fill="url(#cgGlass)" stroke="' + LINE + '" stroke-width="' + SW + '" stroke-linecap="round" stroke-linejoin="round"/>';
    s += '<path d="M' + r1(-R + 10) + ' ' + r1(-H * .82) + ' V' + r1(-H * .3) + '" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>';
    [100, 200, 300, 400].forEach(function (v) { var gy = -v / d.q * H; s += '<path d="M' + r1(R * .5) + ' ' + r1(gy) + ' H' + r1(R * .8) + '" stroke="' + LINE + '" stroke-width="2"/>'; });
    if (o.plain) return s + '</g>';   // v2.5 이름표·용량 글 없이(폐액 비커 — 좌우를 뒤집어 그릴 때 글이 거울처럼 되지 않게)
    s += '<rect x="-46" y="' + r1(-H * .36) + '" width="80" height="34" rx="9" fill="#fff" stroke="#c9cdec" stroke-width="2"/><text x="-6" y="' + r1(-H * .36 + 24) + '" text-anchor="middle" style="font-size:20px;font-weight:800;fill:' + INK + '">정제수</text>';
    s += '<text x="' + r1(-R + 12) + '" y="-12" style="font-size:13px;font-weight:700;fill:#7a83c4">500 mL</text>';
    return s + '</g>';
  }
  /** 부피(mL) ← 높이(mm). 병목 바로 아래 = volOfH(74) */
  function volOfH(h) { var i = Math.floor(h * 2); return VT[i] + (VT[i + 1] - VT[i]) * (h * 2 - i); }
  /** 병목 안쪽 벽에 묻은 원액 방울(k 1 = 묻어 있음 → 0 = 다 씻겨 내려감). flask 와 같은 {x, y, s} */
  function neckDrops(o, k, col) {
    if (k < .01) return '';
    var K = flaskK(o), xi = (F_NECK - 1.9) * K, s = '<g transform="translate(' + r1(o.x) + ' ' + r1(o.y) + ')" fill="' + (col || kmno4(1000)).d + '" opacity="' + r1(Math.min(1, k * 1.4) * 10) / 10 + '">';
    [[-1, 152, 5], [-1, 131, 7], [-1, 113, 4], [1, 123, 4.5], [1, 98, 4], [-1, 94, 5]].forEach(function (d) {
      var h = d[1] - (1 - k) * 34, l = d[2] * K * (1 + (1 - k)) / 2;
      s += '<path d="M' + r1(d[0] * xi) + ' ' + r1(-h * K - l) + ' q' + r1(1.5 * K) + ' ' + r1(l * 1.5) + ' 0 ' + r1(l * 1.8) + ' q' + r1(-1.5 * K) + ' ' + r1(-l * .3) + ' 0 ' + r1(-l * 1.8) + ' Z"/>';
    });
    return s + '</g>';
  }

  // ───────────────────────────── 피펫(단위 = 세계 단위, 위 끝 0 · 아래로 +). 손 그림 배율에 맞춘 고정 치수
  var PIP = { G0: 70, GL: 300, L: 455, W: 5.5, TIP: 1.5, T0: 410 };   // T0 = 끝이 가늘어지기 시작
  var KINDS = {
    m1: { m: 1, cap: 1, name: '메스피펫', vol: '1 mL' }, m2: { m: 1, cap: 2, name: '메스피펫', vol: '2 mL' }, m10: { m: 1, cap: 10, name: '메스피펫', vol: '10 mL' },
    v1: { m: 0, cap: 1, name: '홀피펫', vol: '1 mL' }, v2: { m: 0, cap: 2, name: '홀피펫', vol: '2 mL' }, v5: { m: 0, cap: 5, name: '홀피펫', vol: '5 mL' }, v10: { m: 0, cap: 10, name: '홀피펫', vol: '10 mL' },
    cyl10: { m: 2, cap: 10, name: '메스실린더', vol: '10 mL' }
  };
  var V_MARK = 82, V_B0 = 190, V_B1 = 318;   // 홀피펫 표선 · 배 위·아래
  function vBelly(cap) { return cap >= 10 ? 17 : cap >= 5 ? 14 : cap >= 2 ? 10.5 : 8.5; }
  function hwAt(kind, y) {   // 바깥 반폭
    var k = KINDS[kind] || KINDS.m2, W = PIP.W;
    if (y >= PIP.T0) return Math.max(PIP.TIP, W - (W - PIP.TIP) * (y - PIP.T0) / (PIP.L - PIP.T0));
    if (k.m === 0 && y > V_B0 - 14 && y < V_B1 + 14) {
      var B = vBelly(k.cap), a = (y - (V_B0 - 14)) / (V_B1 - V_B0 + 28);
      return W + (B - W) * Math.pow(Math.sin(Math.PI * a), .55);
    }
    return W;
  }
  function pipOutline(kind, ex) {
    var R = [], L = [], y;
    for (y = 0; y < PIP.L; y += (y > V_B0 - 20 && y < V_B1 + 20) ? 6 : 20) { var w = hwAt(kind, y) + ex; R.push(r1(w) + ' ' + y); L.unshift(r1(-w) + ' ' + y); }
    return 'M' + R.join(' L') + ' L' + r1(PIP.TIP + ex) + ' ' + PIP.L + ' L' + r1(-PIP.TIP - ex) + ' ' + PIP.L + ' L' + L.join(' L') + ' Z';
  }
  function pipLiquid(kind, ly) {   // 액면 ly ~ 끝까지(안쪽), 오목한 메니스커스
    if (ly == null || ly >= PIP.L - 2) return '';
    var R = [], L = [], y, y0 = Math.max(4, ly);
    for (y = y0; y < PIP.L; y += 6) { var w = Math.max(.5, hwAt(kind, y) - 1.8); R.push(r1(w) + ' ' + r1(y)); L.unshift(r1(-w) + ' ' + r1(y)); }
    var w0 = Math.max(.5, hwAt(kind, y0) - 1.8);
    return 'M' + r1(-w0) + ' ' + r1(y0 - 2.2) + ' Q0 ' + r1(y0 + 2.6) + ' ' + r1(w0) + ' ' + r1(y0 - 2.2) + ' L' + R.join(' L') + ' L.4 ' + (PIP.L - .5) + ' L-.4 ' + (PIP.L - .5) + ' L' + L.join(' L') + ' Z';
  }
  function pipY(kind, read) { var k = KINDS[kind] || KINDS.m2; return k.m === 0 ? V_MARK : PIP.G0 + read / k.cap * PIP.GL; }
  function pipBody(kind, ly, col, cut) {   // cut(선택 · v2 F): 이 피펫 좌표 y 아래의 눈금·숫자는 그리지 않는다(자막 띠 밑으로 들어가는 글자 없애기)
    var k = KINDS[kind] || KINDS.m2, c = col || kmno4(1000), s = '';
    if (cut == null) cut = 1e9;
    s += '<path d="' + pipOutline(kind, 0) + '" fill="url(#cgGlass)" stroke="' + LINE + '" stroke-width="2.6" stroke-linejoin="round"/>';
    var lq = pipLiquid(kind, ly);
    if (lq) s += '<path d="' + lq + '" fill="' + c.d + '" opacity=".92"/>';
    if (k.m === 1) {   // 메스피펫 눈금: 작은 눈금(1 mL·2 mL = 0.1, 10 mL = 0.5) · 숫자(2 mL = 0.5 마다, 1 mL = 0.2, 10 mL = 1)
      var step = k.cap >= 10 ? .5 : .1, lab = k.cap >= 10 ? 1 : k.cap >= 2 ? .5 : .2, n = Math.round(k.cap / step);
      for (var i = 0; i <= n; i++) {
        var v = i * step, y = r1(pipY(kind, v)), big = Math.abs(v / lab - Math.round(v / lab)) < 1e-6;
        if (y > cut) break;
        s +='<path d="M-5.5 ' + y + ' H' + (big ? 4 : 0) + '" stroke="' + INK + '" stroke-width="' + (big ? 1.6 : 1.1) + '"/>';
        if (big) s += '<text x="9" y="' + r1(+y + 4.2) + '" style="font-size:12px;font-weight:700;fill:' + INK + '">' + (k.cap >= 10 ? v : v.toFixed(1)) + '</text>';
      }
    } else if (k.m === 0) {
      s += '<path d="M-6.5 ' + V_MARK + ' H6.5" stroke="#d64545" stroke-width="2"/>';
      s += '<text x="0" y="' + ((V_B0 + V_B1) / 2 + 5) + '" text-anchor="middle" style="font-size:' + (k.cap >= 5 ? 13 : 10) + 'px;font-weight:800;fill:' + INK + '">' + k.cap + '</text>';
    }
    s += '<path d="M-2.4 8 V' + (k.m === 0 ? V_B0 - 16 : PIP.T0 - 30) + '" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>';
    return s;
  }
  function cylinder10(ly, col) {   // 메스실린더 10 mL(비교용 · 세운 그림): 위 0, 아래 455, 눈금 큰 칸 1 mL
    var s = '', c = col || kmno4(0);
    s += '<path d="M-17 6 Q-22 0 -16 0 L16 0 Q22 0 17 6 L15 6 L15 405 L-15 405 L-15 6 Z" fill="url(#cgGlass)" stroke="' + LINE + '" stroke-width="2.8" stroke-linejoin="round"/>';
    s += '<path d="M-38 455 L38 455 L30 405 L-30 405 Z" fill="url(#cgGlass)" stroke="' + LINE + '" stroke-width="2.8" stroke-linejoin="round"/>';
    if (ly != null && ly < 400) s += '<path d="M-13 ' + ly + ' Q0 ' + (ly + 5) + ' 13 ' + ly + ' V403 H-13 Z" fill="' + c.l + '" opacity=".9"/>';
    for (var i = 0; i <= 10; i++) { var y = 400 - i * 34; s += '<path d="M-15 ' + y + ' H' + (i % 5 === 0 ? -5 : -8) + '" stroke="' + INK + '" stroke-width="1.4"/>' + (i % 2 === 0 && i ? '<text x="-2" y="' + (y + 4) + '" style="font-size:11px;font-weight:700;fill:' + INK + '">' + i + '</text>' : ''); }
    return s;
  }
  function pipette(o) {
    var k = KINDS[o.kind] || KINDS.m2, s = '<g transform="translate(' + r1(o.x) + ' ' + r1(o.y) + ')">';
    s += k.m === 2 ? cylinder10(o.ly, o.col) : pipBody(o.kind, o.ly, o.col);
    if (o.label !== false) {
      s += '<g transform="translate(0 ' + (PIP.L + 48) + ')"><rect x="-58" y="-34" width="116" height="68" rx="14" fill="#fff" stroke="#c9cdec" stroke-width="2.4" filter="url(#fShS)"/>' +
        '<text x="0" y="-5" text-anchor="middle" style="font-size:22px;font-weight:800;fill:' + INK + '">' + k.name + '</text>' +
        '<text x="0" y="22" text-anchor="middle" style="font-size:20px;font-weight:800;fill:#4f57a8">' + k.vol + '</text></g>';
    }
    return s + '</g>';
  }

  // ───────────────────────────── 필러(코드 그림 — 손 없이 놓였을 때)
  function filler(o) {
    var k = o.s || 1, s = '<g transform="translate(' + r1(o.x) + ' ' + r1(o.y) + ') scale(' + k + ')">';
    s += '<rect x="-8" y="-82" width="16" height="44" rx="4" fill="url(#cgRub)" stroke="#7d1d1b" stroke-width="1.6"/>';
    s += '<circle r="40" fill="url(#cgRub)" stroke="#7d1d1b" stroke-width="1.8"/>';
    s += '<rect x="-11" y="34" width="22" height="22" rx="4" fill="url(#cgRub)" stroke="#7d1d1b" stroke-width="1.6"/>';
    s += '<rect x="-7" y="54" width="14" height="190" rx="4" fill="url(#cgRub)" stroke="#7d1d1b" stroke-width="1.6"/>';
    s += '<rect x="-56" y="104" width="50" height="14" rx="5" fill="url(#cgRub)" stroke="#7d1d1b" stroke-width="1.6"/><circle cx="-60" cy="111" r="10" fill="url(#cgRub)" stroke="#7d1d1b" stroke-width="1.6"/>';
    [['A', 0, -66], ['S', 0, 112], ['E', -32, 111]].forEach(function (v) { s += '<text x="' + v[1] + '" y="' + (v[2] + 5) + '" text-anchor="middle" style="font-size:14px;font-weight:800;fill:#fff">' + v[0] + '</text>'; });
    s += '<ellipse cx="-14" cy="-14" rx="9" ry="13" fill="#fff" opacity=".35"/>';
    return s + '</g>';
  }

  // ───────────────────────────── 세척병(500 mL, 바닥 가운데 원점, s=1 → 높이 약 400)
  var WTIP = [-150, -452];
  function wash(o) {
    var k = o.s || 1, q = o.sq || 0, bx = 78 - q * 10;
    var s = '<g transform="translate(' + r1(o.x) + ' ' + r1(o.y) + ') rotate(' + r1(o.rot || 0) + ') scale(' + k + ')">';
    s += '<path d="M' + (-bx) + ' -14 Q' + (-bx) + ' 0 ' + (-bx + 14) + ' 0 L' + (bx - 14) + ' 0 Q' + bx + ' 0 ' + bx + ' -14 L' + bx + ' -220 Q' + (bx + q * 6) + ' -250 ' + (56) + ' -282 L44 -300 L-44 -300 L-56 -282 Q' + (-bx - q * 6) + ' -250 ' + (-bx) + ' -220 Z" fill="url(#cgWash)" stroke="' + LINE + '" stroke-width="3.2" stroke-linejoin="round"/>';
    s += '<path d="M' + (-bx) + ' -150 H' + bx + ' V-14 Q' + bx + ' 0 ' + (bx - 14) + ' 0 L' + (-bx + 14) + ' 0 Q' + (-bx) + ' 0 ' + (-bx) + ' -14 Z" fill="#cfe7f6" opacity=".55"/>';
    s += '<rect x="-48" y="-334" width="96" height="40" rx="8" fill="#5b8fd6" stroke="#3d5f9c" stroke-width="2.4"/>';
    s += '<path d="M0 -334 L0 -380 Q0 -420 -40 -432 L-150 -452" fill="none" stroke="#e9ecfa" stroke-width="12" stroke-linecap="round"/>';
    s += '<path d="M0 -334 L0 -380 Q0 -420 -40 -432 L-150 -452" fill="none" stroke="' + LINE + '" stroke-width="2" stroke-linecap="round" opacity=".7"/>';
    s += '<path d="M' + (-bx + 18) + ' -200 V-40" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".85"/>';
    s += '<rect x="-52" y="-116" width="104" height="40" rx="10" fill="#fff" stroke="#c9cdec" stroke-width="2"/><text x="0" y="-88" text-anchor="middle" style="font-size:22px;font-weight:800;fill:' + INK + '">정제수</text>';
    return s + '</g>';
  }

  // ───────────────────────────── 손 + 필러 + 피펫(손 그림 pf_s·pf_e·pf_d — 환경기능사 앱 reagent.js 와 같은 그림·같은 맞춤 방식)
  //  그림 실측(img/hands/pf_poses.json): 926×1698 px · 고무구 가운데 (462, 180.5) · 반지름 82 px · 결속부(필러 아래 끝) y 682.5 px
  var POSE = { w: 926, h: 1698, cx: 462, cy: 180.5, r: 82, jy: 682.5 };
  var RF = 40 / POSE.r;                                  // 고무구 반지름 40 단위
  var JOINT = Math.round((POSE.jy - POSE.cy) * RF);      // 245 — 피펫 위 끝이 물리는 곳
  var RIG_TIP = JOINT + PIP.L;                           // 700
  var VALVE = { A: [0, (52 - POSE.cy) * RF], S: [(412 - POSE.cx) * RF, (405 - POSE.cy) * RF], E: [(352 - POSE.cx) * RF, (398 - POSE.cy) * RF] };
  var TAGT = { A: 'A 누르고 짜기', S: 'S 누르기', E: 'E 누르기' };
  function rig(id) {
    var s = '<g id="' + id + '" style="display:none"><g id="' + id + 'R">';
    ['s', 'e', 'd'].forEach(function (k) {
      s += '<image id="' + id + 'I' + k + '" href="img/hands/pf_' + k + '.png" x="' + r1(-POSE.cx * RF) + '" y="' + r1(-POSE.cy * RF) + '" width="' + r1(POSE.w * RF) + '" height="' + r1(POSE.h * RF) + '" opacity="' + (k === 's' ? 1 : 0) + '"/>';
    });
    s += '<g id="' + id + 'P" transform="translate(0 ' + JOINT + ')"></g>';
    s += '<g id="' + id + 'Sq" opacity="0" fill="none" stroke="#4f57a8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M-74 0 H-50 M-58 -8 L-50 0 L-58 8"/><path d="M74 0 H50 M58 -8 L50 0 L58 8"/></g>';
    s += '</g><g id="' + id + 'T"></g></g>';
    var pw = { s: 1, e: 0, d: 0 }, last = 0;
    function set(st) {
      var g = document.getElementById(id);
      if (!g) return;
      var vis = Math.max(0, Math.min(1, st.show == null ? 1 : st.show));
      g.style.display = vis > .01 ? '' : 'none'; g.setAttribute('opacity', r1(vis * 100) / 100);
      document.getElementById(id + 'R').setAttribute('transform', 'translate(' + r1(st.x) + ' ' + r1(st.y) + ') rotate(' + r1(st.rot || 0) + ')');
      var now = performance.now(), k = Math.min(1, (now - (last || now)) / 1000 * 9 + (last ? 0 : 1)); last = now;
      var want = st.pose || 's';
      ['s', 'e', 'd'].forEach(function (n) { pw[n] += ((n === want ? 1 : 0) - pw[n]) * k; document.getElementById(id + 'I' + n).setAttribute('opacity', Math.round(pw[n] * 100) / 100); });
      // st.gcut(선택 · v2 F) = 세계 y — 그 아래로 내려간 눈금·숫자는 숨김(곧게 세운 때만). 보통 MG.glass.bandY() 를 넘긴다
      var cut = st.gcut != null && !st.rot ? st.gcut - st.y - JOINT : null;
      put(document.getElementById(id + 'P'), pipBody(st.kind || 'm2', st.ly, st.col, cut));
      document.getElementById(id + 'Sq').setAttribute('opacity', st.tag === 'A' ? 1 : 0);
      var t = '';
      if (st.tag && VALVE[st.tag] && !st.rot) {
        var v = VALVE[st.tag], vx = st.x + v[0], vy = st.y + v[1], tx = st.x - 88, ty = vy - (st.tag === 'S' ? -34 : st.tag === 'E' ? 30 : 0);
        t = '<circle cx="' + r1(vx) + '" cy="' + r1(vy) + '" r="13" fill="none" stroke="#4f57a8" stroke-width="3.2"/>' +
          '<path d="M' + r1(vx - 14) + ' ' + r1(vy) + ' L' + r1(tx + 6) + ' ' + r1(ty) + '" stroke="#4f57a8" stroke-width="2.6" fill="none"/>' + chip(tx, ty, TAGT[st.tag], { size: 19, anchor: 'end', ink: '#3b4190' });
      }
      put(document.getElementById(id + 'T'), t);
    }
    function tip(st) { var a = (st.rot || 0) * Math.PI / 180; return [st.x - Math.sin(a) * RIG_TIP, st.y + Math.cos(a) * RIG_TIP]; }
    return { svg: s, set: set, tip: tip };
  }

  // ───────────────────────────── 확대경(눈높이 창)
  function lens(o) {
    var id = o.id || 'lens', r = o.r || 120, c = o.col || kmno4(1000), s = '<g>';
    var eye = o.eye || 0;
    if (o.lx != null) s += '<path d="M' + r1(o.lx) + ' ' + r1(o.ly) + ' L' + r1(o.x) + ' ' + r1(o.y) + '" stroke="#6e76c8" stroke-width="2.6" stroke-dasharray="7 6"/><circle cx="' + r1(o.lx) + '" cy="' + r1(o.ly) + '" r="16" fill="none" stroke="#6e76c8" stroke-width="2.6"/>';
    s += '<g transform="translate(' + r1(o.x) + ' ' + r1(o.y) + ')"><defs><clipPath id="' + id + 'C"><circle r="' + r + '"/></clipPath></defs>';
    s += '<circle r="' + (r + 4) + '" fill="#fff" stroke="#6e76c8" stroke-width="7" filter="url(#fShS)"/><g clip-path="url(#' + id + 'C)"><rect x="' + (-r) + '" y="' + (-r) + '" width="' + 2 * r + '" height="' + 2 * r + '" fill="#f6f7ff"/>';
    var tw = o.mode === 'flask' ? 52 : 34, my;   // 관 안쪽 반폭(확대)
    if (o.mode === 'flask') {
      var Z = 9, dy = -(o.dmm || 0) * Z - 11;     // 표선 = 창 가운데(y 0) · 메니스커스 밑면(가장자리보다 11 아래)이 dmm 높이
      my = dy;
      s += '<path d="M' + (-tw) + ' ' + r1(dy) + ' Q0 ' + r1(dy + 22) + ' ' + tw + ' ' + r1(dy) + ' V' + (r + 4) + ' H' + (-tw) + ' Z" fill="' + c.l + '"/>';
      s += '<path d="M' + (-tw) + ' ' + r1(dy) + ' Q0 ' + r1(dy + 22) + ' ' + tw + ' ' + r1(dy) + '" fill="none" stroke="' + c.d + '" stroke-width="3.5"/>';
      s += '<path d="M' + (-tw - 9) + ' 0 H' + (tw + 9) + '" stroke="' + INK + '" stroke-width="4"/>';
      s += '<text x="' + (tw + 14) + '" y="-8" style="font-size:17px;font-weight:800;fill:' + INK + '">표선</text>';
      my = dy + 11;   // 메니스커스 밑면
    } else {
      var k = KINDS[o.kind] || KINDS.m2, Zm = 3.2, per = PIP.GL / k.cap * Zm, at = o.at == null ? (o.mark || 0) : o.at;
      if (k.m === 1 && o.read != null) { var sp = .6 * r / per; at = Math.max(o.read - sp, Math.min(o.read + sp, at)); }   // v2.6 액면이 창 밖이면 창이 액면을 따라간다 — 피펫과 확대경이 같은 높이를 보인다
      var yv = function (v) { return (v - at) * per; };
      var yl = yv(o.read == null ? 99 : o.read);
      if (k.m === 0) yl = (o.read == null ? 99 : o.read) * Zm;   // 홀피펫: read = 표선 대비 액면(단위, +아래)
      if (yl < r + 10) {
        s += '<path d="M' + (-tw) + ' ' + r1(yl - 12) + ' Q0 ' + r1(yl + 12) + ' ' + tw + ' ' + r1(yl - 12) + ' V' + (r + 4) + ' H' + (-tw) + ' Z" fill="' + c.d + '" opacity=".9"/>';
        s += '<path d="M' + (-tw) + ' ' + r1(yl - 12) + ' Q0 ' + r1(yl + 12) + ' ' + tw + ' ' + r1(yl - 12) + '" fill="none" stroke="' + c.d + '" stroke-width="3"/>';
      }
      my = yl;
      if (k.m === 0) {
        s += '<path d="M' + (-tw - 10) + ' 0 H' + (tw + 10) + '" stroke="#d64545" stroke-width="3.6"/><text x="' + (tw + 16) + '" y="6" style="font-size:17px;font-weight:800;fill:' + INK + '">표선</text>';
      } else {
        var st = k.cap >= 10 ? .1 : .02, i0 = Math.ceil((at - r / per) / st), i1 = Math.floor((at + r / per) / st);
        for (var i = i0; i <= i1; i++) {
          var v = i * st; if (v < -1e-6 || v > k.cap + 1e-6) continue;
          var y = r1(yv(v)), q10 = Math.abs(v * 10 - Math.round(v * 10)) < 1e-6, half = Math.abs(v * 20 - Math.round(v * 20)) < 1e-6;
          var hot = o.mark != null && Math.abs(v - o.mark) < 1e-6;
          s += '<path d="M' + (-tw - 2) + ' ' + y + ' H' + (q10 ? 18 : half ? 4 : -10) + '" stroke="' + (hot ? '#d64545' : INK) + '" stroke-width="' + (hot ? 3.4 : q10 ? 2.6 : 1.8) + '"/>';
          if (q10 && (k.cap < 10 || Math.abs(v - Math.round(v)) < 1e-6 || hot)) s += '<text x="' + (tw + 10) + '" y="' + r1(+y + 7) + '" style="font-size:' + (hot ? 21 : 18) + 'px;font-weight:800;fill:' + (hot ? '#c0392b' : INK) + '">' + (k.cap >= 10 ? v.toFixed(0) : v.toFixed(1)) + '</text>';
        }
      }
    }
    s += '<path d="M' + (-tw) + ' ' + (-r - 6) + ' V' + (r + 6) + ' M' + tw + ' ' + (-r - 6) + ' V' + (r + 6) + '" stroke="' + LINE + '" stroke-width="6"/>';
    // 눈 + 시선(눈이 수평이면 초록 실선, 아니면 빨간 점선)
    if (o.eye != null) {
      // v2.4 보는 높이: 플라스크 = 늘 표선(0) · 피펫 = 액면(창 밖이면 창 안 끝으로) — 액면이 창 밖일 때 시선이 비스듬해지던 것 수정
      var tg = o.mode === 'flask' ? 0 : Math.max(-r * .66, Math.min(r * .66, my));
      var ex = -r + 30, ey = Math.max(-r * .74, Math.min(r * .74, tg + eye * 70)), good = Math.abs(eye) < .12, col = good ? '#2c7a5b' : '#c0505a';
      s += '<path d="M' + (ex + 20) + ' ' + r1(ey) + ' L' + (tw + 6) + ' ' + r1(tg) + '" stroke="' + col + '" stroke-width="2.6" stroke-dasharray="' + (good ? '0' : '7 6') + '"/>';
      s += '<g transform="translate(' + ex + ' ' + r1(ey) + ') rotate(' + r1(Math.atan2(tg - ey, tw + 10) * 180 / Math.PI) + ')"><path d="M-20 0 Q0 -15 20 0 Q0 15 -20 0 Z" fill="#fff" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><circle cx="6" r="7" fill="#4f57a8"/><circle cx="8" r="3" fill="#1a1a1a"/></g>';
    }
    s += '</g>';
    if (o.title) s += '<text y="' + (-r - 18) + '" text-anchor="middle" style="font-size:22px;font-weight:800;fill:#4f57a8;paint-order:stroke;stroke:#fff;stroke-width:6px;stroke-linejoin:round">' + esc(o.title) + '</text>';
    return s + '</g></g>';
  }

  // ───────────────────────────── 세로 화면용 카메라 표(v2 · D 추가)
  // 무대가 세로로 길면(폭 < 높이 × .95) port[이름] 상자를, 아니면 land[이름] 상자를 돌려주는 표. 엔진은 CAM[이름] 을 그때그때 읽으므로
  // (camSet·camTo·resize) 엔진을 고치지 않고 화면 방향에 따라 다른 상자를 쓴다. port 에 없는 이름은 land 를 그대로 쓴다.
  // (v2 F 추가) 지금 화면에서 자막 띠(엔진 fit 의 band)가 시작하는 세계 y — viewBox 와 무대 크기로 계산. 이보다 아래는 자막 흐림 띠 밑이다.
  function bandY() {
    var sv = document.getElementById('sv'), st = document.getElementById('stage'), capT = document.getElementById('capT');
    if (!sv || !st || !st.clientHeight || !sv.viewBox || !sv.viewBox.baseVal || !sv.viewBox.baseVal.height) return 1e9;
    var H = st.clientHeight, fs = capT ? parseFloat(getComputedStyle(capT).fontSize) || 26 : 26, band = fs * 1.5 * 2 + H * .032 + 40, vb = sv.viewBox.baseVal;
    return vb.y + vb.height * (H - band) / H;
  }
  // (v2 F 추가) 자막 띠 위쪽 경계에서 서서히 사라지는 불투명도 — 라벨 아래 끝 y 가 띠에 닿으면 0
  function aboveBand(y, feather) { var f = feather || 30, b = bandY(); return Math.max(0, Math.min(1, (b - y) / f)); }
  // v2.9 화면 옆 가장자리에 걸쳐 잘리는 물건(x0~x1)은 서서히 감춘다 — 조금이라도 잘리면 0
  function edge(x0, x1) {
    var sv = document.getElementById('sv'), vb = sv && sv.viewBox && sv.viewBox.baseVal; if (!vb || !vb.width) return 1;
    return Math.max(0, Math.min(1, Math.min(x0 - vb.x, vb.x + vb.width - x1) / 14));
  }
  function portrait() { var s = document.getElementById('stage'); return !!s && s.clientWidth > 0 && s.clientWidth < s.clientHeight * .95; }
  function cams(land, port) {
    var o = {};
    Object.keys(land).forEach(function (k) {
      Object.defineProperty(o, k, { enumerable: true, get: function () { return port && port[k] && portrait() ? port[k] : land[k]; } });
    });
    return o;
  }

  window.MG = window.MG || {};
  MG.glass = {
    kmno4: kmno4, flask: flask, flaskFront: flaskFront, pourBeaker: pourBeaker, neckDrops: neckDrops, volOfH: volOfH, edge: edge, flaskLevelY: flaskLevelY, flaskMarkY: flaskMarkY, flaskTopY: flaskTopY, hOfVol: hOfVol,
    beaker: beaker, pipette: pipette, pipY: pipY, PIP: PIP, KINDS: KINDS, filler: filler, wash: wash, WTIP: WTIP,
    rig: rig, RIG_TIP: RIG_TIP, JOINT: JOINT, lens: lens, tiltPoly: tiltPoly, chip: chip, bandY: bandY, aboveBand: aboveBand, put: put, esc: esc, INK: INK, LINE: LINE, DEFS: DEFS,
    cams: cams, portrait: portrait
  };
})();
