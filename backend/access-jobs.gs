/* ---------- THE SHEET CATCHES UP WITH THE CODE, BY ITSELF § */
const MIGRATIONS = [
  /* CHESS KEYED AS EVERY TASK (docs/schema-plan.md step 5): the chess task's records moved from its old kind key to task:chess, so its `key` can go (backup first). */
  { id: 'chess-key-13dec', proof: () => proofChessKey_(), backups: ['backup_chess_key_13dec'], retry: true,
    what: 'the chess task\'s records moved from its old key (chess:chess) to the key every task has (task:chess), nothing else changed (each old key kept in the backup first)',
    change: () => chessKeyJob_() },
  /* EVERY LIST DETAIL A REAL LIST (owner, 13 Dec: Science › KS2 offered "KS1, Animals, including humans"): shared_with, people, tags and files stored as arrays, never comma strings (backup first). */
  { id: 'lists-real-13dec', proof: () => proofListsReal_(), backups: ['backup_lists_real_13dec'], retry: true,
    what: 'every list detail (shared with, people, tags, files) still held as a comma-joined string written as a real list of its parts, in the same cell, nothing else changed (each old cell kept in the backup first)',
    change: () => listsRealJob_() },
  /* THE READING PLANS' LAST KEYS GONE (owner, 11 Dec: reading stops cycling): the owner's todo cell, and so his docket header row, without its old top-level keys (backup first). */
  { id: 'cell-keys-gone-13dec', proof: () => proofCellKeysGone_(), backups: ['backup_cell_keys_gone_13dec'], retry: true,
    what: 'the owner\'s todo: the old reading plans\' top-level keys removed from his cell and docket header row, every list and item kept (backup first)',
    change: () => cellKeysGoneJob_() },
  /* A JOB GOES ONCE PROVEN LIVE (owner, 13 Dec: fewest parts): its entry and its own file are deleted; the runner keeps no list of them. Its
     MIGRATED_<id> script property stays, so an id is never reused: name a new job with its date. Every job up to 12 Dec ran, was proven and is cut. */
];
