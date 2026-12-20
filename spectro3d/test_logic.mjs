// 상태 기계 단위 시험 — node test_logic.mjs
import { createLogic, fmtAbs, fmtT, parseAbs, inStdRange, SAMPLES, checkInsert, rotOk, nextTask, runComplete } from './src/logic.js';

let fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + ' = ' + JSON.stringify(got) + (ok ? '' : ' (want ' + JSON.stringify(want) + ')'));
};

// 숫자
const want = { blank: ['0.000', '100.0'], s5: ['0.075', '84.1'], s10: ['0.150', '70.8'], s15: ['0.225', '59.6'], u0: ['1.050', '8.9'], u10: ['0.105', '78.5'] };
for (const s of SAMPLES) eq('fmt ' + s.id, [fmtAbs(s.abs), fmtT(s.abs)], want[s.id]);
eq('parse 0.075', parseAbs('0.075'), 0.075);
eq('parse ,', parseAbs('1,05'), 1.05);
eq('parse 3.5', parseAbs('3.5'), null);
eq('parse abc', parseAbs('abc'), null);
eq('parse -1', parseAbs('-1'), null);
eq('parse empty', parseAbs(''), null);
eq('range 1.050', inStdRange(1.05), false);
eq('range 0.105', inStdRange(0.105), true);
eq('range 0.075', inStdRange(0.075), true);

// 셀 꽂기 규칙(v2)
eq('insert ok', checkInsert({ lidOpen: true, occupied: false, rot: 0 }), null);
eq('insert ok 180', checkInsert({ lidOpen: true, occupied: false, rot: 2 }), null);
eq('insert lid closed', checkInsert({ lidOpen: false, occupied: false, rot: 0 }), 'lid_closed');
eq('insert occupied', checkInsert({ lidOpen: true, occupied: true, rot: 0 }), 'occupied');
eq('insert 90deg', checkInsert({ lidOpen: true, occupied: false, rot: 1 }), 'orientation');
eq('rotOk -1', rotOk(-1), false);
eq('initial rot: some 90°', SAMPLES.filter((s) => s.rot0 % 2).map((s) => s.id), ['s5', 's15', 'u10']);

// 순서
const BLANK = { id: 'blank', abs: 0, blank: true };
const L = createLogic();
eq('key before power', L.key('5').sub, 'need_power');
eq('power', L.key('POWER').action, 'boot');
eq('ignored during boot', !!L.key('1').ignored, true);
L.finishBoot();
eq('menu', L.s.mode, 'MENU');
eq('zero in menu', L.key('ZERO').msg, 'Set wavelength first');
L.key('1');
eq('photo', L.s.mode, 'PHOTO');
L.key('5'); L.key('5'); L.key('0');
eq('wrong λ', L.key('ENTER').msg, 'Use 540 nm');
eq('still photo', L.s.mode, 'PHOTO');
L.key('5'); L.key('4'); L.key('0');
L.key('ENTER');
eq('ready', [L.s.mode, L.s.lambda], ['READY', 540]);
eq('read before zero', L.key('READ').msg, 'Zero first');
eq('zero without blank', L.key('ZERO').msg, 'Blank in B');
L.place('B', { id: 's5', abs: 0.075 });
eq('zero with 5 ppm in B', L.key('ZERO').msg, 'Blank in B');
L.place('B', BLANK);
L.setLid(true);
eq('zero lid open', L.key('ZERO').msg, 'Close the lid');
L.setLid(false);
eq('zero action', L.key('ZERO').action, 'zero');
L.finishZero();
eq('zeroed', [L.s.zeroed, fmtAbs(L.s.abs), fmtT(L.s.abs), L.s.readSlot], [true, '0.000', '100.0', 'B']);
L.place(1, { id: 's5', abs: 0.075 });
eq('read action', L.key('READ').action, 'read');
eq('read 5 ppm', [fmtAbs(L.finishRead()), fmtT(L.s.abs), L.s.readSlot, L.s.readId], ['0.075', '84.1', '1', 's5']);
L.place(1, 1.05);
L.key('READ');
eq('read 1.050 (number compat)', [fmtAbs(L.finishRead()), fmtT(L.s.abs)], ['1.050', '8.9']);
L.place(1, null);
L.key('READ');
eq('read B when 1 empty', [fmtAbs(L.finishRead()), L.s.readSlot], ['0.000', 'B']);
L.key('POWER');
eq('off resets', [L.s.mode, L.s.zeroed, L.s.lambda], ['OFF', false, null]);

// ② 연습 다음 할 일
const v = (o) => ({ mode: 'READY', input: '', zeroed: false, lid: false, measuring: false, slots: { B: null, 1: null, 2: null, 3: null }, done: [], ...o });
eq('nt off', nextTask(v({ mode: 'OFF' })).target, 'power');
eq('nt menu', nextTask(v({ mode: 'MENU' })).target, 'key:1');
eq('nt digit 5', nextTask(v({ mode: 'PHOTO', input: '' })).target, 'key:5');
eq('nt digit 0', nextTask(v({ mode: 'PHOTO', input: '54' })).target, 'key:0');
eq('nt esc', nextTask(v({ mode: 'PHOTO', input: '55' })).target, 'key:ESC');
eq('nt enter', nextTask(v({ mode: 'PHOTO', input: '540' })).target, 'key:ENTER');
eq('nt open lid', nextTask(v({})).code, 'open_lid');
eq('nt place blank', nextTask(v({ lid: true })).target, 'cell:blank');
eq('nt remove wrong B', nextTask(v({ lid: true, slots: { B: { id: 's5' } } })).code, 'remove');
eq('nt close', nextTask(v({ lid: true, slots: { B: { id: 'blank' } } })).code, 'close_lid');
eq('nt zero', nextTask(v({ slots: { B: { id: 'blank' } } })).target, 'key:ZERO');
eq('nt place 5', nextTask(v({ zeroed: true, lid: true, slots: { B: { id: 'blank' } } })).target, 'cell:s5');
eq('nt read 5', nextTask(v({ zeroed: true, slots: { B: { id: 'blank' }, 1: { id: 's5' } } })).target, 'key:READ');
eq('nt swap to 10', nextTask(v({ zeroed: true, lid: true, slots: { B: { id: 'blank' }, 1: { id: 's5' } }, done: ['s5'] })).code, 'remove');
eq('nt u10 after u0', nextTask(v({ zeroed: true, lid: true, slots: { B: { id: 'blank' } }, done: ['s5', 's10', 's15', 'u0'] })).target, 'cell:u10');
eq('nt done', nextTask(v({ zeroed: true, done: ['s5', 's10', 's15', 'u0', 'u10'] })).code, 'done');
eq('run complete', [runComplete(['s5', 's10', 's15']), runComplete(['s5', 's10', 's15', 'u10'])], [false, true]);

console.log(fail ? `FAILED ${fail}` : 'ALL PASS');
process.exit(fail ? 1 : 0);
