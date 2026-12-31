/* PART of index.html. */
const BB_EURO_TEAM_MARKS = new Set([ "B", "II", "III", "U16", "U17", "U18", "U19", "U20", "U21", "U22", "U23", "W", "WOMEN", "WOMENS", "YOUTH", "RESERVES", "JUNIORS" ]);
/* LOCKED INPUT euroleagueCodeMatchesName: owner order, do not change. */
function euroleagueCodeMatchesName(code, name, clubs, allGames) {
const c = String(code || "").toUpperCase();
const n = _euroNormName(name);
if (!c || !n) return false;
const entries = _euroCollectClubEntries(clubs, allGames);
const names = entries.get(c);
if (!names || !names.size) return false;
if (n === c) return true;
const parts = v => bbEuroNameTokens(v).filter(t => BB_EURO_TEAM_MARKS.has(t)).sort().join(" "), own = parts(name);
for (const x of names) {
const xn = _euroNormName(x);
if (xn === n) return true;
/* the women, the second and the youth team of a club are other teams */
if (x === xn && Array.from(names).some(y => y !== x && _euroNormName(y) === x) || parts(x) !== own) continue;
if (xn.length >= 5 && n.length >= 5 && (xn.includes(n) || n.includes(xn))) return true;
if (bbEuroAliasMatch(name, x)) return true;
}
return false;
}
/* END LOCKED INPUT */
function resolveEuroleagueTeamCode(nameOrCode, clubs, allGames) {
const raw = String(nameOrCode || "").trim();
if (!raw) return null;
const norm = _euroNormName(raw);
if (!norm) return null;
const entries = _euroCollectClubEntries(clubs, allGames);
if (!entries.size) return null;
const upper = raw.toUpperCase();
if (entries.has(upper)) return upper;
const exactCodes = [];
for (const [code, names] of entries) if (names.has(norm)) exactCodes.push(code);
if (exactCodes.length === 1) return exactCodes[0];
if (exactCodes.length > 1) return null;
if (norm.length < 5) return null;
const ranked = [];
for (const [code, names] of entries) {
let score = 0;
for (const candidate of names) {
if (candidate.length < 5) continue;
const alias = bbEuroAliasMatch(raw, candidate) ? .96 : 0;
const fuzzy = typeof bbSportyNameScore2 === "function" && typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(raw, candidate) ? bbSportyNameScore2(raw, candidate) : 0;
if (Math.max(alias, fuzzy) > score) score = Math.max(alias, fuzzy);
}
ranked.push({
code: code,
score: score
});
}
ranked.sort((a, b) => b.score - a.score);
return ranked.length && ranked[0].score >= .92 && (!ranked[1] || ranked[0].score - ranked[1].score >= .12) ? ranked[0].code : null;
}
/* why the matches could not be loaded, and what to do about it */
