/* PART of index.html. */
function clearSideFields(side) {
const prefix = side === "A" ? "a" : "b";
[ "FTScored", "FTAllowed", "1HScored", "1HAllowed", "2HScored", "2HAllowed" ].forEach(suffix => {
const el = document.getElementById(prefix + suffix);
if (el) el.value = "";
});
try {
if (typeof bbQxClearQuarterInputs === "function") bbQxClearQuarterInputs(side);
} catch (_e) {}
const tag = document.getElementById(prefix + "AutoTag");
if (tag) tag.style.display = "none";
if (side === "A" || side === "B") {
if (!AppState.injuries) AppState.injuries = {
A: defaultInjuryMeta(),
B: defaultInjuryMeta()
};
AppState.injuries[side] = defaultInjuryMeta();
}
}
function clearH2HFields() {
[ "aFTH2H", "bFTH2H", "a1HH2H", "b1HH2H", "a2HH2H", "b2HH2H", ...BB_H2H_Q_IDS ].forEach(id => {
const el = document.getElementById(id);
if (el) el.value = "";
});
const h2hTag = document.getElementById("h2hAutoTag");
if (h2hTag) h2hTag.style.display = "none";
}
function clearAutoFill(changedSide = null) {
unlockFetchBtn();
setStatusText("", "");
setFetchAuditIssues([]);
resetResultsTable();
if (changedSide === "A" || changedSide === "B") {
AppState.context.data = defaultMassacreFetchContext();
selectedTeamIds[changedSide] = null;
g_lastFetchedTeams[changedSide] = "";
setManualSource(changedSide);
if (changedSide === "A") {
g_injA = defaultInjuryMeta();
hideInjuryBox("A");
}
if (changedSide === "B") {
g_injB = defaultInjuryMeta();
hideInjuryBox("B");
}
clearSideFields(changedSide);
clearH2HFields();
}
validateFetchSection();
}
function updateSectionLocks() {
const league = document.getElementById("leagueSelect")?.value || "";
if (!league) {
[ "espnSection", "marketSection", "teamASection", "teamBSection", "h2hSection" ].forEach(lockSection);
return;
}
unlockSection("marketSection");
unlockSection("teamASection");
unlockSection("teamBSection");
unlockSection("h2hSection");
unlockSection("espnSection");
}
function getDateKeyLocal(dateObj) {
const d = new Date(dateObj);
if (isNaN(d.getTime())) return "";
const y = d.getFullYear();
const m = String(d.getMonth() + 1).padStart(2, "0");
const day = String(d.getDate()).padStart(2, "0");
return "" + y + m + day;
}
function getLocalDateKey(daysAhead = 0) {
const d = new Date;
d.setHours(12, 0, 0, 0);
d.setDate(d.getDate() + daysAhead);
return getDateKeyLocal(d);
}
function bbRealDay(y, mo, d) {
const t = new Date(Number(y), Number(mo) - 1, Number(d), 12, 0, 0, 0);
return t.getFullYear() === Number(y) && t.getMonth() === Number(mo) - 1 && t.getDate() === Number(d) ? t : null;
}
function getLocalDateKeyFromISO(iso) {
const only = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
if (only) { const t = bbRealDay(only[1], only[2], only[3]); return t ? getDateKeyLocal(t) : ""; }
const d = new Date(iso);
if (isNaN(d.getTime())) return "";
d.setHours(12, 0, 0, 0);
return getDateKeyLocal(d);
}
function setFixtureDay(offsetOrDate) {
const todayBtn = document.getElementById("fixturesTodayBtn");
const tomorrowBtn = document.getElementById("fixturesTomorrowBtn");
if (!todayBtn || !tomorrowBtn) return;
const isAbs = typeof offsetOrDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(offsetOrDate);
todayBtn.classList.toggle("active", !isAbs && offsetOrDate === 0);
tomorrowBtn.classList.toggle("active", !isAbs && offsetOrDate === 1);
if (!isAbs && (offsetOrDate === 0 || offsetOrDate === 1)) {
window.__bbFixtureDay = offsetOrDate;
try { if (window.bbDayLeagues) window.bbDayLeagues.apply(); } catch (_dl) {}
}
}
