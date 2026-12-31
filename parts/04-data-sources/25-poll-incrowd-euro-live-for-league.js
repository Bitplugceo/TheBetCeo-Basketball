/* PART of index.html. */
async function findIncrowdEuroGameByEventId(league, eventId, opts) {
const eid = String(eventId || "");
if (!eid) return null;
if (/^manual[-_]/i.test(eid)) return null;
const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 1e4;
const {primary: primary, previous: previous, competition: competition} = getEuroleagueSeasonCodes(league);
const _rdSeason = await Promise.all([ primary, previous ].map(code => fetchEuroleagueSeasonGames(code, competition, {
maxAgeMs: maxAgeMs
}).then(games => ({
code: code,
games: games
}), e => ({
code: code,
e: e
}))));
for (const r of _rdSeason) {
if (r.e) {
if (typeof engineDebug === "function") engineDebug("findIncrowdEuroGame ByEventId season failed", {
code: r.code,
error: String(r.e && r.e.message || r.e)
});
continue;
}
const hit = matchIncrowdGameByEventId(r.games, eid);
if (hit) return hit;
}
const _rdLive = await Promise.all([ primary, previous ].map(code => fetchApiLiveEuroSeasonGames(code, competition).then(games => games, () => null)));
for (const games of _rdLive) {
const hit = games && matchIncrowdGameByEventId(games, eid);
if (hit) return hit;
}
return null;
}
async function enrichIncrowdGameWithLiveHeader(g) {
if (!g || euroleagueGameIsPlayed(g)) return g;
const seasonCode = g?.season?.code || String(g?.identifier || "").split("_")[0] || "";
const gameCode = g?.code != null ? g.code : String(g?.identifier || "").split("_")[1];
if (!seasonCode || gameCode == null || gameCode === "") return g;
try {
const url = "https://live.euroleague.net/api/Header?gamecode=" + encodeURIComponent(String(gameCode)) + "&seasoncode=" + encodeURIComponent(String(seasonCode));
const hdr = await proxyFetch(url, 6e3).catch(() => null);
if (!hdr || typeof hdr !== "object") return g;
const out = Object.assign({}, g);
const sides = euroleagueGameSides(g);
out.home = Object.assign({}, sides.home || {});
out.away = Object.assign({}, sides.away || {});
const sa = bbWholeScore(hdr.ScoreA), sb = bbWholeScore(hdr.ScoreB);
if (Number.isFinite(sa)) out.home.score = sa;
if (Number.isFinite(sb)) out.away.score = sb;
if (hdr.RemainingPartialTime != null) out.remainingTime = String(hdr.RemainingPartialTime).trim();
if (hdr.GameTime != null && !out.minute) out.minute = String(hdr.GameTime).trim();
if (hdr.Live === true && String(out.status || "").toLowerCase() === "confirmed") {
out.status = "playing";
}
return out;
} catch (_e) {
return g;
}
}
function bbLiveScoreOf(c) {
const v = c && c.score;
return v == null || typeof v === "boolean" || String(v).trim() === "" || !Number.isInteger(Number(v)) || Number(v) < 0 ? null : Number(v);
}
