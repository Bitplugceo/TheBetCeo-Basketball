/* PART of index.html. Inside installBBStage10CanonicalHistory, piece 4 of 4. */
window.bb10CanonicalizeSide = function(side, league) {
const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data;
if (!root || !root[side] || !root[side].overall) return null;
const node = root[side];
/* Design: the Korean feed gives the competition only with the games; the team takes it from its own checked games. */
const own = Array.isArray(node.overall.overallGameRows5) ? node.overall.overallGameRows5 : [];
if (normalizeLeagueKey(league || root.league) === "korea_kbl" && !node.teamCompetitionId && own.length && own.every(x => x && x.competitionId === "kbl:domestic-regular" && x.feedScopeVerified === true)) {
node.teamCompetitionId = "kbl:domestic-regular";
node.p3HistoryIdentityStatus = "VERIFIED_SOURCE_COMPETITION";
}
const expected = String(node.teamId || typeof selectedTeamIds !== "undefined" && selectedTeamIds && selectedTeamIds[side] || "").trim();
const normalized = canonicalize(node.overall, side, league || root.league, expected);
node.overall = normalized;
node.inputIntegrity = normalized && normalized.inputIntegrity || null;
const p = side.toLowerCase();
const write = (id, values) => {
const el = document.getElementById(p + id);
if (el) el.value = Array.isArray(values) && values.length ? values.join(",") : "";
};
write("FTScored", normalized.scored);
write("FTAllowed", normalized.allowed);
write("1HScored", normalized.h1Scored);
write("1HAllowed", normalized.h1Allowed);
write("2HScored", normalized.h2Scored);
write("2HAllowed", normalized.h2Allowed);
if (getLeagueRegulationPeriods(league || root.league) === 4) {
for (let q = 1; q <= 4; q++) {
write("Q" + q + "Scored", normalized.qScored[q - 1] || []);
write("Q" + q + "Allowed", normalized.qAllowed[q - 1] || []);
}
} else {
for (let q = 1; q <= 4; q++) {
write("Q" + q + "Scored", []);
write("Q" + q + "Allowed", []);
}
}
if (!Array.isArray(normalized.scored) || !normalized.scored.length) {
const _tg = document.getElementById(p + "AutoTag");
if (_tg) _tg.style.display = "none";
}
if (typeof setTeamInputIntegrityTag === "function") try {
setTeamInputIntegrityTag(side, normalized);
} catch (_e) {}
return normalized;
};
/* LOCKED INPUT bb10NormalizeFetchedHistories: owner order, do not change. */
window.bb10NormalizeFetchedHistories = function(league) {
const out = {};
[ "A", "B" ].forEach(side => {
out[side] = window.bb10CanonicalizeSide(side, league);
});
if (typeof bbQxFillQuarterInputs === "function") try {
bbQxFillQuarterInputs();
} catch (_e) {}
return out;
};
/* END LOCKED INPUT */
})();
