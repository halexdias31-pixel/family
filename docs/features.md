# Features (owner workshop, 6 Dec 2026)

To build after the refactor converges. One rule over all of them: **one way fits all** — everything is an item on a Docket, chosen by the Finder, drawn by the one row and card, saved by the one save. Nothing hand-typed or arbitrary that can be derived. See also `docs/print-post.md`.

## Learning
- **Learning web.** One premise (sequences of numbers); everything else derived from it, geometry through coordinates. No manual or arbitrary step after the first source of truth. Curricula are views of the web; progression is derived; questions are generated from each node's definition at chosen depth.
- **Exam-board inserts and formula sheets** are not stored separately: each paper's insert is the set of web nodes its questions need, drawn from the web.
- **Past papers and other publishers** (boards, Corbettmaths 5-a-day, worksheets): one repeatable importer (`tools/paper-parse.js`, generalised so a source is data) reads the PDFs; no hand entry. Mark schemes through the same parser.
- **One way to answer.** Every question, whatever its source, is answered and marked through the same answer path (typed, chosen, drawn, worked), so new sources need no new answer code.
- **Graded difficulty, diagrams, missing figures** come from the same importer and web.
- **Progress (students).** Which papers, worksheets and questions they have done, and an estimated grade from their marks by topic against grade boundaries.
- **Speed reader.** A way to view any text item (one word at a time in a fixed spot), next to read-aloud.

## Students at home (owner, 7 Dec)
- Students sign in with a handle and PIN, like the owner.
- Learn is not limited by level: every item is there and students filter it themselves in the Finder.
- A wrong answer can be tried again; each attempt is kept.
- Nobody is notified when a student finishes something at home; the owner sees it at the next lesson.
- Only the owner sets work; parents cannot.
- A lesson's work is picked live from the Finder during the lesson, not set beforehand.
- Students simply use the Finder and do questions, as now. Nothing to launch, nothing to change.
- Parents see none of it: no notes, no scores.
- Homework has a due date the owner sets.
- The Docket sorts like Google Tasks: the viewer picks the sort order; nothing is arbitrary.
- Year groups come from the people data; never ask the owner.

## Chess (owner, 7 Dec)
- Two people in the same room, on one device. Reuse the old chess from the attic.
- It is a task that is never done (an open-ended exception to the done model).

## E-ink (owner, 7 Dec)
- A Waveshare screen; reuse the earlier e-ink code.
- Refreshes every 15 minutes.
- Shows whatever the owner syncs it to on the site: a Finder selection, top of the list.

## Icons (owner, 7 Dec)
- Bring back the Eastern Orthodox icons from the old site.

## Not now
- Firebase / database switch: not now.

## Docket
- **Homework.** A tutor sets any item or Finder selection on a student's Docket with a due date; the student and their parents see it; replies are a thread under that task (like an email chain); overdue homework stays at the top of the student's Docket; answers are marked on the site.
- **Messages are tasks with replies** (owner, 7 Dec: always under a task, no separate inbox). Any item can carry a thread; a message is a task addressed to someone, with its history underneath, like an email chain. Parents see threads involving their child.
- **AI assistant** is messaged the same way: a thread with the AI, which replies.
- **Posts and comments** (the social side) are items others can see, with a thread underneath; a feed is a Finder view of them.
- **Clubs and teams** are a shared Docket: one item with members; what is put on it shows on every member's Docket; its thread is the group chat.
- **Video calls inside items.** An online lesson or a club item carries its own call (embedded, e.g. Jitsi or Daily); several people can join (the Discord idea). Calls only inside lessons or clubs a parent can see; no recording without consent.
- **Gmail sync.** Useful emails become Docket items (e.g. a class link, a statement, homework submitted).
- **Notifications.** The Home Screen app pings before timed Docket items (reminders, alarm-like pings); a full alarm stays with the phone's Clock app.
- **E-ink screen.** Shows what its owner chooses (owner, 7 Dec: start with the top 5 Docket tasks, refreshed every few minutes; or a question to practise) and stays in sync.
- **Run by voice, without AI (owner, 7 Dec).** Siri through Apple Shortcuts: "what's next", "add task ...", "mark ... done", "read me today's reading". Each Docket action (list what is due now or today, add, complete, read an item's body) is one simple, documented, authenticated backend call (HTTP and JSON), with a per-person token that works without an interactive PIN. Not built yet; nothing in the task model may block it.
- Dropped: calendar view, Google Tasks, Google Keep.

## Media
- **One media item.** Music, audio, video and reels are items with a file; one player plays them all; a feed is a Finder view.

## Info dump (and Drive) — for now (owner, 7 Dec) just one Docket task you dump text into; the rest later
- Version 1: drop anything in (text, notes, files). Text is kept as text; files (PDFs and others) go to the person's own folder in the owner's Google Drive. Sorting, summarising and reformatting come later (uni, organisations, tax, car).

## Tools
- **Games** — chess first (owner, 7 Dec: play a student or the computer; each game is a task). Then (bring back the ones removed on 26 Nov): chess; word and party games (Imposter, Charades); quick arcade games (Flappy-Bird style, Times-Tables-style maths); emulators where players load their own game files; racer roads built from the player's real hometown or location.
- **Room organiser.** From photos and 3D scans (Matterport-style). Details later.

## Business
- **Print and post** — `docs/print-post.md` (Lulu Print API). For now (owner, 7 Dec): any Finder selection can be ordered; no payments; every order needs the owner's approval, then it is sent and the owner pays.
- **Shop items from Amazon** (e.g. lab kit). Amazon has no simple ordering API for this; start with Amazon Associates links on the item (the parent buys on Amazon; the site earns a commission).
- **Lego trade-in** (owner, 7 Dec: a child hands over a set; the owner evaluates it). The set is checked in batches: tip a batch into a clear plastic box, spread evenly, photo, shake, photo again (several photos per batch), empty, next batch, until done (e.g. five batches). Kit (owner, 7 Dec): phone on a fixed stand, white backing with even light, a printed ruler/calibration card in every shot, and a kitchen scale for each batch; batches of at most about 100 pieces, about five photos per batch with a shake between. Recognition is plain code (no trained model): each piece's colour, outline, size and studs are matched against only that set's known parts (Rebrickable inventory), and batch weights cross-check the totals. From all batch photos code counts the pieces against the set's known inventory to give a percentage complete; minifigures are checked for authenticity against the catalogue. Weighing against the set's known weight is a cheap cross-check.

## Platform
- **Database move** (e.g. Cloudflare) after the refactor, for sub-second loads.

## Sources the owner has given (8 Dec)
Each becomes one automatic source (one settings entry), never a one-off script.
- KS2 SATs, maths and English, all years: https://www.satspapersguide.co.uk/ks2-year-6-sats/ks2-year-6-sats-papers/
- KS1 SATs, all years: https://www.satspapers.org.uk/Page.aspx?TId=4
- KS4 (GCSE) past papers: https://www.medlyai.com/uk/past-papers (owner reports permission from Medly)
- 1st Class Maths, Edexcel: https://www.1stclassmaths.com/edexcelrevision (owner reports permission)
- 1st Class Maths, AQA: https://www.1stclassmaths.com/aqarevision (owner reports permission)
- Corbettmaths, all topics: https://corbettmaths.com/contents/ (owner reports permission)
- gov.uk STA past test materials (2024 onwards; Open Government Licence)
