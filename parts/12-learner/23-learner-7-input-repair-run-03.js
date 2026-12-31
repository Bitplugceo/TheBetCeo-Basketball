/* PART of index.html. Inside installBBAutonomousLearner, piece 7 of 26. */
/* a deletion the storage refused is remembered for the next save */
tx.oncomplete = next;
tx.onerror = tx.onabort = function() {
list.forEach(id => bbALGone.add(String(id))); try { localStorage.setItem("BB_AL_GONE_V1", JSON.stringify(Array.from(bbALGone))); } catch (_g) {}
resolve(false);
};
} catch (_e) {
list.forEach(id => bbALGone.add(String(id))); try { localStorage.setItem("BB_AL_GONE_V1", JSON.stringify(Array.from(bbALGone))); } catch (_g) {}
bbALDropped(db);
resolve(false);
}
};
next();
});
bbALWriteChain = bbALWriteChain.then(del, del);
stored = await bbALWriteChain !== false;
if (stored && list.some(id => bbALGone.has(id))) {
list.forEach(id => bbALGone.delete(id));
try { localStorage.setItem("BB_AL_GONE_V1", JSON.stringify(Array.from(bbALGone))); } catch (_g) {}
}
}
try {
const key = "BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES", rows = JSON.parse(localStorage.getItem(key) || "[]");
if (Array.isArray(rows) && rows.length) localStorage.setItem(key, JSON.stringify(rows.filter(r => r && !set.has(String(r.id)))));
} catch (_ls) {}
try {
if (mirrorDelete) await mirrorDelete;
if (window.bbDurable) await window.bbDurable.flush();
} catch (_d) {}
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
try {
bbALVaultQueueDelete(list);
} catch (_vd) {}
return stored ? set.size : 0;
}
function bbALRowHasNoLine(m) {
if (!m || typeof m !== "object") return false;
const real = v => (typeof v === "number" || typeof v === "string" && v.trim() !== "") && Number.isFinite(Number(v));
if (real(m.line)) return false;
if (m.forecastOnly === true || real(m.projection)) return false;
const pick = String(m.pick || "").trim().toUpperCase();
return pick === "NO PLAY" || pick === "NAN";
}
async function bbALPurgeNoLineRecords() {
const doomed = [];
let dropped = 0, trimmed = 0, unsaved = false;
const cut = [];
(Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).forEach(b => {
if (!b || !Array.isArray(b.markets) || !b.markets.length) return;
const keep = b.markets.filter(m => {
if (!bbALRowHasNoLine(m)) return true;
if (m.result) return true;
return false;
});
if (keep.length === b.markets.length) return;
dropped += b.markets.length - keep.length;
if (!keep.length) {
doomed.push(String(b.id || ""));
return;
}
b.markets = keep;
try { bbALRecomputeBatch(b); } catch (_rE) {}
cut.push(b);
});
for (const b of cut) try { if (await bbALSaveBatch(b) === false) unsaved = true; else trimmed++; } catch (_sE) { unsaved = true; }
let deleted = 0;
const delIds = doomed.filter(Boolean);
if (delIds.length) {
try { deleted = await bbALDeleteBatches(delIds) || 0; } catch (_dE) { deleted = 0; }
}
const failed = unsaved || delIds.length !== doomed.length || delIds.length > 0 && !deleted;
if (dropped) {
if (!failed) g_bbAL.lastNotice = "No-line purge: permanently deleted " + dropped + " market record(s) that had no bookmaker line (" + trimmed + " run(s) trimmed, " + deleted + " run(s) removed entirely). They are never saved again.";
bbALInvalidateCaches(true);
bbALSaveMeta();
bbALNotify();
try { if (typeof engineDebug === "function") engineDebug("BBAL: no-line purge", {
dropped: dropped,
trimmed: trimmed,
deleted: deleted
}); } catch (_lE) {}
}
return {
failed: failed,
dropped: dropped,
trimmed: trimmed,
deleted: deleted
};
}
