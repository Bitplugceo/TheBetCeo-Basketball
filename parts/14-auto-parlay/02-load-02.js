/* PART of index.html. Inside , piece 1 of 15. */
var stored = startMs(g);
if (!Number.isFinite(stored)) return {
ok: false,
reason: "kickoff time is missing or has no verified clock time"
};
if (stored <= now + AP_KICKOFF_SAFETY_MS) return {
ok: false,
reason: stored <= now ? "fixture has started" : "fixture is within the 60-second pre-match safety window"
};
var providerFields = providerData ? [ providerData.estimateStartTime, providerData.startTimestamp, providerData.startTime, providerData.eventDate, providerData.kickoffTime, providerData.commence_time ] : [];
var hasProviderTime = providerFields.some(function(v) {
return v != null && v !== "" && Number(v) !== 0;
});
var providerMs = NaN;
for (var pi = 0; pi < providerFields.length; pi++) {
var providerRaw = providerFields[pi];
if (providerRaw == null || providerRaw === "" || Number(providerRaw) === 0) continue;
var providerText = String(providerRaw).trim();
var providerHasClock = /^\d{10,13}$/.test(providerText) || /(?:T|\s)\d{1,2}:\d{2}/.test(providerText);
if (!providerHasClock) continue;
var parsedProviderTime = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(providerRaw) : Date.parse(providerText);
if (Number.isFinite(Number(parsedProviderTime)) && Number(parsedProviderTime) > 0) {
providerMs = Number(parsedProviderTime);
break;
}
}
if (hasProviderTime && !Number.isFinite(providerMs)) return {
ok: false,
reason: "provider kickoff is present but has no verified clock time"
};
if (Number.isFinite(providerMs)) {
if (providerMs <= now + AP_KICKOFF_SAFETY_MS) return {
ok: false,
reason: "provider kickoff is started or within the safety window"
};
if (Math.abs(providerMs - stored) > 6 * 60 * 60 * 1e3) return {
ok: false,
reason: "provider kickoff differs from the selected fixture by more than six hours"
};
return {
ok: true,
storedKickoff: stored,
providerKickoff: providerMs
};
}
return {
ok: true,
storedKickoff: stored,
providerKickoff: null
};
}
function fmtTime(g) {
var t = startMs(g);
if (!isFinite(t)) return "NaN";
try {
if (typeof bbFmt12Time === "function") return bbFmt12Time(new Date(t));
} catch (e) {}
var d = new Date(t), h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
return (h % 12 || 12) + ":" + m + (h >= 12 ? " PM" : " AM");
}
function freshCfg() {
return {
/* LOCKED NOTE #42: chosen by the owner, see LOCKED-NOTES.md. */
legs: 8,
day: 0,
leagues: [],
minGrade: "C",
rankBy: "WIN",
gradeAC: 1
};
}
function load(srcObj) {
var s = null;
if (srcObj && typeof srcObj === "object") s = srcObj; else {
try {
s = JSON.parse(localStorage.getItem(LS_KEY) || "null");
} catch (e) {
s = null;
}
}
if (!s || typeof s !== "object" || s.v !== 1) s = {
v: 1
};
s.cfg = Object.assign(freshCfg(), { gradeAC: s.cfg ? 0 : 1 }, s.cfg && typeof s.cfg === "object" ? s.cfg : {});
s.cfg.legs = SlipMix.keep(s.cfg); s.cfg.noCap = 1;
s.cfg.day = s.cfg.day === 1 ? 1 : 0;
if (s.cfg.allReady === true) s.cfg.leagues = Array.isArray(s.cfg.hand) ? s.cfg.hand.slice() : [];
if (!Array.isArray(s.cfg.leagues)) s.cfg.leagues = [];
    s.cfg.leagues = s.cfg.leagues.filter(function (v, i, a) { return typeof v === "string" && v && a.indexOf(v) === i; });
