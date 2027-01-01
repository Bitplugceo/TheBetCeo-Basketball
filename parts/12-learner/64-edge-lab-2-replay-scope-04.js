/* PART of index.html. Inside bbEdgeLabModule, piece 2 of 5. */
function applyGate(p, league) {
try {
if (!p || typeof p !== "object") return false;
var pk = String(p.pick || "").trim().toUpperCase();
if (!pk || pk === "NAN" || pk === "—") return false;
var mk = lc(p.marketKey);
if (!mk) return false;
var st = pauseFor(league || p.league, mk);
if (!st.paused) return false;
if (pk === "NO PLAY") {
p.autoPauseInfo = st.label + " is on hold (" + st.reason + ")"; p.autoPauseReason = st.reason;
var also = "Also auto-paused: " + p.autoPauseInfo + ".";
[ "noPlayReason", "whyPick" ].forEach(function(f) { var t = String(p[f] || ""); if (t.indexOf("Also auto-paused:") < 0) p[f] = (t ? t + " " : "") + also; });
return false;
}
p.blockedPick = p.pick;
p.bbALOriginalPick = p.pick;
if (typeof p.winProbability === "number" && isFinite(p.winProbability)) p.shadowWinProbability = p.winProbability;
var _mg = String(p.modelGrade || p.finalConfidenceGrade || p.confidence || "").trim().toUpperCase();
if (/^[ABC]$/.test(_mg)) p.modelGrade = _mg;
p.autoPaused = true;
p.autoPauseScope = st.scope;
p.autoPauseReason = st.reason;
var why = "Auto-paused: " + st.label + " is on hold (" + st.reason + "). It reopens by itself once it recovers.";
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, why); else {
p.pick = "NO PLAY";
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
p.noPlayReason = why;
p.whyPick = why;
p.isLock = false;
p.lockRestricted = true;
}
p.status = "NO PLAY";
p.noPlay = true;
p.winProbability = null;
p.isLock = false;
return true;
} catch (e) {
if (p && p.pick !== "NO PLAY") {
p.pick = p.displayPick = p.status = "NO PLAY";
p.noPlay = true;
p.noPlayReason = p.whyPick = "The auto-pause check did not work, so there is no pick.";
p.winProbability = null;
}
return false;
}
}
