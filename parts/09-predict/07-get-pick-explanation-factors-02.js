/* PART of index.html. */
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
