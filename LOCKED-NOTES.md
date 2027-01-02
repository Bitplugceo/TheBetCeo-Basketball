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
Now: Owner's orders of 30 December 2026: "Then Let's use those 3 alone" (Bangbet, SportyBet and Superbet; "delete the rest permanently") and "We should confirm all the lines together. Maybe sportybet own is 30 minutes old and the other two can use latest. That's what we will use". For each box (a market, or one quarter of it) the whole box comes from the bookmaker that was read last; read within the same three minutes Bangbet goes before SportyBet and SportyBet before Superbet. A line never gets the price of another line, moment or bookmaker. The others confirm it: how many show the same main line is counted. Nothing older than 90 minutes counts, a box nobody shows stays NaN. A game that is opened is asked for at that moment at Bangbet, and at Superbet where Bangbet shows little of it; SportyBet is never asked more often for it, its page comes by the timer as before. Since 31 December 2026 a fourth list is read once an hour in silence (tools/ref-job.mjs): only a measure, never shown, never a line or a price of a pick; it stops for good at the first refusal.  
Where: `worker/book-lines.js`  
Behaviour test: `tests/three-books.test.mjs`

**#4 The markets without a box of their own are normal predictions**  
Before: The engine had no handicap of a quarter or a half, no assists, free throws or 2-pointers. The winning margin, all quarters and the longest run stood alone in a table of their own, without a price.  
Now: Owner's orders of 24 and 30 December 2026: "Let's wire each quarter handicap too ... But their market lines will be hidden and only show in output table", "all this standalone picks, let it join normal predictions too, but now with their lines and prices". Sixteen markets: the handicap of each quarter and half, handicap & total, 1H handicap & 1H total, 1Q winner & 1Q total, any team margin, any team wins all quarters (only Yes), longest run, total assists, total free throws, home and away 2 points made. Each stands on a line and a price a bookmaker shows now; without one it says NO PLAY. A pick needs the chance (55%; margin and all quarters 60% by the server's own rule that is tested on past games) and the engine's 60% rule. They stand in the output table, in Tracked Picks, in the learner's records and in Auto Parlay, in no box of the lines, and are never one of the locks. Only basketball has these markets.  
Where: `shared/more-markets.js`  
Behaviour test: `tests/bb-page-more-markets.test.mjs`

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

**#13 Small buttons, a bigger area for the finger**  
Before: Some buttons in Auto Parlay were small for a finger.  
Now: The look is the same. A bigger area around each button reacts, as far as the next button allows. The lock icon stays as ordered. The owner's choice of 27 December 2026, the same in all six engines.  
Where: `index.html`  
Behaviour test: `tests/touch-area-page.test.mjs`

**#14 Last 5 games: a backtest that can be asked again**  
Before: Only the number was tested with five, never the 60% rule.  
Now: The run "window" of the backtest plays all stored past games with the last five, for the number and for the 60% rule, at the bookmakers' stored lines and at a stand-in line. It only reads and changes no prediction. Asked by the owner on 27 December 2026 for basketball; the other engines, football apart, have the test of all settings, which also tries other numbers of games. Superseded in number only by the owner's order of 31 December 2026: last 5 only, zero trace of the old window; the substance of this note stays.  
Where: `tools/window-job.mjs`  
Behaviour test: `tests/bb-window.test.mjs`

**#15 With or without overtime: a backtest that can be asked again**  
Before: The engine leaves overtime out of its averages, meetings and 60% rule, though a line of the whole game counts it. It was never tested which is better.  
Now: The run "overtime" of the backtest plays all stored past games without overtime, with it, and with the average overtime points added, for the number and for the 60% rule. It only reads and changes no prediction. Asked by the owner on 27 December 2026 for basketball only.  
Where: `tools/overtime-job.mjs`  
Behaviour test: `tests/bb-overtime.test.mjs`

**#16 Home advantage of each league: a backtest that can be asked again**  
Before: The engine gives the home team 2 points in every league. It was never tested against each league's own number.  
Now: The run "home" of the backtest learns what home is worth from the games before July 2025 and judges 2 points everywhere, one number for all and each league's own number on the games since. It only reads and changes no prediction. Asked by the owner on 27 December 2026 for basketball only.  
Where: `tools/home-job.mjs`  
Behaviour test: `tests/bb-home.test.mjs`

**#17 A tap on the league that is already chosen loads its games once more**  
Before: A tap on the chosen league did nothing, so a list that had not loaded could not be asked for again. In basketball a load could also be dropped without a word when the page was wiped right after the tap.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". Every tap on a league loads its games. In basketball the load is kept as long as that league is still chosen.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#18 A team with fewer than five games of this season says how many it has**  
Before: NBA, college and G League showed 0/5 or "no data" early in the season, also when a team had played three games.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The box and the status say the real number, such as 3/5, and that there is no play until five. Only in basketball: the last five games of the other engines run on over the end of a season. Superseded in number only by the owner's order of 31 December 2026: last 5 only, zero trace of the old window; the substance of this note stays.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#19 Saved numbers are not used once one of the teams has played since**  
Before: Numbers that were saved by the automatic run were used for hours, also when one of the teams had played a game in the meantime.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The coming games of both teams are kept with the numbers. Once such a game is over, everything is fetched again, on the phone and in the background run. Football has no saved numbers: all of its predictions are made anew every hour.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#20 A box never calls the games of an earlier season verified**  
Before: The box said 5/5 VERIFIED while some of the five games were from an earlier season.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The box says "3/5 THIS SEASON + 2 OLDER", and the list of used games marks the older ones. In basketball the home and away boxes hold games of this season only. Which games count did not change: ice hockey, American football and baseball use the last five over the end of a season on purpose. Tennis has no seasons, and football's winter breaks are too long to tell a season by them. Superseded in number only by the owner's order of 31 December 2026: last 5 only, zero trace of the old window; the substance of this note stays.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#21 A newer game without period scores is not passed over in silence**  
Before: When the newest game had no period scores yet, an older one took its place while the box said 5/5.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The box says 4/5 COMPLETE, the status says why there is no play, and the list names the game that is missing. Only in basketball: it alone needs the scores of every quarter. Ice hockey names a skipped game in its list. Superseded in number only by the owner's order of 31 December 2026: last 5 only, zero trace of the old window; the substance of this note stays.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#22 Rest days count the games of every competition**  
Before: A cup or European game the day before was not seen, so a team counted as rested.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The last game in any competition sets the rest days. It never enters the last five. In ice hockey the rest days are only kept for study. The formulas of baseball, tennis and football use no rest days, and American football's teams play in one competition only. Superseded in number only by the owner's order of 31 December 2026: last 5 only, zero trace of the old window; the substance of this note stays.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#23 A cell without a value shows "NaN"**  
Before: Beside NO PLAY stood a dash where the grade was missing, and other cells without a value showed a dash too.  
Now: Owner orders of 28 December 2026 and 1 Jan 2027: a cell without a value shows "NaN", but the Model Grade cell shows the model grade (A/B/C) on NO PLAY too; NaN there only when the pick is truly unrated.  
Where: `index.html`  
Behaviour test: `tests/bb-page-games-used.test.mjs`

**#24 NaN where a value is missing is a locked design choice**  
Before: Missing values were shown with dash placeholders ("—", "–", "--:--" and "-" in report text), and an audit could report the word "NaN" as an issue.  
Now: Owner's order of 28 December 2026: remove all "-" placeholders, NaN back everywhere a missing value shows. This is a locked design choice in all engines: an audit must not report "NaN" where a value is missing, and must not reopen this choice. Only the owner can change it. Checks that read older records still accept both a dash and "NaN" as no value; separators, ranges, select labels and stored keys are unchanged.  
Where: `shared/table-view.js`  
Behaviour test: `tests/table-view.test.mjs`

**#25 Design choice of the owner: no list "Games used" on the page**  
Before: The list of the games behind the numbers stood under the boxes.  
Now: It is not shown in any engine. The engine still knows the games: the rest days, the count beside a box and the test "has a team played since" work as before.  
Where: `shared/games-used.js`  
Behaviour test: `tests/order2.test.mjs`

**#26 Design choice of the owner: no line about the siren under "Tracked Picks"**  
Before: A small line said what one, two and three taps on the siren do.  
Now: The line is gone. The siren works as before: one tap the raid, two taps the logs, three taps the report.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#27 The second half is counted without overtime, with the line without overtime**  
Before: A bookmaker can show the second half twice, with and without overtime, and both can stand for the same box.  
Now: Design choice of the owner, kept: the second half is the third and the fourth quarter. The box takes the bookmaker's market of the second half without overtime (number 90).  
Where: `worker/books-sport.js`  
Behaviour test: `tests/three-books.test.mjs`

**#28 Design choice of the owner: a line that is closed for a moment still fills the box**  
Before: This was reported as a fault (round 2 issue 180).  
Now: Kept on purpose. A line that a bookmaker has closed for a moment is still the line of that game, and predicting on it is better than filling nothing. It stays for at most 90 minutes and without a price, and only when no bookmaker has the box open. Do not report or change it.  
Where: `worker/books.js`  
Behaviour test: `tests/three-books.test.mjs`

**#29 No prediction stays old: made again after three hours, or when the line moves half a point**  
Before: A stored prediction was made again only when the line had moved by a point and a half, and in a league on hold not even then. Age never counted, so a prediction could stand for 13 hours and longer.  
Now: Owner's order of 29 December 2026. Basketball: a line that moved half a point counts at the next look (by the order of 30 December 2026 every ten minutes, before that after an hour), a prediction of three hours is made again in any case, in leagues on hold too, and the stats behind it are fetched anew after six hours. The background run looks at all games every hour.  
Where: `shared/bb-compact.js`  
Behaviour test: `tests/order2.test.mjs`

**#30 The recent form counts games of this season and the last one, nothing older**  
Before: Asked for all engines.  
Now: Owner's order of 29 December 2026: "Anything older than last season should be counted out but if it's still within the range of this current season and last then it's acceptable". One shared rule in all engines: a game of the last twelve months always counts, one older than two years never, and between them the breaks between seasons are counted (tennis: calendar years). The meetings of the two teams have their own rule, and the team ratings weigh old games down by themselves. Basketball is stricter by an older order (notes an older note and #18): its last five are of this season only. Superseded in number only by the owner's order of 31 December 2026: last 5 only, zero trace of the old window; the substance of this note stays.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#31 The price is kept with every line the recorder sees**  
Before: The recorder kept prices only for the first and the last look at a game. A pick made in between had no price: 189 of 1,841 played picks in basketball had one.  
Now: Owner's order of 29 December 2026: "if price is available then record it". Every move of the main line keeps both prices, and a price that changes by 0.05 or more is written down too. The price of a pick is the one that stood at its line when it was made, SportyBet's first, else Bangbet's, else Superbet's; else the first or last look as before. Without any price the pick stays as it is.  
Where: `tools/money-core.mjs`  
Behaviour test: `tests/order2.test.mjs`

**#32 The price is known to the engine only and is never shown, and a pick without a price is no pick (owner, 29 and 31 Dec 2026)**  
Before: First, by the owner's order of 29 December 2026, a pick without a price was made as always. That is over.  
Now: Owner's order of 29 December 2026: "let it be known to the engine alone it should never show". No page shows a price beside a pick. Owner's order of 31 December 2026: "every line must have a price; any pick without price is NO PLAY". A suspended line, a line typed by hand or one that no bookmaker prices now is NO PLAY with the reason in words; the engine's own opinion is kept with it and goes on being judged. No price is invented or taken from another line.  
Where: `shared/price-rule.js`  
Behaviour test: `tests/order2.test.mjs`

**#33 A pick that its own price can not pay is no pick**  
Before: Nothing asked whether the price pays for the win chance: a pick of 62% was played at 1.45 too, where it loses money by its own number.  
Now: Owner's order of 29 December 2026: "if price is available use it, if not then let it work like that". After all other rules, a pick with a known price stays only when the win chance it is played on, times that price, is more than 1; else it is NO PLAY with the reason in words, without the number. No price: no pick (owner, 31 December 2026). The stricter form, with the learned honest chance or a margin on top, is NOT used: it is measured every day by the money job (chance times price, kept against dropped, 300 games needed) and tells when it is proven. The learner goes on judging the line alone.  
Where: `shared/price-rule.js`  
Behaviour test: `tests/order2.test.mjs`

**#34 Wide line ranges: no block any more**  
Before: A line typed as a range, such as 160.5-200.5, always became NO PLAY.  
Now: Owner's order of 29 December 2026: a range, however wide, is no reason for NO PLAY. The middle of it is the line, and the projection and the needed edge decide. The bookmakers' own lines come in as one number, so this is about typed lines only.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#35 The helper server bb-engine: the engine works without it**  
Before: The code of the second server stands only in the owner's Cloudflare account. If it broke, its answers were lost.  
Now: It holds nothing of its own: it keeps answers of the public stats site for a short time. When it is down, this server reads the address itself, and without packs the page loads the same games the slow way, as it always could. Its code can only be exported by the owner, from their own account; until then this is the owner's known open point, not a new find.  
Where: `new-worker.js`  
Behaviour test: `tests/order2.test.mjs`

**#36 Design choice of the owner: the Team Q1 boxes are hidden**  
Before: Reviews called the hidden Team A Q1 and Team B Q1 boxes a fault.  
Now: The owner hides them on purpose. Nothing puts them back, and nothing else about them is a fault. A wide range stops them as little as any other market.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#37 Design choice of the owner, order of 16 December 2026: 2.5 points for a game on the day after a game**  
Before: A count of 5,451 NBA games: the tired team scores 0.7 to 1.3 less, its opponent 1.7 to 1.8 more.  
Now: It stood in the list the owner got on 29 December 2026. The owner's order did not name it, so nothing was changed. The 2.5 points are the owner's order of 16 December 2026; whether the opponent should get a share of them is for the owner to say.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#38 A pick of the markets without a box follows the same table of letters as all others**  
Before: A from 75% and B from 65% in the special markets, other steps in the main table: one letter had two meanings on one screen.  
Now: Owner's order of 29 December 2026: these markets ask the main table: A from 65%, B from 58%, below that C, and like everywhere an A shows as B until the chances of that market are proven. Since 30 December 2026 the learner keeps their results, so that proof can come. Only basketball has these markets. Since her yes to the plan of 31 December 2026 the letter of every pick with the honest chance (switch "centre") says value for the price: A stays worth its price even at the low end of the chance, B is worth 2% or more, C less; with the switch off the table above counts.  
Where: `index.html`  
Behaviour test: `tests/bb-page-specials.test.mjs`

**#39 Decided by the owner: without a PIN on the server the app stays shut**  
Before: A review wanted the app to open when the server holds no PIN.  
Now: The owner decided it on 29 December 2026: it stays shut. Since #69 and #70 the server is shut then too, and the other five engines do the same.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#40 Decided by the owner: what Tracked Picks counts and shows**  
Before: Reviews asked for a mark for picks really played, a stake, a public page, a range beside each number, and the source of each single input.  
Now: The owner said no on 29 December 2026 to a mark for picks really played with a stake, to a public page of the record, and to a range beside each number. Nothing is added to the screen; the record counts every tracked pick.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#41 Design choice of the owner: a market opens by the money it brought back**  
Before: The learners judged the line alone, 55% right at the least, whatever was paid.  
Now: Owner's yes of 31 December 2026 to the plan, decision 8: 55% right loses at a price of 1.70 and earns at 1.90, so a lower limit goes live only when the picks it adds earned money at their real prices: at least 1,146 of them, surely above the stake, and in both halves of the time. A play without a saved price still counts with the old score, where 55% is worth nothing and costs nothing, but opens no market. The pause of a losing market is as it was.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#42 Decided by the owner: a slip starts with eight legs and shows no price**  
Before: Reviews wanted fewer legs at the start, and the joint chance, price and return on the slip.  
Now: The owner decided it on 29 December 2026: eight legs stay the start (yes to keep eight), and no joint chance, price or return is shown (no). The owner can still choose any number of legs.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#43 Design choice of the owner, order of 31 December 2026: the number is four parts team ratings and one part last five**  
Before: The last five games alone made the number. The ratings were tested beside it and not taken, by the order of 29 December 2026.  
Now: The owner said yes to the plan of 31 December 2026: the ratings know every opponent, the home court and the level of the league. On 9,242 finished lines of her own games the last five missed by 8.93 points, the mix by 8.46, the bookmaker by 8.33. Switch "ratings" off: the last five alone, as before. A game without a rating keeps the last-five number.  
Where: `shared/bb-evidence-engine.js`

**#44 Design choice of the owner, order of 31 December 2026: the chance is said round the bookmaker's line**  
Before: The simulated chance said 66 to 70% where 50 to 54% came. The honest chance was tested beside it and not taken, by the order of 29 December 2026.  
Now: The owner said yes to the plan of 31 December 2026: our number moves the bookmaker's own chance only by the share that finished games proved for that league and market. On 9,242 finished lines it said 50.9% and 51.2% came. Chance, letter, lock, price rule and slip take it; few picks or none is a valid answer. When it is too high on new games the bookmaker's own chance is said. Switch "centre" off: the old chance, as before.  
Where: `index.html`

**#45 Tested and not taken, overtime half a point on the total**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: 0.01 to 0.03 points nearer; the picks do not change for the better. Too small.  
Where: `index.html`

**#46 Tested and not taken, home points per league**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: The margin of college games comes nearer, but the picks that came new won 50% of 1,121 and the ones that went 51% of 1,088.  
Where: `index.html`

**#47 Tested and not taken, other bars for the learner and the tuner**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: In the learner's simulation not one of 320 settings that were no better came through, so a second hurdle would only stop good ones. A longer trial was the better way. The tuner takes a setting back when the picks get worse; that errs on the safe side and stays.  
Where: `index.html`

**#48 Tested and not taken, the trap check for Winner & Total**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: Picks that the trap check stopped in other markets won 52% of 230, the ones it let through 53%: it would not make this market better. What does is the 55% for both legs together.  
Where: `index.html`

**#49 Design choice of the owner, order of 31 December 2026: who plays tonight moves the NBA margin**  
Before: Tested on 29 December 2026 and not taken: no list of who was known to be out before a past game was found.  
Now: The league's own reports from before each game do exist. On 8,518 NBA games one point of player value, tonight against the last five games, was worth 0.091 +-0.009 points of margin beyond the ratings, and nothing on the total. The owner said yes. Players who come back count too. The words of ESPN's list are Out and Day-To-Day. Other leagues keep the old way until they are measured. Switch "players".  
Where: `tools/players-value.mjs`

**#50 Tested and not taken, games typed by hand without full-game scores or with quarters only**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: Every source with halves or quarters has the full score too, so no past game shows whether such picks would be good. Nothing changes.  
Where: `index.html`

**#51 Tested and not taken, the chance on the slip and nested groups**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: On 4,396 settled picks in order of time the present way misses 0.25869, counting each pick once 0.25886 and taking each group without the smaller one 0.25871: no gain.  
Where: `index.html`

**#52 Tested and not taken, smaller points for the tired team**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: The total comes nearer, but the picks that came new won 41% of 87 and the ones that went 51% of 215. The owner's 2.5 points stay.  
Where: `index.html`

**#53 Tested and not taken, the first line and its time, and college totals early in the season**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: The line history already keeps the first and the last line with their time. The gain at the first line (52.9% of 677) is within luck, so no pick waits for it or is refused by it. No pick uses the ratings, early in the season or later.  
Where: `tools/line-history-job.mjs`

**#54 Tested and not taken, corrected samples in Winner & Total and in all markets**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: No correction of the learner is live, so both ways give the same numbers today and nothing can be measured.  
Where: `index.html`

**#55 Tested and not taken, own limits for the small leagues**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: A small league has too few past games here to measure its own numbers; the scaled ones stay.  
Where: `index.html`

**#56 Tested and not taken, meetings of another stage or at another place**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: A total by separate stages missed 0.077 and 0.029 points more in the NBA; the place of the meetings changed nothing.  
Where: `index.html`

**#57 Tested and not taken, a softer auto-pause**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: 4,795 settled picks were played again in order of time. As it is, the pause kept picks that won 54.2% and held 53.2%; with the limit for many tests it kept 53.5% and held 56.2%. The softer one is worse.  
Where: `index.html`

**#58 Tested and not taken, highest and lowest quarter in the ratings**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: It would start the ratings' own live test again for two boxes that are typed by hand.  
Where: `shared/bb-evidence-engine.js`

**#59 Tested and not taken, a narrower third quarter**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: Third quarter picks were called 59.1% and won 52.2% of 209. A narrower spread calls them higher still.  
Where: `index.html`

**#60 Tested and not taken, gain 0.5 for the total**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: 0.01 to 0.07 points nearer, no better picks.  
Where: `index.html`

**#61 Tested and not taken, another order for the slip**  
Before: The owner ordered on 29 December 2026: test these first and use only the better ones.  
Now: The eight picks with the highest chance of each day won 50.8% of 419, all picks 52.9%: within luck. No order is proven better.  
Where: `index.html`

**#62 Looked into, no fault: the format of the leagues**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: Looked up on 29 December 2026: one season of all 250 leagues. Every league that plays halves (seven college competitions) is marked as halves, and no league marked as four quarters plays halves.  
Where: `index.html`

**#63 Looked into, no fault: empty leagues are not slower**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: Measured on the live app on 29 December 2026: an empty league 2.2 seconds, leagues with games 4.6 and 6.1 seconds; the second time 0.02 seconds for all.  
Where: `index.html`

**#64 Looked into, no fault: the last five weighed by the opponent**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: Counted on 25,000 past games. Totals: NBA first line 54.2% against 51.7%, last line 46.7% against 49.0%; men's college handicap 51.8% against 53.0%. It helps here and harms there; the owner's rule stays as it is, counted by need() over the last five. Superseded in number only by the owner's order of 31 December 2026: last 5 only, zero trace of the old window; the substance of this note stays.  
Where: `shared/one-rule.js`

**#65 Looked into, no fault: form without one-sided last quarters**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: The quarters of the past games stand in for the play lists that do not exist: without the last quarter of one-sided games the form missed 0.035 (+-0.014) points more in the NBA and 0.024 (+-0.009) more in women's college.  
Where: `index.html`

**#66 Looked into, no fault: the same game, the same answer**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: On the live app on 29 December 2026 one game was run three times in each of two openings of the page: six times the same table to the letter. A different answer comes from a new line or new data.  
Where: `index.html`

**#67 Looked into, no fault: missing players in college games**  
Before: The review could not prove it; the owner ordered on 29 December 2026 to prove it one way or the other.  
Now: ESPN has the address for both college leagues, but its list is empty, while the NBA's is full. Nothing can be measured until someone publishes one.  
Where: `tools/players-read.mjs`

**#68 A due game that starts soon is predicted first**  
Before: The run went league by league, the league with the fewest open games first. After a fix, when all games are due at once, a men's college game two hours before its start stood at the end of the line, with a prediction 39 hours old (seen live on 29 December 2026).  
Now: After the NBA (the owner's order, #2) come the due games that start within four hours, the soonest first; then all others as before. Ice hockey, tennis and football already go by the start; American football and baseball have one short list a day.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#69 Owner's order of 29 December 2026: a server without a PIN locks itself**  
Before: When the PIN was taken off the server, every question about data was answered to anybody.  
Now: Without a PIN nothing is answered but the lock's own two questions. No PIN and no made-up unlock opens it. All six engines the same. The tests of other parts run a server without a PIN; they set a mark inside their own process, which no setting, address or request can do, and which never opens a server that has a PIN.  
Where: `new-worker.js`  
Behaviour test: `tests/no-pin-shut.test.mjs`

**#70 One unlock counts for its 12 hours and the lock is never seen meanwhile**  
Before: Since 29 December 2026 the app was covered at each start until the server had confirmed the unlock. The PIN screen or its cover flashed each time the sport was changed or the app was opened again.  
Now: Owner's order of 30 December 2026: while this phone holds an unlock that has not ended, the app opens at once and no lock and no cover is seen, at a new start and when the sport is changed. The server is asked meanwhile: when it says that the unlock does not count, the PIN screen comes. A server that can not be reached closes nothing and is asked again by itself. An unlock from another tab opens a standing PIN screen only after the server has said yes. A server without a PIN opens nothing. This replaces the owner's order of 29 December 2026. All six engines the same.  
Where: `index.html`  
Behaviour test: `tests/lock-check-page.test.mjs`

**#71 Owner's order of 29 December 2026: play data with impossible points is refused**  
Before: The check of the play list took any play that scored 1 to 3 points. Two mistakes that hide each other, a free throw worth 3 and a basket worth 1, passed as an exact game.  
Now: The points must fit the kind of the play: a free throw 1, a basket from the field 2 or 3, and nothing else scores. In the G League one throw can stand for 2 or 3; that is allowed there. Measured on 82 real games of five leagues: every game that passed before still passes (37), and the same 37 with two such mistakes put in, which all passed before, are all refused. The owner opened this locked part for this change. Only basketball reads ESPN's play list.  
Where: `index.html`  
Behaviour test: `tests/play-points-page.test.mjs`

**#72 Decided by the owner: overtime counts when the engine measures its own miss**  
Before: A review wanted the overtime points left out of that measure.  
Now: The owner decided it on 29 December 2026: it stays. The line counts overtime too, so the miss has to count it.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#73 Decided by the owner: a league without an injury list is predicted and graded like the others**  
Before: A review wanted a lower letter where no list of injured players exists.  
Now: The owner decided it on 29 December 2026: it stays as it is.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#74 Decided by the owner: the small buttons keep their size**  
Before: A review measured header icons, PREDICTIONS, Run and Clear as small for a finger.  
Now: The owner said no to bigger ones on 29 December 2026. The invisible touch areas of the earlier fix stay.  
Where: `index.html`  
Behaviour test: `tests/touch-area-page.test.mjs`

**#75 Design 1: five tabs at the bottom of Home, a slide goes back**  
Before: The tabs stood on every page and jumped or were cut on the phone. Their order was Home, Parlay, Picks, Results, More.  
Now: Owner's order of 30 December 2026: Home, Picks, Results, Parlay and More, in this order, stand at the bottom of Home and of no other page. On every other page a slide goes one step back, to the right as well as to the left (owner's order of 30 December 2026: both sides), also from a page opened inside another. The refresh button stands in the header, nothing floats over the page. The cross of a page is not seen, a keyboard and a screen reader still find it. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#76 Home is the engine's own first page**  
Before: The first page showed the games of the day as cards.  
Now: Owner's order of 30 December 2026: the old Home is back: League Tier, the lines, both teams, H2H, and the buttons under them. The tabs at the bottom stay. The header, as on all pages, is a straight red band without round corners, up to the top of the glass (owner's words of 30 December 2026: "Header still round"), with the warning sign exactly in the middle, then the ball of the sport with its arrow immediately before the debug button, and the refresh button last. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#77 Tracked Picks is the engine's own table**  
Before: Each match was a card.  
Now: Owner's order of 30 December 2026: the old table is back. The header is the new one, with the round Military Raid button beside the refresh button. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#78 Design 4: Results as cards**  
Before: A table with the number of the row before each match.  
Now: The same rows as cards, with the league's flag and how much was won today. The counting is the engine's own, nothing was changed in it. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#79 Auto Parlay is the engine's own page**  
Before: Its buttons stood in another order and the picks were cards.  
Now: Owner's order of 30 December 2026: the old Auto Parlay is back, with all its buttons at their old places, under the new header. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#80 The debug button and Military Raid stand in the headers, More holds the rest**  
Before: More held Military Raid, the debug page and copy too.  
Now: Owner's order of 30 December 2026: the debug page opens with its microscope in the header of Home, right after the ball of the sport, Military Raid with its light in the header of Tracked Picks; the message of Military Raid stands exactly in the middle of the page. More holds the engine report, the learning page, backup, the notifications and the dark look. It has no Lock now and no list of the engines: two quick taps on the refresh button lock, and the ball changes the sport. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#81 Design 7: the dark look has a switch**  
Before: Only the phone decided whether the page was dark.  
Now: A switch under More. Without a choice the phone decides, as before. The choice is kept on the phone. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#82 Design 8: the keys of the PIN are as big as those of the phone**  
Before: A small box and the keyboard of the phone, later keys that were too small.  
Now: Owner's order of 30 December 2026: nine round keys as big as on the iPhone's own screen, a dot for each of the six digits, and the words of the lock above them. The key with the tick is the Unlock button, and the PIN is written nowhere. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#83 Design 9: the ball in the header leads to all six sports**  
Before: Each engine had only its own address.  
Now: A tap on the ball shows the six balls, a tap on one changes the whole page to that sport. On basketball's address the five others stand in folders of it, so the app stays open; the app starts with basketball. Opened at its own address, an engine leads to the others at theirs. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#84 One PIN opens all six on the shared address**  
Before: Each sport would have asked for the PIN again.  
Now: After an unlock on basketball's address the five others are unlocked too, each by its own server. A server that says no is asked once, and that sport asks for its PIN itself. Two quick taps on the refresh button lock all six. The PIN is not kept, only the unlock that each server gave. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#85 The button of Auto Parlay is called Predict**  
Before: For one day it was called Build my slip.  
Now: Owner's order of 30 December 2026: with the old page its old name is back, on the button and in every message that names it. Football has no such button.  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#86 The five other engines stand under basketball's address**  
Before: A page at another address opens with a browser bar inside an app on the home screen.  
Now: functions/_side.js fetches the page, the worker, the manifest and the icons of an engine from that engine's own address, and from its repository when that does not answer. Nothing is copied, so a new version stands there at once. No other file can be read this way. Where no function runs, a small page leads to the engine's own address. Only basketball has this part, because its address is the first one.  
Where: `functions/_side.js`  
Behaviour test: `tests/six-sports.test.mjs`

**#87 A tap on a league shows its matches at once**  
Before: The matches often stood there only after a second or third tap. The league of the last visit came back after a reload.  
Now: Owner's order of 30 December 2026: a tap on a league opens the list of its matches by itself, and the list fills by itself while the matches are still being read. After a reload or a refresh no league is chosen and the day is Today. The same text in all six engines (shared/match-list.js).  
Where: `index.html`  
Behaviour test: `tests/first-tap-page.test.mjs`

**#88 A chosen match that is predicted already shows its table at once**  
Before: The table came only after Run. A box told that saved stats were used and offered to read them again.  
Now: Owner's order of 30 December 2026: choosing a match that is predicted already fills its boxes and shows its output table by itself, as if Run was pressed. It is only shown: no pick is saved and the learner sees nothing before Run. Run reads only the lines of now, at most once a minute, and predicts again. There is no card of the ready prediction, no text about saved stats and no button Refresh stats. All six engines the same.  
Where: `index.html`  
Behaviour test: `tests/bb-page-saved-inputs.test.mjs`

**#89 A count is shown only when it is right**  
Before: The numbers of the picks showed what the phone remembered and changed a moment later.  
Now: Owner's order of 30 December 2026: the counts on Tracked Picks and Results wait until they are certain; a number that will change is never shown first. The same text in all six engines (shared/table-view.js).  
Where: `index.html`  
Behaviour test: `tests/first-count-page.test.mjs`

**#90 A new line replaces the pick: one row for a game and market**  
Before: The same game and market could stand in Tracked Picks two, three and four times, each with another opening line: a phone that had not read the saved picks yet took the newest prediction in as a second pick.  
Now: Owner's order of 30 December 2026: the same market of the same game is one pick. A new line takes the place of the old one in the same row, and "Opening line" stays beside it. Two open picks of one game and market become one again on every phone: the one made first stays. When the new line gives NO PLAY the pick leaves the table at once, and it comes back when it plays again before the game starts.  
Where: `shared/line-watch.js`  
Behaviour test: `tests/one-row.test.mjs`

**#91 Every predicted game is looked at again every ten minutes**  
Before: Lines of games that were predicted already were looked at once an hour.  
Now: Owner's order of 30 December 2026: "Every already predicted games should fetch new lines for all the matches already predicted every 30mins. Or even 5 or 10mins". The background job looks every ten minutes and predicts the games whose line moved. The phone takes the new pick over by itself.  
Where: `.github/workflows/shadow-slate.yml`  
Behaviour test: `tests/every-ten.test.mjs`

**#92 Price receipt deleted (owner, 2 Jan 2027, supersedes 30 Dec 2026)**  
Before: Only the picked side's price was kept as paidAtPick, with no book, market, opposite price, quote time or missing reason; settled picks dropped price and closing evidence; closing capture kept a line with no book or prices, so true price CLV could not be counted.  
Now: Owner 2 Jan 2027: remove price receipt/recipe entirely, no use. No priced-receipt count/UI, no receipt maker, no receipt/closing-receipt/shadow-price storage writing, odds/price never gates Bangbet booking. Settlement and closing line kept. Main page league list shows only leagues with matches on selected day.  
Where: `parts/10-tracked-picks/20-tracker-look-02.js`  
Behaviour test: `tests/bb-no-price-receipt.test.mjs`

**#93 SportyBet's reads go to the games that start soon, and two more bookmakers are read (owner, 30 Dec 2026)**  
Before: SportyBet refused half of the reads and the ones that came were shared over three pages, so a game about to start waited behind tomorrow's games. A closed line had no price anywhere else.  
Now: Owner's orders of 30 December 2026: "I just don't want a situation whereby the Snapshot lines will be too old and it will be unable to fetch recent" and "Yes. And that's how we will do it for the rest of the engines too". When SportyBet's list fills two pages or more, two of three reads ask only for the games of the next hours; no read is added, and the wait between reads, the pauses and the daily cap stay. When SportyBet does not know that question, its answer is kept as page 1 and it is not asked again. Bangbet, then Superbet, are read by the timer: soonest games first, at most a few in each run, with a daily cap and long pauses after a refusal. Since the same day their lines are the lines of the engine (#3). Where a pick has no price of its own bookmaker, the price of SportyBet's stored copy, Bangbet or Superbet is written beside it at exactly the same line and side, with the bookmaker's name and its age, never older than 90 minutes. This is a shadow measurement: it changes no line and no pick and no page shows it.  
Where: `worker/books.js`  
Behaviour test: `tests/books.test.mjs`

**#94 The slip of Auto Parlay is mixed over leagues and markets, and holds only what is worth its price (owner, 30 and 31 Dec 2026) — SUPERSEDED by #103**  
Before: The slip took the games with the highest chance, whatever league or market they came from. EV was a setting with five choices that began at Off.  
Now: Superseded by #103: no EV/price, rank by chance, max 50 Bangbet code.  
Where: `parts/14-auto-parlay/05-select-parlay-ex-03.js`  
Behaviour test: `tests/slip-mix.test.mjs`

**#95 What the learners really did stands on top of the Learning page (owner, 31 Dec 2026)**  
Before: The page counted the live changes in one of its boxes; what the last change was had to be looked up in the logs further down.  
Now: Owner's order of 31 December 2026 ("fix / implement everything 100%", Part 13 of the owner's document): the first lines of the Learning page say whether anything learned plays now (TESTING, LIVE or OFF), how many learned changes are applied, and the last one with its day and its number of games. The count is the same as in the box below. Nothing is rounded up: 0 stays 0, a day or a number that was not recorded is said to be so, a count that could not be read is NaN. It shows only; no learner changes anything it did not change before. The same text in all six engines (shared/learner-honest.js).  
Where: `index.html`  
Behaviour test: `tests/learner-honest.test.mjs`

**#96 Early lines, college mismatches, pace and efficiency, referees and travel are tested in the shadow only (owner, 31 Dec 2026)**  
Before: None of these was measured; whether they would help was a matter of belief.  
Now: Owner's order of 31 December 2026 ("NCAA mismatch shadow first; advanced stats NBA/WNBA first; referees/travel measure only; early totals and ratings in shadow"): tools/signals-job.mjs measures them once a day out of what is stored already and ESPN's box scores, and asks no bookmaker anything. A first line is written down before the game and never changed; it counts only with both real prices. Each league, market, side and bookmaker is a cell of its own and needs 1,146 claims (a claim: value of 2% or more at the real price; until 31 December 5% was asked and none came), 1% or more against the last price in both halves of the time, before it may be shown to the owner, who alone switches it on. The college detector writes a receipt and changes nothing. The questions about pace, referees, travel and arenas were fixed before the first look; checks that must find nothing stand beside them. No number, grade, pick, slip or learner reads any of it; the Learning page shows the counts.  
Where: `tools/signals-job.mjs`  
Behaviour test: `tests/shadow-tests.test.mjs`

**#97 All six engines stripped to last 5 only (owner, 31 Dec 2026)**  
Before: Form, meetings and inputs used a wider window in places.  
Now: Every engine uses last 5 only: form, meetings, inputs, gates and presentation. Zero trace of the old window anywhere. Locked rules stay. Since the plan of 31 December 2026 the team ratings, which count the whole season, stand beside the last five in the number (#43).  
Where: `shared/one-rule.js`  
Behaviour test: `tests/shared-same.test.mjs`

**#98 A new market stands in the output table only when its prediction passed (owner, 31 Dec 2026)**  
Before: Every one of the markets without a box of their own had a row; without a line the row said NO PLAY.  
Now: Owner's ruling of 31 December 2026: "New markets work and show only if their line is available, that is all. New markets must not appear in the output table at all unless one of them has a prediction that passed. No empty rows." The engine still looks at each of them and the learner keeps what it found; the table shows only the picks. The markets with a box of their own stay in the table as before, a NO PLAY too.  
Where: `parts/09-predict/09-build-result-rows.js`  
Behaviour test: `tests/bb-page-more-markets.test.mjs`

**#99 Staking is deleted for good (owner, 31 Dec 2026)**  
Before: The measuring tool of the value levels held empty places for a bankroll, a unit and loss limits, and a few texts spoke of staking.  
Now: Owner's ruling of 31 December 2026: "Staking: delete it permanently. I will not give staking amounts. Remove it entirely, not just switched off." No engine has a place for an amount, works one out or advises one. The least price a pick may have stays: it is a rule about the price, not about money. The word "stake limit" stays only where SportyBet itself refuses a slip for that reason.  
Where: `tests/no-staking.test.mjs`  
Behaviour test: `tests/no-staking.test.mjs`

**#100 Every slip gets a Bangbet code as a backup (owner, 31 Dec 2026)**  
Before: Auto Parlay booked at SportyBet only; when SportyBet paused or refused there was no code at all.  
Now: Owner's order of 31 December 2026: "there should be a backup. It should book on bang bet too and I will convert with the app I showed you". One tap makes both codes: the SportyBet code as before, and beside it a Bangbet code out of the same games, also for Split and Random codes. The page asks Bangbet itself, so the code comes also when SportyBet pauses, refuses or does not answer. It carries Bangbet's own lines and prices of now; a game or a line Bangbet does not have is left out and named, never made up. No account and no money.  
Where: `shared/slip-bangbet.js`  
Behaviour test: `tests/slip-bangbet.test.mjs`

**#101 SportyBet-listed only, intervals lower-end (owner, 31 Dec 2026)**  
Before: Picks could stand on lines SportyBet did not list; chance shown without honest range.  
Now: Owner: only SportyBet-listed games/markets/lines are predicted; Bangbet/Superbet fill only; not-listed/stale NO PLAY; 80% interval shown, grade/LOCK on lower end; price never shown.  
Where: `parts/08-engine/37-bb-full-close.js`  
Behaviour test: `tests/bb-full-close.test.mjs`

**#102 Softened centre/value door, option 3 — SUPERSEDED by #103 (owner, 1 Jan 2027)**  
Before: Centre pulled chance to ~50.9% and value door chance x price > 1 made all 12 NCAA games NO PLAY on 1 Jan 2027.  
Now: Superseded same day by #103: softening reverted, odds deleted. Kept for history only.  
Where: `parts/13-background-brain/14a-centre.js`  
Behaviour test: `tests/bb-option3-soften.test.mjs`

**#103 Odds and Superbet deleted, percentage edges, SportyBet market check, Bangbet code (owner, 1 Jan 2027)**  
Before: Odds/price value door, Superbet lines, softened centre, fixed points edge thresholds, SportyBet booking code.  
Now: Owner 1 Jan 2027 supersedes #102 and price/Superbet parts of earlier notes: delete all odds/price fetching for decisions, value door, price receipt, CLV/closing price, display/settings; keep line numbers only. Superbet deleted entirely; Bangbet lines only, Bangbet booking code max 50, Diana converts to SportyBet. Centre softening reverted to original. Percentage edge thresholds all 251 leagues/markets from league base: FT 3.2%, H1/H2/team 4.8%, h1t 6%, quarters 6%, q1t 8%, handicap % base (no ft*1.25+2 floor), FT floor 4 cap 7.5 nearest 0.5, points shown, preseason/youth x1.25. Before predict, SportyBet catalogue first cached minimal calls; market not on SportyBet = NO PLAY that market only not game; stale/absent catalogue = NO PLAY. Winner never, last-5 unchanged.  
Where: `parts/03-leagues-and-teams/22-league-bases.js`  
Behaviour test: `tests/bb-diana-odds-delete.test.mjs`

**#104 Owner manual release button for paused league/market (owner, 1 Jan 2027)**  
Before: Auto-pause only, no buttons; paused league/market reopened only by shadow recovery or probation.  
Now: Owner 1 Jan 2027: Learning page Release button on every paused scope (whole league, league+market, market all leagues). Release reopens at once, persists, scope starts fresh from release moment, shadow learning continues, auto-pause can re-trigger on new evidence.  
Where: `parts/12-learner/64-edge-lab-2-replay-scope-02.js`  
Behaviour test: `tests/bb-manual-release.test.mjs`

**#105 Old saved predictions corrected to the new rules (owner, 1 Jan 2027)**  
Before: Saved, tracked and shadow predictions stood as first made: price receipts and paid prices kept, Superbet lines, fixed thresholds, softened centre, value-door NO PLAYs.  
Now: Owner 1 Jan 2027: every old saved/tracked/shadow prediction is re-evaluated under #103 on load and on every tracker/worker/learner sync path: percentage edge thresholds (FT 3.2%, halves/team 4.8%, h1t 6%, quarters 6%, q1t 8%, handicap FT%), SportyBet market-level availability (market not offered = NO PLAY that market only), Superbet and all price fields deleted from saved picks, grade preserved (restored from the kept model grade when a deleted stop nullified it), corrected/regraded mark with date. A settled pick keeps its original win/loss/push, score and settled time exactly; only the corrected play verdict stands beside them. A pending pick that fails becomes NO PLAY and never settles as a play; a pending NO PLAY stopped only by a deleted rule and now clearing the edge plays again; a NO PLAY stopped by a rule that still stands is never resurrected by the edge alone.  
Where: `parts/10-tracked-picks/08b-regrade-saved-picks.js`  
Behaviour test: `tests/bb-regrade-saved.test.mjs`

**#106 NO PLAY shows NaN for Model Grade (owner, 2 Jan 2027)**  
Before: Model Grade (A/B/C) stood beside NO PLAY too, with a floor grade C invented for projected NO PLAY rows (1 Jan 2027).  
Now: Owner 2 Jan 2027 supersedes the grade part of #23: if a game is NO PLAY its Model Grade cell shows "NaN", not a grade. No floor grade is invented. The internal model grade stays on the pick for the learner; only the displayed grade beside NO PLAY is NaN. A played pick still shows its A/B/C grade.  
Where: `parts/08-engine/18-apply-grade-gate.js`  
Behaviour test: `tests/bb-sporty-catalogue-fix.test.mjs`

**#107 NO PLAY games never show in Tracked Picks; stale catalogue refreshes (owner, 2 Jan 2027)**  
Before: NO PLAY picks still stood in the tracked picks table, and a stale SportyBet catalogue could NO PLAY a market without a fresh read.  
Now: Owner 2 Jan 2027: NO PLAY games must not show in the tracked picks table at all, pending or settled/regraded; they stay saved for the learner only. A stale SportyBet catalogue forces one fresh event read and re-apply before any stale NO PLAY stands; catalogue flags (sportyMarket/sportyStale/favourite) survive the event fetch.  
Where: `parts/10-tracked-picks/19-render-tracked-picks-02.js`  
Behaviour test: `tests/bb-sporty-catalogue-fix.test.mjs`

**#108 Book on SportyBet direct; slip header shows legs and odds (owner, 2 Jan 2027)**  
Before: Bangbet booking code only (max 50), Diana converted it to SportyBet herself (#103); slip header showed no odds before booking.  
Now: Owner 2 Jan 2027 supersedes the Bangbet-only booking part of #103: the button is Book on SportyBet and books direct with the catalogue IDs already on each leg (eventId/marketId/specifier/outcomeId) in one POST through the worker to SportyBet's share endpoint, max 50, no conversion and no per-leg odds read in the booking path. A leg SportyBet refuses is isolated, moved to the line of now where it holds, or left out and named; the rest still book. The Bangbet code stays beside it as a backup (#100) and never holds the SportyBet code up. Slip header reads Slip · N Legs · Odds X.XX, odds being the product of the legs' current Bangbet odds, display only, never a decision; no odds are invented when a leg has none. The booked text shows the seconds the booking took.  
Where: `parts/14-auto-parlay/13-book-slip-now.js`  
Behaviour test: `tests/bb-page-bangbet.test.mjs`

**#109 Single tap SportyBet only, double tap Bangbet (owner, 2 Jan 2027)**  
Before: One tap on Book on SportyBet made the SportyBet code and a Bangbet backup code beside it (#100/#108), so both codes showed together.  
Now: Owner 2 Jan 2027 supersedes the backup part of #100/#108: a single tap on Book on SportyBet books SportyBet only and shows only SportyBet's own code; double-tapping the same button books Bangbet only instead. No Bangbet backup is made automatically, including Split and Random. A booking code still shows once, never duplicated.  
Where: `parts/14-auto-parlay/13-book-slip-now-02.js`  
Behaviour test: `tests/bb-page-bangbet.test.mjs`

**#110 Notifications: quiet trial, no instant re-lock, one batch, basketball identity, offline push first (owner, 2 Jan 2027)**  
Before: Paused scopes reopened after 28 days on probation/trial with no recovery, then re-paused; pause/reopen and settled tells were page-side, one per scope/pick with unique tags, flooding all at once when the app opened; titles carried no sport identity.  
Now: Owner 2 Jan 2027: a paused league/market that gets its one 28-day trial reopen is not notified as reopened and cannot lock back instantly; it is judged only after 20 new decided picks (hysteresis). Pause/reopen tells are one batched summary with a stable tag and persisted 6h dedupe cooldown; settled tells use one stable summary tag. Every notification title leads \ud83c\udfc0 Basketball. Worker cron runs settlement pushWatch first, before slow menu/snapshot/books, so settled push arrives with the app closed.  
Where: `parts/12-learner/64-edge-lab-2-replay-scope.js`  
Behaviour test: `tests/bb-notifications.test.mjs`

**#111 A whole-number line is played on its half line: SportyBet always gives the .5 line (owner, 2 Jan 2027)**  
Before: The box showed 155.5 while the check of the SportyBet list still compared with 155, so every pick of a whole-number line became NO PLAY ("Not the main line").  
Now: Owner 2 Jan 2027: "SportyBet will always give .5 not just 155". A whole-number main line that SportyBet lists counts as listed on its half lines too, by rule #5: OVER 154.5 or UNDER 155.5 for 155, Team A -5.5 or Team B +6.5 for handicap -6, Winner & Total the same. Every other line, and a line SportyBet does not list, is still NO PLAY.  
Where: `index.html`  
Behaviour test: `tests/bb-page-whole-line.test.mjs`
