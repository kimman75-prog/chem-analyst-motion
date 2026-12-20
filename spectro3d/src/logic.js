// 분광광도계 상태 기계 — 순수 함수(three·DOM 없음). Node 에서 단독 시험 가능.
// 상태: OFF → BOOT → MENU → PHOTO(λ 입력) → READY(λ=540) → ZERO 완료 → READ
// v2: 셀은 사용자가 손으로 꽂는다. ZERO = B 칸 Blank, READ = 1 칸(없으면 B → 공기).

export const LAMBDA = 540;
export const STD_MIN = 0.075; // 표준 범위(설계서 1절: 5 ppm)
export const STD_MAX = 0.225; // 15 ppm
export const ABS_MAX = 3.0;
export const SLOTS = ['B', '1', '2', '3'];

// 설계서 1절 숫자 그대로. rot0 = 트레이에 처음 놓인 방향(1 = 90° 틀어짐)
export const SAMPLES = [
  { id: 'blank', name: 'Blank', short: 'B', sub: '바탕(증류수)', abs: 0.0, blank: true, rot0: 0 },
  { id: 's5', name: '5 ppm', short: '5', sub: '표준', abs: 0.075, rot0: 1 },
  { id: 's10', name: '10 ppm', short: '10', sub: '표준', abs: 0.150, rot0: 0 },
  { id: 's15', name: '15 ppm', short: '15', sub: '표준', abs: 0.225, rot0: 1 },
  { id: 'u0', name: '미지(원액)', short: '미지', sub: '미지시료', abs: 1.050, rot0: 0 },
  { id: 'u10', name: '미지(10배 희석)', short: '미지÷10', sub: '미지시료', abs: 0.105, rot0: 1 },
];
// 연습·실제 구동에서 재는 차례(Blank 는 ZERO 로)
export const RUN_ORDER = ['s5', 's10', 's15', 'u0', 'u10'];
export const RUN_REQUIRED = ['s5', 's10', 's15', 'u10'];

export function finiteOr(v, d) {
  return Number.isFinite(v) ? v : d;
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

// %T = 10^(−Abs) × 100
export function pctT(abs) {
  return 100 * Math.pow(10, -finiteOr(abs, 0));
}

export function fmtAbs(abs) {
  if (!Number.isFinite(abs)) return '-.---';
  const r = Math.round(abs * 1000) / 1000;
  return (r === 0 ? 0 : r).toFixed(3);
}

export function fmtT(abs) {
  if (!Number.isFinite(abs)) return '---.-';
  return (Math.round(pctT(abs) * 10) / 10).toFixed(1);
}

// 직접 입력 흡광도 읽기: 0.000~3.000 이 아니면 null
export function parseAbs(text) {
  const s = String(text == null ? '' : text).trim().replace(',', '.');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) return null;
  const v = Number(s);
  if (!Number.isFinite(v) || v < 0 || v > ABS_MAX) return null;
  return Math.round(v * 1000) / 1000;
}

export function inStdRange(abs) {
  return Number.isFinite(abs) && abs >= STD_MIN - 1e-9 && abs <= STD_MAX + 1e-9;
}

// 셀 방향: 0·2 = 투명면이 빛 길(z)과 나란함(▲ 가 빛 길 방향) → 꽂힘. 1·3 = 90° 틀어짐
export function rotOk(rot) {
  return (((rot % 4) + 4) % 4) % 2 === 0;
}

// 홀더 칸에 꽂을 수 있나 — null 이면 가능, 아니면 거부 이유 코드
export function checkInsert({ lidOpen, occupied, rot }) {
  if (!lidOpen) return 'lid_closed';
  if (occupied) return 'occupied';
  if (!rotOk(rot)) return 'orientation';
  return null;
}

function cellOf(v) {
  if (v == null) return null;
  if (typeof v === 'number') return { id: null, abs: clamp(finiteOr(v, 0), 0, ABS_MAX), blank: v === 0 };
  return { id: v.id || null, abs: clamp(finiteOr(v.abs, 0), 0, ABS_MAX), blank: !!v.blank, name: v.name || '' };
}

export function createLogic() {
  const s = {
    mode: 'OFF',
    boot: 0, // 0~1 자가진단 진행
    menuSel: 1,
    input: '',
    lambda: null,
    zeroed: false,
    abs: null, // 화면에 보이는 마지막 값
    readSlot: null, // 마지막으로 잰 칸('B'|'1'|null=공기)
    readId: null, // 마지막으로 잰 셀 id
    measuring: false,
    msg: '',
    lid: false, // true = 열림
    slots: { B: null, 1: null, 2: null, 3: null }, // 꽂힌 셀 { id, abs, blank }
  };

  function resetOff() {
    s.mode = 'OFF';
    s.boot = 0;
    s.input = '';
    s.lambda = null;
    s.zeroed = false;
    s.abs = null;
    s.readSlot = null;
    s.readId = null;
    s.measuring = false;
    s.msg = '';
    s.menuSel = 1;
  }

  // 결과: { sub: 자막 코드, msg?: 화면 안내(=실수), action?: 'boot'|'zero'|'read', ignored?: true }
  function key(k) {
    s.msg = '';
    if (k === 'POWER') {
      if (s.mode === 'OFF') {
        s.mode = 'BOOT';
        s.boot = 0;
        return { action: 'boot', sub: 'boot' };
      }
      resetOff();
      return { sub: 'off' };
    }
    if (s.mode === 'OFF') return { ignored: true, sub: 'need_power', err: true };
    if (s.mode === 'BOOT' || s.measuring) return { ignored: true };

    const digit = /^[0-9]$/.test(k);
    if (s.mode === 'MENU') {
      if (k === 'UP') s.menuSel = s.menuSel > 1 ? s.menuSel - 1 : 3;
      else if (k === 'DOWN') s.menuSel = s.menuSel < 3 ? s.menuSel + 1 : 1;
      let pick = null;
      if (digit && k >= '1' && k <= '3') pick = Number(k);
      if (k === 'ENTER') pick = s.menuSel;
      if (pick === 1) {
        s.mode = 'PHOTO';
        s.input = '';
        return { sub: 'photo' };
      }
      if (pick === 2 || pick === 3) {
        s.menuSel = pick;
        s.msg = 'Use 1. Photometric';
        return { msg: s.msg, sub: 'menu_other' };
      }
      if (k === 'ZERO' || k === 'READ') {
        s.msg = 'Set wavelength first';
        return { msg: s.msg, sub: 'need_lambda' };
      }
      return { sub: 'menu' };
    }

    if (s.mode === 'PHOTO') {
      if (digit) {
        if (s.input.length < 4) s.input += k;
        return { sub: 'typing' };
      }
      if (k === 'ESC') {
        if (s.input) s.input = '';
        else s.mode = 'MENU';
        return { sub: s.mode === 'MENU' ? 'menu' : 'photo' };
      }
      if (k === 'ENTER') {
        const v = Number(s.input);
        if (!s.input || !Number.isFinite(v)) {
          s.msg = 'Set wavelength first';
          return { msg: s.msg, sub: 'photo' };
        }
        if (v === LAMBDA) {
          s.lambda = LAMBDA;
          s.mode = 'READY';
          s.zeroed = false;
          s.abs = null;
          return { sub: 'ready' };
        }
        s.input = '';
        s.msg = 'Use 540 nm';
        return { msg: s.msg, sub: 'wrong_lambda' };
      }
      if (k === 'ZERO' || k === 'READ') {
        s.msg = 'Set wavelength first';
        return { msg: s.msg, sub: 'need_lambda' };
      }
      return { ignored: true };
    }

    // READY
    if (k === 'ESC') {
      s.mode = 'PHOTO';
      s.input = '';
      s.lambda = null;
      s.zeroed = false;
      s.abs = null;
      return { sub: 'photo' };
    }
    if (k === 'ZERO' || k === 'READ') {
      if (s.lid) {
        s.msg = 'Close the lid';
        return { msg: s.msg, sub: 'close_lid' };
      }
      if (k === 'ZERO' && !(s.slots.B && s.slots.B.blank)) {
        s.msg = 'Blank in B';
        return { msg: s.msg, sub: 'blank_in_b' };
      }
      if (k === 'READ' && !s.zeroed) {
        s.msg = 'Zero first';
        return { msg: s.msg, sub: 'zero_first' };
      }
      s.measuring = true;
      return { action: k === 'ZERO' ? 'zero' : 'read', sub: 'measuring' };
    }
    return { ignored: true };
  }

  function finishBoot() {
    if (s.mode !== 'BOOT') return;
    s.boot = 1;
    s.mode = 'MENU';
  }

  function finishZero() {
    s.measuring = false;
    s.zeroed = true;
    s.abs = 0;
    s.readSlot = 'B';
    s.readId = s.slots.B ? s.slots.B.id : null;
  }

  // 빛 길에 있는 칸: 1 칸 셀 → 없으면 B 칸 → 없으면 공기(0)
  function readTarget() {
    if (s.slots[1]) return '1';
    if (s.slots.B) return 'B';
    return null;
  }

  function finishRead() {
    s.measuring = false;
    const slot = readTarget();
    const c = slot ? s.slots[slot] : null;
    s.readSlot = slot;
    s.readId = c ? c.id : null;
    s.abs = clamp(finiteOr(c ? c.abs : 0, 0), 0, ABS_MAX);
    return s.abs;
  }

  function setLid(open) {
    s.lid = !!open;
  }

  // place(slot, null) = 뺌. place(slot, 0.075) 숫자도 받음(첫 판 호환)
  function place(slot, cell) {
    s.slots[slot] = cellOf(cell);
  }

  return { s, key, finishBoot, finishZero, finishRead, setLid, place, readTarget };
}

// ② 연습: 지금 상태에서 다음 할 일. view = { mode, input, zeroed, lid, measuring, slots: {B:{id}|null,...}, done: [id...] }
// 돌려줌 { code, target?, id?, slot?, digit? } — target: 'power' | 'key:X' | 'lid' | 'cell:ID' | 'none'
export function nextTask(v) {
  const slotId = (k) => (v.slots && v.slots[k] ? v.slots[k].id : null);
  if (v.mode === 'OFF') return { code: 'power', target: 'power' };
  if (v.mode === 'BOOT' || v.measuring) return { code: 'wait', target: 'none' };
  if (v.mode === 'MENU') return { code: 'menu1', target: 'key:1' };
  if (v.mode === 'PHOTO') {
    const want = String(LAMBDA);
    const inp = v.input || '';
    if (inp === want) return { code: 'enter', target: 'key:ENTER' };
    if (!want.startsWith(inp)) return { code: 'esc', target: 'key:ESC' };
    const d = want[inp.length];
    return { code: 'digit', target: 'key:' + d, digit: d };
  }
  // READY
  const done = v.done || [];
  if (!v.zeroed) {
    if (slotId('B') !== 'blank') {
      if (!v.lid) return { code: 'open_lid', target: 'lid' };
      if (slotId('B')) return { code: 'remove', target: 'cell:' + slotId('B'), id: slotId('B'), slot: 'B' };
      return { code: 'place', target: 'cell:blank', id: 'blank', slot: 'B' };
    }
    if (v.lid) return { code: 'close_lid', target: 'lid' };
    return { code: 'zero', target: 'key:ZERO' };
  }
  const next = RUN_ORDER.find((id) => !done.includes(id));
  if (!next) return { code: 'done', target: 'none' };
  if (slotId('1') === next) {
    if (v.lid) return { code: 'close_lid', target: 'lid', id: next };
    return { code: 'read', target: 'key:READ', id: next };
  }
  if (!v.lid) return { code: 'open_lid', target: 'lid', id: next };
  if (slotId('1')) return { code: 'remove', target: 'cell:' + slotId('1'), id: slotId('1'), slot: '1' };
  return { code: 'place', target: 'cell:' + next, id: next, slot: '1' };
}

// ③ 끝났나: 표준 3개 + 미지(희석) 기록
export function runComplete(done) {
  return RUN_REQUIRED.every((id) => (done || []).includes(id));
}
