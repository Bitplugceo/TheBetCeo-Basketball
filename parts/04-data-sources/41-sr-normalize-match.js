/* PART of index.html. */
/* LOCKED INPUT srRegisteredUtidForSeason: owner order, do not change. */
function srRegisteredUtidForSeason(league, seasonId) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
const sid = String(seasonId == null ? "" : seasonId).trim();
if (!key || !sid || typeof SR_LEAGUES !== "object" || !SR_LEAGUES[key]) return "";
const spec = SR_LEAGUES[key], sids = Array.isArray(spec.sids) ? spec.sids.map(String) : [];
const uts = Array.isArray(spec.ut) ? Array.from(new Set(spec.ut.map(String))) : [];
if (!sids.includes(sid)) return "";
if (uts.length !== 1) return "";
const ut = uts[0], utOwners = [], seasonOwners = [];
Object.keys(SR_LEAGUES).forEach(function(k) {
const v = SR_LEAGUES[k] || {};
if ((v.ut || []).some(x => String(x) === ut)) utOwners.push(k);
if ((v.sids || []).some(x => String(x) === sid)) seasonOwners.push(k);
});
if (utOwners.length !== 1 || utOwners[0] !== key || seasonOwners.length !== 1 || seasonOwners[0] !== key) return "";
return ut;
}
/* END LOCKED INPUT */
/* LOCKED INPUT srMatchStatusText: owner order, do not change. */
function srMatchStatusText(m) {
const vals = [];
const add = v => {
if (v == null) return;
if (typeof v === "string" || typeof v === "number") vals.push(String(v)); else if (typeof v === "object") [ v.name, v.description, v.short_name, v.shortName, v.value, v.status, v.type ].forEach(add);
};
add(m && m.status);
add(m && m.match_status);
add(m && m.matchStatus);
add(m && m.matchstatus);
add(m && m.status_name);
return vals.join(" ").toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}
/* END LOCKED INPUT */
/* LOCKED INPUT srIsCompletedMatchPayload: owner order, do not change. */
function srIsCompletedMatchPayload(m) {
if (!m || m.canceled === true || m.cancelled === true || m.postponed === true || m.abandoned === true || m.interrupted === true || m.walkover === true || m.forfeit === true || m.retired === true) return false;
const text = srMatchStatusText(m);
if (/\b(cancelled|canceled|postponed|abandoned|interrupted|delayed|walkover|forfeit|retired|suspended|live|started|in progress|not started|scheduled|created|scout abandoned|quarter|half|halftime|half time|pause|break|period)\b/.test(text)) return false;
const _sid = m.status && typeof m.status === "object" ? m.status._id : null;
if (_sid !== null && _sid !== undefined && _sid !== "" && [ 100, 110, 120 ].indexOf(Number(_sid)) !== -1) return true;
if (!text) {
const res = m.result || {};
const per = m.periods || {};
const h = Number(res.home), a = Number(res.away);
if (!(Number.isFinite(h) && Number.isFinite(a) && h > 0 && a > 0 && Number.isInteger(h) && Number.isInteger(a))) return false;
const _winner = res.winner;
if (_winner === "home" || _winner === "away" || _winner === 1 || _winner === 2) {
if (m.timeinfo && m.timeinfo.running === true) return false;
/* the named winner has the higher score, and the game is old enough to be over */
const homeWon = _winner === "home" || _winner === 1, began = Number(m.time && m.time.uts) * 1e3;
if (!(homeWon ? h > a : a > h)) return false;
return !(Number.isFinite(began) && began > 0 && Date.now() - began < 3 * 3600 * 1e3);
}
const sumSide = side => {
let s = 0, n = 0;
for (let i = 1; i <= 8; i++) {
const v = per["p" + i] && per["p" + i][side];
if (v == null || String(v).trim() === "") break;
const nV = Number(v);
if (!Number.isInteger(nV) || nV < 0) return null; /* only whole points prove a final score */
s += nV;
n++;
}
return n >= 2 ? s : null;
};
const sh = sumSide("home"), sa = sumSide("away");
if (!(sh === h && sa === a)) return false;
if (m.timeinfo && m.timeinfo.running === true) return false;
const _startMs = Number(m.time && m.time.uts) * 1e3;
if (Number.isFinite(_startMs) && _startMs > 0 && Date.now() - _startMs < 3 * 3600 * 1e3) return false;
let _nP = 0;
for (let i = 1; i <= 8; i++) {
const v = per["p" + i] && per["p" + i].home;
if (v == null || String(v).trim() === "") break;
_nP++;
}
let _regPn = null;
try {
_regPn = srRegPeriodsForUtid(m._utid);
} catch (_eRp2) {
_regPn = null;
}
if ((_regPn === 2 || _regPn === 4) && _nP < _regPn) return false;
return true;
}
/* "no result" and "not final" say the opposite */
if (/\b(no|not|never)\b[^.]*\b(ended|closed|complete|completed|finished|final|result)\b/.test(text)) return false;
return /\b(ended|closed|complete|completed|finished|final|result|after extra time|after overtime|after ot|aet|aot|match after penalties)\b/.test(text);
}
/* END LOCKED INPUT */
