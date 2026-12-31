/* PART of index.html. Inside installBBOmega, piece 12 of 19. */
const comp = String(row.source || "") === "sportradar" ? srMatchToEspnCompetition(row.payload, row.league || "") : row.payload;
if (!comp) continue;
if (window.bbALSettleFromCompetition(String(row.eventId), comp, true)) {
applied++;
ack.push(String(row.eventId));
} else if (againIds.has(String(row.eventId))) ack.push(String(row.eventId));
} catch (_re) {}
}
}
if (ack.length) {
for (let i = 0; i < ack.length; i += 100) {
try {
await bbALVaultFetch("settleack", {
method: "POST",
body: JSON.stringify({
ids: ack.slice(i, i + 100)
})
});
} catch (_aE) {}
}
try {
saveNow();
} catch (_sE) {}
try {
refreshUi(true);
} catch (_uE) {}
log("Worker settle pull: applied " + applied + " pre-fetched result(s) — the Worker settled these while the app was closed.");
}
return {
ok: true,
applied: applied
};
} finally {
window.__bbSettlePullBusy = false;
}
} catch (e) {
return {
ok: false,
error: String(e && e.message || e)
};
}
};
window.pendingLedgerEvents = pendingLedgerEvents;
window.loadFacts = loadFacts;
const BB_WAITING_GAMES_KV_KEY = "bbWaitingGamesSnapshotV3";
let bbWaitingGamesCache = null;
async function bbWaitingGamesSave(snap) {
return await kvSet(BB_WAITING_GAMES_KV_KEY, snap);
}
async function bbWaitingGamesLoad() {
try {
const o = await kvGet(BB_WAITING_GAMES_KV_KEY);
if (o && typeof o === "object" && Number(o.v) === 3 && Array.isArray(o.games)) return o;
} catch (_eKv) {}
return null;
}
