// Copyright (c) Meta Platforms, Inc. and affiliates.

// hud2-judge.mjs — the verdicts of e2e-hud2.mjs, as pure functions of the
// page's reads. Each takes a read (what one of the suite's evals returns),
// what its check wants and fail(check, msg), and calls fail once for every
// fault it finds; a read that cannot stand for its check (a premise) throws.
// The suite drives the browser and takes the reads; test-hud2-judge.mjs feeds
// these functions written samples, so each verdict reads red without a browser.

export const ZOOM_TOL = 0.002;
// the width of the kit's select chevron and selected option's check (ui/kit.css)
export const KIT_LINE = 1.5;

// the pairs of shown boxes (viewport px, by id; null: not shown) that overlap
// by more than 1 px each way
export function overlapPairs(rects) {
  const ids = Object.keys(rects).filter((id) => rects[id]);
  const pairs = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = rects[ids[i]], b = rects[ids[j]];
      const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
      const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (w > 1 && h > 1) pairs.push(`${ids[i]}|${ids[j]}`);
    }
  }
  return pairs;
}

// 1) every root (by id: its zoom, or null where it is missing) at `zoom`,
// reported under `check`
export function judgeZooms(z, zoom, check, where, fail) {
  for (const [id, v] of Object.entries(z)) {
    if (v === null) fail(check, `#${id} is missing (${where})`);
    else if (Math.abs(v - zoom) > ZOOM_TOL) fail(check, `#${id} has zoom ${v} (${where}; wanted ${zoom.toFixed(4)})`);
  }
}

// 2) every census box ({ name, zoom }) at the step's zoom, and each of `idle`
// among them
export function judgeCensus(boxes, step, idle, where, fail) {
  for (const box of boxes) {
    if (Math.abs(box.zoom - step.zoom) > ZOOM_TOL) {
      fail('census', `${box.name} is visible chrome at zoom ${box.zoom} (${where}; the step is ${step.zoom.toFixed(4)})`);
    }
  }
  const names = new Set(boxes.map((b) => b.name));
  for (const id of idle) if (!names.has('#' + id)) fail('census', `#${id} is not in the census (${where})`);
}

// 3) the roots' boxes ({ vp, rects }) and the label walk ({ bad, seen,
// toolbar }) at one step and locale: each of `idle` has a box, every root is
// inside the viewport, no two overlap unless `base` (the pairs that overlap
// without the flag) holds them, no label is truncated, and the walk reached a
// toolbar item and each of `walked`
export function judgeGeometry({ vp, rects }, walk, { idle, base, walked }, where, fail) {
  for (const id of idle) if (!rects[id]) fail('geometry', `#${id} has no box (${where})`);
  for (const [id, r] of Object.entries(rects)) {
    if (r && (r.l < -1 || r.t < -1 || r.r > vp.w + 1 || r.b > vp.h + 1)) {
      fail('geometry', `#${id} leaves the viewport (${where}): ${JSON.stringify(r)}`);
    }
  }
  for (const p of overlapPairs(rects)) {
    if (!base.has(p)) fail('geometry', `#${p.replace('|', ' and #')} overlap (${where}); without the flag they do not`);
  }
  if (walk.bad.length) fail('geometry', `labels truncated (${where}): ${walk.bad.join(', ')}`);
  if (walk.toolbar < 1) fail('geometry', `the label walk reached no toolbar item (${where})`);
  for (const id of walked) if (!walk.seen.includes(id)) fail('geometry', `the label walk did not reach #${id} (${where})`);
}

// 4) the open portal ({ trig, list } or { err }) at one step: both at the
// step's zoom, the list on its trigger's column, below it or flipped above
// it. Returns false where there was no open list to read
export function judgePortal(got, step, where, fail) {
  if (got.err) { fail('portal', `${got.err} (${where})`); return false; }
  const { trig, list } = got;
  if (trig.zoom === null || Math.abs(trig.zoom - step.zoom) > ZOOM_TOL) {
    fail('portal', `the cue trigger has zoom ${trig.zoom} (${where}; its step is ${step.zoom.toFixed(4)})`);
  }
  if (list.zoom === null || Math.abs(list.zoom - step.zoom) > ZOOM_TOL) {
    fail('portal', `the cue listbox has zoom ${list.zoom} (${where}; its trigger's step is ${step.zoom.toFixed(4)})`);
  }
  const below = Math.abs(list.t - (trig.b + 4)) <= 2;
  const above = Math.abs(list.b - (trig.t - 4)) <= 2 || Math.abs(list.t - 8) <= 2;
  if (!below && !above) fail('portal', `the cue listbox is not on its trigger (${where}): ${JSON.stringify(got)}`);
  if (list.l > trig.l + 2 || list.r < trig.r - 2) {
    fail('portal', `the cue listbox does not span its trigger's column (${where}): ${JSON.stringify(got)}`);
  }
  return true;
}

// 9) the kit's two lines ({ chevron, check }) at one step, the cue list open:
// each side solid and drawn its width times the step (1.5 px at 4/3: 2 px).
// Chrome rounds a line width times the zoom down to whole px (at least one)
// and reports that over the zoom. A part whose zoom is not the step's is
// skipped here (checks 1 and 4 fail it)
export function judgeLines(got, step, where, fail) {
  const want = Math.round(KIT_LINE * step.zoom);
  for (const [name, p] of [['the chevron on the cue trigger', got.chevron], ['the check on the selected option', got.check]]) {
    if (!p) { fail('lines', `${name} is missing (${where})`); continue; }
    if (p.zoom === null || Math.abs(p.zoom - step.zoom) > ZOOM_TOL) continue;
    for (const [side, style, width] of [['right', p.right, p.rightW], ['bottom', p.bottom, p.bottomW]]) {
      const drawn = width * p.zoom;
      if (style !== 'solid' || !(Math.abs(drawn - want) <= 0.01)) {
        fail('lines', `${name}'s ${side} line is ${style}, drawn ${Number(drawn.toFixed(3))} px (${where}; wanted `
          + `solid, ${want} px: ${KIT_LINE} px at zoom ${step.zoom.toFixed(4)})`);
      }
    }
  }
}

// wherever two players take turns, a turn or tracker read counts only on a bar
// that is seen, with exactly its two plates
function seenWithPlates(check, snap, where, fail) {
  if (!snap.seen) fail(check, `the bar is not seen (${where}): ${JSON.stringify(snap.look)}`);
  const seats = snap.plates.map((p) => p.seat);
  if (JSON.stringify(seats) !== '[1,2]') fail(check, `the bar's plates are ${JSON.stringify(seats)}, not 1 and 2 (${where})`);
}

// where no two players take turns, a turn or tracker read counts only on a bar
// that is seen, with no plate shown
function seenAlone(check, snap, where, fail) {
  if (!snap.seen) fail(check, `the bar is not seen (${where}): ${JSON.stringify(snap.look)}`);
  if (!snap.solo || snap.plates.some((p) => p.shown)) fail(check, `plates show where no two players take turns (${where})`);
}

// 6) whose turn, from one BAR read: want { seat: 1 | 2 | null (no seat lit),
// status: 'toShoot' | 'inHand', game (optional: the discipline the slot names) }
// or { solo: true } (no plates); words: the plates' words in the active locale
// ({ p1, p2, toShoot, inHand }); game: { key, name } (the slot's word for
// want.game in the active locale) or null
export function judgeTurn(snap, want, words, game, where, fail) {
  if (!snap) { fail('turn', `there is no score bar (${where})`); return; }
  if (want.solo) { seenAlone('turn', snap, where, fail); return; }
  seenWithPlates('turn', snap, where, fail);
  if (snap.solo) { fail('turn', `the bar shows no plates (${where})`); return; }
  if (game) {
    if (typeof game.name !== 'string' || !game.name || game.name === game.key) {
      fail('turn', `the locale has no name for ${game.key} (${where})`);
    } else if (snap.game !== game.name) {
      fail('turn', `the slot names ${JSON.stringify(snap.game)}, not ${JSON.stringify(game.name)} (${where})`);
    }
  }
  for (const p of snap.plates) {
    const name = p.seat === 1 ? words.p1 : words.p2;
    if (!p.shown) fail('turn', `plate ${p.seat} is not shown (${where})`);
    if (p.name !== name) fail('turn', `plate ${p.seat} reads ${JSON.stringify(p.name)}, not ${JSON.stringify(name)} (${where})`);
    const lit = want.seat === p.seat;
    if (p.on !== lit) {
      fail('turn', `plate ${p.seat} is ${p.on ? '' : 'not '}lit (${where}; the seat to shoot is ${want.seat ?? 'none'})`);
    }
    if (lit) {
      const status = want.status === 'inHand' ? words.inHand : words.toShoot;
      if (p.status !== status || !p.rowInherits) {
        fail('turn', `plate ${p.seat}'s status reads ${JSON.stringify(p.status)}${p.rowInherits ? '' : ', hidden'}, not ${JSON.stringify(status)} (${where})`);
      }
    } else if (!p.rowHidden) {
      fail('turn', `plate ${p.seat}, not to shoot, shows its status ${JSON.stringify(p.status)} (${where})`);
    }
  }
}

// 7) the balls, from one BAR read: want { count, ring, seats | solo } (ring:
// the ball on is ringed; seats: two players take turns, so the bar must be
// seen with its two plates; solo: none do, so it must be seen with none)
export function judgeTracker(snap, want, where, fail) {
  if (!snap) { fail('tracker', `there is no score bar (${where})`); return; }
  if (want.seats) seenWithPlates('tracker', snap, where, fail);
  else if (want.solo) seenAlone('tracker', snap, where, fail);
  const ids = snap.balls.map((b) => b.id);
  const wantIds = Array.from({ length: want.count }, (_, i) => i + 1);
  if (JSON.stringify(ids) !== JSON.stringify(wantIds)) {
    fail('tracker', `the bar draws the balls ${JSON.stringify(ids)}, not 1..${want.count} (${where})`);
  }
  for (const b of snap.balls) {
    const down = snap.pocketed.includes(b.id);
    if (b.down !== down) {
      fail('tracker', `ball ${b.id} is ${b.down ? '' : 'not '}drawn pocketed; the game holds it ${down ? '' : 'not '}pocketed (${where})`);
    }
  }
  if (want.ring && snap.lowest === null) fail('tracker', `the game projects no ball on (${where})`);
  const ringed = snap.balls.filter((b) => b.ring).map((b) => b.id);
  const wantRing = want.ring && snap.lowest !== null ? [snap.lowest] : [];
  if (JSON.stringify(ringed) !== JSON.stringify(wantRing)) {
    fail('tracker', `the bar rings ${JSON.stringify(ringed)}, not ${JSON.stringify(wantRing)} (${where})`);
  }
}

// 8) the bar's fit, from one FIT read: want 'shown' or 'hidden' (where it
// cannot fit)
export function judgeFit(f, want, where, fail) {
  if (f.err) { fail('fit', `${f.err} (${where})`); return; }
  if (want === 'hidden') {
    if (f.visible || !f.off || f.htmlBar || !f.h1Shown || !f.rackShown) {
      fail('fit', `where the bar cannot fit it shows, or the side panel lost its title or #rack (${where}): ${JSON.stringify(f)}`);
    }
    return;
  }
  if (!f.visible || f.off || !f.htmlBar) { fail('fit', `the bar does not show (${where}): ${JSON.stringify(f)}`); return; }
  if (f.h1Shown) fail('fit', `the side panel's title shows beside the bar (${where})`);
  if (f.tracker && (f.rackShown || !f.htmlRack)) fail('fit', `#rack shows beside the bar's balls (${where})`);
  const b = f.bar, gap = 8 * f.z;
  if (!b) { fail('fit', `the bar has no box (${where})`); return; }
  if (Math.abs((b.l + b.r) / 2 - f.vw / 2) > 2) fail('fit', `the bar is not centred (${where}): ${JSON.stringify(b)}`);
  if (Math.abs(b.t - 30 * f.z) > 1.5) fail('fit', `the bar's top is ${b.t}, not ${30 * f.z} (${where})`);
  if (b.l < -0.5 || b.r > f.vw + 0.5) fail('fit', `the bar leaves the viewport (${where}): ${JSON.stringify(b)}`);
  for (const [id, q] of [['ob-toolbar', f.toolbar], ['hud', f.hud]]) {
    if (q && b.l < q.r + gap - 0.5 && q.l < b.r + gap - 0.5 && b.t < q.b + gap - 0.5 && q.t < b.b + gap - 0.5) {
      fail('fit', `the bar comes within ${gap} px of #${id} (${where}): ${JSON.stringify({ bar: b, [id]: q })}`);
    }
  }
  if (f.over.length) fail('fit', `labels run out of the bar's plates or slot (${where}): ${f.over.join(', ')}`);
}

// 8) the fit's rule from one FIT read's boxes, as scorebar.js applies it: the
// bar shows if and only if its box is inside the viewport and clears
// #ob-toolbar and #hud by 8 px x its zoom (its box stands while it is off,
// visibility hidden)
export function fitByBoxes(f) {
  const b = f.bar, gap = 8 * f.z;
  const meets = (q) => !!q && b.l < q.r + gap && q.l < b.r + gap && b.t < q.b + gap && q.t < b.b + gap;
  return b.l >= 0 && b.r <= f.vw && !meets(f.toolbar) && !meets(f.hud);
}

// 10) the band, from one band read (the suite's BAND, or a probe's): want
// { up: true, label (the state word's key), hint ([key, params] of the state
// line's hint), under (the chip shows, under the band) } or { up: false,
// banner (a banner must be up) }; words: { label, hint } in the active locale,
// the words of want.label and want.hint. At every read no two of the five
// overlap. A read that wants a banner and holds none throws
export function judgeBand(b, want, words, where, fail) {
  if (b.err) { fail('band', `${b.err} (${where})`); return; }
  for (const p of overlapPairs(b.boxes)) {
    fail('band', `#${p.replace('|', ' and #')} overlap (${where}): ${JSON.stringify(b.boxes)}`);
  }
  if (want.banner && !b.boxes.banner) throw new Error(`${where}: the read taken after the banner showed holds no banner`);
  if (!b.hasBand) { fail('band', `there is no #hud2-band (${where})`); return; }
  if (!want.up) {
    if (b.seen || b.htmlBand) fail('band', `the band stands where it cannot (${where}): ${JSON.stringify({ band: b.band, boxes: b.boxes })}`);
    if (b.statePlace !== 'home' || b.kids !== 0) {
      fail('band', `#state is not one text before #rack in the side panel (${where}): ${b.statePlace}, ${b.kids} elements`);
    }
    if (b.hintPlace !== 'home') fail('band', `#hud-hint is not back in <body> (${where}): ${b.hintPlace}`);
    return;
  }
  if (!b.seen || !b.htmlBand) {
    fail('band', `the band does not stand (${where}): ${JSON.stringify({ band: b.band, bar: b.bar, boxes: b.boxes })}`);
    return;
  }
  if (b.statePlace !== 'band' || b.hintPlace !== 'band') {
    fail('band', `#state and #hud-hint are not in the band (${where}): ${b.statePlace}, ${b.hintPlace}`);
  }
  const r = b.band, gap = 8 * b.z;
  if (!b.bar) fail('band', `the band stands with no bar seen (${where})`);
  else {
    if (Math.abs(r.t - (b.bar.b + 12 * b.z)) > 1.5) {
      fail('band', `the band's top is ${r.t}, not the bar's foot ${b.bar.b} and ${12 * b.z} px (${where})`);
    }
    if (Math.abs((r.l + r.r) / 2 - (b.bar.l + b.bar.r) / 2) > 2) {
      fail('band', `the band is not centred on the bar (${where}): ${JSON.stringify({ band: r, bar: b.bar })}`);
    }
  }
  if (r.l < -0.5 || r.r > b.vw + 0.5 || r.b > b.vh + 0.5) fail('band', `the band leaves the viewport (${where}): ${JSON.stringify(r)}`);
  // the band's width fits its words up to the bar's (scorebar.css), measured
  // against the bar as drawn; a bar with no plates fits its own content, so
  // there the band may be the wider
  if (b.bar && !b.solo && r.r - r.l > b.bar.r - b.bar.l + 1) {
    fail('band', `the band is ${r.r - r.l} px wide, wider than the bar's ${b.bar.r - b.bar.l} (${where})`);
  }
  for (const [id, q] of [['ob-toolbar', b.toolbar], ['hud', b.hud]]) {
    if (q && r.l < q.r + gap - 0.5 && q.l < r.r + gap - 0.5 && r.t < q.b + gap - 0.5 && q.t < r.b + gap - 0.5) {
      fail('band', `the band comes within ${gap} px of #${id} (${where}): ${JSON.stringify({ band: r, [id]: q })}`);
    }
  }
  if (b.lines !== 1) fail('band', `the band's words take ${b.lines} lines, not one (${where}): ${JSON.stringify(b.hintUp ? b.hintText : b.text)}`);
  if (b.outside) {
    fail('band', `${b.outside} of the band's ${b.wordBoxes} word boxes leave its box (${where}): ${JSON.stringify(r)}`);
  }
  if (!b.hintUp) {
    if (!b.roles) fail('band', `#state in the band is not its label (.ob-title) and hint (.ob-body) (${where}): ${b.kids} elements`);
    else if (b.text !== b.label + (b.tail ?? '')) fail('band', `#state's text is not its label and hint (${where})`);
    if (b.tail !== null && (!b.tail.startsWith(' — ') || !b.inkDown)) {
      fail('band', `the hint does not lead with " — " in its own ink (${where}): ${JSON.stringify(b.tail)}`);
    }
  }
  if (want.label) {
    const word = words.label;
    if (typeof word !== 'string' || !word || word === want.label) fail('band', `the locale has no word for ${want.label} (${where})`);
    else if (b.label !== word) fail('band', `the band's label reads ${JSON.stringify(b.label)}, not ${JSON.stringify(word)} (${where})`);
    else if (want.hint && b.text !== `${word} — ${words.hint}`) {
      // the one string hud.js writes without the band: the label, " — ", the hint
      fail('band', `#state reads ${JSON.stringify(b.text)}, not ${JSON.stringify(`${word} — ${words.hint}`)} (${where})`);
    }
  }
  if (want.under) {
    const k = b.boxes['ob-aimw-warn'];
    if (!k) fail('band', `the wrong-ball chip is not shown (${where})`);
    else if (k.t < r.b) fail('band', `the chip is not under the band (${where}): ${JSON.stringify({ band: r, chip: k })}`);
  }
}

// 10) a real press at the band's centre, from the press probe's record (got:
// the hit test, the pointerdown's target and page time) with the page times
// of the hint's start (upAt) and of its exit landing (gone; -1: it did not
// land): the press goes through the band and dismisses the hint within 1 s.
// The hint's own 3.5 s timer (hud.js HINT_MS) is ruled out by a press within
// 2.5 s of the hint; a press that never came, or came later, throws
export function judgePress(got, upAt, gone, where, fail) {
  if (!got || got.at === null) throw new Error(`${where}: the press at the band's centre never reached the page: ${JSON.stringify(got)}`);
  if (got.at - upAt > 2500) {
    throw new Error(`${where}: the press came ${Math.round(got.at - upAt)} ms after the hint, too late to read its dismissal`);
  }
  if (got.hitInBand || got.downInBand) {
    fail('band', `the band takes a press at its centre (${where}): the hit test finds ${got.hit}, the press goes to ${got.down}`);
  }
  if (gone < 0 || gone - got.at > 1000) {
    fail('band', `a press did not dismiss the transient hint within 1 s (${where}): ${JSON.stringify(got)}`);
  }
}

// 10) the band under the open hall ({ off, up, visibility } or null): the hall
// hides it by its own rule (scorebar.css), so the read counts only on a band
// that stands by its fit there (not off, ob-hud2-band on <html>); an off band
// is hidden whatever the hall does
export function judgeHall(h, fail) {
  if (!h) fail('band', 'there is no #hud2-band under the open hall');
  else if (h.off || !h.up) {
    fail('band', `the band does not stand by its fit under the open hall, so the hall's own rule is not read: ${JSON.stringify(h)}`);
  } else if (h.visibility !== 'hidden') {
    fail('band', `the prompt band shows over the open hall: ${JSON.stringify(h)}`);
  }
}

// 11) the foul call, from the call probe's read (r, taken in the page three
// frames after its entrance lands) and its words in the active locale (want:
// { foul, kind, who, hand, seat }; who '' where it names no one): it is drawn
// exactly where the bar shows with its two plates (ob-hud2-bar on <html>, the
// bar not solo); there it hangs from the bar's foot (its top within 1 px),
// centred on the bar, no wider than it, inside the viewport and 8 px x its
// zoom clear of #ob-toolbar and #hud, each of its word boxes inside its box;
// its lines read the foul and the kind, who played the shot with the ball on,
// and the ball in hand (.ob-title) with the seat (.ob-body) led by " · "; the
// band is down while it shows, and a hit test at its centre goes through it.
// A read with no banner shown throws
export function judgeCall(r, want, where, fail) {
  if (!r || r.err) { fail('call', `${r?.err ?? 'no read'} (${where})`); return; }
  if (!r.shown) throw new Error(`${where}: the call probe's read holds no banner`);
  if (r.call !== (r.barShown && !r.solo)) {
    fail('call', r.call ? `the call is drawn where the bar does not show with its two plates (${where})`
      : `the foul shows the banner, not the call, where the bar shows with its two plates (${where})`);
    return;
  }
  if (!r.call) return;
  const got = { foul: r.foul, kind: r.kind, who: r.who ?? '', hand: r.hand, seat: r.seat ?? '' };
  const wanted = { ...want, seat: want.seat ? ` · ${want.seat}` : '' };
  for (const k of ['foul', 'kind', 'who', 'hand', 'seat']) {
    if (got[k] !== wanted[k]) {
      fail('call', `the call's ${k} reads ${JSON.stringify(got[k])}, not ${JSON.stringify(wanted[k])} (${where})`);
    }
  }
  if (!r.roles) {
    fail('call', `the call's lines do not take their roles (who and the seat .ob-body, the ball in hand .ob-title) `
      + `(${where})`);
  }
  const q = r.box, bar = r.bar;
  if (!bar) fail('call', `the call shows with no bar seen (${where})`);
  else {
    if (Math.abs(q.t - bar.b) > 1) fail('call', `the call's top is ${q.t}, not the bar's foot ${bar.b} (${where})`);
    if (Math.abs((q.l + q.r) / 2 - (bar.l + bar.r) / 2) > 2) {
      fail('call', `the call is not centred on the bar (${where}): ${JSON.stringify({ call: q, bar })}`);
    }
    if (q.r - q.l > bar.r - bar.l + 1) {
      fail('call', `the call is ${q.r - q.l} px wide, wider than the bar's ${bar.r - bar.l} (${where})`);
    }
  }
  const gap = 8 * (r.z ?? 1);
  for (const [id, b] of [['ob-toolbar', r.toolbar], ['hud', r.hud]]) {
    if (b && q.l < b.r + gap - 0.5 && b.l < q.r + gap - 0.5 && q.t < b.b + gap - 0.5 && b.t < q.b + gap - 0.5) {
      fail('call', `the call comes within ${gap} px of #${id} (${where}): ${JSON.stringify({ call: q, [id]: b })}`);
    }
  }
  if (q.l < -0.5 || q.r > r.vw + 0.5 || q.b > r.vh + 0.5) {
    fail('call', `the call leaves the viewport (${where}): ${JSON.stringify(q)}`);
  }
  if (!r.wordBoxes || r.outside) {
    fail('call', `${r.outside} of the call's ${r.wordBoxes} word boxes leave its box (${where}): ${JSON.stringify(q)}`);
  }
  if (r.bandUp || r.htmlBand) fail('call', `the band stands beside the call (${where})`);
  if (r.hitInCall) fail('call', `the call takes a press at its centre (${where}): the hit test finds ${r.hit}`);
}

// 11) the call's fold on its own, from the call probe's record (rec: the page
// times the banner showed and left; left null: it had not left 7 s on) and
// the page time the band stood back (bandAt; 0 where no call was drawn, so no
// band stands back; -1 where it did not within 1 s of the fold): it leaves 1.7
// to 3 s after it shows (flow.js reaps it at 1.8 s), and the band stands back
// within 1 s. A record without a show throws
export function judgeFold(rec, bandAt, where, fail) {
  if (!rec || rec.shownAt === null) throw new Error(`${where}: the call probe saw no banner show`);
  if (rec.goneAt === null) { fail('call', `the call had not folded 7 s after it showed (${where})`); return; }
  const ms = rec.goneAt - rec.shownAt;
  if (ms < 1700 || ms > 3000) {
    fail('call', `the call folded ${Math.round(ms)} ms after it showed, not 1.7 to 3 s on (${where})`);
  }
  if (bandAt < 0) fail('call', `the band did not stand back within 1 s of the call's fold (${where})`);
}

// 11) a real press at the call's centre, from the press probe's record (got:
// the pointerdown's page time, whether the call had folded by the time
// <document>'s capture phase saw it, and its target) with the page time the
// call showed (shownAt) and the band's stand after the press (bandAt; -1: not
// within 1 s): the press folds the call in its own task, goes through it, and
// the band stands back within 1 s. A press that never came, or came 1.7 s or
// more after the call showed (the reap's time), throws
export function judgeCallPress(got, shownAt, bandAt, where, fail) {
  if (!got || got.at === null) {
    throw new Error(`${where}: the press at the call's centre never reached the page: ${JSON.stringify(got)}`);
  }
  if (got.at - shownAt >= 1700) {
    throw new Error(`${where}: the press came ${Math.round(got.at - shownAt)} ms after the call showed, `
      + 'too late to read its fold');
  }
  if (!got.foldedInTask) fail('call', `a press did not fold the call in its own task (${where})`);
  if (got.downInCall) fail('call', `the call takes the press: it goes to ${got.down} (${where})`);
  if (bandAt < 0) fail('call', `the band did not stand back within 1 s of the press (${where})`);
}
