/* PART of index.html. */
function bbH2HVerifyIncrowdEuroFeedScope(ev, league) {
if (!ev || typeof ev !== "object") return {
verified: false,
key: ""
};
const normalized = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase();
if (normalized !== "euroleague" && normalized !== "eurocup") return {
verified: false,
key: ""
};
const meta = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(league) : null;
const expectedCode = String(meta && meta.competition || "").toUpperCase();
if (expectedCode !== "E" && expectedCode !== "U") return {
verified: false,
key: ""
};
const source = String(ev.__bbSourceProvider || ev.feedScopeProvider || ""), code = String(ev.__bbFeedCompetitionCode || ev.feedCompetitionCode || "").toUpperCase();
const season = String(ev.__bbSeasonCode || ev.feedSeasonCode || "").toUpperCase(), eventId = String(ev.id || ev.identifier || ev.eventId || "");
if (!eventId || source !== "incrowd-euro:" + expectedCode || code !== expectedCode || !new RegExp("^" + expectedCode + "\\d{4}$").test(season)) return {
verified: false,
key: ""
};
return {
verified: true,
key: "incrowd-euro:" + expectedCode,
competitionCode: expectedCode,
seasonCode: season,
eventId: eventId,
actualCompetitionId: bbH2HEventCompetitionId(ev)
};
}
function bbH2HVerifyKblOfficialFeedScope(ev, league) {
if (!ev || typeof ev !== "object") return {
verified: false,
key: ""
};
const normalized = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || ev.league || ev.competition || "") : String(league || ev.league || ev.competition || "").toLowerCase();
if (normalized !== "korea_kbl") return {
verified: false,
key: ""
};
const eventId = String(ev.id || ev.gmkey || ev.eventId || ev.identifier || "").trim();
const category = String(ev.seasonCategory || ev.sc || "").toUpperCase();
const source = String(ev.feedScopeProvider || "");
const scopeKey = String(ev.feedScopeKey || "");
const actual = bbH2HEventCompetitionId(ev);
const provider = String(ev.provider || "").toLowerCase();
const verified = !!eventId && !actual && provider === "kbl" && ev.feedScopeVerified === true && source === "kbl-official-domestic-regular" && scopeKey === "kbl:domestic-regular" && [ "R", "P", "PO", "PS" ].includes(category);
return {
verified: verified,
key: verified ? "kbl:domestic-regular" : "",
eventId: eventId,
actualCompetitionId: actual,
seasonCategory: category
};
}
