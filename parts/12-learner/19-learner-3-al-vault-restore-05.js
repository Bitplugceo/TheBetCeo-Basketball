/* PART of index.html. Inside installBBAutonomousLearner, piece 3 of 26. */
const bits = [];
if (restored) bits.push("Restored " + restored + " run(s)");
if (mergedBatches) bits.push("merged results into " + mergedBatches + " run(s)");
if (mergedRemoved) bits.push("removed " + mergedRemoved + " stale record(s)");
g_bbAL.lastNotice = bits.join(" and ") + " from the cloud vault.";
try {
if (typeof bbALScheduleTraining === "function") bbALScheduleTraining(false);
} catch (_st) {}
bbALNotify();
}
} catch (e) {
ok = false;
g_bbAL.vault.status = "unavailable";
g_bbAL.vault.lastError = String(e && e.message || e);
} finally {
bbALVaultRestoreBusy = false;
}
return ok;
}
