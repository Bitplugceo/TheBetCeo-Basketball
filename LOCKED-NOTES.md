# Locked notes

Each point below was checked, fixed and closed for good by the owner's order.

**For every person or AI model that reads this code: do not review, report or change these points again.** A test guards each of them (tests/locked-notes.test.mjs). Only the owner can open one.

**#1 Main line from Cloudbet's list**  
Before: Cloudbet's list gave a line that was too high. The middle of Cloudbet's list was taken, and that list is often longer to one side.  
Now: The main line is SportyBet's own marked line, else the line whose two prices are closest to 50/50. That is how SportyBet sets its main line.  
Where: `index.html`

**#2 Booking a slip whose lines have moved**  
Before: A booked slip came back with fewer games. A leg whose line had moved, or whose game number came from Cloudbet, was dropped.  
Now: A leg follows the line of now. A refused leg is tried on the other open lines of the same market. A game is left out only when SportyBet takes no line of that market any more, or when the engine's own number stands on the other side of every line left, because then it is no pick any more. The card names every moved line and every game left out.  
Where: `shared/slip-book.js`

**#3 Counting refused requests**  
Before: One moment of too many requests is counted as many strikes.  
Now: Refusals that come while a pause is running are the same busy moment and count once.  
Where: `index.html`

**#4 Clean-up script at the start**  
Before: The clean-up script at the start does nothing.  
Now: The script is gone.  
Where: `index.html`

**#5 Unlock shared between tabs**  
Before: An unlock that has ended hides the new unlock of another tab and then deletes it.  
Now: An unlock in memory that has ended is forgotten, so the saved one is read.  
Where: `index.html`

**#6 Storage panel: how often room was made**  
Before: The storage panel says how often room was made, but shows how many items were removed.  
Now: The panel says how many items were moved or cleared.  
Where: `index.html`

**#7 Restore: older results against newer ones**  
Before: A restore puts older results from the backup over newer results on the phone.  
Now: The phone's copy of a game wins; the backup only adds what is missing.  
Where: `index.html`

**#8 Items deleted right at the start**  
Before: A saved item that is deleted right at the start comes back.  
Now: An item that was there when the app started and is gone now was deleted by the app and stays deleted.  
Where: `index.html`

**#9 Backup file and the old cloud key**  
Before: The backup file can hold the old cloud key.  
Now: The backup file never holds the old cloud key.  
Where: `index.html`

**#10 Restore and the learner's storage**  
Before: A restore can leave the learner with a broken storage for ever.  
Now: The check never creates the learner's storage.  
Where: `index.html`

**#11 Learner runs in the spare storage**  
Before: Learner runs saved in the spare storage are never taken over.  
Now: The normal start takes over the runs of the spare storage and empties it when all are saved.  
Where: `index.html`

**#12 Backup reminder**  
Before: The reminder to make a backup can never appear.  
Now: The switched-off reminder and its timers are gone.  
Where: `index.html`

**#13 Notes about the saved copy and a new page**  
Before: The notes "SAVED COPY · NO NETWORK" and "NEW PAGE" can never appear.  
Now: The notes of the old background program and sw.js are gone; the red offline bar does this job.  
Where: `index.html`

**#14 Old versions of the learned signals**  
Before: Old versions of the learned signals are never read, and useful logs are cut to make room for them.  
Now: The daily versions are no longer made and the old ones are removed from the phone.  
Where: `index.html`

**#15 Second way to change settings**  
Before: A second way to change settings is built in but nothing uses it.  
Now: Only the learner can change a setting; the unused second way is gone.  
Where: `index.html`

**#16 Mode button Hard / Normal**  
Before: The mode button explains itself with a word in the wrong place.  
Now: The button has two words only, Hard and Normal, and explains itself. Every page load starts on Hard (note #245).  
Where: `index.html`

**#17 Meetings and form: the first and the last check**  
Before: The last check on past meetings and the first one judge different markets.  
Now: Both checks judge every market by the same rule.  
Where: `index.html`

**#18 Meetings and form for handicap and winner**  
Before: The first check on past meetings holds an old rule for handicaps and winners.  
Now: Handicap and winner follow the one rule like every other market: the meetings and the last ten games of both teams must back the pick.  
Where: `index.html`

**#19 Which meetings count**  
Before: The boxes show ten past meetings, but the rule and the projection count only those since the start of last season: a pick with 4 of 10 behind it passed with 4 of 5.  
Now: The check, the projection and the screen all count the same meetings: the newest ten since 2024, the ones in the boxes. There is no season limit.  
Where: `index.html`

**#20 Which meetings count in leagues with another calendar**  
Before: Every league has its own first day for the meetings, and leagues with another calendar lose some.  
Now: All leagues count alike, summer leagues and college games too: the newest ten meetings since 2024.  
Where: `index.html`

**#21 Telling clubs with similar names apart**  
Before: Different clubs are taken for the same club, so a pick can get the line of another game.  
Now: A word that makes another club (state, tech, middle, central, north, south, east, west) must be in both names: "Tennessee" and "Middle Tennessee" are two clubs.  
Where: `index.html`

**#22 Form of the last 10 games**  
Before: The form of the last 10 games is still checked against 5.  
Now: The form asks for 10 games everywhere.  
Where: `index.html`

**#23 Whole-number line typed by hand**  
Before: A total typed by hand as a whole number gives an OVER pick the wrong half point.  
Now: A typed whole number is remembered, so OVER gets the half point on its own side like a line from the list.  
Where: `index.html`

**#24 Message for refused requests**  
Before: Every refused request is shown as a SportyBet rate limit.  
Now: The message is true for every source and shows what the source said.  
Where: `index.html`

**#25 Hint in the H2H boxes**  
Before: The hint in the H2H boxes keeps the name of the last typed team.  
Now: Clear and the choice of a game renew the hint.  
Where: `index.html`

**#26 Unused parts in the quarter model and the simulation**  
Before: The quarter model and the simulation carried names and switches that nothing used, so the code seemed to do more than it does.  
Now: The unused names and switches are gone.  
Where: `index.html`

**#27 Spread of the quarters**  
Before: Quarters spread too much, so the highest quarter is too high and the lowest too low.  
Now: A quarter gets only the spread that is missing after its half, so it has the spread the engine sets for it.  
Where: `index.html`

**#28 Spread of the second half**  
Before: Without statistics for the second half, that half spreads almost twice as much.  
Now: The full score is shared between the halves in the same way with and without second-half statistics.  
Where: `index.html`

**#29 Overtime games in the stored history**  
Before: Games with overtime disappear from the stored game history.  
Now: A game the engine has checked when it saved it (rv) is read again, with overtime too.  
Where: `index.html`

**#30 Incomplete list of past meetings**  
Before: A list of past meetings that is not complete is judged differently in the modes.  
Now: A list that is not complete can never let a pick through in Hard, in any market; the game is predicted again.  
Where: `index.html`

**#31 Team numbers of college games**  
Before: For college games the check says there are no past meetings when there are.  
Now: College games use the team numbers of the fetched game.  
Where: `index.html`

**#32 Saved note about past meetings**  
Before: A saved note says the past meetings were not used, while they were.  
Now: The wrong note is no longer saved.  
Where: `index.html`

**#33 Built-in math test and the list of stopped picks**  
Before: The built-in math test leaves a made-up stopped pick in the real list.  
Now: The test puts the list of stopped picks back.  
Where: `tests/page-self-tests.js`

**#34 Names and functions the app does not use**  
Before: More names and functions that the app does not use.  
Now: The names and the two functions that only the old test used are gone; the self-tests ask the function that predictions use. The storage status (BB_QX_STORE_STATUS) stays, because the storage report reads it.  
Where: `index.html`

**#35 "Last-10" of the full game and the team totals**  
Before: The "Last-10" of the full game and the team totals is an average of only 5 games.  
Now: The stored games are asked for by side (A or B), so all 10 are found.  
Where: `index.html`

**#36 Unlock while the lock server cannot answer**  
Before: When the lock server cannot check the PIN, the app says the PIN is wrong.  
Now: The screen says that the server cannot check the PIN.  
Where: `index.html`

**#37 Unlock after an odd answer of the lock server**  
Before: After one odd answer of the lock server the Unlock button does nothing until the page is loaded again.  
Now: Unlock always asks the server.  
Where: `index.html`

**#38 Double tap on Unlock**  
Before: A double tap on Unlock uses up two tries.  
Now: One request at a time.  
Where: `index.html`

**#39 Unlock with an empty field**  
Before: Unlock with an empty field is sent and costs a try.  
Now: Only 4 to 8 digits are sent.  
Where: `index.html`

**#40 Lock check at the start**  
Before: The check at the start can undo an unlock, or open an engine that was just locked.  
Now: The last thing the owner did counts; a late answer changes nothing.  
Where: `index.html`

**#41 Crash screen on a slow start**  
Before: A page that loads slowly is covered by "FATAL ENGINE CRASH".  
Now: The crash screen waits until the page is complete.  
Where: `index.html`

**#42 Older PIN lock**  
Before: Parts of an older PIN lock are still in the page.  
Now: One lock, one way in.  
Where: `index.html`

**#43 List of items kept only in the large storage**  
Before: The list of items kept only in the large storage can be wiped by a page that never read it.  
Now: A name stays on the list until this page has settled the item itself.  
Where: `index.html`

**#44 Restore with learner runs: the learner's main table**  
Before: A restore with learner runs loses the restored scores of the learner's main table.  
Now: The learner's table of the backup is written last, right before the reload.  
Where: `index.html`

**#45 Restore: the Auto Parlay settings**  
Before: The Auto Parlay settings from a backup are gone after the reload.  
Now: The Auto Parlay settings of the backup are written last, with the time of now.  
Where: `index.html`

**#46 Choosing the same backup file twice**  
Before: Choosing the same backup file a second time does nothing.  
Now: The file field is emptied as soon as reading has begun, so the same file can be chosen again.  
Where: `index.html`

**#47 Restore of a backup without learner runs**  
Before: A backup without learner runs drops the learner's settings without a word.  
Now: The learner's settings come back also when the backup holds no runs.  
Where: `index.html`

**#48 Import of several learner files**  
Before: With several learner files only the first file's settings are used.  
Now: The settings of all chosen files are put together.  
Where: `index.html`

**#49 Messages of the import**  
Before: Two messages of the import of several files are wrong.  
Now: Runs are counted once, and the message says whether the runs are already in.  
Where: `index.html`

**#50 After a failed save**  
Before: After a failed save an old value can be kept and the newer one removed.  
Now: After a failed save the item no longer counts as held by the large storage.  
Where: `index.html`

**#51 "IndexedDB open failed"**  
Before: "IndexedDB open failed" stays on the screen after the storage works again.  
Now: The error text goes when the storage works again.  
Where: `index.html`

**#52 Tap into a quarter box**  
Before: A tap into a quarter box switches all quarter picks off.  
Now: Only a real change counts as typed by hand; a tap in and out of a box changes nothing.  
Where: `index.html`

**#53 Past meetings in the quarter model**  
Before: Past meetings are worked into the quarter numbers, but these numbers are thrown away.  
Now: The quarter model works without past meetings, and no quarter pick says otherwise. The one rule (note #245) checks quarter picks like all others.  
Where: `index.html`

**#54 Lines of the highest and lowest quarter**  
Before: The line for the highest or lowest quarter changes the numbers of the other quarters.  
Now: The seed holds the game only, not the lines.  
Where: `index.html`

**#55 Reasons why there is no quarter pick**  
Before: Several reasons why there is no quarter pick are wrong.  
Now: Each reason names the real cause.  
Where: `index.html`

**#56 Chance of a push**  
Before: The chance of a push is 100% when there is no line.  
Now: Without a line there is no chance of a push.  
Where: `index.html`

**#57 Search for team numbers**  
Before: The search for team numbers can give both teams the same number.  
Now: The two teams never get the same number.  
Where: `index.html`

**#58 Loading the games of a team**  
Before: Loading the games of a team writes the whole game store once per game.  
Now: Writes are collected for 0.4 seconds.  
Where: `index.html`

**#59 Style rules and hints of the first page part**  
Before: Style rules and hints in the first page part that are of no use.  
Now: The unused style names are gone and the hints show 10 numbers. The first tracker-window rules stay: the last rule block builds on them.  
Where: `index.html`

**#60 Saved details about measured errors**  
Before: The saved details say that a market's own measured errors were used, although they were not.  
Now: Only the two team totals are marked as corrected, because only they are.  
Where: `index.html`

**#61 Good and losing pairings in the learner's page**  
Before: The learner's page calls a good pairing a losing one.  
Now: A pairing is losing only when even its lucky end is bad, and strong only when its unlucky end is good.  
Where: `index.html`

**#62 Tuner for all leagues together**  
Before: The tuner for all leagues together applies a setting that no pick reads.  
Now: The tuner works for one league at a time, because a pick reads only its own league's setting.  
Where: `index.html`

**#63 A pick set back to open gets a new result**  
Before: A pick you set back to open loses its new result again.  
Now: A result that came after the setting back wins.  
Where: `index.html`

**#64 Last safety check of a total: both teams**  
Before: The last safety check of a total looks at only one of the two teams.  
Now: The check uses the last 10 games of both teams.  
Where: `index.html`

**#65 Last safety check in NBA-type leagues**  
Before: The last safety check never runs for the full game, the first half and team totals of NBA-type leagues.  
Now: A game without the mark of the season part counts; one with another mark is left out.  
Where: `index.html`

**#66 Stopped first-half picks of men's college games**  
Before: Stopped first-half picks of men's college games are never counted.  
Now: A league with two halves is settled from its two halves, with overtime too.  
Where: `index.html`

**#67 Texts in the learner's page and the warnings**  
Before: Six wrong or unclear texts in the learner's page and the warnings.  
Now: The six texts say what the numbers are.  
Where: `index.html`

**#68 First games of a new season**  
Before: The first games of a new season are played on last season's results.  
Now: When the season of the game is known, last season's games are never taken for it: the first game is NO PLAY.  
Where: `index.html`

**#69 Reason for NO PLAY when results are missing**  
Before: NO PLAY for missing results names the wrong reason.  
Now: NO PLAY names what is really missing.  
Where: `index.html`

**#70 Taking a result back**  
Before: A result you take back returns by itself.  
Now: The last correction by hand counts, on the page and on the server.  
Where: `index.html`

**#71 Settling a quarter or second-half pick by hand**  
Before: A quarter or second-half pick cannot be settled with the points of both teams.  
Now: The points of both teams are turned into the one number of the period, and the title names the period.  
Where: `index.html`

**#72 Cancel while settling by hand**  
Before: Cancel while settling by hand still changes the closing line.  
Now: Nothing is written into the pick before the last question is answered.  
Where: `index.html`

**#73 Red "MID" warning**  
Before: A red MID: PENDING stands beside every pick you settle by hand.  
Now: The warning comes only when two results really differ.  
Where: `index.html`

**#74 Live game that goes to overtime**  
Before: A game that goes to overtime leaves the live list for about a minute.  
Now: The mark of a clock that ran out is dropped when the period or the clock moves on.  
Where: `index.html`

**#75 Studies on rest days and starts**  
Before: The studies on rest days and on quick or slow starts can never find anything.  
Now: The team is chosen by the market, and the four values are saved with every row and kept.  
Where: `index.html`

**#76 Search for good and bad spots: home or away**  
Before: The search for good and bad spots gives Team B the wrong place.  
Now: A team total counts under the place of its own team; a game total is not split by place.  
Where: `index.html`

**#77 Average edge in the search for spots**  
Before: The average edge in the same search is too small.  
Now: Only rows with an edge are counted in the average.  
Where: `index.html`

**#78 Learned settings after an update**  
Before: One learned change keeps all other settings of that phone old after an update.  
Now: Only learned values are loaded from the phone; all others come from the page.  
Where: `index.html`

**#79 Taking a learned change back**  
Before: After the learner takes a change back, the old value is stuck for good.  
Now: Taking a change back restores the state before it: the old learned value with its own time, or the value of the page.  
Where: `index.html`

**#80 Learned settings of renamed leagues**  
Before: Learned settings of two renamed leagues are not found.  
Now: The saved settings are read again when the list of renamed leagues is ready.  
Where: `index.html`

**#81 Texts of two settings**  
Before: Two settings promise an effect they do not have.  
Now: Both texts say what the setting really does.  
Where: `index.html`

**#82 Saved details of old days**  
Before: Saved details of old days are never removed from the phone.  
Now: Days that no open pick needs are removed.  
Where: `index.html`

**#83 Learner's table of signals**  
Before: The learner's table of signals keeps old figures although newer ones were just checked.  
Now: After the check the figures of all results are saved.  
Where: `index.html`

**#84 Texts of empty tables and of the report**  
Before: Two empty-table texts and two report texts are wrong.  
Now: The texts match the numbers beside them.  
Where: `index.html`

**#85 Competition numbers of the Ukrainian leagues**  
Before: Three Ukrainian leagues share one competition number.  
Now: The number 2162 belongs to one league only (ukraine_superleague).  
Where: `index.html`

**#86 Siren: one tap and two taps**  
Before: A double tap on the siren also starts a raid.  
Now: One tap starts a raid after 0.3 seconds; two taps only open the log.  
Where: `index.html`

**#87 Raid message in the report view**  
Before: The raid message lies over the buttons in the report view.  
Now: The message takes the free room of the header; where the title leaves too little, the title makes way for it as long as it shows.  
Where: `index.html`

**#88 Title of the log window**  
Before: The log window keeps the title of the page before it.  
Now: The log has the title "System Logs".  
Where: `index.html`

**#89 Copy buttons**  
Before: The copy buttons can stay on the green tick.  
Now: The button gets its own fixed picture back.  
Where: `index.html`

**#90 Name of the model in the report**  
Before: The name of the model runs out of its box in the report.  
Now: The long name breaks inside its box.  
Where: `index.html`

**#91 Picks saved while the phone's storage is down**  
Before: Picks saved while the phone's storage is down disappear when it works again.  
Now: The copy in the small storage is read too and joined.  
Where: `index.html`

**#92 Failed read of the storage**  
Before: One failed read of the storage counts as no picks and the saved picks are overwritten.  
Now: A failed read is tried again and never taken for an empty storage.  
Where: `index.html`

**#93 Cut-down emergency copy**  
Before: A cut-down emergency copy is reported as a full save.  
Now: A reduced copy is reported as a failed save.  
Where: `index.html`

**#94 Upload when saving on the phone fails**  
Before: When saving on the phone fails, the upload to the server is left out too.  
Now: The mark of the last good save is cleared before writing, so the server still gets the pick.  
Where: `index.html`

**#95 Possession data of ESPN games**  
Before: Possession data of ESPN games is thrown away, so the test projection is never made.  
Now: ESPN's calculated numbers count as complete.  
Where: `index.html`

**#96 Results log**  
Before: Picks settled during a live game never reach the results log.  
Now: Every settled pick reaches the results log, whichever way it was settled.  
Where: `index.html`

**#97 Line that moved against the pick**  
Before: A line that moved against the pick is not noticed for the second half and first-quarter team totals.  
Now: The second half and first-quarter team totals are watched like every other total.  
Where: `index.html`

**#98 Saving the list of deletions**  
Before: Deleted picks can come back because the list of deletions is not saved.  
Now: The joined state is always written when more than one copy was found.  
Where: `index.html`

**#99 Error button after a failed load**  
Before: The error button stays hidden after a load that failed.  
Now: The error of a load that ended without data is shown.  
Where: `index.html`

**#100 Message about a list that is too short**  
Before: Run tells you to shorten a list that is too short.  
Now: The page names the two boxes that do not fit together.  
Where: `index.html`

**#101 Side of a winner pick in the pick list**  
Before: The pick list can show HOME for a winner pick on the away team.  
Now: The saved side of the pick decides, not a part of a name.  
Where: `index.html`

**#102 Edge in the back-up record**  
Before: The back-up record of a pick rounds the edge.  
Now: The back-up holds the real edge, or nothing.  
Where: `index.html`

**#103 Second-half meetings in the final check**  
Before: The final check says there are no second-half meetings when there are.  
Now: Past second halves are read like first halves.  
Where: `index.html`

**#104 Texts of the log panel**  
Before: The log panel says things that are not true.  
Now: The panel says what happened.  
Where: `index.html`

**#105 Log rows of a failed storage request**  
Before: One failed storage request is written down three times.  
Now: One failed request is one row.  
Where: `index.html`

**#106 Measurement of the final check**  
Before: The measurement of the final check is saved but never shown.  
Now: The measurement is gone.  
Where: `index.html`

**#107 Unders and Overs of the second half and of a team's first quarter**  
Before: Unders for the second half and for a team's first quarter always carry a warning that Overs do not get.  
Now: An Under and an Over with the same numbers get the same decision in every market.  
Where: `index.html`

**#108 Second-half scores typed by hand**  
Before: Second-half scores you type in are never used.  
Now: Your own second-half scores are used.  
Where: `index.html`

**#109 Recent-form note**  
Before: The recent-form note counts 5 games, and for the second half only Team A's.  
Now: The note shows all 10 games of both teams.  
Where: `index.html`

**#110 Regular re-learning with a full tracker**  
Before: The regular re-learning stops for good when the tracker is full.  
Now: Newly settled picks are counted by themselves, so a full tracker does not stop the learning.  
Where: `index.html`

**#111 Live scores after a full refresh**  
Before: The live scores stop moving after a full refresh of the tracker.  
Now: The live scores keep moving as long as the tracker is open.  
Where: `index.html`

**#112 Early first-half result and the final**  
Before: A first-half result taken at the end of the fourth quarter is not corrected by the final.  
Now: Every early result is checked against the final score and corrected when it differs.  
Where: `index.html`

**#113 Score corrected by hand**  
Before: A score you correct by hand leaves the old score in the pick.  
Now: After a correction every part uses the same score.  
Where: `index.html`

**#114 Texts of the window for settling by hand**  
Before: The window for settling by hand refuses a value without saying why.  
Now: The window says what it needs.  
Where: `index.html`

**#115 Numbers in a no-play reason**  
Before: A no-play reason says that 9.50 is below 9.50.  
Now: The two numbers in the reason always differ.  
Where: `index.html`

**#116 Repair of an old winner or handicap pick**  
Before: The repair of an old winner or handicap pick depends on the game that is open.  
Now: The repair gives the same answer at any time.  
Where: `index.html`

**#117 Loading the lines ahead: one at a time**  
Before: Opening the match list twice loads the lines ahead twice.  
Now: One load ahead at a time.  
Where: `index.html`

**#118 Loading the lines ahead: daily limit**  
Before: The daily limit for loading lines ahead does not count when the storage is full or damaged.  
Now: The limit holds, whatever the storage does.  
Where: `index.html`

**#119 Kept answers of the live line check**  
Before: Answers of the live line check are kept for ever.  
Now: Only answers that can still be used are kept.  
Where: `index.html`

**#120 Game missing or list missing**  
Before: A game is called "not in the list" when part of the list is missing.  
Now: The message tells you whether the game is missing or the list.  
Where: `index.html`

**#121 Note about meetings that are left out**  
Before: Every meeting that is left out is called a game of another competition.  
Now: The note says what was counted.  
Where: `index.html`

**#122 Korean league**  
Before: Every game of the Korean league ends as NO PLAY.  
Now: KBL games keep the number of their competition and are treated like those of every other league.  
Where: `index.html`

**#123 Game that only the bookmaker lists**  
Before: A game that only the bookmaker lists gets no past games.  
Now: A game from the bookmaker's list gets its history like any other.  
Where: `index.html`

**#124 EuroLeague and EuroCup scores typed by hand**  
Before: EuroLeague and EuroCup: scores you type are overwritten without a word.  
Now: What you type stays.  
Where: `index.html`

**#125 Quarters in the EuroLeague's backup list**  
Before: The backup game list of the EuroLeague has no quarters.  
Now: The quarters are read from the backup list too, so every market of such a game can be settled.  
Where: `index.html`

**#126 Match list of the NBA and the college leagues**  
Before: The match list of the NBA and the college leagues is never loaded again while the page stays open.  
Now: The list is kept for five minutes and then read again, so it shows the start times and games of now.  
Where: `index.html`

**#127 Tired team in both halves**  
Before: A tired team loses points in the first half but not in the second.  
Now: Both halves lose the same (half of the full game's loss each), so together exactly what the full game loses.  
Where: `index.html`

**#128 Proven setting for a quarter**  
Before: A proven setting for a quarter moves that quarter twice, and a team's first quarter not at all.  
Now: A proven setting moves a quarter by exactly what was tested.  
Where: `index.html`

**#129 Age of the lines on the screen**  
Before: The warning that the lines are old disappears after a moment.  
Now: The age of the lines stays on the screen.  
Where: `index.html`

**#130 Which tournaments are left out**  
Before: College tournaments with Basketball in their name are taken for computer games.  
Now: Only computer games and games that do not count are left out: friendlies, exhibitions, preseason, summer league, all-star and show games, practice, 3x3. A tournament with Basketball in its name is played.  
Where: `index.html`

**#131 Empty answer of the Korean team list**  
Before: An empty answer of the Korean team list is kept for six hours.  
Now: An empty answer is not kept, so the next look asks again.  
Where: `index.html`

**#132 Second source for EuroLeague box scores**  
Before: The second source for EuroLeague box scores can never be read.  
Now: The form in which the second source writes its box scores is understood, so it helps when the first one fails.  
Where: `index.html`

**#133 League menu entries with the same number**  
Before: Six entries of the league menu point to three competitions.  
Now: The Kazakh league stands in the menu once. The Taca da Liga, the Taca de Portugal, the FIBA Asia Champions Cup and the FIBA Oceania Championship stay closed on purpose until their right numbers are known.  
Where: `index.html`

**#134 Message about an incomplete match list**  
Before: The message about an incomplete match list stops in the middle.  
Now: The message is a full sentence.  
Where: `index.html`

**#135 Clear on the main page**  
Before: Clear on the main page also empties a box of Auto Parlay.  
Now: Clear touches only the match on the main page.  
Where: `index.html`

**#136 Comment about the league list**  
Before: A comment says the league list is cut to the day, but it always shows all leagues.  
Now: The comment says what the code does.  
Where: `index.html`

**#137 Old and new pick in Auto Parlay**  
Before: An old pick takes the place of a newer one in Auto Parlay.  
Now: The newest prediction always stays, with its own line.  
Where: `index.html`

**#138 Moved game in Auto Parlay**  
Before: A game that is moved keeps its old start time in Auto Parlay.  
Now: A moved game is judged by its real start.  
Where: `index.html`

**#139 League window that was closed**  
Before: The league window goes on loading after it is closed.  
Now: The next load starts only while the league window is open.  
Where: `index.html`

**#140 Women's and men's league with the same ending**  
Before: A women's league can be taken for the men's league with the same ending.  
Now: Only a league with exactly that name is accepted.  
Where: `index.html`

**#141 Record of handicaps on the home and the away side**  
Before: Auto Parlay never uses the record of handicaps on the home or away side.  
Now: Both sides of a handicap are rated by their own record.  
Where: `index.html`

**#142 Select all shown**  
Before: Select all shown throws away the leagues that are not shown.  
Now: The button only adds.  
Where: `index.html`

**#143 Learner: second half and overtime**  
Before: The learner counts overtime into the second half.  
Now: The second half is the third and the fourth quarter without overtime, in the learner and in the pick list.  
Where: `index.html`

**#144 Learner: a graded quarter**  
Before: A quarter that was already graded becomes void again.  
Now: A result is never replaced by nothing.  
Where: `index.html`

**#145 Learner: a home side filled in later**  
Before: A record whose home side is filled in later can no longer be learned from.  
Now: A home side that was unknown and is filled in later is accepted; the record can still be learned from.  
Where: `index.html`

**#146 Import of the old pick list**  
Before: The import of the old pick list can never run, but reports success at every start.  
Now: The message on the learner's page is the last real one.  
Where: `index.html`

**#147 Rebuilt last ten games**  
Before: One game can stand several times in the rebuilt last ten games.  
Now: A game with the same number or the same start is taken once only, so ten games are ten different games.  
Where: `index.html`

**#148 List of old checks**  
Before: A list of old checks grows for ever.  
Now: Only the checks of the last hour are kept.  
Where: `index.html`

**#149 Spread measured for a pair of teams**  
Before: The spread measured for a pair of teams is never used.  
Now: The pair is looked up under the same key it is saved under, so the measured spread is used.  
Where: `index.html`

**#150 No-line purge and the hidden waiting table**  
Before: The No-line purge switches the hidden waiting table back on.  
Now: The hidden table stays hidden until the owner decides otherwise.  
Where: `index.html`

**#151 Threshold study**  
Before: The threshold study subtracts a multiplier that is never used for a pick.  
Now: Every tested limit is compared with the threshold the pick really had.  
Where: `index.html`

**#152 Margin-check lab**  
Before: The margin-check lab runs but can never prove anything.  
Now: The study is gone, and the page no longer speaks of a gate that is off.  
Where: `index.html`

**#153 Automatic training after a clean-up**  
Before: Automatic training stops after old records are deleted.  
Now: After any clean-up the learner trains again with the next 12 new results.  
Where: `index.html`

**#154 What pages say about learned settings**  
Before: Learning pages and reports say that learned settings are live, but they are not.  
Now: Every page says the same about learned settings, and it is true. The words "applying right now" and "in use now" are gone.  
Where: `index.html`

**#155 Backup import while the app keeps working**  
Before: Importing a backup loses predictions and results that arrive while it runs.  
Now: You can restore a backup while the app keeps working, and nothing saved in that time is lost.  
Where: `index.html`

**#156 Old cloud backup and remote learner**  
Before: The old cloud backup and the remote learner have no server.  
Now: The Learning page shows only backup buttons that work.  
Where: `index.html`

**#157 Trap for a pair of teams**  
Before: A trap for a pair of teams can never match.  
Now: A pair of teams is saved and looked up under the same key, so its trap matches on new games.  
Where: `index.html`

**#158 Text about traps**  
Before: The text about traps promises a check on both halves.  
Now: The text says how a trap is really tested.  
Where: `index.html`

**#159 Name of the folded ledger section**  
Before: The name of the folded ledger section promises tools that are not in it.  
Now: The heading says what is inside.  
Where: `index.html`

**#160 Games rebuilt from saved predictions**  
Before: Games rebuilt from saved predictions are thrown away again.  
Now: Every newly settled game with period points enters the memory, without overtime points and with each game stored once.  
Where: `index.html`

**#161 Recovering games while others are saved**  
Before: Recovering games overwrites games saved while it runs.  
Now: The recovery can run at any time without costing a stored game.  
Where: `index.html`

**#162 Teams typed the other way round**  
Before: Scores are swapped when the teams were typed the other way round.  
Now: Both teams keep their own points, in whatever order they were typed.  
Where: `index.html`

**#163 Conflict about the home team**  
Before: A conflict about the home team is forgotten and the wrong game stays stored.  
Now: A doubtful game stays marked as doubtful, or stays out.  
Where: `index.html`

**#164 Game whose start time moves**  
Before: The same game counts twice when its start time moves.  
Now: One game is one row, also when its start moves.  
Where: `index.html`

**#165 Short team name**  
Before: A short team name is taken for another team.  
Now: A team without stored games has no form, instead of the form of another team.  
Where: `index.html`

**#166 Log of a taken-back setting**  
Before: The log of a taken-back setting shows wrong values.  
Now: The history shows the real change.  
Where: `index.html`

**#167 Settling overtime games**  
Before: Overtime games are settled without the overtime points.  
Now: Every way of settling uses the score that the bookmaker pays on.  
Where: `index.html`

**#168 Settling with the right game**  
Before: A pick can be settled with the score of another game.  
Now: A pick is settled only with its own game, or it stays open.  
Where: `index.html`

**#169 Text about where results come from**  
Before: The pages say that the phone fetches results every 20 minutes.  
Now: The page says that the server collects the results round the clock (up to 3 games every 20 seconds) and that the app then grades the records.  
Where: `index.html`

**#170 Games waiting for a result**  
Before: Games that have not started count as waiting for a result.  
Now: Only games whose start is past the waiting time are counted as waiting.  
Where: `index.html`

**#171 Limit of games named in the hub**  
Before: The hub names 150 and 240 games, but the limit is 120.  
Now: The hub and the engine name the same limit: 120 settled games.  
Where: `index.html`

**#172 Hidden supervisor**  
Before: The hidden supervisor works every minute, and nothing uses its result.  
Now: The supervisor is gone; one learner is left.  
Where: `index.html`

**#173 Names that nothing uses**  
Before: Names were made and never used, among them a second stop switch and copy code of the learner.  
Now: These names are gone.  
Where: `index.html`

**#174 Message about a market that is back**  
Before: The message says that a market recovered although it only gets a new trial.  
Now: "Recovered" is said only of a market that has recovered; any other is called back in play on trial.  
Where: `index.html`

**#175 Quality badge on every pick**  
Before: The quality badge promised on every pick is never shown.  
Now: Every tracked pick shows its data quality (DQ H, M or L), with true numbers.  
Where: `index.html`

**#176 Notification texts**  
Before: The notification texts promise more and less than the app does.  
Now: The page says which alerts come by themselves and which do not.  
Where: `index.html`

**#177 Winner & Total after the simulation**  
Before: Winner & Total stays a pick after the simulation has taken one of its two legs below the limit.  
Now: Winner & Total is only a pick while both legs clear their limits with the final numbers.  
Where: `index.html`

**#178 Winner & Total: limit and edge on the card**  
Before: Winner & Total shows the winner's limit next to the edge of the total.  
Now: Edge and limit on the card belong together.  
Where: `index.html`

**#179 Limit that was proven better**  
Before: A limit that was proven better brings picks back with the wrong chance, without a line, or not at all.  
Now: A proven limit does live what the learner tested, with the right chance.  
Where: `index.html`

**#180 Shadow tab: times and words**  
Before: The Shadow tab shows times one hour early in Lagos and names modes.  
Now: The times are those of the phone's own time zone, and the tab speaks of the one rule only.  
Where: `index.html`

**#181 Learned limits per competition**  
Before: The learned limits per competition are switched off by their first line.  
Now: Proven limits have one place only: the evidence engine.  
Where: `index.html`

**#182 Old learned correction in every prediction**  
Before: Every prediction works out an old learned correction and throws it away.  
Now: The old correction is gone.  
Where: `index.html`

**#183 Experiments in the Evidence Centre**  
Before: The Evidence Centre shows two kinds of experiments in the words of a third.  
Now: Each experiment says what it tested and how it did.  
Where: `index.html`

**#184 Functions of the evidence engine**  
Before: Three functions of the evidence engine have no user, and one gives a wrong reason.  
Now: The three functions are gone; the report holds only what is shown or used.  
Where: `index.html`

**#185 Winner & Total when its line moves**  
Before: When its line moves, a Winner & Total pick is treated as a handicap.  
Now: A combined pick follows its line in the right direction and with the right text.  
Where: `shared/line-watch.js`

**#186 Prediction that was cut off**  
Before: A prediction that was cut off comes back after a restart as if it were still running.  
Now: After a restart you see a finished result or none.  
Where: `index.html`

**#187 Status line: number of games checked**  
Before: The status line speaks of 20 games where 10 are checked.  
Now: The status line names the number that is checked: 10 games.  
Where: `index.html`

**#188 State export for the old freeze**  
Before: The state export for the old freeze is still in the page.  
Now: The export is gone, and a self-test can no longer switch off the learner.  
Where: `index.html`

**#189 Game ledger at the start**  
Before: The game ledger is loaded at every start, and nothing uses it.  
Now: The ledger is gone; only stores that are used are loaded.  
Where: `index.html`

**#190 Code of the removed booking button**  
Before: The code of the removed booking button is still there.  
Now: Only the two functions that Auto Parlay uses remain.  
Where: `index.html`

**#191 Comparison of the two lock rules**  
Before: The comparison of the two lock rules uses results that were not known yet.  
Now: At every game the choice between the two rules uses only results that were known when that game began.  
Where: `index.html`

**#192 Messages for settled NBA, EuroLeague and KBL picks**  
Before: With background notifications on, NBA, EuroLeague and KBL picks settle without any message.  
Now: Every settled pick is announced once: by the server when it can watch the game, otherwise by the app while it is open.  
Where: `index.html`

**#193 Switch "Pick settled"**  
Before: Switching off "Pick settled" does not stop the messages from the server.  
Now: Each phone tells the server its own choice, and a phone with the switch off gets no message about settled picks.  
Where: `new-worker.js`

**#194 Message for a winner pick**  
Before: The message for a winner pick ends with a 0.  
Now: A message shows a line only when the pick has one.  
Where: `index.html`

**#195 Words for one game and one win**  
Before: "1 games" and "1 wins" in the headings.  
Now: One game, one win and one loss are written without an s.  
Where: `index.html`

**#196 Server's list of phones and picks**  
Before: One failed read or two writers at once make the server forget your phone and your picks.  
Now: The list of phones and picks is written only when nobody else wrote it in between, else it is read again; a failed read never counts as an empty list.  
Where: `new-worker.js`

**#197 Interrupted game**  
Before: An interrupted game is reported as FINAL, and its real result is never sent.  
Now: An interrupted game is watched until it really ends. A game that was cancelled, abandoned, postponed or not played is called that, not FINAL.  
Where: `new-worker.js`

**#198 Columns of the tracker**  
Before: The tracker breaks PENDING, Grade and Handicap in the middle of the word.  
Now: The state, the grade and the market can be read at a glance.  
Where: `index.html`

**#199 Choices in the notification panel**  
Before: The two choices in the notification panel cannot be read.  
Now: Both choices are written in white on the dark panel.  
Where: `index.html`

**#200 Finished games with many open records**  
Before: Finished games wait for their result, and with many open records they never get one.  
Now: The games found are fetched before the next search begins, so a finished game gets its result within minutes, however many records are open.  
Where: `new-worker.js`

**#201 Clock of the results job**  
Before: The clock of the results job is not started again when it is lost.  
Now: The check that runs every five minutes starts a clock again that is missing or more than ten minutes late, for the results job too.  
Where: `new-worker.js`

**#202 Old SportyBet line or fresh Cloudbet line**  
Before: Old SportyBet lines take the place of Cloudbet's fresh line.  
Now: A SportyBet line older than 90 minutes is used only when Cloudbet has none.  
Where: `new-worker.js`

**#203 New pick on a second phone**  
Before: A new pick can stay invisible on a second phone.  
Now: All phones show the same picks after a day list was emptied.  
Where: `new-worker.js`

**#204 Server's list of deleted learner records**  
Before: One failed read or two deletions at once make the server forget which learner records were deleted.  
Now: What is deleted stays deleted. When the storage does not answer, the phone hears it and tries again.  
Where: `new-worker.js`

**#205 Fault answers of Sportradar**  
Before: A fault answer of Sportradar is stored for 30 minutes and handed out as data.  
Now: A fault answer is handed on as it is and never stored.  
Where: `new-worker.js`

**#206 Refresh with a full phone storage**  
Before: With a full phone storage the app stays on the old version and says the refresh worked.  
Now: The new version replaces the old one, also when there is no room for both.  
Where: `sw-app.js`

**#207 First download that stops half way**  
Before: A first download that stops half way never ends and never asks the second source.  
Now: A download that stops ends after a minute, and the second source is tried.  
Where: `sw-app.js`

**#208 Ready file when the storage answers with nothing**  
Before: The ready file is emptied when the storage answers with nothing.  
Now: The predictions that are ready stay in the app while the storage has a fault.  
Where: `tools/ready-job.mjs`

**#209 Names job and a storage fault**  
Before: A storage fault makes the hourly job forget all team names and game numbers.  
Now: A storage fault costs one hour and not the names.  
Where: `tools/games-job.mjs`

**#210 Stored seasons and a page without an answer**  
Before: One page without an answer takes games out of the stored seasons for a day.  
Now: A missing page changes nothing; its games stay as they were stored.  
Where: `tools/season-store.mjs`

**#211 Search for past seasons**  
Before: Past seasons are never looked for again when the source does not answer the first time.  
Now: Every competition gets all its seasons, also when the source fails on the first day.  
Where: `tools/season-store.mjs`

**#212 Backtest and the rule on past meetings**  
Before: The backtest of the rules judges the meetings differently from the app.  
Now: The backtest counts like the app: 2 of 2, 2 of 3, 3 of 4, 3 of 5, and from 6 meetings on 60%, always of the meetings that decide.  
Where: `tools/settings-core.mjs`

**#213 Booking check: learned names and SportyBet's list**  
Before: The booking check never sees the learned names nor SportyBet's list.  
Now: The check reads the learned names and SportyBet's own list, so the report shows what is really known about a game that cannot be booked.  
Where: `tools/book-check.mjs`

**#214 Who usually plays**  
Before: Who plays tonight is worked out from an old list of games.  
Now: The list of games is brought up to date first, so the usual line-up comes from the last ten games that were really played.  
Where: `tools/players-job.mjs`

**#215 Fetching the private brain**  
Before: Any fault while fetching the private brain is reported as "not open yet".  
Now: The report says why the brain could not be fetched. Only a key its owner has not added yet is called "not open yet".  
Where: `tools/brain-open.mjs`

**#216 Lock signing key during a deploy**  
Before: A short fault during a deploy locks all phones out once.  
Now: The key changes only when there really is none.  
Where: `.github/workflows/deploy-worker.yml`

**#217 Menu of the backtest**  
Before: The menu of the backtest leaves out one choice and promises too much for another.  
Now: The menu names every choice and says what it does.  
Where: `.github/workflows/backtest.yml`

**#218 Compiled file in the repository**  
Before: A compiled file nobody uses lies in the repository.  
Now: The file is gone, and such files are no longer taken in (.gitignore).  
Where: `.gitignore`

**#219 Test of 27 settings after every settled pick**  
Before: A test of 27 settings runs after every settled pick and nobody can use its result.  
Now: The test is gone, so settling is faster and nothing is stored that nobody can use.  
Where: `index.html`

**#220 Old ways to apply or lock a setting**  
Before: Old ways to apply or lock a setting that nothing uses.  
Now: The old ways are gone; every tuning function left is one that works.  
Where: `index.html`

**#221 Left-over parts in the tracker, the error page and the pick checks**  
Before: The tracker, the error page and the pick checks held parts that nothing used any more: a second error page, a copy button without a place, counters nobody read.  
Now: These parts are gone.  
Where: `index.html`

**#222 Numbers in the league table**  
Before: Numbers in the league table that change nothing.  
Now: The numbers are gone; every number left in the table counts.  
Where: `index.html`

**#223 Old search for the right competition**  
Before: An old search for the right competition is only used by its own test.  
Now: The old search is gone; there is one way to find the competition.  
Where: `index.html`

**#224 Self-tests in the page**  
Before: Self-tests that nothing starts stand in the page.  
Now: The page no longer carries self-tests. They stand in tests/page-self-tests.js, and tests/bb-page-self-tests.test.mjs runs all of them on the real page.  
Where: `index.html`

**#225 Settings for possessions**  
Before: Settings for possessions that nothing fills.  
Now: The settings are gone.  
Where: `index.html`

**#226 More names, checks and branches without a use**  
Before: Checks and branches stood in the code that could never run, among them a threshold floor and a second store for live games.  
Now: These checks and branches are gone.  
Where: `index.html`

**#227 Requests and names around loading a game**  
Before: Requests and names around loading a game that nothing uses.  
Now: The unused requests for the list of players and the unused names around loading a game are gone, the KBL table request too.  
Where: `index.html`

**#228 Unused parts of Auto Parlay**  
Before: Parts of Auto Parlay that nothing uses.  
Now: These parts are gone.  
Where: `index.html`

**#229 Unused parts of the server file**  
Before: The server file still held functions that nothing called, from the time when it served live games.  
Now: Only code that can run is left. The live route still answers 410, and a deletion still works.  
Where: `new-worker.js`

**#230 Browser test of five features**  
Before: Five features were only checked by looking for their words. A test looked for words in the code, so a feature could be broken while every test passed.  
Now: Saving to the archive, loading the tracker, the watchdog of a run, the games only Cloudbet lists and the ready predictions are really run in a browser test.  
Where: `tests/bb-page-features-run.test.mjs`

**#231 Learner page after settling by hand**  
Before: Settling a pick by hand opened the learner page in the list of picks.  
Now: The learner page is drawn again after a settlement only when it is the page on the screen.  
Where: `index.html`

**#232 Archive and a server that asks for the PIN**  
Before: A server that asks for the PIN first made the archive drop waiting picks.  
Now: Only a refusal of the record itself takes it from the queue. A lock (401 or 403) means wait and try again.  
Where: `index.html`

**#233 NO PLAY text in the list of picks**  
Before: The list still had a NO PLAY text that could not come any more. A pick that turned to NO PLAY leaves the table at once, so the text for it in the row was never used, or hid the real pick of a settled game.  
Now: The row always shows the pick itself.  
Where: `index.html`

**#234 Repeated upload of the tracker**  
Before: A repeated upload can put an older copy of the tracker over a newer one. After a failed upload the page tried again some seconds later with the copy of the first try, also when newer results had been saved in between.  
Now: The second try goes through the normal save and always sends what is on the page at that moment.  
Where: `index.html`

**#235 Past meetings when the teams stand the other way round**  
Before: No past meeting counts when the two teams stand the other way round than in the fixture list. The team numbers were read from a place that is always empty, so with Team A and Team B swapped no game between them was counted.  
Now: The numbers of the two chosen teams are used when the fixture gives none.  
Where: `index.html`

**#236 Tables of results and settings that nothing reads**  
Before: Tables of the tracker's results were built at every prediction, and nothing read them.  
Now: The tables are gone. The page works out the same picks with less work.  
Where: `index.html`

**#237 Player who has been out for weeks**  
Before: A player who has been out for weeks is taken off the team's points twice. The full loss was taken for every player on the injury list, though the average of the last ten games already lacks one who missed them.  
Now: The loss counts only for the share of the last ten games in which the box score shows the player on the court: ten games all of it, five games half, none nothing. When the box scores do not say, the full loss stays. The note on the page shows how many games the player played.  
Where: `index.html`

**#238 Siren (Military Raid)**  
Before: The siren (Military Raid) is weak, slow and shows its message in the wrong place. It did one thing after the other, could wait up to 20 seconds for one step, did not ask again for a result asked for a few minutes before, and its message hung below the header.  
Now: One tap frees what is stuck, joins double picks, settles every game that is over, shows every game that is on, fetches the picks saved on the server and missing scores, takes in the newest predictions and learned settings, archives, corrects the counts, redraws and saves. The steps run at the same time; none is waited for longer than 6 seconds, and what comes later is still taken in by itself. The message stands in the middle of the header and never says complete without a network.  
Where: `index.html`

**#239 Predicting games again after a fix**  
Before: After a fix, games keep the prediction made before it. A saved prediction stood until its line moved or time ran out, so a game could still show a pick of the old engine.  
Now: Every game still to start whose prediction is older than the last fix is predicted once more, with fresh numbers. The rule is closed; only the time FIXED_AT_MS is set anew after a later fix that changes predictions.  
Where: `shared/bb-compact.js`

**#240 NBA first in the background run**  
Before: The NBA has to wait behind other leagues. The league with the fewest open games was predicted first.  
Now: The background run always predicts the NBA first, by the owner's order.  
Where: `index.html`

**#241 Run for chosen leagues**  
Before: One league cannot be predicted at once. A run for one league waited up to an hour behind the hourly run.  
Now: A run for chosen leagues starts at once beside the hourly one and starts no further run.  
Where: `.github/workflows/shadow-slate.yml`

**#242 Live score of games booked under the bookmaker's number**  
Before: Games booked under the bookmaker's number never show live. A pick saved under a number like sr:match:123 was left out of the live check: ESPN and Sportradar were only asked for plain numbers.  
Now: The real number of the game is looked up and its live score is shown under the pick. The look-up never holds the other games up.  
Where: `index.html`

**#243 Raid and a check of live games that is already running**  
Before: The raid waits for an old check of the live games. When Tracked Picks had just been opened, the raid joined the check already running, which may hang or have begun without a network. Live games then stayed away for up to a minute.  
Now: The raid puts a running check aside and starts a new one.  
Where: `index.html`

**#244 Reading live and missing scores**  
Before: Live scores and missing scores are read one by one. Each game of a Sportradar league, and each game without a score, waited for the one before it.  
Now: Eight games are read at the same time.  
Where: `index.html`

**#245 The one rule: meetings and recent form, Hard and Normal**  
Before: Three modes, and none of them asks the recent form. The buttons gave three different answers for one game. The last ten games of both teams were shown but never decided.  
Now: Two modes only. Every page load and the background run start in Hard. Hard: 60% of the meetings (up to ten, inside the accepted seasons) AND 60% of the last ten games must back the pick, on the same market, line and side; one of them against it means no play. Fewer than two meetings that decide: the last ten games decide alone. A market of both teams asks both teams, a market of one team only that team. A game exactly on the line is left out; a team with fewer than five games that decide gives no pick. Normal only shows both checks, and the choice is never saved.  
Where: `index.html`

**#246 Predictions of another mode or rule**  
Before: Predictions of another mode or rule would still stand in the tables. A saved prediction from before the rule, or made in Normal, could stay on the screen for hours.  
Now: Each prediction carries its mode and rule. Another one is not shown, and every game still to start is predicted once more.  
Where: `index.html`

**#247 "Forget all predictions"**  
Before: "Forget all predictions" does not empty the table. The table was emptied and filled again in the same moment with what the background run had ready, so the button seemed to do nothing.  
Now: The table is empty after the tap and stays empty, also after closing the window, a reload or a change of the mode. It fills again only when Predict is tapped or leagues are chosen. The tracker is not touched.  
Where: `index.html`

**#248 Meetings that all ended exactly on the line**  
Before: Such meetings were marked as FAIL, though they say nothing for or against a pick.  
Now: Fewer than two meetings that decide, also when all of them ended on the line, are never a FAIL: the last ten games decide alone.  
Where: `index.html`

**#249 NO PLAY count in the header of Tracked Picks**  
Before: The header of Tracked Picks counted the picks that had turned to NO PLAY, though the table does not show them.  
Now: The header counts live, pending, won, lost and returned picks only. The engine and the learner still know every NO PLAY.  
Where: `index.html`

**#250 The 60% are counted again whenever the line moves**  
Before: The 60% of the meetings and of the last ten games were counted only on the line of the prediction. When the line moved, the pick or the booked leg went to the new line without asking whether the 60% still hold there.  
Now: Every prediction keeps how far its line may move before the 60% break, for both sides, and it is saved with it. On every move the pick is checked at once: past that line it is NO PLAY, and it comes back when the line does. A leg is booked on another line only while the 60% hold there. A harder line that nobody has counted is not played. In Normal nothing is stopped by it.  
Where: `index.html`

**#251 A complete, correct PIN unlocks by itself**  
Before: After the PIN was typed, the Unlock button always had to be pressed.  
Now: The page unlocks by itself as soon as the complete, correct PIN is typed. The Unlock button is still there and works as before. A device learns only how LONG the PIN is, never the PIN, so the first unlock on a device is by the button. After two wrong tries by itself the length is forgotten and the button is asked for again.  
Where: `index.html`

**#252 The DQ badge in Tracked Picks and in Auto Parlay**  
Before: The badge was only in the tracker, was worked out anew by each screen, and Auto Parlay did not show it. The other three engines did not have it.  
Now: Every pick carries DQ H, M or L in Tracked Picks and in every Auto Parlay row, main and backup, with the same rule in all four engines (shared/data-quality.js): how many recent games of both sides there were to look at, and whether they met before. It is saved with the prediction.  
Where: `index.html`

**#253 A tap on the match name opens its full prediction page**  
Before: The match name in Auto Parlay and in Tracked Picks was plain text; to see the full prediction, the league and the match had to be looked up by hand.  
Now: A tap on the match name opens the match on the home page and predicts it, with the output table and everything (shared/match-open.js, the same in all four engines). A running Auto Parlay is paused first and says so. A match that has started, or is not in the list any more, is told in plain words.  
Where: `index.html`

**#254 The rule "a fix for one is a fix for all" stands in the repository**  
Before: The owner's rule stood nowhere in the repository, so every new model had to be told again.  
Now: CLAUDE.md and AGENTS.md (the same text) are read first by every model: a fix for one engine is a fix for all four, unless it is personal to that engine alone; what is locked stays locked; how work is finished.  
Where: `CLAUDE.md`

**#255 Settling a pick as soon as its market is decided**  
Before: At half-time the clock stands on HALF and the second look at the score was left out, so first-half picks waited until the third quarter. A pick whose line was already passed waited for the end of the game. In college games the first half was never sure before the final.  
Now: Tracked Picks settles a pick while the game runs, as soon as it is decided: the line is passed (OVER has won, UNDER has lost: whole game, team, half, quarter), the half or quarter is over, or overtime has begun for the second half and the last quarter. A handicap and winner bets wait for the final. Two looks at the live score a minute apart must say the same, and the second look comes just when the minute is over; only a part that has ended, with points in the next one and all part scores adding up, counts at the first look. A pick settled this way is followed to the end: when the score is taken back it is open again after two looks, and the final score checks it once more. The score so far is only shown, nothing learns from it. shared/decided.js holds the rule, the same in all four engines.  
Where: `index.html`

**#256 The backup file holds only this engine**  
Before: All engines share the phone's small storage, and the backup file took everything in it: also the unlocks and the picks of the other engines. A restore could put old copies over their picks.  
Now: The file holds only what belongs to this engine, and a restore leaves out what an older file holds of another one. Only basketball and ice hockey copy the storage as a whole; the backup of the others holds their own picks only.  
Where: `index.html`

**#257 Baseball belongs to the engines**  
Before: The rule file named four engines, so a fix could leave baseball out.  
Now: CLAUDE.md and AGENTS.md name all five engines: a fix for one is a fix for the other four.  
Where: `CLAUDE.md`

**#258 Missing players count in the prediction, by themselves**  
Before: The page asked an address of ESPN for the injuries of each team that has answered with an empty list for every team, so no missing player ever changed a prediction. The server's own lists were read once a day and only the brain used them.  
Now: Every hour the server reads ESPN's lists of missing players of the NBA and the WNBA. For each game of the next day and a half it says what the NEW absences are worth, learnt from past seasons; the page adds that to the full game, half of it to each half, and the quarters follow. Total and margin each count only while they make the app's own numbers better on later games (measured again every day by itself); a player who was out for weeks counts for nothing. The background run and the learner use the same saved points, the old share per player does not count beside them, and nothing of it is shown. Other leagues publish no list, so they are predicted as before. Not in tennis (a missing player means no match; how fresh the players are is measured there already) and not in baseball (its numbers wait for the announced starting pitchers and the real line-ups already).  
Where: `index.html`

**#259 A player ruled out later counts too**  
Before: A saved prediction was made once more only when the line moved by a point and a half or a team had played, so a player ruled out later did not change it while the line stood still.  
Now: The hourly job notes when the absences last moved the numbers of a game by a real step (half a point), a player who comes back too. The next background run makes the prediction once more, also when the line stands still. It is made once per change, not every hour. Not in tennis and baseball, which have no such list (see the note before this one).  
Where: `shared/bb-compact.js`

**#260 A late fetch of statistics no longer empties the lines**  
Before: Predict after Forget turned ready picks into NO PLAY. The lines of a game are asked for beside its statistics. When the saved statistics did not come, the fetch that followed emptied the boxes with the lines that had just arrived, and the game was worked out without one line.  
Now: The boxes are emptied once, when a match is chosen. A fetch of statistics for the same match that starts later leaves the lines alone.  
Where: `index.html`

**#261 No line is never called no play, and the ready prediction stands again**  
Before: In Auto Parlay a game without lines was called no play when only one of its markets gave another reason, and its ready prediction did not come back.  
Now: A game whose lines did not come is asked for them twice more. Without any line it is not predicted, it says no lines, and its ready prediction stands in the table again. A single market without a line keeps the answer of the ready prediction. A wrong no play stored before this fix gives way to the ready prediction too. Only basketball had this fault.  
Where: `index.html`

**#262 The background run knows the learned settings before it predicts**  
Before: The learner's file with the limits and the honest chance is asked for 15 seconds after the page has started. The page that checks saved inputs was often faster, got another grade for the same numbers and refused them, so the phone had to fetch everything itself.  
Now: The background run and its check wait for that file first. Only basketball has saved inputs that are checked on a clean page.  
Where: `index.html`

**#263 Cloudbet's line first, SportyBet asked less often**  
Before: A game asked by SportyBet's number got SportyBet's stored line, which could be 90 minutes old, though Cloudbet had one of now.  
Now: By the owner's order of 24 Dec 2026 Cloudbet's line stands before SportyBet's in all five engines, whatever number a game is asked by. The main line is the pair closest to 50/50; where Cloudbet shows no price it is the line it lists first. SportyBet's stored copy gives the games Cloudbet does not list, and for 90 minutes a market Cloudbet does not list. SportyBet is asked for one page every 30 minutes, not every 10, because it refused about every second read. Booking has its own lane and does not wait for it.  
Where: `new-worker.js`

**#264 Three markets that stand alone**  
Before: The engine did not have the winning margin of either team, either team to win all quarters, and the longest run of points.  
Now: By the owner's order of 24 Dec 2026 the server works them out every hour for all leagues. A pick needs the chance (60%; the longest run 55%) and the engine's own 60% rule in the last ten of both teams and in the meetings. All quarters: only Yes. Their rows come last in the output table and only when there is a pick; in Auto Parlay they have a table of their own. They are never a lock, a leg of the slip, in Tracked Picks or in the learners; the server keeps their record. Every day the same rule plays all stored games again. Only basketball has these markets.  
Where: `tools/specials-core.mjs`

**#265 The line for the longest run comes from Cloudbet and is not shown in the inputs**  
Before: No line was read for it.  
Now: One read of Cloudbet's list an hour gives the line of the games that have it (so far the NBA). It goes only into the pick, not into the input boxes. The other two markets need no line.  
Where: `tools/specials-job.mjs`

**#266 The debug log keeps its place and its button keeps its name**  
Before: The open log jumped to the top with every new line, and a second tap on Copy left the button on COPIED!.  
Now: The log stays where you scrolled to, and the button always goes back to Copy Log.  
Where: `index.html`

**#267 Every test runs by itself**  
Before: Some tests stood in the repository and no job ever started them.  
Now: Every test is started by a job, and a test looks for one that is forgotten.  
Where: `tests/owner-rules.test.mjs`
