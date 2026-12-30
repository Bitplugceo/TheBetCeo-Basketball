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
inv[String(f[1])] = {
line: ln,
marketId: String(q.mid == null ? "" : q.mid),
specifier: String(q.specifier || "")
};
var _own = markets.find(function(m) { return m && String(m.id) === String(q.mid) && String(m.specifier || "") === String(q.specifier || ""); });
if (_own && _own.book) { inv[String(f[1])].book = _own.book; inv[String(f[1])].quoteAt = Number(_own.at) || 0; }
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
prices: PriceRule.list(markets),
more: Array.isArray(data.more) ? data.more : [],
hcp: bbHcpPrices(markets, data, r.swapped),
hcpFrom: markets.find(function(m) { return m && String(m.id) === "223" && !!m.book; }) || null,
swapped: r.swapped === true
};
try { bbLoadExtraPrices(_stashEventId, data.homeTeamName, data.awayTeamName); } catch (_xp) {}
try {
const _fsv = document.getElementById("fixtureSelect");
window.__bbSportyVerifiedEvent = {
eventId: _stashEventId,
fixture: String(_fsv && _fsv.value || ""),
league: String(league || ""),
at: Date.now()
};
} catch (_ve) {}
}
} catch (_pe) {}
Object.keys(parsed || {}).forEach(function(name) {
const it = parsed[name], f = it && it.field, q = it && it.r;
if (!f || !q) return;
if (q.estimated === true || bbSportyIsEstimatedMarket(q)) return;
const line = Number(q.line);
if (!(Number.isFinite(line) && line > 0)) return;
put(f[1], String(line));
});
try {
if (typeof bbSportyFieldAllowedForLeague !== "function" || bbSportyFieldAllowedForLeague("hcpMarket", league)) {
let hv = NaN;
const hc = typeof bbSportyResolveHandicapLine === "function" ? bbSportyResolveHandicapLine(markets, data.homeTeamName, data.awayTeamName, NaN) : null;
if (hc && Number.isFinite(Number(hc.line))) {
hv = Number(hc.line);
} else {
const fb = bbAutoHandicapFallback(markets, data.homeTeamName, data.awayTeamName);
if (fb) hv = fb.line;
}
if (Number.isFinite(hv)) {
const lineA = r.swapped ? -hv : hv;
put("hcpMarket", lineA > 0 ? "+" + lineA : lineA === 0 ? "0" : String(lineA));
}
}
} catch (_h) {}
const labels = {};
BB_SPORTY_FIELDS.forEach(function(f) {
labels[f[1]] = f[2];
});
labels.hcpMarket = "FT handicap";
Object.keys(labels).forEach(function(id) {
const el = document.getElementById(id);
if (!bbAutoFieldShown(el) || String(el.value || "").trim()) return;
if (BB_AUTO_MANUAL_ONLY[id]) return;
if (typeof bbSportyFieldAllowedForLeague === "function" && !bbSportyFieldAllowedForLeague(id, league)) return;
out.missing.push(id);
});
return out;
}
/* END LOCKED INPUT */
