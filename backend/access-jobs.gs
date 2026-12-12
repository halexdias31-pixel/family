/* ---------- THE SHEET CATCHES UP WITH THE CODE, BY ITSELF § */
const MIGRATIONS = [
  /* THE SITE'S SETTINGS ARE A TASK (owner, 11 Dec: no account is special): one ordinary task made by the owner's account; whoever it is shared with holds the site's settings (backup first). */
  { id: 'site-task-12dec', proof: () => proofSiteTask_(), backups: ['backup_site_task_12dec'], retry: true,
    what: 'the site\'s settings made one ordinary task (made by the owner\'s account, found this once by its address); whoever it is shared with holds the site\'s settings, so no account is special (the owner\'s person row backed up whole first)',
    change: () => siteTaskJob_() },
  /* A BOOKING IS A TASK (owner, 10 Dec: booking a lesson is adding a task; its money open to everyone on it): every booking row written as a task with activity booking, the same id (backup first, the receipts too). */
  { id: 'booking-task-10dec', proof: () => proofBookingTask_(), backups: ['backup_booking_task_10dec'], retry: true,
    what: 'every booking written as a task with activity booking, its job_id kept as its id so every receipt and task naming it still finds it, its money and fields kept, seen by its made_by and shared_with (the one who booked it, its hosts and everyone booked on it); each old cell and every receipt kept in the backup first, then the count and the money proven the same',
    change: () => bookingTaskJob_() },
  /* THE OLD LIBRARY TABS ARCHIVED (owner, 10 Dec): lib_content, lib_practicals and lib_inserts, read by nothing since their rows moved to things, each renamed whole as its backup. */
  { id: 'lib-tabs-archive-10dec', proof: () => proofLibTabsArchive_(), backups: Object.keys(LIB_TABS_ARCHIVE_).map(libTabArchiveName_), retry: true,
    what: 'the old library tabs lib_content, lib_practicals and lib_inserts, read by no code since their rows moved to things (each move proven), each renamed whole as backup_<tab>_10dec (then expiring as every backup does)',
    run: () => libTabsArchiveRun_() },
  /* A PLACE IS A PERSON ROW (owner, 10 Dec: a place is an account no one signs into): every things row of kind place written as kind person, the same id and values (backup first). */
  { id: 'place-person-10dec', proof: () => proofPlacePerson_(), backups: ['backup_place_person_10dec'], retry: true,
    what: 'every things row of kind place written as kind person with the same id (so every lesson\'s place is still found), its name, details and owner kept (its owner now in the person\'s shared with); each old cell backed up first',
    change: () => placePersonJob_() },
  /* EVERY ACCOUNT IS THE OWNER'S MAKING (owner, 9 Dec: no roles; made_by decides who changes a row): person rows with none given the owner's account (backup first). */
  { id: 'people-made-by-10dec', proof: () => proofPeopleMadeBy_(), backups: ['backup_people_made_by_10dec'], retry: true,
    what: 'every person row with no made_by given the owner\'s account, so only he changes who is listed (each old fields cell backed up first)',
    change: () => peopleMadeByJob_() },
  /* THE TEXTBOOKS' PRIVATE HALF INTO THINGS (owner, 9 Dec; step 3a): each lib_content row one things row of kind task with activity content (backup first). */
  { id: 'content-things-10dec', proof: () => proofContentThings_(), backups: ['backup_content_things_10dec'], retry: true,
    what: 'every row of the lib_content tab (a textbook chapter\'s words) written as one things row of kind task with activity content, read by the library from now on; each row kept whole in the backup first; the tab left as it was',
    change: () => contentThingsJob_() },
  /* FOOD AND EXERCISE ARE NOTES (owner, 10 Dec: no picking engine): each food and exercise group one repeating task of the owner's whose notes list its rows; the rotating lines replaced (the same ids, so ticks keep); the rows deleted (backup first). */
  { id: 'food-notes-10dec', proof: () => proofFoodNotes_(), backups: ['backup_food_notes_10dec'], retry: true,
    what: 'each food group and each exercise group made one ordinary repeating task of the owner\'s (food every 8 hours from 00:00) whose notes list every food (approximate price, fast days, how long it keeps) or exercise of that group; his Food and Exercise lines replaced by them with the same ids, so every tick keeps; then every food and exercise row deleted (each row and his Docket backed up whole first)',
    change: () => foodNotesJob_() },
  /* THE PRACTICALS' PRIVATE HALF INTO THINGS (owner, 9 Dec; step 3a): each lib_practicals row one things row of kind task with activity practical (backup first). */
  { id: 'practicals-things-10dec', proof: () => proofPracticalsThings_(), backups: ['backup_practicals_things_10dec'], retry: true,
    what: 'every row of the lib_practicals tab (a practical\'s aim, method and safety) written as one things row of kind task with activity practical, read by the library from now on; each row kept whole in the backup first; the tab left as it was',
    change: () => practicalsThingsJob_() },
  /* THE INSERTS' PRIVATE HALF INTO THINGS (owner, 9 Dec; step 3a): each lib_inserts row one things row of kind task with activity insert (backup first). */
  { id: 'inserts-things-9dec', proof: () => proofInsertsThings_(), backups: ['backup_inserts_things_9dec'], retry: true,
    what: 'every row of the lib_inserts tab (a reading booklet\'s text) written as one things row of kind task with activity insert, read by the library from now on; each row kept whole in the backup first; the tab left as it was',
    change: () => insertsThingsJob_() },
  /* READING PLANS ARE ROWS (owner, 9 Dec: his special lists become ordinary tasks with details): each person's plans written as rows of kind reading, each reading task an ordinary task selecting them by ticks; tracks and plans gone (backup first). */
  { id: 'reading-rows-9dec', proof: () => proofReadingRows_(), backups: ['backup_reading_rows_9dec'], retry: true,
    what: 'each person\'s reading plans written as rows of kind reading (plan, n, chapters, name), each reading task made one ordinary task per plan selecting its rows by ticks (the same ids, so every tick keeps), `tracks` and `plans` removed (backup first)',
    change: () => readingRowsJob_() },
  /* RELATIONS' OLD ROWS ARCHIVED (owner, 9 Dec: no roles, no relationships): every family_link, report and application row cut, backup first. */
  { id: 'rel-gone-9dec', proof: () => proofRelGone_(), backups: ['backup_rel_gone_9dec'], retry: true,
    what: 'every family_link, report and application row (and its ~moved marker) cut, each kept whole in the backup first',
    change: () => relGoneJob_() },
  /* MADE BY ON EVERY ROW THE OWNER CREATED (owner, 9 Dec: one made_by and shared_with for every stored kind): bookings, records, settings, lessons, places, tasks and facts with none given the owner's account (backup first). */
  /* THE SAME, WRITTEN THROUGH THE STORE (made-by-owner-9dec failed live: a things row has no made_by column). */
  { id: 'made-by-owner2-9dec', proof: () => proofMadeByOwner_(), backups: ['backup_made_by_owner2_9dec'], retry: true,
    what: 'every booking, record, setting, lesson, place, task and fact row with no made_by given the owner\'s account, written through the store (each old value backed up first)',
    change: () => madeByOwnerJob_() },
  { id: 'made-by-owner-9dec', proof: () => proofMadeByOwner_(), backups: ['backup_made_by_owner_9dec'], retry: true,
    what: 'every booking, record, setting, lesson, place, task and fact row with no made_by given the owner\'s account (each old value backed up first)',
    change: () => madeByOwnerJob_() },
  /* THE LESSON ROW IS THE ONLY TRUTH (owner, 9 Dec): each person's old `lessons` copy backed up whole, then cut; every lesson list on the site the same before and after, only dates past a lesson's end gone. */
  { id: 'person-lessons-gone-9dec', proof: () => proofPersonLessons_(), backups: ['backup_person_lessons_9dec'], retry: true,
    what: 'each person\'s old `lessons` copy (a stale copy of the lesson rows) cut, each kept whole in the backup first; refused unless every lesson list on the site reads the same after, only dates past a lesson\'s own end gone',
    change: () => personLessonsJob_() },
  /* AN OCCURRENCE'S OUTCOME IS WHAT WAS TYPED IN ITS ONE PILL (owner, 9 Dec): each lesson's old cancelledBy, credit and came written as its tutor's entry on its occurrence in the one attempt store, then cut (backup first); then the owner's first entries. */
  { id: 'outcomes-9dec', proof: () => proofOutcomes_(), backups: ['backup_outcomes_9dec'], retry: true,
    what: 'each lesson\'s old cancelledBy, credit and came written as its tutor\'s entry (an outcome or a note) on its occurrence, read back, then cut (each lesson row backed up whole first); then the owner\'s first two entries (a late cancel, a note), each once',
    run: () => outcomesRun_() },
  /* REPLIES INTO THE ONE PILL (owner, 9 Dec): each old reply line written as an entry (an attempt, `said`) in the one store, then the replies field cut (backup first). */
  { id: 'replies-entries-9dec', proof: () => proofRepliesEntries_(), backups: ['backup_replies_entries_9dec'], retry: true,
    what: 'each old reply on a Docket item or a shared task written as an entry of the one pill (an attempt, verdict said), read back, then the replies field cut (each row backed up whole first)',
    change: () => repliesEntriesJob_() },
  /* PROFILES SHARED BEFORE ROLES GO (owner, 9 Dec): each person's `shared_with` given the owner's account, their family links and their lessons' tutors, so no needed profile disappears when only sharing opens it (backup first). */
  /* THE SAME, AGAIN, WITH THE OWNER'S ACCOUNT FOUND ON ITS TUTOR ROW (9 Dec: the first run missed it, so the owner was not given profiles outside his lessons). */
  /* THE OWNER BY ADDRESS (9 Dec: profile-share-owner-9dec found nobody: isOwner_'s rank test fails on the owner's tutor row). */
  /* THE OWNER, KIND-AGNOSTIC (9 Dec: owner2 timed out live; the owner's account is a tutor row): by address or role word on any people row. */
  { id: 'profile-share-owner3-9dec', proof: () => proofProfileShare_(), backups: ['backup_profile_share_owner3_9dec'], retry: true,
    what: 'each person\'s profile also shared with the owner\'s account (found by address or its owner role word on any people row); nobody taken off (each old value backed up first)',
    change: () => profileShareJob_() },
  { id: 'profile-share-owner2-9dec', proof: () => proofProfileShare_(), backups: ['backup_profile_share_owner2_9dec'], retry: true,
    what: 'each person\'s profile also shared with the owner\'s account, found by its address; nobody taken off (each old value backed up first)',
    change: () => profileShareJob_() },
  { id: 'profile-share-owner-9dec', proof: () => proofProfileShare_(), backups: ['backup_profile_share_owner_9dec'], retry: true,
    what: 'each person\'s profile also shared with the owner\'s account where the first run missed it; nobody taken off (each old value backed up first)',
    change: () => profileShareJob_() },
  { id: 'profile-share-9dec', proof: () => proofProfileShare_(), backups: ['backup_profile_share_9dec'], retry: true,
    what: 'each person\'s profile shared (`shared_with`) with the owner\'s account, the other end of each of their family links, and the tutor of each lesson they learn in or pay for; nobody taken off (each old value backed up first)',
    change: () => profileShareJob_() },
  /* OLD RECORDS OF REMOVED FEATURES ARCHIVED (owner, 9 Dec): receipts, posts, products (the avatar shop) and their markers, the old AI settings, and each person's xp, credits, high scores and avatar fields (backup first). */
  { id: 'old-gone-9dec', proof: () => proofOldGone_(), backups: ['backup_old_gone_9dec'], retry: true,
    what: 'every receipt, post and product row (and its ~moved marker), the old AI settings, and each person\'s xp, credits, high_score_* and avatar fields cut, each kept whole in the backup first',
    change: () => oldGoneJob_() },
  /* ONE WAY TO STORE DONE (owner, 9 Dec): each shared task's `done` and each Docket item's old done/doneOn written as its attempt row (the one store), then cut (backup first). */
  { id: 'done-one-9dec', proof: () => proofDoneOne_(), backups: ['backup_done_one_9dec'], retry: true,
    what: 'each old done (a Docket item\'s done/doneOn, a shared task\'s done time) written as an attempt row of its person at its occurrence, read back, then the old field cut (each row backed up whole first)',
    change: () => doneOneJob_() },
  /* ONE WHEN (owner, 9 Dec: a task's due date and a lesson's time are the same field): every Docket item and lesson's `start`, `dates`, `date` and `due` written as `when`, each only when no time is lost and it reads the same (backup first). */
  { id: 'when-one-9dec', proof: () => proofWhenOne_(), backups: ['backup_when_one_9dec'], retry: true,
    what: 'every person\'s Docket items and every lesson: their time (`start`, `dates`, `date`, `due`) written as the one field `when`, each only when no time is lost and it reads the same; any other left as it was (each row backed up whole first)',
    change: () => whenOneJob_() },
  /* SIGN-IN'S SCRIPT PROPERTIES (owner, 8 Dec): expired and excess sessions and expired PIN resets deleted (counts only; no backup: a session is no Ledger data). */
  { id: 'auth-sessions-8dec', proof: () => proofAuthTidy_(), backups: [], retry: true,
    what: 'every expired sign-in session deleted, each account kept to its newest three, and every expired PIN reset deleted (counts said, never a value)',
    run: () => authTidyRun_() },
  /* AUTH_SECRET ROTATED (owner, 8 Dec): a fresh value of the same shape; the peppers never touched. */
  { id: 'auth-secret-8dec', proof: () => proofAuthSecret_(), backups: [], retry: true,
    what: 'the AUTH_SECRET script property given a fresh random value once (PIN_PEPPER and AUTH_PEPPER untouched)',
    run: () => authSecretRun_() },
  /* LULU SANDBOX (owner, 8 Dec): LULU_API set to the sandbox when unset; the client key and secret are the owner's to paste. */
  { id: 'lulu-api-8dec', proof: () => proofLuluApi_(), backups: [], retry: true,
    what: 'the LULU_API script property set to the Lulu sandbox when unset (the client key and secret left to the owner)',
    run: () => luluApiRun_() },
  /* `runs` -> `lasts` FOR EVERYONE (7 Dec): every person's Docket, as lasts-7dec did the owner's (backup first). */
  { id: 'lasts-all-7dec', proof: () => proofLastsAll_(), backups: ['backup_lasts_all_7dec'], retry: true,
    what: 'every person\'s Docket items: `runs` named `lasts`, the same number (each person\'s row backed up first)',
    change: () => fieldsAllJob_(lastsPure_) },
  /* `time` -> `at` FOR EVERYONE (7 Dec): every person's Docket, as at-7dec did the owner's (backup first). */
  { id: 'at-all-7dec', proof: () => proofAtAll_(), backups: ['backup_at_all_7dec'], retry: true,
    what: 'every person\'s Docket items: `time` named `at`, the same HH:MM (each person\'s row backed up first)',
    change: () => fieldsAllJob_(atPure_) },
  /* DRAFTS INTO THE ONE ATTEMPT RECORD (refactor 3h, 7 Dec): the old answer drafts, written and read by nothing, kept whole in a backup and cut. */
  { id: 'answers-gone-7dec', proof: () => proofAnswersGone_(), backups: ['backup_answers_gone_7dec'], retry: true,
    what: 'the old answer drafts (kind answer, once the answers tab), written and read by no page, each kept whole in the backup and cut; answers live in the attempt record (backup first)',
    change: () => answersGoneJob_() },
  /* QUALIFICATIONS AS FACTS ON THE PERSON (7 Dec): each qualifications row a facts row of its person, in order, the old row cut; each list the same (backup first). */
  { id: 'quals-facts-7dec', proof: () => proofQualsFacts_(), backups: ['backup_quals_facts_7dec'], retry: true,
    what: 'each qualifications row written as a fact on its person (what: qualification), in order, then cut; every person\'s qualifications list reads the same (backup first)',
    change: () => qualsFactsJob_() },
  /* THE ITEMS TAB ARCHIVED (7 Dec): renamed whole as a backup once every things-<kind> move is proven; read by no code. */
  { id: 'items-archive-7dec', proof: () => proofItemsArchive_(), backups: [ITEMS_ARCHIVE_], retry: true,
    what: 'the items tab, read by no code since every kind moved to things, renamed whole as backup_items_archive_7dec (it then expires as every backup does)',
    run: () => itemsArchiveRun_() },
  /* LESSON + AGREEMENT -> ONE LESSON (7 Dec): each lesson's agreement written into it as its money, the agreement row cut; each lesson reading the same (backup first). */
  { id: 'lesson-money-7dec', proof: () => proofLessonMoney_(), backups: ['backup_lesson_money_7dec'], retry: true,
    what: 'each lesson\'s agreement (its money, and the payer and tutor who agreed) written into the lesson as its own money, the agreement row cut; every lesson reads exactly as before (backup first)',
    change: () => lessonMoneyJob_() },
  /* NO ORDER, NO KEYS, NO COUNT (refactor 3f, 7 Dec): every person's Docket rows written again in order; each person's row backed up whole first. */
  { id: 'docket-order-7dec', proof: () => proofDocketOrder_(), backups: ['backup_docket_order_7dec'], retry: true,
    what: 'every person\'s Docket rows written again in their order, with no `order`, `keys` or `~n` count, each Docket reading the same (each person\'s row backed up first)',
    change: () => docketOrderJob_() },
  /* EVERY DOCKET ITEM ITS OWN ID (refactor 3g, 7 Dec): items with no id given one, their ticks moved to the new key (backup first). */
  { id: 'docket-ids-7dec', proof: () => proofDocketIds_(), backups: ['backup_docket_ids_7dec'], retry: true,
    what: 'every person\'s Docket item with no id given its own (the slug of its first line, unique in their Docket), each of its ticks moved to the new key so no place is lost (backup first)',
    change: () => docketIdsJob_() },
  /* OLD CLIENT ERRORS INTO THE EVENTS LOG (7 Dec): each client_errors row written to events_log at its last time, then cut (backup first). */
  { id: 'client-errors-7dec', proof: () => proofClientErrors_(), backups: ['backup_client_errors_7dec'], retry: true,
    what: 'each old client_errors row written to the events log (kind client_error, at its last time), then cut (each row backed up whole first)',
    change: () => clientErrorsJob_() },
  /* LEFTOVER TABS ARCHIVED (7 Dec): docket_inbox, booking_inbox and docket_seed_28nov copied whole into a backup, read back, deleted. */
  { id: 'tabs-archive-7dec', proof: () => proofTabsArchive_(), backups: [TABS_ARCHIVE_BACKUP_], retry: true,
    what: 'the leftover tabs docket_inbox, booking_inbox and docket_seed_28nov copied whole into backup_tabs_archive_7dec, read back, then deleted (the backup expires as every job\'s does)',
    run: () => tabsArchiveRun_() },
  /* THE SAVING FEATURE GONE (7 Dec): favourite, fav_link, spotlight, archive, work_file, media, film, song and reel rows cut from items and things (backup first). */
  { id: 'saving-gone-7dec', proof: () => proofSavingGone_(), backups: ['backup_saving_gone_7dec'], retry: true,
    what: 'every favourite, favourite link, spotlight, archive, work file, media, film, song and reel row cut from the items and things tabs, each kept whole in the backup first',
    change: () => savingGoneJob_() },
  /* `time` NAMED `at` (refactor 3d, 7 Dec): a task's time of day; only the owner's todo cell (backup first). */
  { id: 'at-7dec', proof: () => proofAt_(), backups: ['backup_at_7dec'], retry: true,
    what: 'the owner\'s Docket items: `time` (a fixed time of day, HH:MM) named `at`, the same value (backup first)',
    change: () => atJob_() },
  /* ONE-LETTER SETTINGS NAMED (7 Dec): config M, s, h, P renamed open_rate_per_hour, extra_subject_share, hours_per_session, business_seat_share, values kept (backup first). */
  { id: 'config-names-7dec', proof: () => proofConfigNames_(), backups: ['backup_config_names_7dec'], retry: true,
    what: 'the config rows M, s, h and P renamed open_rate_per_hour, extra_subject_share, hours_per_session and business_seat_share, each value kept (backup first)',
    change: () => configNamesJob_() },
  /* ONE REPEAT FORMAT (refactor 3c, 7 Dec): the owner's repeats written as { every, unit, on }, each item only when identical before and after; only his todo cell (backup first). */
  { id: 'repeat-one-7dec', proof: () => proofRepeatOne_(), backups: ['backup_repeat_one_7dec'], retry: true,
    what: 'the owner\'s Docket repeats written in the one format (every, unit, on): every N alone as unit cycle, simple monthly and weekly rules (rent, bills) as unit month or week with their days; each item only when its occurrences are identical before and after (backup first)',
    change: () => repeatOneJob_() },
  /* `runs` NAMED `lasts` (refactor 3c, 7 Dec): minutes a thing keeps running by itself; only the owner's todo cell (backup first). */
  { id: 'lasts-7dec', proof: () => proofLasts_(), backups: ['backup_lasts_7dec'], retry: true,
    what: 'the owner\'s Docket items: `runs` (minutes a thing keeps running by itself) named `lasts`, the same number (backup first)',
    change: () => lastsJob_() },
  /* THE OWNER'S PICKS AS CONSTRAINTS (owner, 7 Dec: one list each): his food and exercise rows given cycles, goes, buy, muscles from his `picks`; `picks` dropped (backup first). */
  { id: 'owner-picks-7dec', proof: () => proofOwnerPicks_(), backups: ['backup_owner_picks_7dec'], retry: true,
    what: 'the owner\'s food and exercise rows given their constraints (cycles, goes, buy, muscles) from his `picks`, a row made for a pick with none, and `picks` dropped from his Food and Exercise lines (backup first)',
    change: () => ownerPicksJob_() },
  /* THE OWNER'S OPENING PRAYERS (owner, 7 Dec): the Opening Trisagion split into four texts; the three new ones added after it, every 8 hours, 5 min, home, only if missing; only his todo cell (backup first). */
  { id: 'owner-prayers-7dec', proof: () => proofOwnerPrayers_(), backups: ['backup_owner_prayers_7dec'], retry: true,
    what: 'the owner\'s todo: "The Trisagion Hymn", "Prayer to the All-Holy Trinity" and "The Lord\'s Prayer" added after the Opening Trisagion (every 8 hours, 5 min, at home), only if missing; titles matched on their first line (backup first)',
    change: () => ownerPrayersJob_() },
  /* THE OWNER'S LESSON PREP GONE (owner, 7 Dec): his task "Prep next week's lessons" deleted; only his todo cell (backup first). */
  { id: 'owner-prepgone-7dec', proof: () => proofOwnerPrepGone_(), backups: ['backup_owner_prepgone_7dec'], retry: true,
    what: 'the owner\'s todo: "Prep next week\'s lessons" deleted; matched on its first line (backup first)',
    change: () => ownerPrepGoneJob_() },
  /* A LESSON'S END IS ITS LAST DAY (owner, 7 Dec): booked dates stored past a lesson's own end dropped, the end kept (backup first). */
  { id: 'lesson-end-7dec', proof: () => proofLessonEnd_(), backups: ['backup_lesson_end_7dec'], retry: true,
    what: 'every lesson whose booked dates run past its own end: those dates dropped, its end, start, price and other fields kept (backup first)',
    change: () => lessonEndJob_() },
  /* TWO BROKEN STA PAPERS DELETED (owner, 7 Dec night): KS2 2005 P1 and KS1 2016 P2, their paper cards and question rows, matched on exactly those ids (backup first). */
  { id: 'broken-sats-8dec', proof: () => proofBrokenSats_(), backups: ['backup_broken_sats_8dec'], retry: true,
    what: 'the two broken STA papers (KS2 2005 Paper 1, 2 questions held; KS1 2016 Paper 2, 1 question): their paper cards and every question row deleted, matched on exactly those ids, each row kept whole in the backup first',
    change: () => brokenSatsJob_() },
  /* SIX 1MA1 PAPERS READ SHORT (7 Dec): the 20 library rows of six papers made with only question 1's parts set inactive, never deleted (backup first). */
  { id: 'papers-short-7dec', proof: () => proofPapersShort_(), backups: ['backup_papers_short_7dec'], retry: true,
    what: 'the six 1MA1 papers the 7 Dec papers run read short (2405-1H, 2406-2H, 2406-3H, 2411-1H, 2411-2H, 2411-3H): their 20 library rows set inactive, matched on exactly those ids (backup first)',
    change: () => papersShortJob_() },
  /* THE OWNER'S ONE DIVINE LITURGY (owner, 6 Dec): "Divine Liturgy" was on his Docket twice; the weekly one kept, the duplicate deleted; only his todo cell (backup first). */
  { id: 'owner-liturgy-6dec', proof: () => proofOwnerLiturgy_(), backups: ['backup_owner_liturgy_6dec'], retry: true,
    what: 'the owner\'s todo: of the two "Divine Liturgy" items, the one that repeats once a week kept (his own when weekly, else wk4-liturgy) and the other deleted; titles matched on their first line (backup first)',
    change: () => ownerLiturgyJob_() },
  /* THE OWNER'S TAX ONE-OFFS GONE (owner, 6 Dec): the Monzo statement, HSBC statements and PayPal activity tasks deleted from his Docket; only his todo cell (backup first). */
  { id: 'owner-taxgone-6dec', proof: () => proofOwnerTaxGone_(), backups: ['backup_owner_taxgone_6dec'], retry: true,
    what: 'the owner\'s todo: the one-offs "Tax: send Claude personal Monzo statement", "Tax: get HSBC statements" and "Tax: download PayPal activity" deleted; titles matched on their first line (backup first)',
    change: () => ownerTaxGoneJob_() },
  /* THE VENUE ROWS GONE (owner, 6 Dec, refactor round 1): the venues are the place things (placesTab_); the legacy things rows of kind
     venue, and any ~moved venue marker, go, each only where its place thing is there (backup first). */
  { id: 'venues-gone-6dec', proof: () => proofVenuesGone_(), backups: ['backup_venues_gone_6dec'], retry: true,
    what: 'the legacy venue rows (kind venue) and any ~moved venue marker deleted from things, each only where its place thing is kept; Places reads the same (backup first)',
    change: () => venuesGoneJob_() },
  /* ONE HOME PER SETTING (refactor round 1 b, 6 Dec): the school calendar lives only in settings.json; the holiday_starts and any exam_*_start
     config rows, read by no code, go (backup first). Nothing priced is touched. */
  { id: 'one-home-6dec', proof: () => proofOneHome_(), backups: ['backup_one_home_6dec'], retry: true,
    what: 'the holiday_starts and exam_*_start config rows removed (no code reads them; the school calendar is settings.json\'s) (backup first)',
    change: () => oneHomeJob_() },
  /* THE DOCKET AS ROWS (owner, 5 Dec; refactor S3): every person's todo cell copied into task rows and one docket header row (store-docket.gs),
     proven to rebuild each cell; the cells kept. Once proven, the rows are the Docket (backup first). */
  /* PRAYERS ARE A WORK (refactor round 1, 5 Dec): each Docket prayer keeps its name and points at its chapter of data/texts "Prayers"; the
     Docket reads the same (store-docket.gs, backup first). */
  { id: 'docket-texts-5dec', proof: () => proofDocketTexts_(), backups: ['backup_docket_texts_5dec'], retry: true,
    what: "each Docket prayer's text moved into the work Prayers (data/texts/prayers): the item keeps its name and shows the whole text from the work, the same as before (backup first)",
    change: () => docketTextsJob_() },
  { id: 'docket-rows-5dec', proof: () => proofDocketRows_(), backups: ['backup_docket_rows_5dec'], retry: true,
    what: "every person's Docket (their todo cell) copied into rows: one task row per item, in order, and one docket row for the rest; each cell kept as it was (backup first)",
    change: () => docketRowsJob_() },
  /* THE OLD CELLS GO (owner, 9 Dec: one store): every person's todo cell emptied once their rows read the same Docket (store-docket.gs, backup first). */
  { id: 'docket-cells-gone-9dec', proof: () => proofDocketCellsGone_(), backups: ['backup_docket_cells_gone_9dec'], retry: true,
    what: "every person's old Docket cell (todo) emptied: their Docket is their task rows, proven to read the same for each person first (backup first)",
    change: () => docketCellsGoneJob_() },
  /* LESSONS END AT THE END OF THE TERM (owner, 5 Dec): each repeating lesson past the end of its term given that day as its end, its booked dates past it dropped (backup first). */
  { id: 'term-end-5dec', proof: () => proofTermEnd_(), backups: ['backup_term_end_5dec'], retry: true,
    what: 'every repeating lesson that runs past the end of the school term its next session is in ends on the last day of that term (England: 2026-12-18); its booked dates past it dropped, prices unchanged (backup first)',
    change: () => termEndJob_() },
  /* THE OWNER'S BINS (owner, 6 Dec): "Clear bins" every 8 hours, 5 min, home, added only if missing; only his todo cell (backup first). */
  { id: 'owner-bins-6dec', proof: () => proofOwnerBins_(), backups: ['backup_owner_bins_6dec'], retry: true,
    what: 'the owner\'s todo: "Clear bins" added every 8 hours, 5 min, at home (like "10-minute tidy"), only if missing; titles matched on their first line (backup first)',
    change: () => ownerBinsJob_() },
  /* THE OWNER'S TRASH (owner, 6 Dec): "Clear bins" renamed "Throw trash away", every 8 hours, 5 min, home kept; only his todo cell (backup first). */
  { id: 'owner-trash-6dec', proof: () => proofOwnerTrash_(), backups: ['backup_owner_trash_6dec'], retry: true,
    what: 'the owner\'s todo: "Clear bins" renamed "Throw trash away" (every 8 hours, 5 min, at home kept); titles matched on their first line (backup first)',
    change: () => ownerTrashJob_() },
  /* THE OWNER'S BUTTER (owner, 6 Dec): "Feed Butter" (his cat) every 8 hours, 5 min, home, added only if missing; only his todo cell (backup first). */
  { id: 'owner-butter-6dec', proof: () => proofOwnerButter_(), backups: ['backup_owner_butter_6dec'], retry: true,
    what: 'the owner\'s todo: "Feed Butter" added every 8 hours, 5 min, at home, only if missing; titles matched on their first line (backup first)',
    change: () => ownerButterJob_() },
  /* THE OWNER'S TOOL IDEAS (owner, 6 Dec): twenty one-offs (tool, sync, business, car, money, home ideas), each added only if missing; only his todo cell (backup first). */
  { id: 'owner-tools-6dec', proof: () => proofOwnerTools_(), backups: ['backup_owner_tools_6dec'], retry: true,
    what: 'the owner\'s todo: twenty one-offs (thirteen tool, sync and business ideas; car tax by 2026-12-20, Zego use, timing belt and checks, oxygen sensor, old Halfords car, a Monzo tax pot, the hallway door) added only if missing; titles matched on their first line (backup first)',
    change: () => ownerToolsJob_() },
  /* THE OWNER'S DATABASE PROVIDER (owner, 6 Dec): one one-off, switch the database provider after the refactor, added only if missing; only his todo cell (backup first). */
  { id: 'owner-dbprovider-6dec', proof: () => proofOwnerDbProvider_(), backups: ['backup_owner_dbprovider_6dec'], retry: true,
    what: 'the owner\'s todo: "Site: switch database provider (Google Sheets \u2192 e.g. Cloudflare D1), after the refactor" added as a one-off only if missing; titles matched on their first line (backup first)',
    change: () => ownerDbProviderJob_() },
  /* THE OWNER'S CGP ACCOUNT (owner, 6 Dec): one one-off, recover his CGP account, added only if missing; only his todo cell (backup first). */
  { id: 'owner-cgp-6dec', proof: () => proofOwnerCgp_(), backups: ['backup_owner_cgp_6dec'], retry: true,
    what: 'the owner\'s todo: "Recover my CGP account" added as a one-off only if missing; titles matched on their first line (backup first)',
    change: () => ownerCgpJob_() },
  /* THE OWNER'S FIRST LEGO SET (owner, 6 Dec): the Technic set 42212 on his Docket by its number alone (name and Instructions link derived), added only if missing; only his todo cell (backup first). */
  { id: 'owner-lego-6dec', proof: () => proofOwnerLego_(), backups: ['backup_owner_lego_6dec'], retry: true,
    what: 'the owner\'s todo: the LEGO set 42212 added as an item holding only its set_number (its name and Instructions link derived on the site), only if no item holds that number (backup first)',
    change: () => ownerLegoJob_() },
  /* THE OWNER'S DOCKET NOTIFICATIONS (owner, 6 Dec): two one-offs, Docket notifications on the Home Screen app and reorganise his Google Drive, added only if missing; only his todo cell (backup first). */
  { id: 'owner-notify-6dec', proof: () => proofOwnerNotify_(), backups: ['backup_owner_notify_6dec'], retry: true,
    what: 'the owner\'s todo: "Site: Docket notifications on the Home Screen app (a ping before timed tasks, e.g. alarms/reminders)" and "Reorganise my Google Drive" added as one-offs only if missing; titles matched on their first line (backup first)',
    change: () => ownerNotifyJob_() },
  /* THE OWNER'S TAX PAPERS (owner, 6 Dec): Info dump tool idea gains tax; HSBC statements and PayPal activity one-offs; only his todo cell (backup first). */
  { id: 'owner-taxdocs-6dec', proof: () => proofOwnerTaxDocs_(), backups: ['backup_owner_taxdocs_6dec'], retry: true,
    what: 'the owner\'s todo: the Info dump tool idea retitled to add "tax (income, costs, statements)"; "Tax: get HSBC statements" and "Tax: download PayPal activity" added as one-offs; titles matched on their first line (backup first)',
    change: () => ownerTaxDocsJob_() },
  /* THE OWNER'S DOCKET, 5 Dec: car records, prep, Philosophise, Instruments 8-hourly, old tool ideas out, new ones and two tax tasks in; only his todo cell (backup first). */
  { id: 'owner-car-5dec', proof: () => proofOwnerCar_(), backups: ['backup_owner_car_5dec'], retry: true,
    what: 'the owner\'s todo: "Compile car records", 8 tool and Docket ideas and 2 tax tasks added (one-offs); "Prep next week\'s lessons" (60 min) and "Philosophise" (15 min) every 8 hours; "Instruments" every 8 hours, 15 min; Spirit/Site, Learning + Philosophy?/Inst, the tool review and every older tool idea deleted (backup first)',
    change: () => ownerCarJob_() },
  /* TWO SELF ASSESSMENT TASKS (owner, 5 Dec): file and pay due 2027-01-31 23:59; gather income and costs, no date; delete LinkedIn and Facebook accounts, no date; only his todo cell (backup first). */
  { id: 'owner-tax-5dec', proof: () => proofOwnerTax_(), backups: ['backup_owner_tax_5dec'], retry: true,
    what: "the owner's todo given Self Assessment: file 2025/26 tax return and pay (HMRC online) (due 2027-01-31 23:59) and Self Assessment: gather 2025/26 income and costs (Apr 2025–Apr 2026), Delete the LinkedIn account that keeps emailing (uni email) and Delete Facebook account, each no date; titles matched on their first line (backup first)",
    change: () => ownerTaxJob_() },
  /* THE TAB MOVE FINISHED (owner, 5 Dec): the things `~moved` marker rows go where the tab keeps every column without them (backup first). */
  { id: 'marks-gone-5dec', proof: () => proofMarksGone_(), backups: ['backup_marks_gone_5dec'], retry: true,
    what: 'the ~moved marker rows deleted from things, each only where its columns are kept without it (backup first)',
    change: () => marksGoneJob_() },
  /* THREE NEW TASKS (owner, 5 Dec): Uni assignment due 7 Jan 23:59, Pay bills each 25th, Pay rent each last day; only his todo cell (backup first). */
  { id: 'owner-add-5dec', proof: () => proofOwnerAdd_(), backups: ['backup_owner_add_5dec'], retry: true,
    what: "the owner's todo given Uni assignment (due 2027-01-07 23:59), Pay bills (monthly on the 25th) and Pay rent (monthly on the last day) and Build the 3D printer (Prusa MK4S kit), no date (backup first)",
    change: () => ownerAddJob_() },
  /* WATER, THE SEVENTH FOOD GROUP (owner, 5 Dec): a Water food row in things; his "Glass of water" task dropped (backup first). */
  { id: 'food-water-5dec', proof: () => proofFoodWater_(), backups: ['backup_food_water_5dec'], retry: true,
    what: 'a food row Water (group Water, any style) added to things, and the owner\'s "Glass of water" task removed from his todo (backup first)',
    change: () => foodWaterJob_() },
  /* THE OWNER'S DOCKET TIDY (owner, 5 Dec): Bible plan from 4 Dec, Minoxidil, Laundry and Shopping in the cycle, the approved deletes, Lego
     circuit, two renames, two tool ideas; only his todo cell (backup first). Titles matched on their first line (-b: the first run stopped on multi-line titles; -c adds the Catechumen class, alone if the rest is in place; -d deletes the reply task instead of renaming it, renamed or not). */
  { id: 'owner-tidy-5dec-d', proof: () => proofOwnerTidy_(), backups: ['backup_owner_tidy_5dec_d'], retry: true,
    what: "the owner's todo: the Bible plan from 2026-12-04, Minox named Minoxidil, Laundry and Shopping every part of the day with no time, the approved deletes, Lego circuit added, the reply task deleted, Brazil flights for April, two tool ideas in Tools, Catechumen class weekly on Tuesdays 19:30, the two tyre checks deleted, a one-off to tell that the tyres are pumped, Tool: send past papers by post (backup first)",
    change: () => ownerTidyJob_() },
  /* THE READING TASK'S NAME (owner, 5 Dec): the one "Read 5 minutes" task in his todo named in full; nothing else touched (backup first). */
  { id: 'read-title-5dec', proof: () => proofReadTitle_(), backups: ['backup_read_title_5dec'], retry: true,
    what: 'the owner\'s "Read 5 minutes" task named "Read 5 minutes: Bible, wisdom and Church Fathers"; its other fields and every other task kept (backup first)',
    change: () => readTitleJob_() },
  /* THE OWNER'S DOCKET TWEAK (owner, 5 Dec): the "Tell T." tyres message deleted, Shopping titled just "Shopping"; first lines matched, exactly one each (backup first). */
  { id: 'owner-tweak-5dec', proof: () => proofOwnerTweak_(), backups: ['backup_owner_tweak_5dec'], retry: true,
    what: 'the owner\'s todo: the one-off "Tell T." (tyres) deleted, the Shopping item titled just "Shopping" with no subline; every other item unchanged (backup first)',
    change: () => ownerTweakJob_() },
  /* ONE PRICE FORMULA (owner, 5 Dec): the old formula_per_hour, formula_tutor, formula_profit, w, B, c, b and a config rows gone (backup first);
     setup's seed writes the new wording and P (constants.gs CONFIG_DEFAULTS). Nothing priced or invoiced is touched. */
  { id: 'price-formula-5dec', proof: () => proofPriceFormula_(), backups: ['backup_price_formula_5dec'], retry: true,
    what: 'the old price formula rows (formula_per_hour, formula_tutor, formula_profit, w, B, c, b, a) removed from config, the new wording and P seeded',
    change: () => priceFormulaJob_() },
  /* P003'S RATE AND SEATS (owner, 5 Dec), and the one stored agreement set to what the formula gives (backup first). */
  { id: 'price-tutor-5dec', proof: () => proofPriceTutor_(), backups: ['backup_price_tutor_5dec'], retry: true,
    what: "P003's rate 15, min and max students 1; nothing else (backup first)",
    change: () => ({ parts: [
      { tab: storeTabOf_('person'), from: t => priceTutorRow_(t), to: () => Object.assign({}, PRICE_TUTOR_SET_) }] }) },
  { id: 'price-agreement-5dec', proof: () => priceAgreementWrong_(), backups: ['backup_price_agreement_5dec'], retry: true,
    what: "agreement A-L-mx7v7sof08b5d's stored amounts set to what the formula gives: £30 a lesson, £30 to the tutor (backup first)",
    change: () => ({ tab: storeThingsTab_(), kinds: ['agreement'], from: t => lessonRowsOf_(t, 'agreement').filter(r => S(r.id) === PRICE_AGREEMENT_ID_ && priceAgreementWrong_(r)),
      to: r => { const f = jsonOr_(r.fields, {}); Object.assign(f, PRICE_AGREEMENT_SET_); return { fields: JSON.stringify(f) }; },
      said: l => l.length + ' agreement(s) set to the formula\'s amounts' }) },
  /* THE OWNER'S WEEK (owner, 4 Dec): each weekly lesson set as he said it on its own record, two new places, his Sunday task, one lesson ended, two names capitalised. */
  { id: 'week-schedule-4dec', proof: () => proofWeekSchedule_(), backups: ['backup_week_schedule_4dec'], retry: true,
    what: "the owner's week as he said it: each weekly lesson's day, time, length, place and tutor on its own record, the new places, his Sunday 09:30 task, the ending weekday lesson's last day (Fri 4 Dec), two names with their capital (the old values in backup first)",
    change: () => weekScheduleJob_() },
  /* ONE KIND OF STORED ROW (owner, 4 Dec): each moved kind's items rows copied into the things tab, read back and proven the same; only then
     is it read there (every kind now read there only, core.gs storeRead_). Nothing deleted: the items rows stay; a different copy already in things stops it. */
  /* because: should.safe (the job's report and refusals in words the owner reads; a move that could lose data stops) */
  /* ROWS LOST IN THE THINGS COPY (4 Dec): two runs at once wrote over each other's rows; each items row things lacks, never deleted since, copied again. */
  { id: 'things-again-4dec', proof: () => itemsMove_().map(k => { const n = itemsLost_(k).length; return n ? k + ' ' + n : ''; }).filter(Boolean).join(', '), backups: ['backup_things_again_4dec'], retry: true,
    what: 'every items row the things copy lost (two runs at once) copied into things again; nothing deleted',
    change: () => ({ parts: itemsMove_().map(k => ({ tab: storeItemsTab_(), kinds: [k], from: t => itemsLost_(k, t), make: r => itemsAgain_(k, r) })), said: () => itemsAgainFlush_() }) },
  ...itemsMove_().map(k => ({ id: itemsJob_(k), proof: () => proofItems_(k), backups: ['backup_things_' + k], retry: true,
    what: 'the ' + k + ' rows copied from the items tab into the things tab and proven the same (items kept)',
    change: () => ({ tab: storeItemsTab_(), kinds: [k], from: t => itemsFrom_(k, t), make: r => itemsMake_(k, r), said: () => itemsFlush_(k) }) })),
  /* NOTICES LIVE IN THE DOCKET (owner, 4 Dec): each alert kept before then made a task in its person's notices list (backup tab first; a re-run a no-op; alerts kept). */
  { id: 'notices-tasks-4dec',
    proof: () => proofNoticesTasks_(),
    backups: ['backup_notices_tasks_4dec'],
    retry: true,
    what: "every alert kept before 4 Dec made a task of the same id in its person's notices list, so a notice is a shared task in their list (alert rows kept; backup_notices_tasks_4dec first)",
    change: noticesTasksJob_ },
  /* ONE WAY IN (Mark 2, 14): the old inbox tabs' waiting rows copied into inbox things; the runs then read the things only (tabs kept). */
  { id: 'inbox-tabs-5dec', proof: () => proofInboxTabs_(), backups: ['backup_inbox_tabs_5dec'], retry: true,
    what: 'every row still waiting in docket_inbox and booking_inbox copied into an inbox thing and proven there; the runs then read the things only (the tabs kept; backup first)',
    change: () => inboxTabsJob_() },
  /* THE THINGS TAB TIDIED (owner, 4 Dec): exact copies, dead option lists and price rules gone; misspellings and lower-case names fixed. */
  { id: 'things-tidy-4dec', proof: () => proofItemsTidy_(), backups: ['backup_things_tidy_4dec'], retry: true,
    what: 'every things row that copies one above it, every dead option list and price rule deleted; misspelt words and lower-case names fixed (backup first)',
    change: () => itemsTidyJob_() },
  /* ONE RECORD PER PLACE (owner, 4 Dec): place things of one name made one (the venue's id kept), every link repointed, the copies gone. */
  { id: 'places-one-4dec', proof: () => proofPlacesOne_(), backups: ['backup_places_one_4dec'], retry: true,
    what: 'place things of one name made one record (the venue kept), every lesson and Docket link repointed to it, the copies deleted (backup first)',
    change: () => placesOneJob_() },
  /* ONE KIND OF PLACE (owner, 4 Dec): the Online venues row holds its Meet link and no address (backup tab first; a re-run a no-op). */
  { id: 'online-place-4dec',
    proof: () => proofOnlinePlace_(),
    backups: ['backup_online_place_4dec'],
    retry: true,
    what: "the Online place given its Meet link and no address, so online is a place with a link and no address, never a name (the old row kept in backup_online_place_4dec first)",
    change: onlinePlaceJob_ },
  /* VENUES ARE OF THE ONE PLACE KIND (owner, 4 Dec): each venues row copied into a place thing and proven the same; then read there alone. */
  { id: 'venues-places-4dec', proof: () => proofVenuesPlaces_(), backups: ['backup_venues_places_4dec'], retry: true,
    what: 'every venue copied into the things tab as a place, read back and proven the same (the venues rows kept, the old things rows in backup first)',
    change: () => venuesPlacesJob_() },
  /* ONE THING SHAPE (owner, 4 Dec): every row of every kind has its words, the first part of the one shape; nothing written. */
  { id: 'thing-shape-4dec',
    proof: () => { const d = itemShapeTodo_(); return d.length ? d.length + ' row(s) without their words: ' + d.join(', ') : ''; },
    backups: [],
    retry: true,
    what: 'every row of every kind holds its words (the one thing shape: words, goal, set, time); nothing written',
    run: () => itemShapeTodo_().length + ' row(s) without their words' },
  /* A TASK HAS NO PARTS (owner, 3 Dec): every step on his Docket its own task, in order (backup tab first; a re-run a no-op). */
  { id: 'docket-flat-3dec',
    proof: () => proofDocketFlat_(),
    retry: true,
    what: "every step on the owner's Docket made its own task, straight after its item, in order, with its repeat and readings (backup tab first)",
    backups: ['backup_docket_flat_3dec'],
    change: docketFlatJob_ },
  /* ONE TASK KIND, TYPED FIELDS (owner, 3 Dec): his Docket in the typed fields, after the flatten (backup tab first; a re-run a no-op). */
  { id: 'docket-typed-3dec',
    proof: () => proofDocketTyped_(),
    retry: true,
    what: "every task on the owner's Docket written in the typed fields (one repeat, one list, a time, a link); what does not parse kept as words and named (backup tab first)",
    backups: ['backup_docket_typed_3dec'],
    change: docketTypedJob_ },
  /* NO PARENT TASK, NO COPIED FIELDS (owner, 4 Dec): his Docket's leftover parents gone, each step only its own (backup tab first; a re-run a no-op). */
  { id: 'docket-unparent-4dec',
    proof: () => proofDocketUnparent_(),
    retry: true,
    what: "each leftover parent task on the owner's Docket gone, each step with only its own fields, and no ordering key in any task's words (backup tab first)",
    backups: ['backup_docket_unparent_4dec'],
    change: docketUnparentJob_ },
  /* EACH TASK ITS NAME (owner, 4 Dec): his Docket's first lines the name only, the rest a note line, a time moved into the time field (backup tab first; a re-run a no-op). */
  { id: 'tidy-tasks-4dec', proof: () => proofTidyTasks_(), retry: true, backups: ['backup_tidy_tasks_4dec'],
    what: "each task on the owner's Docket named by its name only, the rest one sentence-case note line, a time in the name moved into its time field when it had none (backup tab first)",
    change: tidyTasksJob_ },
  /* Ran and cut with the role cells' last readers (owner, 9 Dec: no roles): relations-same-3dec, roles-words-3dec, roles-carer-3dec. */
  /* A BOOKING IS BOOKED AT ONCE (owner, 3 Dec): old booking moves become Book or Cancel, booked jobs active (backup tab first; a re-run a no-op). */
  { id: 'book-at-once-3dec',
    proof: () => proofBookAtOnce_(),
    retry: true,
    what: "every booking still at an old stage (waiting, agreed, paying) is booked, and every old move in the events log is now Book or Cancel; nothing deleted (old values kept in backup_booking_stages_3dec first)",
    backups: ['backup_booking_stages_3dec'],
    change: bookAtOnceJob_ },
  /* Every job before 29 Nov ran and was cut (owner, 29 Nov): pins-four, nightly-jobs, nightly-jobs-with-geocode, english-lang-to-english-language, english-language-merge-duplicates, exam-board-one-spelling, venue-coordinates, place-the-venues, price-the-wearables, sunday-email, handles-to-template, handles-initial-year, handles-first-last-year, handles-follow-first-name, reports-to-notes, library-to-ledger, jobs-slot-codes, notes-reopen-2026-10-28, dead-kinds-22nov, assign-noai-22nov, docket-onelist-25nov, docket-onelist-28nov, docket-plan-27nov, assignments-docket-27nov, archive-28nov, docket-slot-28nov, docket-tracks-28nov, docket-before-28nov, docket-before-2-28nov, docket-food-28nov, bookings-lessons-27nov. The Ledger keeps their ids. */
  /* Ran and cut so their kinds move to things (4 Dec): options-focus-3dec, drop-foods-terms-1dec, options-derived-30nov. */
  /* THE OWNER'S WORD (owner, 6 Dec): his todo cell's cycle id 'keeper' written 'owner' (backup tab first; a re-run a no-op). */
  { id: 'owner-words-6dec',
    proof: () => proofOwnerWords_(),
    retry: true,
    what: "role cells and the owner's day parts pointer written in the owner's word ('keeper' becomes 'owner'), the old cells kept in backup_owner_words_6dec first",
    backups: ['backup_owner_words_6dec'],
    change: ownerWordsJob_ },
  /* ONE RULE PER ROTATING LIST (owner, 30 Nov): the food lines and the exercise lines each one line (backup tab first; a re-run a no-op). */
  { id: 'docket-one-rule-30nov',
    proof: () => proofDocketOneRule_(),
    retry: true,
    what: "the Docket's food lines and exercise lines each made one rotating line, and the old slot field removed (backup tab first)",
    backups: ['backup_docket_one_rule_30nov'],
    change: docketOneRuleJob_ },
  /* A LESSON IS ITS BOOKING (owner, 30 Nov): the Docket's typed copies of lessons, and notes' old "was:" wordings, gone (backup tab first; a re-run a no-op). */
  { id: 'docket-copies-1dec',
    proof: () => proofDocketCopies_(),
    retry: true,
    what: "the Docket's hand-typed copies of lessons the owner teaches (the lesson is the one record) and its notes' old 'was:' wordings removed (backup tab first)",
    backups: ['backup_docket_copies_30nov'],
    change: docketCopiesJob_ },
  /* VENUE PHOTOS KEPT ON DRIVE, NOT HOT-LINKED (owner, 30 Nov; backup tab first; a re-run a no-op). */
  { id: 'venue-photos-in-30nov',
    proof: () => proofVenuePhotos_(),
    retry: true,
    what: "every venue photo that pointed at an outside site fetched once and kept on Drive (backup tab first)",
    backups: ['backup_venue_photos_30nov'],
    change: venuePhotosJob_ },
  /* PINS STORED HASHED (Y9, owner 30 Nov): every plain PIN cell its salted hash (backup in script properties first; a re-run a no-op). */
  { id: 'pins-hashed-30nov',
    proof: () => proofPinsHashed_(),
    retry: true,
    what: "every sign-in PIN on the people tab stored as a salted hash, never digits (the plain cells backed up in script properties first; `?run=forgetPinBackup` drops them)",
    run: () => { const o = hashPins_(); if (o.error) throw new Error(o.error); return o; } },
  /* NO AVAILABILITY GRID (owner, 30 Nov): a tutor's free time is the gaps in their Docket (booking.gs tutorAvail_); the people tab's typed
     `availability` column kept whole in a backup tab, then removed (a re-run a no-op). Venues' and rooms' opening hours are theirs and stay. */
  { id: 'wed-lesson-2dec',
    retry: true,
    proof: () => wedLessonWrong_(),
    what: "a tutor's Wednesday 18:30 lesson from 2 Dec, 60 minutes, one or both of two children each week (who came recorded per session), priced by the usual rules; no place yet",
    run: () => wedLesson2DecRun_() },
  { id: 'sat-lesson-5dec',
    retry: true,
    proof: () => satLessonWrong_(),
    what: "the owner's personal Saturday 09:00 lesson (GCSE) from 5 Dec, no business invoice",
    run: () => satLesson5DecRun_() },
  { id: 'names-to-ids-30nov',
    retry: true,
    proof: () => proofNamesToIds_(),
    what: "a person's name kept only on their own record: links, receipts, the events log and session rows keep the id, the name worked out when read (backup first)",
    backups: ['backup_names_30nov'],
    change: namesToIdsJob_ },
  /* `lesson-cancel-30nov` (its id spent) wrote the 30 Nov cancel as the lesson's cancelledBy and credit; outcomes-9dec moved them into the one store. */
  /* `people-availability-30nov` ran and did nothing on the items-backed people tab (its id spent); this is the job done right. */
  { id: 'people-availability-fix-30nov',
    proof: () => proofNoAvailability_(),
    retry: true,
    what: "the people tab's typed availability column removed: free time is the gaps in each Docket (the column kept whole in backup_people_availability_30nov first)",
    backups: ['backup_people_availability_30nov'],
    change: peopleAvailJob_ },
  /* ONE LINK (owner, 9 Dec: any task can carry a link): each lesson's and place's `meet` written as its `link` (backup first). */
  { id: 'meet-link-9dec', proof: () => proofMeetLink_(), backups: ['backup_meet_link_9dec'], retry: true,
    what: 'each lesson\'s and place\'s Google Meet link (`meet`) written as its one `link` detail, any row whose link differs left as it was (each row backed up whole first)',
    change: () => meetLinkJob_() },
  /* NO PARTS OF THE DAY (owner, 9 Dec): each Docket's `cycle` gone and its repeats in hours (the same periods), each row's `cycles` its `meals`, each lesson's `every` its `hours` (backup first). */
  { id: 'day-parts-gone-9dec', proof: () => proofDayParts_(), backups: ['backup_day_parts_gone_9dec'], retry: true,
    what: 'every person\'s Docket: its parts of the day (`cycle`) gone and each repeat written in hours, the same period (the owner\'s 8-hour routines every 8 hours from 00:00); each food or exercise row\'s `cycles` named `meals`; each lesson\'s `every` in day parts written as `hours` (each row backed up whole first)',
    change: () => dayPartsJob_() },
];
