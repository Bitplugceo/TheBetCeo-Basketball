/* PART of index.html. Inside installBBOmega, piece 11 of 19. */
let comp = null, final = false;
for (let a = 0; a < 2 && !final; a++) {
comp = await fetchCompetitionFor(e.league, e.eventId);
tried++;
if (comp) answered++;
else if (a === 0) await sleepMs(1200);
attempted.add(e.k);
try {
final = !!comp && (typeof bbIsCompetitionFinalStatus === "function" ? bbIsCompetitionFinalStatus(comp) : !!(comp.status && comp.status.type && (comp.status.type.completed || comp.status.type.state === "post")));
} catch (_e) {}
if (comp) break;
}
if (!final) {
try {
const synth = bbALMemoryCompetitionFor(e);
if (synth) {
comp = synth;
final = true;
}
} catch (_eM) {}
}
if (final || (comp && typeof window.bbALExplicitVoid === "function" && window.bbALExplicitVoid(comp, e.batches[0]))) {
try {
if (window.bbALSettleFromCompetition(e.eventId, comp, true)) {
settled++;
if (comp && comp.fromMemory === true) memSettled++;
}
} catch (_e) {}
}
if (!comp) {
feedMiss++;
const lk = norm(e.league || "?");
missByLeague.set(lk, (missByLeague.get(lk) || 0) + 1);
}
if (i % 40 === 0) {
try {
refreshUi(true);
} catch (_u) {}
}
await sleep0();
}
};
await Promise.all([ worker(), worker(), worker(), worker() ]);
const unresolved = allRowsRaw().filter(({b: b, m: m}) => !m.result && num(b && b.eventDateMs) != null && b.eventDateMs < nowMs() - SETTLE_GRACE_MS).length;
S.settle.settled = (S.settle.settled || 0) + settled;
S.settle.memorySettled = (S.settle.memorySettled || 0) + memSettled;
S.settle.lastMissByLeague = Object.fromEntries(missByLeague);
const missTxt = missByLeague.size ? " Events with no result source yet: " + Array.from(missByLeague.entries()).sort((x, y) => y[1] - x[1]).slice(0, 6).map(p => p[0] + " " + p[1]).join(" · ") + "." : "";
if (settled || qxSettled || unresolved || feedMiss) log("Settle pass: settled " + settled + " game(s)" + (memSettled ? " (" + memSettled + " from stored game memory)" : "") + (qxSettled ? " (" + qxSettled + " from verified game store)" : "") + "; retained " + unresolved + " unresolved market record(s) for retry/review." + missTxt);
saveNow();
refreshUi(true);
return {
ok: true,
settled: settled,
attemptedEvents: attempted.size,
requests: tried,
responses: answered,
purged: 0,
unresolvedPreserved: unresolved,
feedOk: tried === 0 || answered > 0
};
} catch (e) {
const message = String(e && e.message || e);
noteError("catchUpSettle: " + message, "omega");
return {
ok: false,
error: message
};
} finally {
settleBusy = false;
}
}
const BB_SETTLE_SERVER_ENABLE_KEY = "BB_SETTLE_SERVER_ENABLE_AT_V1";
