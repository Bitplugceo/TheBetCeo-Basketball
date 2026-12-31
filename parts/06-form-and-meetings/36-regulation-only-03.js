/* PART of index.html. */
const valuesOk = values.length === 5 && values.every(v => Number.isInteger(v) && v >= 0);
if (!valuesOk) {
const displayedManual = parseFive(($(id) || {}).value);
if (!(displayedManual.length === 5 && displayedManual.every(v => validScoreValue(v, id)))) missing.push({
id: id,
label: "Team " + side + " " + metric.replace(/Scored|Allowed/, x => " " + x),
validDisplayed: values.filter(v => Number.isInteger(v) && v >= 0).length
});
return;
}
if (latestFt) {
const ftIdSet = new Set(latestFt.map(r => String(r && (r.eventId || r.id) || "")));
if (latest.some(r => {
const eid = String(r && (r.eventId || r.id) || "");
return !eid || !ftIdSet.has(eid);
})) issues.push("⚠️ Team " + side + " " + metric + ": series contains events outside the FT L5 sample.");
}
const displayed = parseFive(($(id) || {}).value);
if (displayed.length && displayed.length !== values.length || displayed.some((v, i) => v !== values[i])) issues.push("⚠️ Team " + side + " " + metric + ": displayed values/order do not match its canonical L5 ledger.");
});
});
} catch (_ledgerCheck) {
issues.push("⚠️ Canonical game-ledger validation could not be completed.");
}
const seenMissing = new Set;
const uniqueMissing = missing.filter(m => {
const k = String(m && m.id || m && m.label || "");
if (!k || seenMissing.has(k)) return false;
seenMissing.add(k);
return true;
});
return {
ok: issues.length === 0,
periods: req.periods,
issues: issues,
missing: uniqueMissing,
required: req.ids.length
};
}
function clearHistoryBeforeRetry() {
CORE_IDS.forEach(id => {
const el = $(id);
if (el) el.value = "";
});
[ "aAutoTag", "bAutoTag", "h2hAutoTag" ].forEach(tagId => {
const tag = $(tagId);
if (tag) tag.style.display = "none";
});
try {
if (typeof bbRefreshHomeVenueReadouts === "function") bbRefreshHomeVenueReadouts();
} catch (_eHvrClr) {}
