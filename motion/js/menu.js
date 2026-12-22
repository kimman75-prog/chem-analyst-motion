/* 시작 화면 · 박스 메뉴 · 진행 순서(큐)
 *  원본: menu_mockups/b.html + js/mock.js (확정 시안 B). 엔진과는 window.MGFlow 로만 만난다.
 *   MGFlow.pick(q, scenes)       처음에 열 장면(?run 첫 파트 · 주소 없으면 시작 화면) — 없으면 null
 *   MGFlow.boot(SC, scenes)      장면이 정해진 직후: 시작 화면이면 화면을 세운다
 *   MGFlow.after(SC, demo, sc)   장면이 끝났을 때: 「다음」 단추 정보 {k,t,search,auto} 또는 null
 *  주소: ?run=4,5,7 파트 번호 순서 · ?demo 시연 보기
 *  화학분석기능사판(2026-12-20): 파트 1–9 = 실제 실험만 · 첫 한 번 잠금 없음 · 저장 키 chem_motion_*(지금은 마친 파트 기록만)
 */
(function () {
  'use strict';
  var KEY = 'chem_motion_done';
  var q = new URLSearchParams(location.search);
  var scenes = [];

  var NAMES = { 1: '표준용액', 2: '표선 맞추기', 3: '분광광도계', 4: '셀 준비', 5: '측정·기록', 6: '검량선', 7: '희석', 8: '농도 계산', 9: '정리·제출' };

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function store(v) { try { if (v === undefined) return localStorage.getItem(KEY); localStorage.setItem(KEY, v); } catch (e) { return null; } return null; }
  function unlocked() { return true; }   // 잠금 없음(사용자 결정 2026-12-20)
  function demoOn() { return q.has('demo') && q.get('demo') !== '0'; }
  function hasPart(n) { for (var i = 0; i < scenes.length; i++) if (scenes[i].part === n) return true; return false; }
  function sceneOfPart(n) { for (var i = 0; i < scenes.length; i++) if (scenes[i].part === n) return scenes[i]; return null; }
  function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }

  /** ?run=4,5,7 → [4,5,7] (숫자만, 중복 뺌) */
  function runParts() {
    if (!q.has('run')) return null;
    var out = [];
    q.get('run').split(',').forEach(function (s) { var n = parseInt(s, 10); if (n >= 0 && n <= 9 && out.indexOf(n) < 0) out.push(n); });
    return out;
  }
  /** 큐 주소. at = 지금 차례 파트(없으면 목록의 첫 파트) — 같은 목록을 유지한 채 차례만 옮긴다 */
  function url(parts, demo, at) {
    var s = '?run=' + parts.join(',');
    if (at != null) s += '&at=' + at;
    if (demo) s += '&demo';
    if (q.has('unlock')) s += '&unlock';
    return s;
  }
  function homeUrl() { return q.has('unlock') ? '?unlock' : '?'; }

  // ───────────────────────────── 엔진 연결
  function pick(qq, list) {
    scenes = list;
    var r = runParts();
    if (r) {
      var at = parseInt(qq.get('at'), 10);
      if (r.indexOf(at) >= 0 && sceneOfPart(at)) return sceneOfPart(at);
      for (var i = 0; i < r.length; i++) { var s = sceneOfPart(r[i]); if (s) return s; }
    }
    if (qq.has('step') || qq.has('scene')) return null;
    return sceneOfPart(0);
  }

  function after(SC, demo, list) {
    scenes = list;
    try { var d = JSON.parse(store() || '[]'); if (d.indexOf(SC.part) < 0) { d.push(SC.part); store(JSON.stringify(d)); } } catch (e) { /* 저장 못 해도 진행 */ }
    var r = runParts();
    if (!r) return null;
    var live = r.filter(hasPart), i = live.indexOf(SC.part);
    if (i < 0) return null;
    if (i + 1 < live.length) {
      var n = live[i + 1];
      return { k: String(n), t: (NAMES[n] || sceneOfPart(n).brand) + ' · 다음 파트', search: url(r, demo, n), auto: demo, name: NAMES[n] || '' };
    }
    return { k: '←', t: '처음으로', search: homeUrl(), auto: demo, last: true };
  }

  // ───────────────────────────── 박스 그림(예시 b.html 의 SVG 그대로 · 그라데이션·clip id 만 접두)
  var FL = 'M44 148 Q44 156 52 156 L68 156 Q76 156 76 148 Q78 118 66 104 L66 40 L54 40 L54 104 Q42 118 44 148 Z';   // 메스플라스크 겉모양(작은 아이콘)
  var GL = 'fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5" stroke-linejoin="round"';
  var P = [
    { n: 1, t: '표준용액', s: '피펫으로 원액 0.5·1.0·1.5 mL', vb: '0 0 120 160',
      g: '<path d="M46 146 Q46 152 52 152 L68 152 Q74 152 74 146 Q75 128 66 118 L66 84 L54 84 L54 118 Q45 128 46 146 Z" ' + GL + '/><path d="M49 140 Q60 136 71 140 Q71 150 66 150 L54 150 Q49 150 49 140Z" fill="#e9a3cf"/><rect x="56" y="6" width="8" height="92" rx="3" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3"/><path d="M57 40 H63 V96 H57 Z" fill="#8e2a78"/><path d="M56 20H61M56 30H61M56 40H63M56 50H61M56 60H61" stroke="#34374e" stroke-width="1.6"/><path d="M60 98 L60 108" stroke="#8f97cf" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="112" r="3" fill="#8e2a78"/>' },
    { n: 2, t: '표선 맞추기', s: '정제수로 100 mL · 뒤집어 섞기', vb: '0 20 120 145',
      g: '<path d="' + FL + '" ' + GL + '/><path d="M48 132 Q60 126 72 132 L74 148 Q74 153 68 153 L52 153 Q46 153 46 148 Z" fill="#e7a0cc"/><path d="M54 66 H66" stroke="#34374e" stroke-width="2.4"/><rect x="52" y="28" width="16" height="14" rx="3" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3"/>' },
    { n: 3, t: '분광광도계', s: '3D 분광광도계 켜기·540 nm·영점', vb: '0 0 160 120',
      g: '<rect x="10" y="22" width="140" height="84" rx="12" fill="#fff" stroke="#8a90c8" stroke-width="4"/><rect x="24" y="36" width="70" height="34" rx="5" fill="#2f4a3a"/><text x="59" y="60" text-anchor="middle" font-size="19" font-weight="800" fill="#9ff0b8">540</text><rect x="104" y="36" width="34" height="22" rx="5" fill="#e0e3f3"/><circle cx="34" cy="88" r="6" fill="#6e76c8"/><circle cx="56" cy="88" r="6" fill="#c9cdec"/><circle cx="78" cy="88" r="6" fill="#c9cdec"/>' },
    { n: 4, t: '셀 준비', s: '공세척·3/4 채우기·닦기', vb: '0 0 120 160',
      g: '<rect x="38" y="20" width="44" height="124" rx="4" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5"/><rect x="41" y="56" width="38" height="85" fill="#e7a0cc"/><rect x="38" y="20" width="10" height="124" fill="#c9cdec" opacity=".7"/><rect x="72" y="20" width="10" height="124" fill="#c9cdec" opacity=".7"/><path d="M58 30 V130" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>' },
    { n: 5, t: '측정·기록', s: '표준 5·10·15 · 미지 원액', vb: '0 0 160 120',
      g: '<rect x="8" y="14" width="96" height="52" rx="8" fill="#2f4a3a"/><text x="56" y="49" text-anchor="middle" font-size="24" font-weight="800" fill="#9ff0b8">0.150</text><rect x="70" y="52" width="78" height="60" rx="6" fill="#fff" stroke="#8a90c8" stroke-width="3.5"/><path d="M80 70H138M80 84H138M80 98H138M104 60V108" stroke="#c9cdec" stroke-width="2.5"/>' },
    { n: 6, t: '검량선', s: '점 찍고 원점 지나는 직선', vb: '0 0 140 130',
      g: '<rect x="8" y="8" width="124" height="114" rx="8" fill="#fff" stroke="#8a90c8" stroke-width="3.5"/><path d="M26 104 H122 M26 104 V18" stroke="#34374e" stroke-width="3"/><path d="M26 104 L118 26" stroke="#6e76c8" stroke-width="3.5"/><circle cx="56" cy="78.5" r="5" fill="#c0505a"/><circle cx="87" cy="52" r="5" fill="#c0505a"/><circle cx="118" cy="26" r="5" fill="#c0505a"/>' },
    { n: 7, t: '희석', s: '10배 희석 · 10 mL → 100 mL', vb: '0 20 140 145',
      g: '<path d="' + FL + '" ' + GL + '/><path d="M48 132 Q60 126 72 132 L74 148 Q74 153 68 153 L52 153 Q46 153 46 148 Z" fill="#efb6d8"/><path d="M54 66 H66" stroke="#34374e" stroke-width="2.4"/><rect x="80" y="40" width="54" height="34" rx="10" fill="#fff" stroke="#8a90c8" stroke-width="3"/><text x="107" y="64" text-anchor="middle" font-size="20" font-weight="800" fill="#4f57a8">×10</text>' },
    { n: 8, t: '농도 계산', s: '0.105 → 7.00 → 70.00 ppm', vb: '0 0 140 130',
      g: '<rect x="14" y="10" width="112" height="110" rx="10" fill="#fff" stroke="#8a90c8" stroke-width="3.5"/><text x="70" y="52" text-anchor="middle" font-size="20" font-weight="800" fill="#34374e">7.00×10</text><path d="M30 64 H110" stroke="#c9cdec" stroke-width="3"/><text x="70" y="98" text-anchor="middle" font-size="24" font-weight="800" fill="#4f57a8">70.00</text>' },
    { n: 9, t: '정리·제출', s: '세척·폐액·답안 제출', vb: '-52 -66 104 132',
      g: '<rect x="-46" y="-60" width="92" height="120" rx="8" fill="#fff" stroke="#8a90c8" stroke-width="4"/><path d="M-30 -30 l8 8 l14 -16 M-30 2 l8 8 l14 -16 M-30 34 l8 8 l14 -16" fill="none" stroke="#2c7a5b" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="0" y="-26" width="32" height="7" rx="3.5" fill="#e0e3f3"/><rect x="0" y="6" width="32" height="7" rx="3.5" fill="#e0e3f3"/><rect x="0" y="38" width="32" height="7" rx="3.5" fill="#e0e3f3"/>' }
  ];
  /** id 충돌 방지: 장면 defs 와 같은 이름을 쓰지 않도록 접두 */
  function pre(s) { return s.replace(/gWater/g, 'mmWater').replace(/gGlass/g, 'mmGlass').replace(/"cb(\d)"/g, '"mmcb$1"').replace(/#cb(\d)/g, '#mmcb$1'); }

  // ───────────────────────────── 화면
  var built = false, locked = false, tiles = [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function go(parts) { location.search = url(parts, demoOn()); }

  function build() {
    if (built) return; built = true;
    var SRC = (window.MG && MG.src) || { title: '', item: '', method: '', refs: [] };
    locked = !unlocked();
    var stage = document.getElementById('stage'), bar = document.getElementById('bar');

    var h = '<svg class="m-defs" width="0" height="0" aria-hidden="true"><defs>' +
      '<linearGradient id="mmWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe4f6"/><stop offset="1" stop-color="#6fb6de"/></linearGradient>' +
      '<linearGradient id="mmGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".5" stop-color="#e9ecfa" stop-opacity=".18"/><stop offset="1" stop-color="#c9cdef" stop-opacity=".45"/></linearGradient></defs></svg>' +
      '<section class="m-hero" aria-label="시작 화면">' +
      '<p class="m-kick">' + esc(SRC.item) + '</p><h1 class="m-h1">' + esc(SRC.title) + '</h1><p class="m-method">' + esc(SRC.method) + '</p><hr class="m-rule">' +
      '<div class="m-src"><b>출처</b>' + SRC.refs.map(function (r) { return '<p>' + esc(r) + '</p>'; }).join('') + '</div>' +
      '<div class="m-starts">' +
      '<button class="m-btn m-start" type="button" data-act="full"><b>전체 진행</b><small><span>표준용액부터 제출까지</span><span class="m-rg"> 1–9</span></small></button>' +
      '<button class="m-btn m-start" type="button" data-act="exp"' + (locked ? ' disabled' : '') + '><b class="m-ul">측정부터</b><small><span>분광광도계부터 제출까지</span><span class="m-rg"> 3–9</span></small></button>' +
      '<button class="m-btn m-start" type="button" data-act="pick"' + (locked ? ' disabled' : '') + '><b>골라서 진행</b><small><span>원하는 파트만</span></small></button>' +
      '</div></section>';
    var st = document.createElement('div'); st.id = 'mstart'; st.innerHTML = h; stage.appendChild(st);

    var t = '<div class="m-panel"><div class="m-phead"><div><p class="m-menu-title">어느 파트를 진행할까요?</p><p class="m-menu-sub">이름을 누르면 그 파트만 바로, 체크하면 여러 개를 한 번에</p></div>' +
      '<button class="m-link" type="button" data-act="close">← 처음으로</button></div><ul class="m-tiles">';
    P.forEach(function (p) {
      var on = hasPart(p.n);
      t += '<li class="m-row m-tile' + (on ? '' : ' off') + '" data-n="' + p.n + '"><label class="m-chkw"><input class="m-chk" type="checkbox" aria-label="' + p.n + ' ' + p.t + ' 선택"' + (on ? '' : ' disabled') + '></label>' +
        '<svg class="m-ico" viewBox="' + p.vb + '" aria-hidden="true">' + pre(p.g) + '</svg>' +
        '<button class="m-go" type="button" data-n="' + p.n + '"' + (on ? '' : ' disabled') + '><span class="m-nm"><span class="m-num">' + p.n + '</span><b>' + p.t + '</b></span><small>' + (on ? p.s : '준비 중') + '</small></button></li>';
    });
    t += '</ul></div>';
    var mm = document.createElement('section'); mm.id = 'mmenu'; mm.setAttribute('aria-label', '파트 선택'); mm.innerHTML = t; stage.appendChild(mm);

    var mb = document.createElement('div'); mb.id = 'mbar';
    mb.innerHTML = '<span class="m-hint" id="mHint"></span><div class="m-acts">' +
      '<button class="m-btn sm" type="button" data-act="selall">전체 선택</button>' +
      '<button class="m-btn sm" type="button" data-act="exp">측정부터(3–9)</button>' +
      '<button class="m-btn sm pri" type="button" data-act="sel" disabled>고른 것 진행(<span id="mCount">0</span>개)</button></div>';
    bar.insertBefore(mb, bar.firstChild);

    tiles = $$('.m-tile', mm);
    document.addEventListener('click', onClick);
    document.addEventListener('change', function (e) { if (e.target.classList.contains('m-chk')) update(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('m-open')) open(false); });
    hint('단추를 눌러 시작하세요');
    update();
  }

  function hint(s) { var e = document.getElementById('mHint'); if (e) e.textContent = s; }
  function checked() { return tiles.filter(function (r) { return $('.m-chk', r).checked; }); }
  function update() {
    var sel = checked(), on = tiles.filter(function (r) { return !$('.m-chk', r).disabled; });
    tiles.forEach(function (r) { r.classList.toggle('on', $('.m-chk', r).checked); });
    document.getElementById('mCount').textContent = sel.length;
    $('[data-act="sel"]').disabled = sel.length === 0;
    $('[data-act="selall"]').textContent = on.length && sel.length === on.length ? '전체 해제' : '전체 선택';
  }
  function open(on) {
    document.body.classList.toggle('m-open', on);
    if (on) { hint('진행할 파트를 고르세요'); var g = $('#mmenu .m-go:not(:disabled)'); if (g) g.focus(); }
    else { hint('단추를 눌러 시작하세요'); var o = $('#mstart [data-act="pick"]'); if (o && !o.disabled) o.focus(); }
  }
  function onClick(e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('m-go')) { go([+b.dataset.n]); return; }
    var a = b.dataset.act;
    if (a === 'full') go(range(1, 9));
    else if (a === 'exp') go(range(3, 9));
    else if (a === 'pick') open(true);
    else if (a === 'close') open(false);
    else if (a === 'selall') {
      var en = tiles.filter(function (r) { return !$('.m-chk', r).disabled; }), all = checked().length !== en.length;
      en.forEach(function (r) { $('.m-chk', r).checked = all; });
      update();
    } else if (a === 'sel') {
      var parts = checked().map(function (r) { return +r.dataset.n; });
      if (parts.length) go(parts);
    }
  }

  function boot(SC, list) {
    scenes = list;
    var home = document.getElementById('btnHome');
    if (home) home.addEventListener('click', function () { location.search = homeUrl(); });
    if (SC.part === 0) { document.body.classList.add('m-intro'); build(); }
  }

  window.MGFlow = { pick: pick, boot: boot, after: after, KEY: KEY };
})();
