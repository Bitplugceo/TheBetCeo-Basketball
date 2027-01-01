/* PART of index.html. */
/* LOCKED INPUT bbSportyFetchEvent: owner order, do not change. */
async function bbSportyFetchEvent(ev, memKey, fetchOpts) {
var base = bbWorkerBase();
var eventKey = String(ev && ev.eventId || "").trim();
if (!eventKey) throw new Error("Line feed event identity is missing; no detail request was sent");
var _fresh = !!(fetchOpts && fetchOpts.fresh);
var cached = _bbSpEventCache[eventKey], inflight = _bbSpEventInflight[eventKey], task;
if (inflight && !_fresh) {
task = inflight;
} else if (!_fresh && cached && Date.now() - Number(cached.at || 0) < BB_SP_EVENT_TTL && cached.js) {
task = Promise.resolve(cached.js);
} else {
var _order = window.__bbSpEventOrder = (Number(window.__bbSpEventOrder) || 0) + 1;
task = async function() {
var envelope = await bbSportyJson(base + "/sporty/event?id=" + encodeURIComponent(eventKey) + (_fresh ? "&fresh=1" : ""), {
tries: 1,
timeout: 15e3,
callSite: "bbSportyFetchEvent"
});
var _evFlags = bbSportyEventFlags(envelope);
if (_evFlags.unavailable) {
var _uaErr = new Error(BB_SPORTY_RATE_LIMIT_MSG);
_uaErr.bbMarketsUnavailable = true;
throw _uaErr;
}
if (!envelope || !envelope.data || typeof envelope.data !== "object") {
throw new Error("Line feed event detail did not contain a readable data object; no retry was made");
}
if (!Array.isArray(envelope.data.markets)) {
throw new Error("Line feed event detail was read, but its markets array was missing or invalid; no retry was made");
}
var fetchedAt = Date.now();
if (!(_bbSpEventCache[eventKey] && Number(_bbSpEventCache[eventKey].order) > _order)) bbSpEventStore(eventKey, {
at: fetchedAt,
js: envelope,
order: _order
});
return envelope;
}();
_bbSpEventInflight[eventKey] = task;
}
try {
var envelopeResult = await task;
try {
var mem = {}; try { mem = JSON.parse(localStorage.getItem("BB_SPORTY_MATCHES") || "{}"); } catch (_m) {}
if (!mem || typeof mem !== "object" || Array.isArray(mem)) mem = {};
mem[memKey] = {
home: ev.homeTeamId,
away: ev.awayTeamId,
eventId: eventKey,
at: Date.now()
};
var _mk = Object.keys(mem);
if (_mk.length > 500) _mk.sort(function(a, b) { return (Number(mem[a] && mem[a].at) || 0) - (Number(mem[b] && mem[b].at) || 0); }).slice(0, _mk.length - 500).forEach(function(k) { delete mem[k]; });
localStorage.setItem("BB_SPORTY_MATCHES", JSON.stringify(mem));
} catch (_e) {}
var cachedResult = _bbSpEventCache[eventKey];
var fetchedAt = Number(cachedResult && cachedResult.at) || Date.now();
var markets = envelopeResult.data.markets.filter(function(m) {
return !bbSportyIsEstimatedMarket(m);
}).map(function(m) {
return {
id: m && m.id,
specifier: m && m.specifier,
status: m && m.status,
desc: m && (m.desc || m.name || m.description) || "",
book: m && m.book || "",
at: Number(m && m.at) || 0,
sporty: m.sporty === true,
sportyMarket: m.sportyMarket === true,
sportyStale: m.sportyStale === true,
favourite: m.favourite,
cbMain: m.cbMain === true,
outcomes: bbSportyCompactOutcomes(m)
};
});
var _okFlags = bbSportyEventFlags(envelopeResult);
var _qaRaw = envelopeResult.quoteAgeMs;
var _qa = _qaRaw == null || _qaRaw === "" ? NaN : Number(_qaRaw);
var _quoteAgeKnown = Number.isFinite(_qa) && _qa >= 0 ? _qa : null;
return {
ok: true,
event: ev,
quoteAgeMs: _quoteAgeKnown,
stale: _okFlags.stale,
marketsPartial: _okFlags.partial,
source: _okFlags.source,
marketsUnavailable: false,
marketCount: markets.length,
data: {
homeTeamName: envelopeResult.data.homeTeamName || ev.homeTeamName || "",
awayTeamName: envelopeResult.data.awayTeamName || ev.awayTeamName || "",
estimateStartTime: envelopeResult.data.estimateStartTime || ev.estimateStartTime || null,
status: envelopeResult.data.status || envelopeResult.data.matchStatus || envelopeResult.data.statusName || "",
markets: markets,
/* the markets without a box of their own: their lines and prices, as the server sends them */
more: Array.isArray(envelopeResult.data.more) ? envelopeResult.data.more : [],
_bbFetchedAt: fetchedAt,
_quoteStale: _okFlags.stale === true,
_quoteAgeMs: _quoteAgeKnown,
_bbProvider: String(envelopeResult.provider || ""),
_bbLead: String(envelopeResult.lead || ""),
_bbConfirm: envelopeResult.confirm || null
}
};
