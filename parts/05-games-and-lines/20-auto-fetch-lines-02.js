/* PART of index.html. */
engineDebug("auto market lines: applied", {
match: label,
league: league,
via: r.how || "",
ms: Date.now() - t0,
marketCount: ap.inventory.count,
filled: ap.filled,
kept: ap.kept,
skipped: ap.skipped,
missing: ap.missing,
swapped: !!r.swapped
});
} catch (_d) {}
let notInFeed = bbAutoNotInFeed(ap.missing, ap.inventory);
const evId = String(r.eventId || r.event && r.event.eventId || "");
const tried = window.__bbAutoFreshTried = window.__bbAutoFreshTried || {};
const worthRetry = notInFeed.some(function(id) {
return id === "h1Market" || id === "hcpMarket";
}) && !(tried[evId] && Date.now() - tried[evId] < 6e5);
const topUp = async () => {
for (let attempt = 0; attempt < 1 && worthRetry && evId && !stale(); attempt++) {
tried[evId] = Date.now();
let res2 = null;
try {
res2 = await bbSportyFetchEvent({
eventId: evId,
homeTeamName: "",
awayTeamName: "",
estimateStartTime: null
}, "auto-fresh|" + evId, {
fresh: true
});
} catch (e2) {
try {
engineDebug("auto market lines: fresh retry failed", {
match: label,
error: String(e2 && e2.message || e2).slice(0, 160)
});
} catch (_d) {}
break;
}
const d2 = res2 && res2.data;
if (!d2 || stale()) break;
const ok2 = bbGameSides(engA, engB, startMs, d2.homeTeamName, d2.awayTeamName, d2.estimateStartTime);
if (!ok2) break;
const ap2 = bbAutoApplyEvent({
data: d2,
stale: res2.stale === true,
eventId: evId,
swapped: ok2 === "reverse"
}, league, engA, engB);
if (ap2.skipped.indexOf("STALE_OR_EXPIRED_QUOTE") >= 0) break;
ap2.filled.forEach(function(id) {
if (filled.indexOf(id) < 0) filled.push(id);
});
if (ap2.filled.length) bbAutoLinesShowTag();
ap = ap2;
notInFeed = bbAutoNotInFeed(ap2.missing, ap2.inventory);
try {
engineDebug("auto market lines: fresh retry " + (attempt + 1), {
match: label,
marketCount: ap2.inventory.count,
newlyFilled: ap2.filled,
stillMissing: ap2.missing
});
} catch (_d) {}
const _left = ap2.missing.filter(function(id) { const el = document.getElementById(id); return el && !String(el.value || "").trim(); });
bbAutoLinesStatus(_left.length ? "No line offered for: " + bbAutoMissingLabels(_left).join(", ") : "", _left.length ? "warn" : "");
}
};
if (stale()) return {
ok: false,
stale: true
};
try {
const diag = bbAutoParseDiag(ap.missing, r.data.markets, bbAutoInventory(r.data.markets));
if (ap.missing.length) engineDebug("auto market lines: still empty", {
match: label,
league: league,
missing: ap.missing,
notInFeed: notInFeed,
presentButUnread: diag
});
} catch (_d) {}
if (!filled.length && !kept.length) {
const none = "the line feed has this match but no open lines on it right now (" + ap.inventory.count + " markets)";
bbAutoLinesStatus("Market lines not auto-filled: " + none + " — enter them manually.", "warn");
return {
ok: false,
reason: none,
missing: ap.missing
};
}
/* Design: No "suspended market" note; paused lines simply fill. */
const _snapNote = ap.snapAgeMin != null ? bbLinesNote(ap.lead, ap.snapAgeMin, ap.confirm) : "";
bbAutoLinesStatus([ _snapNote, ap.missing.length ? "No line offered for: " + bbAutoMissingLabels(ap.missing).join(", ") : "" ].filter(Boolean).join(" · "), ap.missing.length ? "warn" : "");
/* Design: the result is returned now; one extra read for a missing half-time total or handicap runs beside it and never holds anything. */
if (worthRetry && evId) topUp().catch(function() {});
return {
ok: true,
