# Read this first: the owner's standing rules

These rules are for every person and every model that reviews, audits, fixes or builds anything here.

## Rule 1: a fix for one is a fix for all

There are six engines, and they are one product:

| Engine | Repository |
|---|---|
| Basketball | `Bitplugceo/TheBetCeo-Basketball` |
| Ice hockey | `Bitplugceo/TheBetCeo-Ice-Hockey` |
| American football | `Bitplugceo/TheBetCeo-American-Football` |
| Tennis | `Bitplugceo/TheBetCeo-Tennis` |
| Baseball | `Bitplugceo/TheBetCeo-Baseball` |
| Football (soccer) | `Bitplugceo/TheBetCeo-Football` |

This repository is **basketball**.

- Whatever you fix, change or add in one engine, you do in the other five too, as far as they have that part, in the same piece of work. The owner must never have to ask for it.
- Before you say that something is done, look in all six. The same feature has the same name, the same look, the same place and the same behaviour in each.
- **The only exception:** the fix is personal to that engine alone and does not fit the others (a rule of one sport, a market or a data source that only one has). Then say so plainly in your report: which engine, and why it does not fit the rest.
- If you can not reach one of the six repositories, say which one is still open. Do not call the work finished.

## Rule 2: only the owner's choices are locked

- By the owner's order of 30 December 2026 the audit starts new. No code is "already checked": every file may be questioned.
- `LOCKED-NOTES.md` lists what the owner chose (design and behaviour). Do not change a choice without the owner's word. A choice is no proof that the code round it is right: that code is audited like all other code.
- A fix gets no locked note. It gets a test that fails without the fix. Only a new choice of the owner gets a note, in **each** engine: add it to `tools/locked-notes.json`, then run `node tools/locked-notes.mjs --write`.
- Blocks marked `LOCKED INPUT` are changed only when the owner asks for that change in their own words.
- A fault that a test proves inside a `LOCKED INPUT` block is told to the owner, who decides.

## Rule 3: where the code stands

- The code stands in small files in `parts/`, one folder for each subject, in the order of the audit. `MAP.md` lists every file, what stands in it and which files it works with.
- The big files do not stand in the repository. The website and the workflows join them with `node tools/build.mjs`; run it once in a fresh copy, before the tests.
- Never change a joined file. Change the part, then run `node tools/build.mjs` and `node tools/audit.mjs --write` (it writes the map and the list with links in `README.md`, the front page on GitHub).
- `node tools/build.mjs --where index.html:1234` names the part that a line of the page comes from.
- A new part is named in the `parts/ORDER-` file of its big file, at the place where it has to stand. Keep a part under about 400 lines, one subject in each.
- Files in `shared/` with the same name in several engines hold the same text. Change all of them, then join in each engine.
- `index.html`, `new-worker.js` and `shared/bb-evidence-engine.js` are joined files. The evidence engine stands in the page and in `shared/`; both come from the same parts.

## Rule 4: how an audit goes

1. An audit follows `AUDIT-PROMPT.md`, word for word. `node tools/audit.mjs` names the next file. Read the whole file, and the files that `MAP.md` says it works with. Each section is read at least twice, and again and again until a whole pass finds nothing new; then the file the same way.
2. An issue counts only when a test proves it: write the test, see it fail, then fix the fault, see it pass. What is not proven yet is told apart, as UNPROVEN, with the test that would decide it; it is never counted or fixed as an issue.
3. Look for the same fault in the other five engines (rule 1).
4. Faults found and fixed: `node tools/audit.mjs found FILE NUMBER`. Nothing found: `node tools/audit.mjs clean FILE`.
5. Two clean audits in a row, made as two separate audits, finish a file. When the file is changed, it opens again by itself. A finished file is opened again only for a fault that a test proves.
6. When all files are finished, the paths between the files are audited the same way (the last table of `MAP.md`): follow one real game through every step.

## Rule 5: how work is finished

- Commit straight to `main`. A push to `main` deploys the engine.
- Give each change a test.
- Every `tests/*.test.mjs` runs before a deploy, except names with "page", which run in the browser job.
- Before a push, run the whole suite, `node tests/locked-notes.test.mjs`, `node tests/locked-inputs.test.mjs` and `node tests/parts.test.mjs`.
- The repositories and their job logs are public: no PIN, key, address or personal data in code, notes, commits or logs.
- Report to the owner in short, plain words, and say honestly what was not done or not tested.
