/* @family. — docket-ask.gs ONE SHORTCUT, PLAIN WORDS (owner, 13 Dec: "Hey Siri, Family", then say anything): the private address's
   `do=ask&words=<what was said>` (POST only, the token the only key, the same for any person) read by the plain rules below, NO AI: each rule
   one pattern over the words, tried top to bottom, the first that fits wins. Each answer is the site's own path (post-account.gs docketAnswer_):
   next is docketNext_ (tickSiteOrder_), add is the one add (taskStd_), done is the one tick (postSubmitAnswer_), delete is the one delete
   (the `deleted` detail, by the Docket's save or taskWrite_), share is the one share (tasks.gs taskSet_: an existing account only). A name is
   matched in tiers (the whole name, then a name holding the words, then one holding every word): one task acts, more than one is said back
   (up to three) and nothing changes, none is said. reading keeps a place (below); `exercise` says one line of that task's notes, by the day; `show` answers the top task's card address on its own first line (the Finder's taskName
   detail), so the Shortcut opens it instead of speaking. tools/checks/docket-ask.js; docs/siri.md. because: should.once+persons */
/* The reading acts: give a part, done, skip, go back, tick. § */
const DOCKET_ASK_ = { reading: ['reading', 'part', 'skip', 'back', 'tick'] };

/* THE ONE TABLE: [what it does, the pattern over the tidied words]. The pattern's first group is the task's name, the second (share) the account. */
const DOCKET_ASK_RULES_ = [
  ['add', /^(?:add|new task|remind me to)\s+(.+)$/i],
  ['share', /^share\s+(.+?)\s+with\s+(.+)$/i],
  ['delete', /^(?:delete|remove)\s+(?:the\s+)?(?:task\s+)?(?:(?:about|called|named|for)\s+)?(.+)$/i],
  ['exercise', /\b(push|pull|legs?|core)\s+exercise\b/i],
  ['skip', /^(?:skip|skip it|i already did (?:this|that|it)|already did it)(?:\s+(?:so\s+)?(?:give me|read me|what'?s) (?:the )?next(?: one)?)?$/i],
  ['back', /^(?:go back|back one|previous)$/i],
  ['tick', /^(?:done|tick it|tick|i'?m done|finished)$/i],
  ['done', /^(?:mark|tick off|tick)\s+(.+?)(?:\s+as)?(?:\s+done)?$/i],
  ['done', /^(.+?)\s+(?:is\s+)?done$/i],
  ['reading', /\b(?:next reading|my reading|bible|fathers|writings)\b/i],
  ['current', /\bcurrent\b|\bwith (?:the |their )?descriptions?\b|\bdescribe\b/i],
  ['show', /^(?:show|open)\b/i],
  ['left', /\b(?:left|remaining)\b/i],
  ['oneoffs', /\bone[\s-]?offs?\b|\bundated\b/i],
  ['next', /\b(?:tasks?|next|due|to\s?do|docket)\b/i],
  ['part', /^(?:give me|read me|read)\s+(.+)$/i],
];
/* THE WORDS AS SAID, TIDIED (their case kept, for an add's title; every rule ignores case): Siri's punctuation and a leading "please" or "family" gone. */
const docketAskTidy_ = w => S(w).replace(/[’‘]/g, "'").replace(/[.,!?;:"]+/g, ' ').replace(/\s+/g, ' ').trim()
  .replace(/^(?:hey siri\s+)?(?:family\s+)?(?:please\s+)?/i, '').replace(/\s+please$/i, '').trim();
/* WHICH RULE: { act, a, b } (a, b the groups), `help` when none fits. */
function docketAskRead_(words) {
  const w = docketAskTidy_(words);
  for (let i = 0; i < DOCKET_ASK_RULES_.length; i++) { const m = DOCKET_ASK_RULES_[i][1].exec(w); if (m) return { act: DOCKET_ASK_RULES_[i][0], a: S(m[1]).trim(), b: S(m[2]).trim(), words: w }; }
  return { act: 'help', a: '', b: '', words: w };
}
/* A NAME AMONG TASKS, IN TIERS: the whole name; else names holding the words; else names holding every word. The first tier with any. */
function docketAskMatch_(list, name, nm) {
  const flat = s => S(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(), want = flat(name).replace(/^(?:the|my)\s+/, '');
  if (!want) return [];
  const ws = want.split(' '), t = x => flat(nm(x));
  const tiers = [x => t(x) === want, x => (' ' + t(x) + ' ').indexOf(' ' + want + ' ') >= 0, x => ws.every(w => (' ' + t(x) + ' ').indexOf(' ' + w + ' ') >= 0)];
  for (let i = 0; i < tiers.length; i++) { const hit = list.filter(tiers[i]); if (hit.length) return hit; }
  return [];
}
/* A TASK'S CARD ON THE SITE: the Finder's taskName detail (js/learn.js tickDetail_ title, its first line). */
const docketCardLink_ = title => SITE_URL + '#taskName=' + encodeURIComponent(S(title).split('\n')[0]);
/* NOT DELETED, NOT A STANDING LINE: the tasks a name is looked for among. */
const docketAskLive_ = tasks => tasks.filter(x => x && typeof x === 'object' && !S(x[DELETED_F]) && x.standing !== true);

/* ---------- READING WITH ITS PLACE (owner, 14 Dec): the Bible task (one chapter a round) and the Writings task (the works its notes list, one
   a line, a chapter a round) keep their place as ordinary entries on the task (a note, verdict `said`, the one pill's store): "Place: …" the
   last part done, "Reading: …" the part last given. The parts are the texts' own (data/texts/index.json, the edition the site serves, in its
   order): a Bible chapter is "Genesis 3", a work's part "Ignatius to the Romans, Chapter 3". A Bible chapter answers its card's address (the
   Library's `name`), so the Shortcut opens it; a work the site shows no card for is said by its title and part. */
const DOCKET_READS_ = [{ id: 'bible', task: 'bible', text: 'bible' }, { id: 'writings', task: 'writings', notes: true }];
const DOCKET_PLACE_ = 'Place: ', DOCKET_GIVEN_ = 'Reading: ';
/* A NAME AS COMPARED: lower case, letters and digits. */
const docketFlat_ = v => S(v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/* A WORK BY ITS NAME among the held texts (English first): { name, parts: [label] }, or null. */
function docketWork_(texts, name) {
  const f = docketFlat_, all = (texts && texts.texts) || [];
  const ts = all.filter(t => S(t.lang) === 'en').concat(all.filter(t => S(t.lang) !== 'en'));
  for (let i = 0; i < ts.length; i++) { const w = (ts[i].works || []).find(w => f(w.name) === f(name) || f(w.title) === f(name));
    if (w) return { name: S(w.name), parts: (w.parts || []).map(p => ts[i].id === 'bible' ? S(w.name) + ' ' + S(p[1]) : S(w.name) + ', ' + S(p[0])), card: ts[i].id === 'bible' }; }
  return null;
}
/* A READING TASK'S PARTS, IN ORDER: [{ label, work, card }]. */
function docketReadParts_(R, x, texts) {
  const works = R.text ? (((texts && texts.texts) || []).find(t => t.id === R.text) || { works: [] }).works.map(w => S(w.name))
    : S(x.notes).split('\n').map(w => S(w).trim()).filter(Boolean);
  return [].concat(...works.map(n => { const w = docketWork_(texts, n); return w && w.parts.length ? w.parts.map(l => ({ label: l, work: w.name, card: w.card })) : [{ label: n, work: n, card: false }]; }));
}
/* ITS PLACE AND WHAT WAS LAST GIVEN, from its own entries (newest last): { place (index, -1 none), given (index or -1, given after the place), at }. */
function docketReadState_(x, parts, said) {
  const k = 'habit:docket:' + S(x.id) + '@', mine = (said || []).filter(e => S(e.key).indexOf(k) === 0 || S(e.key) === k.slice(0, -1)).sort((a, b) => a.when - b.when);
  const at = (pre, from) => { for (let i = mine.length - 1; i >= 0; i--) { if (mine[i].when < from) break; const t = S(mine[i].typed); if (t.indexOf(pre) === 0) return { i: parts.findIndex(p => p.label === t.slice(pre.length)), when: mine[i].when }; } return { i: -1, when: 0 }; };
  const p = at(DOCKET_PLACE_, 0), g = at(DOCKET_GIVEN_, p.when + 1);
  return { place: p.i, given: g.i, at: mine.length ? mine[mine.length - 1].when : 0 };
}
/* THE READING TASKS THE PERSON HAS: [{ R, x, parts, st }], a task found by its name (one match each). */
function docketReads_(live, nm, C) {
  return DOCKET_READS_.map(R => { const hit = docketAskMatch_(live, R.task, nm); if (hit.length !== 1) return null;
    const parts = docketReadParts_(R, hit[0], C.texts ? C.texts() : null); return parts.length ? { R: R, x: hit[0], parts: parts, st: docketReadState_(hit[0], parts, C.said ? C.said() : []) } : null; }).filter(Boolean);
}

/* Pure, as docketAnswer_ is: { say, tasks, changed, done, del, share }. `del` and `share` are a shared row's writes, made by docketAddress_. */
function docketAsk_(tasks, now, q, leaves, ctx) {
  const C = ctx || {}, r = docketAskRead_(q && q.words), nm = x => S(tickTitle_(x, now, tasks)).split('\n')[0];
  const out = (say, more) => Object.assign({ say: say, items: tasks, changed: false, done: null }, more || {});
  const which = hit => out(text_('dk-say-which', { list: hit.slice(0, 3).map(nm).join(', ') }));
  const pass = p => docketAnswer_(tasks, now, p, leaves, C);
  if (r.act === 'next') return pass({ do: '' });
  /* READING (above): give a part (a note "Reading: …"), done (its place, and the round's tick), skip (its place, no tick), go back. */
  if (DOCKET_ASK_.reading.indexOf(r.act) >= 0) {
    const reads = docketReads_(docketAskLive_(tasks), nm, C), keyOf = x => docketTickKey_(x, now, C.tried);
    const note = (o, pre, p) => ({ key: keyOf(o.x), words: pre + p.label });
    const give = (o, i) => { const p = o.parts[i]; return out((p.card ? SITE_URL + '#name=' + encodeURIComponent(p.label) + '\n' : '') + text_('dk-say-reading', { part: p.label }), { notes: [note(o, DOCKET_GIVEN_, p)] }); };
    const latest = reads.slice().sort((a, b) => b.st.at - a.st.at)[0];
    if (r.act === DOCKET_ASK_.reading[0] && reads.length) { /* the ask for the next reading (the table's first act), not the activity of that name */
      const said = reads.filter(o => (o.R.notes ? /\b(?:writings|fathers)\b/i : /\bbible\b/i).test(r.words));
      const o = said[0] || docketNext_(reads.map(o => o.x), now, C.tried).map(x => reads.find(o => o.x === x))[0] || reads[0];
      if (o.st.place + 1 >= o.parts.length) return out(text_('dk-say-read-end', { what: nm(o.x) }));
      return give(o, o.st.place + 1);
    }
    if (r.act === 'part') { const f = docketFlat_;
      for (let n = 0; n < reads.length; n++) { const o = reads[n], i = o.parts.findIndex(p => f(p.label) === f(r.a));
        if (i >= 0) return give(o, i);
        const w = o.parts.map((p, j) => j).filter(j => f(o.parts[j].work) === f(r.a));
        if (w.length) return give(o, w.indexOf(o.st.place) >= 0 && w.indexOf(o.st.place + 1) >= 0 ? o.st.place + 1 : w[0]); }
      return out(text_('dk-say-help'));
    }
    if (r.act === 'tick' && latest && latest.st.given >= 0) { const o = latest, p = o.parts[o.st.given];
      return out(text_('dk-say-read-done', { part: p.label }), { notes: [note(o, DOCKET_PLACE_, p)], done: { key: keyOf(o.x), label: nm(o.x) } }); }
    if (r.act === 'skip' && latest) { const o = latest, i = o.st.given >= 0 ? o.st.given : o.st.place + 1;
      if (i >= o.parts.length) return out(text_('dk-say-read-end', { what: nm(o.x) }));
      const sk = text_('dk-say-read-skip', { part: o.parts[i].label }), placed = note(o, DOCKET_PLACE_, o.parts[i]);
      /* "I already did that, give me the next one": the place moved, then the part after it given (its own note), in one answer */
      if (!/\bnext\b/i.test(r.words) || i + 1 >= o.parts.length) return out(sk, { notes: [placed] });
      const g = give(o, i + 1), lines = S(g.say).split('\n'), link = lines.length > 1 ? lines[0] + '\n' : '';
      return out(link + sk + ' ' + lines[lines.length - 1], { notes: [placed].concat(g.notes) }); }
    if (r.act === 'back' && latest) { const o = latest;
      if (o.st.place < 0) return out(text_('dk-say-read-start', { what: nm(o.x) }));
      return out(o.st.place === 0 ? text_('dk-say-read-start', { what: nm(o.x) }) : text_('dk-say-read-back', { part: o.parts[o.st.place - 1].label }),
        { notes: [{ key: keyOf(o.x), words: o.st.place === 0 ? DOCKET_PLACE_ : DOCKET_PLACE_ + o.parts[o.st.place - 1].label }] }); }
    if (r.act !== 'tick') return out(text_('dk-say-help'));
  }
  if (r.act === 'tick') return pass({ do: 'tick' });
  if (r.act === 'add') return pass({ do: 'add', words: r.a });
  if (r.act === 'done') {
    const hit = docketAskMatch_(docketDue_(tasks, now, leaves), r.a, nm);
    if (!hit.length) return out(text_('dk-say-no-such', { what: r.a }));
    if (hit.length > 1) return which(hit);
    return pass({ do: 'done', id: S(hit[0].id) });
  }
  const next = docketNext_(docketAskLive_(tasks), now, C.tried);
  /* "THIS TASK" (share this task with …, delete this task): the top one, the one show opens. */
  if (/^(?:this|that|it|this one|that one|(?:this|that|the) (?:task|one))$/i.test(r.a) && next.length) r.a = nm(next[0]);
  /* MY CURRENT TASKS, WITH THEIR DESCRIPTIONS: the next three in the site's order, each with its own words (its title's further lines and notes). */
  if (r.act === 'current') {
    if (!next.length) return out(text_('dk-say-over', { name: 'Docket' }));
    const desc = x => S(x.title).split('\n').slice(1).concat(S(x.notes).split('\n')).map(w => S(w).trim()).filter(Boolean).join('; ');
    return out(text_('dk-say-next', { list: next.slice(0, 3).map(x => desc(x) ? text_('dk-say-described', { title: nm(x), desc: desc(x) }) : nm(x)).join(text_('dk-say-then')) }));
  }
  if (r.act === 'show') {
    if (!next.length) return out(text_('dk-say-over', { name: 'Docket' }));
    return out(docketCardLink_(nm(next[0])) + '\n' + text_('dk-say-show', { title: nm(next[0]) }));
  }
  /* WHAT IS LEFT OF THIS ROUND: the repeating tasks due now (an "8-hourly" said, those every 8 hours alone), and how long they take. */
  if (r.act === 'left') {
    const h = /(\d+)\s*-?\s*hour/.exec(r.words), left = next.filter(x => { const R = repeatRead_(x); return R && (!h || R.hours === +h[1]); });
    if (!left.length) return out(text_('dk-say-left-none'));
    return out(text_('dk-say-left', { list: left.map(nm).join(', ') })); /* NO LENGTH TOTALS (owner, 22 Dec) */
  }
  /* THE ONE-OFFS: no date, no repeat, not yet ticked (their @once key not among the person's kept keys). */
  if (r.act === 'oneoffs') {
    const had = new Set((C.tried || []).map(S));
    const one = docketAskLive_(tasks).filter(x => !repeatRead_(x) && whenRead_(x).start == null && whenRead_(x).day == null && !whenRead_(x).dates.length && !had.has(docketTickKey_(x, now, C.tried)));
    return out(one.length ? text_('dk-say-oneoffs', { list: one.map(nm).join(', ') }) : text_('dk-say-oneoffs-none'));
  }
  /* ONE EXERCISE A DAY: the push, pull, legs or core task's notes, one exercise a line; today's is the line the day's number picks, so
     tomorrow says the next one (worked out from the date, nothing kept). */
  if (r.act === 'exercise') {
    const hit = docketAskMatch_(docketAskLive_(tasks), r.a.replace(/^leg$/i, 'legs'), nm);
    if (!hit.length) return out(text_('dk-say-no-task', { what: r.a }));
    if (hit.length > 1) return which(hit);
    const own = S(hit[0].title).split('\n').slice(1), lines = own.concat(S(hit[0].notes).split('\n')).map(w => S(w).trim()).filter(Boolean);
    if (!lines.length) return out(text_('dk-say-no-task', { what: r.a }));
    const day = Math.floor(tickMin_(S(now).replace(' ', 'T')) / TICK_DAY_MIN);
    return out(text_('dk-say-exercise', { what: nm(hit[0]), ex: lines[((day % lines.length) + lines.length) % lines.length] }));
  }
  if (r.act === 'delete' || r.act === 'share') {
    const hit = docketAskMatch_(docketAskLive_(tasks), r.a, nm);
    if (!hit.length) return out(text_('dk-say-no-task', { what: r.a }));
    if (hit.length > 1) return which(hit);
    const x = hit[0];
    if (r.act === 'share') return out(text_('dk-say-shared', { title: nm(x), who: r.b }), { share: { id: S(x.sharedId || x.id), who: r.b, title: nm(x) } });
    /* one's own cell task: its `deleted` detail, saved by the Docket's one save; a stored row one made: by the one write (taskWrite_). */
    if (x.sharedId) return S(x[colName_('madeBy')]) === S(C.me) ? out(text_('dk-say-deleted', { title: nm(x) }), { del: { id: S(x.sharedId) } }) : out(text_('dk-say-not-yours', { title: nm(x) }));
    x[DELETED_F] = new Date(Date.now()).toISOString();
    return out(text_('dk-say-deleted', { title: nm(x) }), { changed: true });
  }
  return out(text_('dk-say-help'));
}
