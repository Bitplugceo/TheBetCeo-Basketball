/* PART of index.html. */
function applyBBMarketGate(picks, rawMarketInputs, league, parsed) {
if (!Array.isArray(picks)) return picks;
picks.forEach(p => {
try {
if (!p || !p.marketKey || p.pick === "NO PLAY" || (p.pick === "—" || p.pick === "NaN")) return;
const originalCandidatePick = p.pick;
if (bbLast5ApplyGate(p, rawMarketInputs)) {
if (p.pick === "NO PLAY" || p.noPlay === true) {
p.blockedPick = p.blockedPick || originalCandidatePick;
p.marketIntegrityExpected = true;
p.marketIntegrity = {
status: "BLOCK",
side: String(originalCandidatePick || "").toUpperCase().startsWith("UNDER") ? "UNDER" : String(originalCandidatePick || "").toUpperCase().startsWith("OVER") ? "OVER" : "QUALIFICATION",
signals: [ {
id: "QUALIFICATION",
level: "BLOCK",
note: String(p.noPlayReason || p.whyPick || "Mandatory qualification gate blocked this candidate.")
} ],
baitAligned: false
};
}
return;
}
 /* also a pick that was checked before */
const mk = String(p.marketKey).toLowerCase();
p.marketIntegrityExpected = true;
const _volCapRaw = getParam("maxVolRatioOver", league, mk);
const _volCap = bbStrictFinite(_volCapRaw) ? Number(_volCapRaw) : 1.5;
const VOL_CAP = {
OVER: _volCap,
UNDER: _volCap
};
const txt = String(p.pick || "").toUpperCase();
const side = txt.startsWith("UNDER") ? "UNDER" : txt.startsWith("OVER") ? "OVER" : "";
if (!side) {
if (mk === "winner" || mk === "handicap") {
const _mktLabel = mk === "winner" ? "winner" : "handicap";
const wsig = [];
if (!bbStrictFinite(p.volatility) || !bbStrictFinite(p.volLimit) || Number(p.volLimit) <= 0) {
wsig.push({
id: "VOL",
level: "INFO",
note: _mktLabel + " volatility unavailable; missing values were not coerced to zero"
});
} else {
const wvr = Number(p.volatility) / Number(p.volLimit);
const wcap = Number(getParam("maxVolRatioOver", league, mk)) || 1.5;
if (bbStrictFinite(wvr) && wvr > wcap) wsig.push({
id: "VOL",
level: "BLOCK",
note: _mktLabel + " volatility ratio " + wvr.toFixed(2) + " > cap " + wcap
});
}
const wstatus = wsig.some(x => x.level === "BLOCK") ? "BLOCK" : "CLEAR";
p.marketIntegrity = {
status: wstatus,
side: mk.toUpperCase(),
signals: wsig,
baitAligned: false
};
if (wstatus === "BLOCK") {
const _why = mk.toUpperCase() + " VOL BLOCK: " + wsig.filter(x => x.level === "BLOCK").map(x => x.note).join("; ");
let _mi = null;
try { _mi = typeof bbLast5EvaluateMargin === "function" ? bbLast5EvaluateMargin(p, mk) : null; } catch (_miErr) {}
p.blockedPick = p.pick;
forcePickNoPlayWithNote(p, _why);
try {
const _team = _mi && _mi.info && _mi.info.pickTeam, _side = _team && typeof bbLast5ShadowMarginSide === "function" ? bbLast5ShadowMarginSide(_team) : "";
const _line = _team ? (_team === "A" ? 1 : -1) * Number(_mi.info.line || 0) : NaN;
if (_side && bbStrictFinite(_line) && typeof bbShadowLog === "function") bbShadowLog({
ts: Date.now(),
eventId: (typeof getCurrentFixtureMeta === "function" ? (getCurrentFixtureMeta() || {}).eventId : null) || null,
league: league,
marketKey: mk,
side: _side,
line: _line,
proj: p.proj,
reason: _why,
roleA: (typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "") || "",
pickTeam: _team,
marketIntegrity: p.marketIntegrity || null,
noPlayReason: p.noPlayReason || _why
});
} catch (_shadowVolErr) {}
}
}
return;
}
const L = Number(p.line);
const sig = [];
let blocks = 0;
let warns = 0;
let baitAligned = false;
