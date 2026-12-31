/* PART of index.html. */
function formatProjectionWhole(val) {
if (val === null || val === undefined || isNaN(val) || !bbStrictFinite(val)) return "NaN";
return Number(val).toFixed(1);
}
function formatPickLine(p) {
if (String(p && p.marketKey || "").toLowerCase() === "winner") {
const pred = String(p && p.predictionText || "").trim().toLowerCase();
if (!pred) return "NaN";
if (pred === "home" || pred.startsWith("home ")) return "HOME";
if (pred === "away" || pred.startsWith("away ")) return "AWAY";
const saved = String(p && p.side || "").toLowerCase();
if (saved === "home" || saved === "away") return saved.toUpperCase();
const home = String(p && p.homeTeam || "").trim().toLowerCase();
const away = String(p && p.awayTeam || "").trim().toLowerCase();
const norm = s => s.replace(/\s+/g, " ").trim();
const np = norm(pred);
const fits = [ [ "HOME", norm(home) ], [ "AWAY", norm(away) ] ].filter(t => t[1]), same = fits.filter(t => t[1] === np), part = fits.filter(t => np.includes(t[1]) || t[1].includes(np));
if (same.length === 1) return same[0][0];
if (!same.length && part.length === 1) return part[0][0];
const side = String(p && p.side || "").toLowerCase();
if (side === "home") return "HOME";
if (side === "away") return "AWAY";
return "NaN";
}
return bbStrictFinite(p && p.line) ? displayLine(p.line) : "NaN";
}
function formatTrackedDate(iso) {
return bbFmt12DateTime(iso);
}
function makeTrackedMatchupKey(pick) {
const home = normalizeTeamName(pick?.homeTeam || "");
const away = normalizeTeamName(pick?.awayTeam || "");
if (!home && !away) return "";
return [ home, away ].sort().join(" vs ");
}
/* the side the line belongs to: a Winner & Total pick has a line of points, so its OVER or UNDER counts */
/* the line the pick was first published at; a pick that never moved has only its own */
const bbPublishedLine = p => { const v = [ p && p.publishedLine, p && p.openLine, p && p.lineAtPick, p && p.line ].find(x => bbStrictFinite(x)); return v === undefined ? NaN : Number(v); };
function bbClvSide(pick) {
if (String(pick && pick.marketKey || "").toLowerCase() !== "w_ou") return pick && pick.side;
const m = /\b(OVER|UNDER)\b/i.exec([ pick.originalPredictionText, pick.predictionText, pick.pick, pick.side ].filter(Boolean).join(" "));
return m ? m[1].toLowerCase() : "";
}
function computeClv(side, lineAtPick, closingLine) {
if (lineAtPick === null || lineAtPick === undefined || lineAtPick === "" || closingLine === null || closingLine === undefined || closingLine === "") return null;
const lp = Number(lineAtPick);
const cl = Number(closingLine);
if (!Number.isFinite(lp) || !Number.isFinite(cl)) return null;
const s = String(side || "").toLowerCase();
const d = lp - cl;
if (s === "under" || s === "home") return Math.round(d * 100) / 100;
if (s === "over" || s === "away") return Math.round(-d * 100) / 100;
return null;
}
window.computeClv = computeClv;
