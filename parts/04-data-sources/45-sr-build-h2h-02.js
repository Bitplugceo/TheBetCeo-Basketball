/* PART of index.html. */
h1B: _rA.verified && _rB.verified && h1B != null ? h1B : NaN,
h2A: _rA.verified && _rB.verified && h2A != null ? h2A : NaN,
h2B: _rA.verified && _rB.verified && h2B != null ? h2B : NaN,
qA: _rA.verified && _rB.verified && _h2hPeriods === 4 ? bbQuartersOf(sA) : null,
qB: _rA.verified && _rB.verified && _h2hPeriods === 4 ? bbQuartersOf(sB) : null
};
}).filter(g => g.regulationScoreVerified === true && Number.isFinite(g.scoreA) && Number.isFinite(g.scoreB) && g.scoreA > 0 && g.scoreB > 0).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
_diag.kept = _res.length;
const result = bbH2HAttachSelectedIds(_res, _srSelectedIds);
try {
const _cov = window.__bbSrH2HExtra, coverage = _cov && String(_cov.A) === tA && String(_cov.B) === tB ? _cov : null;
if (coverage && coverage.incomplete || bbMeetingFailed(_pool, tA, tB)) {
Object.defineProperty(result, "bbIncomplete", {
value: true,
enumerable: false,
configurable: true
});
Object.defineProperty(result, "bbFailedSeasons", {
value: (coverage && coverage.failedSeasons || []).slice(),
enumerable: false,
configurable: true
});
Object.defineProperty(result, "bbFailedRequests", {
value: (coverage && coverage.failedRequests || []).slice(),
enumerable: false,
configurable: true
});
Object.defineProperty(result, "bbTeamCoverage", {
value: Object.assign({}, coverage && coverage.teamCoverage || {}),
enumerable: false,
configurable: true
});
}
} catch (_coverageFlag) {}
return result;
}
/* END LOCKED INPUT */
var _srFormPrefetch = { key: "", at: 0 };
/* LOCKED INPUT srPrefetchFormForEvents: owner order, do not change. */
async function srPrefetchFormForEvents(events, league) {
try {
const key = String(league || "") + ":" + (events || []).map(g => g && g.id).join(",");
if (!key || (_srFormPrefetch.key === key && Date.now() - _srFormPrefetch.at < 6e5)) return;
_srFormPrefetch.key = key;
_srFormPrefetch.at = Date.now();
const seen = new Set;
const list = [];
(events || []).forEach(g => {
if (!g || !g.home || !g.away) return;
const ts = Date.parse(g.date || "");
const until = Number.isFinite(ts) && ts > Date.now() ? ts + 126e5 : 0;
const h = String(g.home.code || ""), a = String(g.away.code || "");
if (h && !seen.has(h)) { seen.add(h); list.push({ id: h, until: until }); }
if (a && !seen.has(a)) { seen.add(a); list.push({ id: a, until: until }); }
});
for (let i = 0; i < list.length; i++) {
try { await srGet("stats_team_lastx/" + list[i].id + "/5", 36e5, list[i].until); } catch (_e) {}
await new Promise(r => setTimeout(r, 400));
}
const _vs = (events || []).slice(0, 12);
for (let i = 0; i < _vs.length; i++) {
const g = _vs[i];
if (!g || !g.home || !g.away) continue;
const ts = Date.parse(g.date || "");
const until = Number.isFinite(ts) && ts > Date.now() ? ts + 126e5 : 0;
try { await srGet("stats_team_versus/" + String(g.home.code || "") + "/" + String(g.away.code || ""), 36e5, until); } catch (_e) {}
await new Promise(r => setTimeout(r, 400));
}
} catch (_e) {}
}
/* END LOCKED INPUT */
