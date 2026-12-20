// 기계 LCD 화면 — 같은 그림 함수로 3D 캔버스 텍스처와 2D 확대 오버레이를 그린다.
import { fmtAbs, fmtT, LAMBDA } from './logic.js';

const MONO = '"Consolas","DejaVu Sans Mono","Menlo",monospace';
const LCD_BG = '#c9d6d8';
const LCD_INK = '#1f2a33';
const LCD_DIM = '#6d7f86';

// 확대 오버레이 이름표 자리(화면 비율 0~1) — READY 화면 배치와 같은 값
export const LABEL_POS = {
  lambda: { x: 0.37, y: 0.1 },
  abs: { x: 0.17, y: 0.406 },
  t: { x: 0.17, y: 0.71 },
};

// 화면에 보이는 글자(검사 훅도 이것을 읽는다)
export function screenModel(s, fx) {
  const m = { mode: s.mode, lines: [], msg: s.msg || '' };
  if (s.mode === 'OFF') return m;
  if (s.mode === 'BOOT') {
    const p = Math.round(s.boot * 100);
    m.lines = ['SELF TEST', 'Lamp warm-up ' + p + '%'];
    return m;
  }
  if (s.mode === 'MENU') {
    m.lines = ['MAIN MENU', '1. Photometric', '2. Spectrum', '3. Quantitation'];
    return m;
  }
  if (s.mode === 'PHOTO') {
    m.lines = ['PHOTOMETRIC', 'λ = ' + (s.input || '___') + ' nm', 'Key in λ, ENTER'];
    return m;
  }
  const measuring = s.measuring;
  m.lambda = (s.lambda || LAMBDA) + ' nm';
  m.abs = measuring ? '' : fmtAbs(s.abs);
  m.t = measuring ? '' : fmtT(s.abs);
  m.status = measuring ? 'Measuring' + '.'.repeat(1 + ((fx && fx.dots) || 0) % 3) : s.zeroed ? 'ZERO OK' : 'Press ZERO';
  // 어느 칸을 재는지(측정 중에는 잴 칸, 끝나면 잰 칸)
  const slot = measuring ? fx && fx.slot : s.readSlot;
  m.cell = slot === undefined ? '' : slot ? 'Cell ' + slot : s.zeroed || measuring ? 'Air' : '';
  m.lines = ['PHOTOMETRIC', 'λ = ' + m.lambda, 'Abs ' + m.abs, '%T ' + m.t, m.status, m.cell];
  return m;
}

export function drawScreen(ctx, w, h, s, fx) {
  const k = w / 512; // 기준 512×256
  const m = screenModel(s, fx);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (s.mode === 'OFF') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#2a2d35');
    g.addColorStop(0.45, '#15171c');
    g.addColorStop(1, '#0e0f13');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.42, 0);
    ctx.lineTo(w * 0.18, h);
    ctx.lineTo(0, h);
    ctx.fill();
    ctx.restore();
    return m;
  }
  ctx.scale(k, k);
  ctx.fillStyle = (fx && fx.blink) ? '#dfe9ea' : LCD_BG;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = LCD_INK;
  ctx.textBaseline = 'middle';

  const text = (t, x, y, size, align, color, weight) => {
    ctx.font = (weight || '600') + ' ' + size + 'px ' + MONO;
    ctx.textAlign = align || 'left';
    ctx.fillStyle = color || LCD_INK;
    ctx.fillText(t, x, y);
  };

  if (s.mode === 'BOOT') {
    text('SELF TEST', 24, 34, 30);
    const items = ['Memory', 'Lamp (W)', 'Filter', 'Detector'];
    items.forEach((it, i) => {
      const ok = s.boot > (i + 1) / (items.length + 1);
      text(it, 40, 82 + i * 30, 22, 'left', ok ? LCD_INK : LCD_DIM, '500');
      text(ok ? 'OK' : '..', 300, 82 + i * 30, 22, 'left', ok ? LCD_INK : LCD_DIM);
    });
    ctx.strokeStyle = LCD_INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 214, 464, 22);
    ctx.fillRect(28, 218, 456 * Math.max(0, Math.min(1, s.boot)), 14);
  } else if (s.mode === 'MENU') {
    text('MAIN MENU', 24, 34, 30);
    ['1. Photometric', '2. Spectrum', '3. Quantitation'].forEach((t, i) => {
      const y = 92 + i * 50;
      if (s.menuSel === i + 1) {
        ctx.fillStyle = LCD_INK;
        ctx.fillRect(20, y - 22, 472, 44);
        text(t, 36, y, 30, 'left', LCD_BG);
      } else text(t, 36, y, 30);
    });
  } else if (s.mode === 'PHOTO') {
    text('PHOTOMETRIC', 24, 34, 30);
    text('λ =', 40, 118, 48);
    ctx.strokeStyle = LCD_INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(150, 88, 210, 60);
    text(s.input || '', 345, 118, 48, 'right');
    text('nm', 380, 118, 40);
    text('Key in λ, ENTER', 40, 196, 26, 'left', LCD_DIM, '500');
  } else {
    // READY 배치 — LABEL_POS 와 같은 자리
    text('PHOTOMETRIC', 24, 26, 24, 'left', LCD_DIM);
    text('λ = ' + m.lambda, 488, 26, 28, 'right');
    ctx.fillStyle = LCD_INK;
    ctx.fillRect(16, 48, 480, 3);
    if (m.cell) text(m.cell, 488, 236, 24, 'right', LCD_INK, '700');
    if (s.measuring) {
      text(m.status, 256, 132, 44, 'center');
    } else {
      text('Abs', 24, 104, 30);
      text(m.abs, 488, 104, 70, 'right', LCD_INK, '700');
      text('%T', 24, 182, 30);
      text(m.t, 488, 182, 50, 'right');
    }
    if (!s.measuring && !m.msg) text(m.status, 24, 236, 22, 'left', LCD_DIM, '500');
  }

  if (m.msg) {
    ctx.fillStyle = LCD_INK;
    ctx.fillRect(0, 214, 512, 42);
    text('! ' + m.msg, 256, 235, 26, 'center', LCD_BG, '700');
  }
  ctx.restore();
  return m;
}
