# Evidence Log — append-only (0.7)

## E-01 | 2026-12-03 | Issue 2 (women's detector)
Command: extract `bbIsWomensCompetitionLabel` verbatim from bb-fetch.js:241-247 into /tmp/bbaudit/t1.js with 10 labelled cases; `node t1.js`
Raw output:
```
PASS  expect=true got=true  [en]  "NCAA Division I Women's Basketball"
FAIL  expect=true got=false  [accent-approx (feminin no trailing a)]  "Feminin Bauchars A"
FAIL  expect=true got=false  [fr accented]  "Basketball Féminin"
FAIL  expect=true got=false  [hu női]  "Női Kosárlabda Bajnokság"
FAIL  expect=true got=false  [ru жен]  "Женская лига"
FAIL  expect=true got=false  [tr kadın]  "Kadınlar Basketbol Ligi"
PASS  expect=false got=false  [nl 'dames' NOT covered]  "Dames Basketball League"
FAIL  expect=true got=false  [fr feminine]  "Ligue Féminine de Basketball"
PASS  expect=true got=true  [suffix w]  "Weert W"
PASS  expect=false got=false  [youth]  "Rio Breogán U19"
6 FAILURES
```

## E-02 | 2026-12-03 | Issue 3 (sameTeam)
Command: extract `sameTeam` + `normTeam` verbatim from index.html:55125 into /tmp/bbaudit/t2.js with 8 labelled cases; `node t2.js`
Raw output:
```
FAIL sameTeam("Kansas", "Kansas State") = true (expected false) [distinct NCAA schools]
FAIL sameTeam("Michigan", "Michigan State") = true (expected false) [distinct NCAA schools]
FAIL sameTeam("Miami", "Miami (OH)") = true (expected false) [distinct NCAA schools]
PASS sameTeam("Ohio State", "Ohio") = false (expected false) [distinct]
PASS sameTeam("Iowa State", "Iowa") = false (expected false) [distinct]
PASS sameTeam("Los Angeles Lakers", "Los Angeles Clippers") = false (expected false) [distinct NBA]
PASS sameTeam("Boston Celtics", "Boston Celtics") = true (expected true) [same team control]
PASS sameTeam("Golden State Warriors", "Golden State Warriors") = true (expected true) [same team control]
3 FAILURES
```

## E-03 | 2026-12-03 | Issue 10 (SR_LEAGUES collision)
Command: `grep -n "international_fiba_asia_champions_cup" bb-fetch.js` (hit: line 7389, twice in the single SR_LEAGUES line) and `grep -n ... | sed -n '7958p'` context read of the resolver block.
Raw output (excerpt): both entries show `"international_fiba_asia_champions_cup":{"ut":[949],"sids":[6461]}` and `"international_fiba_oceania_championship":{"ut":[949],"sids":[6461]}` — byte-identical tuples; resolver guard present at line 7958.
