/* PART of index.html. Inside bbEdgeLabModule, piece 2 of 5. */
function replayScope(rows, cfg, nowMs) {
var st = {
status: "ACTIVE",
pausedAt: null,
reason: "",
pauses: 0,
reopens: 0,
played: 0,
held: 0,
sh: [],
decidedTotal: 0,
note: ""
};
winReset(st);
function shDecided(sh) {
var n = 0;
for (var i = 0; i < sh.length; i++) if (sh[i].result !== "PUSH") n++;
return n;
}
var coolMs = CFG.cooldownDays * DAY;
st.probationUsed = false;
var postProb = null;
rows.forEach(function(r) {
if (r.result !== "PUSH") st.decidedTotal++;
if (st.status === "PAUSED" && r.settled - st.pausedAt > coolMs && shDecided(st.sh) < CFG.resumeMin && !st.probationUsed) {
st.status = "ACTIVE";
winReset(st);
st.sh = [];
st.note = "probation after " + CFG.cooldownDays + " days";
st.reopens++;
st.probationUsed = true;
postProb = [];
}
if (st.status === "ACTIVE") {
st.played++;
winPush(st, r);
if (postProb && r.result !== "PUSH") {
postProb.push(r);
if (postProb.length >= CFG.resumeMin) {
var pw = postProb.filter(function(x) { return x.result === "WIN"; }).length;
if (pw / postProb.length >= CFG.minWin) st.probationUsed = false;
postProb = null;
}
}
var why = postProb ? null : triggerFromState(st, cfg); /* LOCKED #110 hysteresis: a trial reopen cannot lock back instantly; it is judged only after resumeMin new decided picks */
if (why) {
st.status = "PAUSED";
st.pausedAt = r.settled;
st.reason = why;
st.pauses++;
st.sh = [];
st.note = "";
}
} else {
st.held++;
st.sh.push(r);
if (st.sh.length >= CFG.resumeMin && recoverCheck(st.sh)) {
st.status = "ACTIVE";
winReset(st);
st.sh = [];
st.reopens++;
st.note = "recovered";
st.reason = "";
st.probationUsed = false;
postProb = null;
}
}
});
if (st.status === "PAUSED" && nowMs - st.pausedAt > coolMs) {
if (shDecided(st.sh) < CFG.resumeMin && !st.probationUsed) {
st.status = "ACTIVE";
st.reopens++;
winReset(st);
st.sh = [];
st.note = "probation after " + CFG.cooldownDays + " days";
st.probationUsed = true;
postProb = [];
} else if (shDecided(st.sh) < CFG.resumeMin) st.note = "still paused after " + CFG.cooldownDays + " days: its one probation was already used and lost again; it reopens only when " + CFG.resumeMin + " shadow picks show a recovery (" + shDecided(st.sh) + " so far)";
else st.note = "still paused after " + CFG.cooldownDays + " days: its " + shDecided(st.sh) + " shadow picks have not shown a recovery";
}
delete st.wDec;
return st;
}
