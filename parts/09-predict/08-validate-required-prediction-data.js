/* PART of index.html. */
var BB_MARKET_KEY_ALIASES = {
"1h": "h1",
"2h": "h2",
first_half: "h1",
second_half: "h2",
fulltime: "ft",
full_time: "ft",
full: "ft",
hcp: "handicap",
spread: "handicap",
q1_total: "q1",
q2_total: "q2",
q3_total: "q3",
q4_total: "q4",
highest_quarter: "hq",
lowest_quarter: "lq"
};
var BB_MARKET_LABEL_RULES = [ [ /^winner\s*&\s*total\b/i, "w_ou" ], [ /^winner$/i, "winner" ], [ /^(?:ft\s+)?handicap\b/i, "handicap" ], [ /^team a\s+(?:1h|1st half|first half)\b/i, "h1_team_a" ], [ /^team b\s+(?:1h|1st half|first half)\b/i, "h1_team_b" ], [ /^team a\s+q1\b/i, "q1_team_a" ], [ /^team b\s+q1\b/i, "q1_team_b" ], [ /^team a\s+total\b/i, "team_a" ], [ /^team b\s+total\b/i, "team_b" ], [ /^(?:ft|full[\s-]?time|full game)\s+(?:total|o\/u|over\/under)\b/i, "ft" ], [ /^(?:1h|1st half|first half|h1)\s+(?:total|o\/u|over\/under)\b/i, "h1" ], [ /^(?:2h|2nd half|second half|h2)\s+(?:total|o\/u|over\/under)\b/i, "h2" ], [ /^highest (?:scoring )?quarter\b/i, "hq" ], [ /^lowest (?:scoring )?quarter\b/i, "lq" ], [ /^q([1-4])\s+(?:total|o\/u|over\/under)\b/i, null ] ];
function bbMarketKeyFromLabel(label) {
var n = String(label == null ? "" : label).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
if (!n) return "";
var more = MoreMarkets.LIST.filter(function(d) { return d.name.toLowerCase() === n.toLowerCase(); })[0]; if (more) return more.k;
for (var i = 0; i < BB_MARKET_LABEL_RULES.length; i++) {
var m = BB_MARKET_LABEL_RULES[i][0].exec(n);
if (m) return BB_MARKET_LABEL_RULES[i][1] === null ? "q" + m[1] : BB_MARKET_LABEL_RULES[i][1];
}
return "";
}
function bbResolveMarketIdentity(label, storedKey) {
var labelKey = bbMarketKeyFromLabel(label);
var raw = String(storedKey == null ? "" : storedKey).trim().toLowerCase();
var storedCanon = "";
if (raw) storedCanon = BB_MARKET_KEYS.indexOf(raw) >= 0 ? raw : Object.prototype.hasOwnProperty.call(BB_MARKET_KEY_ALIASES, raw) ? BB_MARKET_KEY_ALIASES[raw] : null;
var res = {
ok: false,
key: "other",
labelKey: labelKey,
storedKey: storedCanon === null ? raw : storedCanon,
conflict: false,
reason: ""
};
if (storedCanon === null) {
if (labelKey) {
res.conflict = true;
res.reason = "stored market key '" + raw + "' is not a recognised market and conflicts with label '" + labelKey + "'";
} else res.reason = "unrecognised market";
return res;
}
if (labelKey && storedCanon && labelKey !== storedCanon) {
res.conflict = true;
res.reason = "market label resolves to '" + labelKey + "' but stored market key is '" + storedCanon + "'";
return res;
}
var key = storedCanon || labelKey;
if (!key) {
res.reason = "unrecognised market";
return res;
}
res.ok = true;
res.key = key;
return res;
}
