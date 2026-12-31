/* PART of index.html. */
};
dirty = true;
stats.none++;
if (bbStillMissing("sr:" + g.id)) g.detailFailed = true;
}
} catch (_one) {
stats.failed++;
g.detailFailed = true;
}
}
}
await Promise.all([ worker(), worker(), worker(), worker(), worker(), worker() ]);
todo.slice(idx).forEach(function(g) { stats.failed++; g.detailFailed = true; });
if (dirty) srPeriodsSave(cache);
} catch (_e) {}
return stats;
}
/* END LOCKED INPUT */
