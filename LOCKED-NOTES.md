# The owner's choices

This engine starts as new: everything in it may be checked, and a fault may be reported at every place.

**Only the points below are no faults. The owner chose or decided each of them, and only the owner can change one.** Do not report them and do not change them. The code round them is no exception: it may hold faults like any other. A test holds each of them (tests/locked-notes.test.mjs).

**#1 Unders and Overs of the second half and of a team's first quarter**  
Before: Unders for the second half and for a team's first quarter always carry a warning that Overs do not get.  
Now: An Under and an Over with the same numbers get the same decision in every market.  
Where: `index.html`

**#2 NBA first in the background run**  
Before: The NBA has to wait behind other leagues. The league with the fewest open games was predicted first.  
Now: The background run always predicts the NBA first, by the owner's order.  
Where: `index.html`

**#3 Three bookmakers alone: the line read last counts, the others confirm it**  
Before: Cloudbet's line stood first. Its closed lines had no price, and SportyBet's stored line could be 30 minutes old while another bookmaker had one of now.  
Now: Owner's orders of 30 December 2026: "Then Let's use those 3 alone" (Bangbet, SportyBet and Superbet; "delete the rest permanently") and "We should confirm all the lines together. Maybe sportybet own is 30 minutes old and the other two can use latest. That's what we will use". For each box (a market, or one quarter of it) the whole box comes from the bookmaker that was read last; read within the same three minutes Bangbet goes before SportyBet and SportyBet before Superbet. A line never gets the price of another line, moment or bookmaker. The others confirm it: how many show the same main line is counted. Nothing older than 90 minutes counts, a box nobody shows stays NaN. A game that is opened is asked for at that moment at Bangbet, and at Superbet where Bangbet shows little of it; SportyBet is never asked more often for it, its page comes by the timer as before.  
Where: `worker/book-lines.js`  
Behaviour test: `tests/three-books.test.mjs`

**#4 Three markets that stand alone**  
Before: The engine did not have the winning margin of either team, either team to win all quarters, and the longest run of points.  
Now: By the owner's order of 24 Dec 2026 the server works them out every hour for all leagues. A pick needs the chance (60%; the longest run 55%) and the engine's own 60% rule in the last ten of both teams and in the meetings. All quarters: only Yes. Their rows come last in the output table and only when there is a pick; in Auto Parlay they have a table of their own. They are never a lock, a leg of the slip, in Tracked Picks or in the learners; the server keeps their record. Every day the same rule plays all stored games again. Only basketball has these markets.  
Where: `tools/specials-core.mjs`

**#5 A whole-number line gives OVER the wrong half point on highest quarter, lowest quarter and Winner & Total**  
Before: With a line of 56, an OVER pick should stand on 55.5, but in these three markets it stands on 56.5. Classification: three markets are missing in a list. Your own rule is written at 5580 to 5582 and 51104 to 51106: a whole number is read as the .5 line above it, and OVER then takes the .5 line below, also when the line is typed by hand.  
Now: Highest quarter, lowest quarter and Winner & Total follow the owner's rule too: OVER takes the .5 line below a whole number, UNDER the .5 line above it, also when the line was typed.  
Where: `index.html`  
Behaviour test: `tests/phase5-a.test.mjs`

**#6 Two quick taps on the refresh button lock the app**  
Before: The word PREDICTIONS in the header was the lock button.  
Now: Owner's order of 30 December 2026: the refresh button stays at its place in the header of every page. One tap refreshes, two quick taps lock the app at once. So a refresh waits a third of a second for the second tap. The word PREDICTIONS is not shown any more; its button still stands in the page and does the locking. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#7 No winner market**  
Before: The owner said on 25 December 2026: no winner market in any of the five engines. Baseball still predicted the winner of the game; ice hockey only named it in its list of allowed markets; the other three had none.  
Now: No engine predicts, plays or books a market that is only on the winner. The handicap and Winner & Total stay. Winner picks of before that day keep their name and their result. Baseball still reads the bookmaker's chance on the winner, because its formula takes the expected margin from it.  
Where: `index.html`  
Behaviour test: `tests/verified-fixes.test.mjs`

**#8 The PIN has six digits, the sixth opens by itself**  
Before: Four dots stood on the PIN screen, and after four digits and a short pause the page sent four of the six: "Wrong PIN", and the owner was locked out.  
Now: Owner's order of 30 December 2026: six dots, and the sixth digit sends the PIN by itself, every time and on every phone. Fewer digits are never sent by themselves, however slowly somebody types. After two wrong ones in a row six to eight digits are sent when typing pauses, so that a longer PIN opens too. The button and Enter still work. The phone keeps nothing about the PIN, not its length either.  
Where: `index.html`  
Behaviour test: `tests/pin-own-page.test.mjs`

**#9 Home-screen name is TheBetCeo 🏀**  
Before: Add to Home Screen showed a different name (engine title/short name), so the owner had to rename it by hand on her phone.  
Now: Owner order 26 Dec 2026: manifest name and short_name, apple-mobile-web-app-title and page title are all exactly "TheBetCeo 🏀", with the shared TheBetCeo engine icon, so Add to Home Screen shows that name and icon by itself. Existing home-screen icons keep their old name until removed and re-added.  
Where: `index.html`

**#10 The app refreshes itself on open**  
Before: Opening the home-screen app could show the saved old copy until the owner refreshed by hand.  
Now: On open, and on coming back after a minute away, the app asks for the newest copy and reloads once only if a new version arrived, never while typing. The unlock and settings stay. Changed in all six engines and the VCF page.  
Where: `index.html`  
Behaviour test: `tests/refresh-on-open.test.mjs`

**#11 The PIN screen fills the whole phone and never zooms**  
Before: A small card, later a page with a white strip under it on an iPhone.  
Now: Owner's order of 30 December 2026: the PIN screen reaches from the top of the glass to its bottom edge, also when an iPhone gives the app a page that is a status bar too short. A tap never zooms. The page of the app is always a little longer than the glass, because an iPhone cuts only a shorter one: so the tabs stand on the bottom edge too.  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#12 The PIN is taken on the Cloudflare address of the engine**  
Before: The check of note 1081 knew only the GitHub address and the Worker's own copy. The owner opens the engines from their Cloudflare Pages address, so the right PIN was refused on the owner's own phone as soon as the last 12-hour unlock ended, in all six engines.  
Now: The Cloudflare Pages address of each engine (and its previews) and the GitHub address are the engine's own page. Another website is still refused, also one whose name only looks like ours. The message names the address of the page, so a screenshot tells what is wrong.  
Where: `new-worker.js`  
Behaviour test: `tests/list-fixes.test.mjs`

**#13 Owner reversal: Cloudbet fetching restored as it was before the 27 Dec 2026 fix round**  
Before: The 27 Dec 2026 Cloudbet fix round (notes 1383-1394 as first written) left market lines blank on the live page - Cleveland Cavaliers vs Washington Wizards showed only 2H/Q3/Q4 - so the owner ordered it reversed the same night: it was fetching perfectly before.  
Now: The pre-fix Cloudbet fetching is restored exactly, including both 2nd-half total keys writing market 90. Do not reapply the 27 Dec 2026 Cloudbet fix round, in whole or in part, without the owner's fresh order and a live line-fill proof first.  
Where: `new-worker.js`

**#14 Owner reversal: suspended-market fill change of 27 Dec 2026 undone**  
Before: Part of the reversed 27 Dec 2026 Cloudbet fix round.  
Now: Suspended Cloudbet markets are handled exactly as before that round. Do not reapply without the owner's fresh order and a live line-fill proof first.  
Where: `new-worker.js`

**#15 Owner reversal: Cloudbet handicap outcome-number change of 27 Dec 2026 undone**  
Before: Part of the reversed 27 Dec 2026 Cloudbet fix round.  
Now: Cloudbet handicap outcomes carry the numbers they carried before that round. Do not reapply without the owner's fresh order and a live line-fill proof first.  
Where: `new-worker.js`

**#16 Owner reversal: page overtime 2nd-half guard of 27 Dec 2026 undone**  
Before: Part of the reversed 27 Dec 2026 Cloudbet fix round.  
Now: The page reads Cloudbet lines exactly as before that round. Do not reapply without the owner's fresh order and a live line-fill proof first.  
Where: `index.html`

**#17 Owner reversal: Cloudbet price-cap change of 27 Dec 2026 undone**  
Before: Part of the reversed 27 Dec 2026 Cloudbet fix round.  
Now: Restored that night. On 29 December 2026 the owner ordered this one point fixed again: any price above 1 counts, so a long price no longer drops a line. The real saved answers of Cloudbet give the same lines as before.  
Where: `new-worker.js`

**#18 Owner reversal: Cloudbet period-scope filter of 27 Dec 2026 undone - it blanked the lines**  
Before: The period-scope filter added on 27 Dec 2026 refused Cloudbet submarkets whose period text did not match its exact rules, so FT total, 1H total, team totals, Q1/Q2 totals and FT handicap came back blank for Cleveland vs Washington while 2H/Q3/Q4 filled.  
Now: Restored that night. On 29 December 2026 the owner ordered this one point fixed again, and only for team totals: a line of a half or a quarter alone is no line of the whole game. The real saved answers of Cloudbet give the same lines as before.  
Where: `new-worker.js`

**#19 Owner reversal: duplicate-selection dedupe of 27 Dec 2026 undone**  
Before: Part of the reversed 27 Dec 2026 Cloudbet fix round.  
Now: Selections are read exactly as before that round. Do not reapply without the owner's fresh order and a live line-fill proof first.  
Where: `new-worker.js`

**#20 Owner reversal: unavailable-market naming of 27 Dec 2026 undone**  
Before: Part of the reversed 27 Dec 2026 Cloudbet fix round.  
Now: No unavailableMarkets naming is added; markets fill as before that round. Do not reapply without the owner's fresh order and a live line-fill proof first.  
Where: `new-worker.js`

**#21 Owner reversal: Cloudbet start-time order restored - startTime first**  
Before: Part of the reversed 27 Dec 2026 Cloudbet fix round, which put cutoffTime first.  
Now: A Cloudbet game's start is startTime first, cutoffTime as fallback, as before that round. Do not reapply without the owner's fresh order and a live line-fill proof first.  
Where: `new-worker.js`

**#22 Owner reversal: Cloudbet booking-number guard of 27 Dec 2026 undone**  
Before: Part of the reversed 27 Dec 2026 Cloudbet fix round.  
Now: Booking numbers are handled exactly as before that round. Do not reapply without the owner's fresh order and a live line-fill proof first.  
Where: `new-worker.js`

**#23 Owner reversal: list/event consistency change of 27 Dec 2026 undone**  
Before: Part of the reversed 27 Dec 2026 Cloudbet fix round.  
Now: The list and event routes fill lines exactly as before that round. Do not reapply without the owner's fresh order and a live line-fill proof first.  
Where: `new-worker.js`

**#24 Owner reversal: line-history main-line change of 27 Dec 2026 undone**  
Before: Part of the reversed 27 Dec 2026 Cloudbet fix round.  
Now: Line history marks its main line exactly as before that round. Do not reapply without the owner's fresh order and a live line-fill proof first.  
Where: `worker/bb-line-history.js`

**#25 Owner reversal - no period-scope filter in Cloudbet reading**  
Before: Batch 25 recorded this engine as already refusing wrong-period submarkets; that refusal was the 27 Dec 2026 Cloudbet fix round, which blanked live market lines (Cleveland vs Washington, only 2H/Q3/Q4 filled) and the owner reversed it the same night.  
Now: Cloudbet submarkets are read as before that round, with only the old team-total lone-quarter guard. Do not reapply a period-scope filter without the owner's fresh order and a live line-fill proof first.  
Where: `tests/locked-lines.test.mjs`  
Behaviour test: `tests/locked-lines.test.mjs`

**#26 5.5 and 5.50 are one line; duplicate selections stand (owner reversal)**  
Before: The same line written as 5.5 and 5.50 would show twice; Cloudbet does not write it both ways.  
Now: 5.5 and 5.50 are one line (numeric line key, batch 25). Duplicate selections are not deduped: that was part of the 27 Dec 2026 Cloudbet fix round the owner reversed the same night; do not reapply without her fresh order and a live line-fill proof first.  
Where: `new-worker.js`  
Behaviour test: `tests/locked-lines.test.mjs`

**#27 Small buttons, a bigger area for the finger**  
Before: Some buttons in Auto Parlay were small for a finger.  
Now: The look is the same. A bigger area around each button reacts, as far as the next button allows. The lock icon stays as ordered. The owner's choice of 27 December 2026, the same in all six engines.  
Where: `index.html`  
Behaviour test: `tests/touch-area-page.test.mjs`

**#28 Last 5 or last 10 games: a backtest that can be asked again**  
Before: The engine works with the last ten games. Only the number was tested with five, never the 60% rule.  
Now: The run "window" of the backtest plays all stored past games with ten and with five, for the number and for the 60% rule, at the bookmakers' stored lines and at a stand-in line. It only reads and changes no prediction. Asked by the owner on 27 December 2026 for basketball; the other engines, football apart, have the test of all settings, which also tries other numbers of games.  
Where: `tools/window-job.mjs`  
Behaviour test: `tests/bb-window.test.mjs`

**#29 With or without overtime: a backtest that can be asked again**  
Before: The engine leaves overtime out of its averages, meetings and 60% rule, though a line of the whole game counts it. It was never tested which is better.  
Now: The run "overtime" of the backtest plays all stored past games without overtime, with it, and with the average overtime points added, for the number and for the 60% rule. It only reads and changes no prediction. Asked by the owner on 27 December 2026 for basketball only.  
Where: `tools/overtime-job.mjs`  
Behaviour test: `tests/bb-overtime.test.mjs`

**#30 Home advantage of each league: a backtest that can be asked again**  
Before: The engine gives the home team 2 points in every league. It was never tested against each league's own number.  
Now: The run "home" of the backtest learns what home is worth from the games before July 2025 and judges 2 points everywhere, one number for all and each league's own number on the games since. It only reads and changes no prediction. Asked by the owner on 27 December 2026 for basketball only.  
Where: `tools/home-job.mjs`  
Behaviour test: `tests/bb-home.test.mjs`

**#31 A tap on the league that is already chosen loads its games once more**  
Before: A tap on the chosen league did nothing, so a list that had not loaded could not be asked for again. In basketball a load could also be dropped without a word when the page was wiped right after the tap.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". Every tap on a league loads its games. In basketball the load is kept as long as that league is still chosen.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#32 A team with fewer than ten games of this season says how many it has**  
Before: NBA, college and G League showed 0/10 or "no data" early in the season, also when a team had played six games.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The box and the status say the real number, such as 6/10, and that there is no play until ten. Only in basketball: the last ten games of the other engines run on over the end of a season.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#33 Saved numbers are not used once one of the teams has played since**  
Before: Numbers that were saved by the automatic run were used for hours, also when one of the teams had played a game in the meantime.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The coming games of both teams are kept with the numbers. Once such a game is over, everything is fetched again, on the phone and in the background run. Football has no saved numbers: all of its predictions are made anew every hour.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#34 A box never calls the games of an earlier season verified**  
Before: The box said 10/10 VERIFIED while some of the ten games were from an earlier season.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The box says "6/10 THIS SEASON + 4 OLDER", and the list of used games marks the older ones. In basketball the home and away boxes hold games of this season only. Which games count did not change: ice hockey, American football and baseball use the last ten over the end of a season on purpose. Tennis has no seasons, and football's winter breaks are too long to tell a season by them.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#35 A newer game without period scores is not passed over in silence**  
Before: When the newest game had no period scores yet, an older one took its place while the box said 10/10.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The box says 9/10 COMPLETE, the status says why there is no play, and the list names the game that is missing. Only in basketball: it alone needs the scores of every quarter. Ice hockey names a skipped game in its list.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#36 Rest days count the games of every competition**  
Before: A cup or European game the day before was not seen, so a team counted as rested.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The last game in any competition sets the rest days. It never enters the last ten. In ice hockey the rest days are only kept for study. The formulas of baseball, tennis and football use no rest days, and American football's teams play in one competition only.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#37 A cell without a value shows "NaN"**  
Before: Beside NO PLAY stood a dash where the grade was missing, and other cells without a value showed a dash too.  
Now: Owner's order of 28 December 2026: remove all "-" placeholders and put NaN back everywhere a value is missing. A cell without a value shows "NaN". Older records that hold a dash are shown with "NaN" too. This replaces the dash rule of 27 December 2026.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#38 NaN where a value is missing is a locked design choice**  
Before: Missing values were shown with dash placeholders ("—", "–", "--:--" and "-" in report text), and an audit could report the word "NaN" as an issue.  
Now: Owner's order of 28 December 2026: remove all "-" placeholders, NaN back everywhere a missing value shows. This is a locked design choice in all engines: an audit must not report "NaN" where a value is missing, and must not reopen this choice. Only the owner can change it. Checks that read older records still accept both a dash and "NaN" as no value; separators, ranges, select labels and stored keys are unchanged.  
Where: `shared/table-view.js`  
Behaviour test: `tests/table-view.test.mjs`

**#39 Design choice of the owner: no list "Games used" on the page**  
Before: The list of the games behind the numbers stood under the boxes.  
Now: It is not shown in any engine. The engine still knows the games: the rest days, the count beside a box and the test "has a team played since" work as before.  
Where: `shared/games-used.js`  
Behaviour test: `tests/order2.test.mjs`

**#40 Design choice of the owner: no line about the siren under "Tracked Picks"**  
Before: A small line said what one, two and three taps on the siren do.  
Now: The line is gone. The siren works as before: one tap the raid, two taps the logs, three taps the report.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#41 The second half is counted without overtime, with the line without overtime**  
Before: Cloudbet shows the second half twice, with and without overtime, and both can stand for the same box.  
Now: Design choice of the owner, kept: the second half is the third and the fourth quarter. The line without overtime is always taken when it is there; real answers of Cloudbet carry both. The line with overtime only stands in when no other is there.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#42 Design choice of the owner: suspended Cloudbet lines still fill the boxes**  
Before: This was reported as a fault (round 2 issue 180).  
Now: Kept on purpose. A line that Cloudbet has closed for a moment is still the line of that game, and predicting on it is better than filling nothing while SportyBet is limited. Do not report or change it.  
Where: `new-worker.js`  
Behaviour test: `tests/order2.test.mjs`

**#43 No prediction stays old: made again after three hours, or when the line moves half a point**  
Before: A stored prediction was made again only when the line had moved by a point and a half, and in a league on hold not even then. Age never counted, so a prediction could stand for 13 hours and longer.  
Now: Owner's order of 29 December 2026. Basketball: a line that moved half a point counts at the next look (by the order of 30 December 2026 every ten minutes, before that after an hour), a prediction of three hours is made again in any case, in leagues on hold too, and the stats behind it are fetched anew after six hours. The background run looks at all games every hour.  
Where: `shared/bb-compact.js`  
Behaviour test: `tests/order2.test.mjs`

**#44 The recent form counts games of this season and the last one, nothing older**  
Before: Asked for all engines.  
Now: Owner's order of 29 December 2026: "Anything older than last season should be counted out but if it's still within the range of this current season and last then it's acceptable". One shared rule in all engines: a game of the last twelve months always counts, one older than two years never, and between them the breaks between seasons are counted (tennis: calendar years). The meetings of the two teams have their own rule, and the team ratings weigh old games down by themselves. Basketball is stricter by an older order (notes an older note and #32): its last ten are of this season only.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#45 The price is kept with every line the recorder sees**  
Before: The recorder kept prices only for the first and the last look at a game. A pick made in between had no price: 189 of 1,841 played picks in basketball had one.  
Now: Owner's order of 29 December 2026: "if price is available then record it". Every move of the main line keeps both prices, and a price that changes by 0.05 or more is written down too. The price of a pick is the one that stood at its line when it was made, SportyBet's first, else Cloudbet's; else the first or last look as before. Without any price the pick stays as it is.  
Where: `tools/money-core.mjs`  
Behaviour test: `tests/order2.test.mjs`

**#46 Design choice: the price is known to the engine only and is never shown, and no price stops no pick**  
Before: Not a fault. Audits asked for the price, the breakeven or the expected return beside a pick, and for no pick without a price.  
Now: Owner's order of 29 December 2026: "let it be known to the engine alone it should never show"; "if the engine has tried all it's possible best and still can't find prices then let it predict like that". The price is recorded with the lines, no page shows it beside a pick, and a pick without one is made as always, also on a line Cloudbet has suspended. Do not report this again.  
Where: `shared/price-rule.js`  
Behaviour test: `tests/order2.test.mjs`

**#47 A pick that its own price can not pay is no pick**  
Before: Nothing asked whether the price pays for the win chance: a pick of 62% was played at 1.45 too, where it loses money by its own number.  
Now: Owner's order of 29 December 2026: "if price is available use it, if not then let it work like that". After all other rules, a pick with a known price stays only when the win chance it is played on, times that price, is at least 1; else it is NO PLAY with the reason in words, without the number. No price, a suspended line or a line typed by hand: made as always. The stricter form, with the learned honest chance or a margin on top, is NOT used: it is measured every day by the money job (chance times price, kept against dropped, 300 games needed) and tells when it is proven. The learner goes on judging the line alone.  
Where: `shared/price-rule.js`  
Behaviour test: `tests/order2.test.mjs`

**#48 Wide line ranges: no block any more**  
Before: A line typed as a range, such as 160.5-200.5, always became NO PLAY.  
Now: Owner's order of 29 December 2026: a range, however wide, is no reason for NO PLAY. The middle of it is the line, and the projection and the needed edge decide. The bookmakers' own lines come in as one number, so this is about typed lines only.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#49 The helper server bb-engine: the engine works without it**  
Before: The code of the second server stands only in the owner's Cloudflare account. If it broke, its answers were lost.  
Now: It holds nothing of its own: it keeps answers of the public stats site for a short time. When it is down, this server reads the address itself, and without packs the page loads the same games the slow way, as it always could. Its code can only be exported by the owner, from their own account; until then this is the owner's known open point, not a new find.  
Where: `new-worker.js`  
Behaviour test: `tests/order2.test.mjs`

**#50 Design choice of the owner: the Team Q1 boxes are hidden**  
Before: Reviews called the hidden Team A Q1 and Team B Q1 boxes a fault.  
Now: The owner hides them on purpose. Nothing puts them back, and nothing else about them is a fault. A wide range stops them as little as any other market.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#51 Design choice of the owner, order of 16 December 2026: 2.5 points for a game on the day after a game**  
Before: A count of 5,451 NBA games: the tired team scores 0.7 to 1.3 less, its opponent 1.7 to 1.8 more.  
Now: It stood in the list the owner got on 29 December 2026. The owner's order did not name it, so nothing was changed. The 2.5 points are the owner's order of 16 December 2026; whether the opponent should get a share of them is for the owner to say.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#52 Owner's order of 29 December 2026: a special pick follows the same table of letters as all others**  
Before: A from 75% and B from 65% in the special markets, other steps in the main table: one letter had two meanings on one screen.  
Now: The special markets ask the main table: A from 65%, B from 58%, below that C, and like everywhere an A shows as B until the chances of that market are proven. Nothing collects such a proof for the special markets yet, so B is their highest letter today. No pick changes. Only basketball has these markets.  
Where: `index.html`  
Behaviour test: `tests/bb-page-specials.test.mjs`

**#53 Decided by the owner: without a PIN on the server the app stays shut**  
Before: A review wanted the app to open when the server holds no PIN.  
Now: The owner decided it on 29 December 2026: it stays shut. Since #83 and #84 the server is shut then too, and the other five engines do the same.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#54 Decided by the owner: what Tracked Picks counts and shows**  
Before: Reviews asked for a mark for picks really played, a stake, a public page, a range beside each number, and the source of each single input.  
Now: The owner said no on 29 December 2026 to a mark for picks really played with a stake, to a public page of the record, and to a range beside each number. Nothing is added to the screen; the record counts every tracked pick.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#55 Design choice of the owner: the learners judge the line at 55%**  
Before: Reviews wanted the learners to judge by the money that came back.  
Now: The owner's rule stays: the learners judge the line alone, 55% at the least. A price only serves the pick of the moment, when there is one, and is recorded.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#56 Decided by the owner: a slip starts with eight legs and shows no price**  
Before: Reviews wanted fewer legs at the start, and the joint chance, price and return on the slip.  
Now: The owner decided it on 29 December 2026: eight legs stay the start (yes to keep eight), and no joint chance, price or return is shown (no). The owner can still choose any number of legs.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#57 Tested and not taken, team ratings instead of the live formula**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: The ratings miss less in every league (NBA total 14.99 against 15.43 points), but their picks are not better: 50.3% against 52.3% in men's college at the first line, and in their live test the picks from 53% on won 47.4% of 114. The learner goes on testing them and switches by its own proof.  
Where: `shared/bb-evidence-engine.js`

**#58 Tested and not taken, the honest chance in place of the simulated one**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: It is nearer to the results than the old chance (0.252 against 0.279 on 308 new picks), but it has 184 of the 300 new games it needs, and called 51.8% where 47.1% won. It goes live by its own proof, not by hand. A change of it, also one for the number of games, would start that test again.  
Where: `shared/bb-evidence-engine.js`

**#59 Tested and not taken, overtime half a point on the total**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: 0.01 to 0.03 points nearer; the picks do not change for the better. Too small.  
Where: `index.html`

**#60 Tested and not taken, home points per league**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: The margin of college games comes nearer, but the picks that came new won 50% of 1,121 and the ones that went 51% of 1,088.  
Where: `index.html`

**#61 Tested and not taken, other bars for the learner and the tuner**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: In the learner's simulation not one of 320 settings that were no better came through, so a second hurdle would only stop good ones. A longer trial was the better way. The tuner takes a setting back when the picks get worse; that errs on the safe side and stays.  
Where: `index.html`

**#62 Tested and not taken, the trap check for Winner & Total**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: Picks that the trap check stopped in other markets won 52% of 230, the ones it let through 53%: it would not make this market better. What does is the 55% for both legs together.  
Where: `index.html`

**#63 Tested and not taken, returning players, a list of who was known to be out, and the three layers of absences**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: No list of who was known to be out before a past game exists, so nothing can be measured yet. The words of the feed are only Out and Day-To-Day. The number for missing players is the owner's order and stays.  
Where: `tools/players-read.mjs`

**#64 Tested and not taken, games typed by hand without full-game scores or with quarters only**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: Every source with halves or quarters has the full score too, so no past game shows whether such picks would be good. Nothing changes.  
Where: `index.html`

**#65 Tested and not taken, the chance on the slip and nested groups**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: On 4,396 settled picks in order of time the present way misses 0.25869, counting each pick once 0.25886 and taking each group without the smaller one 0.25871: no gain.  
Where: `index.html`

**#66 Tested and not taken, smaller points for the tired team**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: The total comes nearer, but the picks that came new won 41% of 87 and the ones that went 51% of 215. The owner's 2.5 points stay.  
Where: `index.html`

**#67 Tested and not taken, the first line and its time, and college totals early in the season**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: The line history already keeps the first and the last line with their time. The gain at the first line (52.9% of 677) is within luck, so no pick waits for it or is refused by it. No pick uses the ratings, early in the season or later.  
Where: `tools/line-history-job.mjs`

**#68 Tested and not taken, corrected samples in Winner & Total and in all markets**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: No correction of the learner is live, so both ways give the same numbers today and nothing can be measured.  
Where: `index.html`

**#69 Tested and not taken, own limits for the small leagues**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: A small league has too few past games here to measure its own numbers; the scaled ones stay.  
Where: `index.html`

**#70 Tested and not taken, meetings of another stage or at another place**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: A total by separate stages missed 0.077 and 0.029 points more in the NBA; the place of the meetings changed nothing.  
Where: `index.html`

**#71 Tested and not taken, a softer auto-pause**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: 4,795 settled picks were played again in order of time. As it is, the pause kept picks that won 54.2% and held 53.2%; with the limit for many tests it kept 53.5% and held 56.2%. The softer one is worse.  
Where: `index.html`

**#72 Tested and not taken, highest and lowest quarter in the ratings**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: It would start the ratings' own live test again for two boxes that are typed by hand.  
Where: `shared/bb-evidence-engine.js`

**#73 Tested and not taken, a narrower third quarter**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: Third quarter picks were called 59.1% and won 52.2% of 209. A narrower spread calls them higher still.  
Where: `index.html`

**#74 Tested and not taken, gain 0.5 for the total**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: 0.01 to 0.07 points nearer, no better picks.  
Where: `index.html`

**#75 Tested and not taken, another order for the slip**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: The eight picks with the highest chance of each day won 50.8% of 419, all picks 52.9%: within luck. No order is proven better.  
Where: `index.html`

**#76 Looked into, no fault: the format of the leagues**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: Looked up on 29 December 2026: one season of all 250 leagues. Every league that plays halves (seven college competitions) is marked as halves, and no league marked as four quarters plays halves.  
Where: `index.html`

**#77 Looked into, no fault: empty leagues are not slower**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: Measured on the live app on 29 December 2026: an empty league 2.2 seconds, leagues with games 4.6 and 6.1 seconds; the second time 0.02 seconds for all.  
Where: `index.html`

**#78 Looked into, no fault: the last ten weighed by the opponent**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: Counted on 25,000 past games. Totals: NBA first line 54.2% against 51.7%, last line 46.7% against 49.0%; men's college handicap 51.8% against 53.0%. It helps here and harms there; the owner's 60% rule stays as it is.  
Where: `shared/one-rule.js`

**#79 Looked into, no fault: form without one-sided last quarters**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: The quarters of the past games stand in for the play lists that do not exist: without the last quarter of one-sided games the form missed 0.035 (+-0.014) points more in the NBA and 0.024 (+-0.009) more in women's college.  
Where: `index.html`

**#80 Looked into, no fault: the same game, the same answer**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: On the live app on 29 December 2026 one game was run three times in each of two openings of the page: six times the same table to the letter. A different answer comes from a new line or new data.  
Where: `index.html`

**#81 Looked into, no fault: missing players in college games**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: ESPN has the address for both college leagues, but its list is empty, while the NBA's is full. Nothing can be measured until someone publishes one.  
Where: `tools/players-read.mjs`

**#82 A due game that starts soon is predicted first**  
Before: The run went league by league, the league with the fewest open games first. After a fix, when all games are due at once, a men's college game two hours before its start stood at the end of the line, with a prediction 39 hours old (seen live on 29 December 2026).  
Now: After the NBA (the owner's order, #2) come the due games that start within four hours, the soonest first; then all others as before. Ice hockey, tennis and football already go by the start; American football and baseball have one short list a day.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#83 Owner's order of 29 December 2026: a server without a PIN locks itself**  
Before: When the PIN was taken off the server, every question about data was answered to anybody.  
Now: Without a PIN nothing is answered but the lock's own two questions. No PIN and no made-up unlock opens it. All six engines the same. The tests of other parts run a server without a PIN; they set a mark inside their own process, which no setting, address or request can do, and which never opens a server that has a PIN.  
Where: `new-worker.js`  
Behaviour test: `tests/no-pin-shut.test.mjs`

**#84 One unlock counts for its 12 hours and the lock is never seen meanwhile**  
Before: Since 29 December 2026 the app was covered at each start until the server had confirmed the unlock. The PIN screen or its cover flashed each time the sport was changed or the app was opened again.  
Now: Owner's order of 30 December 2026: while this phone holds an unlock that has not ended, the app opens at once and no lock and no cover is seen, at a new start and when the sport is changed. The server is asked meanwhile: when it says that the unlock does not count, the PIN screen comes. A server that can not be reached closes nothing and is asked again by itself. An unlock from another tab opens a standing PIN screen only after the server has said yes. A server without a PIN opens nothing. This replaces the owner's order of 29 December 2026. All six engines the same.  
Where: `index.html`  
Behaviour test: `tests/lock-check-page.test.mjs`

**#85 Owner's order of 29 December 2026: play data with impossible points is refused**  
Before: The check of the play list took any play that scored 1 to 3 points. Two mistakes that hide each other, a free throw worth 3 and a basket worth 1, passed as an exact game.  
Now: The points must fit the kind of the play: a free throw 1, a basket from the field 2 or 3, and nothing else scores. In the G League one throw can stand for 2 or 3; that is allowed there. Measured on 82 real games of five leagues: every game that passed before still passes (37), and the same 37 with two such mistakes put in, which all passed before, are all refused. The owner opened this locked part for this change. Only basketball reads ESPN's play list.  
Where: `index.html`  
Behaviour test: `tests/play-points-page.test.mjs`

**#86 Decided by the owner: overtime counts when the engine measures its own miss**  
Before: A review wanted the overtime points left out of that measure.  
Now: The owner decided it on 29 December 2026: it stays. The line counts overtime too, so the miss has to count it.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#87 Decided by the owner: a league without an injury list is predicted and graded like the others**  
Before: A review wanted a lower letter where no list of injured players exists.  
Now: The owner decided it on 29 December 2026: it stays as it is.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#88 Decided by the owner: the small buttons keep their size**  
Before: A review measured header icons, PREDICTIONS, Run and Clear as small for a finger.  
Now: The owner said no to bigger ones on 29 December 2026. The invisible touch areas of the earlier fix stay.  
Where: `index.html`  
Behaviour test: `tests/touch-area-page.test.mjs`

**#89 Design 1: five tabs at the bottom of Home, a slide goes back**  
Before: The tabs stood on every page and jumped or were cut on the phone. Their order was Home, Parlay, Picks, Results, More.  
Now: Owner's order of 30 December 2026: Home, Picks, Results, Parlay and More, in this order, stand at the bottom of Home and of no other page. On every other page a slide goes one step back, to the right as well as to the left (owner's order of 30 December 2026: both sides), also from a page opened inside another. The refresh button stands in the header, nothing floats over the page. The cross of a page is not seen, a keyboard and a screen reader still find it. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#90 Home is the engine's own first page**  
Before: The first page showed the games of the day as cards.  
Now: Owner's order of 30 December 2026: the old Home is back: League Tier, the lines, both teams, H2H, and the buttons under them. The tabs at the bottom stay. The header, as on all pages, is a straight red band without round corners, up to the top of the glass (owner's words of 30 December 2026: "Header still round"), with the warning sign exactly in the middle, then the ball of the sport with its arrow immediately before the debug button, and the refresh button last. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#91 Tracked Picks is the engine's own table**  
Before: Each match was a card.  
Now: Owner's order of 30 December 2026: the old table is back. The header is the new one, with the round Military Raid button beside the refresh button. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#92 Design 4: Results as cards**  
Before: A table with the number of the row before each match.  
Now: The same rows as cards, with the league's flag and how much was won today. The counting is the engine's own, nothing was changed in it. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#93 Auto Parlay is the engine's own page**  
Before: Its buttons stood in another order and the picks were cards.  
Now: Owner's order of 30 December 2026: the old Auto Parlay is back, with all its buttons at their old places, under the new header. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#94 The debug button and Military Raid stand in the headers, More holds the rest**  
Before: More held Military Raid, the debug page and copy too.  
Now: Owner's order of 30 December 2026: the debug page opens with its microscope in the header of Home, right after the ball of the sport, Military Raid with its light in the header of Tracked Picks; the message of Military Raid stands exactly in the middle of the page. More holds the engine report, the learning page, backup, the notifications and the dark look. It has no Lock now and no list of the engines: two quick taps on the refresh button lock, and the ball changes the sport. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#95 Design 7: the dark look has a switch**  
Before: Only the phone decided whether the page was dark.  
Now: A switch under More. Without a choice the phone decides, as before. The choice is kept on the phone. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#96 Design 8: the keys of the PIN are as big as those of the phone**  
Before: A small box and the keyboard of the phone, later keys that were too small.  
Now: Owner's order of 30 December 2026: nine round keys as big as on the iPhone's own screen, a dot for each of the six digits, and the words of the lock above them. The key with the tick is the Unlock button, and the PIN is written nowhere. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#97 Design 9: the ball in the header leads to all six sports**  
Before: Each engine had only its own address.  
Now: A tap on the ball shows the six balls, a tap on one changes the whole page to that sport. On basketball's address the five others stand in folders of it, so the app stays open; the app starts with basketball. Opened at its own address, an engine leads to the others at theirs. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#98 One PIN opens all six on the shared address**  
Before: Each sport would have asked for the PIN again.  
Now: After an unlock on basketball's address the five others are unlocked too, each by its own server. A server that says no is asked once, and that sport asks for its PIN itself. Two quick taps on the refresh button lock all six. The PIN is not kept, only the unlock that each server gave. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#99 The button of Auto Parlay is called Predict**  
Before: For one day it was called Build my slip.  
Now: Owner's order of 30 December 2026: with the old page its old name is back, on the button and in every message that names it. Football has no such button.  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#100 The five other engines stand under basketball's address**  
Before: A page at another address opens with a browser bar inside an app on the home screen.  
Now: functions/_side.js fetches the page, the worker, the manifest and the icons of an engine from that engine's own address, and from its repository when that does not answer. Nothing is copied, so a new version stands there at once. No other file can be read this way. Where no function runs, a small page leads to the engine's own address. Only basketball has this part, because its address is the first one.  
Where: `functions/_side.js`  
Behaviour test: `tests/six-sports.test.mjs`

**#101 A tap on a league shows its matches at once**  
Before: The matches often stood there only after a second or third tap. The league of the last visit came back after a reload.  
Now: Owner's order of 30 December 2026: a tap on a league opens the list of its matches by itself, and the list fills by itself while the matches are still being read. After a reload or a refresh no league is chosen and the day is Today. The same text in all six engines (shared/match-list.js).  
Where: `index.html`  
Behaviour test: `tests/first-tap-page.test.mjs`

**#102 A chosen match that is predicted already shows its table at once**  
Before: The table came only after Run. A box told that saved stats were used and offered to read them again.  
Now: Owner's order of 30 December 2026: choosing a match that is predicted already fills its boxes and shows its output table by itself, as if Run was pressed. It is only shown: no pick is saved and the learner sees nothing before Run. Run reads only the lines of now, at most once a minute, and predicts again. There is no card of the ready prediction, no text about saved stats and no button Refresh stats. All six engines the same.  
Where: `index.html`  
Behaviour test: `tests/bb-page-saved-inputs.test.mjs`

**#103 A count is shown only when it is right**  
Before: The numbers of the picks showed what the phone remembered and changed a moment later.  
Now: Owner's order of 30 December 2026: the counts on Tracked Picks and Results wait until they are certain; a number that will change is never shown first. The same text in all six engines (shared/table-view.js).  
Where: `index.html`  
Behaviour test: `tests/first-count-page.test.mjs`

**#104 A new line replaces the pick: one row for a game and market**  
Before: The same game and market could stand in Tracked Picks two, three and four times, each with another opening line: a phone that had not read the saved picks yet took the newest prediction in as a second pick.  
Now: Owner's order of 30 December 2026: the same market of the same game is one pick. A new line takes the place of the old one in the same row, and "Opening line" stays beside it. Two open picks of one game and market become one again on every phone: the one made first stays. When the new line gives NO PLAY the pick leaves the table at once, and it comes back when it plays again before the game starts.  
Where: `shared/line-watch.js`  
Behaviour test: `tests/one-row.test.mjs`

**#105 Every predicted game is looked at again every ten minutes**  
Before: Lines of games that were predicted already were looked at once an hour.  
Now: Owner's order of 30 December 2026: "Every already predicted games should fetch new lines for all the matches already predicted every 30mins. Or even 5 or 10mins". The background job looks every ten minutes and predicts the games whose line moved. The phone takes the new pick over by itself.  
Where: `.github/workflows/shadow-slate.yml`  
Behaviour test: `tests/every-ten.test.mjs`

**#106 Cloudbet is asked more often**  
Before: The games of the next three hours were read every 15 minutes and the ones after them every 45 minutes or less.  
Now: Owner's order of 30 December 2026: "And yes let cloudbet be asked more often". Games that start within three hours are read every 5 minutes, the ones up to ten hours away every 15 minutes, later ones every half hour to every few hours. Each run of the timer makes two reads, so no part of the coming days waits. This changes only how often is asked; what was reversed on 27 December 2026 stays reversed.  
Where: `worker/bb-line-history.js`  
Behaviour test: `tests/bb-line-history.test.mjs`

**#107 Price receipt, same-book closing capture and shadow measurement (owner, 30 Dec 2026)**  
Before: Only the picked side's price was kept as paidAtPick, with no book, market, opposite price, quote time or missing reason; settled picks dropped price and closing evidence; closing capture kept a line with no book or prices, so true price CLV could not be counted.  
Now: Owner's orders of 30 December 2026: "Let's do that then", "Anything I told you Always commit to main directly", and shadow measurement "Do it". Every pick keeps a price receipt: book, market, scope, side, line, both prices, main-line flag, quote time, capture time, snapshot age and source route, or PRICE_MISSING with the reason. The receipt is engine-only and no price is shown (locked #46). An unpriced pick is still made exactly as before until the owner rules Item 2 with measured rates. Closing capture records the same book's closing line and both prices; a different book is kept only as a labelled comparison, never as same-book CLV. Receipt and closing evidence stay on settled picks. Priced rate, league split, snapshot age, late evidence and SportyBet refusal counts are measured and reported as counts only. Cloudbet stays; SportyBet cadence, volume and the 400-a-day cap are unchanged; no probing and no per-game polling.  
Where: `parts/05-games-and-lines/17-apply-main-lines.js`  
Behaviour test: `tests/price-receipt.test.mjs`

**#108 SportyBet's reads go to the games that start soon, and two more bookmakers are read (owner, 30 Dec 2026)**  
Before: SportyBet refused half of the reads and the ones that came were shared over three pages, so a game about to start waited behind tomorrow's games. A line that Cloudbet had closed had no price anywhere else.  
Now: Owner's orders of 30 December 2026: "I just don't want a situation whereby the Snapshot lines will be too old and it will be unable to fetch recent" and "Yes. And that's how we will do it for the rest of the engines too". When SportyBet's list fills two pages or more, two of three reads ask only for the games of the next hours; no read is added, and the wait between reads, the pauses and the daily cap stay. When SportyBet does not know that question, its answer is kept as page 1 and it is not asked again. Bangbet, then Superbet, are read by the timer: soonest games first, at most a few in each run, with a daily cap and long pauses after a refusal. Since the same day their lines are the lines of the engine (#3). Where a pick has no price of its own bookmaker, the price of SportyBet's stored copy, Bangbet or Superbet is written beside it at exactly the same line and side, with the bookmaker's name and its age, never older than 90 minutes. This is a shadow measurement: it changes no line and no pick and no page shows it.  
Where: `worker/books.js`  
Behaviour test: `tests/books.test.mjs`
