// Copyright (c) Meta Platforms, Inc. and affiliates.

// scorebar.js — the table screen's score bar and, under it, the prompt band,
// under main.js's ob-hud2 boot flag. hud.js loads this leaf by a guarded
// dynamic import and hands it three inputs: the seat to shoot (hud.setTurn,
// from flow.js renderText), the balls and the ball set's id (hud.setRack, as
// the side panel's #rack gets them), and the ruleset projection
// (hud.setMatch, from aim.js on its own signature change). A signature latch
// returns early when nothing drawn has changed. The bar shows the two
// players, whose turn it is and whether that player has ball in hand, the
// discipline, and for 9-ball and 10-ball the balls in their own paint (the
// pocketed ones as empty rings, the ball on ringed in the accent). The band
// (#hud2-band) is an empty box that hud.js fills (opts.onBand, below).
// Nothing here judges; every value is one the game already holds.
//
// The look is ui/scorebar.css (its header says what is a token, a kit role or
// a size). Both boxes are built only once that sheet applies, so neither is
// drawn unstyled; where it fails there are none. Both are passive chrome. The
// bar shows only when it has something to say, and only where it meets
// neither the toolbar nor the side panel and stays in the viewport; the band
// stands only under a shown bar, where one line of it stays in the viewport,
// clear of those two and of the banner while it shows (fit, below). Where
// they do not show, the side panel keeps its title, #rack and #state. Under
// the open hall and the live replay player both hide themselves, and a coarse
// pointer's screen keeps its own layout, without either.
//
// OWNERSHIP (the ownership ledger (internal)): a leaf. Own DOM (#hud2-bar, #hud2-band),
// its sheet (ui/scorebar.css at CSS_V), three classes on <html> (ob-hud2-bar,
// ob-hud2-bar-rack, ob-hud2-band) and --hud2-chip-top there; it moves no node
// of another module. i18n.js and ballset.js through namespaces (rule 5). No
// game, machine or settings state, and nothing at module evaluation.
import * as i18nNs from './i18n.js';
import * as ballsetNs from './ballset.js';

/** ui/scorebar.css version — bump on every edit to that sheet (the
 * OWNERSHIP CSS addendum: the version lives in the module that links it). */
const CSS_V = '007';

// the disciplines whose slot holds the balls; the others show their name only
const TRACKER_GAMES = new Set(['nine_ball', 'ten_ball']);

const t = (key, params) => i18nNs.t(key, params);

function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** [paint, stripe base] for ball `id`, by the table's own rule (ballset.js
 * ballVisual): a styled pool set's paint, else the WPA paint; a stripe's
 * caps take the set's stripeBase, else the cue ivory. A stale ballset.js
 * without poolSetStyle degrades to the WPA paint. */
function paint(setId, id) {
  const styled = typeof ballsetNs.poolSetStyle === 'function' ? ballsetNs.poolSetStyle(setId, id) : null;
  const hex = styled ? styled[0] : ballsetNs.BALL_COLORS?.[id]?.[0];
  const base = styled?.[1]?.stripeBase ?? ballsetNs.BALL_COLORS?.[0]?.[0];
  return [hex ?? null, base ?? null];
}

/** The sheet, linked once; resolves true once it applies (false when it
 * failed: the bar is never drawn unstyled). */
let sheet = null;
function ensureSheet() {
  if (sheet) return sheet;
  const href = new URL(`./ui/scorebar.css?v=${CSS_V}`, import.meta.url).href;
  sheet = new Promise((resolve) => {
    let link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((l) => l.href === href);
    if (link?.sheet) { resolve(true); return; }
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    }
    link.addEventListener('load', () => resolve(true), { once: true });
    link.addEventListener('error', () => resolve(false), { once: true });
  });
  return sheet;
}

let api = null;

/** Mount the bar once and return { update(input) }. input: { turn: null |
 * { player: 1|2, inHand, solo, over, game }, balls: [{ id, pocketed }] (ids
 * 1..n, ascending), ballset, match: null | the ruleset projection }. opts.pulse
 * (optional) is hud.js's motion pulse, given a ball that has just gone down,
 * as the side panel's chips get it. opts.onBand (optional) is hud.js's hand
 * for the prompt band: called with the band when it stands and with null when
 * it stands down, on a change only; without it the band never stands. hud.js
 * calls this after its import lands, under the flag only. The bar is built
 * once its sheet applies; until then, and for good where the sheet fails,
 * update only records the input. */
export function mountScoreBar(opts = {}) {
  if (api) return api;
  const pulse = typeof opts.pulse === 'function' ? opts.pulse : null;
  const onBand = typeof opts.onBand === 'function' ? opts.onBand : null;
  let input = { turn: null, balls: [], ballset: undefined, match: null };
  let render = null; // the built bar's render(force)
  ensureSheet().then((ok) => {
    if (!ok) return; // no sheet, no bar: the side panel's title and #rack stay
    render = build(pulse, onBand, () => input);
    render(true);
  }).catch(() => {});
  api = {
    update(next) {
      if (next) input = next;
      render?.(false);
    },
  };
  return api;
}

/** Build the bar and the band into the page and return the bar's
 * render(force); current() reads the latest input. */
function build(pulse, onBand, current) {
  const root = make('div', 'solo off');
  root.id = 'hud2-bar';
  const plates = [1, 2].map((seat) => {
    const plate = make('div', 'hud2-plate');
    plate.dataset.seat = String(seat);
    const name = make('span', 'hud2-name ob-title');
    const turnRow = make('span', 'hud2-turn');
    const dot = make('span', 'hud2-dot');
    dot.setAttribute('aria-hidden', 'true');
    const status = make('span', 'hud2-status ob-caps');
    turnRow.append(dot, status);
    plate.append(name, turnRow);
    return { seat, plate, name, status };
  });
  const slot = make('div', 'hud2-slot');
  const gameEl = make('span', 'hud2-game ob-caps');
  const ballsEl = make('span', 'hud2-balls');
  slot.append(gameEl, ballsEl);
  root.append(plates[0].plate, slot, plates[1].plate);
  document.body.appendChild(root);
  // the prompt band: an empty box under the bar, handed to hud.js while it
  // stands (show, below); hud.js moves its own #state and #hud-hint in and out
  const band = make('div', 'off');
  band.id = 'hud2-band';
  document.body.appendChild(band);

  let sig = null;
  let shown = false; // the bar has something to say: the plates, or the balls
  let trackerShown = false;
  let prevDown = null; // pocketed ids at the last render (null: none yet)

  function ball(b, setId, lowest) {
    const e = make('span', 'hud2-ball');
    e.dataset.id = String(b.id);
    if (b.pocketed) {
      e.classList.add('down');
    } else {
      const [hex, base] = paint(setId, b.id);
      if (hex) e.style.setProperty('--ball', hex);
      if (b.id >= 9 && b.id <= 15) {
        e.classList.add('stripe');
        if (base) e.style.setProperty('--base', base);
      }
      if (b.id === 8) e.classList.add('dark');
      if (b.id === lowest) e.classList.add('on');
    }
    e.append(make('span', 'hud2-num', String(b.id)));
    return e;
  }

  // the discipline before flow's first setTurn: the side panel title's key
  function titleGame() {
    const key = document.querySelector('#hud h1[data-i18n]')?.dataset.i18n ?? '';
    return key.startsWith('game.') ? key.slice(5) : 'nine_ball';
  }

  function render(force) {
    const input = current();
    const turn = input.turn;
    const game = turn?.game ?? titleGame();
    // the plates' words are new keys: a stale cached dictionary without them
    // shows no plates, never a raw key (the mixed-cache law)
    const words = i18nNs.hasLocal?.('scorebar.player') === true
      && i18nNs.hasLocal?.('scorebar.toShoot') === true;
    const solo = !turn || turn.solo === true || !words;
    const seat = turn?.player === 2 ? 2 : 1;
    const over = turn?.over === true; // the rack is won: nobody is to shoot
    const inHand = turn?.inHand === true;
    const list = TRACKER_GAMES.has(game) && Array.isArray(input.balls) ? input.balls : [];
    const lowest = typeof input.match?.lowest === 'number' ? input.match.lowest : null;
    const next = JSON.stringify([game, solo, seat, over, inHand, input.ballset ?? null, lowest,
      list.map((b) => [b.id, !!b.pocketed])]);
    if (!force && next === sig) return;
    sig = next;
    root.classList.toggle('solo', solo);
    // both plates carry the status words and only the lit plate shows its row,
    // so the two names sit on one line in every script
    const status = words ? t(inHand ? 'state.ballInHand' : 'scorebar.toShoot') : '';
    for (const p of plates) {
      p.plate.classList.toggle('on', !solo && !over && p.seat === seat);
      p.name.textContent = words ? t('scorebar.player', { player: p.seat }) : '';
      p.status.textContent = status;
    }
    gameEl.textContent = t('game.' + game);
    const els = list.map((b) => ball(b, input.ballset, lowest));
    ballsEl.replaceChildren(...els);
    if (pulse && prevDown) {
      list.forEach((b, i) => { if (b.pocketed && !prevDown.has(b.id)) pulse(els[i]); });
    }
    prevDown = new Set(list.filter((b) => b.pocketed).map((b) => b.id));
    trackerShown = list.length > 0;
    shown = !solo || trackerShown;
    scheduleFit();
  }

  // ---- the fit: hide the bar where it would meet the toolbar or the side
  // panel; stand the band under a shown bar where one line of it meets none of
  // those nor the banner while it shows; place the wrong-ball chip under them.
  // Live rectangles only (the banner's where it rests), once per queued frame,
  // on the bar's triggers: a render, a resize, a locale change, and a size
  // change of a watched box
  const watched = new Set();
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => scheduleFit()) : null;
  let fitQueued = false;
  function scheduleFit() {
    if (fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(() => {
      fitQueued = false;
      // chrome: a fit's error never reaches the page; the bar and band stand down
      try { fit(); } catch { show(false, false, ''); }
    });
  }
  // two boxes (viewport px) within `gap` of each other
  const meets = (a, b, gap) => a.left < b.right + gap && b.left < a.right + gap
    && a.top < b.bottom + gap && b.top < a.bottom + gap;
  // an element's box while it shows, else null
  const boxOf = (el) => {
    if (!el || !el.getClientRects().length) return null;
    const q = el.getBoundingClientRect();
    return q.width >= 1 && q.height >= 1 ? q : null;
  };
  // the banner's box while it shows, where it rests. It shows while it has
  // words or is still seen: hud.js empties it at once when it goes and fades
  // a ghost of its words out, and at a rack's opening break flow.js paints one
  // and clears it in the same task, a ghost never seen. motion.js enters it
  // from 8 px low and leaves it to 6 px low by an inline transform, and no fit
  // runs as it moves, so the fit takes that translation off (the computed
  // matrix holds it in the banner's own px; times its zoom it is viewport px).
  // The foul call, which hud.js draws in the banner where the bar shows, is
  // the banner here too: it hangs where the band's line is, so the band stands
  // down while it shows, and it folds at once, with no ghost
  const bannerBox = (el) => {
    const q = boxOf(el);
    if (!q) return null;
    const cs = getComputedStyle(el);
    if (!el.textContent.trim() && !(parseFloat(cs.opacity) > 0)) return null;
    const dy = cs.transform && cs.transform !== 'none'
      ? new DOMMatrixReadOnly(cs.transform).m42 * (el.currentCSSZoom ?? 1) : 0;
    return { left: q.left, right: q.right, top: q.top - dy, bottom: q.bottom - dy, height: q.height };
  };
  function fit() {
    const others = ['ob-toolbar', 'hud'].map((id) => document.getElementById(id)).filter(Boolean);
    const banner = document.getElementById('banner');
    const chip = document.getElementById('ob-aimw-warn');
    for (const o of [root, band, ...others, banner, chip]) {
      if (o && ro && !watched.has(o)) { watched.add(o); ro.observe(o); }
    }
    let fits = shown;
    let r = null;
    const gap = 8 * (root.currentCSSZoom ?? 1);
    if (fits) {
      r = root.getBoundingClientRect();
      fits = r.width >= 1 && r.left >= 0 && r.right <= innerWidth;
      for (const o of others) {
        if (!fits || !o.getClientRects().length) continue;
        const q = o.getBoundingClientRect();
        if (q.width < 1 || q.height < 1) continue;
        if (meets(r, q, gap)) fits = false;
      }
    }
    // the band's line: centred, as wide as the band may grow and one line box
    // high (its sheet's max-width and min-height, times its zoom), under its
    // live top. Its own words never change that box, so a band that stands up
    // never stands itself down; a longer line wraps below it, never cut
    let up = false;
    if (fits && onBand) {
      const z = band.currentCSSZoom ?? 1;
      const cs = getComputedStyle(band);
      const w = parseFloat(cs.maxWidth) * z;
      const h = parseFloat(cs.minHeight) * z;
      const top = band.getBoundingClientRect().top;
      const line = { left: (innerWidth - w) / 2, right: (innerWidth + w) / 2, top, bottom: top + h };
      const b = bannerBox(banner);
      up = w >= 1 && h >= 1 && line.left >= 0 && line.right <= innerWidth && line.bottom <= innerHeight
        && !others.some((o) => { const q = boxOf(o); return !!q && meets(line, q, gap); })
        && !(b && meets(line, b, gap));
    }
    // the chip's top (aimwidgets.js's sheet reads it while the bar shows):
    // under the band while it stands, else under the bar; under the banner
    // where, both showing, the chip would overlap it. The chip is not a scaled
    // root, so its top is viewport px
    let chipTop = '';
    if (fits) {
      let y = (up ? band.getBoundingClientRect().bottom : r.bottom) + gap;
      const c = boxOf(chip), b = bannerBox(banner);
      if (c && b && y < b.bottom && b.top < y + c.height) y = b.bottom + gap;
      chipTop = `${Math.round(y)}px`;
    }
    show(fits, up, chipTop);
  }
  // the bar, the band and their classes and property on <html> change
  // together; hud.js gets the band only when it stands up or down
  let bandUp = false;
  let chipAt = '';
  function show(fits, up, chipTop) {
    root.classList.toggle('off', !fits);
    band.classList.toggle('off', !up);
    const html = document.documentElement;
    html.classList.toggle('ob-hud2-bar', fits);
    html.classList.toggle('ob-hud2-bar-rack', fits && trackerShown);
    html.classList.toggle('ob-hud2-band', up);
    if (chipTop !== chipAt) {
      chipAt = chipTop;
      if (chipTop) html.style.setProperty('--hud2-chip-top', chipTop);
      else html.style.removeProperty('--hud2-chip-top');
    }
    if (up !== bandUp) {
      bandUp = up;
      // chrome: an error of hud.js's move never stops the fit
      try { onBand?.(up ? band : null); } catch { /* #state stays where it is */ }
    }
  }

  addEventListener('resize', scheduleFit);
  // chrome: an error of the bar's never stops the locale's other listeners
  i18nNs.onLocaleChange?.(() => { try { render(true); } catch { /* the bar keeps its last words */ } });
  return render;
}
