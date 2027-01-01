/* @family. — 60_doGet.gs (7 of 8) THE PAYLOAD. § */
/* The payload's parts made per viewer (freshFor_), never kept in a body a role shares. § */
const DOGET_ = { perViewer: ['entries', 'favLinks', 'setup', 'claudeNotes'], asksS: 3600, tabsOkS: 600 };



function doGet(e) {
  /* `keepRead`: asked inside a sign-in (dopost.gs signInWithPayload_), the rows that request already read are kept, not read again. */
  if (!(e && e.keepRead)) { requestFresh_(); quotaHold_(); }
  if (!(e && e.keepRead)) FETCH_BY_ = 'get:' + (S((e && e.parameter || {}).warm) ? 'warm' : S((e && e.parameter || {}).ping) ? 'ping' : 'page');
  try { ledgerId_(); } catch (err) { /* reported where a sheet is opened */ }
  try {
    WRITE_MISSES = [];
    /* THE SETTINGS ROWS MAY BE THE KEPT ONES while a page load is answered (core.gs settingsKept_). */
    SETTINGS_KEPT_ON_ = true;
    /* NOBODY YET — the last request's viewer is not this one's (`NET_VIEWER_`, constants.gs; 342). */
    NET_VIEWER_ = null;
    if (!(e && e.keepRead)) STORE_WHOLE_ = false; /* a fresh request reads only what it asks, until it builds a payload */
    /* Read once, at the top, so every exit from this function is wrapped the same way — including the early returns and the error at the bottom. § */
    JSONP_CB = String(((e && e.parameter) || {}).callback || '');
    const t0 = Date.now(), timings = {};
    const mark = n => { timings[n] = Date.now() - t0; if (READ_LOG_) READ_LOG_.push(['[get ' + n + ']', timings[n]]); };
    const p = (e && e.parameter) || {};
    /* `?debugTiming=1` ALSO LOGS EACH TAB READ AND THE SIGNED-IN ASKS (31 Dec: profiling the cold signed-in open), as a POST's does. */
    if (p.debugTiming) READ_LOG_ = [];
    /* THE KEEP-AWAKE PING (`keepWarm`, core.gs): answered before any sheet, cache or sign-in work (by `jsonRaw_`: jsonOut's strips read sheets, and a ping carries no name), so it costs milliseconds. */
    /* `?ping=setup` (the Apps Script workflow, after each deploy; owner 30 Nov: nothing manual): the setup and the pending one-off jobs
       booked to run a moment later in their own trigger, as an admin's load books them; the answer is the same ping. */
    /* `?ledger=move|status|switch` (backend/ledger-move.gs): the Ledger copied to a fresh book, before any sheet is written */
    if (p.ledger) return jsonRaw_(JSON.stringify(ledgerMoveDoor_(p)));
    if (p.ping) { if (S(p.ping) === 'setup') setupOnAdminLoad_(); return jsonRaw_(JSON.stringify({ ok: true, ping: 1, v: BACKEND_VERSION })); }
    /* THE OWNER'S PLAIN-TEXT DOCKET (NOW, NEXT step 3; post-account.gs docketAddress_): `?docket=` (or a `do=` without it) is answered as text, never the payload. */
    if (p.docket != null || p.do != null) return docketAddress_(p);
    /* THE E-INK SCREEN (eink.gs einkAddress_): `?eink=<key>`, the task action's mode `eink` op `list` as plain text. */
    if (p.eink != null) return einkAddress_(p);
    /* A PHONE'S DUE-NOW TITLES (push.gs pushAddress_): `?push=<token>`, asked by sw.js when an (empty) push arrives. */
    if (p.push != null) return pushAddress_(p);
    /* `?alarm=ci&run=<id>`: a red workflow on main, checked against GitHub itself (nightly.gs alarmFromCi_). */
    if (p.alarm != null) return jsonRaw_(JSON.stringify(alarmFromCi_(p)));
    /* `?quota=1`: last night's percentages of the daily limits, numbers only (nightly.gs quotaNightly; tools/quota.js warns in CI). */
    /* `?cards=machine`: the minted cards, from the Ledger (library-machine.gs libMachineCards_), for the deploy's build; public cards only. */
    if (S(p.cards) === 'machine') return jsonRaw_(JSON.stringify(libMachineCards_()));
    /* `?cards=has`: each row's details that hold words, by name alone (library-machine.gs libMachineHas_), for the deploy's `lib_has`. */
    if (S(p.cards) === 'has') return jsonRaw_(JSON.stringify(libMachineHas_()));
    /* `?cards=sums`: each question row's checksum (library-machine.gs libMachineSums_), so tools/public-words.js fetches again a row whose words changed. */
    if (S(p.cards) === 'sums') return jsonRaw_(JSON.stringify(libMachineSums_()));
    /* `?jobs=proven`: the one-off jobs that are done (setup.gs jobsProven_), stripped at deploy by tools/jobs-proven.js. */
    if (S(p.jobs) === 'proven') return jsonRaw_(JSON.stringify(jobsProven_()));
    if (S(p.jobs) === 'done') return jsonRaw_(JSON.stringify(jobsDone_()));
    /* `?pay=gen`: the kept payloads' generation and Ledger stamp, and the code that last moved the generation (function names only). */
    if (S(p.pay) === 'gen') { let by = ''; try { by = scriptProps_().getProperty('PAYLOAD_GEN_BY') || ''; } catch (e) { by = ''; } return jsonRaw_(JSON.stringify({ gen: payloadGenRead_(), by: by, writes: ledgerBySeen_() })); }
    /* `?props=count`: how many Script Properties there are, the number alone (access-job-sessionsOut28Dec.gs). */
    if (S(p.props) === 'count') return jsonRaw_(JSON.stringify({ count: soCount_(), by: soKinds_(), move: propsState_(), user: soUserKinds_(), sessions: tsoCount_() }));
    /* `?shapes=old`: how many Ledger rows still have each retired shape, counts only (store-shapes.gs shapesOld_). */
    if (S(p.shapes) === 'old') return jsonRaw_(JSON.stringify(shapesOld_()));
    /* `?lulu=quote`: the one Lulu price asked by lulu-quote-26dec (numbers only, no address). */
    if (S(p.lulu) === 'quote') return jsonRaw_(lqSaid_());
    /* `?quota=today`: today's and yesterday's counts as they stand (QUOTA_USE: fetches, each host's, run ms), so a spender is named the
       same day, not only in the night's report (1 Jan: the day's fetches spent again by 10:45). Counts and host names only. */
    if (S(p.quota) === 'today') return jsonRaw_(quotaUseRaw_());
    if (p.quota != null) return jsonRaw_(scriptProps_().getProperty('QUOTA_REPORT') || '{}');

    /* WHO IS LOOKING, AND IT IS THE SESSION TOKEN THAT SAYS SO THIS FUNCTION DECIDED WHO YOU ARE FROM `?name=`. § */
    let ASKED_BY = undefined;
    const askedBy_ = function () {
      if (ASKED_BY === undefined) ASKED_BY = authWhoIs_(p.token);
      return ASKED_BY;
    };

    const caught = getCatchUp_(p, askedBy_), behind = caught.behind, migrated = caught.migrated;
    mark('catchUp');

    const routed = getRouted_(p, migrated, askedBy_);
    if (routed) return routed;

    // Confirm the tabs exist before building anything. Pointing at the wrong spreadsheet is the
    // single likeliest setup mistake, and read() returning empty rows makes it look like eleven
    // separate features broke rather than one line being wrong.
    /* Only the tabs the site genuinely can't run without. § */
    /* `resources` IS NO LONGER ON THIS LIST, because the tab is no longer in the spreadsheet. § */
    mark('routed');
    const cached = getCached_(p, askedBy_, mark), cacheKey = cached.cacheKey;
    mark('cacheAsked');
    if (cached.hit) return getAsks_(cached.hit, p, askedBy_);

    const tabsNo = getRequiredTabs_();
    if (tabsNo) return tabsNo;
    mark('tabs');

    const built = getBuild_(p, behind, migrated, askedBy_, mark);
    const payload = built.payload, people = built.people, placesTab = built.placesTab, jobsTab = built.jobsTab;

    if (p.debugTiming) { timed_('asks', () => getAsks_(jsonRaw_('{"x":1}'), p, askedBy_)); }
    if (p.debugTiming) return jsonOut({ version: BACKEND_VERSION, timings, reads: READ_LOG_,
      counts: { people: people.length, venues: placesTab.length, jobs: jobsTab.length,
                options: readKind_('option').rows.length } });

    /* `payload.timings` WAS HERE on every load, read by nothing; `?debugTiming=1` above is how the timings are asked for (433). */
    /* ---------- KEPT, AND THEN SENT § */
    /* ---------- WITHOUT `entries`, WHICH GOES ON FRESH EVERY TIME § */
    /* BY NAME IN A LIST, not `payload.entries` here: `check-payload.js` counts every `payload.<key>` as a
       key sent, and a line that takes a key OUT would answer for one that was never put in. */
    return getAsks_(getKeepAndSend_(payload, cacheKey), p, askedBy_);
  } catch (err) {
    alarm_('a page load failed: ' + err);
    return jsonOut({ error: err.toString() });
  } finally { SETTINGS_KEPT_ON_ = false; try { storeImgKeep_(); } catch (err) { /* the next request reads the sheet */ } if (!(e && e.keepRead)) quotaFlush_(); }
}

/* THE SIGNED-IN OPEN'S OWN ASKS, IN THE SAME ENTRY (`?asks=1`; kinds.json docket `ask.from`, read by js/view.js kindAsks_): each run as
   its own POST would be (dopost.gs postRun_: the one gate, the net, the handler) and laid on as `asks.<kind:verb>`, never in the kept body, so
   the open waits for one round trip, not three. A entry that is not in is asked for by the site as before. because: should.now */
/* AN HOUR (10 Dec: kept 300 s, the asks built after a deploy were gone before the first sign-in): the key already changes with any write, the
   Ledger's own stamp, the viewer's entries and the day. */
const GET_ASKS_TTL = DOGET_.asksS;
/* AND THE VIDEOS (owner, 10 Dec: profiled after sign-in, video:fetch was the page's one request beyond the payload). */
const GET_ASKS_ = [{ ask: 'docket:fetch', body: { read: true } }, { ask: 'video:fetch', body: {} }];
/* ONE PERSON'S KEPT ASKS (their Docket, their films): their id in the key, never another's (tools/checks/signed-in-cost.js A then B) */
function asksKey_(pid) { return 'asks|' + payloadGen_() + '|' + BACKEND_VERSION + '|' + pid + '|' + entrysStamp_(pid) + '|' + new Date().toDateString() + '|'; }
function getAsks_(out, p, askedBy_) {
  const viewer = S(p.asks) === '1' ? askedBy_() : null;
  if (!viewer || !out || typeof out.getContent !== 'function') return out;
  const cb = JSONP_CB, asks = {};
  JSONP_CB = '';
  /* KEPT PER VIEWER (owner, 8 Dec: speed): each ask's answer is kept GET_ASKS_TTL s under the payload's own generation and this viewer's
     entries stamp, so any write the payload would see (a new generation, the Ledger changed by hand, their own tick) asks again. */
  const pid = pidOf_(viewer), key = asksKey_(pid);
  GET_ASKS_.forEach(a => {
    try {
      const kept = cacheGet_(key + a.ask);
      if (kept) { asks[a.ask] = JSON.parse(kept); return; }
      WRITE_MISSES = []; POST_WROTE = false; NET_VIEWER_ = null;
      /* THROUGH THE ONE DOOR (dopost.gs postRun_ `item`, tasks.gs postTask_), as the site asks it (js/view.js askBody_). */
      const body = Object.assign({}, a.body, { action: 'item', item: a.ask.split(':')[0], door: a.ask.split(':')[1], personId: pid, token: S(p.token) });
      VIDEOS_LAST_OK_ = true; VIDEOS_COLD_ = false; /* the sign-in never waits on a Drive walk (videos-drive.gs videosAll_) */
      let got; try { got = String(timed_(a.ask, () => postRun_(body, 'item', Date.now())).getContent()); } finally { VIDEOS_LAST_OK_ = false; }
      asks[a.ask] = JSON.parse(got);
      if (asks[a.ask] && asks[a.ask].success && !POST_WROTE && !VIDEOS_COLD_) cachePut_(key + a.ask, got, GET_ASKS_TTL);
    } catch (err) { /* not in: the site asks for it itself */ }
  });
  JSONP_CB = cb;
  netViewerSet_(viewer);
  const raw = String(out.getContent()), tail = raw.match(/\}(\);)?$/);
  if (!tail || raw.charAt(raw.length - tail[0].length - 1) === '{') return out;
  return jsonRaw_((tail[1] ? raw.slice(raw.indexOf('(') + 1, -2) : raw).slice(0, -1) + ',"asks":' + JSON.stringify(asks) + '}');
}

/* THE STORED ANSWER: the cache key for this viewer, and the entry itself when a kept copy may be sent. */
function getCached_(p, askedBy_, mark) {
  /* ---------- THE ANSWER FROM LAST TIME, IF THERE IS ONE § */
  /* THE TOKEN'S PERSON, NOT THE URL'S — see `payloadKey_`. Resolving it here costs one digest and
     one property read, before the cache is asked, which is the only order in which the answer can
     decide which copy comes back. */
  const cacheViewer = askedBy_();
  const cacheKey = payloadKey_(p, cacheViewer ? pidOf_(cacheViewer) : '');
  /* THE NET IS TOLD HERE TOO (342), because a hit returns from just below with a fresh half
     (`freshFor_`) the net has to say for this same person. */
  netViewerSet_(cacheViewer);
  /* ---------- `?warm=1` BUILDS AND STORES WITHOUT READING § */
  const warming = S(p.warm) === '1';
  if (cacheKey && !warming) {
    const kept = cacheGet_(cacheKey);
    /* ---------- A HIT SAYS SO § */
    /* AND THIS VIEWER'S ENTRIES AND FILMS, FRESH — the stored body has neither (`payloadWithFresh_`). */
    if (kept) { mark('cache'); return { cacheKey, hit: jsonRaw_(payloadWithFresh_(kept, freshFor_(cacheViewer), true)) }; }
  }
  return { cacheKey, hit: null };
}

/* THE PAYLOAD BUILT: who is looking, then every part in order; the tabs come back for `?debugTiming`. */
function getBuild_(p, behind, migrated, askedBy_, mark) { return tasksWithAll_(() => getBuildIn_(p, behind, migrated, askedBy_, mark)); } /* (one scope of indexes for the build) */
function getBuildIn_(p, behind, migrated, askedBy_, mark) {
  STORE_WHOLE_ = true; /* the payload built afresh reads the store tab once (core.gs storeImg_) */
  /* WHO IS LOOKING, asked ONCE. § */
  /* AND ASKED OF THE TOKEN rather than of `?name=`. § */
  const meAsked = askedBy_();
  mark('who');
  const meAskedName = meAsked ? personDisplayName(meAsked) : '';
  /* `?person=` IS NO LONGER READ FOR IDENTITY ANYWHERE IN THIS FUNCTION. § */
  const viewerIsAdmin = !!meAsked && holdsSite_(meAsked);
  /* AND THE NET IS TOLD (342): § */
  netViewerSet_(meAsked);
  /* WHO THEY MAY SEE (386, `seesWhom_`): null for nobody or an admin; else the ids a child, parent or tutor is shown. */
  const vis = seesWhom_(meAsked);
  mark('sees');
  const cfg = config(); mark('configTab'); const opts = allOptions(); mark('options'); const sur = surcharges();
  mark('config');


  const people = readKind_('person').rows;
  const placesTab = placesTab_().rows;
  const jobsTab = bookingRows_();
  mark('records');

  const payload = getPayloadInit_(behind, migrated, meAsked, cfg, opts, sur, placesTab);
  mark('payloadInit');

  /* EACH PART MARKED (coordinator, 30 Dec: `[get lists]` was 440 ms warm and said nothing of which part): `?debugTiming` names it. */
  getPeople_(meAsked, viewerIsAdmin, vis, people, placesTab, payload); mark('people');
  getPersonRows_(meAsked, payload); mark('personRows');
  getPosts_(meAsked, people, payload); mark('posts');
  getFamilyPlaces_(p, meAsked, viewerIsAdmin, placesTab, payload); mark('places');
  getViewerBits_(meAsked, viewerIsAdmin, payload); mark('viewerBits');
  getQuestions_(payload);
  mark('lists');

  getJobs_(meAskedName, viewerIsAdmin, vis, cfg, placesTab, jobsTab, payload);
  mark('jobs');
  return { payload, people, placesTab, jobsTab };
}

/* THE SHEET AGAINST THE CODE: whether it is behind, and brought up to date where nobody is waiting. */
function getCatchUp_(p, askedBy_) {
  /* ---------- THE SHEET CATCHES UP, BUT NEVER WHILE SOMEBODY IS WAITING § */
  const behind = (function () {
    try {
      return scriptProps_()
        .getProperty('SCHEMA_VERSION') !== BACKEND_VERSION;
    } catch (err) { return false; }
  })();
  /* A maintenance URL still brings it up to date first — a job that needs a column needs the
     column to exist, and nobody is watching a spinner on one of those. */
  const migrated = (p.run || p.setup) ? autoMigrate_() : null;
  /* AND ON AN ADMIN'S PAGE LOAD (361), so "open the site once" after a deploy is the whole of setup; a visitor never waits on it. */
  if (!p.run && !p.setup && !p.warm && p.token) { /* never from the warm itself (core.gs warmSignedIn_), which setup runs */
    try { const a = askedBy_(); if (a && holdsSite_(a)) setupOnAdminLoad_(); } catch (err) { /* admin setup is best-effort; the page loads without it */ }
  }

  /* THE SHEET SAYS SO ITSELF in setup (setup.gs setupWork_: after each deploy's ?ping=setup and on an admin's load, in its own trigger),
     never here: reading every tab's headers on a person's request made the first open after a deploy slow (owner, 6 Dec: 20 s). */
  return { behind: behind, migrated: migrated };
}

/* THE ASKS THAT ARE NOT A PAYLOAD (a job, setup, triggers); null for a payload. */
function getRouted_(p, migrated, askedBy_) {
  /* A maintenance job, before anything else — none of these want a payload built first, and
     `checkEverything` in particular is for the case where building one fails. */
  if (p.run) return getRun_(p, migrated);

  /* ?setup=1 brings the sheets' tabs and columns up to date in place, so a schema change never means re-uploading a file and repointing the ids in FILES. § */
  if (p.setup) return jsonOut({ version: BACKEND_VERSION, schema: ensureSchema_(),
    alsoAvailable: 'add ?run=<job>&name=…&pin=… for the rest: ' + Object.keys(RUNNABLE).join(', ') });

  /* `?pages=1` AND `?pages=all` WERE HERE. § */

  // ?triggers=1 installs the nightly jobs; ?triggers=list shows what's scheduled.
  if (p.triggers) return jsonOut({ version: BACKEND_VERSION,
    triggers: String(p.triggers).toLowerCase() === 'list' ? listTriggers() : installTriggers_() });
  return null;
}

/* THE TABS THE SITE CANNOT RUN WITHOUT: the answer that names the missing ones, or null. */
const TABS_OK_TTL = DOGET_.tabsOkS;
function getRequiredTabs_() {
  /* ---------- THE TABS WHOSE ABSENCE MEANS THE DATABASE IS NOT CONNECTED § */
  const REQUIRED_TABS = SHARED_SETTINGS.requiredTabs; /* data/settings/settings.json `requiredTabs` */
  /* A SETTINGS TAB KEPT (core.gs settingsKept_) was there when it was kept, and any change to the Ledger since is a new key. */
  /* ALL THERE A MOMENT AGO IS ALL THERE NOW (owner, 8 Dec: speed; ~0.7 s of every payload built): the answer "none missing" is kept
     TABS_OK_TTL s; a missing tab is never kept, so it is said on every load until it is fixed. */
  const c = payloadCache_();
  if (c) try { if (c.get('TABS_OK|' + BACKEND_VERSION)) return null; } catch (err) { /* asked below */ }
  const kept = { config: configRead_, pricing: surchargesRead_, options: allOptionsRead_ };
  const missingTabs = tabsMissing_(Object.keys(REQUIRED_TABS), kept);
  if (missingTabs.length) return getMissingTabs_(REQUIRED_TABS, missingTabs);
  if (c) try { c.put('TABS_OK|' + BACKEND_VERSION, '1', TABS_OK_TTL); } catch (err) { /* asked again next time */ }
  return null;
}

/* THE PAYLOAD KEPT FOR NEXT TIME (less what goes on fresh), then sent. */
function getKeepAndSend_(payload, cacheKey) {
  if (cacheKey) {
    /* THROUGH THE NET BEFORE IT IS KEPT, because the kept body goes out by `jsonRaw_` and never meets
       `jsonOut` (`kidNamesOff_`, people.gs — no child's surname leaves). The fresh half meets it in
       `freshFor_`. */
    /* AND NO PRICE TO A CHILD (398) — kept per viewer, so a child's kept body is a child's: the one net (people.gs viewerNet_). */
    viewerNet_(payload);
    const fresh = {};
    /* what freshFor_ makes per viewer, never kept in a body a role shares. because: should.private */
    DOGET_.perViewer.forEach(k => { fresh[k] = payload[k]; delete payload[k]; });
    const body = JSON.stringify(payload);
    cachePut_(cacheKey, body);
    return jsonRaw_(payloadWithFresh_(body, fresh, false));
  }
  return jsonOut(payload);
}
/* ---------- `payload.family`, BUILT FOR ONE VIEWER — AND FOR THE SIGN-IN ENTRY § */
function familyOf_(me) {
  const out = { familyFor: '', family: [] };
  if (!me || !pidOf_(me)) return out;
  const famCard_ = (r, rel) => ({
    personId: pidOf_(r), title: nameFor_(r, true), relation: rel,
    handle: S(r.handle), image: S(r.photo) || '',
  });
  /* Once each, and never yourself — a row linked to itself by a slip in the sheet would
     otherwise draw your own card a second time under "Your child". */
  const meId = pidOf_(me), seen = {};
  /* WHOSE FAMILY THIS IS, said in the payload. § */
  out.familyFor = meId;
  const addAll = (rows, rel) => rows.forEach(r => {
    const id = pidOf_(r);
    if (!id || id === meId || seen[rel + id]) return;
    seen[rel + id] = true;
    out.family.push(famCard_(r, rel));
  });
  /* AND ONLY WHOM THEY MAY SEE (386): a child is sent no parent, a parent no co-parent. */
  const vis = seesWhom_(me);
  const add = (rows, rel) => addAll(rows.filter(r => !vis || vis[pidOf_(r)]), rel);
  /* NO RELATIONS (owner, 9 Dec): the profiles shared with you, and nobody else. */
  add(sharedProfiles_(meId), 'shared');
  return out;
}

/* ---------- THE STORED BODY, WITH THIS VIEWER'S ENTRIES (AND AN ADMIN'S FILMS) LAID ON § */
function entrysNow_(viewer) {
  try { return entrysFor_(viewer); }
  catch (err) { return { for: '', mine: {} }; }
}
function freshFor_(viewer) {
  const out = { entries: entrysNow_(viewer) };
  /* PERSON FACTS, to an admin (all) or a tutor (their own students) only — never in the kept body (kinds.json person.facts.see). */
  try { const f = factsFor_(viewer); if (f) out.personFacts = f; } catch (err) { /* no facts is the safe answer */ }
  /* THE NET, for the half laid on a kept body — which goes out through `jsonRaw_`, not `jsonOut`: the one net (people.gs viewerNet_). */
  viewerNet_(out);
  return out;
}
function payloadWithFresh_(body, fresh, cached) {
  const f = fresh || {};
  return String(body).slice(0, -1)
    + ',"entries":' + JSON.stringify(entrysWire_(f.entries || { for: '', mine: {} }))
    + ',"favLinks":' + JSON.stringify(Array.isArray(f.favLinks) ? f.favLinks : [])
    + ',"libGen":' + JSON.stringify((function () { try { return libGen_(); } catch (e) { return ''; } })()) /* fresh, after the kept one (the last key wins): an import keeps the payload */
    + (Array.isArray(f.personFacts) ? ',"personFacts":' + JSON.stringify(f.personFacts) : '')
    + (f.setup ? ',"setup":' + JSON.stringify(f.setup) : '')
    + (f.claudeNotes ? ',"claudeNotes":' + JSON.stringify(f.claudeNotes) : '')
    + (cached ? ',"cached":true' : '') + '}';
}

/* THE ANSWERS ON THE WIRE, SHORT (owner, 10 Dec: the owner's 4,000 answers were 265 KB on every open): each of `mine` as
   [verdict, at, answer, feedback], trailing blanks dropped; read back into objects by the site's one reader (js/learn.js doneOf_). */
/* ONLY THE MARK AT SIGN-IN (owner, 12 Dec): each key as [verdict, at]; what was typed (the answer, feedback and the pill's entries) is
   fetched per task when it is shown (entriesOne_, tasks.gs mode `entries`). tools/checks/entries-lazy.js. */
/* GROUPED BY MARK, THE TIME IN BASE 36 (13 Dec, instant: the owner-shaped 4,000 answers were 124 KB of a 142 KB sign-in): `by` is
   { verdict: { key: at in base 36 ms } }, nothing lost; read back by js/learn.js doneOf_. A time that is no number goes as it is. */
function entrysWire_(sub) {
  const m = (sub && sub.mine) || {}, by = {};
  Object.keys(m).forEach(k => { const x = m[k] || {}, v = x.verdict == null ? '' : S(x.verdict), at = x.at == null ? '' : x.at;
    (by[v] = by[v] || {})[k] = typeof at === 'number' && isFinite(at) && at >= 0 ? Math.round(at).toString(TEXT_.idBase) : at === '' ? '' : [at]; });
  return { for: S(sub && sub.for), by, wire: 3 };
}
/* A TASK'S OWN ENTRIES, TO WHOEVER TYPED THEM (owner, 11-12 Dec): for each asked key, this person's latest answer and feedback and the
   pill's entries under it, nobody else's (the one build, entrysFor_, reads only the viewer's rows). */
function entriesOne_(me, keys) {
  if (!me || !pidOf_(me)) return errOf_('err-sign-in-first', 'not-signed-in');
  const s = entrysFor_(me), out = {};
  (Array.isArray(keys) ? keys : []).slice(0, 60).forEach(k0 => { const k = answerEntryKey_(S(k0)); if (!k) return;
    const m = s.mine[k] || {}; out[S(k0)] = { answer: S(m.answer), feedback: S(m.feedback), entries: (s.entries || {})[k] || [] }; });
  return { success: true, tasks: out };
}
/* ---------- `payload.entries`, BUILT FOR ONE VIEWER § */
function entrysStamp_(who) {
  /* once a request, as payloadGen_ (core.gs); a press here drops it (entrysTouched_) */
  const memo = '~subs:' + S(who);
  if (_cache[memo] !== undefined) return _cache[memo];
  try { return (_cache[memo] = scriptProps_().getProperty('SUBS_AT:' + S(who)) || '0'); }
  catch (err) { return '0'; }
}
function entrysCacheKey_(who) {
  return 'subs|' + payloadGen_() + '|' + BACKEND_VERSION + '|' + S(who) + '|' + entrysStamp_(who);
}
/* AFTER A PRESS IS ON THE SHEET: that person's copy is stale. */
function entrysTouched_(pid) {
  try {
    const props = scriptProps_();
    const now = String(Date.now());
    props.setProperty('SUBS_AT:' + S(pid), now);
    _cache['~subs:' + S(pid)] = now;
    ledgerOwnWrite_();
  } catch (err) { /* script properties are best-effort here; the next run tries again */ }
}
/* ONE ATTEMPT RECORD (refactor 3h, 7 Dec; docs/derive.md): a press, whatever it answered (a question, a Docket tick), is one record
   { id, who, key, typed, got, when, came, feedback }: what was entered, the verdict, when it was pressed and when it reached the sheet. The
   entries rows are its store; every reader takes attempts through attemptsAll_. because: should.once */
function attemptOf_(r) {
  const came = answerAtMs_(r[colName_('submittedAt')]);
  return { id: eventIdOf_(r), who: pidOf_(r), key: S(r.key), typed: S(r.answer), got: S(r.verdict), when: answerAtMs_(r[colName_('pressedAt')]) || came, came: came, feedback: S(r.feedback) };
}
/* `pid` given: only that person's rows are read (core.gs storeEventsOf_), not everyone's. */
const attemptsAll_ = pid => ((pid && typeof storeEventsOf_ === 'function' && storeIsEvents_(['entry']) && storeEventsOf_(['entry'], pid))
  || readKindCols_('entry', [colName_('personId'), 'key', 'answer', 'verdict', colName_('submittedAt'), colName_('eventId'), colName_('pressedAt'), 'feedback']).rows).map(attemptOf_);
/* ONE READ OF THE TAB: this person's latest per key, and nobody else's (owner, 9 Dec: no summary of others' attempts, no progress anywhere). */
/* THE ONE PILL'S ENTRIES (owner, 9 Dec: a private log, no messaging between people): whatever a person types into a task's pill is an
   attempt; on a task (a `habit:` key) each is an entry under that occurrence (its whole key), newest last, sent to that person alone;
   a question's answers are never entries. A note (`said`) is no done: the latest per key, the done state, passes over it.
   tools/checks/pill-entries.js. because: should.once+persons */
const entryKey_ = (k, v) => S(k); /* EVERYTHING WRITTEN IS AN ENTRY (owner, 13 Dec: the writable tag clears; what was written is kept), on every task and question */ /* a note on any task, anything typed on a Docket line, and each answer to a question (owner, 13 Dec tag rule: the mark's tap shows one's attempts) */
const entryOf_ = x => ({ at: x.when, words: x.typed, v: x.got });
const ENTRY_GONE_ = ['back', 'forgot'];
function entrysBuild_(pid) {
  const mine = {}, entries = {};
  attemptsAll_(pid).forEach(x => {
    const who = x.who, k = answerEntryKey_(x.key);
    if (!who || !k || key(who) !== key(pid)) return;
    const b = entryKey_(k, x.got); if (b && x.typed && ENTRY_GONE_.indexOf(x.got) < 0) (entries[b] = entries[b] || []).push(entryOf_(x));
    if (x.got === 'said') return;
    const was = mine[k];
    if (was && was.at > x.when) return;
    /* ONLY WHAT THE SITE READS (js/learn.js learnSeed_: answer, verdict, at; owner, 10 Dec: the owner's 4,000 answers were 265 KB on every
       open): no attempt id, and no empty answer. tools/checks/signed-in-cost.js holds the size. */
    mine[k] = { verdict: x.got, at: x.when }; if (S(x.typed)) mine[k].answer = x.typed;
    if (x.feedback) mine[k].feedback = x.feedback;
  });
  /* A KEY ON A PART ID THAT IS GONE LANDS ON THE PART IT BECAME (answer-ids): never Unattempted for work that was done. */
  const land = m => { try { return qAliasMine_(m, QALIAS); } catch (err) { return m; } };
  Object.keys(entries).forEach(b => entries[b].sort((p, q) => p.at - q.at));
  return { mine: land(mine), entries };
}
/* EACH PERSON'S ANSWERS ARE THEIRS ALONE (owner, 9 Dec): no parent, carer, tutor or admin is sent another person's answers or a summary of
   them; tools/checks/answers-own.js. */
function entrysFor_(me) {
  const out = { for: '', mine: {} };
  if (!me || !pidOf_(me)) return out;
  const pid = pidOf_(me);
  out.for = pid;
  /* THE KEY ONCE, BEFORE THE TAB IS READ — the stamp read after the read could be a press newer than what was read, and the copy would be filed under it. § */
  const keyMine = entrysCacheKey_(pid);
  let got = null, kb = 0; /* (kb: its length) */ try { const t = cacheGet_(keyMine); kb = t ? t.length : 0; got = t ? JSON.parse(t) : null; } catch (err) { got = null; }
  if (READ_LOG_) READ_LOG_.push(['(entries ' + (got && got.mine ? 'kept: ' + kb + ' bytes' : 'built') + ')', 0]);
  if (!got || !got.mine) {
    got = entrysBuild_(pid);
    try { cachePut_(keyMine, JSON.stringify(got)); } catch (err) { /* the cache is an optimisation; a miss just rebuilds */ }
  }
  out.mine = got.mine || {}; out.entries = got.entries || {};
  return out;
}

/* THE REQUIRED TABS NOT THERE: a kept settings tab counts, the venues are the place rows (store-places.gs placesTab_), any other its sheet.
   tools/checks/one-place.js runs it on a book(). because: should.safe */
/* A TAB IS THERE IF ITS SHEET IS (6 Dec: every required tab was read whole only to see it was there, about a second of every load before the
   first record): a tab already read is asked of what was read; any other only by its sheet's name, and a kind kept in the tasks tab by the
   tasks tab's (its rows are built when a part of the page needs them, not to see they could be). */
function tabsMissing_(names, kept) {
  return names.filter(name => !(kept[name] && settingsKept_(name, kept[name], true) !== undefined)
    && (name === storeTabOf_('venue') ? !placesTab_().rows.length : !(_cache[name] ? _cache[name].sheet : findSheet_(sheetFor_(storeMoved_(name).length ? storeTasksTab_() : name)))));
}
