// 3D 분광광도계 모형 — 일반적인 UV-Vis 형태(상표·로고·글자 없음). 면 수 적게, 텍스처 ≤ 512px.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const NAVY = '#2d2f5e';
const LAV = '#6e76c8';

// 축척: 모형 1 단위 = 100 mm. 몸체 가로 420 · 높이 130(뚜껑까지 190) · 깊이 260 mm.
// 셀은 실제 크기 12.5 × 12.5 × 45 mm = 0.125 × 0.125 × 0.45 단위.
export const MM = 0.01;
export const BODY = { w: 4.2, h: 1.3, d: 2.6 };
export const SLOT_X = { B: -1.53, 1: -1.21, 2: -0.89, 3: -0.57 };
export const SLOT_Z = -0.05;
export const HOLDER_TOP = 1.46;
export const CELL = { w: 12.5 * MM, h: 45 * MM, sink: 0.2 };
// 셀 트레이(기계 왼쪽 앞 책상 위) — 6칸, x 방향으로 0.24 간격
export const TRAY = { x: -1.25, z: 1.95, top: 0.16, gap: 0.24 };
export function trayPos(i, n = 6) {
  return { x: TRAY.x + (i - (n - 1) / 2) * TRAY.gap, y: TRAY.top - 0.1 + CELL.h / 2, z: TRAY.z };
}
export const LID_OPEN = -1.75; // 경첩 회전(rad)
export const KEY_DEPTH = 0.045;

const std = (color, rough = 0.62, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.0, ...extra });

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function tri(ctx, cx, cy, r, dir) {
  // dir: 'up' | 'down' | 'left' | 'right'
  const a = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
  const p = [-a[1], a[0]];
  ctx.beginPath();
  ctx.moveTo(cx + a[0] * r, cy + a[1] * r);
  ctx.lineTo(cx - a[0] * r * 0.7 + p[0] * r, cy - a[1] * r * 0.7 + p[1] * r);
  ctx.lineTo(cx - a[0] * r * 0.7 - p[0] * r, cy - a[1] * r * 0.7 - p[1] * r);
  ctx.closePath();
  ctx.fill();
}

function keyLabelTex(label, bg, ink) {
  const wide = label === 'ENTER';
  return canvasTex(wide ? 512 : 128, 64, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink;
    if (label === 'UP' || label === 'DOWN') {
      tri(ctx, w / 2, h / 2, 16, label === 'UP' ? 'up' : 'down');
      return;
    }
    const size = wide ? 34 : label.length > 3 ? 26 : label.length > 1 ? 30 : 40;
    ctx.font = '700 ' + size + 'px "Segoe UI","Noto Sans KR",Arial,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 2);
  });
}

// 바닥 그림자(한 번 굽는 부드러운 그림)
function floorShadow() {
  const tex = canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(45,47,94,0.30)');
    g.addColorStop(0.55, 'rgba(45,47,94,0.14)');
    g.addColorStop(1, 'rgba(45,47,94,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 4.4),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.003;
  m.renderOrder = -1;
  return m;
}

// KMnO₄ 액체 색: 흡광도가 클수록 진한 보라
// v2: 15 ppm 이 연하게 보이던 문제 → 곡선을 가파르게(5 ppm 0.41 · 10 ppm 0.65 · 15 ppm 0.79 · 원액 1.0)
export function liquidK(abs) {
  const a = Math.max(0, Math.min(3, Number.isFinite(abs) ? abs : 0));
  return 1 - Math.exp(-a * 7);
}
export function liquidColor(abs) {
  const pale = new THREE.Color('#eef0fa');
  const deep = new THREE.Color('#5a1270');
  return pale.lerp(deep, liquidK(abs));
}

let frostTex = null;
let clearMat = null;

// 셀(투명면 ±z = 빛 길, 불투명면 ±x 에 ▲ 빛 방향 표시)
export function makeCell(abs) {
  if (!frostTex) {
    frostTex = canvasTex(64, 160, (ctx, w, h) => {
      ctx.fillStyle = '#f1f1f6';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = NAVY;
      tri(ctx, w / 2, 40, 27, 'left'); // 텍스처 왼쪽 = 셀 +z 쪽(빛이 나가는 쪽) — v2 크게
    });
    clearMat = new THREE.MeshStandardMaterial({
      color: '#e8f0ff', transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false,
    });
  }
  const frostL = new THREE.MeshStandardMaterial({ map: frostTex, transparent: true, opacity: 0.86, roughness: 0.9 });
  // −x 면은 u 축이 반대 → 좌우 뒤집어 화살표가 같은 빛 방향(+z)을 가리키게
  const flip = frostTex.clone();
  flip.wrapS = THREE.RepeatWrapping;
  flip.repeat.x = -1;
  flip.offset.x = 1;
  const frostR = new THREE.MeshStandardMaterial({ map: flip, transparent: true, opacity: 0.86, roughness: 0.9 });
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const g = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(CELL.w, CELL.h, CELL.w),
    [frostL, frostR, hidden, clearMat, clearMat, clearMat]
  );
  glass.renderOrder = 3;
  g.add(glass);
  // 유리 모서리 선 — 셀이 상자로 읽히게
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(glass.geometry),
    new THREE.LineBasicMaterial({ color: '#8f95c4', transparent: true, opacity: 0.9 })
  );
  edge.renderOrder = 4;
  g.add(edge);
  // 시료 70 % 높이
  const liq = new THREE.Mesh(
    new THREE.BoxGeometry(CELL.w * 0.8, CELL.h * 0.7, CELL.w * 0.8),
    new THREE.MeshStandardMaterial({
      color: liquidColor(abs), transparent: true, opacity: 0.94, roughness: 0.35,
      emissive: liquidColor(abs), emissiveIntensity: 0.18,
    })
  );
  liq.position.y = -CELL.h / 2 + 0.015 + (CELL.h * 0.7) / 2;
  liq.renderOrder = 2;
  g.add(liq);
  // 윗면 ▲(위에서도 빛 길 방향이 보이게) — +z 를 가리킨다
  const ts = new THREE.Shape();
  const r = CELL.w * 0.62;
  ts.moveTo(0, r);
  ts.lineTo(-r * 0.85, -r * 0.6);
  ts.lineTo(r * 0.85, -r * 0.6);
  ts.closePath();
  const tg = new THREE.ExtrudeGeometry(ts, { depth: 0.008, bevelEnabled: false });
  tg.rotateX(Math.PI / 2); // shape +y → 월드 +z
  const top = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: NAVY, roughness: 0.5 }));
  top.position.y = CELL.h / 2 + 0.012;
  g.add(top);
  g.userData.abs = abs;
  return g;
}

export function seatedY() {
  return HOLDER_TOP - CELL.sink + CELL.h / 2;
}

export function buildMachine() {
  const root = new THREE.Group();
  const pick = [];
  const body = std('#e3dfd7', 0.6);
  const bodyDark = std('#d6d2c9', 0.66);
  const navy = std(NAVY, 0.5);
  const lav = std(LAV, 0.45);

  root.add(floorShadow());

  // 몸체
  const base = new THREE.Mesh(new RoundedBoxGeometry(BODY.w, BODY.h, BODY.d, 3, 0.12), body);
  base.position.y = BODY.h / 2;
  root.add(base);
  // 앞면 연보라 띠
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(BODY.w - 0.4, 0.05, 0.02), lav);
  stripe.position.set(0, 0.32, BODY.d / 2 + 0.005);
  root.add(stripe);
  // 앞면 환기구 홈(남색 얇은 줄 3개)
  for (let i = 0; i < 3; i++) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.025, 0.02), bodyDark);
    v.position.set(0.75, 0.62 + i * 0.12, BODY.d / 2 + 0.005);
    root.add(v);
  }

  // 시료실 바닥(안쪽, 진한 회색)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.02, 1.7), std('#5a5d72', 0.8));
  floor.position.set(-1.05, BODY.h + 0.01, -0.1);
  root.add(floor);

  // 셀 홀더(B·1·2·3)
  const holderMat = std('#3e4157', 0.7);
  const holder = new THREE.Mesh(new THREE.BoxGeometry(1.3, HOLDER_TOP - BODY.h, 0.42), holderMat);
  holder.position.set(-1.05, (HOLDER_TOP + BODY.h) / 2, SLOT_Z);
  root.add(holder);
  const holeMat = new THREE.MeshBasicMaterial({ color: '#12131b' });
  const beamMat = new THREE.MeshBasicMaterial({ color: '#b9bdf0' });
  const slotRings = {};
  for (const [slot, x] of Object.entries(SLOT_X)) {
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), holeMat);
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(x, HOLDER_TOP + 0.002, SLOT_Z);
    root.add(hole);
    // 빛 길(가는 연보라 선) — z 방향으로 셀을 지난다
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.42), beamMat);
    beam.position.set(x, HOLDER_TOP + 0.004, SLOT_Z);
    root.add(beam);
    // 자리 이름표
    const lab = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.16),
      new THREE.MeshBasicMaterial({
        map: canvasTex(64, 64, (ctx, w, h) => {
          ctx.fillStyle = '#3e4157';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 44px "Segoe UI",Arial,sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(slot, w / 2, h / 2 + 2);
        }),
      })
    );
    lab.rotation.x = -Math.PI / 2;
    lab.position.set(x, HOLDER_TOP + 0.003, SLOT_Z + 0.21 + 0.06);
    root.add(lab);
    // 꽂을 자리 표시 고리(측정 때만 보임)
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.15, 0.18, 4, 1),
      new THREE.MeshBasicMaterial({ color: LAV, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.rotation.z = Math.PI / 4;
    ring.position.set(x, HOLDER_TOP + 0.006, SLOT_Z);
    ring.visible = false;
    root.add(ring);
    slotRings[slot] = ring;
  }
  // 빛 길 앞뒤 창(작은 연보라 점)
  for (const z of [-0.95, 0.75]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.02), beamMat);
    win.position.set(-1.05, BODY.h + 0.08, z);
    root.add(win);
  }

  // 셀 투입 뚜껑(뒤 모서리 경첩)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(-1.05, BODY.h, -1.05);
  root.add(lidPivot);
  const lidMat = std('#ebe8e1', 0.55);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.6, 1.95, 2, 0.08), lidMat);
  lid.position.set(0, 0.3, 0.975);
  lid.userData.pick = { type: 'lid' };
  lidPivot.add(lid);
  pick.push(lid);
  const lidLip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), lav);
  lidLip.position.set(0, 0.16, 1.98);
  lidLip.userData.pick = { type: 'lid' };
  lidPivot.add(lidLip);
  pick.push(lidLip);

  // 조작부(비탈 콘솔) — 옆에서 본 사다리꼴을 x 로 밀어냄
  const sh = new THREE.Shape();
  const P = [[1.25, 0], [-1.25, 0], [-1.25, 1.0], [1.1, 0.15]]; // [z, y]
  sh.moveTo(-P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) sh.lineTo(-P[i][0], P[i][1]);
  sh.closePath();
  const cg = new THREE.ExtrudeGeometry(sh, { depth: 2.0, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
  cg.rotateY(Math.PI / 2);
  const consoleM = new THREE.Mesh(cg, body);
  consoleM.position.set(0.03, BODY.h - 0.02, 0);
  root.add(consoleM);

  const slope = Math.atan2(1.0 - 0.15, 2.35);
  const panel = new THREE.Group();
  panel.position.set(1.03, BODY.h - 0.02 + (0.15 + 1.0) / 2 + 0.045, (1.1 - 1.25) / 2 + 0.0);
  panel.rotation.x = slope;
  root.add(panel);

  // LCD
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.03, 0.94), std('#3a3c52', 0.5));
  bezel.position.set(0, 0.0, -0.66);
  panel.add(bezel);
  const sc = document.createElement('canvas');
  // v2: 확대해서 읽으므로 1024 × 512(텍스처 1024 이하 원칙)
  sc.width = 1024;
  sc.height = 512;
  const screenTex = new THREE.CanvasTexture(sc);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 16;
  const lcdGeo = new THREE.PlaneGeometry(1.6, 0.8);
  lcdGeo.rotateX(-Math.PI / 2);
  const screen = new THREE.Mesh(lcdGeo, new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.set(0, 0.017, -0.66);
  screen.userData.pick = { type: 'screen' };
  panel.add(screen);
  pick.push(screen);

  // 키패드
  const rows = [
    ['7', '8', '9', 'ESC'],
    ['4', '5', '6', 'ZERO'],
    ['1', '2', '3', 'READ'],
    ['0', '.', 'UP', 'DOWN'],
    ['ENTER'],
  ];
  const keys = {};
  const keyGeo = new THREE.BoxGeometry(0.34, 0.08, 0.19);
  const wideGeo = new THREE.BoxGeometry(1.54, 0.08, 0.19);
  const side = std('#c9c6d6', 0.6);
  rows.forEach((row, r) => {
    row.forEach((k, c) => {
      const accent = k === 'READ' || k === 'ZERO' || k === 'ENTER';
      const bg = accent ? LAV : '#f7f7fb';
      const ink = accent ? '#ffffff' : NAVY;
      const top = new THREE.MeshStandardMaterial({ map: keyLabelTex(k, bg, ink), roughness: 0.5 });
      const sideM = accent ? lav : side;
      const m = new THREE.Mesh(k === 'ENTER' ? wideGeo : keyGeo, [sideM, sideM, top, sideM, sideM, sideM]);
      const x = k === 'ENTER' ? 0 : -0.6 + c * 0.4;
      m.position.set(x, 0.04, -0.02 + r * 0.245);
      m.userData.pick = { type: 'key', key: k };
      m.userData.restY = 0.04;
      panel.add(m);
      pick.push(m);
      keys[k] = m;
    });
  });
  // 키패드 바탕 판
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.02, 1.26), std('#d4d0c8', 0.7));
  pad.position.set(0, 0.0, 0.47);
  panel.add(pad);

  // 앞면 오른쪽 전원 스위치(로커) — v2: 정면에서 보이게 옆면 → 앞면
  const power = new THREE.Group();
  power.position.set(1.62, 0.7, BODY.d / 2 + 0.01);
  root.add(power);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.03), navy);
  power.add(plate);
  const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.07), lav);
  rocker.position.z = 0.04;
  rocker.rotation.x = -0.18;
  rocker.userData.pick = { type: 'power' };
  power.add(rocker);
  pick.push(rocker, plate);
  plate.userData.pick = { type: 'power' };
  // 전원 표시등(화면 옆)
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), new THREE.MeshBasicMaterial({ color: '#8b8e9c' }));
  led.geometry.rotateX(-Math.PI / 2);
  led.position.set(0.78, 0.02, -1.18);
  panel.add(led);

  // 책상(연한 판) — 셀 트레이가 놓이는 자리
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshStandardMaterial({ color: '#f3f4fa', roughness: 0.95 })
  );
  desk.rotation.x = -Math.PI / 2;
  desk.position.set(0, -0.002, 0.8);
  desk.renderOrder = -2;
  root.add(desk);

  // 셀 트레이(6칸) + 칸 이름표
  const tray = new THREE.Group();
  const tw = TRAY.gap * 6 + 0.1;
  const tb = new THREE.Mesh(new RoundedBoxGeometry(tw, TRAY.top, 0.34, 2, 0.03), std('#d9dcef', 0.7));
  tb.position.set(TRAY.x, TRAY.top / 2, TRAY.z);
  tray.add(tb);
  const trayLabels = ['B', '5', '10', '15', '미지', '미지÷10'];
  trayLabels.forEach((t, i) => {
    const p = trayPos(i);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ color: '#5a5d72' }));
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(p.x, TRAY.top + 0.002, p.z);
    tray.add(hole);
    const lab = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.1),
      new THREE.MeshBasicMaterial({
        map: canvasTex(176, 80, (ctx, w, h) => {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = NAVY;
          ctx.font = '700 ' + (t.length > 3 ? 30 : 46) + 'px "Noto Sans KR","Malgun Gothic","Segoe UI",sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(t, w / 2, h / 2 + 2);
        }),
      })
    );
    lab.position.set(p.x, TRAY.top * 0.5, TRAY.z + 0.171);
    tray.add(lab);
  });
  root.add(tray);

  return { root, pick, lidPivot, lid, keys, screen, screenTex, screenCanvas: sc, panel, rocker, led, slotRings, bezel, pad, tray: tb };
}

export function slotWorld(slot) {
  return new THREE.Vector3(SLOT_X[slot], seatedY(), SLOT_Z);
}
