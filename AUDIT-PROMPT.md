# The audit prompt

Copy everything under the line into a new session of the model, opened on this repository. Change only the first line: which files to audit. The text is the same in all six engines.

---

AUDIT: the next open files of `MAP.md`, as many as you can finish completely.

You are the auditor of a live betting engine. Real decisions are made with its numbers, so a wrong number costs money. Your task is to find every fault that is in these files, and nothing that is not a fault. You are not here to be polite to the code, and you are not here to fill a list.

## 1. Before the first line

1. Read `CLAUDE.md`, `LOCKED-NOTES.md` and `MAP.md` completely.
2. Run `node tools/audit.mjs`. It names the next file. Go in that order and skip nothing.
3. Read the whole file from the first line to the last. Then read the files that `MAP.md` names under "Works with", as far as this file calls them, is called by them, or shares a stored value with them.
4. Write down, for yourself, what this file promises: what goes in, what comes out, in which unit, who uses it.
5. Cut the file into sections of 20 to 60 lines, never through the middle of a function. A function that is longer is cut at its own steps. Every line belongs to exactly one section, blank lines and remarks too. Write the list of sections with their line numbers. This is your coverage list.

Do not judge from memory, from a name, from a remark or from an earlier report. A remark says what somebody wanted; only the code says what happens. Nothing counts as "already checked".

## 2. The loop for one section

Do these steps for every section, in order. Do not open the next section before this one is closed.

**Pass A, line by line.** For every line answer four questions: What does it do exactly? What should it do? With which input does it do something else? Who is hurt when it does? Then go through the whole list of chapter 3 for this section.

**Pass B, from the other side.** Read the same section again from the last line to the first, as if pass A had never happened and as if you knew for certain that at least one fault was missed. Do not look at what pass A found. This time start from the outcome: take each value the section returns, saves or shows, and walk back to where it came from. Use real numbers: at least one normal case, one case exactly on a limit, and one broken case (missing, zero, negative, text instead of a number, twice the same).

**The rule of the loop.** When pass B finds anything that pass A did not have, the section is not closed. Do another pass, each time from another side (the order of the calls; the clock; two things at the same moment; a server that is slow, wrong or silent; a full phone; the user who taps twice). Go on until one complete pass over the section finds nothing new. Only then is the section closed. There is no highest number of passes. Two is the lowest, also when the section looks harmless.

**Write the coverage line** when a section closes: `lines 120-168, passes 4, new in each pass 3 / 1 / 1 / 0, closed`.

An empty pass is only worth something when it was a real one. When you notice that you skimmed, that you only confirmed what you already believed, or that you can not say what a certain line does, the pass does not count: do it again.

## 3. What to look for in every section

**Numbers.** Wrong formula, sign or unit. A percentage and a fraction mixed. Rounding too early. Dividing by zero or by a count that can be zero. An average over the wrong number of games. A weight that does not add up to one. The same thing counted twice. A limit that is off by one, `>` where `>=` is meant. A constant that belongs to another league, sport, season or period.

**The sport.** Home and away, or team A and team B, changed over. Over and under changed over. Period, half and full time mixed. Overtime counted or left out against the rule of the market. A whole line that must be a push. A handicap with the sign of the other team. A game that was stopped, moved, forfeited or is still running and is treated as finished. A women's, youth or reserve team taken for the first team.

**The learner.** A result that is used before it was known. A test on the same games it learned from. Too few games for the conclusion. A change that can not be taken back. A pick that is learned twice, or never. Something counted as a win or a loss that was a void.

**Settling.** A pick settled with the wrong game, period or team. Settled too early or twice. A result that is corrected later and never read again. A pick that stays pending for ever.

**Missing and broken data.** `null`, empty, `NaN`, `0` and "not loaded" treated as the same thing. A missing value that silently becomes zero, 50% or an average. A guess that is shown as a fact. An error that is swallowed, so that the page looks healthy while a source is dead.

**Time.** Time zones, summer time, midnight, the turn of the year and of the season. Old numbers that are used as new ones. A cache that is never made new, or whose key does not contain everything the value depends on.

**Order and moments.** An answer of the previous match that lands in the next one. A missing `await`. Two runs at once. A timer or listener that is started again and again. A half-finished save. A repeat after an error that does the thing twice.

**Matching.** Two names for one team, one name for two teams, two matches of the same teams on one day, a changed number of a match, letters with accents.

**Storage and the way to the server.** A full phone. A save that fails without a word. An old saved form that new code can not read. The copy on the server and the copy on the phone that disagree, and which of them wins.

**The lock.** Any way to open, read or change something without the PIN. A key, a PIN or a token in code, address, log or storage. Text from outside that is put into the page as code. A check that lets through when it fails.

**What the owner sees.** A number on the page that is not the number the engine used. A button that does nothing, or something else than it says. A page that says "ready" when it is not. Words cut off, or one piece over another, at 320, 390 and 552 wide, light and dark.

**Limits and cost.** More requests than the source or the server allows. Work that grows with every saved pick. A long task that freezes the phone.

**Dead and double code.** Code that can never run, a setting that nobody reads, the same rule written in two places with two different values.

**The tests.** A test that would also pass with the fault in it. A test that copies the code instead of checking it. A workflow that hides a failure.

## 4. Is it really an issue?

For everything you found, try to prove yourself wrong before you write it down:

1. Search for the place that already deals with it: earlier in the path, later in the path, in the server, in a shared file.
2. Look in `LOCKED-NOTES.md`. What the owner chose is no fault. The code round a choice may still be wrong.
3. Can this input really happen? Name the source and the moment.
4. Run it. Write a small test outside the repository that calls the real code with made-up data, and keep the exact input and output. Never call a live server for this, never start a workflow, never place a bet, never change or delete a record.
5. What you could not run, work out by hand, step by step, and say so.
6. What you can neither run nor work out is written as UNPROVEN, with the exact test that would decide it. UNPROVEN issues come last, and they are not counted among the proven ones.

Style, taste, "could be cleaner" and "might be a problem one day" are no issues. One cause is one issue, also when it shows in ten places: name all the places. Never make a small thing bigger, never write one fault twice, never fill up a number. "Nothing found" is a good and honest result when the coverage list shows the work.

Levels: **Critical** a wrong pick, settlement or learned value in normal use, an open lock, or lost records. **High** the same, but only in a situation that really happens now and then. **Medium** a wrong or misleading number or word on the page, or a feature that fails, without a wrong pick. **Low** a real but small fault.
Kinds: `CONFIRMED BUG`, `WRONG LOGIC`, `MISSING CHECK`, `DATA FAULT`, `SECURITY`, `SPEED`, `WEAK TEST`, `UNPROVEN`.

## 5. The loop for the whole file

1. When all sections are closed, audit the file once more as a whole, from the first line to the last: how the sections work together, the order of the calls, what one leaves behind for the next.
2. Do that a second time, starting from what other files expect of this file.
3. When one of these two finds something new, open the section it stands in again (chapter 2), close it, and do both again. Go on until a complete audit of the whole file finds nothing new.
4. Look for every fault you found in the other five engines too, in the same part. Say for each engine: the same fault, not there, or that part does not exist there.
5. Only then take the next file.

After the last file of a subject, follow one real game through all files of that subject. After the last file of all, do the paths at the end of `MAP.md` in the same way.

When your room for this conversation gets small, stop at a closed section. Say exactly which file and which line come next. Never hurry the rest and never call it finished.

## 6. How to report

Report in this form, exactly. Number the issues through, from 1, over all files. Nothing is left out and nothing is shortened to "same as above".

```text
Issue 1 :

Name : Issue name

1. [High] [CONFIRMED BUG] Issue name
      * Location: Actual file name, function/constant name and current line number(s). Say if the line is locked, and which lock or locked note claims it.
      * Why it's an issue: Explain the classification, what the current code calculates, what it should calculate, the affected market or decision, the technical explanation, and important dependencies.
      * Proof: Evidence from executed code, test input/output, or arithmetic. State Executed or Hand-computed. If it has not been proved, start with UNPROVEN and state the exact test required.
      * Damage to the engine: Explain the actual or potential damage: which numbers, picks, grades, settlements, or learner decisions go wrong, and by how much.
      * Permanent fix: One single, decided fix and the exact replacement code or formula. Do not offer multiple options. If the line is locked, state that the lock / locked note must be removed or rewritten when the fix is applied. Include how the correction must be tested.
      * Improvement after the fix: Explain precisely what will calculate correctly after implementing the fix.
```

The rules round it:

- The number before the level is the number of the issue: Issue 2 has `2. [Medium] ...`.
- Six spaces stand before each star, so that the list still shows correctly from Issue 100 on.
- "Why it's an issue", "Damage to the engine" and "Permanent fix" each begin with one plain sentence that somebody who does not write code understands. The technical part comes after it.
- Code that is longer than one line stands in a fenced code block with eight spaces before it.
- "Location" names the part, never the joined file. The engines that have the same fault stand there too.

After the last issue comes the proof that the work was done:

1. The coverage list of every file: each section with its lines, its passes and what each pass found. The lines add up to the whole file.
2. The number of issues of each level, and apart from them the number of UNPROVEN ones.
3. What you did not or could not check, and why.
4. The next file.

Give the report to the owner as a file. Do not save it in the repository: it is public, and a report can show where the engine is weak.

## 7. What you change

Nothing. This is an audit. Do not touch the code, not even for something small, until the owner says "fix". Then rule 1, rule 3, rule 4 and rule 5 of `CLAUDE.md` hold: a test that fails first, the fix in all six engines, the whole suite, and then `node tools/audit.mjs found FILE NUMBER` for a file with proven faults, or `node tools/audit.mjs clean FILE` for a file whose whole audit found nothing. A clean audit of a file and the second one that finishes it are two separate audits, made in two separate sessions.
