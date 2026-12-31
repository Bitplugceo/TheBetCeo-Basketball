/* PART of index.html. */
/* LOCKED INPUT loadFixturesKbl: owner order, do not change. */
async function loadFixturesKbl(league, offset, myToken, absoluteDateKey) {
const sel = document.getElementById("fixtureSelect");
const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
try {
if (myToken !== _fixtureLoadToken) return;
const teamMap = await fetchKblTeamMap();
if (myToken !== _fixtureLoadToken) return;
let rows = [];
const todayKey = getLocalDateKey(0);
if (targetLocalKey === todayKey) {
try {
rows = await fetchKblTodayList({
maxAgeMs: 60 * 1e3
});
} catch (_eToday) {
rows = [];
}
}
{
let _rangeRows = [];
const y = Number(String(targetLocalKey).slice(0, 4));
const m = Number(String(targetLocalKey).slice(4, 6));
const d = Number(String(targetLocalKey).slice(6, 8));
const center = new Date(y, m - 1, d, 12, 0, 0, 0);
const from = new Date(center.getTime());
from.setDate(from.getDate() - 1);
const to = new Date(center.getTime());
to.setDate(to.getDate() + 1);
try {
_rangeRows = await fetchKblMatchList(kblYmd(from), kblYmd(to), "all", {
seasonGrade: 1,
maxAgeMs: 60 * 1e3
});
} catch (_eRange) {
if (!rows.length) throw _eRange;
_rangeRows = [];
}
rows = Array.isArray(rows) ? rows.slice() : [];
const _far = r => kblTruthy(r?.isEnded) ? 2 : kblTruthy(r?.isStarted) ? 1 : 0, _byK = new Map;
rows.concat(_rangeRows || []).forEach((r, i) => {
const k = String(r?.gmkey || r?.gmKey || "") || "row" + i, was = _byK.get(k);
if (!was || _far(r) > _far(was) || bbH2HHasInvalidSettlementStatus(r) && !bbH2HHasInvalidSettlementStatus(was)) _byK.set(k, r);
});
rows = [ ..._byK.values() ];
}
if (myToken !== _fixtureLoadToken) return;
const events = (rows || []).map(raw => kblNormalizeGame(raw, teamMap)).filter(g => {
if (!g?.date || !bbIsFutureFixtureDate(g.date)) return false;
if (!kblGameIsUpcoming(g) || kblGameIsLive(g)) return false;
if (typeof kblIsDomesticRegular !== "function" || !kblIsDomesticRegular(g)) return false;
if (getLocalDateKeyFromISO(g.date) !== targetLocalKey) return false;
return !!(g.home && g.away && g.home.code && g.away.code && g.home.code !== g.away.code);
}).sort((a, b) => new Date(a.date) - new Date(b.date));
if (!events.length) {
sel.innerHTML = '<option value="">No upcoming matches</option>';
return;
}
sel.innerHTML = '<option value="">— Select match —</option>';
events.forEach(g => {
const homeName = g.home?.name || "Home";
const awayName = g.away?.name || "Away";
const homeId = String(g.home?.code || "");
const awayId = String(g.away?.code || "");
const tipoff = formatFixtureTime(g.date);
const opt = document.createElement("option");
opt.value = String(g.id || g.gmkey || "");
opt.textContent = tipoff + " — " + homeName + " vs " + awayName;
opt.dataset.home = homeName;
opt.dataset.away = awayName;
opt.dataset.homeId = homeId;
opt.dataset.awayId = awayId;
opt.dataset.eventDate = g.date || "";
opt.dataset.eventTimestamp = "";
opt.dataset.source = "korea_kbl";
opt.dataset.sourceProvider = "kbl-official-domestic-regular";
opt.dataset.competitionId = "kbl:domestic-regular";
opt.dataset.seasonCategory = String(g.seasonCategory || "").toUpperCase();
sel.appendChild(opt);
});
} catch (e) {
if (myToken !== _fixtureLoadToken) return;
logDebug("loadFixturesKbl failed", e);
sel.innerHTML = '<option value="">' + bbFixtureFailMsg(e) + "</option>";
}
}
/* END LOCKED INPUT */
