/* @family. — 00_constants.gs (1 of 8) THE TOP-LEVEL VALUES IN THE ORIGINAL ORDER (jobs, migrations and ACTION_ACCESS follow in access.gs). § */
/* SHARED:BEGIN — data/settings/settings.json (and default-pictures.json as `pictures`), written by `node tools/build.js`; edit the json, never this. */
const SHARED_SETTINGS = {"tz":"Europe/London","currency":"GBP","units":{"Gb":"gigabyte","Mb":"megabyte","Kb":"kilobyte","Minutes":"minute","Km":"kilometer"},"days":[["m","Monday"],["tu","Tuesday"],["w","Wednesday"],["th","Thursday"],["f","Friday"],["sa","Saturday"],["su","Sunday"]],"roles":{"ids":{"admin":{"aliases":["administrator"],"rank":"admin","fact":"keeper","self":false,"tier":"admin","label":"Keeper"},"tutor":{"aliases":["teacher"],"rank":"staff","fact":"teacher","self":true,"pending":true,"say":"You teach here. You join as everyone joins, then choose Teacher among your roles.","tier":"member","label":"Teacher"},"client":{"because":"should","aliases":["parent","guardian"],"app":"parent","rank":"client","fact":"carer","self":true,"say":"A parent or payer. You book and pay for sessions.","tier":"member","label":"Carer"},"student":{"because":"should","aliases":["kid","child","pupil"],"app":"kid","rank":"student","fact":"child","self":true,"say":"You are the one learning. Only @family. can change a student account back.","tier":"child","label":"Child"},"contact":{"aliases":[],"rank":"contact","fact":"person","self":false,"signIn":false,"tier":"anyone","label":"Person"}},"default":"client","guest":{"rank":"out","tier":"anyone","as":"child","keeps":false},"ranks":["contact","student","client","staff","admin"],"tiers":["anyone","member","child","admin"],"titles":{"head of boxing":"Head of Boxing","coach":"Coach"},"may":{"admin":{"tiers":["admin"]},"owner":{"tiers":["admin"],"owner":true},"prices":{"notTiers":["child","anyone"]},"staff":{"rank":"staff"},"signedIn":{"notTiers":["anyone"]},"grownUp":{"tiers":["member","admin"]}},"see":{"roles":["child","family","tutor","admin"],"words":{"student":"child","client":"family","member":"family","family":"family","staff":"tutor","tutor":"tutor","apprentice":"tutor","admin":"admin","business":"admin","site":"admin"}},"notify":["client","student","tutor","admin"],"form":["student","client","tutor","admin","contact"],"serves":{"tutor":["knowing","again","teaching","site","offer"],"client":["knowing","again","teaching","site","offer"],"student":["knowing","again","teaching","own","site"],"guest":["knowing","again","teaching","site"]}},"limits":{"cellMax":50000,"favUrlMax":2048,"tagMax":36,"nameMax":70,"lineMax":254,"pushMax":4096,"postcodeMax":8,"sources":{"cellMax":"world:standards: a Google Sheets cell holds at most 50,000 characters (support.google.com/drive/answer/37603); a typed answer is kept in one cell.","tagMax":"world:standards: a tag holds one id token; the longest standard one is a UUID's text form, 36 characters (RFC 9562 s.4, as crypto.randomUUID and Apps Script Utilities.getUuid write it).","nameMax":"world:standards: a person's full name, 70 characters (UK Government Data Standards Catalogue, Person Full Name; given and family name 35 each).","favUrlMax":"world:standards: the longest address the sitemaps protocol accepts, under 2,048 characters (sitemaps.org/protocol.html, <loc>); a favourite link's title is a name (nameMax).","postcodeMax":"world:standards: a UK postcode is at most 8 characters with its space (BS 7666; ONS Postcode Directory, pcds).","pushMax":"world:standards: a push message carries at most 4,096 octets (RFC 8030 s.7.2; Firebase Cloud Messaging data payload 4 KB).","lineMax":"world:standards: one line must hold a contact, and the longest is an email address, 254 characters (RFC 5321 s.4.5.3.1.3 path of 256 octets less its two angle brackets; RFC 3696 erratum 1690)."}},"siteRules":{"ids":["mag-items","speed-long","hear-lang","tap-44","search-icon","whole-widgets","library-one-card","tell-admin","kjv-admin","finder-members","admin-cols","people-no-merge","items-no-move","form-save-row"],"locked":["hear-lang","admin-cols","people-no-merge","items-no-move","form-save-row"]},"calendar":{"terms":["Autumn","Spring","Summer"],"because":"world:england","breaks":[{"name":"October half-term","sheet":"October Half Term","kind":"half","starts":"10-26"},{"name":"Christmas holidays","sheet":"Christmas Holiday","kind":"holiday","starts":"12-19"},{"name":"February half-term","sheet":"February Half Term","kind":"half","starts":"02-13"},{"name":"Easter holidays","sheet":"Easter Holiday","kind":"holiday","starts":"03-27"},{"name":"May half-term","sheet":"May Half Term","kind":"half","starts":"05-22"},{"name":"Summer holidays","sheet":"Summer Holiday","kind":"holiday","starts":"07-22"}],"kinds":{"term":{"say":"term","words":[]},"half-term":{"say":"half term","also":["half term"],"words":["half\\s*term"]},"holiday":{"say":"holiday","words":["holiday","christmas","easter","summer break","break"]}},"elevenPlus":{"because":"persons","say":"THE 11+ DATE IS A PLACE'S (owner, 3 Dec; persons: the law and schools where a child is set it): a student's date comes from their own borough on record, one entry per area a student has, each from that council's or test consortium's admissions page (cited world:<source>); an area with no reachable source has none, and no date is shown, never a guess.","areas":{},"gaps":"checked 3 Dec 2026: no student on record has a borough, so no area was fetched and no 11+ date is shown"},"exams":[{"id":"sats","name":"SATs","onOrAfter":"05-08","weekday":1,"_rule":"KS2 SATs week: the second Monday of May (STA)","say":"checked 29 Nov 2026: STA KS2 test weeks 13 May 2024, 12 May 2025, 11 May 2026, each the second Monday"},{"id":"gcse","name":"GCSE exams","onOrAfter":"05-07","weekday":4,"_rule":"JCQ summer series: the Thursday on/after 7 May","say":"checked 29 Nov 2026: JCQ/Ofqual give the June 2026 series as 7 May to 23 June (Thursday 7 May), as 9 May 2024 and 8 May 2025 were Thursdays; jcq.org.uk Key_Dates_June2026_FINAL.pdf"},{"id":"alevel","name":"A-level exams","onOrAfter":"05-07","weekday":4,"_rule":"JCQ summer series: the Thursday on/after 7 May","say":"checked 29 Nov 2026: JCQ/Ofqual give the June 2026 series as 7 May to 23 June (Thursday 7 May), as 9 May 2024 and 8 May 2025 were Thursdays; jcq.org.uk Key_Dates_June2026_FINAL.pdf"}],"sources":{"exams":"each weekday is JS getDay (0 Sunday): SATs 1, the second Monday of May (STA KS2 test weeks 13 May 2024, 12 May 2025, 11 May 2026); GCSE and A-level 4, the Thursday on/after 7 May (JCQ Key_Dates_June2026_FINAL.pdf; 9 May 2024, 8 May 2025 Thursdays)."}},"schoolYear":{"cutoff":{"GB":"09-01"},"country":"GB","sources":{"cutoff":"world:legislation: GB 09-01, the first day after July (Education Act 1996 s.579(1): the school year begins with the first term to begin after July; Education Act 2002 s.82: a pupil's key stage is set by the school year in which they attain an age).","isced":"derived from data/settings/isced.json school.uk.years: each upTo is the last year group at that ISCED level there (level 1 ends Year 6, level 2 Year 9, level 3 Year 13); Reception is Year 0 and ISCED 0 (UNESCO ISCED 2011, early childhood education); level 4 holds every year after 13 (99: no school year beyond)."},"isced":[{"upTo":0,"level":0,"name":"Early years"},{"upTo":6,"level":1,"name":"Primary"},{"upTo":9,"level":2,"name":"Lower secondary"},{"upTo":13,"level":3,"name":"Upper secondary"},{"upTo":99,"level":4,"name":"Post-secondary"}]},"levels":{"list":[{"level":"SATs","rung":1,"stages":["KS1","KS2"],"tiers":[],"says":["KS1","KS2","KS1 SATs","KS2 SATs"]},{"level":"11+","rung":0,"stages":["KS2"],"tiers":[],"says":[]},{"level":"KS3","rung":2,"stages":["KS3"],"tiers":[],"says":[]},{"level":"GCSE","rung":3,"stages":["KS4"],"tiers":["Foundation","Higher","Foundation Plus","Higher Plus"],"says":["KS4"]},{"level":"Functional Skills L2","rung":0,"stages":["KS4"],"tiers":[],"says":[]},{"level":"Level 2 Certificate","rung":0,"stages":["KS4"],"tiers":[],"says":["L2 Certificate"]},{"level":"A-Level","rung":4,"stages":["KS5"],"tiers":[],"says":["Alevel","A level","KS5"]},{"level":"AS","rung":0,"stages":["KS5"],"tiers":[],"says":["AS level","AS-level"]},{"level":"Theory test","rung":0,"ladder":false,"stages":[],"tiers":[],"says":[]},{"level":"ESL","rung":0,"ladder":false,"stages":[],"tiers":["A1","A2","B1","B2","C1","C2"],"says":["EFL","ESOL","CEFR"]},{"level":"University","rung":5,"stages":[],"tiers":["FHEQ 4","FHEQ 5","FHEQ 6","FHEQ 7"],"says":["Degree","Undergraduate","FHEQ","MSOR"]}],"sources":{"list":"derived from data/settings/isced.json school.uk: a rung is the place of a level's key stages in the school years' order, stages sharing an exam (KS1, KS2: SATs) on one rung — SATs 1, KS3 2, GCSE (KS4) 3, A-Level (KS5) 4 — and University 5, the first level after Year 13 (ISCED 6). Rung 0 is a level beside the ladder (11+, Functional Skills L2, Level 2 Certificate, AS share a stage with a rung-holder; Theory test and ESL are off it, `ladder: false`).","quals":"teachBelow, derived from each qualification's national level (gov.uk/what-different-qualification-levels-mean: RQF/FHEQ) set on the ladder's rungs above: level 2 (GCSE, IGCSE) = GCSE's rung 3; level 3 (A-Level, AS, IB, T Level, BTEC Nationals) = A-Level's rung 4; levels 4-6 (HNC, HND, Foundation Degree, Bachelor's) = University's rung 5; levels 7-8 (PGCE, Master's, Doctorate) = 6, above undergraduate University teaching. A qualification teaches every rung below its own."},"quals":{"certs":{"subjects":["PGCE","QTS","DBS","First Aid","DofE Gold"],"levels":["Basic","Standard","Enhanced"]},"because":"world:dfe","sources":{"teachBelow":"world:standards: each qualification's RQF/FHEQ level (gov.uk/what-different-qualification-levels-mean) on the ladder's rungs, as levels.sources.quals sets out; PGCE level 7."},"teachBelow":{"Doctorate":6,"Master's degree":6,"PGCE":6,"Bachelor's degree":5,"Foundation Degree":5,"HND":5,"HNC":5,"International Baccalaureate":4,"A-Level":4,"T Level":4,"BTEC":4,"AS":4,"IGCSE":3,"GCSE":3},"list":["Doctorate","Master's degree","PGCE","Bachelor's degree","Foundation Degree","HND","HNC","Diploma","Access to HE","International Baccalaureate","A-Level","T Level","BTEC","AS","IGCSE","GCSE","Certificate","11+","SATs","Entry Level","Enhanced","Standard","Basic"],"says":{"Degree":"Bachelor's degree","BA":"Bachelor's degree","BSc":"Bachelor's degree","Undergraduate":"Bachelor's degree","University":"Bachelor's degree","Masters":"Master's degree","MA":"Master's degree","MSc":"Master's degree","PhD":"Doctorate","IB":"International Baccalaureate"}}},"library":{"show":["generated","past-papers"]},"safety":{"keepDays":30,"backupKeepDays":7,"sources":{"keepDays":"owner, 30 Nov: the last 30 daily Ledger copies kept; logs stay 30 days; a migration backup goes once its job is proven, owner 4 Dec (his fact; no world measure sets it).","backupKeepDays":"refactor round 1, 5 Dec: a job's backup tab goes only once its job is proven AND it is at least 7 days old (a backup was deleted minutes after its job was proven)."},"google":{"source":"https://developers.google.com/apps-script/guides/services/quotas","sheetsSource":"https://support.google.com/drive/answer/37603","consumer":{"emails":100,"triggerMinutes":90,"urlFetches":20000},"workspace":{"emails":1500,"triggerMinutes":360,"urlFetches":100000},"sheetCells":10000000,"propertyValueBytes":9216}},"ownerDay":{"bounds":["00:00","08:00","16:00"],"night":{"starts":"00:00","ends":"08:00"}},"factWords":["able","action","add","added","address","adult","after","again","age","agree","agreement","alert","allow","area","around","be","become","before","best","better","body","book","booking","card","carer","change","checks","child","choice","choose","clearly","concept","confirm","copy","covers","day","derive","derives","do","end","fact","field","fields","fill","filled","first","follow","food","forget","give","given","goal","good","have","hear","help","hidden","holds","hour","keeper","kind","kinds","know","language","large","last","law","left","lesson","level","licence","light","line","link","linked","list","look after","make","mark","material","matter","mean","message","minute","money","more","most","movement","name","need","never","next","night","notice","number","offers","once","other","parent","part","person","picture","pill","place","question","read","reads","record","rest","row","rule","same","say","says","see","sense","set","show","shows","site","size","sound","source","speaks","specification","stops","subject","tag","task","teach","teacher","teaches","then","thing","time","toggle","topic","touch","use","uses","value","visa","want","way","word","year"],"senses":{"able":"L4480-S1","adult":"L5791-S2","age":"L3239-S3","agree":"L1328-S1","allow":"L1281-S1","area":"L3258-S1","be":"L1883-S1","become":"L3852-S2","best":"L333610-S1","better":"L334839-S1","body":"L3531-S1","carer":"L290514-S1","change":"L1259-S1","checks":"L3924-S2","child":"L3341-S1","choice":"L3926-S1","choose":"L1243-S1","clearly":"L3936-S1","confirm":"L941-S1","covers":"L1169-S5","day":"L1311-S1","derives":"L1818-S3","divides":"L726-S2","do":"L4000-S1","fact":"L4051-S2","first":"L46028-S1","follow":"L1354-S3","food":"L4082-S1","forget":"L4083-S3","give":"L3230-S1","given":"L3230-S1","goal":"L4097-S3","good":"L3201-S1","have":"L1885-S1","hear":"L184-S1","help":"L1244-S1","hour":"L2508-S1","keeper":"L330377-S1","know":"L3040-S1","large":"L3415-S1","last":"L4171-S1","law":"L4173-S1","lesson":"L6478-S1","licence":"L7158-S1","look after":"L1353405-S1","make":"L3036-S2","matter":"L2895-S2","mean":"L4197-S2","minute":"L2500-S1","money":"L4211-S1","movement":"L5721-S1","name":"L1300-S1","next":"L338661-S1","night":"L1312-S1","notice":"L4319-S1","number":"L4321-S1","offers":"L4323-S1","part":"L3772-S1","person":"L501-S1","place":"L3793-S2","read":"L514-S1","reads":"L514-S1","rest":"L5399-S2","same":"L3575-S2","say":"L381-S1","see":"L185-S1","sense":"L18025-S2","show":"L5199-S1","shows":"L5199-S1","site":"L1127-S1","speak":"L380-S2","stops":"L3701-S6","teach":"L3444-S1","teacher":"L5219-S1","thing":"L3428-S2","time":"L2510-S3","touch":"L321-S1","uses":"L3218-S1","visa":"L19171-S1","want":"L3226-S1","way":"L3221-S1","word":"L3345-S1","year":"L2505-S3"},"endSay":{"knowing":"Know","again":"Do again and again","teaching":"Teach","own":"Make"},"holds":["thing","record"],"signIn":{"sessionDays":30,"freeTries":10,"waits":[1,2,5,15,60],"quietHours":24,"resetMisses":5,"moveDays":7},"requiredTabs":{"people":"nobody can sign in, and every person-keyed screen is empty for everybody","config":"the switches and numbers the whole app reads through DATA.constants.vars","pricing":"quotePerHour has nothing to quote from, so a booking is priced at nought","venues":"the booking form has nowhere to offer, so nothing can be booked","jobs":"a family's sessions come back as none, which reads as them being cancelled","events":"the calendar is empty, which is not distinguishable from nothing being on","options":"every dropdown on every admin form comes back blank"},"school":{"uk":{"about":"ENGLAND'S SCHOOL YEARS, THE ONE BASE FACT (owner, 30 Nov): Year 1 to 13 in order, each year's key stage and ISCED level, and the exam that ends a stage. The Level ladder (Find's Level menu: KS1 (SATs) … KS5 (A-Level), each exam named on its stage), which key stage a level is, and the rungs are derived from this (js/shared.js SCHOOL_*).","years":[{"year":1,"stage":"KS1","isced":1},{"year":2,"stage":"KS1","isced":1},{"year":3,"stage":"KS2","isced":1},{"year":4,"stage":"KS2","isced":1},{"year":5,"stage":"KS2","isced":1},{"year":6,"stage":"KS2","isced":1},{"year":7,"stage":"KS3","isced":2},{"year":8,"stage":"KS3","isced":2},{"year":9,"stage":"KS3","isced":2},{"year":10,"stage":"KS4","isced":3},{"year":11,"stage":"KS4","isced":3},{"year":12,"stage":"KS5","isced":3},{"year":13,"stage":"KS5","isced":3}],"exams":{"KS1":"SATs","KS2":"SATs","KS4":"GCSE","KS5":"A-Level"}}},"termDates":{"countries":{"E":{"years":{"2025":[["2025-10-25","2025-11-02"],["2025-12-20","2026-01-04"],["2026-02-14","2026-02-22"],["2026-03-28","2026-04-12"],["2026-05-23","2026-05-31"],["2026-07-18","2026-08-31"]],"2026":[["2026-10-24","2026-11-01"],["2026-12-19","2027-01-03"],["2027-02-13","2027-02-21"],["2027-03-26","2027-04-11"],["2027-05-29","2027-06-06"],["2027-07-22","2027-08-31"]],"2027":[["2027-10-23","2027-10-31"],["2027-12-18","2028-01-03"],["2028-02-12","2028-02-20"],["2028-04-01","2028-04-17"],["2028-05-27","2028-06-04"],["2028-07-22","2028-08-31"]]}}},"source":"https://local-links-manager.publishing.service.gov.uk/data/links_to_services_provided_by_local_authorities.csv (LGSL 36), each council's own page; the most common date per boundary"},"majority":{"age":{"GB":18},"source":"Family Law Reform Act 1969 s.1"},"noticeMs":1000,"pictures":["fox","owl","cat","dino","robot","rocket","planet","football","guitar","palette"]};
/* THE ROLE HELPERS BOTH SIDES SHARE (one role check, owner 21 Nov): copied by tools/cards-gen.js into the SHARED block of js/core.js and
   backend/constants.gs, after SHARED_SETTINGS. Edit here, never there; tools/checks/one-role.js fails CI on a twin anywhere else. Plain ES2017. */
const ROLES_ = SHARED_SETTINGS.roles;
const ROLE_IDS = Object.keys(ROLES_.ids);
const RANKS = ROLES_.ranks;
const ROLE_ALIASES = Object.fromEntries([].concat(...ROLE_IDS.map(r => (ROLES_.ids[r].aliases || []).map(a => [a, r]))));
const SEE_ROLES = ROLES_.see.roles;
const ROLE_THREE_ = ROLES_.see.words;
/* THE PERMISSION TIER A RANK HOLDS (actions.json `roles`); no rank is a guest. */
/* because: should.private+persons (who may see and do what) */
function rankTier_(rank) {
  const id = ROLE_IDS.find(r => ROLES_.ids[r].rank === rank);
  return id ? ROLES_.ids[id].tier : ROLES_.guest.tier;
}
/* A FIXED WORD (`roles.may`) for this tier, rank and owner-ness; undefined when the word is a permissions.json row instead. */
function mayWord_(what, tier, rank, isOwner) {
  const m = Object.prototype.hasOwnProperty.call(ROLES_.may, what) ? ROLES_.may[what] : null;
  if (!m) return undefined;
  let ok = m.rank ? !!rank && RANKS.indexOf(rank) >= RANKS.indexOf(m.rank)
    : m.tiers ? m.tiers.indexOf(tier) !== -1 : (m.notTiers || []).indexOf(tier) === -1;
  if (m.owner) ok = ok && !!isOwner;
  return ok;
}
/* A PERSON'S RANK FROM THEIR RELATIONS, NEVER A LABEL (owner, 3 Dec: relations, not roles): one who answers for the site (`keeper`), else
   one who has agreed to teach (`teaches`), else one who looks after a child (`cares`), else one a carer looks after, a child (`cared`), else
   one with no way to sign in (`signsIn` false), else an adult who signs in; each its role's rank, in `ids`' order of precedence. because: should.private+persons */
function relRank_(rel) {
  const by = f => ROLES_.ids[ROLE_IDS.find(r => ROLES_.ids[r].fact === f)].rank, x = rel || {};
  return x.keeper ? by('keeper') : x.teaches ? by('teacher') : x.cares ? by('carer') : x.cared ? by('child')
    : x.signsIn === false ? ROLES_.ids[ROLE_IDS.find(r => ROLES_.ids[r].signIn === false)].rank : ROLES_.ids[ROLES_.default].rank;
}
/* A PERSON'S ROLES FROM THEIR RELATIONS (owner, 3 Dec): each role whose fact holds, in `ids`' order; none means the default. because: persons */
function relRoles_(rel) {
  const x = rel || {}, by = f => ROLE_IDS.find(r => ROLES_.ids[r].fact === f), out = [];
  if (x.keeper) out.push(by('keeper'));
  if (x.teaches) out.push(by('teacher'));
  if (x.cares) out.push(by('carer'));
  if (x.cared && !x.cares && !x.teaches && !x.keeper) out.push(by('child'));
  if (x.signsIn === false && !out.length) out.push(ROLE_IDS.find(r => ROLES_.ids[r].signIn === false));
  return out.filter(Boolean);
}
/* THE ONE SET RULE (owner, 3 Dec; fact `should`): a person sees a thing only if they are in its set. `about`: the ids the thing is about or
   made by; `reach`: the viewer's relations as { id: [relation, ...] } (reachOf_), each named by its kind's see word: `self`, `family` (a
   carer of a child), `staff` (a teacher of one they teach); `via`: the see words the thing's set takes in. The keeper is in every set
   (answering for the site), said by the caller once. One check for every relation, both sides (tools/checks/one-set.json). because: should.private */
function reachOf_(self, cares, teaches) {
  const r = {}, put = (ids, how) => [].concat(ids || []).map(String).forEach(id => { if (id && (r[id] = r[id] || []).indexOf(how) === -1) r[id].push(how); });
  put(self, 'self'); put(cares, 'family'); put(teaches, 'staff');
  return r;
}
function inSet_(about, reach, via) {
  const rel = [].concat(via || []).map(w => String(w).trim().toLowerCase());
  return [].concat(about || []).map(String).some(id => ((reach || {})[id] || []).some(h => rel.indexOf(h) !== -1));
}
/* THE PART A VIEWER'S FIELDS SERVE (settings.json roles.serves), from their relations alone: the keeper, else one who teaches, else a child,
   else an adult (a carer or one who looks after themself); signed out, none. because: should.private */
/* THE ONE PERMISSION RULE (Mark 2, 38): who a viewer is to what they are sent, from their relations alone: the keeper, else one who teaches,
   else a child, else a parent (one who looks after a child, or an adult for themself), each a `roles.see.roles` word; signed out, none. What
   it withholds: `admin` fields from all but the keeper, prices from a child or one not known to be an adult (`noMoney`). The site
   (js/access.js) and the backend (items.gs itemHidden_/itemPart_, people.gs netViewerSet_) both ask it; tools/checks/one-viewer.js holds it. because: should.private+keeper */
function viewerOf_(rel) {
  const x = rel || null, see = !x ? '' : x.keeper ? SEE_ROLES[3] : x.teaches ? SEE_ROLES[2] : x.child ? SEE_ROLES[0] : SEE_ROLES[1];
  return { see, part: ({ [SEE_ROLES[3]]: 'admin', [SEE_ROLES[2]]: 'tutor', [SEE_ROLES[0]]: 'student', [SEE_ROLES[1]]: 'client' })[see] || '',
    admin: !!x && !!x.keeper, noMoney: !!x && (!!x.child || !!x.noMoney) };
}
const partOf_ = rel => viewerOf_(rel).part;
/* SHARED:END */
/* SIGNING IN'S NUMBERS (booking.gs, booking-auth.gs, post-account.gs): data/settings/settings.json `signIn`, named as the code reads them. */
const AUTH = (s => ({ SESSION_DAYS: s.sessionDays, FREE_TRIES: s.freeTries, WAITS: s.waits, QUIET_HOURS: s.quietHours,
  RESET_MISSES: s.resetMisses, MOVE_DAYS: s.moveDays }))(SHARED_SETTINGS.signIn);

/* @family. — backend (hermes) Rewritten against the eleven-tab database. § */

/* BOTH OF THESE IDS POINTED AT AN .xlsx AND `SpreadsheetApp` CANNOT OPEN ONE. § */
/* THE LEDGER'S ID LIVES IN THE SCRIPT PROPERTY LEDGER_ID, not in this public repo (seeded 17 Nov by the
   interim release). Order: the property, then the bound spreadsheet, else an error naming the property. */
let LEDGER_ID_CACHE_ = '';
function ledgerId_() {
  if (LEDGER_ID_CACHE_) return LEDGER_ID_CACHE_;
  let id = PropertiesService.getScriptProperties().getProperty('LEDGER_ID') || '';
  if (!id) { try { const ss = SpreadsheetApp.getActive(); if (ss) id = ss.getId(); } catch (err) { /* standalone project */ } }
  if (!id) throw new Error('No Ledger id: set the Script Property LEDGER_ID (Project Settings > Script properties).');
  return (LEDGER_ID_CACHE_ = id);
}

/* THE OTHER TWO FILES, AND WHY THERE ARE THREE OF THEM. § */
/* ---------- `SETTINGS_ID` WAS HERE, AND THERE ARE TWO SPREADSHEETS NOW § */
/* `LIBRARY_ID` WAS HERE. § */

/* `installSheetWatch` walks this to put an edit trigger on every file, so a fourth database is one line here and nothing else. § */
const FILES = { get ledger() { return ledgerId_(); } };

/* ---------- WHICH FILE EACH TAB IS IN § */
/* MOVED TABS ARE NOT HERE (17 Nov): a kind in kinds.json ledger.moved is read and written in the items or events tab only (core.gs `read`). */
const WHERE = {
  /* THE STORE: one tab of items and one of events (kinds.json `ledger`); every moved kind lives here (core.gs `read`). */
  items:          { file: 'ledger' }, events_log: { file: 'ledger' },
  /* ONE ROW PER THING (owner, 4 Dec): a kind is read here once its move is proven (things.gs). */
  things:         { file: 'ledger' },
  /* AN ADMIN'S NOTE FOR CLAUDE ON A WIDGET OR CARD (484) — written directly by sessions too. Admin-only to read. */
  claude_notes:   { file: 'ledger' },
  /* THE LIBRARY'S PRIVATE HALF (397): the words, answers and figures, filled by `library-to-ledger`; kept on their own tabs (kinds.json ledger.kept). */
  lib_questions:  { file: 'ledger' },
  lib_content:    { file: 'ledger' },
  lib_practicals: { file: 'ledger' },
  lib_projects:   { file: 'ledger' },
  /* THE READING SOURCES A PAPER'S INSERT PRINTS (458): copyrighted, so the extract is here and never in the repository. */
  lib_inserts:    { file: 'ledger' },
};
/* WHO GETS TOLD when something needs doing by hand. § */
const ADMIN_NAME = "@family.";

/* EVERY KIND OF EMAIL THIS SITE SENDS, AND WHICH OF THEM SOMEBODY MAY TURN OFF § */
const NOTIFY_ALL_ROLES = SHARED_SETTINGS.roles.notify;
const NOTIFY_KINDS = {
  weekly:    { col: 'weekly_email', roles: ['client'], parents: true,
               get label() { return text_('notify-weekly-label'); }, get note() { return text_('notify-weekly-note'); } },
  bookings:  { col: 'bookings_email', roles: NOTIFY_ALL_ROLES.filter(r => SHARED_SETTINGS.roles.ids[r].tier !== 'child'), /* a booking carries a price, which a child's tier never sees (roles.may.prices). because: word:child */
               get label() { return text_('notify-bookings-label'); }, get note() { return text_('notify-bookings-note'); } },
  /* HIDDEN: NOTHING HANDS A CODE OUT ANY MORE. § */
  referrals: { col: 'referrals_email', roles: NOTIFY_ALL_ROLES, hidden: true,
               get label() { return text_('notify-referrals-label'); }, get note() { return text_('notify-referrals-note'); } },

  access:    { always: true, roles: NOTIFY_ALL_ROLES,
               get label() { return text_('notify-access-label'); }, get note() { return text_('notify-access-note'); },
               get why() { return text_('notify-access-why'); } },
  security:  { always: true, roles: NOTIFY_ALL_ROLES,
               get label() { return text_('notify-security-label'); }, get note() { return text_('notify-security-note'); },
               get why() { return text_('notify-security-why'); } },
  family:    { always: true, roles: ['client', 'student'], parents: true,
               get label() { return text_('notify-family-label'); }, get note() { return text_('notify-family-note'); },
               get why() { return text_('notify-family-why'); } },
  booked:    { always: true, roles: ['client', 'tutor'],
               get label() { return text_('notify-booked-label'); }, get note() { return text_('notify-booked-note'); },
               get why() { return text_('notify-booked-why'); } },
  /* HIDDEN: THE KEEPER'S OWN ALARMS (nightly.gs): what keeping the site needs, to the keeper's address alone. because: should.private */
  keeper:    { always: true, roles: ['admin'], hidden: true,
               get label() { return text_('notify-keeper-label'); }, get note() { return text_('notify-keeper-note'); }, get why() { return text_('notify-keeper-why'); } },
  /* HIDDEN: A TUTOR'S APPLICATION — the owner's notice and the applicant's answer; nobody's card draws it. */
  applied:   { always: true, roles: NOTIFY_ALL_ROLES, hidden: true,
               get label() { return text_('notify-applied-label'); }, get note() { return text_('notify-applied-note'); },
               get why() { return text_('notify-applied-why'); } },
};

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
  /* A student's scanned pages — see SCHEMA.work_files. */
  work_files: 'work_files',
  records: 'records',
  herd: 'herd',
  facts: 'facts',
  /* The one items tab and the one events tab (kinds.json `ledger`). */
  items: 'items', events_log: 'events_log', things: 'things',
  /* Every receipt ever issued, kept as it was issued. See the schema below. */
  receipts: 'receipts',
  /* The calendar of festivals, as rules rather than dates — see the schema. */
  holidays: 'holidays',
  /* Who starred what — see SCHEMA.favourites. */
  favourites: 'favourites',
  /* What each learner drew on a question — see SCHEMA.answers. */
  answers: 'answers',
  /* Every answer each learner sent, and its verdict — see SCHEMA.submissions. */
  submissions: 'submissions',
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
  /* A person's favourite links — see SCHEMA.fav_links. */
  fav_links: 'fav_links',
  /* What the BUSINESS has chosen to put in front of everybody — see SCHEMA.spotlight. */
  spotlight: 'spotlight',
  /* What the Reels column shows. One row is one slide: a subject, a heading, a line or two, and a
     few words to find a photograph by — see SCHEMA.facts. */
  posts: 'posts', post_votes: 'post_votes',
  post_reactions: 'post_reactions', post_comments: 'post_comments',
  /* Phone notifications (492): switched off (owner, Mark 1); the rows stay stored. */
  push_tokens: 'push_tokens',
  family: 'family',
  /* THE LIBRARY'S PRIVATE HALF (397) — read a row at a time by `libContent_`, never through `read()`: see LIB_FILES. */
  libQuestions: 'lib_questions', libContent: 'lib_content', libPracticals: 'lib_practicals',
  libProjects: 'lib_projects', libInserts: 'lib_inserts', libLog: 'lib_log'
};


/* ---------- THE LIBRARY'S PRIVATE HALF, IN THE LEDGER (397) ----------
   These fields live only in the Ledger, a tab per file; `library-to-ledger` copied them from LIB_SOURCE_COMMIT. */
const LIB_SOURCE_COMMIT = 'a237c8a7e4005e72ca22419579d3ff92722921dd';
const LIB_SOURCE_RAW = 'https://raw.githubusercontent.com/halexdias31-pixel/family/' + LIB_SOURCE_COMMIT + '/';
/* `prefix` is the item's id on the wire (`q:<row_id>`); `id` the columns that make it; `skip` a column whose rows stay
   public whole (a teaching animation draws the splash for everybody). Order here is the copy's order. */
/* LIB_FILES (each library file's tab, id columns and private fields) is written into cards-gen.gs from kinds.json `sheet.lib` by tools/cards-gen.js. */
/* A CELL HOLDS 50,000 CHARACTERS; an item's JSON is cut at 40,000 into up to six cells (the largest is 87,440). */
const LIB_PARTS = 6;
const LIB_CELL = 40000;
/* AT MOST THIS MANY ITEMS IN ONE `libItems` CALL — one question with its stems and parts, and the next few. */
const LIB_PER_CALL = 50;

/* ---------- SCHEMA, AND KEEPING IT IN STEP § */
/* THE TABS' COLUMNS ARE THE SCHEMA'S (owner queue 29 Nov, 8): kinds.json `ledger.columns` (each column's note in `ledger.columnsSay`), as SCHEMA in cards-gen.gs. */

/* Every tunable, with a plain-English note and a starting value. § */
/* FAVOURITE LINKS (509): how many one person keeps, and how long a title and an address may be. */
/* TYPED TEXT KEPT BY ITS KIND (settings.json limits, one cap per meaning): a tag, a name or title, one line, a note. because: word:notice (a person can notice only a few things at once) */
const TAG_MAX = SHARED_SETTINGS.limits.tagMax, NAME_MAX = SHARED_SETTINGS.limits.nameMax, LINE_MAX = SHARED_SETTINGS.limits.lineMax, NOTE_MAX = SHARED_SETTINGS.limits.cellMax, PUSH_MAX = SHARED_SETTINGS.limits.pushMax; // a note is one cell; a push one payload. because: world:standards
const FAV_TITLE_MAX = NAME_MAX, FAV_URL_MAX = SHARED_SETTINGS.limits.favUrlMax;
const CONFIG_DEFAULTS = [
  // M, w and open_rate are gone: a tutor now sets one charge-out rate and the minimum wage is fixed
  // in the code. No preference is the cheapest tutor who could take it (owner, 28 Nov), which
  // core-price.js reads for No preference bookings and waitlist seats alike.
  ['s', 0, 'each extra subject adds this FRACTION of the base rate. 0.15 = +15%'],
  /* THE ONE PRICE FORMULA, IN THE OWNER'S WORDS (5 Dec): config() skips formula_* rows, so they only explain; P is read (js/core-price.js businessShare_). */
  ['P', 0.5, 'the business share of each extra seat (the tutor keeps the rest). 0.5 = half'],
  ['formula_family_hour', '', 'family per hour = X × F × (1 + (n−1) × K) × d + venue, where X = R × average subject multiplier × L × D × T, F = 1 + s × (k − 1), k subjects, n children, K the tutor\'s extra-child share, d every discount multiplier (missing = 1)'],
  ['formula_tutor_hour', '', 'tutor per hour = X × F × (1 + (n−1) × K × (1−P)) × d'],
  ['formula_business_hour', '', 'business per hour = X × F × (n−1) × K × P × d'],
  ['formula_total', '', 'total = per hour × hours × sessions; the three shares add up exactly, before venue'],
  ['h', 2, 'hours per session'],
  ['max_students_per_job', 4, 'seat cap when neither the tutor nor the venue sets one'],
  /* ---------- A VISIT TO SOMEBODY'S HOUSE HAS A FLOOR, AND IT IS EDITORIAL § */
  ['max_open_requests', 2, 'how many live requests one family may hold at once'],

  /* ---------- GOOGLE SIGN-IN, WHICH HAD NO ROW TO SET IT IN § */
  ['google_client_id', '', 'Google Sign-In client ID (the PUBLIC one, ending .apps.googleusercontent.com). Blank switches Google sign-in off. Never put the client SECRET here'],
  ['pages_recheck_days', 30, 'how old a resource page count may get before the nightly job re-reads the file'],

  /* THE REELS PICTURE. Blank means Wikimedia Commons, which needs no key, allows the request from a browser, and answers a search like "octopus underwater" with a § */
  ['giphy_key', '', 'leave BLANK for Wikimedia Commons photographs (no key needed). A Giphy API key switches the reels to GIFs instead'],
  /* WHERE A PROFILE PICTURE CHOSEN IN SETTINGS IS KEPT. § */
  ['photos_folder', '', 'Drive folder id (or its URL) for profile pictures chosen in Settings. BLANK uses the posts folder'],

  /* PRINTING. The file is free and always will be; this is paper and toner, at cost. § */
  /* ---------- THE WAITLIST SESSION § */
  ['waitlist_seats', 4, 'how many seats a waitlist session has. The price divides by this'],
  ['waitlist_extra_seat', 3, 'added to the HOURLY total for each seat after the first. 3 = £3'],

  /* THE TRAVEL FEE (owner, 28 Nov): £ per whole in-person lesson, added to the price and paid wholly to the tutor; an online lesson has none. */
  ['travel_fee', 5, 'pounds per whole in-person lesson (not per child), added to what the client pays and all paid to the tutor. Online lessons: 0'],
  /* ---------- WHAT A BOOKING COSTS BEYOND THE TUTOR AND THE ROOM (docs/history/353) § */
  ['card_fee_pct', '', 'card fee as a PERCENT of what the client is charged: 1.5 means 1.5%. Blank = 0. Only the admin Money block and the frozen job row use it; nobody is charged it'],
  ['card_fee_fixed', '', 'card fee in pounds per booking, on top of card_fee_pct: 0.2 means 20p. Blank = 0'],
  ['materials_markup', '', 'a practical\'s kit is charged at cost x this: 1.25 = +25%. Blank = 1, at cost'],

  /* WHO HEARS ABOUT A CHILD'S FORGOTTEN PIN AND A NEW STAFF APPLICATION (400). Blank = the first admin with a proved address. Never sent to a phone (`CONFIG_PRIVATE`). */
  ['owner_email', '', "the business owner's address: a child's forgotten-PIN link and new tutor applications go here. Blank = the first admin's own email"],
  /* THE SCHOOL CALENDAR HAS ONE HOME (refactor round 1 b, 6 Dec): settings.json `calendar`, a world fact (councils' dates), never a config row; the
     holiday_starts row nobody read went (job one-home-6dec). Exam starts are derived by each exam's yearly rule: examStart_(). */
  ['postage_flat', 0, 'one stamp and one envelope for a whole order, not per item. 0 = you do not post, and only collection is offered'],
  // Documentation rows. Read by nobody — written so the sheet explains its own arithmetic.
  /* The formula_* rows lived here. § */
];

/* ---------- A SEED THAT MOVED: `[key, the old value, the old note]` § */
const CONFIG_RESEEDED = [
];

/* ---------- THE CONFIG KEYS NO PHONE IS SENT § */
const OWNER_EMAIL_KEY = 'owner_email';
/* THE BUSINESS'S HOME ADDRESS (owner, 28 Nov) is the owner's home: never sent; a phone is sent only its town and area (`policyArea_`). */
const POLICY_ADDRESS_KEY = 'policy_address';
const CONFIG_PRIVATE = [OWNER_EMAIL_KEY, POLICY_ADDRESS_KEY];
/* THE BUSINESS PROFILE'S ROWS (owner, 28 Nov: the business is an account like any other): the config keys `business:save` may write, admin only. */
/* POLICY_KEYS is written into cards-gen.gs from kinds.json cells.business.fields (one list). */
/* THE RULES (496): config's `rules` row, `{set, hist}`; js/rules.js registers each rule. A locked one is in RULES_LOCKED and never saved universal. */
const RULES_KEY = 'rules';
/* THE IDS AND THE LOCKED ONES ARE settings.json `siteRules` (SHARED_SETTINGS); tools/shared-lists.js holds js/rules.js to them. */
const RULE_IDS = SHARED_SETTINGS.siteRules.ids;
const RULES_LOCKED = SHARED_SETTINGS.siteRules.locked;
const RULES_HIST_MAX = 20;
/* The rules row's longest (it once shared the layout's cap). */
const RULES_MAX = 8000;
/* THE SITE'S OWN WORDS (497): one config row of {key: text} an admin types in place over the code's; a piece's longest, and the whole row's. */
const WORDS_KEY = 'words';
const WORDS_PIECE_MAX = 300;
const WORDS_MAX = 40000;
/* THE MOST CHARACTERS ONE SCRIPT PROPERTY SURELY HOLDS: its byte cap over the most UTF-8 bytes a UTF-16 unit takes (RFC 3629). because: world:standards */
const PROP_CHARS = Math.floor(SHARED_SETTINGS.safety.google.propertyValueBytes / 3);


/* The option lists the CODE owns. § */
const OPTION_DEFAULTS = {
  /* `focus` (Academic, Sporty, Other) went (owner, 3 Dec): what a tutor teaches or a venue suits is a choice of the subjects themselves (core.gs OPTION_DERIVED_). because: should.still (every choice is about the things themselves) */
  // First wave sits in May/June, second in November for resits and absentees.
  exam_wave: ['First wave', 'Second wave'],
};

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
/* HOW MANY EARLIER WHOLE NAMES `name_was` KEEPS. § */
const NAME_WAS_KEEP = 10;

/* ---------- A WRITE THAT GOES NOWHERE § */
let WRITE_MISSES = [];

/* ---------- THE CALLBACK, WHEN THE PAGE CANNOT MAKE AN ORDINARY REQUEST § */
let JSONP_CB = '';

/* ---------- SMALL HELPERS -------------------------------------------------------------------- */
const norm = v => S(v).toLowerCase();
const key = v => S(v).toLowerCase().replace(/[^a-z0-9]/g, '');   // name match that ignores spacing
const TRUE_ = v => /^(true|yes|1|✓)$/i.test(S(v));
/* A blank flag means YES. § */
const ON_ = v => S(v) === '' || TRUE_(v);

/* ---------- AVAILABILITY ---------------------------------------------------------------------
   One cell, "m13,m14,tu09", replacing 77 TRUE/FALSE columns. */
const AVAIL_DAYS  = SHARED_SETTINGS.days.map(([code, day]) => [code, day.slice(0, 3)]);
/* ---------- THREE LIBRARY CARDS, AS NINE FORM FIELDS OVER ONE CELL § */
/* ONE TEST, EVERY READER. § */
const LIBRARY_FIELD = /^lib\d+_(name|no|pin)$/;

/* ---------- THE OTHER PHOTOGRAPHS: ONE FIELD, THE CELL ITSELF (owner, 2 Dec: no limits) — links joined by " | ", as many as they give. */
const PHOTO_FIELDS = ['photos'];
const PHOTO_FIELD = /^photos$/;

/* ---------- YOUR PICTURE CAN BE ONE OF OURS § */
/* OURS ARE data/settings/default-pictures.json, as SHARED_SETTINGS.pictures (cards-gen); js/links.js PFP_ART draws each. */
const PFP_PICTURES = SHARED_SETTINGS.pictures;
const PFP_CHOICES = PFP_PICTURES.map(p => 'pfp:' + p);

/* ---------- THE QUALIFICATIONS: ONE FIELD, NO LIMIT (owner, 2 Dec: no limits) — a JSON list, each {subject, level, board, grade, received, teach, spec};
   kept as rows of the `qualifications` tab (qualsIn/qualsOut in core.gs). */
const QUAL_FIELDS = ['quals'];
/* ---------- THE JOBS: ONE FIELD, THE CELL ITSELF (owner, 2 Dec: no limits) — a JSON list, each {role, where, from, to (or "now")}. */
const JOB_PARTS = KIND_PAGES.person.groups.jobParts;
const JOB_FIELDS = ['jobs'];
const JOB_FIELD = /^jobs$/;
/* THE INTRO VIDEO'S LIMITS, asked on the phone before sending and again here: about a minute, 100 MB. */
const VIDEO_MAX_BYTES = 100 * 1024 * 1024;
/* THE SCRIPT PROPERTY HOLDING THE PRIVATE FOLDER'S ID — made on the first upload, never written in the repository. */
const VIDEO_FOLDER_PROP = 'TUTOR_VIDEOS_FOLDER';
const VIDEO_FOLDER_NAME = 'Tutor videos';
/* AND THE EXTRA PHOTOS' FOLDER, the same way: a Script Property made on the first upload; 5 MB caps a 1200px JPEG generously. */
const PHOTO_FOLDER_PROP = 'TUTOR_PHOTOS_FOLDER';
const PHOTO_FOLDER_NAME = 'Tutor photos';
/* `_received`, `_teach` AND `_spec` ARE THE THREE THE ITEM GREW, and they replace two pages. § */
const QUAL_FIELD = /^quals$/;


/* ---------- A DATE OF BIRTH IS THREE NUMBERS SOMEBODY REMEMBERS, NOT A DATE THEY PICK § */
/* THE PHONE AS A COUNTRY CODE AND A NUMBER, one cell (`phone`, "+44 7700 900123") — see
   `phoneOut`/`phoneIn` in js/shared.js. The codes offered, the first the default, are data/settings/dialling-codes.json (OPTION_SOURCES). because: world:wikidata */
const PHONE_FIELDS = KIND_PAGES.person.groups.phone;
const PHONE_FIELD = /^phone_(cc|no)$/;
const PHONE_CODES = OPTION_SOURCES.phoneCodes;
const DOB_FIELDS = KIND_PAGES.person.groups.dob;
/* ONE TEST, EVERY READER — the `LIBRARY_FIELD` argument, and for the same three jobs: keeping these
   three out of the column check, out of `wanted`, and out of what `profileOf_` reads as a column. */
const DOB_FIELD = /^dob_[dmy]$/;

/* ---------- AND THE COLUMNS THAT ARE EDITED AS A DATE PICKER RATHER THAN AS TEXT § */
const DATE_COLS = KIND_PAGES.person.groups.dates;
/* ---------- NINE TILL NINE, THE SAME SPAN AS THE BOOKING GRID (owner, 11 Nov; codes extended, never renumbered) § */
/* the keeper's settled way (data/settings/settings.json choices): choices:day-parts. because: keeper */
const AVAIL_HOURS = Array.from({ length: 24 }, (_, h) => h); // because: world (owner, 2 Dec: any hour of the day is bookable; each thing is in a place at a time)

/* ---------- PEOPLE --------------------------------------------------------------------------- */
/* THE ROLES ARE settings.json `roles` (owner, 17 Nov): ids in order of precedence, each its label, aliases, app word, rank and tier. */
/* ROLES_, ROLE_IDS, ROLE_ALIASES, RANKS and rankTier_ are the SHARED block's (data/settings/roles.js), the site's too. */
const ROLE_LABEL = Object.fromEntries(ROLE_IDS.map(r => [r, ROLES_.ids[r].label]));
/* ---------- A TITLE IS A ROLE THAT DECIDES NOTHING, AND SAYING SO IS THE WHOLE POINT § */
const ROLE_TITLES = ROLES_.titles;
/* ---------- THE ROLES A PERSON MAY TICK FOR THEMSELVES, AND THE ONE THEY MAY NOT § */
const SELF_ROLES = ROLE_IDS.filter(r => ROLES_.ids[r].self);
/* ONE LIST OF ROLE WORDS (ROLE_ALIASES, SHARED): sent by doGet as `roleAliases`, read by the site's `roleOf`. */
/* AN OLD WORD FOR A ROLE A PERSON MAY TICK FOR THEMSELVES, as that role; '' for any other word (admin is never ticked). */
function selfRoleAlias_(x) { const to = ROLE_ALIASES[x]; return to && SELF_ROLES.indexOf(to) !== -1 ? to : ''; }

/* ---------- AND A TICKED TUTOR IS A TUTOR THE BUSINESS HAS NOT SAID YES TO YET § */
const LISTED_PENDING = 'PENDING';

/* POSTCODES INTO COORDINATES. § */
/* THE POSTCODES I COULD VERIFY, from each council's own pages. § */
/* ---------- `KNOWN_FAMILIES` WAS HERE, AND IT WAS REAL CHILDREN'S NAMES IN A PUBLIC REPOSITORY § */


/* ---------- THE MAP, FROM OPENSTREETMAP § */


/* The folder, written in. § */
const POSTS_FOLDER = '1piJQHYQ2h3I_f3ullEmDcNn_RGti4VVw';


const WORKING_LINK = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]{10,})\/view$/;
/* THE WHOLE VOCABULARY OF `submissions.verdict`: § */
/* AN OLD ROW'S FEEDBACK, cut to this when read (nothing writes it now: only code marks, owner 4 Dec). */
const SUBMISSION_FEEDBACK_MAX = 2000;
/* A SUBMISSION'S KEY IS THE QUESTION'S (`q:<id>`), never the phone's box key: `ans:u:<person>:` stripped, as `subKeyOf_` (submit.js) does — the old photo path sent the box key, and those rows never came back to the box. */
const submissionKey_ = k => String(k == null ? '' : k).trim().replace(/^ans:(?:u:[^:]+:)?/, '');
/* `back`: the person takes back what they said they did (a Docket item's I did it, owner 3 Dec). `forgot`: the person forgot the question
   they answered (fact `persons`: a person can forget a thing they know): the rows before it are kept, the question asked as new. because: persons */
/* ONLY CODE MARKS (owner, 4 Dec): no tutor's or AI's verdict is a word of it. because: keeper */
const SUBMISSION_VERDICT = /^(right|wrong|sent|back|forgot|rule:\d{1,3}\/[1-9]\d{0,2})$/;
/* AND THE PHONE'S NAME FOR A PRESS — its clock in ms, a dash, a random tail (`subId_` in js/submit.js).
   Checked for its shape so a retried send is recognised and nothing else rides in the column. */
const SUBMISSION_ID = /^(\d{10,16}-[a-z0-9]{3,16}|s[a-z0-9]{9,24})$/; /* what a person sent before keeps its id; new ones are newId_('s'). because: persons */
/* ---------- AND THE NAME OF A PRESS NOBODY MADE THIS WEEK: WORK CARRIED OVER FROM BEFORE THE SWITCH § */
const SUBMISSION_CARRIED = /^\d{10,16}-m[a-z0-9]{14}$/;
/* AND HOW LONG A QUESTION'S NAME MAY BE. § */
const ATTEMPT_LABEL_MAX = 120;
/* AND A QUESTION'S WORDS — SCHEMA.submissions. § */
const ATTEMPT_WORDS_MAX = 1200;


/* ---------- APPLYING TO TEACH (400) ---------- */
const APPLICATION_STATUSES = KIND_PAGES.application.groups.statuses;
/* THE ONES STILL WAITING ON THE ADMIN — what the Business column counts as "needs you". */
const APPLICATION_OPEN = KIND_PAGES.application.groups.open;
/* THE MONEY ON A LESSON a viewer may be refused (booking.gs lessonForViewerPure_): kinds-cells/lessons.json groups.money. */
const LESSON_MONEY = KIND_PAGES.lessons.groups.money;

/* ---------- HOW MUCH OF AN ANSWER THE SHEET KEEPS — SCHEMA.answers AND SCHEMA.submissions § */
const ANSWER_TEXT_MAX = SHARED_SETTINGS.limits.cellMax;
const ANSWER_PAD_MAX = 40000;


const DIGEST_TZ = SHARED_SETTINGS.tz;
const DIGEST_RUN = 'weeklyDigestRun';
/* `DIGEST_BOOKED`: the hour `installWeeklyDigest` booked the email at, kept in Script Properties. § */
const DIGEST_BOOKED = 'DIGEST_BOOKED_HOUR';
/* THE SHAPE OF A LIBRARY KEY: § */
const DIGEST_KEY_SHAPE = /^[a-z]{1,4}:[A-Za-z0-9][A-Za-z0-9()_-]{0,100}$/;

/* `digestWordsSafe_` (digest.gs): § */
const DIGEST_WORDS_REFUSE = [
  /:\/\/|\bwww\.|@/i,
  /\b[a-z0-9-]+\.[a-z]{2,}\b/i,
  /[A-Za-z0-9][\uFF0E\u3002\uFF61\u2024][A-Za-z]/,
  /(?:\+44\s?7\d{3}|\b07\d{3})\s?\d{3}\s?\d{3}\b/,
  /* A LANDLINE AS IT IS WRITTEN: `020 7946 0018`, London's 3-4-4, passed the 4-3-4 this was, and so did
     `+44 20 7946 0018`. Still not one library question refused (check-digest.js measures it). */
  /(?:\+44\s?|\b0)[12]\d{1,3}\s?\d{3,4}\s?\d{3,4}\b/,
  /\b\d{8,}\b/,
  /\b\d\d-\d\d-\d\d\b/,
];

/* THE MOST THE SHARED <style> BLOCK MAY GROW BY (`digestSlim_`): Gmail drops a <style> past 16 KB whole, and every colour with it. */
const DIGEST_STYLE_MAX = 9000;

/* ---------- WHAT THE BUSINESS IS CALLED, ON THE SERVER § */
const BRAND_NAME = '@family.';

/* ---------- THE SHEET'S WORDS AND THE APP'S WORDS § */
const ROLE_TO_APP = Object.fromEntries(ROLE_IDS.filter(r => ROLES_.ids[r].app).map(r => [r, ROLES_.ids[r].app]));

/* ---------- THE FOUR FIELDS THAT ARE THE QUOTE § */
/* THE PROFILE FIELD GROUPS ARE kinds/person.json `groups` (KIND_PAGES, cards-gen.gs); none is typed here. because: word:derive (least work: a copy is work that helps nobody) */
const PERSON_GROUPS = KIND_PAGES.person.groups;
const PRICING_FIELDS = PERSON_GROUPS.quote;
/* AN EXTRA SEAT COSTS AT MOST WHAT THE FIRST STUDENT DOES (620): the tutor's share of it, 0 to 1 of the rate. */
const SEAT_RATE_MAX = 1;

/* ---------- AND THE BUSINESS'S CUT OF AN EXTRA SEAT, WHICH IS ON THE RATE PAGE AND NOT THE FIFTH OF THEM § */
/* WHO A TUTOR ANSWERS TO, a tutor's own choice (owner, 13 Nov: a manager who poaches loses tutors). `managerRefusal_` checks it. */
const MANAGER_FIELD = 'manager';

/* ---------- THE AGES A TUTOR MAY SAY THEY TEACH, AS ONE LIST THE FORM AND THE RULE BOTH READ § */
const AGE_FIELDS = PERSON_GROUPS.ages;
const AGE_OPTIONS = PERSON_GROUPS.ageOptions;

/* ---------- HOW LONG A SESSION WITH THEM IS, SHORTEST TO LONGEST — WRITABLE SINCE docs/history/330 § */
const LESSON_FIELDS = PERSON_GROUPS.session;
const LESSON_OPTIONS = PERSON_GROUPS.sessionOptions;

/* ---------- WHAT A TUTOR/CLIENT MAY EDIT: kinds/person.json `pages` (tutor, client, student), each `@name` a group there or one computed here. because: word:derive (least work: a copy is work that helps nobody) */
const PAGE_PARTS_ = () => ({ photos: PHOTO_FIELDS, quals: QUAL_FIELDS, jobs: JOB_FIELDS, manager: [MANAGER_FIELD],
  availability: AVAIL_DAYS.reduce((a, [p]) => a.concat(AVAIL_HOURS.map(h => p + String(h).padStart(2,'0'))), []) });
const pagesOf_ = (kind, who) => {
  const parts = PAGE_PARTS_(), G = KIND_PAGES[kind].groups || {}, P = KIND_PAGES[kind].pages[who];
  return Object.keys(P).reduce((o, page) => { o[page] = P[page].reduce((a, f) => a.concat(f[0] !== '@' ? [f]
    : (G[f.slice(1)] || parts[f.slice(1)] || (() => { throw new Error('pages: no group ' + f); })())), []); return o; }, {}); // because: word:derive (least work: a copy is work that helps nobody)
};
const PROFILE_GROUPS = pagesOf_('person', 'tutor');
const CLIENT_GROUPS = pagesOf_('person', 'client');
const CHILD_GROUPS = pagesOf_('person', 'student');
/* `RESOURCE_GROUPS` WAS HERE — the seven sections of the admin form that relabelled a paper, and `RESOURCE_EDITABLE` was its flattened allow-list. § */

/* ONE map: which list in `options` fills a field's dropdown. § */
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
                      get travel_mode() { return travelModeField_().options; } }; // because: word:derive (least work: a copy is work that helps nobody)
/* `RESOURCE_OPTIONS` WAS AN ALIAS FOR `FIELD_OPTIONS`, kept because the resource form read it under that name. § */

const VENUE_GROUPS = pagesOf_('venue', 'venue');
const flat = g => Object.keys(g).reduce((a, k) => a.concat(g[k]), []);
const PROFILE_EDITABLE = [...new Set([].concat(flat(PROFILE_GROUPS), flat(CLIENT_GROUPS), flat(CHILD_GROUPS)))];
// Admin-only. `role` decides what someone can see and do, so it can't be self-served — and it's a
// comma list, because holding two roles is normal rather than an exception.
const PROFILE_READONLY = PERSON_GROUPS.readonly;

/* WHAT A PERSON MAY CALL THEMSELVES `handle` IS NOT IN `PROFILE_EDITABLE` AND MUST NOT BE. § */

/* `HANDLE_COOLDOWN_DAYS` WAS HERE — a month between handle changes, because a blocklist is a floor and never a ceiling and somebody free to type variations wins § */

/* ---------- A MONTH ON WHAT A TUTOR CHARGES § */
const PRICING_COOLDOWN_DAYS = 30;

/* A HANDLE'S SHAPE (HANDLE_SHAPE) is js/form.js's, js/shared.js. */

/* NAMES THAT WOULD SPEAK FOR THE BUSINESS. Someone called @office or @admin messaging a parent is
   not rude, it is a person with the school's voice — and the roles system cannot help, because the
   name is what the parent reads. */
const HANDLE_RESERVED = KIND_PAGES.person.groups.handleReserved;

/* ---------- THE WORDS, AND WHAT THIS LIST IS AND IS NOT § */
const HANDLE_BLOCKED = [
  'anal', 'anus', 'arse', 'bastard', 'bitch', 'bollock', 'boner', 'clit', 'cock', 'coon', 'cum',
  'cunt', 'dick', 'dildo', 'dyke', 'fag', 'fanny', 'fuck', 'gash', 'gook', 'incest', 'jizz',
  'kike', 'knob', 'minge', 'nigg', 'nonce', 'paedo', 'pedo', 'penis', 'piss', 'porn', 'prick',
  'pussy', 'queer', 'rape', 'retard', 'scrote', 'semen', 'sex', 'shag', 'shit', 'slag', 'slut',
  'smeg', 'spastic', 'spic', 'sperm', 'tits', 'titty', 'tosser', 'tranny', 'twat', 'vagina',
  'wank', 'whore', 'wog', 'nazi', 'hitler', 'kkk', 'isis', 'suicide', 'selfharm',
];

/* ---------- AND THE INNOCENT WORDS THOSE STRINGS ARE INSIDE § */
const HANDLE_ALLOWED = {
  analysis:   'the school subject, and the commonest false positive on any list with "anal" in it',
  analyst:    'a job',
  analytic:   'and analytical, analytically',
  canal:      'a canal',
  cocktail:   'and cockatoo, cockerel, cockney — a rooster and a bird and a Londoner',
  cockpit:    'an aeroplane',
  peacock:    'a bird',
  shitake:    'the mushroom, which people do spell without the second h',
  sextet:     'and sextant, sextile — six of something, and an instrument',
  middlesex:  'and Sussex, Essex, Wessex — English counties',
  scunthorpe: 'the town this whole problem is named after',
  penistone:  'a town in South Yorkshire',
  therapist:  'a job, and the classic worked example of why substrings are dangerous',
  assassin:   'a word, and a game children play',
  bassist:    'and bass, basset — a fish, an instrument and a dog',
  grassland:  'and grass, grasshopper',
  classic:    'and class, classical, classroom — the word this whole site is about',
  passage:    'and passenger, compass, embassy',
  titan:      'and titanium, titanic — the moon, the metal and the ship',
};

const ROOM_GROUPS = {
  'Room':     ['venue', 'name'],
  'Rates':    ['rate_per_hour', 'concession_rate'],
  'Capacity': ['min_capacity', 'max_capacity'],
  'Admin':    ['active', 'notes'],
};
const ROOM_EDITABLE = flat(ROOM_GROUPS);


/* A BOOKING IS BOOKED AT ONCE (owner, 3 Dec): no stages, no answers, no paying on the site; the events log says only who booked and who
   took a booking away, and a person on a booking is booked. because: keeper+persons (each adult chooses their own way) */
const EV_BOOK = 'Book';
const EV_CANCEL = 'Cancel';
/* A NOTE IN THE LOG, changing no booking. because: persons (persons mean things by marks) */
const EV_SAY = 'Say';


/* ---------- COLUMNS (generated) ---------- */
/* ---------- END COLUMNS ---------- */

