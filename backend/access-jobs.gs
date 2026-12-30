/* ---------- THE SHEET CATCHES UP WITH THE CODE, BY ITSELF § */
const MIGRATIONS = [
  /* NO JOB ON A CLOCK (owner, 28 Dec): the listed clock triggers deleted (access-job-clockOff28Dec.gs); retried as each one joins the list. */
  { id: 'clock-off-28dec', proof: () => proofClockOff_(), retry: true,
    what: 'the clock triggers named in CLOCK_OFF_ deleted, their work done on demand or on write; counts only',
    run: () => clockOff_() },
  /* THE STRAYS OUT OF SCRIPT PROPERTIES (28 Dec: GEN_KEYS_H_*, QUOTA_USE written there during the move): props.gs propsStrays_. */
  { id: 'props-strays-28dec', proof: () => proofPropsStrays_(), retry: true,
    what: 'each bookkeeping key left in Script Properties moved to User Properties, so the settings page holds the real keys alone; counts only',
    run: () => propsStrays_() },
  /* THE SESSIONS OF ACCOUNTS GONE DROPPED ONCE NOW (owner, 28 Dec: sign-in slow); after this the walk accounts' nightly expiry does it. */
  { id: 'sessions-prune-28dec', proof: () => proofSessionsPrune_(), retry: true,
    what: 'every sign-in session of an account no longer live dropped (each live account keeps every device); counts only',
    run: () => soPruneRun_() },
  /* THE MARKS OF JOBS GONE FROM THE CODE OUT OF USER PROPERTIES (30 Dec): access-job-jobMarksOut30Dec.gs, kept in a Drive file. */
  { id: 'job-marks-out-30dec', proof: () => proofJobMarksOut_(), retry: true, outsideHold: true,
    what: 'each MIGRATED_/PROVEN_/VERIFIED_/TRIED_ mark of a job no longer in the code moved to a private Drive file, in one write, every other key checked kept; counts only',
    run: () => jmoRun_() },
  /* THE MADE-UP ACCOUNTS' OLD SESSIONS ENDED (30 Dec: sign-in slow, ~2,000 sessions): access-job-testSessionsOut30Dec.gs, a batch a run until proven. */
  { id: 'test-sessions-out-30dec', proof: () => proofTestSessionsOut_(), retry: true, outsideHold: true,
    what: "every sign-in session of the test account and the walk's made-up accounts older than six hours ended, a batch a run; a real person's never; counts only",
    run: () => tsoRun_() },
  /* THE SIGN-IN SESSIONS OUT OF SCRIPT PROPERTIES (owner, 28 Dec: more than 50, the settings page read-only): access-job-sessionsOut28Dec.gs. */
  { id: 'sessions-out-28dec', proof: () => proofSessionsOut_(), retry: true,
    what: 'every live sign-in session moved from Script Properties to the sessions\' own store (nobody signed out), dead ones dropped; counts only',
    run: () => soRun_() },
  /* ONE TEST PRINT (owner, 28 Dec: printing only may email): access-job-testPrint28Dec.gs, to EPSON_PRINT_EMAIL alone, the address never said. */
  { id: 'test-print-28dec', proof: () => proofTestPrint_(), retry: true,
    what: 'one one-page PDF, "@family test print", sent once to the owner\'s printer (the Script Property EPSON_PRINT_EMAIL); the address never said',
    run: () => tpRun_() },
  /* THE OWNER'S DRIVE TIDIED AGAIN, INSIDE ITS FOLDERS (owner, 28 Dec: "organise ALLLLLL"): access-job-driveTidyTwo28Dec.gs, from a second private plan file; move and rename only. */
  { id: 'drive-tidy-2-28dec', proof: () => proofDriveTidyTwo_(), retry: true,
    what: 'the owner\'s Drive tidied inside its folders from his second private plan file: the listed entries renamed, then moved into their folder paths (made where missing; never a kept or @family entry), then the plan file trashed; counts only',
    run: () => dt2Run_() },
  /* THE OWNER'S DRIVE TIDIED (owner, 28 Dec): access-job-driveTidy28Dec.gs, from a private plan file in his Drive; move and rename only. */
  { id: 'drive-tidy-28dec', proof: () => proofDriveTidy_(), retry: true,
    what: 'the owner\'s Drive tidied from his private plan file: folders made in My Drive, the listed files and folders moved and renamed (never a kept or @family entry), then the plan file trashed; counts only',
    run: () => dtRun_() },
  /* A SCRIPT PROPERTY FROM A DRIVE FILE (owner, 27 Dec: more than 50 properties, the settings page read-only): access-job-driveProps27Dec.gs. */
  { id: 'drive-props-27dec', proof: () => proofDriveProps_(), retry: true,
    what: 'each allow-listed Script Property (EPSON_PRINT_EMAIL) set from its private Drive file family-prop-<NAME>.txt, then the file moved to the trash; the value never said',
    run: () => dpRun_() },
  /* THE VIDEO KEYS' PLACES (owner, 26 Dec: video lessons, placeholders): each missing Script Property the video adapter needs made as PASTE_HERE; none overwritten. */
  { id: 'video-keys-26dec', proof: () => proofVideoKeys_(), backups: ['backup_video_keys_26dec'], retry: true,
    what: 'each Script Property the video lessons need (the provider app id, key id and private key) made as a placeholder where missing; an existing one never changed',
    change: () => videoKeysJob_() },
  /* THE LEDGER'S DATED COPIES, THE NEWEST 3 KEPT (owner, 26 Dec: "keep the newest 3 and move the rest to Drive's trash"): nightly.gs ledgerCopiesTrim_,
     the backups folder's "Ledger yyyy-mm-dd" files alone, never the live Ledger; trashed, so each comes back from Drive's trash for 30 days. */
  { id: 'ledger-copies-3-26dec', proof: () => { const n = ledgerCopiesTrim_(null).kept.length; return n > SHARED_SETTINGS.safety.ledgerCopies ? n + ' copies left' : ''; }, retry: true,
    what: "the Ledger's dated backup copies: the newest 3 kept, the older ones moved to Drive's trash (back for 30 days)",
    run: () => { const r = ledgerCopiesTrim_(null); return 'trashed: ' + (r.binned.join(', ') || 'none') + '; kept: ' + r.kept.join(', '); } },
  /* WHERE THE LULU KEY GOES (owner, 26 Dec): the missing Lulu Script Properties made with placeholders to fill in; none overwritten. */
  { id: 'lulu-placeholders-26dec', proof: () => proofLuluPlaceholders_(), backups: ['backup_lulu_placeholders_26dec'], retry: true,
    what: 'the missing Script Properties LULU_CLIENT_KEY, LULU_CLIENT_SECRET (PASTE_HERE) and LULU_API made for the owner to fill in; none with a value is overwritten',
    change: () => luluPlaceholdersJob_() },
  /* WHERE THE SERVICE KEYS GO (owner, 26 Dec): the missing adapter Script Properties made PASTE_HERE to fill in; none overwritten. */
  { id: 'adapter-keys-26dec', proof: () => proofAdapterKeys_(), backups: ['backup_adapter_keys_26dec'], retry: true,
    what: 'the missing Script Properties STRIPE_KEY, TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM, CRAFTCLOUD_KEY, SUPPLIER_API, SUPPLIER_KEY made PASTE_HERE for the owner to fill in; none with a value is overwritten',
    change: () => adapterKeysJob_() },
  /* ONE PRICE FROM LULU (owner, 26 Dec: twenty stapled A4 booklets posted to him; the price only, nothing ordered). */
  { id: 'lulu-quote-26dec', proof: () => proofLuluQuote_(), backups: ['backup_lulu_quote_26dec'], retry: true,
    what: "Lulu's price for twenty stapled A4 black and white booklets posted to the owner, asked with the stored live key; nothing is ordered",
    change: () => luluQuoteJob_() },
  /* DRAWINGS OUT OF THE QUESTIONS BOOK (26 Dec: 70 MB, two thirds <svg> text; every papers pack refused): each row's drawings kept once as Drive files, a reference in their place, a batch a run (backup first). */
  { id: 'svg-out-26dec', proof: () => proofSvgOut_(), backups: ['backup_svg_out_26dec'], retry: true, outsideHold: true, /* its reads and proof of the whole book off the write lock; migrate_ locks its writes (setup.gs) */
    what: 'each library question whose words hold a drawing has it kept once as a Drive file, a short reference in its place; the words served are exactly as before (each row checked before and after)',
    change: () => svgOutJob_() },
  /* THE MACHINE DOOR'S OLD BACKUP TAB OUT OF THE LEDGER (owner, 23 Dec: "yes copy it then delete it"): kept as Drive files, read back, then the tab deleted. */
  { id: 'machine-rows-out-23dec', proof: () => proofMachineRowsOut_(), backups: ['backup_machine_rows_out_23dec'], retry: true,
    what: 'the backup_machine_rows tab (one day of papers backups, ~40 MB) kept whole as Drive files, every row read back, then deleted from the Ledger',
    change: () => mrOutJob_() },
  /* DAILY ROUTINE (owner, 22 Dec): 8-hourly tasks daily, teeth and feed Butter twice a day, Tidy and trash and Laundry folded into Clean up (backup first). */
  { id: 'daily-routine-22dec', proof: () => proofDailyRoutine_(), backups: ['backup_daily_routine_22dec'], retry: true,
    what: "the owner's 8-hourly tasks repeat daily (floss, brush teeth and feed Butter every 12 hours); Tidy and trash and Laundry go into Clean up (his whole Docket in the backup first)",
    change: () => dailyRoutineJob_() },
  /* FIGURES OUT OF THE LEDGER (22 Dec: the Ledger refused a pack as too large, its newest rows mostly picture data): each row's pictures kept once in the Figures book, a reference in their place, a batch a run (backup first). */
  { id: 'figs-out-22dec', proof: () => proofFigsOut_(), backups: ['backup_figs_out_22dec'], retry: true,
    what: 'each library question whose words hold a picture has it kept once in the Figures book, a short reference in its place; the words served are exactly as before (each row checked before and after)',
    change: () => figsOutJob_() },
  /* FILMS NO TOPIC USES INACTIVE (owner, 22 Dec): each video no topic uses gets a row in videos_inactive and is no longer sent; the files untouched (backup first). */
  { id: 'films-inactive-22dec', proof: () => proofFilmsInactive_(), backups: ['backup_films_inactive_22dec'], retry: true,
    what: 'each film, video and reel no topic uses made inactive: a row in the videos_inactive tab, no longer shown, the Drive file untouched; delete its row to bring it back (each video in the backup first)',
    change: () => filmsInactiveJob_() },
  /* ONE ACCOUNT DELETED (owner, 22 Dec): the account the owner named deleted the one recoverable way (backup first). */
  { id: 'account-gone-22dec', proof: () => proofAccountGone_(), backups: ['backup_account_gone_22dec'], retry: true,
    what: 'the one account the owner named deleted, recoverable for 30 days like any deletion (the row whole in the backup first)',
    change: () => accountGoneJob_() },
  /* THE OWNER'S OWN ROOM (owner, 28 Dec: photos of his room; no AI, so written down once by hand): access-job-ownRoom28Dec.gs, his Docket's `room` (backup first). */
  { id: 'own-room-28dec', proof: () => proofOwnRoom_(), backups: ['backup_own_room_28dec'], retry: true,
    what: "the owner's own room (shelves, surfaces and every object in it, where each stands now) set as his room organiser's room; every task kept (his whole Docket in the backup first)",
    change: () => ownRoomJob_() },
  /* SHAKE MEASURE (owner, 22 Dec): the shake task's notes set to 2 L milk and 180 g powder a day, split in three (backup first). */
  { id: 'shake-notes-22dec', proof: () => proofShakeNotes_(), backups: ['backup_shake_notes_22dec'], retry: true,
    what: "the owner's shake task notes set to the new measure: a third of 2 L whole milk and a third of 180 g powder each time (his whole Docket in the backup first)",
    change: () => shakeNotesJob_() },
  /* SPIRIT, ONE TASK (owner, 21 Dec): the prayers and the two readings one task, Spirit; Clean up added; after docket-restore-21dec (backup first). */
  { id: 'spirit-21dec', proof: () => proofSpirit_(), backups: ['backup_spirit_21dec'], retry: true,
    what: "the owner's eleven prayers, Bible reading and Church Fathers reading made one repeating task, Spirit, each part's words kept in its notes; Clean up added (his whole Docket in the backup first)",
    change: () => spiritJob_() },
  /* THE OWNER'S LOST TASKS BACK (owner, 21 Dec): each task docket-tidy-20dec cut by a reused row id, staged in the Ledger, put back through the one Docket write (backup first). */
  { id: 'docket-restore-21dec', proof: () => proofDocketRestore_(), backups: ['backup_docket_restore_21dec'], retry: true,
    what: "each of the owner's tasks lost on 20 Dec put back exactly as it was, after the task it followed; every other task kept in its place (his whole Docket in the backup first)",
    change: () => docketRestoreJob_() },
  /* THE OLD STORE TAB GONE (owner, 21 Dec: clutter): every row of the tab tasks was copied from backed up, then the tab deleted (nothing reads it). */
  { id: 'old-store-gone-21dec', proof: () => proofOldStoreGone_(), backups: ['backup_old_store_gone_21dec'], retry: true,
    what: 'the old store tab, copied whole as tasks on 20 Dec and read by nothing since, deleted once tasks holds at least its rows (every row in the backup first)',
    change: () => oldStoreGoneJob_() },
  /* A SET MOVED WHOLE TO ITS RIGHT ID (owner, 21 Dec: 1st Class Maths holds only 1st Class Maths): each lib_questions row of a Corbett Maths set filed under W-1CM-* takes its W-CBM-* id, card with it (backup first). */
  { id: 'set-moves-21dec', proof: () => proofSetMoves_(), backups: ['backup_set_moves_21dec'], retry: true,
    what: 'each library row of a set moved to its right id (Corbett Maths sheets filed under 1st Class Maths) takes the new id, its card with it, its words untouched (each old id and text in the backup first)',
    change: () => setMovesJob_() },
  /* THE ENTRY KIND UNDER ITS GLOSSARY NAME (owner, 20 Dec): each events_log row of the old answer kind given kind entry, in place, nothing else changed (backup first). */
  { id: 'entry-kind-20dec', proof: () => proofEntryKind_(), backups: ['backup_entry_kind_20dec'], retry: true,
    what: 'each events_log row of the old answer kind given its glossary kind, entry, in place; every other cell untouched (each old kind cell in the backup first)',
    change: () => entryKindJob_() },
  /* A TASK'S TARGET UNDER ITS NEW NAME (owner, 20 Dec): a task's old key written as target_id, nothing else changed (backup first). */
  { id: 'target-id-20dec', proof: () => proofTargetId_(), backups: ['backup_target_id_20dec'], retry: true,
    what: 'every task\'s old target key written as target_id, nothing else changed (each old cell kept in the backup first)',
    change: () => targetIdJob_() },
  /* THE DOCKET HEADER'S LISTS SAY tasks (owner, 20 Dec): each stored docket header whose lists still hold the old key written again through the one Docket write, which stores `tasks`; every row kept (backup first). */
  { id: 'docket-cell-tasks-20dec', proof: () => proofDocketCellTasks_(), backups: ['backup_docket_cell_tasks_20dec'], retry: true,
    what: 'each docket header row whose lists still hold the old key written again under the new one; every person\'s Docket reads the same before and after (each old header in the backup first)',
    change: () => docketCellTasksJob_() },
  /* THE COLUMNS UNDER THEIR NEW NAMES (owner, 20 Dec): each old header cell renamed in place (core.gs colOldName_), cells untouched; the code reads both. */
  { id: 'col-names-20dec', proof: () => proofColNames_(), backups: ['backup_col_names_20dec'], retry: true,
    what: 'each old column header renamed in place to its new name (target_id, target_task, extras), no cell under it changed (each old header in the backup first)',
    change: () => colNamesJob_() },
  /* THE TASKS TAB UNDER ITS GLOSSARY NAME (owner, 20 Dec): the store's tab copied whole as tasks under the write lock (the old tab kept, every row backed up first); readers take tasks once it exists (constants.gs TAB). */
  { id: 'tasks-tab-20dec', proof: () => proofTasksTab_(), backups: ['backup_tasks_tab_20dec'], retry: true,
    what: 'the store\'s tab copied whole under its glossary name, tasks, under the write lock; the old tab kept as it was (every row in the backup first)',
    change: () => tasksTabJob_() },
  /* NOTES IN THE STORE (owner, 15 Dec: "yeah, sure to number 3"): every claude_notes row copied into the store as a claude_note (the tab kept). */
  { id: 'claude-notes-15dec', proof: () => proofClaudeNotes_(), backups: ['backup_claude_notes_15dec'], retry: true,
    what: 'every note for Claude copied from its old tab into the store, nothing changed in the tab (its rows kept in the backup first)',
    change: () => claudeNotesJob_() },
  /* NO FREE-TYPED LABEL (owner, 21 Dec): each Docket task's old film or tool category taken off through the one Docket write, by position; every task kept (backup first). */
  { id: 'category-gone-21dec', proof: () => proofCategoryGone_(), backups: ['backup_category_gone_21dec'], retry: true,
    what: 'each Docket task still holding the old film or tool category word loses it, through the one Docket write; every task kept in its place (each whole Docket in the backup first)',
    change: () => categoryGoneJob_() },
  /* A JOB GOES ONCE PROVEN LIVE (owner, 13 Dec: fewest parts): its entry and its own file are deleted; the runner keeps no list of them. Its
     MIGRATED_<id> script property stays, so an id is never reused: name a new job with its date. Every job up to 12 Dec ran, was proven and is cut; so are lists-real-13dec, lesson-tasks-13dec, chess-key-13dec, cell-keys-gone-13dec and core-place-14dec. */
  /* `places-kind-26dec` ran and is cut (26 Dec): its rule took a person with no login for a place and caught real people (put back by hand from
     backup_places_kind_26dec); its id spent, never to run again. A place is known by a positive fact only (its goal `place`, or a place row). */
  /* `docket-tidy-20dec` ran (20 Dec: four of the owner's tasks gone, hand-typed categories off; backup_docket_tidy_20dec); its id spent: a
     Docket write keeps row ids in place, so the deleted tasks' ids now hold other tasks and a re-run would cut those. */
];
