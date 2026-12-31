/* @family. — 00_constants.gs (1 of 8) THE TOP-LEVEL VALUES IN THE ORIGINAL ORDER (jobs, migrations and ACTION_ACCESS follow in access.gs). § */
/* SIGNING IN'S NUMBERS (booking.gs, booking-auth.gs, post-account.gs): data/settings/settings.json `signIn`, named as the code reads them. */
const AUTH = (s => ({ FREE_TRIES: s.freeTries, WAITS: s.waits, QUIET_HOURS: s.quietHours,
  MOVE_DAYS: s.moveDays, SIGN_UPS_HOUR: s.signUpsPerHour }))(SHARED_SETTINGS.signIn);

/* @family. — backend (hermes) Rewritten against the eleven-tab database. § */

/* BOTH OF THESE IDS POINTED AT AN .xlsx AND `SpreadsheetApp` CANNOT OPEN ONE. § */
/* THE LEDGER'S ID LIVES IN THE SCRIPT PROPERTY LEDGER_ID, not in this public repo (seeded 17 Nov by the
   interim release). Order: the property, then the bound spreadsheet, else an error naming the property. */
let LEDGER_ID_CACHE_ = '';
function ledgerId_() {
  if (LEDGER_ID_CACHE_) return LEDGER_ID_CACHE_;
  let id = scriptProps_().getProperty('LEDGER_ID') || '';
  if (!id) { try { const ss = SpreadsheetApp.getActive(); if (ss) id = ss.getId(); } catch (err) { /* standalone project */ } }
  if (!id) throw new Error('No Ledger id: set the Script Property LEDGER_ID (Project Settings > Script properties).');
  return (LEDGER_ID_CACHE_ = id);
}

/* THE OTHER TWO FILES, AND WHY THERE ARE THREE OF THEM. § */
/* ---------- `SETTINGS_ID` WAS HERE, AND THERE ARE TWO SPREADSHEETS NOW § */
/* `LIBRARY_ID` WAS HERE. § */

/* `installSheetWatch` walks this to put an edit trigger on every file, so a fourth database is one line here and nothing else. § */
/* THE QUESTIONS' BOOK (22 Dec: the Ledger too large to edit; backend/ledger-move.gs moved every other tab to a fresh Ledger): lib_questions is read
   from the book Script Property LIB_QUESTIONS_ID names (the old Ledger, read-only, until it has a book of its own), else from the Ledger. */
const libBookId_ = () => scriptProps_().getProperty('LIB_QUESTIONS_ID') || ledgerId_();
const FILES = { get ledger() { return ledgerId_(); }, get questions() { return libBookId_(); } };

/* ---------- WHICH FILE EACH TAB IS IN § */
/* MOVED TABS ARE NOT HERE (17 Nov): a kind in kinds.json ledger.moved is read and written in the tasks or events tab only (core.gs `read`). */
const WHERE = {
  /* THE STORE: one tab of tasks and one of events (kinds.json `ledger`); every moved kind lives here (core.gs `read`). */
  items:          { file: 'ledger' }, events_log: { file: 'ledger' },
  /* ONE ROW PER TASK (owner, 4 Dec): a kind is read here once its move is proven (tasks.gs). */
  tasks:          { file: 'ledger' },
  /* THE LIBRARY'S PRIVATE HALF (397): the words, answers and figures, filled by `library-to-ledger`; kept on their own tabs (kinds.json ledger.kept). */
  lib_questions:  { file: 'questions' },
  lib_projects:   { file: 'ledger' },
};
/* WHO GETS TOLD when something needs doing by hand. § */
const ADMIN_NAME = "@family.";

/* EVERY KIND OF EMAIL THIS SITE SENDS, AND WHICH OF THEM SOMEBODY MAY TURN OFF § */
/* THE DATA IS data/settings/settings.json `notifyKinds` (each email: the person's column that turns it off, whether it always goes); the words are text_('notify-<kind>-label|note|why'). */
const NOTIFY_KINDS = Object.fromEntries(Object.entries(SHARED_SETTINGS.notifyKinds).map(([k, d]) => {
  const K = {};
  Object.keys(d).forEach(f => { K[f] = d[f]; }); /* every fact the entry holds (col, always, hidden) */
  const said = { label: 'label', note: 'note' }; if (d.always) said.why = 'why';
  Object.keys(said).forEach(w => Object.defineProperty(K, w, { get: () => text_('notify-' + k + '-' + w), enumerable: true }));
  return [k, K];
}));

/* BACKEND_VERSION is derived (owner queue 29 Nov, 9: version from the code, never typed): tools/cards-gen.js writes it into cards-gen.gs. */
const SITE_URL = "https://halexdias31-pixel.github.io/family/";

/* EVERY TAB NAME CODE READS BY. A kind in kinds.json ledger.moved is read through the items/events store
   (core.gs `read`), so these stay as names; only ledger.kept are real tabs (WHERE). */
const TAB = {
  people: 'people', qualifications: 'qualifications', library_cards: 'library_cards',
  venues: 'venues', jobs: 'jobs', events: 'events', terms: 'terms',
  pricing: 'pricing',
  config: 'config', options: 'options', trips: 'trips', rooms: 'rooms',
  promo_codes: 'promo_codes',
  exams: 'exams',
  records: 'records',
  herd: 'herd',
  facts: 'facts',
  /* The one tasks tab and the one events tab (kinds.json `ledger`). */
  items: 'items', events_log: 'events_log', tasks: 'tasks',
  /* Every receipt ever issued, kept as it was issued. See the schema below. */
  receipts: 'receipts',
  /* The calendar of festivals, as rules rather than dates — see the schema. */
  holidays: 'holidays',
  /* What each learner drew on a question — see SCHEMA.answers. */
  answers: 'answers',
  /* Every answer each learner sent, and its verdict — see SCHEMA.entries. */
  entries: 'entries',
  /* What the weekly parent email sent, or would have — see SCHEMA.digest_log. */
  digest_log: 'digest_log',
  /* A question somebody reported — see SCHEMA.reports. */
  reports: 'reports',
  /* An application to teach — see SCHEMA.applications. */
  applications: 'applications',
  /* A note for Claude on a widget or card — see SCHEMA.claude_notes. */
  claude_notes: 'claude_notes',
  /* What broke on a phone — see SCHEMA.client_errors. */
  client_errors: 'client_errors',
  /* How the site felt on real phones (920) — see SCHEMA.health_log. */
  health_log: 'health_log',
  /* Who changed somebody else's settings — see SCHEMA.lens_log. */
  lens_log: 'lens_log',
  /* What the Reels column shows. One row is one slide: a subject, a heading, a line or two, and a
     few words to find a photograph by — see SCHEMA.facts. */
  posts: 'posts', post_votes: 'post_votes',
  post_reactions: 'post_reactions',
  /* Phone notifications (492): switched off (owner, Mark 1); the rows stay stored. */
  push_tokens: 'push_tokens',
  family: 'family',
  /* THE LIBRARY'S PRIVATE HALF (397) — read a row at a time by `libContent_`, never through `read()`: see LIB_FILES. */
  libQuestions: 'lib_questions', libProjects: 'lib_projects', libLog: 'lib_log'
};


/* ---------- THE LIBRARY'S PRIVATE HALF, IN THE LEDGER (397) ----------
   These details live only in the Ledger, a tab per file; `library-to-ledger` copied them from LIB_SOURCE_COMMIT. */
const LIB_SOURCE_COMMIT = 'a237c8a7e4005e72ca22419579d3ff92722921dd';
const LIB_SOURCE_RAW = 'https://raw.githubusercontent.com/halexdias31-pixel/family/' + LIB_SOURCE_COMMIT + '/';
/* `prefix` is the item's id on the wire (`q:<row_id>`); `id` the columns that make it; `skip` a column whose rows stay
   public whole (a teaching animation draws the splash for everybody). Order here is the copy's order. */
/* LIB_FILES (each library file's tab, id columns and private details) is written into cards-gen.gs from kinds.json `library` by tools/cards-gen.js. */
/* A CELL HOLDS 50,000 CHARACTERS; a task's JSON is cut at 40,000 into up to six cells (the largest is 87,440). */
const LIB_PARTS = 6;
const LIB_CELL = SHARED_SETTINGS.storeLimits.libCell;
/* AT MOST THIS MANY TASKS IN ONE `libItems` CALL — one question with its stems and parts, and the next few. */
const LIB_PER_CALL = SHARED_SETTINGS.storeLimits.libPerCall;

/* ---------- SCHEMA, AND KEEPING IT IN STEP § */
/* THE TABS' COLUMNS ARE THE SCHEMA'S (owner queue 29 Nov, 8): kinds.json `ledger.columns` (each column's note in `ledger.columnsSay`), as SCHEMA in cards-gen.gs. */

/* Every tunable, with a plain-English note and a starting value. § */
/* FAVOURITE LINKS (509): how many one person keeps, and how long a title and an address may be. */
/* TYPED TEXT KEPT BY ITS KIND (settings.json limits, one cap per meaning): a tag, a name or title, one line, a note. because: word:notice (a person can notice only a few tasks at once) */
const TAG_MAX = SHARED_SETTINGS.limits.tagMax, NAME_MAX = SHARED_SETTINGS.limits.nameMax, LINE_MAX = SHARED_SETTINGS.limits.lineMax, NOTE_MAX = SHARED_SETTINGS.limits.cellMax, PUSH_MAX = SHARED_SETTINGS.limits.pushMax; // a note is one cell; a push one payload. because: world:standards
/* THE CONFIG TAB'S STARTING ROWS ARE DATA: data/settings/settings.json `configSeeds` ([key, value, note]). */
const CONFIG_DEFAULTS = SHARED_SETTINGS.configSeeds;

/* ---------- A SEED THAT MOVED: `[key, the old value, the old note]` § */
const CONFIG_RESEEDED = [
];

/* ---------- THE CONFIG KEYS NO PHONE IS SENT § */
/* THE BUSINESS'S HOME ADDRESS (owner, 28 Nov) is the owner's home: never sent; a phone is sent only its town and area (`policyArea_`). */
const POLICY_ADDRESS_KEY = 'policy_address';
/* the uploaded papers' folder (backend/papers-drive.gs): read by the papers run only, never sent to a phone */
const PAPERS_FOLDER_KEY = 'papers_folder';
/* the videos' folder (backend/videos-drive.gs): read by the backend only, never sent to a phone */
const VIDEOS_FOLDER_KEY = 'videos_folder';
/* his reels' folder (owner, 13 Dec: short portrait videos in his Drive are media tasks like films): every video under it is a Reel; backend only */
const REELS_FOLDER_KEY = 'reels_folder';
const CONFIG_PRIVATE = [POLICY_ADDRESS_KEY, PAPERS_FOLDER_KEY, VIDEOS_FOLDER_KEY, REELS_FOLDER_KEY];
/* THE BUSINESS PROFILE'S ROWS (owner, 28 Nov: the business is an account like any other): the config keys `business:save` may write, admin only. */
/* POLICY_KEYS is written into cards-gen.gs from kinds.json cells.business.details (one list). */
/* THE RULES (496): config's `rules` row, `{set, hist}`; js/rules.js registers each rule. A locked one is in RULES_LOCKED and never saved universal. */
const RULES_KEY = 'rules';
/* THE IDS AND THE LOCKED ONES ARE settings.json `siteRules` (SHARED_SETTINGS); tools/shared-lists.js holds js/rules.js to them. */
const RULE_IDS = SHARED_SETTINGS.siteRules.ids;
const RULES_LOCKED = SHARED_SETTINGS.siteRules.locked;
/* The rules row's longest (it once shared the layout's cap). */
const RULES_MAX = SHARED_SETTINGS.limits.rulesMax;
/* THE SITE'S OWN WORDS (497): one config row of {key: text} an admin types in place over the code's; a piece's longest, and the whole row's. */
const WORDS_KEY = 'words';
const WORDS_PIECE_MAX = SHARED_SETTINGS.limits.wordsPieceMax;
const WORDS_MAX = SHARED_SETTINGS.limits.wordsMax;
/* THE MOST CHARACTERS ONE SCRIPT PROPERTY SURELY HOLDS: its byte cap over the most UTF-8 bytes a UTF-16 unit takes (RFC 3629). because: world:standards */
const PROP_CHARS = Math.floor(SHARED_SETTINGS.safety.google.propertyValueBytes / 3);


/* The option lists the CODE owns. § */
const OPTION_DEFAULTS = SHARED_SETTINGS.optionSeeds; /* data/settings/settings.json `optionSeeds` */

/* ---------- THE CHEAT SHEET COMPONENTS, AS ROWS § */

/* RENAME A VALUE EVERYWHERE IT IS USED. § */
const RENAMEABLE = [
  ['options',   ['value']],
  ['pricing',   ['label']],
  /* NOT JUST THE SUBJECT. § */
  /* ---------- A RENAME NO LONGER REACHES THE LIBRARY, AND THAT HAS TO BE SAID § */
  ['jobs',      ['subject', 'level']],
  ['qualifications', ['subject', 'level']],
  ['exams',     ['subject']],
  ['trips',     ['subject']],
];

/* ---------- TAB ACCESS § */
const _cache = {};
/* ---------- AND WHAT THE PEOPLE TAB SAYS ABOUT CHILDREN, WORKED OUT ONCE PER REQUEST § */
let KID_MEMO_ = null;
/* ---------- AND WHO THE NET IS WORKING FOR, THIS REQUEST § */
let NET_VIEWER_ = null;
/* A SIGN-IN'S PROPERTY WRITES, AS ONE (31 Dec: live, Pages red on "the payload took 10.2 s"; each User Properties write on the crowded store
   cost 0.2-1.2 s, a sign-in made two, the queued event row and the session): the event row is held here and written with the session, one
   setProperties (booking.gs authNewSession_). Set only by a sign-in (dopost.gs), null otherwise. tools/checks/signed-in-cost.js */
let SIGN_IN_WRITES_ = null;
/* HOW MANY EARLIER WHOLE NAMES `name_was` KEEPS. § */
const NAME_WAS_KEEP = 10;

/* ---------- A WRITE THAT GOES NOWHERE § */
let WRITE_MISSES = [];

/* ---------- THE CALLBACK, WHEN THE PAGE CANNOT MAKE AN ORDINARY REQUEST § */
let JSONP_CB = '';

/* ---------- SMALL HELPERS -------------------------------------------------------------------- */
const key = v => S(v).toLowerCase().replace(/[^a-z0-9]/g, '');   // name match that ignores spacing
const TRUE_ = v => /^(true|yes|1|✓)$/i.test(S(v));
/* A blank flag means YES. § */
const ON_ = v => S(v) === '' || TRUE_(v);

/* ---------- AVAILABILITY ---------------------------------------------------------------------
   One cell, "m13,m14,tu09", replacing 77 TRUE/FALSE columns. */
const AVAIL_DAYS  = SHARED_SETTINGS.days.map(([code, day]) => [code, day.slice(0, 3)]);
/* ---------- THREE LIBRARY CARDS, AS NINE FORM DETAILS OVER ONE CELL § */
/* ONE TEST, EVERY READER. § */
const LIBRARY_FIELD = /^lib\d+_(name|no|pin)$/;

/* ---------- THE OTHER PHOTOGRAPHS: ONE DETAIL, THE CELL ITSELF (owner, 2 Dec: no limits) — links joined by " | ", as many as they give. */
const PHOTO_FIELDS = ['photos'];
const PHOTO_FIELD = /^photos$/;

/* ---------- YOUR PICTURE CAN BE ONE OF OURS § */
/* OURS ARE data/settings/settings.json `pictures`, as SHARED_SETTINGS.pictures (cards-gen); js/links.js PFP_ART draws each. */
const PFP_PICTURES = SHARED_SETTINGS.pictures;
const PFP_CHOICES = PFP_PICTURES.map(p => 'pfp:' + p);

/* ---------- THE QUALIFICATIONS: ONE DETAIL, NO LIMIT (owner, 2 Dec: no limits) — a JSON list, each {subject, level, board, grade, received, teach, spec};
   kept as rows of the `qualifications` tab (qualsIn/qualsOut in core.gs). */
const QUAL_FIELDS = ['quals'];
/* ---------- THE JOBS: ONE DETAIL, THE CELL ITSELF (owner, 2 Dec: no limits) — a JSON list, each {role, where, from, to (or "now")}. */
const JOB_PARTS = PERSON_PARTS.jobs; /* schema.json jobs `parts` */
const JOB_FIELDS = ['jobs'];
const JOB_FIELD = /^jobs$/;
/* THE INTRO VIDEO'S LIMITS, asked on the phone before sending and again here: about a minute, 100 MB. */
const VIDEO_MAX_BYTES = SHARED_SETTINGS.storeLimits.videoMaxBytes;
/* THE SCRIPT PROPERTY HOLDING THE PRIVATE FOLDER'S ID — made on the first upload, never written in the repository. */
const VIDEO_FOLDER_PROP = 'TUTOR_VIDEOS_FOLDER';
/* The Drive folders the backend makes by name when no id is stored. § */
const FOLDERS_ = { video: 'Tutor videos', taskFiles: 'Task files' };
const VIDEO_FOLDER_NAME = FOLDERS_.video;
/* a file on a task (post-account.gs postTaskFile_): one request's base64, about 20 MB of file; Apps Script holds no more in one call */
const TASK_FILE_MAX_B64 = SHARED_SETTINGS.storeLimits.taskFileMaxB64;
/* `_received`, `_teach` AND `_spec` ARE THE THREE THE TASK GREW, and they replace two pages. § */
const QUAL_FIELD = /^quals$/;


/* ---------- A DATE OF BIRTH IS THREE NUMBERS SOMEBODY REMEMBERS, NOT A DATE THEY PICK § */
/* THE PHONE AS A COUNTRY CODE AND A NUMBER, one cell (`phone`, "+44 7700 900123") — see
   `phoneOut`/`phoneIn` in js/shared.js. The codes offered, the first the default, are data/settings/settings.json phoneCodes (OPTION_SOURCES). because: world:wikidata */
const PHONE_FIELDS = PERSON_PARTS.phone; /* schema.json phone `parts` */
const PHONE_FIELD = /^phone_(cc|no)$/;
const PHONE_CODES = OPTION_SOURCES.phoneCodes;
const DOB_FIELDS = PERSON_PARTS.date_of_birth; /* schema.json date_of_birth `parts` */
/* ONE TEST, EVERY READER — the `LIBRARY_FIELD` argument, and for the same three jobs: keeping these
   three out of the column check, out of `wanted`, and out of what `profileOf_` reads as a column. */
const DOB_FIELD = /^dob_[dmy]$/;

/* ---------- AND THE COLUMNS THAT ARE EDITED AS A DATE PICKER RATHER THAN AS TEXT § */
const DATE_COLS = KIND_PAGES.person.groups.dates;
/* ---------- NINE TILL NINE, THE SAME SPAN AS THE BOOKING GRID (owner, 11 Nov; codes extended, never renumbered) § */
/* the keeper's settled way (data/settings/settings.json choices): choices:day-parts. because: keeper */
const AVAIL_HOURS = Array.from({ length: 24 }, (_, h) => h); // because: world (owner, 2 Dec: any hour of the day is bookable; each task is in a place at a time)
/* ONE OF EACH SMALL JOB the backend wrote several ways (owner, 9 Dec: the same job written once): an availability cell's code (a day's
   letter and its hour, "m09"), the time now (or at) in the site's zone in a format, and a key nobody can guess (two UUIDs, hex alone). */
function availCode_(p, h) { return p + String(h).padStart(2, '0'); }
function tzNow_(fmt, at) { return Utilities.formatDate(at || new Date(), SHARED_SETTINGS.tz, fmt); }
function secretKey_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').toLowerCase(); }

/* ---------- PEOPLE --------------------------------------------------------------------------- */
const ROLE_LABEL = 'Account'; /* every account is the same (owner, 9 Dec): one label */

/* ---------- AND A TICKED TUTOR IS A TUTOR THE BUSINESS HAS NOT SAID YES TO YET § */
const SITE_TASK = SHARED_SETTINGS.siteTask; /* said once: settings.json siteTask */
const LISTED_PENDING = SHARED_SETTINGS.listedPending; /* said once: settings.json listedPending */

/* POSTCODES INTO COORDINATES. § */
/* THE POSTCODES I COULD VERIFY, from each council's own pages. § */
/* ---------- `KNOWN_FAMILIES` WAS HERE, AND IT WAS REAL CHILDREN'S NAMES IN A PUBLIC REPOSITORY § */


/* ---------- THE MAP, FROM OPENSTREETMAP § */


/* The folder, written in. § */
const POSTS_FOLDER = '1piJQHYQ2h3I_f3ullEmDcNn_RGti4VVw';


const WORKING_LINK = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]{10,})\/view$/;
/* THE WHOLE VOCABULARY OF `submissions.verdict`: § */
/* AN OLD ROW'S FEEDBACK, cut to this when read (nothing writes it now: only code marks, owner 4 Dec). */
/* A SUBMISSION'S KEY IS THE QUESTION'S (`q:<id>`), never the phone's box key: `ans:u:<person>:` stripped, as `subKeyOf_` (submit.js) does — the old photo path sent the box key, and those rows never came back to the box. */
const answerEntryKey_ = k => String(k == null ? '' : k).trim().replace(/^ans:(?:u:[^:]+:)?/, '');
/* `back`: the person takes back what they said they did (a Docket item's I did it, owner 3 Dec). `forgot`: the person forgot the question
   they answered (fact `persons`: a person can forget a task they know): the rows before it are kept, the question asked as new. because: persons */
/* ONLY CODE MARKS (owner, 4 Dec): no tutor's or AI's verdict is a word of it. because: keeper */
/* `said`: what is typed into a task's pill that is not its done (owner, 9 Dec: the one pill): a private note, not marked, not wrong, no done. */
const ANSWER_ENTRY_VERDICT = /^(said|right|wrong|sent|back|forgot|rule:\d{1,3}\/[1-9]\d{0,2})$/;
/* AND THE PHONE'S NAME FOR A PRESS — its clock in ms, a dash, a random tail (`subId_` in js/submit.js).
   Checked for its shape so a retried send is recognised and nothing else rides in the column. */
const ANSWER_ENTRY_ID = /^(\d{10,16}-[a-z0-9]{3,16}|s[a-z0-9]{9,24})$/; /* what a person sent before keeps its id; new ones are newId_('s'). because: persons */
/* AND HOW LONG A QUESTION'S NAME MAY BE. § */
const ATTEMPT_LABEL_MAX = SHARED_SETTINGS.limits.attemptLabelMax;
/* AND A QUESTION'S WORDS — SCHEMA.entries. § */
const ATTEMPT_WORDS_MAX = SHARED_SETTINGS.limits.attemptWordsMax;


/* ---------- APPLYING TO TEACH (400) ---------- */

/* ---------- HOW MUCH OF AN ANSWER THE SHEET KEEPS — SCHEMA.answers AND SCHEMA.entries § */
const ANSWER_TEXT_MAX = SHARED_SETTINGS.limits.cellMax;


const DIGEST_RUN = 'weeklyDigestRun';
/* `DIGEST_BOOKED`: the hour `installWeeklyDigest` booked the email at, kept in Script Properties. § */
const DIGEST_BOOKED = 'DIGEST_BOOKED_HOUR';
/* THE MOST THE SHARED <style> BLOCK MAY GROW BY (`digestSlim_`): Gmail drops a <style> past 16 KB whole, and every colour with it. */
const DIGEST_STYLE_MAX = SHARED_SETTINGS.storeLimits.digestStyleMax;

/* ---------- WHAT THE BUSINESS IS CALLED, ON THE SERVER § */
const BRAND_NAME = '@family.';

/* ---------- THE SHEET'S WORDS AND THE APP'S WORDS § */

/* ---------- THE FOUR DETAILS THAT ARE THE QUOTE § */
/* THE PROFILE DETAIL GROUPS ARE kinds/person.json `groups` (KIND_PAGES, cards-gen.gs); none is typed here. because: word:derive (least work: a copy is work that helps nobody) */
const PERSON_GROUPS = KIND_PAGES.person.groups;
const PRICING_FIELDS = PERSON_GROUPS.quote;
/* AN EXTRA SEAT COSTS AT MOST WHAT THE FIRST STUDENT DOES (620): the tutor's share of it, 0 to 1 of the rate. */
const SEAT_RATE_MAX = 1;

/* ---------- AND THE BUSINESS'S CUT OF AN EXTRA SEAT, WHICH IS ON THE RATE PAGE AND NOT THE FIFTH OF THEM § */
/* WHO A TUTOR ANSWERS TO, a tutor's own choice (owner, 13 Nov: a manager who poaches loses tutors). `managerRefusal_` checks it. */
const MANAGER_FIELD = 'manager';

/* ---------- THE AGES A TUTOR MAY SAY THEY TEACH, AS ONE LIST THE FORM AND THE RULE BOTH READ § */
const AGE_FIELDS = PERSON_GROUPS.ages;
const AGE_OPTIONS = SCHEMA_LISTS.age; /* settings.json oneSchema lists.age */

/* ---------- HOW LONG A SESSION WITH THEM IS, SHORTEST TO LONGEST — WRITABLE SINCE docs/history/330 § */
const LESSON_FIELDS = PERSON_GROUPS.session;
const LESSON_OPTIONS = SCHEMA_LISTS.sessionHours;

/* ---------- WHAT A PERSON MAY EDIT: schema.json kinds.person.details `edit` (PERSON_EDIT, tools/cards-gen.js), a detail in PAGE_PARTS_ standing for
   its parts (availability: every hour's slot). because: word:derive (least work: a copy is work that helps nobody) */
const PAGE_PARTS_ = () => ({ availability: AVAIL_DAYS.reduce((a, [p]) => a.concat(AVAIL_HOURS.map(h => availCode_(p, h))), []) });
const editOf_ = who => { const parts = PAGE_PARTS_(); return [].concat(...PERSON_EDIT[who].map(f => parts[f] || [f])); };
/* `RESOURCE_GROUPS` WAS HERE — the seven sections of the admin form that relabelled a paper, and `RESOURCE_EDITABLE` was its flattened allow-list. § */

/* ONE map: which list in `options` fills a detail's dropdown. § */
const FIELD_OPTIONS = {
  borough: 'borough', city: 'city', town: 'town', focus: 'subject',
  // resources
  subject: 'subject', document_type: 'document_type', key_stage: 'key_stage',
  tier: 'tier', exam_board: 'exam_board', exam_wave: 'exam_wave',
  company: 'company', band_type: 'band_type',
};
/* ---------- AND THE LISTS THE CODE OWNS, sent in the same `validations` shape § */
const FIELD_FIXED = { age_min: AGE_OPTIONS, age_max: AGE_OPTIONS,
                      min_hours: LESSON_OPTIONS, max_hours: LESSON_OPTIONS,
                      get travel_mode() { return travelModeDetail_().options; } }; // because: word:derive (least work: a copy is work that helps nobody)
/* `RESOURCE_OPTIONS` WAS AN ALIAS FOR `FIELD_OPTIONS`, kept because the resource form read it under that name. § */

const VENUE_FIELDS = editOf_('venue');
const flat = g => Object.keys(g).reduce((a, k) => a.concat(g[k]), []);
const PROFILE_EDITABLE = [...new Set([].concat(editOf_('tutor'), editOf_('client'), editOf_('student')))];
// Admin-only. `role` decides what someone can see and do, so it can't be self-served — and it's a
// comma list, because holding two roles is normal rather than an exception.
const PROFILE_READONLY = editOf_('admin');

/* WHAT A PERSON MAY CALL THEMSELVES `handle` IS NOT IN `PROFILE_EDITABLE` AND MUST NOT BE. § */

/* `HANDLE_COOLDOWN_DAYS` WAS HERE — a month between handle changes, because a blocklist is a floor and never a ceiling and somebody free to type variations wins § */

/* ---------- A MONTH ON WHAT A TUTOR CHARGES § */
const PRICING_COOLDOWN_DAYS = SHARED_SETTINGS.limits.pricingCooldownDays;

/* A HANDLE'S SHAPE (HANDLE_SHAPE) is js/form.js's, js/shared.js. */

/* NAMES THAT WOULD SPEAK FOR THE BUSINESS. Someone called @office or @admin messaging a parent is
   not rude, it is a person with the school's voice — and the roles system cannot help, because the
   name is what the parent reads. */
const HANDLE_RESERVED = SHARED_SETTINGS.handle.reserved; /* data/settings/settings.json `handle` */

/* ---------- THE WORDS, AND WHAT THIS LIST IS AND IS NOT § */
const HANDLE_BLOCKED = SHARED_SETTINGS.handle.blocked;

/* ---------- AND THE INNOCENT WORDS THOSE STRINGS ARE INSIDE § */
const HANDLE_ALLOWED = SHARED_SETTINGS.handle.allowed;

const ROOM_GROUPS = SHARED_SETTINGS.roomGroups; /* data/settings/settings.json `roomGroups` */
const ROOM_EDITABLE = flat(ROOM_GROUPS);


/* A BOOKING IS BOOKED AT ONCE (owner, 3 Dec): no stages, no answers, no paying on the site; the events log says only who booked and who
   took a booking away, and a person on a booking is booked. because: keeper+persons (each adult chooses their own way) */
const EV_BOOK = 'Book';


/* ---------- COLUMNS (generated) ---------- */
/* ---------- END COLUMNS ---------- */

