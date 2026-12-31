/* PART of index.html. Inside installBBOmega, piece 17 of 19. */
function bbOmegaSettleCoverageSection(row, sec, esc) {
const st = window.bbALGetState ? window.bbALGetState() : null;
const batches = st && Array.isArray(st.batches) ? st.batches : [];
const grace = typeof SETTLE_GRACE_MS === "number" ? SETTLE_GRACE_MS : 72e5;
const now = Date.now();
const byEv = new Map;
let pendingRecords = 0, noteRecords = 0;
const noted = new Set;
const gameId = (b, i) => String(b.eventId || b.eventKey || b.id || "no id " + i);
(Array.isArray(batches) ? batches : []).forEach((b, bi) => {
if (!b || !Array.isArray(b.markets)) return;
b.markets.forEach(m => {
if (!m || m.result) return;
if (m.settlementNote) {
const nk = [ b.eventId || b.eventKey || b.id || "", m.marketKey || "", m.line == null ? "" : Number(m.line) ].join("|");
const own = nk + "|" + gameId(b, bi) + "|" + (m.side || "");
if (!noted.has(own)) { noted.add(own); noteRecords++; }
return;
}
pendingRecords++;
const evKey = gameId(b, bi);
const mk = String(m.marketKey || "");
const ln = m.line != null && Number.isFinite(Number(m.line)) ? Number(m.line) : null;
let ev = byEv.get(evKey);
if (!ev) {
ev = {
league: String(b.league || "?"),
a: String(b.teamAName || "?"),
b: String(b.teamBName || "?"),
t: Number(b.eventDateMs) || 0,
seen: new Set,
records: 0,
noLine: 0
};
byEv.set(evKey, ev);
}
if (!(ev.t > 0) && Number(b.eventDateMs) > 0) ev.t = Number(b.eventDateMs);
if (ev.league === "?" && b.league) ev.league = String(b.league);
const dedupe = mk + "|" + String(m.side || "") + "|" + ln;
if (ev.seen.has(dedupe)) return;
ev.seen.add(dedupe);
ev.records++;
if (ln == null) ev.noLine++;
});
});
if (!pendingRecords && !noteRecords) return sec("settleCoverage", "Settlement coverage (waiting games)", "", "Nothing is waiting for settlement.");
let waitingEvents = 0, inGraceEvents = 0, laterEvents = 0, noTimeEvents = 0, waitingRecords = 0, oldest = 0;
const leagues = new Map;
byEv.forEach(ev => {
const past = ev.t > 0 && now - ev.t >= grace;
if (!past) {
if (!(ev.t > 0)) noTimeEvents++; else if (ev.t > now) laterEvents++; else inGraceEvents++;
return;
}
waitingEvents++;
waitingRecords += ev.records;
if (!oldest || ev.t < oldest) oldest = ev.t;
let L = leagues.get(ev.league);
if (!L) leagues.set(ev.league, L = {
events: 0,
records: 0,
oldest: 0
});
L.events++;
L.records += ev.records;
if (!L.oldest || ev.t < L.oldest) L.oldest = ev.t;
});
let armed = false;
try {
armed = Number(localStorage.getItem("BB_SETTLE_SERVER_ENABLE_AT_V1") || 0) > 0;
} catch (_eL) {}
let body = row("Events still waiting (past settle grace)", waitingEvents) + row("Market records waiting on a final result", waitingRecords) + row("No source has the result (removed after 7 days)", noteRecords) + row("In settle grace window (kickoff under 2h ago)", inGraceEvents) + row("Not started yet", laterEvents) + (noTimeEvents ? row("Without a start time", noTimeEvents) : "") + row("Oldest waiting kickoff", oldest ? esc(new Date(oldest).toLocaleString()) : "\u2013") + row("24/7 Worker settler", armed ? "armed on this device \u00b7 fewest tries first, then the newest game \u00b7 works with the app closed" : "NOT ARMED \u2014 reload the app once to arm it");
const lgRows = Array.from(leagues.entries()).sort((x, y) => y[1].records - x[1].records).slice(0, 12).map(pair => row(esc(pair[0]), pair[1].events + " game(s) \u00b7 " + pair[1].records + " record(s) \u00b7 oldest " + esc(new Date(pair[1].oldest).toLocaleString())));
const blockReasons = {};
(Array.isArray(batches) ? batches : []).forEach(b => {
if (!b || !Array.isArray(b.markets)) return;
b.markets.forEach(m => {
const r = m && !m.result && !m.settlementNote && m.settleBlockReason;
if (r) blockReasons[r] = (blockReasons[r] || 0) + 1;
});
});
const blockRows = Object.entries(blockReasons).sort((x, y) => y[1] - x[1]).slice(0, 6).map(pair => row("gate: " + esc(pair[0]), pair[1])).join("");
if (blockRows) body += '<div class="muted" style="margin-top:6px">Settlement gate blocks (diagnostic \u2014 nothing is closed or faked by these):</div>' + blockRows;
if (lgRows.length) body += '<div class="muted" style="margin-top:6px">Waiting by league (top 12):</div>' + lgRows.join("");
body += '<div class="muted" style="margin-top:6px">Pending records settle from ESPN/SportRadar final results that the 24/7 Worker collects (up to 3 games every 20 seconds); the app then grades them. Records with no bookmaker line are deleted permanently by the no-line purge. Nothing is invented for games the feeds never cover.</div>';
return sec("settleCoverage", "Settlement coverage (waiting games)", body, "Nothing is waiting for settlement.");
}
