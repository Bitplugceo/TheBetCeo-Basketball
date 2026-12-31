/* PART of index.html. */
const m = bbSportyMatchEvent(pool, o.engA, o.engB, o.startMs || null, {
srMatchId: sr,
league: o.league
});
if (m && !m.ambiguous && m.score >= .9 && m.event && m.event.eventId) {
if (!_stillSelected()) return _superseded();
const res = await bbSportyFetchEvent(m.event, m.memKey);
if (!_stillSelected()) return _superseded();
const v = verify(res, "cache", m.event.eventId);
if (v) return v;
}
}
} catch (e) {
if (e && e.bbRequestSuperseded || !_stillSelected()) return _superseded();
if (e && (e.bbRateLimited || e.bbMarketsUnavailable)) return {
ok: false,
reason: String(e.message || "line fetch failed").slice(0, 140)
};
}
if (!_stillSelected()) return _superseded();
let r = null;
try {
r = await bbSportyLookup([ [ o.engA, o.engB ] ], null, o.startMs || null, {
league: o.league,
srMatchId: sr,
forceRefresh: false
});
} catch (eLk) {
if (eLk && eLk.bbRequestSuperseded || !_stillSelected()) return _superseded();
return {
ok: false,
reason: String(eLk && eLk.message || eLk || "line feed request failed").slice(0, 140)
};
}
if (!_stillSelected()) return _superseded();
if (r && r.ok && r.data) {
r.how = "list";
r.eventId = String(r.eventId || r.event && r.event.eventId || "");
return r;
}
if (r && !r.reason && lastReason) r.reason = lastReason;
return r || {
ok: false,
reason: lastReason || "no market lines returned"
};
}
/* END LOCKED INPUT */
