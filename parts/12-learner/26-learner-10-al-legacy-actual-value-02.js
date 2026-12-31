/* PART of index.html. Inside installBBAutonomousLearner, piece 10 of 26. */
function bbALGateClass(p, side, line, edge) {
const pick = String(p && (p.pick || p.displayPick || "") || "").trim().toUpperCase();
const reason = bbALReason(p).toLowerCase();
const dataSuspect = !!(p && (p.dataErrorSuspect || p.marketIntegrity?.dataErrorSuspect));
const hasLine = line != null || String(p && p.marketKey || "").toLowerCase() === "winner";
const hardFlag = dataSuspect || /implausible|data error|missing\/invalid|invalid market|no projection|probability unavailable|integrity|contradiction|feed failed|period format|not eligible|not supported|insufficient data|injur(?:y|ies)|volatility|blowout|line unavailable|unverified|market disabled|not allowed|safety|lock restricted|stale|unsupported|price gate/.test(reason);
if (!hasLine || edge == null || !side) return "INPUT_OR_SIDE_MISSING";
if (p && p.autoPaused) return "AUTO_PAUSE";
if (/margin\s*check/i.test(reason)) return "MARGIN_BLOCK";
if (pick && pick !== "NO PLAY" && pick !== "NAN" && pick !== "—") return "PLAY";
if (/^the competition's regulation duration|^probability unavailable/.test(reason)) return "SAFETY_OR_DATA_BLOCK";
if (/grade|confidence/.test(reason)) return "GRADE_BLOCK";
if (/\bform\b|form_fail|h2h|head.?to.?head/.test(reason)) return "FORM_H2H_BLOCK";
if (hardFlag) return "SAFETY_OR_DATA_BLOCK";
if (/edge|threshold|below required|did not clear|absolute margin|edge[_ -]?(low|below)|minimum edge/.test(reason)) return "THRESHOLD_BLOCK";
const usedThreshold = bbALNum(p && (p.effectiveThreshold != null ? p.effectiveThreshold : p.baseThreshold));
if (hasLine && side && edge != null && usedThreshold != null && usedThreshold > 0 && Math.abs(edge) + 1e-9 < usedThreshold) return "THRESHOLD_BLOCK";
return "OTHER_NO_PLAY";
}
function bbALCaptureVisibleInputs() {
const out = [];
try {
const nodes = document.querySelectorAll ? Array.from(document.querySelectorAll("input,textarea,select")) : [];
nodes.forEach(el => {
if (!el) return;
const type = String(el.type || "").toLowerCase();
if ([ "password", "hidden", "file", "submit", "button", "reset" ].includes(type)) return;
const ident = [ el.id, el.name, el.getAttribute && el.getAttribute("aria-label"), el.placeholder, el.type ].filter(Boolean).join(" ").slice(0, 180);
if (/api.?key|access.?token|refresh.?token|password|secret|authorization|auth.?token|e-?mail|phone|session.?id|cookie|\bpin\b|pass.?code|\botp\b|one.?time|\bcode\b/i.test(ident)) return;
if ((type === "checkbox" || type === "radio") && !el.checked) return;
let visible = true;
try {
if (typeof el.getClientRects === "function") visible = el.getClientRects().length > 0;
} catch (_e) {}
const relevant = /team|score|history|series|form|h2h|line|market|player|injur|pace|offen|defen|quarter|period|recency|league|fixture|handicap|total|project|predict/i.test(ident);
if (!visible && !relevant) return;
const value = el.value == null ? "" : String(el.value);
if (!value.trim()) return;
out.push({
id: String(el.id || "").slice(0, 120),
name: String(el.name || "").slice(0, 120),
label: ident,
type: type || "text",
value: value.length > 1800 ? value.slice(0, 1800) + "…[truncated]" : value,
checked: typeof el.checked === "boolean" ? el.checked : null
});
});
} catch (_e) {}
return out.slice(0, 140);
}
function bbALNormCbEventId(v) {
const t = String(v == null ? "" : v).trim().replace(/^sr:match:/i, "");
return /^\d{1,12}$/.test(t) ? t : "";
}
function bbALStashKey(league, eventId, teamAName, teamBName) {
return JSON.stringify([league, eventId, teamAName, teamBName].map(function(s) {
return String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
}));
}
/* Design: the background run keeps one record per game. A new prediction takes the id of the older one, so it replaces it on the server and on every phone. */
function bbALShadowPrior(eventId, nowMs) {
if (window.__bbShadowRun !== true || !eventId) return null;
return (Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).filter(b => b && b.shadowSlate === true && String(b.eventId || "") === eventId && Number(b.eventDateMs) > nowMs && !(b.markets || []).some(m => m && m.result)).sort((x, y) => Number(y.capturedAtMs) - Number(x.capturedAtMs))[0] || null;
}
