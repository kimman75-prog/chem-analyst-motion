/* 3 분광광도계 — 켜기 · 예열 · 메뉴 1. Photometric · 파장 540 nm · 화면 읽는 법 · Blank 로 0 맞추기
 *  - 근거: 00_장면설계.md P5(S14 전원·메뉴 · S15 파장 · S16 화면 읽기) · P7 S20(뚜껑 닫고 ZERO → 0.000 · 100.0 %T)
 *  - 그림: js/chem_spectro.js(MG.spec) 의 분광광도계 정면 + LCD 글자. 그림 파일 0장.
 *  - v2(2026-12-20): 버튼 고르기 3지선다(P01 전원·P02 메뉴·P05 ZERO)는 뺐다 → P3D = 3D 분광광도계(../spectro3d iframe, MG.s3d)를 직접 조작.
 *    남긴 지식 확인 = P03 파장(앞) · P04 Abs/%T 읽기(뒤). 2D 정면 그림은 LCD 값 카드로만 쓴다.
 */
(function (MG) {
  'use strict';
  if (!MG || !MG.spec || !MG.s3d) { if (window.console) console.warn('photometer: js/chem_spectro.js · js/spectro3d_embed.js 가 먼저 실려야 해요'); return; }

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo, SP = MG.spec;
  var easeIO = MG.ease.io, easeOut = MG.ease.out;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  var CAM = {
    all: [240, 200, 1360, 800],
    lcd: [290, 360, 800, 670],
    keys: [290, 360, 1320, 770],
    pow: [280, 360, 820, 780]
  };

  var DEFS = SP.DEFS;
  var SVG = [
    '<rect x="-900" y="790" width="3400" height="6" fill="#e6e8f6"/>',
    '<rect x="-900" y="796" width="3400" height="500" fill="#f5f6fd"/>',
    SP.meter(SP.cell('phCell', 1070, 300, .9, SP.color(0), { frost: true, label: 'B' })),
    // 누름 표시(손가락 끝 자리)
    '<g id="phTap" opacity="0"><circle r="36" fill="#6e76c8" fill-opacity=".16" stroke="#6e76c8" stroke-width="3.5"/><circle r="11" fill="#6e76c8"/></g>',
    // 화면 이름표(화면 읽기 단계)
    '<g id="phTags" opacity="0">',
    '<path d="M752 551 H812" stroke="#c0505a" stroke-width="3"/><rect x="812" y="526" width="190" height="50" rx="12" fill="#fff" stroke="#c0505a" stroke-width="2.5"/>',
    '<text x="907" y="559" style="font-size:22px;font-weight:800;fill:#c0505a;text-anchor:middle">Abs = 흡광도</text>',
    '<path d="M752 606 H812" stroke="#8a90c8" stroke-width="3" stroke-dasharray="6 5"/><rect x="812" y="584" width="190" height="46" rx="12" fill="#fff" stroke="#8a90c8" stroke-width="2"/>',
    '<text x="907" y="614" style="font-size:20px;font-weight:700;fill:#5b5f78;text-anchor:middle">%T = 투과율</text>',
    '</g>'
  ].join('\n');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    if (MG.s3d) { MG.s3d.hide(); MG.s3d.reset(); }
    S = { t: 0, pow: 0, boot: 0, mode: 'off', lam: '', abs: '', tv: '', msg: '', menuHi: 0, lid: 0, cellV: 0, cellY: 0,
      key: '', keyV: 0, tx: 0, ty: 0, tapV: 1, hiA: 0, hiT: 0, tags: 0, blink: 0 };
  }
  function put(o) { Object.keys(o).forEach(function (k) { S[k] = o[k]; }); }

  function screen() {
    if (S.mode === 'off') return { on: 0 };
    if (S.mode === 'boot') return { l1: 'SELF TEST', l2: S.boot < 1 ? 'Lamp warming up…' : 'Ready', l3: 'λ check · Dark check', bar: S.boot };
    if (S.mode === 'menu') return { l1: 'MENU', l2: '1. Photometric', l3: '2. Spectrum', l4: '3. Quantitation', hi: S.menuHi ? 2 : 0 };
    return { l1: 'Photometric', l2: 'λ = ' + (S.lam || '_ _ _') + ' nm', l3: S.msg, absK: S.msg ? '' : 'Abs', abs: S.msg ? '' : S.abs, tK: S.msg ? '' : '%T', t: S.msg ? '' : S.tv };
  }

  function render(dt) {
    S.t += dt;
    SP.power(S.pow);
    SP.lcd(screen());
    SP.lid(S.lid);
    SP.press(S.key, S.keyV);
    var c = $('phCell');
    c.style.opacity = r2(S.cellV);
    c.setAttribute('transform', 'translate(1070 ' + r1(300 + 262 * S.cellY) + ') scale(.9)');
    var tp = $('phTap');
    tp.style.opacity = r2(Math.max(0, 1 - S.tapV));
    tp.setAttribute('transform', 'translate(' + S.tx + ' ' + S.ty + ') scale(' + r2(.7 + .6 * S.tapV) + ')');
    $('spHiAbs').style.opacity = r2(S.hiA);
    $('spHiT').style.opacity = r2(S.hiT);
    $('phTags').style.opacity = r2(S.tags);
    $('spAbs').style.opacity = S.blink > 0 && Math.floor(S.t * 8) % 2 ? .15 : 1;
  }

  // ───────────────────────────── 동작 조각
  function tap(x, y) { S.tx = x; S.ty = y; S.tapV = 0; return tween(S, 'tapV', 1, .55, easeOut); }
  function hit(name) {
    var k = SP.KEYS[name];
    S.key = name; S.keyV = 1; tap(k.cx, k.cy);
    return wait(170).then(function () { return tween(S, 'keyV', 0, .18); });
  }
  function typeKeys(list, each) {
    var p = Promise.resolve();
    list.forEach(function (n) { p = p.then(function () { return hit(n); }).then(function () { if (each) each(n); return wait(260); }); });
    return p;
  }

  // ───────────────────────────── 단계별 시작 상태(?step= 바로 가기)
  var SETUP = {
    P03: function () { fresh(); put({ pow: 1, boot: 1, mode: 'photo' }); },
    P3D: function () { fresh(); put({ pow: 1, boot: 1, mode: 'photo', lam: '540', abs: '-.---', tv: '---.-' }); },
    P04: function () { fresh(); put({ pow: 1, boot: 1, mode: 'photo', lam: '540', abs: '0.000', tv: '100.0' }); }
  };

  // 3D 기계에서 할 일 — 같은 출처(http)면 기계 상태로 하나씩 ✓, 아니면 zero 알림 때 모두 ✓(spectro3d 는 540 nm 가 아니면 ZERO 가 안 됨)
  var T3 = [
    { k: 'pow', t: '전원', live: function (s) { return s.mode && s.mode !== 'OFF'; } },
    { k: 'menu', t: '1. Photometric', live: function (s) { return s.mode && ['OFF', 'BOOT', 'MENU'].indexOf(s.mode) < 0; } },
    { k: 'lam', t: '5·4·0 ENTER', live: function (s) { return String(s.lambda) === '540'; } },
    { k: 'cell', t: 'Blank → B 칸', live: function (s) { return !!(s.slots && s.slots.B === 'blank'); } },
    { k: 'zero', t: '뚜껑 닫고 ZERO', live: function (s) { return !!s.zeroed; } }
  ];

  var STEPS = [
    {
      id: 'P03', name: '파장 540 nm', cam: 'keys',
      guide: 'KMnO₄ 를 잴 파장을 넣어요.\n어떻게 누를까요?',
      enter: function () { put({ pow: 1, boot: 1, mode: 'photo' }); return null; },
      ch: [
        { t: '5 · 4 · 0 → ENTER (540 nm)', ok: true },
        { t: '4 · 5 · 0 → ENTER (450 nm)', bad: 'KMnO₄ 는 지정 파장 540 nm 에서 재요.\n450 nm 는 이 시험에서 쓰는 파장이 아니에요.' },
        { t: '파장은 처음 값 그대로 두고 재요', bad: '파장을 정하지 않으면 엉뚱한 빛으로 재요.\n540 nm 를 넣고 ENTER.' }
      ],
      setup: SETUP.P03,
      run: function () {
        say('5 · 4 · 0 그리고 ENTER.', 'ok');
        return typeKeys(['5', '4', '0'], function (n) { S.lam += n; })
          .then(function () { return hit('ENT'); })
          .then(function () { S.abs = '-.---'; S.tv = '---.-'; say('λ = 540 nm — 이제 3D 기계에서 직접 해 봐요.', 'ok'); return wait(1500); });
      }
    },
    MG.s3d.step({
      id: 'P3D', name: '3D 켜기·영점', cam: 'all', cells: ['blank'],
      guide: '3D 기계를 직접 다뤄요. 전원 → 1 → 5·4·0 ENTER\n→ Blank 셀을 B 칸에 → 뚜껑 닫고 ZERO.',
      tasks: T3,
      msg: function (d, c) {
        if (d.type === 'cellIn') {
          if (d.cell === 'blank' && d.slot === 'B') { c.check('cell'); c.api.ok('Blank 셀이 B 칸에 들어갔어요.\n뚜껑을 닫고 ZERO.'); }
          else c.api.info('영점은 Blank(정제수) 셀을 B 칸에 넣고 맞춰요.');
          return false;
        }
        if (d.type === 'zero') { c.api.ok('Abs 0.000 · %T 100.0 — 영점이 맞았어요.'); return true; }
        return false;
      },
      demo: [{ type: 'cellIn', cell: 'blank', slot: 'B' }, { type: 'lid', open: false }, { type: 'zero', cell: 'blank', slot: 'B', abs: 0, T: 100 }],
      setup: SETUP.P3D,
      run: function () {
        put({ pow: 1, boot: 1, mode: 'photo', lam: '540', abs: '0.000', tv: '100.0', lid: 0, msg: '' });
        return camTo('lcd', 1).then(function () { return wait(300); });
      }
    }),
    {
      id: 'P04', name: '화면 읽기', cam: 'lcd',
      guide: '화면에 Abs 와 %T 가 같이 떠요.\n답안에는 무엇을 적을까요?',
      ch: [
        { t: 'Abs(흡광도) — 소수 셋째 자리까지', ok: true },
        { t: '%T(투과율) 값을 적어요', bad: '답안은 흡광도(Abs)를 적어요.\n%T 는 투과율이에요.' },
        { t: 'Abs 를 소수 첫째 자리까지만', bad: '흡광도는 소수 셋째 자리까지 —\n0.075 처럼 적어요.' }
      ],
      setup: SETUP.P04,
      run: function () {
        return tween(S, 'hiA', 1, .4, easeOut)
          .then(function () { say('큰 글자 Abs 가 흡광도 — 이 값을 적어요.', 'ok'); return tween(S, 'tags', 1, .5, easeOut); })
          .then(function () { return tween(S, 'hiT', 1, .4); })
          .then(function () { say('아래 작은 %T 는 투과율이에요.\nAbs 를 소수 셋째 자리까지.', 'ok'); return wait(2300); })
          .then(function () { tween(S, 'tags', 0, .4); tween(S, 'hiT', 0, .4); return tween(S, 'hiA', 0, .4); });
      }
    }
  ];

  MG.scene({
    id: 'photometer',
    part: 3,
    docTitle: '분광광도계 모션그래픽',
    brand: '흡광광도법 · ③ 분광광도계',
    label: '분광광도계 장면',
    defs: DEFS,
    svg: SVG,
    cams: CAM,
    home: 'all',
    title: { x: 300, y: 262, h: '③ 분광광도계', sub: '전원 · 예열 · 540 nm · Blank 로 0 맞추기' },
    done: {
      label: '분광광도계 준비 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · λ 540 nm · 영점 0.000'; },
      say: function (miss) { return (miss ? '틀린 동작은 다시 하며 익혔어요.\n' : '한 번도 틀리지 않았어요.\n') + '다음은 셀 준비예요.'; }
    },
    next: { k: '→', t: '④ 셀 준비', scene: 'cell' },
    steps: SP.mix(STEPS),
    fresh: fresh,
    mount: function () { $('app').classList.add('sc-ph'); SP.autoFit(CAM); },
    render: render,
    outro: function () { return camTo('all', 1.4); },
    inspect: function () {
      return { pow: r2(S.pow), mode: S.mode, lam: S.lam, lid: r2(S.lid), abs: S.abs, tv: S.tv,
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
