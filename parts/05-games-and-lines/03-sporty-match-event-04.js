/* PART of index.html. */
event: e,
score: sc,
swapped: swapped,
kickoffDeltaMs: Number.isFinite(dt) ? dt : null
});
});
return out.sort(function(x, y) {
return y.score - x.score;
});
}
var need = startMs ? .5 : .55;
var scored = scoreAll(), ok = scored.filter(function(x) {
return x.score >= need;
}), how = startMs ? "±2h + competition" : "today/tomorrow";
if (!ok.length) return null;
var r = {
event: ok[0].event,
score: ok[0].score,
memKey: memKey,
top: ok.slice(0, 3).map(function(x) {
return {
event: x.event,
score: x.score
};
}),
how: how,
swapped: ok[0].swapped
};
if (ok.length > 1 && ok[0].score < 1.5 && ok[0].score - ok[1].score < .1) r.ambiguous = true;
return r;
}
/* END LOCKED INPUT */
