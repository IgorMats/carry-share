# carry-share

Static page for the carry Telegram notifier's "Details" button. Opened as a
Telegram Mini App via a direct link (`https://t.me/<bot>/<app>?startapp=…`); the
position's summary is packed into `startapp` (base64url of raw-deflated
compact JSON, see `notify/share-link.mjs` in carry-web). Position snapshots use
format version 2. The page still reads version 1 for links already sent.
Close cards link to the closed position; opening cards link to an open
position snapshot (version 2 with `st: 'o'`).
Nothing is fetched or stored: the page only decodes and renders what the link
carries. Open `index.html?d=<payload>` (or `#d=`) to view outside Telegram.

One exception since 2026-12-05: an open snapshot opened inside Telegram goes
live. The page asks carry-live on the carry server
(`https://carry.mats.work/live/positions/<id>`, carry-web `live/server.mjs`)
for the same summary as server-sent events, sending Telegram's signed
initData; the server answers only members of the notifier's chat. Each
summary re-renders the page (pressed toggles stay pressed) until the
position closes. Refused, unreachable or outside Telegram, the page keeps
the link's snapshot. Closed positions and daily reports stay snapshots.

Daily reports use version 3. The snapshot includes the report date, execution
mode, currency, overall totals and per-exchange rows. Overview, P&L and Trades
share one set of rows on phones. Wide screens show the columns together.
Trade return uses the engine's total entry notional in the report mode. Partial
accounting suppresses that percentage. A position counts once in the overall
total and once on each participating exchange.

The page is a compact report: symbol, position number and ID, Net and Net
return on notional, venues and directions, capital at the actual entry fills
(planned capital for older links) and leverage,
holding time, actual funding, the entry spread against the entry plan (the
executable prices the entry was planned at, which entry slippage is measured
against; links without `ep` carry the decision signal instead), the exit
spread against the close signal or the exit's planned close prices,
timestamps in Pacific time and the close reason. Entry and scale rollbacks get the panic art and a short note
whatever the sign of Net; values the record does not hold show a dash.
A tap on the position ID copies it.

Links with `sl` (each leg's fill against its planned price, 2026-12-03) make
the entry and exit delta rows tappable: a tap swaps the row to the slippage of
each venue and back, the leg sent first on the left (`sf`; long first when
unknown or both legs went together). Links without `sl` render as before.

Links with `pm` (each leg's price move, 2026-12-05) make the venues row
tappable: a tap swaps the LONG and SHORT tags for the percentage the price
of that leg moved since its entry fill, and back. A closed position moves to
its exit fill; an open snapshot to the price the leg would close at when the
link was built. A leg settled in another currency uses its native venue
prices. Links without `pm` keep the row as it was.

The open snapshot uses the same layout with the light opening art and an
OPEN status: expected net (excluding funding) and expected return on margin
or notional, forecast holding time and funding, the entry spread against the
plan (or the signal on links without `ep`), and the exit target frozen at open
with the exit marked as still open.
These forecasts are frozen at entry and leave out later scale-ins.
While the position is open, the refreshed link may carry `fn`: the next
funding payment at current rates and its share of the current notional, which
then replaces the frozen funding forecast in the same tile.
It also carries `ut`, when the link was built: the tile then shows the actual
holding time (to the close once closed), and capital follows scale-ins.

The four active Christmas headers live in `assets/christmas/`. The original
JPEGs and the licensed font subsets remain in `assets/`. The pack stays active
until a manual switch back.

Tests: `node --test test/` (renders real links with the page's own decoder;
the last tests also run the notifier's encoders when `../carry-web` exists).

Rollout: publish this page before deploying a notifier that writes version 2.
The new page opens links from the old notifier, but the old page cannot read
version 2 links.

Publish this page before deploying a notifier that writes `ep` (the entry
plan in place of the signal, 2026-11-06). The old page would label that plan
"Signal".

Publish this page before deploying a notifier that sends open links from the
opening card. The old page does not know `st: 'o'` and would render an open
snapshot as a closed position.

Publish this page before deploying a notifier that writes `sl`. The old page
ignores it, so the per-venue view simply stays hidden.

Publish this page before deploying a notifier that writes `pm`. The old page
ignores it, so the venues row simply stays as it was.
