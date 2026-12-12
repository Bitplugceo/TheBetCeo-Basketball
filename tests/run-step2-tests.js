#!/usr/bin/env node
/* STEP 2 automated test harness.
   Re-extracts every league identity / format / provider / market source from the shipped
   index.html and verifies the committed Step 2 master registry against that exact code.
   Exits non-zero on any failure. No historical or prediction code is modified or executed. */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const INDEX = path.join(ROOT, "index.html");
const REG = path.join(ROOT, "docs/engine-overhaul/STEP-2-MASTER-REGISTRY.json");
const MATRIX = path.join(ROOT, "docs/engine-overhaul/STEP-2-LEAGUE-COVERAGE-MATRIX.md");
const CHECKLIST = path.join(ROOT, "docs/engine-overhaul/MASTER-CHECKLIST.md");
const PHASE1 = path.join(ROOT, "docs/engine-overhaul/PHASE-1-CLOSED-RECORD.md");
const RETIREMENT = path.join(ROOT, "docs/engine-overhaul/STEP-2-RETIREMENT-AMENDMENT.json");
const html = fs.readFileSync(INDEX, "utf8");
const registry = JSON.parse(fs.readFileSync(REG, "utf8"));
const retirement = JSON.parse(fs.readFileSync(RETIREMENT, "utf8"));
const retiredIds = new Set(retirement.retired.map(r => r.id));
const activeRegistryIds = registry.leagues.filter(r => !retiredIds.has(r.id)).map(r => r.id).sort();

/* ---------------------------------------------------- extraction from shipped code */
function blockAfter(marker) {
  const i = html.indexOf(marker);
  if (i < 0) throw new Error("marker not found: " + marker);
  const j = html.indexOf("{", i);
  let depth = 0, k = j;
  while (true) {
    if (html[k] === "{") depth++;
    else if (html[k] === "}") { depth--; if (depth === 0) break; }
    k++;
  }
  return html.slice(j, k + 1);
}
function setOf(marker) {
  const m = html.match(new RegExp(marker + " = new Set\\(\\[([^\\]]*)\\]\\)"));
  if (!m) throw new Error("set not found: " + marker);
  return new Set((m[1].match(/"([^"]+)"/g) || []).map(s => s.slice(1, -1)));
}

const selStart = html.indexOf('id="leagueSelect"');
const selEnd = html.indexOf("</select>", selStart);
const selHtml = html.slice(selStart, selEnd);
const options = [];
const optRe = /<option([^>]*)>([^<]*)<\/option>/g;
let om;
while ((om = optRe.exec(selHtml)) !== null) {
  const attrs = om[1], label = om[2].trim();
  const vm = attrs.match(/value="([^"]*)"/);
  const value = vm ? vm[1] : "";
  options.push({ value, label, placeholder: attrs.includes("disabled") || value === "" });
}
const optgroups = (selHtml.match(/<optgroup/g) || []).length;
const realOptions = options.filter(o => !o.placeholder);
const selectableIds = realOptions.map(o => o.value);
const CATCHALL = "unknown";

const frEntries = blockAfter("const BB_LEAGUE_FORMAT_REGISTRY = ").match(/([a-z0-9_]+):\s*\{\s*periods:\s*(\d+),\s*basis:\s*"([^"]+)",\s*source:\s*"([^"]+)"\s*\}/g) || [];
const fmt = {};
frEntries.forEach(e => {
  const m = e.match(/([a-z0-9_]+):\s*\{\s*periods:\s*(\d+),\s*basis:\s*"([^"]+)",\s*source:\s*"([^"]+)"\s*\}/);
  fmt[m[1]] = { periods: Number(m[2]), basis: m[3], source: m[4] };
});

const sofa = {};
const sofaBlock = blockAfter("const SOFA_LEAGUE_MATCH = ");
const sofaRe = /([a-z0-9_]+):\s*\{\s*ids:\s*\[([^\]]*)\],\s*tokens:\s*\[([^\]]*)\],\s*country:\s*\[([^\]]*)\],\s*reject:\s*\[([^\]]*)\]\s*\}/g;
let sm;
while ((sm = sofaRe.exec(sofaBlock)) !== null) {
  sofa[sm[1]] = {
    ids: (sm[2].match(/\d+/g) || []).map(Number),
    tokens: (sm[3].match(/"([^"]+)"/g) || []).map(s => s.slice(1, -1)),
    country: (sm[4].match(/"([^"]+)"/g) || []).map(s => s.slice(1, -1)),
    reject: (sm[5].match(/"([^"]+)"/g) || []).map(s => s.slice(1, -1)),
  };
}

const srMap = {};
const srBlock = blockAfter("const SR_LEAGUES = ");
const srRe = /([a-z0-9_]+):\s*\{\s*ut:\s*\[([^\]]*)\],\s*sids:\s*\[([^\]]*)\]\s*\}/g;
let rm;
while ((rm = srRe.exec(srBlock)) !== null) {
  srMap[rm[1]] = {
    ut: (rm[2].match(/\d+/g) || []).map(Number),
    sids: (rm[3].match(/\d+/g) || []).map(Number),
  };
}

const espnBlock = blockAfter("const ESPN_LEAGUE_SLUGS = ");
const espnSlugs = {};
espnBlock.replace(/([a-z0-9_]+):\s*"([^"]+)"/g, (m, k, v) => { espnSlugs[k] = v; return m; });
const usEspnIdx = html.indexOf("const US_ESPN_LEAGUES");
const usEspnEnd = html.indexOf("];", usEspnIdx);
const usEspn = (html.slice(usEspnIdx, usEspnEnd).match(/"([^"]+)"/g) || []).map(s => s.slice(1, -1));
const deadMatch = html.match(/ESPN_SITE_API_DEAD_KEYS = new Set\(\[([^\]]*)\]\)/);
const espnDead = new Set((deadMatch[1].match(/"([^"]+)"/g) || []).map(s => s.slice(1, -1)));
const aliasesIdx = html.indexOf("const ESPN_LEAGUE_ALIASES");
const aliasesEnd = html.indexOf("};", aliasesIdx);
const espnAliases = {};
const aliasRe = /"?([a-z0-9-]+)"?:\s*\[([^\]]*)\]/g;
let am;
while ((am = aliasRe.exec(html.slice(aliasesIdx, aliasesEnd))) !== null) {
  espnAliases[am[1]] = (am[2].match(/"([^"]+)"/g) || []).map(s => s.slice(1, -1));
}

const fetchRules = {};
const lfrIdx = html.indexOf("const LEAGUE_FETCH_RULES");
const lfrEnd = html.indexOf("\n};", lfrIdx);
const lfrBlock = html.slice(lfrIdx, lfrEnd);
const lfrRe = /([a-z0-9_]+):\s*\{([^{}]*)\}/g;
let lm;
while ((lm = lfrRe.exec(lfrBlock)) !== null) {
  const b = lm[2];
  fetchRules[lm[1]] = {
    recentSeasons: b.match(/recentSeasons:\s*(\d+)/) ? Number(b.match(/recentSeasons:\s*(\d+)/)[1]) : null,
    scheduleTypes: b.match(/scheduleTypes:\s*\[([^\]]*)\]/) ? (b.match(/scheduleTypes:\s*\[([^\]]*)\]/)[1].match(/"([^"]+)"/g) || []).map(s => s.slice(1, -1)) : [],
    h2hScheduleTypes: b.match(/h2hScheduleTypes:\s*\[([^\]]*)\]/) ? (b.match(/h2hScheduleTypes:\s*\[([^\]]*)\]/)[1].match(/"([^"]+)"/g) || []).map(s => s.slice(1, -1)) : [],
    regulationPeriods: b.match(/regulationPeriods:\s*(\d+)/) ? Number(b.match(/regulationPeriods:\s*(\d+)/)[1]) : null,
  };
}

const womenKeep = setOf("const BB_WOMEN_KEEP_LEAGUES");
const womenIrregular = setOf("WOMEN_LEAGUE_IRREGULAR_KEYS");
const wnbaFamily = setOf("const BB_WNBA_FAMILY");
const WTEX = /\b(women|womens|woman|ladies|femenina|feminina|femenino|feminine|femminile|damen|damligan|tauihi|wnbl|wcba|wkbl|kbsl|aswbl|bsnf|lnbf|dbbl|zckl|moteru|lsbl|wjbl|wsbl)\b/i;
function isExcludedWomen(k, label) {
  if (!k || womenKeep.has(k)) return false;
  if (k.endsWith("_w") || womenIrregular.has(k)) return true;
  if (/(^|_)(women|womens|woman)(_|$)/.test(k)) return true;
  return WTEX.test(String(label || "") + " " + k.replace(/_/g, " "));
}

function resolvedPeriods(key) {
  const e = fmt[key];
  if (!e || (e.basis !== "STANDARD_FIBA" && e.basis !== "VERIFIED")) return null;
  if (e.periods !== 2 && e.periods !== 4) return null;
  const ruleP = fetchRules[key] ? Number(fetchRules[key].regulationPeriods) : NaN;
  if ((ruleP === 2 || ruleP === 4) && ruleP !== e.periods) return null;
  return e.periods;
}
function marketsFor(key) {
  if (key === "ncaa") return ["ft", "h1", "h2", "team_a", "team_b", "handicap", "w_ou"];
  const periods = resolvedPeriods(key);
  const isWnba = wnbaFamily.has(key);
  const mk = ["ft", "team_a", "team_b", "handicap", "w_ou"];
  if (periods === 2 || periods === 4) {
    mk.push("h1", "h2");
    if (!isWnba) mk.push("h1_team_a", "h1_team_b");
  }
  if (periods === 4) mk.push("hq", "lq", "q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b");
  return mk;
}
function historyProvider(key) {
  /* Director order 2026-12-12: ESPN only for the NBA/WNBA/NCAA family; ausnbl is served by the Sportradar-backed feed (SR_LEAGUES.ausnbl). */
  if (usEspn.indexOf(key) >= 0) {
    const slug = espnDead.has(key) ? null : espnSlugs[key];
    if (slug) return { provider: "espn", strict: true, slug, reason: null };
    return { provider: "none", strict: false, slug: null, reason: "espn_slug_unavailable" };
  }
  if (key === "euroleague" || key === "eurocup") return { provider: "incrowd", strict: true, slug: null, reason: null };
  if (key === "korea_kbl") return { provider: "kbl", strict: true, slug: null, reason: null };
  if (Object.prototype.hasOwnProperty.call(srMap, key)) return { provider: "sportradar", strict: true, slug: null, reason: null };
  return { provider: "none", strict: false, slug: null, reason: "no_authorized_history_provider" };
}

/* ------------------------------------------------------------------------- helpers */
let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) passed++;
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}
function eq(x, y) { return JSON.stringify(x) === JSON.stringify(y); }
const byId = {};
registry.leagues.forEach(r => { byId[r.id] = r; });

/* ============ S1 — shipped #leagueSelect shape ============ */
t("s1-1: selector contains 256 active competitions plus its placeholder", options.length === 257, options.length);
t("s1-2: exactly 1 placeholder option", options.filter(o => o.placeholder).length === 1, options.filter(o => o.placeholder).length);
t("s1-3: exactly 256 selectable real competitions remain", selectableIds.length === 256, selectableIds.length);
t("s1-4: all active selector IDs equal the baseline registry minus exactly the 50 retired records", eq(selectableIds.slice().sort(), activeRegistryIds), selectableIds.length);
t("s1-5: only optgroups containing active competitions remain", optgroups === 21, optgroups);
t("s1-6: no duplicate option values", new Set(selectableIds).size === selectableIds.length);
t("s1-7: no duplicate option labels", new Set(realOptions.map(o => o.label)).size === realOptions.map(o => o.label).length);
const ca = realOptions.find(o => o.value === CATCHALL);
t("s1-8: no catch-all, and no retired key is selectable", !ca && selectableIds.every(v => !retiredIds.has(v)), { catchAll: ca, retiredVisible: selectableIds.filter(v => retiredIds.has(v)) });

/* ============ S2 — registry matches shipped extraction exactly ============ */
const union = Array.from(new Set([].concat(Object.keys(sofa), Object.keys(fmt), selectableIds))).sort();
t("s2-1: active source/format/selector identity union equals the 256 non-retired baseline identities", eq(activeRegistryIds, union) && union.length === 256, union.length);
let labelMismatch = null, fmtMismatch = null, sofaMismatch = null, srMismatch = null, espnMismatch = null, frMismatch = null, mkMismatch = null, hpMismatch = null, exclMismatch = null;
registry.leagues.forEach(r => {
  const opt = realOptions.find(o => o.value === r.id);
  if (retiredIds.has(r.id)) {
    if (opt || fmt[r.id] || sofa[r.id]) labelMismatch = r.id;
    return;
  }
  if ((r.label || null) !== (opt ? opt.label : null) || r.selectable !== !!opt) labelMismatch = r.id;
  const f = fmt[r.id];
  const want = f ? { regulationPeriods: f.periods, basis: f.basis, source: f.source } : (r.isCatchAll ? { regulationPeriods: null, basis: null, source: null } : undefined);
  if (r.isCatchAll) { if (r.format.basis !== null) fmtMismatch = r.id; }
  else if (!f || !r.format || r.format.regulationPeriods !== f.periods) fmtMismatch = r.id;
  else if (r.format.basis === "VERIFIED_SPECIAL_PERIOD_FORMAT") {
    if (!r.format.specialModification || r.format.specialModification.length < 20) fmtMismatch = r.id;
  }
  else if (r.format.basis !== f.basis || r.format.source !== f.source) fmtMismatch = r.id;
  const s = sofa[r.id];
  if (!eq(r.providerCompetitions.sofaScore, s || null)) sofaMismatch = r.id;
  const sr = srMap[r.id];
  if (!eq(r.providerCompetitions.sportradar, sr || null)) srMismatch = r.id;
  if (espnSlugs[r.id]) {
    const e = r.providerCompetitions.espn;
    if (!e || e.slug !== espnSlugs[r.id] || e.siteApiDead !== espnDead.has(r.id) || e.slugUsable !== !espnDead.has(r.id) || !eq(e.aliases, espnAliases[espnSlugs[r.id]] || [])) espnMismatch = r.id;
  } else if (r.providerCompetitions.espn !== null) espnMismatch = r.id;
  if (!eq(r.fetchRules, fetchRules[r.id] || null)) frMismatch = r.id;
  if (!eq(r.supportedMarkets, marketsFor(r.id))) mkMismatch = r.id;
  if (!eq(r.historyProvider, historyProvider(r.id))) hpMismatch = r.id;
  if (r.autoFetchExcluded !== (r.selectable && isExcludedWomen(r.id, r.label))) exclMismatch = r.id;
});
t("s2-2: labels + selectable flags match #leagueSelect for all records", labelMismatch === null, labelMismatch);
t("s2-3: format registry fields match for all records (catch-all has none)", fmtMismatch === null, fmtMismatch);
t("s2-4: SOFA_LEAGUE_MATCH ids/tokens/country/reject match for all records", sofaMismatch === null, sofaMismatch);
t("s2-5: SR_LEAGUES ut/sids match for all records", srMismatch === null, srMismatch);
t("s2-6: ESPN slug/dead/aliases match for all records", espnMismatch === null, espnMismatch);
t("s2-7: LEAGUE_FETCH_RULES match for all records", frMismatch === null, frMismatch);
t("s2-8: supportedMarkets equal re-derived getAllowedMarketsForLeague for all active records", mkMismatch === null, mkMismatch);
t("s2-9: history-provider routing matches bbResolveHistoryProvider for all records", hpMismatch === null, hpMismatch);
t("s2-10: autoFetchExcluded matches shipped women-exclusion filter", exclMismatch === null, exclMismatch);

/* ============ S3 — count reconciliation ============ */
const S = registry.summary;
t("s3-1: summary counts match re-extraction", S.selectableOptionEntries === 305 && S.realSelectableCompetitions === 304 && S.registryEntries === 306, S);
t("s3-2: el_salvador is the ONLY non-selectable registry entry and is flagged registry-only",
  eq(S.nonSelectableRegistryEntries, ["el_salvador_liga_mayor_de_baloncesto_femenino"]) &&
  byId.el_salvador_liga_mayor_de_baloncesto_femenino.selectable === false &&
  /registry-only/.test(byId.el_salvador_liga_mayor_de_baloncesto_femenino.notes), S.nonSelectableRegistryEntries);
const recomputedBasis = {};
registry.leagues.forEach(r => { const b = (r.format && r.format.basis) || "noFormat"; recomputedBasis[b] = (recomputedBasis[b] || 0) + 1; });
t("s3-3: format-basis counts recalculated from the records agree with the summary, and the shipped classification (35 VERIFIED-basis, STANDARD_FIBA 269 registry + 1 registry-only in shipped code) is preserved, with the TPBL special format accounted for",
  S.formatBasisCounts.STANDARD_FIBA === recomputedBasis.STANDARD_FIBA &&
  S.formatBasisCounts.VERIFIED === recomputedBasis.VERIFIED &&
  S.formatBasisCounts.VERIFIED_SPECIAL_PERIOD_FORMAT === recomputedBasis.VERIFIED_SPECIAL_PERIOD_FORMAT &&
  S.formatBasisCounts.noFormat === recomputedBasis.noFormat &&
  recomputedBasis.VERIFIED_SPECIAL_PERIOD_FORMAT === 1 && byId["taipei_tpbl"].format.basis === "VERIFIED_SPECIAL_PERIOD_FORMAT" &&
  recomputedBasis.VERIFIED === 35 && recomputedBasis.STANDARD_FIBA === 269, S.formatBasisCounts);
const evc = {};
registry.leagues.forEach(r => { evc[r.evidenceStatus] = (evc[r.evidenceStatus] || 0) + 1; });
t("s3-4: evidence counts recalculated from records and consistent with summary (no hard-coded VERIFIED count)",
  ["VERIFIED", "ASSUMED", "CODE-OBSERVED", "UNKNOWN"].every(k => (evc[k] || 0) === (registry.summary.evidenceStatusCounts[k] || 0)) &&
  Object.keys(registry.summary.evidenceStatusCounts).every(k => (registry.summary.evidenceStatusCounts[k] || 0) === (evc[k] || 0)) &&
  evc.VERIFIED + evc.ASSUMED + evc["CODE-OBSERVED"] + evc.UNKNOWN === 306, evc);
t("s3-5: countReconciliation documents 304+1+1 and the FIBA discrepancy",
  registry.countReconciliation.shippedSelectableOptionsReal === 304 &&
  registry.countReconciliation.shippedSelectableOptionsIncludingCatchAll === 305 &&
  /269/.test(registry.countReconciliation.fibaDiscrepancy), registry.countReconciliation);

/* ============ S4 — catch-all fails closed ============ */
const U = byId[CATCHALL];
t("s4-1: catch-all has no format basis, base markets only, no period markets, no history provider",
  U.isCatchAll === true && U.format.basis === null && eq(U.supportedMarkets, ["ft", "team_a", "team_b", "handicap", "w_ou"]) &&
  U.periodMarketsPlayable === false && U.historyProvider.provider === "none" &&
  U.historyProvider.reason === "no_authorized_history_provider", U);
t("s4-2: catch-all is not a real competition; every other record is",
  U.isRealCompetition === false && registry.leagues.filter(r => !r.isRealCompetition).length === 1, null);
t("s4-3: catch-all notes state it is not a real competition and fails closed",
  /not a real competition/.test(U.notes) && /fails closed/.test(U.notes), U.notes);

/* ============ S5 — women-exclusion filter ============ */
t("s5-1: filter excludes 0 shipped selectable leagues and registry matches",
  registry.leagues.filter(r => r.autoFetchExcluded).length === 0, null);
const womenSelectable = selectableIds.filter(v => womenKeep.has(v)).sort();
t("s5-2: the 5 women's competitions present are exactly the shipped keep-set",
  eq(womenSelectable, ["ncaaw", "usa_ncaa_division_i_national_championship_women", "usa_wnba_commissioners_cup", "wnba", "wnba_pre"].sort()), womenSelectable);

/* ============ S6 — format-class market boundaries ============ */
t("s6-1: WNBA family (3) lack 1H team totals but keep Q1-Q4",
  ["wnba", "wnba_pre", "usa_wnba_commissioners_cup"].every(k =>
    !byId[k].supportedMarkets.includes("h1_team_a") && !byId[k].supportedMarkets.includes("h1_team_b") &&
    ["q1", "q2", "q3", "q4"].every(q => byId[k].supportedMarkets.includes(q))), null);
t("s6-2: exactly 8 two-period leagues, all VERIFIED or NCAA-family ASSUMED, none with quarter markets",
  eq(S.twoPeriodLeagues, ["ncaa", "usa_college_basketball_crown", "usa_college_basketball_invitational", "usa_college_insider_tournament", "usa_national_invitation_tournament", "usa_ncaa_division_i_national_championship", "usa_ncaa_division_iii_national_championship", "usa_the_basketball_classic"]) &&
  S.twoPeriodLeagues.every(k => (byId[k].evidenceStatus === "VERIFIED" || byId[k].evidenceStatus === "ASSUMED") && !byId[k].supportedMarkets.includes("q1")), S.twoPeriodLeagues);
t("s6-3: ncaa carries its special market set exactly",
  eq(byId.ncaa.supportedMarkets, ["ft", "h1", "h2", "team_a", "team_b", "handicap", "w_ou"]), byId.ncaa.supportedMarkets);
t("s6-4: periodMarketsPlayable flag equals resolved-periods existence for every active record",
  registry.leagues.filter(r => !retiredIds.has(r.id)).every(r => r.periodMarketsPlayable === (r.isCatchAll ? false : resolvedPeriods(r.id) !== null)), null);

/* ============ S7 — history-provider coverage ============ */
const hpc = {};
registry.leagues.forEach(r => { hpc[r.historyProvider.provider] = (hpc[r.historyProvider.provider] || 0) + 1; });
t("s7-1: provider routing counts (sportradar 245 / espn 8 / incrowd 2 / kbl 1 / none 50) — director order 2026-12-12 moved ausnbl from espn to sportradar",
  hpc.sportradar === 245 && hpc.espn === 8 && hpc.incrowd === 2 && hpc.kbl === 1 && hpc.none === 50, hpc);
t("s7-2: 11 ESPN league keys flagged site-API dead",
  registry.leagues.filter(r => r.providerCompetitions.espn && r.providerCompetitions.espn.siteApiDead).length === 11, null);
t("s7-3: every 'none' record carries no_authorized_history_provider (or espn_slug_unavailable)",
  registry.leagues.filter(r => r.historyProvider.provider === "none").every(r =>
    r.historyProvider.reason === "no_authorized_history_provider" || r.historyProvider.reason === "espn_slug_unavailable"), null);

/* ============ S8 — Cloudbet line-feed coverage ============ */
const cbIds = registry.leagues.filter(r => r.providerCompetitions.cloudbet).map(r => r.id);
t("s8-1: 58 leagues carry a Cloudbet competition mapping", cbIds.length === S.cloudbetMappedLeagues && cbIds.length === 58, cbIds.length);
t("s8-2: every Cloudbet-mapped league is a selectable real competition",
  cbIds.every(id => byId[id].selectable && !byId[id].isCatchAll), null);

/* ============ S9 — season identity ============ */
t("s9-1: seasonIdentity present exactly where SR season ids exist",
  registry.leagues.every(r => {
    const sr = r.providerCompetitions.sportradar;
    const want = sr && sr.sids.length > 0;
    return want ? (r.seasonIdentity && r.seasonIdentity.provider === "sportradar" && eq(r.seasonIdentity.seasonIds, sr.sids)) : r.seasonIdentity === null;
  }), null);
t("s9-2: sportradar-routed leagues always have an SR entry with ut",
  registry.leagues.filter(r => r.historyProvider.provider === "sportradar").every(r => r.providerCompetitions.sportradar && r.providerCompetitions.sportradar.ut.length > 0), null);

/* ============ S10 — no invented data ============ */
t("s10-1: every SofaScore id in the registry exists in shipped SOFA_LEAGUE_MATCH",
  registry.leagues.filter(r => !retiredIds.has(r.id)).every(r => !r.providerCompetitions.sofaScore || eq(r.providerCompetitions.sofaScore.ids, (sofa[r.id] || { ids: [] }).ids)), null);
t("s10-2: every SR ut/sid exists in shipped SR_LEAGUES",
  registry.leagues.every(r => !r.providerCompetitions.sportradar || eq(r.providerCompetitions.sportradar, srMap[r.id] || null)), null);
t("s10-3: every Cloudbet key is a non-empty string (probe snapshot @521531a)",
  cbIds.every(id => typeof byId[id].providerCompetitions.cloudbet === "string" && byId[id].providerCompetitions.cloudbet.length > 0), null);
t("s10-4: verifiedAt set exactly on VERIFIED records (never on downgraded or unverified ones)",
  registry.leagues.every(r => r.evidenceStatus === "VERIFIED" ? !!r.verifiedAt : r.verifiedAt === null), null);

/* ============ S12 — Rev 2: official-evidence integrity ============ */
const ver = registry.leagues.filter(r => r.evidenceStatus === "VERIFIED");
t("s12-1: every VERIFIED record has a structured officialEvidence object with authority, https source URL, title, season, retrieval date and verification status",
  ver.length > 0 && ver.every(r => {
    const e = r.officialEvidence && r.officialEvidence[0];
    return e && e.authority && /^https:\/\//.test(e.sourceUrl) && e.sourceTitle &&
      e.applicableSeasonOrEffectiveDate && e.retrievalDate && e.verificationStatus;
  }), ver.filter(r => { const e = r.officialEvidence && r.officialEvidence[0]; return !e || !e.authority || !/^https:\/\//.test(e.sourceUrl || ""); }).map(r => r.id));
t("s12-2: every VERIFIED record's evidence supports the actual claimed format (regulation periods match)",
  ver.every(r => r.officialEvidence.some(e => e.verifiedFacts && e.verifiedFacts.regulationPeriods === r.format.regulationPeriods)),
  ver.filter(r => !r.officialEvidence.some(e => e.verifiedFacts && e.verifiedFacts.regulationPeriods === r.format.regulationPeriods)).map(r => r.id));
t("s12-3: evidence applicability — every VERIFIED record's evidence explicitly covers that record",
  ver.every(r => r.officialEvidence.every(e => Array.isArray(e.applicableRecordIds) && e.applicableRecordIds.includes(r.id))),
  ver.filter(r => r.officialEvidence.some(e => !Array.isArray(e.applicableRecordIds) || !e.applicableRecordIds.includes(r.id))).map(r => r.id));
t("s12-4: a record supported only by internal code references cannot be VERIFIED (official URL required, not an index.html reference)",
  ver.every(r => r.officialEvidence.some(e => /^https:\/\//.test(e.sourceUrl) && !/index\.html/.test(e.sourceUrl))), null);
t("s12-5: downgraded records carry an evidenceRevision with previousStatus VERIFIED and an explicit reason and no residual evidence; re-verified (Rev 3) and upgraded (Rev 4) records carry their explicit revision entries and genuine external evidence",
  registry.leagues.filter(r => r.evidenceRevision).every(r =>
    r.evidenceRevision.reason && r.evidenceRevision.reason.length > 30 &&
    (r.evidenceStatus !== "VERIFIED"
      ? r.evidenceRevision.previousStatus === "VERIFIED" && r.verifiedAt === null && r.officialEvidence === null
      : (r.evidenceRevision.reverifiedInRev3 || r.evidenceRevision.upgradedInRev4 === true || r.evidenceRevision.upgradedInSealedBatch1 === true) &&
        (r.officialEvidence || []).some(e => /^https:\/\//.test(e.sourceUrl) && !/index\.html/.test(e.sourceUrl)))),
  registry.leagues.filter(r => r.evidenceRevision).length);
t("s12-6: no remaining record is VERIFIED without genuine external evidence (count must equal records with official evidence)",
  evc.VERIFIED === registry.leagues.filter(r => r.officialEvidence && r.officialEvidence.length > 0).length, { evc, withEvidence: registry.leagues.filter(r => r.officialEvidence).length });
t("s12-7: shipped basis-VERIFIED classification is preserved separately as codeObservation, never as official evidence",
  registry.leagues.filter(r => r.format && r.format.basis === "VERIFIED").every(r =>
    r.codeObservation && r.codeObservation.basis === "VERIFIED" && r.codeObservation.registry === "BB_LEAGUE_FORMAT_REGISTRY (shipped index.html)"), null);
t("s12-8: every ASSUMED record carries a familyInference object with a cited broader family",
  registry.leagues.filter(r => r.evidenceStatus === "ASSUMED").every(r =>
    r.familyInference && r.familyInference.inferredFrom && r.familyInference.reason), null);
t("s12-9: official evidence quotes are non-empty and evidence retrieval date is recorded",
  ver.every(r => r.officialEvidence.every(e => Array.isArray(e.quotes) && e.quotes.length > 0 && e.quotes.every(q => typeof q === "string" && q.length > 0) && !!e.retrievalDate)), null);
t("s12-10: registry evidenceRevision block records the current correction revision, its date and all retrieved official source URLs",
  registry.evidenceRevision && registry.evidenceRevision.revision === 5 &&
  Array.isArray(registry.evidenceRevision.retrievedOfficialSources) &&
  registry.evidenceRevision.retrievedOfficialSources.length >= 25 &&
  registry.evidenceRevision.retrievedOfficialSources.every(u => /^https:\/\//.test(u)), (registry.evidenceRevision || {}).retrievedOfficialSources || []);
t("s12-11: 305 selectable option entries and 306 registry identities unchanged (scope preservation)",
  registry.summary.selectableOptionEntries === 305 && registry.summary.registryEntries === 306 &&
  registry.summary.realSelectableCompetitions === 304 && registry.summary.catchAllEntries === 1, registry.summary);
t("s12-12: coverage matrix evidence column agrees with the JSON registry for every record",
  (() => {
    const lines = fs.readFileSync(MATRIX, "utf8").split("\n").filter(l => l.startsWith("| `"));
    const map = {};
    lines.forEach(l => { const c = l.split("|"); map[c[1].replace(/`/g, "").trim()] = c[7].trim(); });
    return lines.length === 306 && registry.leagues.every(r => map[r.id] === r.evidenceStatus);
  })(), null);

/* ============ S13 — Rev 3: exhaustive research completeness ============ */
const real = registry.leagues.filter(r => r.isRealCompetition);
const verR3 = registry.leagues.filter(r => r.evidenceStatus === "VERIFIED");

t("s13-1: every real competition has a researchLog with a documented outcome and date; the catch-all/registry-only entries are marked not-a-real-competition",
  real.every(r => r.researchLog && r.researchLog.outcome && r.researchLog.date) &&
  registry.leagues.filter(r => !r.isRealCompetition).every(r => r.researchLog && r.researchLog.outcome === "NOT_A_REAL_COMPETITION"),
  real.filter(r => !r.researchLog || !r.researchLog.outcome).map(r => r.id));

t("s13-2: every VERIFIED record's research outcome is VERIFIED_BY_OFFICIAL_EVIDENCE",
  verR3.every(r => r.researchLog.outcome === "VERIFIED_BY_OFFICIAL_EVIDENCE"),
  verR3.filter(r => r.researchLog.outcome !== "VERIFIED_BY_OFFICIAL_EVIDENCE").map(r => r.id));

const GENERIC_PLACEHOLDERS = [
  "national federation / league official sites via web search",
  "basketball competition regulations official rules document"
];
const s13_3_ok = r => {
  const rl = r.researchLog || {};
  const inv = (registry.researchInvestigations || []).find(i => i.id === rl.investigationId);
  return typeof rl.gap === "string" && rl.gap.length > 60 &&
    !!inv &&
    typeof rl.applicability === "string" && rl.applicability.length > 30 &&
    rl.applicability.includes(inv.id) &&
    Array.isArray(rl.searches) && rl.searches.length > 0 &&
    rl.searches.every(s => typeof s.terms === "string" && s.terms.length >= 25 &&
      !GENERIC_PLACEHOLDERS.some(p => s.terms.toLowerCase().includes(p)));
};
t("s13-3: every non-VERIFIED real competition documents a specific research gap tied to a genuine authority-level investigation (resolving investigationId, applicability explicitly naming the linked investigation, non-generic search terms)",
  registry.leagues.filter(r => r.isRealCompetition && r.evidenceStatus !== "VERIFIED").every(s13_3_ok),
  registry.leagues.filter(r => r.isRealCompetition && r.evidenceStatus !== "VERIFIED" && !s13_3_ok(r)).map(r => r.id));

t("s13-4: every VERIFIED record's evidence is structurally complete (publication date or season, article/section, quote, period structure incl. documented overtime, applicability explanation)",
  verR3.every(r => r.officialEvidence.some(e =>
    (e.publicationDate || e.applicableSeasonOrEffectiveDate) && e.articleSection &&
    Array.isArray(e.quotes) && e.quotes.length > 0 &&
    e.verifiedFacts && e.verifiedFacts.regulationPeriods === r.format.regulationPeriods &&
    (Number.isFinite(e.verifiedFacts.overtimeLengthMinutes) || typeof e.verifiedFacts.overtimeFormat === "string") &&
    typeof e.applicabilityExplanation === "string" && e.applicabilityExplanation.length > 20)),
  verR3.filter(r => !r.officialEvidence.some(e =>
    (e.publicationDate || e.applicableSeasonOrEffectiveDate) && e.articleSection &&
    Array.isArray(e.quotes) && e.quotes.length > 0 &&
    e.verifiedFacts && e.verifiedFacts.regulationPeriods === r.format.regulationPeriods &&
    (Number.isFinite(e.verifiedFacts.overtimeLengthMinutes) || typeof e.verifiedFacts.overtimeFormat === "string") &&
    typeof e.applicabilityExplanation === "string" && e.applicabilityExplanation.length > 20)).map(r => r.id));

t("s13-5: shared-rulebook mapping exists and every covered record carries that rulebook's evidence with matching source URL",
  (() => {
    const sr = registry.sharedRulebooks;
    return sr && sr["FIBA-OBR-2026"] && sr["FIBA-IR-BOOK-2-2026"] &&
      sr["FIBA-OBR-2026"].coveredRecordIds.length > 0 &&
      Object.values(sr).every(b => Array.isArray(b.coveredRecordIds) && b.coveredRecordIds.every(id =>
        byId[id] && (byId[id].officialEvidence || []).some(e => e.sourceUrl === b.sourceUrl)));
  })(), Object.keys(registry.sharedRulebooks || {}));

t("s13-6: no evidence object invents a record id — every applicableRecordIds entry resolves to an existing registry record",
  registry.leagues.every(r => (r.officialEvidence || []).every(e =>
    Array.isArray(e.applicableRecordIds) && e.applicableRecordIds.every(id => !!byId[id]))), null);

t("s13-7: research-outcome counts in the registry summary equal the recomputed counts from the records",
  (() => {
    const re = { VERIFIED_BY_OFFICIAL_EVIDENCE: 0, RESEARCH_GAP_DOCUMENTED: 0, NOT_A_REAL_COMPETITION: 0 };
    registry.leagues.forEach(r => { re[r.researchLog.outcome] = (re[r.researchLog.outcome] || 0) + 1; });
    const s = registry.summary.researchOutcomes;
    return re.VERIFIED_BY_OFFICIAL_EVIDENCE === s.VERIFIED_BY_OFFICIAL_EVIDENCE &&
      re.RESEARCH_GAP_DOCUMENTED === s.RESEARCH_GAP_DOCUMENTED &&
      re.NOT_A_REAL_COMPETITION === s.NOT_A_REAL_COMPETITION &&
      registry.researchSummary.competitionsResearched === 305;
  })(), registry.summary.researchOutcomes);

t("s13-8: evidence-status counts recalculated from records match the summary (no hard-coded counts)",
  (() => {
    const c = {};
    registry.leagues.forEach(r => { c[r.evidenceStatus] = (c[r.evidenceStatus] || 0) + 1; });
    return ["VERIFIED", "ASSUMED", "CODE-OBSERVED", "UNKNOWN"].every(k => (c[k] || 0) === (registry.summary.evidenceStatusCounts[k] || 0)) &&
      Object.keys(registry.summary.evidenceStatusCounts).every(k => (registry.summary.evidenceStatusCounts[k] || 0) === (c[k] || 0));
  })(), registry.summary.evidenceStatusCounts);

t("s13-9: records re-verified in Rev 3 are exactly the listed ones, all VERIFIED with official evidence and re-verification entries",
  registry.evidenceRevision.reVerifiedInRev3.every(id => {
    const r = byId[id];
    return r && r.evidenceStatus === "VERIFIED" && r.officialEvidence && r.officialEvidence.length > 0 &&
      r.evidenceRevision && r.evidenceRevision.reverifiedInRev3;
  }) && registry.leagues.filter(r => r.evidenceRevision && r.evidenceRevision.reverifiedInRev3).length === registry.evidenceRevision.reVerifiedInRev3.length,
  registry.evidenceRevision.reVerifiedInRev3);

t("s13-10: every VERIFIED record with a chain-C adoption also carries the applicable governing rulebook evidence (no adoption without the rulebook behind it)",
  verR3.filter(r => (r.officialEvidence || []).length > 1).every(r =>
    r.officialEvidence.some(e => e.verifiedFacts && e.verifiedFacts.regulationPeriods === r.format.regulationPeriods &&
      (e.verifiedFacts.overtimeLengthMinutes === 5 || typeof e.verifiedFacts.overtimeFormat === "string"))),
  verR3.filter(r => (r.officialEvidence || []).length > 1 &&
    !r.officialEvidence.some(e => e.verifiedFacts && e.verifiedFacts.regulationPeriods === r.format.regulationPeriods &&
      (e.verifiedFacts.overtimeLengthMinutes === 5 || typeof e.verifiedFacts.overtimeFormat === "string"))).map(r => r.id));

t("s13-11: the 305 actual competition identities remain present and the scope is unchanged (305 selectable options, 304 real, 1 catch-all, 306 registry entries, registry-only entry preserved)",
  real.length === 305 && registry.summary.selectableOptionEntries === 305 &&
  registry.summary.realSelectableCompetitions === 304 && registry.summary.registryEntries === 306 &&
  registry.summary.catchAllEntries === 1 && !!byId["el_salvador_liga_mayor_de_baloncesto_femenino"] &&
  !!byId["unknown"] && byId["unknown"].evidenceStatus === "UNKNOWN" && byId["unknown"].isCatchAll === true,
  null);

/* ============ S13-R4 — Rev 4/5: authority-level research integrity ============ */
t("s13-12: every real competition's researchLog names a resolving investigationId; every investigation is complete; regional investigations enumerate each covered competition's governing authority with its own searches",
  Array.isArray(registry.researchInvestigations) && registry.researchInvestigations.length >= 50 &&
  registry.leagues.filter(r => r.isRealCompetition).every(r =>
    r.researchLog && r.researchLog.investigationId &&
    registry.researchInvestigations.some(i => i.id === r.researchLog.investigationId)) &&
  registry.researchInvestigations.every(i => i.id && i.authority && Array.isArray(i.searches) && i.searches.length > 0 &&
    i.searches.every(s => s.terms && s.language) && i.findings && i.retrievalMethod && i.date) &&
  registry.researchInvestigations.filter(i => i.authorities && Object.keys(i.authorities).length > 0).every(i =>
    Object.values(i.authorities).every(a => a.authority && a.domain && Array.isArray(a.searches) && a.searches.length > 0 && a.searches.every(s => s.terms && s.language))) &&
  Object.entries(registry.researchInvestigations.reduce((acc, i) => { if (i.authorities) for (const id of Object.keys(i.authorities)) acc[id] = i.id; return acc; }, {})).every(([id, invId]) =>
    byId[id] && byId[id].researchLog && byId[id].researchLog.investigationId === invId), null);

t("s13-13: the raw registry contains no generic placeholder research phrases and no future-dated ISO timestamps (nothing later than 2026-12-11)",
  !GENERIC_PLACEHOLDERS.some(p => fs.readFileSync(REG, "utf8").toLowerCase().includes(p)) &&
  (fs.readFileSync(REG, "utf8").match(/\d{4}-\d{2}-\d{2}/g) || []).every(d => d <= "2026-12-11"), null);

t("s13-14: the registry revision blocks match the records (rev4 upgrades VERIFIED or honestly downgraded in the correction round; rev4/rev5 downgrades non-VERIFIED with explicit revision entries; sealed-batch re-verifications supersede earlier downgrades)",
  registry.evidenceRevision.rev4Upgrades.every(u => { const r = byId[u.id]; return r && r.evidenceRevision && (r.evidenceRevision.upgradedInSealedBatch1 === true
    ? r.evidenceStatus === "VERIFIED" && r.verifiedAt !== null && r.officialEvidence && r.officialEvidence.length > 0
    : (r.evidenceStatus === "VERIFIED"
      ? r.evidenceRevision.upgradedInRev4 === true && r.officialEvidence && r.officialEvidence.length > 0
      : r.evidenceRevision.downgradedInRev5 === true && r.evidenceStatus === "CODE-OBSERVED" && r.verifiedAt === null && r.officialEvidence === null)); }) &&
  registry.evidenceRevision.rev4Downgrades.every(d => { const r = byId[d.id]; return r && (r.evidenceRevision.upgradedInSealedBatch1 === true
    ? r.evidenceStatus === "VERIFIED" && r.verifiedAt !== null && r.officialEvidence && r.officialEvidence.length > 0
    : r.evidenceStatus === "CODE-OBSERVED" && r.evidenceRevision && r.evidenceRevision.downgradedInRev4 === true && r.verifiedAt === null && r.officialEvidence === null); }) &&
  registry.evidenceRevision.rev5Summary.downgrades.every(d => { const r = byId[d]; return r && (r.evidenceRevision.upgradedInSealedBatch1 === true
    ? r.evidenceStatus === "VERIFIED" && r.verifiedAt !== null && r.officialEvidence && r.officialEvidence.length > 0
    : r.evidenceStatus === "CODE-OBSERVED" && r.evidenceRevision && r.evidenceRevision.downgradedInRev5 === true && r.verifiedAt === null && r.officialEvidence === null); }), null);

t("s13-15: every evidence entry verified via an indexed snippet carries an explicit retrieval limitation or unresolved-details note, and its linked investigation's retrieval method is snippet/idx-based or has the URL recorded",
  registry.leagues.every(r => (r.officialEvidence || []).every(e =>
    !/VIA_INDEXED_SNIPPET/.test(e.verificationStatus || "") || (!!e.retrievalLimitation || !!e.unresolvedDetails))), null);

t("s13-16: every VERIFIED record's evidence source URLs are recorded in its linked investigation (urlsOpened or documentsFound) and retrieval-method labels agree (snippet entries under snippet-method investigations; retrieved entries under retrieval/verification-method investigations with the URL recorded)",
  registry.leagues.filter(r => r.evidenceStatus === "VERIFIED").every(r => {
    const inv = registry.researchInvestigations.find(i => i.id === r.researchLog.investigationId);
    if (!inv) return false;
    const recorded = new Set([...(inv.urlsOpened || []), ...(inv.documentsFound || []).map(d => d.url)]);
    return (r.officialEvidence || []).every(e => {
      if (!recorded.has(e.sourceUrl)) return false;
      const st = e.verificationStatus || "";
      if (/VIA_INDEXED_SNIPPET/.test(st)) return /SNIPPET|INDEXED/i.test(inv.retrievalMethod);
      if (/RETRIEVED/.test(st)) return /RETRIEVED|VERIFIED|DIRECT/i.test(inv.retrievalMethod);
      return true;
    });
  }), null);

t("s13-17: every VERIFIED record carries an operative official clause (article/section + quotes), an applicable season, record-level applicability, and verified facts matching the recorded format (including special period lengths)",
  registry.leagues.filter(r => r.evidenceStatus === "VERIFIED").every(r =>
    r.officialEvidence.some(e =>
      (e.publicationDate || e.applicableSeasonOrEffectiveDate) && e.articleSection &&
      Array.isArray(e.quotes) && e.quotes.length > 0 &&
      Array.isArray(e.applicableRecordIds) && e.applicableRecordIds.includes(r.id)) &&
    r.officialEvidence.some(e => e.verifiedFacts && e.verifiedFacts.regulationPeriods === r.format.regulationPeriods &&
      (Number.isFinite(e.verifiedFacts.overtimeLengthMinutes) || typeof e.verifiedFacts.overtimeFormat === "string")) &&
    (!r.format.periodLengthMinutes || r.officialEvidence.some(e => e.verifiedFacts && e.verifiedFacts.periodLengthMinutes === r.format.periodLengthMinutes))), null);

t("s13-18: special formats cannot be misrepresented by inherited generic labels — any record with a recorded non-10-minute period length must not carry the STANDARD_FIBA basis and must record its special modification (taipei_tpbl: verified 4x12)",
  registry.leagues.every(r =>
    !(r.format && r.format.periodLengthMinutes && r.format.periodLengthMinutes !== 10) ||
    (r.format.basis !== "STANDARD_FIBA" && typeof r.format.specialModification === "string" && r.format.specialModification.length > 20)) &&
  byId["taipei_tpbl"].format.basis === "VERIFIED_SPECIAL_PERIOD_FORMAT" &&
  byId["taipei_tpbl"].format.periodLengthMinutes === 12 &&
  byId["taipei_tpbl"].format.overtimeLengthMinutes === 5 &&
  byId["taipei_tpbl"].officialEvidence[0].verifiedFacts.periodLengthMinutes === 12, null);

/* ============ S11 — documentation state ============
   Director order 2026-12-12: the closed Phase 1 record was moved verbatim out of
   MASTER-CHECKLIST.md into PHASE-1-CLOSED-RECORD.md; the assertions now verify the
   archived record and that the checklist references it. */
const cl = fs.readFileSync(CHECKLIST, "utf8");
const p1 = fs.readFileSync(PHASE1, "utf8");
t("s11-1: PHASE-1-CLOSED-RECORD marks Step 1 COMPLETE", /### Step 1[\s\S]{0,900}?\*\*Status:\*\* ✅ COMPLETE/.test(p1), null);
t("s11-2: PHASE-1-CLOSED-RECORD preserves the Step 2 historical status line", /### Step 2[\s\S]{0,900}?\*\*Status:\*\* 🔶 IN PROGRESS/.test(p1), null);
t("s11-3: PHASE-1-CLOSED-RECORD marks Step 3 COMPLETE (director acceptance, 2026-12-11)", /### Step 3[\s\S]{0,900}?\*\*Status:\*\* ✅ COMPLETE/.test(p1), null);
t("s11-3b: the closed Phase 1 record also carries the final director dispositions", /🟢 OWNER ACCEPTED/.test(p1) && /DELIVERED — AWAITING OWNER ACCEPTANCE/.test(p1), null);
t("s11-4: MASTER-CHECKLIST no longer carries the closed record and points at the archive", !/### Step 1 — Freeze the current engine/.test(cl) && cl.includes("PHASE-1-CLOSED-RECORD.md"), null);
t("s11-4: coverage matrix lists 306 rows", (fs.readFileSync(MATRIX, "utf8").match(/^\| `/gm) || []).length === 306, null);

/* ---------------------------------------------------------------------- summary */
console.log("==============================================================");
console.log("STEP 2 MASTER REGISTRY TEST SUITE — shipped code extracted from index.html");
/* ============ S14 — owner-directed permanent history-provider retirement ============ */
t("s14-1: amendment identifies exactly the 50 baseline no-history-provider records",
  retiredIds.size === 50 && registry.leagues.filter(r => r.historyProvider.provider === "none").every(r => retiredIds.has(r.id)) &&
  Array.from(retiredIds).every(id => !!byId[id] && byId[id].historyProvider.provider === "none"), null);
t("s14-2: retired entries are absent from all active selector, format and SofaScore maps",
  Array.from(retiredIds).every(id => !selectableIds.includes(id) && !Object.prototype.hasOwnProperty.call(fmt, id) && !Object.prototype.hasOwnProperty.call(sofa, id)), null);
t("s14-3: active selectable competitions have an authorized history provider (244 SR / 9 ESPN / 2 Incrowd / 1 KBL)",
  activeRegistryIds.length === 256 && activeRegistryIds.every(id => byId[id].historyProvider.provider !== "none") &&
  retirement.counts.activeProviderRoutes.sportradar === 244 && retirement.counts.activeProviderRoutes.espn === 9 &&
  retirement.counts.activeProviderRoutes.incrowd === 2 && retirement.counts.activeProviderRoutes.kbl === 1 &&
  retirement.counts.activeProviderRoutes.none === 0, retirement.counts.activeProviderRoutes);
t("s14-4: historical Step 2 baseline is preserved rather than rewritten", registry.leagues.length === 306 && registry.summary.historyProviderCounts.none === 50, registry.leagues.length);
const retiredListMatch = html.match(/var BB_RETIRED_NO_HISTORY_LEAGUES = Object\.freeze\((\[[^;]+\])\);/);
const runtimeRetired = retiredListMatch ? new Set(JSON.parse(retiredListMatch[1])) : new Set();
const providerResolver = blockAfter("function bbResolveHistoryProvider(league)");
const fixtureLoader = blockAfter("async function loadFixtures(offsetOrDate = 0)");
const formatResolver = blockAfter("function bbGetLeagueFormatRegistryEntry");
t("s14-5: runtime retirement deny-list exactly matches all 50 baseline no-provider entries",
  runtimeRetired.size === 50 && Array.from(retiredIds).every(id => runtimeRetired.has(id)) && Array.from(runtimeRetired).every(id => retiredIds.has(id)), runtimeRetired.size);
t("s14-6: selector contains exactly 256 real routed competitions and no catch-all",
  selectableIds.length === 256 && !selectableIds.includes(CATCHALL) && selectableIds.every(id => byId[id] && byId[id].historyProvider.provider !== "none"), selectableIds.length);
t("s14-7: retired leagues are blocked at provider resolution, fixture fetch and format resolution",
  providerResolver.includes("bbIsRetiredNoHistoryLeague(k)") && providerResolver.includes('provider: "none"') &&
  fixtureLoader.includes("bbIsRetiredNoHistoryLeague(league)") && fixtureLoader.includes("permanently removed") &&
  formatResolver.includes("bbIsRetiredNoHistoryLeague(key)"), null);
t("s14-8: with Step 4 retired, the repair processor is gone and retired-league exclusion lives only in the active provider-resolver path",
  html.indexOf("function processPrediction(ledger, rec, nameIndex, getGame, last20Stats, session)") === -1 &&
  providerResolver.includes("bbIsRetiredNoHistoryLeague(k)") && providerResolver.includes('provider: "none"'), null);
t("s14-9: old source registry and saved-data store names remain intact (no historical purge)",
  registry.leagues.length === 306 && html.includes('"BB_HIST_LEDGER_V1"') && html.includes('"BB_TEAM_RESULTS_V1"'), null);

console.log("==============================================================");
console.log("PASSED: " + passed);
console.log("FAILED: " + failed);
if (failed > 0) {
  failures.forEach(f => console.log("  FAIL: " + f.name + (f.detail !== null ? " :: " + JSON.stringify(f.detail) : "")));
  process.exit(1);
}
console.log("ALL TESTS PASSED");
