// Copyright (c) Meta Platforms, Inc. and affiliates.

// test-hud2-judge.mjs — node selftest of e2e-hud2's verdicts (lib/hud2-judge.mjs). No browser.
//   Each verdict is fed written samples. A green sample reads green. A sample with one planted fault fails exactly its
//   own checks, or, where its read cannot stand for its check (a premise), throws that premise's own words: any other
//   exception reads as what it is, never as the premise. Among the planted samples is each of e2e-hud2's twenty-two
//   planted-fault arms, written as the read that arm leaves, and each check the suite carries so that it can fail:
//   - the band read taken in the third frame;
//   - the band's width against the bar;
//   - its words inside its box;
//   - the bar's fit read from its own boxes, both ways;
//   - a banner read that holds no banner;
//   - a press through the band;
//   - the hall read on a standing band;
//   - the foul call drawn exactly where the bar shows with its two plates, its words (no one named as the one who
//     fouled on a rulebook option's route), its place under the bar and clear of the toolbar and the side panel, its
//     words inside its box, the band down beside it and a press through it;
//   - its fold on its own and on a press, each with the band back.
//   The samples are written from the sheets' numbers (ui/scorebar.css, the scale steps), not read from a browser.
//   node web/tools/test-hud2-judge.mjs              (exit 0 = every sample read as written)
//   node web/tools/test-hud2-judge.mjs --selftest   (exit 0 = every sample misses a wrong expectation, so the
//                                                    harness here can tell a red from a green)
import {
  overlapPairs, judgeZooms, judgeCensus, judgeGeometry, judgePortal, judgeLines, judgeTurn, judgeTracker, judgeFit,
  fitByBoxes, judgeBand, judgePress, judgeHall, judgeCall, judgeFold, judgeCallPress,
} from './lib/hud2-judge.mjs';

export const PORT_FLAGS = {};

const argv = process.argv.slice(2);
if (argv.length > 1 || (argv.length === 1 && argv[0] !== '--selftest')) {
  console.error('test-hud2-judge: usage: [--selftest]');
  process.exit(2);
}
const SELFTEST = argv[0] === '--selftest';

const cases = [];
// one sample: `want` is the sorted list of checks its verdict must fail ([]
// for a green one), or { throws: words } for a read that cannot stand for
// its check, whose verdict must throw an error holding those words (the
// premise's own); `run(fail)` feeds the verdict
const sample = (name, want, run) => cases.push({ name, want, run });

const box = (l, t, r, b) => ({ l, t, r, b });
const Z43 = 4 / 3;
const Z43_CSS = 1.3333334; // the 4/3 step as Chrome reports it (single precision)
const KITCHEN = 'P1: place the cue ball behind the head string, then shoot';
const BREAK_WANT = { up: true, label: 'state.break', hint: ['flow.ballInHandKitchen', { player: 1 }] };
const BREAK_WORDS = { label: 'BREAK', hint: KITCHEN };

// the table screen's boxes at one viewport and step, in viewport px: the bar
// 762 x 72 px, 30 px from the top, centred (scorebar.css); #ob-toolbar 264 px
// wide, 10 px from the top right; #hud 236 px wide, 12 px from the right,
// under the toolbar (the scripted boot's stills)
function screen(vw, vh, z) {
  const barL = (vw - 762 * z) / 2;
  return {
    vw, vh, z, bar: box(barL, 30 * z, barL + 762 * z, 102 * z),
    toolbar: box(vw - 274 * z, 10 * z, vw - 10 * z, 54 * z), hud: box(vw - 248 * z, 66 * z, vw - 12 * z, 640 * z),
  };
}
const D1 = screen(1920, 1080, 1);
const D2 = screen(2560, 1440, Z43);
const NARROW = screen(1100, 720, 1);
const SHORT = screen(1280, 800, 1);
const SHORT2 = screen(1440, 900, 1);

// a band read where the band stands 12 px x z under the bar's foot, centred,
// w px x z wide and 42 px x z high, holding #state's label and hint on one
// line with its words inside it
function bandUp(s, { w = 520, label = 'BREAK', hint = KITCHEN, ...over } = {}) {
  const bl = (s.vw - w * s.z) / 2, bt = s.bar.b + 12 * s.z;
  const band = box(bl, bt, bl + w * s.z, bt + 42 * s.z);
  const tail = hint ? ' — ' + hint : null;
  return {
    vw: s.vw, vh: s.vh, boxes: { 'hud2-bar': s.bar, 'hud2-band': band }, hasBand: true, seen: true, htmlBand: true,
    z: s.z, solo: false, band, bar: s.bar, toolbar: s.toolbar, hud: s.hud, statePlace: 'band', hintPlace: 'band',
    hintUp: false, stateShown: true, hintText: '', text: label + (tail ?? ''), kids: tail ? 2 : 1, label, tail,
    roles: true, inkDown: !!tail, lines: 1, outside: 0, wordBoxes: tail ? 4 : 2, ...over,
  };
}
// a band read where the band is down: #state one text before #rack, #hud-hint
// in <body>; `bar`: whether the bar is seen; `extra`: more shown boxes
function bandDown(s, { bar = true, extra = {}, ...over } = {}) {
  return {
    vw: s.vw, vh: s.vh, boxes: { ...(bar ? { 'hud2-bar': s.bar } : {}), ...extra }, hasBand: true, seen: false,
    htmlBand: false, z: s.z, solo: false, band: box((s.vw - 520 * s.z) / 2, 0, (s.vw + 520 * s.z) / 2, 42 * s.z),
    bar: bar ? s.bar : null, toolbar: s.toolbar, hud: s.hud, statePlace: 'home', hintPlace: 'home', hintUp: false,
    stateShown: true, hintText: '', text: `BALL IN HAND — ${KITCHEN}`, kids: 0, label: null, tail: null, roles: false,
    inkDown: false, lines: 1, outside: 0, wordBoxes: 1, ...over,
  };
}
const band = (read, want, words = {}) => (fail) => judgeBand(read, want, words, 'sample', fail);

// ---- 10) the band
sample('band, green: the 9-ball break at 1920x1080', [], band(bandUp(D1), BREAK_WANT, BREAK_WORDS));
sample('band, green: the 9-ball break at 2560x1440, the 4/3 step', [], band(bandUp(D2), BREAK_WANT, BREAK_WORDS));
sample('band, green: down at 1100x720, no bar', [], band(bandDown(NARROW, { bar: false }), { up: false }));
{
  // the sandbox: the bar has no plates and fits its content, so the band may be the wider
  const s = { ...D1, bar: box(860, 30, 1060, 102) };
  sample('band, green: the sandbox, a solo bar narrower than its band', [],
    band(bandUp(s, { label: 'AIM', hint: 'Drag a ball to place it', solo: true }),
      { up: true, label: 'state.aim', hint: ['playground.aimHint'] }, { label: 'AIM', hint: 'Drag a ball to place it' }));
}
sample('band, green: a transient hint holds the band\'s line', [],
  band(bandUp(D2, { hintUp: true, stateShown: false, hintText: 'Resolve the table decision first' }), { up: true }));
{
  const r = bandUp(D1);
  r.boxes['ob-aimw-warn'] = box(900, r.band.b + 8, 1020, r.band.b + 36);
  sample('band, green: the wrong-ball chip under the band at 1920x1080', [], band(r, { up: true, under: true }));
}
sample('band, green: down beside a foul\'s call at 1440x900, the call meeting the bar\'s foot', [],
  band(bandDown(SHORT2, { extra: { banner: box(435, 102, 1005, 248) } }), { up: false, banner: true }));

sample('band, arm band-wrap: the band 160 px wide, its words on two lines', ['band'],
  band(bandUp(D1, { w: 160, lines: 2 }), BREAK_WANT, BREAK_WORDS));
sample('band, arm band-home: #state held in the side panel while the band stands', ['band'],
  band(bandUp(D1, { statePlace: 'home', kids: 0, label: null, tail: null, roles: false, inkDown: false }), { up: true }));
{
  const r = bandUp(D1);
  r.boxes['ob-aimw-warn'] = box(900, 0.12 * 1080, 1020, 0.12 * 1080 + 28);
  sample('band, arm band-chip: the chip held at its own 12%', ['band'], band(r, { up: true, under: true }));
}
sample('band, arm band-wide: the band 900 px wide', ['band'], band(bandUp(D1, { w: 900 }), BREAK_WANT, BREAK_WORDS));
sample('band, arm band-cut: one clipped 240 px line, three word boxes out of it', ['band'],
  band(bandUp(D1, { w: 240, outside: 3 }), BREAK_WANT, BREAK_WORDS));
{
  const r = bandUp(SHORT2);
  r.boxes.banner = box(435, 262, 1005, 408);
  sample('band, arm band-banner: the band stands beside the call drawn 160 px lower at 1440x900', ['band'],
    band(r, { up: false, banner: true }));
}
sample('band, arm bar-overlap: the band down where it must stand', ['band'],
  band(bandDown(D2, { bar: false }), BREAK_WANT, BREAK_WORDS));
sample('band, the third frame never came', ['band'],
  band({ err: 'three animation frames did not come in 5 s' }, BREAK_WANT, BREAK_WORDS));
sample('band, an app with no band (main\'s app before the unit)', ['band'],
  band(bandUp(D1, { hasBand: false, seen: false, htmlBand: false }), BREAK_WANT, BREAK_WORDS));
sample('band, the hint without its own ink', ['band'], band(bandUp(D1, { inkDown: false }), BREAK_WANT, BREAK_WORDS));
sample('band, the locale has no word for the label', ['band'],
  band(bandUp(D1), BREAK_WANT, { label: 'state.break', hint: KITCHEN }));
sample('band, a banner read that holds no banner (premise)',
  { throws: 'the read taken after the banner showed holds no banner' },
  band(bandDown(SHORT2), { up: false, banner: true }));

// ---- 10) a press at the band's centre
const PRESS = { x: 960, y: 135, hit: '#c', hitInBand: false, down: '#c', downInBand: false, at: 1000, types: ['pointerdown'] };
sample('press, green: through the band, the hint gone 140 ms on', [], (fail) => judgePress(PRESS, 600, 1140, 'sample', fail));
sample('press, arm band-press: the band takes the press', ['band'], (fail) => judgePress(
  { ...PRESS, hit: '#hud2-band', hitInBand: true, down: '#hud2-band', downInBand: true }, 600, 1140, 'sample', fail));
sample('press, the hint not dismissed', ['band'], (fail) => judgePress(PRESS, 600, -1, 'sample', fail));
sample('press, the hint gone 1.4 s on', ['band'], (fail) => judgePress(PRESS, 600, 2400, 'sample', fail));
sample('press, the press never reached the page (premise)',
  { throws: 'the press at the band\'s centre never reached the page' },
  (fail) => judgePress({ ...PRESS, at: null }, 600, -1, 'sample', fail));
sample('press, the press 3 s after the hint (premise)',
  { throws: 'the press came 3000 ms after the hint, too late to read its dismissal' },
  (fail) => judgePress(PRESS, -2000, 1140, 'sample', fail));

// ---- 10) the band under the open hall
sample('hall, green: a standing band, hidden', [], (fail) => judgeHall({ off: false, up: true, visibility: 'hidden' }, fail));
sample('hall, arm hall-band: the band shown over the hall', ['band'],
  (fail) => judgeHall({ off: false, up: true, visibility: 'visible' }, fail));
sample('hall, an off band (hidden whatever the hall does)', ['band'],
  (fail) => judgeHall({ off: true, up: false, visibility: 'hidden' }, fail));
sample('hall, no band', ['band'], (fail) => judgeHall(null, fail));

// ---- 8) the fit
function fitRead(s, { shown = true, bar = s.bar, ...over } = {}) {
  return {
    vw: s.vw, z: s.z, visible: shown, off: !shown, htmlBar: shown, htmlRack: shown, h1Shown: !shown, rackShown: !shown,
    tracker: true, bar, toolbar: s.toolbar, hud: s.hud, over: [], ...over,
  };
}
// fitDecides: one read judged shown or hidden as its own boxes say
const decides = (f) => (fail) => judgeFit(f, fitByBoxes(f) ? 'shown' : 'hidden', 'sample', fail);
sample('fit, green: shown at 1920x1080', [], (fail) => judgeFit(fitRead(D1), 'shown', 'sample', fail));
sample('fit, green: shown at 2560x1440', [], (fail) => judgeFit(fitRead(D2), 'shown', 'sample', fail));
sample('fit, green: hidden at 1100x720', [], (fail) => judgeFit(fitRead(NARROW, { shown: false }), 'hidden', 'sample', fail));
sample('fit, green: at 1280x800 the boxes meet and the bar is hidden', [], decides(fitRead(SHORT, { shown: false })));
sample('fit, green: at 1440x900 the boxes clear and the bar shows', [], decides(fitRead(SHORT2)));
sample('fit, at 1280x800 the boxes meet but the bar shows', ['fit'], decides(fitRead(SHORT)));
sample('fit, at 1440x900 the boxes clear but the bar is hidden', ['fit'], decides(fitRead(SHORT2, { shown: false })));
sample('fit, arm bar-overlap: the bar at the top right, off but shown', ['fit'], (fail) => judgeFit(fitRead(D2, {
  visible: true, off: true, htmlBar: false, h1Shown: true, rackShown: true, bar: box(2560 - 762 * Z43, 40, 2560, 136),
}), 'shown', 'sample', fail));

// ---- 6) and 7) the turn and the tracker
const WORDS = { p1: 'Player 1', p2: 'Player 2', toShoot: 'To shoot', inHand: 'Ball in hand' };
function barSnap({ seat = 1, status = 'To shoot', seen = true, solo = false, lowest = 1, ring = true, lit = [seat] } = {}) {
  const plates = [1, 2].map((n) => ({
    seat: n, on: lit.includes(n), shown: !solo, name: solo ? '' : `Player ${n}`, status: n === seat ? status : '',
    rowInherits: n === seat, rowHidden: n !== seat,
  }));
  const balls = Array.from({ length: 9 }, (_, i) => ({ id: i + 1, down: false, ring: ring && i + 1 === lowest }));
  return {
    state: 'AIM', player: seat, lowest, pocketed: [], solo, seen, game: 'Nine-ball', plates, balls,
    look: { off: !seen, display: 'flex', visibility: seen ? 'visible' : 'hidden', opacity: '1' },
  };
}
const GAME = { key: 'game.nine_ball', name: 'Nine-ball' };
sample('turn, green: the 9-ball break, player 1 to shoot', [],
  (fail) => judgeTurn(barSnap(), { seat: 1, status: 'toShoot', game: 'nine_ball' }, WORDS, GAME, 'sample', fail));
sample('turn, green: the sandbox, no plate shown', [],
  (fail) => judgeTurn(barSnap({ solo: true, seat: 0, lit: [] }), { solo: true }, null, null, 'sample', fail));
sample('turn, arm bar-turn: plate 1 held lit while player 2 has ball in hand', ['turn'], (fail) => judgeTurn(
  barSnap({ seat: 2, status: 'Ball in hand', lit: [1, 2] }), { seat: 2, status: 'inHand' }, WORDS, null, 'sample', fail));
sample('turn, arm bar-overlap: the bar not seen', ['turn'],
  (fail) => judgeTurn(barSnap({ seen: false }), { seat: 1, status: 'toShoot' }, WORDS, null, 'sample', fail));
sample('tracker, green: the 9-ball break, the 1 ringed', [],
  (fail) => judgeTracker(barSnap(), { count: 9, ring: true, seats: true }, 'sample', fail));
sample('tracker, arm bar-ring: the ball on drawn without its ring', ['tracker'],
  (fail) => judgeTracker(barSnap({ ring: false }), { count: 9, ring: true, seats: true }, 'sample', fail));
sample('tracker, arm bar-overlap: the bar not seen', ['tracker'],
  (fail) => judgeTracker(barSnap({ seen: false }), { count: 9, ring: true, seats: true }, 'sample', fail));

// ---- 1) to 4) and 9): the steps, the census, the geometry, the portal, the lines
const ROOTS = ['hud', 'aimw', 'banner', 'ob-toolbar', 'help', 'hud-hint', 'hud-decision', 'hud2-bar', 'hud2-band'];
const zooms = (v, over = {}) => ({ ...Object.fromEntries(ROOTS.map((id) => [id, v])), ...over });
const STEP2 = { width: 2560, height: 1440, zoom: Z43 };
sample('steps, green: every root at the 4/3 step', [], (fail) => judgeZooms(zooms(Z43_CSS), Z43, 'steps', 'sample', fail));
sample('steps, arm no-step: every root at 1', ['steps'], (fail) => judgeZooms(zooms(1), Z43, 'steps', 'sample', fail));
sample('steps, an app with no band: its root missing', ['steps'],
  (fail) => judgeZooms(zooms(Z43_CSS, { 'hud2-band': null }), Z43, 'steps', 'sample', fail));
sample('scope, arm hall-zoom: the step kept under the open hall', ['scope'],
  (fail) => judgeZooms(zooms(1.333333), 1, 'scope', 'sample', fail));
const IDLE = ['ob-toolbar', 'hud', 'help', 'aimw'];
const census = (z, extra = []) => [...IDLE.map((id) => ({ name: '#' + id, zoom: z })), ...extra];
sample('census, green: the idle roots at the step', [], (fail) => judgeCensus(census(Z43_CSS), STEP2, IDLE, 'sample', fail));
sample('census, arm missed-root: a fixed text box the rule misses', ['census'],
  (fail) => judgeCensus(census(Z43_CSS, [{ name: '#ob-arm-root', zoom: 1 }]), STEP2, IDLE, 'sample', fail));
sample('census, arm no-step: the idle roots at 1', ['census'], (fail) => judgeCensus(census(1), STEP2, IDLE, 'sample', fail));
const RECTS = {
  hud: box(2229, 88, 2547, 853), aimw: box(16, 1100, 320, 1400), banner: null, 'ob-toolbar': box(2194, 13, 2547, 72),
  help: box(2480, 1380, 2540, 1420), 'hud-hint': null, 'hud-decision': null, 'hud2-bar': box(772, 40, 1788, 136),
  'hud2-band': box(933, 152, 1627, 208),
};
const WALK = { bad: [], seen: ['shoot', 'replay', 'rerack'], toolbar: 6 };
const GEO = { idle: IDLE, base: new Set(), walked: ['shoot', 'replay', 'rerack'] };
const vp = { w: 2560, h: 1440 };
sample('geometry, green: no two roots overlap at 2560x1440', [],
  (fail) => judgeGeometry({ vp, rects: RECTS }, WALK, GEO, 'sample', fail));
sample('geometry, arm overlap: #hud moved onto the toolbar', ['geometry'],
  (fail) => judgeGeometry({ vp, rects: { ...RECTS, hud: box(2242, 0, 2560, 765) } }, WALK, GEO, 'sample', fail));
sample('geometry, arm bar-overlap: the bar at the top right', ['geometry'],
  (fail) => judgeGeometry({ vp, rects: { ...RECTS, 'hud2-bar': box(1544, 40, 2560, 136) } }, WALK, GEO, 'sample', fail));
const TRIG = { l: 2240, t: 600, r: 2520, b: 648, zoom: Z43_CSS };
const LIST = { l: 2240, t: 652, r: 2520, b: 900, zoom: Z43_CSS };
sample('portal, green: the list under its trigger at the step', [],
  (fail) => judgePortal({ trig: TRIG, list: LIST }, STEP2, 'sample', fail));
sample('portal, arm portal: the listbox held at zoom 1', ['portal'],
  (fail) => judgePortal({ trig: TRIG, list: { ...LIST, zoom: 1 } }, STEP2, 'sample', fail));
sample('portal, arm no-step: trigger and list at 1', ['portal'],
  (fail) => judgePortal({ trig: { ...TRIG, zoom: 1 }, list: { ...LIST, zoom: 1 } }, STEP2, 'sample', fail));
const PART = { zoom: Z43_CSS, right: 'solid', bottom: 'solid', rightW: 1.5, bottomW: 1.5 };
sample('lines, green: both kit lines drawn 2 px at the step', [],
  (fail) => judgeLines({ chevron: PART, check: PART }, STEP2, 'sample', fail));
{
  const under = { ...PART, zoom: 1.333333, rightW: 0.75, bottomW: 0.75 };
  sample('lines, arm step-under: the 4/3 step written 1.333333, the lines drawn 1 px', ['lines'],
    (fail) => judgeLines({ chevron: under, check: under }, STEP2, 'sample', fail));
}
sample('overlapPairs: boxes that touch within 1 px do not overlap', [], (fail) => {
  const pairs = overlapPairs({ a: box(0, 0, 10, 10), b: box(9.5, 0, 20, 10), c: box(0, 9.5, 10, 20), d: null });
  if (pairs.length) fail('overlap', JSON.stringify(pairs));
});

// ---- 11) the foul call
// a call read where it hangs from the bar's foot, centred, 570 px x z wide and
// 146 px x z high (scorebar.css), its words the en ones of the e2e-rules foul
// (player 1 struck the 2 while the 1 was lowest), its word boxes inside it
const CALL_WORDS = { foul: 'FOUL', kind: 'wrong ball first', who: 'Player 1 · the 1 was the ball on',
  hand: 'Ball in hand', seat: 'Player 2' };
function callUp(s, over = {}) {
  const l = (s.vw - 570 * s.z) / 2;
  return {
    shown: true, call: true, barShown: true, solo: false, box: box(l, s.bar.b, l + 570 * s.z, s.bar.b + 146 * s.z),
    z: s.z, toolbar: s.toolbar, hud: s.hud, bar: s.bar, bandUp: false, htmlBand: false, foul: 'FOUL',
    kind: 'wrong ball first',
    who: 'Player 1 · the 1 was the ball on', hand: 'Ball in hand', seat: ' · Player 2', roles: true, hit: 'canvas',
    hitInCall: false, outside: 0, wordBoxes: 6, vw: s.vw, vh: s.vh, ...over,
  };
}
const call = (read, words = CALL_WORDS) => (fail) => judgeCall(read, words, 'sample', fail);
const moved = (r, dy) => box(r.box.l, r.box.t + dy, r.box.r, r.box.b + dy);
sample('call, green: the foul at 2560x1440, the 4/3 step', [], call(callUp(D2)));
{
  const de = { foul: 'FOUL', kind: 'falsche Kugel zuerst getroffen', who: 'Spieler 1 · die 1 war zu spielen',
    hand: 'Ball in Hand', seat: 'Spieler 2' };
  sample('call, green: the foul at 1440x900 in de', [],
    call(callUp(SHORT2, { ...de, seat: ' · Spieler 2', wordBoxes: 8 }), de));
}
sample('call, green: the banner where the bar is hidden (1280x800)', [], call(callUp(SHORT, {
  call: false, barShown: false, bar: null, box: box(390, 144, 890, 196), foul: null, kind: null, who: null, hand: null,
  seat: null, roles: true, wordBoxes: 1 })));
{
  // practice: a solo bar, narrower than the call, keeps the banner
  const s = { ...D1, bar: box(860, 30, 1060, 102) };
  sample('call, green: practice, the banner under a solo bar', [], call(callUp(s, {
    solo: true, call: false, box: box(710, 194, 1210, 246), foul: null, kind: null, who: null, hand: null, seat: null,
    wordBoxes: 1 })));
  sample('call, drawn under a solo bar', ['call'], call(callUp(s, { solo: true })));
}
{
  // a rulebook option's route (the 8-ball break_foul option's choice 2): the
  // chooser takes ball in hand, and no seat is named as the one who fouled
  const kind = 'scratch (WPA 4.3)';
  sample('call, green: an option\'s route names no one who fouled', [],
    call(callUp(D2, { kind, who: null }), { ...CALL_WORDS, kind, who: '' }));
  sample('call, an option\'s route names its chooser as the one who fouled', ['call'],
    call(callUp(D2, { kind, who: 'Player 2' }), { ...CALL_WORDS, kind, who: '' }));
}
sample('call, within 8 px of #hud', ['call'], call(callUp(SHORT2, { hud: box(1000, 66, 1236, 640) })));
sample('call, the banner, not the call, where the bar shows (an app without the call)', ['call'],
  call(callUp(D2, { call: false, foul: null, kind: null, who: null, hand: null, seat: null, wordBoxes: 1 })));
sample('call, drawn where the bar is hidden', ['call'], call(callUp(SHORT, { barShown: false })));
sample('call, arm call-words: the seat run into the ball in hand\'s words', ['call'],
  call(callUp(D2, { hand: 'Ball in hand · Player 2', seat: null })));
{
  const r = callUp(D2);
  sample('call, arm call-gap: the call 8 px x z under the bar\'s foot', ['call'],
    call({ ...r, box: moved(r, 8 * Z43) }));
}
{
  const r = callUp(D2), l = (2560 - 240 * Z43) / 2;
  sample('call, arm call-cut: one clipped 240 px line, four word boxes out of it', ['call'],
    call({ ...r, box: box(l, r.box.t, l + 240 * Z43, r.box.t + 40 * Z43), outside: 4 }));
}
sample('call, arm call-press: the call takes the press at its centre', ['call'],
  call(callUp(D2, { hit: '#banner', hitInCall: true })));
{
  const r = callUp(SHORT2);
  sample('call, arm band-banner: the call 160 px lower, the band beside it', ['call'],
    call({ ...r, box: moved(r, 160), bandUp: true, htmlBand: true }));
}
sample('call, the lines without their roles', ['call'], call(callUp(D2, { roles: false })));
sample('call, a read with no banner shown (premise)', { throws: 'the call probe\'s read holds no banner' },
  call(callUp(D2, { shown: false })));
const rec = (shownAt, goneAt) => ({ shownAt, goneAt });
sample('call fold, green: folded 1.8 s on, the band back', [],
  (fail) => judgeFold(rec(1000, 2801), 2850, 'sample', fail));
sample('call fold, green: the banner folded where no call was drawn', [],
  (fail) => judgeFold(rec(1000, 2921), 0, 'sample', fail));
sample('call fold, arm call-fold: held 1.5 s past the reap', ['call'],
  (fail) => judgeFold(rec(1000, 4301), 4350, 'sample', fail));
sample('call fold, never folded', ['call'], (fail) => judgeFold(rec(1000, null), -1, 'sample', fail));
sample('call fold, the band not back', ['call'], (fail) => judgeFold(rec(1000, 2801), -1, 'sample', fail));
sample('call fold, no show seen (premise)', { throws: 'the call probe saw no banner show' },
  (fail) => judgeFold(rec(null, null), -1, 'sample', fail));
const pressGot = (over = {}) => ({ at: 1600, foldedInTask: true, down: '#c', downInCall: false, ...over });
sample('call press, green: folded in the press\'s task, the band back', [],
  (fail) => judgeCallPress(pressGot(), 1000, 1650, 'sample', fail));
sample('call press, arm call-fold: the call put back before <document> sees the press', ['call'],
  (fail) => judgeCallPress(pressGot({ foldedInTask: false }), 1000, -1, 'sample', fail));
sample('call press, arm call-press: the press goes to the call', ['call'],
  (fail) => judgeCallPress(pressGot({ down: '#banner', downInCall: true }), 1000, 1650, 'sample', fail));
sample('call press, the press never reached the page (premise)',
  { throws: 'the press at the call\'s centre never reached the page' },
  (fail) => judgeCallPress(pressGot({ at: null }), 1000, -1, 'sample', fail));
sample('call press, the press at the reap\'s time (premise)',
  { throws: 'the press came 1800 ms after the call showed, too late to read its fold' },
  (fail) => judgeCallPress(pressGot({ at: 2800 }), 1000, 2850, 'sample', fail));

// ---- run every sample
// A throw sample reads 'throw' only when its verdict throws an error whose
// message holds the premise's words; any other exception reads as itself,
// so a verdict that breaks cannot pass for its premise.
const readOf = (run, want) => {
  const got = new Set();
  try {
    run((check) => got.add(check));
  } catch (e) {
    const msg = String(e?.message);
    const words = Array.isArray(want) ? '' : want.throws;
    return typeof words === 'string' && words !== '' && msg.includes(words) ? 'throw' : `exception: ${msg}`;
  }
  return [...got].sort().join(', ');
};
let bad = 0;
for (const { name, want, run } of cases) {
  const throws = !Array.isArray(want);
  const read = readOf(run, want);
  const wanted = throws ? 'throw' : want.join(', ');
  // the selftest asks for a wrong reading of each sample: a green one red, a
  // red one green, a throw a plain read; every one must miss it. Each throw
  // sample is also read against words that no premise throws, and must not
  // read 'throw' then
  const expected = SELFTEST ? (throws || want.length ? '' : 'band') : wanted;
  let ok = SELFTEST ? read !== expected : read === expected;
  if (SELFTEST && throws && readOf(run, { throws: 'words that no premise throws' }) === 'throw') ok = false;
  if (!ok) bad++;
  const shown = read === '' ? 'green' : read;
  const miss = ok ? '' : ` (wanted ${expected === '' ? 'green' : expected})`;
  console.log(`${ok ? 'ok  ' : 'BAD '} ${name}: ${shown}${miss}`);
}
console.log(`HUD2-JUDGE ${SELFTEST ? 'SELFTEST ' : ''}${bad ? 'FAIL' : 'PASS'} (${cases.length - bad}/${cases.length})`);
process.exit(bad ? 1 : 0);
