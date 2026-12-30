/* PART of index.html. */
function bbEngineDiagnosticContext() {
var out = {
league: "",
fixture: "",
fixtureLabel: ""
};
try {
var ls = document.getElementById("leagueSelect");
out.league = String(ls && ls.value || "").trim().toLowerCase();
var fs = document.getElementById("fixtureSelect");
var opt = fs && fs.options ? fs.options[fs.selectedIndex] : null;
if (opt) {
out.fixtureLabel = String(opt.textContent || opt.value || "").trim().slice(0, 180);
var ds = opt.dataset || {};
out.fixture = String(ds.eventId || ds.sportyEventId || opt.value || "").trim();
if (!out.fixture && (ds.home || ds.away)) out.fixture = [ ds.home || "", ds.away || "", ds.eventDate || "" ].join("|").toLowerCase();
}
if (!out.fixture) {
var a = String((document.getElementById("teamAName") || {}).value || "").trim();
var b = String((document.getElementById("teamBName") || {}).value || "").trim();
if (a || b) out.fixture = (a + "|" + b).toLowerCase();
if (a || b) out.fixtureLabel = (a + " vs " + b).slice(0, 180);
}
} catch (_ctxE) {}
return out;
}
function bbClassifyEngineDiagnostic(source, msg, detail) {
var src = String(source || "").toLowerCase();
var text = String(msg || "").trim();
var blob = (text + " " + String(detail || "")).toLowerCase();
if (!text) return null;
if (src === "venue" || /no venue in fixture data/i.test(blob)) return null;
if (/win rate below|tracker warning|last \d+ settled picks|military raid|watchdog:|settlement cycle/i.test(blob)) return null;
if (/not listed on sportybet|optional market.{0,30}(not available|not published|not offered)|no active .*market.*(offered|published)/i.test(blob)) return null;
if (/request not sent for \d+s|rate limit active.*request not sent/i.test(blob)) return null;
if (/resizeobserver|aborterror|the operation was aborted|user aborted|fetch is aborted/i.test(blob)) return null;
if (/^h2h\b/.test(src) || src === "h2h") {
if (/h2h (?:boxes not filled|provider incomplete|incomplete after retries|fetch attempt .* failed)/i.test(text)) {
return {
severity: "warning",
code: "H2H_DATA_INCOMPLETE",
title: "H2H data unavailable or incomplete",
message: "H2H history did not provide enough qualified games for this fixture.",
scope: "fixture"
};
}
}
if (/http\s*429|rate_limited|too many requests|sportybet rate limit/i.test(blob)) {
return {
severity: "critical",
code: "UPSTREAM_RATE_LIMIT",
title: "Data source rate limit",
message: "A data source refused one or more requests (" + text.slice(0, 160) + "). Some games, statistics or lines may be missing.",
scope: "league"
};
}
if (/unrecognized sportybet response envelope|response envelope|invalid (?:sportybet )?(?:json|response)|malformed (?:sportybet )?(?:json|response)/i.test(blob)) {
return {
severity: "critical",
code: "SPORTYBET_RESPONSE_SCHEMA",
title: "Answer of a data source not recognised",
message: "A data source answered, but not in the form the engine knows (" + text.slice(0, 160) + ").",
scope: "fixture"
};
}
if (/sportybet fixture list incomplete|sportybet list incomplete|fixture list .*incomplete/i.test(blob)) {
return {
severity: "warning",
code: "SPORTYBET_LIST_INCOMPLETE",
title: "SportyBet fixture list incomplete",
message: "The event list was not fully retrieved, so this fixture could not be verified. It must not be labelled absent.",
scope: "fixture"
};
}
if (/sportybet|sporty|market lines|fetch stats|historical (?:statistics|inputs)|provider/i.test(blob) && /(fetch failed|http\s*[45]\d\d|timed? ?out|timeout|failed|unavailable|could not|incomplete|invalid response)/i.test(blob)) {
return {
severity: "critical",
code: "PROVIDER_FETCH_FAILURE",
title: "Provider fetch failure",
message: text.slice(0, 420),
scope: "fixture"
};
}
if (src === "engine-error" || src === "console") {
if (/network|fetch|provider|input|fixture|market|statistics|h2h|settlement|storage/i.test(blob)) return {
severity: "critical",
code: "ENGINE_RUNTIME_FAILURE",
title: "Engine runtime failure",
message: text.slice(0, 420),
scope: "fixture"
};
return null;
}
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
