// Spectro3D v2 — 3D 분광광도계: ① 사용법 → ② 연습 → ③ 실제 구동 (+ ?embed=1 끼워 넣기)
// 원칙(engine3d): 바뀔 때만 렌더(controls 'change' 로도) · 카메라 NaN 가드 · 누름/끌기 구분 · 검사 훅
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  createLogic, SAMPLES, fmtAbs, fmtT, parseAbs, inStdRange, finiteOr, LAMBDA,
  checkInsert, nextTask, runComplete, rotOk, SLOTS,
} from './logic.js';
import { drawScreen, screenModel } from './screen.js';
import {
  buildMachine, makeCell, slotWorld, trayPos, liquidK, LID_OPEN, KEY_DEPTH, HOLDER_TOP, CELL, SLOT_X, SLOT_Z, TRAY,
} from './machine.js';

const errors = [];
window.addEventListener('error', (e) => errors.push(String(e.message || e)));
window.addEventListener('unhandledrejection', (e) => errors.push('promise: ' + String(e.reason)));

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const canvas = $('gl');
const LCD_W = 1024;
const LCD_H = 512;

// ---------- 끼워 넣기(?embed=1) ----------
const params = new URLSearchParams(location.search);
const EMBED = params.get('embed') === '1';
// 바깥 이름 ↔ 안쪽 id
const CODE = { blank: 'blank', s5: '5', s10: '10', s15: '15', u0: 'unk_raw', u10: 'unk_dil', custom: 'custom' };
const FROM_CODE = Object.fromEntries(Object.entries(CODE).map(([k, v]) => [v, k]));
function parseCellList(list) {
  if (!list) return null;
  const arr = Array.isArray(list) ? list : String(list).split(',');
  const ids = arr.map((x) => String(x).trim()).map((x) => FROM_CODE[x] || x).filter((id) => SAMPLES.some((s) => s.id === id));
  return ids.length ? ids : null;
}
let trayList = parseCellList(params.get('cells'));
function post(type, data) {
  if (window.parent === window) return;
  try {
    window.parent.postMessage({ src: 'spectro3d', type, ...data }, '*');
  } catch (e) {
    /* 무시 */
  }
}

// ---------- 장면 ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.03, 80);
scene.add(new THREE.HemisphereLight(0xffffff, 0xd9dbea, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(3, 6, 5);
scene.add(sun);
const fillL = new THREE.DirectionalLight(0xe6e8ff, 0.5);
fillL.position.set(-5, 2, 2);
scene.add(fillL);

const M = buildMachine();
scene.add(M.root);
scene.updateMatrixWorld(true);

let L = createLogic();
let S = L.s;
const sctx = M.screenCanvas.getContext('2d');
const fx = { dots: 0, blink: false, slot: undefined };
let busy = false; // 빠른 체험 자동 동작 중
let renders = 0;
let epoch = 0; // 모드 바꾸면 늘림 — 오래된 비동기 동작 무시
let appMode = 'manual'; // manual | practice | real | embed
let records = {}; // id → { name, abs }
let mistakes = 0;
let runT0 = 0;
let runEnd = 0;
let resultShown = false;

// ---------- 그리기(바뀔 때만) ----------
let raf = 0;
const tweens = [];
function invalidate() {
  if (!raf) raf = requestAnimationFrame(frame);
}
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const easeIn = (k) => k * k;
function tween(sec, fn, ez = ease) {
  return new Promise((res) => {
    tweens.push({ t0: -1, dur: Math.max(1, sec * 1000), fn, ez, res });
    invalidate();
  });
}
const wait = (sec) => tween(sec, () => {});

function frame(now) {
  raf = 0;
  const list = tweens.slice();
  for (const t of list) {
    if (t.t0 < 0) t.t0 = now;
    const k = Math.min(1, (now - t.t0) / t.dur);
    t.fn(t.ez(k), k);
    if (k >= 1) {
      tweens.splice(tweens.indexOf(t), 1);
      t.res();
    }
  }
  guardCamera();
  renderer.render(scene, camera);
  renders++;
  if (tweens.length) invalidate();
}

// ---------- 누름·끌기 입력(OrbitControls 보다 먼저 등록 — 셀을 잡으면 시점 조작을 끈다) ----------
const ray = new THREE.Raycaster();
ray.params.Line.threshold = 0.004;
const ndc = new THREE.Vector2();
const TAP_PX = 6;
const TAP_MS = 400;
const pointers = new Set();
let gesture = null; // { kind:'cell'|'tap', id, pointerId, x0, y0, t0, moved, dragging, pick }
let selected = null; // 마지막으로 만진 셀 id(↻ 돌리기 단추)
let lastUp = null; // 검사용: 마지막 뗌 판정
canvas.addEventListener('pointerdown', onDown, { capture: true });
canvas.addEventListener('pointermove', onMove);
canvas.addEventListener('pointerup', onUp);
canvas.addEventListener('pointercancel', onCancel);

// ---------- 자유 시점(OrbitControls) ----------
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = false; // 바뀔 때만 렌더 — 감속 꼬리 없음
controls.zoomToCursor = true;
controls.screenSpacePanning = true;
controls.minDistance = 0.3;
controls.maxDistance = 16;
controls.minPolarAngle = THREE.MathUtils.degToRad(3);
controls.maxPolarAngle = THREE.MathUtils.degToRad(85); // 책상 아래로 못 감
controls.rotateSpeed = 0.8;
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
const PAN_BOX = new THREE.Box3(new THREE.Vector3(-3.2, 0, -1.6), new THREE.Vector3(3.2, 2.6, 2.8));
const _clampV = new THREE.Vector3();
let userMoved = false;
controls.addEventListener('start', () => {
  userMoved = true;
});
// OrbitControls 는 휠 안에서 카메라를 바로 옮긴다 → update() 반환값 말고 'change' 로 렌더 요청
controls.addEventListener('change', () => {
  _clampV.copy(controls.target).clamp(PAN_BOX.min, PAN_BOX.max).sub(controls.target);
  if (_clampV.lengthSq() > 0) {
    controls.target.add(_clampV);
    camera.position.add(_clampV);
  }
  invalidate();
});

// ---------- 카메라 바로가기 ----------
const screenPos = new THREE.Vector3();
M.screen.getWorldPosition(screenPos);
const panelNormal = new THREE.Vector3(0, 1, 0).applyQuaternion(M.panel.getWorldQuaternion(new THREE.Quaternion()));
const VIEWS = {
  // 좌우로 틀어지지 않은 정면(카메라 x = 기계 중심 x), 위에서 살짝 내려다봄. 트레이까지 보이게
  front: { target: new THREE.Vector3(0, 0.78, 0.45), dir: new THREE.Vector3(0, 0.5, 1.0), r: 2.75 },
  // 셀 투입부: 트레이(앞 책상) + 홀더 + 열린 뚜껑 아랫부분까지
  cell: { target: new THREE.Vector3(-1.1, 1.0, 0.45), dir: new THREE.Vector3(0, 1.3, 1.0), r: 1.85 },
  tray: { target: new THREE.Vector3(TRAY.x, 0.3, TRAY.z), dir: new THREE.Vector3(0, 1.0, 1.0), r: 0.95 },
  // 화면 + 키패드 전체(ENTER 까지) — 패널 가운데를 겨눔
  screen: { target: M.panel.localToWorld(new THREE.Vector3(0, 0, 0.02)), dir: panelNormal.clone().add(new THREE.Vector3(0, -0.1, 0.2)), r: 1.2 },
  // LCD 를 누르면: 화면이 크게(가운데 = LCD 중심 → 휠·핀치가 화면 쪽으로)
  lcd: { target: screenPos.clone(), dir: panelNormal.clone().add(new THREE.Vector3(0, 0, 0.12)), r: 0.92 },
};
for (const v of Object.values(VIEWS)) v.dir.normalize();
let view = 'front';
let lcdBack = null; // LCD 확대 전 시점 { pos, target, view }

function viewPose(name) {
  const v = VIEWS[name];
  const vf = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const dist = v.r / Math.sin(Math.min(vf, hf) / 2);
  return { pos: v.target.clone().addScaledVector(v.dir, dist), target: v.target.clone() };
}
function setPose(p) {
  camera.position.copy(p.pos);
  controls.target.copy(p.target);
  camera.lookAt(controls.target);
}
function snapView() {
  setPose(viewPose(view));
  controls.update();
}
function guardCamera() {
  const p = camera.position;
  const t = controls.target;
  if (!Number.isFinite(p.x + p.y + p.z) || !Number.isFinite(t.x + t.y + t.z)) {
    view = 'front';
    snapView();
  }
}
function tweenPose(to, sec) {
  const from = { pos: camera.position.clone(), target: controls.target.clone() };
  controls.enabled = false;
  return tween(sec, (e) => {
    camera.position.lerpVectors(from.pos, to.pos, e);
    controls.target.lerpVectors(from.target, to.target, e);
    camera.lookAt(controls.target);
  }).then(() => {
    controls.enabled = true;
    controls.update();
    invalidate();
  });
}
function cameraTo(name, sec = 0.8) {
  if (!VIEWS[name]) return Promise.resolve();
  view = name;
  markViews();
  return tweenPose(viewPose(name), sec);
}
function markViews() {
  document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === view));
}
async function lcdZoom() {
  if (lcdBack) return; // 이미 확대 — 다시 눌러도 그대로
  lcdBack = { pos: camera.position.clone(), target: controls.target.clone(), view };
  $('backBtn').hidden = false;
  await cameraTo('lcd', 0.7);
}
async function lcdReturn() {
  if (!lcdBack) return;
  const b = lcdBack;
  lcdBack = null;
  $('backBtn').hidden = true;
  view = b.view;
  markViews();
  await tweenPose(b, 0.7);
}

function resize() {
  const w = Math.max(1, stage.clientWidth);
  const h = Math.max(1, stage.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (!tweens.length && !userMoved) snapView();
  invalidate();
}
new ResizeObserver(resize).observe(stage);

// ---------- 글(한국어) ----------
const REASON = {
  need_power: '먼저 앞면 오른쪽 전원 스위치(연보라)를 누르세요.',
  need_lambda: '파장을 먼저 맞추세요: 1 → 5 · 4 · 0 → ENTER.',
  menu_other: '흡광도 측정은 1. Photometric 입니다.',
  wrong_lambda: 'KMnO₄ 는 지정 파장 540 nm 에서 잽니다.',
  close_lid: '뚜껑을 닫아야 잴 수 있습니다.',
  zero_first: '먼저 Blank 로 영점(ZERO)을 맞추세요.',
  blank_in_b: '영점은 B 칸의 Blank(증류수) 셀로 맞춥니다.',
  photo: '파장 숫자를 넣고 ENTER.',
  lid_closed: '뚜껑을 먼저 여세요.',
  occupied: '그 칸에는 이미 셀이 있어요.',
  orientation: '화살표 ▲ 가 빛 길(연보라 선)과 나란해야 들어갑니다 — 셀을 짧게 눌러 90° 돌리세요.',
  in_slot: '꽂힌 셀은 끌어서 빼낸 뒤 돌리세요.',
};
const NAME = Object.fromEntries(SAMPLES.map((s) => [s.id, s.name]));
NAME.custom = '입력값';

let toastTimer = 0;
function toast(text, ms = 2600) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = !text;
  clearTimeout(toastTimer);
  if (text) toastTimer = setTimeout(() => (t.hidden = true), ms);
}
// 실수: ②③ 에서 셈. 안내 글은 ①②·끼워넣기에서(③ 은 기계 LCD 의 영어 안내만)
function mistake(code) {
  if (appMode === 'practice' || appMode === 'real') mistakes++;
  if (appMode === 'real') {
    if (code === 'lid_closed' || code === 'occupied' || code === 'orientation') toast('셀이 들어가지 않습니다.', 1600);
  } else if (REASON[code]) toast(REASON[code], 3200);
  updateUI();
}

// ---------- 셀(트레이 6칸 + 빠른 체험용 입력값 셀) ----------
const cells = {}; // id → { id, sample, mesh, rot, home, slot, anim }
function addCell(sample, home, rot) {
  const mesh = makeCell(sample.abs);
  mesh.traverse((o) => (o.userData.cellId = sample.id));
  const c = { id: sample.id, sample, mesh, rot, home, slot: null, anim: false };
  mesh.rotation.y = (rot * Math.PI) / 2;
  if (home != null) {
    const p = trayPos(home);
    mesh.position.set(p.x, p.y, p.z);
  }
  M.root.add(mesh);
  cells[sample.id] = c;
  return c;
}
function disposeCell(c) {
  M.root.remove(c.mesh);
  c.mesh.traverse((o) => {
    if (o.geometry && !o.userData.halo) o.geometry.dispose();
  });
  delete cells[c.id];
}
function resetCells() {
  for (const c of Object.values(cells)) {
    if (c.slot) L.place(c.slot, null);
    disposeCell(c);
  }
  SAMPLES.forEach((s, i) => {
    if (!trayList || trayList.includes(s.id)) addCell(s, i, s.rot0);
  });
}
function slotCell(slot) {
  return Object.values(cells).find((c) => c.slot === slot) || null;
}
function nearestSlot(x, z) {
  let best = null;
  let bd = 0.17;
  for (const s of SLOTS) {
    const d = Math.hypot(x - SLOT_X[s], z - SLOT_Z);
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  return best;
}
const liftY = HOLDER_TOP + 0.12 + CELL.h / 2; // 들고 있을 때 셀 중심 높이
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -liftY);
const _hit = new THREE.Vector3();

function unseat(c) {
  if (!c.slot) return;
  const slot = c.slot;
  L.place(slot, null);
  c.slot = null;
  post('cellOut', { cell: CODE[c.id] || c.id, slot });
}
function seatNow(c, slot) {
  c.slot = slot;
  L.place(slot, { id: c.id, abs: c.sample.abs, blank: !!c.sample.blank, name: c.sample.name });
  post('cellIn', { cell: CODE[c.id] || c.id, slot });
}
async function animSeat(c, slot) {
  c.anim = true;
  const seat = slotWorld(slot);
  const p0 = c.mesh.position.clone();
  const above = new THREE.Vector3(seat.x, Math.max(p0.y, seat.y + 0.32), seat.z);
  await tween(0.14, (e) => c.mesh.position.lerpVectors(p0, above, e));
  await tween(0.2, (e) => c.mesh.position.set(seat.x, above.y + (seat.y - 0.014 - above.y) * e, seat.z), easeIn);
  await tween(0.09, (e) => (c.mesh.position.y = seat.y - 0.014 + 0.014 * e), easeOut); // 딸깍
  c.anim = false;
}
async function animHome(c) {
  if (c.home == null) {
    disposeCell(c);
    invalidate();
    return;
  }
  c.anim = true;
  const p = trayPos(c.home);
  const p0 = c.mesh.position.clone();
  const top = Math.max(p0.y, p.y) + 0.25;
  await tween(0.4, (e) => {
    // 위로 둥글게 넘어 트레이 칸으로
    const y = p0.y + (p.y - p0.y) * e + (top - Math.max(p0.y, p.y)) * Math.sin(Math.PI * e);
    c.mesh.position.set(p0.x + (p.x - p0.x) * e, y, p0.z + (p.z - p0.z) * e);
  });
  c.mesh.position.set(p.x, p.y, p.z);
  c.anim = false;
  invalidate();
}
async function rotateCell(id) {
  const c = cells[id];
  if (!c || c.anim) return false;
  if (c.slot) {
    if (appMode !== 'real') toast(REASON.in_slot, 2200);
    return false;
  }
  c.anim = true;
  const r0 = c.mesh.rotation.y;
  c.rot = (c.rot + 1) % 4;
  await tween(0.22, (e) => (c.mesh.rotation.y = r0 + (Math.PI / 2) * e));
  c.mesh.rotation.y = (c.rot * Math.PI) / 2;
  c.anim = false;
  updateUI();
  return true;
}
function showHoverRing(slot) {
  for (const s of SLOTS) M.slotRings[s].visible = appMode !== 'real' && s === slot;
  if (appMode === 'practice' && guideNow && guideNow.code === 'place') M.slotRings[guideNow.slot].visible = true;
  invalidate();
}
// 셀을 놓음: 칸 위면 규칙 확인 → 꽂힘/거부(트레이로), 아니면 트레이로
async function dropCell(c) {
  const p = c.mesh.position;
  const slot = nearestSlot(p.x, p.z);
  showHoverRing(null);
  if (!slot) {
    await animHome(c);
    updateUI();
    return { ok: false, reason: 'away' };
  }
  const occ = slotCell(slot);
  const reason = checkInsert({ lidOpen: S.lid, occupied: !!occ && occ !== c, rot: c.rot });
  if (reason) {
    mistake(reason);
    await animHome(c);
    updateUI();
    return { ok: false, reason };
  }
  seatNow(c, slot);
  updateUI();
  await animSeat(c, slot);
  updateUI();
  return { ok: true, slot };
}

// ---------- 포인터 ----------
function setNdc(x, y) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
function pickAt(x, y) {
  setNdc(x, y);
  const objs = M.pick.concat(Object.values(cells).map((c) => c.mesh));
  for (const h of ray.intersectObjects(objs, true)) {
    const o = h.object;
    if (o.userData.halo) continue;
    if (o.userData.cellId) return { cellId: o.userData.cellId };
    if (o.userData.pick) return { pick: o.userData.pick };
  }
  return null;
}
function onDown(ev) {
  if (ev.isPrimary) pointers.clear(); // 첫 손가락·마우스 = 새 동작(놓침 이벤트로 남은 손가락 정리)
  pointers.add(ev.pointerId);
  if (pointers.size > 1) {
    if (gesture && gesture.kind === 'tap') gesture = null; // 두 손가락 = 핀치 → 누름 취소
    return;
  }
  gesture = null;
  if (ev.button > 0) return; // 오른끌기 = 옮기기
  const hit = pickAt(ev.clientX, ev.clientY);
  if (!hit) return;
  const base = { pointerId: ev.pointerId, x0: ev.clientX, y0: ev.clientY, t0: performance.now(), moved: false };
  if (hit.cellId) {
    const c = cells[hit.cellId];
    if (busy || !c || c.anim) return;
    gesture = { kind: 'cell', id: c.id, dragging: false, ...base };
    controls.enabled = false; // 셀 끄는 동안 시점 조작 끔
    try {
      canvas.setPointerCapture(ev.pointerId);
    } catch (e) {
      /* 무시 */
    }
    selected = c.id;
    updateRotBtn();
  } else {
    gesture = { kind: 'tap', pick: hit.pick, ...base };
  }
}
function onMove(ev) {
  const g = gesture;
  if (!g || ev.pointerId !== g.pointerId) return;
  if (!g.moved && Math.hypot(ev.clientX - g.x0, ev.clientY - g.y0) > TAP_PX) g.moved = true;
  if (g.kind === 'tap') {
    if (g.moved) gesture = null; // 끌면 돌려 보기만
    return;
  }
  if (!g.moved) return;
  const c = cells[g.id];
  if (!c) return;
  if (!g.dragging) {
    g.dragging = true;
    unseat(c);
    updateUI();
  }
  setNdc(ev.clientX, ev.clientY);
  if (ray.ray.intersectPlane(dragPlane, _hit)) {
    c.mesh.position.set(THREE.MathUtils.clamp(_hit.x, -3.2, 3.2), liftY, THREE.MathUtils.clamp(_hit.z, -1.5, 2.8));
    showHoverRing(nearestSlot(c.mesh.position.x, c.mesh.position.z));
  }
}
function onUp(ev) {
  pointers.delete(ev.pointerId);
  const g = gesture;
  if (!g || ev.pointerId !== g.pointerId) return;
  gesture = null;
  const quick = !g.moved && performance.now() - g.t0 <= TAP_MS;
  lastUp = { kind: g.kind, moved: g.moved, dt: Math.round(performance.now() - g.t0), quick };
  if (g.kind === 'cell') {
    controls.enabled = true;
    const c = cells[g.id];
    if (!c) return;
    if (g.dragging) dropCell(c);
    else if (quick) rotateCell(c.id);
    return;
  }
  if (quick) doPick(g.pick);
}
function onCancel(ev) {
  pointers.delete(ev.pointerId);
  const g = gesture;
  if (!g || ev.pointerId !== g.pointerId) return;
  gesture = null;
  if (g.kind === 'cell') {
    controls.enabled = true;
    const c = cells[g.id];
    if (c && g.dragging) {
      showHoverRing(null);
      animHome(c).then(updateUI);
    }
  }
}
function doPick(p) {
  if (!p) return;
  if (p.type === 'screen') return lcdZoom();
  if (busy || S.measuring) return;
  if (p.type === 'key') pressKey(p.key);
  else if (p.type === 'power') pressKey('POWER');
  else if (p.type === 'lid') setLid(!S.lid);
}
window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') lcdReturn();
  if (appMode === 'manual' && !(ev.target.closest && ev.target.closest('input'))) {
    if (ev.key === 'ArrowRight') slideGo(slide + 1);
    if (ev.key === 'ArrowLeft') slideGo(slide - 1);
  }
});

// ---------- 화면·조작판 갱신 ----------
const DEMO = {
  menu: { mode: 'MENU', menuSel: 1, msg: '' },
  photo: { mode: 'PHOTO', input: '540', msg: '' },
  ready: { mode: 'READY', lambda: LAMBDA, zeroed: true, abs: 0.075, measuring: false, readSlot: '1', msg: '' },
};
function lcdState() {
  const sl = SLIDES[slide];
  if (appMode === 'manual' && sl && sl.demo && S.mode === 'OFF') return DEMO[sl.demo];
  return S;
}
function redraw() {
  drawScreen(sctx, LCD_W, LCD_H, lcdState(), fx);
  M.screenTex.needsUpdate = true;
  M.led.material.color.set(S.mode === 'OFF' ? '#8b8e9c' : '#5fd18b');
  updateUI();
  invalidate();
}

let msgTimer = 0;
function showMsgLater() {
  clearTimeout(msgTimer);
  const m = S.msg;
  if (!m) return;
  msgTimer = setTimeout(() => {
    if (S.msg === m) {
      S.msg = '';
      redraw();
    }
  }, 1800);
}

function fmtTime(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
function recRows() {
  const ids = SAMPLES.map((s) => s.id).concat(['custom']).filter((id) => records[id]);
  return ids.map((id) => {
    const r = records[id];
    const rng = id === 'blank' ? '영점' : inStdRange(r.abs) ? '안' : '밖';
    return `<tr><td>${r.name}</td><td class="num">${fmtAbs(r.abs)}</td><td class="num">${fmtT(r.abs)}</td><td>${rng}</td></tr>`;
  });
}
function renderRecords(tableId) {
  const rows = recRows();
  $(tableId).innerHTML =
    '<thead><tr><th>시료</th><th>Abs</th><th>%T</th><th>범위</th></tr></thead><tbody>' +
    (rows.length ? rows.join('') : '<tr><td colspan="4" class="empty">아직 없음</td></tr>') +
    '</tbody>';
}
function updateRotBtn() {
  const c = selected && cells[selected];
  const b = $('rotBtn');
  b.disabled = !c || !!c.slot || busy;
  b.textContent = c ? `↻ 돌리기 · ${NAME[c.id] || c.id}` : '↻ 돌리기';
}
function updateUI() {
  renderRecords('recTable');
  $('gMiss').textContent = '실수 ' + mistakes;
  $('rMiss').textContent = '실수 ' + mistakes;
  document.querySelectorAll('#samples button, #absForm button, #prep').forEach((b) => (b.disabled = busy));
  updateRotBtn();
  updateGuide();
}

// ---------- 안내 빛남(①② 전용) ----------
const haloMat = new THREE.MeshBasicMaterial({ color: '#8d95ff', transparent: true, opacity: 0.5, side: THREE.BackSide, depthWrite: false });
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 18), new THREE.MeshBasicMaterial({ color: '#6e76c8' }));
arrow.rotation.x = Math.PI; // 아래를 가리킴
arrow.visible = false;
arrow.raycast = () => {};
scene.add(arrow);
let halos = [];
let glowKey = '';
function targetsOf(t) {
  if (!t || t === 'none') return [];
  if (t === 'power') return [[M.rocker, 1.35]];
  if (t === 'lid') return [[M.lid, 1.05]];
  if (t === 'screen') return [[M.bezel, 1.06]];
  if (t === 'tray') return [[M.tray, 1.06]];
  if (t === 'keys:pad') return Object.values(M.keys).map((k) => [k, 1.18]);
  if (t === 'cells') return Object.values(cells).map((c) => [c.mesh.children[0], 1.5]);
  if (t.startsWith('key:')) return M.keys[t.slice(4)] ? [[M.keys[t.slice(4)], 1.25]] : [];
  if (t.startsWith('cell:')) return cells[t.slice(5)] ? [[cells[t.slice(5)].mesh.children[0], 1.6]] : [];
  return [];
}
function setGlow(list, withArrow) {
  const key = list.join('|') + (withArrow ? '>' : '');
  if (key === glowKey && !list.some((t) => t.startsWith('cell'))) return;
  glowKey = key;
  for (const h of halos) h.parent && h.parent.remove(h);
  halos = [];
  if (!gesture || gesture.kind !== 'cell') for (const s of SLOTS) M.slotRings[s].visible = false;
  arrow.visible = false;
  let first = null;
  for (const t of list) {
    if (t === 'slots') {
      for (const s of SLOTS) M.slotRings[s].visible = true;
      continue;
    }
    if (t.startsWith('slot:')) {
      M.slotRings[t.slice(5)].visible = true;
      continue;
    }
    for (const [mesh, sc] of targetsOf(t)) {
      const h = new THREE.Mesh(mesh.geometry, haloMat);
      h.scale.setScalar(sc);
      h.userData.halo = true;
      h.raycast = () => {};
      mesh.add(h);
      halos.push(h);
      if (!first) first = mesh;
    }
  }
  if (withArrow && first) {
    scene.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(first);
    arrow.position.set((b.min.x + b.max.x) / 2, b.max.y + 0.2, (b.min.z + b.max.z) / 2);
    arrow.visible = true;
  }
  invalidate();
}

// ② 연습: 다음 할 일
let guideNow = null;
const GUIDE = {
  power: () => '앞면 오른쪽 전원 스위치(연보라)를 누르세요.',
  wait: () => '기다리세요 — 자가진단·램프 예열 또는 측정 중.',
  menu1: () => '키패드 1 을 눌러 1. Photometric 을 고르세요.',
  digit: (t) => `파장 540 넣기: 키패드 ${t.digit} 를 누르세요. (지금 ${S.input || '___'} nm)`,
  esc: () => '입력이 틀렸어요 — ESC 로 지우고 다시 5 · 4 · 0.',
  enter: () => 'ENTER 를 눌러 540 nm 를 확정하세요.',
  open_lid: (t) => '뚜껑(셀 투입부)을 눌러 여세요.' + (t.id ? ` 다음 시료: ${NAME[t.id]}.` : ''),
  place: (t) =>
    (t.id === 'u10' && records.u0 ? `미지 원액 ${fmtAbs(records.u0.abs)} 은 표준 범위(0.075~0.225) 밖 → 10배 희석한 미지를 잽니다. ` : '') +
    `${NAME[t.id]} 셀을 끌어 ${t.slot} 칸에 넣으세요 — ▲ 가 연보라 선과 나란히(짧게 누르면 90° 돌아감).`,
  remove: (t) => `${NAME[t.id]} 셀을 ${t.slot} 칸에서 끌어 트레이로 빼세요.`,
  close_lid: () => '뚜껑을 눌러 닫으세요.',
  zero: () => 'ZERO 를 눌러 영점(0.000 Abs · 100.0 %T)을 맞추세요.',
  read: (t) => `READ 를 눌러 ${NAME[t.id]} 를 잽니다 — 값은 LCD 에만. 화면을 눌러 확대해 읽으세요.`,
  done: () => '연습 끝! 측정 기록을 확인하고 ③ 실제 구동으로 넘어가세요.',
};
function guideView() {
  const slots = {};
  for (const s of SLOTS) {
    const c = slotCell(s);
    slots[s] = c ? { id: c.id } : null;
  }
  return { mode: S.mode, input: S.input, zeroed: S.zeroed, lid: S.lid, measuring: S.measuring, slots, done: Object.keys(records) };
}
let lastGuideKey = '';
function updateGuide() {
  if (appMode === 'practice') {
    const t = nextTask(guideView());
    guideNow = t;
    $('gText').textContent = (GUIDE[t.code] || (() => ''))(t);
    const list = [t.target];
    if (t.code === 'place') list.push('slot:' + t.slot);
    const k = list.join('|');
    if (k !== lastGuideKey || glowKey === '?') {
      lastGuideKey = k;
      setGlow(list, true);
    }
  } else if (appMode === 'manual') {
    guideNow = null;
    const k = 'm' + slide;
    if (k !== lastGuideKey || glowKey === '?') {
      lastGuideKey = k;
      setGlow((SLIDES[slide] && SLIDES[slide].glow) || [], false);
    }
  } else if (glowKey !== '') {
    guideNow = null;
    lastGuideKey = '';
    setGlow([], false);
  }
}

// ---------- 기계 동작 ----------
function handle(res) {
  if (!res) return;
  if (res.msg || res.err) {
    mistake(res.sub);
    if (res.msg) showMsgLater();
  }
}

async function pressKey(k) {
  const my = epoch;
  if (k === 'POWER') {
    const to = S.mode === 'OFF' ? 0.18 : -0.18;
    const from = M.rocker.rotation.x;
    await tween(0.15, (e) => (M.rocker.rotation.x = from + (to - from) * e));
    if (my !== epoch) return null;
    const res = L.key('POWER');
    handle(res);
    redraw();
    if (res.action === 'boot') await bootSeq(my);
    return res;
  }
  const m = M.keys[k];
  if (m) await tween(0.08, (e) => (m.position.y = m.userData.restY - KEY_DEPTH * e));
  if (my !== epoch) return null;
  const res = L.key(k);
  handle(res);
  redraw();
  if (m) await tween(0.1, (e) => (m.position.y = m.userData.restY - KEY_DEPTH * (1 - e)));
  if (res.action === 'zero' || res.action === 'read') await measure(res.action, my);
  return res;
}

async function bootSeq(my) {
  await tween(2.6, (e, k) => {
    if (my !== epoch) return;
    S.boot = k;
    drawScreen(sctx, LCD_W, LCD_H, S, fx);
    M.screenTex.needsUpdate = true;
  }, (k) => k);
  if (my !== epoch) return;
  L.finishBoot();
  redraw();
}

async function measure(kind, my) {
  fx.slot = kind === 'zero' ? 'B' : L.readTarget();
  let last = -1;
  await tween(0.9, (e, k) => {
    const d = Math.floor(k * 3);
    if (d !== last && my === epoch) {
      last = d;
      fx.dots = d;
      redraw();
    }
  }, (k) => k);
  if (my !== epoch) return;
  fx.slot = undefined;
  if (kind === 'zero') {
    L.finishZero();
    records.blank = { name: 'Blank', abs: 0 };
    post('zero', { cell: 'blank', slot: 'B', abs: 0, T: 100 });
    for (let i = 0; i < 4; i++) {
      fx.blink = i % 2 === 0;
      redraw();
      await wait(0.14);
    }
    fx.blink = false;
  } else {
    const a = L.finishRead();
    const id = S.readId;
    if (id && id !== 'blank') records[id] = { name: NAME[id] || id, abs: a };
    post('read', { cell: id ? CODE[id] || id : null, slot: S.readSlot, abs: Number(fmtAbs(a)), T: Number(fmtT(a)) });
    if (id === 'u0' && appMode !== 'real') toast(`${fmtAbs(a)} — 표준 범위(0.075~0.225) 밖입니다. 10배 희석한 미지를 잽니다.`, 4200);
  }
  redraw();
  if (appMode === 'real' && runComplete(Object.keys(records)) && !resultShown) {
    await wait(1.2);
    if (my === epoch) showResult();
  }
}

async function setLid(open) {
  if (!!open === S.lid && Math.abs(M.lidPivot.rotation.x - (open ? LID_OPEN : 0)) < 1e-3) return;
  if (open) L.setLid(true);
  const from = M.lidPivot.rotation.x;
  const to = open ? LID_OPEN : 0;
  await tween(0.55, (e) => (M.lidPivot.rotation.x = from + (to - from) * e));
  if (!open) L.setLid(false);
  post('lid', { open: !!open });
  redraw();
}

// ---------- 빠른 체험(①② — 자동으로 꽂고 잼) ----------
async function autoPlace(id, slot) {
  const c = cells[id];
  if (!c) return;
  await setLid(true);
  const occ = slotCell(slot);
  if (occ && occ !== c) {
    unseat(occ);
    await animHome(occ);
  }
  if (c.slot === slot) return;
  unseat(c);
  if (!rotOk(c.rot)) {
    c.rot = (c.rot + 1) % 4;
    const r0 = c.mesh.rotation.y;
    await tween(0.2, (e) => (c.mesh.rotation.y = r0 + (Math.PI / 2) * e));
  }
  seatNow(c, slot);
  await animSeat(c, slot);
}
async function autoPrep() {
  if (S.mode === 'OFF') await pressKey('POWER');
  else if (S.mode === 'BOOT') await wait(2.8);
  if (S.mode === 'MENU') await pressKey('1');
  if (S.mode === 'PHOTO') {
    if (S.input) await pressKey('ESC');
    for (const k of ['5', '4', '0', 'ENTER']) await pressKey(k);
  }
}
async function autoZero() {
  if (!cells.blank) addCell(SAMPLES[0], 0, 0);
  await autoPlace('blank', 'B');
  await setLid(false);
  await pressKey('ZERO');
}
async function runSample(sample) {
  if (busy || appMode === 'real') return null;
  const abs = finiteOr(sample.abs, NaN);
  if (!Number.isFinite(abs)) return null;
  busy = true;
  updateUI();
  try {
    if (S.mode !== 'READY') await autoPrep();
    if (sample.blank) await autoZero();
    else {
      if (!S.zeroed) await autoZero();
      if (sample.id === 'custom') {
        const old = cells.custom;
        if (old) {
          unseat(old);
          disposeCell(old);
        }
        const c = addCell({ id: 'custom', name: '입력값', abs }, null, 0);
        c.mesh.position.set(SLOT_X[1], liftY + 0.4, SLOT_Z);
      } else if (!cells[sample.id]) {
        const i = SAMPLES.findIndex((s) => s.id === sample.id);
        addCell(SAMPLES[i], i, SAMPLES[i].rot0);
      }
      await autoPlace(sample.id, '1');
      await setLid(false);
      await pressKey('READ');
    }
  } finally {
    busy = false;
    updateUI();
  }
  return snapshot();
}

// ---------- ① 사용법(매뉴얼 연수) ----------
const SLIDES = [
  { t: '전체 생김새', a: '끌기 = 돌려 보기 · 휠/두 손가락 = 확대·축소 · 오른끌기(두 손가락 끌기) = 옮기기.', b: '왼쪽 = 셀 투입부(뚜껑) · 오른쪽 = LCD 화면과 키패드 · 앞 책상 = 셀 트레이.', view: 'front', glow: [] },
  { t: '전원 스위치', a: '앞면 오른쪽 연보라 스위치를 누르면 켜집니다.', b: '켜면 자가진단·램프 예열(2~3초) 뒤 MAIN MENU 가 나옵니다.', view: 'front', glow: ['power'] },
  { t: 'LCD 화면 읽기', a: 'λ = 파장 · Abs = 흡광도 · %T = 투과율. 답안에는 Abs 를 소수 셋째 자리까지(예: 0.075).', b: '화면을 누르면 화면 앞으로 다가갑니다 — 거기서도 휠·두 손가락으로 확대·축소, Esc·「전체 보기」로 돌아감.', view: 'lcd', glow: ['screen'], demo: 'ready' },
  { t: '키패드', a: '숫자 키로 값을 넣고 ENTER = 확정 · ESC = 지우기/뒤로.', b: 'ZERO = 영점 · READ = 측정. 누르면 키가 눌려 들어갑니다.', view: 'screen', glow: ['keys:pad'] },
  { t: '메뉴 1. Photometric', a: '켜진 뒤 MAIN MENU 에서 1 을 누르면 흡광도 측정(Photometric).', b: '2. Spectrum · 3. Quantitation 은 이 실기에서 쓰지 않습니다.', view: 'screen', glow: ['key:1'], demo: 'menu' },
  { t: '파장 540 nm 넣기', a: '5 · 4 · 0 을 차례로 누르고 ENTER.', b: 'KMnO₄ 는 540 nm. 잘못 넣었으면 ESC 로 지우고 다시.', view: 'screen', glow: ['key:5', 'key:4', 'key:0', 'key:ENTER'], demo: 'photo' },
  { t: '셀', a: '투명면 2개로 빛이 지나갑니다 — 불투명면(▲)만 잡고, 시료는 셀의 70 % 정도.', b: '겉면은 닦고 기포가 없게. ▲ = 빛 길 방향. 셀을 짧게 누르면 90° 돌아갑니다.', view: 'tray', glow: ['cells'] },
  { t: '뚜껑과 홀더', a: '뚜껑을 누르면 열림/닫힘. 홀더 칸 B · 1 · 2 · 3, 연보라 선 = 빛 길.', b: '셀을 끌어 칸 위에 놓으면 꽂힙니다. B = Blank(영점) · 1 = 잴 시료.', view: 'cell', glow: ['lid', 'slots'] },
  { t: 'ZERO (영점)', a: 'Blank(증류수) 셀을 B 칸에 넣고 뚜껑을 닫은 뒤 ZERO.', b: '화면이 0.000 Abs · 100.0 %T 가 되면 영점 완료.', view: 'screen', glow: ['key:ZERO'] },
  { t: 'READ (측정)', a: '시료 셀을 1 칸에 넣고 뚜껑을 닫은 뒤 READ — 값은 기계 LCD 에만 나옵니다.', b: 'LCD 오른쪽 아래 「Cell 1」 = 1 칸을 잰 값. 확대해서 소수 셋째 자리까지 읽기.', view: 'screen', glow: ['key:READ'] },
  { t: '표준은 한 번만', a: '표준(5 · 10 · 15 ppm)은 한 번씩만 재고 그 값을 그대로 씁니다.', b: '미지가 범위(0.075~0.225) 밖이면 10배 희석한 미지를 잽니다.', view: 'tray', glow: ['tray'], go: true },
];
let slide = 0;
function slideGo(i) {
  if (appMode !== 'manual') return;
  slide = Math.max(0, Math.min(SLIDES.length - 1, i));
  const sl = SLIDES[slide];
  $('mTitle').textContent = sl.t;
  $('mPage').textContent = `${slide + 1} / ${SLIDES.length}`;
  $('mA').textContent = sl.a;
  $('mB').textContent = sl.b;
  $('mPrev').disabled = slide === 0;
  $('mNext').hidden = !!sl.go;
  $('mGo').hidden = !sl.go;
  lcdBack = null;
  $('backBtn').hidden = true;
  cameraTo(sl.view, 0.8);
  redraw();
}

// ---------- 모드 ----------
function resetAll() {
  epoch++;
  tweens.length = 0; // 진행 중 동작 끊기(약속은 버림)
  L = createLogic();
  S = L.s;
  fx.dots = 0;
  fx.blink = false;
  fx.slot = undefined;
  busy = false;
  records = {};
  mistakes = 0;
  resultShown = false;
  selected = null;
  gesture = null;
  controls.enabled = true;
  M.lidPivot.rotation.x = 0;
  M.rocker.rotation.x = -0.18;
  for (const k of Object.values(M.keys)) k.position.y = k.userData.restY;
  for (const c of Object.values(cells)) c.slot = null;
  resetCells();
  lcdBack = null;
  $('backBtn').hidden = true;
  $('result').hidden = true;
  toast('');
  glowKey = '?';
}
function setMode(m) {
  if (!['manual', 'practice', 'real', 'embed'].includes(m)) return;
  resetAll();
  appMode = m;
  document.body.dataset.mode = m;
  document.querySelectorAll('.modes button[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
  if (m === 'real') {
    runT0 = performance.now();
    runEnd = 0;
    $('recCard').classList.add('folded');
  } else $('recCard').classList.remove('folded');
  userMoved = false;
  if (m === 'manual') {
    slide = 0;
    slideGo(0);
  } else {
    view = 'front';
    markViews();
    snapView();
    redraw();
  }
}
setInterval(() => {
  if (appMode === 'real') $('rTime').textContent = '⏱ ' + fmtTime((runEnd || performance.now()) - runT0);
}, 500);
function showResult() {
  resultShown = true;
  runEnd = runEnd || performance.now();
  renderRecords('resTable');
  $('resSum').textContent = `실수 ${mistakes}회 · 걸린 시간 ${fmtTime(runEnd - runT0)}` + (runComplete(Object.keys(records)) ? ' · 표준 3개 + 미지 측정 완료' : ' · 아직 다 재지 않음');
  $('result').hidden = false;
}

// ---------- 조작판 ----------
const box = $('samples');
for (const s of SAMPLES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'sample';
  b.dataset.id = s.id;
  const sw = document.createElement('i');
  sw.style.background = liquidCss(s.abs);
  const t = document.createElement('span');
  t.textContent = s.name;
  b.append(sw, t);
  b.addEventListener('click', () => runSample(s));
  box.append(b);
}
function liquidCss(abs) {
  const k = liquidK(abs); // machine.js liquidColor 와 같은 곡선
  const mix = (a, b) => Math.round(a + (b - a) * k);
  return `rgb(${mix(238, 90)},${mix(240, 18)},${mix(250, 112)})`;
}
$('absForm').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const a = parseAbs($('absIn').value);
  if (a == null) {
    $('absErr').textContent = '0.000~3.000 사이 숫자';
    return;
  }
  $('absErr').textContent = '';
  runSample({ id: 'custom', name: '입력값', abs: a });
});
$('prep').addEventListener('click', async () => {
  if (busy || appMode === 'real') return;
  busy = true;
  updateUI();
  try {
    await autoPrep();
    if (!S.zeroed) await autoZero();
  } finally {
    busy = false;
    updateUI();
  }
});
document.querySelectorAll('[data-view]').forEach((b) =>
  b.addEventListener('click', () => {
    lcdBack = null;
    $('backBtn').hidden = true;
    cameraTo(b.dataset.view);
  })
);
// 주의: body 에도 data-mode 가 있다 → 단추만 고른다(body 에 걸면 화면 아무 데나 눌러도 모드가 초기화됨)
document.querySelectorAll('.modes button[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('.card .fold').forEach((b) =>
  b.addEventListener('click', () => b.closest('.card').classList.toggle('folded'))
);
$('hideAll').addEventListener('click', () => {
  const bare = document.body.classList.toggle('bare');
  $('hideAll').textContent = bare ? '패널 보이기' : '패널 접기';
});
$('backBtn').addEventListener('click', lcdReturn);
$('rotBtn').addEventListener('click', () => selected && rotateCell(selected));
$('mPrev').addEventListener('click', () => slideGo(slide - 1));
$('mNext').addEventListener('click', () => slideGo(slide + 1));
$('mGo').addEventListener('click', () => setMode('practice'));
$('gShow').addEventListener('click', () => {
  const t = guideNow && guideNow.target;
  if (!t || t === 'none') return;
  lcdBack = null;
  $('backBtn').hidden = true;
  cameraTo(t === 'power' ? 'front' : t.startsWith('key:') ? 'screen' : 'cell');
});
$('rRec').addEventListener('click', () => $('recCard').classList.toggle('folded'));
$('rEnd').addEventListener('click', showResult);
$('resAgain').addEventListener('click', () => setMode('real'));
$('resClose').addEventListener('click', () => ($('result').hidden = true));
// 오버레이 위 휠은 페이지로 새지 않게
document.querySelectorAll('.ov').forEach((o) => o.addEventListener('wheel', (e) => e.preventDefault(), { passive: false }));
// 바깥(방 앱) → 셀 목록 바꾸기
window.addEventListener('message', (ev) => {
  const d = ev.data;
  if (!d || typeof d !== 'object') return;
  if (d.type === 'setCells') {
    trayList = parseCellList(d.cells);
    resetCells();
    redraw();
  } else if (d.type === 'reset') setMode(appMode);
});

// ---------- 검사 훅 ----------
function snapshot() {
  const sm = screenModel(S, fx);
  const cs = {};
  for (const c of Object.values(cells)) {
    const p = c.mesh.position;
    cs[c.id] = { slot: c.slot, rot: c.rot, home: c.home, pos: [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)] };
  }
  const slots = {};
  for (const s of SLOTS) slots[s] = S.slots[s] ? S.slots[s].id : null;
  return {
    app: appMode, tweening: tweens.length, mode: S.mode, lambda: S.lambda, input: S.input, zeroed: S.zeroed, lid: S.lid, busy, measuring: S.measuring,
    abs: S.abs, absText: sm.abs || null, tText: sm.t || null, cellText: sm.cell || null, msg: S.msg, screen: sm,
    slots, cells: cs, records: JSON.parse(JSON.stringify(records)), mistakes, view, lcdZoom: !!lcdBack, renders, errors: errors.slice(),
    guide: guideNow ? guideNow.code : null, slide, result: !$('result').hidden, toast: $('toast').hidden ? '' : $('toast').textContent,
    cam: { pos: camera.position.toArray().map((v) => +v.toFixed(3)), target: controls.target.toArray().map((v) => +v.toFixed(3)), dist: +camera.position.distanceTo(controls.target).toFixed(3) },
  };
}
function clientOf(v3) {
  const r = canvas.getBoundingClientRect();
  const p = v3.clone().project(camera);
  return { x: Math.round(r.left + ((p.x + 1) / 2) * r.width), y: Math.round(r.top + ((1 - p.y) / 2) * r.height), inView: Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 };
}
function worldOf(kind, arg) {
  const v = new THREE.Vector3();
  if (kind === 'cell' && cells[arg]) return cells[arg].mesh.localToWorld(new THREE.Vector3(0, CELL.h * 0.1, 0));
  if (kind === 'slot') return new THREE.Vector3(SLOT_X[arg], liftY, SLOT_Z);
  if (kind === 'key' && M.keys[arg]) return M.keys[arg].getWorldPosition(v);
  // 닫힘 = 윗면 앞쪽, 열림 = 경첩 가까운 아랫면(열리면 카메라 쪽을 봄)
  if (kind === 'lid') return M.lid.localToWorld(S.lid ? new THREE.Vector3(0, -0.3, -0.55) : new THREE.Vector3(0, 0.3, 0.5));
  if (kind === 'power') return M.rocker.getWorldPosition(v);
  if (kind === 'screen') return M.screen.getWorldPosition(v);
  return null;
}
window.__spectro = {
  state: snapshot,
  mode: (m) => {
    setMode(m);
    return snapshot();
  },
  point: (kind, arg) => {
    scene.updateMatrixWorld(true);
    if (kind === 'lid' && S.lid) {
      // 열린 뚜껑: 아랫면을 경첩 쪽부터 훑어 화면 안 + 실제로 뚜껑이 집히는 점
      for (let z = -0.9; z <= 0.9; z += 0.15) {
        const c = clientOf(M.lid.localToWorld(new THREE.Vector3(0, -0.3, z)));
        const h = c.inView && pickAt(c.x, c.y);
        if (h && h.pick && h.pick.type === 'lid' && c.y > stage.getBoundingClientRect().top + 8) return c;
      }
    }
    const w = worldOf(kind, arg);
    return w ? clientOf(w) : null;
  },
  dragCell: async (id, slot) => {
    const c = cells[id];
    if (!c || c.anim) return null;
    unseat(c);
    if (slot) c.mesh.position.set(SLOT_X[slot], liftY, SLOT_Z);
    else c.mesh.position.set(0, liftY, 2.4);
    const r = await dropCell(c);
    return { ...r, state: snapshot() };
  },
  rotateCell: (id) => rotateCell(id).then(snapshot),
  pickAt: (x, y) => pickAt(x, y),
  gesture: () => (gesture ? { ...gesture } : null),
  lastUp: () => ({ ...lastUp, epoch }),
  setAbs: (a) => runSample({ id: 'custom', name: '입력값', abs: Number(a) }),
  sample: (id) => runSample(SAMPLES.find((s) => s.id === id) || {}),
  press: (k) => pressKey(String(k).toUpperCase() === 'POWER' ? 'POWER' : String(k)).then(snapshot),
  lid: (open) => setLid(!!open).then(snapshot),
  view: (name) => cameraTo(name, 0.01).then(snapshot),
  lcd: (on) => (on ? lcdZoom() : lcdReturn()).then(snapshot),
  slide: (i) => {
    slideGo(i);
    return snapshot();
  },
  prep: () => $('prep').click(),
  result: () => {
    showResult();
    return snapshot();
  },
};

// 첫 화면: ① 사용법 (끼워 넣기면 안내 없는 자유 조작)
if (EMBED) document.body.classList.add('embed');
setMode(EMBED ? 'embed' : 'manual');
resize();
