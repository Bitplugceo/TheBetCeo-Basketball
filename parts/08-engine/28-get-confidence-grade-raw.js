/* PART of index.html. */
function getConfidenceModelProvenance(league, marketKey = "ft") {
const model = bbSignalModelParams(league, marketKey);
const fittedN = bbStrictFinite(model?.n) ? Number(model.n) : 0;
const e = getMarketECE(league, marketKey);
const eceN = e && bbStrictFinite(e.n) ? Number(e.n) : 0;
const ece = e && bbStrictFinite(e.ece) ? Number(e.ece) : NaN;
const calibrated = eceN >= 30 && Number.isFinite(ece) && ece >= 0 && ece <= 1;
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "global").toLowerCase();
return {
modelType: "bb_signal_probability",
fallbackReason: calibrated ? null : "market_ece_calibration_not_validated",
settledResults: fittedN,
requiredResults: 30,
parameterFitMinimum: BB_SIGNAL_MIN_FIT_EVENTS,
calibrationSettledResults: eceN,
calibrationECE: Number.isFinite(ece) ? ece : null,
calibrationStatus: !calibrated ? "PROVISIONAL" : ece >= .15 ? "POOR" : ece >= .1 ? "WARNING" : "VALIDATED",
resolvedScope: (lk || "global") + "|" + bbSignalBucket(marketKey),
probabilitySource: model?.source || "league-scaled default",
modelVersion: typeof getCurrentModelVersion === "function" ? getCurrentModelVersion() : null,
calibrationVersion: null
};
}
function bbClearServedConfidence(params) {
try {
const mk = params && params.marketKey ? String(params.marketKey).trim().toLowerCase() : "";
if (mk && typeof window !== "undefined" && window.__BB_CONFIDENCE_SERVING) delete window.__BB_CONFIDENCE_SERVING[mk];
} catch (_e) {}
}
function getConfidenceGrade(params) {
return _bbGetConfidenceGradeRaw(params);
}
function _bbGetConfidenceGradeRaw(params) {
bbClearServedConfidence(params);
const {pick: pick, line: line, edge: edge, volatility: volatility, volLimit: volLimit, league: league = ""} = params || {};
const _mkForProbability = String(params?.marketKey || "ft").toLowerCase();
const _isMarginMarket = /^(winner|handicap)$/.test(_mkForProbability);
if (!pick || pick === "NO PLAY" || !_isMarginMarket && (!bbStrictFinite(line) || line <= 0) || !bbStrictFinite(edge)) {
return "NaN";
}
const edgePct = _isMarginMarket ? Math.abs(Number(edge)) : Math.abs(edge / line);
const volRatio = bbStrictFinite(volatility) && bbStrictFinite(volLimit) && Number(volLimit) > 0 ? Number(volatility) / Number(volLimit) : null;
const _pickSide = typeof getPickSideFromText === "function" ? getPickSideFromText(pick) : "";
if (!(_isMarginMarket ? [ "home", "away" ] : [ "over", "under" ]).includes(_pickSide)) return "NaN";
const _selectedEdge = selectedSideEdgeForProbability(edge, _pickSide);
const _outcome = bbSignalOutcomeProbabilities(_selectedEdge, league, _mkForProbability, _isMarginMarket && _mkForProbability !== "handicap" ? null : line, _pickSide);
let winProb = _outcome && Number.isFinite(_outcome.win) ? _outcome.win : NaN;
if (params && typeof params === "object") {
params.pushProbability = _outcome && Number.isFinite(_outcome.push) ? _outcome.push : null;
params.probabilityFittedN = _outcome && Number.isFinite(_outcome.fittedN) ? _outcome.fittedN : 0;
params.probabilitySource = _outcome?.source || "unavailable";
params.forecastErrorSD = _outcome && bbStrictFinite(_outcome.forecastErrorSD) ? Number(_outcome.forecastErrorSD) : null;
params.probabilitySigma = _outcome && bbStrictFinite(_outcome.probabilitySD) ? Number(_outcome.probabilitySD) : null;
params.forecastErrorN = _outcome && bbStrictFinite(_outcome.forecastErrorN) ? Number(_outcome.forecastErrorN) : 0;
params.forecastErrorMarketN = _outcome && bbStrictFinite(_outcome.forecastErrorMarketN) ? Number(_outcome.forecastErrorMarketN) : 0;
params.forecastErrorLeagueN = _outcome && bbStrictFinite(_outcome.forecastErrorLeagueN) ? Number(_outcome.forecastErrorLeagueN) : 0;
params.forecastErrorCompetitionN = _outcome && bbStrictFinite(_outcome.forecastErrorCompetitionN) ? Number(_outcome.forecastErrorCompetitionN) : 0;
params.forecastErrorTeamN = _outcome && bbStrictFinite(_outcome.forecastErrorTeamN) ? Number(_outcome.forecastErrorTeamN) : 0;
params.forecastErrorMatchupN = _outcome && bbStrictFinite(_outcome.forecastErrorMatchupN) ? Number(_outcome.forecastErrorMatchupN) : 0;
params.forecastErrorBias = _outcome && bbStrictFinite(_outcome.forecastErrorBias) ? Number(_outcome.forecastErrorBias) : null;
params.forecastErrorMae = _outcome && bbStrictFinite(_outcome.forecastErrorMae) ? Number(_outcome.forecastErrorMae) : null;
params.forecastErrorRmse = _outcome && bbStrictFinite(_outcome.forecastErrorRmse) ? Number(_outcome.forecastErrorRmse) : null;
params.forecastErrorScope = _outcome?.forecastErrorScope || null;
params.forecastErrorSource = _outcome?.forecastErrorSource || null;
params._confidenceTrace = {
modelType: "bb_signal_probability",
fallbackReason: params.probabilityFittedN >= BB_SIGNAL_MIN_FIT_EVENTS ? null : "signal_model_not_fitted",
edgePoints: Number(edge),
edgePct: edgePct,
volatility: bbStrictFinite(volatility) ? Number(volatility) : null,
volLimit: bbStrictFinite(volLimit) ? Number(volLimit) : null,
volRatio: volRatio,
pushProbability: params.pushProbability,
fittedN: params.probabilityFittedN,
forecastError: {
sd: params.forecastErrorSD,
probabilitySigma: params.probabilitySigma,
n: params.forecastErrorN,
marketN: params.forecastErrorMarketN,
leagueN: params.forecastErrorLeagueN,
competitionN: params.forecastErrorCompetitionN,
teamN: params.forecastErrorTeamN,
matchupN: params.forecastErrorMatchupN,
bias: params.forecastErrorBias,
mae: params.forecastErrorMae,
rmse: params.forecastErrorRmse,
scope: params.forecastErrorScope,
source: params.forecastErrorSource
}
};
}
if (params && typeof params === "object" && params._confidenceTrace) {
params._confidenceTrace.finalWinProbability = Number.isFinite(winProb) ? Number(winProb) : null;
}
if (!Number.isFinite(winProb)) {
engineDebug("getConfidenceGrade: non-finite winProb, forcing NaN sentinel", {
league: league,
marketKey: params?.marketKey,
edgePct: edgePct,
volRatio: volRatio,
sampleTier: params?.sampleTier ?? null,
hasH2H: params?.hasH2H ?? null
});
return "NaN";
}
const _gradeCapMeta = {
pushProbability: params?.pushProbability,
probabilityFittedN: params?.probabilityFittedN ?? bbSignalModelParams(league, params?.marketKey || "ft").n,
line: line,
edge: edge,
pick: pick,
marketKey: params?.marketKey || "ft"
};
const _decisiveWinProb = bbConditionalWinProbability(winProb, _gradeCapMeta.pushProbability);
const _grade = resolveConfidenceGradeFromWinProbability(_decisiveWinProb, league, params?.marketKey || "", _gradeCapMeta);
if (params && typeof params === "object") {
if (_gradeCapMeta._d13Capped) {
params._d13Capped = true;
params._d13Ece = _gradeCapMeta._d13Ece;
params._d13N = _gradeCapMeta._d13N;
params._d13Cap = _gradeCapMeta._d13Cap;
}
params._confidenceDisplayGrade = _grade;
params.confidence = /^[ABC]$/.test(String(_grade)) ? _grade : null;
params.winProbability = Number.isFinite(winProb) ? Number(winProb) : NaN;
params.decisiveWinProbability = Number.isFinite(_decisiveWinProb) ? Number(_decisiveWinProb) : NaN;
params.confidenceTrace = params._confidenceTrace && typeof params._confidenceTrace === "object" ? {
...params._confidenceTrace
} : null;
params.confidenceTrace && (params.confidenceTrace.finalWinProbability = params.winProbability);
if (params.confidenceTrace) {
params.confidenceTrace.d13 = params._d13Capped ? {
capped: true,
ece: params._d13Ece,
n: params._d13N,
cap: params._d13Cap
} : {
capped: false
};
}
try {
const _mk = String(params.marketKey || "ft").trim().toLowerCase();
if (typeof window !== "undefined") {
window.__BB_CONFIDENCE_SERVING = window.__BB_CONFIDENCE_SERVING || {};
window.__BB_CONFIDENCE_SERVING[_mk] = {
winProbability: params.winProbability,
decisiveWinProbability: params.decisiveWinProbability,
pushProbability: params.pushProbability,
lossProbability: Number.isFinite(params.winProbability) ? Math.max(0, 1 - Number(params.winProbability) - (Number(params.pushProbability) || 0)) : NaN,
confidenceTrace: params.confidenceTrace ? {
...params.confidenceTrace
} : null,
grade: _grade,
modelType: params._modelType || null,
fittedN: bbStrictFinite(params.probabilityFittedN) ? Number(params.probabilityFittedN) : bbStrictFinite(params._confidenceTrace?.fittedN) ? Number(params._confidenceTrace.fittedN) : null,
modelScope: params._modelScope || null
};
}
} catch (_serveStore) {}
}
return _grade;
}
function readLooseSeries(id) {
const parsedSeries = parseGames(id);
if (Array.isArray(parsedSeries)) return parsedSeries;
return [];
}
function applyAvailabilityLayer() {
if (typeof AppState === "undefined" || !AppState.injuries) return;
[ "A", "B" ].forEach(function(side) {
const inj = AppState.injuries[side] || defaultInjuryMeta();
if (inj.fetchFailed) {
inj.highUncertainty = true;
inj.minutesUnknownDTD = true;
}
if (!bbStrictFinite(inj.scoringMult)) inj.scoringMult = 1;
AppState.injuries[side] = inj;
});
}
const FIELD_GROUPS = {
markets: [ "ftMarket", "hcpMarket", "h1Market", "h2Market", "teamAQ1Market", "teamBQ1Market", "teamAMarket", "teamBMarket", "h1TeamAMarket", "h1TeamBMarket", "q1Market", "q2Market", "q3Market", "q4Market", "hqMarket", "lqMarket" ],
teamAOverall: [ "aFTScored", "a1HScored" ],
teamBOverall: [ "bFTScored", "b1HScored" ],
h2h: [ "aFTH2H", "bFTH2H", "a1HH2H", "b1HH2H", "a2HH2H", "b2HH2H" ],
autoTags: [ "aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag" ],
periodInputs: [ "a1HScored", "a1HAllowed", "b1HScored", "b1HAllowed", "a1HH2H", "b1HH2H", "h1Market" ]
};
function setFieldValues(ids, value = "") {
ids.forEach(id => {
const el = document.getElementById(id);
if (el) el.value = value;
});
}
function setDisplayValues(ids, displayValue) {
ids.forEach(id => {
const el = document.getElementById(id);
if (el) el.style.display = displayValue;
});
}
function hideInjuryBox() {}
function clearSideFields(side) {
const prefix = side === "A" ? "a" : "b";
[ "FTScored", "FTAllowed", "1HScored", "1HAllowed", "2HScored", "2HAllowed" ].forEach(suffix => {
const el = document.getElementById(prefix + suffix);
if (el) el.value = "";
});
try {
if (typeof bbQxClearQuarterInputs === "function") bbQxClearQuarterInputs(side);
} catch (_e) {}
const tag = document.getElementById(prefix + "AutoTag");
if (tag) tag.style.display = "none";
if (side === "A" || side === "B") {
if (!AppState.injuries) AppState.injuries = {
A: defaultInjuryMeta(),
B: defaultInjuryMeta()
};
AppState.injuries[side] = defaultInjuryMeta();
}
}
function clearH2HFields() {
[ "aFTH2H", "bFTH2H", "a1HH2H", "b1HH2H", "a2HH2H", "b2HH2H", ...BB_H2H_Q_IDS ].forEach(id => {
const el = document.getElementById(id);
if (el) el.value = "";
});
const h2hTag = document.getElementById("h2hAutoTag");
if (h2hTag) h2hTag.style.display = "none";
}
function clearAutoFill(changedSide = null) {
unlockFetchBtn();
setStatusText("", "");
setFetchAuditIssues([]);
resetResultsTable();
if (changedSide === "A" || changedSide === "B") {
AppState.context.data = defaultMassacreFetchContext();
selectedTeamIds[changedSide] = null;
g_lastFetchedTeams[changedSide] = "";
setManualSource(changedSide);
if (changedSide === "A") {
g_injA = defaultInjuryMeta();
hideInjuryBox("A");
}
if (changedSide === "B") {
g_injB = defaultInjuryMeta();
hideInjuryBox("B");
}
clearSideFields(changedSide);
clearH2HFields();
}
validateFetchSection();
}
function updateSectionLocks() {
const league = document.getElementById("leagueSelect")?.value || "";
if (!league) {
[ "espnSection", "marketSection", "teamASection", "teamBSection", "h2hSection" ].forEach(lockSection);
return;
}
unlockSection("marketSection");
unlockSection("teamASection");
unlockSection("teamBSection");
unlockSection("h2hSection");
unlockSection("espnSection");
}
function getDateKeyLocal(dateObj) {
const d = new Date(dateObj);
if (isNaN(d.getTime())) return "";
const y = d.getFullYear();
const m = String(d.getMonth() + 1).padStart(2, "0");
const day = String(d.getDate()).padStart(2, "0");
return "" + y + m + day;
}
function getLocalDateKey(daysAhead = 0) {
const d = new Date;
d.setHours(12, 0, 0, 0);
d.setDate(d.getDate() + daysAhead);
return getDateKeyLocal(d);
}
function bbRealDay(y, mo, d) {
const t = new Date(Number(y), Number(mo) - 1, Number(d), 12, 0, 0, 0);
return t.getFullYear() === Number(y) && t.getMonth() === Number(mo) - 1 && t.getDate() === Number(d) ? t : null;
}
function getLocalDateKeyFromISO(iso) {
const only = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
if (only) { const t = bbRealDay(only[1], only[2], only[3]); return t ? getDateKeyLocal(t) : ""; }
const d = new Date(iso);
if (isNaN(d.getTime())) return "";
d.setHours(12, 0, 0, 0);
return getDateKeyLocal(d);
}
function setFixtureDay(offsetOrDate) {
const todayBtn = document.getElementById("fixturesTodayBtn");
const tomorrowBtn = document.getElementById("fixturesTomorrowBtn");
if (!todayBtn || !tomorrowBtn) return;
const isAbs = typeof offsetOrDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(offsetOrDate);
todayBtn.classList.toggle("active", !isAbs && offsetOrDate === 0);
tomorrowBtn.classList.toggle("active", !isAbs && offsetOrDate === 1);
if (!isAbs && (offsetOrDate === 0 || offsetOrDate === 1)) {
window.__bbFixtureDay = offsetOrDate;
try { if (window.bbDayLeagues) window.bbDayLeagues.apply(); } catch (_dl) {}
}
}
function bbShiftDateKey(key, days) {
const m = String(key || "").match(/^(\d{4})(\d{2})(\d{2})$/);
if (!m) return "";
const d = bbRealDay(m[1], m[2], m[3]);
if (!d) return "";
d.setDate(d.getDate() + (Number(days) || 0));
return getDateKeyLocal(d);
}
function dateStringToLocalKey(dateStr) {
const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m || !bbRealDay(m[1], m[2], m[3])) return "";
return m[1] + m[2] + m[3];
}
function formatFixtureTime(dateStr) {
if (!dateStr) return "NaN";
try {
return bbFmt12DateTime(dateStr);
} catch (e) {
return "NaN";
}
}
var BB_SEASON_START_MONTH = {
china_cba_preseason: 8,
republic_of_korea_kbl_cup: 9,
usa_college_basketball_crown: 10,
usa_college_basketball_invitational: 10,
usa_college_insider_tournament: 10,
usa_national_invitation_tournament: 10,
usa_nba_cup_2026: 9,
usa_nba_g_league_tip_off_tournament: 10,
usa_nba_preseason: 9,
usa_ncaa_division_i_national_championship: 10,
usa_ncaa_division_i_national_championship_women: 10,
usa_ncaa_division_iii_national_championship: 10,
usa_the_basketball_classic: 10,
nba: 9,
ncaa: 10,
ncaaw: 10,
nba_gl: 10,
euroleague: 8,
eurocup: 8,
champions_league: 8,
acb: 8,
lba: 8,
bbl: 8,
turkey_bsl: 8,
ausnbl: 9,
bleague: 8,
united_league: 9,
proa: 8,
korea_kbl: 9,
cba: 10,
aba: 8,
aba_pre: 8
};
var BB_SINGLE_YEAR_LEAGUES = [ "australia_nbl1", "australia_nbl1_wildcard", "brazil_catarinense", "brazil_paulista_divisao_especial_a_1", "indonesia_ibl_all_indonesian", "international_aba_liga_2", "international_alpe_adria_cup", "international_asean_basketball_league", "international_asia_cup_qualification", "international_asian_games", "international_balkan_league", "international_baltic_basketball_league", "international_basketball_supercup", "international_champions_league_americas", "international_champions_league_asia_east", "international_commonwealth_games", "international_czech_slovak_cup", "international_estonian_latvian_league", "international_eurochallenge", "international_euroleague_supercup_2026", "international_european_north_basketball_league", "international_fiba_afrobasket", "international_fiba_afrocan", "international_fiba_americas_league", "international_fiba_americup_qualifiers", "international_fiba_asia_cup", "international_fiba_europe_cup", "international_fiba_s_american_ch_sh", "international_liga_aba_super_cup", "international_liga_sudamericana", "international_olympic_tournament", "international_pan_american_games", "international_sea_games", "international_the_asian_tournament", "international_u17_world_cup", "international_u18_ec_div_a", "international_u18_ec_div_b", "international_u18_european_challengers", "international_u18_fiba_americup", "international_u18_fiba_asia_cup", "international_u18_next_generation_tournament", "international_u19_world_championship", "international_u20_central_american_and_caribbean_games", "international_u20_european_challengers", "international_u22_torneo_interligas", "international_united_cup", "international_united_league_super_cup", "international_wasl_final_8", "international_wasl_gulf_league", "international_wasl_west_asia", "international_william_jones_cup", "philippines_pba_on_tour", "uruguay_liga_de_ascenso", "usa_wnba_commissioners_cup", "cebl", "pba", "phil_mpbl", "indonesia_ibl", "fiba_wc", "fiba_eb", "fiba_u20eb_a", "fiba_u20eb_b", "fiba_ac", "fiba_wc_q_africa", "fiba_wc_q_americas", "fiba_wc_q_asia", "fiba_wc_q_europe", "fiba_eb_q", "puerto_rico_bsn", "chile_lnb", "chile_lnb2", "el_salvador_lmb", "uruguay_lub", "venezuela_sl", "nznbl", "aus_nbl1_east", "aus_nbl1_north", "aus_nbl1_south", "aus_nbl1_west", "aus_big_v", "nba_summer", "colombia_wplay", "paraguay_lnb", "fiba_intercontinental_cup", "vietnam_vba", "thailand_tbl", "safrica_bnl", "bolivia_libobasquet", "costarica_lsb"];
function getCurrentSeasonYear(league) {
const now = new Date;
const year = now.getUTCFullYear();
const month = now.getUTCMonth();
const l = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
const LEAGUE_SEASON_START_MONTH = BB_SEASON_START_MONTH;
if (Object.prototype.hasOwnProperty.call(LEAGUE_SEASON_START_MONTH, l)) {
const startMonth = LEAGUE_SEASON_START_MONTH[l];
return month >= startMonth ? year + 1 : year;
}
if (l === "wnba" || l === "wnba_pre") return month < 4 ? year - 1 : year;
const singleYearLeagues = BB_SINGLE_YEAR_LEAGUES;
if (singleYearLeagues.includes(l)) return year;
return month < 8 ? year - 1 : year;
}
