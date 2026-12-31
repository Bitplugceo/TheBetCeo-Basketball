/* PART of index.html. */
var _qaTeam = _qtPair.a[_qIndex], _qbTeam = _qtPair.b[_qIndex];
v = isA ? _qaTeam : _qbTeam;
} else if (kind === "2h") {
var _aH2 = NaN, _bH2 = NaN;
if (Array.isArray(e.aQ) && Array.isArray(e.bQ) && e.aQ.length >= 4 && e.bQ.length >= 4) {
var _qa = e.aQ.slice(0, 4).map(Number), _qb = e.bQ.slice(0, 4).map(Number);
if (_qa.every(function(x) {
return Number.isFinite(x) && x >= 0;
}) && _qb.every(function(x) {
return Number.isFinite(x) && x >= 0;
}) && bbStrictFinite(e.aFT) && bbStrictFinite(e.bFT) && Math.abs(_qa.reduce(function(z, x) {
return z + x;
}, 0) - Number(e.aFT)) < .5 && Math.abs(_qb.reduce(function(z, x) {
return z + x;
}, 0) - Number(e.bFT)) < .5) {
_aH2 = _qa[2] + _qa[3];
_bH2 = _qb[2] + _qb[3];
}
}
if (!Number.isFinite(_aH2) || !Number.isFinite(_bH2)) {
if (bbStrictFinite(e.aH2) && bbStrictFinite(e.bH2) && Number(e.aH2) >= 0 && Number(e.bH2) >= 0) {
_aH2 = Number(e.aH2);
_bH2 = Number(e.bH2);
}
}
if (!Number.isFinite(_aH2) || !Number.isFinite(_bH2)) continue;
v = isA ? _aH2 : isB ? _bH2 : _aH2 + _bH2;
} else {
if (kind === "h" && !e.hasH1) continue;
var a = kind === "h" ? e.aH1 : e.aFT, b = kind === "h" ? e.bH1 : e.bFT;
if (!bbStrictFinite(a) || !bbStrictFinite(b)) continue;
v = isA ? Number(a) : isB ? Number(b) : Number(a) + Number(b);
}
if (!bbStrictFinite(v) || Number(v) < 0) continue;
out.push({
fixtureId: String(e.id),
timestamp: latest[j].timestamp,
value: Number(v)
});
}
return out;
} catch (_eH2H) {
return null;
}
}
