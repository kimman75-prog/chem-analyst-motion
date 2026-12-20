/* 모션그래픽 공통 엔진 — 카메라 · 자막 · 3지선다 · 진행 막대 · 시연 보기 · 단계 바로 가기
 *  - 장면 파일(js/scenes/*.js)은 MG.scene({...}) 한 번으로 자신을 등록한다(등록 API 는 이것 하나).
 *  - 장면은 SVG 하나, 카메라는 viewBox 를 부드럽게 옮긴다. 장면 상태 → 매 프레임 scene.render(dt).
 *  - 주소: ?step=<단계 ID> 그 단계부터 · ?demo 시연 보기 켠 채 시작 · ?scene=<장면 id>
 *          ?run=4,5,7 파트 순서(js/menu.js 가 처리: 첫 파트 열기 · 끝나면 다음/처음으로) · ?unlock 첫 연습 잠금 풀기
 *  - 점검 진입점: window.__mg.state() (엔진 값 step·id·miss·busy + scene.inspect())
 *  원본: motion_sampling/js/motion.js (동작·타이밍 그대로 옮김)
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var sv = $('sv'), stageEl = $('stage'), capT = $('capT'), prog = $('prog'), chBox = $('choices');
  var titleG = $('title'), titleH = titleG.querySelector('.sv-title'), titleS = titleG.querySelector('.sv-tsub');

  // ───────────────────────────── 이징 · 트윈
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeSB(t) { var c1 = .6, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function easeBack(t) { var c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  var tweens = [];
  function tween(o, k, to, sec, ez) {
    tweens = tweens.filter(function (w) { if (w.o === o && w.k === k) { w.res(); return false; } return true; });
    return new Promise(function (res) {
      tweens.push({ o: o, k: k, a: o[k], b: to, d: Math.max(1, sec * 1000), t0: performance.now(), e: ez || easeIO, res: res });
    });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function until(fn) { return new Promise(function (r) { (function chk() { if (fn()) r(); else setTimeout(chk, 60); })(); }); }
  function r1(v) { return Math.round(v * 10) / 10; }

  // ───────────────────────────── 장면(등록받은 것 가운데 하나)
  var scenes = [], booted = false;
  var SC = null, STEPS = [], CAM = {};
  var E = { title: 0 }; // 엔진이 맡는 그림 값(제목 투명도)

  // ───────────────────────────── 카메라
  // 피사체 상자 [x0, y0, x1, y1] — 무대 크기에 맞춰 viewBox 를 계산하고, 아래 자막 띠는 비워 둔다
  var camName = '';
  function fit(box) {
    var W = stageEl.clientWidth || 1600, H = stageEl.clientHeight || 900;
    var fs = parseFloat(getComputedStyle(capT).fontSize) || 26;
    var band = fs * 1.5 * 2 + H * .032 + 40;
    var bw = box[2] - box[0], bh = box[3] - box[1];
    var kf = box[4] || .9;   // 선택: 피사체 상자 5번째 값 = 높이를 쓰는 비율(기본 .9). 칠판처럼 세로로 꽉 채워야 하는 상자가 1 을 쓴다
    var k = Math.min(W * .92 / bw, (H - band) * kf / bh);
    var vw = W / k, vh = H / k, top = (H - band) / k;
    return [(box[0] + box[2]) / 2 - vw / 2, (box[1] + box[3]) / 2 - top / 2, vw, vh];
  }
  var cam = { x: 0, y: 0, w: 1600, h: 900 };
  function camSet(name) { camName = name; sv.setAttribute('data-cam', name); var c = fit(CAM[name]); cam.x = c[0]; cam.y = c[1]; cam.w = c[2]; cam.h = c[3]; }
  function camTo(name, sec) {
    camName = name; sv.setAttribute('data-cam', name);
    var c = fit(CAM[name]);
    var dist = Math.hypot(c[0] + c[2] / 2 - cam.x - cam.w / 2, c[1] + c[3] / 2 - cam.y - cam.h / 2) + Math.abs(c[2] - cam.w) * .5;
    if (sec == null) sec = Math.max(.8, Math.min(1.6, .8 + dist / 1500));
    var ez = c[2] < cam.w * .95 ? easeSB : easeIO;
    return Promise.all([tween(cam, 'x', c[0], sec, ez), tween(cam, 'y', c[1], sec, ez), tween(cam, 'w', c[2], sec, ez), tween(cam, 'h', c[3], sec, ez)]);
  }
  window.addEventListener('resize', function () {
    if (!SC) return;
    tweens = tweens.filter(function (w) { if (w.o === cam) { w.res(); return false; } return true; });
    camSet(camName);
  });

  // ───────────────────────────── 매 프레임
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    tweens = tweens.filter(function (w) {
      var k = Math.min(1, (now - w.t0) / w.d);
      w.o[w.k] = w.a + (w.b - w.a) * w.e(k);
      if (k >= 1) { w.res(); return false; }
      return true;
    });
    sv.setAttribute('viewBox', r1(cam.x) + ' ' + r1(cam.y) + ' ' + r1(cam.w) + ' ' + r1(cam.h));
    // 시차: 장식 원은 카메라의 30 %, 점무늬는 60 %만 움직인 것처럼
    var ccx = cam.x + cam.w / 2 - 800, ccy = cam.y + cam.h / 2 - 450;
    $('bgPar').setAttribute('transform', 'translate(' + r1(ccx * .7) + ' ' + r1(ccy * .7) + ')');
    $('bgDots').setAttribute('transform', 'translate(' + r1((ccx * .4) % 28) + ' ' + r1((ccy * .4) % 28) + ')');
    SC.render(dt);
    titleG.style.opacity = E.title;
    requestAnimationFrame(frame);
  }

  // ───────────────────────────── 자막
  var capTimer = null;
  function say(text, tone) {
    clearTimeout(capTimer);
    capT.classList.remove('on');
    capTimer = setTimeout(function () {
      capT.textContent = text;
      capT.className = 'on' + (tone ? ' ' + tone : '');
    }, 180);
  }

  // ───────────────────────────── 진행
  var miss = 0, idx = -1, busy = false, demo = false, runId = 0;

  /** 지금 판이 살아 있을 때만 ms 뒤에 fn 을 부른다(처음부터·다시 시작하면 무효) */
  function later(fn, ms) { var my = runId; setTimeout(function () { if (my === runId) fn(); }, ms); }

  function setProg() {
    Array.prototype.forEach.call(prog.children, function (li, i) { li.className = i < idx ? 'done' : (i === idx ? 'now' : ''); });
  }
  function showChoices(step) {
    chBox.innerHTML = '';
    if (step.tray) { step.tray(chBox, trayApi); return; }   // 보기 대신 장면이 아래 띠를 직접 그리는 단계(끌어놓기 등) — 장면이 trayApi 로 맞음·틀림·끝남을 알린다
    step.ch.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ch';
      b.style.setProperty('--d', (i * .08) + 's');
      b.innerHTML = '<span class="ch-k">' + (i + 1) + '</span><span class="ch-t"></span>';
      b.lastChild.textContent = c.t;
      b.addEventListener('click', function () { pick(i); });
      chBox.appendChild(b);
      requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.add('in'); }); });
    });
  }
  function buttons() { return Array.prototype.slice.call(chBox.children); }

  /** 보기를 기다리는 동안 카메라가 6 초에 1.5 % 천천히 다가감(정지 화면 방지) */
  function breathe() {
    var z = .985, c0 = { x: cam.x, y: cam.y, w: cam.w, h: cam.h };
    tween(cam, 'w', c0.w * z, 6, easeIO); tween(cam, 'h', c0.h * z, 6, easeIO);
    tween(cam, 'x', c0.x + c0.w * (1 - z) / 2, 6, easeIO); tween(cam, 'y', c0.y + c0.h * (1 - z) / 2, 6, easeIO);
  }
  function go(i) {
    var my = runId;
    idx = i; setProg();
    if (i >= STEPS.length) { finish(); return; }
    var st = STEPS[i];
    $('stepName').textContent = '단계 ' + (i + 1) + ' / ' + STEPS.length;
    busy = true;
    Promise.all([camTo(st.cam), st.enter ? st.enter() : null]).then(function () {
      if (my !== runId) return;
      say(st.guide);
      showChoices(st);
      busy = false;
      breathe();
      if (demo) autoPick(my);
    });
  }

  var backT = null;
  function guideBack() {
    var bk = idx, m1 = runId;
    clearTimeout(backT);
    backT = setTimeout(function () { if (m1 === runId && idx === bk && !busy) say(STEPS[bk].guide); }, 2800);
  }
  function pick(i) {
    if (busy || idx < 0 || idx >= STEPS.length) return;
    var st = STEPS[idx], c = st.ch[i], b = buttons()[i];
    if (!c || !b) return;
    var r = c.guard ? c.guard() : null;
    if (r && r.info) { say(r.info); guideBack(); return; }
    if ((r && r.bad) || c.bad) {
      miss++; $('miss').textContent = '실수 ' + miss;
      $('miss').classList.remove('bump'); void $('miss').offsetWidth; $('miss').classList.add('bump');
      b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
      say((r && r.bad) || c.bad, 'bad');
      guideBack();
      return;
    }
    busy = true;
    var my = runId;
    buttons().forEach(function (x, j) { x.disabled = true; if (j !== i) x.classList.add('dim'); });
    b.classList.add('right');
    capT.classList.add('dim');
    st.run().then(function () { if (my === runId) go(idx + 1); });
  }

  /** 보기 대신 장면이 아래 띠를 그리는 단계(step.tray)가 쓰는 신호: bad = 틀림(실수+1) · info = 안내(실수 아님) · ok = 맞음 안내 · done = 단계 끝(run 뒤 다음 단계) */
  var trayApi = {
    bad: function (msg) {
      miss++; $('miss').textContent = '실수 ' + miss;
      $('miss').classList.remove('bump'); void $('miss').offsetWidth; $('miss').classList.add('bump');
      say(msg, 'bad'); guideBack();
    },
    info: function (msg) { say(msg); guideBack(); },
    ok: function (msg) { say(msg, 'ok'); guideBack(); },
    done: function () {
      if (busy || idx < 0 || idx >= STEPS.length) return;
      busy = true; var my = runId, st = STEPS[idx];
      clearTimeout(backT); capT.classList.add('dim');
      st.run().then(function () { if (my === runId) go(idx + 1); });
    }
  };

  function autoPick(my) {
    var st = STEPS[idx], k = -1;
    if (st.tray) {   // 시연 보기: 장면이 스스로 해 보이는 함수(st.demoTray)를 부른다
      wait(1700).then(function () { if (my === runId && demo && !busy && st.demoTray) st.demoTray(trayApi); });
      return;
    }
    st.ch.forEach(function (c, j) { if (c.ok) k = j; });
    wait(1700).then(function () { return st.demoWait ? until(st.demoWait) : null; }).then(function () {
      if (my === runId && demo && !busy) pick(k);
    });
  }

  function sceneById(id) { for (var i = 0; i < scenes.length; i++) if (scenes[i].id === id) return scenes[i]; return null; }

  function finish() {
    var my = runId, wasDemo = demo;
    busy = true;
    $('stepName').textContent = SC.done.label;
    chBox.innerHTML = '';
    Promise.resolve(SC.outro ? SC.outro() : camTo(SC.home, 1.6)).then(function () {
      if (my !== runId) return; // 마무리 도중 「처음부터」를 누르면 끝 화면을 덧그리지 않는다
      titleH.textContent = SC.done.label;
      titleS.textContent = SC.done.sub(miss);
      tween(E, 'title', 1, .8);
      say(SC.done.say(miss), 'ok');
      demo = false; $('btnDemo').classList.remove('on');
      var c0 = { x: cam.x, y: cam.y, w: cam.w, h: cam.h }, z = .97;
      tween(cam, 'w', c0.w * z, 4, easeOut); tween(cam, 'h', c0.h * z, 4, easeOut);
      tween(cam, 'x', c0.x + c0.w * (1 - z) / 2, 4, easeOut); tween(cam, 'y', c0.y + c0.h * (1 - z) / 2, 4, easeOut);
      Array.prototype.forEach.call(prog.children, function (li, i) { setTimeout(function () { li.classList.add('shine'); }, i * 60); });
      // 진행 순서(?run=…)가 있으면 js/menu.js 가 「다음」(큐의 다음 파트 · 마지막이면 처음으로)을 정한다. 없으면 장면의 next.
      var fl = window.MGFlow ? MGFlow.after(SC, wasDemo, scenes) : null;
      var nx = fl || SC.next;
      if (!nx) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ch ch-one';
      b.innerHTML = '<span class="ch-k"></span><span class="ch-t"></span>';
      b.firstChild.textContent = nx.k; b.lastChild.textContent = nx.t;
      // 다음 파트 장면이 같은 index 에 등록돼 있을 때만 눌린다(없으면 시안처럼 꺼 둠). home:true 면 시작 화면으로.
      var to = fl ? fl.search
        : (SC.next.scene && sceneById(SC.next.scene) ? '?scene=' + encodeURIComponent(SC.next.scene)
          : (SC.next.home ? (location.search.indexOf('unlock') >= 0 ? '?unlock' : '?') : null));
      b.disabled = !to;
      if (to) b.addEventListener('click', function () { location.search = to; });
      if (fl && fl.auto) later(function () { location.search = to; }, 2500); // 시연 보기 중: 끝 화면 2.5초 뒤 저절로 다음 장면(demo 주소 유지)
      chBox.appendChild(b);
      requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.add('in'); }); });
    });
  }

  /** from = 시작할 단계 번호. 0 이면 여는 화면(제목·콜아웃)부터, 1 이상이면 그 단계의 setup() 으로 상태를 만들고 바로 들어간다 */
  function start(from) {
    from = from > 0 && from < STEPS.length ? from : 0;
    runId++;
    tweens.forEach(function (w) { w.res(); }); tweens = [];
    clearTimeout(capTimer); clearTimeout(backT);
    SC.fresh(); E.title = 0; miss = 0; idx = -1; busy = true;
    if (from > 0 && STEPS[from].setup) STEPS[from].setup();
    $('miss').textContent = '실수 0';
    $('stepName').textContent = '';
    chBox.innerHTML = '';
    capT.className = '';
    titleH.textContent = SC.title.h;
    titleS.textContent = SC.title.sub;
    camSet(from > 0 ? STEPS[from].cam : SC.home);
    var app = $('app'), my = runId;
    app.classList.remove('go'); sv.classList.remove('callout-on', 'callout-off');
    void sv.getBoundingClientRect();
    requestAnimationFrame(function () {
      app.classList.add('go');
      if (from > 0) { if (my === runId) go(from); return; }
      sv.classList.add('callout-on');
      tween(E, 'title', 1, .9);
      setProg();
      wait(3400).then(function () {
        if (my !== runId) return;
        sv.classList.add('callout-off');
        tween(E, 'title', 0, .6);
        go(0);
      });
    });
  }

  // ───────────────────────────── 입력
  document.addEventListener('keydown', function (e) {
    if (e.repeat || !SC) return;
    if (e.key >= '1' && e.key <= '3') pick(+e.key - 1);
  });

  // 목차(단계 번호 바로 가기)는 없앴다. 검사용 바로 가기 ?scene=<id>&step=<단계> 는 boot() 에 그대로 있다.
  $('btnRe').addEventListener('click', function () { if (!SC) return; demo = false; $('btnDemo').classList.remove('on'); start(0); });
  $('btnDemo').addEventListener('click', function () {
    if (!SC) return;
    demo = !demo;
    $('btnDemo').classList.toggle('on', demo);
    if (demo) { if (idx >= STEPS.length || idx < 0) start(0); else if (!busy) autoPick(runId); }
  });

  // ───────────────────────────── 장면 등록 · 시작
  function boot() {
    if (booted || !scenes.length) return;
    booted = true;
    var q = new URLSearchParams(location.search);
    // 장면 고르기: ?scene= → ?run= 첫 파트 → (주소 없음) 시작 화면 → 처음 등록된 장면(?step= 만 있을 때 포함)
    SC = sceneById(q.get('scene')) || (window.MGFlow && MGFlow.pick(q, scenes)) || scenes[0];
    if (window.MGFlow) MGFlow.boot(SC, scenes);
    STEPS = SC.steps; CAM = SC.cams;
    document.title = SC.docTitle;
    $('brandT').textContent = SC.brand;
    sv.setAttribute('aria-label', SC.label);
    sv.querySelector('defs').insertAdjacentHTML('beforeend', SC.defs || '');
    $('scene').innerHTML = SC.svg || '';
    titleH.setAttribute('x', SC.title.x); titleH.setAttribute('y', SC.title.y);
    titleS.setAttribute('x', SC.title.x + 4); titleS.setAttribute('y', SC.title.y + 50);
    if (SC.mount) SC.mount();
    STEPS.forEach(function () { prog.appendChild(document.createElement('li')); });
    var from = 0, want = q.get('step');
    STEPS.forEach(function (s, i) { if (s.id === want) from = i; });
    if (q.has('demo') && q.get('demo') !== '0') { demo = true; $('btnDemo').classList.add('on'); }
    SC.fresh();
    last = performance.now();
    requestAnimationFrame(frame);
    start(from);
  }
  function register(def) {
    scenes.push(def);
    if (document.readyState !== 'loading') setTimeout(boot, 0);
  }
  document.addEventListener('DOMContentLoaded', boot);

  Object.defineProperty(window, '__mg', { value: {
    state: function () {
      var o = { step: idx, id: STEPS[idx] ? STEPS[idx].id : 'end', miss: miss, busy: busy };
      var s = SC && SC.inspect ? SC.inspect() : {};
      Object.keys(s).forEach(function (k) { o[k] = s[k]; });
      return o;
    },
    steps: function () { return STEPS.map(function (s) { return s.id; }); },
    scene: function () { return SC ? SC.id : null; }
  } });

  window.MG = {
    scene: register,
    el: $, tween: tween, wait: wait, until: until, later: later,
    ease: { io: easeIO, out: easeOut, sb: easeSB, back: easeBack },
    say: say, camTo: camTo, camSet: camSet
  };
})();
