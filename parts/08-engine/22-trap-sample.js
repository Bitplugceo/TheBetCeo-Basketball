/* PART of index.html. */
function bbTrapSample(mk, parsed) {
try {
const root = (typeof AppState !== "undefined" ? AppState.context?.data : null) || null;
if (!root) return null;
const single = series => {
const src = Array.isArray(series) ? series : [];
const vals = [];
for (let i = 0; i < src.length; i++) {
const v = bbStrictFinite(src[i]) ? Number(src[i]) : NaN;
if (Number.isFinite(v) && v >= 0) vals.push(v);
}
return vals.slice(0, BB_LIVE_FORM_WINDOW);
};
const pair = (sc, al) => {
if (!Array.isArray(sc) || !Array.isArray(al) || !sc.length || sc.length !== al.length) return [];
const vals = [];
const _d = Array.isArray(sc.__bbDates) && sc.__bbDates.length === sc.length ? sc.__bbDates : null;
const dts = [];
for (let i = 0; i < sc.length; i++) {
const s = bbStrictFinite(sc[i]) ? Number(sc[i]) : NaN, a2 = bbStrictFinite(al[i]) ? Number(al[i]) : NaN;
const v = s + a2;
if (Number.isFinite(v) && v >= 0) {
vals.push(v);
dts.push(_d ? String(_d[i]).slice(0, 10) + "|" + Math.min(s, a2) + "|" + Math.max(s, a2) : null);
}
}
const _out = vals;
_out.__bbDayKeys = dts;
return _out;
};
const join = (a, b) => {
const ka = new Set((a.__bbDayKeys || []).map((d, i) => d ? d + "|" + a[i] : null).filter(Boolean));
const bv = [];
for (let i = 0; i < b.length; i++) {
const d = b.__bbDayKeys && b.__bbDayKeys[i];
if (d && ka.has(d + "|" + b[i])) continue;
bv.push(b[i]);
}
return a.concat(bv);
};
const fcc = x => filterSeriesForCurrentCompetition(x, root);
const periodTotal = (side, period) => {
if (typeof getManualSeries !== "function" || typeof getManualAllowedSeries !== "function") return [];
const _scRaw = getManualSeries(side, period, parsed || null, root), _alRaw = getManualAllowedSeries(side, period, parsed || null, root, root?.league || root?.leagueKey || "");
if (Array.isArray(_scRaw && _scRaw.__bbDates) && Array.isArray(_alRaw && _alRaw.__bbDates) && (_scRaw.__bbDates.length !== _alRaw.__bbDates.length || _scRaw.__bbDates.some((d, i) => String(d) !== String(_alRaw.__bbDates[i])))) return [];
const _whole = x => Array.isArray(x) && Array.isArray(_scRaw) && Array.isArray(_alRaw) && _scRaw.length === _alRaw.length ? Object.assign(x.map((v, i) => bbStrictFinite(_scRaw[i]) && Number(_scRaw[i]) >= 0 && bbStrictFinite(_alRaw[i]) && Number(_alRaw[i]) >= 0 ? v : null), { __bbCompetitionTags: Array.isArray(_scRaw.__bbCompetitionTags) && Array.isArray(_alRaw.__bbCompetitionTags) ? x.__bbCompetitionTags.map((t, i) => { const a = _scRaw.__bbCompetitionTags[i], b = _alRaw.__bbCompetitionTags[i], id = z => z && (z.competitionId ?? z.competitionID ?? z.competition_id ?? z.tournamentId ?? z.uniqueTournamentId); return a && b && String(id(a)) === String(id(b)) ? t : null; }) : x.__bbCompetitionTags, __bbDates: x.__bbDates, __bbManualSource: x.__bbManualSource }) : x;
return pair(fcc(_whole(_scRaw)), fcc(_whole(_alRaw)));
};
if (typeof getManualSeries !== "function") return [];
if (mk === "team_a") return single(fcc(getManualSeries("A", "ft", parsed || null, root)));
if (mk === "team_b") return single(fcc(getManualSeries("B", "ft", parsed || null, root)));
if (mk === "h1_team_a") return single(fcc(getManualSeries("A", "h1", parsed || null, root, root?.league || root?.leagueKey || "")));
if (mk === "h1_team_b") return single(fcc(getManualSeries("B", "h1", parsed || null, root, root?.league || root?.leagueKey || "")));
if (mk === "ft" || mk === "h1" || mk === "h2") {
let _pa, _pb;
if (mk === "h2") {
const rawTotal = (side, period) => {
const lg = root?.league || root?.leagueKey || "";
const sc = getManualSeries(side, period, parsed || null, root, lg);
const al = getManualAllowedSeries(side, period, parsed || null, root, lg);
if (!Array.isArray(sc) || !Array.isArray(al) || sc.length !== al.length) return null;
const sd = Array.isArray(sc.__bbDates) && sc.__bbDates.length === sc.length ? sc.__bbDates : null;
const ad = Array.isArray(al.__bbDates) && al.__bbDates.length === al.length ? al.__bbDates : null;
if (sd && ad && sd.some((d, i) => String(d) !== String(ad[i]))) return null;
const dates = sd || ad;
const current = typeof getCurrentCompetitionIdentity === "function" ? getCurrentCompetitionIdentity(lg, root) : null;
const scTags = Array.isArray(sc.__bbCompetitionTags) && sc.__bbCompetitionTags.length === sc.length ? sc.__bbCompetitionTags : null;
const alTags = Array.isArray(al.__bbCompetitionTags) && al.__bbCompetitionTags.length === al.length ? al.__bbCompetitionTags : null;
const bothManual = sc.__bbManualSource === true && al.__bbManualSource === true;
const canVerify = bothManual || !!(current && current.competitionId && scTags && alTags);
const out = sc.map((x, i) => {
if (!canVerify) return NaN;
if (!bothManual) {
if (!scTags[i] || !alTags[i]) return NaN;
const scId = scTags[i].competitionId ?? scTags[i].competitionID ?? scTags[i].competition_id ?? scTags[i].tournamentId ?? scTags[i].uniqueTournamentId ?? null;
const alId = alTags[i].competitionId ?? alTags[i].competitionID ?? alTags[i].competition_id ?? alTags[i].tournamentId ?? alTags[i].uniqueTournamentId ?? null;
if (scId == null || alId == null || String(scId) !== String(current.competitionId) || String(alId) !== String(current.competitionId)) return NaN;
if (current.seasonType != null && (bbCoerceSeasonType(scTags[i].seasonType) != null && bbCoerceSeasonType(scTags[i].seasonType) !== Number(current.seasonType) || bbCoerceSeasonType(alTags[i].seasonType) != null && bbCoerceSeasonType(alTags[i].seasonType) !== Number(current.seasonType))) return NaN;
if (String(scId) !== String(alId)) return NaN;
}
const a = bbStrictFinite(x) ? Number(x) : NaN, b = bbStrictFinite(al[i]) ? Number(al[i]) : NaN;
return Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0 ? a + b : NaN;
});
if (dates) out.__bbDates = dates.slice();
return out;
};
const h2Of = side => {
const full = rawTotal(side, "ft"), half = rawTotal(side, "h1");
if (!full || !half || full.length !== half.length) return [];
const fd = Array.isArray(full.__bbDates) ? full.__bbDates : null, hd = Array.isArray(half.__bbDates) ? half.__bbDates : null;
if (fd && hd && fd.some((d, i) => String(d) !== String(hd[i]))) return [];
const dates = fd || hd, vals = [], dts = [];
for (let i = 0; i < full.length && vals.length < BB_LIVE_FORM_WINDOW; i++) {
const f = full[i], h = half[i];
if (!Number.isFinite(f) || !Number.isFinite(h) || h > f) continue;
const v = f - h;
if (v < 0) continue;
vals.push(v);
dts.push(dates ? String(dates[i]).slice(0, 10) : null);
}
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
