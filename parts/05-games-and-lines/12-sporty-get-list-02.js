/* PART of index.html. */
var seen = Object.create(null), events = [];
all.forEach(function(event) {
var eventId = event && event.eventId != null ? String(event.eventId).trim() : "";
if (!eventId) return;
if (seen[eventId]) return;
if (eventId) seen[eventId] = 1;
events.push(event);
});
var result = {
at: Date.now(),
events: events,
total: total,
pages: got,
complete: complete && !failedPages.length,
partial: partial,
totalPages: got,
failedPages: failedPages,
early: early,
stale: staleAny,
staleAgeMs: staleMaxMs,
capped: failedPages.length === 0 && !complete && !early && got >= maxPages,
ms: Date.now() - startedAt
};
bbLinesLog(complete && failedPages.length === 0 ? "FETCH" : "WARN","fixture list "+(complete?"complete":"incomplete"),{pages:got,maxPages:maxPages,failedPages:failedPages.slice(),early:early,uniqueEvents:events.length,totalNum:total,ms:Date.now()-startedAt});
return bbSpListStore(result);
}();
_bbSpListInflight = _mine;
try {
return await _mine;
} finally {
if (_bbSpListInflight === _mine) _bbSpListInflight = null;
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyGetListFast: owner order, do not change. */
async function bbSportyGetListFast(base, force, maxPages) {
return bbSportyGetList(base, maxPages || BB_SP_LOOKUP_PAGES || 8, !!force);
}
/* END LOCKED INPUT */
function bbIsWomensCompetitionLabel(text) {
var s = String(text || "").toLowerCase();
if (!s) return false;
s = s.replace(/(^|[^a-z])wnba(?![a-z])/g, " ").replace(/ncaa\s*women(?:'?s)?|women(?:'?s)?\s*ncaa|ncaaw/g, " ");
s = s.replace(/\b(?:group|pool|grupo|gruppe|groupe|girone|grup|skupina)\s+w\b/g, " ");
return /(women|woman|women's|womens|girls|ladies|female|femenil|femenino|femenina|feminina|feminine|\bwcba\b|\bwwcba\b|\bwkbl\b|\bwbl\b|\bewbl\b|\beewbl\b|\bwaba\b|\bwuba\b|dameligaen|kvindebasket|kvinneliga|\bdamen\b|\bdames\b|\bdamligan\b|\bdamenliga\b|\bw\b|\(w\)|-w\b|_w\b)/.test(s);
}
var BB_WOMEN_ALLOWED_KEYS = {
wnba: 1,
wnba_pre: 1,
ncaaw: 1,
usa_wnba_commissioners_cup: 1,
usa_ncaa_division_i_national_championship_women: 1
};
