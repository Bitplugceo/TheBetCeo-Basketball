/* PART of index.html. */
return {
ok: false,
notListed: false,
incomplete: true,
reason: "Line feed list is incomplete — the match identity cannot yet be confirmed. No event lookup was made."
};
}
var result = await bbSportyFetchEvent(match.event, match.memKey);
result.matchedBy = match.how || "";
try {
result.swapped = bbSportyEngineSidesReversed(result.data.homeTeamName || match.event.homeTeamName, result.data.awayTeamName || match.event.awayTeamName, firstPair[0], firstPair[1], match.swapped);
} catch (_sideE) {
result.swapped = !!match.swapped;
}
return result;
}
/* END LOCKED INPUT */
