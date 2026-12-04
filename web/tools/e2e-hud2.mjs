// Copyright (c) Meta Platforms, Inc. and affiliates.

// e2e-hud2.mjs — the table screen under the ob-hud2 boot flag (main.js,
// ?obhud=2): its scale steps, its score bar, the bar's prompt band and the
// foul call under the bar. Nine roots of the table screen scale by viewport
// height: 1 below 1440 CSS px, 4/3 from 1440, 2 from 2160 (hud.js, the
// ob-hud2-scale style); two of them are the score bar and its band
// (scorebar.js, #hud2-bar and #hud2-band), which only this flag loads, and
// the call is drawn in a third, #banner (hud.js setFoulCall). Without the
// flag, and under the open hall, every root stays at 1.
//
//   1) steps: a ?obhud=2 boot read at 1920x1080, 2560x1439, 2560x1440,
//      3840x2159 and 3840x2160 has zoom 1, 1, 4/3, 4/3 and 2 on every root
//      (so a rule at another height fails); a boot without the flag has
//      zoom 1 on every root at 2560x1440 and 3840x2160. A root's zoom is the
//      product of the computed zooms from it up to <html>, so #hud-hint,
//      which the band holds while it stands, reads the band's step
//   2) census: every visible fixed or absolute box under <body> that holds
//      text or a control carries its step's zoom, so a root the rule misses
//      fails by name; the census must see the four roots an idle boot shows
//      (#ob-toolbar, #hud, #help, #aimw)
//   3) geometry, in 7 locales at 2560x1440 and in de and ja at 3840x2160:
//      the four idle roots have boxes; every visible root inside the
//      viewport; no two roots overlapping unless they also overlap without
//      the flag in the same locale and viewport (the score bar and its band
//      have no such baseline: they overlap nothing); no control label
//      truncated, and the label walk must reach at least one of the toolbar's
//      items and #shoot, #replay and #rerack
//   4) portal: the table screen's one open-able portal, the cue select's kit
//      listbox (mounted under <body>), takes its trigger's step at
//      2560x1440, as the trigger does, and sits on the trigger's column,
//      below it or flipped above it
//   5) scope, on a boot with the shell built (obshell=1): with the hall open
//      every root is at 1, like the hall (the shell hides all of them but
//      #hud-hint there, and the score bar and its band hide themselves), and
//      back at the table the step returns; there the toolbar with its hall
//      pill takes check 3 at 2560x1440 in 7 locales and at 3840x2160 in de
//      and ja, with no overlap allowed, and the label walk must also reach
//      the hall pill (#ob-shell-open); and there the score bar, seen, hides
//      under the live replay player's class on <html> (ob-pb-live) and shows
//      again once the class is gone. This suite does not open the player: it
//      sets the class itself, so the read is of the bar's own stand-down, not
//      of the player
//   6) turn: wherever two players take turns, the bar is seen (not off, its
//      computed visibility visible) with exactly its two plates, which name
//      the two players, and only the seat to shoot is lit, with its status:
//      at the 9-ball break player 1 to shoot (the kitchen placement is not
//      ball in hand); after a foul player 2 with ball in hand; after a legal
//      pot player 2 to shoot; while the rack is won no seat; in 10-ball the
//      game's seat to shoot; at the 9-ball and the 10-ball break the slot
//      names the discipline in the active locale; in the sandbox the bar is
//      seen with no plate shown
//   7) tracker: for 9-ball and 10-ball the bar draws the balls 1..n, each
//      pocketed ball (as the game holds it) drawn pocketed, and exactly the
//      ball on (the ruleset projection's lowest) ringed, on a bar seen with
//      its two plates as in check 6; in the sandbox, which projects no ball
//      on, none, on a bar seen with no plate shown
//   8) fit: where the bar shows (1920x1080, 2560x1440 and 3840x2160, the
//      locales of check 3, and the shell boot's toolbar) it is centred, 30 px
//      x its zoom from the top, inside the viewport and 8 px x its zoom clear
//      of #ob-toolbar and #hud, the side panel's title and #rack are hidden,
//      and no label runs out of a plate or the slot; at 1100x720, where it
//      cannot fit, it is hidden and the side panel keeps its title and #rack;
//      at 1280x800 it is shown if and only if its box (which stands while it
//      is off) clears #ob-toolbar and #hud by 8 px x its zoom, and hidden
//      otherwise, so either way the read can fail; a boot without the flag
//      has neither the bar nor its sheet
//   9) lines: at 2560x1440, with the cue list open (check 4 opens it), the
//      kit's two 1.5 px lines, the chevron on the trigger and the check on
//      the selected option, each draw 2 px, solid. Chrome rounds a line width
//      times the zoom down to whole px (at least one) and reports that over
//      the zoom, so a line drawn 2 px reads 1.5 px and one drawn 1 px reads
//      0.75 px. A part whose zoom is not the step's is left to checks 1 and 4
//  10) band: each read is taken in the third animation frame after it
//      starts (scorebar.js's fit runs in the frame after it sees a watched
//      box resize), and at every size and state it reads, no two of the bar,
//      the band, the wrong-ball chip (#ob-aimw-warn), the banner while shown
//      and the transient hint while shown outside the band overlap. Where
//      the band stands it is seen 12 px x its zoom under the bar's foot,
//      centred on the bar, inside the viewport, no wider than the bar where
//      the bar has its two plates, 8 px x its zoom clear of #ob-toolbar and
//      #hud, its words one line and each of their boxes inside the band's;
//      it holds #state and #hud-hint, and #state is the label (.ob-title)
//      and the hint led by " — " in its own ink (.ob-body), the text the one
//      string hud.js writes without the band. Its label is the state's word:
//      BREAK at the 9-ball, 8-ball and 10-ball breaks (and at the break of the
//      rack after a win), BALL IN HAND after a foul and at the 8-ball kitchen
//      after a break scratch (shot 1, not the break), AIM after a pot and in
//      the sandbox, WIN while the rack is won. Read at the steps and their
//      edges in check 3's locales, through the rack, and at 1920x1080 with
//      the chip shown, which sits under the band. At 1100x720 the band is
//      down, and at 1280x800 it stands only where the bar does (check 8
//      reads the bar's fit there), and never while a foul's call or banner
//      shows. At 1440x900, fixed: the bar shows and the band stands at the
//      break, it is down while a foul's call shows (the call hangs where the
//      band's line is, check 11) and stands again once the call is gone. A
//      read beside a banner is taken in the page in the third frame after the
//      banner shows, so it never races the banner's 1.8 s life. Where the band
//      is down, #state is one text before #rack in the side panel and
//      #hud-hint is back in <body>. A transient hint (flow's seam) takes the
//      band's line, #state hidden, and gives it back once its exit lands. A
//      real press at the band's centre hit-tests through the band, which
//      takes no pointer events, and dismisses the hint by hud.js's capture
//      listener on window. Under the open hall the band, standing by its fit
//      (not off), is hidden, and under the live replay player's class it is
//      hidden; without the flag there is no band, and #state reads BALL IN
//      HAND at the break, one text
//  11) call: on a foul with ball in hand, the banner is the foul call
//      (hud.js setFoulCall) exactly where the bar shows with its two plates:
//      at 2560x1440 (en), at 1280x800 where check 8 says the bar shows, at
//      1440x900 (de, the longest locale), and at the 8-ball kitchen after a
//      break scratch, a rulebook option's route. It hangs from the bar's foot
//      (its top within 1 px of it), centred on the bar, no wider than it,
//      inside the viewport and 8 px x its zoom clear of #ob-toolbar and #hud,
//      each of its word boxes inside its box; it reads the foul word and the
//      foul's kind (the judgment's fouls in the active locale, as the banner
//      names them), who played the shot and the ball on before it (on the
//      e2e-rules foul, the seat that struck the 2 and the 1; on the option's
//      route no seat, for the option's chooser is the seat in hand), and the
//      ball in hand (.ob-title) with the seat it passes to (.ob-body, led by
//      " · "); the band is down while it shows, and a hit test at its centre
//      goes through it. It is read in the page three frames after its
//      entrance lands. At 2560x1440 and the 8-ball kitchen it folds on its
//      own 1.7 to 3 s after it shows (flow.js reaps it at 1.8 s), and at
//      1440x900 a real press at its centre folds it in the press's own task
//      (hud.js's capture listener on window); after either, the band stands
//      again within 1 s. The press must reach the page within 1.7 s of the
//      call's show, before the reap, so between the show and the press the
//      run only waits for the call's read, arms the press and presses: that
//      read and the band's read beside the banner are taken in the page at
//      their frames, and both are judged after the press
//
// Every boot here is a scripted one: launchChrome stamps the harness's tool
// flag (obtool=1), so checks 1 to 4, 6 to 9 and most of 10 run without the
// shell and the toolbar has no hall pill; check 5's boot opts the shell in
// (obshell=1), which builds the hall pill, and checks 8 and 10 run there too.
//
// Limits: no arm reaches check 8's own centring, top and clearance
// arithmetic where the bar shows. The bar-overlap arm is caught first by the
// bar's own off class (scorebar.js's fit), so that arithmetic has read only
// green; at 1280x800 the same arm turns check 8's read of the fit red. The
// live replay player is read through its class alone (check 5). In check 10
// no arm reaches the band's own top, centring and clearance arithmetic. In
// check 11 no arm reaches the call's centring, its width against the bar's
// or its clearance of the toolbar and the side panel; a press's fold is read
// at 1440x900 only.
//
//   node web/tools/e2e-hud2.mjs [--out <dir>]   (needs Chrome + node >= 22;
//     --out writes the flag-on stills at 1920x1080 and 2560x1440 and, at
//     2560x1440, with the cue list open; the flag-off still at 2560x1440;
//     the flag-on stills of the foul call and after it, with a transient hint
//     and in 10-ball at 2560x1440; and at 1920x1080 with the chip shown, and
//     at 1280x800 and 1440x900 at the break, at 1280x800 with a foul's call or
//     banner, and in de at 1440x900 once a press has folded the call)
//   node web/tools/e2e-hud2.mjs --web <dir> [--out <dir>]   the same checks
//     with the app served from another web folder (<dir> holds app.html),
//     such as a tree without the score bar's band: there the rows that read
//     the band fail, which shows they read it
//   node web/tools/e2e-hud2.mjs --arm <name>    a planted red, injected into
//     the page after its boot; the run must fail exactly its own checks:
//       no-step      the scale style removed            -> steps, census, portal
//       missed-root  a fixed text box the rule misses   -> census
//       overlap      #hud moved onto the toolbar        -> geometry
//       portal       the listbox held at zoom 1         -> portal
//       hall-zoom    the step kept under the open hall  -> scope
//       step-under   the 4/3 step written 1.333333      -> lines
//       bar-turn     the first plate held lit           -> turn
//       bar-ring     the ball on drawn without its ring -> tracker
//       bar-overlap  the bar held at the top right, off but shown
//                                      -> band, fit, geometry, tracker, turn
//       band-wrap    the band's width capped at 160 px  -> band
//       band-home    #state held in the side panel      -> band
//       band-chip    the chip held at its own 12%       -> band
//       band-wide    the band held 900 px wide          -> band
//       band-cut     the band one clipped line, 240 px  -> band
//       band-banner  the banner, and the call in its place, drawn 160 px
//                    lower (translate), so at 1440x900 the band stands
//                    beside the call, which leaves the bar's foot
//                                                       -> band, call
//       band-press   the band taking pointer events     -> band
//       hall-band    the band kept shown under the hall -> band
//       call-words   the seat run into the ball in hand's words -> call
//       call-gap     the call drawn 8 px lower (translate)    -> call
//       call-cut     the call one clipped line, 240 px  -> call
//       call-press   the call taking pointer events     -> call
//       call-fold    each fold of the call undone for 1.5 s   -> call
//   --arm, --out or --web with no value or an empty one, any of them given
//   twice, --web with --arm, a --web folder with no app.html, or any other
//   argument, is an error.
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { launchChrome, sleep, spawnStaticServer, stopStaticServer } from './cdp.mjs';
import { flipLocale } from './lib/locale-settle.mjs';
// the verdicts, as pure functions of the reads (test-hud2-judge.mjs reads each red)
import {
  overlapPairs, judgeZooms, judgeCensus, judgeGeometry, judgePortal, judgeLines, judgeTurn, judgeTracker, judgeFit,
  fitByBoxes, judgeBand, judgePress, judgeHall, judgeCall, judgeFold, judgeCallPress,
} from './lib/hud2-judge.mjs';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// GH-316 port hygiene: env-overridable like every other suite (the browsers
// take CDP_PORT, +1 and +2)
const PORT = Number(process.env.OB_E2E_PORT ?? 8219);
const CDP_PORT = Number(process.env.OB_E2E_CDP_PORT ?? 23140);
// declared so run-gate sizes the band claim and the band lint reads the whole
// derived range (GH-410 law, one bare line): one static server, three browsers
export const PORT_INVENTORY = { http: 1, cdp: 3 };

const argv = process.argv.slice(2);
const ARMS = ['no-step', 'missed-root', 'overlap', 'portal', 'hall-zoom', 'step-under', 'bar-turn', 'bar-ring', 'bar-overlap',
  'band-wrap', 'band-home', 'band-chip', 'band-wide', 'band-cut', 'band-banner', 'band-press', 'hall-band',
  'call-words', 'call-gap', 'call-cut', 'call-press', 'call-fold'];
const usage = (msg) => {
  console.error(`e2e-hud2: ${msg} (usage: [--web <dir>] [--out <dir>] | --arm <${ARMS.join('|')}>)`);
  process.exit(2);
};
const VALUED = new Set(['--arm', '--out', '--web']);
const given = new Set();
for (let i = 0; i < argv.length; i++) {
  if (!VALUED.has(argv[i])) usage(`unknown argument ${JSON.stringify(argv[i])}`);
  if (given.has(argv[i])) usage(`${argv[i]} is given twice`);
  given.add(argv[i]);
  if (!argv[i + 1] || argv[i + 1].startsWith('--')) usage(`${argv[i]} needs a value`);
  i++;
}
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
const ARM = opt('--arm');
const OUT = opt('--out');
const WEB = opt('--web');
if (ARM !== null && !ARMS.includes(ARM)) usage(`unknown arm ${JSON.stringify(ARM)}`);
if (WEB !== null && ARM !== null) usage('--web and --arm do not go together');
// the folder the static server serves: the app beside this tool, or --web's
const appDir = WEB === null ? webDir : path.resolve(WEB);
if (!fs.existsSync(path.join(appDir, 'app.html'))) usage(`--web ${JSON.stringify(WEB)} holds no app.html`);

// the seven roots the ob-hud2-scale rule in hud.js names without the score bar,
// and with the bar and its band (both exist only on a ?obhud=2 boot)
const ROOTS_OFF = ['hud', 'aimw', 'banner', 'ob-toolbar', 'help', 'hud-hint', 'hud-decision'];
const ROOTS = [...ROOTS_OFF, 'hud2-bar', 'hud2-band'];
// the roots an idle boot shows: the census and the boxes must see each of them
const IDLE = ['ob-toolbar', 'hud', 'help', 'aimw'];
// the controls the label walk must reach, besides the toolbar's items
const WALKED = ['shoot', 'replay', 'rerack'];
const STEPS = [
  { width: 1920, height: 1080, zoom: 1 },
  { width: 2560, height: 1440, zoom: 4 / 3 },
  { width: 3840, height: 2160, zoom: 2 },
];
// one CSS px under each threshold, read before the step itself
const EDGES = [
  { width: 2560, height: 1439, zoom: 1 },
  { width: 3840, height: 2159, zoom: 4 / 3 },
];
// a viewport where the score bar cannot clear the side panel
const NARROW = { width: 1100, height: 720 };
// a short desktop viewport (check 10): the band stands there only where the bar
// does, and never while a foul's banner shows
const SHORT = { width: 1280, height: 800 };
// a second short one (checks 10 and 11), chosen from the sheets' numbers at
// step 1: the 762 px bar clears #hud (right 12, 236 wide) and the toolbar
// (right 10, about 264 px wide in the scripted boot's still) by more than its
// 8 px, so it shows; the band's line ends at 114 + 42 = 156 px, and #banner's
// top is 18% of 900 = 162 px, inside the fit's 8 px, so the band stands down
// while a banner shows, as it does at every size while the foul call shows,
// which hangs from the bar's foot at 102 px
const SHORT2 = { width: 1440, height: 900 };
const LOCALES = ['en', 'de', 'es', 'fr', 'ja', 'ko', 'zh-CN'];
const LOCALES_2160 = ['de', 'ja'];

const failed = new Set();
const fail = (check, msg) => {
  failed.add(check);
  console.error(`E2E-HUD2 FAIL: [${check}] ${msg}`);
  process.exitCode = 1;
};

// every root's zoom: the product of the computed zooms from it up to <html>,
// since zoom multiplies down the tree and #hud-hint takes the band's while the
// band holds it (null: the root does not exist)
const zoomsOf = (roots) => `(() => Object.fromEntries(${JSON.stringify(roots)}.map((id) => {
  let el = document.getElementById(id);
  if (!el) return [id, null];
  let z = 1;
  for (; el; el = el.parentElement) z *= Number(getComputedStyle(el).zoom) || 1;
  return [id, z];
})))()`;

// the visible overlay chrome under <body>: fixed or absolute boxes that meet
// the viewport and hold text or a control (a bare decorative layer is not chrome)
const CENSUS = `(() => {
  const vw = innerWidth, vh = innerHeight, out = [];
  for (const el of document.body.children) {
    if (el.matches('canvas, script, style, link, template, dialog, #err, #ob-boot')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh) continue;
    if (!el.textContent.trim() && !el.querySelector('button, input, select, canvas, [role="button"]')) continue;
    const name = el.id ? '#' + el.id
      : el.tagName.toLowerCase() + (String(el.className).trim() ? '.' + String(el.className).trim().split(/\\s+/).join('.') : '');
    out.push({ name, zoom: Number(cs.zoom) });
  }
  return out;
})()`;

// the visible roots' boxes in viewport px, and the viewport
const rectsOf = (roots) => `(() => ({ vp: { w: innerWidth, h: innerHeight },
  rects: Object.fromEntries(${JSON.stringify(roots)}.map((id) => {
    const el = document.getElementById(id);
    if (!el) return [id, null];
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return [id, null];
    const r = el.getBoundingClientRect();
    return [id, r.width >= 1 && r.height >= 1 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null];
  })) }))()`;

// control labels never truncate (the e2e-ui TRUNC_WALKER predicate, over the
// roots' controls); also what the walk reached, so it cannot pass on nothing
const TRUNC = `(() => {
  const bad = [], seen = new Set();
  let toolbar = 0;
  for (const el of document.querySelectorAll(
      '#ob-toolbar > *, #hud button, #hud label, #aimw button, #aimw label')) {
    if (!el.offsetParent && el.getClientRects().length === 0) continue;
    if (el.parentElement?.id === 'ob-toolbar') toolbar += 1;
    if (el.id) seen.add(el.id);
    if (el.scrollWidth > el.clientWidth + 1) bad.push(el.id || el.textContent.trim().slice(0, 24));
  }
  return { bad: [...new Set(bad)], seen: [...seen], toolbar };
})()`;

// the cue select's kit trigger and its listbox (select.js: ob-select-list-<select id>)
const CUE = `const sel = document.getElementById('cue-select');
  const btn = sel?.parentElement?.querySelector('.ob-select');
  const listEl = () => document.getElementById('ob-select-list-cue-select');
  const isOpen = () => !!listEl()?.getClientRects().length;`;

// open the listbox; after its entrance settles, both boxes in viewport px and both zooms
const PORTAL_OPEN = `(async () => {
  ${CUE}
  if (!btn || !btn.getClientRects().length) return { err: 'no visible kit cue select on the table screen' };
  if (!isOpen()) btn.click();
  for (let i = 0; i < 25 && !isOpen(); i++) await new Promise((r) => setTimeout(r, 80));
  if (!isOpen()) return { err: 'the cue select did not open' };
  await new Promise((r) => setTimeout(r, 500));
  const list = listEl(), t = btn.getBoundingClientRect(), l = list.getBoundingClientRect();
  return { trig: { l: t.left, t: t.top, r: t.right, b: t.bottom, zoom: btn.currentCSSZoom ?? null },
    list: { l: l.left, t: l.top, r: l.right, b: l.bottom, zoom: list.currentCSSZoom ?? null } };
})()`;

// close it: Escape on the trigger, then a second press of the trigger if it is still open
const PORTAL_CLOSE = `(async () => {
  ${CUE}
  if (isOpen()) btn?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  for (let i = 0; i < 12 && isOpen(); i++) await new Promise((r) => setTimeout(r, 80));
  if (isOpen()) btn?.click();
  for (let i = 0; i < 12 && isOpen(); i++) await new Promise((r) => setTimeout(r, 80));
  return !isOpen();
})()`;

// the open cue select's two kit lines, each with the zoom it takes: the
// chevron on the trigger, and the check, its selected option's ::after (the
// option's zoom); per part its right and bottom border, style and width
const LINES = `(() => {
  ${CUE}
  const part = (el, pseudo) => {
    if (!el) return null;
    const cs = getComputedStyle(el, pseudo);
    return { zoom: el.currentCSSZoom ?? null, right: cs.borderRightStyle, bottom: cs.borderBottomStyle,
      rightW: parseFloat(cs.borderRightWidth), bottomW: parseFloat(cs.borderBottomWidth) };
  };
  return { chevron: part(btn?.querySelector('.ob-select__chevron'), null),
    check: part(listEl()?.querySelector('.ob-option[aria-selected="true"]'), '::after') };
})()`;

// the score bar as drawn (seen: not off, displayed, computed visible and not
// transparent), and in the same eval what the game holds: its state, the seat
// to shoot, the ball on (the projection's lowest) and the pocketed balls. A
// ball's ring is a solid outline of any positive width: Chrome rounds a line
// width times the zoom down to whole px (at least one) and reports that over
// the zoom, so under the 4/3 step one px reads as 0.75 px; a ball without
// its ring has no outline (style none, width 0)
const BAR = `(() => {
  const bar = document.getElementById('hud2-bar');
  if (!bar) return null;
  const vis = (el) => (el ? getComputedStyle(el).visibility : null);
  const cs = getComputedStyle(bar);
  const look = { off: bar.classList.contains('off'), display: cs.display, visibility: cs.visibility,
    opacity: cs.opacity };
  const plates = [...bar.querySelectorAll('.hud2-plate')].map((p) => {
    const row = p.querySelector('.hud2-turn');
    return { seat: Number(p.dataset.seat), on: p.classList.contains('on'),
      shown: getComputedStyle(p).display !== 'none',
      name: p.querySelector('.hud2-name')?.textContent ?? '',
      status: p.querySelector('.hud2-status')?.textContent ?? '',
      rowInherits: vis(row) === vis(p), rowHidden: vis(row) === 'hidden' };
  });
  const balls = [...bar.querySelectorAll('.hud2-ball')].map((b) => {
    const s = getComputedStyle(b);
    return { id: Number(b.dataset.id), down: b.classList.contains('down'),
      ring: s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) > 0 };
  });
  let lowest = null;
  try { const v = window.__rules?.matchState?.()?.lowest; lowest = typeof v === 'number' ? v : null; } catch { /* none */ }
  return { state: window.__test?.state?.() ?? null, player: window.__rules?.player?.() ?? null, lowest,
    pocketed: (window.__test?.balls?.() ?? []).filter((b) => b.id > 0 && b.pocketed).map((b) => b.id),
    solo: bar.classList.contains('solo'), look,
    seen: !look.off && look.display !== 'none' && look.visibility === 'visible' && Number(look.opacity) > 0,
    game: bar.querySelector('.hud2-game')?.textContent ?? '', plates, balls };
})()`;

// the live replay player's class on <html> (playback.js sets it while the
// player is up), set and removed here in one eval: the bar seen before it,
// under it and after it
const PB_LIVE = `(() => {
  const bar = document.getElementById('hud2-bar');
  if (!bar) return { err: 'no #hud2-bar' };
  const html = document.documentElement.classList;
  if (html.contains('ob-pb-live')) return { err: 'ob-pb-live is on <html> already' };
  const seen = () => {
    const cs = getComputedStyle(bar);
    return !bar.classList.contains('off') && cs.display !== 'none' && cs.visibility === 'visible'
      && Number(cs.opacity) > 0;
  };
  const before = seen();
  let under = null;
  html.add('ob-pb-live');
  try { under = seen(); } finally { html.remove('ob-pb-live'); }
  return { before, under, after: seen() };
})()`;

// the words the plates must carry, in the active locale
const WORDS = `({ p1: window.__i18n.t('scorebar.player', { player: 1 }),
  p2: window.__i18n.t('scorebar.player', { player: 2 }),
  toShoot: window.__i18n.t('scorebar.toShoot'), inHand: window.__i18n.t('state.ballInHand') })`;

// the score bar's fit, and what the side panel shows beside it
const FIT = `(() => {
  const bar = document.getElementById('hud2-bar');
  if (!bar) return { err: 'no #hud2-bar' };
  const cs = getComputedStyle(bar);
  const box = (el) => {
    if (!el || !el.getClientRects().length) return null;
    const r = el.getBoundingClientRect();
    return r.width >= 1 && r.height >= 1 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null;
  };
  const h1 = document.querySelector('#hud h1[data-i18n]');
  const rack = document.getElementById('rack');
  const html = document.documentElement.classList;
  return { vw: innerWidth, z: bar.currentCSSZoom ?? 1,
    visible: cs.display !== 'none' && cs.visibility === 'visible' && Number(cs.opacity) > 0,
    off: bar.classList.contains('off'), htmlBar: html.contains('ob-hud2-bar'),
    htmlRack: html.contains('ob-hud2-bar-rack'),
    h1Shown: !!h1 && getComputedStyle(h1).display !== 'none',
    rackShown: !!rack && getComputedStyle(rack).display !== 'none',
    tracker: bar.querySelectorAll('.hud2-ball').length > 0,
    bar: box(bar), toolbar: box(document.getElementById('ob-toolbar')), hud: box(document.getElementById('hud')),
    over: [...bar.querySelectorAll('.hud2-plate, .hud2-slot')]
      .filter((el) => getComputedStyle(el).display !== 'none' && el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.className) };
})()`;

async function waitReady(c, tries = Number(process.env.OB_E2E_READY_TRIES) || 200) {
  for (let i = 0; i < tries; i++) {
    await sleep(200);
    try { if (await c.eval('window.__test?.ready === true')) return true; } catch { /* navigating */ }
  }
  return false;
}

// the score bar mounts when hud.js's import of scorebar.js lands
async function waitBar(c) {
  for (let i = 0; i < 50; i++) {
    if (await c.eval(`!!document.getElementById('hud2-bar')`)) return true;
    await sleep(100);
  }
  return false;
}

// two animation frames (bounded) and a short settle: the resize handler and the relayout
async function settle(c, ms = 300) {
  await c.eval(`new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => r(true)));
    setTimeout(() => r(false), 2000); })`);
  await sleep(ms);
}

async function viewport(c, { width, height }) {
  await c.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 0, mobile: false });
  await settle(c);
  const got = await c.eval('[innerWidth, innerHeight]');
  if (got[0] !== width || got[1] !== height) throw new Error(`viewport ${width}x${height} reads ${got.join('x')}`);
}

async function locale(c, loc) {
  const got = await flipLocale(c, loc);
  if (!got.applied) throw new Error(`locale ${loc} did not apply: ${JSON.stringify(got)}`);
  await settle(c);
}

async function still(c, name) {
  if (!OUT) return;
  const { data } = await c.send('Page.captureScreenshot', { format: 'png' });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), Buffer.from(data, 'base64'));
  console.log(`still ${path.join(OUT, name)}`);
}

// every root at `zoom` (missing roots fail too), reported under `check`
async function zoomsAre(c, zoom, check, where, roots = ROOTS) {
  judgeZooms(await c.eval(zoomsOf(roots)), zoom, check, where, fail);
}

// 1) and 2) at one viewport
async function readStep(c, step, label, roots = ROOTS) {
  const where = `${label}, ${step.width}x${step.height}`;
  await zoomsAre(c, step.zoom, 'steps', where, roots);
  judgeCensus(await c.eval(CENSUS), step, IDLE, where, fail);
}

// 3) at one step and locale, against the flag-off overlaps of the same pair
// (offPairs null: no overlap is allowed); `walked` names the controls the
// label walk must reach
async function geometry(c, step, loc, offPairs, label, walked = WALKED) {
  const where = `${loc}, ${step.width}x${step.height}${label ? ', ' + label : ''}`;
  const roots = await c.eval(rectsOf(ROOTS));
  const walk = await c.eval(TRUNC);
  judgeGeometry(roots, walk, { idle: IDLE, base: new Set(offPairs?.get(`${loc}@${step.width}`) ?? []), walked }, where, fail);
}

// 4) the open-able portal at one step, and 9) the kit's two lines with the
// cue list open
async function portal(c, step) {
  const where = `${step.width}x${step.height}`;
  if (!judgePortal(await c.eval(PORTAL_OPEN), step, where, fail)) return;
  judgeLines(await c.eval(LINES), step, where, fail);
  // a still of the open list: the kit's chevron on the trigger and the check
  // on the selected option, as the step draws them
  await still(c, `hud2-list-${step.width}x${step.height}.png`);
  if (!(await c.eval(PORTAL_CLOSE))) fail('portal', `the cue listbox did not close, by Escape or a second press (${where})`);
}

// 6) whose turn, from one BAR read (want: see judgeTurn), with the active
// locale's words for the plates and, where want names one, the discipline
async function turn(c, snap, want, where) {
  const plates = !!snap && !want.solo;
  const key = plates && want.game ? `game.${want.game}` : null;
  const game = key ? { key, name: await c.eval(`window.__i18n.t(${JSON.stringify(key)})`) } : null;
  judgeTurn(snap, want, plates ? await c.eval(WORDS) : null, game, where, fail);
}

// 7) the balls, from one BAR read (want: see judgeTracker)
function tracker(snap, want, where) {
  judgeTracker(snap, want, where, fail);
}

// 8) the bar's fit: want 'shown' or 'hidden' (where it cannot fit)
async function fit(c, want, where) {
  judgeFit(await c.eval(FIT), want, where, fail);
}

// the prompt band as drawn (seen: displayed, computed visible, not
// transparent, not off), one synchronous read in the page (the source of a
// function, so a probe can run it too): #state's and #hud-hint's places and
// words; the shown words' boxes (a Range's rects), the lines they take (one
// row per line) and how many of them leave the band's box; and the boxes of
// the five that must not overlap, each under its id: the bar and the band
// while seen, the chip and the banner while shown, and the hint while shown
// outside the band
const BAND_READ = `() => {
  const $ = (id) => document.getElementById(id);
  const band = $('hud2-band'), bar = $('hud2-bar'), state = $('state'), hint = $('hud-hint');
  if (!state || !hint) return { err: 'no #state or no #hud-hint' };
  const shown = (el) => {
    if (!el || !el.getClientRects().length || el.classList.contains('off')) return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility === 'visible' && Number(cs.opacity) > 0;
  };
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const boxes = {};
  for (const id of ['hud2-bar', 'hud2-band', 'ob-aimw-warn', 'banner']) if (shown($(id))) boxes[id] = box($(id));
  if (shown(hint) && hint.parentElement !== band) boxes['hud-hint'] = box(hint);
  const label = state.querySelector(':scope > .hud2-band-label');
  const tail = state.querySelector(':scope > .hud2-band-hint');
  const hintUp = hint.style.display === 'block';
  const place = (el, home) => (band && el.parentElement === band ? 'band' : home(el) ? 'home'
    : String(el.parentElement?.id || el.parentElement?.tagName));
  // the shown words: the hint while it holds the band's line, else #state
  const rg = document.createRange();
  rg.selectNodeContents(hintUp && band && hint.parentElement === band ? hint : state);
  const words = [...rg.getClientRects()].filter((r) => r.width >= 0.5 && r.height >= 0.5);
  const rows = [];
  for (const r of words) {
    const y = (r.top + r.bottom) / 2;
    if (!rows.some((q) => Math.abs(q - y) < r.height * 0.4)) rows.push(y);
  }
  const bb = band ? band.getBoundingClientRect() : null;
  const outside = bb ? words.filter((r) => r.left < bb.left - 1 || r.right > bb.right + 1
    || r.top < bb.top - 1 || r.bottom > bb.bottom + 1).length : 0;
  return { vw: innerWidth, vh: innerHeight, boxes, hasBand: !!band, seen: shown(band),
    htmlBand: document.documentElement.classList.contains('ob-hud2-band'),
    z: band?.currentCSSZoom ?? 1, solo: !!bar?.classList.contains('solo'),
    band: band ? box(band) : null, bar: shown(bar) ? box(bar) : null,
    toolbar: shown($('ob-toolbar')) ? box($('ob-toolbar')) : null, hud: shown($('hud')) ? box($('hud')) : null,
    statePlace: place(state, (s) => s.parentElement?.id === 'hud' && s.nextElementSibling?.id === 'rack'),
    hintPlace: place(hint, (h) => h.parentElement === document.body),
    hintUp, stateShown: getComputedStyle(state).display !== 'none', hintText: hint.textContent,
    text: state.textContent, kids: state.children.length,
    label: label?.textContent ?? null, tail: tail?.textContent ?? null,
    roles: !!label?.classList.contains('ob-title') && (!tail || tail.classList.contains('ob-body')),
    inkDown: !!label && !!tail && getComputedStyle(tail).color !== getComputedStyle(label).color,
    lines: rows.length, outside, wordBoxes: words.length };
}`;
// three animation frames from the eval's start (5 s at most): a change before
// the eval queues the fit in the frame after the one that sees the resize
// (scorebar.js's ResizeObserver, then its scheduleFit), so the third frame
// reads after that fit has run
const FRAMES = `new Promise((r) => {
  const t = setTimeout(() => r(false), 5000);
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(true); })));
})`;
const BAND = `(async () => {
  if (!(await ${FRAMES})) return { err: 'three animation frames did not come in 5 s' };
  return (${BAND_READ})();
})()`;

// 10) the band, from one BAND read, or from `read`, one a probe took in the
// page: want { up: true, label (the state word's key), hint ([key, params] of
// the state line's hint), under (the chip shows, under the band) } or
// { up: false, banner (a banner must be up) }; at every read no two of the
// five overlap. Returns the read (null on an eval error)
async function band(c, want, where, read = null) {
  const b = read ?? await c.eval(BAND);
  const words = {};
  if (!b.err && want.label) {
    words.label = await c.eval(`window.__i18n.t(${JSON.stringify(want.label)})`);
    if (want.hint) words.hint = await c.eval(`window.__i18n.t(${JSON.stringify(want.hint[0])}, ${JSON.stringify(want.hint[1] ?? {})})`);
  }
  judgeBand(b, want, words, where, fail);
  return b.err ? null : b;
}

// a transient hint's exit, polled in the page from the moment `how` (run there
// first) dismisses it: the page clock when hud.js's display flip lands (after
// motion's 120 ms fade), or -1 past `cap` ms
const hintGone = (how, cap) => `(async () => {
  ${how}
  const h = document.getElementById('hud-hint'), t0 = performance.now();
  while (h && h.style.display !== 'none') {
    if (performance.now() - t0 > ${cap}) return -1;
    await new Promise((r) => setTimeout(r, 10));
  }
  return performance.now();
})()`;

// 10) a transient hint (flow's seam, the rerack refusal's own line) takes the
// band's line from #state, and gives it back once its exit lands
async function bandHint(c, where) {
  const before = await c.eval(BAND);
  const text = await c.eval(`window.__i18n.t('shell.notice.decision')`);
  if (await c.eval(`window.__rules.hint(${JSON.stringify(text)})`) !== true) throw new Error(`${where}: the hint seam refused`);
  const on = await band(c, { up: true }, `${where}, a hint up`);
  if (on?.hasBand && (!on.hintUp || on.stateShown || on.hintText !== text)) {
    fail('band', `a hint up does not take the band's line from #state (${where}): ${JSON.stringify({ hintUp: on.hintUp, stateShown: on.stateShown, hint: on.hintText })}`);
  }
  await still(c, `hud2-hint-${STEPS[1].width}x${STEPS[1].height}.png`);
  if (await c.eval(hintGone(`window.__rules.hint('');`, 2000)) < 0) {
    fail('band', `the hint's exit had not landed 2 s after the seam dismissed it (${where})`);
  }
  const off = await band(c, { up: true }, `${where}, the hint dismissed`);
  if (off?.hasBand && (off.hintUp || !off.stateShown || off.text !== before.text)) {
    fail('band', `the dismissed hint did not give the band's line back to #state (${where})`);
  }
}

// 10) a real press inside the band: the band takes no pointer events
// (scorebar.css), so a press at its centre hit-tests to what lies beneath it,
// and hud.js's capture listener on window dismisses a transient hint on any
// press (issue #71). The page stops the press and the events after it at
// <document>'s capture phase, after window's capture listeners have run, so
// the table under the band never takes it
const PRESS_ARM = `(() => {
  const band = document.getElementById('hud2-band');
  if (!band) return { err: 'no #hud2-band' };
  const name = (el) => (!el ? null : el.id ? '#' + el.id : el.tagName.toLowerCase());
  const r = band.getBoundingClientRect();
  const x = Math.round((r.left + r.right) / 2), y = Math.round((r.top + r.bottom) / 2);
  const hit = document.elementFromPoint(x, y);
  const got = { x, y, hit: name(hit), hitInBand: !!hit && band.contains(hit), down: null, downInBand: null,
    at: null, types: [] };
  const stop = (e) => {
    got.types.push(e.type);
    if (e.type === 'pointerdown' && got.at === null) {
      got.at = performance.now();
      got.down = name(e.target);
      got.downInBand = band.contains(e.target);
    }
    e.stopPropagation();
  };
  const types = ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'click'];
  for (const type of types) document.addEventListener(type, stop, true);
  window.__hud2Press = { got, off: () => { for (const type of types) document.removeEventListener(type, stop, true); } };
  return { x, y };
})()`;

async function bandPress(c, where) {
  const before = await c.eval(BAND);
  const text = await c.eval(`window.__i18n.t('shell.notice.decision')`);
  const upAt = await c.eval(`window.__rules.hint(${JSON.stringify(text)}) === true ? performance.now() : null`);
  if (upAt === null) throw new Error(`${where}: the hint seam refused`);
  const on = await band(c, { up: true }, `${where}, a hint up for a press`);
  if (!on?.seen || !on.hintUp) {
    fail('band', `no hint stands in the band for the press (${where}): ${JSON.stringify({ seen: on?.seen, hintUp: on?.hintUp })}`);
    return;
  }
  const arm = await c.eval(PRESS_ARM);
  if (arm.err) { fail('band', `${arm.err} (${where})`); return; }
  let got = null, gone = -1;
  try {
    await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: arm.x, y: arm.y, button: 'left', buttons: 1, clickCount: 1 });
    await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: arm.x, y: arm.y, button: 'left', buttons: 0, clickCount: 1 });
    gone = await c.eval(hintGone('', 1500));
    got = await c.eval('window.__hud2Press.got');
  } finally {
    await c.eval('(window.__hud2Press?.off(), delete window.__hud2Press, true)');
  }
  judgePress(got, upAt, gone, where, fail);
  const off = await band(c, { up: true }, `${where}, the hint a press dismissed`);
  if (off?.hasBand && (off.hintUp || !off.stateShown || off.text !== before.text)) {
    fail('band', `the hint a press dismissed did not give the band's line back to #state (${where})`);
  }
}

// a foul's banner shows for 1.8 s (flow.js). Armed before the shot, this
// probe takes the band's read in the page in the third frame after the banner
// shows with its words, so the read never races the banner's exit
const BANNER_ARM = `(() => {
  const banner = document.getElementById('banner');
  if (!banner) return false;
  const probe = window.__hud2Banner = { read: null, err: null, armed: false };
  const mo = new MutationObserver(() => {
    if (probe.armed || banner.style.display !== 'block' || !banner.textContent.trim()) return;
    probe.armed = true;
    mo.disconnect();
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      try { probe.read = (${BAND_READ})(); } catch (e) { probe.err = String(e?.message ?? e); }
    })));
  });
  mo.observe(banner, { attributes: true, attributeFilter: ['style'], childList: true, characterData: true, subtree: true });
  return true;
})()`;

// the banner probe's read, once the shot has settled (5 s at most from then)
async function bannerRead(c, where) {
  for (let i = 0; i < 50; i++) {
    const p = await c.eval(`window.__hud2Banner
      ? { read: window.__hud2Banner.read, err: window.__hud2Banner.err } : null`);
    if (!p) throw new Error(`${where}: the banner probe is gone`);
    if (p.err) throw new Error(`${where}: the banner probe's read threw: ${p.err}`);
    if (p.read) { await c.eval('(delete window.__hud2Banner, true)'); return p.read; }
    await sleep(100);
  }
  throw new Error(`${where}: no foul's banner showed, or the probe's read never came`);
}

// a foul's banner gone (hud.js sets display none once its exit lands), polled
// in the page (6 s at most: it shows for 1.8 s)
async function bannerGone(c, where) {
  const ms = await c.eval(`(async () => {
    const b = document.getElementById('banner'), t0 = performance.now();
    while (b && b.style.display === 'block') {
      if (performance.now() - t0 > 6000) return -1;
      await new Promise((r) => setTimeout(r, 20));
    }
    return Math.round(performance.now() - t0);
  })()`);
  if (ms < 0) throw new Error(`${where}: the foul's banner still shows 6 s on`);
}

// 11) the foul call as drawn, one synchronous read in the page (the source of
// a function, so the probe runs it): whether #banner shows, whether it is the
// call, whether the bar shows (ob-hud2-bar) and whether it is solo; the call's
// box and zoom, the bar's while seen, the toolbar's and the side panel's, and
// the band's stand; each line's words and roles; its word boxes (a Range's
// rects) and how many leave its box; and the hit test at its centre
const CALL_READ = `() => {
  const $ = (id) => document.getElementById(id);
  const banner = $('banner'), bar = $('hud2-bar'), band = $('hud2-band');
  if (!banner) return { err: 'no #banner' };
  const html = document.documentElement.classList;
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const one = (cls) => banner.querySelector(':scope .' + cls);
  const words = (cls) => one(cls)?.textContent ?? null;
  const role = (cls, kit) => !one(cls) || one(cls).classList.contains(kit);
  const rg = document.createRange();
  rg.selectNodeContents(banner);
  const rects = [...rg.getClientRects()].filter((r) => r.width >= 0.5 && r.height >= 0.5);
  const q = banner.getBoundingClientRect();
  const outside = rects.filter((r) => r.left < q.left - 1 || r.right > q.right + 1
    || r.top < q.top - 1 || r.bottom > q.bottom + 1).length;
  const hit = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2);
  const seen = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
  return { shown: banner.style.display === 'block' && banner.getClientRects().length > 0,
    call: banner.classList.contains('hud2-call'), barShown: html.contains('ob-hud2-bar'),
    solo: !!bar?.classList.contains('solo'), z: banner.currentCSSZoom ?? 1, box: box(banner),
    toolbar: seen($('ob-toolbar')) ? box($('ob-toolbar')) : null, hud: seen($('hud')) ? box($('hud')) : null,
    bar: bar && !bar.classList.contains('off') && bar.getClientRects().length ? box(bar) : null,
    bandUp: !!band && !band.classList.contains('off'), htmlBand: html.contains('ob-hud2-band'),
    foul: words('hud2-call-foul'), kind: words('hud2-call-kind'), who: words('hud2-call-who'),
    hand: words('hud2-call-hand'), seat: words('hud2-call-seat'),
    roles: role('hud2-call-who', 'ob-body') && !!one('hud2-call-hand')?.classList.contains('ob-title')
      && role('hud2-call-seat', 'ob-body'),
    hit: !hit ? null : hit.id ? '#' + hit.id : hit.tagName.toLowerCase(), hitInCall: !!hit && banner.contains(hit),
    outside, wordBoxes: rects.length, vw: innerWidth, vh: innerHeight };
}`;

// a foul's call (or its banner, where the bar is hidden) shows for 1.8 s.
// Armed before the shot, this probe records the page times the banner shows
// and leaves (a show again clears the leave) and, after it leaves, the frame
// the band stands (1 s at most; -1 past that), and takes CALL_READ in the
// third frame after its entrance lands (motion.js's fade and rise; 1 s at
// most), so the fit has run and the box rests
const CALL_ARM = `(() => {
  const banner = document.getElementById('banner');
  if (!banner) return false;
  window.__hud2Call?.off();
  const rec = { shownAt: null, goneAt: null, bandAt: null, read: null, err: null };
  const html = document.documentElement.classList;
  const landed = () => {
    const cs = getComputedStyle(banner);
    return cs.opacity === '1' && (cs.transform === 'none' || new DOMMatrixReadOnly(cs.transform).m42 === 0);
  };
  const mo = new MutationObserver(() => {
    if (banner.style.display === 'block' && banner.textContent.trim()) {
      rec.goneAt = null;
      if (rec.shownAt !== null) return;
      const t0 = rec.shownAt = performance.now();
      const wait = () => {
        if (!landed() && performance.now() - t0 < 1000) { requestAnimationFrame(wait); return; }
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => {
          try { rec.read = (${CALL_READ})(); } catch (e) { rec.err = String(e?.message ?? e); }
        })));
      };
      requestAnimationFrame(wait);
    } else if (rec.shownAt !== null && rec.goneAt === null && banner.style.display === 'none') {
      const t1 = rec.goneAt = performance.now();
      rec.bandAt = null;
      const look = () => {
        if (rec.goneAt !== t1) return; // shown again meanwhile
        const band = document.getElementById('hud2-band');
        if (band && !band.classList.contains('off') && html.contains('ob-hud2-band')) rec.bandAt = performance.now();
        else if (performance.now() - t1 > 1000) rec.bandAt = -1;
        else requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    }
  });
  mo.observe(banner, { attributes: true, attributeFilter: ['style', 'class'], childList: true, characterData: true,
    subtree: true });
  window.__hud2Call = { rec, off: () => mo.disconnect() };
  return true;
})()`;

const callOff = (c) => c.eval('(window.__hud2Call?.off(), delete window.__hud2Call, true)');

// the call probe's record once its read has come (`tries` polls 100 ms apart:
// 5 s from the settle, or more where the wait starts at the shot)
async function callRec(c, where, tries = 50) {
  for (let i = 0; i < tries; i++) {
    const p = await c.eval('window.__hud2Call ? { ...window.__hud2Call.rec } : null');
    if (!p) throw new Error(`${where}: the call probe is gone`);
    if (p.err) throw new Error(`${where}: the call probe's read threw: ${p.err}`);
    if (p.read) return p;
    await sleep(100);
  }
  throw new Error(`${where}: no foul's banner showed, or the call probe's read never came`);
}

// 11) the call, from the probe's read: want { code (a foul code the judgment
// must hold, or null for any foul), fouler (the seat that played the shot, or
// null where the call names none), ballOn (the ball on before it, or null),
// seat (the seat that takes ball in hand) }. Its words are the active
// locale's, the kind from the judgment's fouls as flow.js names them in the
// banner. Returns the probe's record (early: the record callRec took before
// a press)
async function call(c, want, where, early = null) {
  const rec = early ?? await callRec(c, where);
  const words = await c.eval(`((want) => {
    const t = window.__i18n.t, fouls = window.__rules.judgment?.()?.fouls ?? [];
    return { codes: fouls.map((f) => (typeof f === 'string' ? f : f.code)),
      foul: t('scorebar.foul'), hand: t('scorebar.ballInHand'),
      kind: fouls.map((f) => (typeof f === 'string' ? t('foul.' + f)
        : t('foul.' + f.code) + ' (' + f.cite + ')')).join(', '),
      who: [want.fouler ? t('scorebar.player', { player: want.fouler }) : '',
        want.ballOn ? t('scorebar.ballOn', { ball: want.ballOn }) : ''].filter(Boolean).join(' · '),
      seat: t('scorebar.player', { player: want.seat }) };
  })(${JSON.stringify(want)})`);
  if (!words.codes.length || (want.code && !words.codes.includes(want.code))) {
    throw new Error(`${where}: the foul's judgment holds ${JSON.stringify(words.codes)}, not ${want.code ?? 'a foul'}`);
  }
  const { codes, ...want2 } = words;
  judgeCall(rec.read, want2, where, fail);
  return rec;
}

// 11) the call's fold on its own: polled in the page until the probe records
// that the banner left and, where it was the call, the band's frame after it
// (7 s at most from its show)
async function callFold(c, where) {
  const got = await c.eval(`(async () => {
    const rec = window.__hud2Call?.rec, b = document.getElementById('banner');
    if (!rec || rec.shownAt === null) return { rec: rec ? { ...rec } : null, bandAt: -1 };
    while (rec.goneAt === null || b?.style.display !== 'none' || (rec.read?.call && rec.bandAt === null)) {
      if (performance.now() - rec.shownAt > 7000) return { rec: { ...rec }, bandAt: -1 };
      await new Promise((r) => setTimeout(r, 20));
    }
    return { rec: { ...rec }, bandAt: rec.read?.call ? rec.bandAt : 0 };
  })()`);
  await callOff(c);
  judgeFold(got.rec, got.bandAt, where, fail);
}

// 11) a real press at the call's centre: the call takes no pointer events (the
// banner's own rule), and hud.js's capture listener on window folds it on any
// press (issue #71), so by the time <document>'s capture phase sees the press
// the call must be gone. The page stops the press and the events after it
// there, so the table under the call never takes it
const CALL_PRESS_ARM = `(() => {
  const banner = document.getElementById('banner');
  if (!banner) return false;
  const name = (el) => (!el ? null : el.id ? '#' + el.id : el.tagName.toLowerCase());
  const got = { at: null, foldedInTask: null, down: null, downInCall: null };
  const stop = (e) => {
    if (e.type === 'pointerdown' && got.at === null) {
      got.at = performance.now();
      got.foldedInTask = banner.style.display === 'none' && !banner.classList.contains('hud2-call');
      got.down = name(e.target);
      // the press's path as it began: hud.js has emptied #banner by now
      got.downInCall = e.composedPath().includes(banner);
    }
    e.stopPropagation();
  };
  const types = ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'click'];
  for (const type of types) document.addEventListener(type, stop, true);
  const off = () => { for (const type of types) document.removeEventListener(type, stop, true); };
  window.__hud2CallPress = { got, off };
  return true;
})()`;

// the press, from the call's read (rec): only where the call is drawn (check
// 11's read already holds a call where the bar shows)
async function callPress(c, rec, where) {
  if (!rec.read?.call) return;
  const q = rec.read.box;
  const x = Math.round((q.l + q.r) / 2), y = Math.round((q.t + q.b) / 2);
  if (!(await c.eval(CALL_PRESS_ARM))) throw new Error(`${where}: there is no #banner to press`);
  let got = null, bandAt = -1;
  try {
    const mouse = (type, buttons) => c.send('Input.dispatchMouseEvent',
      { type, x, y, button: 'left', buttons, clickCount: 1 });
    await mouse('mousePressed', 1);
    await mouse('mouseReleased', 0);
    ({ got, bandAt } = await c.eval(`(async () => {
      const got = window.__hud2CallPress.got, band = document.getElementById('hud2-band');
      const b = document.getElementById('banner'), t0 = performance.now();
      while (got.at === null && performance.now() - t0 < 1000) await new Promise((r) => setTimeout(r, 10));
      if (got.at === null) return { got: { ...got }, bandAt: -1 };
      for (;;) {
        if (band && !band.classList.contains('off') && document.documentElement.classList.contains('ob-hud2-band')
          && b?.style.display === 'none') return { got: { ...got }, bandAt: performance.now() };
        if (performance.now() - got.at > 1000) return { got: { ...got }, bandAt: -1 };
        await new Promise((r) => requestAnimationFrame(r));
      }
    })()`));
  } finally {
    await c.eval('(window.__hud2CallPress?.off(), delete window.__hud2CallPress, true)');
  }
  judgeCallPress(got, rec.shownAt, bandAt, where, fail);
}

// the won rack re-racks 2.6 s after the win (flow.js): polled in the page
// from the win's read until the fresh rack's break, the kitchen ball in hand
// with no ball pocketed (15 s at most)
async function freshRack(c, where) {
  const ms = await c.eval(`(async () => {
    const t0 = performance.now();
    for (;;) {
      const s = window.__test?.state?.(), right = window.__rules?.placementRight?.();
      const down = (window.__test?.balls?.() ?? []).some((b) => b.pocketed);
      if (s === 'BALL_IN_HAND' && right === 'kitchen' && !down) return Math.round(performance.now() - t0);
      if (performance.now() - t0 > 15000) return -1;
      await new Promise((r) => setTimeout(r, 50));
    }
  })()`);
  if (ms < 0) throw new Error(`${where}: no fresh rack's break 15 s after the win`);
}

// 8) where the bar may fit or not (1280x800): one FIT read, judged shown or
// hidden as the fit's rule says from its own boxes (fitByBoxes). Returns
// whether the bar shows by that rule
async function fitDecides(c, where) {
  const f = await c.eval(FIT);
  if (f.err || !f.bar) throw new Error(`${where}: the bar has no box to read: ${JSON.stringify(f)}`);
  const fits = fitByBoxes(f);
  judgeFit(f, fits ? 'shown' : 'hidden', `${where}, as its box says`, fail);
  return fits;
}

// the wrong-ball chip on a staged scene of the default 9-ball fold (the 1 is
// lowest), aimed at the 9 from the cue ball's rest (aim geometry only)
async function chipUp(c, tag) {
  await c.eval(`__test.layout(${JSON.stringify([{ id: 0, x: 0, y: 0 }, { id: 1, x: 0.4, y: 0.6 }, { id: 9, x: -0.4, y: 0.6 }])})`);
  await sleep(200);
  const balls = await c.eval('__test.balls()');
  const cue = balls.find((x) => x.id === 0), nine = balls.find((x) => x.id === 9);
  if (!cue || !nine) throw new Error(`${tag}: the staged scene has no cue ball or 9`);
  await c.eval(`__test.aim(${Math.atan2(nine.pos[0] - cue.pos[0], nine.pos[2] - cue.pos[2])})`);
  for (let i = 0; i < 40; i++) {
    await sleep(150);
    if (await c.eval(`document.getElementById('ob-aimw-warn')?.classList.contains('on') === true`)) return;
  }
  throw new Error(`${tag}: the wrong-ball chip never showed for the aim at the 9`);
}

// the state line's hint at a kitchen ball in hand, for the seat to shoot
const kitchen = async (c) => ['flow.ballInHandKitchen', { player: await c.eval('window.__rules.player()') }];

// a shot's settle: the BAR read at the first poll past PLAYBACK (a foul banner
// clears at 1.8 s and a won rack re-racks at 2.6 s, so the read is taken at
// the edge, with the state it belongs to)
async function settleShot(c, tag) {
  let snap = { state: 'PLAYBACK' };
  for (let i = 0; i < 150 && (snap?.state === 'PLAYBACK'); i++) {
    await sleep(400);
    snap = await c.eval(BAR);
  }
  if (!snap || snap.state === 'PLAYBACK') throw new Error(`${tag}: the shot never settled`);
  return snap;
}

// a shot fired and not waited for: its layout staged, if any, then the shot
async function fire(c, layout, shot, tag) {
  if (layout) await c.eval(`__test.layout(${JSON.stringify(layout)})`);
  const e = await c.eval(`__test.shoot(${JSON.stringify(shot)})`);
  if (e) throw new Error(`${tag}: the shot was refused: ${e}`);
}

async function shoot(c, layout, shot, tag) {
  await fire(c, layout, shot, tag);
  return settleShot(c, tag);
}
// the e2e-rules foul on the 9-ball fold: the 2 struck first while the 1 is lowest
const FOUL = {
  layout: [{ id: 0, x: 0, y: -0.4 }, { id: 2, x: 0, y: 0.2 }, { id: 1, x: -0.5, y: -1.0 }, { id: 9, x: 0.4, y: 0.9 }],
  shot: { v0: 2.0, phi: Math.PI / 2, theta: 0, a: 0, b: 0 },
};
// e2e-8ball's S19 break scratch: on a break-phase fold the cue follows the 1
// into the corner, so the opponent holds the break_foul option
const SCRATCH = {
  layout: [{ id: 0, x: 0, y: 0 }, { id: 1, x: 0.38903252247502133, y: 0.7780650449500427 },
    { id: 8, x: 0.5, y: -0.8 }, { id: 9, x: -0.5, y: -1.0 }, { id: 12, x: 0.5, y: -1.0 }],
  fold: { phase: 'break', shooter: 1, breaker: 1 },
  shot: { v0: 3.5, phi: 1.1071487177940904, theta: 0, a: 0, b: 0.45 },
};

const server = spawnStaticServer(appDir, PORT);
await sleep(700);
const url = (q) => `http://127.0.0.1:${PORT}/app.html?seed=1${q}`;
const offPairs = new Map(); // `${locale}@${width}` -> the overlapping root pairs without the flag

try {
  // ---- without the flag: zoom 1 everywhere, no score bar, and the overlap baseline
  {
    const c = await launchChrome(url(''), { port: CDP_PORT + 1, width: 2560, height: 1440 });
    try {
      if (!(await waitReady(c))) throw new Error('the boot without the flag never became ready');
      if (await c.eval(`document.documentElement.classList.contains('ob-hud2') || !!document.getElementById('ob-hud2-scale')`)) {
        fail('steps', 'a boot without ?obhud has the ob-hud2 class or the scale style');
      }
      for (const step of STEPS.slice(1)) {
        await viewport(c, step);
        await readStep(c, { ...step, zoom: 1 }, 'without the flag', ROOTS_OFF);
        for (const loc of step.width === 2560 ? LOCALES : LOCALES_2160) {
          await locale(c, loc);
          offPairs.set(`${loc}@${step.width}`, overlapPairs((await c.eval(rectsOf(ROOTS_OFF))).rects));
        }
        await locale(c, 'en');
        if (step.width === 2560) await still(c, 'hud1-2560x1440.png');
      }
      if (await c.eval(`!!document.getElementById('hud2-bar')
        || [...document.querySelectorAll('link')].some((l) => l.href.includes('/ui/scorebar.css'))`)) {
        fail('fit', 'a boot without ?obhud has the score bar or its sheet');
      }
      // 10) without the flag: no band, #state one text before #rack, and at the
      // break's kitchen ball in hand the label BALL IN HAND (BREAK is the
      // flag's word)
      const plain = await c.eval(`(() => { const s = document.getElementById('state');
        return { band: !!document.getElementById('hud2-band'),
          home: s?.parentElement?.id === 'hud' && s?.nextElementSibling?.id === 'rack',
          kids: s?.children.length ?? -1, text: s?.textContent ?? null,
          state: window.__test?.state?.() ?? null, right: window.__rules?.placementRight?.() ?? null,
          line: window.__i18n.t('state.ballInHand') + ' — '
            + window.__i18n.t('flow.ballInHandKitchen', { player: window.__rules?.player?.() ?? 1 }) }; })()`);
      if (plain.band || !plain.home || plain.kids !== 0) {
        fail('band', `without the flag there is a band, or #state is not one text before #rack: ${JSON.stringify(plain)}`);
      } else if (plain.state !== 'BALL_IN_HAND' || plain.right !== 'kitchen' || plain.text !== plain.line) {
        fail('band', `without the flag at the break #state reads ${JSON.stringify(plain.text)}, not ${JSON.stringify(plain.line)} `
          + `(${plain.state}, ${plain.right})`);
      }
    } finally { c.close(); }
  }

  // ---- with the flag: the steps, the census, the geometry, the portal and the
  // kit's lines, then the score bar through a rack (the turn, the tracker and the fit)
  {
    const c = await launchChrome(url('&obhud=2'), { port: CDP_PORT, width: 1920, height: 1080 });
    try {
      if (!(await waitReady(c))) throw new Error('the ?obhud=2 boot never became ready');
      if (!(await c.eval(`document.documentElement.classList.contains('ob-hud2') && !!document.getElementById('ob-hud2-scale')`))) {
        fail('steps', 'the ?obhud=2 boot lacks the ob-hud2 class or the scale style');
      }
      if (!(await waitBar(c))) fail('fit', 'the ?obhud=2 boot never mounted the score bar');
      if (ARM === 'no-step') await c.eval(`(document.getElementById('ob-hud2-scale')?.remove(), true)`);
      if (ARM === 'step-under') {
        // the 4/3 step written 1.333333, which single precision holds a hair under 4/3
        if (!(await c.eval(`(() => { const s = document.getElementById('ob-hud2-scale');
          if (!s || !s.textContent.includes('zoom: 1.3333334;')) return false;
          s.textContent = s.textContent.replace('zoom: 1.3333334;', 'zoom: 1.333333;'); return true; })()`))) {
          throw new Error('the step-under arm found no 4/3 step written 1.3333334 in the scale style');
        }
      }
      if (ARM === 'missed-root') {
        await c.eval(`(() => { const d = document.createElement('div'); d.id = 'ob-arm-root'; d.textContent = 'arm';
          d.style.cssText = 'position: fixed; left: 40%; bottom: 40%; width: 160px; height: 40px;';
          document.body.appendChild(d); return true; })()`);
      }
      if (['overlap', 'portal', 'bar-ring', 'bar-overlap', 'band-wrap', 'band-chip', 'band-wide', 'band-cut', 'band-banner',
        'band-press', 'call-gap', 'call-cut', 'call-press'].includes(ARM)) {
        const rule = {
          overlap: '#hud { top: 0 !important; right: 0 !important; }',
          portal: '.ob-select__list { zoom: 1 !important; }',
          'bar-ring': '#hud2-bar .hud2-ball.on { outline: none !important; }',
          'bar-overlap': '#hud2-bar { left: auto !important; right: 0 !important; margin: 0 !important; }'
            + ' #hud2-bar.off { visibility: visible !important; }',
          'band-wrap': '#hud2-band { max-width: 160px !important; }',
          'band-chip': '#ob-aimw-warn { top: 12% !important; }',
          // the fit reads max-width as the line's box, so it stays a length
          'band-wide': '#hud2-band { max-width: 1000px !important; min-width: 900px !important; }',
          'band-cut': '#hud2-band { max-width: 240px !important; overflow: hidden !important; }'
            + ' #hud2-band, #hud2-band #state, #hud2-band #hud-hint { white-space: nowrap !important; }',
          // the banner, and the foul call in its place, drawn 160 px lower by
          // the translate property (the fit takes only its transform off): at
          // 1440x900 the call's box no longer comes within 8 px of the band's
          // line, so the band stands beside it, and it leaves the bar's foot
          'band-banner': '#banner { translate: 0 160px !important; }',
          'band-press': '#hud2-band, #hud2-band * { pointer-events: auto !important; }',
          'call-gap': '#banner.hud2-call { translate: 0 8px !important; }',
          // the sheet's min-width outranks a max-width under it, so it goes too
          'call-cut': '#banner.hud2-call { min-width: 0 !important; max-width: 240px !important;'
            + ' overflow: hidden !important; }'
            + ' #banner.hud2-call, #banner.hud2-call * { white-space: nowrap !important; }',
          'call-press': '#banner.hud2-call, #banner.hud2-call * { pointer-events: auto !important; }',
        }[ARM];
        await c.eval(`(() => { const s = document.createElement('style'); s.id = 'ob-arm-plant';
          s.textContent = ${JSON.stringify(rule)}; document.head.appendChild(s); return true; })()`);
      }
      if (ARM === 'band-home') {
        // whatever moves #state, it goes back before #rack in the side panel
        if (!(await c.eval(`(() => { const s = document.getElementById('state'), rack = document.getElementById('rack');
          if (!s || !rack) return false;
          const hold = () => { if (s.nextElementSibling !== rack) rack.before(s); };
          new MutationObserver(hold).observe(document.body, { childList: true, subtree: true });
          hold(); return true; })()`))) throw new Error('the band-home arm found no #state or #rack');
      }
      if (ARM === 'bar-turn') {
        await c.eval(`(() => { const p = document.querySelector('#hud2-bar .hud2-plate[data-seat="1"]');
          if (!p) return false;
          const hold = () => { if (!p.classList.contains('on')) p.classList.add('on'); };
          new MutationObserver(hold).observe(p, { attributes: true, attributeFilter: ['class'] });
          hold(); return true; })()`);
      }
      if (ARM === 'call-words') {
        // the seat's words run into the ball in hand's span: the banner's text
        // stays the same, so flow's one-writer read-back still reaps the call
        await c.eval(`(() => { const b = document.getElementById('banner');
          if (!b) return false;
          new MutationObserver(() => {
            const h = b.querySelector('.hud2-call-hand'), s = b.querySelector('.hud2-call-seat');
            if (h && s) { s.remove(); h.textContent += s.textContent; }
          }).observe(b, { childList: true, subtree: true });
          return true; })()`);
      }
      if (ARM === 'call-fold') {
        // each fold of the call undone for 1.5 s: its lines put back as they
        // were (before <document> sees a press), then taken down
        await c.eval(`(() => { const b = document.getElementById('banner');
          if (!b) return false;
          let kept = null, holding = false;
          new MutationObserver(() => {
            if (holding) return;
            if (b.classList.contains('hud2-call')) { kept = [...b.childNodes].map((n) => n.cloneNode(true)); return; }
            if (b.textContent.trim()) { kept = null; return; }
            if (!kept || b.style.display !== 'none') return;
            const kids = kept;
            kept = null;
            holding = true;
            b.replaceChildren(...kids);
            b.classList.add('hud2-call');
            b.style.display = 'block';
            setTimeout(() => {
              b.classList.remove('hud2-call');
              b.replaceChildren();
              b.style.display = 'none';
              setTimeout(() => { holding = false; }, 0);
            }, 1500);
          }).observe(b, { attributes: true, attributeFilter: ['class', 'style'], childList: true, subtree: true });
          return true; })()`);
      }
      // the band at the boot's break: the opening kitchen ball in hand
      const breakWant = async () => ({ up: true, label: 'state.break', hint: await kitchen(c) });
      for (const step of STEPS) {
        const edge = EDGES.find((e) => e.width === step.width);
        if (edge) {
          await viewport(c, edge);
          await readStep(c, edge, 'with the flag');
          await band(c, await breakWant(), `en, ${edge.width}x${edge.height}`);
        }
        await viewport(c, step);
        await readStep(c, step, 'with the flag');
        if (step.width === 1920) {
          await fit(c, 'shown', 'en, 1920x1080');
          await band(c, await breakWant(), 'en, 1920x1080');
          await still(c, 'hud2-1920x1080.png');
          continue;
        }
        for (const loc of step.width === 2560 ? LOCALES : LOCALES_2160) {
          await locale(c, loc);
          await geometry(c, step, loc, offPairs);
          await fit(c, 'shown', `${loc}, ${step.width}x${step.height}`);
          await band(c, await breakWant(), `${loc}, ${step.width}x${step.height}`);
        }
        await locale(c, 'en');
        if (step.width === 2560) {
          await portal(c, step);
          await still(c, 'hud2-2560x1440.png');
        }
      }
      await viewport(c, NARROW);
      await fit(c, 'hidden', `en, ${NARROW.width}x${NARROW.height}`);
      await band(c, { up: false }, `en, ${NARROW.width}x${NARROW.height}`);

      // 6) to 8) and 10) through a rack, at 2560x1440: the break, a foul, a legal pot, the win
      await viewport(c, STEPS[1]);
      let snap = await c.eval(BAR);
      await turn(c, snap, { seat: 1, status: 'toShoot', game: 'nine_ball' }, 'the 9-ball break');
      tracker(snap, { count: 9, ring: true, seats: true }, 'the 9-ball break');
      await band(c, await breakWant(), 'the 9-ball break');
      await bandHint(c, 'the 9-ball break');
      await bandPress(c, 'the 9-ball break');
      // the e2e-rules shots: the 2 struck first while the 1 is lowest (a foul)
      if (!(await c.eval(CALL_ARM))) throw new Error('the foul: there is no #banner to watch');
      snap = await shoot(c, FOUL.layout, FOUL.shot, 'the foul');
      if (snap.state !== 'BALL_IN_HAND' || snap.player !== 2) {
        throw new Error(`the foul: state ${snap.state}, seat ${snap.player}; want BALL_IN_HAND, 2`);
      }
      // 11) the foul call, and its still while it shows (1.8 s); then its fold
      await call(c, { code: 'wrong-first-ball', fouler: 1, ballOn: 1, seat: 2 }, 'the foul');
      await still(c, 'hud2-call-2560x1440.png');
      await turn(c, snap, { seat: 2, status: 'inHand' }, 'after a foul');
      tracker(snap, { count: 9, ring: true, seats: true }, 'after a foul');
      await callFold(c, 'the foul');
      await band(c, { up: true, label: 'state.ballInHand', hint: ['flow.ballInHandHint', { player: 2 }] },
        'after the foul call');
      await bannerGone(c, 'the foul');
      await settle(c);
      await still(c, 'hud2-foul-2560x1440.png');
      // ball in hand anywhere, then the 1 potted: player 2 keeps the table
      if (!(await c.eval('__test.placeCue(-0.2763932022500211, -0.5527864045000421)'))) {
        throw new Error('the pot: the cue placement was refused');
      }
      snap = await shoot(c, null, { v0: 2.2, phi: -2.0344439357957027, theta: 0, a: 0, b: -0.3 }, 'the pot');
      if (snap.state !== 'AIM' || snap.player !== 2 || !snap.pocketed.includes(1)) {
        throw new Error(`the pot: state ${snap.state}, seat ${snap.player}, pocketed ${JSON.stringify(snap.pocketed)}`);
      }
      await turn(c, snap, { seat: 2, status: 'toShoot' }, 'after a legal pot');
      await band(c, { up: true, label: 'state.aim' }, 'after a legal pot');
      // the ball on moves to the 2 here, and the bar takes it from aim.js's next
      // frame (hud.setMatch on aim's own signature change): read the balls after it
      await settle(c);
      tracker(await c.eval(BAR), { count: 9, ring: true, seats: true }, 'after a legal pot');
      // the 9 alone, potted: the rack is won, and no seat is to shoot
      snap = await shoot(c, [{ id: 0, x: 0, y: 0 }, { id: 9, x: 0.38903252247502133, y: 0.7780650449500427 }],
        { v0: 2.5, phi: 1.1071487177940904, theta: 0, a: 0, b: 0 }, 'the win');
      if (snap.state !== 'WIN') throw new Error(`the win: state ${snap.state}`);
      await turn(c, snap, { seat: null }, 'the rack won');
      await band(c, { up: true, label: 'state.win', hint: ['flow.reracking'] }, 'the rack won');
      await freshRack(c, 'the rack after the win');

      // 10) the rack after the win starts at its break; at 1440x900, fixed, the
      // bar and the band stand there; at 1920x1080 the wrong-ball chip sits
      // under the band; at 1280x800 the bar shows as its box says (check 8),
      // the band stands only where the bar does, and is down while a foul's
      // banner shows; then at 1440x900 a foul's banner stands the band down
      // until it is gone
      await viewport(c, STEPS[0]);
      await band(c, await breakWant(), 'en, 1920x1080, the break of the rack after the win');
      const at900 = `en, ${SHORT2.width}x${SHORT2.height}`;
      await viewport(c, SHORT2);
      await fit(c, 'shown', at900);
      await band(c, await breakWant(), `${at900}, the break`);
      await still(c, `hud2-${SHORT2.width}x${SHORT2.height}.png`);
      await viewport(c, SHORT);
      const at800 = `en, ${SHORT.width}x${SHORT.height}`;
      const bar800 = await fitDecides(c, at800);
      console.log(`e2e-hud2: at ${SHORT.width}x${SHORT.height} the score bar's box says it is ${bar800 ? 'shown' : 'hidden'}`);
      await band(c, bar800 ? await breakWant() : { up: false }, `${at800}, the break`);
      await still(c, `hud2-${SHORT.width}x${SHORT.height}.png`);
      await chipUp(c, at800);
      await band(c, bar800 ? { up: true, under: true } : { up: false }, `${at800}, the chip shown`);
      await viewport(c, STEPS[0]);
      await band(c, { up: true, under: true }, 'en, 1920x1080, the chip shown');
      await still(c, 'hud2-chip-1920x1080.png');
      await viewport(c, SHORT);
      const fouler = await c.eval('window.__rules.player()');
      if (!(await c.eval(BANNER_ARM))) throw new Error(`the foul at ${at800}: there is no #banner to watch`);
      if (!(await c.eval(CALL_ARM))) throw new Error(`the foul at ${at800}: there is no #banner to watch`);
      snap = await shoot(c, FOUL.layout, FOUL.shot, `the foul at ${at800}`);
      await still(c, `hud2-foul-${SHORT.width}x${SHORT.height}.png`);
      await band(c, { up: false, banner: true }, `${at800}, a foul's banner up`, await bannerRead(c, `the foul at ${at800}`));
      if (snap.state !== 'BALL_IN_HAND' || snap.player !== 3 - fouler) {
        throw new Error(`the foul at ${at800}: state ${snap.state}, seat ${snap.player}; want BALL_IN_HAND, ${3 - fouler}`);
      }
      // 11) the call exactly where the bar shows; where it is hidden, the banner
      await call(c, { code: 'wrong-first-ball', fouler, ballOn: 1, seat: 3 - fouler }, `the foul at ${at800}`);
      await callOff(c);
      await bannerGone(c, `the foul at ${at800}`);
      await settle(c);
      await band(c, bar800 ? { up: true, label: 'state.ballInHand', hint: ['flow.ballInHandHint', { player: 3 - fouler }] }
        : { up: false }, `${at800}, the banner gone`);
      // at 1440x900 the foul in de, the longest locale: the call stands the
      // band down, and a real press at its centre folds it (check 11)
      await viewport(c, SHORT2);
      await locale(c, 'de');
      const de900 = `de, ${SHORT2.width}x${SHORT2.height}`;
      const fouler900 = await c.eval('window.__rules.player()');
      if (!(await c.eval(BANNER_ARM))) throw new Error(`the foul at ${de900}: there is no #banner to watch`);
      if (!(await c.eval(CALL_ARM))) throw new Error(`the foul at ${de900}: there is no #banner to watch`);
      // the press must reach the page within 1.7 s of the call's show
      // (judgeCallPress; flow.js reaps the call at 1.8 s), so from the shot
      // the run only waits for the call probe's read (600 polls, past the
      // settle's own 60 s), arms the press and presses. The banner probe
      // reads in the third frame after the show and the call probe at the
      // earliest in the fourth (a frame to see its entrance land, then
      // three), so both reads are in the page before the press; the settle
      // and the judgements of both reads follow it
      await fire(c, FOUL.layout, FOUL.shot, `the foul at ${de900}`);
      const rec900 = await callRec(c, `the foul at ${de900}`, 600);
      await callPress(c, rec900, `the foul at ${de900}`);
      snap = await settleShot(c, `the foul at ${de900}`);
      await band(c, { up: false, banner: true }, `${de900}, a foul's call up`,
        await bannerRead(c, `the foul at ${de900}`));
      if (snap.state !== 'BALL_IN_HAND' || snap.player !== 3 - fouler900) {
        throw new Error(`the foul at ${de900}: state ${snap.state}, seat ${snap.player}; `
          + `want BALL_IN_HAND, ${3 - fouler900}`);
      }
      await call(c, { code: 'wrong-first-ball', fouler: fouler900, ballOn: 1, seat: 3 - fouler900 },
        `the foul at ${de900}`, rec900);
      await callOff(c);
      await bannerGone(c, `the foul at ${de900}`);
      await settle(c);
      await still(c, `hud2-foul-${SHORT2.width}x${SHORT2.height}.png`);
      await band(c, { up: true, label: 'state.ballInHand', hint: ['flow.ballInHandHint', { player: 3 - fouler900 }] },
        `${de900}, the call folded`);
      await locale(c, 'en');
      await viewport(c, STEPS[1]);

      // 10) 8-ball, by the game selector's own path: BREAK at its break; after a
      // break scratch the opponent takes the kitchen ball in hand by the
      // break_foul option's choice 2, at shot 1: not the break, so BALL IN HAND
      if (await c.eval('window.__settings.changeGame("eight_ball", { skipConfirm: true })') !== true) {
        throw new Error('8-ball: changeGame(eight_ball) failed');
      }
      let ms8 = null;
      for (let i = 0; i < 25 && ms8?.phase !== 'break'; i++) { await sleep(200); ms8 = await c.eval('window.__rules.matchState()'); }
      if (ms8?.phase !== 'break') throw new Error(`8-ball: the match state is ${JSON.stringify(ms8)}`);
      await settle(c);
      await band(c, await breakWant(), 'the 8-ball break');
      await c.eval(`__test.layout(${JSON.stringify(SCRATCH.layout)})`);
      if (!(await c.eval(`window.__rules.setMatchState(${JSON.stringify(SCRATCH.fold)})`))) {
        throw new Error('8-ball: setMatchState refused the break fold');
      }
      snap = await shoot(c, null, SCRATCH.shot, 'the 8-ball break scratch');
      const pend = await c.eval('window.__rules.matchState()?.pendingDecision ?? null');
      if (snap.state !== 'AIM' || pend?.kind !== 'break_foul' || pend?.chooser !== 2) {
        throw new Error(`the 8-ball break scratch: state ${snap.state}, pending ${JSON.stringify(pend)}; want AIM, break_foul for 2`);
      }
      if (!(await c.eval(CALL_ARM))) throw new Error('the 8-ball break scratch: there is no #banner to watch');
      if (await c.eval('window.__rules.decide(2)') !== true) throw new Error('the 8-ball break scratch: decide(2) refused');
      const kit = await c.eval(`({ state: __test.state(), right: window.__rules.placementRight(), player: window.__rules.player() })`);
      if (kit.state !== 'BALL_IN_HAND' || kit.right !== 'kitchen' || kit.player !== 2) {
        throw new Error(`the 8-ball break scratch, choice 2: ${JSON.stringify(kit)}; want BALL_IN_HAND, kitchen, 2`);
      }
      // 11) on a rulebook option's route the call names no seat as the one who
      // fouled (the option's chooser takes ball in hand); the band stands once
      // the call has folded
      const at8 = 'the 8-ball kitchen after a break scratch';
      await call(c, { code: null, fouler: null, ballOn: null, seat: 2 }, at8);
      await callFold(c, at8);
      await settle(c);
      await band(c, { up: true, label: 'state.ballInHand', hint: ['flow.ballInHandKitchen', { player: 2 }] }, at8);

      // 10-ball, by the game selector's own path
      if (await c.eval('window.__settings.changeGame("ten_ball", { skipConfirm: true })') !== true) {
        throw new Error('10-ball: changeGame(ten_ball) failed');
      }
      let ms = null;
      for (let i = 0; i < 25 && ms?.phase !== 'break'; i++) { await sleep(200); ms = await c.eval('window.__rules.matchState()'); }
      if (ms?.phase !== 'break') throw new Error(`10-ball: the match state is ${JSON.stringify(ms)}`);
      await settle(c);
      snap = await c.eval(BAR);
      await turn(c, snap, { seat: snap?.player, status: 'toShoot', game: 'ten_ball' }, 'the 10-ball break');
      tracker(snap, { count: 10, ring: true, seats: true }, 'the 10-ball break');
      await fit(c, 'shown', 'en, 2560x1440, 10-ball');
      await band(c, await breakWant(), 'the 10-ball break');
      await still(c, 'hud2-10ball-2560x1440.png');

      // the sandbox: no seats, so no plates, and no ball on
      await c.eval(`(window.__settings.changeMode('playground'), true)`);
      await settle(c);
      snap = await c.eval(BAR);
      await turn(c, snap, { solo: true }, 'the sandbox');
      tracker(snap, { count: 10, ring: false, solo: true }, 'the sandbox');
      await band(c, { up: true, label: 'state.aim', hint: ['playground.aimHint'] }, 'the sandbox');
    } finally { c.close(); }
  }

  // ---- 5) scope, with the shell built: the hall keeps 1; back at the table, the
  // step, and the toolbar with its hall pill (built here) takes checks 3 and 8
  {
    const c = await launchChrome(url('&obhud=2&obshell=1'), { port: CDP_PORT + 2, width: 2560, height: 1440 });
    try {
      if (!(await waitReady(c))) throw new Error('the ?obhud=2&obshell=1 boot never became ready');
      if (!(await waitBar(c))) fail('fit', 'the ?obhud=2&obshell=1 boot never mounted the score bar');
      if (ARM === 'hall-zoom') {
        await c.eval(`(() => { const s = document.createElement('style'); s.id = 'ob-arm-hall';
          s.textContent = 'html.ob-hud2.ob-shell-open :is(${ROOTS.map((id) => '#' + id).join(', ')}) { zoom: 1.333333 !important; }';
          document.head.appendChild(s); return true; })()`);
      }
      if (ARM === 'hall-band') {
        await c.eval(`(() => { const s = document.createElement('style'); s.id = 'ob-arm-hall';
          s.textContent = 'body.ob-shell-open #hud2-band { visibility: visible !important; opacity: 1 !important; }';
          document.head.appendChild(s); return true; })()`);
      }
      await viewport(c, STEPS[1]);
      const opened = await c.eval(`(async () => {
        if (!window.__shell) return 'no shell';
        if (!document.documentElement.classList.contains('ob-shell-open')) window.__shell.openShell();
        for (let i = 0; i < 50; i++) {
          if (document.documentElement.classList.contains('ob-shell-open')) return 'open';
          await new Promise((r) => setTimeout(r, 200));
        }
        return 'never opened';
      })()`);
      if (opened !== 'open') throw new Error(`the hall: ${opened}`);
      await settle(c);
      await zoomsAre(c, 1, 'scope', 'the hall open, 2560x1440');
      if (await c.eval(`(() => { const b = document.getElementById('hud2-bar');
        return !!b && getComputedStyle(b).visibility !== 'hidden'; })()`)) {
        fail('scope', 'the score bar shows over the open hall');
      }
      // the band under the hall, read on a band that stands by its fit (judgeHall)
      judgeHall(await c.eval(`(() => { const b = document.getElementById('hud2-band');
        if (!b) return null;
        return { off: b.classList.contains('off'), up: document.documentElement.classList.contains('ob-hud2-band'),
          visibility: getComputedStyle(b).visibility }; })()`), fail);
      const closed = await c.eval(`(async () => {
        window.__shell.quickPlay();
        for (let i = 0; i < 75; i++) {
          if (!document.documentElement.classList.contains('ob-shell-open')) return 'closed';
          await new Promise((r) => setTimeout(r, 200));
        }
        return 'never closed';
      })()`);
      if (closed !== 'closed') throw new Error(`back to the table: ${closed}`);
      await settle(c);
      await zoomsAre(c, STEPS[1].zoom, 'scope', 'back at the table, 2560x1440');
      for (const step of STEPS.slice(1)) {
        await viewport(c, step);
        for (const loc of step.width === 2560 ? LOCALES : LOCALES_2160) {
          await locale(c, loc);
          await geometry(c, step, loc, null, 'the shell boot', [...WALKED, 'ob-shell-open']);
          await fit(c, 'shown', `${loc}, ${step.width}x${step.height}, the shell boot`);
          if (step.width === 2560 && loc === 'en') {
            // the bar just read as shown: under the live replay player's class it hides
            const pb = await c.eval(PB_LIVE);
            if (pb.err) fail('scope', `${pb.err} (the live replay player's class, en, 2560x1440)`);
            else if (!pb.before || pb.under !== false || !pb.after) {
              fail('scope', `under the live replay player's class the score bar reads ${JSON.stringify(pb)}; want seen `
                + 'before, hidden under it, seen after (en, 2560x1440)');
            }
            // the band stands on the shell boot's table, and hides under that class too
            await band(c, { up: true }, 'en, 2560x1440, the shell boot');
            const pbBand = await c.eval(`(() => { const b = document.getElementById('hud2-band');
              if (!b) return null;
              const html = document.documentElement.classList;
              html.add('ob-pb-live');
              try { return getComputedStyle(b).visibility; } finally { html.remove('ob-pb-live'); } })()`);
            if (pbBand !== null && pbBand !== 'hidden') {
              fail('band', `under the live replay player's class the band's visibility is ${pbBand} (en, 2560x1440)`);
            }
          }
        }
        await locale(c, 'en');
      }
    } finally { c.close(); }
  }
} catch (e) {
  fail('harness', e?.message ?? String(e));
} finally {
  await stopStaticServer(server);
}

// the last line names the failed checks, so a row's reader matches an arm's
// or another app's run against the checks it must fail
const checks = [...failed].sort().join(', ') || 'none';
const tail = ARM ? ` (arm ${ARM}; failed checks: ${checks})`
  : WEB !== null ? ` (app from --web; failed checks: ${checks})` : failed.size ? ` (failed checks: ${checks})` : '';
console.log((process.exitCode ? 'E2E-HUD2 FAIL' : 'E2E-HUD2 PASS') + tail);
