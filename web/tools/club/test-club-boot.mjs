// Copyright (c) Meta Platforms, Inc. and affiliates.

// test-club-boot.mjs — node arm for the flip OUTSIDE the leaf: what a boot shows (main.js's boot rules, run as TEXT),
// the literal copy of the leaf's tier rule against tiers.js, the per-device verdict (the pace arithmetic, the failure
// policy over boots, a new app version, corrupt records), the boot wiring (reads and writes of storage, the hand-over),
// the reason of the stage's bound (a fetch while the network still owes the hall something, a timeout only after that),
// the settings seams (the sanitizer, the reload offer, the picker, the seven locales), the bug report's two facts, and
// the test launcher's old-room pin (the seed text of web/tools/cdp.mjs run against main.js's own lines).
// Every rule has a PLANT: the same assertions over a mutated copy of the text must fail (a test that cannot fail is
// not a test). No packages, no git, no browser. Run: node web/tools/club/test-club-boot.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import * as leafTiers from '../../scene/club/tiers.js';

const app = new URL('../../app/', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, app), 'utf8');
const main = read('main.js'), settings = read('settings.js'), bug = read('bugreport.js');
const tiersText = fs.readFileSync(new URL('../../scene/club/tiers.js', import.meta.url), 'utf8');
const LOCALES = ['en', 'de', 'fr', 'es', 'ja', 'ko', 'zh-CN'];

let n = 0, plants = 0;
// A red run says why in its LAST lines (the lane's arm runner shows a red arm's last three): the arm that threw and its
// message, flattened, after node's own stack.
let thrown = null;
const sayWhy = (e) => {
  console.log(String(e?.stack ?? e));
  const at = String(e?.stack ?? '').split('\n').find((l) => /test-club-[a-z-]+\.mjs:\d+/.test(l))?.trim() ?? '';
  const line = `${thrown?.e === e ? thrown.what : 'outside an arm'}: ${String(e?.message ?? e).replace(/\s+/g, ' ')} ${at}`;
  for (let i = 0; i < 3; i++) console.log(`FAIL ${i + 1}/3 ${line.slice(i * 270, (i + 1) * 270) || '.'}`);
  process.exit(1);
};
process.on('uncaughtException', sayWhy); process.on('unhandledRejection', sayWhy);
const ok = async (name, fn) => { try { await fn(); } catch (e) { thrown = { what: `arm "${name}"`, e }; throw e; } n += 1; console.log(`OK ${name}`); };
/** A plant: `check` must throw an assertion over the mutated text (and the mutation must have changed the text). */
const plant = async (name, text, mutate, check) => {
  try {
    const bad = mutate(text);
    assert.notEqual(bad, text, `plant "${name}": the mutation did not apply (the text it replaces is gone)`);
    let caught = null;
    try { await check(bad); } catch (e) { caught = e; }
    assert.ok(caught, `plant "${name}": the mutated text still passes: the rule is not tested`);
    assert.ok(caught instanceof assert.AssertionError, `plant "${name}": died of ${caught && caught.stack}, not of an assertion`);
    plants += 1;
  } catch (e) { thrown = { what: `plant "${name}"`, e }; throw e; }
};
const swap = (a, b) => (text) => { assert.ok(text.includes(a), `plant text missing: ${a}`); return text.replace(a, b); };
/** The text of a braced block that opens at the first `{` at or after `at`. */
const braced = (text, at) => {
  let depth = 0;
  for (let i = text.indexOf('{', at); i >= 0 && i < text.length; i++) {
    if (text[i] === '{') depth += 1; else if (text[i] === '}') { depth -= 1; if (depth === 0) return text.slice(at, i + 1); }
  }
  throw new Error('unbalanced block');
};
/** The text of `function name(...) { ... }` (the parameter list may hold braces: its end is found by its parentheses). */
const fnText = (text, name) => {
  const at = text.search(new RegExp(`(?:export )?function ${name}\\(`));
  assert.ok(at >= 0, `no function ${name}`);
  let depth = 0, close = -1;
  for (let i = text.indexOf('(', at); i < text.length; i++) {
    if (text[i] === '(') depth += 1; else if (text[i] === ')') { depth -= 1; if (depth === 0) { close = i; break; } }
  }
  assert.ok(close > at, `the parameter list of ${name}`);
  return text.slice(at, close) + braced(text, close);
};
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// ---- main.js's boot rules, as text ------------------------------------------------------------------------------------
const MARK_A = '// >>> LOOK-BOOT-RULES', MARK_B = '// <<< LOOK-BOOT-RULES', MARK_END = '// Boot LIGHTING';
const rFrom = main.indexOf(MARK_A), rTo = main.indexOf(MARK_B), wTo = main.indexOf(MARK_END);
assert.ok(rFrom > 0 && rTo > rFrom && wTo > rTo, 'main.js: the rules sit between their two marks, above the boot lighting block');
assert.equal(main.split(MARK_A).length, 2, 'one opening mark'); assert.equal(main.split(MARK_B).length, 2, 'one closing mark');
const RULES = main.slice(rFrom, rTo), WIRING = main.slice(rTo, wTo);
const NAMES = ['SOFTWARE_GL', 'TOUCH_OS', 'deviceFacts', 'autoTier', 'LOOK_PACE', 'LOOK_SLOW_AFTER_PASS', 'LOOK_TRIES', 'LOOK_FETCH_WAIT_MS', 'LOOK_BUILD_LAPSE_MS',
  'lookRecord', 'lookFresh', 'lookRung', 'lookFreshRung', 'lookRungOf', 'lookOldPeriod', 'LOOK_PACE_WHYS', 'LOOK_CARRY_MS', 'lookDecide', 'lookJudgePace', 'lookPaceNumbers', 'lookAfterPace', 'lookFailClass', 'lookAfterFailed', 'LOOK_ANEW_WHYS', 'lookAnew'];
const load = (text) => new Function(`'use strict';\n${text}\n; return { ${NAMES.join(', ')} };`)();
const R = load(RULES);

const PASS = Object.freeze({ coarse: false, touchPoints: 0, userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36', platform: 'Linux x86_64', memoryGB: 8, maxTextureSize: 16384, webgl2: true, floatBuffers: true, gpu: 'ANGLE (NVIDIA, a hardware GPU)' });
const LITE = Object.freeze({ ...PASS, gpu: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)' });
const APP = '0.1.0+kernel|htmlid|1';
const ONLINE = Object.freeze({ online: true, scheme: 'http:' }), NO_NET = Symbol('the caller hands no network input');
/**
 * One decision, with a count of what it read: { d, reads: { stored, facts, record }, netReads }.
 * `net`: what the page reads of its network state ({ online, scheme }); NO_NET = the caller hands no such input.
 */
const decide = (rules, query, { stored, scripted = false, facts = PASS, record = null, app: version = APP, now = 1e12, net = ONLINE } = {}) => {
  const reads = { stored: 0, facts: 0, record: 0 };
  let netReads = 0;
  const d = rules.lookDecide({ bootQ: new URLSearchParams(query), scripted,
    stored: () => { reads.stored += 1; return stored; }, facts: () => { reads.facts += 1; return facts; },
    ...(net === NO_NET ? null : { net: () => { netReads += 1; return net; } }),
    record: () => { reads.record += 1; return typeof record === 'string' || record === null ? record : JSON.stringify(record); }, app: version, now });
  return { d, reads, netReads };
};
const want = (rules, query, opts, expect, reads, label) => {
  const got = decide(rules, query, opts);
  assert.deepEqual(got.d, expect, `${label ?? `?${query}`}: the decision`);
  if (reads) assert.deepEqual(got.reads, reads, `${label ?? `?${query}`}: what the decision read (stored look, device facts, verdict record)`);
};
const out = (asked, shown, flow, tier, why) => ({ asked, shown, flow, tier, why });
const NONE = { stored: 0, facts: 0, record: 0 };
const OLD = (version = APP) => ({ v: 1, app: version, verdict: 'old', why: 'pace-median', at: 5, passed: false, slow: 1, fails: { fetch: 0, build: 0, timeout: 0 }, failAt: null, reason: null, pace: null });
// Step 2, the light rung. `light`: a decision that shows THE LIGHT HALL (the stage flow, `rung: 'lite'`; `tier` stays the
// device's own). OLD() above is a step-1 record of a device the STANDARD hall is too slow for: the light hall is its
// row now. OLD2: condemned on both rungs, the old room.
const light = (asked, why = 'light-new', tier = 'base') => ({ ...out(asked, 'hall', 'stage', tier, why), rung: 'lite' });
const OLD2 = (version = APP) => ({ ...OLD(version), lite: { verdict: 'old', why: 'pace-median', at: 6, passed: false, slow: 1, fails: { fetch: 0, build: 0, timeout: 0 }, failAt: null, reason: null, pace: null } });

// ---- 1. the id table ---------------------------------------------------------------------------------------------------
const table = (rules) => {
  for (const scripted of [false, true]) for (const facts of [PASS, LITE]) for (const stored of [undefined, 'green', 'club', 'arena', 'tournament']) {
    const o = { stored, scripted, facts, record: OLD() }, tag = ` (${scripted ? 'scripted' : 'real-user'}, ${facts === PASS ? 'passing' : 'lite'}, stored ${stored})`;
    // URL rows that read nothing: they win over the boot kind, the stored value, the tier and the verdict
    want(rules, 'look=green', o, out('url:green', 'green', 'none', null, 'url-green'), NONE, `?look=green${tag}`);
    want(rules, 'look=sp', o, out('url:sp', 'old', 'none', null, 'url-legacy'), NONE, `?look=sp${tag}`);
    want(rules, 'look=tournament-legacy', o, out('url:tournament-legacy', 'old', 'none', null, 'url-legacy'), NONE, `?look=tournament-legacy${tag}`);
    want(rules, 'look=arena', o, out('url:arena', 'hall', 'curtain', null, 'url-arena'), NONE, `?look=arena${tag}`);
    want(rules, 'look=arena&clubtier=lite', o, out('url:arena', 'hall', 'curtain', null, 'url-arena'), NONE, `?look=arena&clubtier=lite${tag}: the forced tier only picks the hall's tier`);
    want(rules, 'look=club', o, out('url:club', 'club', 'curtain', null, 'url-club'), NONE, `?look=club${tag}`);
    // a SCRIPTED boot that names the tournament grade keeps it: the old room on every device, nothing read
    if (scripted) for (const q of ['look=tournament', 'look=tournament&clubtier=base', 'look=tournament&clubtier=high']) want(rules, q, o, out('url:tournament', 'old', 'none', null, 'url-scripted'), NONE, `?${q}${tag}`);
  }
  // URL tournament on a REAL-USER boot: Tournament, by the stage flow; the stored look is not read
  want(rules, 'look=tournament', { stored: 'green' }, out('url:tournament', 'hall', 'stage', 'base', 'pass-new'), { stored: 0, facts: 1, record: 1 });
  want(rules, 'look=tournament', { facts: LITE, record: OLD() }, out('url:tournament', 'old', 'none', 'lite', 'tier-lite'), { stored: 0, facts: 1, record: 0 }, '?look=tournament on a lite device: the record is not even read');
  // the hall is never shown by the curtain flow except for the URL value arena; the stage flow is never a scripted boot's
  for (const scripted of [false, true]) for (const facts of [PASS, LITE]) for (const stored of [undefined, 'green', 'club', 'arena', 'tournament']) for (const q of ['', 'look=tournament', 'look=arena', 'look=club', 'look=green', 'clubtier=base', 'look=tournament&clubtier=high']) {
    const d = decide(rules, q, { stored, scripted, facts }).d;
    if (d.shown === 'hall' && d.flow === 'curtain') assert.equal(d.asked, 'url:arena', `the curtain hall of ?${q}`);
    if (d.flow === 'stage') assert.ok(!scripted && d.shown === 'hall', `the stage flow of ?${q}`);
    if (scripted && d.shown === 'hall') assert.equal(q, 'look=arena', 'a scripted boot reaches the hall by the URL value arena only');
  }
  // no URL value, scripted: green, and the profile is not read
  for (const stored of [undefined, 'arena', 'club', 'tournament', 'green']) want(rules, '', { stored, scripted: true }, out('scripted', 'green', 'none', null, 'scripted'), NONE, `scripted, stored ${stored}`);
  want(rules, 'look=ARENA', { stored: 'club', scripted: true }, out('scripted', 'green', 'none', null, 'scripted'), NONE, 'an unknown URL value is no value (scripted)');
  // stored green / club: as before, on every tier
  for (const facts of [PASS, LITE]) {
    want(rules, '', { stored: 'green', facts }, out('stored:green', 'green', 'none', null, 'stored-green'), { stored: 1, facts: 0, record: 0 });
    want(rules, '', { stored: 'club', facts }, out('stored:club', 'club', 'curtain', null, 'stored-club'), { stored: 1, facts: 0, record: 0 });
  }
  // stored tournament, arena, nothing, unreadable, anything else: Tournament
  for (const [stored, asked] of [['tournament', 'stored:tournament'], ['arena', 'stored:arena'], [undefined, 'default'], [null, 'default'], ['sp', 'default'], ['tournament-legacy', 'default'], ['ARENA', 'default'], [42, 'default']]) {
    want(rules, '', { stored }, out(asked, 'hall', 'stage', 'base', 'pass-new'), { stored: 1, facts: 1, record: 1 }, `stored ${stored}, passing`);
    want(rules, '', { stored, facts: LITE }, out(asked, 'old', 'none', 'lite', 'tier-lite'), { stored: 1, facts: 1, record: 0 }, `stored ${stored}, lite`);
    want(rules, 'look=arena2', { stored }, out(asked, 'hall', 'stage', 'base', 'pass-new'), null, `an unknown URL value falls through to stored ${stored}`);
    want(rules, 'look=', { stored, facts: LITE }, out(asked, 'old', 'none', 'lite', 'tier-lite'), null, `an empty URL value falls through to stored ${stored}`);
  }
  // the leaf's tier switch counts: base and high pass, lite fails, anything else is the facts' rule; a forced tier reads no fact
  want(rules, 'clubtier=base', { facts: LITE }, out('default', 'hall', 'stage', 'base', 'pass-new'), { stored: 1, facts: 0, record: 1 });
  want(rules, 'look=tournament&clubtier=high', { facts: LITE }, out('url:tournament', 'hall', 'stage', 'high', 'pass-new'), { stored: 0, facts: 0, record: 1 });
  want(rules, 'clubtier=lite', { facts: PASS, stored: 'tournament' }, out('stored:tournament', 'old', 'none', 'lite', 'tier-lite'), { stored: 1, facts: 0, record: 0 });
  want(rules, 'clubtier=ultra', { facts: PASS }, out('default', 'hall', 'stage', 'base', 'pass-new'), { stored: 1, facts: 1, record: 1 });
  want(rules, 'clubtier=ultra', { facts: LITE }, out('default', 'old', 'none', 'lite', 'tier-lite'), { stored: 1, facts: 1, record: 0 });
  want(rules, 'clubtier=base', { facts: LITE, stored: 'green' }, out('stored:green', 'green', 'none', null, 'stored-green'), null, 'a forced tier does not make green Tournament');
};
await ok('the id table: every row of the table through lookDecide (main.js as text), with what each row reads', () => table(R));
await plant('the legacy URL value shows the hall', RULES, swap("if (asked === 'tournament-legacy') return out('url:tournament-legacy', 'old', 'none', null, 'url-legacy');", ''), (t) => table(load(t)));
await plant('a scripted boot that names the tournament grade shows the hall', RULES, swap("scripted ? out('url:tournament', 'old', 'none', null, 'url-scripted') : tournament('url:tournament')", "tournament('url:tournament')"), (t) => table(load(t)));
await plant('a lite device gets the hall', RULES, swap("if (tier === 'lite') return out(asked, 'old', 'none', tier, 'tier-lite');", ''), (t) => table(load(t)));
await plant('a scripted default boot reads the profile', RULES, swap("if (scripted) return out('scripted', 'green', 'none', null, 'scripted');", ''), (t) => table(load(t)));
await plant('a stored club is Tournament', RULES, swap("if (look === 'club') return out('stored:club', 'club', 'curtain', null, 'stored-club');", ''), (t) => table(load(t)));
await plant('the arena URL value is judged by tier', RULES, swap("if (asked === 'arena') return out('url:arena', 'hall', 'curtain', null, 'url-arena');", "if (asked === 'arena') return tournament('url:arena');"), (t) => table(load(t)));
await plant('the tier switch is ignored', RULES, swap("const forced = bootQ.get('clubtier');", 'const forced = null;'), (t) => table(load(t)));

// ---- 1b. the offline row: a passing device that is offline at boot keeps the old room ----
// The hall's files are not in the service worker's precache, so a page served over http(s) would fetch them. Only such a
// page: the native shells serve the app from their bundle under their own scheme (`app:`) and show the hall offline.
const OFF = Object.freeze({ online: false, scheme: 'http:' }), SHELL_OFF = Object.freeze({ online: false, scheme: 'app:' });
const HALL_REC = { ...OLD(), verdict: 'hall', why: 'pace-ok', passed: true };
const offlineRows = (rules) => {
  const off = (asked, tier = 'base') => out(asked, 'old', 'none', tier, 'offline');
  // Tournament on a passing device, offline, over http(s): the old room at once; the stored look and the facts are read
  // as on any Tournament row, the network state once, the record NOT (nothing is read, cleared or announced)
  for (const scheme of ['http:', 'https:', 'HTTPS:']) {
    const net = { online: false, scheme };
    const o = (extra) => ({ net, ...extra });
    let got = decide(rules, '', o());
    assert.deepEqual([got.d, got.reads, got.netReads], [off('default'), { stored: 1, facts: 1, record: 0 }, 1], `offline over ${scheme}, nothing stored: the old room, the record not read`);
    for (const [stored, asked] of [['tournament', 'stored:tournament'], ['arena', 'stored:arena'], [undefined, 'default'], ['sp', 'default']]) {
      for (const record of [null, OLD(), OLD2(), HALL_REC, { ...OLD(), why: 'pin' }, { ...OLD(), why: 'build' }, '{corrupt']) {
        got = decide(rules, '', o({ stored, record }));
        assert.deepEqual([got.d, got.reads.record], [off(asked), 0], `offline, stored ${stored}, record ${JSON.stringify(record).slice(0, 40)}: the old room whatever is stored, and the record is not read`);
      }
    }
    got = decide(rules, 'look=tournament', o({ stored: 'green' }));
    assert.deepEqual([got.d, got.reads, got.netReads], [off('url:tournament'), { stored: 0, facts: 1, record: 0 }, 1], 'offline, the URL value tournament on a real-user boot');
    // a forced passing tier is a passing tier; the fact names it
    assert.deepEqual(decide(rules, 'clubtier=base', o({ facts: LITE })).d, off('default', 'base'));
    assert.deepEqual(decide(rules, 'look=tournament&clubtier=high', o({ facts: LITE })).d, off('url:tournament', 'high'));
    // a lite device keeps the old room by its tier, as before: its fact does not move and the network state is not read
    for (const [query, facts] of [['', LITE], ['clubtier=lite', PASS], ['look=tournament', LITE]]) {
      got = decide(rules, query, o({ facts, record: OLD() }));
      assert.deepEqual([got.d.shown, got.d.why, got.netReads, got.reads.record], ['old', 'tier-lite', 0, 0], `offline on a lite device (?${query}): tier-lite, as online`);
    }
    // every row that never reaches Tournament is what it is online, and reads no network state
    for (const scripted of [false, true]) for (const stored of [undefined, 'green', 'club', 'arena', 'tournament']) for (const facts of [PASS, LITE]) {
      for (const query of ['look=green', 'look=sp', 'look=tournament-legacy', 'look=arena', 'look=arena&clubtier=base', 'look=club', ...(scripted ? ['', 'look=tournament', 'look=tournament&clubtier=base', 'clubtier=high'] : [])]) {
        const here = decide(rules, query, o({ stored, scripted, facts, record: OLD() })), online = decide(rules, query, { stored, scripted, facts, record: OLD() });
        assert.deepEqual([here.d, here.reads, here.netReads], [online.d, online.reads, 0], `offline, ?${query} (${scripted ? 'scripted' : 'real-user'}, stored ${stored}): as online, the network state not read`);
        assert.notEqual(here.d.why, 'offline');
      }
      if (!scripted && (stored === 'green' || stored === 'club')) {
        const here = decide(rules, '', o({ stored, facts })), online = decide(rules, '', { stored, facts });
        assert.deepEqual([here.d, here.netReads], [online.d, 0], `offline, a stored ${stored}: as online`);
      }
    }
    assert.deepEqual(decide(rules, 'look=arena', o()).d, out('url:arena', 'hall', 'curtain', null, 'url-arena'), 'offline, ?look=arena: the tool value asks for the hall as it does online (its import then fails and the old room stays: the curtain flow\'s own rule)');
  }
  // ONLY a page served over http(s): a shell's scheme with navigator.onLine false still gives the hall on a passing tier
  for (const scheme of ['app:', 'APP:', 'file:', 'capacitor:', 'chrome-extension:', '', null, undefined, 7, 'httpx:', 'xhttp:', 'http', 'https://']) {
    const got = decide(rules, '', { net: { online: false, scheme }, stored: 'tournament' });
    assert.deepEqual([got.d, got.reads, got.netReads], [out('stored:tournament', 'hall', 'stage', 'base', 'pass-new'), { stored: 1, facts: 1, record: 1 }, 1], `offline under the scheme ${String(scheme)}: the hall (the app does not come over the network there)`);
  }
  assert.deepEqual(decide(rules, '', { net: SHELL_OFF, record: OLD2() }).d, out('default', 'old', 'none', 'base', 'verdict-old'), 'in a shell the record decides, offline as online');
  assert.deepEqual(decide(rules, '', { net: SHELL_OFF, record: OLD() }).d, light('default'), '... on every rung: the light hall of a device the standard hall is too slow for');
  assert.deepEqual(decide(rules, '', { net: SHELL_OFF, record: HALL_REC }).d, out('default', 'hall', 'stage', 'base', 'pass-verdict'));
  // ONLY `false` is offline: true, an unreadable value, no input at all = the page is taken as online (a browser that
  // reads true with no working network fails the fetch instead: lookAfterFailed, never a verdict)
  for (const online of [true, undefined, null, 0, '', 'false', NaN]) {
    assert.equal(decide(rules, '', { net: { online, scheme: 'https:' } }).d.why, 'pass-new', `navigator.onLine ${String(online)}: not offline`);
  }
  for (const net of [null, {}, NO_NET]) assert.equal(decide(rules, '', { net }).d.why, 'pass-new', `the network input ${net === NO_NET ? 'absent' : JSON.stringify(net)}: not offline`);
  assert.equal(decide(rules, '', { net: OFF }).netReads, 1, 'the network state is read once per decision');
};
await ok('the offline row: Tournament on a passing device that is offline at boot keeps the old room at once (why offline), reads no record; only over http(s) (a shell\'s scheme still gives the hall); every other row is what it is online', () => offlineRows(R));
await plant('an offline page asks for the hall (the row is gone)', RULES, swap("if (lookOffline(net?.())) return out(asked, 'old', 'none', tier, 'offline');", ''), (t) => offlineRows(load(t)));
await plant('a shell that is offline loses the hall (the row ignores the scheme)', RULES, swap("net?.online === false && /^https?:$/i.test(String(net.scheme ?? ''))", 'net?.online === false'), (t) => offlineRows(load(t)));
await plant('the offline row reads the record first', RULES, swap("if (lookOffline(net?.())) return out(asked, 'old', 'none', tier, 'offline'); // before the record: an offline boot reads, clears and stores nothing\n      const rec = lookRecord(record(), app, now, screen ? screen() : null);", "const early = record();\n      if (lookOffline(net?.())) return out(asked, 'old', 'none', tier, 'offline');\n      const rec = lookRecord(early, app, now, screen ? screen() : null);"), (t) => offlineRows(load(t)));
await plant('the offline row sits on every row (a tool\'s ?look=arena, a scripted boot, green)', RULES, swap("    const asked = bootQ.get('look');\n", "    const asked = bootQ.get('look');\n    if (lookOffline(net?.())) return out('offline', 'old', 'none', null, 'offline');\n"), (t) => offlineRows(load(t)));
await plant('an unreadable network state is offline', RULES, swap('net?.online === false &&', 'net?.online !== true &&'), (t) => offlineRows(load(t)));
await plant('a lite device that is offline changes its fact', RULES, swap("if (tier === 'lite') return out(asked, 'old', 'none', tier, 'tier-lite');\n      if (lookOffline(net?.())) return out(asked, 'old', 'none', tier, 'offline');", "if (lookOffline(net?.())) return out(asked, 'old', 'none', tier, 'offline');\n      if (tier === 'lite') return out(asked, 'old', 'none', tier, 'tier-lite');"), (t) => offlineRows(load(t)));
await plant('the offline row takes any scheme that begins with http', RULES, swap('/^https?:$/i', '/^https?/i'), (t) => offlineRows(load(t)));

await ok('the rules are pure: between the marks no page global is named (they run here with none defined)', () => {
  const code = stripComments(RULES);
  for (const g of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'navigator', 'performance', 'Date', 'engine', 'settingsCtx', 'requestAnimationFrame', 'setTimeout', 'console']) {
    assert.ok(!new RegExp(`(?<![.\\w$])${g}\\b`).test(code), `the rules name \`${g}\``);
  }
  assert.ok(!/\bimport\s*\(/.test(code) && !/(?<![.\w$])fetch\s*\(/.test(code), 'no import and no fetch between the marks');
  assert.ok(/env = globalThis/.test(code) && code.split('globalThis').length === 2, 'globalThis appears once: the default `env` of deviceFacts, as in the leaf');
});

// ---- 2. the literal copy of the leaf's tier rule -------------------------------------------------------------------------
const norm = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
const ruleParts = (text) => {
  const line = (name) => { const m = new RegExp(`^\\s*(?:export )?const ${name} = (.+);\\s*$`, 'm').exec(text); assert.ok(m, `no ${name}`); return m[1]; };
  const fn = (name) => norm(fnText(text, name).replace(/^export /, ''));
  return { SOFTWARE_GL: line('SOFTWARE_GL'), TOUCH_OS: line('TOUCH_OS'), deviceFacts: fn('deviceFacts'), autoTier: fn('autoTier') };
};
const FACT_AXES = {
  coarse: [true, false, null], touchPoints: [null, 0, 1, 5], platform: [null, 'MacIntel', 'Win32'],
  userAgent: [null, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 'Mozilla/5.0 (Linux; Android 14)', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'],
  gpu: [null, 'Google SwiftShader', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'Microsoft Basic Render Driver', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2)'],
  webgl2: [true, false, null], maxTextureSize: [null, 4096, 8191, 8192, 16384], floatBuffers: [true, false, null], memoryGB: [null, 2, 4, 4.01, 8],
};
const tierCopy = (rulesText) => {
  const mine = ruleParts(rulesText), leaf = ruleParts(tiersText);
  for (const k of Object.keys(leaf)) assert.equal(mine[k], leaf[k], `main.js's copy of ${k} is not the leaf's text (tiers.js): change both or neither`);
  // and as behaviour: the same tier for every combination of facts, the same facts from the same page
  const rules = load(rulesText), keys = Object.keys(FACT_AXES), idx = keys.map(() => 0);
  let combos = 0, lite = 0;
  for (;;) {
    const f = {}; keys.forEach((k, i) => { f[k] = FACT_AXES[k][idx[i]]; });
    const a = rules.autoTier(f), b = leafTiers.autoTier(f);
    assert.deepEqual(a, b, `autoTier differs from the leaf's for ${JSON.stringify(f)}`);
    combos += 1; if (a.tier === 'lite') lite += 1;
    let i = 0; while (i < keys.length && ++idx[i] === FACT_AXES[keys[i]].length) { idx[i] = 0; i += 1; }
    if (i === keys.length) break;
  }
  assert.ok(combos > 100000 && lite > 0 && lite < combos, 'the matrix has both tiers');
  assert.equal(rules.autoTier(PASS).tier, 'base'); assert.equal(rules.autoTier(LITE).tier, 'lite'); assert.equal(rules.autoTier({}).tier, 'base');
  const gl = (name, masked) => ({ RENDERER: 1, getParameter: (p) => (p === 1 ? name : (p === 2 ? masked : null)), getExtension: (e) => (e === 'WEBGL_debug_renderer_info' && masked ? { UNMASKED_RENDERER_WEBGL: 2 } : null) });
  const renderer = (name, masked, tex = 16384) => ({ capabilities: { maxTextureSize: tex, isWebGL2: true }, extensions: { has: (e) => e === 'EXT_color_buffer_float' }, getContext: () => gl(name, masked) });
  const envs = [
    { matchMedia: (q) => ({ matches: q === '(pointer: coarse)' }), navigator: { maxTouchPoints: 5, userAgent: 'Mozilla/5.0 (iPad)', platform: 'MacIntel', deviceMemory: 4 } },
    { matchMedia: () => ({ matches: false }), navigator: { maxTouchPoints: 0, userAgent: 'Mozilla/5.0 (Windows NT 10.0)', platform: 'Win32', deviceMemory: 8 } },
    { navigator: {} }, {},
  ];
  for (const env of envs) for (const r of [renderer('WebKit WebGL', 'ANGLE (Intel, UHD 630)'), renderer('ANGLE (SwiftShader)', null), renderer('Mozilla', null, 4096), null]) {
    assert.deepEqual(rules.deviceFacts({ renderer: r, env }), leafTiers.deviceFacts({ renderer: r, env }), 'deviceFacts differs from the leaf\'s');
    // the tier main.js judges is the tier the leaf then picks, forced or not
    for (const forced of [null, 'lite', 'base', 'high', 'ultra']) {
      const query = new URLSearchParams(forced ? `look=tournament&clubtier=${forced}` : 'look=tournament');
      const mineTier = rules.lookDecide({ bootQ: query, scripted: false, stored: () => undefined, facts: () => rules.deviceFacts({ renderer: r, env }), record: () => null, app: APP, now: 0 }).tier;
      assert.equal(mineTier, leafTiers.pickTierInfo({ renderer: r, query, env }).tier, `main.js judges the tier the leaf picks (forced ${forced})`);
    }
  }
};
await ok('the tier rule: main.js\'s copy is the leaf\'s text (tiers.js read as text) and the leaf\'s behaviour (162 000 fact sets, the forced tier)', () => tierCopy(RULES));
await plant('a threshold of the copy drifts (texture size)', RULES, swap('facts.maxTextureSize < 8192', 'facts.maxTextureSize < 4096'), tierCopy);
await plant('a threshold of the copy drifts (memory)', RULES, swap('facts.memoryGB <= 4', 'facts.memoryGB < 4'), tierCopy);
await plant('a fact is dropped from the copy (the coarse pointer)', RULES, swap("if (facts.coarse === true) return { tier: 'lite', why: 'coarse primary pointer' };", ''), tierCopy);
await plant('a pattern of the copy drifts (software renderers)', RULES, swap('swiftshader|llvmpipe|', 'swiftshader|'), tierCopy);
await plant('a fact is read differently (the GPU name)', RULES, swap('facts.gpu = name.slice(0, 160)', 'facts.gpu = name.slice(0, 16)'), tierCopy);

// ---- 3. the pace verdict ----------------------------------------------------------------------------------------------------
const PERIOD = 1000 / 60;
const pace = ({ period = PERIOD, hall = {}, stage = {}, hidden = 0, witnessed = true, thin = false, tier = 'base' } = {}) => ({ // (`thin`: the period rests on five intervals, under the tenth of all)
  period: { ms: period, frames: thin ? 5 : 40, share: thin ? 0.03 : 0.6, thin, clock: 'frame', stage: witnessed ? (thin ? 5 : 40) : 0, witnessed, how: 'shortest stable interval' },
  hall: hall === null ? null : { frames: 120, median: period * 1.01, p95: period * 1.2, over: 0.01, complete: true, minFrames: 60, delayMs: 1000, closedBy: 'frames', ...hall },
  stage: { frames: 200, median: period * 1.02, p95: period * 1.3, over: 0.02, loading: true, before: { frames: 12, median: period, p95: period * 1.1, over: 0 }, ...stage },
  hidden, tier }); // (`tier`: the tier the leaf says it built: the page books a report on that rung and stores nothing for one that names none)
const BUSY = { median: 180, p95: 900, over: 0.95, before: { frames: 0, median: null, p95: null, over: null } };
const paceRules = (rules) => {
  const j = (p, visible = true) => rules.lookJudgePace(p, visible);
  const P = rules.LOOK_PACE;
  // a fast hall behind a busy stage: the stage decides nothing
  assert.deepEqual(j(pace({ stage: BUSY })), { verdict: 'hall', why: 'pace-ok' }, 'a fast hall behind a busy stage passes');
  for (const stage of [BUSY, {}, { median: NaN, p95: Infinity, over: 5 }, { median: 1, p95: 1, over: 0 }]) {
    assert.deepEqual(j(pace({ stage })), j(pace()), 'the stage\'s numbers never change the verdict of a fast hall');
    assert.deepEqual(j(pace({ stage, hall: { median: PERIOD * 2, p95: PERIOD * 3, over: 0.9 } })), j(pace({ hall: { median: PERIOD * 2, p95: PERIOD * 3, over: 0.9 } })), '... nor of a slow one');
  }
  const noStage = pace(); delete noStage.stage;
  assert.deepEqual(j(noStage), { verdict: 'hall', why: 'pace-ok' }, 'a report without stage numbers is judged all the same');
  // a slow hall, each way of being slow
  assert.deepEqual(j(pace({ hall: { median: PERIOD * 2, p95: PERIOD * 2.2, over: 0.93 } })), { verdict: 'old', why: 'pace-median' }, 'every other frame missed: the median');
  assert.deepEqual(j(pace({ hall: { median: 50, p95: 70, over: 1 } })), { verdict: 'old', why: 'pace-floor' }, 'under 30 frames a second: the floor');
  assert.deepEqual(j(pace({ hall: { over: P.OVER_SHARE + 0.1, p95: PERIOD * 2 } })), { verdict: 'old', why: 'pace-over' }, 'in step by the median but one frame in five dropped');
  assert.deepEqual(j(pace({ hall: { over: 0.06, p95: PERIOD * 4 } })), { verdict: 'old', why: 'pace-p95' }, 'rare stalls of four periods');
  // absolute, against the display's own period
  assert.deepEqual(j(pace({ period: 1000 / 120, hall: { median: PERIOD, p95: PERIOD * 1.1, over: 0.9 } })), { verdict: 'old', why: 'pace-median' }, '60 frames a second on a 120 Hz display is half its pace');
  assert.deepEqual(j(pace({ period: 1000 / 120 })), { verdict: 'hall', why: 'pace-ok' }, 'a 120 Hz display held');
  assert.deepEqual(j(pace({ period: 33.3 })), { verdict: 'hall', why: 'pace-ok' }, 'a display (or a browser) that runs at 30 Hz and is held: under the floor, in step');
  assert.deepEqual(j(pace({ period: 40 })), { verdict: 'old', why: 'pace-floor' }, 'a "period" slower than the floor is not a display\'s: the floor decides');
  // the edges: the thresholds are "at most"
  assert.equal(j(pace({ hall: { median: PERIOD * P.MEDIAN_PERIODS } })).verdict, 'hall'); assert.equal(j(pace({ hall: { median: PERIOD * P.MEDIAN_PERIODS + 0.01 } })).verdict, 'old');
  assert.equal(j(pace({ hall: { over: P.OVER_SHARE } })).verdict, 'hall'); assert.equal(j(pace({ hall: { over: P.OVER_SHARE + 0.001 } })).verdict, 'old');
  assert.equal(j(pace({ hall: { p95: PERIOD * P.P95_PERIODS } })).verdict, 'hall'); assert.equal(j(pace({ hall: { p95: PERIOD * P.P95_PERIODS + 0.01 } })).verdict, 'old');
  assert.equal(j(pace({ period: 30, hall: { median: P.FLOOR_MS, p95: 40, over: 0 } })).verdict, 'hall'); assert.equal(j(pace({ period: 30, hall: { median: P.FLOOR_MS + 0.01, p95: 40, over: 0 } })).verdict, 'old');
  // no verdict: a hidden page, too few frames, no hall, an unreadable period. A slow hall is NOT condemned on such a report
  const slow = { median: PERIOD * 2, p95: PERIOD * 3, over: 0.9 };
  for (const hall of [{}, slow]) {
    assert.deepEqual(j(pace({ hall, hidden: 3 })), { verdict: null, why: 'pace-hidden' }, 'intervals were dropped for a hidden page');
    assert.deepEqual(j(pace({ hall }), false), { verdict: null, why: 'pace-hidden' }, 'the page is hidden as the report arrives');
    assert.deepEqual(j(pace({ hall: { ...hall, closedBy: 'clock' } })), { verdict: null, why: 'pace-hidden' }, 'the window was closed by the clock: the page went away');
    assert.deepEqual(j(pace({ hall: { ...hall, complete: false, frames: 31 } })), { verdict: null, why: 'pace-few' }, 'too few frames (the leaf says incomplete)');
    assert.deepEqual(j(pace({ hall: { ...hall, frames: P.MIN_FRAMES - 1 } })), { verdict: null, why: 'pace-few' }, 'too few frames (by this file\'s own minimum)');
    assert.equal(j(pace({ hall: { ...hall, frames: P.MIN_FRAMES } })).verdict !== null, true, 'the minimum itself is enough');
    for (const period of [0, NaN, 2, -5, undefined]) { const p = pace({ hall }); p.period.ms = period; assert.deepEqual(j(p), { verdict: null, why: 'pace-unread' }, `period ${period}`); }
    assert.deepEqual(j(pace({ hall: { ...hall, p95: NaN } })), { verdict: null, why: 'pace-unread' });
  }
  for (const p of [pace({ hall: null }), {}, null, undefined]) assert.deepEqual(j(p), { verdict: null, why: 'pace-none' }, 'no hall in the report');
  // A WINDOW THE LEAF CLOSED AS `slow`: ten seconds of counted frames that never made its minimum (under six frames a
  // second). Too few frames for every other line, and still the old room, by the floor: "too few, no verdict" would show
  // such a hall on every boot for good.
  const crawl = { frames: 40, median: 250, p95: 260, over: 1, complete: false, closedBy: 'slow' };
  assert.deepEqual(j(pace({ hall: crawl })), { verdict: 'old', why: 'pace-floor' }, 'a hall at four frames a second: the old room');
  assert.deepEqual(j(pace({ hall: { ...crawl, frames: 2, median: 6000, p95: 6000 } })), { verdict: 'old', why: 'pace-floor' }, 'two intervals of six seconds: the old room');
  { const p = pace({ hall: crawl }); p.period.ms = null; assert.deepEqual(j(p), { verdict: 'old', why: 'pace-floor' }, 'the floor needs no period: a crawl is the old room also where none could be read'); }
  assert.deepEqual(j(pace({ hall: { ...crawl, frames: 1, median: 12000, p95: 12000 } })), { verdict: null, why: 'pace-few' }, 'ONE interval of twelve seconds may be a machine that slept through the window: no verdict');
  assert.deepEqual(j(pace({ hall: { ...crawl, frames: 55, median: PERIOD, p95: 2100, over: 0.07 } })), { verdict: 'old', why: 'pace-stall' }, 'long stalls among frames in step: a stall (what it costs is the record\'s rule: a slow boot in doubt)');
  assert.deepEqual(j(pace({ hall: { ...crawl, median: P.FLOOR_MS } })), { verdict: 'old', why: 'pace-stall' }, 'the floor is "at most" here too: a median AT the floor is a stall, not the floor\'s verdict');
  for (const median of [NaN, undefined, null, 'slow']) assert.deepEqual(j(pace({ hall: { ...crawl, median } })), { verdict: null, why: 'pace-few' }, `a slow window whose median cannot be read (${String(median)}): no verdict`);
  assert.deepEqual(j(pace({ hall: crawl, hidden: 2 })), { verdict: null, why: 'pace-hidden' }, 'a crawl on a page that was away is not judged');
  assert.deepEqual(j(pace({ hall: crawl }), false), { verdict: null, why: 'pace-hidden' });
  assert.deepEqual(j(pace({ hall: { ...crawl, closedBy: 'time' } })), { verdict: null, why: 'pace-few' }, 'only the leaf\'s own word `slow` makes it: the same numbers under another close are too few frames');
};
await ok('the pace verdict: planted paces (a slow hall four ways, a fast hall behind a busy stage, a hidden page, too few frames), absolute against the display period', () => paceRules(R));
// The leaf's estimator and this file's judge TOGETHER (the leaf's pace text run here as text, so that a plant can change it):
// what a boot's intervals end in, by main.js's own rule. `stage` and `hall` are lists of intervals in ms.
const leafIndexText = fs.readFileSync(new URL('../../scene/club/index.js', import.meta.url), 'utf8');
const paceText = (() => {
  const from = leafIndexText.indexOf('// ---- the pace facts of the stage flow'), to = leafIndexText.indexOf('/**\n * Install the club look.');
  assert.ok(from >= 0 && to > from, 'the leaf\'s pace block was not found between its two marks');
  return leafIndexText.slice(from, to);
})();
const leafPace = (text) => new Function(`${text.replace(/^export /gm, '')}\nreturn { framePeriod, paceStats, createPace };`)();
const bootOf = ({ createPace }, stage, hall, { stamped = false, lateness = () => 0 } = {}) => {
  let frame = 0, late = 0, out = null, i = 0;
  const pace = createPace({ now: () => frame + late, visible: () => true, stamp: stamped ? () => frame : undefined });
  const step = (dt) => { frame += dt; late = lateness(i++); const f = pace.tick(); if (f) out = f; };
  pace.tick(); pace.phase('loading');
  for (const dt of stage) step(dt);
  pace.phase('reveal'); for (let n = 0; n < 40; n++) step(hall[0]);
  pace.phase('wait'); for (let n = Math.ceil(1000 / hall[0]); n > 0; n--) step(hall[0]);
  for (const dt of hall) { if (out) break; step(dt); }
  return out;
};
const estimatorAndJudge = (rules, text = paceText) => {
  const leaf = leafPace(text), j = (facts) => rules.lookJudgePace(facts, true);
  const rep = (n, v) => Array.from({ length: n }, () => v), r1 = (x) => Math.round(x * 10) / 10;
  const pairs = (n, short, period = 16.7) => Array.from({ length: n }, () => [r1(2 * period - short), short]).flat();
  const LOAD = [180, 240, 90]; // the stage's own long frames while the leaf loads
  // (a) the seven boots of 2026-11-25 on a GPU shell by their counts: a hall in step with a 16.7 ms display, with late-and-early
  //     pairs whose short halves were read as the period (11.6 to 14.1 ms, 20 to 26 of them) on the commit before this one
  for (const [n, short] of [[20, 11.6], [21, 12.1], [26, 12.4], [24, 13.0], [21, 12.9], [20, 14.1]]) {
    const hall = [...rep(120 - 2 * n, 16.7), ...pairs(n, short)];
    const facts = bootOf(leaf, [...rep(75, 16.7), ...LOAD], hall);
    assert.equal(facts.period.ms, 16.7, `${n} short halves of ${short} ms: the period is the commonest interval (${JSON.stringify(facts.period)})`);
    assert.deepEqual(j(facts), { verdict: 'hall', why: 'pace-ok' }, `a hall in step with its display passes: ${JSON.stringify(facts.hall)}`);
    // what the judge says to the same hall when the short halves are taken for the period (the reading this arm guards against)
    const misread = { ...facts, period: { ...facts.period, ms: short }, hall: { ...facts.hall, ...leaf.paceStats(hall, short) } };
    if (short < 16.7 / rules.LOOK_PACE.MEDIAN_PERIODS) assert.deepEqual(j(misread), { verdict: 'old', why: 'pace-median' }, `against ${short} ms the same hall is condemned`);
  }
  // (b) a real half period under a hall at two periods is still taken, and the hall is still condemned
  for (const [stage, hallMs] of [[[...rep(75, 8.3), ...LOAD], 16.7], [[...rep(30, 8.3), ...rep(45, 25), ...LOAD], 16.7], [[...rep(75, 8.4), ...LOAD], 16.6]]) {
    const facts = bootOf(leaf, stage, rep(130, hallMs));
    assert.ok(Math.abs(facts.period.ms - 8.35) < 0.1, `the fast display's period is read: ${JSON.stringify(facts.period)}`);
    assert.deepEqual(j(facts), { verdict: 'old', why: 'pace-median' }, 'a hall at every second frame of a 120 Hz display is condemned, as before');
  }
  // (c) a 120 Hz display with a hall that holds it: one period, a pass (also with a missed frame in twenty-five)
  for (const hall of [rep(130, 8.3), Array.from({ length: 130 }, (_, i) => (i % 25 === 7 ? 16.6 : 8.3))]) {
    const facts = bootOf(leaf, [...rep(75, 8.3), ...LOAD], hall);
    assert.equal(facts.period.ms, 8.3);
    assert.deepEqual(j(facts), { verdict: 'hall', why: 'pace-ok' }, `a 120 Hz display that is held passes: ${JSON.stringify(facts.hall)}`);
  }
  // (d) the frame's own time stamp: the hook runs 5 ms late in one frame of four, the stamp moves in whole periods
  {
    const lateness = (i) => (i % 4 === 0 ? 5 : 0);
    const withStamp = bootOf(leaf, rep(75, 16.7), rep(130, 16.7), { stamped: true, lateness });
    assert.deepEqual([withStamp.period.ms, withStamp.period.clock, withStamp.hall.over], [16.7, 'frame', 0]);
    assert.deepEqual(j(withStamp), { verdict: 'hall', why: 'pace-ok' });
    const byClock = bootOf(leaf, rep(75, 16.7), rep(130, 16.7), { lateness });
    assert.deepEqual([byClock.period.ms, byClock.period.clock], [16.7, 'now'], `the hook's own clock sees 21.7 and 11.7 ms pairs and still reads the display: ${JSON.stringify(byClock.period)}`);
    assert.deepEqual(j(byClock), { verdict: 'hall', why: 'pace-ok' });
  }
};
await ok('the estimator and the judge together (the leaf\'s pace text, main.js\'s lookJudgePace): late-and-early pairs under a hall in step pass; a real half period under a hall at two periods is still taken and condemned; a 120 Hz display that is held passes; the frame\'s own time stamp', () => estimatorAndJudge(R));
await plant('the whole-multiple test is gone from the leaf (the shortest cluster is the period again)', paceText, swap('if (!((common >= v[i] && common <= v[j - 1])', 'if (false && !((common >= v[i] && common <= v[j - 1])'), (text) => estimatorAndJudge(R, text));
await plant('the leaf no longer takes a half period (a hall at two periods would be read as in step)', paceText, swap('(k >= 2 && Math.abs(common / ms - k) <= PACE_WHOLE * k)', '(k >= 3 && Math.abs(common / ms - k) <= PACE_WHOLE * k)'), (text) => estimatorAndJudge(R, text));
await ok('the pace constants as proposed (one place: LOOK_PACE in main.js; move them there and here together)', () => {
  assert.deepEqual({ ...R.LOOK_PACE }, { MIN_FRAMES: 60, PERIOD_MIN_MS: 3, FLOOR_MS: 34, MEDIAN_PERIODS: 1.25, OVER_SHARE: 0.10, P95_PERIODS: 2.5 });
  assert.ok(Object.isFrozen(R.LOOK_PACE) && Object.isFrozen(R.LOOK_TRIES));
  assert.deepEqual({ ...R.LOOK_TRIES }, { build: 1, timeout: 2, fetch: 2 }); assert.equal(R.LOOK_SLOW_AFTER_PASS, 2); assert.equal(R.LOOK_FETCH_WAIT_MS, 3600000);
});
await plant('the median threshold lets a half-rate hall pass', RULES, swap('MEDIAN_PERIODS: 1.25,', 'MEDIAN_PERIODS: 2.5,'), (t) => paceRules(load(t)));
await plant('the stage\'s numbers enter the verdict', RULES, swap('if (hall.over > P.OVER_SHARE)', 'if (pace.stage?.over > P.OVER_SHARE)'), (t) => paceRules(load(t)));
await plant('a hidden page is judged', RULES, swap("if (visible === false || pace.hidden > 0 || hall.closedBy === 'clock') return { verdict: null, why: 'pace-hidden' };", ''), (t) => paceRules(load(t)));
await plant('too few frames are judged', RULES, swap('if (hall.complete !== true || !(hall.frames >= P.MIN_FRAMES)) return hall.closedBy', 'if (false) return hall.closedBy'), (t) => paceRules(load(t)));
await plant('the floor is gone', RULES, swap("if (hall.median > P.FLOOR_MS) return { verdict: 'old', why: 'pace-floor' };", ''), (t) => paceRules(load(t)));
await plant('the verdict is relative to nothing (the period is ignored)', RULES, swap('if (hall.median > P.MEDIAN_PERIODS * period)', 'if (hall.median > P.MEDIAN_PERIODS * 16.7)'), (t) => paceRules(load(t)));
// (the rule is ONE line of main.js: "too few frames" answers `old` for a window closed as slow, by the floor or as a stall, else no verdict)
const SLOW_RULE = "return hall.closedBy === 'slow' && hall.frames >= 2 && Number.isFinite(hall.median) ? { verdict: 'old', why: hall.median > P.FLOOR_MS ? 'pace-floor' : 'pace-stall' } : { verdict: null, why: 'pace-few' };";
await plant('a hall whose window closed slow is not judged (too few frames: no verdict, the crawl on every boot)', RULES, swap(SLOW_RULE, "return { verdict: null, why: 'pace-few' };"), (t) => paceRules(load(t)));
await plant('one interval alone condemns (a machine that slept through the window)', RULES, swap("hall.closedBy === 'slow' && hall.frames >= 2 && ", "hall.closedBy === 'slow' && "), (t) => paceRules(load(t)));
await plant('a stall is read as the floor\'s verdict (one such boot would condemn)', RULES, swap("why: hall.median > P.FLOOR_MS ? 'pace-floor' : 'pace-stall' }", "why: 'pace-floor' }"), (t) => paceRules(load(t)));
await plant('a stall is not judged (the rule as it was: such a hall on every boot for good)', RULES, swap("&& Number.isFinite(hall.median) ? { verdict: 'old', why: hall.median > P.FLOOR_MS ? 'pace-floor' : 'pace-stall' } :", "&& hall.median > P.FLOOR_MS ? { verdict: 'old', why: 'pace-floor' } :"), (t) => paceRules(load(t)));
await plant('a median that cannot be read is a stall', RULES, swap(' && Number.isFinite(hall.median) ?', ' ?'), (t) => paceRules(load(t)));
await plant('any close with few frames is read as a crawl', RULES, swap("hall.closedBy === 'slow' && hall.frames >= 2", 'hall.frames >= 2'), (t) => paceRules(load(t)));

// ---- 4. the record over boots: the pace, the failure policy, a new app version, corrupt records --------------------------
/** A device: its storage, and boots that decide, report and fail through the rules. */
const device = (rules, { facts = PASS, version = APP, query = '' } = {}) => {
  const dev = { raw: null, version, writes: 0, rung: 'base', // (`rung`: the rung the last boot asked for; the writers book on it, as the page's own do)
    boot(now) { const d = decide(rules, query, { facts, record: dev.raw, app: dev.version, now }).d; dev.rung = d.rung === 'lite' ? 'lite' : 'base'; return d; },
    store(next) { if (next) { dev.raw = JSON.stringify(next); dev.writes += 1; } return next; },
    pace(p, now, visible = true, rung = dev.rung) { return dev.store(rules.lookAfterPace(rules.lookRecord(dev.raw, dev.version, now), p, dev.version, now, visible, rung)); },
    failed(reason, now, hidden = false, rung = dev.rung) { return dev.store(rules.lookAfterFailed(rules.lookRecord(dev.raw, dev.version, now), reason, dev.version, now, hidden, rung)); }, // (`hidden`: the page was hidden at some moment of the boot)
    anew(now) { return dev.store(rules.lookAnew(rules.lookRecord(dev.raw, dev.version, now), now)); },
    rec() { return dev.raw === null ? null : JSON.parse(dev.raw); } };
  return dev;
};
const SLOW = { hall: { median: PERIOD * 2, p95: PERIOD * 2.4, over: 0.93 }, stage: BUSY }, FAST = { stage: BUSY };
const T0 = 1763452800000, MIN = 60000;
const overBoots = (rules) => {
  // a slow hall on a device that never passed: the standard hall is not asked for again; from its next boot on THE LIGHT HALL is (section 4c)
  let d = device(rules);
  assert.deepEqual(d.boot(T0), out('default', 'hall', 'stage', 'base', 'pass-new'), 'boot 1: the first try');
  d.pace(pace(SLOW), T0 + 9000);
  let r = d.rec();
  assert.deepEqual([r.v, r.app, r.verdict, r.why, r.at, r.passed, r.slow], [1, APP, 'old', 'pace-median', T0 + 9000, false, 1], 'the record names the app version, the verdict, why and when');
  assert.deepEqual(r.pace, { period: 16.67, clock: 'frame', frames: 40, share: 0.6, stageOn: 40, thin: false, witnessed: true, how: 'shortest stable interval', hall: { frames: 120, median: 33.33, p95: 40, over: 0.93, closedBy: 'frames' },
    stage: { dirty: true, frames: 200, median: 180, p95: 900, over: 0.95, before: { frames: 0, median: null, p95: null, over: null } }, hidden: 0 }, 'the numbers it was made from, with what the period rested on (its clock, its intervals and their share, the stage\'s count on it, the thin fact); the stage\'s are kept, marked dirty');
  for (const now of [T0 + MIN, T0 + 30 * 24 * 60 * MIN]) assert.deepEqual(d.boot(now), light('default'), 'boot 2 and every later one under this app version: the standard hall is not asked for again, the light hall is');
  // a raised generation (the app version's last field; any other change of the version carries a pace `old`: section 4d): one new try; the new record is made under the new version
  d.version = '0.1.0+kernel|htmlid|2';
  assert.deepEqual(d.boot(T0 + 2 * MIN), out('default', 'hall', 'stage', 'base', 'pass-new'), 'a raised generation: one new try');
  d.pace(pace(FAST), T0 + 3 * MIN);
  assert.deepEqual([d.rec().app, d.rec().verdict, d.rec().why, d.rec().passed], ['0.1.0+kernel|htmlid|2', 'hall', 'pace-ok', true]);
  assert.deepEqual(d.boot(T0 + 4 * MIN), out('default', 'hall', 'stage', 'base', 'pass-verdict'));
  d.version = APP;
  assert.deepEqual(d.boot(T0 + 5 * MIN), out('default', 'hall', 'stage', 'base', 'pass-new'), 'and back under the first version the other version\'s record does not count either');
  // a device that passed is not condemned by ONE slow boot (a wrong old verdict costs the hall until the next version)
  d = device(rules);
  d.pace(pace(FAST), T0);
  d.pace(pace(SLOW), T0 + MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow, d.rec().passed], ['hall', 'pace-doubt', 1, true], 'one slow boot after a pass: doubt, still the hall');
  assert.equal(d.boot(T0 + 2 * MIN).shown, 'hall');
  d.pace(pace(FAST), T0 + 2 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['hall', 'pace-ok', 0], 'a fast boot ends the doubt');
  d.pace(pace(SLOW), T0 + 3 * MIN); d.pace(pace(SLOW), T0 + 4 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['old', 'pace-median', 2], 'two slow boots in a row: the way out of a wrong hall verdict');
  assert.deepEqual(d.boot(T0 + 5 * MIN), light('default'));
  // A THIN PERIOD (the leaf's `period.thin`: its cluster stands under the tenth of all intervals) does not condemn on ONE
  // boot. A slow verdict that read it counts as a slow boot of a device WITH standing, whatever the device's own is
  const THIN = { ...SLOW, thin: true };
  d = device(rules);
  d.pace(pace(THIN), T0);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow, d.rec().passed], ['hall', 'pace-doubt', 1, false], 'a first slow boot on a thin period, on a device that never passed: doubt, still the hall, and no standing given');
  assert.deepEqual([d.rec().pace.thin, d.rec().pace.frames, d.rec().pace.share, d.rec().pace.clock, d.rec().pace.stageOn], [true, 5, 0.03, 'frame', 5], 'the record says what the period rested on');
  assert.deepEqual(d.boot(T0 + MIN), out('default', 'hall', 'stage', 'base', 'pass-verdict'), 'the next boot shows the hall and measures again');
  d.pace(pace(THIN), T0 + MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow, d.rec().passed], ['old', 'pace-median', 2, false], 'the second such boot in a row: the old room');
  assert.deepEqual(d.boot(T0 + 2 * MIN), light('default'));
  // A PASS ENDS THE RUN ONLY ON A WITNESSED PERIOD. A pass on a period nothing but the hall has shown is the hall measured
  // against itself: the hall stays and the run of slow boots stands (a device whose boots alternate between a thin slow
  // period and fewer than five stage intervals on the true one would otherwise never be condemned)
  d = device(rules);
  d.pace(pace(THIN), T0); d.pace(pace({ ...FAST, witnessed: false }), T0 + MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow, d.rec().passed], ['hall', 'pace-ok', 1, false], 'thin, then a pass without a witness: the hall, no standing, and the slow run stands');
  assert.deepEqual(d.boot(T0 + 2 * MIN), out('default', 'hall', 'stage', 'base', 'pass-verdict'), 'the next boot shows the hall and measures again');
  d.pace(pace(THIN), T0 + 2 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['old', 'pace-median', 2], 'thin, a pass without a witness, thin: the second slow boot of the run, the old room');
  assert.deepEqual(d.boot(T0 + 3 * MIN), light('default'), 'boots that alternate so are condemned on the standard hall at the second thin one');
  // ... and a pass on a WITNESSED period does end it
  d = device(rules);
  d.pace(pace(THIN), T0); d.pace(pace(FAST), T0 + MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow, d.rec().passed], ['hall', 'pace-ok', 0, true], 'thin, then a pass on a witnessed period: the run is over, the standing given');
  d.pace(pace(THIN), T0 + 2 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['hall', 'pace-doubt', 1], 'thin, a witnessed pass, thin: one slow boot again, not two');
  d.pace(pace(THIN), T0 + 3 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['old', 'pace-median', 2]);
  // a device WITH standing is under the same line: a slow boot, a pass without a witness, a slow boot are two in a row
  d = device(rules);
  d.pace(pace(FAST), T0); d.pace(pace(SLOW), T0 + MIN); d.pace(pace({ ...FAST, witnessed: false }), T0 + 2 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow, d.rec().passed], ['hall', 'pace-ok', 1, true], 'with standing: a slow boot, then a pass without a witness: the standing is kept and so is the slow run');
  d.pace(pace(SLOW), T0 + 3 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow, d.rec().passed], ['old', 'pace-median', 2, true], 'with standing: the second slow boot of that run stores the old room');
  assert.deepEqual(d.anew(T0 + 4 * MIN)?.why, 'anew', 'and the player may clear it (Tournament chosen anew measures again)');
  // every line of the rule that reads the period; on a period that holds its tenth each condemns at once, as before
  for (const [hall, why] of [[SLOW.hall, 'pace-median'], [{ over: 0.3, p95: PERIOD * 2 }, 'pace-over'], [{ over: 0.06, p95: PERIOD * 4 }, 'pace-p95']]) {
    d = device(rules); d.pace(pace({ hall, thin: true }), T0);
    assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['hall', 'pace-doubt', 1], `thin and ${why}: doubt`);
    d.pace(pace({ hall, thin: true }), T0 + MIN);
    assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['old', why, 2], `thin and ${why} twice in a row: the old room, by that line`);
    d = device(rules); d.pace(pace({ hall }), T0);
    assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['old', why, 1], `${why} on a period that holds its tenth: the old room at once`);
  }
  // the floor reads no period: a thin one shields nothing
  d = device(rules); d.pace(pace({ hall: { median: 50, p95: 70, over: 1 }, thin: true }), T0);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['old', 'pace-floor', 1], 'under the floor on a thin period: the old room at once');
  // a thin slow boot, then a slow boot on a period that holds its tenth: two in a row
  d = device(rules); d.pace(pace(THIN), T0); d.pace(pace(SLOW), T0 + MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['old', 'pace-median', 2]);
  // a device WITH standing gains nothing by it: one slow boot is doubt, the second in a row the old room
  d = device(rules); d.pace(pace(FAST), T0); d.pace(pace(THIN), T0 + MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow, d.rec().passed], ['hall', 'pace-doubt', 1, true]);
  d.pace(pace(THIN), T0 + 2 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['old', 'pace-median', 2]);
  // only the leaf's own `true` is thin: a report that does not say (a leaf of another build) condemns as before
  for (const said of [undefined, null, 'yes', 1, false]) {
    d = device(rules); const p = pace(SLOW); p.period.thin = said; d.pace(p, T0);
    assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().pace.thin], ['old', 'pace-median', false], `thin ${String(said)}`);
  }
  // the record's own reading of what the period rested on: a number or null, a short word or null
  { const p = pace(FAST); Object.assign(p.period, { clock: 'x'.repeat(40), frames: 'many', share: NaN, stage: undefined }); d = device(rules); d.pace(p, T0);
    assert.deepEqual([d.rec().pace.clock, d.rec().pace.frames, d.rec().pace.share, d.rec().pace.stageOn], ['xxxxxxxx', null, null, null]); }
  { const p = pace(FAST); p.period.clock = 7; d = device(rules); d.pace(p, T0); assert.equal(d.rec().pace.clock, null); }
  // no verdict: nothing is stored, the next boot tries again
  d = device(rules);
  for (const [p, visible] of [[pace({ ...SLOW, hidden: 2 }), true], [pace(SLOW), false], [pace({ hall: { ...SLOW.hall, complete: false, frames: 20 } }), true], [pace({ hall: null }), true]]) {
    assert.equal(d.pace(p, T0, visible), null, 'no verdict: the rule returns nothing to store');
  }
  assert.equal(d.raw, null); assert.equal(d.writes, 0);
  assert.deepEqual(d.boot(T0 + MIN), out('default', 'hall', 'stage', 'base', 'pass-new'), 'the next boot tries again');
  // a planted failed fetch over three boots (and after): never a verdict; a wait after two in a row
  d = device(rules);
  assert.equal(d.boot(T0).why, 'pass-new');
  d.failed('import', T0 + 1000);
  assert.deepEqual([d.rec().verdict, d.rec().fails, d.rec().failAt, d.rec().reason], [null, { fetch: 1, build: 0, timeout: 0 }, T0 + 1000, 'import']);
  assert.deepEqual(d.boot(T0 + MIN), out('default', 'hall', 'stage', 'base', 'pass-retry'), 'boot 2 after one failed fetch: the hall is asked for again');
  d.failed('assets: arena-floor.jpg did not load', T0 + MIN + 1000);
  assert.equal(d.rec().verdict, null, 'a failed fetch is never a verdict');
  assert.deepEqual(d.boot(T0 + 2 * MIN), out('default', 'old', 'none', 'base', 'fetch-wait'), 'boot 3 after two in a row: the old room at once, no leaf asked');
  assert.equal(d.boot(T0 + MIN + 1000 + rules.LOOK_FETCH_WAIT_MS - 1).why, 'fetch-wait', 'until the wait is over');
  assert.deepEqual(d.boot(T0 + MIN + 1000 + rules.LOOK_FETCH_WAIT_MS), out('default', 'hall', 'stage', 'base', 'pass-retry'), 'then one try more');
  d.failed('import', T0 + 2 * rules.LOOK_FETCH_WAIT_MS);
  assert.equal(d.boot(T0 + 2 * rules.LOOK_FETCH_WAIT_MS + MIN).why, 'fetch-wait', 'a third failure starts the wait again');
  assert.equal(d.rec().verdict, null, 'however many fetches fail, the device is never condemned');
  assert.equal(d.boot(T0 - MIN).shown, 'hall', 'a clock that went backwards does not hold the hall off');
  d.pace(pace(FAST), T0 + 9 * rules.LOOK_FETCH_WAIT_MS);
  assert.deepEqual([d.rec().verdict, d.rec().fails], ['hall', { fetch: 0, build: 0, timeout: 0 }], 'a revealed hall ends the run of failures');
  // a failed fetch between two good boots does not touch a hall verdict
  d.failed('import', T0 + 10 * rules.LOOK_FETCH_WAIT_MS);
  assert.deepEqual([d.rec().verdict, d.boot(T0 + 10 * rules.LOOK_FETCH_WAIT_MS + MIN).why], ['hall', 'pass-verdict']);
  // a planted build failure over three boots: one try, then the old room, for a day (the lapse: section 4e)
  d = device(rules);
  assert.equal(d.boot(T0).shown, 'hall');
  d.failed('room: createRoom threw: x is not a function', T0 + 1000);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().at, d.rec().fails.build], ['old', 'build', T0 + 1000, 1]);
  for (const now of [T0 + MIN, T0 + 2 * MIN, T0 + 1000 + 24 * 60 * MIN - 1]) assert.deepEqual(d.boot(now), out('default', 'old', 'none', 'base', 'verdict-old'), 'boots 2, 3, ...: not tried again on every boot, up to the last millisecond of a day');
  d.version = `${APP}-next`;
  assert.equal(d.boot(T0 + 3 * MIN).shown, 'hall', 'a new app version: tried at once');
  // a planted timeout over three boots: two tries, then no more of the standard hall under this app version
  d = device(rules);
  d.failed('timeout', T0 + 25000);
  assert.deepEqual([d.rec().verdict, d.rec().fails.timeout], [null, 1], 'one timeout: no verdict (one slow build, under load perhaps, is not yet the device; a slow download is never a timeout: section 5d)');
  assert.deepEqual(d.boot(T0 + MIN), out('default', 'hall', 'stage', 'base', 'pass-retry'), 'boot 2: tried again');
  d.failed('timeout: the services did not settle in 25 s', T0 + MIN + 25000);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().fails.timeout], ['old', 'timeout', 2]);
  assert.deepEqual(d.boot(T0 + 2 * MIN), light('default'), 'boot 3: the standard hall is not asked for again; the light hall is (it builds less)');
  // a timeout, then a revealed hall without a verdict (a hidden page): the count is cleared, nothing else is stored
  d = device(rules);
  d.failed('timeout', T0);
  d.pace(pace({ ...FAST, hidden: 4 }), T0 + MIN);
  assert.deepEqual([d.rec().verdict, d.rec().fails, d.rec().pace], [null, { fetch: 0, build: 0, timeout: 0 }, null]);
  d.failed('timeout', T0 + 2 * MIN);
  assert.equal(d.rec().verdict, null, 'so the next timeout is the first of a new run');
  // A TIMEOUT ON A PAGE THAT WAS HIDDEN during the boot is not counted and not stored (a hidden page delivers no animation
  // frame and the bakes step in animation frames: a game opened in a background tab runs into a bound on any device).
  // Two such boots in a row leave no `old` and no record at all
  d = device(rules);
  assert.equal(d.failed('timeout', T0 + 25000, true), null, 'a hidden boot\'s timeout: the rule returns nothing to store');
  assert.equal(d.failed('timeout: the hall\'s files or bakes were not in after 12000 ms', T0 + MIN + 25000, true), null);
  assert.deepEqual([d.raw, d.writes], [null, 0], 'two hidden timeouts in a row: nothing was stored');
  assert.deepEqual(d.boot(T0 + 2 * MIN), out('default', 'hall', 'stage', 'base', 'pass-new'), 'and the third boot asks for the hall as a first boot does');
  // ... it neither adds to a run of seen timeouts nor ends one: seen, hidden, seen is two
  d.failed('timeout', T0 + 3 * MIN);
  assert.equal(d.failed('timeout', T0 + 4 * MIN, true), null);
  assert.deepEqual([d.rec().verdict, d.rec().fails.timeout, d.rec().failAt], [null, 1, T0 + 3 * MIN], 'the hidden one left the record as it was');
  d.failed('timeout', T0 + 5 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().fails.timeout], ['old', 'timeout', 2], 'the second SEEN timeout condemns, as before');
  // ... and only a timeout is forgiven: a failed fetch and a build failure are what they are, seen or not
  d = device(rules); d.failed('import', T0, true);
  assert.ok(d.rec(), 'a failed fetch on a hidden page is stored');
  assert.deepEqual([d.rec().verdict, d.rec().fails], [null, { fetch: 1, build: 0, timeout: 0 }], 'a failed fetch on a hidden page is counted as on a seen one');
  d = device(rules); d.failed('room: createRoom threw', T0, true);
  assert.ok(d.rec(), 'a build failure on a hidden page is stored');
  assert.deepEqual([d.rec().verdict, d.rec().why], ['old', 'build'], 'a build failure on a hidden page is the build\'s');
  for (const hidden of [undefined, null, false, 0, 'yes', 1]) { d = device(rules); d.failed('timeout', T0, hidden); assert.equal(d.rec().fails.timeout, 1, `only the boot's own true forgives (hidden ${String(hidden)})`); }
  // the classes, by the head of the reason
  for (const [reason, cls] of [['import', 'fetch'], ['Import', 'fetch'], ['assets: x', 'fetch'], ['timeout', 'timeout'], ['timeout: x', 'timeout'], [' Timeout', 'timeout'], ['room: x', 'build'], ['mat: x', 'build'],
    ['tier: lite', 'build'], ['mismatch', 'mismatch'], ['mismatch: the leaf speaks stage protocol 3, the app 2', 'mismatch'], [' Mismatch: x', 'mismatch'], ['mismatched', 'build'], ['a mismatch', 'build'], ['venue: x', 'build'], ['important', 'build'], ['', 'build'], [undefined, 'build'], [null, 'build'], [{ toString: () => 'timeout' }, 'timeout']]) assert.equal(rules.lookFailClass(reason), cls, `the class of ${String(reason)}`);
  assert.equal(rules.lookAfterFailed(null, 'x'.repeat(500), APP, T0).reason.length, 120, 'the stored reason is cut');
  // unreadable and corrupt records: no record (the hall is tried; the next write starts fresh)
  for (const raw of [null, undefined, '', '{', 'null', '[]', '42', '"old"', '{"v":2,"app":"' + APP + '","verdict":"old"}', '{"v":1,"verdict":"old"}', JSON.stringify(OLD('another version')), JSON.stringify([OLD()])]) {
    assert.equal(rules.lookRecord(raw, APP), null, `no record from ${raw}`);
    assert.equal(decide(rules, '', { record: raw === undefined ? null : raw }).d.shown, 'hall', `the hall is tried with ${raw} stored`);
  }
  assert.equal(rules.lookRecord(JSON.stringify(OLD()), undefined), null, 'an unknown app version matches no record');
  // a record seeded by a test launcher says so: the same rule, its own why
  assert.deepEqual(decide(rules, '', { record: { ...OLD(), why: 'pin' } }).d, out('default', 'old', 'none', 'base', 'verdict-pin'));
  assert.deepEqual(decide(rules, '', { record: { ...OLD('another version'), why: 'pin' } }).d, out('default', 'hall', 'stage', 'base', 'pass-new'), 'a pin record of another app version does not count either');
  for (const why of ['build', 'pinned', '', null]) assert.equal(decide(rules, '', { record: { ...OLD(), why } }).d.why, 'verdict-old');
  for (const why of rules.LOOK_ANEW_WHYS) assert.deepEqual(decide(rules, '', { record: { ...OLD(), why } }).d, light('default'), `an old by ${why}: the light hall`);
  const odd = rules.lookRecord(JSON.stringify({ v: 1, app: APP, verdict: 'maybe', why: 7, at: 'x', passed: 'yes', slow: -3, fails: { fetch: '2', build: 1.9, timeout: null }, failAt: {}, reason: 9, pace: 'p' }), APP);
  assert.deepEqual(odd, { ...rules.lookFresh(APP), fails: { fetch: 0, build: 1, timeout: 0 } }, 'a record with fields of the wrong type is read field by field');
  assert.equal(rules.lookRecord(JSON.stringify({ v: 1, app: APP, fails: 5 }), APP).fails.fetch, 0);
  assert.deepEqual(rules.lookAfterFailed(null, 'import', APP, 7), { ...rules.lookFresh(APP), fails: { fetch: 1, build: 0, timeout: 0 }, failAt: 7, reason: 'import' }, 'a first failure starts from a fresh record');
};
await ok('the record over boots: a slow hall, a pass and its doubt, no verdict, a failed fetch / a build failure / a timeout over three boots, a new app version, corrupt records', () => overBoots(R));
await plant('a build failure is tried again on every boot', RULES, swap('build: 1, timeout: 2, fetch: 2', 'build: 3, timeout: 2, fetch: 2'), (t) => overBoots(load(t)));
await plant('one timeout condemns', RULES, swap('build: 1, timeout: 2, fetch: 2', 'build: 1, timeout: 1, fetch: 2'), (t) => overBoots(load(t)));
await plant('a failed fetch is retried on every boot', RULES, swap('build: 1, timeout: 2, fetch: 2', 'build: 1, timeout: 2, fetch: 99'), (t) => overBoots(load(t)));
await plant('a failed fetch condemns the device', RULES, swap("cls !== 'fetch' && fails[cls] >= LOOK_TRIES[cls]", 'fails[cls] >= LOOK_TRIES[cls]'), (t) => overBoots(load(t)));
await plant('the fetch wait never ends', RULES, swap('now - rec.failAt < LOOK_FETCH_WAIT_MS', 'now - rec.failAt < Infinity'), (t) => overBoots(load(t)));
await plant('a record of another app version counts', RULES, swap('if (r.app === app) return { v: 1, app, ...top, ...(lite ? { lite } : null) };', 'if (true) return { v: 1, app, ...top, ...(lite ? { lite } : null) };'), (t) => overBoots(load(t)));
await plant('one slow boot condemns a device that passed', RULES, swap('const LOOK_SLOW_AFTER_PASS = 2;', 'const LOOK_SLOW_AFTER_PASS = 1;'), (t) => overBoots(load(t)));
await plant('a slow hall is never condemned', RULES, swap('condemned = !(rec.passed || doubt) || slow >= LOOK_SLOW_AFTER_PASS;', 'condemned = false;'), (t) => overBoots(load(t)));
await plant('any pass ends a run of slow boots (a hall measured against itself clears a doubt)', RULES, swap('const ends = numbers.witnessed && lookSamePeriod(rec.slowPeriod, numbers.period);', 'const ends = true;'), (t) => overBoots(load(t)));
await plant('no pass ends a run of slow boots', RULES, swap('const ends = numbers.witnessed && lookSamePeriod(rec.slowPeriod, numbers.period);', 'const ends = false;'), (t) => overBoots(load(t)));
await plant('a thin period condemns on the first boot (five intervals: a display whose rate changed, stamps that are not the display\'s ticks)', RULES, swap('condemned = !(rec.passed || doubt) ||', 'condemned = !rec.passed ||'), (t) => overBoots(load(t)));
await plant('a thin period is never condemned', RULES, swap('condemned = !(rec.passed || doubt) || slow >= LOOK_SLOW_AFTER_PASS;', 'condemned = !doubt && (!rec.passed || slow >= LOOK_SLOW_AFTER_PASS);'), (t) => overBoots(load(t)));
await plant('a thin period shields a hall under the floor', RULES, swap("(numbers.thin && j.why !== 'pace-floor')", 'numbers.thin'), (t) => overBoots(load(t)));
await plant('a report that does not say is taken as thin', RULES, swap('thin: pace?.period?.thin === true', 'thin: pace?.period?.thin !== false'), (t) => overBoots(load(t)));
await plant('the record forgets what the period rested on', RULES, swap('frames: num(pace?.period?.frames), share: num(pace?.period?.share), stageOn: num(pace?.period?.stage), ', ''), (t) => overBoots(load(t)));
await plant('the record keeps the clock\'s word uncut and unread', RULES, swap("clock: typeof pace?.period?.clock === 'string' ? pace.period.clock.slice(0, 8) : null", 'clock: pace?.period?.clock ?? null'), (t) => overBoots(load(t)));
await plant('a report without a verdict is stored', RULES, swap("if (j.verdict === null) return pace?.hall && (rec.fails.fetch + rec.fails.build + rec.fails.timeout > 0 || (rec.verdict === 'old' && rec.why === 'build')) ? { ...rec, fails, ...(rec.verdict === 'old' && rec.why === 'build' ? { verdict: null, why: null } : null) } : null;", "if (j.verdict === null) return { ...rec, verdict: 'old', why: j.why };"), (t) => overBoots(load(t)));
await plant('the stage\'s numbers are not marked', RULES, swap('{ dirty: true, ...part(pace.stage)', '{ ...part(pace.stage)'), (t) => overBoots(load(t)));
await plant('a corrupt record throws', RULES, swap("try { r = typeof raw === 'string' ? JSON.parse(raw) : null; } catch { r = null; }", "r = typeof raw === 'string' ? JSON.parse(raw) : null;"), async (t) => { try { overBoots(load(t)); } catch (e) { throw e instanceof assert.AssertionError ? e : new assert.AssertionError({ message: `threw: ${e.message}` }); } });

await plant('a hidden page\'s timeout is counted (two background-tab boots keep the old room for the app version)', RULES, swap("return cls === 'timeout' && hidden === true ? null : {", 'return {'), (t) => overBoots(load(t)));
await plant('a hidden page forgives every failure', RULES, swap("return cls === 'timeout' && hidden === true ? null : {", 'return hidden === true ? null : {'), (t) => overBoots(load(t)));

// ---- 4a. the hall's own intervals do not outvote the stage's; a period nobody but the hall has shown is no proof -----------
// The leaf's estimator, this file's judge and the record TOGETHER, on the frame's own time stamps (bootOf `stamped`).
// The hole: a cluster counted only with a tenth of ALL intervals, the hall's own 60 to 120 among them, so a hall at two
// periods was read against its own pace whenever the stage had kept the true period for fewer frames than that, and it
// passed with `passed: true`. Now a cluster under the commonest interval counts with five intervals where every interval
// lies between two frame time stamps. What remains is the limit: with fewer than five the page cannot know, the hall is
// shown, and the pass gives no standing.
const dilution = (rules, text = paceText) => {
  const leaf = leafPace(text), j = (facts) => rules.lookJudgePace(facts, true);
  const rep = (n, v) => Array.from({ length: n }, () => v);
  const above = (n, period) => Array.from({ length: n }, (_, i) => (3 + (i % 4)) * period); // the stage's long frames while the leaf loads: three to six whole periods
  const mix = (a, b) => { const all = []; for (let i = 0; i < Math.max(a.length, b.length); i++) { if (i < a.length) all.push(a[i]); if (i < b.length) all.push(b[i]); } return all; }; // the kept frames among the long ones, not in one run
  const P60 = 16.67, P120 = 8.33, T = 1763452800000, M = 60000;
  // (a) a 60 Hz display: a stage of 60 intervals with 12 on the period, then a hall at two periods (91 intervals in its three seconds): 12 of 151
  const a = bootOf(leaf, mix(rep(12, P60), above(48, P60)), rep(130, 33.33), { stamped: true });
  assert.deepEqual([a.period.ms, a.period.clock, a.period.frames, a.period.stage, a.period.witnessed, a.period.thin], [16.67, 'frame', 12, 12, true, true], `(a) the period is the display's, from the stage's twelve, and thin (the tenth of 151 is 16): ${JSON.stringify(a.period)}`);
  assert.deepEqual([a.hall.frames, a.hall.closedBy, a.hall.median], [91, 'time', 33.33], JSON.stringify(a.hall));
  assert.deepEqual(j(a), { verdict: 'old', why: 'pace-median' }, '(a) a hall at every second frame of a 60 Hz display is the old room, however many of its own intervals it brings');
  // (b) a 120 Hz display: a stage of 80 intervals with k on the period, then a hall of 120 at two periods. No handful of loading frames flips the verdict
  for (const k of [5, 15, 20, 40]) {
    const b = bootOf(leaf, mix(rep(k, P120), above(80 - k, P120)), rep(130, 16.67), { stamped: true });
    assert.deepEqual([b.period.ms, b.period.frames, b.period.witnessed, b.period.thin, b.hall.frames, b.hall.closedBy], [8.33, k, true, k < 20, 120, 'frames'], `(b) k = ${k}: ${JSON.stringify(b.period)}`);
    assert.deepEqual(j(b), { verdict: 'old', why: 'pace-median' }, `(b) k = ${k}: the judge reads the hall against the display's period`);
    // the record: under the tenth of the 200 (20) the first boot is doubt and the second in a row the old room; at or over it, the old room at once
    const dv = device(rules);
    dv.pace(b, T);
    assert.deepEqual([dv.rec().verdict, dv.rec().why, dv.rec().slow], k < 20 ? ['hall', 'pace-doubt', 1] : ['old', 'pace-median', 1], `(b) k = ${k}: ${k < 20 ? 'thin: doubt on the first boot' : 'the tenth is held: the old room at once'}`);
    dv.pace(b, T + M);
    assert.deepEqual([dv.rec().verdict, dv.rec().why, dv.rec().slow], ['old', 'pace-median', 2], `(b) k = ${k}: the second such boot in a row is the old room`);
  }
  // ... and FOUR is not a period: fewer than five intervals are not evidence (row d below says what follows)
  assert.equal(bootOf(leaf, mix(rep(4, P120), above(76, P120)), rep(130, 16.67), { stamped: true }).period.ms, 16.67, 'four intervals are not a cluster');
  // the hook's own clock keeps the tenth (a short interval there may be the early half of a late-and-early pair): the same
  // boot without the stamp is read against the hall's own pace, as before; but that period is NOT witnessed
  const byClock = bootOf(leaf, mix(rep(5, P120), above(75, P120)), rep(130, 16.67));
  assert.deepEqual([byClock.period.ms, byClock.period.clock, byClock.period.stage, byClock.period.witnessed], [16.67, 'now', 0, false], JSON.stringify(byClock.period));
  assert.deepEqual(j(byClock), { verdict: 'hall', why: 'pace-ok' });
  // (d) NO EVIDENCE of a shorter period: four stage intervals on the true period, none on the hall's pace. The page cannot
  // know. The rule answers `hall` (no evidence is no verdict against a device: a hall in step behind a busy stage reads
  // just like this), and the pass gives NO standing: `passed` stays false
  const d = bootOf(leaf, mix(rep(4, P60), above(56, P60)), rep(130, 33.33), { stamped: true });
  assert.deepEqual([d.period.ms, d.period.frames, d.period.stage, d.period.witnessed], [33.33, 91, 0, false], `(d) the period is the hall's own pace and nothing else has shown it: ${JSON.stringify(d.period)}`);
  assert.deepEqual(j(d), { verdict: 'hall', why: 'pace-ok' }, '(d) the hall is shown');
  let dev = device(rules);
  dev.pace(d, T);
  assert.deepEqual([dev.rec().verdict, dev.rec().why, dev.rec().passed, dev.rec().pace.witnessed, dev.rec().pace.period], ['hall', 'pace-ok', false, false, 33.33], '(d) the record: the hall, and no standing from a period only the hall has shown');
  assert.deepEqual(dev.boot(T + M), out('default', 'hall', 'stage', 'base', 'pass-verdict'), '(d) the next boot shows the hall and measures again');
  const a20 = bootOf(leaf, mix(rep(20, P60), above(40, P60)), rep(130, 33.33), { stamped: true }); // as (a), with 20 of the 151 on the period: the tenth (16) is held
  assert.deepEqual([a20.period.ms, a20.period.frames, a20.period.thin], [16.67, 20, false], JSON.stringify(a20.period));
  dev.pace(a20, T + M);
  assert.deepEqual([dev.rec().verdict, dev.rec().why, dev.rec().slow, dev.rec().passed], ['old', 'pace-median', 1, false], '(d) the first boot that FINDS the display\'s period on a tenth of its intervals decides at once: no doubt is owed to a pass without standing');
  // ... and where it is found on fewer (a: twelve of 151) the first such boot is doubt, the second in a row decides
  dev = device(rules); dev.pace(d, T); dev.pace(a, T + M);
  assert.deepEqual([dev.rec().verdict, dev.rec().why, dev.rec().slow, dev.rec().passed], ['hall', 'pace-doubt', 1, false], '(a) after a pass without standing: a thin period is doubt');
  dev.pace(a, T + 2 * M);
  assert.deepEqual([dev.rec().verdict, dev.rec().why, dev.rec().slow, dev.rec().passed], ['old', 'pace-median', 2, false], '(a) the second such boot in a row: the old room');
  // (e) TWO THINGS THAT ARE NOT A SHORTER PERIOD and give the same five intervals as a real one kept for a handful of
  // frames: a display whose rate changed during the boot (five intervals at 8.33 ms, then everything in step at
  // 16.67 ms), and an engine whose frame time stamps are not the display's ticks (five early halves of late-and-early
  // pairs between stamps, inside 15 % of each other, under a hall in step with a 16.7 ms display). The judge reads the
  // hall against the handful, as it must for a real one; the record does not condemn on ONE such boot
  const drift = bootOf(leaf, [...rep(5, P120), ...rep(55, P60)], rep(130, P60), { stamped: true });
  const early = [8.0, 8.3, 8.5, 8.7, 9.0], halves = early.flatMap((s) => [Math.round((2 * 16.7 - s) * 10) / 10, s]);
  const jitter = bootOf(leaf, rep(60, 16.7), [...rep(10, 16.7), ...halves, ...rep(110, 16.7)], { stamped: true });
  for (const [name, boot, ms] of [['a display whose rate changed during the boot', drift, 8.33], ['five early halves between stamps on a 16.7 ms display', jitter, 8.5]]) {
    assert.deepEqual([boot.period.ms, boot.period.frames, boot.period.thin, boot.period.clock, boot.hall.frames], [ms, 5, true, 'frame', 120], `${name}: ${JSON.stringify(boot.period)}`);
    assert.deepEqual(j(boot), { verdict: 'old', why: 'pace-median' }, `${name}: the judge`);
    const dv = device(rules);
    dv.pace(boot, T);
    assert.deepEqual([dv.rec().verdict, dv.rec().why, dv.rec().slow, dv.rec().passed, dv.rec().pace.thin, dv.rec().pace.frames, dv.rec().pace.clock], ['hall', 'pace-doubt', 1, false, true, 5, 'frame'], `${name}: the first boot is doubt, the hall stays, and the record says the period rested on five intervals`);
    assert.deepEqual(dv.boot(T + M), out('default', 'hall', 'stage', 'base', 'pass-verdict'), `${name}: the next boot shows the hall`);
    dv.pace(d, T + M); // a pass between, on a period only the hall has shown (row d): no witness
    assert.deepEqual([dv.rec().verdict, dv.rec().why, dv.rec().slow, dv.rec().passed], ['hall', 'pace-ok', 1, false], `${name}: a pass without a witness does not end the run`);
    dv.pace(boot, T + 2 * M);
    assert.deepEqual([dv.rec().verdict, dv.rec().why, dv.rec().slow], ['old', 'pace-median', 2], `${name}: the next such boot is the second of the run and stores the old room`);
    assert.deepEqual(dv.boot(T + 3 * M), light('default'));
    // ... and with a WITNESSED pass between them (row w below: a stage that stood on its period) each is the first again
    const dw = device(rules);
    dw.pace(boot, T); dw.pace(bootOf(leaf, rep(60, 33.33), rep(130, 33.33), { stamped: true }), T + M);
    assert.deepEqual([dw.rec().verdict, dw.rec().why, dw.rec().slow, dw.rec().passed], ['hall', 'pace-ok', 0, true], `${name}: a witnessed pass ends the run`);
    dw.pace(boot, T + 2 * M);
    assert.deepEqual([dw.rec().verdict, dw.rec().why, dw.rec().slow], ['hall', 'pace-doubt', 1], `${name}: after a witnessed pass it is the first again`);
  }
  // a WITNESSED pass gives the standing: the stage itself stood on the hall's pace (a display, or a browser, at 30 Hz)
  const w = bootOf(leaf, rep(60, 33.33), rep(130, 33.33), { stamped: true });
  assert.deepEqual([w.period.ms, w.period.stage, w.period.witnessed], [33.33, 60, true]);
  dev = device(rules);
  dev.pace(w, T);
  assert.deepEqual([dev.rec().verdict, dev.rec().passed, dev.rec().pace.witnessed], ['hall', true, true], 'a pass on a witnessed period: the standing');
  dev.pace(a, T + M);
  assert.deepEqual([dev.rec().verdict, dev.rec().why, dev.rec().slow, dev.rec().passed], ['hall', 'pace-doubt', 1, true], 'so ONE slow boot after it is doubt, as before');
  dev.pace(d, T + 2 * M);
  assert.deepEqual([dev.rec().verdict, dev.rec().why, dev.rec().slow, dev.rec().passed], ['hall', 'pace-ok', 1, true], 'a standing once given is kept through a pass without a witness, and so is the slow run before it');
  // a report that does not say (a leaf of another build): no standing either. Only the leaf's own `true` gives it
  for (const said of [undefined, null, 'yes', 1, false]) {
    dev = device(rules);
    dev.pace({ ...w, period: { ...w.period, witnessed: said } }, T);
    assert.deepEqual([dev.rec().verdict, dev.rec().passed, dev.rec().pace.witnessed], ['hall', false, false], `witnessed ${String(said)}`);
  }
};
await ok('the hall\'s own intervals do not outvote the stage\'s (the frame\'s own time stamps): a stage with 12 of 151 intervals on a 60 Hz period, or 5 / 15 / 20 / 40 of 200 on a 120 Hz period, under a hall at two periods is condemned: at once where the period holds a tenth of all intervals (20, 40), on the second boot in a row where it is thin (12, 5, 15), as are a display whose rate changed during the boot and five early halves between stamps; four are no evidence, the hall is shown and the pass gives no standing; a witnessed pass does; the hook\'s own clock keeps the tenth', () => dilution(R));
await plant('the leaf never says that a period is thin', paceText, swap('thin: j - i < need', 'thin: false'), (text) => dilution(R, text));
await plant('the leaf calls every period thin (a period on a tenth of all intervals no longer decides at once)', paceText, swap('thin: j - i < need', 'thin: true'), (text) => dilution(R, text));
await plant('a thin period condemns on the first boot (the leaf\'s own five intervals through the record)', RULES, swap('condemned = !(rec.passed || doubt) ||', 'condemned = !rec.passed ||'), (t) => dilution(load(t)));
await plant('the tenth of all is asked of every cluster again (the hall outvotes the stage)', paceText, swap('(exact === true && v[j - 1] < common ? PACE_CLUSTER_MIN : need)', '(need)'), (text) => dilution(R, text));
await plant('five intervals make a period on the hook\'s own clock too', paceText, swap('const exact = stamped > 0 && clocked === 0;', 'const exact = true;'), (text) => dilution(R, text));
await plant('every period is called witnessed', paceText, swap('witnessed: seen >= PACE_CLUSTER_MIN', 'witnessed: true'), (text) => dilution(R, text));
await plant('the witness counts the hall\'s own intervals', paceText, swap('stageAll.filter((x) => x >= period.ms / PACE_CLUSTER_WIDTH', 'stageAll.concat(sets.hall).filter((x) => x >= period.ms / PACE_CLUSTER_WIDTH'), (text) => dilution(R, text));
await plant('every pass gives the standing (a hall measured against itself has "passed")', RULES, swap('passed: rec.passed || numbers.witnessed', 'passed: true'), (t) => dilution(load(t)));
await plant('a standing is lost at the next pass without a witness', RULES, swap('passed: rec.passed || numbers.witnessed', 'passed: numbers.witnessed'), (t) => dilution(load(t)));
await plant('any pass ends a run of slow boots (the leaf\'s own reports through the record)', RULES, swap('const ends = numbers.witnessed && lookSamePeriod(rec.slowPeriod, numbers.period);', 'const ends = true;'), (t) => dilution(load(t)));
await plant('a report that does not say is taken as witnessed', RULES, swap('witnessed: pace?.period?.witnessed === true', 'witnessed: pace?.period?.witnessed !== false'), (t) => dilution(load(t)));

// ---- 4b. a player's way out of a wrong `old` verdict: choosing Tournament anew ---------------------------------------------
const anewRules = (rules) => {
  assert.deepEqual([...rules.LOOK_ANEW_WHYS], ['pace-floor', 'pace-median', 'pace-over', 'pace-p95', 'pace-stall', 'timeout'], 'what a player may clear: a pace verdict (a stall\'s among them), a timeout verdict, nothing else');
  // a slow boot under load condemned the device; the player chooses Tournament anew; the next boot measures again
  let d = device(rules);
  d.pace(pace(SLOW), T0);
  assert.equal(d.boot(T0 + MIN).why, 'light-new');
  const before = d.rec();
  const cleared = d.anew(T0 + 2 * MIN);
  assert.deepEqual(cleared, { ...before, verdict: null, why: 'anew', at: T0 + 2 * MIN, slow: 0, slowPeriod: null, fails: { fetch: 0, build: 0, timeout: 0 } }, 'the cleared record: no verdict, why anew, no slow run (and no period of one), no failure counts; its history (passed, the numbers, the reason) kept');
  assert.deepEqual([cleared.passed, cleared.pace.hall.median, cleared.app], [false, 33.33, APP]);
  assert.deepEqual(d.boot(T0 + 3 * MIN), out('default', 'hall', 'stage', 'base', 'pass-anew'), 'the next boot shows the hall and measures again');
  assert.equal(d.anew(T0 + 3 * MIN), null, 'nothing left to clear: a second choice writes nothing');
  d.pace(pace(FAST), T0 + 4 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().passed], ['hall', 'pace-ok', true], 'a fast boot then stores the hall');
  // ... and a device that is slow again is condemned again at once (it never passed): the way out is not a way around
  d = device(rules); d.pace(pace(SLOW), T0); d.anew(T0 + MIN); d.pace(pace(SLOW), T0 + 2 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow], ['old', 'pace-median', 1]);
  // a device that had passed keeps that: after the way out it again takes two slow boots in a row
  d = device(rules); d.pace(pace(FAST), T0); d.pace(pace(SLOW), T0 + MIN); d.pace(pace(SLOW), T0 + 2 * MIN);
  assert.equal(d.rec().verdict, 'old'); d.anew(T0 + 3 * MIN);
  assert.deepEqual([d.rec().passed, d.rec().slow], [true, 0]); d.pace(pace(SLOW), T0 + 4 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why], ['hall', 'pace-doubt']);
  // every pace code and the timeout are cleared; a timeout's count goes to zero (two tries again)
  for (const hall of [{ median: 50, p95: 70, over: 1 }, { median: PERIOD * 2, p95: PERIOD * 2.2, over: 0.9 }, { over: 0.3, p95: PERIOD * 2 }, { over: 0.06, p95: PERIOD * 4 }]) {
    d = device(rules); d.pace(pace({ hall }), T0);
    assert.ok(/^pace-(floor|median|over|p95)$/.test(d.rec().why) && d.rec().verdict === 'old');
    assert.equal(d.anew(T0 + MIN).verdict, null, `a ${d.rec().why} verdict is cleared`); assert.equal(d.boot(T0 + 2 * MIN).why, 'pass-anew');
  }
  d = device(rules); d.failed('timeout', T0); d.failed('timeout: x', T0 + MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why], ['old', 'timeout']); d.anew(T0 + 2 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().fails, d.rec().reason], [null, 'anew', { fetch: 0, build: 0, timeout: 0 }, 'timeout: x']);
  d.failed('timeout', T0 + 3 * MIN);
  assert.equal(d.rec().verdict, null, 'after the way out a timeout is again the first of two');
  // NEVER a build failure's (it would fail again), NEVER a test launcher's pin, and nothing that is not an old verdict
  d = device(rules); d.failed('room: x', T0);
  assert.deepEqual([d.rec().verdict, d.rec().why], ['old', 'build']);
  assert.equal(d.anew(T0 + MIN), null, 'a build verdict stays'); assert.equal(d.boot(T0 + 2 * MIN).why, 'verdict-old');
  for (const prev of [{ ...OLD(), why: 'pin' }, { ...OLD(), why: 'build' }, { ...OLD(), why: 'pinned' }, { ...OLD(), why: null }, { ...OLD(), why: 'anew' }, { ...OLD(), verdict: 'hall', why: 'pace-ok' }, { ...OLD(), verdict: 'hall', why: 'pace-doubt' },
    { ...OLD(), verdict: null, why: 'pace-median' }, rules.lookFresh(APP), null, undefined]) {
    assert.equal(rules.lookAnew(prev, T0), null, `not cleared: ${JSON.stringify(prev)}`);
  }
  assert.equal(rules.lookAnew(rules.lookRecord(JSON.stringify(OLD('another version')), APP), T0), null, 'a record of another app version is no record: nothing to clear');
};
await ok('a player\'s way out of a wrong old verdict (the rule): a pace or timeout verdict is cleared, the next boot measures again; a build verdict and a pin stay', () => anewRules(R));
await plant('the way out clears a test launcher\'s pin', RULES, swap("['pace-floor', 'pace-median', 'pace-over', 'pace-p95', 'pace-stall', 'timeout']", "['pace-floor', 'pace-median', 'pace-over', 'pace-p95', 'pace-stall', 'timeout', 'pin']"), (t) => anewRules(load(t)));
await plant('the way out clears a build failure', RULES, swap("['pace-floor', 'pace-median', 'pace-over', 'pace-p95', 'pace-stall', 'timeout']", "['pace-floor', 'pace-median', 'pace-over', 'pace-p95', 'pace-stall', 'timeout', 'build']"), (t) => anewRules(load(t)));
await plant('the way out forgets the timeout', RULES, swap("'pace-stall', 'timeout']", "'pace-stall']"), (t) => anewRules(load(t)));
await plant('the way out clears any old verdict', RULES, swap("if (prev?.verdict !== 'old' || !LOOK_ANEW_WHYS.includes(prev.why)) return null;", "if (prev?.verdict !== 'old') return null;"), (t) => anewRules(load(t)));
await plant('the way out keeps the failure counts and the slow run', RULES, swap("{ ...prev, verdict: null, why: 'anew', at: now, slow: 0, slowPeriod: null, fails: { fetch: 0, build: 0, timeout: 0 } }", "{ ...prev, verdict: null, why: 'anew', at: now }"), (t) => anewRules(load(t)));
await plant('the way out erases that the device had passed', RULES, swap("{ ...prev, verdict: null, why: 'anew', at: now, slow: 0,", "{ ...prev, passed: false, verdict: null, why: 'anew', at: now, slow: 0,"), (t) => anewRules(load(t)));
await plant('the boot after the way out does not say so', RULES, swap("(rec?.why === 'anew' ? 'pass-anew' : 'pass-new')", "'pass-new'"), (t) => anewRules(load(t)));
// ---- 4c. THE CHAIN (step 2): the standard hall, the light hall, the old room ---------------------------------------------
// The record's own fields are the verdict on the standard hall, to the letter of step 1; its member `lite` holds the same
// fields for the light hall. An `old` on the standard hall by a pace or a timeout leads to the light hall (the stage
// flow, `rung: 'lite'`), judged by the same rule on its own fields; `lite.verdict` `old` is the old room.
// STEP1_OLD: what step 1 stores after ONE slow boot of a device that never passed, byte for byte (the rows below hold
// the rules to it). STEP1_LOOK_RECORD: step 1's reader, frozen as text (main c44ca683, lines 739 to 749).
const STEP1_OLD = '{"v":1,"app":"0.1.0+kernel|htmlid|1","verdict":"old","why":"pace-median","at":1763452809000,"passed":false,"slow":1,"fails":{"fetch":0,"build":0,"timeout":0},"failAt":null,"reason":null,"pace":{"period":16.67,"clock":"frame","frames":40,"share":0.6,"stageOn":40,"thin":false,"witnessed":true,"how":"shortest stable interval","hall":{"frames":120,"median":33.33,"p95":40,"over":0.93,"closedBy":"frames"},"stage":{"dirty":true,"frames":200,"median":180,"p95":900,"over":0.95,"before":{"frames":0,"median":null,"p95":null,"over":null}},"hidden":0}}';
const STEP1_LOOK_RECORD = `function lookRecord(raw, app) {
    let r = null;
    try { r = typeof raw === 'string' ? JSON.parse(raw) : null; } catch { r = null; }
    if (!r || typeof r !== 'object' || Array.isArray(r) || r.v !== 1 || typeof app !== 'string' || r.app !== app) return null;
    const count = (x) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0), fails = r.fails && typeof r.fails === 'object' ? r.fails : {};
    return { v: 1, app, verdict: r.verdict === 'hall' || r.verdict === 'old' ? r.verdict : null, why: typeof r.why === 'string' ? r.why : null,
      at: Number.isFinite(r.at) ? r.at : null, passed: r.passed === true, slow: count(r.slow),
      fails: { fetch: count(fails.fetch), build: count(fails.build), timeout: count(fails.timeout) },
      failAt: Number.isFinite(r.failAt) ? r.failAt : null, reason: typeof r.reason === 'string' ? r.reason : null,
      pace: r.pace && typeof r.pace === 'object' ? r.pace : null };
  }`;
const step1Record = new Function(`${STEP1_LOOK_RECORD}\nreturn lookRecord;`)();
const chain = (rules) => {
  const lite = (over = {}) => ({ ...rules.lookFreshRung(), ...over });
  const top = (why, extra = {}) => ({ ...OLD(), why, ...extra });
  const WAIT = rules.LOOK_FETCH_WAIT_MS, twice = { fetch: 2, build: 0, timeout: 0 };
  // (a) what a boot shows, by the record
  for (const why of rules.LOOK_ANEW_WHYS) {
    want(rules, '', { record: top(why) }, light('default'), { stored: 1, facts: 1, record: 1 }, `old by ${why}, the light hall not tried`);
    want(rules, '', { record: top(why, { lite: lite({ verdict: 'hall', why: 'pace-ok', passed: true }) }) }, light('default', 'light-verdict'), null, `old by ${why}, the light hall passed`);
    want(rules, '', { record: top(why, { lite: lite({ verdict: 'hall', why: 'pace-doubt', slow: 1 }) }) }, light('default', 'light-verdict'), null, `old by ${why}, the light hall in doubt`);
    for (const fails of [{ fetch: 1, build: 0, timeout: 0 }, { fetch: 0, build: 0, timeout: 1 }]) want(rules, '', { record: top(why, { lite: lite({ fails, failAt: 5 }) }) }, light('default', 'light-retry'), null, `old by ${why}, the light hall failed once`);
    for (const lw of [...rules.LOOK_ANEW_WHYS, 'build']) want(rules, '', { record: top(why, { lite: lite({ verdict: 'old', why: lw }) }) }, out('default', 'old', 'none', 'base', 'verdict-old'), { stored: 1, facts: 1, record: 1 }, `old by ${why}, the light hall old by ${lw}: the old room`);
  }
  // a pin and a build failure have no lighter rung, whatever `lite` holds
  for (const why of ['pin', 'build', 'pinned', '', null]) for (const l of [undefined, lite({ verdict: 'hall', why: 'pace-ok' }), lite({ verdict: 'old', why: 'pace-median' })]) {
    assert.deepEqual(decide(rules, '', { record: top(why, l ? { lite: l } : {}) }).d, out('default', 'old', 'none', 'base', why === 'pin' ? 'verdict-pin' : 'verdict-old'), `old by ${String(why)}: the old room on every rung`);
  }
  // a hall verdict, or none, on the standard hall: the standard hall, whatever `lite` holds
  for (const l of [lite({ verdict: 'old', why: 'pace-median' }), lite({ verdict: 'hall', why: 'pace-ok' })]) {
    assert.deepEqual(decide(rules, '', { record: { ...HALL_REC, lite: l } }).d, out('default', 'hall', 'stage', 'base', 'pass-verdict'));
    assert.deepEqual(decide(rules, '', { record: { ...rules.lookFresh(APP), lite: l } }).d, out('default', 'hall', 'stage', 'base', 'pass-new'));
  }
  // the decision's tier stays the device's own; a lite DEVICE keeps the old room and reads no record, as before
  assert.deepEqual(decide(rules, 'clubtier=high', { record: top('pace-median') }).d, light('default', 'light-new', 'high'));
  want(rules, '', { facts: LITE, record: top('pace-median') }, out('default', 'old', 'none', 'lite', 'tier-lite'), { stored: 1, facts: 1, record: 0 });
  // every row that reaches Tournament on a real-user boot takes the chain; no other row does
  assert.deepEqual(decide(rules, 'look=tournament', { record: top('pace-median') }).d, light('url:tournament'));
  for (const stored of ['tournament', 'arena']) assert.deepEqual(decide(rules, '', { stored, record: top('timeout') }).d, light(`stored:${stored}`));
  for (const [query, o] of [['look=arena', {}], ['look=club', {}], ['look=green', {}], ['look=sp', {}], ['look=tournament', { scripted: true }], ['', { scripted: true }], ['', { stored: 'green' }], ['', { stored: 'club' }]]) {
    assert.equal('rung' in decide(rules, query, { ...o, record: top('pace-median') }).d, false, `?${query}: no light rung`);
  }
  assert.equal('rung' in decide(rules, '', {}).d, false, 'the standard hall\'s decision has no `rung` member');
  assert.deepEqual(decide(rules, '', { net: OFF, record: top('pace-median') }).d, out('default', 'old', 'none', 'base', 'offline'), 'offline over http(s): the old room before the record, as on the standard rung');
  // (b) the fetch wait is read on the rung that is asked for
  assert.deepEqual(decide(rules, '', { now: T0 + MIN, record: top('pace-median', { lite: lite({ fails: twice, failAt: T0 }) }) }).d, out('default', 'old', 'none', 'base', 'fetch-wait'), 'two failed fetches of the light hall: the old room for the hour');
  assert.deepEqual(decide(rules, '', { now: T0 + WAIT, record: top('pace-median', { lite: lite({ fails: twice, failAt: T0 }) }) }).d, light('default', 'light-retry'), 'then one try more of the light hall');
  assert.deepEqual(decide(rules, '', { now: T0 + MIN, record: top('pace-median', { fails: twice, failAt: T0 }) }).d, light('default'), 'the standard hall\'s own failed fetches do not hold the light hall off');
  assert.deepEqual(decide(rules, '', { now: T0 + MIN, record: { ...HALL_REC, lite: lite({ fails: twice, failAt: T0 }) } }).d, out('default', 'hall', 'stage', 'base', 'pass-verdict'), 'and the light hall\'s do not hold the standard hall off');
  // (c) over boots: one slow boot does the same thing at each rung
  let d = device(rules);
  assert.equal(d.boot(T0).why, 'pass-new'); d.pace(pace(SLOW), T0 + 9000);
  assert.equal(d.raw, STEP1_OLD.replace('"slow":1,', '"slow":1,"slowPeriod":16.67,'), 'the standard rung\'s record is written to the letter of step 1 but for ONE member: the period of its slow run (`slowPeriod`)');
  assert.deepEqual(step1Record(d.raw, APP), step1Record(STEP1_OLD, APP), '... which step 1\'s reader does not read: to it the record is its own, field by field');
  assert.deepEqual(d.boot(T0 + MIN), light('default'), 'boot 2: the light hall, by the stage flow');
  const topWas = d.rec();
  d.pace(pace({ ...FAST, tier: 'lite' }), T0 + MIN + 9000);
  let r = d.rec();
  assert.deepEqual([{ ...r, lite: null }, r.lite?.verdict, r.lite?.why, r.lite?.at, r.lite?.passed, r.lite?.slow, r.lite?.pace?.hall?.median], [{ ...topWas, lite: null }, 'hall', 'pace-ok', T0 + MIN + 9000, true, 0, 16.83], 'the light hall\'s pass is booked under `lite`; the standard hall\'s fields stand as they were');
  for (const now of [T0 + 2 * MIN, T0 + 400 * 24 * 60 * MIN]) assert.deepEqual(d.boot(now), light('default', 'light-verdict'), 'boot 3 and every later one: the light hall; the standard hall is not tried again by itself');
  d.pace(pace({ ...SLOW, tier: 'lite' }), T0 + 3 * MIN);
  assert.deepEqual([d.rec().lite?.verdict, d.rec().lite?.why, d.rec().lite?.slow, d.boot(T0 + 4 * MIN).why], ['hall', 'pace-doubt', 1, 'light-verdict'], 'the light hall with standing: one slow boot is doubt');
  d.pace(pace({ ...SLOW, tier: 'lite' }), T0 + 4 * MIN);
  assert.deepEqual([d.rec().lite?.verdict, d.rec().lite?.why, d.rec().lite?.slow], ['old', 'pace-median', 2], 'the second in a row: the light hall is condemned');
  assert.deepEqual({ ...d.rec(), lite: null }, { ...topWas, lite: null }, 'the standard hall\'s fields did not move through any of it');
  for (const now of [T0 + 5 * MIN, T0 + 400 * 24 * 60 * MIN]) assert.deepEqual(d.boot(now), out('default', 'old', 'none', 'base', 'verdict-old'), 'condemned on both rungs: the old room, no leaf asked');
  // THE LIGHT HALL STARTS WITHOUT STANDING: a pass on the standard hall says nothing of a device that was then condemned there
  d = device(rules); d.pace(pace(FAST), T0); d.pace(pace(SLOW), T0 + MIN); d.pace(pace(SLOW), T0 + 2 * MIN);
  assert.deepEqual([d.rec().verdict, d.rec().passed, d.boot(T0 + 3 * MIN).why], ['old', true, 'light-new']);
  d.pace(pace(SLOW), T0 + 3 * MIN);
  assert.deepEqual([d.rec().lite?.verdict, d.rec().lite?.why, d.rec().lite?.passed, d.rec().lite?.slow], ['old', 'pace-median', false, 1], 'one slow boot of the light hall on a device that never passed THERE: the old room at once');
  // a thin period at the light rung: doubt, then the old room; the floor condemns at once; no verdict stores nothing
  d = device(rules); d.pace(pace(SLOW), T0); d.boot(T0 + MIN); d.pace(pace({ ...SLOW, thin: true }), T0 + MIN);
  assert.deepEqual([d.rec().lite?.verdict, d.rec().lite?.why], ['hall', 'pace-doubt']); d.boot(T0 + 2 * MIN); d.pace(pace({ ...SLOW, thin: true }), T0 + 2 * MIN);
  assert.deepEqual([d.rec().lite?.verdict, d.rec().lite?.why, d.rec().lite?.slow], ['old', 'pace-median', 2]);
  d = device(rules); d.pace(pace(SLOW), T0); d.boot(T0 + MIN); d.pace(pace({ hall: { median: 50, p95: 70, over: 1 }, thin: true }), T0 + MIN);
  assert.deepEqual([d.rec().lite?.verdict, d.rec().lite?.why], ['old', 'pace-floor']);
  d = device(rules); d.pace(pace(SLOW), T0); d.boot(T0 + MIN); const w0 = d.writes;
  assert.equal(d.pace(pace({ ...FAST, hidden: 3 }), T0 + MIN), null); assert.deepEqual([d.writes, 'lite' in d.rec()], [w0, false], 'no verdict at the light rung: nothing stored');
  // two timeouts on the standard rung lead to the light hall as well (it builds less); two more there are the old room
  d = device(rules); d.failed('timeout', T0); d.boot(T0 + MIN); d.failed('timeout: x', T0 + MIN);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.boot(T0 + 2 * MIN)], ['old', 'timeout', light('default')]);
  d.failed('timeout', T0 + 2 * MIN);
  assert.deepEqual([d.rec().lite?.verdict, d.rec().lite?.fails, d.rec().fails.timeout, d.boot(T0 + 3 * MIN)], [null, { fetch: 0, build: 0, timeout: 1 }, 2, light('default', 'light-retry')], 'a timeout of the light hall is counted on its own fields');
  d.failed('timeout: y', T0 + 3 * MIN);
  assert.deepEqual([d.rec().lite?.verdict, d.rec().lite?.why, d.boot(T0 + 4 * MIN).why], ['old', 'timeout', 'verdict-old']);
  d = device(rules); d.pace(pace(SLOW), T0); d.boot(T0 + MIN);
  assert.equal(d.failed('timeout', T0 + MIN, true), null, 'a hidden page\'s timeout is not counted at the light rung either');
  // a failed fetch of the light hall: never a verdict; the hour's hold after two in a row, on that rung
  d = device(rules); d.pace(pace(SLOW), T0); d.boot(T0 + MIN); d.failed('import', T0 + MIN); assert.equal(d.boot(T0 + 2 * MIN).why, 'light-retry'); d.failed('assets: x', T0 + 2 * MIN);
  assert.deepEqual([d.rec().lite?.verdict, d.rec().lite?.fails?.fetch, d.boot(T0 + 3 * MIN), d.boot(T0 + 2 * MIN + WAIT)], [null, 2, out('default', 'old', 'none', 'base', 'fetch-wait'), light('default', 'light-retry')]);
  // a build failure of the light hall: `lite` old by build, the old room; of the STANDARD hall: no lighter rung (the same code builds both)
  d = device(rules); d.pace(pace(SLOW), T0); d.boot(T0 + MIN); d.failed('room: x', T0 + MIN);
  assert.deepEqual([d.rec().lite?.verdict, d.rec().lite?.why, d.rec().verdict, d.rec().why, d.boot(T0 + 2 * MIN).why], ['old', 'build', 'old', 'pace-median', 'verdict-old']);
  d = device(rules); d.failed('room: x', T0);
  assert.deepEqual(d.boot(T0 + MIN), out('default', 'old', 'none', 'base', 'verdict-old'));
  // a mismatch (the app and the leaf are of two versions) stores nothing, on either rung, whatever is stored
  for (const rung of [undefined, 'base', 'lite']) for (const prev of [null, rules.lookFresh(APP), OLD(), OLD2()]) {
    assert.equal(rules.lookAfterFailed(prev, 'mismatch: the leaf speaks stage protocol 3, the app 2', APP, T0, false, rung), null, `a mismatch stores nothing (rung ${rung})`);
  }
  // (d) the way out: Tournament chosen anew drops the light hall's record with the standard hall's verdict
  d = device(rules); d.pace(pace(SLOW), T0); d.boot(T0 + MIN); d.pace(pace(SLOW), T0 + MIN);
  assert.equal(d.boot(T0 + 2 * MIN).why, 'verdict-old');
  const cleared = d.anew(T0 + 3 * MIN);
  assert.deepEqual(['lite' in cleared, cleared.verdict, cleared.why, 'lite' in d.rec()], [false, null, 'anew', false], 'the cleared record holds no `lite`');
  assert.deepEqual(d.boot(T0 + 4 * MIN), out('default', 'hall', 'stage', 'base', 'pass-anew'), 'the next boot is the STANDARD hall, measured again');
  d.pace(pace(SLOW), T0 + 4 * MIN);
  assert.deepEqual(d.boot(T0 + 5 * MIN), light('default'), 'slow again: the light hall follows, tried anew (not the old room by a record of before)');
  d = device(rules); d.pace(pace(SLOW), T0); d.boot(T0 + MIN); d.pace(pace(FAST), T0 + MIN);
  assert.equal(d.anew(T0 + 2 * MIN).why, 'anew'); assert.deepEqual(['lite' in d.rec(), d.boot(T0 + 3 * MIN).why], [false, 'pass-anew'], 'from the light hall too: the standard hall again');
  assert.equal(rules.lookAnew({ ...HALL_REC, lite: lite({ verdict: 'old', why: 'pace-median' }) }, T0), null, 'a `lite` member alone is nothing to clear');
  for (const why of ['build', 'pin']) assert.equal(rules.lookAnew(top(why, { lite: lite({ verdict: 'old', why: 'pace-median' }) }), T0), null, `an old by ${why} stays, with its member`);
  // (d2) AFTER THE WAY OUT the page may still show the light hall: its late report, or its late failure, stores nothing.
  // The light hall's row is written only under a standard-hall verdict that leads to it.
  const anewed = rules.lookAnew(top('pace-median', { lite: lite({ verdict: 'hall', why: 'pace-ok', passed: true }) }), T0);
  assert.deepEqual([anewed.verdict, anewed.why, 'lite' in anewed], [null, 'anew', false]);
  assert.equal(rules.lookAfterPace(anewed, pace({ ...SLOW, tier: 'lite' }), APP, T0 + 9000, true, 'lite'), null, 'a late report of the light hall after the way out stores nothing');
  assert.equal(rules.lookAfterFailed(anewed, 'timeout', APP, T0 + 9000, false, 'lite'), null, 'a late failure of the light hall after the way out stores nothing');
  for (const prev of [null, rules.lookFresh(APP), HALL_REC, top('build'), top('pin')]) {
    assert.equal(rules.lookAfterPace(prev, pace({ ...FAST, tier: 'lite' }), APP, T0, true, 'lite'), null, `no light-hall row under a standard hall that does not lead to it (${prev?.verdict} ${prev?.why})`);
    assert.equal(rules.lookAfterFailed(prev, 'room: x', APP, T0, false, 'lite'), null, `no light-hall failure either (${prev?.verdict} ${prev?.why})`);
  }
  assert.equal(rules.lookAfterPace(anewed, pace(SLOW), APP, T0 + 9000, true)?.verdict, 'old', 'the standard hall\'s own writer is not held by it');
  for (const why of rules.LOOK_ANEW_WHYS) assert.equal(rules.lookAfterPace(top(why), pace({ ...FAST, tier: 'lite' }), APP, T0, true, 'lite')?.lite?.verdict, 'hall', `under an old by ${why} the light hall's report is booked`);
  // (e) THE RETURNING VISITOR: a step-1 record of a pace-condemned device, byte for byte, is the light hall's row as it stands; and back
  assert.deepEqual(decide(rules, '', { record: STEP1_OLD }).d, light('default'), 'a step-1 record: the light hall, nothing migrated, nothing cleared');
  assert.deepEqual(rules.lookRecord(STEP1_OLD, APP), { ...step1Record(STEP1_OLD, APP), slowPeriod: null }, 'a step-1 record is read to the same fields; its slow run holds no period');
  const back = step1Record(JSON.stringify(top('pace-median', { lite: lite({ verdict: 'hall', why: 'pace-ok', passed: true, at: 9 }) })), APP);
  assert.deepEqual([back.verdict, back.why, 'lite' in back], ['old', 'pace-median', false], 'a step-1 app that meets a step-2 record reads the standard hall\'s fields alone: the old room, as it did');
  assert.deepEqual(decide(rules, '', { record: JSON.stringify(back) }).d, light('default'), 'and if it rewrites the record, `lite` is gone: not tried');
  // the member is read field by field like the record; junk is no member
  const odd = rules.lookRecord(JSON.stringify({ ...OLD(), lite: { verdict: 'maybe', why: 7, at: 'x', passed: 'yes', slow: -3, fails: { fetch: '2', build: 1.9, timeout: null }, failAt: {}, reason: 9, pace: 'p' } }), APP);
  assert.deepEqual(odd.lite, { ...rules.lookFreshRung(), fails: { fetch: 0, build: 1, timeout: 0 } });
  for (const junk of [null, 5, 'x', [], true]) assert.equal('lite' in rules.lookRecord(JSON.stringify({ ...OLD(), lite: junk }), APP), false, `lite ${JSON.stringify(junk)}: no member`);
  assert.deepEqual(['lite', 'base', 'high', undefined, 'ultra', null, ''].map(rules.lookRungOf), ['lite', 'base', 'base', null, null, null, null], 'the rung of a built tier');
  // the frame period the standard hall was found too slow on (handed with the light tier: the pixel cap is for that display):
  // the period of the pace report behind a standard rung's pace `old`, WHERE THAT PERIOD IS A DISPLAY'S (witnessed, not thin,
  // from PERIOD_MIN_MS to FLOOR_MS: the rule a run of slow boots keeps its period by). Nothing else is handed
  const seen = (period, more = {}) => ({ period, witnessed: true, thin: false, ...more }), oldBy = (why, pace) => ({ ...rules.lookFreshRung(), verdict: 'old', why, pace });
  const MIN_P = rules.LOOK_PACE.PERIOD_MIN_MS, FLOOR = rules.LOOK_PACE.FLOOR_MS;
  // (1) handed: a witnessed period in the range, under every pace why
  assert.deepEqual(rules.LOOK_PACE_WHYS.map((why) => rules.lookOldPeriod(oldBy(why, seen(8.2)))), rules.LOOK_PACE_WHYS.map(() => 8.2), 'a pace old on a witnessed period hands it, whatever the pace why');
  assert.deepEqual([seen(16.67), seen(MIN_P), seen(FLOOR), seen(8.2, { thin: undefined }), seen(8.2, { clock: 'frame', frames: 40 })].map((p) => rules.lookOldPeriod(oldBy('pace-median', p))), [16.67, MIN_P, FLOOR, 8.2, 8.2],
    'the ends of the range are in it; a record without the member `thin` is not thin');
  // (2) NOT handed: a period that is no display's
  const notOne = [['nobody but the slow hall showed (not witnessed)', seen(16.67, { witnessed: false })], ['of a record made before the witness was kept (no member)', { period: 16.67 }], ['witnessed by a word that is not the leaf\'s own true', seen(16.67, { witnessed: 1 })],
    ['resting on five intervals (thin)', seen(16.67, { thin: true })], ['just over the floor', seen(FLOOR + 0.01)], ['a crawl\'s', seen(180)], ['under the shortest a display has', seen(MIN_P - 0.01)],
    ['zero', seen(0)], ['negative', seen(-8.2)], ['a string', seen('8.2')], ['null', seen(null)], ['not a number', seen(NaN)]];
  for (const [what, p] of notOne) assert.equal(rules.lookOldPeriod(oldBy('pace-over', p)), null, `a pace old whose period is ${what}: nothing is handed (the handed light hall is then capped on any display)`);
  // (3) NOT handed: no pace old
  assert.deepEqual([oldBy('pace-over', null), oldBy('pace-over', 'p'), oldBy('timeout', seen(8.2)), oldBy('build', seen(8.2)), oldBy('pin', seen(8.2)), { ...oldBy('pace-over', seen(8.2)), verdict: 'hall' }, { ...oldBy('pace-over', seen(8.2)), verdict: null }, null, undefined, 'x', 5].map(rules.lookOldPeriod),
    [null, null, null, null, null, null, null, null, null, null, null], 'no report, an old by timeouts, by a build failure or by a pin, a hall verdict, no verdict, no record: nothing');
  // (4) ONE DEFINITION: what is handed is what a run of slow boots keeps as its period, report by report (the second slow boot of a run condemns whatever the doubt)
  const slowOn = (P, more = {}) => pace({ period: P, hall: { median: P * 2, p95: P * 2.4, over: 0.93 }, stage: BUSY, ...more });
  const madeBy = [slowOn(PERIOD), slowOn(PERIOD, { witnessed: false }), slowOn(PERIOD, { thin: true }), slowOn(40), slowOn(1000 / 30)].map((report) => rules.lookAfterPace({ ...rules.lookFresh(APP), slow: 1 }, report, APP, T0, true, 'base'));
  assert.deepEqual(madeBy.map((r) => [r.verdict, r.slowPeriod, rules.lookOldPeriod(r)]), [['old', 16.67, 16.67], ['old', null, null], ['old', null, null], ['old', null, null], ['old', 33.33, 33.33]],
    'the verdict\'s handed period and the run\'s kept period are one number, or both none');
  // WHAT THIS LEAVES (CONTRACT 23), held here so that it is said: a period can only be found. A boot that ran whole on a multiple of the
  // display's period reads that multiple WITNESSED (the last row above): it is handed, the next boot's stage shows the display's true
  // period, and the guard keeps the cap from the very display the verdict was made on
};
await ok('the chain (step 2): an old by pace or timeout on the standard hall leads to the light hall, judged by the same rule on its own fields; condemned there, the old room; a pin and a build failure have no lighter rung; a mismatch stores nothing; the way out drops both; a step-1 record is the light hall\'s row as it stands, and back; with the light tier goes the standard hall\'s period where it is a display\'s (witnessed, not thin, in the range), and nothing else', () => chain(R));
await plant('a period nobody but the slow hall showed is handed (the next boot reads the very display of the verdict as another one, and the cap is kept from it)', RULES, swap('p.witnessed === true && p.thin !== true && ', 'p.thin !== true && '), (t) => chain(load(t)));
await plant('a period that rests on five intervals is handed', RULES, swap('p.witnessed === true && p.thin !== true && ', 'p.witnessed === true && '), (t) => chain(load(t)));
await plant('a period over the floor is handed', RULES, swap(' && p.period <= LOOK_PACE.FLOOR_MS ? p.period : null; };', ' ? p.period : null; };'), (t) => chain(load(t)));
await plant('a period under the shortest a display has is handed', RULES, swap('p.period >= LOOK_PACE.PERIOD_MIN_MS && p.period <= ', 'p.period > 0 && p.period <= '), (t) => chain(load(t)));
await plant('any stored period over 0 is handed, as before this rule', RULES, swap('return p && p.witnessed === true && p.thin !== true && Number.isFinite(p.period) && p.period >= LOOK_PACE.PERIOD_MIN_MS && p.period <= LOOK_PACE.FLOOR_MS ? p.period : null; };', 'return p && Number.isFinite(p.period) && p.period > 0 ? p.period : null; };'), (t) => chain(load(t)));
await plant('no period is ever handed (the cap follows the device onto every display)', RULES, swap('p.period <= LOOK_PACE.FLOOR_MS ? p.period : null; };', 'p.period <= LOOK_PACE.FLOOR_MS ? null : null; };'), (t) => chain(load(t)));
await plant('the period of any old is handed (a verdict by timeouts, a pin)', RULES, swap("const p = rec?.verdict === 'old' && LOOK_PACE_WHYS.includes(rec.why) ? rec.pace : null;", "const p = rec?.verdict === 'old' ? rec.pace : null;"), (t) => chain(load(t)));
await plant('the period of a hall verdict is handed', RULES, swap("const p = rec?.verdict === 'old' && LOOK_PACE_WHYS.includes(rec.why) ? rec.pace : null;", 'const p = LOOK_PACE_WHYS.includes(rec?.why) ? rec.pace : null;'), (t) => chain(load(t)));
await plant('an old by pace keeps the old room (no light rung)', RULES, swap("lite = rec?.verdict === 'old' && LOOK_ANEW_WHYS.includes(rec.why) ? (rec.lite ?? lookFreshRung()) : null;", 'lite = null;'), (t) => chain(load(t)));
await plant('a build failure leads to the light hall', RULES, swap("rec?.verdict === 'old' && LOOK_ANEW_WHYS.includes(rec.why) ? (rec.lite", "rec?.verdict === 'old' && rec.why !== 'pin' ? (rec.lite"), (t) => chain(load(t)));
await plant('a pin leads to the light hall', RULES, swap("rec?.verdict === 'old' && LOOK_ANEW_WHYS.includes(rec.why) ? (rec.lite", "rec?.verdict === 'old' ? (rec.lite"), (t) => chain(load(t)));
await plant('the light hall is asked for after it was condemned', RULES, swap("(!lite || lite.verdict === 'old')) return out", '!lite) return out'), (t) => chain(load(t)));
await plant('a late report of the light hall is booked after the way out', RULES, swap("    if (!(top.verdict === 'old' && LOOK_ANEW_WHYS.includes(top.why))) return null;\n    const next = lookPaceOnRung(", '    const next = lookPaceOnRung('), (t) => chain(load(t)));
await plant('a late failure of the light hall is booked after the way out', RULES, swap("    if (!(top.verdict === 'old' && LOOK_ANEW_WHYS.includes(top.why))) return null;\n    const next = lookFailedOnRung(", '    const next = lookFailedOnRung('), (t) => chain(load(t)));
await plant('the light hall\'s fetch wait is read on the standard hall\'s counts', RULES, swap('waiting(lite ?? rec)', 'waiting(rec)'), (t) => chain(load(t)));
await plant('the light hall\'s decision names no rung', RULES, swap("'light-new'), 'lite');", "'light-new'));"), (t) => chain(load(t)));
await plant('a light-rung report is booked on the standard hall\'s fields', RULES, swap("if (rung !== 'lite') return lookPaceOnRung(top, pace, now, visible);", 'if (true) return lookPaceOnRung(top, pace, now, visible);'), (t) => chain(load(t)));
await plant('the light hall inherits the standard hall\'s standing', RULES, swap('lookPaceOnRung(top.lite ?? lookFreshRung(), pace, now, visible)', 'lookPaceOnRung(top.lite ?? top, pace, now, visible)'), (t) => chain(load(t)));
await plant('a light-rung failure is counted against the standard hall', RULES, swap("if (rung !== 'lite') return lookFailedOnRung(top, reason, now, hidden);", 'if (true) return lookFailedOnRung(top, reason, now, hidden);'), (t) => chain(load(t)));
await plant('a mismatch is read as a build failure', RULES, swap("(/^mismatch\\b/.test(r) ? 'mismatch' : 'build')", "'build'"), (t) => chain(load(t)));
await plant('a mismatch is stored', RULES, swap("    if (lookFailClass(reason) === 'mismatch') return null;\n", ''), (t) => chain(load(t)));
await plant('the way out keeps the light hall\'s record', RULES, swap(' delete next.lite;', ''), (t) => chain(load(t)));
await plant('the member `lite` is not read', RULES, swap('return { v: 1, app, ...top, ...(lite ? { lite } : null) };', 'return { v: 1, app, ...top };'), (t) => chain(load(t)));

// ---- 4d. THE TIMED CARRY: a pace `old` outlives an app version for 90 days (the same generation), then one more try -----------
const DAY = 24 * 60 * MIN;
const carry = (rules) => {
  assert.equal(rules.LOOK_CARRY_MS, 90 * DAY, 'ninety days'); assert.deepEqual([...rules.LOOK_PACE_WHYS], ['pace-floor', 'pace-median', 'pace-over', 'pace-p95', 'pace-stall']);
  const V1 = '0.1.0+kernel|htmlid|1', V2 = '0.1.1+kernel2|htmlid2|1', G2 = '0.1.1+kernel2|htmlid2|2';
  const made = (why, at, extra = {}) => JSON.stringify({ ...OLD(V1), why, at, passed: true, slow: 2, fails: { fetch: 1, build: 0, timeout: 1 }, failAt: at, reason: 'import', pace: { period: 16.67 }, ...extra });
  const rung = (why, at) => ({ ...rules.lookFreshRung(), verdict: 'old', why, at, pace: { period: 16.67 } });
  for (const why of rules.LOOK_PACE_WHYS) {
    assert.equal(rules.lookRecord(made(why, T0), V1, T0 + 400 * DAY).slow, 2, 'under the version it was made in: the record as it is, whatever its age');
    // under another version of the same generation: carried while it is under 90 days old, as that verdict alone
    for (const age of [0, 1, DAY, 89 * DAY, 90 * DAY - 1]) {
      assert.deepEqual(rules.lookRecord(made(why, T0), V2, T0 + age), { v: 1, app: V2, ...rung(why, T0) }, `${why}, ${age} ms old, another app version: carried as the verdict alone (its why, its at, its numbers; no standing, no slow run, no failure count)`);
      assert.deepEqual(decide(rules, '', { record: made(why, T0), app: V2, now: T0 + age }).d, light('default'), `${why}, ${age} ms old: the standard hall is not sat through again; the light hall`);
    }
    for (const age of [90 * DAY, 91 * DAY, 400 * DAY]) {
      assert.equal(rules.lookRecord(made(why, T0), V2, T0 + age), null, `${why}, ${age} ms old: lapsed`);
      assert.deepEqual(decide(rules, '', { record: made(why, T0), app: V2, now: T0 + age }).d, out('default', 'hall', 'stage', 'base', 'pass-new'), `${why} after 90 days: one more try of the standard hall`);
    }
    // a clock that reads before the verdict, no clock, an unreadable time: nothing is carried
    for (const now of [T0 - 1, undefined, null, NaN, 'now']) assert.equal(rules.lookRecord(made(why, T0), V2, now), null, `now ${String(now)}: not carried`);
    assert.equal(rules.lookRecord(made(why, null), V2, T0), null, 'a verdict without a time is not carried');
    // a raised generation ends it
    assert.equal(rules.lookRecord(made(why, T0), G2, T0 + DAY), null, 'a raised generation: not carried');
    assert.equal(decide(rules, '', { record: made(why, T0), app: G2, now: T0 + DAY }).d.why, 'pass-new');
  }
  // everything else lapses with its version, as ever: a pass, an old by timeout or build, a pin, a record with no verdict
  for (const [verdict, why] of [['hall', 'pace-ok'], ['hall', 'pace-doubt'], ['hall', 'pace-median'], ['old', 'timeout'], ['old', 'build'], ['old', 'pin'], ['old', 'anew'], ['old', null], [null, 'anew'], [null, 'pace-median']]) {
    assert.equal(rules.lookRecord(made(why, T0, { verdict }), V2, T0 + DAY), null, `${verdict} by ${why}: not carried`);
  }
  // a version without the generation's field is a generation of its own; a version that is no string is no record
  assert.equal(rules.lookRecord(made('pace-median', T0, { app: 'another version' }), V2, T0), null);
  assert.equal(rules.lookRecord(made('pace-median', T0, { app: 'x' }), 'y', T0), null);
  assert.equal(rules.lookRecord(made('pace-median', T0, { app: 7 }), V2, T0), null);
  // EACH RUNG BY ITS OWN TIME: the light hall's pace `old` is carried or dropped by its own `at`
  const both = (topWhy, topAt, liteWhy, liteAt, liteVerdict = 'old') => made(topWhy, topAt, { lite: { ...rules.lookFreshRung(), verdict: liteVerdict, why: liteWhy, at: liteAt, passed: true, slow: 2, pace: { period: 16.67 } } });
  assert.deepEqual(rules.lookRecord(both('pace-median', T0, 'pace-over', T0 + DAY), V2, T0 + 30 * DAY), { v: 1, app: V2, ...rung('pace-median', T0), lite: rung('pace-over', T0 + DAY) }, 'both carried');
  assert.deepEqual(decide(rules, '', { record: both('pace-median', T0, 'pace-over', T0 + DAY), app: V2, now: T0 + 30 * DAY }).d, out('default', 'old', 'none', 'base', 'verdict-old'), 'condemned on both rungs, under 90 days: the old room across the version');
  assert.deepEqual(rules.lookRecord(both('pace-median', T0, 'pace-over', T0 + 60 * DAY), V2, T0 + 100 * DAY), { v: 1, app: V2, ...rules.lookFreshRung(), lite: rung('pace-over', T0 + 60 * DAY) }, 'the standard hall\'s lapsed (one more try); the light hall\'s younger verdict stands');
  assert.equal(decide(rules, '', { record: both('pace-median', T0, 'pace-over', T0 + 60 * DAY), app: V2, now: T0 + 100 * DAY }).d.why, 'pass-new');
  for (const [lw, lv] of [['timeout', 'old'], ['build', 'old'], ['pace-ok', 'hall']]) {
    assert.deepEqual(rules.lookRecord(both('pace-median', T0, lw, T0 + DAY, lv), V2, T0 + 2 * DAY), { v: 1, app: V2, ...rung('pace-median', T0) }, `the light hall's ${lv} by ${lw} lapses: it is tried again`);
  }
  assert.deepEqual(rules.lookRecord(both('timeout', T0, 'pace-over', T0 + DAY), V2, T0 + 2 * DAY), { v: 1, app: V2, ...rules.lookFreshRung(), lite: rung('pace-over', T0 + DAY) }, 'an old by timeout lapses; the light hall\'s pace old under it is kept for the day the standard hall fails again');
  // over boots: a carried verdict is not renewed by being carried; what the new version stores keeps the FIRST time
  const d = device(rules, { version: V1 });
  d.pace(pace(SLOW), T0);
  d.version = V2;
  assert.deepEqual(d.boot(T0 + 30 * DAY), light('default'));
  d.pace(pace({ ...FAST, tier: 'lite' }), T0 + 30 * DAY);
  assert.deepEqual([d.rec().app, d.rec().verdict, d.rec().why, d.rec().at, d.rec().slow, d.rec().lite?.verdict, d.rec().lite?.at], [V2, 'old', 'pace-median', T0, 0, 'hall', T0 + 30 * DAY], 'the light hall\'s pass is stored under the new version, beside the carried verdict and ITS time');
  d.version = '0.1.2+kernel3|htmlid3|1';
  assert.deepEqual(d.boot(T0 + 60 * DAY), light('default'), 'a third version at 60 days: still carried; the light hall\'s pass lapsed with its version, so it is measured again');
  assert.deepEqual(d.boot(T0 + 90 * DAY), out('default', 'hall', 'stage', 'base', 'pass-new'), 'at 90 days from the FIRST verdict: one more try of the standard hall');
  // Settings anew ends it: the carried verdict is cleared like any other, and the clearing is stored under the new version
  const e = device(rules, { version: V1 }); e.pace(pace(SLOW), T0); e.version = V2;
  assert.equal(e.anew(T0 + DAY).why, 'anew');
  assert.deepEqual([e.rec().app, e.boot(T0 + 2 * DAY)], [V2, out('default', 'hall', 'stage', 'base', 'pass-anew')]);
  // within one version nothing ages: a pace old stands however old it is, as ever
  const f = device(rules, { version: V1 }); f.pace(pace(SLOW), T0); f.boot(T0 + MIN); f.pace(pace(SLOW), T0 + MIN);
  assert.equal(f.boot(T0 + 400 * DAY).why, 'verdict-old');
};
await ok('the timed carry: a pace old (each rung by its own time) is carried across app versions of the same generation while it is under 90 days old, as the verdict alone; 89 days carried, 90 and 91 lapsed; a pass, a timeout, a build failure and a pin lapse with their version; a raised generation and the way out end it', () => carry(R));
await plant('a pace old is carried for ever', RULES, swap('now - x.at < LOOK_CARRY_MS', 'now - x.at < Infinity'), (t) => carry(load(t)));
await plant('the carry ends a day early', RULES, swap('now - x.at < LOOK_CARRY_MS', 'now - x.at < LOOK_CARRY_MS - 24 * 3600000'), (t) => carry(load(t)));
await plant('the carry is 91 days', RULES, swap('LOOK_CARRY_MS = 90 * 24 * 3600000', 'LOOK_CARRY_MS = 91 * 24 * 3600000'), (t) => carry(load(t)));
await plant('any old verdict is carried (a timeout, a build failure, a pin)', RULES, swap("x.verdict === 'old' && LOOK_PACE_WHYS.includes(x.why) && Number.isFinite(x.at)", "x.verdict === 'old' && Number.isFinite(x.at)"), (t) => carry(load(t)));
await plant('a hall verdict is carried as an old one', RULES, swap("!!x && x.verdict === 'old' && LOOK_PACE_WHYS.includes(x.why)", '!!x && LOOK_PACE_WHYS.includes(x.why)'), (t) => carry(load(t)));
await plant('the carried record keeps its standing and its counts', RULES, swap("keep = (x) => ({ ...lookFreshRung(), verdict: 'old', why: x.why, at: x.at, pace: x.pace })", 'keep = (x) => ({ ...x })'), (t) => carry(load(t)));
await plant('a raised generation carries', RULES, swap('same = !!was && !!is && was[0] === is[0],', 'same = !!was && !!is,'), (t) => carry(load(t)));
await plant('a clock that reads before the verdict carries', RULES, swap(' && now >= x.at && now - x.at', ' && now - x.at'), (t) => carry(load(t)));
await plant('the light hall\'s verdict is carried only with the standard hall\'s', RULES, swap('return keepTop || keepLite ?', 'return keepTop ?'), (t) => carry(load(t)));
await plant('the light hall\'s verdict is carried by the standard hall\'s time', RULES, swap('keepLite = sameLight && carried(lite);', 'keepLite = sameLight && !!lite && carried(top);'), (t) => carry(load(t)));
await plant('a boot hands the reader no clock (nothing is carried)', RULES, swap('const rec = lookRecord(record(), app, now, screen ? screen() : null);', 'const rec = lookRecord(record(), app, undefined, screen ? screen() : null);'), (t) => carry(load(t)));

// ---- 4e. THE GENERATION IS EACH RUNG'S: the version's last field holds two numbers, "<every hall's>.<the light hall's>" --------
// The standard rung's pace `old` is carried while the first stands, the light rung's while both stand: a change of the light
// hall's cost alone (the pixel cap) ends the light rung's carried verdict once, and a device whose standard rung holds a pace
// `old` does not sit through the standard hall for it. One number alone (a record of before) is light generation 1. Any other
// form carries nothing on either rung. The numbers are compared as numbers. What no change of version carries ends here too.
const gens = (rules) => {
  const K = (n, g) => `0.1.${n}+kernel${n}|htmlid${n}|${g}`; // app version n, its last field g
  const rung = (why, at) => ({ ...rules.lookFreshRung(), verdict: 'old', why, at, pace: { period: 16.67 } });
  const rec = (app, topAt = T0, liteAt = T0 + DAY) => JSON.stringify({ ...OLD(app), why: 'pace-median', at: topAt, passed: true, slow: 2, pace: { period: 16.67 },
    lite: { ...rules.lookFreshRung(), verdict: 'old', why: 'pace-over', at: liteAt, passed: true, slow: 2, pace: { period: 16.67 } } }); // both rungs found too slow
  const TOP = (as) => ({ v: 1, app: as, ...rung('pace-median', T0) }), BOTH = (as) => ({ ...TOP(as), lite: rung('pace-over', T0 + DAY) });
  const at = T0 + 30 * DAY, shows = (app, as, now, ...times) => decide(rules, '', { record: rec(app, ...times), app: as, now }).d;
  const AGAIN = out('default', 'hall', 'stage', 'base', 'pass-new'), OLD_ROOM = out('default', 'old', 'none', 'base', 'verdict-old');
  // 1. a record of BEFORE (one number), both rungs found too slow, read by this law's app: the standard rung's verdict is carried, the light rung's is not
  assert.deepEqual(rules.lookRecord(rec(K(0, '1')), K(1, '1.2'), at), TOP(K(1, '1.2')), 'a record of before under a raised light generation: the standard rung\'s old carried, the light rung\'s dropped');
  assert.deepEqual(shows(K(0, '1'), K(1, '1.2'), at), light('default'), '... so the next boot shows the light hall, as new: it is measured at its new cost, and the standard hall is not sat through');
  // 2. the same record, the light rung's verdict alone young and the standard rung's past 90 days: nothing is carried
  assert.equal(rules.lookRecord(rec(K(0, '1'), T0, T0 + 60 * DAY), K(1, '1.2'), T0 + 100 * DAY), null, 'the standard rung\'s old lapsed by its age, the light rung\'s by its generation: no record');
  assert.deepEqual(shows(K(0, '1'), K(1, '1.2'), T0 + 100 * DAY, T0, T0 + 60 * DAY), AGAIN, '... the device is measured again from the standard hall');
  // 3. a record made under this law, read by a later version of the same two numbers: both carried
  assert.deepEqual(rules.lookRecord(rec(K(1, '1.2')), K(2, '1.2'), at), BOTH(K(2, '1.2')), 'both numbers stand: both rungs carried');
  assert.deepEqual(shows(K(1, '1.2'), K(2, '1.2'), at), OLD_ROOM, '... condemned on both rungs: the old room across the version');
  // 4. the light hall's number raised alone once more: its verdict ends, the standard hall's stands
  assert.deepEqual(rules.lookRecord(rec(K(1, '1.2')), K(2, '1.3'), at), TOP(K(2, '1.3')), 'the second number raised alone: the light rung\'s old dropped, the standard rung\'s carried');
  assert.deepEqual(shows(K(1, '1.2'), K(2, '1.3'), at), light('default'));
  // 5. a raise of the FIRST number ends both, whatever the second says
  for (const g of ['2.2', '2.3', '2']) {
    assert.equal(rules.lookRecord(rec(K(1, '1.2')), K(2, g), at), null, `the first number raised (${g}): nothing carried`);
    assert.deepEqual(shows(K(1, '1.2'), K(2, g), at), AGAIN, `the first number raised (${g}): measured again from the standard hall`);
  }
  // 6. one number alone is light generation 1, in the record or in the app; two versions of before read as ever
  assert.deepEqual(rules.lookRecord(rec(K(0, '1')), K(1, '1.1'), at), BOTH(K(1, '1.1')), 'a record of one number is of light generation 1');
  assert.deepEqual(rules.lookRecord(rec(K(0, '1.1')), K(1, '1'), at), BOTH(K(1, '1')), 'an app of one number is of light generation 1');
  assert.deepEqual(rules.lookRecord(rec(K(0, '1')), K(1, '1'), at), BOTH(K(1, '1')), 'one number on both sides: carried as before this law');
  // 7. a last field of ANY OTHER FORM carries NOTHING on either rung: in the record, in the app's own version, in both alike
  for (const bad of ['', 'x', '1.x', 'x.2', '1.2.3', '1.', '.2', 'v1', '1.2x', '-1', '1,2', ' 1', '1 ']) {
    for (const [was, is] of [[bad, bad], [bad, '1.2'], [bad, '1'], ['1.2', bad], ['1', bad]]) {
      assert.equal(rules.lookRecord(rec(K(0, was)), K(1, is), at), null, `a record of last field ${JSON.stringify(was)} under an app of ${JSON.stringify(is)}: nothing carried`);
      assert.deepEqual(shows(K(0, was), K(1, is), at), AGAIN, `${JSON.stringify(was)} under ${JSON.stringify(is)}: the device is measured again`);
    }
  }
  assert.equal(rules.lookRecord(rec('no field at all'), 'none here either', at), null, 'a version without the separator is its own last field: no generation');
  // 8. THE SAME-VERSION READ IS UNTOUCHED, whatever the last field: the record as it is, with its standing and its counts, however old
  for (const g of ['1.2', '1', '', 'x', '1.2.3']) {
    const r = rules.lookRecord(rec(K(3, g)), K(3, g), T0 + 400 * DAY);
    assert.deepEqual([r.app, r.verdict, r.passed, r.slow, r.lite.verdict, r.lite.passed, r.lite.slow], [K(3, g), 'old', true, 2, 'old', true, 2], `under its own version (last field ${JSON.stringify(g)}) a record is read as it is`);
  }
  // 9. THE NUMBERS ARE COMPARED AS NUMBERS, each a whole number: `01` is 1, `1.02` is `1.2` (its second number is 2), `1.20` is not (20)
  for (const [was, is, keeps] of [['01', '1', 'both'], ['1', '01', 'both'], ['1.02', '1.2', 'both'], ['1.2', '1.02', 'both'], ['01.2', '1.2', 'both'], ['001.002', '1.2', 'both'],
    ['1.20', '1.2', 'top'], ['1.2', '1.20', 'top'], ['1.10', '1.1', 'top'], ['1.1', '1.10', 'top'], ['10', '1', 'none'], ['1', '10', 'none'], ['10.2', '1.2', 'none'], ['1.2', '10.2', 'none']]) {
    const carried = keeps === 'both' ? BOTH(K(1, is)) : (keeps === 'top' ? TOP(K(1, is)) : null);
    assert.deepEqual(rules.lookRecord(rec(K(0, was)), K(1, is), at), carried, `a record of last field ${JSON.stringify(was)} under an app of ${JSON.stringify(is)}: ${keeps} carried (numbers, not text)`);
  }
  // 10. WHAT A RAISED NUMBER ENDS, as every change of version always did. A record that differs from the app in the LAST FIELD ALONE (the public
  // build: the kernel's stamp and app.html's id stand) is a record of another version: a standard rung's pace `old` is carried; an `old` by
  // timeouts or by a build failure, a pass with its standing, a run of slow boots and the failure counts are not: that device's next boot stages
  // the standard hall, as new, and the walk below takes it to its `old` (a timeouts device: LOOK_TRIES.timeout boots of the standard hall, two)
  const P = (g) => `0.1.0+kernel0|htmlid0|${g}`, staged = (r) => decide(rules, '', { record: r, app: P('1.2'), now: at }).d;
  assert.deepEqual(rules.lookRecord(rec(P('1')), P('1.2'), at), TOP(P('1.2')), 'the last field alone raised: the standard rung\'s pace old is carried, the light rung\'s is not');
  assert.deepEqual(staged(rec(P('1'))), light('default'), '... the light hall, as new: that device does not sit through the standard hall');
  const timed = JSON.stringify({ ...OLD(P('1')), why: 'timeout', at: T0, fails: { fetch: 0, build: 0, timeout: 2 }, failAt: T0, reason: 'timeout: planted' });
  const built = JSON.stringify({ ...OLD(P('1')), why: 'build', at: T0, fails: { fetch: 0, build: 1, timeout: 0 }, failAt: T0, reason: 'build: planted' });
  const stood = JSON.stringify({ ...OLD(P('1')), verdict: 'hall', why: 'pace-doubt', at: T0, passed: true, slow: 1, slowPeriod: 16.67 });
  for (const [what, r] of [['an old by timeouts', timed], ['an old by a build failure', built], ['a pass with its standing and a run of one slow boot', stood]]) {
    assert.notEqual(rules.lookRecord(r, P('1'), at), null, `${what}: read under its own version`);
    assert.equal(rules.lookRecord(r, P('1.2'), at), null, `${what} is NOT carried across the raised number (no change of version ever carried it)`);
    assert.deepEqual(staged(r), AGAIN, `${what}: the device's next boot stages the standard hall, as new`);
  }
  // ... AND OVER BOOTS, to what that device ends at. The failure counts are not carried, so the first timeout under the raised number is the
  // first of a new run (no verdict): the standard hall is staged for as many boots as LOOK_TRIES.timeout (two) before the `old` by timeouts is
  // back and the light hall is asked for. A device a build failure condemned stages it once (LOOK_TRIES.build), then keeps the old room for a day
  const walk = (raw, reason) => { // boots under the raised number, each failing as it failed before, for as long as the standard hall is the answer
    const d = device(rules, { version: P('1.2') }); d.raw = raw;
    const boots = [];
    for (let i = 0; i < 6; i++) {
      const dec = d.boot(at + i * MIN);
      if (!(dec.shown === 'hall' && dec.rung !== 'lite')) return { boots, then: dec, rec: d.rec() };
      d.failed(reason, at + i * MIN + 25000);
      boots.push([dec.why, d.rec().app, d.rec().verdict]); // why that boot staged the standard hall; the record after its failure
    }
    return { boots, then: null, rec: d.rec() };
  };
  const wt = walk(timed, 'timeout: the services did not settle in 25 s');
  assert.deepEqual(wt.boots, [['pass-new', P('1.2'), null], ['pass-retry', P('1.2'), 'old']], 'an old by timeouts across the raised number: TWO boots of the standard hall (the first timeout brings no verdict, the second brings the old back), not one');
  assert.equal(wt.boots.length, rules.LOOK_TRIES.timeout, '... as many as LOOK_TRIES.timeout');
  assert.deepEqual([wt.then, wt.rec.why, wt.rec.fails.timeout], [light('default'), 'timeout', 2], '... then the light hall is asked for, as before the raise');
  const wb = walk(built, 'room: createRoom threw: x is not a function');
  assert.deepEqual(wb.boots, [['pass-new', P('1.2'), 'old']], 'an old by a build failure across the raised number: ONE boot of the standard hall');
  assert.equal(wb.boots.length, rules.LOOK_TRIES.build, '... as many as LOOK_TRIES.build');
  assert.deepEqual([wb.then, wb.rec.why, wb.rec.fails.build], [OLD_ROOM, 'build', 1], '... then the old room, for a day');
};
await ok('the generation is each rung\'s: a record of before keeps its standard rung\'s old and loses its light rung\'s (the next boot is the light hall, as new); two numbers that stand carry both; the second raised alone ends the light rung\'s; the first raised ends both; one number alone is light generation 1; a last field of any other form carries nothing; the same-version read is untouched; the two numbers are compared as numbers (01 is 1, 1.02 is 1.2, 1.20 is not); a record that differs in the last field alone keeps a standard rung\'s pace old and loses what no change of version carries (an old by timeouts or a build failure, a pass\'s standing, a run of slow boots, the failure counts): a timeouts device then stages the standard hall for two boots before its old is back, a build failure\'s for one', () => gens(R));
await plant('the light rung\'s verdict is carried by the first number alone', RULES, swap('sameLight = same && was[1] === is[1];', 'sameLight = same;'), (t) => gens(load(t)));
await plant('the standard rung\'s verdict ends with the light hall\'s number', RULES, swap('const keepTop = same && carried(top)', 'const keepTop = sameLight && carried(top)'), (t) => gens(load(t)));
await plant('the light rung\'s verdict outlives a raise of the first number', RULES, swap('sameLight = same && was[1] === is[1];', 'sameLight = !!was && !!is && was[1] === is[1];'), (t) => gens(load(t)));
await plant('one number alone is no generation of the light rung', RULES, swap('m[2] === undefined ? 1 : Number(m[2])', 'm[2] === undefined ? NaN : Number(m[2])'), (t) => gens(load(t)));
await plant('a last field of no form is a generation like any other', RULES, swap(': Number(m[2])] : null; };', ': Number(m[2])] : [0, 0]; };'), (t) => gens(load(t)));
await plant('a last field is read by its head (more than two parts, a tail that is no number)', RULES, swap('(\\d+))?$/.exec(a.slice(', '(\\d+))?/.exec(a.slice('), (t) => gens(load(t)));
await plant('a last field is read by its tail (a head that is no number)', RULES, swap('{ const m = /^(\\d+)', '{ const m = /(\\d+)'), (t) => gens(load(t)));
await plant('the two numbers are compared as text (01 is not 1, 1.02 is not 1.2)', RULES, swap('return m ? [Number(m[1]), m[2] === undefined ? 1 : Number(m[2])] : null; };', "return m ? [m[1], m[2] === undefined ? '1' : m[2]] : null; };"), (t) => gens(load(t)));
await plant('an old by timeouts or by a build failure outlives a raised number', RULES, swap('LOOK_PACE_WHYS.includes(x.why) && Number.isFinite(x.at) && Number.isFinite(now)', 'Number.isFinite(x.at) && Number.isFinite(now)'), (t) => gens(load(t)));
await plant('the whole last field is compared, as before this law (a record of before carries nothing: every device with a verdict sits through the standard hall again)', RULES, swap('same = !!was && !!is && was[0] === is[0], sameLight = same && was[1] === is[1];', "same = r.app.slice(r.app.lastIndexOf('|') + 1) === app.slice(app.lastIndexOf('|') + 1), sameLight = same;"), (t) => gens(load(t)));
await plant('after a raised number ONE timeout brings a timeouts device\'s old back (one boot of the standard hall)', RULES, swap('build: 1, timeout: 2, fetch: 2', 'build: 1, timeout: 1, fetch: 2'), (t) => gens(load(t)));
await plant('after a raised number a timeouts device stages the standard hall for three boots', RULES, swap('build: 1, timeout: 2, fetch: 2', 'build: 1, timeout: 3, fetch: 2'), (t) => gens(load(t)));
await plant('after a raised number a build failure\'s device stages the standard hall for two boots', RULES, swap('build: 1, timeout: 2, fetch: 2', 'build: 2, timeout: 2, fetch: 2'), (t) => gens(load(t)));

// ---- 5. the boot wiring, as text: storage reads and writes, the hand-over, what settings and __test are told -------------
class FakeStorage { // the methods live on the prototype, as a page's do (the pin's seed keeps Storage.prototype.setItem)
  constructor(init = {}) { this.map = new Map(Object.entries(init)); this.gets = []; this.sets = []; this.dead = false; }
  getItem(k) { if (this.dead) throw new Error('storage is dead'); this.gets.push(k); return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) { if (this.dead) throw new Error('storage is dead'); this.sets.push(k); this.map.set(k, String(v)); }
}
const storage = (init = {}) => new FakeStorage(init);
class FakeEvent { constructor(type, init) { this.type = type; this.detail = init?.detail; } }
const fakeWindow = () => { const on = {}; return { on, addEventListener: (type, fn) => { (on[type] ??= []).push(fn); }, dispatchEvent: (ev) => { for (const fn of on[ev.type] ?? []) fn(ev); return true; } }; };
const gpu = (name) => ({ capabilities: { maxTextureSize: 16384, isWebGL2: true }, extensions: { has: () => true }, getContext: () => ({ RENDERER: 1, getParameter: () => name, getExtension: () => null }) });
const HARD = 'ANGLE (NVIDIA, a hardware GPU)', SOFT = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)';
const KEY = /const LOOK_VERDICT_KEY = '([^']+)';/.exec(WIRING)?.[1];
const wire = (text) => new Function('bootQ', 'scripted', 'localStorage', 'renderer', 'engine', 'document', 'settingsCtx', 'SETTINGS_KEY', 'Date', 'globalThis', 'window', 'CustomEvent', 'navigator', 'location',
  `'use strict';\n${text}\n; return { bootLook, bootClub, bootVenue, bootFlow, bootTier, bootTierPeriod, bootRung, bootOnPace, bootOnFailed, bootOnArmed, lookShown, lookApp };`);
/**
 * One page boot through main.js's own lines (the rules and the wiring). `online`: the page's navigator.onLine (`nav.onLine`
 * of the returned page can be changed afterwards: the page goes offline or comes back); `protocol`: its location.protocol.
 * `screen`: the page's `window.screen` (none by default, as none of the rows above has one; `win.screen` of the returned
 * page can be changed afterwards: the window is taken to another display); `brands`: what the browser's client-hints
 * object names (none by default: no such object); `winMore`: more members of the page's window.
 */
const page = (text, { query = '', scripted = false, store = storage(), renderer = gpu(HARD), kernel = '0.1.0+b4cd722c', html = '10b624f671e3', now = T0, visible = true, seed = null, afterSeed = null, noEvents = false,
  online = true, protocol = 'http:', screen = null, brands = null, winMore = null, nav = { onLine: online, ...(brands ? { userAgentData: { brands } } : null) }, docEvents = true } = {}) => {
  // (`docEvents: false`: a document that cannot be listened to; `see(state)`: the page's visibility changes, and its listeners hear it)
  const heard = [];
  const ctx = {}, doc = { documentElement: { dataset: html === null ? {} : { obHtml: html } }, visibilityState: visible ? 'visible' : 'hidden',
    ...(docEvents ? { addEventListener: (type, fn) => { if (type === 'visibilitychange') heard.push(fn); } } : null) };
  const see = (state) => { doc.visibilityState = state; for (const fn of heard) fn(); };
  const env = { matchMedia: () => ({ matches: false }), navigator: { maxTouchPoints: 0, userAgent: 'Mozilla/5.0 (X11; Linux x86_64)', platform: 'Linux x86_64', deviceMemory: 8 } };
  const clock = { t: now, now: () => clock.t }, win = fakeWindow();
  if (screen) win.screen = screen;
  if (winMore) Object.assign(win, winMore);
  const announced = []; win.addEventListener('ob:look-verdict', (e) => announced.push(e.detail)); // every announcement of a record read
  // `seed`: a script the launcher registers for every new document: it runs here before the app's own lines, with the page's globals
  if (seed) new Function('Storage', 'addEventListener', 'localStorage', 'Date', 'window', seed)(FakeStorage, win.addEventListener, store, clock, win);
  if (afterSeed) afterSeed(store);
  const b = wire(text)(new URLSearchParams(query), scripted, store, renderer, { version: () => { if (kernel === null) throw new Error('no stamp'); return kernel; } }, doc, ctx, 'ob-settings-v1', clock, env,
    noEvents ? { dispatchEvent: () => { throw new Error('no events here'); } } : win, FakeEvent, nav, { protocol });
  return { ...b, ctx, store, doc, see, heard, clock, win, nav, announced, club: b.bootClub ? { venue: b.bootVenue, flow: b.bootFlow, tier: b.bootTier, tierPeriod: b.bootTierPeriod, onPace: b.bootOnPace, onFailed: b.bootOnFailed, onArmed: b.bootOnArmed } : null };
};
const BLOCK = RULES + WIRING;
const profile = (look) => ({ 'ob-settings-v1': JSON.stringify({ look, game: 'nine_ball' }) });
const wiring = (text) => {
  assert.equal(KEY, 'ob-look-verdict-v1', 'the record has its own key');
  // (a) what a boot reads from storage: one read more, on a passing tier only
  let p = page(text, { scripted: true });
  assert.deepEqual([p.bootLook, p.bootClub, p.club, p.store.gets], ['green', false, null, []], 'a scripted default boot: green, no hand-over, no storage read');
  p = page(text, { renderer: gpu(SOFT), store: storage(profile('tournament')) });
  assert.deepEqual([p.bootLook, p.bootClub, p.club, p.store.gets], ['tournament', false, null, ['ob-settings-v1']], 'a real-user boot on a lite device: the old room, no hand-over, the ONE read it always made');
  assert.deepEqual({ ...p.ctx.lookBoot }, out('stored:tournament', 'old', 'none', 'lite', 'tier-lite'));
  p = page(text, { store: storage(profile('tournament')) });
  assert.deepEqual([p.bootLook, p.bootClub, p.bootVenue, p.bootFlow, p.store.gets], ['tournament', true, 'arena', 'stage', ['ob-settings-v1', KEY]], 'a real-user boot on a passing device: the hall by the stage flow; one storage read more (the record)');
  assert.deepEqual([p.bootRung, p.bootTier, p.club.tier], ['base', undefined, undefined], 'the standard hall: no tier is handed, the reports are booked on the record\'s own fields');
  assert.deepEqual([p.bootTierPeriod, p.club.tierPeriod], [null, null], '... and no period goes with no tier');
  for (const [query, gets] of [['look=green', []], ['look=sp', []], ['look=tournament-legacy', []], ['look=arena', []], ['look=club', []], ['look=tournament', [KEY]]]) {
    assert.deepEqual(page(text, { query, store: storage(profile('green')) }).store.gets, gets, `?${query}: storage reads`);
  }
  assert.deepEqual(page(text, { query: 'look=tournament', renderer: gpu(SOFT) }).store.gets, [], '?look=tournament on a lite device reads no storage');
  // (b) the three names every other reader keeps, per row
  const names = (o) => { const b = page(text, o); return [b.bootLook, b.bootClub, b.bootClub ? b.bootVenue : null, b.bootFlow]; };
  assert.deepEqual(names({ query: 'look=arena', renderer: gpu(SOFT), scripted: true }), ['tournament', true, 'arena', 'curtain']);
  assert.deepEqual(names({ query: 'look=club' }), ['tournament', true, 'club', 'curtain']);
  assert.deepEqual(names({ store: storage(profile('club')), renderer: gpu(SOFT) }), ['tournament', true, 'club', 'curtain']);
  assert.deepEqual(names({ store: storage(profile('arena')) }), ['tournament', true, 'arena', 'stage']);
  assert.deepEqual(names({ store: storage(profile('arena')), renderer: gpu(SOFT) }), ['tournament', false, null, 'none']);
  assert.deepEqual(names({ store: storage(profile('green')) }), ['green', false, null, 'none']);
  assert.deepEqual(names({ query: 'look=sp' }), ['tournament', false, null, 'none']);
  assert.deepEqual(names({ query: 'look=tournament', scripted: true }), ['tournament', false, null, 'none'], 'a scripted boot that names the tournament grade: the old room on a passing device too');
  assert.deepEqual(names({ query: 'look=tournament&clubtier=base', scripted: true, renderer: gpu(SOFT) }), ['tournament', false, null, 'none']);
  assert.deepEqual(page(text, { query: 'look=tournament', scripted: true, store: storage(profile('green')) }).store.gets, [], '... and it reads no storage');
  assert.deepEqual(names({ query: 'look=tournament' }), ['tournament', true, 'arena', 'stage'], 'the same URL value on a real-user boot: Tournament');
  assert.deepEqual(names({ noEvents: true, store: storage(profile('tournament')) }), ['tournament', true, 'arena', 'stage'], 'a page whose event dispatch throws still boots (the plain read)');
  assert.deepEqual(names({ store: storage({ 'ob-settings-v1': '{not json' }) }), ['tournament', true, 'arena', 'stage'], 'an unreadable profile: Tournament');
  const dead = storage(); dead.dead = true;
  assert.deepEqual(names({ store: dead }), ['tournament', true, 'arena', 'stage'], 'storage that throws: Tournament, and the boot does not die');
  // (c) the app version names the kernel stamp, app.html's id and the two hand-raised generations (every hall's, the light hall's)
  assert.equal(page(text).lookApp, '0.1.0+b4cd722c|10b624f671e3|1.2');
  assert.equal(page(text, { html: null }).lookApp, '0.1.0+b4cd722c||1.2');
  assert.equal(page(text, { kernel: null }).lookApp, '?|?|1.2', 'an unreadable stamp is a version of its own');
  // (d) the two writers: a slow hall is stored and the NEXT boot keeps the old room with no hand-over (so no leaf byte)
  const store = storage(profile('tournament'));
  p = page(text, { store });
  p.club.onPace(pace(SLOW));
  assert.deepEqual(store.sets, [KEY], 'one write, under the record\'s own key (the settings object is not touched)');
  const rec = JSON.parse(store.map.get(KEY));
  assert.deepEqual([rec.app, rec.verdict, rec.why, rec.at, rec.pace.hall.median, rec.pace.stage.dirty], ['0.1.0+b4cd722c|10b624f671e3|1.2', 'old', 'pace-median', T0, 33.33, true]);
  assert.deepEqual([p.bootLook, p.bootClub, { ...p.ctx.lookBoot }.shown], ['tournament', true, 'hall'], 'nothing swaps under the running page: its names and its fact stay');
  assert.deepEqual([p.ctx.lookNext(), p.ctx.lookNextRung(), p.ctx.lookBoot.rung], ['hall', 'lite', undefined], 'but a reload would now show the LIGHT hall');
  let q = page(text, { store });
  assert.deepEqual([q.bootLook, q.bootClub, q.bootFlow, q.bootRung, q.club.tier, { ...q.ctx.lookBoot }], ['tournament', true, 'stage', 'lite', 'lite', light('stored:tournament')], 'the next boot: the light hall by the stage flow, its tier handed to the leaf');
  assert.deepEqual([q.bootTierPeriod, q.club.tierPeriod, q.bootTierPeriod > 0], [rec.pace.period, rec.pace.period, true], 'with the light tier goes the frame period the standard hall was found too slow on: the stored report\'s own');
  { // from the decision's own read: a light-rung boot reads the record ONCE; a carried verdict hands its period too; a verdict by timeouts hands none
    const s9 = storage({ ...profile('tournament'), [KEY]: store.map.get(KEY) }), q9 = page(text, { store: s9 });
    assert.deepEqual([q9.bootRung, q9.bootTierPeriod, s9.gets], ['lite', rec.pace.period, ['ob-settings-v1', KEY]], 'no storage read more for the handed period');
    assert.equal(page(text, { store: storage({ ...profile('tournament'), [KEY]: store.map.get(KEY) }), kernel: '0.1.1+0badc0de' }).bootTierPeriod, rec.pace.period, 'a pace old carried into a new app version keeps its period');
    const timed = JSON.stringify({ v: 1, app: '0.1.0+b4cd722c|10b624f671e3|1.2', ...R.lookFreshRung(), verdict: 'old', why: 'timeout', at: T0, fails: { fetch: 0, build: 0, timeout: 2 }, failAt: T0, reason: 'timeout: planted' });
    const q8 = page(text, { store: storage({ ...profile('tournament'), [KEY]: timed }), now: T0 + MIN });
    assert.deepEqual([q8.bootRung, q8.club.tier, q8.bootTierPeriod, q8.club.tierPeriod], ['lite', 'lite', null, null], 'a light hall that follows timeouts is handed no period');
    { // a pace old whose period nobody but the slow hall showed hands NO period: its light hall is capped on any display
      const s7 = storage(profile('tournament'));
      page(text, { store: s7 }).club.onPace(pace({ ...SLOW, witnessed: false }));
      const r7 = JSON.parse(s7.map.get(KEY)), q7 = page(text, { store: s7 });
      assert.deepEqual([r7.verdict, r7.pace.period, r7.pace.witnessed, q7.bootRung, q7.club.tier, q7.bootTierPeriod, q7.club.tierPeriod], ['old', 16.67, false, 'lite', 'lite', null, null], 'a pace old on a period without a witness: the light hall, and no period handed with it');
    }
  }
  q = page(text, { store, kernel: '0.1.1+0badc0de' });
  assert.deepEqual([q.bootClub, q.ctx.lookBoot.why, q.bootRung], [true, 'light-new', 'lite'], 'a new kernel stamp is a new app version: the pace old made under the last one is carried (the same generation, under 90 days), so the light hall and not the standard one again');
  assert.equal(page(text, { store, kernel: '0.1.1+0badc0de', now: T0 + 91 * 24 * 60 * MIN }).ctx.lookBoot.why, 'pass-new', '... and after 90 days: one new try of the standard hall');
  q = page(text, { store, html: 'ffffffffffff' });
  assert.deepEqual([q.bootClub, q.ctx.lookBoot.why], [true, 'light-new'], 'a new app.html id is a new app version: the pace old is carried the same way');
  { // THE GENERATION IS EACH RUNG'S, through the page's own lines: a device that comes back with a record of the app BEFORE (one number)
    const both = (app) => JSON.stringify({ ...rec, app, lite: { ...R.lookFreshRung(), verdict: 'old', why: 'pace-over', at: T0, pace: { period: rec.pace.period } } });
    const day = T0 + 24 * 60 * MIN;
    const back = page(text, { store: storage({ ...profile('tournament'), [KEY]: both('0.1.0+b4cd722c|10b624f671e3|1') }), kernel: '0.1.1+0badc0de', now: day });
    assert.deepEqual([back.lookApp, back.bootClub, back.bootRung, back.club.tier, { ...back.ctx.lookBoot }, back.bootTierPeriod], ['0.1.1+0badc0de|10b624f671e3|1.2', true, 'lite', 'lite', light('stored:tournament'), rec.pace.period],
      'both rungs found too slow under the app before: the standard rung\'s verdict is carried and the light rung\'s is not: the light hall, as new, handed the period the standard hall was found too slow on (the pixel cap\'s guard)');
    const stay = page(text, { store: storage({ ...profile('tournament'), [KEY]: both('0.1.0+b4cd722c|10b624f671e3|1.2') }), kernel: '0.1.1+0badc0de', now: day });
    assert.deepEqual([stay.bootClub, stay.ctx.lookBoot.shown, stay.ctx.lookBoot.why], [false, 'old', 'verdict-old'], 'the same record made under this app\'s two numbers: both carried, the old room');
  }
  // (d2) THE LIGHT RUNG through the page's own lines: its reports are booked under `lite`, and only when the leaf says it
  // built the light hall; a report of the other rung's tier, or of none, stores nothing; the standard hall's fields stand
  { const s3 = storage(profile('tournament')); let l = page(text, { store: s3 }); l.club.onPace(pace(SLOW));
    const top = JSON.parse(s3.map.get(KEY)), { tier: unnamed, ...bare } = pace(FAST);
    l = page(text, { store: s3, now: T0 + MIN });
    assert.deepEqual([l.bootRung, l.club.tier, l.ctx.lookBoot.why], ['lite', 'lite', 'light-new']);
    l.club.onPace(pace(FAST)); l.club.onPace(pace({ ...FAST, tier: 'high' })); l.club.onPace(bare);
    assert.deepEqual(JSON.parse(s3.map.get(KEY)), top, 'on a light-rung boot a report that names a standard tier, or none, stores nothing');
    l.club.onPace(pace({ ...FAST, tier: 'lite' }));
    const r3 = JSON.parse(s3.map.get(KEY));
    assert.deepEqual([{ ...r3, lite: null }, r3.lite?.verdict, r3.lite?.why, r3.lite?.passed, r3.lite?.at], [{ ...top, lite: null }, 'hall', 'pace-ok', true, T0 + MIN], 'the light hall\'s pass is booked under `lite`; the standard hall\'s verdict stands as it was');
    l = page(text, { store: s3, now: T0 + 2 * MIN });
    assert.deepEqual([l.ctx.lookBoot.why, l.bootRung, l.ctx.lookNextRung()], ['light-verdict', 'lite', 'lite']);
    l.club.onFailed('timeout');
    assert.deepEqual([JSON.parse(s3.map.get(KEY)).lite?.fails?.timeout, JSON.parse(s3.map.get(KEY)).fails.timeout], [1, 0], 'a failure of a light-rung boot is counted on the light rung');
    // a new app version: the carried verdict and the light hall's report are stored together under the new version
    const s6 = storage({ ...profile('tournament'), [KEY]: JSON.stringify(top) });
    l = page(text, { store: s6, kernel: '0.1.1+0badc0de', now: T0 + 30 * 24 * 60 * MIN }); l.club.onPace(pace({ ...FAST, tier: 'lite' }));
    const r6 = JSON.parse(s6.map.get(KEY));
    assert.deepEqual([r6.app, r6.verdict, r6.why, r6.at, r6.lite?.verdict], ['0.1.1+0badc0de|10b624f671e3|1.2', 'old', 'pace-median', T0, 'hall'], 'the writer reads the record with the clock: the carried verdict is stored under the new version with its first time');
    // the failure's writer reads the record with the clock as well: on a page whose record was made under another app
    // version a failure of the light hall is counted on the carried record's light rung, under the new version
    const s7 = storage({ ...profile('tournament'), [KEY]: JSON.stringify(top) });
    l = page(text, { store: s7, kernel: '0.1.1+0badc0de', now: T0 + 30 * 24 * 60 * MIN });
    assert.deepEqual([l.ctx.lookBoot.why, l.bootRung], ['light-new', 'lite']);
    l.club.onFailed('timeout');
    const r7 = JSON.parse(s7.map.get(KEY));
    assert.deepEqual([r7.app, r7.verdict, r7.why, r7.at, r7.fails.timeout, r7.lite?.fails?.timeout], ['0.1.1+0badc0de|10b624f671e3|1.2', 'old', 'pace-median', T0, 0, 1], "the failure's writer reads the record with the clock: a light hall's timeout under a carried verdict is counted on the light rung, stored under the new version");
    // ... and so does the way out: Tournament chosen anew on such a page clears the carried verdict; with both rungs carried
    // `old` (the old room, where nothing else ever writes) it is the only way back before the 90 days are over
    for (const carried of [top, { ...top, lite: { verdict: 'old', why: 'pace-median', at: T0 + MIN, passed: false, slow: 1, fails: { fetch: 0, build: 0, timeout: 0 }, failAt: null, reason: null, pace: null } }]) {
      const s8 = storage({ ...profile('tournament'), [KEY]: JSON.stringify(carried) });
      l = page(text, { store: s8, kernel: '0.1.1+0badc0de', now: T0 + 30 * 24 * 60 * MIN });
      assert.equal(l.ctx.lookBoot.shown, carried.lite ? 'old' : 'hall', 'the carried record is read at boot: the light hall, or the old room where both rungs are carried');
      assert.equal(l.ctx.lookAnew(), true, 'the way out reads the record with the clock: a carried pace old is cleared under the new app version');
      const r8 = JSON.parse(s8.map.get(KEY));
      assert.deepEqual([r8.app, r8.verdict, r8.why, 'lite' in r8], ['0.1.1+0badc0de|10b624f671e3|1.2', null, 'anew', false], 'cleared, both rungs, and stored under the new version');
      assert.equal(page(text, { store: s8, kernel: '0.1.1+0badc0de', now: T0 + 30 * 24 * 60 * MIN + MIN }).ctx.lookBoot.why, 'pass-anew', '... and the next boot is the standard hall, measured again');
    }
    // the standard rung: a report that names the light tier, or none, stores nothing; `high` is the standard rung
    const s4 = storage(profile('tournament')); l = page(text, { store: s4 }); l.club.onPace(pace({ ...FAST, tier: 'lite' })); l.club.onPace(bare);
    assert.deepEqual(s4.sets, [], 'on the standard rung a report that names the light tier, or none, stores nothing');
    l.club.onPace(pace({ ...FAST, tier: 'high' }));
    assert.deepEqual([s4.sets.length, JSON.parse(s4.map.get(KEY)).verdict, 'lite' in JSON.parse(s4.map.get(KEY))], [1, 'hall', false], 'the tier high is the standard rung');
    // a mismatch of the two versions stores nothing
    const s5 = storage(profile('tournament')); l = page(text, { store: s5 }); l.club.onFailed('mismatch: the leaf speaks stage protocol 3, the app 2');
    assert.deepEqual(s5.sets, [], 'a mismatch stores nothing');
    assert.equal(page(text, { store: s5, now: T0 + MIN }).ctx.lookBoot.why, 'pass-new', '... and the next boot asks for the hall as a first boot does');
  }
  // a hidden page as the report arrives: nothing is written
  let s2 = storage(); p = page(text, { store: s2, visible: false }); p.club.onPace(pace(SLOW));
  assert.deepEqual(s2.sets, [], 'a report on a hidden page writes nothing');
  s2 = storage(); p = page(text, { store: s2 }); p.club.onPace(pace({ ...SLOW, hall: null })); p.club.onPace(undefined);
  assert.deepEqual(s2.sets, [], 'a report without a hall writes nothing');
  // onFailed: stored once per boot; a fetch failure twice in a row holds the hall off on the third boot
  s2 = storage();
  p = page(text, { store: s2 }); p.club.onFailed('import'); p.club.onFailed('timeout'); p.club.onFailed('room: x');
  assert.deepEqual([s2.sets.length, JSON.parse(s2.map.get(KEY)).fails], [1, { fetch: 1, build: 0, timeout: 0 }], 'the first failure of a boot is the one stored');
  p = page(text, { store: s2, now: T0 + MIN }); assert.equal(p.ctx.lookBoot.why, 'pass-retry'); p.club.onFailed('import');
  p = page(text, { store: s2, now: T0 + 2 * MIN });
  assert.deepEqual([p.bootClub, p.club, p.ctx.lookBoot.why], [false, null, 'fetch-wait'], 'the third boot of a flaky network: the old room at once');
  // onFailed on a page that was HIDDEN at some moment SINCE THE STAGE'S CLOCK STARTED: a timeout is not stored. The watch
  // of the page's visibility starts when main's stage arms its bound (`onArmed`, at the first delivered frame). Hidden
  // for a moment and back; hidden as the failure arrives; hidden at the moment the watch starts; and a document that
  // cannot be listened to, hidden as the failure arrives
  const kept = (st) => (st.map.has(KEY) ? JSON.parse(st.map.get(KEY)) : null);
  s2 = storage();
  p = page(text, { store: s2 }); p.club.onArmed(); p.see('hidden'); p.see('visible'); p.club.onFailed('timeout');
  assert.deepEqual(s2.sets, [], 'a page that was hidden for a moment after the bound was armed: its timeout is not stored');
  p = page(text, { store: s2, now: T0 + MIN }); p.club.onArmed(); p.see('hidden'); p.club.onFailed('timeout: the hall\'s files or bakes were not in after 12000 ms');
  assert.deepEqual(s2.sets, [], 'hidden as the failure arrives: not stored');
  p = page(text, { store: s2, now: T0 + 2 * MIN, visible: false }); p.club.onArmed(); p.see('visible'); p.club.onFailed('timeout');
  assert.deepEqual(s2.sets, [], 'hidden at the moment the watch starts: hidden since, not stored');
  p = page(text, { store: s2, now: T0 + 3 * MIN, docEvents: false }); p.club.onArmed(); p.doc.visibilityState = 'hidden'; p.club.onFailed('timeout');
  assert.deepEqual(s2.sets, [], 'four boots in a row that timed out on a page that had been hidden since the bound was armed: nothing was stored, no `old`');
  // A HIDE BEFORE THE STAGE'S CLOCK STARTS FORGIVES NOTHING. A page that boots hidden (a background tab, a prerender)
  // delivers no frame until it is shown; the bound is armed at its first delivered frame, and from there the stage is
  // measured in sight. Hidden as it booted and shown before the first frame; hidden for a moment and back before it
  { const s3 = storage();
    let h = page(text, { store: s3, visible: false }); h.see('visible'); h.club.onArmed(); h.club.onFailed('timeout');
    assert.deepEqual([s3.sets.length, kept(s3)?.verdict ?? null, kept(s3)?.fails.timeout], [1, null, 1], 'hidden at boot, shown before the first frame, then a timeout in sight: counted');
    h = page(text, { store: s3, now: T0 + MIN }); h.see('hidden'); h.see('visible'); h.club.onArmed(); h.club.onFailed('timeout');
    assert.deepEqual([s3.sets.length, kept(s3)?.verdict, kept(s3)?.why, kept(s3)?.fails.timeout], [2, 'old', 'timeout', 2], 'hidden and back before the bound was armed, then a second timeout in sight: the old room, as for two seen timeouts');
    // before the watch nothing forgives: a stage that never armed its bound, the page hidden as the failure arrives
    const s4 = storage(); h = page(text, { store: s4 }); h.see('hidden'); h.club.onFailed('timeout');
    assert.deepEqual([s4.sets.length, kept(s4)?.fails.timeout], [1, 1], 'a timeout before the watch started is counted, seen or not');
    // the watch starts ONCE: a second call neither forgets what was seen nor listens again
    const s5 = storage(); h = page(text, { store: s5 }); h.club.onArmed(); h.see('hidden'); h.see('visible'); h.club.onArmed(); h.club.onFailed('timeout');
    assert.deepEqual([s5.sets, h.heard.length], [[], 1], 'a second onArmed forgets nothing and listens once');
  }
  assert.equal(page(text, { store: s2, now: T0 + 4 * MIN }).ctx.lookBoot.why, 'pass-new', 'and the next boot asks for the hall as a first boot does');
  // (the control: the same two timeouts on a page that stayed in sight condemn, as before)
  s2 = storage();
  p = page(text, { store: s2 }); p.club.onFailed('timeout'); p = page(text, { store: s2, now: T0 + MIN }); p.club.onFailed('timeout');
  assert.deepEqual([s2.sets.length, JSON.parse(s2.map.get(KEY)).verdict, page(text, { store: s2, now: T0 + 2 * MIN }).ctx.lookBoot.why], [2, 'old', 'light-new'], 'two timeouts in sight: the standard hall is condemned, as before (the light hall follows)');
  // only a timeout is forgiven; a page whose visibility cannot be read counts as seen; a curtain boot listens for nothing
  s2 = storage(); p = page(text, { store: s2 }); p.club.onArmed(); p.see('hidden'); p.club.onFailed('import');
  assert.deepEqual(JSON.parse(s2.map.get(KEY)).fails, { fetch: 1, build: 0, timeout: 0 }, 'a failed fetch on a hidden page is stored as on a seen one');
  s2 = storage(); p = page(text, { store: s2 }); Object.defineProperty(p.doc, 'visibilityState', { get() { throw new Error('unreadable'); } });
  assert.doesNotThrow(() => p.club.onArmed(), 'the start of the watch does not throw into main\'s stage'); p.club.onFailed('timeout');
  assert.equal(kept(s2)?.fails.timeout, 1, 'a page whose visibility cannot be read was seen: its timeout counts');
  const armed = (o) => { const x = page(text, o); x.club?.onArmed(); return x.heard.length; };
  assert.deepEqual([page(text).heard.length, armed({}), armed({ query: 'look=arena' }), armed({ scripted: true })], [0, 1, 0, 0], 'the watch is the stage boot\'s alone, and it starts as the bound is armed, not as the page boots');
  // a curtain boot measures nothing: its writers write nothing. And (the condition on the URL value
  // arena) a boot value is NEVER written into the stored profile: the boot's own lines write no storage at all, whatever the profile holds
  for (const o of [{ query: 'look=arena' }, { query: 'look=club' }, { query: 'look=arena', scripted: true }]) for (const look of [undefined, 'green', 'tournament', 'club']) {
    const before = look === undefined ? {} : profile(look);
    s2 = storage(before); p = page(text, { ...o, store: s2 });
    p.club.onPace(pace(SLOW)); p.club.onFailed('room: x'); p.ctx.lookNext();
    assert.deepEqual([p.bootFlow, s2.sets, Object.fromEntries(s2.map)], ['curtain', [], before], `?${o.query} over a stored ${look}: a curtain boot stores no verdict and leaves the profile as it was`);
  }
  // storage that dies after boot: the writers do not throw
  s2 = storage(); p = page(text, { store: s2 }); s2.dead = true;
  p.club.onPace(pace(SLOW)); p.club.onFailed('import');
  s2 = storage(); p = page(text, { store: s2 });
  p.club.onPace({ get hall() { throw new Error('unreadable'); } }); p.club.onFailed({ toString() { throw new Error('unreadable'); } });
  assert.deepEqual(s2.sets, [], 'an unreadable report or reason stores nothing, and the writers do not throw into the leaf\'s start');
  // (e) what settings and __test are told: the frozen fact, and what a reload of THIS page would show for a stored Tournament
  p = page(text, { store: storage(profile('green')) });
  assert.ok(Object.isFrozen(p.ctx.lookBoot)); assert.deepEqual({ ...p.ctx.lookBoot }, out('stored:green', 'green', 'none', null, 'stored-green'));
  assert.equal(p.ctx.lookNext(), 'hall', 'a green page on a passing device: Tournament would be the hall after a reload');
  assert.equal(page(text, { store: storage(profile('green')), renderer: gpu(SOFT) }).ctx.lookNext(), 'old', 'on a lite device: the old room (the live regrade stays)');
  assert.equal(page(text, { scripted: true }).ctx.lookNext(), 'green', 'a scripted page reloads to green: the live regrade stays for every scripted suite, on every device');
  assert.equal(page(text, { query: 'look=green' }).ctx.lookNext(), 'green', 'a pinned green page reloads to green');
  assert.equal(page(text, { query: 'look=sp' }).ctx.lookNext(), 'old');
  assert.equal(page(text, { query: 'look=tournament', scripted: true }).ctx.lookNext(), 'old', 'a scripted page that names the tournament grade reloads to the old room');
};
await ok('the boot wiring (main.js\'s own lines as text): storage reads per row, bootLook / bootClub / bootVenue, the app version, the two writers, the next boot, what settings and __test are told', () => wiring(BLOCK));
await plant('the record is read on a lite boot', BLOCK, swap("      if (tier === 'lite') return out(asked, 'old', 'none', tier, 'tier-lite');\n", "      record();\n      if (tier === 'lite') return out(asked, 'old', 'none', tier, 'tier-lite');\n"), wiring);
await plant('the writers act on a curtain boot', BLOCK, swap("const bootOnPace = (pace) => { if (bootFlow === 'stage' && lookRungOf(pace?.tier) === bootRung) lookStore(", 'const bootOnPace = (pace) => { if (lookRungOf(pace?.tier) === bootRung) lookStore('), wiring);
await plant('every failure of a boot is stored', BLOCK, swap("if (bootFlow !== 'stage' || lookFailedOnce) return;", "if (bootFlow !== 'stage') return;"), wiring);
await plant('the hidden page is not asked', BLOCK, swap("document.visibilityState === 'visible'", 'true'), wiring);
await plant('the failure\'s writer is not told that the page was hidden', BLOCK, swap('reason, lookApp, Date.now(), lookHidden(), bootRung)', 'reason, lookApp, Date.now(), false, bootRung)'), wiring);
await plant('a page that was hidden and came back is forgotten (no watch of the visibility)', BLOCK, swap("try { document.addEventListener('visibilitychange', lookHidden); }", 'try { }'), wiring);
await plant('the page\'s visibility as the watch starts is not read', BLOCK, swap('lookWasHidden = false; lookHidden(); try {', 'lookWasHidden = false; try {'), wiring);
await plant('the watch starts as the page boots (a hide before the stage\'s clock starts forgives a timeout in sight)', BLOCK, swap('const bootOnPace = (pace) =>', 'bootOnArmed(); const bootOnPace = (pace) =>'), wiring);
await plant('a report is booked whatever tier the leaf names', BLOCK, swap('lookRungOf(pace?.tier) === bootRung) lookStore(', 'true) lookStore('), wiring);
await plant('a light-rung report is booked on the standard hall\'s fields (the writer is not told the rung)', BLOCK, swap("document.visibilityState === 'visible', bootRung)", "document.visibilityState === 'visible')"), wiring);
await plant('a light-rung failure is counted against the standard hall (the writer is not told the rung)', BLOCK, swap('lookHidden(), bootRung)', 'lookHidden())'), wiring);
await plant('the tier is not handed on a light-rung boot', BLOCK, swap("bootTier = lookShown.rung === 'lite' ? 'lite' : undefined", 'bootTier = undefined'), wiring);
await plant('the light tier is handed on every boot', BLOCK, swap("bootTier = lookShown.rung === 'lite' ? 'lite' : undefined", "bootTier = 'lite'"), wiring);
await plant('the version names one number (the light hall has no generation of its own)', BLOCK, swap("const lookGen = `${LOOK_VERDICT_GEN}.${LOOK_LIGHT_GEN}`;", "const lookGen = `${LOOK_VERDICT_GEN}`;"), wiring);
await plant('the light hall\'s generation is not raised with the pixel cap (a light hall found too slow before the cap is never measured at it)', BLOCK, swap('const LOOK_LIGHT_GEN = 2;', 'const LOOK_LIGHT_GEN = 1;'), wiring);
await plant('a period nobody but the slow hall showed is handed to the leaf, through the page\'s own lines', BLOCK, swap('p.witnessed === true && p.thin !== true && ', 'p.thin !== true && '), wiring);
await plant('no period is handed with the light tier (the pixel cap would follow the device onto another display)', BLOCK, swap("bootTierPeriod = bootTier === 'lite' ? lookOldPeriod(lookRecord(lookRawSeen, lookApp, Date.now(), bootKey)) : null", 'bootTierPeriod = null'), wiring);
await plant('the handed period is read without the clock (a carried verdict hands none)', BLOCK, swap('lookOldPeriod(lookRecord(lookRawSeen, lookApp, Date.now(), bootKey))', 'lookOldPeriod(lookRecord(lookRawSeen, lookApp, undefined, bootKey))'), wiring);
await plant('the pace writer reads the record without the clock (a carried verdict is lost at the first report)', BLOCK, swap('lookAfterPace(lookRecord(lookRaw(), lookApp, Date.now(), bootKey), pace', 'lookAfterPace(lookRecord(lookRaw(), lookApp, undefined, bootKey), pace'), wiring);
await plant("the failure's writer reads the record without the clock (a light hall's failure under a carried verdict is lost)", BLOCK, swap('lookAfterFailed(lookRecord(lookRaw(), lookApp, Date.now(), bootKey), reason', 'lookAfterFailed(lookRecord(lookRaw(), lookApp, undefined, bootKey), reason'), wiring);
await plant('the way out reads the record without the clock (a carried verdict cannot be cleared)', BLOCK, swap('lookAnew(lookRecord(lookRaw(), lookApp, Date.now(), key), Date.now())', 'lookAnew(lookRecord(lookRaw(), lookApp, undefined, key), Date.now())'), wiring);
await plant('a hidden page forgives before the watch has started', BLOCK, swap('if (lookWasHidden === false && document.visibilityState', 'if (lookWasHidden !== true && document.visibilityState'), wiring);
await plant('a second start of the watch forgets what was seen', BLOCK, swap("if (bootFlow !== 'stage' || lookWasHidden !== null) return;", "if (bootFlow !== 'stage') return;"), wiring);
await plant('the watch starts on a curtain boot', BLOCK, swap("if (bootFlow !== 'stage' || lookWasHidden !== null) return;", 'if (lookWasHidden !== null) return;'), wiring);
await plant('the app version forgets the kernel stamp', BLOCK, swap('[engine.version(), document.documentElement.dataset.obHtml', "['k', document.documentElement.dataset.obHtml"), wiring);
await plant('the hall boots green', BLOCK, swap("if (lookShown.shown === 'green') bootLook = 'green';", "if (lookShown.shown !== 'old') bootLook = 'green';"), wiring);
await plant('the club look boots the arena venue', BLOCK, swap("bootVenue = lookShown.shown === 'club' ? 'club' : 'arena'", "bootVenue = 'arena'"), wiring);
await plant('a reload is asked about the stored look, not about Tournament', BLOCK, swap("settingsCtx.lookNext = () => lookAsk(() => 'tournament').shown;", "settingsCtx.lookNext = () => lookShown.shown;"), wiring);
await plant('the verdict is written into the settings object', BLOCK, swap('localStorage.setItem(LOOK_VERDICT_KEY, JSON.stringify(next))', 'localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))'), wiring);

await ok('main.js outside the block: the hand-over carries the flow and the two writers; __test has the one fact; the live regrade stands back where a reload would show the hall', async () => {
  assert.match(main, /club: bootClub \? \{ room, table, rebakeEnv, query: bootQ, venue: bootVenue, flow: bootFlow, tier: bootTier, tierPeriod: bootTierPeriod, onPace: bootOnPace, onFailed: bootOnFailed, onArmed: bootOnArmed \} : null,/);
  assert.match(main, /\bclub:\s*bootClub\s*\?\s*\{[^{}]*\}\s*:\s*null\b/, 'the identity arm\'s GUARD form still holds (no nested brace in the hand-over)');
  assert.match(main, /^    lookBoot: settingsCtx\.lookBoot \?\? null,/m);
  assert.equal(main.split('lookBoot:').length, 2, 'one fact');
  assert.equal(main.split("let bootLook = 'tournament';").length, 2);
  // the settings hook, run as text: (page's applied look, what a reload would show) -> was the live regrade made
  const at = main.indexOf('settingsCtx.applyLook = async (name) => {');
  assert.ok(at > 0);
  const hook = braced(main, at);
  const AsyncFunction = (async () => {}).constructor;
  const run = async (hookText, applied, next, name) => {
    const calls = { regrade: 0, confirm: 0, reload: 0 };
    const ctx = next === undefined ? {} : { lookNext: () => next };
    const win = { __test: { setLook: () => { calls.regrade += 1; } }, confirm: () => { calls.confirm += 1; return true; } };
    const f = new AsyncFunction('settingsCtx', 'window', 't', 'location', 'init', 'name', `let appliedLook = init; ${hookText}; await settingsCtx.applyLook(name); return appliedLook;`);
    const after = await f(ctx, win, (k) => k, { reload: () => { calls.reload += 1; } }, applied, name);
    return [calls.regrade, calls.confirm, calls.reload, after];
  };
  const hookRows = async (hookText) => {
    assert.deepEqual(await run(hookText, 'default', 'hall', 'tournament'), [0, 0, 0, 'default'], 'green page, Tournament is the hall after a reload: no live regrade to the old room (settings offers the reload)');
    assert.deepEqual(await run(hookText, 'default', 'old', 'tournament'), [1, 0, 0, 'tournament'], 'green page, Tournament is the old room: the live regrade, as before');
    assert.deepEqual(await run(hookText, 'default', 'green', 'tournament'), [1, 0, 0, 'tournament'], 'a scripted or pinned page: the live regrade, as before');
    assert.deepEqual(await run(hookText, 'default', undefined, 'tournament'), [1, 0, 0, 'tournament'], 'no decision on ctx: the live regrade, as before');
    assert.deepEqual(await run(hookText, 'default', 'hall', 'sp'), [0, 0, 0, 'default'], 'the legacy id is Tournament here too');
    assert.deepEqual(await run(hookText, 'tournament', 'hall', 'green'), [0, 1, 1, 'tournament'], 'a tournament-path page (the old room or the hall) to green: main\'s own reload offer, as before');
    assert.deepEqual(await run(hookText, 'tournament', 'hall', 'tournament'), [0, 0, 0, 'tournament']);
    assert.deepEqual(await run(hookText, 'default', 'hall', 'green'), [0, 0, 0, 'default']);
  };
  await hookRows(hook);
  await plant('the old room is shown live where the hall is due', hook, swap("if (settingsCtx.lookNext?.() === 'hall') return;", ''), hookRows);
});

// ---- 5c. THE JOIN: the stage block of startLoop hands every accepted failure and the pace facts to the record's two writers ----
// `club.stage` (main.js, between the THE STAGE marks) is run as text over the hand-over that main.js's own boot lines make
// (the real writers, the real storage rules). `reveal` is a stand-in with the block's one rule: accepted once per boot.
const STAGE_FROM = main.indexOf('// >>> THE STAGE'), STAGE_TO = main.indexOf('// <<< THE STAGE');
assert.ok(STAGE_FROM > wTo && STAGE_TO > STAGE_FROM, 'main.js: the stage block sits between its two marks');
const STAGE_BLOCK = main.slice(STAGE_FROM, STAGE_TO);
const STAGE_OBJ = braced(STAGE_BLOCK, STAGE_BLOCK.indexOf('      club.stage = {'));
const stageJoin = (objText) => {
  const boot = (o = {}) => {
    const p = page(BLOCK, { store: storage(profile('tournament')), ...o });
    const log = { reveals: [], warns: [] }, club = p.club;
    const h = new Function('club', 'machine', 'performance', 'console', 'log',
      `'use strict';\nlet over = false, told = false, ended = false, awake = true;\nconst reveal = (o) => { if (over) return false; over = true; log.reveals.push(o ?? null); return true; };\n${objText};\n`
      + 'return { end() { ended = true; }, awake: () => awake, accept: () => reveal({ hall: true }) };')(club, { is: () => false }, { now: () => 0 }, { warn: (m) => log.warns.push(String(m)) }, log);
    return { p, club, log, h, sets: () => p.store.sets.filter((k) => k === KEY).length, rec: () => (p.store.map.has(KEY) ? JSON.parse(p.store.map.get(KEY)) : null) };
  };
  // main's own two failures and the leaf's: each accepted failure is revealed once and handed to the record once, as given
  let b = boot();
  assert.deepEqual([b.club.flow, typeof b.club.stage.failed, typeof b.club.stage.report, b.club.stage.reason, b.club.stage.pace, b.club.stage.over], ['stage', 'function', 'function', null, null, false]);
  assert.equal(b.club.stage.protocol, 2, 'the stage object names the stage protocol the leaf must speak');
  b.club.stage.failed('import');
  assert.deepEqual([b.log.reveals.length, typeof b.log.reveals[0].rest, b.club.stage.reason, b.club.stage.over, b.sets()], [1, 'function', 'import', true, 1], 'a failed import: one reveal (main\'s own rest), one write');
  assert.deepEqual([b.rec()?.verdict, b.rec()?.fails, b.rec()?.reason], [null, { fetch: 1, build: 0, timeout: 0 }, 'import'], 'a failed import is a failed fetch: counted, never a verdict');
  assert.match(b.log.warns[0], /the hall could not be had \(import\)/);
  b.club.stage.failed('timeout'); b.club.stage.failed('room: late');
  assert.deepEqual([b.log.reveals.length, b.club.stage.reason, b.sets(), b.rec()?.fails], [1, 'import', 1, { fetch: 1, build: 0, timeout: 0 }], 'a second failure of the same boot is not accepted: no reveal, no write, the reason stands');
  b = boot(); b.club.stage.failed('timeout');
  assert.deepEqual([b.rec()?.verdict, b.rec()?.fails.timeout, b.rec()?.reason, b.log.reveals.length], [null, 1, 'timeout', 1], 'main\'s bound with nothing awaited (section 5d): a timeout, the first of two');
  b = boot(); const rest = () => true;
  b.club.stage.failed('room: the shell did not build', rest);
  assert.deepEqual([b.log.reveals[0].rest, b.rec()?.verdict, b.rec()?.why, b.rec()?.reason], [rest, 'old', 'build', 'room: the shell did not build'], 'the leaf\'s failure: revealed at the leaf\'s rest, stored as given (a build failure: the old room from the next boot)');
  assert.equal(page(BLOCK, { store: b.p.store }).ctx.lookBoot.why, 'verdict-old', '... and the next boot of that profile keeps the old room');
  // a failure that is NOT accepted (the hall's reveal was accepted first) is not stored
  b = boot(); b.h.accept(); b.club.stage.failed('timeout');
  assert.deepEqual([b.log.reveals.length, b.club.stage.reason, b.sets(), b.rec()], [1, null, 0, null], 'after the hall\'s reveal a late failure is nothing: no write');
  // the pace facts: handed over once, as the leaf gave them
  b = boot(); b.h.accept();
  const fast = pace(FAST);
  b.club.stage.report(fast);
  assert.deepEqual([b.club.stage.pace === fast, b.rec()?.verdict, b.rec()?.why, b.sets(), b.h.awake()], [true, 'hall', 'pace-ok', 1, true], 'the report: the facts kept, the verdict stored');
  b.club.stage.report(pace(SLOW));
  assert.deepEqual([b.club.stage.pace === fast, b.rec()?.verdict, b.sets()], [true, 'hall', 1], 'a second report is not taken');
  b = boot(); b.h.accept(); b.h.end(); b.club.stage.report(pace(SLOW));
  assert.deepEqual([b.h.awake(), b.rec()?.verdict, b.rec()?.why], [false, 'old', 'pace-median'], 'a report after the dissolve\'s end lets the loop go idle; a slow hall is stored');
  // the leaf's order on a failure: failed(reason), then at once report(facts without a hall): one write, the failure's
  b = boot(); b.club.stage.failed('assets: 1 of 4 files fell back to stand-ins (floor.color: request failed (floor-color.jpg))'); b.club.stage.report(pace({ hall: null }));
  assert.deepEqual([b.sets(), b.rec()?.fails, b.rec()?.verdict, b.club.stage.pace.hall], [1, { fetch: 1, build: 0, timeout: 0 }, null, null]);
  // neither writer can throw into the block or stop the reveal; both are feature-detected (a hand-over without them, or with junk)
  for (const junk of [() => { throw new Error('the writer threw'); }, undefined, null, 42, 'x', {}]) {
    b = boot(); b.club.onFailed = junk; b.club.onPace = junk;
    assert.doesNotThrow(() => b.club.stage.failed('import'), `failed() with onFailed = ${String(junk)}`);
    assert.deepEqual([b.log.reveals.length, b.club.stage.reason], [1, 'import'], 'the old room is revealed all the same');
    assert.doesNotThrow(() => b.club.stage.report(fast), `report() with onPace = ${String(junk)}`);
    assert.equal(b.club.stage.pace, fast);
    b = boot(); delete b.club.onFailed; delete b.club.onPace;
    assert.doesNotThrow(() => { b.club.stage.failed('timeout'); b.club.stage.report(fast); });
    assert.equal(b.log.reveals.length, 1);
  }
  // the writers are called with the reason and the facts, once each (a stand-in pair that counts)
  b = boot(); const got = { failed: [], pace: [] };
  b.club.onFailed = (r) => got.failed.push(r); b.club.onPace = (p) => got.pace.push(p);
  b.club.stage.failed('timeout: the hall\'s files or bakes were not in after 12000 ms'); b.club.stage.failed('import'); b.club.stage.report(fast); b.club.stage.report(fast);
  assert.deepEqual([got.failed, got.pace.length, got.pace[0] === fast], [['timeout: the hall\'s files or bakes were not in after 12000 ms'], 1, true]);
};
await ok('the join: the stage block hands every accepted failure (main\'s import, main\'s bound, the leaf\'s line) and the pace facts to the record\'s writers, once each, by feature detection; a writer cannot throw into the block or stop the reveal', () => stageJoin(STAGE_OBJ));
await plant('a failure\'s reason is not handed to the record', STAGE_OBJ, swap('try { club.onFailed?.(club.stage.reason); } catch { /* the record is not written: the old room is revealed all the same */ }', ''), stageJoin);
await plant('a failure after the hall\'s reveal is stored', STAGE_OBJ, (t) => swap('          if (over) return;\n          club.stage.reason = String(reason);', '          try { club.onFailed?.(String(reason)); } catch { /* */ }\n          if (over) return;\n          club.stage.reason = String(reason);')(swap('try { club.onFailed?.(club.stage.reason); } catch { /* the record is not written: the old room is revealed all the same */ }', '')(t)), stageJoin);
await plant('a writer that throws stops the reveal', STAGE_OBJ, swap('try { club.onFailed?.(club.stage.reason); } catch { /* the record is not written: the old room is revealed all the same */ }', 'club.onFailed?.(club.stage.reason);'), async (t) => { try { stageJoin(t); } catch (e) { throw e instanceof assert.AssertionError ? e : new assert.AssertionError({ message: `threw: ${e.message}` }); } });
await plant('a hand-over without the writer breaks the stage (no feature detection)', STAGE_OBJ, swap('try { club.onFailed?.(club.stage.reason); } catch {', 'try { club.onFailed(club.stage.reason); } finally {'), async (t) => { try { stageJoin(t); } catch (e) { throw e instanceof assert.AssertionError ? e : new assert.AssertionError({ message: `threw: ${e.message}` }); } });
await plant('the pace facts are not handed to the record', STAGE_OBJ, swap('try { club.onPace?.(pace); } catch { /* no verdict is stored: the next boot measures again */ }', ''), stageJoin);
await plant('a second report is taken (two verdicts from one boot)', STAGE_OBJ, swap('          if (told) return;\n', ''), stageJoin);
await plant('the failure is stored as another reason than the one revealed', STAGE_OBJ, swap('club.onFailed?.(club.stage.reason)', "club.onFailed?.('timeout')"), stageJoin);
await plant('the stage object names no protocol', STAGE_OBJ, swap('        protocol: 2,\n', ''), stageJoin);

await ok('the join, as text: the stage is made by the boot\'s verdict alone (club.flow), the tool switch is gone, and main\'s own two reasons are the classes the record expects', () => {
  assert.equal(STAGE_BLOCK.split("if (club.flow === 'stage') {").length, 2, 'the stage is made where the boot rules gave the stage flow, and nowhere else');
  assert.ok(!/club\.venue\s*===/.test(STAGE_BLOCK) && !/club\.query\.get\(/.test(STAGE_BLOCK), 'no venue test and no query read decide the stage');
  assert.ok(!/\bquery\.get\(\s*['"]club(?!timeout['"])/.test(STAGE_BLOCK) && !/PROTOTYPE/.test(main), 'no tool switch of the look and no prototype mark are left in main.js (the identity arm\'s QUERY rule, section 9, judges every parameter of the look)');
  // main's own three calls of failed(): the failed import of the leaf and the handshake's mismatch (above the block), the bound (inside it)
  assert.match(main, /\.then\(release, \(e\) => \{ release\(\); club\.stage\?\.failed\('import'\);/);
  assert.match(STAGE_BLOCK, /bound = setTimeout\(\(\) => club\.stage\.failed\(boundWhy\(\)\), STAGE_MAX_MS\);/);
  // main.js itself fails the stage at three places: the failed import (a literal reason), the handshake (a line headed `mismatch`: the entry's rows below run it) and the bound, whose reason is made
  // by `boundWhy` from what the network still owed the hall (section 5d below runs it); no place says `timeout` by itself
  assert.equal(main.split(/club\.stage\??\.failed\(/).length, 4, 'three calls of failed() in main.js');
  assert.match(main, /if \(club\.flow === 'stage' && m\.STAGE_PROTOCOL !== club\.stage\.protocol\) \{\s*clubIn = true;\s*club\.stage\.failed\(`mismatch: /, 'the handshake fails the stage with a line headed mismatch');
  const own = [...main.matchAll(/club\.stage\??\.failed\(\s*'([^']*)'\s*\)/g)].map((m) => m[1]);
  assert.deepEqual(own, ['import'], 'one literal reason: the failed import');
  assert.deepEqual(own.map((r) => R.lookFailClass(r)), ['fetch']);
  // the leaf is asked for after first paint (one animation frame after the first delivered frame), by the one import
  assert.match(STAGE_BLOCK, /deliveredWaiters\.push\(\(\) => \{ awake = true; keep\(\); try \{ club\.onArmed\?\.\(\); \} catch \{[^{}]*\} bound = setTimeout\([^;]+; requestAnimationFrame\(\(\) => \{ clubAsk\(\); \}\); \}\);/);
  assert.equal(main.split("import('../scene/club/index.js')").length, 2, 'one import site');
});

// ---- 5d. THE BOUND'S REASON: while the network still owes the hall something, the bound is a failed fetch, never a verdict ----
// A slow link must not condemn a device: two `timeout` boots keep the old room for a whole app version, a failed fetch
// never does (after two in a row: the old room at once for LOOK_FETCH_WAIT_MS, then one try more). So main's bound says
// `timeout` only when the leaf's entry had arrived AND the leaf, asked once, said that nothing it had asked the network
// for was still to arrive: the build was the slow part (also when the hall would have asked for more files later: a
// file not yet asked for is not awaited, and a device that cannot build the hall in time must be told so).
// Run as text: `boundWhy`, the timer's own call, the stage object, the entry's flag, the boot rules.
// The leaf's side is a stand-in: the ONE member it sets on the hand-over, `club.stage.pending` (what it still awaits, in
// a few words, or nothing). NO ANSWER (the member absent, not a function, throwing, unprintable) IS THE NETWORK'S SIDE:
// the old room is revealed all the same and nothing is held against the device on a guess.
const BOUND_WHY = braced(STAGE_BLOCK, STAGE_BLOCK.indexOf('      const boundWhy = () => {'));
const BOUND_CALL = /bound = setTimeout\(\(\) => (club\.stage\.failed\([^;]*\)), STAGE_MAX_MS\);/.exec(STAGE_BLOCK)?.[1];
assert.ok(BOUND_WHY.startsWith('      const boundWhy = () => {') && typeof BOUND_CALL === 'string', 'main.js: the bound\'s reason and the timer\'s call are where they were');
const LINES = Object.freeze({ entry: 'import: the bound, the entry had not arrived', silent: 'assets: the bound, no answer from the leaf', awaited: (w) => `assets: the bound, ${w}`, built: 'timeout' });
const NO_LEAF = Symbol('the leaf set nothing on the hand-over');
/** A leaf's answer that counts how often it was asked. */
const says = (answer) => { const f = () => { f.asked += 1; return answer; }; f.asked = 0; return f; };
const boundJoin = ({ why = BOUND_WHY, obj = STAGE_OBJ, call = BOUND_CALL } = {}) => {
  // one boot up to the bound: `entry` = the leaf's entry has arrived; `member` = what the leaf put on `club.stage.pending`
  const boot = ({ entry = true, member = NO_LEAF, store = storage(profile('tournament')), now = T0 } = {}) => {
    const p = page(BLOCK, { store, now });
    const log = { reveals: [], warns: [] }, club = p.club;
    const h = new Function('club', 'machine', 'performance', 'console', 'log', 'clubIn',
      `'use strict';\nlet over = false, told = false, ended = false, awake = true;\nconst reveal = (o) => { if (over) return false; over = true; log.reveals.push(o ?? null); return true; };\n${why};\n${obj};\n`
      + `return { fire() { ${call}; }, accept: () => reveal({ hall: true }) };`)(club, { is: () => false }, { now: () => 0 }, { warn: (m) => log.warns.push(String(m)) }, log, entry);
    const made = club.stage.pending;
    if (member !== NO_LEAF) club.stage.pending = member;
    return { p, club, log, h, made, cls: () => R.lookFailClass(club.stage.reason), sets: () => store.sets.filter((k) => k === KEY).length, rec: () => (store.map.has(KEY) ? JSON.parse(store.map.get(KEY)) : null) };
  };
  // (b) the entry has not arrived when the bound fires: a failed fetch; nothing is asked of a leaf that is not there
  let f = says('files not in: 3'), b = boot({ entry: false, member: f });
  assert.equal(b.made ?? null, null, 'main makes the hand-over without an answer: the leaf sets it');
  b.h.fire();
  assert.deepEqual([b.club.stage.reason, f.asked, b.log.reveals.length, typeof b.log.reveals[0].rest, b.sets()], [LINES.entry, 0, 1, 'function', 1], 'the entry not arrived at the bound: one reveal of the old room, one write, the line says what was missing');
  assert.deepEqual([b.cls(), b.rec().verdict, b.rec().fails, b.rec().reason], ['fetch', null, { fetch: 1, build: 0, timeout: 0 }, LINES.entry], '... a failed fetch: counted, never a verdict');
  assert.match(b.log.warns[0], /the hall could not be had \(import: the bound, the entry had not arrived\)/);
  // (a) the entry arrived and the leaf still awaits something of the network: a failed fetch that says what; asked ONCE
  for (const w of ['module requests not in: 5', 'files not in: 2']) {
    f = says(w); b = boot({ member: f }); b.h.fire();
    assert.deepEqual([b.club.stage.reason, f.asked, b.log.reveals.length, b.sets()], [LINES.awaited(w), 1, 1, 1], `awaited at the bound (${w}): the leaf is asked once, the line is headed as a fetch and says what was awaited`);
    assert.deepEqual([b.cls(), b.rec().verdict, b.rec().fails], ['fetch', null, { fetch: 1, build: 0, timeout: 0 }], `awaited at the bound (${w}): never a verdict`);
  }
  for (const odd of [7, true, {}, ['x']]) { // an answer that is not nothing is something awaited, whatever its type
    b = boot({ member: says(odd) }); assert.doesNotThrow(() => b.h.fire());
    assert.deepEqual([b.club.stage.reason, b.cls(), b.rec().verdict], [LINES.awaited(String(odd)), 'fetch', null], `an odd answer (${String(odd)})`);
  }
  // (c) the entry arrived and the leaf awaits nothing: everything it had asked for was in and the build was the slow part
  // (whatever it would have asked for later). `timeout`, the first of two
  for (const none of [null, undefined, '', false, 0]) {
    f = says(none); b = boot({ member: f }); b.h.fire();
    assert.deepEqual([b.club.stage.reason, f.asked, b.cls(), b.log.reveals.length], [LINES.built, 1, 'timeout', 1], `nothing awaited (${String(none)}): a timeout`);
    assert.deepEqual([b.rec().verdict, b.rec().fails], [null, { fetch: 0, build: 0, timeout: 1 }], 'one timeout: no verdict yet');
  }
  // (d) no answer: the reveal is not stopped and the failure is the network's (the safe side: a guess never blames the device)
  for (const [name, member] of [['the member as main made it', NO_LEAF], ['null', null], ['undefined', undefined], ['a number', 42], ['a string', 'x'], ['an object', {}],
    ['a function that throws', () => { throw new Error('the leaf threw'); }], ['an answer that cannot be written', () => ({ toString() { throw new Error('unprintable'); } })]]) {
    b = boot({ member });
    assert.doesNotThrow(() => b.h.fire(), `the bound with no answer (${name})`);
    assert.deepEqual([b.club.stage.reason, b.cls(), b.log.reveals.length, b.sets()], [LINES.silent, 'fetch', 1, 1], `no answer (${name}): the old room is revealed, the line says there was no answer`);
    assert.deepEqual([b.rec().verdict, b.rec().fails], [null, { fetch: 1, build: 0, timeout: 0 }], `no answer (${name}): not a timeout`);
  }
  // a bound after the hall's reveal was accepted is nothing (main clears the timer; `failed` refuses anyway)
  b = boot({ member: says('files not in: 2') }); b.h.accept(); b.h.fire();
  assert.deepEqual([b.log.reveals.length, b.club.stage.reason, b.sets()], [1, null, 0]);
  // over boots, through the page's own storage and rules. Bytes pending, then the entry missing: the third boot keeps
  // the old room at once (no leaf asked, no wait on the stage) for the hour, then ONE try more; never a verdict
  const s = storage(profile('tournament')), WAIT = R.LOOK_FETCH_WAIT_MS, stored = (st) => JSON.parse(st.map.get(KEY));
  b = boot({ store: s, now: T0, member: says('module requests not in: 9') }); b.h.fire();
  b = boot({ store: s, now: T0 + MIN, entry: false });
  assert.equal(b.p.ctx.lookBoot.why, 'pass-retry', 'boot 2 asks for the hall again'); b.h.fire();
  assert.deepEqual([stored(s).verdict, stored(s).fails, stored(s).failAt], [null, { fetch: 2, build: 0, timeout: 0 }, T0 + MIN]);
  for (const now of [T0 + 2 * MIN, T0 + MIN + WAIT - 1]) {
    const q = page(BLOCK, { store: s, now });
    assert.deepEqual([q.bootClub, q.club, q.ctx.lookBoot.shown, q.ctx.lookBoot.why], [false, null, 'old', 'fetch-wait'], 'two such boots in a row: the old room at once for the hour, no hand-over (so no leaf byte)');
  }
  b = boot({ store: s, now: T0 + MIN + WAIT });
  assert.equal(b.p.ctx.lookBoot.why, 'pass-retry', 'after the hour: one try more'); b.h.fire(); // (a leaf that gives no answer)
  assert.equal(page(BLOCK, { store: s, now: T0 + 2 * MIN + WAIT }).ctx.lookBoot.why, 'fetch-wait', 'a failure of that one try starts the hour again');
  assert.deepEqual([stored(s).verdict, stored(s).fails], [null, { fetch: 3, build: 0, timeout: 0 }], 'however many such boots: no verdict, and nothing counted against the device');
  // ... against a build that never finishes with every file in: two boots, then the old room for this app version
  const s2 = storage(profile('tournament'));
  b = boot({ store: s2, member: says(null) }); b.h.fire();
  b = boot({ store: s2, now: T0 + MIN, member: says('') }); b.h.fire();
  assert.deepEqual([stored(s2).verdict, stored(s2).why, stored(s2).fails], ['old', 'timeout', { fetch: 0, build: 0, timeout: 2 }]);
  const q2 = page(BLOCK, { store: s2, now: T0 + 2 * MIN + WAIT });
  assert.deepEqual([q2.bootClub, q2.ctx.lookBoot.why], [true, 'light-new'], 'a slow build twice: the standard hall is not asked for again and no hour ends it; the light hall is');
};
const asAssertion = (fn) => async (t) => { try { await fn(t); } catch (e) { throw e instanceof assert.AssertionError ? e : new assert.AssertionError({ message: `threw: ${e.message}` }); } };
await ok('the bound\'s reason: the entry not arrived = `import`, something still awaited = `assets` (asked of the leaf once), nothing awaited = `timeout`; no answer or a throwing answer = `assets` and the reveal goes on; over boots a slow link is held for an hour and never condemned, a slow build is condemned the second time', () => boundJoin());
const TRY_LINE = "try { const w = club.stage.pending(); why = w ? `assets: the bound, ${w}` : 'timeout'; } catch { /* no answer: the network's side */ }";
await plant('the bound says timeout whatever the leaf still awaits', BOUND_WHY, swap("why = w ? `assets: the bound, ${w}` : 'timeout';", "why = 'timeout';"), (t) => boundJoin({ why: t }));
await plant('the bound says timeout before the entry has arrived', BOUND_WHY, swap("if (!clubIn) return 'import: the bound, the entry had not arrived';", "if (!clubIn) return 'timeout';"), (t) => boundJoin({ why: t }));
await plant('a leaf that is not there is asked what it awaits', BOUND_WHY, swap("if (!clubIn) return 'import: the bound, the entry had not arrived';", ''), (t) => boundJoin({ why: t }));
await plant('a leaf that gives no answer is read as a slow device', BOUND_WHY, swap("let why = 'assets: the bound, no answer from the leaf';", "let why = 'timeout';"), (t) => boundJoin({ why: t }));
await plant('a leaf whose answer throws stops the reveal', BOUND_WHY, swap(TRY_LINE, "const w = club.stage.pending(); why = w ? `assets: the bound, ${w}` : 'timeout';"), asAssertion((t) => boundJoin({ why: t })));
await plant('a build that never finishes is never a timeout', BOUND_WHY, swap(": 'timeout'; } catch", ": 'assets: the bound, nothing'; } catch"), (t) => boundJoin({ why: t }));
await plant('the leaf is asked twice', BOUND_WHY, swap('const w = club.stage.pending();', 'club.stage.pending(); const w = club.stage.pending();'), (t) => boundJoin({ why: t }));
await plant('what was awaited is stored as a build failure (the line lost its head)', BOUND_WHY, swap('`assets: the bound, ${w}`', '`the bound, ${w}`'), (t) => boundJoin({ why: t }));
await plant('the timer says timeout by itself', BOUND_CALL, swap('boundWhy()', "'timeout'"), (t) => boundJoin({ call: t }));

// ---- 5e. THE WATCH STARTS WHERE THE STAGE'S CLOCK DOES: the first delivered frame arms the bound and starts the record's watch ----
// The line of the stage block that runs at the first delivered frame, run as text over the page's own boot lines, the
// bound's reason and the stage object. A page that boots hidden delivers no frame until it is shown, so a hide before
// this line forgives nothing; a hide after it forgives a timeout, as before.
const ARM_LINE = /deliveredWaiters\.push\(\(\) => \{ (awake = true; keep\(\); try \{ club\.onArmed\?\.\(\); \} catch \{[^{}]*\} bound = setTimeout\(\(\) => club\.stage\.failed\(boundWhy\(\)\), STAGE_MAX_MS\);) requestAnimationFrame/.exec(STAGE_BLOCK)?.[1];
assert.ok(typeof ARM_LINE === 'string', 'main.js: the first delivered frame keeps the loop awake, starts the watch and arms the bound, in one line');
const ARM_TRY = 'try { club.onArmed?.(); } catch { /* no watch: a timeout is then counted, seen or not */ } ';
const armJoin = ({ arm = ARM_LINE, block = BLOCK } = {}) => {
  // one stage boot: `first()` = the first delivered frame (the line under test); `fire()` = the timer it set; the leaf awaits nothing
  const boot = ({ store = storage(profile('tournament')), now = T0, visible = true } = {}) => {
    const p = page(block, { store, now, visible });
    const log = { reveals: [], warns: [], timers: [] }, club = p.club;
    const h = new Function('club', 'machine', 'performance', 'console', 'log', 'clubIn', 'setTimeout', 'STAGE_MAX_MS', 'keep',
      `'use strict';\nlet over = false, told = false, ended = false, awake = false, bound = null;\nconst reveal = (o) => { if (over) return false; over = true; log.reveals.push(o ?? null); return true; };\n${BOUND_WHY};\n${STAGE_OBJ};\n`
      + `return { first() { ${arm} }, bound: () => bound, awake: () => awake };`)(club, { is: () => false }, { now: () => 0 }, { warn: (m) => log.warns.push(String(m)) }, log, true, (fn, ms) => { log.timers.push({ fn, ms }); return log.timers.length; }, 25000, () => {});
    club.stage.pending = says(null);
    return { p, club, log, h, fire: () => { assert.equal(log.timers.length, 1, 'the bound was armed once'); log.timers[0].fn(); }, kept: () => (store.map.has(KEY) ? JSON.parse(store.map.get(KEY)) : null), sets: () => store.sets.filter((k) => k === KEY).length };
  };
  // the first delivered frame: the loop is kept awake, the watch starts, the bound is armed
  let b = boot();
  assert.deepEqual([b.p.heard.length, b.log.timers.length, b.h.awake()], [0, 0, false], 'before the first delivered frame: no watch, no bound');
  b.h.first();
  assert.deepEqual([b.p.heard.length, b.log.timers.length, b.log.timers[0]?.ms, b.h.bound(), b.h.awake()], [1, 1, 25000, 1, true], 'the first delivered frame starts the watch and arms the bound');
  // hidden at boot and shown before the first frame, then the bound fires in sight: counted; two such boots are the old room
  const s = storage(profile('tournament'));
  b = boot({ store: s, visible: false }); b.p.see('visible'); b.h.first(); b.fire();
  assert.deepEqual([b.club.stage.reason, b.log.reveals.length, b.sets(), b.kept()?.verdict ?? null, b.kept()?.fails.timeout], ['timeout', 1, 1, null, 1], 'a page that booted hidden and was shown before its first frame: its timeout in sight is counted');
  b = boot({ store: s, now: T0 + MIN, visible: false }); b.p.see('visible'); b.h.first(); b.fire();
  assert.deepEqual([b.sets(), b.kept()?.verdict, b.kept()?.why], [2, 'old', 'timeout'], 'two such boots: the old room, as for two timeouts in sight');
  assert.equal(page(block, { store: s, now: T0 + 2 * MIN }).ctx.lookBoot.why, 'light-new');
  // a hide after the bound was armed: forgiven as before (the bound's own timeout, and the leaf's line)
  const s2 = storage(profile('tournament'));
  b = boot({ store: s2 }); b.h.first(); b.p.see('hidden'); b.p.see('visible'); b.fire();
  assert.deepEqual([b.club.stage.reason, b.log.reveals.length, b.sets(), b.kept()], ['timeout', 1, 0, null], 'hidden for a moment after the bound was armed: the old room is revealed, nothing is stored');
  b = boot({ store: s2, now: T0 + MIN }); b.h.first(); b.p.see('hidden'); b.club.stage.failed('timeout: the hall\'s files or bakes were not in after 12000 ms');
  assert.deepEqual([b.log.reveals.length, b.sets()], [1, 0], 'the leaf\'s own timeout on a page hidden since: not stored');
  assert.equal(page(block, { store: s2, now: T0 + 2 * MIN }).ctx.lookBoot.why, 'pass-new', 'and the next boot asks for the hall as a first boot does');
  b = boot({ store: s2, now: T0 + 2 * MIN }); b.h.first(); b.p.see('hidden'); b.club.stage.failed('import');
  assert.deepEqual([b.sets(), b.kept()?.fails], [1, { fetch: 1, build: 0, timeout: 0 }], 'a failed fetch on a page hidden since is stored as ever');
  // the start of the watch is feature-detected and cannot stop the bound: junk, a throw, a hand-over without it. With no
  // watch a timeout is counted, seen or not (nothing forgives)
  for (const junk of [() => { throw new Error('the watch threw'); }, undefined, null, 42, 'x', {}]) {
    b = boot(); b.club.onArmed = junk;
    assert.doesNotThrow(() => b.h.first(), `the first delivered frame with onArmed = ${String(junk)}`);
    assert.deepEqual([b.log.timers.length, b.h.awake()], [1, true], 'the bound is armed all the same');
    b.p.see('hidden'); b.p.see('visible'); b.fire();
    assert.deepEqual([b.sets(), b.kept()?.fails.timeout], [1, 1], 'with no watch a timeout is counted');
  }
  b = boot(); delete b.club.onArmed;
  assert.doesNotThrow(() => b.h.first()); assert.equal(b.log.timers.length, 1);
};
await ok('the first delivered frame (the stage block\'s own line): the record\'s watch of the page\'s visibility starts as the bound is armed; a page hidden at boot and shown before its first frame has its timeout counted, a hide after the bound was armed is forgiven; the start of the watch is feature-detected and cannot stop the bound', () => armJoin());
await plant('the stage never starts the watch (a tab put in the background while the hall loads is condemned)', ARM_LINE, swap(ARM_TRY, ''), (t) => armJoin({ arm: t }));
await plant('a watch that throws stops the bound from being armed', ARM_LINE, swap(ARM_TRY, 'club.onArmed?.(); '), asAssertion((t) => armJoin({ arm: t })));
await plant('a hand-over without the watch breaks the first frame (no feature detection)', ARM_LINE, swap(ARM_TRY, 'try { club.onArmed(); } finally { } '), asAssertion((t) => armJoin({ arm: t })));
await plant('the watch starts as the page boots: a page hidden at boot is forgiven its timeout in sight (through the stage\'s own line)', BLOCK, swap('const bootOnPace = (pace) =>', 'bootOnArmed(); const bootOnPace = (pace) =>'), (t) => armJoin({ block: t }));

// the same lines through the rules alone, over ANY number of boots (a device model: no page), and the leaf's own lines
const boundOverBoots = (rules) => {
  const WAIT = rules.LOOK_FETCH_WAIT_MS;
  const fetched = [LINES.awaited('module requests not in: 5'), LINES.awaited('files not in: 5'), LINES.entry, LINES.silent,
    'assets: files not in: 3; room: not ready after 24000 ms (adopted late if it arrives)', "assets: files not in: 1; the hall's files or bakes were not in after 12000 ms"];
  for (const line of fetched) {
    assert.equal(rules.lookFailClass(line), 'fetch', `the class of "${line}"`);
    const d = device(rules);
    let t = T0;
    assert.equal(d.boot(t).why, 'pass-new');
    d.failed(line, t + 25000);
    assert.deepEqual(d.boot(t + MIN), out('default', 'hall', 'stage', 'base', 'pass-retry'), 'one such boot: the hall is asked for again');
    d.failed(line, t + MIN + 25000);
    for (let round = 0; round < 8; round++) { // two in a row, then one per hour, as long as the link stays slow
      const at = d.rec().failAt;
      assert.deepEqual([d.rec().verdict, d.rec().fails.build, d.rec().fails.timeout, d.rec().fails.fetch], [null, 0, 0, 2 + round], `"${line}", round ${round}: no verdict, nothing counted against the device`);
      assert.deepEqual(d.boot(at + MIN), out('default', 'old', 'none', 'base', 'fetch-wait'), 'the old room at once: no leaf asked, no wait on the stage');
      assert.equal(d.boot(at + WAIT - 1).why, 'fetch-wait', 'for the hour');
      assert.deepEqual(d.boot(at + WAIT), out('default', 'hall', 'stage', 'base', 'pass-retry'), 'then ONE try more');
      t = at + WAIT; d.failed(line, t + 25000);
    }
    assert.equal(d.rec().verdict, null, `"${line}": ten such boots, never a verdict`);
    d.pace(pace(FAST), t + WAIT + MIN);
    assert.deepEqual([d.rec().verdict, d.rec().fails], ['hall', { fetch: 0, build: 0, timeout: 0 }], 'the first boot on a good link: the hall, the run of failures ended');
  }
  // every file in and a build that never finishes: main's bare line and the leaf's two
  for (const line of [LINES.built, 'timeout: room: not ready after 24000 ms (adopted late if it arrives)', "timeout: the hall's files or bakes were not in after 12000 ms"]) {
    const d = device(rules);
    d.failed(line, T0 + 25000);
    assert.deepEqual([rules.lookFailClass(line), d.rec().verdict, d.rec().fails.timeout], ['timeout', null, 1], `"${line}": one slow build is not yet a verdict`);
    assert.equal(d.boot(T0 + MIN).why, 'pass-retry');
    d.failed(line, T0 + MIN + 25000);
    assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().fails.timeout], ['old', 'timeout', 2], `"${line}": the second makes the verdict`);
    for (const now of [T0 + 2 * MIN, T0 + 2 * MIN + 30 * WAIT]) assert.deepEqual(d.boot(now), light('default'));
  }
};
await ok('the bound over boots (the rules alone): bytes pending, the entry missing or no answer, over ten boots = no verdict, the hour\'s hold after two in a row, one try per hour after; every file in and a slow build = `old` the second time', () => boundOverBoots(R));
await plant('a line headed `assets` is not read as a fetch', RULES, swap('/^(import|assets)\\b/', '/^(import)\\b/'), (t) => boundOverBoots(load(t)));
await plant('bytes pending at the bound condemn the device', RULES, swap("cls !== 'fetch' && fails[cls] >= LOOK_TRIES[cls]", 'fails[cls] >= LOOK_TRIES[cls]'), (t) => boundOverBoots(load(t)));
await plant('no hold after two such boots (25 s on the stage at every boot)', RULES, swap('rec.fails.fetch >= LOOK_TRIES.fetch', 'rec.fails.fetch >= 99'), (t) => boundOverBoots(load(t)));
await plant('the hold after a slow link never ends', RULES, swap('now - rec.failAt < LOOK_FETCH_WAIT_MS', 'now - rec.failAt < Infinity'), (t) => boundOverBoots(load(t)));
await plant('a build that never finishes is tried on every boot', RULES, swap('build: 1, timeout: 2, fetch: 2', 'build: 1, timeout: 99, fetch: 2'), (t) => boundOverBoots(load(t)));

// THE BETWEEN-ROUNDS CASE: when the bound fires, everything the hall had asked the network for has arrived and more
// would have been asked for later (the modules are in, the maps not yet requested; or the gap of a few milliseconds
// between two rounds of requests, also over a slow link). A file not yet asked for is not awaited, so the leaf answers
// "nothing" and the bound says `timeout`. That counts ONCE and cannot alone make `old`.
const boundLine = (whyText, { entry = true, member = NO_LEAF } = {}) => new Function('clubIn', 'club', `'use strict';\n${whyText};\nreturn boundWhy();`)(entry, { stage: { pending: member === NO_LEAF ? null : member } });
const betweenRounds = (rules, whyText = BOUND_WHY) => {
  const asked = says(null), line = boundLine(whyText, { member: asked });
  assert.deepEqual([line, asked.asked, rules.lookFailClass(line)], ['timeout', 1, 'timeout'], 'everything asked for had arrived, more would have been asked for later: the bound says timeout');
  // ONE such boot: counted once, no verdict, and it never becomes one by itself
  let d = device(rules);
  assert.equal(d.boot(T0).why, 'pass-new');
  d.failed(line, T0 + 25000);
  assert.deepEqual([d.rec().verdict, d.rec().fails], [null, { fetch: 0, build: 0, timeout: 1 }], 'one such boot: counted once, no verdict');
  for (const now of [T0 + MIN, T0 + 60 * MIN, T0 + 30 * 24 * 60 * MIN]) assert.deepEqual(d.boot(now), out('default', 'hall', 'stage', 'base', 'pass-retry'), 'alone it cannot make `old`: the hall is asked for again, however much later');
  // a hall MEASURED on a later boot clears the count (the rules as they were), so a later such boot is again the first
  d.pace(pace(FAST), T0 + MIN + 9000);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().fails], ['hall', 'pace-ok', { fetch: 0, build: 0, timeout: 0 }], 'a measured hall clears the count');
  d.failed(line, T0 + 2 * MIN + 25000);
  assert.deepEqual([d.rec().verdict, d.rec().fails.timeout, d.boot(T0 + 3 * MIN).shown], ['hall', 1, 'hall'], 'the next such boot is the first of a new run: no `old`');
  // ... also a hall that was revealed without a verdict (the page was away during its window)
  d = device(rules);
  d.failed(line, T0 + 25000);
  d.pace(pace({ ...FAST, hidden: 4 }), T0 + MIN + 9000);
  assert.deepEqual([d.rec().verdict, d.rec().fails], [null, { fetch: 0, build: 0, timeout: 0 }], 'a revealed hall without a verdict clears the count too');
  d.failed(line, T0 + 2 * MIN + 25000);
  assert.deepEqual([d.rec().verdict, d.rec().fails.timeout], [null, 1]);
  // only a SECOND such boot in a row makes `old`
  d = device(rules);
  d.failed(line, T0 + 25000);
  assert.equal(d.boot(T0 + MIN).why, 'pass-retry');
  d.failed(line, T0 + MIN + 25000);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().fails.timeout], ['old', 'timeout', 2], 'the second such boot in a row: `old`');
  assert.deepEqual(d.boot(T0 + 2 * MIN), light('default'));
  // (the rules as they are, stated so that nobody has to guess: the count is per class and only a revealed hall clears
  // it. A boot that failed as a fetch between two such boots does not clear it)
  d = device(rules);
  d.failed(line, T0 + 25000); d.failed(LINES.awaited('files not in: 5'), T0 + MIN + 25000);
  assert.deepEqual([d.rec().verdict, d.rec().fails], [null, { fetch: 1, build: 0, timeout: 1 }]);
  d.failed(line, T0 + 2 * MIN + 25000);
  assert.deepEqual([d.rec().verdict, d.rec().fails], ['old', { fetch: 1, build: 0, timeout: 2 }], 'a failed fetch between two such boots is not a revealed hall: the second still makes `old`');
};
await ok('the between-rounds case (everything asked for had arrived, more would have been asked for later): the bound says `timeout`, which counts ONCE and cannot alone make `old`; a hall measured on a later boot clears the count; only a SECOND such boot in a row makes `old`', () => betweenRounds(R));
await plant('one between-rounds boot alone makes `old`', RULES, swap('build: 1, timeout: 2, fetch: 2', 'build: 1, timeout: 1, fetch: 2'), (t) => betweenRounds(load(t)));
await plant('a measured hall does not clear the count of such boots', RULES, swap('const fails = { fetch: 0, build: 0, timeout: 0 }, numbers = lookPaceNumbers(pace);', 'const fails = rec.fails, numbers = lookPaceNumbers(pace);'), (t) => betweenRounds(load(t)));
await plant('a second between-rounds boot in a row does not make `old`', RULES, swap('build: 1, timeout: 2, fetch: 2', 'build: 1, timeout: 3, fetch: 2'), (t) => betweenRounds(load(t)));
await plant('the between-rounds case is read as a failed fetch (a slow device is never told)', BOUND_WHY, swap(": 'timeout'; } catch", ": 'assets: the bound, nothing'; } catch"), (t) => betweenRounds(R, t));

// the entry's flag: `clubIn` is false until the leaf's entry module has arrived and true before the leaf's first line
// runs; a failed import leaves it false (and says `import` by itself). The leaf is handed main's own stage object: what
// it sets there is what the bound reads.
const ASK_FROM = main.indexOf('    let clubIn = false;'), ASK_TO = main.indexOf('\n', main.indexOf("console.warn('[club] the club look is unavailable"));
assert.ok(ASK_FROM > 0 && ASK_TO > ASK_FROM && ASK_FROM < STAGE_FROM, 'main.js: the entry\'s flag and the one import stand above the stage block');
const CLUB_ASK = main.slice(ASK_FROM, ASK_TO);
const entryFlag = async (text) => {
  assert.equal(text.split("import('../scene/club/index.js')").length, 2, 'the one import is in these lines');
  const turn = () => new Promise((resolve) => { setImmediate(resolve); });
  const run = (importLeaf, { protocol, flow = 'stage' } = {}) => {
    const log = { failed: [], released: 0 }, club = { flow, stage: { failed: (r) => log.failed.push(r), ...(protocol === undefined ? null : { protocol }) } };
    const h = new Function('importLeaf', 'release', 'club', 'console', 'renderer', 'scene', 'camera', 'composer', 'gi', 'machine', 'game',
      `'use strict';\n${text.replace("import('../scene/club/index.js')", 'importLeaf()')}\nreturn { clubAsk, entry: () => clubIn };`)(importLeaf, () => { log.released += 1; }, club, { warn() {} }, 1, 2, 3, 4, 5, 6, 7);
    return { h, log, club };
  };
  let arrive = null, at = null, handed = null;
  let b = run(() => new Promise((resolve) => { arrive = resolve; }));
  assert.equal(b.h.entry(), false, 'before the leaf is asked for: not arrived');
  b.h.clubAsk(); await turn();
  assert.equal(b.h.entry(), false, 'asked for and held in the network: not arrived');
  arrive({ installClub: (ctx) => { at = b.h.entry(); handed = ctx; return new Promise(() => {}); } }); await turn();
  assert.deepEqual([b.h.entry(), at, b.log.released, b.log.failed], [true, true, 0, []], 'arrived: the flag stands before the leaf\'s first line runs, whatever the install then takes');
  assert.equal(handed.stage, b.club.stage, 'the leaf is handed main\'s own stage object');
  b = run(() => Promise.reject(new TypeError('Failed to fetch dynamically imported module')));
  b.h.clubAsk(); await turn();
  assert.deepEqual([b.h.entry(), b.log.failed, b.log.released], [false, ['import'], 1], 'a failed import: never arrived; main says `import` at once');
  // THE HANDSHAKE (step 2): on a stage boot a leaf that speaks another stage protocol than main's stage object names is
  // NOT installed; main says `mismatch` at once (a class that stores nothing). A curtain boot installs whatever it says
  for (const [leaf, mine, flow, installed] of [[2, 2, 'stage', true], [undefined, undefined, 'stage', true], [undefined, 2, 'stage', false], [1, 2, 'stage', false], [3, 2, 'stage', false], [2, 3, 'stage', false], ['2', 2, 'stage', false], [9, 2, 'curtain', true], [undefined, 2, 'curtain', true]]) {
    let calls = 0;
    b = run(() => Promise.resolve({ STAGE_PROTOCOL: leaf, installClub: () => { calls += 1; return new Promise(() => {}); } }), { protocol: mine, flow });
    b.h.clubAsk(); await turn();
    assert.deepEqual([calls, b.log.failed.length, b.h.entry(), b.log.released], [installed ? 1 : 0, installed ? 0 : 1, true, installed ? 0 : 1], `a leaf of protocol ${String(leaf)} on a ${flow} boot of protocol ${String(mine)}: ${installed ? 'installed (the page is held while its install runs)' : 'not installed, one failure, and the page is let go ONCE (the release)'}; the entry had arrived either way`);
    if (!installed) assert.match(b.log.failed[0], /^mismatch: the leaf speaks stage protocol /, 'the failure is headed mismatch');
  }
  assert.equal(R.lookFailClass(`mismatch: the leaf speaks stage protocol ${String(undefined)}, the app 2`), 'mismatch', 'main reads its own line as a mismatch');
};
await ok('the entry\'s flag (main.js\'s import lines as text): false while the entry is held in the network, true before the leaf runs, false after a failed import; the leaf gets main\'s own stage object', () => entryFlag(CLUB_ASK));
await plant('the entry counts as arrived before it was asked for', CLUB_ASK, swap('let clubIn = false;', 'let clubIn = true;'), entryFlag);
await plant('the entry never counts as arrived', CLUB_ASK, swap('clubIn = true;\n        const install', 'const install'), entryFlag);
await plant('a leaf of another stage protocol is installed', CLUB_ASK, swap('m.STAGE_PROTOCOL !== club.stage.protocol', 'false'), entryFlag);
await plant('the handshake is asked of a curtain boot', CLUB_ASK, swap("club.flow === 'stage' && m.STAGE_PROTOCOL", 'm.STAGE_PROTOCOL'), entryFlag);
await plant('the mismatch is said as a build failure', CLUB_ASK, swap('club.stage.failed(`mismatch: the leaf', 'club.stage.failed(`leaf: the leaf'), entryFlag);
await plant('a leaf of another stage protocol holds the page for good', CLUB_ASK, swap('          return null;\n        }\n        clubIn = true;', '          return new Promise(() => {});\n        }\n        clubIn = true;'), entryFlag);

// ---- 6. settings.js: the sanitizer, set(), the reload offer, the picker; the seven locales -------------------------------
const sanitizer = (text) => {
  const at = text.indexOf("    if (v.look === 'sp') v.look = 'tournament';");
  assert.ok(at > 0, 'the sanitizer\'s first line is the line it was');
  const two = text.slice(at, text.indexOf('\n', text.indexOf('\n', at) + 1));
  const run = (look) => { const saved = { look }, v = { ...saved }; new Function('saved', 'v', 'DEFAULTS', two)(saved, v, { look: 'tournament' }); return v.look; };
  assert.deepEqual(['arena', 'club', 'sp', 'green', 'tournament', 'tournament-legacy', 'ARENA', undefined, 7].map(run),
    ['tournament', 'club', 'tournament', 'green', 'tournament', 'tournament', 'tournament', 'tournament', 'tournament'], 'a stored arena is rewritten to tournament where the legacy id is; club stays; nothing else is an id');
  assert.match(text, /function set\(key, value, options = \{\}\) \{\n    if \(key === 'look' && value === 'arena'\) value = 'tournament';[^\n]*\n    if \(key !== 'equipment' && key !== 'game'\) return commitSetting\(key, key === 'look' && value === 'sp' \? 'tournament' : value, options\);/, 'set() rewrites arena on the line above the legacy id\'s rewrite');
  assert.match(text, /^  const values = load\(\); clubStoredAtBoot = values\.look === 'club' \? 'club' : false; ctx\.clubLookReload = clubLookReload;/m);
};
const offerRows = async (text) => {
  const at = text.indexOf('async function clubLookReload(value) {');
  assert.ok(at > 0);
  const fn = braced(text, at);
  const AsyncFunction = (async () => {}).constructor;
  const offer = async (clubAtBoot, shown, next, value, search = '') => {
    let confirms = 0, reloads = 0, asked = 0;
    const ctx = shown === undefined ? {} : { lookBoot: { shown }, lookNext: () => { asked += 1; return next; } };
    const run = new AsyncFunction('clubStoredAtBoot', 'ctx', 'location', 'window', 't', `${fn}; await clubLookReload(${JSON.stringify(value)});`);
    await run(clubAtBoot, ctx, { search, reload: () => { reloads += 1; } }, { confirm: (body) => { assert.equal(body, 'settings.lookChangeReloadConfirm'); confirms += 1; return true; } }, (k) => k);
    assert.equal(reloads, confirms, 'a confirmed offer reloads');
    return confirms;
  };
  // rows: the profile held club at boot, what the page shows (main's fact), what a reload shows for Tournament, the new value, offered here?
  const rows = [
    [false, 'green', 'old', 'tournament', 0], [false, 'green', 'old', 'green', 0], [false, 'green', 'old', 'club', 1],          // a green page, Tournament is the old room: the live regrade (main), no offer
    [false, 'green', 'hall', 'tournament', 1], [false, 'green', 'hall', 'green', 0], [false, 'green', 'hall', 'club', 1],       // a green page, Tournament is the hall: the reload is offered
    [false, 'old', 'old', 'tournament', 0], [false, 'old', 'old', 'green', 0], [false, 'old', 'old', 'club', 1],                // the old room (-> green is main.js's own offer)
    [false, 'old', 'hall', 'tournament', 1],                                                                                    // the old room by a URL-free page whose record changed: a reload would show the hall
    [false, 'hall', 'hall', 'tournament', 0], [false, 'hall', 'old', 'tournament', 0], [false, 'hall', 'hall', 'green', 0], [false, 'hall', 'hall', 'club', 1], // the hall (-> green is main.js's own offer)
    ['club', 'club', 'hall', 'club', 0], ['club', 'club', 'hall', 'tournament', 1], ['club', 'club', 'old', 'tournament', 1], ['club', 'club', 'hall', 'green', 0],
    [false, 'green', 'green', 'tournament', 0],                                                                                 // a scripted page: a reload shows green
    [false, undefined, undefined, 'tournament', 0], [false, undefined, undefined, 'club', 1], [false, undefined, undefined, 'green', 0], ['club', undefined, undefined, 'tournament', 1], // a main.js without the decision: the old rule
  ];
  for (const [clubAtBoot, shown, next, value, wantOffer] of rows) {
    assert.equal(await offer(clubAtBoot, shown, next, value), wantOffer, `club at boot ${clubAtBoot}, page shows ${shown}, a reload shows ${next} for Tournament, new value ${value}`);
    assert.equal(await offer(clubAtBoot, shown, next, value, '?look=arena'), 0, 'a URL that pins a look gets no offer');
  }
  // step 2: a page that shows one hall where a reload would show the OTHER is offered the reload when Tournament is chosen
  // (the way out on a page that shows the light hall). Rows: the page's rung, the reload's rung (null: no hall there;
  // undefined: a main.js without the answer), the new value, offered here?
  const rungOffer = async (pageRung, nextRung, value, search = '') => {
    let confirms = 0;
    const ctx = { lookBoot: { shown: 'hall', ...(pageRung ? { rung: pageRung } : null) }, lookNext: () => 'hall', ...(nextRung === undefined ? null : { lookNextRung: () => nextRung }) };
    const run = new AsyncFunction('clubStoredAtBoot', 'ctx', 'location', 'window', 't', `${fn}; await clubLookReload(${JSON.stringify(value)});`);
    await run(false, ctx, { search, reload: () => {} }, { confirm: () => { confirms += 1; return true; } }, (k) => k);
    return confirms;
  };
  for (const [pageRung, nextRung, value, wantOffer] of [['lite', 'base', 'tournament', 1], [undefined, 'lite', 'tournament', 1], ['lite', 'lite', 'tournament', 0], [undefined, 'base', 'tournament', 0], ['lite', null, 'tournament', 0], ['lite', undefined, 'tournament', 0],
    ['lite', 'base', 'green', 0], ['lite', 'base', 'club', 1]]) {
    assert.equal(await rungOffer(pageRung, nextRung, value), wantOffer, `the page shows the hall on the rung ${pageRung ?? 'base'}, a reload shows the rung ${String(nextRung)}, new value ${value}`);
    assert.equal(await rungOffer(pageRung, nextRung, value, '?look=arena'), 0, 'a URL that pins a look gets no offer');
  }
};
await ok('settings: the sanitizer and set() rewrite a stored arena; the reload offer over every (page, new value) pair', async () => { sanitizer(settings); await offerRows(settings); });
await plant('a stored arena survives the sanitizer', settings, swap("if (saved.look === 'club') v.look = 'club';", "if (saved.look === 'club' || saved.look === 'arena') v.look = saved.look;"), sanitizer);
await plant('set() keeps arena', settings, swap("    if (key === 'look' && value === 'arena') value = 'tournament';", "    if (key === 'look' && value === 'arena2') value = 'tournament';"), sanitizer);
await plant('green to Tournament is never offered a reload', settings, swap("ctx.lookNext?.() === 'hall'", 'false'), offerRows);
await plant('the hall page is offered a reload for its own look', settings, swap("(shown === 'hall' || ctx.lookNext?.() === 'hall')", "(ctx.lookNext?.() === 'hall')"), offerRows);
await plant('a pinned URL is offered a reload', settings, swap('if (pinned || (next === shown', 'if ((next === shown'), offerRows);
await plant('a page on the light hall is not offered the reload that would show the standard hall', settings, swap("!!rung && rung !== (ctx.lookBoot?.rung ?? 'base')", 'false'), offerRows);
await plant('a reload that shows no hall counts as another rung', settings, swap('!!rung && rung !==', 'rung !=='), offerRows);
await plant('the page\'s rung is not read (every page counts as the standard hall)', settings, swap("(ctx.lookBoot?.rung ?? 'base')", "'base'"), offerRows);

await ok('settings: the picker keeps two options (tournament under settings.lookSp, green); the third is built for a profile that stores club, and only for it; the handler line is the line it was', () => {
  const at = settings.indexOf('<select id="ob-set-look">'), sel = settings.slice(at, settings.indexOf('</select>', at));
  assert.deepEqual([...sel.matchAll(/<option value="([^"]+)" data-i18n="([^"]+)"><\/option>/g)].map((m) => [m[1], m[2]]), [['tournament', 'settings.lookSp'], ['green', 'settings.lookGreen']]);
  assert.equal(sel.split('<option').length, 3, 'two options in the markup');
  assert.match(settings, /if \(v\.look === 'club' && !look\.querySelector\('option\[value="club"\]'\)\) \{\n      const clubOption = document\.createElement\('option'\);\n      clubOption\.value = 'club';\n      clubOption\.dataset\.i18n = 'settings\.lookClub';/);
  assert.equal(settings.split('document.createElement(\'option\')').length >= 2, true);
  assert.ok(!settings.includes('lookArena') && !main.includes('lookArena'), 'the arena label key is gone from the code');
  assert.ok(!settings.includes('tournament-legacy'), 'tournament-legacy is never stored and never listed');
  assert.ok(!/<option\b[^>]*\bvalue\s*=\s*(['"]?)(?:club|arena)\1/i.test(settings), 'no club or arena option in the markup (the identity arm\'s OPTION rule)');
  assert.match(settings, /if \(key === 'look'\) \{ ctx\.applyLook\?\.\(value\); ctx\.clubLookReload\?\.\(value\); \}/);
  assert.equal(settings.split('clubLookReload(').length - 1, 1, 'the only `clubLookReload(` is the definition');
  // a URL look never reaches the stored profile: settings.js reads the URL once, as a yes/no (is a look
  // pinned), never as a value; main.js never sets the look setting; so `values.look`, the one thing persist() writes, comes
  // from the stored blob (sanitized) and from set() (which rewrites arena) alone
  assert.equal(settings.split('location.search').length - 1, 1, 'one read of the URL in settings.js');
  assert.match(settings, /pinned = new URLSearchParams\(location\.search\)\.has\('look'\);/);
  assert.ok(!/\.get\(\s*['"]look['"]\s*\)/.test(settings), 'settings.js never reads the URL look\'s value');
  assert.ok(!/\.set\(\s*['"]look['"]/.test(stripComments(main)), 'main.js never sets the look setting');
  // no new import: the decision reaches settings.js through ctx, by feature detection
  assert.ok(/ctx\.lookBoot\?\.shown/.test(settings) && /ctx\.lookNext\?\.\(\)/.test(settings));
  for (const text of [settings, main]) assert.ok(!/^import[^\n]*\blook(?:Boot|Next|Decide|Record)\b/m.test(text), 'no named import of the decision');
});

await ok('the seven locales: settings.lookSp reads each locale\'s word for Tournament; settings.lookArena is gone; every key the look rows use is a filled string', () => {
  const wantSp = { en: 'Tournament', de: 'Turnier', fr: 'Tournoi', es: 'Torneo', ja: 'トーナメント', ko: '토너먼트', 'zh-CN': '锦标赛' };
  const count = new Set();
  for (const l of LOCALES) {
    const loc = JSON.parse(read(`locales/${l}.json`));
    assert.equal(loc['settings.lookSp'], wantSp[l], `${l}: settings.lookSp`);
    assert.ok(!('settings.lookArena' in loc), `${l}: settings.lookArena is gone`);
    for (const k of ['settings.look', 'settings.lookGreen', 'settings.lookClub', 'settings.lookReloadConfirm', 'settings.lookChangeReloadConfirm', 'confirm.lookReloadTitle', 'confirm.continue', 'confirm.cancel']) {
      assert.ok(typeof loc[k] === 'string' && loc[k].trim().length > 0, `${l}: ${k}`);
    }
    assert.notEqual(loc['settings.lookSp'], loc['settings.lookGreen'], `${l}: two different labels`);
    count.add(Object.keys(loc).length);
  }
  assert.equal(count.size, 1, 'the seven files carry the same number of keys');
});

// ---- 7. the bug report: the same record plus the verdict record ---------------------------------------------------------
await ok('the bug report: settings.look stays; app.lookBoot is the __test fact and app.lookVerdict the raw record, read under main.js\'s key; no new top-level section', () => {
  assert.equal(/const LOOK_VERDICT_KEY = '([^']+)';/.exec(bug)?.[1], KEY, 'bugreport.js duplicates main.js\'s key literal');
  assert.match(bug, /look: \(s\.look === 'sp' \? 'tournament' : s\.look\) \?\? null, \/\/ 'sp': the legacy look id \(GH-973\)/, 'the look line is the line it was');
  assert.match(bug, /^        lookBoot: window\.__test\?\.lookBoot \?\? null,$/m);
  assert.match(bug, /^        lookVerdict: sec\(\(\) => localStorage\.getItem\(LOOK_VERDICT_KEY\)\),$/m);
  assert.match(bug, /bundle_version: 3,/, 'the bundle version is unchanged (no new section)');
  const top = braced(bug, bug.indexOf('  return {\n    bundle_version: 3,'));
  const keys = [...top.matchAll(/^    ([a-z_]+):/gm)].map((m) => m[1]);
  assert.deepEqual(keys, ['bundle_version', 'generated_at', 'kernel_version', 'rules_version', 'app', 'settings', 'storage', 'scenarios', 'judgments', 'replay_url', 'errors', 'match_state', 'balls', 'platform'], 'the closed top-level field list');
  assert.ok(!/\.(?:setItem|removeItem)\(/.test(bug), 'the report writes no storage');
});

// ---- 8. the test launcher's old-room pin (web/tools/cdp.mjs launchChrome, option lookPin): its seed against main.js's lines ----
// The launcher is not on every host this arm runs on (the loan host has web/tools/club only). So the arm HOLDS the seed's
// text (a duplicated literal, like the tier rule), runs it as a page would, and where the launcher's file is present
// asserts that the launcher carries exactly this text.
const PIN_SEED = `(() => {
  const set = Storage.prototype.setItem;
  addEventListener('ob:look-verdict', (e) => {
    try {
      set.call(localStorage, e.detail.key, JSON.stringify({ v: 1, app: e.detail.app, verdict: 'old', why: 'pin', at: Date.now(), passed: false, slow: 0,
        fails: { fetch: 0, build: 0, timeout: 0 }, failAt: null, reason: 'pinned by the test launcher (web/tools/cdp.mjs launchChrome, lookPin)', pace: null }));
    } catch (err) { /* storage unavailable: nothing is seeded on this document */ }
  });
})();`;
/** What every suite's real-user boot must be on a passing host under the pin (`text`: main.js's lines; `seed`: the launcher's script). */
const pinned = (seed, text = BLOCK) => {
  const oldRoom = (p, asked, label) => assert.deepEqual([p.bootLook, p.bootClub, p.club, { ...p.ctx.lookBoot }], ['tournament', false, null, out(asked, 'old', 'none', 'base', 'verdict-pin')], label);
  // a real-user boot on a passing device: the old room, by the record a device that failed the pace holds; no hand-over, so no leaf byte
  let store = storage(profile('tournament')), p = page(text, { store, seed });
  oldRoom(p, 'stored:tournament', 'a pinned real-user boot: the old room, why verdict-pin, the hand-over null');
  const rec = JSON.parse(store.map.get(KEY));
  assert.deepEqual([rec.v, rec.app, rec.verdict, rec.why, rec.at, rec.passed, rec.slow, rec.fails, rec.pace], [1, p.lookApp, 'old', 'pin', T0, false, 0, { fetch: 0, build: 0, timeout: 0 }, null], 'the seeded record: a full record under the page\'s own app version, its why names the pin');
  assert.match(rec.reason, /test launcher/);
  assert.deepEqual(R.lookRecord(store.map.get(KEY), p.lookApp), { ...R.lookFresh(p.lookApp), verdict: 'old', why: 'pin', at: T0, reason: rec.reason }, 'the product\'s own reader takes it as a record (no rule bent: same key, same version rule)');
  assert.equal(R.lookRecord(store.map.get(KEY), `9.9.9+later|${p.lookApp.split('|').slice(1).join('|')}`, T0 + MIN), null, 'under another build that record is nothing, whatever the generations: a pin is never carried (every document is seeded anew, under its own version)');
  assert.deepEqual([store.gets, store.sets], [['ob-settings-v1', KEY], [KEY]], 'seeded once, as the read is announced, then read by the product');
  // whatever the profile holds: nothing, a stored arena, an unreadable blob, an older record, a hall verdict of this very version
  for (const init of [{}, profile('arena'), { 'ob-settings-v1': '{bad' }, { [KEY]: JSON.stringify(OLD('another version')) }, { [KEY]: JSON.stringify({ ...OLD('0.1.0+b4cd722c|10b624f671e3|1.2'), verdict: 'hall', why: 'pace-ok', passed: true }) }, { [KEY]: '{bad' }]) {
    p = page(text, { store: storage(init), seed });
    assert.deepEqual([p.bootClub, p.ctx.lookBoot.shown, p.ctx.lookBoot.why], [false, 'old', 'verdict-pin'], `pinned over ${JSON.stringify(init).slice(0, 60)}`);
  }
  oldRoom(page(text, { query: 'look=tournament', seed }), 'url:tournament', 'a real-user boot with the URL value tournament is pinned too');
  // under ANY build: the seed names the version the page itself announces
  for (const o of [{ kernel: '9.9.9+ffffffff' }, { html: 'abcdefabcdef' }, { kernel: null }, { html: null }, { kernel: '0.2.0+0badc0de', html: '000000000000' }]) {
    p = page(text, { ...o, seed });
    assert.deepEqual([p.ctx.lookBoot.shown, p.ctx.lookBoot.why], ['old', 'verdict-pin'], `pinned under the build ${p.lookApp}`);
  }
  // every new document is seeded: a reload, a reload after the suite cleared storage, a later boot of the same profile
  store = storage(profile('tournament'));
  for (let i = 0; i < 3; i++) { if (i === 1) store.map.clear(); p = page(text, { store, seed, now: T0 + i * MIN }); assert.equal(p.ctx.lookBoot.why, 'verdict-pin', `document ${i + 1}`); assert.equal(p.bootClub, false); }
  // a suite's storage stub put on the page AFTER document start does not unpin it (the seed kept the prototype's setItem)
  p = page(text, { seed, afterSeed: (st) => { st.setItem = () => { throw new Error('QuotaExceededError (a suite\'s stub)'); }; } });
  assert.deepEqual([p.ctx.lookBoot.shown, p.ctx.lookBoot.why], ['old', 'verdict-pin'], 'pinned under a suite\'s setItem stub');
  // boots that never ask for the record are what they were, and nothing is seeded there (no new key in their storage)
  for (const [o, shown, flow] of [[{ scripted: true }, 'green', 'none'], [{ query: 'look=green' }, 'green', 'none'], [{ query: 'look=sp' }, 'old', 'none'], [{ query: 'look=tournament', scripted: true }, 'old', 'none'],
    [{ query: 'look=arena' }, 'hall', 'curtain'], [{ query: 'look=arena', scripted: true }, 'hall', 'curtain'], [{ query: 'look=club' }, 'club', 'curtain'],
    [{ init: profile('green') }, 'green', 'none'], [{ init: profile('club') }, 'club', 'curtain'], [{ renderer: gpu(SOFT) }, 'old', 'none']]) {
    const st = storage(o.init ?? {}); p = page(text, { ...o, store: st, seed });
    assert.deepEqual([p.ctx.lookBoot.shown, p.ctx.lookBoot.flow, st.sets], [shown, flow, []], `under the pin, ?${o.query ?? ''} ${JSON.stringify(o.init ?? {})}: as without it, nothing seeded`);
  }
  // a green real-user page: the reload question is pinned too, so green -> Tournament stays the live regrade the suites pin
  store = storage(profile('green')); p = page(text, { store, seed });
  assert.equal(p.ctx.lookNext(), 'old'); assert.deepEqual(store.sets, [KEY]);
};
await ok('the launcher\'s old-room pin: its seed makes a passing host\'s real-user boot the old room through a real stored record, under any build, on every document; boots that never reach Tournament are untouched', () => pinned(PIN_SEED));
await ok('the pin\'s edges: without the seed (lookPin: false, the hall legs) the same boots show the hall; a page with no working storage cannot be pinned by a stored record', () => {
  const p = page(BLOCK, { store: storage(profile('tournament')) });
  assert.deepEqual([p.bootClub, p.bootFlow, p.ctx.lookBoot.why], [true, 'stage', 'pass-new'], 'no seed: the hall by the stage flow');
  const dead = storage(); dead.dead = true;
  const q = page(BLOCK, { store: dead, seed: PIN_SEED });
  assert.deepEqual([q.bootClub, q.ctx.lookBoot.shown], [true, 'hall'], 'KNOWN LIMIT: storage that throws on every call (a real private-mode or quota page) is not pinned; the fact says so (shown hall)');
});
await plant('THE PIN IS MISSING (the seed is not registered): a suite that expects the old room goes red', PIN_SEED, () => '', (seed) => pinned(seed));
await plant('the seed listens for another event', PIN_SEED, swap("'ob:look-verdict'", "'ob:look-record'"), (seed) => pinned(seed));
await plant('the seed names a version of its own (valid under one build only)', PIN_SEED, swap('app: e.detail.app', "app: '0.1.0+b4cd722c|10b624f671e3|1.2'"), (seed) => pinned(seed));
await plant('the seed hides its origin (the why of a measured device)', PIN_SEED, swap("why: 'pin'", "why: 'pace-median'"), (seed) => pinned(seed));
await plant('the seed writes through the page\'s own setItem (a suite\'s stub unpins it)', PIN_SEED, swap('set.call(localStorage, e.detail.key,', 'localStorage.setItem(e.detail.key,'), (seed) => pinned(seed));
await plant('the seed stores under a key of its own', PIN_SEED, swap('e.detail.key,', "'ob-look-pin',"), (seed) => pinned(seed));
await plant('main.js stops announcing the read (the pin has nothing to answer)', BLOCK, swap("window.dispatchEvent(new CustomEvent('ob:look-verdict', { detail: { app: lookApp, key: LOOK_VERDICT_KEY } }));", ''), (text) => pinned(PIN_SEED, text));
await plant('main.js announces after the read', BLOCK, swap("record: () => (lookRawSeen = lookRawAnnounced()), app: lookApp", "record: () => { const raw = lookRaw(); lookRawAnnounced(); return (lookRawSeen = raw); }, app: lookApp"), (text) => pinned(PIN_SEED, text));

// ---- 8c. the offline row through main.js's own lines: what an offline boot reads, stores, hands over and tells settings ----
const WIRE_APP = '0.1.0+b4cd722c|10b624f671e3|1.2';
const offlineWiring = (text, seed = PIN_SEED) => {
  const paceOld = JSON.stringify(OLD(WIRE_APP)), hallRec = JSON.stringify({ ...OLD(WIRE_APP), verdict: 'hall', why: 'pace-ok', passed: true });
  // a passing device, offline at boot, a page served over http(s): the old room at once. No hand-over (so no byte of the
  // leaf is asked), the record neither read nor announced, nothing stored, nothing cleared
  for (const protocol of ['http:', 'https:']) for (const [init, asked] of [[profile('tournament'), 'stored:tournament'], [{}, 'default'], [profile('arena'), 'stored:arena'],
    [{ ...profile('tournament'), [KEY]: paceOld }, 'stored:tournament'], [{ [KEY]: hallRec }, 'default'], [{ [KEY]: '{corrupt' }, 'default']]) {
    const store = storage(init), p = page(text, { store, online: false, protocol });
    assert.deepEqual([p.bootLook, p.bootClub, p.club, p.bootFlow], ['tournament', false, null, 'none'], `offline over ${protocol}: the old room, the hand-over null`);
    assert.deepEqual({ ...p.ctx.lookBoot }, out(asked, 'old', 'none', 'base', 'offline'), 'the boot fact says why');
    assert.deepEqual([store.gets, store.sets, p.announced.length, Object.fromEntries(store.map)], [['ob-settings-v1'], [], 0, init], 'the record is not read, not announced, nothing is stored or cleared');
    // the reload question, asked of the page AS IT IS NOW: offline, a reload would show the old room (and asking reads nothing)
    assert.equal(p.ctx.lookNext(), 'old');
    assert.deepEqual([store.gets, store.sets, p.announced.length], [['ob-settings-v1'], [], 0]);
  }
  // ... and once the page is online again a reload would show what the record says (the hall with none)
  let p = page(text, { store: storage(profile('green')), online: false });
  assert.deepEqual([{ ...p.ctx.lookBoot }.shown, p.ctx.lookNext()], ['green', 'old'], 'a green page, offline: Tournament would be the old room after a reload now');
  p.nav.onLine = true;
  assert.equal(p.ctx.lookNext(), 'hall', 'the same page, online again: the hall');
  // a page that booted online and shows the hall, then goes offline: a reload now would show the old room; its fact stays
  p = page(text, { store: storage(profile('tournament')) });
  assert.deepEqual([p.bootFlow, p.ctx.lookNext()], ['stage', 'hall']);
  p.nav.onLine = false;
  assert.deepEqual([p.ctx.lookNext(), { ...p.ctx.lookBoot }.shown, p.bootClub], ['old', 'hall', true]);
  // ONLY over http(s): a native shell (its bundle's own scheme) that is offline shows the hall, by the record as ever
  for (const protocol of ['app:', 'file:']) {
    const store = storage(profile('tournament'));
    p = page(text, { store, online: false, protocol });
    assert.deepEqual([p.bootClub, p.bootVenue, p.bootFlow, p.ctx.lookBoot.why, store.gets, p.announced.length], [true, 'arena', 'stage', 'pass-new', ['ob-settings-v1', KEY], 1], `offline under ${protocol}: the hall by the stage flow`);
    assert.equal(p.ctx.lookNext(), 'hall');
    assert.equal(page(text, { store: storage({ [KEY]: paceOld }), online: false, protocol }).ctx.lookBoot.why, 'light-new');
  }
  // a network state that cannot be read is not offline; neither is `true` with no working network (that is the failed fetch's path)
  p = page(text, { nav: { get onLine() { throw new Error('unreadable'); } } });
  assert.deepEqual([p.bootFlow, p.ctx.lookBoot.why], ['stage', 'pass-new'], 'an unreadable navigator.onLine: the hall is asked for');
  for (const nav of [{}, { onLine: undefined }, { onLine: null }, { onLine: true }]) assert.equal(page(text, { nav }).bootFlow, 'stage');
  // every boot that never reaches Tournament is what it is online; a lite device keeps its own fact
  for (const o of [{ scripted: true }, { query: 'look=green' }, { query: 'look=sp' }, { query: 'look=tournament', scripted: true }, { query: 'look=arena' }, { query: 'look=arena', scripted: true }, { query: 'look=club' },
    { init: profile('green') }, { init: profile('club') }, { renderer: gpu(SOFT) }, { renderer: gpu(SOFT), init: profile('tournament') }]) {
    const a = storage(o.init ?? {}), b = storage(o.init ?? {});
    const off = page(text, { ...o, store: a, online: false }), on = page(text, { ...o, store: b });
    assert.deepEqual([{ ...off.ctx.lookBoot }, off.bootLook, off.bootClub, off.bootFlow, a.gets, a.sets], [{ ...on.ctx.lookBoot }, on.bootLook, on.bootClub, on.bootFlow, b.gets, b.sets], `offline, ?${o.query ?? ''} ${JSON.stringify(o.init ?? {})}: as online`);
    assert.notEqual(off.ctx.lookBoot.why, 'offline');
  }
  // THE LAUNCHER'S PIN is unmoved: an online pinned boot is the pinned old room as ever (the arm above); offline under the
  // pin the page is the old room all the same, by the offline row, and nothing is seeded (no read was announced)
  let store = storage(profile('tournament'));
  p = page(text, { store, seed });
  assert.deepEqual([p.bootClub, p.ctx.lookBoot.why, store.sets], [false, 'verdict-pin', [KEY]], 'online under the pin: pinned');
  store = storage(profile('tournament'));
  p = page(text, { store, seed, online: false });
  assert.deepEqual([p.bootClub, { ...p.ctx.lookBoot }, store.sets, p.announced.length], [false, out('stored:tournament', 'old', 'none', 'base', 'offline'), [], 0], 'offline under the pin: the old room, nothing seeded');
  p.nav.onLine = true;
  assert.deepEqual([p.ctx.lookNext(), JSON.parse(store.map.get(KEY)).why], ['old', 'pin'], '... and back online the reload question is pinned as ever');
  // THE PLAYER'S WAY OUT is unmoved: the offline boot left a wrong `old` verdict as it was; choosing Tournament anew still
  // clears it; a reload now would still show the old room (offline), and the next online boot measures again
  store = storage({ ...profile('tournament'), [KEY]: paceOld });
  p = page(text, { store, online: false });
  assert.equal(store.map.get(KEY), paceOld, 'the offline boot did not touch the record');
  assert.equal(p.ctx.lookAnew(), true, 'the way out clears a pace verdict offline as online');
  assert.deepEqual([JSON.parse(store.map.get(KEY)).verdict, JSON.parse(store.map.get(KEY)).why, p.ctx.lookNext()], [null, 'anew', 'old']);
  assert.deepEqual({ ...page(text, { store }).ctx.lookBoot }, out('stored:tournament', 'hall', 'stage', 'base', 'pass-anew'), 'the next boot, online: the hall, measured again');
  for (const why of ['pin', 'build']) {
    const raw = JSON.stringify({ ...OLD(WIRE_APP), why });
    store = storage({ [KEY]: raw }); p = page(text, { store, online: false });
    assert.deepEqual([p.ctx.lookAnew(), store.map.get(KEY)], [false, raw], `a ${why} verdict is not cleared offline either`);
  }
};
await ok('the offline row through main.js\'s own lines: no hand-over, no record read or announced, nothing stored; the reload question answers for the page as it is now; a shell\'s scheme keeps the hall; the launcher\'s pin and the player\'s way out are unmoved', () => offlineWiring(BLOCK));
await plant('the page\'s network state is not read (every page is online)', BLOCK, swap('return { online: navigator.onLine, scheme: location.protocol };', 'return { online: true, scheme: location.protocol };'), offlineWiring);
await plant('the page\'s scheme is not read (a shell that is offline keeps the old room)', BLOCK, swap('return { online: navigator.onLine, scheme: location.protocol };', "return { online: navigator.onLine, scheme: 'https:' };"), offlineWiring);
await plant('the reload question is answered with the network state of the boot', BLOCK, (t) => swap('net: lookNet, record', 'net: lookNetAtBoot, record')(swap('  const lookAsk = (stored)', '  const lookNetWas = lookNet(), lookNetAtBoot = () => lookNetWas;\n  const lookAsk = (stored)')(t)), offlineWiring);
await plant('an offline boot reads and announces the record (the pin is seeded, a read is added)', BLOCK, swap("if (lookOffline(net?.())) return out(asked, 'old', 'none', tier, 'offline'); // before the record: an offline boot reads, clears and stores nothing\n      const rec = lookRecord(record(), app, now, screen ? screen() : null);", "const early = record();\n      if (lookOffline(net?.())) return out(asked, 'old', 'none', tier, 'offline');\n      const rec = lookRecord(early, app, now, screen ? screen() : null);"), offlineWiring);
await plant('an offline page asks for the hall through the page\'s own lines (the row is gone)', BLOCK, swap("if (lookOffline(net?.())) return out(asked, 'old', 'none', tier, 'offline');", ''), offlineWiring);

// ---- 8a. the held launch leaves NO EXTRA HISTORY ENTRY: the launcher's step, run against a stand-in page ----
// The stand-in's history follows the two rules MEASURED on the loan host with this shell: a CDP navigation and
// location.assign APPEND an entry (history.length 1 -> 2), location.replace keeps the count. What no node arm can show is
// that Chrome under launchChrome itself ends at history.length 1: that is a Mac word's leg.
const HELD_GO = `      let commitTimer = null;
      const committed = new Promise((resolve) => {
        eventHandlers.push((method, params) => {
          if (method === 'Page.frameNavigated' && params?.frame && !params.frame.parentId && params.frame.url !== 'about:blank') resolve(params.frame);
        });
        commitTimer = setTimeout(() => resolve(null), 30000);
      });
      let frame = null;
      try {
        const sent = await send('Runtime.evaluate', { expression: 'location.replace(' + JSON.stringify(url) + ')', returnByValue: true });
        if (sent?.exceptionDetails) throw new Error('launchChrome: the first navigation to ' + url + ' could not start: ' + (sent.exceptionDetails.exception?.description ?? sent.exceptionDetails.text));
        frame = await committed;
      } finally {
        clearTimeout(commitTimer); // no timer of this step outlives it (a pending one would hold a finished suite's process open)
      }
      if (!frame || !String(frame.url).startsWith('http')) {
        throw new Error('launchChrome: the first navigation to ' + url + (frame ? ' failed (the page is ' + (frame.unreachableUrl ? 'an error page for ' + frame.unreachableUrl : frame.url) + ')' : ' did not commit within 30 s'));
      }
`;
{
  const AsyncFunction = (async () => {}).constructor;
  /** A shell started at the command line's about:blank (one entry), attached, Page events on. */
  const shell = ({ fail = false, stall = false, refuse = false, noise = false } = {}) => {
    const st = { entries: ['about:blank'], sent: [], timers: new Set(), handlers: [], waits: [] };
    const emit = (frame) => st.handlers.slice().forEach((h) => h('Page.frameNavigated', { frame }));
    const go = (to, how) => {
      if (how === 'replace') st.entries[st.entries.length - 1] = to; else st.entries.push(to);
      queueMicrotask(() => {
        if (noise) { emit({ id: 'C', parentId: 'F', url: 'http://127.0.0.1:8123/frame.html' }); emit({ id: 'F', url: 'about:blank' }); }
        if (!stall) emit(fail ? { id: 'F', url: 'chrome-error://chromewebdata/', unreachableUrl: to } : { id: 'F', url: to });
      });
    };
    st.send = async (method, params) => {
      st.sent.push(method);
      if (method === 'Page.navigate') { go(params.url, 'append'); return { frameId: 'F' }; }
      assert.equal(method, 'Runtime.evaluate', 'the step sends nothing but a navigation');
      if (refuse) return { exceptionDetails: { text: 'Uncaught', exception: { description: 'SecurityError: refused' } } };
      const m = /^location\.(replace|assign)\((".*")\)$/.exec(params.expression);
      assert.ok(m, `a page call the stand-in knows: ${params.expression}`);
      go(JSON.parse(m[2]), m[1] === 'replace' ? 'replace' : 'append');
      return { result: { type: 'undefined' } };
    };
    st.setTimeout = (fn, ms) => { const id = { fn, ms }; st.timers.add(id); st.waits.push(ms); return id; };
    st.clearTimeout = (id) => { st.timers.delete(id); };
    st.run = (text, url) => new AsyncFunction('send', 'eventHandlers', 'url', 'setTimeout', 'clearTimeout', text)(st.send, st.handlers, url, st.setTimeout, st.clearTimeout).then(() => null, (e) => e);
    return st;
  };
  const tick = () => new Promise((r) => setImmediate(r));
  const heldGo = async (text = HELD_GO) => {
    assert.ok(!text.includes('`') && !text.includes('${'), 'the step holds no template literal (this arm carries it inside one)');
    // (1) the launch URL, byte for byte, replaces the blank entry: ONE entry, as after a direct launch (whose page is [url])
    for (const url of ['http://127.0.0.1:8123/app.html?seed=1', 'http://127.0.0.1:8123/app.html', 'http://127.0.0.1:8123/app.html?u=a"b\\c#r=x\'y']) {
      const st = shell({ noise: true });
      const err = await st.run(text, url);
      assert.equal(err, null, `the held step ends well on a committed page (${err && err.message})`);
      assert.deepEqual(st.entries, [url], 'history after the held launch: the launch URL alone (history.length 1), no blank entry behind it');
      assert.deepEqual(st.sent, ['Runtime.evaluate'], 'one page call, no CDP navigation');
      assert.deepEqual([st.timers.size, st.waits], [0, [30000]], 'no timer of the step outlives it');
    }
    // (2) an error page fails the launch (the caller's catch kills the half-started shell)
    let st = shell({ fail: true }), err = await st.run(text, 'http://127.0.0.1:1/app.html');
    assert.match(String(err && err.message), /^launchChrome: the first navigation to http:\/\/127\.0\.0\.1:1\/app\.html failed \(the page is an error page for http:\/\/127\.0\.0\.1:1\/app\.html\)$/);
    assert.equal(st.timers.size, 0);
    // (3) no commit of the top frame: the step waits (a child frame's commit and a blank one do not end it), then fails
    st = shell({ stall: true, noise: true });
    const pending = st.run(text, 'http://127.0.0.1:8123/app.html'); let done = false; pending.then(() => { done = true; });
    await tick(); await tick();
    assert.equal(done, false, 'the step is still waiting: neither a child frame nor about:blank is the launch URL\'s commit');
    assert.equal(st.timers.size, 1); [...st.timers][0].fn();
    err = await pending;
    assert.match(String(err && err.message), /did not commit within 30 s$/);
    assert.equal(st.timers.size, 0);
    // (4) a page that refuses the call fails the launch at once, with the page's own words
    st = shell({ refuse: true }); err = await st.run(text, 'http://127.0.0.1:8123/app.html');
    assert.match(String(err && err.message), /could not start: SecurityError: refused$/);
    assert.deepEqual([st.entries, st.timers.size], [['about:blank'], 0]);
  };
  await ok('the held launch leaves no extra history entry: its step replaces the blank entry with the launch URL, waits for the top frame\'s commit, fails on an error page or no commit, leaves no timer', () => heldGo());
  await plant('the held launch navigates by CDP (history.length 2: the blank entry stays behind the app)', HELD_GO, swap("const sent = await send('Runtime.evaluate', { expression: 'location.replace(' + JSON.stringify(url) + ')', returnByValue: true });", "const sent = await send('Page.navigate', { url });"), heldGo);
  await plant('the held launch navigates by an appending page call', HELD_GO, swap("'location.replace('", "'location.assign('"), heldGo);
  await plant('the step does not wait for the commit', HELD_GO, swap('frame = await committed;', 'frame = { url };'), heldGo);
  await plant('an error page passes as the app', HELD_GO, swap("!String(frame.url).startsWith('http')", 'false'), heldGo);
  await plant('a child frame\'s commit ends the step', HELD_GO, swap('!params.frame.parentId && ', ''), heldGo);
  await plant('the step leaves its timer running', HELD_GO, swap('clearTimeout(commitTimer);', ''), heldGo);
}

await ok('the launcher\'s file, where this host has it: it carries the seed text, registers it for every new document, holds the first real-user document back, names the opt-out and says the pin\'s state', () => {
  const cdpUrl = new URL('../cdp.mjs', import.meta.url);
  if (!fs.existsSync(cdpUrl)) { console.log('   SKIP the launcher\'s own text: web/tools/cdp.mjs is not on this host (the loan host has web/tools/club only); the seed above ran from this arm\'s copy'); return; }
  const cdp = fs.readFileSync(cdpUrl, 'utf8');
  const a = cdp.indexOf('// >>> LOOK-PIN-SEED'), b = cdp.indexOf('// <<< LOOK-PIN-SEED');
  assert.ok(a > 0 && b > a, 'the seed sits between its two marks in cdp.mjs');
  assert.equal(/const LOOK_PIN_SEED = `([\s\S]*?)`;/.exec(cdp.slice(a, b))?.[1], PIN_SEED, 'the launcher\'s seed is not the text this arm ran: change both or neither');
  const fn = cdp.slice(cdp.indexOf('export async function launchChrome(url, {'), cdp.indexOf('/** ---- GH-725 review r9 P2-1: a DERIVED endpoint'));
  assert.match(fn, /^export async function launchChrome\(url, \{[^}]*\blookPin = true \} = \{\}\) \{/, 'the ONE opt-out is the launch option lookPin, on by default');
  assert.match(fn, /if \(lookPin\) await send\('Page\.addScriptToEvaluateOnNewDocument', \{ source: LOOK_PIN_SEED \}\);/, 'registered for every new document of the page, on every launch');
  assert.match(fn, /lookSeedFirst \? 'about:blank' : url,/); assert.match(fn, /\(lookSeedFirst \? t\.url === 'about:blank' : t\.url\.startsWith\('http'\)\)/);
  // the held first document REPLACES the blank entry (no extra history entry): the step's text is the text
  // this arm ran above against a stand-in page (HELD_GO); that history.length is 1 after a launch through this very function
  // in this very shell is a browser fact, a Mac word's (the report names the leg)
  const g0 = fn.indexOf('// >>> LOOK-HELD-GO'), g1 = fn.indexOf('      // <<< LOOK-HELD-GO');
  assert.ok(g0 > 0 && g1 > g0, 'the held launch\'s step sits between its two marks in launchChrome');
  assert.equal(fn.slice(fn.indexOf('      let commitTimer = null;', g0), g1), HELD_GO, 'the launcher\'s held step is not the text this arm ran: change both or neither');
  assert.match(fn, /if \(lookSeedFirst\) \{\n(?:\s+\/\/[^\n]*\n)+\s+let commitTimer = null;/, 'the step runs on a held launch only (a direct launch is the launch it was)');
  assert.ok(!/send\(\s*'Page\.navigate'/.test(fn), 'launchChrome never navigates by Page.navigate: from about:blank that APPENDS a history entry (history.length 2, measured on the loan host with this shell)');
  assert.ok(!/location\.(?:assign\(|href\s*=)/.test(fn), '... nor by an appending page call');
  assert.ok(fn.indexOf("await send('Page.addScriptToEvaluateOnNewDocument'") < g0, 'the seed is registered before the navigation');
  assert.ok(fn.indexOf("await send('Page.enable')") < g0, 'Page events are on before the step');
  assert.match(fn, /console\.error\(lookPin\n\s+\? '\[launch\] look pin ON: /); assert.match(fn, /: '\[launch\] look pin OFF \(lookPin: false\): /);
  assert.equal(fn.split('lookPin').length - 1 >= 6, true);
  // which launches hold their first document back: a real-user boot of the app page, under the pin (the rule's own lines, as text)
  const r0 = fn.indexOf('  const lookScripted = (() => {'), r1 = fn.indexOf('\n', fn.indexOf('  const lookSeedFirst = '));
  const first = (url, lookPin = true) => new Function('url', 'lookPin', `${fn.slice(r0, r1)}\n; return lookSeedFirst;`)(url, lookPin);
  const U = 'http://127.0.0.1:8123/';
  for (const [url, want] of [[`${U}app.html?seed=1`, true], [`${U}app.html`, true], [`${U}app.html#r=abc`, true], [`${U}app.html?seed=1&obtool=0`, true], [`${U}app.html?cinema=0`, true],
    [`${U}app.html?seed=1&obtool=1`, false], [`${U}app.html?obtool&seed=1`, false], [`${U}app.html?cinema=1`, false], [`${U}index.html`, false], [`${U}tools/club/dev-room.html?view=wide`, false], ['not a url', false]]) {
    assert.equal(first(url), want, `first document held back for ${url}`);
    assert.equal(first(url, false), false, 'never with the pin off: the launch is the launch it was');
  }
});

// ---- 8b. a player's way out, through the page's own lines: main.js's boot block, its settings hook, settings.js's offer ----
{
  const AsyncFunction = (async () => {}).constructor;
  const HOOK = braced(main, main.indexOf('settingsCtx.applyLook = async (name) => {'));
  const OFFER = braced(settings, settings.indexOf('async function clubLookReload(value) {'));
  const PAGE_APP = '0.1.0+b4cd722c|10b624f671e3|1.2';
  /** The player picks `value` in the look picker of page `p` (whose applied grade is `applied`): settings.js's handler line, in its order. */
  const choose = async (p, applied, value, { hook = HOOK, accept = false } = {}) => {
    const calls = { regrade: 0, confirms: [], reloads: 0 };
    const win = { __test: { setLook: () => { calls.regrade += 1; } }, confirm: (body) => { calls.confirms.push(body); return accept; } };
    const loc = { search: '', reload: () => { calls.reloads += 1; } }, t = (k) => k;
    // `ctx.applyLook?.(value); ctx.clubLookReload?.(value);`: both start synchronously, in this order, neither is awaited
    const applyP = new AsyncFunction('settingsCtx', 'window', 't', 'location', 'init', 'name', `let appliedLook = init; ${hook}; const done = settingsCtx.applyLook(name); return done.then(() => appliedLook);`)(p.ctx, win, t, loc, applied, value);
    const offerP = new AsyncFunction('clubStoredAtBoot', 'ctx', 'location', 'window', 't', `${OFFER}; await clubLookReload(${JSON.stringify(value)});`)(false, p.ctx, loc, win, t);
    const after = await applyP; await offerP;
    return { ...calls, applied: after };
  };
  const stored = (store) => (store.map.has(KEY) ? JSON.parse(store.map.get(KEY)) : null);
  const wayOut = async (text = BLOCK, hook = HOOK) => {
    // (1) a device condemned by one slow boot: the picker shows Tournament, the page shows the LIGHT hall (step 2)
    let store = storage({ ...profile('tournament'), [KEY]: JSON.stringify(OLD(PAGE_APP)) }), p = page(text, { store });
    assert.deepEqual([p.ctx.lookBoot.shown, p.ctx.lookBoot.why], ['hall', 'light-new']);
    // the player picks Green (a select fires no change for the option it shows): main's own offer; declined, the page stays the old room
    let r = await choose(p, 'tournament', 'green', { hook });
    assert.deepEqual([r.regrade, r.confirms, r.reloads, stored(store).verdict], [0, ['settings.lookReloadConfirm'], 0, 'old'], 'Green on the light hall: the existing offer, the record untouched');
    // ... and Tournament again: the record is cleared BEFORE the reload question, the existing reload confirm is offered, nothing swaps live
    r = await choose(p, 'tournament', 'tournament', { hook });
    assert.deepEqual([r.regrade, r.confirms, r.reloads, r.applied], [0, ['settings.lookChangeReloadConfirm'], 0, 'tournament'], 'Tournament anew: the reload is offered (no new string)');
    assert.deepEqual([stored(store).verdict, stored(store).why, stored(store).slow, stored(store).fails, stored(store).app], [null, 'anew', 0, { fetch: 0, build: 0, timeout: 0 }, PAGE_APP]);
    assert.deepEqual({ ...p.ctx.lookBoot }.shown, 'hall', 'the running page\'s fact stays: nothing swaps under it');
    // declined: the next boot handles the state by itself (the hall, measured again); accepted: the same boot, now
    let q = page(text, { store });
    assert.deepEqual([q.bootClub, q.bootFlow, { ...q.ctx.lookBoot }], [true, 'stage', out('stored:tournament', 'hall', 'stage', 'base', 'pass-anew')], 'the next boot after the way out');
    q.club.onPace(pace(FAST));
    assert.deepEqual([stored(store).verdict, stored(store).why], ['hall', 'pace-ok']);
    // an accepted offer reloads
    store = storage({ ...profile('tournament'), [KEY]: JSON.stringify(OLD(PAGE_APP)) }); p = page(text, { store });
    r = await choose(p, 'tournament', 'tournament', { hook, accept: true });
    assert.deepEqual([r.confirms.length, r.reloads], [1, 1]);
    // (1b) a device condemned on BOTH rungs (the page shows the old room, as a step-1 device's did): the same way out
    // and the same offer; the light hall's record goes with the verdict
    store = storage({ ...profile('tournament'), [KEY]: JSON.stringify(OLD2(PAGE_APP)) }); p = page(text, { store });
    assert.deepEqual([p.ctx.lookBoot.shown, p.ctx.lookBoot.why], ['old', 'verdict-old']);
    r = await choose(p, 'tournament', 'tournament', { hook });
    assert.deepEqual([r.regrade, r.confirms, stored(store).verdict, stored(store).why, 'lite' in stored(store)], [0, ['settings.lookChangeReloadConfirm'], null, 'anew', false], 'Tournament anew on the old room: both rungs cleared, the reload offered');
    assert.equal(page(text, { store }).ctx.lookBoot.why, 'pass-anew', 'the next boot: the standard hall, measured again');
    // (2) the player took the Green reload first: a green page; Tournament clears, offers, and shows no old room in between
    store = storage({ ...profile('green'), [KEY]: JSON.stringify({ ...OLD(PAGE_APP), why: 'timeout', fails: { fetch: 0, build: 0, timeout: 2 } }) }); p = page(text, { store });
    assert.equal(p.ctx.lookBoot.shown, 'green');
    r = await choose(p, 'default', 'tournament', { hook });
    assert.deepEqual([r.regrade, r.confirms, r.applied, stored(store).why, stored(store).fails.timeout], [0, ['settings.lookChangeReloadConfirm'], 'default', 'anew', 0], 'from a green page: a timeout verdict cleared, the reload offered, no live regrade to the old room');
    // (3) a build verdict stays: Tournament is the old room, as it was (the live regrade on a green page, no offer)
    for (const [look, applied, regrade] of [['tournament', 'tournament', 0], ['green', 'default', 1]]) {
      store = storage({ ...profile(look), [KEY]: JSON.stringify({ ...OLD(PAGE_APP), why: 'build' }) }); p = page(text, { store });
      const sets = store.sets.length;
      r = await choose(p, applied, 'tournament', { hook });
      assert.deepEqual([r.regrade, r.confirms, stored(store).verdict, stored(store).why, store.sets.length - sets], [regrade, [], 'old', 'build', 0], `a build verdict is not the player's to clear (stored ${look})`);
    }
    // (4) UNDER THE TEST LAUNCHER'S PIN a suite cannot unpin itself through the settings API: the pin's record is untouched
    for (const [look, applied, regrade] of [['tournament', 'tournament', 0], ['green', 'default', 1]]) {
      store = storage(profile(look)); p = page(text, { store, seed: PIN_SEED });
      for (let i = 0; i < 2; i++) {
        r = await choose(p, i === 0 ? applied : 'tournament', 'tournament', { hook });
        assert.deepEqual([r.regrade, r.confirms], [i === 0 ? regrade : 0, []], `pinned, stored ${look}, choice ${i + 1}: no offer, the suites' live regrade as before`);
        assert.deepEqual([stored(store).verdict, stored(store).why], ['old', 'pin'], 'the pin\'s record stands');
      }
      assert.equal(p.ctx.lookAnew(), false, 'asked directly: nothing cleared');
      assert.deepEqual([stored(store).why, p.ctx.lookNext()], ['pin', 'old']);
      q = page(text, { store, seed: PIN_SEED });
      assert.equal(q.bootClub, false, 'and the next pinned boot is the old room');
    }
    // (5) nothing to clear, nothing written: the hall's own page, a device with no record, a lite device
    for (const o of [{ init: { ...profile('tournament'), [KEY]: JSON.stringify({ ...OLD(PAGE_APP), verdict: 'hall', why: 'pace-ok', passed: true }) }, applied: 'tournament' }, { init: profile('tournament'), applied: 'tournament' }, { init: profile('green'), applied: 'default', renderer: gpu(SOFT) }]) {
      store = storage(o.init); p = page(text, { store, renderer: o.renderer ?? gpu(HARD) });
      r = await choose(p, o.applied, 'tournament', { hook });
      assert.deepEqual(store.sets, [], 'no record is written where there is nothing to clear');
    }
    // (6) Green never clears; a main.js without the way out (a stale one) changes nothing and does not throw
    store = storage({ ...profile('tournament'), [KEY]: JSON.stringify(OLD(PAGE_APP)) }); p = page(text, { store });
    delete p.ctx.lookAnew;
    r = await choose(p, 'tournament', 'tournament', { hook });
    assert.deepEqual([r.confirms, stored(store).verdict], [[], 'old']);
    // (7) OFFLINE (the offline row): a reload now would show the old room, so Green to Tournament is the live regrade to
    // the old room with no reload question, as on a device that keeps the old room; the choice is stored by settings.js
    // as ever, the way out still clears a wrong verdict, and the next ONLINE boot is the hall
    store = storage(profile('green')); p = page(text, { store, online: false });
    assert.deepEqual([p.ctx.lookBoot.shown, p.ctx.lookNext()], ['green', 'old']);
    r = await choose(p, 'default', 'tournament', { hook });
    assert.deepEqual([r.regrade, r.confirms, r.reloads, r.applied, store.sets], [1, [], 0, 'tournament', []], 'offline, Green to Tournament: the live regrade, no offer, nothing stored by main');
    store = storage({ ...profile('green'), [KEY]: JSON.stringify(OLD(PAGE_APP)) }); p = page(text, { store, online: false });
    r = await choose(p, 'default', 'tournament', { hook });
    assert.deepEqual([r.regrade, r.confirms, r.applied, stored(store).verdict, stored(store).why], [1, [], 'tournament', null, 'anew'], 'offline with a wrong verdict on record: cleared all the same, the old room live, no offer');
    q = page(text, { store: storage({ ...profile('tournament'), [KEY]: store.map.get(KEY) }) });
    assert.deepEqual([q.bootFlow, q.ctx.lookBoot.why], ['stage', 'pass-anew'], 'the next online boot: the hall, measured again');
    // ... and the same green page back online: the reload is offered, as before
    store = storage(profile('green')); p = page(text, { store, online: false }); p.nav.onLine = true;
    r = await choose(p, 'default', 'tournament', { hook });
    assert.deepEqual([r.regrade, r.confirms], [0, ['settings.lookChangeReloadConfirm']]);
  };
  await ok('a player\'s way out, through the page\'s own lines: Green and Tournament again clears a pace or timeout verdict and offers the existing reload; a build verdict stays; under the launcher\'s pin nothing can be cleared', () => wayOut());
  await plant('choosing Tournament does not clear the record', HOOK, swap("if (name === 'tournament') settingsCtx.lookAnew?.();", ''), (hook) => wayOut(BLOCK, hook));
  await plant('choosing Green clears the record', HOOK, swap("if (name === 'tournament') settingsCtx.lookAnew?.();", 'settingsCtx.lookAnew?.();'), (hook) => wayOut(BLOCK, hook));
  await plant('the record is cleared after the reload question was asked', HOOK, swap("if (name === 'tournament') settingsCtx.lookAnew?.();", "if (name === 'tournament') Promise.resolve().then(() => settingsCtx.lookAnew?.());"), (hook) => wayOut(BLOCK, hook));
  await plant('the way out erases whatever is stored (a suite unpins itself)', BLOCK, swap('lookStore(() => lookFile(lookAnew(lookRecord(lookRaw(), lookApp, Date.now(), key), Date.now()), key, Date.now()));', "lookStore(() => ({ ...lookFresh(lookApp), why: 'anew' }));"), (text) => wayOut(text));
  await plant('the way out is not on ctx', BLOCK, swap('settingsCtx.lookAnew = () =>', 'const lookAnewUnused = () =>'), (text) => wayOut(text));
  await plant('a page on the light hall is not offered the reload after the way out (the reload\'s rung is not on ctx)', BLOCK, swap("  settingsCtx.lookNextRung = () => {\n    const d = lookAsk(() => 'tournament');\n    return d.shown === 'hall' ? (d.rung ?? 'base') : null;\n  };\n", ''), (text) => wayOut(text));
  await plant('the reload\'s rung is answered with the rung of this boot', BLOCK, swap("return d.shown === 'hall' ? (d.rung ?? 'base') : null;", 'return bootRung;'), (text) => wayOut(text));
}

// ---- 9. the identity arm's text rules over the seam files as they stand (its judges are pure; nothing here reads git) ----
await ok('the identity arm\'s rules over the seams as they stand: SEAM, GUARD, OPTION, IMPORT and QUERY hold (the tier switch once inside the boot rules, the budget once inside the guarded block, no other parameter of the look); its locale rule holds for the lane\'s keys', async () => {
  const id = await import('./test-club-identity.mjs');
  assert.deepEqual(id.judgeGuard(main), [], 'GUARD');
  const tips = LOCALES.map((locale) => { const tip = JSON.parse(read(`locales/${locale}.json`)); return { locale, tip, base: Object.fromEntries(Object.entries(tip).filter(([k]) => !id.LANE_LOCALE_KEYS.includes(k))) }; });
  assert.deepEqual(id.judgeSeams({ mainJs: main, settingsJs: settings }, tips), [], 'SEAM, OPTION and LOCALE (the tree form: each locale carries the lane\'s keys as filled strings)');
  for (const { locale, tip } of tips) for (const k of id.LANE_LOCALE_KEYS) assert.ok(k in tip, `${locale}: ${k}`);
  assert.deepEqual(id.LANE_LOCALE_KEYS, ['settings.lookClub', 'settings.lookChangeReloadConfirm'], 'the lane\'s keys: the arena label is gone');
  const files = [{ path: 'web/app/main.js', text: main }, { path: 'web/app/settings.js', text: settings }, { path: 'web/app/bugreport.js', text: bug },
    ...LOCALES.map((l) => ({ path: `web/app/locales/${l}.json`, text: read(`locales/${l}.json`) }))];
  const imp = id.judgeImports(files);
  assert.deepEqual(imp.failures, [], 'IMPORT'); assert.equal(imp.allowed, 1, 'the one dynamic import of the leaf');
  const qry = id.judgeQuery(files);
  assert.deepEqual(qry.failures, [], 'QUERY');
  assert.deepEqual([qry.allowed, qry.tierReads], [1, 1], 'one guarded `clubtimeout`, one `clubtier` inside the boot rules');
  assert.equal(main.split("'clubtier'").length, 2, 'main.js names the tier switch once');
  assert.ok(main.indexOf("'clubtier'") > rFrom && main.indexOf("'clubtier'") < rTo, 'and it does so inside the boot rules');
  // the same judge over a main.js that reads the tier switch a second time, or outside the rules: red
  assert.ok(id.judgeQuery([{ path: 'web/app/main.js', text: main.replace("const forced = bootQ.get('clubtier');", "const forced = bootQ.get('clubtier'), again = bootQ.get('clubtier');") }]).failures.some((f) => f.code === 'QUERY'), 'a second read inside the rules is red');
  assert.ok(id.judgeQuery([{ path: 'web/app/main.js', text: main.replace('  // <<< LOOK-BOOT-RULES', "  // <<< LOOK-BOOT-RULES\n  const late = bootQ.get('clubtier');") }]).failures.some((f) => f.code === 'QUERY'), 'a read outside the rules is red');
  assert.ok(id.judgeQuery([{ path: 'web/app/main.js', text: main.replace("if (club.flow === 'stage') {", "if (club.flow === 'stage' || club.query.get('clubdark') === '1') {") }]).failures.some((f) => f.code === 'QUERY' && /clubdark/.test(f.msg)), 'a tool switch of the look in the stage block is red');
});

// ---- 4e. THE STALL (a slow boot in doubt) AND THE LAPSE OF A BUILD FAILURE'S `old` ------------------------------------
// (placed last in the file: its last rows boot the page's own lines through section 5's `page`)
// A STALL: a window the leaf closed `slow` (ten seconds of counted frames that never made the minimum) whose median is at
// or under the floor: long stalls among frames in step. lookJudgePace answers `old`, why `pace-stall`, and the record's
// rule counts it as it counts a thin period: ONE such boot never condemns, the second slow boot in a row does.
const STALL = { hall: { frames: 55, median: PERIOD, p95: 2100, over: 0.07, complete: false, closedBy: 'slow' }, stage: BUSY };
const CRAWL = { hall: { frames: 40, median: 250, p95: 260, over: 1, complete: false, closedBy: 'slow' }, stage: BUSY };
const ROOM = out('default', 'old', 'none', 'base', 'verdict-old'), STANDARD = (why) => out('default', 'hall', 'stage', 'base', why);
const state = (d) => [d.rec().verdict, d.rec().why, d.rec().slow, d.rec().passed];
const stallRules = (rules) => {
  assert.deepEqual(rules.lookJudgePace(pace(STALL), true), { verdict: 'old', why: 'pace-stall' }, 'the judge names a stall');
  assert.ok(rules.LOOK_PACE_WHYS.includes('pace-stall') && rules.LOOK_ANEW_WHYS.includes('pace-stall'), 'a stall is a pace why: carried (section 4d runs every why of the list) and the player\'s to clear');
  // ONE stall never condemns: a device that never passed keeps the hall, in doubt, and is measured again
  let d = device(rules);
  assert.deepEqual(d.boot(T0), STANDARD('pass-new'));
  d.pace(pace(STALL), T0);
  assert.deepEqual(state(d), ['hall', 'pace-doubt', 1, false], 'one stall on a device without standing: doubt, still the hall, no standing given');
  assert.deepEqual(d.boot(T0 + MIN), STANDARD('pass-verdict'), 'the next boot shows the standard hall and measures again');
  // the second in a row condemns, by its own why; the light hall follows
  d.pace(pace(STALL), T0 + MIN);
  assert.deepEqual(state(d), ['old', 'pace-stall', 2, false], 'two stalls in a row: the standard hall is condemned');
  assert.deepEqual(d.boot(T0 + 2 * MIN), light('default'), 'condemned by two stalls: the light hall');
  // a device WITH standing: the same two steps
  d = device(rules); d.pace(pace(FAST), T0); d.pace(pace(STALL), T0 + MIN);
  assert.deepEqual(state(d), ['hall', 'pace-doubt', 1, true], 'one stall after a pass: doubt');
  d.pace(pace(STALL), T0 + 2 * MIN);
  assert.deepEqual(state(d), ['old', 'pace-stall', 2, true]);
  // a pass on a WITNESSED period between two stalls ends the run
  d = device(rules); d.pace(pace(STALL), T0); d.pace(pace(FAST), T0 + MIN); d.pace(pace(STALL), T0 + 2 * MIN);
  assert.deepEqual(state(d), ['hall', 'pace-doubt', 1, true], 'stall, a witnessed pass, stall: one slow boot again, not two');
  // a pass WITHOUT a witness between them ends nothing
  d = device(rules); d.pace(pace(STALL), T0); d.pace(pace({ ...FAST, witnessed: false }), T0 + MIN);
  assert.deepEqual(state(d), ['hall', 'pace-ok', 1, false], 'stall, then a pass without a witness: the slow run stands');
  d.pace(pace(STALL), T0 + 2 * MIN);
  assert.deepEqual(state(d), ['old', 'pace-stall', 2, false], 'stall, an unwitnessed pass, stall: two in a row');
  // a stall beside the other kinds of slow boot: the run is one run, the verdict takes the second boot's why
  const THIN = { ...SLOW, thin: true };
  d = device(rules); d.pace(pace(STALL), T0); d.pace(pace(THIN), T0 + MIN);
  assert.deepEqual(state(d), ['old', 'pace-median', 2, false], 'a stall, then a slow boot on a thin period');
  d = device(rules); d.pace(pace(THIN), T0); d.pace(pace(STALL), T0 + MIN);
  assert.deepEqual(state(d), ['old', 'pace-stall', 2, false], 'a slow boot on a thin period, then a stall');
  d = device(rules); d.pace(pace(FAST), T0); d.pace(pace(SLOW), T0 + MIN); d.pace(pace(STALL), T0 + 2 * MIN);
  assert.deepEqual(state(d), ['old', 'pace-stall', 2, true], 'a device with standing: a plain slow boot, then a stall');
  // the floor reads no doubt: a crawl is condemned at once, as ever
  d = device(rules); d.pace(pace(CRAWL), T0);
  assert.deepEqual(state(d), ['old', 'pace-floor', 1, false], 'a crawl is not a stall: the floor condemns on one boot');
  // ON THE LIGHT RUNG the same rule runs on the member `lite`: one stall keeps the light hall, two are the old room
  d = device(rules); d.pace(pace(SLOW), T0);
  assert.deepEqual(d.boot(T0 + MIN), light('default'));
  d.pace(pace({ ...STALL, tier: 'lite' }), T0 + MIN);
  assert.deepEqual([d.rec().lite.verdict, d.rec().lite.why, d.rec().lite.slow, d.rec().verdict, d.rec().why], ['hall', 'pace-doubt', 1, 'old', 'pace-median'], 'one stall of the light hall: doubt, on the member alone');
  assert.deepEqual(d.boot(T0 + 2 * MIN), light('default', 'light-verdict'));
  d.pace(pace({ ...STALL, tier: 'lite' }), T0 + 2 * MIN);
  assert.deepEqual([d.rec().lite.verdict, d.rec().lite.why, d.rec().lite.slow], ['old', 'pace-stall', 2]);
  assert.deepEqual(d.boot(T0 + 3 * MIN), ROOM, 'two stalls of the light hall: the old room');
  // THE WAY OUT: Tournament chosen anew clears a stall's verdict, the light rung under it too
  d = device(rules); d.pace(pace(STALL), T0); d.pace(pace(STALL), T0 + MIN);
  assert.equal(d.anew(T0 + 2 * MIN).why, 'anew');
  assert.deepEqual(d.boot(T0 + 3 * MIN), STANDARD('pass-anew'));
  const both = { ...OLD(), why: 'pace-stall', lite: { ...rules.lookFreshRung(), verdict: 'old', why: 'pace-stall', at: 6 } };
  assert.deepEqual(decide(rules, '', { record: both }).d, ROOM, 'condemned by stalls on both rungs: the old room');
  const cleared = rules.lookAnew(rules.lookRecord(JSON.stringify(both), APP, T0), T0);
  assert.deepEqual([cleared.verdict, cleared.why, 'lite' in cleared], [null, 'anew', false], 'and the way out clears both');
};
await ok('the stall: a slow window with a median at or under the floor is a slow boot in doubt (one keeps the hall, two in a row condemn by their own why; a witnessed pass ends the run, an unwitnessed one does not; the same on the light rung); carried and cleared as a pace why', () => stallRules(R));
await plant('a stall condemns on one boot', RULES, swap("doubt = j.why === 'pace-stall' || (numbers.thin", 'doubt = (numbers.thin'), (t) => stallRules(load(t)));
await plant('a stall is left out of the carry', RULES, swap("'pace-p95', 'pace-stall']);", "'pace-p95']);"), (t) => stallRules(load(t)));
await plant('a stall is left out of the way out (no light hall after it, no clearing)', RULES, swap("'pace-stall', 'timeout']", "'timeout']"), (t) => stallRules(load(t)));

// THE ROLLBACK LAW (CONTRACT 21.7). A record that holds `pace-stall` can be read by an app whose stall RULE was taken
// back. The two lists hold the why independently of the rule: such a reader still carries the verdict, gives the light
// hall and clears it by the way out. `ROLLED`: these rules with the judge's and the record's stall lines put back to
// main 0290d303's text, the lists as they are.
const once = (a, b) => (text) => { assert.equal(text.split(a).length, 2, `the text is there once: ${a.slice(0, 70)}`); return text.replace(a, () => b); };
const STALL_RULE_REVERT = [
  [
    " asked of it: more than one interval (one alone may be a machine that slept through the window) and a median that can be read. Over the floor it is the old room by the floor; at or under the floor it is long stalls among frames in step, `pace-stall`: A SLOW BOOT IN DOUBT, which the record's rule counts as it counts a thin period (lookPaceOnRung).",
    " asked of it: more than one interval (one alone may be a machine that slept through the window) and a median over the floor (a few long stalls among frames in step are not the hall's pace)."
  ],
  [
    "return hall.closedBy === 'slow' && hall.frames >= 2 && Number.isFinite(hall.median) ? { verdict: 'old', why: hall.median > P.FLOOR_MS ? 'pace-floor' : 'pace-stall' } : { verdict: null, why: 'pace-few' };",
    "return hall.closedBy === 'slow' && hall.frames >= 2 && hall.median > P.FLOOR_MS ? { verdict: 'old', why: 'pace-floor' } : { verdict: null, why: 'pace-few' };"
  ],
  [
    "const slow = rec.slow + 1, doubt = j.why === 'pace-stall' || (numbers.thin && j.why !== 'pace-floor'), condemned = !(rec.passed || doubt) || slow >= LOOK_SLOW_AFTER_PASS; // (a stall is doubt as a thin period is: one such boot never condemns, the second slow boot in a row does)",
    "const slow = rec.slow + 1, thin = numbers.thin && j.why !== 'pace-floor', condemned = !(rec.passed || thin) || slow >= LOOK_SLOW_AFTER_PASS;"
  ]
];
const ROLLED = STALL_RULE_REVERT.reduce((t, [now, then]) => once(now, then)(t), RULES);
const V_NEXT = '0.1.1+kernel2|htmlid2|1';
const rollback = (rules) => {
  assert.deepEqual(rules.lookJudgePace(pace(STALL), true), { verdict: null, why: 'pace-few' }, 'the rule is taken back: a stall is not judged');
  const rec = { ...OLD(), why: 'pace-stall', at: T0 };
  assert.deepEqual(decide(rules, '', { record: rec, now: T0 + DAY }).d, light('default'), 'the same app string: the why still leads to the light hall');
  assert.deepEqual(decide(rules, '', { record: rec, app: V_NEXT, now: T0 + 30 * DAY }).d, light('default'), 'another app version, 30 days on: still carried');
  assert.equal(decide(rules, '', { record: rec, app: V_NEXT, now: T0 + 90 * DAY }).d.why, 'pass-new', 'and lapsed at 90 days, as every pace why');
  assert.equal(rules.lookAnew(rules.lookRecord(JSON.stringify(rec), APP, T0 + DAY), T0 + DAY)?.why, 'anew', 'still the player\'s to clear');
};
await ok('the rollback law: with the stall rule taken back and the two lists kept, a record that holds pace-stall is carried, leads to the light hall and is cleared', () => rollback(load(ROLLED)));
await plant('a taken-back app drops pace-stall from the carry', ROLLED, swap("'pace-p95', 'pace-stall']);", "'pace-p95']);"), (t) => rollback(load(t)));
await plant('a taken-back app drops pace-stall from the way out', ROLLED, swap("'pace-stall', 'timeout']", "'timeout']"), (t) => rollback(load(t)));

// THE READER OF MAIN 0290d303 (the app before this change), FROZEN: this change's lines put back, one by one, give that main's boot rules
// byte for byte (the sha256 below is of its text between the two marks). What it does with a record these rules write:
// (a) made under ANOTHER app version: it carries no why it does not know and measures again;
// (b) under THE SAME app string (a release that changes main.js alone keeps it): the old room, no lighter rung, no way
//     out, until the newer app is back. The case needs a release to be taken back; the law above is its cure.
const SLOW_RUN_REVERT = [ // the run of slow boots is one display's (`slowPeriod`): each line of that change, and how it stood
  [
    " (a pass ends the row only when it was made on the row's own display: `slowPeriod`, LOOK_PERIOD_SAME; so on a device with two displays a row may run across both: a slow boot on one, passes on the other, then ONE slow boot on that other is its second)",
    ""
  ],
  [
    " but for one member more (`slowPeriod`: the period of a run of slow boots)",
    ""
  ],
  [
    " slowPeriod: count(r.slow) > 0 && Number.isFinite(r.slowPeriod) && r.slowPeriod >= LOOK_PACE.PERIOD_MIN_MS && r.slowPeriod <= LOOK_PACE.FLOOR_MS ? r.slowPeriod : null,",
    ""
  ],
  [
    "  // THE RUN OF SLOW BOOTS IS ONE DISPLAY'S. A rung keeps the frame period (ms) its last slow boot's report read WHERE\n  // THAT PERIOD IS A DISPLAY'S (`slowPeriod`): WITNESSED (frames other than the hall's showed it; without a witness it\n  // is the slow hall's own pace, on which no pass is ever made, and it would hold the run against every pass), not\n  // THIN (five intervals establish no display's period, and a slow boot that rests on them is in doubt for that\n  // reason), and from LOOK_PACE.PERIOD_MIN_MS to LOOK_PACE.FLOOR_MS (over the floor no hall passes, and a crawl whose\n  // stage crawled with it reads its own pace witnessed). Else null, as whenever `slow` is 0. A pass ends the run\n  // only when it was made on that period: two periods are one display's when they differ by at most LOOK_PERIOD_SAME\n  // of the shorter (8.2 and 8.3 ms: the same; 8.3 and 16.7 ms: not). A device has ONE record, and it\n  // may have two displays: a pass on the display that holds the hall must not end the run made on the one that does\n  // not, or the hall that drops frames there is shown at every visit. A run that holds no period is ended by any\n  // witnessed pass, and slow boots add up whatever their period, ACROSS DISPLAYS TOO (a slow boot on one, passes on\n  // the other, then ONE slow boot on that other is the second of its run). A stored record without the member, or\n  // with a number that is not from LOOK_PACE.PERIOD_MIN_MS to LOOK_PACE.FLOOR_MS (the writer stores none such), reads\n  // as a run that holds none. A constant of the record, not of LOOK_PACE.\n  const LOOK_PERIOD_SAME = 0.10;\n  const lookSamePeriod = (run, period) => !(run > 0) || (period > 0 && Math.abs(period - run) <= LOOK_PERIOD_SAME * Math.min(period, run));\n",
    ""
  ],
  [
    "passed: false, slow: 0, slowPeriod: null, fails",
    "passed: false, slow: 0, fails"
  ],
  [
    " A pass ends that run only when it was made on the run's own display (`slowPeriod`, LOOK_PERIOD_SAME): a pass on another period is a pass in every other field (the verdict, the why, the standing, the numbers) and leaves the run as it is.",
    ""
  ],
  [
    "    const ends = numbers.witnessed && lookSamePeriod(rec.slowPeriod, numbers.period); // a pass ends the run of slow boots only on a witnessed period of the run's own display (a run that holds no period: on any)\n    if (j.verdict === 'hall') return { ...rec, verdict: 'hall', why: j.why, at: now, passed: rec.passed || numbers.witnessed, slow: ends ? 0 : rec.slow, slowPeriod: ends ? null : (rec.slowPeriod ?? null), fails, pace: numbers };\n",
    "    if (j.verdict === 'hall') return { ...rec, verdict: 'hall', why: j.why, at: now, passed: rec.passed || numbers.witnessed, slow: numbers.witnessed ? 0 : rec.slow, fails, pace: numbers };\n"
  ],
  [
    "at: now, slow, slowPeriod: numbers.witnessed && !numbers.thin && numbers.period >= LOOK_PACE.PERIOD_MIN_MS && numbers.period <= LOOK_PACE.FLOOR_MS ? numbers.period : null, fails, pace: numbers }; // (the run keeps a period only where it is a display's: witnessed, not thin, one a pass can be made on)",
    "at: now, slow, fails, pace: numbers };"
  ],
  [
    "at: now, slow: 0, slowPeriod: null, fails",
    "at: now, slow: 0, fails"
  ]
];
// >>> DISPLAY_REVERT (made from the two files by code: each changed block of the boot rules and the block it replaced)
const DISPLAY_REVERT = [ // each display its own record: this change's lines, put back first
  [
    "  // EACH DISPLAY ITS OWN VERDICT. A verdict says what a hall cost on the display it was drawn on, and a device may have\n  // two. Where the browser's engine is on the list below, a boot reads the display it is on as a KEY: the screen's two\n  // sides in points (`screen.width` and `screen.height`), the smaller first (\"900x1440\"), so a swap of the two numbers\n  // makes no second display. The device pixel ratio and the window's size are no input. NO KEY: an engine that is not\n  // listed, a browser on the second list below, no client-hints object, a side that is not a whole number in range.\n  // A boot with no key keeps ONE record for the device, as before the key existed.\n  const LOOK_SCREENS_MAX = 4; // the displays one stored value keeps a record for; a fifth drops the one written longest ago\n  const LOOK_SCREEN_BRANDS = Object.freeze(['Chromium']); // the engine families a display is told apart on: only one whose screen size does not move with page zoom may be listed (where it moves, each zoom step would read as a display of its own: a name joins the list only after its screen size was read at every zoom step and held). Told by the brand the browser's own client-hints object names (navigator.userAgentData.brands), never by the agent string\n  const LOOK_SCREEN_BRANDS_NOT = Object.freeze(['Brave']); // browsers of a listed family that get NO key all the same: one known or suspected to hand a page a screen size that is not the display's (a size that follows the window would make every window size a display, each one measured anew). Told by the same brands. Such a browser keeps ONE record, as before the key existed; a name leaves this list only after its screen size was read as the list above asks, and at more than one window size\n  const LOOK_SCREEN_SIDE = Object.freeze({ MIN: 100, MAX: 20000 }); // a screen side outside this range (points) is a misread: no key\n  /** A stored key, or one just read: \"<smaller>x<larger>\", both sides whole numbers in range. */\n  const lookScreenIs = (key) => { const m = typeof key === 'string' ? /^([1-9]\\d{2,4})x([1-9]\\d{2,4})$/.exec(key) : null; return !!m && Number(m[1]) <= Number(m[2]) && Number(m[1]) >= LOOK_SCREEN_SIDE.MIN && Number(m[2]) <= LOOK_SCREEN_SIDE.MAX; };\n  /** The key of the display a page is on, or null. `screen`: the page's `screen` object (its width and height alone are read); `brands`: navigator.userAgentData.brands as read (an array of { brand }). */\n  function lookScreenKey(screen, brands) {\n    if (!Array.isArray(brands) || !brands.some((b) => LOOK_SCREEN_BRANDS.includes(b?.brand)) || brands.some((b) => LOOK_SCREEN_BRANDS_NOT.includes(b?.brand))) return null;\n    const side = (x) => Number.isInteger(x) && x >= LOOK_SCREEN_SIDE.MIN && x <= LOOK_SCREEN_SIDE.MAX, w = screen?.width, h = screen?.height;\n    return side(w) && side(h) ? `${Math.min(w, h)}x${Math.max(w, h)}` : null;\n  }\n",
    ""
  ],
  [
    "   * THE STORED VALUE AND WHAT A BOOT IS HANDED OF IT. The value's own fields are ONE record (lookOne, below) and stay\n   * what an app of before reads as its one record: they are the record of the boot that wrote last. The member\n   * `screen` holds the key of the display that wrote last WITH A KEY: a write by a boot with no key passes it on as\n   * it read it, so after such a write `screen` still names the earlier display while the own fields are that boot's.\n   * Beside them the member `screens` holds one record for each display by its key,\n   * at most LOOK_SCREENS_MAX: each entry is a record's fields with its own `app` (the carry across app versions is\n   * applied entry by entry) and, on a record taken from a value of before, the mark `taken`.\n   * The rules are handed ONE record in the shape they always were, with `screen` and `screens` beside it so that a\n   * write passes the other displays' entries on as they were stored:\n   * - no `key` (a boot that tells no display apart): the value's own fields, as before;\n   * - a key the value holds an entry for: that entry;\n   * - a key it holds none for, in a value that names a `screen`: a fresh record (a display never seen: the standard\n   *   hall, measured);\n   * - a key, in A VALUE OF BEFORE (one that names no `screen`: written before the key existed, by a cached app of\n   *   before, or by the test launcher's pin): the value's own fields, TAKEN as this display's. Where they hold a pace\n   *   `old` on a display's period (lookOldPeriod) the handed record says `taken: true`: the first pace report on this\n   *   display decides whether the record is its own (lookAfterPace). Any other record of before (a pass, an `old` by\n   *   timeouts, the pin) is taken without the mark. No read writes: EVERY display that boots with a key takes a value\n   *   of before until a write files it under one key. The old room on both rungs is written by no boot (no hall is\n   *   shown, so no report is made): there Tournament chosen anew is that write (lookAnew), and the other displays\n   *   are displays never seen from then on.\n   * null: nothing stored, unreadable, corrupt, or nothing that this app version reads.\n   */\n  function lookRecord(raw, app, now, key) {\n    let r = null;\n    try { r = typeof raw === 'string' ? JSON.parse(raw) : null; } catch { r = null; }\n    if (!r || typeof r !== 'object' || Array.isArray(r) || r.v !== 1 || typeof app !== 'string' || typeof r.app !== 'string') return null;\n    const top = lookOne(r, app, now), screens = lookScreens(r.screens), owned = lookScreenIs(r.screen);\n    const view = (one, mark) => ({ ...(one ?? lookFresh(app)), ...(owned ? { screen: r.screen } : null), ...(screens ? { screens } : null), ...(mark ? { taken: true } : null) });\n    if (!lookScreenIs(key)) return top || screens ? view(top, false) : null; // no key: the one record, as before\n    const mine = screens?.[key] ?? null;\n    if (mine) { const one = lookOne(mine, app, now); return view(one, mine.taken === true && lookOldPeriod(one) !== null); }\n    if (owned) return view(null, false); // a display never seen\n    return top || screens ? view(top, lookOldPeriod(top) !== null) : null; // a value of before: taken\n  }\n  /**\n   * The entries of a stored `screens` member that can be read, as stored (an entry is passed on byte for byte), or\n   * null where there is none: an entry whose key is no key or whose body is no record is dropped, and of more than\n   * `keep` the newest are kept. An entry's time is the latest of its two rungs' `at` and `failAt` (an entry that\n   * holds failure counts alone is dated by them); of two of one time the one stored later is the newer. `but`: a key\n   * left out (the writer's own display, filed anew).\n   */\n  function lookScreens(raw, keep = LOOK_SCREENS_MAX, but = null) {\n    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;\n    const all = Object.entries(raw).filter(([k, e]) => k !== but && lookScreenIs(k) && !!e && typeof e === 'object' && !Array.isArray(e) && typeof e.app === 'string');\n    const time = (e) => Math.max(-Infinity, ...[e.at, e.failAt, e.lite?.at, e.lite?.failAt].filter(Number.isFinite));\n    const newest = all.map(([k, e], i) => ({ k, t: time(e), i })).sort((a, b) => (a.t === b.t ? b.i - a.i : b.t - a.t)).slice(0, Math.max(0, keep)).map((x) => x.k);\n    const kept = all.filter(([k]) => newest.includes(k));\n    return kept.length ? Object.fromEntries(kept) : null;\n  }\n  /**\n   * What is stored after a write: `next` is a writer's record (lookAfterPace, lookAfterFailed, lookAnew: null = nothing\n   * is stored), `key` the display of the boot's decision. No key: `next` as it is (the value's own fields in the shape\n   * they always had, the entries passed through). A key: the record goes under that key in `screens` AND into the\n   * value's own fields, `screen` names the key, the other displays' entries stay as stored and the oldest beyond\n   * LOOK_SCREENS_MAX is dropped. The mark `taken` is filed with the entry only while the record still holds the pace\n   * `old` it was taken with. A RELEASE (lookAfterPace's `release`): this display's record is filed fresh, why\n   * `released`, at `now`: the next boot here measures the standard hall as a display never seen does.\n   */\n  function lookFile(next, key, now) {\n    if (!next || !lookScreenIs(key)) return next ?? null;\n    const freed = next.release === true, mark = !freed && next.taken === true && lookOldPeriod(next) !== null;\n    const mine = freed ? { ...lookFreshRung(), why: 'released', at: now } : { ...lookRung(next), ...(next.lite ? { lite: lookRung(next.lite) } : null) };\n    return { v: 1, app: next.app, ...mine, screen: key, screens: { ...lookScreens(next.screens, LOOK_SCREENS_MAX - 1, key), [key]: { app: next.app, ...mine, ...(mark ? { taken: true } : null) } } };\n  }\n  /**\n   * ONE record for THIS app version, normalised, or null: `r` is the stored value itself (its own fields) or one entry\n   * of its `screens`, parsed.\n",
    "   * The stored record for THIS app version, normalised, or null (absent, unreadable, corrupt: one answer).\n"
  ],
  [
    "  function lookOne(r, app, now) {\n    if (!r || typeof r !== 'object' || Array.isArray(r) || typeof app !== 'string' || typeof r.app !== 'string') return null;\n",
    "  function lookRecord(raw, app, now) {\n    let r = null;\n    try { r = typeof raw === 'string' ? JSON.parse(raw) : null; } catch { r = null; }\n    if (!r || typeof r !== 'object' || Array.isArray(r) || r.v !== 1 || typeof app !== 'string' || typeof r.app !== 'string') return null;\n"
  ],
  [
    "  // of the shorter (8.2 and 8.3 ms: the same; 8.3 and 16.7 ms: not). ONE record may serve two displays\n  // (lookRecord, above): a pass on the display that holds the hall must not end the run made on the one that does\n",
    "  // of the shorter (8.2 and 8.3 ms: the same; 8.3 and 16.7 ms: not). A device has ONE record, and it\n  // may have two displays: a pass on the display that holds the hall must not end the run made on the one that does\n"
  ],
  [
    "   * version; `now` ms; `screen()` the key of the display the page is on, or null (lookScreenKey; no such function: no\n   * key). The five functions are called only on the rows that need them (a boot that never reaches Tournament reads\n   * nothing more than before; `net` on a passing tier only, `record` and after it `screen` on a passing tier that is\n   * online).\n",
    "   * version; `now` ms. The four functions are called only on the rows that need them (a boot that never reaches\n   * Tournament reads nothing more than before; `net` on a passing tier only, `record` on a passing tier that is online).\n"
  ],
  [
    "  function lookDecide({ bootQ, scripted, stored, facts, net, record, app, now, screen }) {\n",
    "  function lookDecide({ bootQ, scripted, stored, facts, net, record, app, now }) {\n"
  ],
  [
    "      const rec = lookRecord(record(), app, now, screen ? screen() : null); // this display's record (lookRecord)\n",
    "      const rec = lookRecord(record(), app, now);\n"
  ],
  [
    "    const next = lookPaceOnRung(top.lite ?? lookFreshRung(), pace, now, visible), whose = lookTaken(top, pace, visible);\n    // A RECORD OF BEFORE, TAKEN (lookRecord's `taken`): this report says whose it is. On another display's period the\n    // report is NOT booked and the record is released (`release`: lookFile files this display fresh); on the record's\n    // own period it is booked as ever and the mark is dropped; a report that tells no display's period is booked and\n    // the mark stays.\n    if (whose === 'other') return { ...top, release: true };\n    return next ? { ...top, lite: next, ...(whose === 'own' ? { taken: false } : null) } : null;\n  }\n  /**\n   * Whose record a TAKEN record of before is, by one pace report of the light hall on the display that took it: 'own'\n   * (the report's period is the one the record's `old` was made on), 'other' (another display's), or null = this\n   * report does not say. The record's period is lookOldPeriod's and the test is the run of slow boots' own\n   * (lookSamePeriod, LOOK_PERIOD_SAME): the two numbers the leaf keeps the light hall's pixel cap from such a boot by.\n   * The report says nothing where it yields no verdict (a page that was away, too few frames, no period read) or its\n   * period is not a display's (not witnessed, thin, outside LOOK_PACE.PERIOD_MIN_MS to LOOK_PACE.FLOOR_MS). A record\n   * without the mark, or whose `old` holds no display's period (one by timeouts, the test launcher's pin): null, ever.\n   */\n  function lookTaken(top, pace, visible) {\n    const own = top?.taken === true ? lookOldPeriod(top) : null;\n    if (own === null || lookJudgePace(pace, visible).verdict === null) return null;\n    const shown = lookPaceNumbers(pace);\n    if (!(shown.witnessed && !shown.thin && shown.period >= LOOK_PACE.PERIOD_MIN_MS && shown.period <= LOOK_PACE.FLOOR_MS)) return null;\n    return lookSamePeriod(own, shown.period) ? 'own' : 'other';\n",
    "    const next = lookPaceOnRung(top.lite ?? lookFreshRung(), pace, now, visible);\n    return next ? { ...top, lite: next } : null;\n"
  ],
];
// <<< DISPLAY_REVERT
const PRIOR_REVERT = [
  ...DISPLAY_REVERT,
  [
    "how many of the stage's do (`stageOn`), how many of the stage's intervals main.js itself took before the leaf ran and handed it (`handed`: the witness stretch; the member is there only when the leaf names a count, so a report without one is stored to the letter of the app before), and the leaf's word",
    "how many of the stage's do (`stageOn`), and the leaf's word"
  ],
  [
    "stageOn: num(pace?.period?.stage), ...(Number.isFinite(pace?.period?.handed) ? { handed: num(pace.period.handed) } : null), thin: pace?.period?.thin === true,",
    "stageOn: num(pace?.period?.stage), thin: pace?.period?.thin === true,"
  ],
  [
    "(timeout: until the next app version; build: for LOOK_BUILD_LAPSE_MS, then one try more; fetch: for LOOK_FETCH_WAIT_MS)",
    "(build, timeout: until the next app version; fetch: for LOOK_FETCH_WAIT_MS)"
  ],
  [
    "const LOOK_FETCH_WAIT_MS = 3600000, LOOK_BUILD_LAPSE_MS = 24 * 3600000; // a failed fetch is not the device's fault: after LOOK_TRIES.fetch in a row the old room for an hour, then one try more; never a verdict. A build failure's `old` gets one try more a day after its `failAt` (lookDecide's `lapsed`), each rung by its own",
    "const LOOK_FETCH_WAIT_MS = 3600000; // a failed fetch is not the device's fault: after LOOK_TRIES.fetch in a row the old room for an hour, then one try more; never a verdict"
  ],
  [
    "const LOOK_PACE_WHYS = Object.freeze(['pace-floor', 'pace-median', 'pace-over', 'pace-p95', 'pace-stall']); // (`pace-stall` STAYS in this list and in LOOK_ANEW_WHYS where the stall rule itself is taken back: a record that holds the why must still be carried, lead to the light hall and be cleared by Settings. CONTRACT 21.7)",
    "const LOOK_PACE_WHYS = Object.freeze(['pace-floor', 'pace-median', 'pace-over', 'pace-p95']);"
  ],
  [
    "    // the fetch wait, read on the rung that is asked for; and THE LAPSE of a build failure's `old`: a day after its `failAt` the hall of that rung is tried once more (no `failAt`, or a clock that reads before it: no lapse). The decision writes nothing\n",
    "    // the fetch wait, read on the rung that is asked for\n"
  ],
  [
    "const waiting = (rec) => rec.fails.fetch >= LOOK_TRIES.fetch && rec.failAt !== null && now >= rec.failAt && now - rec.failAt < LOOK_FETCH_WAIT_MS, lapsed = (x) => x.verdict === 'old' && x.why === 'build' && x.failAt !== null && now - x.failAt >= LOOK_BUILD_LAPSE_MS;",
    "const waiting = (rec) => rec.fails.fetch >= LOOK_TRIES.fetch && rec.failAt !== null && now >= rec.failAt && now - rec.failAt < LOOK_FETCH_WAIT_MS;"
  ],
  [
    "if (rec?.verdict === 'old' && !lapsed(lite ?? rec) && (!lite || lite.verdict === 'old')) return out(",
    "if (rec?.verdict === 'old' && (!lite || lite.verdict === 'old')) return out("
  ],
  [
    " asked of it: more than one interval (one alone may be a machine that slept through the window) and a median that can be read. Over the floor it is the old room by the floor; at or under the floor it is long stalls among frames in step, `pace-stall`: A SLOW BOOT IN DOUBT, which the record's rule counts as it counts a thin period (lookPaceOnRung).",
    " asked of it: more than one interval (one alone may be a machine that slept through the window) and a median over the floor (a few long stalls among frames in step are not the hall's pace)."
  ],
  [
    "return hall.closedBy === 'slow' && hall.frames >= 2 && Number.isFinite(hall.median) ? { verdict: 'old', why: hall.median > P.FLOOR_MS ? 'pace-floor' : 'pace-stall' } : { verdict: null, why: 'pace-few' };",
    "return hall.closedBy === 'slow' && hall.frames >= 2 && hall.median > P.FLOOR_MS ? { verdict: 'old', why: 'pace-floor' } : { verdict: null, why: 'pace-few' };"
  ],
  [
    "if (j.verdict === null) return pace?.hall && (rec.fails.fetch + rec.fails.build + rec.fails.timeout > 0 || (rec.verdict === 'old' && rec.why === 'build')) ? { ...rec, fails, ...(rec.verdict === 'old' && rec.why === 'build' ? { verdict: null, why: null } : null) } : null; // (a hall that was revealed without a pace verdict: the failure counts end, and a build failure's `old` is cleared: the hall was built)",
    "if (j.verdict === null) return pace?.hall && rec.fails.fetch + rec.fails.build + rec.fails.timeout > 0 ? { ...rec, fails } : null;"
  ],
  [
    "const slow = rec.slow + 1, doubt = j.why === 'pace-stall' || (numbers.thin && j.why !== 'pace-floor'), condemned = !(rec.passed || doubt) || slow >= LOOK_SLOW_AFTER_PASS; // (a stall is doubt as a thin period is: one such boot never condemns, the second slow boot in a row does)",
    "const slow = rec.slow + 1, thin = numbers.thin && j.why !== 'pace-floor', condemned = !(rec.passed || thin) || slow >= LOOK_SLOW_AFTER_PASS;"
  ],
  [
    "const LOOK_ANEW_WHYS = Object.freeze(['pace-floor', 'pace-median', 'pace-over', 'pace-p95', 'pace-stall', 'timeout']);",
    "const LOOK_ANEW_WHYS = Object.freeze(['pace-floor', 'pace-median', 'pace-over', 'pace-p95', 'timeout']);"
  ],
  [ // the pixel cap's handed period: a rule the app before does not hold
    "  /**\n   * The display's frame period (ms) the standard hall was found too slow on: the period of the pace report behind the\n   * standard rung's pace `old`, WHERE THAT PERIOD IS A DISPLAY'S, by the rule a run of slow boots keeps its period by\n   * (lookPaceOnRung): witnessed, not thin, from LOOK_PACE.PERIOD_MIN_MS to LOOK_PACE.FLOOR_MS. Else null: an `old` by\n   * timeouts or a build failure, a pin, no `old`, no period read; and a period nobody but the slow hall showed (the\n   * hall's own pace: handed, it would read the very display the verdict was made on as another one and keep the cap\n   * from it), one that rests on five intervals, one outside the range.\n   * Handed to the leaf with the light tier (`tierPeriod`): the light hall's pixel cap is for that display, and the leaf\n   * keeps it from a boot whose own stage shows another period. Where nothing is handed the leaf caps the handed light\n   * hall on whichever display the page boots on.\n   */\n  const lookOldPeriod = (rec) => { const p = rec?.verdict === 'old' && LOOK_PACE_WHYS.includes(rec.why) ? rec.pace : null; return p && p.witnessed === true && p.thin !== true && Number.isFinite(p.period) && p.period >= LOOK_PACE.PERIOD_MIN_MS && p.period <= LOOK_PACE.FLOOR_MS ? p.period : null; };\n",
    ''
  ],
  [ // the generation is each rung's: a rule the app before does not hold
    "   * THE GENERATION IS EACH RUNG'S. The version's last field holds two numbers, \"<every hall's>.<the light hall's>\"\n   * (the page's LOOK_VERDICT_GEN and LOOK_LIGHT_GEN): the standard rung's `old` is carried while the first stands, the\n   * light rung's while both stand. So a change of the light hall's cost alone ends the light rung's carried verdict\n   * once, and a standard rung's pace `old` stands through it: that device does not sit through the standard hall for\n   * it. Each number is a whole number and is compared as a number, not as text (`01` is 1, `1.02` is `1.2`, `1.20` is\n   * not). A field of one number (a record of before the light hall had a generation of its own) reads as light\n   * generation 1. A field of any other form (empty, not a number on either side, more than two parts), in the record\n   * or in `app`, carries nothing on either rung. Nothing but a pace `old` is carried across versions, under either\n   * number (LOOK_CARRY_MS below): an `old` by timeouts, a pass's standing, a run of slow boots end with the version.\n",
    ""
  ],
  [
    "    const gen = (a) => { const m = /^(\\d+)(?:\\.(\\d+))?$/.exec(a.slice(a.lastIndexOf('|') + 1)); return m ? [Number(m[1]), m[2] === undefined ? 1 : Number(m[2])] : null; }; // [every hall's, the light hall's]; one number alone: the light hall's is 1; any other form: null\n    const was = gen(r.app), is = gen(app), same = !!was && !!is && was[0] === is[0], sameLight = same && was[1] === is[1];\n",
    "    const gen = (a) => a.slice(a.lastIndexOf('|') + 1);\n"
  ],
  [
    "    const keepTop = same && carried(top), keepLite = sameLight && carried(lite);\n    return keepTop || keepLite ? { v: 1, app, ...(keepTop ? keep(top) : lookFreshRung()), ...(keepLite ? { lite: keep(lite) } : null) } : null;\n",
    "    return gen(r.app) === gen(app) && (carried(top) || carried(lite)) ? { v: 1, app, ...(carried(top) ? keep(top) : lookFreshRung()), ...(carried(lite) ? { lite: keep(lite) } : null) } : null;\n"
  ],
  ...SLOW_RUN_REVERT
];
const PRIOR_RULES_SHA256 = '21a8dcb32a92edfb85212d5c54bedfb5846586477cf3e45179b6011c0ef746d5';
const PRIOR_RULES = PRIOR_REVERT.reduce((t, [now, then]) => once(now, then)(t), RULES);
const loadPrior = (text) => new Function(`'use strict';\n${text}\n; return { ${NAMES.filter((x) => x !== 'LOOK_BUILD_LAPSE_MS' && x !== 'lookOldPeriod').join(', ')} };`)();
const priorReader = (U) => {
  assert.equal(createHash('sha256').update(PRIOR_RULES, 'utf8').digest('hex'), PRIOR_RULES_SHA256, 'this change\'s lines put back give main 0290d303\'s boot rules, byte for byte (a later edit of the boot rules adds its own pair to PRIOR_REVERT)');
  const stalled = { ...OLD(), why: 'pace-stall', at: T0 };
  // (a) another app version
  assert.equal(U.lookRecord(JSON.stringify(stalled), V_NEXT, T0 + 30 * DAY), null, 'another app version: that reader carries nothing of a why it does not know');
  assert.deepEqual(decide(U, '', { record: stalled, app: V_NEXT, now: T0 + 30 * DAY }).d, STANDARD('pass-new'), '... and measures again');
  // (b) the same app string
  assert.deepEqual(decide(U, '', { record: stalled, now: T0 + DAY }).d, ROOM, 'the same app string: the old room, no lighter rung');
  assert.equal(U.lookAnew(U.lookRecord(JSON.stringify(stalled), APP, T0 + DAY), T0 + DAY), null, '... and no way out');
  assert.deepEqual(decide(U, '', { record: { ...stalled, lite: { ...U.lookFreshRung(), verdict: 'hall', why: 'pace-ok' } }, now: T0 + DAY }).d, ROOM, '... whatever the light rung under it holds');
  // (c) a record made under the law of two numbers, met by this reader (a cached page of the app before): it compares the whole last field, carries nothing and measures the standard hall once
  const twoRungs = (version) => JSON.stringify({ ...OLD(version), why: 'pace-median', at: T0, lite: { ...U.lookFreshRung(), verdict: 'old', why: 'pace-over', at: T0 } });
  assert.equal(U.lookRecord(twoRungs('0.1.0+kernel1|htmlid1|1.2'), V_NEXT, T0 + 30 * DAY), null, 'a record of the two-number law under the app before: nothing carried');
  assert.deepEqual(decide(U, '', { record: twoRungs('0.1.0+kernel1|htmlid1|1.2'), app: V_NEXT, now: T0 + 30 * DAY }).d, STANDARD('pass-new'), '... and the standard hall is measured once');
  const keptByIt = U.lookRecord(twoRungs('0.1.0+kernel1|htmlid1|1'), V_NEXT, T0 + 30 * DAY);
  assert.deepEqual([keptByIt?.verdict, keptByIt?.why], ['old', 'pace-median'], 'the control: the same record under a last field of that reader\'s own is carried by it (so it is the last field that ends the other)');
  // what these rules write after ONE stall is a hall verdict to that reader, as to this one
  assert.deepEqual(decide(U, '', { record: { ...OLD(), verdict: 'hall', why: 'pace-doubt' } }).d, STANDARD('pass-verdict'));
  // its own rules, for the record: a stall is not judged; a build failure's `old` never lapses
  assert.deepEqual(U.lookJudgePace(pace(STALL), true), { verdict: null, why: 'pace-few' });
  assert.deepEqual(decide(U, '', { record: { ...OLD(), why: 'build', failAt: T0 }, now: T0 + 400 * DAY }).d, ROOM);
  assert.deepEqual([...U.LOOK_PACE_WHYS], ['pace-floor', 'pace-median', 'pace-over', 'pace-p95']);
};
await ok('the reader of main 0290d303, frozen by its sha256: a pace-stall record of another app version is measured again; under the same app string it is the old room with no lighter rung and no way out; a record made under the law of two numbers is carried by nothing there and the standard hall is measured once', () => priorReader(loadPrior(PRIOR_RULES)));

// THE LAPSE OF A BUILD FAILURE'S `old`: a day after its `failAt` the hall of that rung is tried once more. A decision by
// time (as the fetch wait is): it writes nothing. A second failure stamps `failAt` anew; a hall that is revealed
// replaces the verdict by its pace report, and where that report holds no verdict the build verdict is cleared.
const lapseRules = (rules) => {
  const LAPSE = rules.LOOK_BUILD_LAPSE_MS;
  assert.equal(LAPSE, DAY, 'one day');
  // THE STANDARD RUNG
  let d = device(rules);
  d.boot(T0); d.failed('room: x', T0);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().failAt, d.writes], ['old', 'build', T0, 1]);
  const raw = d.raw;
  for (const age of [0, MIN, LAPSE - 1]) assert.deepEqual(d.boot(T0 + age), ROOM, `${age} ms after the failure: the old room`);
  for (const age of [LAPSE, LAPSE + 1, 400 * DAY]) assert.deepEqual(d.boot(T0 + age), STANDARD('pass-retry'), `${age} ms after the failure: the standard hall once more`);
  assert.deepEqual([d.raw, d.writes], [raw, 1], 'the decision writes nothing: the record is as the failure left it');
  assert.deepEqual(d.boot(T0 - 1), ROOM, 'a clock that reads before the failure: no lapse');
  for (const failAt of [null, undefined, NaN, 'then']) assert.deepEqual(decide(rules, '', { record: { ...OLD(), why: 'build', failAt }, now: T0 + 400 * DAY }).d, ROOM, `a build verdict without a time of failure (${String(failAt)}): no lapse`);
  for (const now of [null, NaN]) assert.deepEqual(decide(rules, '', { record: { ...OLD(), why: 'build', failAt: T0 }, now }).d, ROOM, `no clock (${String(now)}): no lapse`);
  // the one more try fails again: condemned at once, the time of failure stamped anew, the old room for a day more
  d.boot(T0 + LAPSE); d.failed('room: x again', T0 + LAPSE + 1000);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().at, d.rec().failAt, d.rec().fails.build], ['old', 'build', T0 + LAPSE + 1000, T0 + LAPSE + 1000, 2]);
  assert.deepEqual(d.boot(T0 + 2 * LAPSE), ROOM, 'a day from the SECOND failure, not from the first');
  assert.deepEqual(d.boot(T0 + 2 * LAPSE + 1000), STANDARD('pass-retry'));
  // the try is revealed and judged: the pace verdict replaces the build verdict
  d.pace(pace(FAST), T0 + 2 * LAPSE + 2000);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().fails], ['hall', 'pace-ok', { fetch: 0, build: 0, timeout: 0 }], 'a revealed hall with a verdict: the build verdict is gone');
  d = device(rules); d.failed('room: x', T0); d.boot(T0 + LAPSE); d.pace(pace(SLOW), T0 + LAPSE + 1000);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.boot(T0 + LAPSE + MIN)], ['old', 'pace-median', light('default')], 'a revealed hall that is slow: a pace verdict, with its light rung');
  // the try is revealed and NOT judged (too few frames, a hidden page): the build verdict is cleared, the counts with it
  for (const report of [pace({ hall: { complete: false, frames: 31 } }), pace({ hidden: 3 })]) {
    d = device(rules); d.failed('room: x', T0); d.boot(T0 + LAPSE); d.pace(report, T0 + LAPSE + 1000);
    assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().fails, d.rec().failAt], [null, null, { fetch: 0, build: 0, timeout: 0 }, T0], 'a revealed hall without a verdict: the hall was built, the build verdict is cleared');
    assert.deepEqual(d.boot(T0 + LAPSE + MIN), STANDARD('pass-new'), '... and the next boot measures as a first one');
  }
  // a report WITHOUT a hall (nothing was revealed) clears nothing
  d = device(rules); d.failed('room: x', T0);
  assert.equal(d.pace(pace({ hall: null }), T0 + LAPSE + 1000), null, 'no hall in the report: the build verdict stands');
  // a failed fetch or a timeout ON the one more try: no verdict of its own, but the time of failure is stamped anew
  for (const [reason, cls] of [['import', 'fetch'], ['timeout', 'timeout']]) {
    d = device(rules); d.failed('room: x', T0); d.boot(T0 + LAPSE); d.failed(reason, T0 + LAPSE + 1000);
    assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().at, d.rec().failAt, d.rec().fails[cls]], ['old', 'build', T0, T0 + LAPSE + 1000, 1], `a ${cls} failure on the try: the build verdict stands, with a new time of failure`);
    assert.deepEqual([d.boot(T0 + LAPSE + MIN), d.boot(T0 + 2 * LAPSE + 1000)], [ROOM, STANDARD('pass-retry')], '... the old room for a day more (the safe side), then the hall once more');
  }
  // two timeouts on two such tries, a day apart: the timeout's own verdict (21.3's count, as ever), and with it the light hall
  d = device(rules); d.failed('room: x', T0); d.boot(T0 + LAPSE); d.failed('timeout', T0 + LAPSE + 1000); d.boot(T0 + 2 * LAPSE + 1000); d.failed('timeout', T0 + 2 * LAPSE + 2000);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().fails, d.boot(T0 + 2 * LAPSE + MIN)], ['old', 'timeout', { fetch: 0, build: 1, timeout: 2 }, light('default')], 'two timeouts on two tries: the build verdict gives way to the timeout\'s, which has a lighter rung');
  // NOT TOUCHED: a pin, an `old` of an unknown why, a timeout's and every pace verdict, however old their time of failure
  for (const why of ['pin', 'pinned', '', null]) assert.equal(decide(rules, '', { record: { ...OLD(), why, failAt: T0 }, now: T0 + 400 * DAY }).d.why, why === 'pin' ? 'verdict-pin' : 'verdict-old', `an old by ${String(why)} does not lapse`);
  for (const why of rules.LOOK_ANEW_WHYS) assert.deepEqual(decide(rules, '', { record: { ...OLD(), why, failAt: T0 }, now: T0 + 400 * DAY }).d, light('default'), `an old by ${why}: the light hall, as ever`);
  assert.deepEqual(decide(rules, '', { record: { ...OLD2(), failAt: T0, lite: { ...OLD2().lite, failAt: T0 } }, now: T0 + 400 * DAY }).d, ROOM, 'a pace old on both rungs does not lapse');
  // THE LIGHT RUNG, by ITS OWN time of failure
  d = device(rules); d.pace(pace(SLOW), T0); d.boot(T0 + MIN); d.failed('room: x', T0 + MIN);
  assert.deepEqual([d.rec().lite.verdict, d.rec().lite.why, d.rec().lite.failAt, d.rec().failAt], ['old', 'build', T0 + MIN, null]);
  for (const age of [0, MIN, LAPSE - 1]) assert.deepEqual(d.boot(T0 + MIN + age), ROOM, `the light hall's build failure, ${age} ms on: the old room`);
  for (const age of [LAPSE, 400 * DAY]) assert.deepEqual(d.boot(T0 + MIN + age), light('default', 'light-retry'), `the light hall's build failure, ${age} ms on: the light hall once more`);
  d.boot(T0 + MIN + LAPSE); d.failed('room: x', T0 + MIN + LAPSE + 1000);
  assert.deepEqual([d.rec().lite.verdict, d.rec().lite.why, d.rec().lite.failAt, d.rec().verdict, d.rec().why], ['old', 'build', T0 + MIN + LAPSE + 1000, 'old', 'pace-median'], 'it fails again: on the member alone');
  assert.deepEqual(d.boot(T0 + MIN + 2 * LAPSE), ROOM);
  assert.deepEqual(d.boot(T0 + MIN + 2 * LAPSE + 1000), light('default', 'light-retry'));
  d.pace(pace({ hall: { complete: false, frames: 31 }, tier: 'lite' }), T0 + MIN + 2 * LAPSE + 2000);
  assert.deepEqual([d.rec().lite.verdict, d.rec().lite.why, d.rec().verdict, d.rec().why, d.boot(T0 + MIN + 2 * LAPSE + 3000)], [null, null, 'old', 'pace-median', light('default')], 'the light hall revealed without a verdict: the member\'s build verdict is cleared, the standard hall\'s stands');
};
await ok('the lapse of a build failure\'s old: the old room for a day less a millisecond, the hall of that rung once more from a day on, each rung by its own time of failure; the decision writes nothing; a second failure stamps anew; a revealed hall replaces or clears the verdict; a pin and the pace verdicts are not touched', () => lapseRules(R));
await plant('a build failure never lapses', RULES, swap(" && !lapsed(lite ?? rec) && (!lite", ' && (!lite'), (t) => lapseRules(load(t)));
await plant('the lapse is two days', RULES, swap('LOOK_BUILD_LAPSE_MS = 24 * 3600000', 'LOOK_BUILD_LAPSE_MS = 48 * 3600000'), (t) => lapseRules(load(t)));
await plant('the lapse reads the verdict\'s time, not the failure\'s', RULES, swap('x.failAt !== null && now - x.failAt >= LOOK_BUILD_LAPSE_MS', 'x.at !== null && now - x.at >= LOOK_BUILD_LAPSE_MS'), (t) => lapseRules(load(t)));
await plant('the lapse runs on a pin (and on every old that has a time of failure)', RULES, swap("x.verdict === 'old' && x.why === 'build' && x.failAt !== null", "x.verdict === 'old' && x.failAt !== null"), (t) => lapseRules(load(t)));
await plant('the lapse is read on the standard rung alone', RULES, swap('!lapsed(lite ?? rec)', '!lapsed(rec)'), (t) => lapseRules(load(t)));
await plant('a revealed hall without a verdict leaves the build verdict standing', RULES, swap(", ...(rec.verdict === 'old' && rec.why === 'build' ? { verdict: null, why: null } : null) }", ' }'), (t) => lapseRules(load(t)));
await plant('a report without a hall clears the build verdict', RULES, swap("return pace?.hall && (rec.fails.fetch", 'return (rec.fails.fetch'), (t) => lapseRules(load(t)));
// ... and through the page's own lines: a boot that lapses reads the record and writes nothing
const lapsePage = (text) => {
  const built = (failAt) => storage({ ...profile('tournament'), [KEY]: JSON.stringify({ ...OLD(WIRE_APP), why: 'build', fails: { fetch: 0, build: 1, timeout: 0 }, failAt }) });
  let p = page(text, { store: built(T0 - DAY) });
  assert.deepEqual([p.bootFlow, p.ctx.lookBoot.why, p.bootRung, p.store.sets], ['stage', 'pass-retry', 'base', []], 'a page boot a day after a build failure: the stage flow, and nothing is written by the decision');
  p = page(text, { store: built(T0 - DAY + 1) });
  assert.deepEqual([p.bootFlow, p.ctx.lookBoot.why, p.store.sets], ['none', 'verdict-old', []], 'a millisecond less: the old room');
};
await ok('the lapse through the page\'s own lines: the boot a day after a build failure takes the stage flow and writes nothing', () => lapsePage(BLOCK));
await plant('the lapse writes the record', BLOCK, swap("  let bootLook = 'tournament';\n", "  if (lookShown.why === 'pass-retry') localStorage.setItem(LOOK_VERDICT_KEY, 'x');\n  let bootLook = 'tournament';\n"), (t) => lapsePage(t));

// ---- 5f. THE WITNESS STRETCH: main.js takes the stage's intervals from the first delivered frame, waits for eight of them or 400 ms, and hands them to the leaf ----
// The recorder (`stageWitness`, main.js, inside the stage block) is run as text over a stand-in page: its clock, its
// frame time stamp, its visibility, its listeners and its one timer.
const WIT_CONSTS = /const STAGE_WITNESS_FRAMES = \d+, STAGE_WITNESS_MS = \d+, STAGE_WITNESS_MAX = \d+;/.exec(STAGE_BLOCK)?.[0];
const WIT_FROM = STAGE_BLOCK.indexOf('      const stageWitness = ('), WIT_TO = STAGE_BLOCK.indexOf('      const witness = stageWitness(');
assert.ok(typeof WIT_CONSTS === 'string' && WIT_FROM > 0 && WIT_TO > WIT_FROM, 'main.js: the witness recorder and its three constants stand in the stage block');
const WITNESS = `${WIT_CONSTS}\n${STAGE_BLOCK.slice(WIT_FROM, WIT_TO)}`;
const aTurn = () => new Promise((resolve) => { setImmediate(resolve); });
const witnessRows = async (text) => {
  const W = new Function(`'use strict';\n${text}\nreturn { stageWitness, STAGE_WITNESS_FRAMES, STAGE_WITNESS_MS, STAGE_WITNESS_MAX };`)();
  assert.deepEqual([W.STAGE_WITNESS_FRAMES, W.STAGE_WITNESS_MS, W.STAGE_WITNESS_MAX], [8, 400, 240], 'eight intervals, 400 ms, at most 240 handed');
  // a page. `frame(dt, late)`: a delivered frame dt ms after the last one, the recorder called `late` ms inside it
  const pg = ({ stamps = true, events = true } = {}) => {
    const p = { t: 5000, stamp: 5000, vis: 'visible', heard: [], timers: [], stamps };
    const doc = { get visibilityState() { return p.vis; }, get timeline() { return p.stamps ? { currentTime: p.stamp } : undefined; },
      addEventListener: (type, fn) => { if (!events) throw new Error('no events here'); if (type === 'visibilitychange') p.heard.push(fn); } };
    p.w = W.stageWitness({ doc, now: () => p.t, timer: (fn, ms) => { p.timers.push({ fn, ms }); } });
    p.frame = (dt = 0, late = 0) => { p.stamp += dt; p.t = p.stamp + late; p.w.tick(); return p; };
    p.run = (n, dt = 16) => { for (let i = 0; i < n; i++) p.frame(dt); return p; };
    p.see = (v) => { p.vis = v; for (const fn of p.heard) fn(); };
    return p;
  };
  // THE RECORDER. The first delivered frame counts nothing; each next one counts the interval between two frame time
  // stamps, however late the call runs inside its frame
  let p = pg().frame(0, 3).frame(16, 9).frame(16, 1).frame(33, 12);
  assert.deepEqual(p.w.hand(), { intervals: [16, 16, 33], clock: 'frame', uncounted: 0, entryMs: null, installMs: 74 }, 'three intervals between four stamps; the lateness inside a frame is not in them');
  p = pg().frame().frame(16); p.w.tick(); p.w.tick(); p.frame(16);
  assert.deepEqual(p.w.hand().intervals, [16, 16], 'a second call inside one frame (the time has not moved) is not a frame');
  // a page without frame time stamps: the clock (a late and an early call give a long and a short interval), and the word says so
  p = pg({ stamps: false }).frame(0, 2).frame(16, 7).frame(16, 2);
  assert.deepEqual([p.w.hand().intervals, p.w.hand().clock], [[21, 11], 'now'], 'no stamp: the clock');
  p = pg().frame().frame(16); p.stamps = false; p.frame(16, 4); p.stamps = true; p.frame(16);
  assert.deepEqual([p.w.hand().intervals, p.w.hand().clock], [[16, 20, 12], 'mixed'], 'a stamp that goes and comes back: only an interval between two stamps is a stamped one');
  // an interval counts when the page was visible at both of its ends and was not hidden between
  p = pg().frame().frame(16); p.vis = 'hidden'; p.frame(16); p.vis = 'visible'; p.frame(16).frame(16);
  assert.deepEqual([p.w.hand().intervals, p.w.hand().uncounted], [[16, 16], 2], 'a frame of a hidden page: the two intervals that touch it are not counted');
  p = pg().frame().frame(16); p.see('hidden'); p.see('visible'); p.frame(700).frame(16);
  assert.deepEqual([p.w.hand().intervals, p.w.hand().uncounted], [[16, 16], 1], 'hidden and shown again between two frames: that interval is not counted');
  p = pg({ events: false }).frame().frame(16); p.vis = 'hidden'; p.frame(16);
  assert.deepEqual([p.w.hand().intervals, p.w.hand().uncounted], [[16], 1], 'a document that cannot be listened to: the state is read at each frame, nothing is thrown');
  // at most 240; the recorder ends at the hand-over, and what it hands is a copy
  assert.equal(pg().run(300).w.hand().intervals.length, 240, 'at most 240 intervals');
  p = pg().run(4); const first = p.w.hand(); p.run(5);
  assert.deepEqual([first.intervals.length, p.w.hand().intervals.length], [3, 3], 'the recorder ends at the hand-over');
  first.intervals.push(1);
  assert.equal(p.w.hand().intervals.length, 3, 'a copy is handed');
  // THE WAIT. Eight intervals are in when the entry arrives: no wait, no timer
  p = pg().run(9);
  assert.deepEqual([p.w.wait(), p.timers.length], [null, 0], 'eight intervals: the leaf is installed at once');
  // seven are in at 112 ms: the install waits, and the eighth interval ends the wait
  p = pg().run(8); let done = false, w = p.w.wait();
  assert.ok(w instanceof Promise, 'seven intervals at 112 ms: a wait');
  w.then(() => { done = true; });
  assert.deepEqual([p.timers.length, p.timers[0]?.ms], [1, 288], 'one timer, for what is left of the 400 ms');
  await aTurn(); assert.equal(done, false, 'the wait stands while neither is reached');
  p.frame(16); await aTurn();
  assert.equal(done, true, 'the eighth interval ends the wait');
  p.timers[0].fn(); // (the timer fires later: nothing more)
  assert.deepEqual(p.w.hand(), { intervals: [16, 16, 16, 16, 16, 16, 16, 16], clock: 'frame', uncounted: 0, entryMs: 112, installMs: 128 }, 'the two times: the entry at 112 ms, the install at 128 (the wait cost 16 ms)');
  // slow frames: three intervals in 399 ms; the timer ends the wait at 400 ms
  p = pg().frame().frame(133).frame(133).frame(133); done = false; p.w.wait()?.then(() => { done = true; });
  assert.deepEqual([p.timers.length, p.timers[0]?.ms], [1, 1]);
  await aTurn(); assert.equal(done, false);
  p.t += 1; p.timers[0]?.fn(); await aTurn();
  assert.equal(done, true, 'the timer ends the wait at 400 ms');
  // ... and so does the first frame after 400 ms
  p = pg().frame().frame(133).frame(133).frame(133); done = false; p.w.wait()?.then(() => { done = true; });
  p.frame(133); await aTurn();
  assert.equal(done, true, 'a frame after 400 ms ends the wait');
  // the entry arrives after 400 ms (the fetch outlasted the wait): installed at once, whatever is in
  p = pg().frame().frame(250).frame(250);
  assert.deepEqual([p.w.wait(), p.timers.length], [null, 0], '500 ms after the first frame: no wait');
  // a hidden page delivers no frame: the timer alone ends the wait
  p = pg().frame(); p.vis = 'hidden'; p.t += 100; done = false; p.w.wait()?.then(() => { done = true; });
  assert.deepEqual([p.timers.length, p.timers[0]?.ms], [1, 300]);
  await aTurn(); assert.equal(done, false);
  p.t += 300; p.timers[0]?.fn(); await aTurn();
  assert.equal(done, true, 'no frame at all: the timer ends the wait');
  assert.deepEqual(p.w.hand(), { intervals: [], clock: 'now', uncounted: 0, entryMs: 100, installMs: 400 }, 'nothing was recorded: an empty list, and the leaf measures as before');
};
await ok('the witness stretch, the recorder: intervals between frame time stamps from the first delivered frame (the clock where there is no stamp), visible at both ends and not hidden between, at most 240, ended by the hand-over; the wait ends at eight intervals or at 400 ms, by a frame or by its one timer', () => witnessRows(WITNESS));
await plant('the wait has no timer (a hidden page would wait for good)', WITNESS, swap('timer(() => { if (go) go(); }, Math.max(0, STAGE_WITNESS_MS - (from === null ? 0 : now() - from)));', ''), witnessRows);
await plant('the wait ends only by its timer', WITNESS, swap('            if (go && enough()) go();\n', ''), witnessRows);
await plant('the install waits whatever is in', WITNESS, swap('            if (enough()) return null;\n', ''), witnessRows);
await plant('the wait is for nine intervals', WITNESS, swap('STAGE_WITNESS_FRAMES = 8', 'STAGE_WITNESS_FRAMES = 9'), witnessRows);
await plant('the recorder counts an interval that touched a hidden frame', WITNESS, swap('if (!(vis && lastSeen && !hid)) uncounted += 1;\n              else if (intervals.length', 'if (intervals.length'), witnessRows);
await plant('a hide between two visible frames is counted', WITNESS, swap('if (!(vis && lastSeen && !hid))', 'if (!(vis && lastSeen))'), witnessRows);
await plant('the cap is gone', WITNESS, swap('else if (intervals.length < STAGE_WITNESS_MAX) {', 'else {'), witnessRows);
await plant('a second call inside one frame is an interval', WITNESS, swap('            if (last !== null && t <= last) return;', ''), witnessRows);
await plant('the recorder goes on after the hand-over', WITNESS, swap('            open = false;\n', ''), witnessRows);
await plant('the clock\'s word is always `frame`', WITNESS, swap("clock: stamped > 0 && clocked === 0 ? 'frame' : (stamped === 0 ? 'now' : 'mixed')", "clock: 'frame'"), witnessRows);

// The stage block's own two lines of it, and main's import lines (CLUB_ASK, section 5e's text): the recorder ticks once
// per delivered frame; when the entry has arrived the install asks `stageHeld` on a stage boot, and on no other.
const HELD_LINE = /\n(      stageHeld = \(\) => \{[^\n]*\};)[^\n]*\n/.exec(STAGE_BLOCK)?.[1];
const heldRows = async (ask, line = HELD_LINE) => {
  assert.match(STAGE_BLOCK, /\n      const keep = \(\) => \{ if \(awake\) \{ witness\.tick\(\); (?:try \{ trace\.tick\(\); \} catch \{[^\n{}]*\} )?deliveredWaiters\.push\(keep\); \} \};\n/, 'the recorder ticks in the waiter that keeps the loop awake: once per delivered frame, from the first one, and first in it (a test\'s trace may tick after it, behind a catch: section 5g)');
  assert.ok(typeof line === 'string', 'main.js: the stage block sets `stageHeld` in one line');
  // the line itself, over a stand-in recorder
  const held = (witness) => { const club = { stage: { stamps: null } }; return { club, f: new Function('club', 'witness', `'use strict';\nlet stageHeld = null;\n${line}\nreturn stageHeld;`)(club, witness) }; };
  let h = held({ wait: () => null, hand: () => 'the stamps' });
  assert.deepEqual([h.f(), h.club.stage.stamps], [null, 'the stamps'], 'no wait: the stamps are on the stage object before the install is called');
  let end = null; h = held({ wait: () => new Promise((resolve) => { end = resolve; }), hand: () => 'late stamps' });
  const waiting = h.f();
  assert.ok(waiting instanceof Promise && h.club.stage.stamps === null, 'a wait: nothing is handed before it ends');
  end(); await waiting;
  assert.equal(h.club.stage.stamps, 'late stamps', 'the stamps are handed as the wait ends');
  h = held({ wait: () => { throw new Error('the recorder threw'); }, hand: () => 'x' });
  assert.doesNotThrow(() => h.f()); assert.equal(h.f(), null, 'a recorder that throws: the leaf is installed at once and measures as before');
  h = held({ wait: () => null, hand: () => { throw new Error('the hand-over threw'); } });
  assert.deepEqual([h.f(), h.club.stage.stamps], [null, null], 'a hand-over that throws: no stamps, nothing thrown');
  // main's import lines: who is asked, and when the leaf is installed
  const run = (leaf, { flow = 'stage', protocol = 2 } = {}) => {
    const log = { failed: [] }, club = { flow, stage: { failed: (r) => log.failed.push(r), protocol, stamps: null } };
    const hh = new Function('importLeaf', 'release', 'club', 'console', 'renderer', 'scene', 'camera', 'composer', 'gi', 'machine', 'game',
      `'use strict';\n${ask.replace("import('../scene/club/index.js')", 'importLeaf()')}\nreturn { clubAsk, hold(fn) { stageHeld = fn; } };`)(() => Promise.resolve(leaf), () => {}, club, { warn() {} }, 1, 2, 3, 4, 5, 6, 7);
    return { h: hh, log, club };
  };
  let calls = [];
  const leaf = { STAGE_PROTOCOL: 2, installClub: (ctx) => { calls.push(ctx.stage.stamps); return new Promise(() => {}); } };
  let b = run(leaf); b.h.clubAsk(); await aTurn();
  assert.deepEqual(calls, [null], 'no witness was set: installed at once');
  calls = []; b = run(leaf); b.h.hold(() => { b.club.stage.stamps = 'handed'; return null; }); b.h.clubAsk(); await aTurn();
  assert.deepEqual(calls, ['handed'], 'the witness says "no wait": installed at once, with what it handed');
  calls = []; b = run(leaf); let go = null; b.h.hold(() => new Promise((resolve) => { go = () => { b.club.stage.stamps = 'after the wait'; resolve(); }; })); b.h.clubAsk(); await aTurn(); await aTurn();
  assert.deepEqual(calls, [], 'the witness says "wait": the leaf is not installed');
  go(); await aTurn();
  assert.deepEqual(calls, ['after the wait'], '... until the wait ends; then with the stamps');
  calls = []; b = run(leaf, { flow: 'curtain' }); let asked = 0; b.h.hold(() => { asked += 1; return new Promise(() => {}); }); b.h.clubAsk(); await aTurn();
  assert.deepEqual([asked, calls.length], [0, 1], 'a curtain boot is not asked and does not wait');
  calls = []; b = run({ ...leaf, STAGE_PROTOCOL: 1 }); asked = 0; b.h.hold(() => { asked += 1; return null; }); b.h.clubAsk(); await aTurn();
  assert.deepEqual([asked, calls.length, b.log.failed.length], [0, 0, 1], 'a leaf of another protocol: not asked, not installed, one failure');
};
await ok('the witness stretch through main\'s own lines: the recorder ticks once per delivered frame; when the entry has arrived a stage boot asks the witness, installs at once on "no wait" and after the wait otherwise, with the stamps on the stage object; a curtain boot and a mismatch do not ask', () => heldRows(CLUB_ASK));
await plant('the install does not wait for the witness', CLUB_ASK, swap("club.flow === 'stage' && stageHeld ? stageHeld() : null", 'null'), (t) => heldRows(t));
await plant('a curtain boot waits for the witness', CLUB_ASK, swap("club.flow === 'stage' && stageHeld ? stageHeld()", 'stageHeld ? stageHeld()'), (t) => heldRows(t));
await plant('the stamps are handed before the wait has ended', HELD_LINE, swap('if (!w) { hand(); return null; } return w.then(hand);', 'hand(); return w;'), (t) => heldRows(CLUB_ASK, t));
await plant('a recorder that throws stops the install', HELD_LINE, swap('} catch { return null; /* no witness: the leaf is installed at once and measures as before */ }', '} finally { /* */ }'), async (t) => { try { await heldRows(CLUB_ASK, t); } catch (e) { throw e instanceof assert.AssertionError ? e : new assert.AssertionError({ message: `threw: ${e.message}` }); } });

// THE RECORD KEEPS `handed` (lookPaceNumbers): how many of the stage's intervals main handed, beside `stageOn`. The
// member is there only when the leaf names a count: a report without one is stored to the letter of the app before
// (section 4c's row "the standard rung's record is written to the letter of step 1" stands as it was).
const withHanded = (handed) => ({ ...pace(FAST), period: { ...pace(FAST).period, handed } });
const handedRows = (rules) => {
  assert.equal(rules.lookPaceNumbers(withHanded(9)).handed, 9);
  assert.equal(rules.lookPaceNumbers(withHanded(0)).handed, 0, 'none handed is a count');
  for (const junk of [undefined, null, '9', NaN, Infinity, {}]) assert.ok(!('handed' in rules.lookPaceNumbers(withHanded(junk))), `a leaf that names no count (${String(junk)}): no member`);
  assert.ok(!('handed' in rules.lookPaceNumbers(pace(FAST))), 'a report without the member: the numbers as the app before stored them');
  const d = device(rules); d.pace(withHanded(12), T0);
  assert.deepEqual([d.rec().verdict, d.rec().pace.handed, d.rec().pace.stageOn], ['hall', 12, 40], 'the stored numbers say how many intervals were handed');
};
await ok('the record keeps how many of the stage\'s intervals main handed (pace.handed) when the leaf names a count, and no such member otherwise', () => handedRows(R));
await plant('the record forgets how many intervals were handed', RULES, swap('...(Number.isFinite(pace?.period?.handed) ? { handed: num(pace.period.handed) } : null), ', ''), (t) => handedRows(load(t)));
await ok('the reader of main 0290d303 (section 4e, frozen) meeting a record whose pace holds `handed`: the numbers are kept as stored and decide nothing, under the same app string and carried under another', () => {
  const U = loadPrior(PRIOR_RULES), numbers = { period: 16.67, stageOn: 40, handed: 12 };
  const rec = { ...OLD(), at: T0, pace: numbers };
  assert.deepEqual(U.lookRecord(JSON.stringify(rec), APP, T0 + DAY).pace, numbers, 'the same app string: the stored numbers as they are');
  assert.deepEqual(U.lookRecord(JSON.stringify(rec), V_NEXT, T0 + DAY).pace, numbers, 'another app version: carried with the verdict');
  for (const app of [APP, V_NEXT]) assert.deepEqual(decide(U, '', { record: rec, app, now: T0 + DAY }).d, decide(U, '', { record: { ...rec, pace: null }, app, now: T0 + DAY }).d, 'the decision does not read them');
  assert.equal(U.lookPaceNumbers(withHanded(12)).handed, undefined, 'that reader\'s own numbers hold no such member');
});

// THE LEAF'S SIDE, as text (the pace block of scene/club/index.js: `paceText` above): the member's reader and the seeded recorder
const leafSeed = (text) => new Function(`${text.replace(/^export /gm, '')}\nreturn { createPace, paceSeed: typeof paceSeed === 'function' ? paceSeed : null };`)();
// one boot through a recorder: the leaf's own stage is BUSY (30 intervals at three periods), then a hall that holds the period
const seededBoot = ({ createPace }, seed, { stamped = true, own = 0 } = {}) => { // (`own`: the leaf's own frames before its first build)
  let frame = 0, facts = null;
  const rec = createPace({ now: () => frame, visible: () => true, stamp: stamped ? () => frame : undefined, seed });
  const step = (dt) => { frame += dt; const f = rec.tick(); if (f) facts = f; };
  rec.tick(); for (let i = 0; i < own; i++) step(16.67); rec.phase('loading');
  for (let i = 0; i < 30; i++) step(50);
  rec.phase('reveal'); for (let i = 0; i < 10; i++) step(16.67);
  rec.phase('wait'); for (let i = 0; i < 70; i++) step(16.67);
  for (let i = 0; i < 200 && !facts; i++) step(16.67);
  return facts;
};
const seedRows = (text) => {
  const L = leafSeed(text), n = (k, v = 16.67) => new Array(k).fill(v);
  // the member is read whole or not at all
  const good = { intervals: [16, 16, 17, 16, 16, 33], clock: 'frame', uncounted: 0, entryMs: 20, installMs: 130 };
  assert.deepEqual(L.paceSeed(good), { intervals: [16, 16, 17, 16, 16, 33], clock: 'frame' }, 'a member as main hands it: its intervals and its clock');
  assert.notEqual(L.paceSeed(good).intervals, good.intervals, 'a copy');
  assert.deepEqual(L.paceSeed({ intervals: [], clock: 'now' }), { intervals: [], clock: 'now' }, 'an empty list is a member');
  assert.equal(L.paceSeed({ intervals: n(240), clock: 'mixed' }).intervals.length, 240, '240 intervals are taken');
  const throwing = { get intervals() { throw new Error('unreadable'); }, clock: 'frame' };
  for (const bad of [undefined, null, 7, 'x', [], {}, { intervals: [16] }, { intervals: [16], clock: 'fast' }, { intervals: '16', clock: 'frame' }, { intervals: [16, 0], clock: 'frame' }, { intervals: [16, -1], clock: 'frame' },
    { intervals: [16, NaN], clock: 'frame' }, { intervals: [16, '16'], clock: 'frame' }, { intervals: [16, Infinity], clock: 'now' }, { intervals: [16, null], clock: 'now' }, { intervals: n(241), clock: 'frame' }, throwing]) {
    assert.equal(L.paceSeed(bad), null, `not a member this leaf reads: ${(() => { try { return JSON.stringify(bad)?.slice(0, 60); } catch { return 'a throwing object'; } })()}`);
  }
  // the recorder: no member, and a member of nine intervals on the display's period
  const bare = seededBoot(L, undefined), seeded = seededBoot(L, { intervals: n(9), clock: 'frame' });
  assert.deepEqual([bare.period.ms, bare.period.handed, bare.period.stage, bare.period.witnessed, bare.stage.before.frames, bare.period.clock], [16.67, 0, 0, false, 0, 'frame'], 'no member: a busy stage witnesses nothing, as before');
  assert.deepEqual([seeded.period.ms, seeded.period.handed, seeded.period.stage, seeded.period.witnessed, seeded.stage.before.frames, seeded.period.clock], [16.67, 9, 9, true, 9, 'frame'], 'nine handed intervals on the period: the period is witnessed by them alone');
  assert.deepEqual([seeded.hall, seeded.hidden], [bare.hall, bare.hidden], 'the hall\'s numbers are the same: the handed intervals are the stage\'s, not the hall\'s');
  const four = seededBoot(L, { intervals: n(4), clock: 'frame' }).period;
  assert.deepEqual([four.handed, four.stage, four.witnessed], [4, 4, false], 'four handed intervals are not a witness (five are asked)');
  assert.deepEqual([seededBoot(L, { intervals: n(5), clock: 'frame' }).period.witnessed, seededBoot(L, { intervals: n(9, 50), clock: 'frame' }).period.witnessed], [true, false], 'five are; nine at the busy stage\'s own pace are not');
  assert.deepEqual(seededBoot(L, { intervals: [16.67, 'x'], clock: 'frame' }), bare, 'a member that is not read changes nothing');
  const joined = seededBoot(L, { intervals: n(9), clock: 'frame' }, { own: 3 });
  assert.deepEqual([joined.period.handed, joined.stage.before.frames, joined.period.stage], [9, 12, 12], 'the leaf\'s own three intervals before its first build join the handed nine in `before`; `handed` stays main\'s count');
  // the clock's word counts the handed intervals as main says they were taken
  assert.deepEqual([seededBoot(L, { intervals: n(9), clock: 'now' }).period.clock, seededBoot(L, { intervals: n(9), clock: 'mixed' }).period.clock, seededBoot(L, { intervals: n(9), clock: 'frame' }, { stamped: false }).period.clock, seededBoot(L, { intervals: n(9), clock: 'now' }, { stamped: false }).period.clock,
    seededBoot(L, { intervals: [], clock: 'now' }).period.clock], ['mixed', 'mixed', 'mixed', 'now', 'frame'], 'handed by the clock beside the leaf\'s stamps: mixed; an empty member decides nothing');
};
await ok('the leaf\'s side, as text: the member is read whole or not at all (at most 240 finite numbers over 0, one of three clock words); a read member starts the `before` set, so a period can be witnessed by handed intervals alone, and the facts say how many were handed; the hall\'s numbers do not move', () => seedRows(paceText));
await plant('the handed intervals are counted into the hall\'s set', paceText, swap('const sets = { before: handed ? handed.intervals.slice() : [], loading: [], hall: [] };', 'const sets = { before: [], loading: [], hall: handed ? handed.intervals.slice() : [] };'), seedRows);
await plant('the handed count grows with the leaf\'s own intervals', paceText, swap('before: handed ? handed.intervals.slice() : []', 'before: handed ? handed.intervals : []'), seedRows);
await plant('a member with a bad interval is taken', paceText, swap("!stamps.intervals.every((x) => typeof x === 'number' && Number.isFinite(x) && x > 0)", 'false'), seedRows);
await plant('a member of any length is taken', paceText, swap(' || stamps.intervals.length > PACE_SEED_MAX', ''), seedRows);
await plant('a member with any clock word is taken', paceText, swap("!['frame', 'now', 'mixed'].includes(stamps.clock) || ", ''), seedRows);
await plant('the facts do not say how many intervals were handed', paceText, swap('handed: handed ? handed.intervals.length : 0, ', ''), seedRows);
await plant('intervals handed by the clock pass as stamped ones', paceText, swap("clocked = !handed || handed.clock === 'frame' ? 0 :", 'clocked = true ? 0 :'), seedRows);

// THE TWO CROSSINGS (the stage protocol stays 2). The leaf's pace block before the member, FROZEN: this change's lines
// of that block put back give main 0290d303's text of it byte for byte (the sha256 below).
const LEAF_REVERT = [
  [
    "const PACE_OVER = 1.5;           // an interval longer than this many periods is a late frame\nconst PACE_SEED_MAX = 240;       // the most intervals of the stage main.js hands (ctx.stage.stamps); a longer list is not main's, and is not read\n",
    "const PACE_OVER = 1.5;           // an interval longer than this many periods is a late frame\n"
  ],
  [
    "/**\n * main.js's own intervals of the stage, taken from the first delivered frame until this module was installed\n * (`ctx.stage.stamps`: { intervals, clock, ... }; CONTRACT.md 21.8), as the recorder may take them: { intervals, clock },\n * or null. The member is read WHOLE or not at all: a list of at most PACE_SEED_MAX finite numbers over 0 and one of the\n * three words of `period.clock`. Anything else is another main's or junk, and the recorder then starts as it did before\n * the member existed.\n */\nexport function paceSeed(stamps) {\n  try {\n    if (!stamps || typeof stamps !== 'object' || !Array.isArray(stamps.intervals) || stamps.intervals.length > PACE_SEED_MAX) return null;\n    if (!['frame', 'now', 'mixed'].includes(stamps.clock) || !stamps.intervals.every((x) => typeof x === 'number' && Number.isFinite(x) && x > 0)) return null;\n    return { intervals: stamps.intervals.slice(), clock: stamps.clock };\n  } catch { return null; }\n}\n/**\n * The recorder behind the facts. tick() once per delivered frame;",
    "/**\n * The recorder behind the facts. tick() once per delivered frame;"
  ],
  [
    " * facts(): { period: { ms, frames, share, thin, clock, stage, witnessed, handed, how }, hall:",
    " * facts(): { period: { ms, frames, share, thin, clock, stage, witnessed, how }, hall:"
  ],
  [
    " * The stage's numbers are taken while the leaf loads: they are not a clean baseline (`loading: true` says so). The hook\n * exists only once the leaf's entry module has run, so by itself the recorder holds no stage frame from before the\n * leaf's first work. `seed` (optional: main.js's `ctx.stage.stamps`, read by paceSeed) is that stretch: the intervals\n * main.js took from the first delivered frame until it installed this module. They start the `before` set, so\n * `period.stage`, `period.witnessed` and `stage.before` count them, and `period.handed` says how many there were (0:\n * none handed, or a member that was not read). The recorder's own first tick starts a new chain: the interval from\n * main's last frame to it is not counted, as a first tick counts nothing.\n */\nexport function createPace({ now, visible, stamp, seed, hallDelayMs",
    " * The stage's numbers are taken while the leaf loads: they are not a clean baseline (`loading: true` says so), and no\n * stage frame lies before the leaf's first work, because the hook exists only once the leaf's entry module has run:\n * `before` is the nearest thing.\n */\nexport function createPace({ now, visible, stamp, hallDelayMs"
  ],
  [
    "  const handed = paceSeed(seed); // main.js's intervals of the stage from before this module ran (null: none handed, or a member that is not read)\n  const sets = { before: handed ? handed.intervals.slice() : [], loading: [], hall: [] }; // (a copy: the leaf's own intervals before its first build join `before`, and `handed` stays main's count)\n",
    "  const sets = { before: [], loading: [], hall: [] };\n"
  ],
  [
    "  // the last tick read a stamp; counted intervals between two stamps, and the others (the handed ones count as main.js says they were taken: `frame` all between stamps, `now` none, `mixed` some of each)\n  let lastStamped = false, stamped = !handed || handed.clock === 'now' ? 0 : (handed.clock === 'frame' ? handed.intervals.length : 1), clocked = !handed || handed.clock === 'frame' ? 0 : (handed.clock === 'now' ? handed.intervals.length : Math.max(1, handed.intervals.length - 1));\n",
    "  let lastStamped = false, stamped = 0, clocked = 0; // the last tick read a stamp; counted intervals between two stamps, and the others\n"
  ],
  [
    "stage: seen, witnessed: seen >= PACE_CLUSTER_MIN, handed: handed ? handed.intervals.length : 0, // (`handed`: how many of the stage's intervals main.js handed; they are in `before`)\n",
    "stage: seen, witnessed: seen >= PACE_CLUSTER_MIN,\n"
  ]
];
const PRIOR_PACE_SHA256 = '038cb8d29219260ed7fbc9901c75c106db21aa79fd5c4a9518f555854359544a';
const PRIOR_PACE = LEAF_REVERT.reduce((t, [now, then]) => once(now, then)(t), paceText);
await ok('the two crossings: (a) a main that hands stamps to the leaf of main 0290d303 (frozen by the sha256 of its pace block): that recorder\'s facts with the member are its facts without it; (b) this leaf with a main that hands none: every fact as that leaf\'s, and handed 0', () => {
  assert.equal(createHash('sha256').update(PRIOR_PACE, 'utf8').digest('hex'), PRIOR_PACE_SHA256, 'this change\'s lines of the pace block put back give main 0290d303\'s, byte for byte (a later edit of the block adds its own pair to LEAF_REVERT)');
  const P = leafSeed(PRIOR_PACE), L = leafSeed(paceText);
  assert.equal(P.paceSeed, null, 'that leaf has no reader of the member');
  const member = { intervals: new Array(9).fill(16.67), clock: 'frame', uncounted: 0, entryMs: 20, installMs: 150 };
  for (const stamped of [true, false]) {
    const then = seededBoot(P, undefined, { stamped });
    assert.deepEqual(seededBoot(P, member, { stamped }), then, '(a) the member is not read: the same facts');
    assert.ok(!('handed' in then.period), '... which name no `handed`');
    const now = seededBoot(L, undefined, { stamped });
    assert.deepEqual(now, { ...then, period: { ...then.period, handed: 0 } }, '(b) no member: every fact as before, and handed 0');
  }
});

// ---- 5g. THE TRACE: a test's read of a stage boot's raw frame stamps (`window.__test.lookTrace()`, CONTRACT.md 21.9) ----
// The recorder (`stageTrace`, main.js, inside the stage block) is run as text over a stand-in page: its clock, its frame
// time stamp, its visibility and its one listener. `frame(dt, late)`: a delivered frame dt ms after the last one; the
// clock inside the call reads 10 ms + `late` after the frame's stamp.
const TRACE_CONST = /const STAGE_TRACE_MAX = \d+;/.exec(STAGE_BLOCK)?.[0];
const TRACE_FROM = STAGE_BLOCK.indexOf('      const stageTrace = ('), TRACE_TO = STAGE_BLOCK.indexOf('      const trace = stageTrace(');
assert.ok(typeof TRACE_CONST === 'string' && TRACE_FROM > 0 && TRACE_TO > TRACE_FROM, 'main.js: the trace and its cap stand in the stage block');
const TRACE = `${TRACE_CONST}\n${STAGE_BLOCK.slice(TRACE_FROM, TRACE_TO)}`;
const traceRows = (text) => {
  const X = new Function(`'use strict';\n${text}\nreturn { stageTrace, STAGE_TRACE_MAX };`)();
  assert.equal(X.STAGE_TRACE_MAX, 240, 'at most 240 frames');
  const pg = ({ stamps = true, events = true } = {}) => {
    const p = { t: 5000, stamp: 4990, vis: 'visible', heard: [], off: 0, stamps };
    const doc = { get visibilityState() { return p.vis; }, get timeline() { return p.stamps ? { currentTime: p.stamp } : undefined; },
      addEventListener: (type, fn) => { if (!events) throw new Error('no events here'); if (type === 'visibilitychange') p.heard.push(fn); },
      removeEventListener: (type, fn) => { const i = p.heard.indexOf(fn); if (type === 'visibilitychange' && i >= 0) { p.heard.splice(i, 1); p.off += 1; } } };
    p.x = X.stageTrace({ doc, now: () => p.t });
    p.frame = (dt = 0, late = 0) => { p.stamp += dt; p.t = p.stamp + 10 + late; p.x.tick(); return p; };
    p.run = (n, dt = 16) => { for (let i = 0; i < n; i++) p.frame(dt); return p; };
    p.see = (v) => { p.vis = v; for (const fn of p.heard.slice()) fn(); };
    p.read = (st = null) => p.x.read(st);
    return p;
  };
  // before the first delivered frame there is nothing, and nothing is listened to
  let p = pg();
  assert.deepEqual([p.read(), p.heard.length], [{ visibleAtBoot: null, hiddenSince: false, clock: null, frames: [], stamps: null }, 0], 'no frame yet: an empty trace');
  // each delivered frame: the frame's time stamp beside the clock, both as they read inside that call, raw
  p = pg().frame(0, 3).frame(16, 9).frame(17.5, 1);
  assert.deepEqual(p.read(), { visibleAtBoot: true, hiddenSince: false, clock: 'frame', frames: [[4990, 5003], [5006, 5025], [5023.5, 5034.5]], stamps: null }, 'three frames: three pairs of the stamp and the clock');
  // a page without frame time stamps: null beside the clock, and the word says so
  p = pg({ stamps: false }).frame().frame(16, 4);
  assert.deepEqual([p.read().frames, p.read().clock], [[[null, 5000], [null, 5020]], 'now'], 'no stamp: null beside the clock');
  p = pg().frame(); p.stamps = false; p.frame(16); p.stamps = true; p.frame(16);
  assert.deepEqual([p.read().frames.map((f) => f[0]), p.read().clock], [[4990, null, 5022], 'mixed'], 'a stamp that goes and comes back: mixed');
  p = pg().frame(); p.stamp = NaN; p.x.tick();
  assert.deepEqual(p.read().frames[1][0], null, 'a stamp that is not a finite number is none');
  // the page's visibility: at the first frame, and at some moment while the trace is taken
  p = pg(); p.vis = 'hidden'; p.frame(); p.vis = 'visible'; p.frame(16);
  assert.deepEqual([p.read().visibleAtBoot, p.read().hiddenSince], [false, true], 'a first frame of a hidden page: not visible at boot, and hidden since');
  p = pg().frame(); p.see('hidden'); p.see('visible'); p.frame(700);
  assert.deepEqual([p.read().visibleAtBoot, p.read().hiddenSince, p.heard.length], [true, true, 1], 'hidden and shown again between two frames: seen by the one listener');
  p = pg().frame().frame(16); p.see('visible');
  assert.equal(p.read().hiddenSince, false, 'a change to visible alone is not a hide');
  p = pg({ events: false }).frame(); p.vis = 'hidden'; p.frame(16);
  assert.deepEqual([p.read().hiddenSince, p.read().frames.length], [true, 2], 'a document that cannot be listened to: the state is read at each frame, nothing is thrown');
  // the cap: 240 frames; then the listener is taken off, and what the page does later is not the trace's
  p = pg().run(239);
  assert.deepEqual([p.read().frames.length, p.heard.length, p.off], [239, 1, 0], 'under the cap the listener stands');
  p.run(61);
  assert.deepEqual([p.read().frames.length, p.heard.length, p.off], [240, 0, 1], 'at most 240 frames; the listener is taken off with the last of them');
  p.see('hidden'); p.vis = 'hidden'; p.run(3);
  assert.deepEqual([p.read().frames.length, p.read().hiddenSince, p.read().frames[239]], [240, false, [4990 + 240 * 16, 5000 + 240 * 16]], 'after the cap nothing is taken: no frame, no hide');
  // the hand-over rides along as it was handed; every answer is a copy
  const st = { intervals: [16, 16], clock: 'frame', uncounted: 0, entryMs: 20, installMs: 52 };
  p = pg().run(3);
  const a = p.read(st);
  assert.deepEqual(a.stamps, st, 'the hand-over, member for member');
  a.frames[0][0] = 'x'; a.frames.push(1); a.stamps.intervals.push(9); a.stamps.clock = 'now';
  assert.deepEqual([p.read(st).frames.length, p.read(st).frames[0][0], st.intervals.length, st.clock, p.read(st).stamps], [3, 5006, 2, 'frame', st], 'what a test does with an answer changes neither the trace nor the hand-over');
  for (const junk of [undefined, null, 7, 'x', {}, { intervals: 3, clock: 'frame' }]) assert.equal(p.read(junk).stamps, null, `not a hand-over (${JSON.stringify(junk)}): null`);
};
await ok('the trace, the recorder: for at most 240 delivered frames the frame\'s time stamp (null where there is none) beside the clock, raw; the page\'s visibility at the first of them and whether it was hidden while they were taken (one listener, taken off at the cap); the hand-over as it was handed; every answer a copy', () => traceRows(TRACE));
await plant('the trace has no cap', TRACE, swap('            if (frames.length >= STAGE_TRACE_MAX) return;\n', ''), traceRows);
await plant('the trace listens for good', TRACE, swap('            if (frames.length >= STAGE_TRACE_MAX) unwatch();\n', ''), traceRows);
await plant('the clock stands where the stamp should', TRACE, swap('frames.push([s, now()]);', 'frames.push([now(), now()]);'), traceRows);
await plant('a hide between two frames is not seen', TRACE, swap('watch = () => { if (!seen()) hid = true; };', 'watch = () => {};'), traceRows);
await plant('a frame of a hidden page is not a hide', TRACE, swap('            if (!vis) hid = true;\n', ''), traceRows);
await plant('any change of visibility is a hide', TRACE, swap('watch = () => { if (!seen()) hid = true; };', 'watch = () => { hid = true; };'), traceRows);
await plant('the answer is the trace\'s own list', TRACE, swap('frames: frames.map((f) => [f[0], f[1]])', 'frames'), traceRows);
await plant('the answer is the hand-over itself', TRACE, swap('{ ...stamps, intervals: stamps.intervals.slice() }', 'stamps'), traceRows);
await plant('the trace\'s word is always `frame`', TRACE, swap("(n === frames.length ? 'frame' : (n === 0 ? 'now' : 'mixed'))", "'frame'"), traceRows);
await plant('a stamp that is no number is kept', TRACE, swap("            if (!(typeof s === 'number' && Number.isFinite(s))) s = null;\n", ''), traceRows);

// main's own lines of it (the whole file as text): the read is declared null and set inside the stage flow's branch alone,
// so a boot without the stage answers null; the trace ticks in the waiter that keeps the loop awake, after the witness and
// behind a catch (a test's read cannot stop the stage); `window.__test.lookTrace` asks the read and never throws.
const traceLines = (text) => {
  const from = text.indexOf('// >>> THE STAGE'), to = text.indexOf('// <<< THE STAGE');
  assert.ok(from > 0 && to > from);
  const stage = text.slice(from, to), rest = text.slice(0, from) + text.slice(to);
  assert.match(rest, /\n  let lookTraceRead = null;[^\n]*\n/, 'declared null beside the leaf\'s hold');
  assert.equal(text.split('lookTraceRead = ').length, 3, 'assigned twice in the file: the declaration, and once more');
  const set = stage.indexOf('\n      lookTraceRead = () => trace.read(club.stage?.stamps ?? null);\n');
  assert.ok(set > stage.indexOf("\n    if (club.flow === 'stage') {\n") && stage.indexOf("\n    if (club.flow === 'stage') {\n") > 0 && set < stage.indexOf('\n    } else clubAsk();\n'), 'set inside the stage flow\'s branch: no other boot has a trace');
  assert.match(stage, /\n      const keep = \(\) => \{ if \(awake\) \{ witness\.tick\(\); try \{ trace\.tick\(\); \} catch \{[^\n{}]*\} deliveredWaiters\.push\(keep\); \} \};\n/, 'the trace ticks once per delivered frame where the stage keeps the loop awake, after the witness, behind a catch');
  const line = /\n(    lookTrace: \(\) => \{[^\n]*?\},)[^\n]*\n/.exec(rest)?.[1];
  assert.ok(typeof line === 'string', 'main.js: window.__test holds `lookTrace` in one line');
  const member = (lookTraceRead) => new Function('lookTraceRead', `'use strict';\nreturn {\n${line}\n};`)(lookTraceRead).lookTrace;
  assert.equal(member(null)(), null, 'a boot without the stage: null');
  const answer = { frames: [[1, 2]] };
  assert.equal(member(() => answer)(), answer, 'a stage boot: the trace\'s answer');
  assert.doesNotThrow(() => member(() => { throw new Error('the read threw'); })());
  assert.equal(member(() => { throw new Error('the read threw'); })(), null, 'a read that throws answers null');
};
await ok('the trace through main\'s own lines: declared null, set inside the stage flow\'s branch alone, ticked after the witness behind a catch, and read by window.__test.lookTrace, which answers null on a boot without the stage and never throws', () => traceLines(main));
await plant('a read that throws reaches the test', main, swap('lookTrace: () => { try { return lookTraceRead ? lookTraceRead() : null; } catch { return null; } },', 'lookTrace: () => { return lookTraceRead ? lookTraceRead() : null; },'), traceLines);
await plant('the trace\'s tick can stop the stage\'s waiter', main, swap("try { trace.tick(); } catch { /* a test's read: never the stage's business */ } ", 'trace.tick(); '), traceLines);
await plant('the read is set on every boot', main, (t) => swap('  let lookTraceRead = null;', '  let lookTraceRead = null; lookTraceRead = () => trace.read(club.stage?.stamps ?? null);')(swap('      lookTraceRead = () => trace.read(club.stage?.stamps ?? null);\n', '')(t)), traceLines);

// ---- 5h. FOLLOW-UPS on the light hall's rows: more shapes of the earlier record against its frozen reader; a write on the standard rung beside a carried `lite`, condemned again; (the handshake's release is in `entryFlag` above) ----
// (a) THE EARLIER RECORD'S OTHER SHAPES. Section 4c holds this reader to the frozen step-1 reader (STEP1_LOOK_RECORD) on
// ONE record, STEP1_OLD. Here: every shape step 1 could have stored, and junk, read by both to the same fields; no member
// `lite` is made up; what was no record to step 1 is none here.
const step1Shapes = (rules) => {
  const shapes = {
    'a pass': { ...OLD(), verdict: 'hall', why: 'pace-ok', passed: true, slow: 0, at: T0 },
    'a pass in doubt': { ...OLD(), verdict: 'hall', why: 'pace-doubt', slow: 1 },
    'two failed fetches and no verdict': { ...rules.lookFresh(APP), fails: { fetch: 2, build: 0, timeout: 0 }, failAt: T0, reason: 'import' },
    'an old by a build failure': { ...OLD(), why: 'build', fails: { fetch: 0, build: 1, timeout: 0 }, failAt: T0, reason: 'room: x', pace: null },
    'an old by two timeouts': { ...OLD(), why: 'timeout', fails: { fetch: 0, build: 0, timeout: 2 }, failAt: T0, reason: 'timeout: 25 s', pace: null },
    'a pin': { ...OLD(), why: 'pin', pace: null },
    'a record cleared by the way out': { ...OLD(), verdict: null, why: 'anew', slow: 0, passed: true },
    'a fresh record': rules.lookFresh(APP),
    'junk in every field': { v: 1, app: APP, verdict: 'maybe', why: 7, at: 'x', passed: 'yes', slow: -3, fails: { fetch: '2', build: 1.9, timeout: null }, failAt: {}, reason: 9, pace: 'p' },
    'no field at all': { v: 1, app: APP },
    'members step 1 never wrote, beside its own': { ...OLD(), extra: 1, tier: 'base', rung: 'lite' },
  };
  for (const [name, o] of Object.entries(shapes)) {
    const raw = JSON.stringify(o), now = rules.lookRecord(raw, APP, T0 + DAY);
    assert.deepEqual(now, { ...step1Record(raw, APP), slowPeriod: null }, `${name}: this reader and the frozen step-1 reader give the same fields (the period of a slow run, which step 1 never wrote, reads as none)`);
    assert.equal('lite' in now, false, `${name}: no member \`lite\` is made up`);
  }
  for (const raw of [null, undefined, '', 'x', '[]', '7', 'null', JSON.stringify({ ...OLD(), v: 2 }), JSON.stringify({ ...OLD(), app: 7 }), JSON.stringify({ ...OLD(), app: undefined })]) {
    assert.deepEqual([rules.lookRecord(raw, APP, T0), step1Record(raw, APP)], [null, null], `no record to either reader: ${String(raw).slice(0, 40)}`);
  }
};
await ok('the earlier record\'s other shapes (a pass, a doubt, failed fetches, a build failure, timeouts, a pin, a cleared record, a fresh one, junk, missing fields, unknown members): this reader and the frozen step-1 reader give the same fields, no member `lite` is made up, and what is no record to one is none to the other', () => step1Shapes(R));
await plant('a truthy `passed` that is not true reads as a standing', RULES, swap('passed: r.passed === true', 'passed: !!r.passed'), (t) => step1Shapes(load(t)));
await plant('a failure count is read as it is written, not as a whole number', RULES, swap('const count = (x) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0)', 'const count = (x) => (Number.isFinite(x) && x > 0 ? x : 0)'), (t) => step1Shapes(load(t)));

// (b) A CARRIED `lite` UNDER A LAPSED STANDARD HALL, AND THE STANDARD RUNG WRITTEN BESIDE IT. Section 4d holds the read: a
// standard hall's `old` by timeout lapses with its app version, the light hall's pace `old` under it is carried "for the
// day the standard hall fails again". Here that day: the standard hall is tried once more under the new version, its
// report is written on the standard rung WITH the member present, and a device condemned there again goes to the old
// room at once: the light hall, already found too slow, is not sat through a second time.
const carriedLite = (rules) => {
  const V1 = '0.1.0+kernel|htmlid|1', V2 = '0.1.1+kernel2|htmlid2|1';
  const liteOld = { ...rules.lookFreshRung(), verdict: 'old', why: 'pace-over', at: T0 + DAY, slow: 1, pace: { period: 16.67 } };
  const start = () => {
    const d = device(rules, { version: V1 });
    d.raw = JSON.stringify({ ...OLD(V1), why: 'timeout', at: T0, fails: { fetch: 0, build: 0, timeout: 2 }, failAt: T0, reason: 'timeout: 25 s', pace: null, lite: liteOld });
    assert.equal(d.boot(T0 + 2 * DAY).why, 'verdict-old', 'under the version it was made in: condemned on both rungs, the old room');
    d.version = V2;
    assert.deepEqual(d.boot(T0 + 3 * DAY), out('default', 'hall', 'stage', 'base', 'pass-new'), 'another app version: the timeout lapsed, one more try of the standard hall');
    return d;
  };
  const kept = { ...rules.lookFreshRung(), verdict: 'old', why: 'pace-over', at: T0 + DAY, pace: { period: 16.67 } }; // (carried as the verdict alone: no slow run)
  // the standard hall is slow again: condemned on the standard rung, the member beside it untouched; the old room at once
  let d = start();
  d.pace(pace(SLOW), T0 + 3 * DAY + 9000);
  assert.deepEqual([d.rec().app, d.rec().verdict, d.rec().why, d.rec().at, d.rec().lite], [V2, 'old', 'pace-median', T0 + 3 * DAY + 9000, kept], 'the standard rung is written under the new version; the carried member stands beside it, with ITS time');
  assert.deepEqual(d.boot(T0 + 4 * DAY), out('default', 'old', 'none', 'base', 'verdict-old'), 'condemned again on the standard hall: the old room at once, the light hall is not sat through a second time');
  assert.equal(d.anew(T0 + 4 * DAY + 1)?.why, 'anew', '... and Tournament chosen anew clears it'); assert.equal('lite' in d.rec(), false, 'both rungs');
  // the standard hall holds the pace this time: its pass is written, the member stays, and the hall is shown from then on
  d = start();
  d.pace(pace(FAST), T0 + 3 * DAY + 9000);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().passed, d.rec().lite], ['hall', 'pace-ok', true, kept], 'a pass on the standard rung: written beside the carried member');
  assert.equal(d.boot(T0 + 4 * DAY).why, 'pass-verdict', 'the standard hall, by its own verdict; the member decides nothing under a pass');
  // ... until the standing is lost: LOOK_SLOW_AFTER_PASS slow boots in a row condemn, and then the member speaks at once
  for (let i = 0; i < rules.LOOK_SLOW_AFTER_PASS; i++) { assert.equal(d.boot(T0 + (5 + i) * DAY).shown, 'hall', `slow boot ${i + 1} begins on the standard hall`); d.pace(pace(SLOW), T0 + (5 + i) * DAY + 9000); }
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().lite], ['old', 'pace-median', kept]);
  assert.deepEqual(d.boot(T0 + 20 * DAY), out('default', 'old', 'none', 'base', 'verdict-old'), 'condemned after a standing: the old room at once, by the carried member');
  // a failure of the standard hall under the new version is counted on the standard rung, the member beside it untouched
  d = start();
  d.failed('room: x', T0 + 3 * DAY + 9000);
  assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().fails.build, d.rec().lite], ['old', 'build', 1, kept], 'a build failure of the standard hall: written beside the member');
  assert.equal(d.boot(T0 + 3 * DAY + MIN).why, 'verdict-old', 'a build failure has no lighter rung, whatever the member holds');
};
await ok('a carried `lite` under a lapsed standard hall: the standard hall is tried once more under the new version; its report and its failures are written on the standard rung with the member standing beside them; condemned there again, the device goes to the old room at once', () => carriedLite(R));
await plant('a write on the standard rung drops the member `lite`', RULES, swap("if (rung !== 'lite') return lookPaceOnRung(top, pace, now, visible);", "if (rung !== 'lite') { const { lite, ...own } = top; return lookPaceOnRung(own, pace, now, visible); }"), (t) => carriedLite(load(t)));
await plant('a failure on the standard rung drops the member `lite`', RULES, swap("if (rung !== 'lite') return lookFailedOnRung(top, reason, now, hidden);", "if (rung !== 'lite') { const { lite, ...own } = top; return lookFailedOnRung(own, reason, now, hidden); }"), (t) => carriedLite(load(t)));
await plant('the carried member is not read when the standard hall is condemned again', RULES, swap("(rec.lite ?? lookFreshRung())", "lookFreshRung()"), (t) => carriedLite(load(t)));

// ---- 5i. THE RUN OF SLOW BOOTS IS ONE DISPLAY'S (`slowPeriod`, LOOK_PERIOD_SAME) --------------------------------------------
// A device has ONE record, and it may have two displays. A pass on a witnessed period ended a run of slow
// boots whatever period it was made on: a pass on the display that holds the hall ended the run made on the one that
// does not, and the hall that drops frames there was shown at every visit, without end. Now a rung keeps the period its
// last slow boot read, and a pass ends the run only on that period (within a tenth of the shorter), or where the run
// holds none. BEFORE_RUN: these rules with the pass's line as it stood, for the two comparisons below.
const [RUN_PASS_NOW, RUN_PASS_THEN] = SLOW_RUN_REVERT[6];
const BEFORE_RUN = load(once(RUN_PASS_NOW, RUN_PASS_THEN)(RULES));
const P120 = 1000 / 120, P60 = PERIOD, r2 = (x) => Math.round(x * 100) / 100;
const slowAt = (period, more = {}) => pace({ period, hall: { median: period * 2, p95: period * 2.4, over: 0.93 }, stage: BUSY, ...more });
const passAt = (period, more = {}) => pace({ period, stage: BUSY, ...more });
const noPeriod = (report) => { const r = pace(report); r.period.ms = null; return r; };
const run = (d) => [d.rec().verdict, d.rec().why, d.rec().slow, d.rec().slowPeriod, d.rec().passed];
const slowRun = (rules) => {
  // 1. THE DEFECT AS A SEQUENCE: two displays; the hall holds the pace on the one at 60 Hz and not on the one at 120 Hz
  let d = device(rules);
  d.pace(passAt(P60), T0);
  assert.deepEqual(run(d), ['hall', 'pace-ok', 0, null, true], 'boot 1, a pass at 16.67 ms: the standing, no run');
  d.pace(slowAt(P120), T0 + MIN);
  assert.deepEqual(run(d), ['hall', 'pace-doubt', 1, 8.33, true], 'boot 2, slow at 8.33 ms: doubt, and the run keeps its period');
  d.pace(passAt(P60), T0 + 2 * MIN);
  assert.deepEqual(run(d), ['hall', 'pace-ok', 1, 8.33, true], 'boot 3, a pass at 16.67 ms: a pass in every other field, and the run made at 8.33 ms stands');
  assert.deepEqual([d.rec().at, d.rec().pace.period, d.rec().pace.hall.median], [T0 + 2 * MIN, 16.67, 16.83], '... its time and its numbers are that pass\'s');
  assert.equal(d.boot(T0 + 3 * MIN).why, 'pass-verdict', '... and the hall is shown by it');
  d.pace(slowAt(P120), T0 + 3 * MIN);
  assert.deepEqual(run(d), ['old', 'pace-median', 2, 8.33, true], 'boot 4, slow at 8.33 ms again: the second of its run, the old room for the standard hall, by that boot\'s own why');
  assert.deepEqual(d.boot(T0 + 4 * MIN), light('default'), '... and the light hall is next');
  // ... where the pass's line as it stood shows that hall at every visit, without end
  const b = device(BEFORE_RUN);
  b.pace(passAt(P60), T0);
  for (let i = 0; i < 20; i++) {
    b.pace(slowAt(P120), T0 + (2 * i + 1) * MIN);
    assert.deepEqual([b.rec().verdict, b.rec().why, b.rec().slow], ['hall', 'pace-doubt', 1], `the line as it stood, visit ${i + 1} to the display that fails: doubt, and shown again`);
    b.pace(passAt(P60), T0 + (2 * i + 2) * MIN);
    assert.deepEqual([b.rec().verdict, b.rec().slow], ['hall', 0]);
  }
  // 2. ONE DISPLAY: the run ends at each pass, as before, and the pass that ends it writes no period
  for (const p of [P60, P120]) {
    d = device(rules); d.pace(passAt(p), T0);
    for (let i = 0; i < 6; i++) {
      d.pace(slowAt(p), T0 + (2 * i + 1) * MIN);
      assert.deepEqual(run(d), ['hall', 'pace-doubt', 1, r2(p), true], `one display at ${r2(p)} ms, slow boot ${i + 1}: doubt, the first of its run`);
      d.pace(passAt(p), T0 + (2 * i + 2) * MIN);
      assert.deepEqual(run(d), ['hall', 'pace-ok', 0, null, true], `one display at ${r2(p)} ms, the pass after slow boot ${i + 1}: the run is over`);
    }
  }
  // 3. THE TENTH, of the shorter of the two periods
  for (const [slowP, passP, same] of [[8.3, 8.2, true], [8.2, 8.3, true], [8.3, 9.1, true], [8.3, 9.2, false], [9.2, 8.3, false], [8.3, 7.6, true], [8.3, 7.5, false], [8.3, 16.7, false], [16.7, 8.3, false], [16.67, 16.67, true]]) {
    d = device(rules); d.pace(passAt(slowP), T0); d.pace(slowAt(slowP), T0 + MIN); d.pace(passAt(passP), T0 + 2 * MIN);
    assert.deepEqual(run(d), same ? ['hall', 'pace-ok', 0, null, true] : ['hall', 'pace-ok', 1, slowP, true], `a run at ${slowP} ms, a pass at ${passP} ms: ${same ? 'one display, the run ends' : 'another display, the run stands'}`);
  }
  // 4. A RUN THAT HOLDS NO PERIOD (its last slow boot's report read none: a window the leaf closed as slow) is ended by
  //    a witnessed pass at any period; and the run's period is its LAST slow boot's
  for (const [name, report] of [['a crawl under the floor', CRAWL], ['a stall', STALL]]) for (const p of [P60, P120]) {
    d = device(rules); d.pace(passAt(P60), T0); d.pace(noPeriod(report), T0 + MIN);
    assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow, d.rec().slowPeriod], ['hall', 'pace-doubt', 1, null], `${name} whose report read no period: a slow boot, and its run holds no period`);
    d.pace(passAt(p), T0 + 2 * MIN);
    assert.deepEqual(run(d), ['hall', 'pace-ok', 0, null, true], `${name}, then a pass at ${r2(p)} ms: the run ends`);
  }
  d = device(rules); d.pace(passAt(P60), T0); d.pace(pace(STALL), T0 + MIN);
  assert.deepEqual(run(d), ['hall', 'pace-doubt', 1, 16.67, true], 'a stall whose report read a period keeps it');
  d = device(rules); d.pace(passAt(P60), T0); d.pace(slowAt(P120), T0 + MIN); d.pace(slowAt(P60), T0 + 2 * MIN);
  assert.deepEqual(run(d), ['old', 'pace-median', 2, 16.67, true], 'slow boots add up whatever their period, and the run\'s period is the last one\'s');
  d = device(rules); d.pace(passAt(P60), T0); d.pace(slowAt(P120), T0 + MIN); d.pace(noPeriod(STALL), T0 + 2 * MIN);
  assert.deepEqual(run(d), ['old', 'pace-stall', 2, null, true], '... or none, where the last one read none');
  // 5. A PASS WITHOUT A WITNESS leaves the run and its period, on the run's own period too, as before
  d = device(rules); d.pace(passAt(P120), T0); d.pace(slowAt(P120), T0 + MIN); d.pace(passAt(P120, { witnessed: false }), T0 + 2 * MIN);
  assert.deepEqual(run(d), ['hall', 'pace-ok', 1, 8.33, true], 'a pass without a witness on the run\'s own period: the run and its period stand');
  d.pace(slowAt(P120), T0 + 3 * MIN);
  assert.deepEqual(run(d), ['old', 'pace-median', 2, 8.33, true]);
  // ... and A PASS ON ANOTHER PERIOD IS A PASS in every other field: it gives the standing a witnessed pass gives
  const stallAt = (period) => pace({ ...STALL, period });
  d = device(rules); d.pace(stallAt(P120), T0);
  assert.deepEqual(run(d), ['hall', 'pace-doubt', 1, 8.33, false], 'a stall on a device without standing: doubt, and its run keeps the period its report read');
  d.pace(passAt(P60), T0 + MIN);
  assert.deepEqual(run(d), ['hall', 'pace-ok', 1, 8.33, true], 'a witnessed pass on another period: the standing is given, the run stands');
  d.pace(stallAt(P120), T0 + 2 * MIN);
  assert.deepEqual(run(d), ['old', 'pace-stall', 2, 8.33, true], '... so the next slow boot on the first display is the second of its run');
  // A THIN PERIOD IS NO DISPLAY'S: five intervals may be a display whose rate changed during the boot, or stamps that are
  // not the display's ticks; a slow boot that rests on them keeps no period, and a witnessed pass at any period ends its
  // run, as before (the hall's-own-intervals arm above holds the same through the leaf's own reports)
  for (const p of [P60, P120]) {
    d = device(rules); d.pace(passAt(P60), T0); d.pace(slowAt(P120, { thin: true }), T0 + MIN);
    assert.deepEqual(run(d), ['hall', 'pace-doubt', 1, null, true], 'a slow boot on a thin period: the first of a run that holds no period');
    d.pace(passAt(p), T0 + 2 * MIN);
    assert.deepEqual(run(d), ['hall', 'pace-ok', 0, null, true], `... which a witnessed pass at ${r2(p)} ms ends`);
  }
  d = device(rules); d.pace(passAt(P60), T0); d.pace(slowAt(P120), T0 + MIN); d.pace(slowAt(P120, { thin: true }), T0 + 2 * MIN);
  assert.deepEqual(run(d), ['old', 'pace-median', 2, null, true], 'a thin slow boot after one on a period that holds its tenth: the second of the run, whose period is the last one\'s: none');
  // THE LIGHT HALL's rung goes by the same line, on its own fields
  d = device(rules); d.raw = JSON.stringify(OLD());
  assert.equal(d.boot(T0).rung, 'lite');
  d.pace(passAt(P60, { tier: 'lite' }), T0); d.pace(slowAt(P120, { tier: 'lite' }), T0 + MIN); d.pace(passAt(P60, { tier: 'lite' }), T0 + 2 * MIN);
  assert.deepEqual([d.rec().lite.verdict, d.rec().lite.why, d.rec().lite.slow, d.rec().lite.slowPeriod, d.rec().lite.passed, d.rec().verdict, d.rec().slow, d.rec().slowPeriod], ['hall', 'pace-ok', 1, 8.33, true, 'old', 1, null], 'the light hall: a pass on another period leaves its run; the standard rung\'s own fields stand');
  d.pace(slowAt(P120, { tier: 'lite' }), T0 + 3 * MIN);
  assert.deepEqual([d.rec().lite.verdict, d.rec().lite.why, d.rec().lite.slow, d.rec().lite.slowPeriod], ['old', 'pace-median', 2, 8.33]);
  assert.deepEqual(d.boot(T0 + 4 * MIN), ROOM, 'condemned on both rungs: the old room');
  // 6. THE FIELD: a number over 0 beside a run, else none; cleared with the run; not carried; none in an earlier record
  const stored = (extra, lite) => JSON.stringify({ ...OLD(), verdict: 'hall', why: 'pace-doubt', passed: true, ...extra, ...(lite ? { lite: { ...rules.lookFreshRung(), verdict: 'hall', why: 'pace-doubt', passed: true, ...lite } } : null) });
  assert.deepEqual([rules.lookFreshRung().slowPeriod, rules.lookFresh(APP).slowPeriod], [null, null], 'a fresh rung holds none');
  assert.equal(rules.lookRecord(stored({ slow: 1, slowPeriod: 8.33 }), APP).slowPeriod, 8.33, 'a run\'s period is read as it was stored');
  assert.equal(rules.lookRecord(stored({}, { slow: 2, slowPeriod: 16.67 }), APP).lite.slowPeriod, 16.67, '... on the light rung too');
  for (const junk of ['8.33', -8.33, 0, 1e-7, 2.99, 34.01, 100, null, true, {}, [8.33]]) {
    assert.equal(rules.lookRecord(stored({ slow: 1, slowPeriod: junk }), APP).slowPeriod, null, `no period from ${JSON.stringify(junk)}`);
    assert.equal(rules.lookRecord(stored({}, { slow: 1, slowPeriod: junk }), APP).lite.slowPeriod, null, `no period from ${JSON.stringify(junk)} on the light rung`);
  }
  assert.equal(rules.lookRecord(stored({ slow: 0, slowPeriod: 8.33 }), APP).slowPeriod, null, 'no run, no period');
  assert.equal(rules.lookRecord(stored({ slow: 1, slowPeriod: rules.LOOK_PACE.PERIOD_MIN_MS }), APP).slowPeriod, rules.LOOK_PACE.PERIOD_MIN_MS, 'the shortest period a display has is read; a number under it is no display\'s (the list above)');
  assert.equal(rules.lookRecord(stored({ slow: 1, slowPeriod: rules.LOOK_PACE.FLOOR_MS }), APP).slowPeriod, rules.LOOK_PACE.FLOOR_MS, 'the floor itself is read, as the writer stores it; a number over it is none the writer stores (the list above)');
  assert.equal(rules.lookRecord(stored({ slow: 1 }), APP).slowPeriod, null, 'a record of before this field: a run that holds no period');
  d = device(rules); d.raw = stored({ slow: 1 }); d.pace(passAt(P120), T0);
  assert.deepEqual(run(d), ['hall', 'pace-ok', 0, null, true], '... which its next witnessed pass ends at any period: that record goes by the line as it stood');
  d = device(rules); d.pace(passAt(P60), T0); d.pace(slowAt(P120), T0 + MIN); d.pace(slowAt(P120), T0 + 2 * MIN);
  assert.deepEqual(run(d), ['old', 'pace-median', 2, 8.33, true]);
  assert.deepEqual([d.anew(T0 + 3 * MIN).slowPeriod, d.rec().slowPeriod, d.rec().slow, d.rec().why], [null, null, 0, 'anew'], 'the way out clears the period with the run, in the stored record itself');
  const carried = rules.lookRecord(JSON.stringify({ ...OLD('0.1.0+kernel9|htmlid9|1'), at: T0, passed: true, slow: 2, slowPeriod: 8.33 }), APP, T0 + DAY);
  assert.deepEqual([carried.verdict, carried.why, carried.slow, carried.slowPeriod], ['old', 'pace-median', 0, null], 'a pace old carried into another app version is the verdict alone: no run, no period');
  // ... and the readers before read a record that holds the field as one that does not: the app before, and step 1
  const U = loadPrior(PRIOR_RULES), withField = stored({ slow: 1, slowPeriod: 8.33 }), without = stored({ slow: 1 });
  assert.deepEqual([U.lookRecord(withField, APP, T0), step1Record(withField, APP)], [U.lookRecord(without, APP, T0), step1Record(without, APP)], 'the app before and step 1 read their own fields of it');
  assert.deepEqual(['slowPeriod' in U.lookRecord(withField, APP, T0), 'slowPeriod' in step1Record(withField, APP)], [false, false]);
  // 7. THE PROPERTY, both lines side by side over EVERY sequence of up to six reports from this alphabet (a pass or a
  //    slow boot, two periods, witnessed or not, thin or not, a period read or none): the run under this rule is never
  //    shorter than under the line as it stood; the standing is the same; wherever that line stores the old room this
  //    rule does too, at the same boot or sooner, by the same why: it keeps nothing that line takes.
  //    AND THE OTHER DIRECTION, in the same walk: a run is kept against a witnessed pass only on a display's period
  const ALPHABET = [passAt(P60), passAt(P120), passAt(P60, { witnessed: false }), passAt(P120, { witnessed: false }), slowAt(P60), slowAt(P120), slowAt(P60, { thin: true }), slowAt(P120, { thin: true }),
    pace(STALL), noPeriod(STALL), noPeriod(CRAWL), slowAt(P60, { witnessed: false }), pace({ ...CRAWL, period: 180, witnessed: false })];
  // (`display`: a slow boot's report read its period as a display's: witnessed, not thin, one a pass can be made on)
  const display = (p) => p.period.witnessed === true && p.period.thin !== true && r2(p.period.ms) >= rules.LOOK_PACE.PERIOD_MIN_MS && r2(p.period.ms) <= rules.LOOK_PACE.FLOOR_MS;
  let nodes = 0, sooner = 0, longer = 0, kept = 0, endedSame = 0, endedNone = 0;
  const walk = (now, then, depth, path, last) => { // (`last`: the report of the run's last slow boot; null where there is no run)
    for (let k = 0; k < ALPHABET.length; k++) {
      const p = ALPHABET[k], t = T0 + (7 - depth) * MIN, a = rules.lookAfterPace(now, p, APP, t, true), z = BEFORE_RUN.lookAfterPace(then, p, APP, t, true);
      nodes += 1;
      if (!(a.slow >= z.slow) || a.passed !== z.passed || (z.verdict === 'old' && a.verdict !== 'old') || (a.verdict === z.verdict && a.why !== z.why) || !(a.slow > 0 || a.slowPeriod === null)) {
        assert.fail(`the property fails after the reports ${[...path, k].join(' ')}: this rule ${JSON.stringify([a.verdict, a.why, a.slow, a.slowPeriod, a.passed])}, the line as it stood ${JSON.stringify([z.verdict, z.why, z.slow, z.passed])}`);
      }
      if (a.slow > z.slow) longer += 1;
      if (a.verdict === 'old' && z.verdict === 'hall') sooner += 1;
      // THE OTHER DIRECTION. A witnessed pass that meets a run leaves it ONLY where the run's last slow boot read its period
      // as a display's and the pass lies more than the tenth of the shorter away from it; everywhere else it ends the run,
      // as the line as it stood does. (The first direction counts a run that no pass ends as "longer": it does not show one.)
      const slowBoot = a.slow === now.slow + 1;
      if (!slowBoot && p.period.witnessed === true && now.slow > 0) {
        const runP = last && display(last) ? r2(last.period.ms) : null, passP = r2(p.period.ms);
        const far = runP !== null && !(Math.abs(passP - runP) <= 0.10 * Math.min(passP, runP));
        if (now.slowPeriod !== runP || (far ? !(a.slow === now.slow && a.slowPeriod === runP) : !(a.slow === 0 && a.slowPeriod === null))) {
          assert.fail(`the other direction fails after the reports ${[...path, k].join(' ')}: the run [slow, slowPeriod] ${JSON.stringify([now.slow, now.slowPeriod])}, whose last slow boot read ${JSON.stringify(last && last.period)}, met a witnessed pass at ${passP} ms and is now ${JSON.stringify([a.slow, a.slowPeriod])}`);
        }
        if (far) kept += 1; else if (runP === null) endedNone += 1; else endedSame += 1;
      }
      if (depth > 1) walk(a, z, depth - 1, [...path, k], slowBoot ? p : (a.slow === 0 ? null : last));
    }
  };
  walk(rules.lookFresh(APP), BEFORE_RUN.lookFresh(APP), 6, [], null);
  assert.equal(nodes, [1, 2, 3, 4, 5, 6].reduce((s, k) => s + ALPHABET.length ** k, 0), 'every sequence of up to six reports was walked');
  assert.ok(longer > 0 && sooner > 0, 'the two lines do differ on these sequences: a longer run, an old room stored sooner');
  assert.ok(kept > 0 && endedSame > 0 && endedNone > 0, 'all three happen on these sequences: a run kept by a witnessed pass far from its display\'s period, a run ended by a pass on its own display, a run that holds no period ended by a witnessed pass');
};
await ok('the run of slow boots is one display\'s: the two-display sequence is condemned at its fourth boot where the line as it stood showed the hall at every visit; one display as before; the tenth; a run without a period; a pass without a witness; the field; and over every sequence of up to six reports this rule keeps nothing that line took, and keeps a run against a witnessed pass only on a display\'s period more than the tenth away', () => slowRun(R));
await plant('a pass on any witnessed period ends the run (the line as it stood: on a device with two displays the hall that fails on one of them is shown there at every visit)', RULES, swap('const ends = numbers.witnessed && lookSamePeriod(rec.slowPeriod, numbers.period);', 'const ends = numbers.witnessed;'), (t) => slowRun(load(t)));
await plant('a pass without a witness ends the run on the run\'s own period', RULES, swap('const ends = numbers.witnessed && lookSamePeriod(rec.slowPeriod, numbers.period);', 'const ends = lookSamePeriod(rec.slowPeriod, numbers.period);'), (t) => slowRun(load(t)));
await plant('a slow boot stores no period', RULES, swap('slow, slowPeriod: numbers.witnessed && !numbers.thin && numbers.period >= LOOK_PACE.PERIOD_MIN_MS && numbers.period <= LOOK_PACE.FLOOR_MS ? numbers.period : null, fails', 'slow, slowPeriod: null, fails'), (t) => slowRun(load(t)));
await plant('a slow boot keeps the run\'s first period', RULES, swap('slow, slowPeriod: numbers.witnessed && !numbers.thin && numbers.period >= LOOK_PACE.PERIOD_MIN_MS && numbers.period <= LOOK_PACE.FLOOR_MS ? numbers.period : null, fails', 'slow, slowPeriod: rec.slowPeriod ?? (numbers.witnessed && !numbers.thin && numbers.period >= LOOK_PACE.PERIOD_MIN_MS && numbers.period <= LOOK_PACE.FLOOR_MS ? numbers.period : null), fails'), (t) => slowRun(load(t)));
await plant('a thin period is kept as the run\'s display (five intervals that misread a display at 16.7 ms as 8.5 ms would hold the run against every pass that display makes)', RULES, swap('numbers.witnessed && !numbers.thin && numbers.period >=', 'numbers.witnessed && numbers.period >='), (t) => slowRun(load(t)));
await plant('two periods are one display\'s at any distance', RULES, swap('const LOOK_PERIOD_SAME = 0.10;', 'const LOOK_PERIOD_SAME = 1.1;'), (t) => slowRun(load(t)));
await plant('no two periods are one display\'s', RULES, swap('const LOOK_PERIOD_SAME = 0.10;', 'const LOOK_PERIOD_SAME = 0;'), (t) => slowRun(load(t)));
await plant('the tenth is taken of the longer period', RULES, swap('LOOK_PERIOD_SAME * Math.min(period, run)', 'LOOK_PERIOD_SAME * Math.max(period, run)'), (t) => slowRun(load(t)));
await plant('a run that holds no period is never ended', RULES, swap('!(run > 0) || (period > 0', '(run > 0) && (period > 0'), (t) => slowRun(load(t)));
await plant('a pass on another display\'s period gives no standing', RULES, swap('passed: rec.passed || numbers.witnessed, slow: ends', 'passed: rec.passed || ends, slow: ends'), (t) => slowRun(load(t)));
await plant('a pass that ends the run leaves its period in the record', RULES, swap('slowPeriod: ends ? null : (rec.slowPeriod ?? null)', 'slowPeriod: rec.slowPeriod ?? null'), (t) => slowRun(load(t)));
await plant('the way out leaves the run\'s period in the record', RULES, swap('at: now, slow: 0, slowPeriod: null, fails', 'at: now, slow: 0, fails'), (t) => slowRun(load(t)));
await plant('a period is read beside no run', RULES, swap('count(r.slow) > 0 && Number.isFinite(r.slowPeriod)', 'Number.isFinite(r.slowPeriod)'), (t) => slowRun(load(t)));
await plant('a period is read as it is stored, whatever it is', RULES, swap('Number.isFinite(r.slowPeriod) && r.slowPeriod >= LOOK_PACE.PERIOD_MIN_MS && r.slowPeriod <= LOOK_PACE.FLOOR_MS ? r.slowPeriod : null', 'r.slowPeriod !== undefined ? r.slowPeriod : null'), (t) => slowRun(load(t)));
await plant('a stored number under the shortest period a display has is read as a run\'s display', RULES, swap('r.slowPeriod >= LOOK_PACE.PERIOD_MIN_MS && r.slowPeriod <= LOOK_PACE.FLOOR_MS ? r.slowPeriod : null', 'r.slowPeriod > 0 && r.slowPeriod <= LOOK_PACE.FLOOR_MS ? r.slowPeriod : null'), (t) => slowRun(load(t)));
await plant('a stored number over the floor is read as a run\'s display', RULES, swap('r.slowPeriod >= LOOK_PACE.PERIOD_MIN_MS && r.slowPeriod <= LOOK_PACE.FLOOR_MS ? r.slowPeriod : null', 'r.slowPeriod >= LOOK_PACE.PERIOD_MIN_MS ? r.slowPeriod : null'), (t) => slowRun(load(t)));

// ---- 5j. ONE DISPLAY: THE RUN KEEPS A PERIOD ONLY WHERE IT IS A DISPLAY'S ---------------------------------------------------
// A period can only be found (CONTRACT 21.5): where no frame but the hall's showed a shorter one, a slow hall's "period"
// is its own pace. No pass is ever made within a tenth of that, so a run that kept it stood against every pass for the
// whole app version: a device with ONE display was condemned by two slow boots that were NOT in a row. The same for a
// period over the floor (no hall passes there; a crawl whose stage crawled with it reads its own pace WITNESSED) and
// for one under the shortest a display has. Such a run keeps no period, any witnessed pass ends it, and the next slow
// boot is the first of a new run: doubt, as under the line as it stood.
const ownPaceRun = (rules) => {
  const crawl = (witnessed) => pace({ ...CRAWL, period: 180, witnessed });
  for (const [name, report] of [
    ['a crawl the leaf closed as slow, its period 180 ms without a witness', crawl(false)],
    ['the late share on a period of 33.33 ms without a witness (the hall\'s own pace)', pace({ period: 1000 / 30, witnessed: false, hall: { median: 1000 / 30, p95: 40, over: 0.3 }, stage: BUSY })],
    ['the floor on a period of 60 ms without a witness', pace({ period: 60, witnessed: false, hall: { median: 60, p95: 70, over: 0.02 }, stage: BUSY })],
    ['a crawl whose stage crawled with it: 180 ms WITNESSED, over the floor', crawl(true)],
    ['a stall whose report read 2 ms, under the shortest period a display has', pace({ ...STALL, period: 2 })]]) {
    const d = device(rules), b = device(BEFORE_RUN), both = (p, t) => { d.pace(p, t); b.pace(p, t); };
    both(passAt(P60), T0);
    both(report, T0 + MIN);
    assert.deepEqual(run(d), ['hall', 'pace-doubt', 1, null, true], `${name}: a slow boot in doubt on a device with standing, and its run keeps NO period`);
    for (let i = 1; i <= 3; i++) {
      both(passAt(P60), T0 + (i + 1) * MIN);
      assert.deepEqual(run(d), ['hall', 'pace-ok', 0, null, true], `${name}, then witnessed pass ${i} at 16.67 ms: the run is over`);
    }
    both(slowAt(P60), T0 + 5 * MIN);
    assert.deepEqual(run(d), ['hall', 'pace-doubt', 1, 16.67, true], `${name}, three passes, ONE slow boot: doubt, the first of a new run (two slow boots that are not in a row do not condemn)`);
    assert.deepEqual([d.rec().verdict, d.rec().why, d.rec().slow, d.rec().passed], [b.rec().verdict, b.rec().why, b.rec().slow, b.rec().passed], `${name}: ... as under the line as it stood`);
    assert.equal(d.boot(T0 + 6 * MIN).why, 'pass-verdict', `${name}: ... and the hall is shown`);
  }
  // WHAT THIS LEAVES (CONTRACT 21.7), held here so that it is said: a period can only be found. A whole boot on a
  // multiple of the display's period, stage and hall alike, reads that multiple WITNESSED; its run keeps it, and a pass
  // on the display's true period does not end that run
  const d = device(rules); d.pace(passAt(P60), T0);
  d.pace(pace({ period: 1000 / 30, hall: { median: 1000 / 30, p95: 40, over: 0.3 } }), T0 + MIN);
  assert.deepEqual(run(d), ['hall', 'pace-doubt', 1, 33.33, true], 'a whole boot at 33.33 ms on a display at 16.67 ms: the multiple is read witnessed and kept');
  d.pace(passAt(P60), T0 + 2 * MIN);
  assert.deepEqual(run(d), ['hall', 'pace-ok', 1, 33.33, true], '... and a pass on the display\'s true period leaves that run (said in the contract; not cured)');
};
await ok('ONE DISPLAY: a slow boot whose period is no display\'s (without a witness: the slow hall\'s own pace; over the floor; under the shortest a display has) keeps no period for its run, the passes after it end the run, and the next slow boot is doubt, as under the line as it stood; what the rule leaves is held as said', () => ownPaceRun(R));
await plant('a period without a witness is kept as the run\'s display (the slow hall\'s own pace: no pass is made on it, and the run stands against every pass)', RULES, swap('numbers.witnessed && !numbers.thin && numbers.period >=', '!numbers.thin && numbers.period >='), (t) => ownPaceRun(load(t)));
await plant('a period over the floor is kept as the run\'s display (a crawl whose stage crawled with it)', RULES, swap(' && numbers.period <= LOOK_PACE.FLOOR_MS ? numbers.period', ' ? numbers.period'), (t) => ownPaceRun(load(t)));
await plant('a period under the shortest a display has is kept as the run\'s display', RULES, swap('numbers.period >= LOOK_PACE.PERIOD_MIN_MS && numbers.period <=', 'numbers.period > 0 && numbers.period <='), (t) => ownPaceRun(load(t)));

// ---- 5k. TWO DISPLAYS: SLOW BOOTS ADD UP ACROSS THEM ------------------------------------------------------------------------
// The run is counted on ONE record (CONTRACT 21.7). After a slow boot on one display, passes on the other do not end
// the run, and ONE slow boot on that other, straight after its own passes, is the second of the run: the old room for
// that hall, where the line as it stood says doubt. Taken knowingly: the hall that drops frames on one display is the
// worse harm, and Tournament chosen anew is the way out.
const acrossDisplays = (rules) => {
  const d = device(rules), b = device(BEFORE_RUN), both = (p, t) => { d.pace(p, t); b.pace(p, t); };
  both(passAt(P60), T0);
  both(slowAt(P120), T0 + MIN);
  assert.deepEqual(run(d), ['hall', 'pace-doubt', 1, 8.33, true], 'a pass at 60 Hz, then a slow boot at 120 Hz: doubt, and the run is the 120 Hz display\'s');
  for (let i = 1; i <= 5; i++) {
    both(passAt(P60), T0 + (i + 1) * MIN);
    assert.deepEqual(run(d), ['hall', 'pace-ok', 1, 8.33, true], `pass ${i} at 60 Hz: the run made at 120 Hz stands`);
  }
  both(slowAt(P60), T0 + 7 * MIN);
  assert.deepEqual(run(d), ['old', 'pace-median', 2, 16.67, true], 'ONE slow boot at 60 Hz, straight after that display\'s own passes: the second of the run, the old room for the standard hall');
  assert.deepEqual([b.rec().verdict, b.rec().why, b.rec().slow], ['hall', 'pace-doubt', 1], '... where the line as it stood says doubt');
  assert.deepEqual(d.boot(T0 + 8 * MIN), light('default'), '... the light hall is next');
  assert.equal(d.anew(T0 + 9 * MIN).why, 'anew');
  assert.deepEqual(d.boot(T0 + 10 * MIN), STANDARD('pass-anew'), '... and Tournament chosen anew is the way out');
};
await ok('TWO DISPLAYS: slow boots add up across them (a pass at 60 Hz, a slow boot at 120 Hz, passes at 60 Hz, ONE slow boot at 60 Hz: the old room, where the line as it stood says doubt; the light hall next; Tournament chosen anew the way out)', () => acrossDisplays(R));
await plant('a slow boot on another display starts a run of its own (slow boots do not add up across displays)', RULES, swap('const slow = rec.slow + 1,', 'const slow = (lookSamePeriod(rec.slowPeriod, numbers.period) ? rec.slow : 0) + 1,'), (t) => acrossDisplays(load(t)));

// ---- 5l. ONE NUMBER IN TWO FILES: two frame periods are one display's by the same share in the record's rule (main.js) and in the leaf's guard (index.js) ----
const sameShare = (rulesText, leafText) => {
  const a = /\n  const LOOK_PERIOD_SAME = ([0-9.]+);\n/.exec(rulesText), b = /\n  const SCALE_PERIOD_SAME = ([0-9.]+);/.exec(leafText);
  assert.ok(a && b, 'both constants are where they were');
  assert.equal(Number(b[1]), Number(a[1]), `the leaf's SCALE_PERIOD_SAME (${b[1]}) is main.js's LOOK_PERIOD_SAME (${a[1]}): one display by one share`);
  assert.ok(Number(a[1]) > 0 && Number(a[1]) < 1, 'a share');
};
await ok('one number in two files: the leaf\'s guard and the record\'s rule call two frame periods one display\'s by the same share', () => sameShare(RULES, leafIndexText));
await plant('the leaf\'s guard takes two periods for one display by another share than the record\'s rule', leafIndexText, swap('const SCALE_PERIOD_SAME = 0.1;', 'const SCALE_PERIOD_SAME = 0.2;'), (t) => sameShare(RULES, t));
await plant('the record\'s rule takes two periods for one display by another share than the leaf\'s guard', RULES, swap('const LOOK_PERIOD_SAME = 0.10;', 'const LOOK_PERIOD_SAME = 0.05;'), (t) => sameShare(t, leafIndexText));

// ---- 5m. EACH DISPLAY ITS OWN RECORD ----------------------------------------------------------------------------------------
// The stored value holds one record for each display a boot can tell apart (main.js: lookScreenKey, lookRecord,
// lookScreens, lookFile, lookTaken). These rows read the key, what a boot is handed of the stored value, what each
// writer leaves, and the release of a record taken from a value of before. Every row above runs on a boot that tells
// no display apart and reads ONE record, as it always did. `ONE_RECORD`: the rules as they stood when a device had one
// record (this change's lines put back): the control of every row that says "as before".
const SCREEN_NAMES = ['lookScreenKey', 'lookScreenIs', 'lookScreens', 'lookFile', 'lookOne', 'lookTaken', 'LOOK_SCREENS_MAX', 'LOOK_SCREEN_BRANDS', 'LOOK_SCREEN_BRANDS_NOT', 'LOOK_SCREEN_SIDE'];
const loadScreens = (text) => new Function(`'use strict';\n${text}\n; return { ${[...NAMES, ...SCREEN_NAMES].join(', ')} };`)();
const NOW_RULES = loadScreens(RULES);
const ONE_RECORD = load(DISPLAY_REVERT.reduce((t, [now, then]) => once(now, then)(t), RULES));
const CHROMIUM = Object.freeze([{ brand: 'Not?A_Brand', version: '99' }, { brand: 'Chromium', version: '151' }]);
const [DA, DB, DC, DD, DE, DF] = ['900x1440', '1080x1920', '1440x2560', '1200x1920', '2160x3840', '768x1024']; // six displays' keys
const J = (x) => JSON.parse(JSON.stringify(x)), bytes = (x) => JSON.stringify(x);
const without = (o, ...keys) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => !keys.includes(k)));
// Fixtures are made by the rules as they are (NOW_RULES), never by the rules under test.
const slowOn = (period, at, version = APP) => NOW_RULES.lookAfterPace(null, slowAt(period), version, at, true, 'base'); // a device that never passed, a slow standard hall: a pace `old` on that display's period
const passOn = (period, at, version = APP) => NOW_RULES.lookAfterPace(null, passAt(period), version, at, true, 'base');
/** A record as one stored entry (its `app`, each rung's fields); `more`: members beside them (the mark `taken`). */
const entryOf = (rec, more = null) => J({ app: rec.app, ...NOW_RULES.lookRung(rec), ...(rec.lite ? { lite: NOW_RULES.lookRung(rec.lite) } : null), ...more });
/** A stored value: `owner` wrote last (the value's own fields are its entry's, without the mark). */
const valueOf = (owner, entries) => ({ v: 1, ...without(entries[owner], 'taken'), screen: owner, screens: entries });
const rawOf = (value) => (value === null || typeof value === 'string' ? value : JSON.stringify(value));
/** One Tournament decision of a real-user boot on a passing device, on the display `key` (null: a boot that tells none apart). */
const decideOn = (rules, key, record, { now = T0, app: version = APP } = {}) => rules.lookDecide({ bootQ: new URLSearchParams(''), scripted: false, stored: () => undefined, facts: () => PASS, net: () => ONLINE,
  record: () => rawOf(record), app: version, now, screen: () => key });
/** A device with displays: each boot is on one (`key`), and its reports are filed as the page files them (lookFile). */
const displays = (rules, { raw = null, version = APP } = {}) => {
  const dev = { raw, version, writes: 0, rung: 'base', key: null,
    boot(key, now) { const d = decideOn(rules, key, dev.raw, { now, app: dev.version }); dev.key = key; dev.rung = d.rung === 'lite' ? 'lite' : 'base'; return d; },
    store(next) { if (next) { dev.raw = JSON.stringify(next); dev.writes += 1; } return next; },
    pace(p, now, visible = true) { return dev.store(rules.lookFile(rules.lookAfterPace(rules.lookRecord(dev.raw, dev.version, now, dev.key), p, dev.version, now, visible, dev.rung), dev.key, now)); },
    failed(reason, now, hidden = false) { return dev.store(rules.lookFile(rules.lookAfterFailed(rules.lookRecord(dev.raw, dev.version, now, dev.key), reason, dev.version, now, hidden, dev.rung), dev.key, now)); },
    anew(key, now) { return dev.store(rules.lookFile(rules.lookAnew(rules.lookRecord(dev.raw, dev.version, now, key), now), key, now)); },
    rec() { return dev.raw === null ? null : JSON.parse(dev.raw); } };
  return dev;
};
const failing = () => ({ ...ONE_RECORD.lookFresh(APP), fails: { fetch: 2, build: 0, timeout: 0 }, failAt: T0, reason: 'import: the leaf' });

// (a) THE KEY
const screenKeys = (rules) => {
  const at = (screen, brands) => rules.lookScreenKey(screen, brands);
  assert.equal(rules.LOOK_SCREENS_MAX, 4, 'four displays to a stored value');
  assert.deepEqual([...rules.LOOK_SCREEN_BRANDS], ['Chromium'], 'the engine families a display is told apart on: the ONE whose screen size the zoom read holds (a name more is a read more)');
  assert.deepEqual([...rules.LOOK_SCREEN_BRANDS_NOT], ['Brave'], 'the browsers of a listed family that get no key all the same: one known or suspected to hand a page a screen size that is not the display\'s');
  assert.deepEqual({ ...rules.LOOK_SCREEN_SIDE }, { MIN: 100, MAX: 20000 });
  assert.equal(at({ width: 1440, height: 900 }, CHROMIUM), DA, 'a listed engine, a screen of 1440 by 900 points: the key, the smaller side first');
  assert.equal(at({ width: 900, height: 1440 }, CHROMIUM), DA, 'the two numbers swapped: the same key (a swap makes no second display)');
  assert.equal(at({ width: 1000, height: 1000 }, CHROMIUM), '1000x1000');
  assert.equal(at({ width: 100, height: 20000 }, CHROMIUM), '100x20000', 'both ends of the range are in it');
  assert.equal(at({ width: 1440, height: 900 }, [{ brand: 'Some Browser', version: '9' }, { brand: 'Chromium', version: '151' }]), DA, 'any browser of a listed engine family');
  for (const brands of [[...CHROMIUM, { brand: 'Brave', version: '151' }], [{ brand: 'Brave', version: '151' }, ...CHROMIUM], [{ brand: 'Chromium', version: '151' }, { brand: 'Brave' }]]) {
    assert.equal(at({ width: 1440, height: 900 }, brands), null, `a browser on the second list, though of a listed engine family (${brands.map((b) => b.brand).join(', ')}): no key`);
  }
  for (const brands of [undefined, null, [], 'Chromium', { brand: 'Chromium' }, [null], ['Chromium'], [{ brand: 'chromium' }], [{ brand: 'Gecko' }], [{ brand: 'Some Browser', version: '9' }], [{ name: 'Chromium' }]]) {
    assert.equal(at({ width: 1440, height: 900 }, brands), null, `an engine that is not listed, or no brands as a browser hands them (${JSON.stringify(brands) ?? 'none'}): no key`);
  }
  for (const bad of [undefined, null, NaN, Infinity, 0, -900, 99, 20001, 900.5, '900', true, {}]) {
    assert.equal(at({ width: bad, height: 1440 }, CHROMIUM), null, `a width of ${String(bad)}: no key`);
    assert.equal(at({ width: 1440, height: bad }, CHROMIUM), null, `a height of ${String(bad)}: no key`);
  }
  for (const none of [undefined, null, 7, 'screen']) assert.equal(at(none, CHROMIUM), null, 'no screen object: no key');
  // the device pixel ratio and the window's size are no input: handed every way a caller could hand them, the key stands
  for (const m of [{ devicePixelRatio: 1, availWidth: 1440, availHeight: 875, innerWidth: 1440, innerHeight: 800 }, { devicePixelRatio: 2, availWidth: 1200, availHeight: 700, innerWidth: 640, innerHeight: 480 }, { devicePixelRatio: 2.625, availWidth: 300, availHeight: 200, innerWidth: 3000, innerHeight: 2000 }]) {
    assert.equal(rules.lookScreenKey({ width: 1440, height: 900, ...m }, CHROMIUM, m.devicePixelRatio, { width: m.innerWidth, height: m.innerHeight }), DA, `a ratio of ${m.devicePixelRatio}, a window of ${m.innerWidth} by ${m.innerHeight}, ${m.availWidth} by ${m.availHeight} available: the same key`);
  }
  // what a stored key is
  for (const k of [DA, DB, '100x100', '100x20000', '20000x20000']) assert.equal(rules.lookScreenIs(k), true, `${k} is a key`);
  for (const k of ['1440x900', '99x1440', '900x20001', '0900x1440', '900X1440', ' 900x1440', '900x1440 ', '900x1440\n', '900x', 'x1440', '900', '900x1440x2', '9e2x1440', '', null, undefined, 900, [DA], '__proto__', 'constructor']) {
    assert.equal(rules.lookScreenIs(k), false, `${JSON.stringify(k) ?? 'undefined'} is no key`);
  }
};
await ok('EACH DISPLAY ITS OWN RECORD, the key: the screen\'s two sides in points, the smaller first, on a listed engine alone; a swap of the two numbers is one key; no key for an engine that is not listed, a browser on the second list or a side that is no whole number in range; the ratio and the window\'s size are no input', () => screenKeys(NOW_RULES));
await plant('a swap of the screen\'s two numbers makes a second key', RULES, swap('`${Math.min(w, h)}x${Math.max(w, h)}`', '`${w}x${h}`'), (t) => screenKeys(loadScreens(t)));
await plant('an engine that is not listed gets a key', RULES, swap('if (!Array.isArray(brands) || !brands.some((b) => LOOK_SCREEN_BRANDS.includes(b?.brand)) || brands.some((b) => LOOK_SCREEN_BRANDS_NOT.includes(b?.brand))) return null;', ''), (t) => screenKeys(loadScreens(t)));
await plant('a browser on the second list gets a key', RULES, swap(' || brands.some((b) => LOOK_SCREEN_BRANDS_NOT.includes(b?.brand))', ''), (t) => screenKeys(loadScreens(t)));
await plant('the key reads the space a window may take, not the screen', RULES, swap('w = screen?.width, h = screen?.height;', 'w = screen?.availWidth ?? screen?.width, h = screen?.availHeight ?? screen?.height;'), (t) => screenKeys(loadScreens(t)));
await plant('a stored key with the larger side first is taken for a key', RULES, swap('Number(m[1]) <= Number(m[2]) && ', ''), (t) => screenKeys(loadScreens(t)));

// (b) WHAT A BOOT IS HANDED OF THE STORED VALUE
const screenReads = (rules) => {
  const now = T0 + DAY, read = (value, key, version = APP, when = now) => rules.lookRecord(rawOf(value), version, when, key);
  // THE CONTROL: a value of today's shape, read with no key: field for field what the rules of ONE record read
  const today = [null, '', 'no json {', '[]', '7', { v: 2, app: APP }, { v: 1 }, OLD(), OLD2(), OLD(V_NEXT), { ...OLD(V_NEXT), at: T0 }, slowOn(P60, T0), passOn(P60, T0), failing(), { ...OLD(), why: 'pin' }, { ...OLD(), why: 'timeout' }];
  for (const value of today) {
    for (const key of [undefined, null, '', '1440x900', 900, 'x']) assert.deepEqual(read(value, key), ONE_RECORD.lookRecord(rawOf(value), APP, now), `a value of before, no key (${JSON.stringify(key) ?? 'none'}): as the rules of ONE record read it: ${String(rawOf(value)).slice(0, 60)}`);
  }
  // a value with two entries; its own fields are the second display's (it wrote last)
  const A = entryOf(slowOn(P60, T0)), B = entryOf(passOn(P120, T0 + MIN)), V = valueOf(DB, { [DA]: A, [DB]: B }), beside = { screen: DB, screens: V.screens };
  assert.deepEqual([V.verdict, V.screen], ['hall', DB], 'the fixture: the value\'s own fields are the second display\'s');
  assert.deepEqual(read(V, DA), { ...J(slowOn(P60, T0)), ...beside }, 'the key of an entry: that entry, the stored entries beside it');
  assert.deepEqual(read(V, DB), { ...J(passOn(P120, T0 + MIN)), ...beside }, '... the other key: the other entry');
  assert.deepEqual(read(V, DC), { ...rules.lookFresh(APP), ...beside }, 'a key the value holds no entry for: a fresh record (a display never seen), the entries beside it');
  assert.deepEqual(read(V), { ...ONE_RECORD.lookRecord(JSON.stringify(V), APP, now), ...beside }, 'no key: the value\'s own fields as the rules of ONE record read them, the entries beside them');
  // A VALUE OF BEFORE, read with a key: taken as this display's; marked where it holds a pace `old` on a display's period
  assert.deepEqual(read(slowOn(P60, T0), DA), { ...J(slowOn(P60, T0)), taken: true }, 'a pace `old` of before, on a display\'s period: taken AND marked');
  assert.deepEqual(read(slowOn(P60, T0, V_NEXT), DA), { ...ONE_RECORD.lookRecord(JSON.stringify(slowOn(P60, T0, V_NEXT)), APP, now), taken: true }, '... carried from another app version: taken and marked too');
  assert.equal(read(passOn(P60, T0, V_NEXT), DA), null, '... a value of before that this version reads nothing of: nothing');
  for (const [name, value] of [['a pass', passOn(P60, T0)], ['an `old` by timeouts', { ...OLD(), why: 'timeout' }], ['the test launcher\'s pin', { ...OLD(), why: 'pin' }], ['a pace `old` whose report holds no period', OLD()],
    ['a pace `old` on a period nobody but the hall showed', NOW_RULES.lookAfterPace(null, slowAt(P60, { witnessed: false }), APP, T0, true, 'base')], ['failure counts', failing()]]) {
    assert.deepEqual(read(value, DA), ONE_RECORD.lookRecord(JSON.stringify(value), APP, now), `a value of before, ${name}: taken as it reads, WITHOUT the mark`);
  }
  // MORE ENTRIES THAN ARE KEPT: the newest by their own time, in their stored order
  const five = { [DA]: entryOf(passOn(P60, T0 + 3 * MIN)), [DB]: entryOf(passOn(P60, T0)), [DC]: entryOf(passOn(P60, T0 + 4 * MIN)), [DD]: entryOf(passOn(P60, T0 + MIN)), [DE]: entryOf(passOn(P60, T0 + 2 * MIN)) };
  assert.deepEqual(Object.keys(read(valueOf(DC, five), DA)?.screens ?? {}), [DA, DC, DD, DE], 'five entries: the four written last are read (the oldest is told by its time, not by its place)');
  assert.deepEqual(read(valueOf(DC, five), DB)?.verdict, null, '... and the display of the entry that is not: a display never seen');
  const tied = Object.fromEntries([DA, DB, DC, DD, DE].map((k) => [k, entryOf(passOn(P60, T0))]));
  assert.deepEqual(Object.keys(rules.lookScreens(tied) ?? {}), [DB, DC, DD, DE], 'five of ONE time: the one stored first is the oldest');
  assert.deepEqual(Object.keys(rules.lookScreens(five, 3, DC) ?? {}), [DA, DD, DE], 'a writer\'s read: its own key left out, of the others the three newest');
  assert.equal(rules.lookScreens(five, 0), null);
  const failedOnly = { app: APP, ...NOW_RULES.lookFreshRung(), fails: { fetch: 1, build: 0, timeout: 0 }, failAt: T0 + 10 * MIN, reason: 'import: the leaf' };
  const lightLast = { ...entryOf(slowOn(P60, T0 - DAY)), lite: { ...NOW_RULES.lookFreshRung(), verdict: 'hall', why: 'pace-ok', at: T0 + 20 * MIN } };
  assert.deepEqual(Object.keys(rules.lookScreens({ [DA]: failedOnly, [DB]: lightLast, [DC]: entryOf(passOn(P60, T0)), [DD]: entryOf(passOn(P60, T0 + MIN)), [DE]: entryOf(passOn(P60, T0 + 2 * MIN)) }) ?? {}), [DA, DB, DD, DE], 'an entry is dated by the latest of its two rungs\' `at` and `failAt`');
  assert.deepEqual(Object.keys(rules.lookScreens({ [DA]: entryOf(passOn(P60, T0)), [DB]: { app: APP }, [DC]: entryOf(passOn(P60, T0)), [DD]: entryOf(passOn(P60, T0)), [DE]: entryOf(passOn(P60, T0)) }) ?? {}), [DA, DC, DD, DE], 'an entry with no time at all is the oldest');
  // JUNK: an entry whose key is no key or whose body is no record is dropped, the others are kept
  const junk = { [DA]: A, '1440x900': B, wide: B, [DB]: null, [DC]: 'a record', [DD]: [B], [DE]: { verdict: 'old', why: 'pace-median' }, [DF]: { ...B, app: 7 } };
  assert.deepEqual(rules.lookScreens(junk), { [DA]: A }, 'junk keys and junk bodies are dropped, the entry that reads is kept as stored');
  for (const none of [undefined, null, 'screens', 7, [A], {}]) assert.equal(rules.lookScreens(none), null, 'no entries');
  assert.deepEqual(read({ ...valueOf(DA, { [DA]: A }), screens: junk }, DB), { ...rules.lookFresh(APP), screen: DA, screens: { [DA]: A } }, 'junk under this display\'s key: a display never seen');
  assert.deepEqual(read({ ...valueOf(DA, { [DA]: A }), screens: 'none' }, DB), { ...rules.lookFresh(APP), screen: DA }, 'a `screens` member that is no object: no entries, a display never seen');
  // ANOTHER APP VERSION, ENTRY BY ENTRY: each entry holds its own `app`
  const later = T0 + 30 * DAY, carriedOf = (rec) => ({ v: 1, app: V_NEXT, ...rules.lookFreshRung(), verdict: 'old', why: rec.why, at: rec.at, pace: J(rec.pace) });
  const W = valueOf(DB, { [DA]: entryOf(slowOn(P60, T0)), [DB]: entryOf(passOn(P120, T0 + MIN)), [DC]: entryOf(slowOn(P120, T0 + 10 * DAY)), [DD]: entryOf(slowOn(P60, T0, '0.1.0+kernel|htmlid|x')) }), besideW = { screen: DB, screens: W.screens };
  assert.deepEqual(read(W, DA, V_NEXT, later), { ...carriedOf(slowOn(P60, T0)), ...besideW }, 'another app version: a young pace `old` of the same generation is carried, as that verdict alone');
  assert.deepEqual(read(W, DB, V_NEXT, later), { ...rules.lookFresh(V_NEXT), ...besideW }, '... a pass is not: a fresh record');
  assert.deepEqual(read(W, DD, V_NEXT, later), { ...rules.lookFresh(V_NEXT), ...besideW }, '... an entry whose version field cannot be read carries nothing');
  assert.deepEqual(read(W, DA, V_NEXT, T0 + 91 * DAY), { ...rules.lookFresh(V_NEXT), ...besideW }, '... ninety days go by each entry\'s own `at`: the older entry has lapsed');
  assert.deepEqual(read(W, DC, V_NEXT, T0 + 91 * DAY), { ...carriedOf(slowOn(P120, T0 + 10 * DAY)), ...besideW }, '... and the younger one is still carried');
  const twoOld = { ...slowOn(P60, T0, 'a|b|1.1'), lite: { ...NOW_RULES.lookFreshRung(), verdict: 'old', why: 'pace-over', at: T0 + MIN } };
  const G = valueOf(DA, { [DA]: entryOf(twoOld), [DB]: entryOf(twoOld) });
  for (const k of [DA, DB]) { const r = read(G, k, 'a|c|1.2', later); assert.deepEqual([r?.verdict, r?.why, 'lite' in (r ?? {})], ['old', 'pace-median', false], 'the light hall\'s generation raised: each entry keeps its standard rung\'s `old` and drops its light rung'); }
  { const r = read(G, DB, 'a|c|1.1', later); assert.deepEqual([r?.verdict, r?.lite?.verdict, r?.lite?.why], ['old', 'old', 'pace-over'], 'the control: both generations stand: both rungs carried'); }
  const mixed = valueOf(DB, { [DA]: entryOf(slowOn(P60, T0)), [DB]: entryOf(passOn(P120, later - MIN, V_NEXT)) }); // the second display wrote under the next app version: the value's `app` is that version, the first display's entry keeps its own
  assert.equal(mixed.app, V_NEXT);
  assert.deepEqual(read(mixed, DA, V_NEXT, later), { ...carriedOf(slowOn(P60, T0)), screen: DB, screens: mixed.screens }, 'the carry goes by the ENTRY\'s app version, not by the value\'s');
  assert.deepEqual(read(mixed, DA, APP, later), { ...J(slowOn(P60, T0)), screen: DB, screens: mixed.screens }, '... and the app that wrote the entry reads it whole');
  assert.equal(read(mixed, DB, V_NEXT, later)?.verdict, 'hall');
};
await ok('EACH DISPLAY ITS OWN RECORD, the read: no key reads the value\'s own fields as before; a key reads its entry, or a fresh record where the value holds none; a value of before is taken, and marked where it holds a pace `old` on a display\'s period; of five entries the four newest; junk is dropped; another app version is applied entry by entry', () => screenReads(NOW_RULES));
await plant('a key reads the value\'s own fields, not its entry', RULES, swap('if (mine) { const one = lookOne(mine, app, now);', 'if (mine) { const one = top;'), (t) => screenReads(loadScreens(t)));
await plant('a display never seen is handed the record of the display that wrote last', RULES, swap('if (owned) return view(null, false);', 'if (owned) return view(top, false);'), (t) => screenReads(loadScreens(t)));
await plant('every record of before is marked (a pass, an `old` by timeouts, the pin)', RULES, swap('view(top, lookOldPeriod(top) !== null)', 'view(top, true)'), (t) => screenReads(loadScreens(t)));
await plant('five entries are kept', RULES, swap('const LOOK_SCREENS_MAX = 4;', 'const LOOK_SCREENS_MAX = 5;'), (t) => screenReads(loadScreens(t)));
await plant('the oldest entry is told by its place and not by its time', RULES, swap('.sort((a, b) => (a.t === b.t ? b.i - a.i : b.t - a.t))', '.sort((a, b) => b.i - a.i)'), (t) => screenReads(loadScreens(t)));
await plant('a junk key is kept as an entry', RULES, swap('k !== but && lookScreenIs(k) && !!e', 'k !== but && !!e'), (t) => screenReads(loadScreens(t)));
await plant('the carry across app versions goes by the value\'s version, not by each entry\'s', RULES, swap('if (mine) { const one = lookOne(mine, app, now);', 'if (mine) { const one = lookOne({ ...mine, app: r.app }, app, now);'), (t) => screenReads(loadScreens(t)));

// (c) WHAT EACH WRITER LEAVES
const screenWrites = (rules) => {
  const filed = (value, key, what) => { // what every write with a key leaves
    assert.deepEqual([value?.v, value?.screen], [1, key], `${what}: \`screen\` names the display that wrote`);
    assert.deepEqual(without(value, 'v', 'screen', 'screens'), without(value?.screens?.[key], 'taken'), `${what}: the value's own fields are that display's entry`);
    assert.equal('taken' in (value ?? {}), false, `${what}: the mark is never in the value's own fields`);
  };
  // the first write of a new profile
  let d = displays(rules);
  assert.deepEqual(d.boot(DA, T0), STANDARD('pass-new'));
  d.pace(passAt(P60), T0);
  assert.deepEqual(d.rec(), valueOf(DA, { [DA]: entryOf(passOn(P60, T0)) }), 'the first write of a new profile: ONE entry under the key, the same record in the value\'s own fields, `screen` the key');
  // a pace report on one display of two
  const A = entryOf(slowOn(P60, T0)), B = entryOf(passOn(P120, T0 + MIN)), V = valueOf(DB, { [DA]: A, [DB]: B });
  d = displays(rules, { raw: JSON.stringify(V) });
  assert.deepEqual(d.boot(DA, T0 + 2 * MIN), light('default'), 'the display the standard hall was too slow on: the light hall, whatever the value\'s own fields say');
  d.pace(passAt(P60, { tier: 'lite' }), T0 + 2 * MIN);
  let after = d.rec();
  assert.equal(bytes(after?.screens?.[DB]), bytes(B), 'a pace report on one display: the other display\'s entry byte for byte');
  assert.deepEqual([after?.screens?.[DA]?.verdict, after?.screens?.[DA]?.lite?.verdict, after?.screens?.[DA]?.lite?.at], ['old', 'hall', T0 + 2 * MIN], '... its own entry updated');
  assert.deepEqual(Object.keys(after?.screens ?? {}), [DB, DA], '... two entries, the writer\'s last');
  filed(after, DA, 'a pace report');
  // Tournament chosen anew on that display
  assert.equal(d.anew(DA, T0 + 3 * MIN)?.screen, DA);
  after = d.rec();
  assert.deepEqual([after?.screens?.[DA]?.verdict, after?.screens?.[DA]?.why, after?.screens?.[DA]?.at, 'lite' in (after?.screens?.[DA] ?? {})], [null, 'anew', T0 + 3 * MIN, false], 'Tournament chosen anew: this display\'s entry is cleared, its light rung gone');
  assert.equal(bytes(after?.screens?.[DB]), bytes(B), '... the other display\'s entry byte for byte');
  filed(after, DA, 'Tournament chosen anew');
  assert.deepEqual([d.boot(DA, T0 + 4 * MIN), d.boot(DB, T0 + 4 * MIN)], [STANDARD('pass-anew'), STANDARD('pass-verdict')], '... the standard hall is measured anew there; the other display shows what it showed');
  // a failure on one display of two, on each rung
  d = displays(rules, { raw: JSON.stringify(V) });
  d.boot(DA, T0 + 2 * MIN); d.failed('timeout: the stage', T0 + 2 * MIN);
  after = d.rec();
  assert.equal(bytes(after?.screens?.[DB]), bytes(B), 'a failure on one display: the other display\'s entry byte for byte');
  assert.deepEqual([after?.screens?.[DA]?.verdict, after?.screens?.[DA]?.lite?.fails?.timeout, after?.screens?.[DA]?.lite?.failAt], ['old', 1, T0 + 2 * MIN], '... counted on its own entry\'s light rung');
  filed(after, DA, 'a failure of the light hall');
  d = displays(rules, { raw: JSON.stringify(V) });
  assert.deepEqual(d.boot(DB, T0 + 2 * MIN), STANDARD('pass-verdict'));
  d.failed('import: the leaf', T0 + 2 * MIN);
  after = d.rec();
  assert.deepEqual([bytes(after?.screens?.[DA]), after?.screens?.[DB]?.fails?.fetch, after?.screens?.[DB]?.verdict], [bytes(A), 1, 'hall'], 'a failed fetch of the standard hall on the other display: counted there, the first display\'s entry byte for byte');
  filed(after, DB, 'a failure of the standard hall');
  // THE CONTROL: Tournament chosen anew where there is no `old` to clear stores nothing, with a key as without
  for (const rec of [passOn(P60, T0), { ...OLD(), why: 'build' }, { ...OLD(), why: 'pin' }, ONE_RECORD.lookFresh(APP)]) {
    for (const [raw, key] of [[JSON.stringify(rec), null], [JSON.stringify(rec), DA], [JSON.stringify(valueOf(DA, { [DA]: entryOf(rec), [DB]: B })), DA]]) {
      const dev = displays(rules, { raw });
      assert.equal(dev.anew(key, T0 + MIN), null, `Tournament chosen anew, nothing to clear (${rec.verdict} ${rec.why}): nothing`);
      assert.deepEqual([dev.raw, dev.writes], [raw, 0], '... and nothing is stored');
    }
  }
  assert.equal(displays(rules, { raw: JSON.stringify(V) }).anew(DC, T0 + MIN), null, '... nor on a display never seen');
  // a fifth display
  d = displays(rules);
  d.boot(DA, T0); d.pace(passAt(P60), T0);
  d.boot(DB, T0 + MIN); d.pace(passAt(P60), T0 + MIN);
  d.boot(DC, T0 + 2 * MIN); d.failed('import: the leaf', T0 + 2 * MIN); // failure counts alone: no `at`
  d.boot(DD, T0 + 3 * MIN); d.pace(passAt(P60), T0 + 3 * MIN);
  const four = d.rec()?.screens ?? {};
  assert.deepEqual([Object.keys(four), four[DC]?.at, four[DC]?.failAt], [[DA, DB, DC, DD], null, T0 + 2 * MIN], 'four displays: four entries, the third dated by its failure alone');
  d.boot(DE, T0 + 4 * MIN); d.pace(passAt(P60), T0 + 4 * MIN);
  assert.deepEqual(Object.keys(d.rec()?.screens ?? {}), [DB, DC, DD, DE], 'a fifth display: the entry written longest ago is dropped (an entry that holds failure counts alone is dated by them)');
  for (const k of [DB, DC, DD]) assert.equal(bytes(d.rec()?.screens?.[k]), bytes(four[k]), `... the entry of ${k} byte for byte`);
  filed(d.rec(), DE, 'a fifth display\'s write');
  d.boot(DB, T0 + 5 * MIN); d.pace(passAt(P60), T0 + 5 * MIN);
  assert.deepEqual(Object.keys(d.rec()?.screens ?? {}), [DC, DD, DE, DB], 'a write on a display that has an entry: none is dropped, its own is filed anew');
  // the light hall's report is booked under THIS display's standard `old` alone
  d = displays(rules, { raw: JSON.stringify(valueOf(DA, { [DB]: B, [DA]: A })) }); // the value's own fields: the first display's `old`
  assert.deepEqual(d.boot(DB, T0 + 2 * MIN), STANDARD('pass-verdict'), 'the display that holds a pass: the standard hall, whatever the value\'s own fields say');
  d.rung = 'lite'; // a report of the light hall arrives all the same
  assert.deepEqual([d.pace(passAt(P60, { tier: 'lite' }), T0 + 2 * MIN), d.failed('timeout: the stage', T0 + 2 * MIN), d.writes], [null, null, 0], '... and a light hall\'s report there stores nothing: this display holds no `old` it stands under');
  // A BOOT THAT TELLS NO DISPLAY APART writes the value's own fields in the shape they always had; the entries pass through
  d = displays(rules, { raw: JSON.stringify(V) });
  assert.deepEqual(d.boot(null, T0 + 2 * MIN), STANDARD('pass-verdict'), 'no key: the value\'s own fields decide');
  d.pace(slowAt(P120), T0 + 2 * MIN);
  after = d.rec();
  assert.deepEqual(without(after, 'screen', 'screens'), J(ONE_RECORD.lookAfterPace(ONE_RECORD.lookRecord(JSON.stringify(V), APP, T0 + 2 * MIN), slowAt(P120), APP, T0 + 2 * MIN, true, 'base')), 'a write with no key: the value\'s own fields are what the rules of ONE record write');
  assert.deepEqual([after?.why, after?.screen, bytes(after?.screens)], ['pace-doubt', DB, bytes(V.screens)], '... `screen` and every stored entry pass through as they were');
  // A CACHED APP OF BEFORE writes over a value with entries: its ONE record, and nothing else
  const before = device(ONE_RECORD); before.raw = JSON.stringify(V);
  before.pace(slowAt(P60), T0 + 2 * MIN); before.pace(slowAt(P60), T0 + 3 * MIN);
  assert.deepEqual([before.rec()?.verdict, 'screen' in (before.rec() ?? {}), 'screens' in (before.rec() ?? {})], ['old', false, false], 'an app of before writes its ONE record over the value: the entries are gone');
  const met = rules.lookRecord(before.raw, APP, T0 + 4 * MIN, DB);
  assert.deepEqual([met?.verdict, met?.taken, 'screens' in (met ?? {})], ['old', true, false], '... and this app reads what it left as a value of before: taken by the display that boots, and marked');
  // a failure on a record taken from a value of before: the mark is filed with the entry
  d = displays(rules, { raw: JSON.stringify(slowOn(P60, T0)) });
  assert.deepEqual(d.boot(DA, T0 + MIN), light('default'));
  d.failed('timeout: the stage', T0 + MIN);
  after = d.rec();
  assert.deepEqual([after?.screens?.[DA]?.taken, after?.verdict, after?.lite?.fails?.timeout], [true, 'old', 1], 'a failure on a taken record: filed under the key, the mark kept with the entry');
  filed(after, DA, 'a failure on a taken record');
  assert.equal(rules.lookRecord(d.raw, APP, T0 + 2 * MIN, DA)?.taken, true, '... the next boot there is handed the mark again');
  assert.equal('taken' in (rules.lookRecord(d.raw, APP, T0 + 2 * MIN, DB) ?? {}), false, '... and another display of that device is a display never seen: no mark');
};
await ok('EACH DISPLAY ITS OWN RECORD, the writes: a report, a failure and Tournament chosen anew change this display\'s entry and the value\'s own fields and leave every other entry byte for byte; a fifth display drops the entry written longest ago; a write with no key keeps the shape of before and passes the entries through; an app of before leaves a value of before', () => screenWrites(NOW_RULES));
await plant('the filing is left out (a write with a key stores the one record as before)', RULES, swap('if (!next || !lookScreenIs(key)) return next ?? null;', 'if (!next || true) return next ?? null;'), (t) => screenWrites(loadScreens(t)));
await plant('a record is filed under the key of the display that wrote last, not its own', RULES, swap('[key]: { app: next.app, ...mine,', '[next.screen ?? key]: { app: next.app, ...mine,'), (t) => screenWrites(loadScreens(t)));
await plant('the other displays\' entries are not passed through a write', RULES, swap('screens: { ...lookScreens(next.screens, LOOK_SCREENS_MAX - 1, key), [key]:', 'screens: { [key]:'), (t) => screenWrites(loadScreens(t)));
await plant('an entry that holds failure counts alone has no time (it is dropped first)', RULES, swap('[e.at, e.failAt, e.lite?.at, e.lite?.failAt]', '[e.at, e.lite?.at]'), (t) => screenWrites(loadScreens(t)));
await plant('a value of before is taken without the mark', RULES, swap('view(top, lookOldPeriod(top) !== null)', 'view(top, false)'), (t) => screenWrites(loadScreens(t)));
await plant('a failure on a taken record drops the mark', RULES, swap('mark = !freed && next.taken === true && lookOldPeriod(next) !== null;', 'mark = false;'), (t) => screenWrites(loadScreens(t)));

// (d) A RECORD TAKEN FROM A VALUE OF BEFORE: the first pace report of the light hall on the display that took it says whose it is
const screenRelease = (rules) => {
  const released = (at) => ({ ...NOW_RULES.lookFreshRung(), why: 'released', at });
  // ANOTHER DISPLAY'S PERIOD (the record was made at 16.67 ms, this display shows 8.33 ms): not booked, released
  for (const [name, report] of [['a pass', passAt(P120, { tier: 'lite' })], ['a slow light hall', slowAt(P120, { tier: 'lite' })]]) {
    const d = displays(rules, { raw: JSON.stringify(slowOn(P60, T0)) });
    assert.deepEqual(d.boot(DA, T0 + MIN), light('default'), 'a record of before, taken: the light hall');
    d.pace(report, T0 + MIN);
    assert.deepEqual(d.rec(), { v: 1, app: APP, ...released(T0 + MIN), screen: DA, screens: { [DA]: { app: APP, ...released(T0 + MIN) } } }, `${name} on another display's witnessed period: the report is NOT booked and the record is released: a fresh record, why \`released\`, filed under this display's key`);
    assert.deepEqual(d.boot(DA, T0 + 2 * MIN), STANDARD('pass-new'), '... the next decision there starts as new: the standard hall, measured');
  }
  // ... with other entries beside it (the mark was filed with the entry by a failure; a second display wrote its own)
  let d = displays(rules, { raw: JSON.stringify(slowOn(P60, T0)) });
  d.boot(DA, T0 + MIN); d.failed('import: the leaf', T0 + MIN);
  assert.deepEqual(d.boot(DB, T0 + 2 * MIN), STANDARD('pass-new'), 'the second display of that device: a display never seen');
  d.pace(passAt(P120), T0 + 2 * MIN);
  const other = bytes(d.rec()?.screens?.[DB]);
  assert.equal(d.rec()?.screens?.[DA]?.taken, true, 'the first display\'s entry keeps its mark through the other\'s write');
  assert.deepEqual(d.boot(DA, T0 + 3 * MIN), light('default', 'light-retry'));
  d.pace(passAt(P120, { tier: 'lite' }), T0 + 3 * MIN);
  let after = d.rec();
  assert.deepEqual(after?.screens?.[DA], { app: APP, ...released(T0 + 3 * MIN) }, 'a taken ENTRY, a report on another display\'s period: the entry is released');
  assert.deepEqual(without(after, 'screens'), { v: 1, app: APP, ...released(T0 + 3 * MIN), screen: DA }, '... the value\'s own fields are the released record, `screen` this display');
  assert.equal(bytes(after?.screens?.[DB]), other, '... a release leaves the other display\'s entry byte for byte');
  assert.deepEqual(Object.keys(after?.screens ?? {}), [DB, DA]);
  // THE RECORD'S OWN PERIOD (8.33 ms and 8.2 ms: one display's): booked as ever, the mark dropped
  d = displays(rules, { raw: JSON.stringify(slowOn(P120, T0)) });
  d.boot(DA, T0 + MIN); d.pace(passAt(8.2, { tier: 'lite' }), T0 + MIN);
  after = d.rec();
  assert.deepEqual([after?.verdict, after?.lite?.verdict, after?.screens?.[DA]?.lite?.verdict, 'taken' in (after?.screens?.[DA] ?? {})], ['old', 'hall', 'hall', false], 'a report on the record\'s own period: booked, the mark dropped');
  assert.deepEqual(d.boot(DA, T0 + 2 * MIN), light('default', 'light-verdict'));
  d.pace(passAt(P60, { tier: 'lite' }), T0 + 2 * MIN);
  assert.deepEqual([d.rec()?.verdict, d.rec()?.lite?.verdict, d.rec()?.lite?.at], ['old', 'hall', T0 + 2 * MIN], '... with the mark gone, a later report on another period is booked as any');
  // A REPORT THAT TELLS NO DISPLAY'S PERIOD: booked, the mark stays
  for (const [name, report, lite] of [['a period nobody but the hall showed', passAt(P120, { witnessed: false, tier: 'lite' }), 'hall'], ['a period that rests on five intervals', passAt(P120, { thin: true, tier: 'lite' }), 'hall'], ['a period over the floor', passAt(40, { tier: 'lite' }), 'old']]) {
    d = displays(rules, { raw: JSON.stringify(slowOn(P60, T0)) });
    d.boot(DA, T0 + MIN); d.pace(report, T0 + MIN);
    after = d.rec();
    assert.deepEqual([after?.verdict, after?.lite?.verdict, after?.lite?.at, after?.screens?.[DA]?.taken], ['old', lite, T0 + MIN, true], `${name}: booked, and the mark stays`);
  }
  d = displays(rules, { raw: JSON.stringify(slowOn(P60, T0)) });
  d.boot(DA, T0 + MIN); d.pace(passAt(P120, { witnessed: false, tier: 'lite' }), T0 + MIN);
  assert.deepEqual(d.boot(DA, T0 + 2 * MIN), light('default', 'light-verdict'));
  d.pace(passAt(P120, { tier: 'lite' }), T0 + 2 * MIN);
  assert.deepEqual([d.rec()?.why, d.rec()?.verdict, 'lite' in (d.rec() ?? {})], ['released', null, false], '... and the first witnessed report on another display\'s period after it releases the record');
  d = displays(rules, { raw: JSON.stringify(slowOn(P60, T0)) });
  d.boot(DA, T0 + MIN);
  assert.deepEqual([d.pace(passAt(P120, { tier: 'lite' }), T0 + MIN, false), d.writes], [null, 0], 'a report of a page that was away: no verdict, nothing stored, nothing released');
};
await ok('EACH DISPLAY ITS OWN RECORD, a record of before: taken and marked; a light hall\'s report on another display\'s witnessed period is not booked and releases it (a fresh record, why `released`, the other entries byte for byte, the next decision as new); on the record\'s own period it is booked and the mark dropped; a report that tells no period is booked and the mark stays', () => screenRelease(NOW_RULES));
await plant('the release is left out (a report on another display\'s period is booked under the taken record)', RULES, swap('if (whose === \'other\') return { ...top, release: true };', ''), (t) => screenRelease(loadScreens(t)));
await plant('a release clears every display\'s entry', RULES, swap('screens: { ...lookScreens(next.screens, LOOK_SCREENS_MAX - 1, key), [key]:', 'screens: { ...(freed ? null : lookScreens(next.screens, LOOK_SCREENS_MAX - 1, key)), [key]:'), (t) => screenRelease(loadScreens(t)));
await plant('a report on the record\'s own period releases it', RULES, swap('return lookSamePeriod(own, shown.period) ? \'own\' : \'other\';', 'return \'other\';'), (t) => screenRelease(loadScreens(t)));
await plant('a report that tells no display\'s period drops the mark', RULES, swap('...(whose === \'own\' ? { taken: false } : null)', 'taken: false'), (t) => screenRelease(loadScreens(t)));

// (e) NEVER RELEASED: an `old` that holds no display's period (by timeouts), and the test launcher's pin
const everyOldMarked = swap('view(top, lookOldPeriod(top) !== null)', 'view(top, top?.verdict === \'old\')'), anyPeriodOwn = swap('const own = top?.taken === true ? lookOldPeriod(top) : null;', 'const own = top?.taken === true ? (lookOldPeriod(top) ?? 1000) : null;');
const screenTimeouts = (rules) => {
  for (const [name, value] of [['by timeouts', { ...OLD(), why: 'timeout', fails: { fetch: 0, build: 0, timeout: 2 }, failAt: T0 }], ['by a pace report that holds no period', OLD()]]) {
    const d = displays(rules, { raw: JSON.stringify(value) });
    assert.deepEqual(d.boot(DA, T0 + MIN), light('default'), `an \`old\` of before ${name}: the light hall`);
    d.pace(passAt(P120, { tier: 'lite' }), T0 + MIN);
    assert.deepEqual([d.rec()?.verdict, d.rec()?.why, d.rec()?.lite?.verdict, 'taken' in (d.rec()?.screens?.[DA] ?? {})], ['old', value.why, 'hall', false], `... ${name}: never released: the report is booked, whatever its period, and no mark is filed`);
    assert.equal('taken' in (rules.lookRecord(JSON.stringify(value), APP, T0 + MIN, DA) ?? {}), false, '... taken without the mark');
  }
};
const screenPin = (rules) => {
  const pin = { ...OLD(), why: 'pin' };
  for (const key of [null, DA]) {
    const d = displays(rules, { raw: JSON.stringify(pin) });
    assert.deepEqual(d.boot(key, T0 + MIN), out('default', 'old', 'none', 'base', 'verdict-pin'), 'the pin: the old room, with a key as without');
    d.rung = 'lite'; // no light hall stands under a pin; a report of one all the same
    assert.deepEqual([d.pace(passAt(P120, { tier: 'lite' }), T0 + MIN), d.failed('timeout: the stage', T0 + MIN), d.anew(key, T0 + MIN), d.raw, d.writes], [null, null, null, JSON.stringify(pin), 0], '... never released, never cleared, never written');
    assert.equal('taken' in (rules.lookRecord(JSON.stringify(pin), APP, T0 + MIN, key) ?? {}), false, '... and never marked');
  }
};
await ok('EACH DISPLAY ITS OWN RECORD, never released: an `old` of before by timeouts, or by a report that holds no period, is taken without the mark and every report is booked under it', () => screenTimeouts(NOW_RULES));
await ok('EACH DISPLAY ITS OWN RECORD, the test launcher\'s pin: the old room with a key as without; never marked, never released, never cleared, never written', () => screenPin(NOW_RULES));
await plant('an `old` of before by timeouts is released by a report on any period', RULES, (t) => anyPeriodOwn(everyOldMarked(t)), (t) => screenTimeouts(loadScreens(t)));
await plant('the pin is released by a report of a light hall', RULES, (t) => swap('if (!(top.verdict === \'old\' && LOOK_ANEW_WHYS.includes(top.why))) return null;', 'if (top.verdict !== \'old\') return null;')(anyPeriodOwn(everyOldMarked(t))), (t) => screenPin(loadScreens(t)));

// (f) THE DECISION
const screenDecides = (rules) => {
  // THE CONTROL: today's whole table on a value of ONE entry, on a value of before taken by a key, and with no key
  const lite = (more) => ({ ...NOW_RULES.lookFreshRung(), ...more });
  const table = [ONE_RECORD.lookFresh(APP), OLD(), OLD2(), slowOn(P60, T0), passOn(P60, T0), slowOn(P60, T0, V_NEXT), passOn(P60, T0, V_NEXT), { ...OLD(), why: 'pin' }, { ...OLD(), why: 'build', failAt: T0 }, { ...OLD(), why: 'timeout' }, { ...ONE_RECORD.lookFresh(APP), why: 'anew' }, failing(),
    { ...OLD(), lite: lite({ verdict: 'hall', why: 'pace-ok', at: T0 }) }, { ...OLD(), lite: lite({ fails: { fetch: 2, build: 0, timeout: 0 }, failAt: T0 }) }, { ...OLD(), lite: lite({ verdict: 'old', why: 'build', at: T0, failAt: T0 }) }];
  for (const rec of table) {
    for (const now of [T0 + MIN, T0 + 2 * DAY]) {
      const was = decide(ONE_RECORD, '', { record: rec, now }).d, what = `${rec.app} ${rec.verdict} ${rec.why}${rec.lite ? ` (light: ${rec.lite.verdict} ${rec.lite.why})` : ''} at +${(now - T0) / MIN} min`;
      assert.deepEqual(decideOn(rules, null, rec, { now }), was, `no key, ${what}: the decision of ONE record`);
      assert.deepEqual(decideOn(rules, DA, rec, { now }), was, `a value of before taken by a key, ${what}: the same decision`);
      assert.deepEqual(decideOn(rules, DA, valueOf(DA, { [DA]: entryOf(rec) }), { now }), was, `a value of ONE entry, ${what}: the same decision`);
      assert.deepEqual(decideOn(rules, DB, valueOf(DA, { [DB]: entryOf(rec), [DA]: entryOf(passOn(P60, T0)) }), { now }), was, `the entry beside another display's pass, ${what}: the same decision`);
    }
  }
  // one display holds an `old` and a passed light hall, the other nothing
  const V = valueOf(DA, { [DA]: entryOf(NOW_RULES.lookAfterPace(slowOn(P60, T0), passAt(P60), APP, T0 + MIN, true, 'lite')) });
  assert.deepEqual(decideOn(rules, DA, V, { now: T0 + 2 * MIN }), light('default', 'light-verdict'), 'the display that holds the `old` and a passed light hall: the light hall');
  assert.deepEqual(decideOn(rules, DB, V, { now: T0 + 2 * MIN }), STANDARD('pass-new'), 'the display beside it holds nothing: the standard hall, as new');
  assert.deepEqual(decideOn(rules, null, V, { now: T0 + 2 * MIN }), light('default', 'light-verdict'), 'no key: the one record');
  // what a decision reads, and in which order: the screen after the record, and only where the record is read
  const ask = (query, { facts = PASS, net = ONLINE, scripted = false, stored } = {}) => {
    const order = [];
    rules.lookDecide({ bootQ: new URLSearchParams(query), scripted, stored: () => stored, facts: () => facts, net: () => { order.push('net'); return net; }, record: () => { order.push('record'); return null; }, app: APP, now: T0, screen: () => { order.push('screen'); return DA; } });
    return order;
  };
  assert.deepEqual(ask(''), ['net', 'record', 'screen'], 'Tournament on a passing device that is online: the network state, the record, then the screen');
  assert.deepEqual(ask('look=tournament'), ['net', 'record', 'screen']);
  for (const [query, opts] of [['', { facts: LITE }], ['look=green', {}], ['look=arena', {}], ['look=club', {}], ['look=sp', {}], ['', { scripted: true }], ['look=tournament', { scripted: true }], ['', { stored: 'green' }], ['', { stored: 'club' }]]) {
    assert.equal(ask(query, opts).includes('screen'), false, `?${query} ${JSON.stringify(opts)}: a boot that reads no record reads no screen`);
  }
  assert.deepEqual(ask('', { net: { online: false, scheme: 'https:' } }), ['net'], 'offline: neither the record nor the screen');
  assert.deepEqual(decide(rules, '', { record: OLD() }).d, decide(ONE_RECORD, '', { record: OLD() }).d, 'a caller that hands no `screen` function: no key, as before');
};
await ok('EACH DISPLAY ITS OWN RECORD, the decision: today\'s whole table holds on a value of one entry, on a value of before and with no key; a display beside one that holds an `old` starts as new; the screen is read after the record and only where the record is', () => screenDecides(NOW_RULES));
await plant('the screen is read before the record', RULES, swap('const rec = lookRecord(record(), app, now, screen ? screen() : null);', 'const key = screen ? screen() : null, rec = lookRecord(record(), app, now, key);'), (t) => screenDecides(loadScreens(t)));
await plant('a display never seen decides by the record of the display that wrote last', RULES, swap('if (owned) return view(null, false);', 'if (owned) return view(top, false);'), (t) => screenDecides(loadScreens(t)));

// (g) THE PAGE: main.js's own lines read the key at the decision and once more wherever a record is written
const screenPage = (text) => {
  const SCREEN_A = { width: 1440, height: 900 }, SCREEN_B = { width: 1920, height: 1080 }, SCREEN_C = { width: 2560, height: 1440 };
  const at = (screen, more = null) => page(text, { store: storage(profile('tournament')), screen, brands: CHROMIUM, ...more });
  const stored = (p) => { const raw = p.store.map.get(KEY); return raw === undefined ? null : JSON.parse(raw); };
  const wrote = (p) => p.store.sets.filter((k) => k === KEY).length;
  // the first write
  let p = at(SCREEN_A);
  assert.deepEqual([p.bootFlow, p.lookShown.why, p.store.gets], ['stage', 'pass-new', ['ob-settings-v1', KEY]], 'a boot with a key: the standard hall as new; the key costs no storage read');
  p.club.onPace(pace());
  assert.deepEqual([stored(p)?.screen, Object.keys(stored(p)?.screens ?? {}), stored(p)?.verdict, stored(p)?.screens?.[DA]?.verdict], [DA, [DA], 'hall', 'hall'], 'the first report: filed under the key of the display of the decision');
  // no key: ONE record, to the letter of before
  const plain = JSON.stringify(ONE_RECORD.lookAfterPace(null, pace(), p.lookApp, T0, true, 'base'));
  for (const [name, o] of [['no screen and no client-hints object', {}], ['no client-hints object', { screen: SCREEN_A }], ['an engine that is not listed', { screen: SCREEN_A, brands: [{ brand: 'Gecko', version: '1' }] }], ['a browser on the second list', { screen: SCREEN_A, brands: [...CHROMIUM, { brand: 'Brave', version: '151' }] }], ['no screen', { brands: CHROMIUM }],
    ['a screen that cannot be read', { brands: CHROMIUM, screen: { get width() { throw new Error('no screen here'); }, height: 900 } }], ['a screen side that is no whole number', { brands: CHROMIUM, screen: { width: 1440.5, height: 900 } }]]) {
    p = page(text, { store: storage(profile('tournament')), ...o });
    p.club.onPace(pace());
    assert.equal(p.store.map.get(KEY), plain, `${name}: ONE record, stored byte for byte as the rules of ONE record write it`);
  }
  // the device pixel ratio and the window's size are no input
  for (const winMore of [{ devicePixelRatio: 1, innerWidth: 1440, innerHeight: 800, outerWidth: 1440, outerHeight: 875 }, { devicePixelRatio: 2, innerWidth: 640, innerHeight: 480, outerWidth: 700, outerHeight: 560 }, { devicePixelRatio: 3.5, innerWidth: 3000, innerHeight: 2000, outerWidth: 3100, outerHeight: 2100, visualViewport: { scale: 2, width: 320, height: 240 } }]) {
    p = at(SCREEN_A, { winMore }); p.club.onPace(pace());
    assert.equal(stored(p)?.screen, DA, `a ratio of ${winMore.devicePixelRatio}, a window of ${winMore.innerWidth} by ${winMore.innerHeight}: the same key`);
  }
  // a report is booked on the display of the decision, and only while the page is still on it
  p = at(SCREEN_A); p.win.screen = SCREEN_B; p.club.onPace(pace());
  assert.equal(wrote(p), 0, 'the window was taken to another display between the decision and the pace report: nothing stored');
  p = at(SCREEN_A); p.win.screen = SCREEN_B; p.club.onFailed('timeout: the stage');
  assert.equal(wrote(p), 0, '... between the decision and a failure: nothing stored');
  p = at(SCREEN_A); p.club.onFailed('timeout: the stage');
  assert.deepEqual([wrote(p), stored(p)?.screen, stored(p)?.screens?.[DA]?.fails?.timeout], [1, DA, 1], 'the control: a failure on the display of the decision is filed under its key');
  p = at(SCREEN_A); p.win.screen = { width: 900, height: 1440 }; p.club.onPace(pace());
  assert.deepEqual([wrote(p), stored(p)?.screen], [1, DA], 'the two numbers swapped since the decision: the same display: stored');
  p = at(SCREEN_A); delete p.win.screen; p.club.onPace(pace());
  assert.equal(wrote(p), 0, 'a key at the decision and none at the report: nothing stored');
  p = page(text, { store: storage(profile('tournament')), brands: CHROMIUM }); p.win.screen = SCREEN_A; p.club.onPace(pace());
  assert.equal(wrote(p), 0, 'no key at the decision and one at the report: nothing stored');
  // two displays' records under the page's own app version
  const V = valueOf(DB, { [DA]: entryOf(slowOn(P60, T0 - 2 * MIN, WIRE_APP)), [DB]: entryOf(slowOn(P120, T0 - MIN, WIRE_APP)) });
  const seeded = () => storage({ ...profile('tournament'), [KEY]: JSON.stringify(V) });
  p = page(text, { store: seeded(), screen: SCREEN_A, brands: CHROMIUM });
  assert.deepEqual([p.lookApp, p.bootTier, p.bootTierPeriod, p.club.tierPeriod], [WIRE_APP, 'lite', 16.67, 16.67], 'the light hall on the first display: the period handed with it is that display\'s entry\'s, not the value\'s own fields\'');
  p = page(text, { store: seeded(), screen: SCREEN_B, brands: CHROMIUM });
  assert.deepEqual([p.bootTier, p.bootTierPeriod], ['lite', 8.33], '... on the second display: its own');
  p = page(text, { store: seeded(), screen: SCREEN_C, brands: CHROMIUM });
  assert.deepEqual([p.bootTier, p.bootTierPeriod, p.lookShown.why], [undefined, null, 'pass-new'], '... a third display: the standard hall as new, nothing handed');
  p = page(text, { store: seeded() });
  assert.deepEqual([p.bootTier, p.bootTierPeriod], ['lite', 8.33], '... a boot that tells no display apart: the value\'s own fields');
  // what a reload would show is asked for the display the page is on NOW
  p = page(text, { store: seeded(), screen: SCREEN_A, brands: CHROMIUM });
  assert.equal(p.ctx.lookNextRung(), 'lite');
  p.win.screen = SCREEN_C;
  assert.equal(p.ctx.lookNextRung(), 'base', 'the window taken to a display never seen: a reload there shows the standard hall');
  // Tournament chosen anew clears the record of the display the page is on AT THAT MOMENT
  p = page(text, { store: seeded(), screen: SCREEN_A, brands: CHROMIUM });
  p.win.screen = SCREEN_B;
  assert.equal(p.ctx.lookAnew(), true);
  assert.deepEqual([stored(p)?.screens?.[DB]?.why, stored(p)?.screen, bytes(stored(p)?.screens?.[DA])], ['anew', DB, bytes(V.screens[DA])], 'Tournament chosen anew after the window was taken to the second display: that display\'s record is cleared, the first display\'s entry byte for byte');
  // a record of before: taken, and released by the light hall's report on another display's period
  const before = storage({ ...profile('tournament'), [KEY]: JSON.stringify(slowOn(P60, T0 - MIN, WIRE_APP)) });
  p = page(text, { store: before, screen: SCREEN_A, brands: CHROMIUM });
  assert.deepEqual([p.bootTier, p.bootTierPeriod], ['lite', 16.67], 'a record of before, taken by the display that boots: the light hall, its period handed');
  p.club.onPace(passAt(P120, { tier: 'lite' }));
  assert.deepEqual([stored(p)?.why, stored(p)?.verdict, stored(p)?.screen, stored(p)?.screens?.[DA]?.why, 'lite' in (stored(p) ?? {})], ['released', null, DA, 'released', false], '... the light hall\'s report on another display\'s period: not booked, the record released');
  p = page(text, { store: before, screen: SCREEN_A, brands: CHROMIUM, now: T0 + MIN });
  assert.deepEqual([p.bootTier, p.lookShown.why], [undefined, 'pass-new'], '... and the next boot there: the standard hall, as new');
  // a boot that reads no record reads no screen
  let reads = 0;
  const counted = { get width() { reads += 1; return 1440; }, get height() { reads += 1; return 900; } };
  page(text, { renderer: gpu(SOFT), store: storage(profile('tournament')), screen: counted, brands: CHROMIUM });
  page(text, { scripted: true, screen: counted, brands: CHROMIUM });
  page(text, { query: 'look=arena', store: storage(profile('tournament')), screen: counted, brands: CHROMIUM });
  assert.equal(reads, 0, 'a lite device, a scripted boot, a tool\'s boot: the screen is not read');
  page(text, { store: storage(profile('tournament')), screen: counted, brands: CHROMIUM });
  assert.equal(reads, 2, 'a real-user Tournament boot on a passing device: the screen\'s two sides, once');
};
await ok('EACH DISPLAY ITS OWN RECORD, the page: the key is read at the decision; a report or a failure is filed under it only while the page is still on that display; the period handed with the light tier is this display\'s; Tournament chosen anew clears the display the page is on at that moment; a boot with no key stores ONE record byte for byte as before', () => screenPage(BLOCK));
await plant('the page\'s decision reads no key', BLOCK, swap('screen: () => (lookKeySeen = lookKeyNow()) })', 'screen: null })'), (t) => screenPage(t));
await plant('the page reads the key from the window\'s size', BLOCK, swap('lookScreenKey(window.screen, navigator.userAgentData?.brands)', 'lookScreenKey({ width: window.innerWidth, height: window.innerHeight }, navigator.userAgentData?.brands)'), (t) => screenPage(t));
await plant('a pace report is booked under a key that changed since the decision', BLOCK, swap('const lookOnBootScreen = () => lookKeyNow() === bootKey;', 'const lookOnBootScreen = () => true;'), (t) => screenPage(t));
await plant('a failure is booked under a key that changed since the decision', BLOCK, swap('lookOnBootScreen() ? lookFile(lookAfterFailed(', 'true ? lookFile(lookAfterFailed('), (t) => screenPage(t));
await plant('the period handed with the light tier is read from the value\'s own fields', BLOCK, swap('lookOldPeriod(lookRecord(lookRawSeen, lookApp, Date.now(), bootKey))', 'lookOldPeriod(lookRecord(lookRawSeen, lookApp, Date.now()))'), (t) => screenPage(t));
await plant('Tournament chosen anew clears the display of the boot\'s decision, not the one the page is on', BLOCK, swap('const key = lookKeyNow(); return lookStore(', 'const key = bootKey; return lookStore('), (t) => screenPage(t));

// (h) THE WAY OUT OF A VALUE OF BEFORE THAT HOLDS THE OLD ROOM ON BOTH RUNGS
// No hall is shown on such a value, so no report is made and no boot writes it: every display that boots with a key
// takes it. Tournament chosen anew on one display is the one write: the cleared record is filed under that display's
// key, and the other displays are displays never seen from then on.
const screenWayOut = (rules) => {
  const BOTH = J(NOW_RULES.lookAfterPace(slowOn(P60, T0), slowAt(P60, { tier: 'lite' }), APP, T0 + MIN, true, 'lite'));
  assert.deepEqual([BOTH.verdict, BOTH.lite?.verdict, 'screen' in BOTH, 'screens' in BOTH], ['old', 'old', false, false], 'the fixture: a value of before that holds the old room on both rungs');
  const raw = JSON.stringify(BOTH), dev = displays(rules, { raw });
  assert.deepEqual(dev.boot(DA, T0 + 2 * MIN), ROOM, 'the first display that boots with a key: the old room');
  assert.deepEqual(dev.boot(DB, T0 + 3 * MIN), ROOM, 'the second display: the old room too (no boot has written the value, so every display takes it)');
  assert.deepEqual(decideOn(rules, null, raw, { now: T0 + 3 * MIN }), ROOM, '... and a boot that tells no display apart: the old room, as before');
  assert.deepEqual([dev.writes, dev.raw], [0, raw], 'no decision writes: the value stands byte for byte');
  const cleared = dev.anew(DA, T0 + 4 * MIN);
  assert.deepEqual([cleared?.screen, Object.keys(cleared?.screens ?? {}), cleared?.screens?.[DA]?.why, cleared?.screens?.[DA]?.verdict, 'lite' in (cleared?.screens?.[DA] ?? {}), 'taken' in (cleared?.screens?.[DA] ?? {}), cleared?.why, 'lite' in (cleared ?? {})],
    [DA, [DA], 'anew', null, false, false, 'anew', false], 'Tournament chosen anew on the first display: the cleared record is filed under its key and into the value\'s own fields, the light rung gone with it, no mark');
  assert.deepEqual(dev.boot(DA, T0 + 5 * MIN), STANDARD('pass-anew'), '... the next boot there: the standard hall, measured again');
  assert.deepEqual(dev.boot(DB, T0 + 5 * MIN), STANDARD('pass-new'), '... and the second display is a display never seen from then on: the standard hall, measured once');
  assert.deepEqual(decideOn(rules, null, dev.raw, { now: T0 + 5 * MIN }), STANDARD('pass-anew'), '... a boot that tells no display apart reads the value\'s own fields: the cleared record');
};
await ok('EACH DISPLAY ITS OWN RECORD, the way out of a value of before that holds the old room on both rungs: no boot writes it, so every display that boots with a key takes it and shows the old room; Tournament chosen anew on one display files the cleared record under that display\'s key, the next boot there measures the standard hall again, and the other displays are displays never seen', () => screenWayOut(NOW_RULES));
await plant('the way out is closed on a record taken from a value of before', RULES, swap('if (prev?.verdict !== \'old\' || !LOOK_ANEW_WHYS.includes(prev.why)) return null;', 'if (prev?.verdict !== \'old\' || !LOOK_ANEW_WHYS.includes(prev.why) || prev.taken === true) return null;'), (t) => screenWayOut(loadScreens(t)));
await plant('the cleared record keeps the mark of a record taken', RULES, swap('mark = !freed && next.taken === true && lookOldPeriod(next) !== null;', 'mark = !freed && next.taken === true;'), (t) => screenWayOut(loadScreens(t)));
await plant('the cleared record is stored without the key (the value stays a value of before, and every display reads it cleared)', RULES, swap('if (!next || !lookScreenIs(key)) return next ?? null;', 'if (!next || true) return next ?? null;'), (t) => screenWayOut(loadScreens(t)));

// (i) STORAGE THAT FAILS WHILE A KEY IS PRESENT: a read or a write that throws never reaches the caller
const screenStorage = (text) => {
  const SCREEN_A = { width: 1440, height: 900 }, SCREEN_C = { width: 2560, height: 1440 };
  const V = valueOf(DB, { [DA]: entryOf(slowOn(P60, T0 - 2 * MIN, WIRE_APP)), [DB]: entryOf(slowOn(P120, T0 - MIN, WIRE_APP)) });
  const seeded = () => storage({ ...profile('tournament'), [KEY]: JSON.stringify(V) });
  const quiet = (what, fn) => { let r; assert.doesNotThrow(() => { r = fn(); }, `${what}: nothing is thrown into the caller`); return r; };
  const keyed = (what, store, screen, more = null) => quiet(`a boot with a key, ${what}`, () => page(text, { store, screen, brands: CHROMIUM, ...more }));
  // every call throws (a page with no working storage)
  const dead = storage(profile('tournament')); dead.dead = true;
  let p = keyed('storage that throws on every call', dead, SCREEN_A);
  assert.deepEqual([p.bootFlow, p.lookShown.why], ['stage', 'pass-new'], 'storage that throws on every call, on a boot with a key: the standard hall as new');
  quiet('a pace report, storage that throws on every call', () => p.club.onPace(pace()));
  quiet('a failure, storage that throws on every call', () => p.club.onFailed('timeout: the stage'));
  assert.equal(quiet('Tournament chosen anew, storage that throws on every call', () => p.ctx.lookAnew()), false, '... Tournament chosen anew is told that nothing was cleared');
  assert.equal(quiet('the reload question, storage that throws on every call', () => p.ctx.lookNextRung()), 'base', '... a reload would show the standard hall');
  assert.deepEqual([dead.sets, [...dead.map.keys()]], [[], ['ob-settings-v1']], '... and nothing is stored');
  // a write that throws while reads work (a full quota)
  const full = seeded(); full.setItem = () => { throw new Error('QuotaExceededError (a stub)'); };
  p = keyed('a write that throws', full, SCREEN_A);
  assert.deepEqual([p.bootTier, p.bootTierPeriod], ['lite', 16.67], 'a write that throws: the boot reads its display\'s entry as ever');
  quiet('a pace report, a write that throws', () => p.club.onPace(slowAt(P60, { tier: 'lite' })));
  assert.equal(quiet('Tournament chosen anew, a write that throws', () => p.ctx.lookAnew()), false, '... Tournament chosen anew is told that nothing was cleared');
  quiet('a failure, a write that throws', () => p.club.onFailed('timeout: the stage'));
  assert.equal(full.map.get(KEY), JSON.stringify(V), '... the stored value stands byte for byte');
  p = keyed('a write that throws, the next boot', full, SCREEN_A, { now: T0 + MIN });
  assert.deepEqual([p.bootTier, p.bootTierPeriod], ['lite', 16.67], '... and the next boot there decides by the entry as it was');
  // a read that throws at the report while a write would go through
  const mute = seeded();
  p = keyed('the light hall', mute, SCREEN_A);
  mute.getItem = () => { throw new Error('SecurityError (a stub)'); };
  quiet('the light hall\'s pace report, a read that throws', () => p.club.onPace(slowAt(P60, { tier: 'lite' })));
  assert.equal(mute.map.get(KEY), JSON.stringify(V), 'a read that throws at the light hall\'s report: no record is read, the light hall\'s row is written under none, nothing is stored');
  const lost = seeded();
  p = keyed('the standard hall on a display never seen', lost, SCREEN_C);
  assert.equal(p.lookShown.why, 'pass-new');
  lost.getItem = () => { throw new Error('SecurityError (a stub)'); };
  quiet('the standard hall\'s pace report, a read that throws', () => p.club.onPace(pace()));
  const after = JSON.parse(lost.map.get(KEY));
  assert.deepEqual([after.screen, Object.keys(after.screens ?? {})], [DC, [DC]], 'KNOWN LIMIT: a read that throws at the standard hall\'s report while the write goes through is a read of nothing: the report is filed as on a new profile, and the value then holds this display\'s entry alone (the one record was written over the same way before the key existed)');
};
await ok('EACH DISPLAY ITS OWN RECORD, storage that fails while a key is present: a read or a write that throws never reaches the boot, a report, a failure or the settings; a write that throws stores nothing, leaves the value byte for byte and tells Tournament anew that nothing was cleared; a read that throws at a report is a read of nothing', () => screenStorage(BLOCK));
await plant('a read that throws kills a boot with a key', BLOCK, swap('const lookRaw = () => { try { return localStorage.getItem(LOOK_VERDICT_KEY); } catch { return null; } };', 'const lookRaw = () => localStorage.getItem(LOOK_VERDICT_KEY);'), (t) => screenStorage(t));
await plant('a write that throws is told as a cleared record', BLOCK, swap('} catch { return false; /* nothing stored: the next boot tries again */ } };', '} catch { return true; } };'), (t) => screenStorage(t));

console.log(`test-club-boot: ${n} arms OK, ${plants} plants caught`);
