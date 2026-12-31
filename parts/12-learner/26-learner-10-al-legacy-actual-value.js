/* PART of index.html. Inside installBBAutonomousLearner, piece 10 of 26. */
function bbALLegacyActualValue(p, mk, roleA) {
const direct = [ p && p.actualValue, p && p.marketActual, p && p.settledActualValue, p && p.numericActual, p && p.actualMarketValue ];
for (const v of direct) {
const n = bbALNum(v);
if (n != null) return n;
}
const raw = p && (p.actualScore != null ? p.actualScore : p.settlementScore != null ? p.settlementScore : p.finalScore);
if (raw == null || raw === "") return null;
if ((mk === "hq" || mk === "lq") && /^\s*\d{1,3}\s*[-\u2013:]\s*\d{1,3}(?:\s*points?)?\s*$/i.test(String(raw))) return null;
if ([ "q1", "q2", "q3", "q4", "h2" ].includes(mk)) {
const pr = String(raw).trim().match(/^(\d{1,3})\s*[-\u2013:]\s*(\d{1,3})$/);
if (pr) return Number(pr[1]) + Number(pr[2]);
}
if ([ "hq", "lq", "q1", "q2", "q3", "q4" ].includes(mk)) {
const q = String(raw).match(/(?:^|\b)(\d{1,3})(?:\s*points?)?$/i);
if (q) return bbALNum(q[1]);
return null;
}
const n = bbALNum(raw);
if (n != null && ![ "winner", "handicap" ].includes(mk)) return n;
const pair = String(raw).match(/^(\d{1,3})\s*[-–:]\s*(\d{1,3})$/);
if (pair) {
const first = Number(pair[1]), second = Number(pair[2]);
if (mk === "ft") return first + second;
if (mk === "h1" && p && (p.actualScoreIsHalf === true || p.period === "h1")) return first + second;
/* Design: a saved score always has Team A first; BBEvidence.pickActual reads and checks it */
if (/^(h1_)?team_[ab]$/.test(mk) || mk === "winner" || mk === "handicap") return null;
}
if (mk === "winner" || mk === "handicap") {
const m = String(raw).match(/team\s*a\s*margin\s*(-?\d+(?:\.\d+)?)/i);
return m ? Number(m[1]) : null;
}
try {
if (typeof actualForMarket === "function" && ![ "winner", "handicap" ].includes(mk)) {
const v = actualForMarket(Object.assign({}, p, {
marketKey: mk,
actualScore: raw
}));
if (Number.isFinite(v)) return Number(v);
}
} catch (_e) {}
return null;
}
/* Design: The old tracker was imported into the learner once; a new phone gets those records from the server. */
async function bbALTryLegacyMigration() {
await bbALInit();
if (g_bbAL.legacyTrackerScanned && g_bbAL.legacyShadowScanned) return true;
g_bbAL.legacyTrackerScanned = g_bbAL.legacyShadowScanned = true;
g_bbAL.legacyMigrationStatus = "COMPLETE \u00b7 records come from the server";
bbALSaveMeta();
return true;
}
function bbALScheduleLegacyMigration() {
[ 1800, 5500, 12e3, 25e3 ].forEach((delay, idx) => setTimeout(() => {
bbALTryLegacyMigration(idx === 3).catch(e => {
g_bbAL.legacyMigrationStatus = "IMPORT WARNING · " + String(e && e.message || e).slice(0, 180);
bbALSaveMeta();
bbALNotify();
});
}, delay));
}
function bbALReadInputNames(meta) {
const a = document.getElementById("teamAName")?.value || meta?.teamAName || meta?.homeTeam || "";
const b = document.getElementById("teamBName")?.value || meta?.teamBName || meta?.awayTeam || "";
return {
teamAName: String(a).trim(),
teamBName: String(b).trim()
};
}
function bbALInferSide(p, teamAName, teamBName, roleA) {
const mk = String(p && p.marketKey || "").toLowerCase();
const currentPick = String(p && (p.pick || p.displayPick || p.bufferedPickText) || "").trim();
const currentIsPlay = currentPick && !/^NO PLAY$|^NAN$|^—$/.test(currentPick.toUpperCase());
const sourceText = currentIsPlay ? currentPick : p && (p.blockedPick || currentPick) || "";
const text = String(sourceText).trim().toUpperCase().replace(/^LEAN\s+/, "");
if (MoreMarkets.has(mk) && /^(?:BY |YES$)/.test(text)) return "YES";
if (/\bOVER\b/.test(text) || text.startsWith("OVER")) return "OVER";
if (/\bUNDER\b/.test(text) || text.startsWith("UNDER")) return "UNDER";
if (mk === "winner" || mk === "handicap" || MoreMarkets.has(mk) && /^TEAM [AB]\b/.test(text)) {
if (text.startsWith("TEAM A")) return "TEAM_A";
if (text.startsWith("TEAM B")) return "TEAM_B";
if (text.startsWith("HOME")) return roleA === "home" ? "TEAM_A" : roleA === "away" ? "TEAM_B" : null;
if (text.startsWith("AWAY")) return roleA === "away" ? "TEAM_A" : roleA === "home" ? "TEAM_B" : null;
const na = bbALNormalizeName(teamAName), nb = bbALNormalizeName(teamBName), pt = bbALNormalizeName(text);
if (na && (pt === na || pt.startsWith(na + " ") || na.startsWith(pt + " "))) return "TEAM_A";
if (nb && (pt === nb || pt.startsWith(nb + " ") || nb.startsWith(pt + " "))) return "TEAM_B";
const e = bbALNum(p && p.edge);
if (roleA && roleA !== "unknown" && e != null && e !== 0) return e > 0 ? "TEAM_A" : "TEAM_B";
return null;
}
const side = typeof getPickSideFromText === "function" ? getPickSideFromText(text) : "";
if (side === "over") return "OVER";
if (side === "under") return "UNDER";
const edge = bbALNum(p && (p.edge != null ? p.edge : p.rawEdge));
if (edge != null && edge !== 0 && (BB_AL_TOTAL_MARKETS.has(mk) || BB_AL_TEAM_MARKETS.has(mk))) return edge > 0 ? "OVER" : "UNDER";
return null;
}
function bbALReason(p) {
return String(p && (p.noPlayReason || p.note || p.whyPick || p.reason || p.gateReason || p.blockReason) || "").slice(0, 500);
}
