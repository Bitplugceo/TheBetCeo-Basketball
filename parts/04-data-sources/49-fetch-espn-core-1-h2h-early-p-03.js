/* PART of index.html. Inside fetchESPNCore, piece 1 of 3. */
const aTag = document.getElementById("aAutoTag");
if (aTag) aTag.style.display = aStats.scored.length >= 5 ? "inline" : "none";
messages.push(`${safeText(teamAName)}: ${aStats.scored.length}/5 complete aligned games` + (Number.isFinite(aStats.completeGames) && aStats.completeGames < 5 ? ` ⚠ verified completed-game sample ${aStats.completeGames}/5 after checking ${aStats.summariesExamined} events — NO PLAY until 5/5` : " ✅"));
} else {
const _aTagNone = document.getElementById("aAutoTag");
if (_aTagNone) _aTagNone.style.display = "none";
messages.push(bbL5Note("A", teamAName) || `${safeText(teamAName)}: no data ❌`);
}
if (bStats?.scored?.length > 0) {
document.getElementById("bFTScored").value = bStats.scored.slice(0, 5).join(",");
if (bStats.allowed?.length > 0) document.getElementById("bFTAllowed").value = bStats.allowed.slice(0, 5).join(",");
if (bStats.h1Scored?.length > 0) document.getElementById("b1HScored").value = bStats.h1Scored.slice(0, 5).join(",");
if (bStats.h1Allowed?.length > 0) document.getElementById("b1HAllowed").value = bStats.h1Allowed.slice(0, 5).join(",");
bbWriteH2InputSeries("b2HScored", Array.isArray(bStats.h2Scored) ? bStats.h2Scored.slice(0, 5) : []);
bbWriteH2InputSeries("b2HAllowed", Array.isArray(bStats.h2Allowed) ? bStats.h2Allowed.slice(0, 5) : []);
const bTag = document.getElementById("bAutoTag");
if (bTag) bTag.style.display = bStats.scored && bStats.scored.length >= 5 ? "inline" : "none";
messages.push(`${safeText(teamBName)}: ${bStats.scored.length}/5 complete aligned games` + (Number.isFinite(bStats.completeGames) && bStats.completeGames < 5 ? ` ⚠ verified completed-game sample ${bStats.completeGames}/5 after checking ${bStats.summariesExamined} events — NO PLAY until 5/5` : " ✅"));
} else {
const _bTagNone = document.getElementById("bAutoTag");
if (_bTagNone) _bTagNone.style.display = "none";
messages.push(bbL5Note("B", teamBName) || `${safeText(teamBName)}: no data ❌`);
}
[["A", teamAName, _l5StoreA], ["B", teamBName, _l5StoreB]].forEach(([ _sideKey, _sideName, _l5State ]) => {
if (_l5State && _l5State.attempted && !_l5State.ok) {
messages.push(`${safeText(_sideName)}: canonical BBLast5 persistence FAILED (${_l5State.error}) — history is not verified until the store read-back succeeds`);
}
});
g_fetchMeta.A = {
ft: {
source: "espn"
},
h1: {
source: "espn"
},
h2: {
source: "espn",
availableGames: Array.isArray(aStats?.h2Scored) ? aStats.h2Scored.length : 0
}
};
g_fetchMeta.B = {
ft: {
source: "espn"
},
h1: {
source: "espn"
},
h2: {
source: "espn",
availableGames: Array.isArray(bStats?.h2Scored) ? bStats.h2Scored.length : 0
}
};
setStatusHTML('<span class="spinner"></span>Scanning H2H (2024+ meetings used)...', "loading");
try {
window.__bbAutoH2H = null;
} catch (_rstH2) {}
let h2hGames = [];
try {

h2hGames = await _h2hEarlyP;
} catch (e) {
logDebug("H2H fetch failed", e);
}
{
const _h2hRes = bbApplyAutoH2HToBoxes(h2hGames, teamAId, {
isTeamA: id => normalizeId(id) === String(teamAId),
isStillValid: () => _espnFetchStillValid(teamAId, teamBId)
});
if (_h2hRes.stale) return;
messages.push(_h2hRes.message);
_espnH2hIncomplete = _espnH2hIncomplete || h2hGames && h2hGames.bbIncomplete || _h2hRes.sameGames && _h2hRes.sameGames.bbIncomplete || null;
h2hGames = _h2hRes.sameGames;
}
setStatusHTML('<span class="spinner"></span>Checking injuries...', "loading");
const leagueAvgFallback = Math.round((LEAGUE_BASES[league] || LEAGUE_BASES.unknown || 160) / 2);
const aAvg = aStats?.scored?.length ? avg(aStats.scored) : leagueAvgFallback;
const bAvg = bStats?.scored?.length ? avg(bStats.scored) : leagueAvgFallback;
const [injALive, injBLive] = await Promise.all([ fetchInjuryMeta(espnBase, teamAId, aAvg, league, onCourtA), fetchInjuryMeta(espnBase, teamBId, bAvg, league, onCourtB) ]);
if (!_espnFetchStillValid(teamAId, teamBId)) return;
