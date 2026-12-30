/* PART of index.html. */
function rememberMarketLine(league, marketType, line, eventIdOverride = null) {
try {
const mk = String(marketType || "ft").toLowerCase();
if (!bbStrictFinite(line) || Number(line) <= 0) return null;
const eventId = String(eventIdOverride || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta()?.eventId || "" : ""));
if (!eventId) return null;
const key = eventId + "|" + (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "unk") : String(league || "unk").toLowerCase().trim()) + "|" + mk;
if (typeof g_engineLineMemory !== "object" || !g_engineLineMemory) g_engineLineMemory = {};
const prev = g_engineLineMemory[key] || null;
const firstSeenLine = prev && bbStrictFinite(prev.firstSeenLine ?? prev.openLine) ? Number(prev.firstSeenLine ?? prev.openLine) : Number(line);
const entry = {
eventId: eventId,
league: typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "unk") : String(league || "unk").toLowerCase().trim(),
marketType: mk,
firstSeenLine: firstSeenLine,
lastLine: Number(line),
firstSeenAt: prev && (prev.firstSeenAt || prev.updatedAt) ? Number(prev.firstSeenAt || prev.updatedAt) : Date.now(),
updatedAt: Date.now(),
sourceLabel: "first_seen_not_market_open"
};
g_engineLineMemory[key] = entry;
try {
g_engineLineMemory = purgeLineMemoryTTL(g_engineLineMemory);
const entries = Object.entries(g_engineLineMemory);
if (entries.length > 500) {
entries.sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0));
g_engineLineMemory = Object.fromEntries(entries.slice(0, 500));
}
localStorage.setItem(ENGINE_LINE_MEMORY_STORAGE, JSON.stringify(g_engineLineMemory));
} catch (_persistErr) {
if (typeof reportSoftFailure === "function") reportSoftFailure("lineMemory-persist", _persistErr);
}
return g_engineLineMemory[key];
} catch (_e) {
return null;
}
}
function getLineMoveAgainstSide(league, marketType, currentLine, side, eventIdOverride = null) {
let mem = null;
const mk = String(marketType || "").toLowerCase();
const eventId = String(eventIdOverride || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta()?.eventId || "" : ""));
try {
const key = eventId + "|" + (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "unk") : String(league || "unk").toLowerCase().trim()) + "|" + mk;
if (eventId) {
if (typeof g_engineLineMemory !== "object" || !g_engineLineMemory) g_engineLineMemory = {};
mem = g_engineLineMemory[key] || null;
}
} catch (_e) {
mem = null;
}
const currentLineValid = bbStrictFinite(currentLine) && Number(currentLine) > 0;
const firstSeen = mem && (mem.firstSeenLine ?? mem.openLine);
if (!mem || !bbStrictFinite(firstSeen) || !currentLineValid) return {
available: false,
delta: null,
adverse: false,
reference: "first_seen"
};
const delta = Number((Number(currentLine) - Number(firstSeen)).toFixed(2));
const base = {
available: true,
delta: delta,
adverse: false,
firstSeenLine: Number(firstSeen),
reference: "first_seen"
};
const sSide = String(side || "").trim().toLowerCase();
const totalMarket = /^(ft|h1|h2|team_a|team_b|h1_team_a|h1_team_b|q1_team_a|q1_team_b|hq|lq|q[1-4])$/.test(mk);
const marginMarket = /^winner$/.test(mk);
if (totalMarket && (sSide === "over" || sSide === "under")) {
base.adverse = Math.abs(delta) >= .25 && (sSide === "over" ? delta > 0 : delta < 0);
return base;
}
if (marginMarket && (sSide === "home" || sSide === "away")) {
return {
available: false,
delta: null,
adverse: false,
reference: "first_seen",
reason: "margin handicap sign convention unavailable"
};
}
return {
available: false,
delta: null,
adverse: false,
reference: "first_seen",
reason: "unsupported market/side convention"
};
}
