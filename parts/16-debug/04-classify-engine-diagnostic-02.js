/* PART of index.html. */
if (src === "engine-warn") {
if (/(fetch|provider|fixture|market|statistics|input|h2h|venue|settlement).*(failed|missing|incomplete|unavailable|invalid|timeout)|(?:failed|missing|incomplete|unavailable|invalid|timeout).*(fetch|provider|fixture|market|statistics|input|h2h)/i.test(blob)) return {
severity: "warning",
code: "ENGINE_DATA_WARNING",
title: "Engine data warning",
message: text.slice(0, 420),
scope: "fixture"
};
return null;
}
if (/(fetch failed|http\s*[45]\d\d|timed? ?out|timeout|failed to load|provider incomplete|missing required|could not resolve|invalid response)/i.test(blob)) {
return {
severity: "critical",
code: "FETCH_OR_DATA_FAILURE",
title: "Fetch or data failure",
message: text.slice(0, 420),
scope: "fixture"
};
}
return null;
}
function bbEngineDiagnosticSignature(classification, context, source, msg) {
var scope = classification.scope === "league" ? context.league || "unknown-league" : (context.league || "unknown-league") + "|" + (context.fixture || "unknown-fixture");
var code = classification.code;
if (code === "PROVIDER_FETCH_FAILURE" || code === "FETCH_OR_DATA_FAILURE" || code === "ENGINE_RUNTIME_FAILURE" || code === "ENGINE_DATA_WARNING") {
var normal = String(msg || "").toLowerCase().replace(/\b\d{1,4}(?:\.\d+)?\b/g, "N").replace(/https?:\/\/\S+/g, "URL").replace(/\s+/g, " ").trim().slice(0, 220);
return code + "|" + scope + "|" + normal;
}
return code + "|" + scope;
}
function bbCaptureEngineErrorNote(source, msg, detail, alert, noAlert) {
try {
var store = typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : {};
var classification = bbClassifyEngineDiagnostic(source, msg, detail);
if (!classification) return;
var context = bbEngineDiagnosticContext();
var signature = bbEngineDiagnosticSignature(classification, context, source, msg), shown = store.__bbNotesShown = store.__bbNotesShown || new Set;
if (shown.has(signature)) return;
if (shown.size > 500) shown.clear();
shown.add(signature);
if (!noAlert && (alert || classification.severity === "critical") && typeof triggerGlobalEngineAlert === "function") triggerGlobalEngineAlert("[" + classification.code + "] " + classification.title);
try {
if (typeof AFDB !== "undefined" && typeof AFDB.log === "function") AFDB.log(classification.severity === "critical" ? "ERROR" : "WARN", classification.code, classification.message.slice(0, 300), detail ? String(detail).slice(0, 200) : null);
} catch (_afDiag) {}
} catch (_captureDiagE) {}
}
