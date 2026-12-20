# spectro3d 끼워 넣기(iframe) — 2026-12-20

방 앱(2D 실험실)이 흐름을 맡고, 이 3D 기계는 iframe 안에서 조작만 한다.

## 여는 주소
```
index.html?embed=1&cells=blank,5,10,15,unk_raw,unk_dil
```
- `embed=1`: 위 띠(① ② ③ 단계 고르기)·매뉴얼·안내·빠른 체험·측정 기록이 숨는다. 3D 자유 시점(휠·핀치·끌기), LCD 누르면 화면 가까이, 트레이 셀 끌어 넣기·짧게 눌러 90° 돌리기는 그대로.
- `cells=`(선택): 트레이에 놓을 셀. 이름 `blank · 5 · 10 · 15 · unk_raw(미지 원액) · unk_dil(미지 10배 희석)`. 빠지면 6개 모두. 칸 자리는 고정(B · 5 · 10 · 15 · 미지 · 미지÷10).
- 틀린 조작은 기계 LCD 영어 안내 + 짧은 한국어 알림(실수 횟수는 세지 않음).

## 바깥으로 보내는 알림 (`window.parent.postMessage`)
모두 `{ src: 'spectro3d', type, ... }`.

| type | 함께 오는 값 | 언제 |
|---|---|---|
| `zero` | `cell:'blank', slot:'B', abs:0, T:100` | ZERO(영점) 끝 |
| `read` | `cell:'5'`(또는 `unk_dil` 등 · 빈 칸이면 null), `slot:'1'`, `abs:0.075`, `T:84.1` | READ 끝(값은 LCD 와 같은 반올림) |
| `lid` | `open: true/false` | 뚜껑 열림·닫힘 끝 |
| `cellIn` | `cell, slot` | 셀이 홀더 칸에 꽂힘 |
| `cellOut` | `cell, slot` | 셀을 홀더 칸에서 들어 올림 |

## 안으로 받는 명령 (`iframe.contentWindow.postMessage`)
- `{ type: 'setCells', cells: ['blank','5','unk_dil'] }` — 트레이 셀을 바꿈(홀더에 꽂힌 셀도 빠짐).
- `{ type: 'reset' }` — 기계를 처음 상태(전원 꺼짐·뚜껑 닫힘·셀 트레이)로.

## 확인
- 2026-12-20 ego lite: `?embed=1&cells=blank,5,unk_dil` → 셀 3개(`blank · s5 · u10`), 위 띠 숨김, 오류 0. 캡처 `_qa/spectro3d_v2_41_embed.png`.
- postMessage 주고받기는 부모 창이 있어야 해서 **아직 실측 안 함**(방 앱에서 확인 필요).
