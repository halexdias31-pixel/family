/* ---------- THE SHEET CATCHES UP WITH THE CODE, BY ITSELF § */
const MIGRATIONS = [
  /* THE READING PLANS' LAST KEYS GONE (owner, 11 Dec: reading stops cycling): the owner's todo cell, and so his docket header row, without its old top-level keys (backup first). */
  { id: 'cell-keys-gone-13dec', proof: () => proofCellKeysGone_(), backups: ['backup_cell_keys_gone_13dec'], retry: true,
    what: 'the owner\'s todo: the old reading plans\' top-level keys removed from his cell and docket header row, every list and item kept (backup first)',
    change: () => cellKeysGoneJob_() },
  /* A JOB GOES ONCE PROVEN LIVE (owner, 13 Dec: fewest parts): its entry and its own file are deleted; the runner keeps no list of them. Its
     MIGRATED_<id> script property stays, so an id is never reused: name a new job with its date. Every job up to 12 Dec ran, was proven and is cut. */
];
