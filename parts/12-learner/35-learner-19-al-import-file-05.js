/* PART of index.html. Inside installBBAutonomousLearner, piece 19 of 26. */
let notice = "Import committed atomically (" + commit.storage + ").";
try {
notice = (await bbALAfterMerge(stats, "Import done")) + " Saved atomically (" + commit.storage + "). Re-grading and re-analysis are starting now.";
} catch (_afterMergeError) {
stats.postCommitWarnings = (stats.postCommitWarnings || 0) + 1;
}
try {
alert(notice);
} catch (_alertError) {}
return {
ok: true,
storage: commit.storage,
stats: Object.assign({}, stats),
committed: changedRows.length
};
} catch (e) {
const message = String(e && e.message || e);
if (durableCommit) {
try {
g_bbAL.lastNotice = "Import committed atomically; a post-commit notification step failed: " + message;
bbALSaveMeta();
bbALNotify();
} catch (_postCommitNotice) {}
return {
ok: true,
storage: durableCommit.storage,
stats: Object.assign({}, stats),
committed: durableRowsCommitted,
postCommitWarning: message
};
}
alert("Learner import failed; the staged import was not committed: " + message);
return {
ok: false,
error: message
};
} finally {
try {
if (input) input.value = "";
} catch (_e) {}
}
}
