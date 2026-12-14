/* @family. — docket-ask.gs ONE SHORTCUT, PLAIN WORDS (owner, 13 Dec: "Hey Siri, Family", then say anything): the private address's
   `do=ask&words=<what was said>` (POST only, the token the only key, the same for any person) read by the plain rules below, NO AI: each rule
   one pattern over the words, tried top to bottom, the first that fits wins. Each answer is the site's own path (post-account.gs docketAnswer_):
   next is docketNext_ (tickSiteOrder_), add is the one add (taskStd_), done is the one tick (postSubmitAnswer_), delete is the one delete
   (the `deleted` detail, by the Docket's save or itemWrite_), share is the one share (items.gs itemSet_: an existing account only). A name is
   matched in tiers (the whole name, then a name holding the words, then one holding every word): one task acts, more than one is said back
   (up to three) and nothing changes, none is said. `exercise` says one line of that task's notes, by the day; `show` answers the top task's card address on its own first line (the Finder's taskName
   facet), so the Shortcut opens it instead of speaking. tools/checks/docket-ask.js; docs/siri.md. because: should.once+persons */

/* THE ONE TABLE: [what it does, the pattern over the tidied words]. The pattern's first group is the task's name, the second (share) the account. */
const DOCKET_ASK_RULES_ = [
  ['add', /^(?:add|new task|remind me to)\s+(.+)$/i],
  ['share', /^share\s+(.+?)\s+with\s+(.+)$/i],
  ['delete', /^(?:delete|remove)\s+(?:the\s+)?(?:task\s+)?(.+)$/i],
  ['exercise', /\b(push|pull|legs?|core)\s+exercise\b/i],
  ['tick', /^(?:done|tick it|tick|i'?m done|finished)$/i],
  ['done', /^(?:mark|tick off|tick)\s+(.+?)(?:\s+as)?(?:\s+done)?$/i],
  ['done', /^(.+?)\s+(?:is\s+)?done$/i],
  ['show', /^(?:show|open)\b/i],
  ['left', /\b(?:left|remaining)\b/i],
  ['oneoffs', /\bone[\s-]?offs?\b|\bundated\b/i],
  ['next', /\b(?:tasks?|next|due|to\s?do|docket)\b/i],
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
/* A TASK'S CARD ON THE SITE: the Finder's taskName facet (js/learn.js tickFacet_ title, its first line). */
const docketCardLink_ = title => SITE_URL + '#taskName=' + encodeURIComponent(S(title).split('\n')[0]);
/* NOT DELETED, NOT A STANDING LINE: the tasks a name is looked for among. */
const docketAskLive_ = items => items.filter(x => x && typeof x === 'object' && !S(x[DELETED_F]) && x.standing !== true);

/* Pure, as docketAnswer_ is: { say, items, changed, done, del, share }. `del` and `share` are a shared row's writes, made by docketAddress_. */
function docketAsk_(items, now, q, leaves, ctx) {
  const C = ctx || {}, r = docketAskRead_(q && q.words), nm = x => S(tickTitle_(x, now, items)).split('\n')[0];
  const out = (say, more) => Object.assign({ say: say, items: items, changed: false, done: null }, more || {});
  const which = hit => out(text_('dk-say-which', { list: hit.slice(0, 3).map(nm).join(', ') }));
  const pass = p => docketAnswer_(items, now, p, leaves, C);
  if (r.act === 'next') return pass({ do: '' });
  if (r.act === 'tick') return pass({ do: 'tick' });
  if (r.act === 'add') return pass({ do: 'add', words: r.a });
  if (r.act === 'done') {
    const hit = docketAskMatch_(docketDue_(items, now, leaves), r.a, nm);
    if (!hit.length) return out(text_('dk-say-no-such', { what: r.a }));
    if (hit.length > 1) return which(hit);
    return pass({ do: 'done', id: S(hit[0].id) });
  }
  const next = docketNext_(docketAskLive_(items), now, C.tried);
  if (r.act === 'show') {
    if (!next.length) return out(text_('dk-say-over', { name: 'Docket' }));
    return out(docketCardLink_(nm(next[0])) + '\n' + text_('dk-say-show', { title: nm(next[0]) }));
  }
  /* WHAT IS LEFT OF THIS ROUND: the repeating tasks due now (an "8-hourly" said, those every 8 hours alone), and how long they take. */
  if (r.act === 'left') {
    const h = /(\d+)\s*-?\s*hour/.exec(r.words), left = next.filter(x => { const R = repeatRead_(x); return R && (!h || R.hours === +h[1]); });
    if (!left.length) return out(text_('dk-say-left-none'));
    const len = left.reduce((a, x) => a + Math.max(0, +taskLen_(x) || 0), 0);
    return out(text_('dk-say-left', { list: left.map(nm).join(', ') }) + (len > 0 ? ' ' + text_(left.length > 1 ? 'dk-say-wave' : 'dk-say-wave-one', { n: left.length, len: docketLen_(len) }) : ''));
  }
  /* THE ONE-OFFS: no date, no repeat, not yet ticked (their @once key not among the person's kept keys). */
  if (r.act === 'oneoffs') {
    const had = new Set((C.tried || []).map(S));
    const one = docketAskLive_(items).filter(x => !repeatRead_(x) && whenRead_(x).start == null && whenRead_(x).day == null && !whenRead_(x).dates.length && !had.has(docketTickKey_(x, now, C.tried)));
    return out(one.length ? text_('dk-say-oneoffs', { list: one.map(nm).join(', ') }) : text_('dk-say-oneoffs-none'));
  }
  /* ONE EXERCISE A DAY: the push, pull, legs or core task's notes, one exercise a line; today's is the line the day's number picks, so
     tomorrow says the next one (worked out from the date, nothing kept). */
  if (r.act === 'exercise') {
    const hit = docketAskMatch_(docketAskLive_(items), r.a.replace(/^leg$/i, 'legs'), nm);
    if (!hit.length) return out(text_('dk-say-no-task', { what: r.a }));
    if (hit.length > 1) return which(hit);
    const own = S(hit[0].title).split('\n').slice(1), lines = own.concat(S(hit[0].notes).split('\n')).map(w => S(w).trim()).filter(Boolean);
    if (!lines.length) return out(text_('dk-say-no-task', { what: r.a }));
    const day = Math.floor(tickMin_(S(now).replace(' ', 'T')) / TICK_DAY_MIN);
    return out(text_('dk-say-exercise', { what: nm(hit[0]), ex: lines[((day % lines.length) + lines.length) % lines.length] }));
  }
  if (r.act === 'delete' || r.act === 'share') {
    const hit = docketAskMatch_(docketAskLive_(items), r.a, nm);
    if (!hit.length) return out(text_('dk-say-no-task', { what: r.a }));
    if (hit.length > 1) return which(hit);
    const x = hit[0];
    if (r.act === 'share') return out(text_('dk-say-shared', { title: nm(x), who: r.b }), { share: { id: S(x.sharedId || x.id), who: r.b, title: nm(x) } });
    /* one's own cell item: its `deleted` detail, saved by the Docket's one save; a stored row one made: by the one write (itemWrite_). */
    if (x.sharedId) return S(x[colName_('madeBy')]) === S(C.me) ? out(text_('dk-say-deleted', { title: nm(x) }), { del: { id: S(x.sharedId) } }) : out(text_('dk-say-not-yours', { title: nm(x) }));
    x[DELETED_F] = new Date(Date.now()).toISOString();
    return out(text_('dk-say-deleted', { title: nm(x) }), { changed: true });
  }
  return out(text_('dk-say-help'));
}
