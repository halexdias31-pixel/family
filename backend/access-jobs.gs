/* ---------- THE SHEET CATCHES UP WITH THE CODE, BY ITSELF § */
const MIGRATIONS = [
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
  /* THE ENTRIES TAB UNDER ITS GLOSSARY NAME (owner, 20 Dec): the old answers tab copied whole as entries (the old tab kept, every row backed up first); readers take entries once it exists (constants.gs TAB). */
  { id: 'entries-tab-20dec', proof: () => proofEntriesTab_(), backups: ['backup_entries_tab_20dec'], retry: true,
    what: 'the old answers tab copied whole under its glossary name, entries; the old tab kept as it was (every row in the backup first)',
    change: () => entriesTabJob_() },
  /* NOTES IN THE STORE (owner, 15 Dec: "yeah, sure to number 3"): every claude_notes row copied into the store as a claude_note (the tab kept). */
  { id: 'claude-notes-15dec', proof: () => proofClaudeNotes_(), backups: ['backup_claude_notes_15dec'], retry: true,
    what: 'every note for Claude copied from its old tab into the store, nothing changed in the tab (its rows kept in the backup first)',
    change: () => claudeNotesJob_() },
  /* ONE WORD PER CATEGORY (owner, 20 Dec): a task's synonym category (video, media) renamed to its one word (film), nothing else changed (backup first). */
  { id: 'category-one-20dec', proof: () => proofCategoryOne_(), backups: ['backup_category_one_20dec'], retry: true,
    what: 'each task whose category is a synonym (video, media) given its one word (film), nothing else changed (each old word kept in the backup first)',
    change: () => categoryOneJob_() },
  /* CHESS KEYED AS EVERY TASK (docs/schema-plan.md step 5): the chess task's records moved from its old kind key to task:chess, so its `key` can go (backup first). */
  { id: 'chess-key-13dec', proof: () => proofChessKey_(), backups: ['backup_chess_key_13dec'], retry: true,
    what: 'the chess task\'s records moved from its old key (chess:chess) to the key every task has (task:chess), nothing else changed (each old key kept in the backup first)',
    change: () => chessKeyJob_() },
  /* A TASK'S PEOPLE A REAL LIST (13 Dec, after lists-real-13dec): a task's person_id held as a comma string written as the array of its ids (backup first). */
  { id: 'person-list-13dec', proof: () => proofPersonList_(), backups: ['backup_person_list_13dec'], retry: true,
    what: 'every task\'s people (person_id) still held as a comma-joined string written as a real list of its ids, in the same cell, nothing else changed (each old cell kept in the backup first)',
    change: () => personListJob_() },
  /* THE READING PLANS' LAST KEYS GONE (owner, 11 Dec: reading stops cycling): the owner's todo cell, and so his docket header row, without its old top-level keys (backup first). */
  { id: 'cell-keys-gone-13dec', proof: () => proofCellKeysGone_(), backups: ['backup_cell_keys_gone_13dec'], retry: true,
    what: 'the owner\'s todo: the old reading plans\' top-level keys removed from his cell and docket header row, every list and item kept (backup first)',
    change: () => cellKeysGoneJob_() },
  /* THE SITE'S SETTINGS TASK UNDER SETTINGS (owner, 13 Dec): its row given category Settings, so it shows only when Settings is chosen (backup first). */
  { id: 'site-settings-category-13dec', proof: () => proofSiteSettings_(), backups: ['backup_site_settings_13dec'], retry: true,
    what: 'the site\'s settings task given category Settings, nothing else changed (its old cell kept in the backup first)',
    change: () => siteSettingsJob_() },
  /* A TASK'S LENGTH UNDER ITS ONE NAME (owner, 11 Dec: length is a core detail): a task's old `minutes` written as `length` (backup first). */
  { id: 'core-length-14dec', proof: () => proofCoreLength_(), backups: ['backup_core_length_14dec'], retry: true,
    what: 'every task\'s old minutes written as its length, the one name, nothing else changed (each old cell kept in the backup first)',
    change: () => coreLengthJob_() },
  /* A TASK'S PLACE UNDER ITS ONE NAME (owner, 11 Dec: place is a core detail): a task's place_id written as its place (backup first). */
  { id: 'core-place-14dec', proof: () => proofCorePlace_(), backups: ['backup_core_place_14dec'], retry: true,
    what: 'every task\'s place_id written as its place, the one name, where its place said nothing else; nothing else changed (each old cell kept in the backup first)',
    change: () => corePlaceJob_() },
  /* A JOB GOES ONCE PROVEN LIVE (owner, 13 Dec: fewest parts): its entry and its own file are deleted; the runner keeps no list of them. Its
     MIGRATED_<id> script property stays, so an id is never reused: name a new job with its date. Every job up to 12 Dec ran, was proven and is cut; so are lists-real-13dec and lesson-tasks-13dec. */
  /* THE OWNER'S TASKS TIDIED (owner, 20 Dec): four tasks gone, the hand-typed category off all but film and tool (backup first). */
  { id: 'docket-tidy-20dec', proof: () => proofDocketTidy_(), backups: ['backup_docket_tidy_20dec'], retry: true,
    what: "four of the owner's own tasks deleted for good and the hand-typed category taken off every one of his tasks but film and tool (his Docket backed up whole first)",
    change: docketTidyJob_ },
];
