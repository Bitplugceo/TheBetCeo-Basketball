/* PART of index.html. */
/* LOCKED INPUT bbAutoApplyEvent: owner order, do not change. */
function bbAutoApplyEvent(r, league, engA, engB) {
const out = {
filled: [],
kept: [],
skipped: [],
missing: [],
inventory: null
};
const data = r.data, markets = data.markets || [];
out.inventory = bbAutoInventory(markets);
const quoteFetchedAt = Number(data._bbFetchedAt) || 0;
const quoteAgeKnown = data._quoteAgeMs != null && Number.isFinite(Number(data._quoteAgeMs));
const quoteAgeMs = Number(data._quoteAgeMs || 0) + Math.max(0, Date.now() - quoteFetchedAt);
/* the lines of the three bookmakers carry their own time: they count for 90 minutes */
const _isSnap = data._bbProvider === "sportybet-snapshot" || data._bbProvider === "three-books";
if (_isSnap ? (!quoteFetchedAt || !quoteAgeKnown || quoteAgeMs > 90 * 60000) : (r.stale === true || data._quoteStale === true || !quoteFetchedAt || !quoteAgeKnown || quoteAgeMs > 60000)) {
out.skipped.push("STALE_OR_EXPIRED_QUOTE");
return out;
}
if (_isSnap) { out.snapAgeMin = Math.max(0, Math.round(quoteAgeMs / 60000)); out.lead = data._bbLead || "SportyBet"; out.confirm = data._bbConfirm || null; }
window.__bbAutoFillMeta = window.__bbAutoFillMeta || {};
const put = function(id, text) {
const el = document.getElementById(id);
if (!el || el.disabled || el.readOnly) return;
if (String(el.value || "").trim()) {
if (out.kept.indexOf(id) < 0) out.kept.push(id);
return;
}
el.value = text;
try {
el.dispatchEvent(new Event("input", {
bubbles: true
}));
el.dispatchEvent(new Event("change", {
bubbles: true
}));
} catch (_ev) {}
try {
el.dataset.bbAutoFill = "sportybet";
window.__bbAutoFillMeta[id] = {
source: "sportybet",
at: Date.now()
};
} catch (_m) {}
out.filled.push(id);
};
const parsed = bbSportyParseEvent(data);
if (r.swapped) bbSportySwapParsedTeamFields(parsed);
out.skipped = bbSportyQxSanity(parsed) || [];
try {
const inv = {};
Object.keys(parsed || {}).forEach(function(name) {
const it = parsed[name], f = it && it.field, q = it && it.r;
if (!f || !q) return;
if (q.estimated === true || bbSportyIsEstimatedMarket(q)) return;
const ln = Number(q.line);
if (!Number.isFinite(ln) || !(ln > 0)) return;
var _canonQ = typeof bbCanonMarketId === "function" ? bbCanonMarketId(q.mid, q.specifier) : { id: String(q.mid == null ? "" : q.mid), spec: bbCanonSpec(q.specifier) };
inv[String(f[1])] = {
line: ln,
marketId: _canonQ.id,
specifier: _canonQ.spec,
sporty: false,
sportyMarket: false,
sportyStale: false
};
var _own = markets.find(function(m) { return m && bbCanonMarketId(m.id, m.specifier).id === _canonQ.id && bbCanonMarketId(m.id, m.specifier).spec === _canonQ.spec; });
var _box = _canonQ.spec.replace(/total=-?[\d.]+/, "total=*");
inv[String(f[1])].sportyMarket = markets.some(function(m) { return m && bbCanonMarketId(m.id, m.specifier).id === _canonQ.id && m.sportyMarket === true && bbCanonMarketId(m.id, m.specifier).spec.replace(/total=-?[\d.]+/, "total=*") === _box; });
inv[String(f[1])].sportyStale = !inv[String(f[1])].sportyMarket && markets.some(function(m) { return m && bbCanonMarketId(m.id, m.specifier).id === _canonQ.id && m.sportyStale === true; });
if (_own) { inv[String(f[1])].sporty = _own.sporty === true; if (_own.book) { inv[String(f[1])].book = _own.book; inv[String(f[1])].quoteAt = Number(_own.at) || 0; } }
try { inv[String(f[1])].ladder = bbBufferLadderOf(markets, q); } catch (_lad) {}
});
const _stashEventId = bbALNormCbEventId(r.eventId || r.event && r.event.eventId || data.eventId);
if (Object.keys(inv).length && _stashEventId) {
window.__bbLineStash = window.__bbLineStash || {};
let _stashFixture = "";
try {
const _fsx = document.getElementById("fixtureSelect");
_stashFixture = String(_fsx && _fsx.value || "");
} catch (_fx) {}
window.__bbLineStash[bbALStashKey(league, _stashEventId, engA, engB)] = {
at: Date.now(),
eventId: _stashEventId,
fixture: _stashFixture,
league: String(league || ""),
teamA: String(engA || ""),
teamB: String(engB || ""),
provider: String(data && data._bbProvider || ""),
sbEventId: String(data && (data.sbEventId || data.__sb) || ""),
lines: inv,
prices: [],
more: Array.isArray(data.more) ? data.more : [],
hcp: bbHcpPrices(markets, data, r.swapped),
hcpFrom: markets.find(function(m) { return m && String(m.id) === "223" && !!m.book && (m.cbMain === true || Number(m.favourite) === 1); }) || markets.find(function(m) { return m && String(m.id) === "223" && !!m.book; }) || null,
swapped: r.swapped === true
};
/* odds deleted: no extra prices */
try {
const _fsv = document.getElementById("fixtureSelect");
window.__bbSportyVerifiedEvent = {
eventId: _stashEventId,
fixture: String(_fsv && _fsv.value || ""),
league: String(league || ""),
at: Date.now()
};
