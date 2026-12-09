/* @family. — 60_doGet.gs (7 of 8) THE PAYLOAD. § */



function doGet(e) {
  requestFresh_();
  try { ledgerId_(); } catch (err) { /* reported where a sheet is opened */ }
  try {
    WRITE_MISSES = [];
    /* THE SETTINGS ROWS MAY BE THE KEPT ONES while a page load is answered (core.gs settingsKept_). */
    SETTINGS_KEPT_ON_ = true;
    /* NOBODY YET — the last request's viewer is not this one's (`NET_VIEWER_`, constants.gs; 342). */
    NET_VIEWER_ = null;
    /* Read once, at the top, so every exit from this function is wrapped the same way — including the early returns and the error at the bottom. § */
    JSONP_CB = String(((e && e.parameter) || {}).callback || '');
    const t0 = Date.now(), timings = {};
    const mark = n => { timings[n] = Date.now() - t0; };
    const p = (e && e.parameter) || {};
    /* THE KEEP-AWAKE PING (`keepWarm`, core.gs): answered before any sheet, cache or sign-in work (by `jsonRaw_`: jsonOut's strips read sheets, and a ping carries no name), so it costs milliseconds. */
    /* `?ping=setup` (the Apps Script workflow, after each deploy; owner 30 Nov: nothing manual): the setup and the pending one-off jobs
       booked to run a moment later in their own trigger, as an admin's load books them; the answer is the same ping. */
    if (p.ping) { if (S(p.ping) === 'setup') setupOnAdminLoad_(); return jsonRaw_(JSON.stringify({ ok: true, ping: 1, v: BACKEND_VERSION })); }
    /* THE OWNER'S PLAIN-TEXT DOCKET (NOW, NEXT step 3; post-account.gs docketAddress_): `?docket=` (or a `do=` without it) is answered as text, never the payload. */
    if (p.docket != null || p.do != null) return docketAddress_(p);
    /* THE E-INK SCREEN (eink.gs einkAddress_): `?eink=<key>`, the item action's mode `eink` op `list` as plain text. */
    if (p.eink != null) return einkAddress_(p);
    /* A PHONE'S DUE-NOW TITLES (push.gs pushAddress_): `?push=<token>`, asked by sw.js when an (empty) push arrives. */
    if (p.push != null) return pushAddress_(p);
    /* `?alarm=ci&run=<id>`: a red workflow on main, checked against GitHub itself (nightly.gs alarmFromCi_). */
    if (p.alarm != null) return jsonRaw_(JSON.stringify(alarmFromCi_(p)));
    /* `?quota=1`: last night's percentages of the daily limits, numbers only (nightly.gs quotaNightly; tools/quota.js warns in CI). */
    /* `?cards=machine`: the minted cards, from the Ledger (library-machine.gs libMachineCards_), for the deploy's build; public cards only. */
    if (S(p.cards) === 'machine') return jsonRaw_(JSON.stringify(libMachineCards_()));
    /* `?cards=has`: each row's fields that hold words, by name alone (library-machine.gs libMachineHas_), for the deploy's `lib_has`. */
    if (S(p.cards) === 'has') return jsonRaw_(JSON.stringify(libMachineHas_()));
    /* `?jobs=proven`: the one-off jobs that are done (setup.gs jobsProven_), stripped at deploy by tools/jobs-proven.js. */
    if (S(p.jobs) === 'proven') return jsonRaw_(JSON.stringify(jobsProven_()));
    if (S(p.jobs) === 'done') return jsonRaw_(JSON.stringify(jobsDone_()));
    if (p.quota != null) return jsonRaw_(PropertiesService.getScriptProperties().getProperty('QUOTA_REPORT') || '{}');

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

    if (p.debugTiming) return jsonOut({ version: BACKEND_VERSION, timings,
      counts: { people: people.length, venues: placesTab.length, jobs: jobsTab.length,
                options: readKind_('option').rows.length } });

    /* `payload.timings` WAS HERE on every load, read by nothing; `?debugTiming=1` above is how the timings are asked for (433). */
    /* ---------- KEPT, AND THEN SENT § */
    /* ---------- WITHOUT `submissions`, WHICH GOES ON FRESH EVERY TIME § */
    /* BY NAME IN A LIST, not `payload.submissions` here: `check-payload.js` counts every `payload.<key>` as a
       key sent, and a line that takes a key OUT would answer for one that was never put in. */
    return getAsks_(getKeepAndSend_(payload, cacheKey), p, askedBy_);
  } catch (err) {
    alarm_('a page load failed: ' + err);
    return jsonOut({ error: err.toString() });
  } finally { SETTINGS_KEPT_ON_ = false; }
}

/* THE SIGNED-IN OPEN'S OWN ASKS, IN THE SAME REPLY (`?asks=1`; kinds.json docket `ask.from`, read by js/view.js kindAsks_): each run as
   its own POST would be (dopost.gs postRun_: the one gate, the net, the handler) and laid on as `asks.<kind:verb>`, never in the kept body, so
   the open waits for one round trip, not three. A reply that is not in is asked for by the site as before. because: should.now */
const GET_ASKS_TTL = 300;
const GET_ASKS_ = [{ ask: 'docket:fetch', body: { read: true } }, { ask: 'lesson:fetch', body: {} }];
function getAsks_(out, p, askedBy_) {
  const viewer = S(p.asks) === '1' ? askedBy_() : null;
  if (!viewer || !out || typeof out.getContent !== 'function') return out;
  const cb = JSONP_CB, asks = {};
  JSONP_CB = '';
  /* KEPT PER VIEWER (owner, 8 Dec: speed): each ask's answer is kept GET_ASKS_TTL s under the payload's own generation and this viewer's
     submissions stamp, so any write the payload would see (a new generation, the Ledger changed by hand, their own tick) asks again. */
  const pid = S(viewer.person_id), key = 'asks|' + payloadGen_() + '|' + BACKEND_VERSION + '|' + pid + '|' + submissionsStamp_(pid) + '|' + new Date().toDateString() + '|';
  GET_ASKS_.forEach(a => {
    try {
      const kept = cacheGet_(key + a.ask);
      if (kept) { asks[a.ask] = JSON.parse(kept); return; }
      WRITE_MISSES = []; POST_WROTE = false; NET_VIEWER_ = null;
      /* THROUGH THE ONE DOOR (dopost.gs postRun_ `item`, items.gs postItem_), as the site asks it (js/view.js askBody_). */
      const body = Object.assign({}, a.body, { action: 'item', item: a.ask.split(':')[0], door: a.ask.split(':')[1], personId: pid, token: S(p.token) });
      const got = String(postRun_(body, 'item', Date.now()).getContent());
      asks[a.ask] = JSON.parse(got);
      if (asks[a.ask] && asks[a.ask].success && !POST_WROTE) cachePut_(key + a.ask, got, GET_ASKS_TTL);
    } catch (err) { /* not in: the site asks for it itself */ }
  });
  JSONP_CB = cb;
  netViewerSet_(viewer);
  const raw = String(out.getContent()), tail = raw.match(/\}(\);)?$/);
  if (!tail || raw.charAt(raw.length - tail[0].length - 1) === '{') return out;
  return jsonRaw_((tail[1] ? raw.slice(raw.indexOf('(') + 1, -2) : raw).slice(0, -1) + ',"asks":' + JSON.stringify(asks) + '}');
}

/* THE STORED ANSWER: the cache key for this viewer, and the reply itself when a kept copy may be sent. */
function getCached_(p, askedBy_, mark) {
  /* ---------- THE ANSWER FROM LAST TIME, IF THERE IS ONE § */
  /* THE TOKEN'S PERSON, NOT THE URL'S — see `payloadKey_`. Resolving it here costs one digest and
     one property read, before the cache is asked, which is the only order in which the answer can
     decide which copy comes back. */
  const cacheViewer = askedBy_();
  const cacheKey = payloadKey_(p, cacheViewer ? S(cacheViewer.person_id) : '');
  /* THE NET IS TOLD HERE TOO (342), because a hit returns from just below with a fresh half
     (`freshFor_`) the net has to say for this same person. */
  netViewerSet_(cacheViewer);
  /* ---------- `?warm=1` BUILDS AND STORES WITHOUT READING § */
  const warming = S(p.warm) === '1';
  if (cacheKey && !warming) {
    const kept = cacheGet_(cacheKey);
    /* ---------- A HIT SAYS SO § */
    /* AND THIS VIEWER'S SUBMISSIONS AND FILMS, FRESH — the stored body has neither (`payloadWithFresh_`). */
    if (kept) { mark('cache'); return { cacheKey, hit: jsonRaw_(payloadWithFresh_(kept, freshFor_(cacheViewer), true)) }; }
  }
  return { cacheKey, hit: null };
}

/* THE PAYLOAD BUILT: who is looking, then every part in order; the tabs come back for `?debugTiming`. */
function getBuild_(p, behind, migrated, askedBy_, mark) {
  /* WHO IS LOOKING, asked ONCE. § */
  /* AND ASKED OF THE TOKEN rather than of `?name=`. § */
  const meAsked = askedBy_();
  mark('who');
  const meAskedName = meAsked ? personDisplayName(meAsked) : '';
  /* `?person=` IS NO LONGER READ FOR IDENTITY ANYWHERE IN THIS FUNCTION. § */
  const viewerIsAdmin = !!meAsked && whoMay_(meAsked, 'admin');
  /* AND THE NET IS TOLD (342): § */
  netViewerSet_(meAsked);
  /* WHO THEY MAY SEE (386, `seesWhom_`): null for nobody or an admin; else the ids a child, parent or tutor is shown. */
  const vis = seesWhom_(meAsked);
  mark('sees');
  const cfg = config(); mark('configTab'); const opts = allOptions(); mark('options'); const sur = surcharges();
  mark('config');


  const people = readKind_('person').rows;
  const placesTab = placesTab_().rows;
  const jobsTab = readKind_('booking').rows;
  mark('records');

  const payload = getPayloadInit_(behind, migrated, meAsked, cfg, opts, sur, placesTab);
  mark('payloadInit');

  getPeople_(meAsked, viewerIsAdmin, vis, people, placesTab, payload);

  getFamilyPlaces_(p, meAsked, viewerIsAdmin, placesTab, payload);


  getViewerBits_(meAsked, viewerIsAdmin, payload);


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
      return PropertiesService.getScriptProperties()
        .getProperty('SCHEMA_VERSION') !== BACKEND_VERSION;
    } catch (err) { return false; }
  })();
  /* A maintenance URL still brings it up to date first — a job that needs a column needs the
     column to exist, and nobody is watching a spinner on one of those. */
  const migrated = (p.run || p.setup) ? autoMigrate_() : null;
  /* AND ON AN ADMIN'S PAGE LOAD (361), so "open the site once" after a deploy is the whole of setup; a visitor never waits on it. */
  if (!p.run && !p.setup && p.token) {
    try { const a = askedBy_(); if (a && whoMay_(a, 'admin')) setupOnAdminLoad_(); } catch (err) { /* admin setup is best-effort; the page loads without it */ }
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
const TABS_OK_TTL = 600;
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
    ['submissions', 'favLinks', 'setup', 'claudeNotes'].forEach(k => { fresh[k] = payload[k]; delete payload[k]; });
    const body = JSON.stringify(payload);
    cachePut_(cacheKey, body);
    return jsonRaw_(payloadWithFresh_(body, fresh, false));
  }
  return jsonOut(payload);
}
/* ---------- `payload.family`, BUILT FOR ONE VIEWER — AND FOR THE SIGN-IN REPLY § */
function familyOf_(me) {
  const out = { familyFor: '', family: [] };
  if (!me || !S(me.person_id)) return out;
  const famCard_ = (r, rel) => ({
    personId: S(r.person_id), title: nameFor_(r, true), relation: rel,
    handle: S(r.handle), image: S(r.photo) || '',
    /* A CHILD'S LIMITS, to the carers who set them (postChildAllows_). because: word:child */
    ...(rel === 'child' ? { allows: allowsOf_(r) } : {}),
  });
  /* Once each, and never yourself — a row linked to itself by a slip in the sheet would
     otherwise draw your own card a second time under "Your child". */
  const meId = S(me.person_id), seen = {};
  /* WHOSE FAMILY THIS IS, said in the payload. § */
  out.familyFor = meId;
  const addAll = (rows, rel) => rows.forEach(r => {
    const id = S(r.person_id);
    if (!id || id === meId || seen[rel + id]) return;
    seen[rel + id] = true;
    out.family.push(famCard_(r, rel));
  });
  /* AND ONLY WHOM THEY MAY SEE (386): a child is sent no parent, a parent no co-parent. */
  const vis = seesWhom_(me);
  const add = (rows, rel) => addAll(rows.filter(r => !vis || vis[S(r.person_id)]), rel);
  add(acceptedParents(meId), 'parent');
  add(acceptedChildren(meId), 'child');
  /* ---------- AND YOUR BROTHERS AND SISTERS § */
  add(siblingsOf(meId), 'sibling');
  return out;
}

/* ---------- THE STORED BODY, WITH THIS VIEWER'S SUBMISSIONS (AND AN ADMIN'S FILMS) LAID ON § */
function submissionsNow_(viewer) {
  try { return submissionsFor_(viewer, !!viewer && whoMay_(viewer, 'admin')); }
  catch (err) { return { for: '', mine: {} }; }
}
function freshFor_(viewer) {
  const admin = !!viewer && whoMay_(viewer, 'admin');
  const out = { submissions: submissionsNow_(viewer) };
  /* PERSON FACTS, to an admin (all) or a tutor (their own students) only — never in the kept body (kinds.json person.facts.see). */
  try { const f = factsFor_(viewer); if (f) out.personFacts = f; } catch (err) { /* no facts is the safe answer */ }
  if (admin) {
    try { out.setup = setupStatus_(); } catch (err) { out.setup = { error: String(err && err.message || err) }; }
    try { out.claudeNotes = claudeNotesOpen_(); } catch (err) { out.claudeNotes = []; }
  }
  /* THE NET, for the half laid on a kept body — which goes out through `jsonRaw_`, not `jsonOut`: the one net (people.gs viewerNet_). */
  viewerNet_(out);
  return out;
}
function payloadWithFresh_(body, fresh, cached) {
  const f = fresh || {};
  return String(body).slice(0, -1)
    + ',"submissions":' + JSON.stringify(f.submissions || { for: '', mine: {} })
    + ',"favLinks":' + JSON.stringify(Array.isArray(f.favLinks) ? f.favLinks : [])
    + (Array.isArray(f.personFacts) ? ',"personFacts":' + JSON.stringify(f.personFacts) : '')
    + (f.setup ? ',"setup":' + JSON.stringify(f.setup) : '')
    + (f.claudeNotes ? ',"claudeNotes":' + JSON.stringify(f.claudeNotes) : '')
    + (cached ? ',"cached":true' : '') + '}';
}

/* ---------- `payload.submissions`, BUILT FOR ONE VIEWER § */
function submissionsStamp_(who) {
  try { return PropertiesService.getScriptProperties().getProperty('SUBS_AT:' + S(who)) || '0'; }
  catch (err) { return '0'; }
}
function submissionsCacheKey_(who) {
  return 'subs|' + payloadGen_() + '|' + BACKEND_VERSION + '|' + S(who) + '|' + submissionsStamp_(who);
}
/* AFTER A PRESS IS ON THE SHEET: that person's copy and the admin's summary are both stale. */
function submissionsTouched_(pid) {
  try {
    const props = PropertiesService.getScriptProperties();
    const now = String(Date.now());
    props.setProperty('SUBS_AT:' + S(pid), now);
    props.setProperty('SUBS_AT:*people', now);
    ledgerOwnWrite_();
  } catch (err) { /* script properties are best-effort here; the next run tries again */ }
}
/* ONE ATTEMPT RECORD (refactor 3h, 7 Dec; docs/derive.md): a press, whatever it answered (a question, a Docket tick), is one record
   { id, who, key, typed, got, when, came, feedback }: what was entered, the verdict, when it was pressed and when it reached the sheet. The
   submissions rows are its store; every reader takes attempts through attemptsAll_. because: should.once */
function attemptOf_(r) {
  const came = answerAtMs_(r.submitted_at);
  return { id: S(r.event_id), who: S(r.person_id), key: S(r.key), typed: S(r.answer), got: S(r.verdict), when: answerAtMs_(r.pressed_at) || came, came: came, feedback: S(r.feedback) };
}
const attemptsAll_ = () => readKindCols_('submission', ['person_id', 'key', 'answer', 'verdict', 'submitted_at', 'event_id', 'pressed_at', 'feedback']).rows.map(attemptOf_);
/* ONE READ OF THE TAB, SHAPED BOTH WAYS — this person's latest per key, and everybody's summary. § */
function submissionsBuild_(pid, people, kids) {
  const mine = {}, sum = {}, of = {}, want = {};
  (kids || []).forEach(c => { want[key(c)] = of[S(c)] = {}; });
  attemptsAll_().forEach(x => {
    const who = x.who, k = submissionKey_(x.key);
    if (!who || !k) return;
    if (people) {
      const p = sum[who] || (sum[who] = { qs: {}, at: 0 });
      p.qs[qAliasKey_(k.split('#')[0])] = 1;
      /* A ROW CARRIED OVER FROM BEFORE THE SWITCH ARRIVED THE DAY THE BACKEND LANDED and was done weeks before: § */
      const when = SUBMISSION_CARRIED.test(x.id) ? x.when : x.came;
      if (when >= p.at) p.at = when;
    }
    const into = key(who) === key(pid) ? mine : want[key(who)];
    if (!into) return;
    const was = into[k];
    if (was && was.at > x.when) return;
    into[k] = { answer: x.typed, verdict: x.got, at: x.when, id: x.id };
    if (x.feedback) into[k].feedback = x.feedback;
  });
  /* A KEY ON A PART ID THAT IS GONE LANDS ON THE PART IT BECAME (answer-ids): never Unattempted for work that was done. */
  const land = m => { try { return qAliasMine_(m, QALIAS); } catch (err) { return m; } };
  const out = { mine: land(mine), of: {} };
  Object.keys(of).forEach(c => { out.of[c] = land(of[c]); });
  if (people) {
    out.people = {};
    Object.keys(sum).forEach(who => {
      out.people[who] = { n: Object.keys(sum[who].qs).length,
                          last: sum[who].at ? todayIso_(sum[who].at) : '' };
    });
  }
  return out;
}
/* WHOSE WORK ELSE THIS VIEWER MAY READ (persons: what is known about a person belongs to them; only the person, those who look after
   them, and those who teach them, for the teaching, may know it): the children they look after and the students they teach. because: word:look-after+word:teach */
function submissionsKidsOf_(me) {
  if (!me || isChild_(me)) return [];
  const meId = S(me.person_id), ids = {};
  /* the owner's settled way (data/settings/settings.json choices): choices:carer-answers. because: owner */
  try { acceptedChildren(meId).forEach(r => { ids[S(r.person_id)] = 1; }); } catch (err) { /* no family read is the safe answer */ }
  try { bookedCircles_().forEach(c => { if (c.teach.some(t => key(t.person_id) === key(meId))) c.learn.forEach(x => { ids[S(x.person_id)] = 1; }); }); } catch (err) { /* no circle read is the safe answer */ }
  return Object.keys(ids).filter(id => id && key(id) !== key(meId));
}
function submissionsFor_(me, isAdmin) {
  const out = { for: '', mine: {} };
  if (!me || !S(me.person_id)) return out;
  const pid = S(me.person_id);
  out.for = pid;
  /* THE KEYS ONCE, BEFORE THE TAB IS READ — the stamp read after the read could be a press newer than what was read, and the copy would be filed under it. § */
  const keyMine = submissionsCacheKey_(pid), keyPeople = isAdmin ? submissionsCacheKey_('*people') : '';
  const kept = k => { try { const t = cacheGet_(k); return t ? JSON.parse(t) : null; } catch (err) { return null; } };
  let mine = kept(keyMine), people = isAdmin ? kept(keyPeople) : null;
  /* EACH CHILD'S COPY IS KEPT UNDER THEIR OWN STAMP, so a child's new press refreshes what their parent and tutor read. */
  const kids = submissionsKidsOf_(me), of = {}, kidKey = {};
  kids.forEach(c => { kidKey[c] = submissionsCacheKey_(c); const k = kept(kidKey[c]); if (k) of[c] = k; });
  const missing = kids.filter(c => !of[c]);
  if (!mine || (isAdmin && !people) || missing.length) {
    const built = submissionsBuild_(pid, isAdmin, missing);
    Object.keys(built.of).forEach(c => { of[c] = built.of[c]; try { cachePut_(kidKey[c], JSON.stringify(of[c])); } catch (err) { /* a miss just rebuilds */ } });
    mine = built.mine;
    try { cachePut_(keyMine, JSON.stringify(mine)); } catch (err) { /* the cache is an optimisation; a miss just rebuilds */ }
    if (isAdmin) {
      people = built.people;
      try { cachePut_(keyPeople, JSON.stringify(people)); } catch (err) { /* the cache is an optimisation; a miss just rebuilds */ }
    }
  }
  out.mine = mine || {};
  if (kids.length) out.kids = of;
  /* WHOSE EACH CHILD'S ANSWERS ARE, in the one form this viewer is shown that child (nameFor_ to NET_VIEWER_; the safe first-name form when unset);
     never cached, since parent and tutor may be shown different forms. because: word:shows */
  if (kids.length) { out.kidNames = {}; kids.forEach(c => { let n = ''; try { n = nameFor_(findPerson(c)); } catch (err) { n = ''; } out.kidNames[c] = n; }); }
  if (isAdmin) out.people = people || {};
  return out;
}

/* THE REQUIRED TABS NOT THERE: a kept settings tab counts, the venues are the place things (store-lessons.gs placesTab_), any other its sheet.
   tools/checks/one-place.js runs it on a book(). because: should.safe */
/* A TAB IS THERE IF ITS SHEET IS (6 Dec: every required tab was read whole only to see it was there, about a second of every load before the
   first record): a tab already read is asked of what was read; any other only by its sheet's name, and a kind kept in the things tab by the
   things tab's (its rows are built when a part of the page needs them, not to see they could be). */
function tabsMissing_(names, kept) {
  return names.filter(name => !(kept[name] && settingsKept_(name, kept[name], true) !== undefined)
    && (name === storeTabOf_('venue') ? !placesTab_().rows.length : !(_cache[name] ? _cache[name].sheet : findSheet_(sheetFor_(storeMoved_(name).length ? storeThingsTab_() : name)))));
}
