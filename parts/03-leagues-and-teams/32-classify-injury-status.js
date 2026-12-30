/* PART of index.html. */
function bbClassifyInjuryStatus(inj) {
const cands = [];
if (inj && typeof inj.status === "string") cands.push(inj.status); else if (inj && inj.status && typeof inj.status === "object") cands.push(inj.status.name, inj.status.description, inj.status.type);
if (inj && inj.type && typeof inj.type === "object") cands.push(inj.type.description, inj.type.name); else if (inj && typeof inj.type === "string") cands.push(inj.type);
const norm = s => String(s == null ? "" : s).toLowerCase().replace(/^injury[_\s-]*status[_\s-]*/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
const OUT = new Set([ "out", "out for season", "out indefinitely", "injured reserve", "ir", "suspension", "suspended", "not with team", "inactive", "pregnancy", "maternity", "maternity leave" ]);
const AWAY = new Set([ "national team", "national team duty", "fiba", "world cup", "international duty" ]);
const DTD = new Set([ "questionable", "doubtful", "day to day", "daytoday" ]);
const rank = s => OUT.has(s) ? 0 : AWAY.has(s) ? 1 : DTD.has(s) ? 2 : 3;
for (const s of cands.map(norm).filter(Boolean).sort((x, y) => rank(x) - rank(y))) {
if (OUT.has(s)) return {
isOut: true,
isDTD: false,
away: false,
label: s
};
if (AWAY.has(s)) return {
isOut: true,
isDTD: false,
away: true,
label: s
};
if (DTD.has(s)) return {
isOut: false,
isDTD: true,
away: false,
label: s
};
}
return {
isOut: false,
isDTD: false,
away: false,
label: norm(cands.find(c => norm(c)) || "")
};
}
