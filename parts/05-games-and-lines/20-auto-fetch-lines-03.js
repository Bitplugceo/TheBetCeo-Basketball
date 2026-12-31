/* PART of index.html. */
filled: filled,
kept: kept,
skipped: ap.skipped,
missing: ap.missing
};
})();
let timer = 0;
const timeout = new Promise(res => {
timer = setTimeout(() => res({
ok: false,
reason: "timeout"
}), BB_AUTO_LINES_TIMEOUT_MS);
});
return Promise.race([ work, timeout ]).then(out => {
clearTimeout(timer);
if (out && out.reason === "timeout" && !stale()) bbAutoLinesStatus("Market lines timed out — enter them manually.", "warn");
if (out && out.reason === "timeout") timedOut = true;
return out;
}, err => {
clearTimeout(timer);
try {
if (!stale()) bbAutoLinesStatus("Market lines unavailable — enter them manually.", "warn");
engineDebug("auto market lines: failed", {
match: label,
error: String(err && err.message || err).slice(0, 200)
});
} catch (_d) {}
return {
ok: false,
reason: "error"
};
});
} catch (e) {
return Promise.resolve({
ok: false,
reason: "error"
});
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT onFixtureSelect: owner order, do not change. */
function onFixtureSelect() {
const select = document.getElementById("fixtureSelect");
const opt = select && select.options[select.selectedIndex];
if (!opt || !opt.value) {
bbWipeMatchState("select-match placeholder");
return;
}
pickFixture(opt.dataset.home || "", opt.dataset.homeId || "", opt.dataset.away || "", opt.dataset.awayId || "", opt.dataset.eventDate || "");
try {
bbPackTouch(opt);
} catch (_bpt) {}
}
/* END LOCKED INPUT */
