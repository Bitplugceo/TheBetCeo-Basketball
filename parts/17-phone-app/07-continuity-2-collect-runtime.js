/* PART of index.html. Inside bbPwaContinuityInstall, piece 2 of 3. */
function collectRuntime() {
var out = {};
try {
if (typeof AppState !== "undefined") {
out.contextData = null;
out.selection = {
teamAId: AppState.selection && AppState.selection.teamAId,
teamBId: AppState.selection && AppState.selection.teamBId,
lastFetchedA: AppState.selection && AppState.selection.lastFetchedA,
lastFetchedB: AppState.selection && AppState.selection.lastFetchedB,
activeDrop: AppState.selection && AppState.selection.activeDrop
};
out.fetchMeta = cloneSafe({
A: AppState.fetchMeta && AppState.fetchMeta.A,
B: AppState.fetchMeta && AppState.fetchMeta.B
});
out.injuries = cloneSafe({
A: AppState.injuries && AppState.injuries.A,
B: AppState.injuries && AppState.injuries.B
});
out.alert = cloneSafe({
needsReview: AppState.ui && AppState.ui.alertNeedsReview,
lastLine: AppState.ui && AppState.ui.alertLastLine
});
}
} catch (_appStateCollect) {}
try {
out.massacreFetchContext = cloneSafe(typeof g_massacreFetchContext !== "undefined" ? g_massacreFetchContext : null);
} catch (_e) {}
try {
out.selectedTeamIds = cloneSafe(typeof selectedTeamIds !== "undefined" ? selectedTeamIds : null);
} catch (_e) {}
try {
out.lastFetchedTeams = cloneSafe(typeof g_lastFetchedTeams !== "undefined" ? g_lastFetchedTeams : null);
} catch (_e) {}
try {
out.fetchMetaLexical = cloneSafe(typeof g_fetchMeta !== "undefined" ? g_fetchMeta : null);
} catch (_e) {}
try {
out.injA = cloneSafe(typeof g_injA !== "undefined" ? g_injA : null);
out.injB = cloneSafe(typeof g_injB !== "undefined" ? g_injB : null);
} catch (_e) {}
try {
out.activeDropTeam = cloneSafe(typeof activeDropTeam !== "undefined" ? activeDropTeam : null);
} catch (_e) {}
try {
out.engineAlert = cloneSafe({
needsReview: typeof g_engineAlertNeedsReview !== "undefined" ? g_engineAlertNeedsReview : false,
lastLine: typeof g_engineAlertLastLine !== "undefined" ? g_engineAlertLastLine : ""
});
} catch (_e) {}
try {
out.fetchInputErrors = cloneSafe(typeof g_fetchInputErrors !== "undefined" ? g_fetchInputErrors : null);
out.fetchAuditIssues = cloneSafe(typeof g_fetchAuditIssues !== "undefined" ? g_fetchAuditIssues : null);
} catch (_e) {}
var globals = WORK_GLOBALS;
globals.forEach(function(key) {
try {
if (window[key] !== undefined) out[key] = cloneSafe(window[key]);
} catch (_e) {}
});
out.__bbNcaaCurrentTeams = compactNcaaPair(window.__bbNcaaCurrentTeams);
out.__bbNcaaPairLite = liteNcaaPair(window.__bbNcaaCurrentTeams);
return out;
}
function makeState() {
return {
version: VERSION,
savedAt: Date.now(),
scrollX: Number(window.scrollX || 0),
scrollY: Number((window.__v4Fullscreen && window.__v4Fullscreen.pageY ? window.__v4Fullscreen.pageY() : window.scrollY) || 0),
controls: collectControls(),
sections: collectSectionState(),
results: collectResultState(),
runtime: collectRuntime()
};
}
/* which results a saved copy belongs to */
function screenMark(state) {
var t = String(state && state.results && state.results.html || ""), h = 5381;
for (var i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0;
return t.length + ":" + h;
}
function liteState(state) {
return {
version: VERSION,
savedAt: state.savedAt,
scrollX: state.scrollX,
scrollY: state.scrollY,
controls: state.controls,
sections: state.sections,
results: null,
runtime: null,
mark: screenMark(state)
};
}
async function saveNow() {
if (restoring) return false;
var mySeq = dirtySeq;
try {
lastFp = quickFingerprint();
} catch (_fp) {}
try {
var state = makeState();
var text = safeStringify(state);
if (!text) return false;
var compare = text.replace(/,"savedAt":\d+/, "");
if (compare === lastStateText) {
if (dirtySeq === mySeq) {
dirty = false;
firstDirtyAt = 0;
}
return true;
}
var localOk = false, idbOk = false;
try {
if (text.length <= maxLocalChars) localStorage.setItem(LS_KEY, text), localOk = true; else localStorage.setItem(LS_KEY, safeStringify(liteState(state))), 
localOk = true;
} catch (_lsFull) {
try {
localStorage.setItem(LS_KEY, safeStringify(liteState(state)));
localOk = true;
} catch (_lsLiteFull) {}
}
try {
idbOk = await idbPut(state) === true;
} catch (_idbErr) {
idbOk = false;
}
if (!localOk && !idbOk) {
if ((saveFailStreak = saveFailStreak + 1) <= 5) scheduleSave();
return false;
}
saveFailStreak = 0;
if (dirtySeq === mySeq) {
dirty = false;
firstDirtyAt = 0;
}
lastStateText = compare;
return true;
} catch (_e) {
return false;
}
}
function runDeferredSave() {
saveTimer = null;
if (restoring) return;
var now = Date.now(), sinceTouch = now - (Number(window.__bbLastInteract) || 0);
if (!document.hidden && sinceTouch < 1200 && firstDirtyAt && now - firstDirtyAt < 2e4) {
saveTimer = setTimeout(runDeferredSave, 1200 - sinceTouch + 60);
return;
}
if (document.hidden) {
saveNow();
return;
}
var go = function() {
if (!restoring) saveNow();
};
if (typeof requestIdleCallback === "function") {
try {
requestIdleCallback(go, {
timeout: 4e3
});
return;
} catch (_ric) {}
}
setTimeout(go, 0);
}
function scheduleSave() {
if (restoring) return;
dirty = true;
dirtySeq++;
if (!firstDirtyAt) firstDirtyAt = Date.now();
if (saveTimer) clearTimeout(saveTimer);
saveTimer = setTimeout(runDeferredSave, 1200);
}
function findControl(saved) {
if (!saved) return null;
if (saved.id) {
var byId = document.getElementById(saved.id);
if (byId) return byId;
}
if (saved.name) {
var matches = document.querySelectorAll("[name]");
var same = [];
for (var i = 0; i < matches.length; i++) if (matches[i].name === saved.name && isPersistableControl(matches[i])) same.push(matches[i]);
return same[Number(saved.index) || 0] || null;
}
return null;
}
function ensureSelectedOption(el, saved) {
if (!saved || !saved.selectedOption || String(el.tagName).toUpperCase() !== "SELECT") return;
var opt = saved.selectedOption;
var exists = Array.prototype.some.call(el.options || [], function(o) {
return String(o.value) === String(opt.value);
});
if (exists || !opt.value) return;
var node = document.createElement("option");
node.value = String(opt.value);
node.textContent = String(opt.text || opt.value);
node.disabled = !!opt.disabled;
Object.keys(opt.data || {}).forEach(function(key) {
if (/^data-[a-z0-9_-]+$/i.test(key)) node.setAttribute(key, String(opt.data[key]));
});
el.add(node);
}
function applyControl(saved) {
var el = findControl(saved);
if (!el || !isPersistableControl(el)) return true;
var tag = String(el.tagName || "").toUpperCase(), type = String(el.type || "").toLowerCase();
if (tag === "SELECT") {
ensureSelectedOption(el, saved);
if (el.multiple && Array.isArray(saved.selectedValues)) {
Array.prototype.forEach.call(el.options || [], function(o) {
o.selected = saved.selectedValues.indexOf(String(o.value)) >= 0;
});
} else {
var wanted = String(saved.value == null ? "" : saved.value);
var hasOption = Array.prototype.some.call(el.options || [], function(o) {
return String(o.value) === wanted;
});
if (wanted && !hasOption) return false;
el.value = wanted;
}
} else if (type === "checkbox" || type === "radio") {
el.checked = !!saved.checked;
el.value = String(saved.value == null ? "" : saved.value);
} else {
el.value = String(saved.value == null ? "" : saved.value);
}
el.readOnly = !!saved.readOnly;
el.disabled = !!saved.disabled;
return true;
}
function restoreSections(rows) {
(Array.isArray(rows) ? rows : []).forEach(function(saved) {
if (!saved || !saved.id) return;
var el = document.getElementById(saved.id);
if (!el) return;
if (saved.tag === "DETAILS" || saved.tag == null && String(el.tagName || "").toUpperCase() === "DETAILS") el.open = !!saved.open;
if (saved.ariaExpanded != null) el.setAttribute("aria-expanded", String(saved.ariaExpanded));
if (el.classList && el.classList.contains("section")) {
if (String(saved.className || "").split(/\s+/).indexOf("collapsed") >= 0) el.classList.add("collapsed"); else el.classList.remove("collapsed");
}
});
}
function sanitizeResultsHtml(html) {
var template = document.createElement("template");
template.innerHTML = String(html || "");
var allowedTags = {
TABLE: 1,
THEAD: 1,
TBODY: 1,
TFOOT: 1,
TR: 1,
TD: 1,
TH: 1,
COLGROUP: 1,
COL: 1,
DIV: 1,
SPAN: 1,
DETAILS: 1,
SUMMARY: 1,
UL: 1,
OL: 1,
LI: 1,
P: 1,
SMALL: 1,
STRONG: 1,
EM: 1,
B: 1,
I: 1,
BR: 1,
A: 1
};
template.content.querySelectorAll("script,iframe,object,embed,link,meta,style,form,input,button,svg,math").forEach(function(el) {
el.remove();
});
template.content.querySelectorAll("*").forEach(function(el) {
if (!allowedTags[String(el.tagName || "").toUpperCase()]) {
el.replaceWith(document.createTextNode(el.textContent || ""));
return;
}
Array.prototype.slice.call(el.attributes || []).forEach(function(attr) {
var n = attr.name.toLowerCase(), v = String(attr.value || "");
if ([ "class", "title", "style", "data-bb-mk", "data-bb-market-key", "aria-label", "aria-expanded", "open", "colspan", "rowspan", "href" ].indexOf(n) < 0 || n.indexOf("on") === 0) {
el.removeAttribute(attr.name);
return;
}
if (n === "style") {
var looks = v.split(";").filter(function(d) {
var name = d.split(":")[0].trim().toLowerCase(), value = d.slice(d.indexOf(":") + 1);
if (/url|expression|javascript|import|image/i.test(value) || /\\/.test(d)) return false;
if (name === "background") return /^\s*(?:#[0-9a-f]{3,8}|rgba?\([0-9.,\s%]+\)|var\(--[\w-]+\)|[a-z]+)\s*$/i.test(value);
return /^(?:color|background-color|font-(?:weight|style|size)|text-(?:align|decoration)|padding(?:-\w+)?|margin(?:-\w+)?|border(?:-\w+)*|(?:max-|min-)?width|display|vertical-align|opacity|white-space|cursor|line-height)$/.test(name);
});
if (looks.length) el.setAttribute("style", looks.join(";")); else el.removeAttribute("style");
}
if (n === "href" && !/^\s*#/.test(v)) el.removeAttribute(attr.name);
});
});
return template.innerHTML;
}
