/* ---------- THE SHEET CATCHES UP WITH THE CODE, BY ITSELF § */
const MIGRATIONS = [
  /* A LESSON IS A TASK (owner, 13 Dec: "a lesson is just a task with people and money involved"): every lesson row written as a task row, its people, place, when, link and price kept, the price seen by its maker alone (backup first). */
  { id: 'lesson-tasks-13dec', proof: () => proofLessonTasks_(), backups: ['backup_lesson_tasks_13dec'], retry: true,
    what: 'every lesson written as an ordinary task in the same row: its title from its subject, its people its tutor, learners and payer, its place, when, repeat, end, link and price kept, the price seen by its maker alone (each old cell kept in the backup first)',
    change: () => lessonTasksJob_() },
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
  /* A JOB GOES ONCE PROVEN LIVE (owner, 13 Dec: fewest parts): its entry and its own file are deleted; the runner keeps no list of them. Its
     MIGRATED_<id> script property stays, so an id is never reused: name a new job with its date. Every job up to 12 Dec ran, was proven and is cut; so is lists-real-13dec. */
];
