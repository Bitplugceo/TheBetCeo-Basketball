/* PART of index.html. */
let placed = 0;
for (const id of ids) {
const g = b.games && b.games[id];
if (!g || !g.ev || !g.sum) {
good = false;
break;
}
(groups[g.s + ":" + g.t] = groups[g.s + ":" + g.t] || []).push(g.ev);
sums.push([ id, g.sum ]);
}
if (!good) break;
for (let i = 0; i < nSeasons; i++) for (const st of types) {
const evs = groups[String(season - i) + ":" + st] || [];
placed += evs.length;
map[espnBase + ":sched:" + b.teamId + ":" + (season - i) + ":" + st] = {
events: evs
};
}
if (placed !== ids.length) {
good = false;
break;
}
}
if (good) {
window.__bbPrimedSched = {
exp: Date.now() + 3e4,
map: map
};
teamsOk = true;
}
}
try {
const h = j.h2hReady && j.h2h;
if (h && h.meetings && Number(h.curSeason) === Number(season)) {
const ids = Object.keys(h.meetings), htypes = (h.types || []).map(String), first = Number(h.firstSeason) || 2022;
const groups = {};
let bad = false;
ids.forEach(function(id) {
const m = h.meetings[id];
if (!m || !m.ev || !m.sum) {
bad = true;
return;
}
(groups[m.s + ":" + m.t] = groups[m.s + ":" + m.t] || []).push(m.ev);
sums.push([ id, m.sum ]);
});
if (!bad) {
let lookback = 4;
try {
const lb = getParam("h2hLookbackSeasons", lk, "ft");
if (lb != null && isFinite(lb)) lookback = Number(lb);
} catch (_e2) {}
const lowS = Math.max(season - lookback, first);
const hmap = {};
let placed = 0;
[ String(teamAId), String(teamBId) ].forEach(function(tid, ti) {
for (let s = season; s >= lowS; s--) for (const st of htypes) {
const evs = s >= first ? groups[s + ":" + st] || [] : [];
if (ti === 0) placed += evs.length;
hmap[espnBase + ":sched:" + tid + ":" + s + ":" + st] = {
events: evs
};
}
});
if (placed === ids.length) {
window.__bbPrimedH2H = {
exp: Date.now() + 3e4,
map: hmap
};
h2hOk = true;
}
}
}
} catch (_e3) {}
if (!teamsOk && !h2hOk) return false;
sums.forEach(function(p) {
cacheSet(_summaryCache, espnBase + ":sum:" + p[0], Promise.resolve(p[1]));
});
try {
engineDebug("Worker cache primed", {
league: lk,
teams: teamsOk,
h2h: h2hOk
});
} catch (_e1) {}
window.__bbPackUsed = { pair: [ String(teamAId), String(teamBId) ].sort().join(":"), shape: Number(j.shape) || null, builtAt: Number(j.builtAt) || null };
return true;
} catch (_e) {
return false;
}
}
