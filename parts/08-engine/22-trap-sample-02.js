/* PART of index.html. */
const out = vals;
out.__bbDayKeys = dts;
if (dates) out.__bbDates = dts.slice();
return out;
};
_pa = h2Of("A");
_pb = h2Of("B");
} else {
_pa = periodTotal("A", mk);
_pb = periodTotal("B", mk);
}
const _o = join(_pa, _pb);
_o.__bbPerTeam = {
A: Array.from(_pa).slice(0, BB_LIVE_FORM_WINDOW),
B: Array.from(_pb).slice(0, BB_LIVE_FORM_WINDOW)
};
return _o;
}
if (mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk)) return bbQxTrapSample(mk, typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(null, root) : null);
} catch (_e) {}
return null;
}
function bbUnderEdgeFactor(_league, _marketKey) {
return 1;
}
function bbShadowLog(entry) {
try {
let arr = JSON.parse(localStorage.getItem("BB_SHADOW_BLOCKED") || "[]");
if (!Array.isArray(arr)) arr = [];
if (!entry.ts) entry = Object.assign({}, entry, { ts: Date.now() });
const key = e => [ e.eventId || "noid:" + (e.league || "") + ":" + (e.roleA || "") + ":" + new Date(e.ts || 0).toISOString().slice(0, 10), e.marketKey, e.side, e.line, e.pickTeam || "", e.roleA || "" ].join("|");
const k = key(Object.assign({}, entry, {
ts: entry.ts || Date.now()
}));
const i = arr.findIndex(e => !e.result && key(e) === k);
if (i >= 0) arr[i] = entry; else arr.push(entry);
let out = arr.slice(-1e3);
try {
localStorage.setItem("BB_SHADOW_BLOCKED", JSON.stringify(out));
} catch (_q) {
out = out.slice(-300);
localStorage.setItem("BB_SHADOW_BLOCKED", JSON.stringify(out));
}
} catch (_e) {}
}
