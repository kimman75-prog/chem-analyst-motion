/* 공통 소품 — 여러 파트 장면이 같이 쓰는 그림 조각(엔진 뒤, 장면 파일 앞에 싣는다)
 *  - BOD병 모양(① 채수의 BOTTLE 과 같은 path) · 병 몸통 글자표(BOD / 300 mL) · 물방울 모양
 *  - 글자·색은 속성으로 직접 적는다(장면 css 의 .sv-sub 숨김 규칙과 겹치지 않게 class 를 쓰지 않음).
 */
(function () {
  'use strict';
  function r1(v) { return Math.round(v * 10) / 10; }

  /** BOD병 300 mL 겉모양(가운데 x = 1000, 바닥 y = 780, 입구 y = 479) */
  var BOD = 'M890 760 Q890 780 910 780 L1090 780 Q1110 780 1110 760 L1110 612 C1110 560 1040 552 1036 520 L1036 489 L1046 479 L954 479 L964 489 L964 520 C960 552 890 560 890 612 Z';

  /** 병 몸통 글자표 — 젖빛 네모 위에 「BOD」, 아래 줄 「300 mL」(차콜, 굵기 700). cx·cy = 글자표 가운데 */
  function bodLabel(cx, cy) {
    var ink = '#34374e';
    return '<g class="bod-label">' +
      '<rect x="' + (cx - 50) + '" y="' + (cy - 31) + '" width="100" height="62" rx="9" fill="#ffffff" fill-opacity=".8" stroke="#c9cdec" stroke-width="1.5"/>' +
      '<text x="' + cx + '" y="' + (cy - 3) + '" text-anchor="middle" style="font-size:23px;font-weight:700;letter-spacing:.06em;fill:' + ink + '">BOD</text>' +
      '<text x="' + cx + '" y="' + (cy + 20) + '" text-anchor="middle" style="font-size:16px;font-weight:700;fill:' + ink + '">300 mL</text>' +
      '</g>';
  }

  /** 물방울 모양(위가 뾰족) path d — 동그란 점은 기포로 읽히므로 쓰지 않는다. (x, y) = 방울 가운데, r = 반지름 */
  function dropD(x, y, r) {
    var h = r * 1.6;
    return 'M' + r1(x) + ' ' + r1(y - h) + ' Q' + r1(x + r) + ' ' + r1(y) + ' ' + r1(x) + ' ' + r1(y + r) + ' Q' + r1(x - r) + ' ' + r1(y) + ' ' + r1(x) + ' ' + r1(y - h) + 'Z';
  }

  window.MGP = { BOD: BOD, bodLabel: bodLabel, dropD: dropD };
})();
