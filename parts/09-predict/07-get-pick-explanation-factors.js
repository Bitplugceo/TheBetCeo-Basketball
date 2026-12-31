/* PART of index.html. */
function getPickExplanationFactors(p, isLock) {
const factors = [];
if (!p) return factors;
const _n = v => bbStrictFinite(v) ? Number(v) : NaN;
const isNoPlayRow = !p.pick || p.pick === "NO PLAY" || p.pick === "NaN";
if (isNoPlayRow) {
factors.push(humanizeNoPlayReason(p));
const _projVal = _n(p.proj != null ? p.proj : p.projection);
const _edgeVal = bbStrictFinite(p.edge) ? Number(p.edge) : _n(p.displayEdge);
const _lineVal = bbStrictFinite(p.line) ? Number(p.line) : _n(p.displayLineUsed);
const _otAdj = bbStrictFinite(p.otAllowanceUsed) ? Number(p.otAllowanceUsed) : 0;
const _hasOtAdj = Math.abs(_otAdj) > 1e-9 && bbStrictFinite(p.rawEdge);
const _baseEdge = _hasOtAdj ? Number(p.rawEdge) : NaN;
const _fmtSigned = v => (v > 0 ? "+" : "") + Number(v).toFixed(2);
const bits = [];
if (Number.isFinite(_projVal)) bits.push((_hasOtAdj ? "Regulation projection " : "Projection ") + (_projVal > 0 && String(p.marketKey || "") === "winner" ? "+" : "") + Number(_projVal).toFixed(1));
if (_hasOtAdj && Number.isFinite(_baseEdge)) {
bits.push("Base edge " + _fmtSigned(_baseEdge));
bits.push("OT allowance " + _fmtSigned(_otAdj));
if (Number.isFinite(_edgeVal)) bits.push("Effective edge " + _fmtSigned(_edgeVal));
} else if (Number.isFinite(_edgeVal)) {
bits.push("Edge " + _fmtSigned(_edgeVal));
}
if (Number.isFinite(_lineVal)) bits.push("vs " + displayLine(_lineVal));
let _need = NaN;
try {
_need = Number(getDisplayedEdgeThreshold(p));
} catch (_th) {
_need = NaN;
}
if (Number.isFinite(_need)) bits.push("needed " + _need.toFixed(2));
if (bits.length) factors.push(bits.join("  ·  "));
} else {
const edgeVal = bbStrictFinite(p.edge) ? Number(p.edge) : _n(p.displayEdge);
const lineVal = bbStrictFinite(p.line) ? Number(p.line) : _n(p.displayLineUsed);
let _needPlay = NaN;
try {
_needPlay = Number(getDisplayedEdgeThreshold(p));
} catch (_thp) {
_needPlay = NaN;
}
const _mkLower = String(p.marketKey || "").toLowerCase();
const _projVal = _n(p.marginProjection != null && (_mkLower === "winner" || _mkLower === "handicap") ? p.marginProjection : p.proj != null ? p.proj : p.projection);
if (Number.isFinite(edgeVal)) {
const _isMargin = _mkLower === "winner";
const _edgeTxt = _isMargin || !(Number.isFinite(lineVal) && lineVal > 0) ? (edgeVal > 0 ? "+" : "") + edgeVal.toFixed(1) : formatEdge(edgeVal, lineVal);
const _mult = Number.isFinite(_needPlay) && _needPlay > 0 ? " (" + (Math.abs(edgeVal) / _needPlay).toFixed(1) + "x)" : "";
const _projBits = [];
if (Number.isFinite(_projVal) && !_isMargin) _projBits.push("Projection " + (_projVal > 0 && _mkLower === "handicap" ? "+" : "") + Number(_projVal).toFixed(1));
if (Number.isFinite(lineVal) && lineVal > 0) _projBits.push("line " + displayLine(lineVal));
_projBits.push("Edge " + _edgeTxt + " pts vs needed " + (Number.isFinite(_needPlay) && _needPlay > 0 ? _needPlay.toFixed(1) : "NaN") + _mult);
factors.push(_projBits.join("  ·  ") + ".");
}
}
factors.push(bbWhyPickFormH2HFactor(p));
const _grade = typeof bbCanonicalPredictionGrade === "function" ? bbCanonicalPredictionGrade(p) : bbNormalizeGradeLabel(p.confidence || p.confidenceGrade || "");
const _gradeReason = {
A: "Grade A: very large edge compared with how much this market normally swings.",
B: "Grade B: solid edge compared with how much this market normally swings.",
C: "Grade C: a smaller edge than A or B, but still a playable pick (grades A to C all pass)."
}[_grade];
if (_gradeReason && !isNoPlayRow) factors.push(_gradeReason);
return factors;
}
/* the tiny line under a pick that moved: the line it was published with */
function bbLineNoteHtml(p) { return window.bbOnePick ? window.bbOnePick.html(p) : ""; }
/* Design: "Why this pick" shows only the grade, the H2H check, projection vs edge, and Required. */
function bbShortWhyFactors(p, isLock, nameA, nameB) {
if (!p) return [];
const noPlay = !p.pick || p.pick === "NO PLAY" || p.pick === "NaN", more = [];
const g = typeof bbCanonicalPredictionGrade === "function" ? bbCanonicalPredictionGrade(p) : bbNormalizeGradeLabel(p.confidence || p.confidenceGrade || "");
let why1 = ""; if (noPlay) { try { why1 = String(typeof humanizeNoPlayReason === "function" ? humanizeNoPlayReason(p) : ""); } catch (_hr) { why1 = ""; } }
const st = p.lastFive, h = st && st.h2h;
const mk = String(p.marketKey || "").toLowerCase(), side = MoreMarkets.has(mk) && MoreMarkets.def(mk).kind === "hcp", sided = mk === "winner" || mk === "handicap" || side, A = nameA && (nameA !== "—" && nameA !== "NaN") ? nameA : "Team A", B = nameB && (nameB !== "—" && nameB !== "NaN") ? nameB : "Team B";
const proj = Number(p.marginProjection != null && sided ? p.marginProjection : p.proj != null ? p.proj : p.projection);
const line = bbStrictFinite(p.line) ? Number(p.line) : bbStrictFinite(p.displayLineUsed) ? Number(p.displayLineUsed) : NaN;
const edge = bbStrictFinite(p.edge) ? Number(p.edge) : bbStrictFinite(p.displayEdge) ? Number(p.displayEdge) : NaN;
let need = NaN; try { need = Number(getDisplayedEdgeThreshold(p)); } catch (_n) { need = NaN; }
const raw = String(p.pick || "").trim(), away = /^(AWAY|TEAM B)\b/i.test(raw) || noPlay && edge < 0;
try {
const _ev = window.bbOnePick && window.__bbShadowRun !== true && typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {}, _ids = [ _ev.eventId, _ev.sportyEventId, document.getElementById("fixtureSelect")?.value ].filter(Boolean);
const _ln = _ids.length ? window.bbOnePick.boxLine(Object.assign({}, p, { effectiveThreshold: Number.isFinite(need) && need > 0 ? need : null }), _ids) : "";
if (_ln) more.push(_ln);
} catch (_le) {}
const chance = bbStrictFinite(p.winProbability) ? Number(bbConditionalWinProbability(p.winProbability, bbStrictFinite(p.pushProbability) ? p.pushProbability : 0)) : null;
if (!noPlay && p.bbCentreOn === true && bbStrictFinite(p.bbChanceLow) && bbStrictFinite(p.bbChanceHigh)) more.push("The chance lies between " + Math.round(100 * p.bbChanceLow) + "% and " + Math.round(100 * p.bbChanceHigh) + "%.");
return TableView.why({ lockWhy: isLock ? p.lockWhy : "", grade: noPlay ? "" : g || "NaN", noPlay: why1, chance: chance,
h2h: h && Number(h.used) > 0 ? { hits: h.hits, used: h.used, need: h.requiredHits, result: h.status === "FAIL" ? "failed" : h.status === "PASS" ? "passed" : "too few, the form decides alone" } : "NONE", form: st && st.form,
projection: sided ? TableView.margin(proj, A, B) : TableView.num(proj), line: !Number.isFinite(line) ? "" : mk === "handicap" || side ? TableView.hcpPick(away ? "away" : "home", A, B, line) : String(displayLine(line)),
edge: TableView.edge(edge, need), unit: " pts", required: Number.isFinite(need) && need > 0 ? "edge " + TableView.edge(need, edge).slice(1) + " pts" : "", more: more });
}
function buildPickExplanationDetails(p, isLock, nameA, nameB) {
const wrap = document.createElement("details");
wrap.className = "why-pick-details";
const summary = document.createElement("summary");
summary.textContent = !p || !p.pick || p.pick === "NO PLAY" || p.pick === "NaN" ? "ℹ️ Why NO PLAY" : "ℹ️ Why this pick";
wrap.appendChild(summary);
const body = document.createElement("div");
body.className = "why-pick-body";
const factors = getPickExplanationFactors(p, isLock);
try {
p.copyLog = factors.slice();
} catch (_cl) {}
let _allFactors = factors;
try { const _short = bbShortWhyFactors(p, isLock, nameA, nameB); if (_short.length) _allFactors = _short; } catch (_sw) {}
if (!_allFactors.length) {
body.innerHTML = `<div class="why-pick-note">No additional factor detail available for this pick.</div>`;
} else {
body.innerHTML = `<ul class="why-pick-list">${_allFactors.map(f => `<li>${safeText(f)}</li>`).join("")}</ul>`;
}
wrap.appendChild(body);
return wrap;
}
function getConfidenceClass(conf) {
const grade = typeof bbNormalizeGradeLabel === "function" ? bbNormalizeGradeLabel(conf) : String(conf || "").trim().toUpperCase();
if (grade === "A") return "conf-a";
if (grade === "B") return "conf-b";
if (grade === "C") return "conf-c";
return "conf-none";
}
function formatEdge(edge, line) {
if (!bbStrictFinite(edge) || !bbStrictFinite(line) || line <= 0) return "NaN";
const edgeValue = Number(edge);
return (edgeValue > 0 ? "+" : "") + edgeValue.toFixed(2);
}
var BB_MARKET_KEYS = [ "ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4", "w_ou", "handicap", "winner" ].concat(MoreMarkets.LIST.map(function(d) { return d.k; }));
