/* PART of index.html. */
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
