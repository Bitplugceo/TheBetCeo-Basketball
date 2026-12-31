/* PART of index.html. Inside fetchScheduleCore, piece 2 of 6. */
return {
ms: Math.round(ms),
os: Math.round(os),
regulationScoreVerified: true,
overtime: paceWentToOT === true,
gotLS: !!gotLS,
eventId: ref.id || null,
qMine: qMine,
qOpp: qOpp,
isHome: isHome === true ? true : isHome === false ? false : null,
h1m: gotLS && Number.isFinite(h1m) && h1m >= 0 ? Math.round(h1m) : null,
h1o: gotLS && Number.isFinite(h1o) && h1o >= 0 ? Math.round(h1o) : null,
advanced: advanced,
paceAudit: advancedAudit,
periodDataEvidence: advancedAudit && advancedAudit.periodDataEvidence || null,
onCourt: onCourt,
date: ref.date || null,
seasonType: ref.seasonType ?? null,
competitionId: ref.competitionId || null,
seasonId: ref.seasonId || null,
competitionName: ref.competitionName || null,
teamId: tId,
opponentId: String(ref.oppId || ""),
completed: ref.completed === true,
provider: "espn",
regulationPeriods: _verifiedRegP
};
};
