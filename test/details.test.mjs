// Renders real Details links with the page's own decoder and renderer
// (the CarryDetails module inside index.html). Run: node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = /const CarryDetails = \(\(\) => \{[\s\S]*?\n\}\)\(\);/.exec(page)[0];
const CarryDetails = new Function(source + '\nreturn CarryDetails;')();
const encode = data => zlib.deflateRawSync(Buffer.from(JSON.stringify(data)), { level: 9 }).toString('base64url');
const open = async encoded => CarryDetails.render(CarryDetails.normalize(await CarryDetails.decode(encoded)));
const words = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const attr = (html, name) => new RegExp(name + '="([^"]*)"').exec(html)?.[1];

// Version 1 links captured from the notifier before version 2 (exact strings).
const LEGACY = {
  "profit": "XU_LTsMwEPyXPW-DH3Hi-Fg4cms5RVXlOC5YchMUuxUI8e-sQ7hw8c7sjmd2v-AOhiOEEQz4D-929pbnHddMKSEAIVF_f3x8eDk8HU15qHelXgx3X8aZsItz8iOxCYysRI2wgGEVY02tCZN8usWIMFzAiEoLhEuZ1wRmSm872Yq2aYm6jUrVdZIo-cBgU0jnbJdXn8-Lt-5tzbqOf7bOvoNRjFFA8VcIkY6i789getiHyU6u7MoZ7cQ3oABZJZBh8TghHFbt5xDyJtByA03zT5oori_nabpgrbxdK1fdb9VFRbf0p-8f",
  "loss": "XU9BbsMgEPzLnrELOBjMMe2xt6QnK4ocTFIkjKPaiVpV_XsHx730ws4Mszu733QnKxiFniz5T--K7jaPhTBcKSmJ0QR9u39-etu97G1-oA3QYrj7_D0DuzhOvgdLZItNaWpGH0C85LzREgQN6RYjo9OZrCwNtPNiEEAjFtBNpaWus9mttFJNU4FiEr2PsQ_pcpzD4I8-dtdH3ND_zXXdlaziHAk5QDGKuAvtr2Rb2obUJZfXFRxLiRUoYryUjLM848Bot3i_TmFeDaZaQV3_s06Ia_N9ZgM1V6GXKlTzqCa7cEt7-PkF",
  "rollback": "VU9BbsIwEPzLnJ107eDG8ZH2yA16ihByHCNFmAQlARVV_XvXlBy4rGZnRzOzP7jBSoGuhUX4Dj5z13nIpCGtlYLAxPx69_H2tf3c2TSYOzMXu1tI55mxj8MUWt562IxyaQRG2P4aI4PzgpojrMqNEjgu1MDZZVWUqnwvmffPtdBVVfDKJri4ce5cPIR-Hu-HcYixcf6USrSLi3cXWE3EESlBC0R-ig02sDXWXe96n7pKopzkE2gIypUgkTz2AtuH9t50Mx7U_3iRTBxTswWZlXrREEmT7ty_3v_-AQ",
  "escaping": "XU9BTsMwEPxKtSeQVsFO4sSx2h44c-MYVZXjuMWSk1S2qUCIv7MO4cJpZ7SzMztfcAfFEdwICvZuuu5iMIeP3TLbEJZw0N6G9MAfj4AQsySa4G7pOOhx_7RhWk208u5usyoRNn6JdiQ2g6qKskYIoFjBWFNLwiSf371HGC6gykKWCJe8rwks9E_bVW3ZNi1Rs9FKdF1FlHxg0NHFc9LhatM5WG3e1qxp_LM1-gZKMEYB2V8geKpJ5y-genh2s55N_pUz-olvQACyokSG2eOE8LpqPweXNoGsNtA0_6SR4vpcT1KDdfJ2nVx0v1NmFXXpT98_"
};

// A version 2 summary as notify/share-link.mjs writes it.
const v2 = extra => ({ v: 2, id: 'exec-auto-1805522', s: 'BTC/USDT:USDT', m: 'live', cr: 'basis_target_reached',
  n: 3.24, r: 0.00648, f: 0.42, cap: 500, lv: 3, o: 1793727672, e: 1793727674, c: 1793735993,
  L: 'Binance', S: 'Bybit', g: [0.00842, 0.00816, 0.0018, 0.00164], x: 'p', ...extra });

test('legacy v1 profit link still opens, without a fabricated exit signal', async () => {
  const html = await open(LEGACY.profit), text = words(html);
  assert.equal(attr(html, 'data-event'), 'profit');
  assert.match(text, /BTC \/ USDT/); assert.match(html, /#1\u2009805\u2009522/); assert.match(text, /exec-auto-1805522/);
  assert.match(text, /\+3\.2400 USDT/); assert.match(text, /\+0\.648% on notional/);
  assert.match(text, /Signal 0\.842% Actual 0\.817% .*0\.025 pp worse vs signal/);
  assert.match(text, /Exit Signal \u2014 Actual 0\.159% .*No recorded signal Unavailable/);
  assert.ok(!text.includes('0.180%'), 'the frozen target never stands in for an exit signal');
  assert.match(text, /Holding time 2h 18m 41s/); assert.match(text, /Funding · actual \+0\.4200 USDT/);
  assert.match(text, /Capital · planned 500\.00 USDT/); assert.match(text, /Leverage 3×/);
  assert.match(text, /Spread target reached/); assert.match(text, /Net includes recorded funding/);
  for (const removed of ['Model', 'Fees', 'Base', 'Status', 'Scale-ins', 'Target', 'Net before funding', 'Return on margin']) assert.ok(!text.includes(removed), removed);
});

test('legacy v1 loss and rollback keep their states', async () => {
  const loss = await open(LEGACY.loss), lossText = words(loss);
  assert.equal(attr(loss, 'data-event'), 'loss'); assert.equal(attr(loss, 'data-result'), 'negative');
  assert.match(loss, /cd-amount cd-negative">\u22124\.8600/); assert.match(loss, /cd-negative">\u22120\.972%/);
  assert.match(lossText, /Holding time elapsed/);

  const rollback = await open(LEGACY.rollback), text = words(rollback);
  assert.equal(attr(rollback, 'data-event'), 'rollback');
  assert.match(text, /ROLLBACK · LIVE/); assert.match(text, /Entry rolled back The entry did not form a hedged pair\./);
  assert.match(text, /Net return \u2014 No paired position/);
  assert.match(text, /LONG Binance Filled · closed back/); assert.match(text, /Bybit SHORT No fill price recorded/);
  assert.ok(!/Not filled/.test(text), 'a v1 link cannot prove the leg did not fill');
  assert.match(text, /No paired entry/); assert.match(text, /No paired exit/);
  assert.match(text, /Leverage · planned 3×/); assert.match(text, /Time to unwind \u2014/);
  assert.match(text, /Entry attempt/); assert.ok(!text.includes('Holding time'));
  assert.match(text, /Funding not fully recorded/);
});

test('legacy v1 hostile text is escaped', async () => {
  const html = await open(LEGACY.escaping);
  assert.ok(!html.includes('<img') && !html.includes('<script'));
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('v2 ordinary gain and loss: colours follow sign; spread quality is separate from profit', async () => {
  const gain = await open(encode(v2())), text = words(gain);
  assert.equal(attr(gain, 'data-event'), 'profit');
  assert.match(gain, /cd-positive">\+0\.65%/);
  // Entry fill below the signal: worse, even on a profitable close.
  assert.match(text, /Entry Signal 0\.842% Actual 0\.816% .*0\.026 pp worse vs signal/);
  assert.match(text, /Exit Plan 0\.180% Actual 0\.164% .*0\.016 pp better vs plan/);
  assert.match(text, /Signal or plan → actual fill/);
  assert.match(text, /Opened \d\d:\d\d:\d\d \d\d \w{3} 20\d\d · P[SD]T/);

  const loss = await open(encode(v2({ n: -4.86, r: -0.00972, f: -0.12, cr: 'max_holding_elapsed', g: [0.00842, 0.0087, 0.0142, 0.01466], x: 's' })));
  const lossText = words(loss);
  assert.equal(attr(loss, 'data-event'), 'loss');
  assert.match(loss, /cd-negative">\u22120\.97%/); assert.match(loss, /cd-negative">\u22120\.1200/);
  assert.match(lossText, /0\.028 pp better vs signal/, 'a favourable entry on a losing trade stays green');
  assert.match(lossText, /Exit Signal 1\.420% Actual 1\.466% .*0\.046 pp worse vs signal/);
  assert.match(lossText, /Maximum holding time reached/);
});

test('v2 with ep: the entry is compared with its plan, and the subtitle names every reference once', async () => {
  const text = words(await open(encode(v2({ ep: 1 }))));
  assert.match(text, /Entry Plan 0\.842% Actual 0\.816% .*0\.026 pp worse vs plan/);
  assert.match(text, /Spread execution Plan → actual fill/);
  assert.ok(!text.includes('Signal'), 'nothing is labelled a signal when both references are plans');
  const signalExit = words(await open(encode(v2({ ep: 1, x: 's' }))));
  assert.match(signalExit, /Plan or signal → actual fill/);
  assert.match(signalExit, /Entry Plan 0\.842%/); assert.match(signalExit, /Exit Signal 0\.180%/);
  const rollback = v2({ ep: 1, cr: 'partial_entry_rollback', r: null, e: null, g: [0.00842, null, null, null], q: [7, 1] });
  delete rollback.x;
  assert.match(words(await open(encode(rollback))), /Entry Plan 0\.842% Actual \u2014 .*No paired entry/);
  // A fill exactly at the plan reads once, not 'Same as plan vs plan'.
  assert.match(words(await open(encode(v2({ ep: 1, g: [0.00842, 0.00842, 0.0018, 0.00164] })))), /Actual 0\.842% No difference vs plan/);
  // Any other ep value is an older link: the signal.
  assert.match(words(await open(encode(v2({ ep: 2 })))), /Entry Signal 0\.842%/);
});

const toggles = html => [...html.matchAll(/<button\b[^>]*class="cd-delta cd-delta-toggle[^"]*"[^>]*>[\s\S]*?<\/button>/g)].map(match => match[0]);

test('the position ID is a copy button; a missing ID stays a plain dash', async () => {
  for (const data of [v2({}), v2({ st: 'o' })]) {
    const html = await open(encode(data));
    assert.match(html, /<button type="button" class="cd-id" data-copy="exec-auto-1805522" title="Copy position ID"[^>]*>exec-auto-1805522<\/button>/);
  }
  const none = await open(encode(v2({ id: undefined })));
  assert.match(none, /<span class="cd-id">\u2014<\/span>/);
  assert.ok(!none.includes('data-copy'));
});

test('with slippage the delta row keeps its text and swaps to venue values on tap', async () => {
  const data = v2({ ep: 1, L: 'BINGX', S: 'OKX', sl: [0.0002, 0.00006, -0.0001, -0.00006] });
  const html = await open(encode(data));
  const [entry, exit] = toggles(html);
  assert.match(entry, /class="cd-delta cd-delta-toggle cd-negative" aria-pressed="false"/);
  assert.match(entry, /cd-delta-main"><svg[\s\S]*?<span>0\.026 pp worse<\/span><span>vs plan<\/span><\/span>/);
  assert.match(entry, /cd-delta-venues" hidden>/);
  assert.match(words(entry), /BINGX \+0\.020% OKX \+0\.006% by venue/);
  assert.match(entry, /OKX<\/span> <strong class="cd-negative">\+0\.006%/);
  assert.match(words(exit), /0\.016 pp better vs plan BINGX −0\.010% OKX −0\.006% by venue/);
  assert.match(exit, /BINGX<\/span> <strong class="cd-positive">−0\.010%/);
  assert.ok(!html.includes('Slippage'), 'no separate slippage line');

  const rounded = await open(encode({ ...data, sl: [0.0000049, -0.0000049, null, 0] }));
  assert.equal([...rounded.matchAll(/<strong>0\.000%<\/strong>/g)].length, 3);
});

test('venues are listed in execution order: the leg sent first on the left', async () => {
  const sl = [0.0002, 0.00006, -0.0001, -0.00006];
  // Entry: short (OKX) sent first; exit: both together, long first.
  const [entry, exit] = toggles(await open(encode(v2({ ep: 1, L: 'BINGX', S: 'OKX', sl, sf: [2, 0] }))));
  assert.match(words(entry), /OKX \+0\.006% BINGX \+0\.020% by venue/);
  assert.match(words(exit), /BINGX −0\.010% OKX −0\.006% by venue/);
  const [, longFirst] = toggles(await open(encode(v2({ ep: 1, L: 'BINGX', S: 'OKX', sl, sf: [0, 1] }))));
  assert.match(words(longFirst), /BINGX −0\.010% OKX −0\.006%/);
  const [shortExit] = toggles(await open(encode(v2({ ep: 1, L: 'BINGX', S: 'OKX', sl, sf: [1, 2] })))).slice(1);
  assert.match(words(shortExit), /OKX −0\.006% BINGX −0\.010%/);
});

test('one known leg is enough for the venue view, with a dash for the other', async () => {
  const html = await open(encode(v2({ L: 'BINGX', S: 'OKX', sl: [null, -0.0004, null, null] })));
  const [entry, ...rest] = toggles(html);
  assert.equal(rest.length, 0, 'the exit row stays plain');
  assert.match(words(entry), /BINGX — OKX −0\.040% by venue/);
  assert.match(entry, /BINGX<\/span> <strong class="cd-unknown">—/);
  assert.match(html, /<div class="cd-delta cd-positive">.*<span>0\.016 pp better<\/span><span>vs plan<\/span><\/div>/);
});

test('absent or entirely unknown slippage keeps the original spread delta rows', async () => {
  const html = await open(encode(v2({ ep: 1 })));
  assert.match(html, /cd-delta cd-negative">.*<span>0\.026 pp worse<\/span><span>vs plan<\/span>/);
  assert.match(html, /cd-delta cd-positive">.*<span>0\.016 pp better<\/span><span>vs plan<\/span>/);
  assert.ok(!html.includes('cd-slip'));
  assert.ok(!html.includes('cd-delta-toggle'));
  assert.equal(await open(encode(v2({ ep: 1, sl: [null, null, null, null] }))), html);
});

test('closed Details matches the photo return on margin, with a notional fallback', async () => {
  const margin = words(await open(encode(v2({ r: 0.0018882961964607, rm: 0.0075201135087016 }))));
  assert.match(margin, /Return on margin \+0\.75%/);
  assert.doesNotMatch(margin, /0\.1888%|on notional/);
  const legacy = words(await open(encode(v2({ r: 0.0018882961964607 }))));
  assert.match(legacy, /Return on notional \+0\.19%/);
});

test('v2 entry rollback: panic art by reason even with a profit, real leg states, no paired values', async () => {
  const data = v2({ cr: 'partial_entry_rollback', n: 0.012, r: null, f: 0, e: null, u: 1793727673, c: 1793727687, g: [0.00842, null, null, null], q: [7, 1] });
  delete data.x;
  const html = await open(encode(data)), text = words(html);
  assert.equal(attr(html, 'data-event'), 'rollback'); assert.equal(attr(html, 'data-result'), 'positive');
  assert.match(text, /\+0\.0120 USDT/); assert.match(text, /Net return \u2014 No paired position/);
  assert.match(text, /LONG Binance Filled · closed back/); assert.match(text, /Bybit SHORT Not filled/);
  assert.match(text, /Time to unwind 14s/); assert.match(text, /Funding · actual 0\.0000 USDT/);
  assert.match(text, /Entry Signal 0\.842% Actual \u2014 .*No paired entry/);
  assert.ok(!text.includes('Recorded Net'), 'the callout does not repeat the Net');
  const partial = words(await open(encode({ ...data, q: [6, 2], u: undefined })));
  assert.match(partial, /Partly filled · closed back/); assert.match(partial, /Bybit SHORT Partly filled/);
  assert.match(partial, /Time to unwind \u2014/);
});

test('v2 scale rollback: a real position closed by the rollback', async () => {
  const html = await open(encode(v2({ cr: 'scale_rollback_failed', n: -2.18, r: -0.00436, k: 1, ns: 2 })));
  const text = words(html);
  assert.equal(attr(html, 'data-event'), 'rollback');
  assert.match(text, /SCALE-IN IMBALANCE · LIVE/); assert.match(text, /Protective close Carry could not reconcile the two legs after a scale-in/);
  assert.match(text, /Holding time 2h 18m 39s/); assert.match(text, /Actual · first lot/); assert.match(html, /cd-negative">\u22120\.44%/);
  assert.match(text, /Leverage 3×/); assert.ok(!text.includes('No paired'));
});

test('v2 unknowns are dashes, never zero or a substitute', async () => {
  const data = v2({ n: null, r: null, f: null, cap: null, lv: null, e: null, g: [null, 0.008, null, 0.0016], xp: 3, cr: null });
  delete data.x;
  const html = await open(encode(data)), text = words(html);
  // Unknown Net: no profit art, no check mark, neutral status.
  assert.equal(attr(html, 'data-event'), 'unknown'); assert.equal(attr(html, 'data-result'), 'unknown');
  assert.ok(!html.includes("<path d=\"M20 6 9 17l-5-5\"/>"), 'no check mark');
  assert.match(text, /Net result \u2014 USDT/); assert.match(text, /Net return \u2014 Not recorded/);
  assert.match(text, /Capital · planned \u2014/); assert.match(text, /Leverage \u2014/); assert.match(text, /Funding · actual \u2014/);
  // A paired close without an entry time is not called unpaired.
  assert.match(text, /Holding time \u2014/); assert.match(text, /Entry started/); assert.ok(!text.includes('No paired'));
  assert.match(text, /Exit Signal \u2014 Actual 0\.160% .*No recorded signal/);
  assert.match(text, /Close reason \u2014/); assert.match(text, /Funding not fully recorded/);
  assert.ok(!/0\.0000/.test(text));

  const rollbackNull = await open(encode(v2({ cr: 'partial_entry_rollback', n: null, e: null, q: [3, 0] })));
  assert.equal(attr(rollbackNull, 'data-event'), 'rollback', 'rollback art follows the reason with an unknown Net');
  assert.match(words(rollbackNull), /LONG Binance Filled Bybit SHORT Entry/);
});

test('long figures step down instead of overflowing', async () => {
  const html = await open(encode(v2({ n: -123456.789, r: -12.345667 })));
  assert.match(html, /cd-amount cd-negative cd-wide cd-wider">\u2212123456\.7890/);
  assert.match(html, /cd-negative cd-wide">\u22121234\.57%/);
  assert.match(await open(encode(v2({ n: -1234.5 }))), /cd-amount cd-negative cd-wide">\u22121234\.5000/);
});

test('malformed or unsupported data is refused or reduced to unknown', async () => {
  await assert.rejects(open(encode({ v: 4 })), /Unsupported link version/);
  await assert.rejects(open('not-a-link'));
  const text = words(await open(encode(v2({ n: '5', cap: 'x', lv: 2.5, o: -1, g: 'bad', q: 'bad', L: { a: 1 } }))));
  assert.match(text, /Net result \u2014/); assert.match(text, /Capital · planned \u2014/); assert.match(text, /Leverage \u2014/);
});

// An open snapshot as notify/share-link.mjs writes it for the opening card.
const openV2 = extra => ({ v: 2, st: 'o', id: 'exec-auto-1805522', s: 'BTC/USDT:USDT', m: 'live', cap: 500, lv: 3,
  o: 1793727672, e: 1793727674, L: 'Binance', S: 'Bybit', n: 2.85, r: 0.0057, f: 0.31, h: 1.5,
  g: [0.00842, 0.00816, 0.0018, null], x: 't', ...extra });

test('open snapshot: forecasts, frozen target, still open', async () => {
  const html = await open(encode(openV2())), text = words(html);
  assert.equal(attr(html, 'data-event'), 'open'); assert.equal(attr(html, 'data-result'), 'positive');
  assert.match(text, /OPEN · LIVE/); assert.match(text, /BTC \/ USDT/); assert.match(html, /#1\u2009805\u2009522/);
  assert.match(text, /Expected net \+2\.8500 USDT Forecast · excl\. funding/);
  assert.match(text, /Expected return \+0\.57% on notional/); assert.match(html, /cd-positive">\+0\.57%/);
  assert.match(text, /Capital · planned 500\.00 USDT/); assert.match(text, /Leverage 3×/);
  assert.match(text, /Holding · forecast 1h 30m/); assert.match(text, /Funding · forecast \+0\.31 USDT \+0\.06%/);
  assert.match(text, /Signal or target → actual fill/);
  assert.match(text, /Entry Signal 0\.842% Actual 0\.816% .*0\.026 pp worse vs signal/);
  assert.match(text, /Exit Target 0\.180% Actual \u2014 .*Position still open Pending/);
  const exit = /<section class="cd-fill" aria-label="Exit[\s\S]*?<\/section>/.exec(html)[0];
  assert.ok(!/better|worse|cd-positive|cd-negative|vs /.test(words(exit) + exit), 'the open exit is neutral');
  assert.match(text, /Opened \d\d:\d\d:\d\d \d\d \w{3} 20\d\d · P[SD]T/); assert.match(text, /Closed Still open/);
  assert.match(text, /Status Open at notification/);
  assert.match(text, /Forecast frozen at entry · excludes later scale-ins/); assert.match(text, /Snapshot at opening · P[SD]T/);
  for (const absent of ['Close reason', 'rolled back', 'Net result', 'Net return', 'Funding · actual', 'Holding time', 'Plan', 'Exit Signal', 'Net includes'])
    assert.ok(!text.includes(absent), absent);
});

test('open snapshot with ep: entry against the plan', async () => {
  const text = words(await open(encode(openV2({ ep: 1 }))));
  assert.match(text, /Plan or target → actual fill/);
  assert.match(text, /Entry Plan 0\.842% Actual 0\.816% .*0\.026 pp worse vs plan/);
  assert.ok(!text.includes('Signal'));
});

test('open slippage is available on entry while exit is still pending', async () => {
  const html = await open(encode(openV2({ ep: 1, sl: [0.0012, -0.0004, null, null] })));
  assert.equal([...html.matchAll(/aria-pressed="false"/g)].length, 1);
  assert.match(html, /aria-label="Entry slippage by venue"/);
  assert.match(words(html), /Exit Target 0\.180% Actual — Position still open Pending/);
});

test('the opening card link, once closed, also swaps the exit row to venues', async () => {
  const html = await open(encode(openV2({ ep: 1, sl: [0.0012, -0.0004, -0.0042, 0.00006], sf: [2, 2], cg: [0.0042, 0.0063], ct: 1793735993, cs: 'c' })));
  assert.match(html, /aria-label="Entry slippage by venue"/);
  assert.match(html, /aria-label="Exit slippage by venue"/);
  assert.match(words(html), /Bybit \+0\.006% Binance −0\.420% by venue/);
});

const exitBlock = html => /<section class="cd-fill" aria-label="Exit[\s\S]*?<\/section>/.exec(html)[0];

test('both closed card variants show the same exit execution and venue toggle', async () => {
  const data = { ex: [0.002, 0.00231, 3, 0.2], sl: [null, null, 0.00015, 0.00005], sf: [0, 2] };
  const closed = await open(encode(v2({ ...data, x: 's', xp: 9 })));
  const refreshed = await open(encode(openV2({ ...data, cs: 'c', ct: 1793735993, cg: [0.0042, 0.0063] })));
  const exit = exitBlock(closed);
  assert.equal(exit, exitBlock(refreshed));
  assert.match(words(exit), /Exit Plan · 3 parts 0\.2000% Actual 0\.2310% 0\.031 pp worse · −0\.20 USDT/);
  assert.match(exit, /aria-label="Exit: 0\.031 pp worse\. Slippage impact: −0\.20 USDT"/);
  assert.match(exit, /class="cd-exit-cost cd-negative" title="Slippage impact: −0\.20 USDT"/);
  assert.match(exit, /class="cd-delta-swap" aria-hidden="true"/);
  assert.match(exit, /aria-pressed="false" aria-label="Exit slippage by venue"/);
  assert.match(exit, /class="cd-delta-venues" hidden/);
  assert.match(words(exit), /Bybit \+0\.005% Binance \+0\.015% by venue/);
  assert.match(words(closed), /Signal or plan → actual fill/);
  assert.match(words(refreshed), /Signal or plan → actual fill/);
});

test('exit execution preserves null slots and distinguishes savings and zero cost', async () => {
  const partial = exitBlock(await open(encode(v2({ ex: [null, 0.0022, null, -0.2], xp: 3 }))));
  assert.match(words(partial), /Exit Plan — Actual 0\.2200% Not recorded · \+0\.20 USDT/);
  assert.match(partial, /class="cd-exit-cost cd-positive" title="Slippage impact: \+0\.20 USDT"/);

  const unknown = exitBlock(await open(encode(openV2({
    ex: [0.002, null, 1, null], cs: 'c', ct: 1793735993, cg: [0.0042, 0.0063],
  }))));
  assert.match(words(unknown), /Exit Plan · 1 part 0\.2000% Actual — Not recorded · —/);
  assert.match(unknown, /class="cd-exit-cost cd-unknown" title="Slippage impact: Unavailable"/);

  const better = exitBlock(await open(encode(v2({ ex: [0.002, 0.0018, null, -0.2] }))));
  assert.match(words(better), /0\.020 pp better · \+0\.20 USDT/);

  const flat = exitBlock(await open(encode(v2({ ex: [0, 0, null, 0] }))));
  assert.match(words(flat), /Exit Plan 0\.0000% Actual 0\.0000% No difference · 0\.00 USDT/);
});

test('an open snapshot ignores exit execution until it closes', async () => {
  const data = { ct: 1793735993, cg: [0.0018, 0.0031] };
  const before = await open(encode(openV2(data)));
  const withExit = await open(encode(openV2({ ...data, ex: [0.002, 0.0022, 3, 0.2] })));
  assert.equal(withExit, before);
});

test('open snapshot: forecast tones, return basis, short holding', async () => {
  const loss = await open(encode(openV2({ n: -1.2, r: -0.0024, f: -0.05, rb: 'm', h: 0.25 }))), text = words(loss);
  assert.equal(attr(loss, 'data-event'), 'open'); assert.equal(attr(loss, 'data-result'), 'negative');
  assert.match(loss, /cd-amount cd-negative">\u22121\.2000/); assert.match(loss, /cd-negative">\u22120\.24%/);
  assert.match(loss, /cd-negative" style="white-space: nowrap">\u22120\.05 /);
  assert.match(text, /\u22120\.24% on margin/); assert.ok(!text.includes('on notional'));
  assert.match(text, /Holding · forecast 15m/);
  assert.match(words(await open(encode(openV2({ h: 1 })))), /Holding · forecast 1h /);
  assert.match(words(await open(encode(openV2({ h: 26.5 })))), /Holding · forecast 1d 2h 30m/);
});

test('open snapshot: unknowns are dashes, never zero', async () => {
  const html = await open(encode(openV2({ n: null, r: null, f: null, h: null, cap: null, lv: null, e: null, g: [null, null, null, null], x: undefined })));
  const text = words(html);
  assert.equal(attr(html, 'data-event'), 'open'); assert.equal(attr(html, 'data-result'), 'unknown');
  assert.match(text, /Expected net \u2014 USDT Not forecast/); assert.match(text, /Expected return \u2014 Not forecast/);
  assert.match(text, /Capital · planned \u2014/); assert.match(text, /Leverage \u2014/);
  assert.match(text, /Holding · forecast \u2014/); assert.match(text, /Funding · forecast \u2014/);
  assert.match(text, /Entry Signal \u2014 Actual \u2014 .*Not recorded/); assert.match(text, /Exit Target \u2014 Actual \u2014 .*Position still open/);
  assert.match(text, /Entry started \d\d:\d\d/, 'falls back to the entry start when the hedged entry time is missing');
  assert.ok(!/0\.0000|0\.000%/.test(text));
  // Without x:'t' the third gap is not a target and is not shown.
  const noTarget = words(await open(encode(openV2({ x: undefined }))));
  assert.match(noTarget, /Exit Target \u2014/); assert.ok(!noTarget.includes('0.180%'));
  // Malformed values become unknown; a stray close reason never surfaces.
  const bad = words(await open(encode(openV2({ n: '5', h: -2, f: 'x', r: Infinity, rb: 'x', cr: 'partial_entry_rollback', k: 1 }))));
  assert.match(bad, /Expected net \u2014/); assert.match(bad, /Holding · forecast \u2014/); assert.match(bad, /Funding · forecast \u2014/);
  assert.match(bad, /Actual · first lot/); assert.ok(!/rolled back|Entry hedge not completed/.test(bad));
  const huge = words(await open(encode(openV2({ h: 1e308 }))));
  assert.match(huge, /Holding · forecast —/); assert.ok(!huge.includes('Infinity'));
  // Any other st value reads as a closed link.
  assert.equal(attr(await open(encode(v2({ st: 'z' }))), 'data-event'), 'profit');
});

test('pm: the venues row becomes a toggle that swaps LONG and SHORT for each leg\'s price move', async () => {
  const html = await open(encode(v2({ pm: [0.02211, 0.01524] })));
  assert.match(html, /class="cd-venues"[^>]*role="button" tabindex="0" aria-pressed="false"/);
  assert.match(html, /cd-side cd-long"><span class="cd-side-word">LONG<\/span><span class="cd-side-move">\+2\.21%<\/span>/);
  assert.match(html, /cd-side cd-short"><span class="cd-side-word">SHORT<\/span><span class="cd-side-move">\+1\.52%<\/span>/);
  // A falling leg shows the minus sign; an unknown leg a dash.
  const down = await open(encode(v2({ pm: [-0.0034, null] })));
  assert.match(down, /cd-side-move">\u22120\.34%/); assert.match(down, /cd-side-move">\u2014/);
  // The open snapshot swaps the same way.
  assert.match(await open(encode(openV2({ pm: [0.001, -0.002] }))), /aria-pressed="false"[\s\S]*cd-side-move">\u22120\.20%/);
  // Without pm, or on a rollback, the row stays as it was.
  for (const plain of [await open(encode(v2())), await open(encode(v2({ cr: 'partial_entry_rollback', pm: [0.01, 0.01] }))), await open(encode(v2({ pm: [null, 'x'] })))]) {
    assert.ok(!plain.includes('cd-side-move')); assert.match(plain, /<div class="cd-venues" aria-label="Exchanges and position directions">/);
  }
});

// End to end with the notifier's encoder when the sibling carry-web checkout is present.
const notifier = new URL('../../carry-web/notify/share-link.mjs', import.meta.url);
test('notifier payloads render', { skip: !fs.existsSync(notifier) && 'carry-web checkout not found' }, async () => {
  const { shareLink } = await import(notifier);
  const p = { id: 'exec-auto-77', symbol: 'ETH/USDT:USDT', execution_mode: 'live', close_reason: 'partial_entry_rollback',
    opened_at: '2026-11-03T17:41:12Z', closed_at: '2026-11-03T17:41:30Z', net_profit: '-0.31', net_return: '-0.0006', funding_earned: '0', capital_basis: '500', base_quantity: '1', margin: { leverage: 5 },
    long: { exchange: 'OKX' }, short: { exchange: 'BingX' }, entry_calculation: { long_mid_price: '3000', short_mid_price: '3010' },
    execution: { entered_at: null, entry_sequence: { first_filled_at: '2026-11-03T17:41:13Z' },
      long: { filled_base: '1', remaining_base: '0', funding_complete: true, orders: [] }, short: { filled_base: '0', remaining_base: '0', funding_complete: true, orders: [] } } };
  const link = shareLink(p, { bot: 'b', app: 'share', kind: 'miniApp' });
  const text = words(await open(link.url.split('startapp=')[1]));
  assert.match(text, /LONG OKX Filled · closed back/); assert.match(text, /BingX SHORT Not filled/);
  assert.match(text, /\u22120\.3100 USDT/); assert.match(text, /Time to unwind 17s/); assert.match(text, /Signal 0\.333%/);
  // With the entry plan's prices the link carries the plan, and the page names it.
  const planned = { ...p, entry_calculation: { ...p.entry_calculation, long_entry_price: '3001', short_entry_price: '3008' } };
  const plannedText = words(await open(shareLink(planned, { bot: 'b', app: 'share', kind: 'miniApp' }).url.split('startapp=')[1]));
  assert.match(plannedText, /Entry Plan 0\.233%/); assert.ok(!plannedText.includes('Entry Signal'));
});

// The open encoder round trip, once the notifier exports openSharePayload.
const openEncoder = fs.existsSync(notifier) ? await import(notifier) : {};
test('notifier open payloads render', { skip: typeof openEncoder.openSharePayload !== 'function' && 'notifier has no openSharePayload yet' }, async () => {
  const p = { id: 'exec-auto-78', symbol: 'ETH/USDT:USDT', execution_mode: 'live', capital_basis: '500', margin: { leverage: 5 },
    opened_at: '2026-11-03T17:41:12Z', long: { exchange: 'OKX' }, short: { exchange: 'BingX' },
    execution: { entered_at: '2026-11-03T17:41:14Z' } };
  const data = openEncoder.openSharePayload(p);
  assert.equal(data.st, 'o');
  const text = words(await open(encode(data)));
  assert.match(text, /OPEN · LIVE/); assert.match(text, /LONG OKX/); assert.match(text, /BingX SHORT/);
  assert.match(text, /Closed Still open/); assert.ok(!text.includes('Close reason'));
  if (typeof openEncoder.shareLink === 'function') {
    const link = openEncoder.shareLink(p, { bot: 'b', app: 'share', kind: 'miniApp', open: true });
    assert.match(words(await open(link.url.split('startapp=')[1])), /OPEN · LIVE/);
  }
});

test('capital shows the actual entry notional when the link carries it, planned otherwise', async () => {
  const closedText = words(await open(encode(v2({ cap: undefined, ca: 502.1 }))));
  assert.match(closedText, /Capital · actual 502\.10 USDT/); assert.ok(!closedText.includes('Capital · planned'));
  const openText = words(await open(encode(openV2({ cap: undefined, ca: 119.19 }))));
  assert.match(openText, /Capital · actual 119\.19 USDT/);
  assert.match(words(await open(encode(openV2({ ca: 'x' })))), /Capital · planned 500\.00 USDT/, 'a malformed actual falls back to the planned figure');
});

test('a refreshed open link shows the current gap as the exit Actual, and the actual exit once closed', async () => {
  const live = words(await open(encode(openV2({ cg: [0.0018, 0.0031], ct: 1793735993 }))));
  assert.match(live, /Exit Target 0\.180% Actual 0\.310% .*0\.130 pp to target as of \d\d:\d\d/);
  assert.ok(!/worse vs target|better vs target/.test(live), 'an open gap is a distance, not a result');
  assert.match(live, /Closed Still open/); assert.match(live, /Status Open /); assert.match(live, /Updated \d\d:\d\d · P[SD]T/);
  assert.match(words(await open(encode(openV2({ cg: [0.0018, 0.0015], ct: 1793735993 })))), /Target reached as of/);
  const closed = words(await open(encode(openV2({ cg: [0.0018, 0.0016], ct: 1793735993, cs: 'c' }))));
  assert.match(closed, /Exit Target 0\.180% Actual 0\.160% .*0\.020 pp better vs target/);
  assert.match(closed, /Closed \d\d:\d\d:\d\d/); assert.match(closed, /Status Closed/); assert.match(closed, /Updated at close/);
  // Without a time the gap is not trusted; older links keep the dash.
  assert.match(words(await open(encode(openV2({ cg: [0.0018, 0.0031] })))), /Actual \u2014 .*Position still open/);
});

test('the target is reached on unrounded values, never by rounding', async () => {
  const near = words(await open(encode(openV2({ cg: [0.0018, 0.001801], ct: 1793735993 }))));
  assert.ok(!near.includes('Target reached')); assert.match(near, /0\.000 pp to target/);
});

test('equal rounded gaps read as reached only with the notifier mark', async () => {
  assert.ok(!words(await open(encode(openV2({ cg: [0.0018, 0.0018], ct: 1793735993 })))).includes('Target reached'));
  assert.match(words(await open(encode(openV2({ cg: [0.0018, 0.0018], ct: 1793735993, cx: 1 })))), /Target reached/);
});

test('a refreshed open link shows the actual holding time; older links keep the forecast', async () => {
  const e = 1793727674;
  assert.match(words(await open(encode(openV2({ ut: e + 3 * 3600 + 25 * 60 + 41 })))), /Holding time 3h 25m Funding/);
  assert.match(words(await open(encode(openV2({ ut: e + 30 })))), /Holding time &lt;1m/);
  assert.match(words(await open(encode(openV2({ ut: e + 26 * 3600 })))), /Holding time 1d 2h /);
  const closed = words(await open(encode(openV2({ ut: e + 600, cs: 'c', cg: [0.0018, 0.0016], ct: e + 3725 }))));
  assert.match(closed, /Holding time 1h 2m 5s/);
  const old = words(await open(encode(openV2())));
  assert.match(old, /Holding · forecast 1h 30m/); assert.ok(!old.includes('Holding time'));
});

test('a refreshed open link shows the current P&L beside the capital', async () => {
  const loss = await open(encode(openV2({ pn: -1.91, ut: 1793727674 + 600 })));
  assert.match(words(loss), /Capital · planned 500\.00 USDT \u22121\.91 USDT Leverage/); assert.match(loss, /cd-pct cd-negative" title="Current P&amp;L">\u22121\.91/);
  assert.match(await open(encode(openV2({ pn: 0.5 }))), /cd-pct cd-positive"[^>]*>\+0\.50/);
  assert.ok(!(await open(encode(openV2()))).includes('Current P&amp;L'), 'older links have none');
  assert.ok(!(await open(encode(openV2({ pn: 2, cs: 'c', cg: [0.0018, 0.0016], ct: 1793735993 })))).includes('Current P&amp;L'), 'none once closed');
});

const daily = extra => ({
  v: 3, d: '2026-12-03', m: 'live', c: 'USDT',
  t: [27.84, 34.36, 8.14, 1.62, 6628.57, 18, 13, 5, 0, 0],
  r: [
    ['Binance', 17.16, 18.71, 2.81, 1.26, 2100, 12, 9, 3, 0, 0],
    ['Hyperliquid', -5.67, -4.13, 1.36, -0.18, 1168.57, 6, 5, 1, 0, 0],
  ],
  ...extra,
});

test('daily hash payload uses the shared encoder and renders all breakdowns', async () => {
  const pack = openEncoder.encodePayload ?? encode;
  const html = await open(pack(daily()));
  assert.equal(attr(html, 'data-tone'), 'profit');
  const text = words(html);
  assert.match(text, /Dec 3, 2026 · Vancouver December 3, 2026 · Vancouver time/);
  assert.match(text, /Net P&L · USDT \+27\.84 Trade return \+0\.42% Closed trades 18 Win rate 72%/);
  assert.match(text, /Binance \+17\.16 12 75% Hyperliquid −5\.67 6 83% Total \+27\.84 18 72%/);
  assert.match(text, /Binance \+18\.71 −2\.81 \+1\.26 Hyperliquid −4\.13 −1\.36 −0\.18/);
  assert.match(text, /Binance 9 3 2,100\.00/);
  assert.match(text, /Venue Net P&L Trades Won Lost Win rate Trading Fees Funding Entry notional/);
  assert.equal((html.match(/aria-selected="true"/g) || []).length, 1);
});

test('daily preserves tiny signs and uses toFixed at display boundaries', async () => {
  const html = await open(encode(daily({
    m: 'paper', t: [-0.0008, 2.675, 0.000001, -0.000001, 100, 1, 0, 1, 0, 0],
  })));
  assert.equal(attr(html, 'data-tone'), 'loss');
  assert.match(words(html), /PAPER.*−0\.0008 Trade return −0\.0008%/);
  assert.match(words(html), /Trading P&L \+2\.67 Fees −1\.0e-6 Funding −1\.0e-6/);
});

test('daily partial rows suppress the return and keep the known win counts', async () => {
  const html = await open(encode(daily({
    t: [2, 3, 1, null, 100, 5, 2, 1, 2, 0],
    r: [['Venue', 2, 3, 1, null, 100, 5, 2, 1, 0, 1]],
  })));
  assert.match(words(html), /Trade return N\/A Closed trades 5 Win rate 67%/);
  assert.match(words(html), /Partial accounting/);
  assert.match(words(html), /Venue \* \+2\.00 5 67% Total \* \+2\.00/);
  const venueOnly = await open(encode(daily({ r: [['Venue', ...daily().t.slice(0, -1), 1]] })));
  assert.match(words(venueOnly), /Trade return N\/A/);
});

test('daily uses neutral styling for zero and unavailable values', async () => {
  const zero = await open(encode(daily({ m: 'simulation', t: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], r: [] })));
  assert.equal(attr(zero, 'data-tone'), 'neutral');
  assert.match(words(zero), /0\.00 Trade return N\/A Closed trades 0 Win rate N\/A/);
  assert.match(words(zero), /No exchange data/);
  const missing = await open(encode(daily({ t: [null, null, null, null, null, null, null, null, null, 0], r: [] })));
  assert.equal(attr(missing, 'data-tone'), 'neutral');
  assert.match(words(missing), /Net P&L · USDT N\/A Trade return N\/A Closed trades N\/A Win rate N\/A/);
});

test('daily validation rejects malformed rows and dates, and escapes untrusted venue names', async () => {
  const malicious = '<img src=x onerror=alert(1)>';
  const escaped = await open(encode(daily({ r: [[malicious, ...daily().t]] })));
  assert.ok(escaped.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!escaped.includes(malicious));
  for (const bad of [{ d: '2026-02-29' }, { m: 'prod' }, { c: 'BTC' }, { r: [null] },
    { t: ['27.84', ...daily().t.slice(1)] }, { t: [...daily().t.slice(0, -1), true] },
    { t: [...daily().t.slice(0, 5), -1, 0, 0, 0, 0] }]) {
    await assert.rejects(open(encode(daily(bad))), /Invalid daily report/);
  }
  await assert.rejects(open(encode({ blob: 'x'.repeat(150000) })), /Link data is too large/);
});

test('daily fees include positive rebates and entry size follows compact rounding', async () => {
  const html = await open(encode(daily({ t: [2, 1, -1, 0, 1000.125, 1, 1, 0, 0, 0],
    r: [['Venue', 2, 1, -1, 0, 2.675, 1, 1, 0, 0, 0]] })));
  assert.match(words(html), /Fees \+1\.00 Funding 0\.00 Entry notional 1,000\.13/);
  assert.match(words(html), /Venue 1 0 2\.67/);
});

const timelineHtml = html => /<ol class="cd-lifecycle cd-timeline"[^>]*>[\s\S]*?<\/ol>/.exec(html)?.[0];
const timelineLabels = html => [...html.matchAll(/class="event-label">([^<]+)/g)].map(match => match[1]);
const timelineDetails = html => [...html.matchAll(/class="event-detail">([^<]+)/g)].map(match => match[1]);

test('retained scale-in renders the compact same-day timeline on closing Details', async () => {
  const html = await open(encode(v2({ tl: [594.61, 0.01216, [[1793730000, 609.90, 0.01774]]] })));
  const timeline = timelineHtml(html);
  assert.match(html, /Position timeline<\/h2><span>03 Nov 2026 · PST/);
  assert.deepEqual(timelineLabels(timeline), ['Opened', 'Scale-in', 'Closed']);
  assert.deepEqual(timelineDetails(timeline), ['594.61 USDT · 1.216%', '+609.90 USDT · 1.774%']);
  assert.equal([...timeline.matchAll(/<time datetime="[^"]+">\d\d:\d\d:\d\d<\/time>/g)].length, 3);
});

test('open and refreshed-to-closed Details sort scale-ins, show dates, and preserve nullable metrics', async () => {
  const earlier = 1793730000, later = earlier + 86400, close = later + 60;
  const data = v2({ st: 'o', c: null, ct: later + 30,
    tl: [null, 0, [[later, null, null], [earlier, 1234.56, null]]] });
  const openTimeline = timelineHtml(await open(encode(data)));
  assert.deepEqual(timelineLabels(openTimeline), ['Opened', 'Scale-in', 'Scale-in', 'Still open']);
  assert.deepEqual(timelineDetails(openTimeline), ['0.000%', '+1,234.56 USDT']);
  assert.match(words(openTimeline), /03 Nov 2026 · PST .*04 Nov 2026 · PST Still open/);
  assert.equal([...openTimeline.matchAll(/<time /g)].length, 3);

  const closedTimeline = timelineHtml(await open(encode({ ...data, ct: close, cs: 'c' })));
  assert.deepEqual(timelineLabels(closedTimeline), ['Opened', 'Scale-in', 'Scale-in', 'Closed']);
  assert.match(words(closedTimeline), /Closed \d\d:\d\d:\d\d 04 Nov 2026 · PST/);
  assert.equal([...closedTimeline.matchAll(/<time /g)].length, 4);
});

test('earlier scale-in count is shown between Opened and the first retained scale-in', async () => {
  for (const [count, line] of [[1, '1 earlier scale-in'], [3, '3 earlier scale-ins']]) {
    const html = timelineHtml(await open(encode(v2({ tl: [null, null, [[1793730000, null, null]], count] }))));
    assert.ok(words(html).includes('Opened 09:41:14 ' + line + ' Scale-in'));
    assert.deepEqual(timelineDetails(html), [line]);
  }
  const invalidCount = timelineHtml(await open(encode(v2({ tl: [null, null, [[1793730000, null, null]], 1.5] }))));
  assert.doesNotMatch(invalidCount, /earlier scale-in/);
});

test('an unpaired rollback or timeline without retained scale-ins uses the legacy layout', async () => {
  const tl = [null, null, [[1793730000, null, null]], 3];
  const rollback = await open(encode(v2({ cr: 'partial_entry_rollback', tl })));
  assert.equal(timelineHtml(rollback), undefined);
  assert.match(rollback, /<dt>Entry attempt<\/dt>/);
  const empty = await open(encode(v2({ tl: [594.61, 0.01216, [], 3] })));
  assert.equal(timelineHtml(empty), undefined);
  const protective = await open(encode(v2({ cr: 'scale_rollback_failed', tl })));
  assert.deepEqual(timelineLabels(timelineHtml(protective)), ['Opened', 'Scale-in', 'Closed']);
  assert.match(protective, /Protective close/);
});
