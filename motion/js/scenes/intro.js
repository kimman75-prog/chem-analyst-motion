/* 파트 0 시작 화면 — 영상 맨 앞: 제목 · 시험 방법 · 출처 + 진행 단추 3개
 *  문구는 SRC 표 한 곳에서만 고친다(MG.src 로 js/menu.js 가 읽어 화면을 그린다 — 그림·단추는 menu.js · css/menu.css).
 *  ※ 근거 = 설계서 D:\DB\5_app\chem_lab_motion\00_장면설계.md 0절(정본 순서: 사용자 책 → 유튜브 보조).
 */
(function () {
  'use strict';
  var SRC = {
    title: '화학분석기능사 실기 시험방법',
    item: '작업형 · 흡광광도법',
    method: '흡광광도법 (KMnO₄ 검량선) · 측정 파장 540 nm',
    refs: [
      'Win-Q 화학분석기능사 필기+실기 PART 03 CHAPTER 02 실기 작업형',
      '보조: 한국산업인력공단 화학분석기능사 실기시험 교육 영상'
    ]
  };
  MG.src = SRC;

  MG.scene({
    id: 'intro',
    part: 0,
    docTitle: SRC.title,
    brand: '흡광광도법 · 시작',
    label: '시작 화면',
    defs: '',
    svg: '',
    cams: { wide: [60, 140, 1540, 800] },
    home: 'wide',
    title: { x: -2000, y: -2000, h: '', sub: '' },   // 제목은 HTML 시작 화면(menu.js)이 맡는다
    done: {
      label: ' ',
      sub: function () { return ''; },
      say: function () { return ''; }
    },
    steps: [],
    fresh: function () {},
    render: function () {},
    inspect: function () { return {}; }
  });
})();
