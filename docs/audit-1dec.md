# Audit, 1 Dec: the live site and main

Read-only. The live site (atfamily.co.uk, Pages at b7d2c432) was walked as a guest in Playwright Chromium: iPhone 13 and 1366px desktop, throttled to Fast 3G (562 ms latency, 180 KB/s). Every role was then covered against local main with the made-up users: `tools/tree-walk.js` for each of guest, child, parent, tutor and admin (about 195k nodes each), and `tools/lib/site-browser.js` in the browser for each role to depth 2. Nothing was fixed.

## Measurements (live, guest, Fast 3G)
| Step | Time | Notes |
|---|---|---|
| First paint ("Guest" + name box) | 3.7 s DOMContentLoaded, 6.7 s until the Guest tag | |
| Network idle | 21 s | 45 requests, 3.1 MB |
| Guest › Find | instant | |
| Find › Learning | 16 s to idle | |
| Largest files | questions.json 1.34 MB (13.5 s), textbooks.json 357 KB, later.js 329 KB, first.js 249 KB, question-status.json 221 KB, specs.json 96 KB | all of them fetched on the guest's first screen |

No console errors or failed requests on any live screen walked. There was no horizontal scroll at either width. The desktop layout is the phone column.

## Top 15, ranked by harm to the owner's daily use

1. **One tap on a `*` signs you out** (sign-in, every role). Once you are signed in, the handle chip is followed by four `*` chips. The handler `sign-dot-drop` (js/find-account.js) calls `signOut_()` when `USER` is set, so one stray tap on a phone signs you out and asks for the PIN again. *Cause:* the PIN-entry dots are kept after sign-in "so a refresh keeps them", but they say nothing once you are in. *Fix:* signed in, the row is the handle alone. The dots are drawn only while the PIN is being typed.
2. **The guest's first screen downloads 3.1 MB** (speed). It takes 21 s to settle on Fast 3G while the screen shows only "Guest" and a box. The whole question library (questions.json 1.3 MB), textbooks, question-status and specs load at boot, and Learning then takes another 16 s. *Cause:* the library is fetched at boot, not when it is first asked for. *Fix:* each library file is fetched when the first answer that needs it is tapped, split per subject (the build already knows each row's subject). The boot carries only the shell and the people.
3. **Live lags main.** PR 999 (tutor card: no summary line, "every span said", no "+1") merged at 10:50. Pages reported a successful deploy of b7d2c432 at 11:51. At 12:10 the live bundle still held the `tutor-summary` words that main deleted, and live profiles still read "Teaches … at A-Level, GCSE and KS3, in Ilford." and "Wed 17:00–18:00 +1". *Cause:* not yet found. The Pages build (`node tools/build.js --fast` on the runner) produced a bundle that differs from a local `--fast` build of the same commit. Suspects are a generated file the runner reads from git rather than rebuilding, or a step that `--fast` skips. *Fix:* the Pages job ends by fetching the served `stamp.txt` and failing unless it names the deployed sha. The cause is then fixed where the diff points.
4. **Nothing walks the live site any more.** Commit 119dd200 retired the browser site-walk (`site-walk.yml` is gone). CLAUDE.md still says it walks the live site after each deploy and nightly, and issue #888 ("Site walk failed") stays open with nothing to close it. The 27 runs since were all "skipped". *Fix:* CLAUDE.md says what is true: tree-walk and css-rules in Checks, no live walk. Issue #888 is closed by the job that retired the walk. A small post-deploy check (stamp matches the sha, guest home paints, no page error) is the one live look, and it would have caught item 3.
5. **A child sees prices.** tree-walk reports 9 failures for the child: practicals cards (Red cabbage pH indicator, Elephant's toothpaste, Mentos and cola …) print `setup_cost_gbp` and `cost_per_run_gbp` in £. *Cause:* data/practicals.json money fields have no audience, so the card draws them for everyone. *Fix:* money fields get `audience` admin/tutor in kinds.json, and the card drops any field the viewer's role does not hold. A red tree-walk failure on main proves it.
6. **Settings shows a child the other roles' doors.** The child sees `Settings › Parent | Apprentice | Staff | Admin`, the tutor sees `Student | Parent | Apprentice | Admin`, and neither sees their own role. *Cause:* `settingFor` lists every role a setting card is "for" except the viewer's. *Fix:* a person's Settings holds only the cards for roles they hold. With one role there is no question at all (also see 8).
7. **A wrong PIN is a blank screen.** After four wrong digits the step draws nothing, by design ("FOUR PICKED AND NOT IN: nothing at all"). The owner or a parent who mistypes sees the keypad vanish with no word. An unknown name also goes straight to the keypad. *Fix:* a wrong PIN clears the dots, keeps the keypad and says "Wrong PIN" once, from words.json. A name no account answers to offers Make an account and nothing else (already half there: `SIGN.known === false`).
8. **One-answer questions.** These ask a question with only one answer:
   - the guest's "Guest" then "Find", before anything shows;
   - Find › Tools and Find › Venues, which re-ask with one answer;
   - "Doesn't matter" on Find's first question, which redraws the same screen;
   - Notes › (1 card) with a Skip.

   *Cause:* the finder draws a question even when it splits nothing. *Fix:* a question with one answer is answered by itself (the entropy rule already scores it 0). A guest lands on Find's first real question.
9. **Find › Learning offers internal kind names** to every role: "Answers", "Inserts", "Specification", "Levels", and "Projects" next to "Questions". These are store kinds, not things a child or parent looks for. *Cause:* `forLabel`/`kindLabel` answers come straight from kinds.json list names. *Fix:* only kinds whose audience includes the viewer and that have a card a person opens are offered. Answers and inserts belong to the question they hang on.
10. **The sign-in box text sits against the left edge.** On the live phone screen the typed name touches the box's border. The CSS (`.sign-type .sign-box`, css/130-tiles.css:225) says centred with `padding: 0`, so the box drawn on Find is not inside `.sign-type` or another rule wins. *Fix:* one box style for every text tag. css-rules fails on an input with zero inline padding inside a bordered pill.
11. **Tutor profiles repeat subjects.** Dardan's card lists "Maths GCSE … Spanish KS3" and then again "Maths KS3, SATs … Spanish SATs". George shows only "Coach" and the default week. *Cause:* the old card on live draws both the taught tags and the "can teach to" tags (PR 999 folds them, but it is not live; see 3). *Fix:* item 3 puts PR 999 live. Then re-walk.
12. **"Every day 09:00–21:00" for tutors who never gave hours** (Dardan, George, Sasha). *Cause:* an empty availability falls back to the default band and is drawn as fact. *Fix:* no stored hours, no hours line. Booking asks the tutor instead.
13. **Venue names are hand-typed** (data/settings/venues.json): "Colliers Wood Comunity Centre", "Mitcham library" in lower case, listed in row order. *Cause:* names, borough and town were typed by hand. *Fix:* the name, town and borough come from the postcode (postcodes.io / OS Open Names, a standing OK). The list is ordered by distance from the tutor's home area.
14. **Developer words can reach a person.** When the backend lags the front end, the banner reads "The backend at this URL is …, which cannot profile:save, todo:save … check the id in API against the Deployment ID in Manage deployments" (js/shell-load.js:228). Every local role walk showed it on top of every screen. *Fix:* people read "Saving is paused for a moment", and the alarm (already wired, b8cda25c) tells the owner the details.
15. **Docket chips that lead to nothing** (child, parent; issue #888): a Docket chip opens "Nothing matches all of those together." *Cause:* a chip is offered for a value no card in the current set holds. *Fix:* only offer a chip that leaves at least one card. tree-walk already fails on this for Find and should cover the Docket's own finder too.

Also noted, lower: on a profile, the "Head of Partnerships · Global Business Research (GBR) · 2025" tag overflowed in the last browser walk (#888). That walk is retired, so it is unchecked since. "Client House" is listed among public venues, which is fine as a type but reads as a place.

## Owner queue, checked against live and main
| Item | State | Evidence |
|---|---|---|
| 2 Drawing pad friction | partly | find-pad.js constants now derive from WOBBLE/FINGER; no phone test of line/loupe hit area |
| 3a "Lesson" everywhere | partly | words done (PR 831); code and kind names still mixed (session/booking in js) |
| 4 One form engine | parked | |
| 9 Single back-end handler | not started | |
| 12 SHARED block once | partly | js/core.js SHARED is generated, but still copied into the backend |
| 14 One time model | held | |
| 16 Remaining derivations | partly | Docket groups and the one-list rule done (895d48b7); venue names and opening hours hand-typed (item 13) |
| S1 Generated ids from immutable facts | partly | ids-kept CI check (c42131db) guards curriculum ids; generator ids not yet proven template+index |
| S3 answers-attached | done | in checks.yml |
| S4 id sweep | partly | curriculum ids done; lessons, places, Docket items not yet |
| T4 Settings purge | partly | Reading aloud and the rename tool are gone; Settings still asks by role (item 6) |
| Y1 No field equal to the title | not checked live (admin) | |
| Y2 One card per idea | partly | "Signing in" and "Signed in" both still in code |
| Y3 Empty card not drawn | partly | 5eda95fd/895d48b7 for photos only |
| Y4 Coming soon | not started | kinds/soon.json and the soonUnder tier still live |
| Y5 Progress labels | not started | "Not started" only in arcade.js |
| Y6 Rename every username | done | string gone |
| Y7 "Your photo is your picture" | done | string gone |
| Y8 Your manager from roles | partly | 9172f030 "role picks from roles"; not confirmed on screen |
| L1a Pad numbers derived | partly | as 2 |
| L1c Exercise sets/reps | done in code | the rest is Ledger data |
| L1e One upload shrink | not started | |
| L1f Diagrams to one unit | not started | |
| L2, L4–L12 learning content | partly / ongoing | see git log for 30 Nov–1 Dec |
| OWNER questions | open | 10 waiting on the owner, unchanged |
