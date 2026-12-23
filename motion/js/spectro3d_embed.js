/* MG.s3d — 3D 분광광도계(../spectro3d, 고정본 · 읽기만) 를 무대(#stage) 위 iframe 으로 끼워 쓰는 공용 파일
 *  - 계약: spectro3d/EMBED.md — 주소 ../spectro3d/index.html?embed=1&cells=… · 바깥 알림 zero·read·lid·cellIn·cellOut · 안으로 setCells·reset
 *  - 장면 안에서는 iframe 을 한 번만 만들고 보이기/숨기기만 한다(다시 불러오지 않음 → 켠 전원·영점이 단계 사이에 이어짐).
 *  - 아래 자막 띠(#cap)는 iframe 아래쪽에 비워 둔다. 아래 보기 띠(#bar)는 무대 밖이라 겹치지 않는다.
 *  - MG.s3d.step(o) = 엔진 step.tray 확장으로 만든 「3D 기계 조작 단계」(할 일 목록 ✓ · 지금 LCD 값 · 알림 → trayApi.ok/done).
 *      o = { id, name, cam, cells:[…], guide, tasks:[{k, t, live(st)→bool}], msg(d, ctx)→true(끝)|false, demo:[알림…], demoSay, run, setup, enter }
 *      ctx = { api, check(k), lcd(text), demo:boolean }
 *  - 시연 보기: iframe 안은 대신 누를 수 없어서 「3D 기계에서 직접 해 보세요」 자막 + 3 초 뒤 o.demo 알림을 같은 길(msg)로 넣어 통과.
 *  - 같은 출처(http 서버)로 열리면 iframe 의 window.__spectro.state() 를 0.5 초마다 읽어 전원·메뉴·540·영점 ✓ 와 LCD 값을 바로 보여 준다.
 *    file:// 처럼 출처가 다르면 읽기를 건너뛰고 알림만 쓴다(오류 없음).
 *  - 점검: window.__s3d.log() 받은 알림 목록 · __s3d.frame() iframe 요소
 */
(function (MG) {
  'use strict';
  if (!MG) return;
  var SRC = '../spectro3d/index.html?embed=1&cells=';
  var tapFn = null;   // 3D 화면을 누를 때마다 부른다(헛누름 안내)
  var frame = null, wrap = null, cur = '', loaded = null, handler = null, poll = null, live = null, liveFn = null;
  var LOG = [];
  function $(id) { return document.getElementById(id); }

  // ───────────────────────────── 모양(엔진 css 를 고치지 않으려고 여기서 붙인다)
  var CSS = [
    '.s3d-wrap{position:absolute;left:0;top:0;right:0;bottom:0;opacity:0;pointer-events:none;transition:opacity .35s;background:#eef0fb;border-bottom:1px solid #d6d9f0}',
    '.s3d-wrap.on{opacity:1}',
    '.s3d-wrap.on ~ #cap::before{opacity:0}',
    '.s3d-wrap.on.live{pointer-events:auto}',   // 조작할 차례가 되기 전 누름(빨리 넘기기)이 LCD 에 닿아 확대되지 않게
    '.s3d-wrap iframe{width:100%;height:100%;border:0;display:block}',
    '.s3d-tray{display:flex;align-items:center;gap:14px;flex:1;min-width:0;flex-wrap:wrap;row-gap:6px}',
    '.s3d-tasks{display:flex;gap:8px;flex-wrap:wrap;list-style:none;margin:0;padding:0;flex:1;min-width:0}',
    '.s3d-tasks li{display:flex;align-items:center;gap:6px;padding:6px 11px 6px 7px;border-radius:999px;background:#f3f4fc;border:1.5px solid #d6d9f0;font-size:15px;font-weight:700;color:#5b5f78;white-space:nowrap}',
    '.s3d-tasks li i{font-style:normal;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#fff;border:1.5px solid #c9cdec;font-size:12px;font-weight:800;color:#8a90c8}',
    '.s3d-tasks li.now{background:#eceeff;border-color:#4f57a8;color:#2f3680;box-shadow:0 0 0 4px rgba(110,118,200,.2)}',
    '.s3d-tasks li.now i{background:#4f57a8;border-color:#4f57a8;color:#fff}',
    '.s3d-tasks li.ok{background:#e6f4ec;border-color:#9fd1b6;color:#2c7a5b}',
    '.s3d-tasks li.ok i{background:#2c7a5b;border-color:#2c7a5b;color:#fff}',
    '.s3d-lcd{display:flex;align-items:baseline;gap:8px;padding:6px 14px;border-radius:12px;background:#dff1e8;border:1.5px solid #a9d6c1;color:#1f3b33;font-weight:800;white-space:nowrap}',
    '.s3d-lcd span{font-size:12px;letter-spacing:.06em;opacity:.7}',
    '.s3d-lcd b{font-size:20px;font-variant-numeric:tabular-nums}',
    '.s3d-tags{position:absolute;inset:0;overflow:hidden;pointer-events:none}',
    '.s3d-tag{position:absolute;left:0;top:0;cursor:pointer;pointer-events:auto;font:inherit;font-size:14px;font-weight:800;line-height:1;color:#34374e;background:rgba(255,255,255,.94);border:1.5px solid #c9cdec;border-radius:9px;padding:7px 6px;min-width:28px;text-align:center;white-space:nowrap}',
    '.s3d-tag:not(.now){pointer-events:none}',
    '.s3d-tag.turn{animation:s3dTurn 1.1s ease-in-out infinite}@keyframes s3dTurn{50%{box-shadow:0 0 0 11px rgba(233,185,73,.6)}}',   // v2.9 화살표가 안 맞은 셀 — 넣기 전에 돌리라고 깜빡임   // v2.8 지금 쓸 셀만 눌린다 — 옆 셀을 잘못 누르지 않게
    '.s3d-tag::after{content:"";position:absolute;inset:-7px -3px}',   // 손가락으로 누르는 자리는 글자보다 넓게
    '.s3d-tag.in{opacity:.85;pointer-events:none}',   // v2.7 꽂힌 셀 이름표는 누를 일이 없다 — 폰에서 뚜껑을 누르는 자리를 막아 READ 로 못 넘어갔다
    '.s3d-tag.now{touch-action:none;z-index:2;color:#fff;background:#4f57a8;border-color:#4f57a8;font-size:15px;min-width:46px;min-height:44px;padding:8px 10px;box-shadow:0 0 0 5px rgba(110,118,200,.28)}',
    '@media (max-width:820px){.s3d-tasks li{font-size:13px;padding:4px 9px 4px 5px}.s3d-tasks li i{width:19px;height:19px}.s3d-lcd b{font-size:17px}.s3d-tray{gap:8px}}',
    '@media (max-width:560px){.s3d-tag:not(.now){font-size:10px;padding:4px 2px;min-width:0;border-radius:6px}.s3d-tasks{gap:5px}.s3d-tray{min-height:62px;flex-wrap:nowrap}.s3d-tasks li.ok,.s3d-tasks li:not(.ok)~li:not(.ok){padding:3px}.s3d-tasks li.ok span,.s3d-tasks li:not(.ok)~li:not(.ok) span{display:none}}'
  ].join('\n');
  function addCss() { if ($('s3dCss')) return; var s = document.createElement('style'); s.id = 's3dCss'; s.textContent = CSS; document.head.appendChild(s); }

  /** 자막 띠 높이(엔진 fit() 과 같은 셈) — iframe 아래를 이만큼 비운다 */
  function band() {
    var st = $('stage'), cap = $('capT');
    var H = st ? st.clientHeight : 900, fs = cap ? parseFloat(getComputedStyle(cap).fontSize) || 26 : 26;
    var b = Math.round(fs * 1.5 * 2 + H * .032 + 10);
    // E: 좁은 화면에서 자막이 세 줄 이상이면 위 계산(두 줄)보다 높아져 iframe 아래를 덮었다 → 실제 자막 윗변까지 비운다
    if (st && cap && cap.textContent.trim()) {
      var top = cap.getBoundingClientRect().top, bot = st.getBoundingClientRect().bottom;
      if (bot - top + 8 > b) b = Math.round(bot - top + 8);
    }
    return b;
  }
  var lastB = -1;
  function layout() { if (!wrap) return; var b = band(); if (wrap.classList.contains('live')) b = Math.max(b, lastB);   // 조작 중에는 줄이지 않는다 — 누르는 순간 기계가 움직이면 손가락이 빗나간다
    if (b !== lastB) { lastB = b; wrap.style.bottom = b + 'px'; } }
  window.addEventListener('resize', function () { lastB = -1; layout(); });
  (function watchCap() {   // 자막 글이 바뀌어 줄 수가 달라질 때마다 다시 맞춘다
    var cap = $('capT');
    if (!cap) { document.addEventListener('DOMContentLoaded', watchCap, { once: true }); return; }
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(function () { if (wrap && wrap.classList.contains('on')) layout(); }); }).observe(cap);
  })();

  function post(o) { try { if (frame && frame.contentWindow) frame.contentWindow.postMessage(o, '*'); } catch (e) { /* 무시 */ } }

  function ensure(cells) {
    var key = (cells || []).join(',');
    addCss();
    if (!frame) {
      wrap = document.createElement('div'); wrap.className = 's3d-wrap'; wrap.id = 's3dWrap';
      frame = document.createElement('iframe');
      frame.id = 's3dFrame'; frame.title = '3D 분광광도계'; frame.setAttribute('allow', 'fullscreen');
      loaded = new Promise(function (r) { frame.addEventListener('load', function () {
        // 폰에서 시점 버튼 글자가 두 줄로 꺾이지 않게(3D 폴더는 그대로 두고 끼워 넣은 쪽에서만)
        try { var d = frame.contentDocument, c = d.createElement('style'); c.textContent = 'body .tools{position:fixed!important;left:12px!important;right:auto!important;top:10px!important;align-items:flex-start!important}body .toast{display:none!important}.views button{white-space:nowrap}@media (max-width:560px){.views button{padding-left:8px;padding-right:8px;font-size:13px}}'; d.head.appendChild(c); } catch (e) { /* 출처가 다르면 그대로 */ }
        try { frame.contentDocument.addEventListener('pointerup', function () { if (tapFn) setTimeout(function () { if (tapFn) tapFn(); }, 420); }, true); } catch (e) { /* 무시 */ }
        r();
      }, { once: true }); });
      frame.src = SRC + encodeURIComponent(key).replace(/%2C/g, ',');
      cur = key;
      wrap.appendChild(frame);
      var st = $('stage'); st.insertBefore(wrap, $('cap'));   // 자막(#cap)이 위에 그려지게 앞에 넣는다
    } else if (key && key !== cur) { cur = key; loaded.then(function () { post({ type: 'setCells', cells: cells }); }); }
    layout();
    return loaded;
  }

  // ───────────────────────────── 같은 출처일 때만: 기계 상태 읽기
  function readLive() {
    try {
      var w = frame && frame.contentWindow, sp = w && w.__spectro;
      live = sp && sp.state ? sp.state() : null;
    } catch (e) { live = null; }
    if (live && liveFn) liveFn(live);
    if (live) guided(live);
  }
  function startPoll() { stopPoll(); poll = setInterval(readLive, 160); }
  function stopPoll() { if (poll) clearInterval(poll); poll = null; }

  // ───────────────────────────── 알림 받기
  function deliver(d) {
    LOG.push({ type: d.type, cell: d.cell === undefined ? undefined : d.cell, abs: d.abs, open: d.open, slot: d.slot, demo: !!d.demo, t: Math.round(performance.now()) });
    if (LOG.length > 80) LOG.shift();
    if (handler) handler(d);
  }
  window.addEventListener('message', function (ev) {
    var d = ev.data;
    if (!d || typeof d !== 'object' || d.src !== 'spectro3d') return;
    if (frame && ev.source && ev.source !== frame.contentWindow) return;
    deliver(d);
  });

  // ───────────────────────────── v2.5 같은 출처일 때만: 길잡이(시점 자동 · 셀 이름표 · 알림을 큰 자막으로 · 전원+540 미리)
  //  spectro3d 는 고정본이라 고치지 않는다 — 그 화면의 시점 단추를 대신 누르고, 셀 자리(__spectro.point)를 읽어 이름표를 위에 얹을 뿐이다.
  var IDS = { blank: 'blank', '5': 's5', '10': 's10', '15': 's15', unk_raw: 'u0', unk_dil: 'u10' };
  var TAGN = { blank: 'Blank', s5: '5', s10: '10', s15: '15', u0: '미지', u10: '희석' };
  var tags = null, tagRaf = 0, goal = '', phase = '', toastFn = null, lastToast = '';
  var TOAST = [
    ['나란해야', '셀 위 화살표가 연보라 선(빛 길)과\n나란해야 들어가요. 셀(또는 이름표)을 톡 눌러 90° 돌려요.'],
    ['이미 셀이', '1 칸에 앞 셀이 있어요.\n먼저 들어서 트레이로 빼내요.'],
    ['뚜껑을 먼저 여', '뚜껑이 닫혀 있어요.\n뚜껑을 눌러 열고 셀을 넣어요.'],
    ['뚜껑을 닫아야', '뚜껑이 열려 있어요.\n뚜껑을 눌러 닫고 다시 눌러요.'],
    ['지정 파장 540', '파장이 540 nm가 아니에요.\n5 · 4 · 0 → ENTER로 다시 넣어요.'],
    ['파장을 먼저', '파장부터 맞춰요.\n1 → 5 · 4 · 0 → ENTER.'],
    ['전원 스위치', '먼저 앞면 오른쪽의\n연보라 전원 스위치를 눌러요.'],
    ['영점(ZERO)을', '먼저 Blank로 영점을 맞춰요.\n뚜껑 닫고 ZERO.'],
    ['B 칸의 Blank', '영점은 Blank 셀을 B 칸에 넣고\n뚜껑을 닫은 뒤 ZERO.'],
    ['끌어서 빼낸', '꽂힌 셀은 돌릴 수 없어요.\n들어서 빼낸 뒤 톡 눌러 돌려요.'],
    ['1. Photometric 입', '흡광도는 1. Photometric —\n숫자 1을 눌러요.']
  ];
  function spec() { try { return frame && frame.contentWindow && frame.contentWindow.__spectro || null; } catch (e) { return null; } }
  function viewTo(name) {
    try { var b = frame.contentDocument.querySelector('[data-view="' + name + '"]'); if (b) b.click(); } catch (e) { /* 출처가 다르면 그대로 */ }
  }
  /** 지금 할 일에 맞는 시점: 전원·셀·뚜껑 = 셀 투입부, 숫자 키·ZERO·READ = 화면. 할 일이 바뀔 때 한 번만 옮긴다(그 뒤 손으로 바꾼 시점은 그대로) */
  function steer(s) {
    if (!goal || (goal === 'blank' && s.zeroed) || (s.tweening && s.mode !== 'BOOT') || s.busy || s.measuring) return;   // v2.9 켜지는 동안 미리 화면 쪽으로 — 메뉴가 뜬 뒤에 시점이 움직이면 숫자를 헛누른다
    var tall = frame.clientWidth < frame.clientHeight * 1.25;   // 세로 화면은 셀 투입부 시점에 전원 스위치가 안 들어온다
    var p = s.mode === 'OFF' ? (tall ? 'front' : 'cell') : (String(s.lambda) !== '540' ? 'screen' : '');
    if (!p) {
      var seated = s.zeroed ? (goal !== 'blank' && ['1', '2', '3'].some(function (k) { return s.slots[k] === goal; })) : s.slots.B === 'blank';
      p = seated && !s.lid ? 'screen' : 'cell';
    }
    var key = p + (s.zeroed ? 'z' : '') + goal;
    if (key === phase) return;
    phase = key;
    if (s.view !== p) viewTo(p);
  }
  function target(s) { return s.zeroed ? goal : 'blank'; }
  /** v2.9 지금 쓸 셀의 이름표를 누른 채 끌면 → 3D 화면의 그 셀을 잡은 것처럼 포인터를 넘겨준다(3D 폴더는 그대로).
   *  손가락이 움직이지 않으면 넘긴 누름을 취소하고, 이름표 click(돌리기)이 그대로 일한다. */
  function tagDrag(id, b, ev) {
    if (!b.classList.contains('now') || ev.button > 0) return;
    var q = spec(), w, cv;
    try { w = frame.contentWindow; cv = frame.contentDocument.querySelector('canvas'); } catch (e) { return; }
    if (!q || !cv || !w.PointerEvent || !q.pickAt) return;
    var p = q.point('cell', id), hx = null, hy = null;
    if (!p) return;
    for (var dy = 0; dy <= 70 && hx === null; dy += 3) { var h = q.pickAt(p.x, p.y + dy); if (h && h.cellId === id) { hx = p.x; hy = p.y + dy; } }
    if (hx === null) return;
    var fr = frame.getBoundingClientRect(), pid = 917, sx = ev.clientX, sy = ev.clientY, moved = false;
    function send(type, x, y) { cv.dispatchEvent(new w.PointerEvent(type, { pointerId: pid, isPrimary: true, button: 0, buttons: type === 'pointermove' || type === 'pointerdown' ? 1 : 0, clientX: x, clientY: y, pointerType: ev.pointerType || 'mouse', bubbles: true, cancelable: true })); }
    send('pointerdown', hx, hy);
    try { b.setPointerCapture(ev.pointerId); } catch (e) { /* 무시 */ }
    function mv(e) {
      if (e.pointerId !== ev.pointerId) return;
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) moved = true;
      if (moved) { e.preventDefault(); send('pointermove', e.clientX - fr.left, e.clientY - fr.top); }
    }
    function up(e) {
      if (e.pointerId !== ev.pointerId) return;
      b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up);
      if (moved && e.type === 'pointerup') { b._drag = true; send('pointerup', e.clientX - fr.left, e.clientY - fr.top); setTimeout(function () { b._drag = false; }, 400); }
      else send('pointercancel', hx, hy);
    }
    b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  }
  function drawTags() {
    tagRaf = 0;
    if (!wrap || !wrap.classList.contains('on')) return;
    tagRaf = requestAnimationFrame(drawTags);
    var sp = spec(), s = live; if (!sp || !s || !s.cells) return;
    var hide = s.view === 'screen' || s.view === 'lcd' || s.lcdZoom, t = target(s), off = Math.min(frame.clientWidth, frame.clientHeight) * .066;
    if (!tags) { tags = document.createElement('div'); tags.className = 's3d-tags'; wrap.appendChild(tags); }
    var seen = {}, L = [];
    Object.keys(s.cells).forEach(function (id) {
      seen[id] = 1;
      var b = tags.querySelector('[data-id="' + id + '"]');
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.className = 's3d-tag'; b.setAttribute('data-id', id);
        b.addEventListener('click', function () { if (b._drag) { b._drag = false; return; } var q = spec(); if (q) q.rotateCell(id); });
        b.addEventListener('pointerdown', function (ev) { tagDrag(id, b, ev); });   // v2.9 이름표를 잡고 끌어도 셀이 따라온다(트레이 셀이 작아 손가락으로 집기 힘들었다)
        tags.appendChild(b);
      }
      var c = s.cells[id], pt = hide ? null : sp.point('cell', id), on = !!pt && pt.inView && !(c.slot && !s.lid), now = id === t && !c.slot;
      b.style.display = on ? '' : 'none'; if (!on) return;
      var turn = now && c.rot % 2 !== 0, txt = (TAGN[id] || id) + (turn ? ' ↻' : '');
      if (b.textContent !== txt) b.textContent = txt;
      b.setAttribute('aria-label', (TAGN[id] || id) + ' 셀 돌리기');
      b.classList.toggle('now', now); b.classList.toggle('in', !!c.slot); b.classList.toggle('turn', turn);
      L.push({ b: b, x: pt.x, y: pt.y - off, now: now });
    });
    // v2.9 멀리서 보면 셀 간격이 이름표보다 좁아 5·10·15·미지가 겹쳐 안 보였다 → 겹치는 것만 위아래로 엇갈려 놓는다(가로 위치는 제 셀 그대로)
    var row = L.filter(function (o) { return !o.now; }).sort(function (a, c) { return a.x - c.x; }), ends = [], top = 0, h = 0;
    row.forEach(function (o) {
      var w = o.b.offsetWidth, lv = 0; h = Math.max(h, o.b.offsetHeight);
      while (lv < 2 && ends[lv] != null && o.x - w / 2 < ends[lv] + 3) lv++;
      ends[lv] = o.x + w / 2; o.lv = lv; top = Math.max(top, lv);
    });
    L.forEach(function (o) {
      var dy = o.now ? 24 + top * (h + 14) : (o.lv || 0) * (h + 4);
      o.b.style.transform = 'translate(-50%,-100%) translate(' + o.x + 'px,' + Math.round(o.y - dy) + 'px)';
    });
    Array.prototype.slice.call(tags.children).forEach(function (b) { if (!seen[b.getAttribute('data-id')]) b.remove(); });
  }
  function helpToast(s) {
    var t = s.toast || '';
    if (t === lastToast) return; lastToast = t;
    if (!t || !toastFn) return;
    for (var i = 0; i < TOAST.length; i++) if (t.indexOf(TOAST[i][0]) >= 0) { toastFn(TOAST[i][1]); return; }
  }
  /** LCD 를 크게 본 채로 셀을 찾는 사람에게 돌아가는 길을 알려 준다 */
  var zoomed = false;
  function helpZoom(s) {
    var z = !!s.lcdZoom && !(s.slots && s.slots[s.zeroed ? '1' : 'B']);
    if (z && !zoomed && toastFn) toastFn('화면을 크게 보고 있어요.\n「← 전체 보기」를 누르면 셀로 돌아가요.');
    zoomed = z;
  }
  /** v2.9 가로 화면의 「셀 투입부」 시점은 자막 띠 때문에 트레이 아래와 LCD 위가 잘린다 → 휠 한 칸만큼 물러선다(3D 폴더는 그대로) */
  var backed = false;
  function stepBack(s) {
    if (s.view !== 'cell') { backed = false; return; }
    if (backed || s.tweening || s.lcdZoom || !frame || frame.clientWidth < frame.clientHeight * 1.25) return;
    backed = true;
    try {
      var w = frame.contentWindow, c = frame.contentDocument.querySelector('canvas'), r = c.getBoundingClientRect(), n = 0;
      (function go() {
        c.dispatchEvent(new w.WheelEvent('wheel', { deltaY: 40, clientX: r.left + r.width * .5, clientY: r.top + r.height * .5, bubbles: true, cancelable: true }));
        if (++n < 6) requestAnimationFrame(go);
      })();
    } catch (e) { /* 못 하면 원래 시점 그대로 */ }
  }
  function guided(s) { steer(s); stepBack(s); helpToast(s); helpZoom(s); if (!tagRaf) tagRaf = requestAnimationFrame(drawTags); }
  /** 전원 → 1 → 540 → ENTER 를 대신 해 둔다(③ 에서 이미 해 본 사람만 — 같은 준비를 세 번 되풀이하지 않게) */
  function practised() { try { return JSON.parse(localStorage.getItem('chem_motion_done') || '[]').indexOf(3) >= 0; } catch (e) { return false; } }
  var warmN = 0, warmP = null;
  function warm() { return warmP || (warmP = warmUp()); }
  function warmUp() {
    var my = warmN, sp = spec(); if (!sp || !practised()) return Promise.resolve(false);
    var s = sp.state(); if (s.mode !== 'OFF') return Promise.resolve(String(s.lambda) === '540');
    var p = Promise.resolve(); ['POWER', '1', '5', '4', '0', 'ENTER'].forEach(function (k) { p = p.then(function () { return my === warmN ? sp.press(k) : null; }); });
    return p.then(function () { return my === warmN && String(sp.state().lambda) === '540'; }, function () { return false; });
  }

  var api = {
    /** 제목이 나오는 동안 미리 불러 두기 — 3D 단계에서 기다리지 않게. heat = 전원·540 까지 */
    preload: function (cells, heat) { var p = ensure(cells); if (heat) p.then(function () { return new Promise(function (r) { setTimeout(r, 150); }); }).then(warm); },
    show: function (cells) {
      var p = ensure(cells);
      wrap.classList.add('on');
      var sv = $('sv'); if (sv) sv.style.visibility = 'hidden';   // 자막 띠 뒤로 2D 그림이 비치지 않게
      startPoll();
      return p;
    },
    hide: function () { if (wrap) wrap.classList.remove('on', 'live'); var sv = $('sv'); if (sv) sv.style.visibility = ''; stopPoll(); handler = null; liveFn = null; tapFn = null; toastFn = null; goal = ''; phase = ''; },
    on: function (fn) { handler = fn || null; },
    onLive: function (fn) { liveFn = fn || null; },
    reset: function () { warmN++; warmP = null; post({ type: 'reset' }); },
    setCells: function (cells) { cur = (cells || []).join(','); post({ type: 'setCells', cells: cells }); },
    live: function () { return live; },
    /** 시연용 — 실제 알림과 같은 길로 넣는다 */
    feed: function (d) { var o = { src: 'spectro3d', demo: true }; Object.keys(d).forEach(function (k) { o[k] = d[k]; }); deliver(o); },
    shown: function () { return !!(wrap && wrap.classList.contains('on')); },
    step: makeStep
  };

  /** 알림 abs 를 LCD 처럼 소수 셋째 자리로 */
  function f3(a) { return a == null || isNaN(a) ? '-.---' : Number(a).toFixed(3); }
  api.f3 = f3;

  /** 영점까지 할 일(전원·메뉴·540·Blank B 칸·ZERO) — 같은 출처일 때 기계 상태로 ✓ */
  api.zeroTasks = function () {
    return [
      { k: 'pow', t: '전원', say: '기계 앞면 오른쪽의\n연보라 전원 스위치를 눌러요.', live: function (s) { return s.mode && s.mode !== 'OFF'; } },
      { k: 'menu', t: '1. Photometric', say: '메뉴가 뜨면 숫자 1을 눌러\n1. Photometric으로 들어가요.', live: function (s) { return s.mode && ['OFF', 'BOOT', 'MENU'].indexOf(s.mode) < 0; } },
      { k: 'lam', t: '5·4·0 ENTER', say: '파장 540 nm를 넣어요.\n5 · 4 · 0 그리고 ENTER.', live: function (s) { return String(s.lambda) === '540'; } },
      { k: 'cell', t: 'Blank → B 칸', say: '뚜껑을 눌러 열고\nBlank 셀을 B 칸으로 끌어 넣어요.', live: function (s) { return !!(s.slots && s.slots.B === 'blank'); } },
      { k: 'zero', t: '뚜껑 닫고 ZERO', say: '뚜껑을 눌러 닫고\nZERO를 눌러요.', live: function (s) { return !!s.zeroed; } }
    ];
  };
  /** v2.8 앞 셀 빼기 — 1 칸에 앞 시료(prev)가 남아 있을 때의 할 일 */
  api.outTask = function (prev, label) { return { k: 'out', t: '뚜껑 열고 ' + label + ' 빼기', live: function (s) { return !!s.slots && s.slots['1'] !== IDS[prev]; } }; };
  api.zeroDone = function (c) { ['pow', 'menu', 'lam', 'cell', 'zero'].forEach(function (k) { c.check(k); }); };
  /** 읽기 공용 판정 — want 셀(알림 이름 '5'·'unk_dil' 등)을 1 칸에서 READ 해 abs 가 나와야 true(끝). 빈 칸·다른 셀·다른 값이면 다시 */
  api.judgeRead = function (d, c, want, abs, label) {
    if (d.type === 'cellIn') {
      if (d.cell === want && String(d.slot) === '1') { c.check('in'); c.api.ok(label + ' 셀이 1 칸에 들어갔어요.\n뚜껑을 닫으면 화면으로 가요 → READ.'); }
      else if (d.cell === 'blank' && d.slot === 'B') { c.check('cell'); c.api.ok('Blank 셀이 B 칸에 들어갔어요.\n뚜껑을 닫고 ZERO.'); }
      return false;
    }
    if (d.type !== 'read') return false;
    if (d.cell == null || d.slot === 'B') { c.api.info('1 칸이 비어 있어요(B 칸 Blank를 읽었어요).\n' + label + ' 셀을 1 칸에 넣고 READ.'); return false; }
    if (d.cell !== want) { c.api.bad('지금 잴 셀은 ' + label + ' 이에요.\n1 칸의 셀을 바꿔 다시 READ.'); return false; }
    if (Math.abs(Number(d.abs) - abs) > 0.0005) { c.api.bad('Abs ' + f3(d.abs) + ' — ' + f3(abs) + ' 가 아니에요.\n셀 방향(투명한 면이 빛 쪽)·뚜껑을 확인하고 다시 READ.'); return false; }
    c.check('in'); c.check('read'); c.api.ok(label + ' — Abs ' + f3(abs) + '.'); return true;
  };
  /** 읽기 시연 알림 3개(꽂기 · 뚜껑 닫기 · READ) */
  api.demoRead = function (want, abs) {
    return [{ type: 'cellIn', cell: want, slot: '1' }, { type: 'lid', open: false }, { type: 'read', cell: want, slot: '1', abs: abs, T: Math.round(Math.pow(10, -abs) * 1000) / 10 }];
  };
  api.demoZero = function () {
    return [{ type: 'cellIn', cell: 'blank', slot: 'B' }, { type: 'lid', open: false }, { type: 'zero', cell: 'blank', slot: 'B', abs: 0, T: 100 }];
  };

  // ───────────────────────────── 3D 기계 조작 단계(엔진 step.tray)
  function makeStep(o) {
    var done = {}, tray = null, lcdTxt = '', g0 = o.guide, nowK = null, lastMsg = 0, quiet = false, inp = '', emsg = '';
    /** 지금 할 일 하나만 자막으로(방금 나온 안내가 있으면 그 안내가 끝난 뒤 guideBack 이 이 글로 돌아온다) */
    function advance() {
      var t = o.tasks.filter(function (x) { return !done[x.k]; })[0], k = t ? t.k : '';
      if (k === nowK) return;
      var first = nowK === null; nowK = k;
      if (first || quiet || !t || !t.say) return;
      step.guide = t.say;
      if (performance.now() - lastMsg > 1500) MG.say(t.say);
    }
    function paint() {
      if (!tray) return;
      advance();
      Array.prototype.forEach.call(tray.querySelectorAll('li'), function (li) { var ok = !!done[li.getAttribute('data-k')]; li.classList.toggle('ok', ok); li.classList.toggle('now', li.getAttribute('data-k') === nowK); li.firstChild.textContent = ok ? '✓' : li.getAttribute('data-n'); });
      var b = tray.querySelector('.s3d-lcd b'); if (b) b.textContent = lcdTxt || '—';
    }
    function check(k) { if (!done[k]) { done[k] = 1; paint(); } }
    function finish(trayApi) {
      o.tasks.forEach(function (t) { done[t.k] = 1; }); paint();
      handler = null; liveFn = null;
      setTimeout(function () { trayApi.done(); }, 900);
    }
    var step = {
      id: o.id, name: o.name, cam: o.cam, guide: o.guide, ch: [], s3d: true,
      setup: o.setup,
      enter: function () {
        done = {}; lcdTxt = ''; tray = null; nowK = null; lastMsg = 0; inp = '';
        goal = IDS[o.want || 'blank']; phase = ''; live = null; step.guide = g0;
        var p = api.show(o.cells), up = false;
        setTimeout(function () { if (!up) MG.say(o.warmGuide && practised() ? '3D 기계를 켜고 있어요.' : '3D 기계를 불러오고 있어요.'); }, 500);
        if (o.warmGuide) p = p.then(warm).then(function (ok) { if (ok) step.guide = o.warmGuide; });   // 이미 해 본 준비는 기계가 켜진 채로 시작
        p.then(function () { up = true; });
        return Promise.all([p, o.enter ? o.enter() : null]);
      },
      tray: function (box, trayApi) {
        setTimeout(function () { if (tray && wrap && wrap.classList.contains('on')) wrap.classList.add('live'); }, 300);
        done = {}; lcdTxt = '';
        tray = document.createElement('div'); tray.className = 's3d-tray';
        var ol = document.createElement('ol'); ol.className = 's3d-tasks';
        o.tasks.forEach(function (t, i) {
          var li = document.createElement('li'); li.setAttribute('data-k', t.k); li.setAttribute('data-n', String(i + 1));
          li.innerHTML = '<i></i><span></span>'; li.lastChild.textContent = t.t; ol.appendChild(li);
        });
        var lc = document.createElement('div'); lc.className = 's3d-lcd'; lc.innerHTML = '<span>LCD Abs</span><b>—</b>';
        tray.appendChild(ol); tray.appendChild(lc); box.appendChild(tray); paint();
        var said = function (n) { return function (t) { lastMsg = performance.now(); trayApi[n](t); }; };   // v2.8 실제로 안내를 띄웠을 때만 「방금 말함」 — 알림만 오고 말이 없으면 다음 할 일을 바로 말한다
        var ctx = { api: { ok: said('ok'), info: said('info'), bad: said('bad'), done: trayApi.done }, check: check, lcd: function (s) { lcdTxt = s; paint(); }, demo: false };
        handler = function (d) {
          ctx.demo = !!d.demo;
          if (d.type === 'read' || d.type === 'zero') ctx.lcd(f3(d.abs));
          if (o.msg(d, ctx) === true) finish(trayApi);
        };
        toastFn = function (t) { lastMsg = performance.now(); trayApi.info(t); };
        lastToast = '';
        tapFn = function () { var s = live; if (nowK === 'menu' && s && s.mode === 'MENU') ctx.api.info('먼저 숫자 1을 눌러\n1. Photometric으로 들어가요.'); };
        var firstLive = true, warnTurn = false;
        liveFn = function (s) {
          quiet = firstLive; firstLive = false;   // 이미 되어 있던 준비는 조용히 ✓ — 첫 안내(guide)를 덮지 않는다
          o.tasks.forEach(function (t) { if (t.live && t.live(s)) check(t.k); });
          quiet = false;
          if (nowK === 'lam') { if (inp && !s.input && String(s.lambda) !== '540') ctx.api.info('540이 들어가지 않았어요.\n5 · 4 · 0 → ENTER를 다시 눌러요.'); if (s.msg !== emsg) { emsg = s.msg; if (emsg === 'Set wavelength first') ctx.api.info('파장 칸이 비어 있어요.\n5 · 4 · 0을 누른 뒤 ENTER.'); } inp = s.input || ''; }
          var gc = s.cells && s.cells[goal];   // v2.9 넣을 셀의 화살표가 안 맞은 채 뚜껑이 열리면 넣기 전에 먼저 알려 준다(첫 넣기가 튕기지 않게)
          if (!warnTurn && nowK === 'in' && s.lid && gc && !gc.slot && gc.rot % 2 !== 0) { warnTurn = true; ctx.api.info('먼저 이름표(↻)를 톡 눌러 셀을 돌려요 —\n화살표가 연보라 선과 나란해야 들어가요.'); }
          if (s.absText) { lcdTxt = s.absText; paint(); }
        };
      },
      demoTray: function (trayApi) {
        trayApi.info(o.demoSay || '3D 기계에서 직접 해 보세요.\n(시연: 3 초 뒤 값이 들어가요)');
        MG.later(function () { (o.demo || []).forEach(function (d) { api.feed(d); }); }, 3000);
      },
      run: function () {
        api.hide();
        return Promise.resolve(o.run ? o.run() : null);
      }
    };
    return step;
  }

  MG.s3d = api;
  Object.defineProperty(window, '__s3d', { value: { log: function () { return LOG.slice(); }, frame: function () { return frame; }, live: function () { readLive(); return live; } } });
})(window.MG);
