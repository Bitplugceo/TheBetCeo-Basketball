#!/usr/bin/env node
/* Close-out order Part D test harness (D1/D2/D3/D4): every VERIFIED registry
   entry carries a genuine official citation; every non-VERIFIED real competition
   has a documented research outcome; market-eligibility consequences are recorded;
   counts reconcile (306 registry / 305 selectable incl. catch-all / 304 real).
   Run: node tests/run-partd-tests.js */
const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");
const registry = JSON.parse(fs.readFileSync(path.join(repoRoot, "docs/engine-overhaul/STEP-2-MASTER-REGISTRY.json"), "utf8"));
const byId = Object.fromEntries(registry.leagues.map(r => [r.id, r]));

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}

const ls = registry.leagues;
const ver = ls.filter(r => r.evidenceStatus === "VERIFIED");
const nonVer = ls.filter(r => r.isRealCompetition && r.evidenceStatus !== "VERIFIED");
const URL_RE = /^https:\/\/[^\s]+$/;

/* ---------------- D1: VERIFIED entries carry official citations ---------------- */
t("pd-1: every VERIFIED entry has at least one official evidence citation",
  ver.length > 0 && ver.every(r => Array.isArray(r.officialEvidence) && r.officialEvidence.length > 0),
  ver.filter(r => !r.officialEvidence || r.officialEvidence.length === 0).map(r => r.id));

t("pd-2: every VERIFIED citation carries an https URL, document title, authority and retrieval date",
  ver.every(r => r.officialEvidence.every(e => e.sourceUrl && URL_RE.test(e.sourceUrl) && e.sourceTitle && e.authority && e.retrievalDate)),
  null);

t("pd-3: every VERIFIED citation carries an operative clause reference and a supporting quote",
  ver.every(r => r.officialEvidence.every(e => e.articleSection && Array.isArray(e.quotes) && e.quotes.length > 0 && e.quotes.every(q => typeof q === "string" && q.length > 0))),
  ver.filter(r => r.officialEvidence.some(e => !e.articleSection || !e.quotes || !e.quotes.length)).map(r => r.id));

t("pd-4: every VERIFIED citation names the exact competitions it applies to (applicableRecordIds includes the record itself)",
  ver.every(r => r.officialEvidence.some(e => Array.isArray(e.applicableRecordIds) && e.applicableRecordIds.includes(r.id))),
  ver.filter(r => !r.officialEvidence.some(e => Array.isArray(e.applicableRecordIds) && e.applicableRecordIds.includes(r.id))).map(r => r.id));

t("pd-5: every VERIFIED entry has a non-null verifiedAt date and a VERIFIED_BY_OFFICIAL_EVIDENCE research outcome",
  ver.every(r => r.verifiedAt && r.researchLog && r.researchLog.outcome === "VERIFIED_BY_OFFICIAL_EVIDENCE"),
  ver.filter(r => !r.verifiedAt || !r.researchLog || r.researchLog.outcome !== "VERIFIED_BY_OFFICIAL_EVIDENCE").map(r => r.id));

t("pd-6: every VERIFIED citation resolves through a named research investigation with recorded searches",
  ver.every(r => {
    const inv = (registry.researchInvestigations || []).find(i => i.id === r.researchLog.investigationId);
    return inv && Array.isArray(inv.searches) && inv.searches.length > 0;
  }),
  ver.filter(r => {
    const inv = (registry.researchInvestigations || []).find(i => i.id === r.researchLog.investigationId);
    return !inv || !Array.isArray(inv.searches) || inv.searches.length === 0;
  }).map(r => r.id));

t("pd-7: every VERIFIED citation's verified facts match the record's recorded period structure",
  ver.every(r => r.officialEvidence.some(e => e.verifiedFacts &&
    e.verifiedFacts.regulationPeriods === r.format.regulationPeriods &&
    (Number.isFinite(e.verifiedFacts.overtimeLengthMinutes) || typeof e.verifiedFacts.overtimeFormat === "string"))),
  ver.filter(r => !r.officialEvidence.some(e => e.verifiedFacts &&
    e.verifiedFacts.regulationPeriods === r.format.regulationPeriods &&
    (Number.isFinite(e.verifiedFacts.overtimeLengthMinutes) || typeof e.verifiedFacts.overtimeFormat === "string"))).map(r => r.id));

/* ---------------- D2: non-VERIFIED real competitions have documented outcomes ---------------- */
t("pd-8: every non-VERIFIED real competition has a documented research outcome (RESEARCH_GAP_DOCUMENTED) with a research gap and no fabricated evidence",
  nonVer.every(r => r.researchLog && r.researchLog.outcome === "RESEARCH_GAP_DOCUMENTED" &&
    typeof r.researchLog.gap === "string" && r.researchLog.gap.length > 0 &&
    (!r.officialEvidence || r.officialEvidence.length === 0) && !r.verifiedAt),
  nonVer.filter(r => !(r.researchLog && r.researchLog.outcome === "RESEARCH_GAP_DOCUMENTED" && r.researchLog.gap)).map(r => r.id));

t("pd-9: the catch-all entry remains UNKNOWN, flagged not-a-real-competition, and is excluded from real-competition counts",
  byId["unknown"] && byId["unknown"].evidenceStatus === "UNKNOWN" && byId["unknown"].isCatchAll === true &&
  byId["unknown"].isRealCompetition !== true &&
  nonVer.every(r => r.id !== "unknown"),
  null);

/* ---------------- D3: market-eligibility consequences recorded ---------------- */
t("pd-10: every registry record carries a marketEligibilityConsequence string",
  ls.every(r => typeof r.marketEligibilityConsequence === "string" && r.marketEligibilityConsequence.length > 0),
  ls.filter(r => !r.marketEligibilityConsequence).map(r => r.id));

t("pd-11: VERIFIED and non-VERIFIED consequences differ (unvalidated markets must not be presented as validated)",
  (() => {
    const v = ver[0] && ver[0].marketEligibilityConsequence;
    const n = nonVer[0] && nonVer[0].marketEligibilityConsequence;
    return v && n && v !== n;
  })(), null);

/* ---------------- D4: counts reconcile ---------------- */
const cnt = { VERIFIED: 0, CODE_OBSERVED: 0, ASSUMED: 0, UNKNOWN: 0 };
ls.forEach(r => {
  if (r.evidenceStatus === "VERIFIED") cnt.VERIFIED++;
  else if (r.evidenceStatus === "CODE-OBSERVED") cnt.CODE_OBSERVED++;
  else if (r.evidenceStatus === "ASSUMED") cnt.ASSUMED++;
  else if (r.evidenceStatus === "UNKNOWN") cnt.UNKNOWN++;
});
t("pd-12: registry holds exactly 306 records (305 selectable including the catch-all, 304 real competitions, 1 registry-only entry)",
  ls.length === 306 && registry.summary.registryEntries === 306 &&
  registry.summary.selectableOptionEntries === 305 && registry.summary.realSelectableCompetitions === 304 &&
  registry.summary.catchAllEntries === 1 && !!byId["el_salvador_liga_mayor_de_baloncesto_femenino"],
  { total: ls.length, summary: registry.summary });

t("pd-13: evidence-status counts reconcile: VERIFIED + ASSUMED + CODE-OBSERVED + UNKNOWN = 306 and match the summary block",
  cnt.VERIFIED + cnt.ASSUMED + cnt.CODE_OBSERVED + cnt.UNKNOWN === 306 &&
  registry.summary.evidenceStatusCounts.VERIFIED === cnt.VERIFIED &&
  registry.summary.evidenceStatusCounts["CODE-OBSERVED"] === cnt.CODE_OBSERVED &&
  registry.summary.evidenceStatusCounts.ASSUMED === cnt.ASSUMED &&
  registry.summary.evidenceStatusCounts.UNKNOWN === cnt.UNKNOWN,
  { computed: cnt, summary: registry.summary.evidenceStatusCounts });

t("pd-14: research outcomes reconcile: 305 real competitions accounted for (304 selectable real + 1 registry-only El Salvador entry), catch-all NOT_A_REAL_COMPETITION",
  registry.summary.researchOutcomes.VERIFIED_BY_OFFICIAL_EVIDENCE === cnt.VERIFIED &&
  registry.summary.researchOutcomes.RESEARCH_GAP_DOCUMENTED === cnt.ASSUMED + cnt.CODE_OBSERVED &&
  registry.summary.researchOutcomes.NOT_A_REAL_COMPETITION === 1 &&
  registry.leagues.filter(r => r.isRealCompetition).length === 305,
  registry.summary.researchOutcomes);

t("pd-15: the coverage matrix agrees with the registry evidence status for every record",
  (() => {
    const mp = path.join(repoRoot, "docs/engine-overhaul/STEP-2-LEAGUE-COVERAGE-MATRIX.md");
    const lines = fs.readFileSync(mp, "utf8").split("\n").filter(l => l.startsWith("| `"));
    const map = {};
    lines.forEach(l => { const c = l.split("|"); map[c[1].replace(/`/g, "").trim()] = c[7].trim(); });
    return lines.length === 306 && ls.every(r => map[r.id] === r.evidenceStatus);
  })(), null);

t("pd-16: every VERIFIED entry's evidence source URL is recorded in the registry's retrieved-official-sources or shared-rulebook/investigation records",
  (() => {
    const recorded = new Set();
    (registry.evidenceRevision.retrievedOfficialSources || []).forEach(u => recorded.add(u));
    Object.values(registry.sharedRulebooks || {}).forEach(b => { if (b.sourceUrl) recorded.add(b.sourceUrl); });
    (registry.researchInvestigations || []).forEach(i => {
      (i.urlsOpened || []).forEach(u => recorded.add(u));
      (i.documentsFound || []).forEach(d => recorded.add(d.url));
    });
    return ver.every(r => r.officialEvidence.every(e => recorded.has(e.sourceUrl)));
  })(), null);

t("pd-17: no citation URL is a placeholder or non-official domain pattern",
  ver.every(r => r.officialEvidence.every(e => URL_RE.test(e.sourceUrl) && !/example\.com|placeholder|TODO|localhost/.test(e.sourceUrl))),
  null);

console.log("==============================================================");
console.log("CLOSE-OUT PART D REGISTRY TEST SUITE");
console.log("==============================================================");
console.log(`PASSED: ${passed}\nFAILED: ${failed}`);
if (failed) {
  failures.forEach(f => console.log("  FAIL:", f.name, f.detail === null ? "" : JSON.stringify(f.detail).slice(0, 400)));
  process.exit(1);
}
console.log("ALL TESTS PASSED");
