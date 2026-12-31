/* PART of index.html. */
function bbIsCompetitionFinalStatus(competition) {
if (!competition || typeof competition !== "object") return false;
var status = competition.status || {}, isStatusObject = status && typeof status === "object";
var type = isStatusObject && status.type && typeof status.type === "object" ? status.type : {};
if (typeof bbEspnNotPlayed === "function" && bbEspnNotPlayed(status)) return false;
if (competition.completed === true || isStatusObject && status.completed === true || type.completed === true) return true;
var statusText = typeof status === "string" ? status : "";
var state = String(type.state || (isStatusObject ? status.state : "") || statusText).trim().toLowerCase();
var name = String(type.name || (isStatusObject ? status.name : "") || statusText).trim().toLowerCase();
if ([ "post", "final", "finished", "complete", "completed", "ended", "status_final" ].includes(state)) return true;
if ([ "status_final", "final", "finished", "completed", "complete", "ended" ].includes(name)) return true;
if ([ "pre", "in", "live" ].includes(state)) return false;
return [ type.description, type.shortDetail, isStatusObject ? status.description : "", isStatusObject ? status.shortDetail : "", competition.statusDescription, statusText ].some(bbFinalWord);
}
