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
  var frame = null, wrap = null, cur = '', loaded = null, handler = null, poll = null, live = null, liveFn = null;
  var LOG = [];
  function $(id) { return document.getElementById(id); }

  // ───────────────────────────── 모양(엔진 css 를 고치지 않으려고 여기서 붙인다)
  var CSS = [
    '.s3d-wrap{position:absolute;left:0;top:0;right:0;bottom:0;opacity:0;pointer-events:none;transition:opacity .35s;background:#eef0fb;border-bottom:1px solid #d6d9f0}',
    '.s3d-wrap.on{opacity:1;pointer-events:auto}',
    '.s3d-wrap iframe{width:100%;height:100%;border:0;display:block}',
    '.s3d-tray{display:flex;align-items:center;gap:14px;flex:1;min-width:0;flex-wrap:wrap;row-gap:6px}',
    '.s3d-tasks{display:flex;gap:8px;flex-wrap:wrap;list-style:none;margin:0;padding:0;flex:1;min-width:0}',
    '.s3d-tasks li{display:flex;align-items:center;gap:6px;padding:6px 11px 6px 7px;border-radius:999px;background:#f3f4fc;border:1.5px solid #d6d9f0;font-size:15px;font-weight:700;color:#5b5f78;white-space:nowrap}',
    '.s3d-tasks li i{font-style:normal;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#fff;border:1.5px solid #c9cdec;font-size:12px;font-weight:800;color:#8a90c8}',
    '.s3d-tasks li.ok{background:#e6f4ec;border-color:#9fd1b6;color:#2c7a5b}',
    '.s3d-tasks li.ok i{background:#2c7a5b;border-color:#2c7a5b;color:#fff}',
    '.s3d-lcd{display:flex;align-items:baseline;gap:8px;padding:6px 14px;border-radius:12px;background:#dff1e8;border:1.5px solid #a9d6c1;color:#1f3b33;font-weight:800;white-space:nowrap}',
    '.s3d-lcd span{font-size:12px;letter-spacing:.06em;opacity:.7}',
    '.s3d-lcd b{font-size:20px;font-variant-numeric:tabular-nums}',
    '@media (max-width:820px){.s3d-tasks li{font-size:13px;padding:4px 9px 4px 5px}.s3d-tasks li i{width:19px;height:19px}.s3d-lcd b{font-size:17px}.s3d-tray{gap:8px}}'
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
  function layout() { if (!wrap) return; var b = band(); if (b !== lastB) { lastB = b; wrap.style.bottom = b + 'px'; } }
  window.addEventListener('resize', layout);
  (function watchCap() {   // 자막 글이 바뀌어 줄 수가 달라질 때마다 다시 맞춘다
    var cap = $('capT');
    if (!cap) { document.addEventListener('DOMContentLoaded', watchCap, { once: true }); return; }
    if (window.ResizeObserver) new ResizeObserver(function () { if (wrap && wrap.classList.contains('on')) layout(); }).observe(cap);
  })();

  function post(o) { try { if (frame && frame.contentWindow) frame.contentWindow.postMessage(o, '*'); } catch (e) { /* 무시 */ } }

  function ensure(cells) {
    var key = (cells || []).join(',');
    addCss();
    if (!frame) {
      wrap = document.createElement('div'); wrap.className = 's3d-wrap'; wrap.id = 's3dWrap';
      frame = document.createElement('iframe');
      frame.id = 's3dFrame'; frame.title = '3D 분광광도계'; frame.setAttribute('allow', 'fullscreen');
      loaded = new Promise(function (r) { frame.addEventListener('load', function () { r(); }, { once: true }); });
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
  }
  function startPoll() { stopPoll(); poll = setInterval(readLive, 500); }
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

  var api = {
    show: function (cells) {
      var p = ensure(cells);
      wrap.classList.add('on');
      var sv = $('sv'); if (sv) sv.style.visibility = 'hidden';   // 자막 띠 뒤로 2D 그림이 비치지 않게
      startPoll();
      return p;
    },
    hide: function () { if (wrap) wrap.classList.remove('on'); var sv = $('sv'); if (sv) sv.style.visibility = ''; stopPoll(); handler = null; liveFn = null; },
    on: function (fn) { handler = fn || null; },
    onLive: function (fn) { liveFn = fn || null; },
    reset: function () { post({ type: 'reset' }); },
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
      { k: 'pow', t: '전원', live: function (s) { return s.mode && s.mode !== 'OFF'; } },
      { k: 'menu', t: '1. Photometric', live: function (s) { return s.mode && ['OFF', 'BOOT', 'MENU'].indexOf(s.mode) < 0; } },
      { k: 'lam', t: '5·4·0 ENTER', live: function (s) { return String(s.lambda) === '540'; } },
      { k: 'cell', t: 'Blank → B 칸', live: function (s) { return !!(s.slots && s.slots.B === 'blank'); } },
      { k: 'zero', t: '뚜껑 닫고 ZERO', live: function (s) { return !!s.zeroed; } }
    ];
  };
  api.zeroDone = function (c) { ['pow', 'menu', 'lam', 'cell', 'zero'].forEach(function (k) { c.check(k); }); };
  /** 읽기 공용 판정 — want 셀(알림 이름 '5'·'unk_dil' 등)을 1 칸에서 READ 해 abs 가 나와야 true(끝). 빈 칸·다른 셀·다른 값이면 다시 */
  api.judgeRead = function (d, c, want, abs, label) {
    if (d.type === 'cellIn') {
      if (d.cell === want && String(d.slot) === '1') { c.check('in'); c.api.ok(label + ' 셀이 1 칸에 들어갔어요.\n뚜껑을 닫고 READ.'); }
      else if (d.cell === 'blank' && d.slot === 'B') c.check('cell');
      return false;
    }
    if (d.type !== 'read') return false;
    if (d.cell == null || d.slot === 'B') { c.api.info('1 칸이 비어 있어요(B 칸 Blank 를 읽었어요).\n' + label + ' 셀을 1 칸에 넣고 READ.'); return false; }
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
    var done = {}, tray = null, lcdTxt = '';
    function paint() {
      if (!tray) return;
      Array.prototype.forEach.call(tray.querySelectorAll('li'), function (li) { var ok = !!done[li.getAttribute('data-k')]; li.classList.toggle('ok', ok); li.firstChild.textContent = ok ? '✓' : li.getAttribute('data-n'); });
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
        done = {}; lcdTxt = ''; tray = null;
        var p = api.show(o.cells);
        return Promise.all([p, o.enter ? o.enter() : null]);
      },
      tray: function (box, trayApi) {
        done = {}; lcdTxt = '';
        tray = document.createElement('div'); tray.className = 's3d-tray';
        var ol = document.createElement('ol'); ol.className = 's3d-tasks';
        o.tasks.forEach(function (t, i) {
          var li = document.createElement('li'); li.setAttribute('data-k', t.k); li.setAttribute('data-n', String(i + 1));
          li.innerHTML = '<i></i><span></span>'; li.lastChild.textContent = t.t; ol.appendChild(li);
        });
        var lc = document.createElement('div'); lc.className = 's3d-lcd'; lc.innerHTML = '<span>LCD Abs</span><b>—</b>';
        tray.appendChild(ol); tray.appendChild(lc); box.appendChild(tray); paint();
        var ctx = { api: trayApi, check: check, lcd: function (s) { lcdTxt = s; paint(); }, demo: false };
        handler = function (d) {
          ctx.demo = !!d.demo;
          if (d.type === 'read' || d.type === 'zero') ctx.lcd(f3(d.abs));
          if (o.msg(d, ctx) === true) finish(trayApi);
        };
        liveFn = function (s) {
          o.tasks.forEach(function (t) { if (t.live && t.live(s)) check(t.k); });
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
