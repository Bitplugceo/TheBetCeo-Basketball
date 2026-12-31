/* PART of index.html. */
function getDisplayedEdgeThreshold(p) {
if (!p) return NaN;
if (p.effectiveThreshold != null) {
const propagated = Number(p.effectiveThreshold);
if (Number.isFinite(propagated) && propagated > 0) return propagated;
}
const league = p.league || document.getElementById("leagueSelect")?.value || "";
const base = Number(getLeagueEdgePointThreshold(league, p.marketKey));
if (!Number.isFinite(base)) return NaN;
if (BB_MARGIN_MARKETS_FOR_DISPLAY.has(p.marketKey)) return base;
const signedEdge = bbStrictFinite(p.edge) ? Number(p.edge) : Number(p.displayEdge);
if (!Number.isFinite(signedEdge)) return base;
const eff = Number(computeEffectivePointThreshold(league, p.marketKey, signedEdge, {}).effective);
return Number.isFinite(eff) && eff > 0 ? eff : base;
}
function bbWhyPickFormH2HFactor(p) {
try {
const _mkLower = String(p.marketKey || "").toLowerCase();
const _formBits = [];
let _h2hBits = "";
const _labelA = String(p.teamAName || "Team A");
const _labelB = String(p.teamBName || "Team B");
let _fw = p.formWindowDiagnostics;
if (!(_fw && _fw.A && _fw.B && _fw.A.last5 && _fw.B.last5) && !/^(winner|handicap)$/.test(_mkLower)) {
try {
const _fwLine = Number(p.line != null ? p.line : p.displayLineUsed);
const _fwBuilt = bbLast5BuildFormWindowDiagnostics(_mkLower, _fwLine, p.pick, bbLast5FormSeries(_mkLower, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5)));
if (_fwBuilt && _fwBuilt.A && _fwBuilt.B && _fwBuilt.A.last5 && _fwBuilt.A.last5.used > 0 && _fwBuilt.B.last5 && _fwBuilt.B.last5.used > 0) _fw = _fwBuilt;
} catch (_fwBuildErr) { _fw = p.formWindowDiagnostics; }
}
const _summarize = side => {
const l5 = side && side.last5;
const used = Number(l5 && l5.used);
const mean = Number(l5 && l5.mean);
return Number.isFinite(used) && used > 0 && Number.isFinite(mean) ? "avg " + mean.toFixed(1) + " over " + used + " game" + (used === 1 ? "" : "s") : null;
};
if (_fw && _fw.A && _fw.B && _fw.A.last5 && _fw.B.last5) {
const _a = _summarize(_fw.A), _b = _summarize(_fw.B);
if (_mkLower === "team_a") { if (_a) _formBits.push(_labelA + " Last-5: " + _a); }
else if (_mkLower === "team_b") { if (_b) _formBits.push(_labelB + " Last-5: " + _b); }
else {
if (_a) _formBits.push(_labelA + " Last-5: " + _a);
if (_b) _formBits.push(_labelB + " Last-5: " + _b);
}
}
const _st = p.lastFive;
if (_st && _st.h2h && Number(_st.h2h.used) > 0 && [ _st.h2h.hits, _st.h2h.requiredHits ].every(x => bbStrictFinite(x))) {
_h2hBits = "same-market H2H " + Number(_st.h2h.hits) + "/" + Number(_st.h2h.used) + " qualifying meetings (needed " + Number(_st.h2h.requiredHits) + ", pushes excluded)" + (_st.h2h.status === "FAIL" ? " — did not qualify" : "");
} else if (p.hasH2H === true && !(_st && _st.h2h)) {
_h2hBits = "head-to-head series qualified and was blended into the projection";
} else {
_h2hBits = "no qualified head-to-head series — projection leans on recent form only";
}
if (_formBits.length) return "FORM & H2H: " + _formBits.join(" · ") + "; " + _h2hBits + ".";
return "FORM & H2H: Last-5 form series unavailable for this market; " + _h2hBits + ".";
} catch (_fwErr) {
return "FORM & H2H: unavailable for this pick.";
}
}
