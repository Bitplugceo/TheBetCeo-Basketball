/* PART of index.html. Inside , piece 5 of 15. */
var extra = "";
if (!rows.length) {
var noMatches = q ? "No leagues match your search for " + dayName + "." : day.total === 0 ? "No basketball matches found for " + dayName + "." : "The list has " + day.total + " match" + (day.total === 1 ? "" : "es") + " for " + dayName + ", but none map to a league in your engine.";
extra += '<div class="apMuted" style="padding:18px 8px">' + esc(noMatches) + "</div>";
}
if (day.unmatched.length) { try { bbApLog("WARN", "Competitions are not mapped to the engine league registry", { count: day.unmatched.length }); } catch (_unmappedLog) {} }
if (day.failedPages.length) extra += '<div class="apMuted" style="padding:10px 8px">Some pages of the game list failed to load. List may be incomplete. <button type="button" id="apLeagueRetry">Retry</button></div>';
if (!allFresh()) extra += '<div class="apMuted" style="padding:10px 8px;font-size:12px">Showing the saved list of games — refresh will retry automatically.</div>';
if ((!allFresh() || day.failedPages.length) && !_allRetryTimer) {
_allRetryTimer = setTimeout(function() {
_allRetryTimer = null;
if (!_allLoading && $("apLeagueModal").classList.contains("open")) allEnsureList(!!day.failedPages.length);
}, 6e4);
}
if (extra) list.insertAdjacentHTML("beforeend", extra);
if (az) {
az.innerHTML = "";
((have["#"] ? "#" : "") + "ABCDEFGHIJKLMNOPQRSTUVWXYZ").split("").forEach(function(L) {
var b = document.createElement("b");
b.textContent = L;
b.dataset.l = L;
if (!have[L]) b.className = "off";
az.appendChild(b);
});
}
if (countEl) countEl.textContent = rows.length + " shown · " + S.cfg.leagues.length + " selected";
}
