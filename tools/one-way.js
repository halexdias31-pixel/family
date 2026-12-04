#!/usr/bin/env node
/* @family. — tools/one-way.js EIGHT THINGS DONE ONE WAY (owner, 4 Dec; docs/owner-queue.md "Patches to unify"): sharing and joining are
   adding a person to a thing's set (items.gs itemSet_); one history, the person's events_log (itemTimeline_); time a facet, not a calendar
   (facets.json `when`); one email shape (channel_ refuses a bare subject); no admin area (no list-or-admin door of its own); one language
   for site, emails and notices (alert_ says each in its reader's words); one time spent (itemSpent_, a record); one way to join (no
   application, claim, invite or referral door). Fails when any separate way comes back. `--prove` breaks each rule and fails unless caught.
   because: should.once (the site does a thing in one way for all its parts) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* THE SOURCES THE RULES READ, as text and lists, so --prove can break a copy. */
function sources() {
  const gs = {};
  fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs')).forEach(f => { gs[f] = rd('backend/' + f); });
  return { actions: JSON.parse(rd('data/settings/kinds-posts/actions.json')).map(a => a.name),
    items: Object.keys(JSON.parse(rd('data/settings/kinds-posts/items.json'))),
    facets: JSON.parse(rd('data/settings/kinds-site/facets.json')), files: JSON.parse(rd('backend/files.json')), gs,
    front: ['store', 'sign', 'shell', 'access', 'view', 'core'].map(f => rd('js/' + f + '.js')).join('\n') };
}

const RULES = [
  { id: 'share', say: 'sharing is adding a person to a thing\'s set: no share, invite or claim door',
    bad: s => s.actions.filter(n => /share|invite|claim|link-?child/i.test(n)).concat(/mode === 'set'\) return itemSet_/.test(s.gs['items.gs'] || '') ? [] : ['items.gs: no set mode']) },
  { id: 'history', say: 'one history, the person\'s events_log: no per-kind history or past answers',
    bad: s => s.actions.filter(n => /history|myAnswers/i.test(n)).concat(s.items.filter(n => /^(history|answer):read$/.test(n)),
      /function itemTimeline_[\s\S]*?TAB\.events_log/.test(s.gs['items.gs'] || '') ? [] : ['items.gs: no timeline from events_log']) },
  { id: 'calendar', say: 'time is a facet, not a calendar',
    bad: s => Object.keys(s.gs).filter(f => /function getCalendar_|calendar(Screen|Page)/.test(s.gs[f])).concat(/calendar(Screen|Page)|'calendar'/.test(s.front) ? ['js: a calendar screen'] : [],
      s.facets.some(f => f.field === 'when' && f.active && f.read && f.read.col === 'thingWhen_.when') ? [] : ['facets.json: no `when` facet']) },
  { id: 'email', say: 'one email shape: every email is `email` data, said by email.gs emailOf_',
    bad: s => (/if \(msg\.subject \|\| msg\.htmlBody\) \{ out\.why = 'shape'/.test(s.gs['people.gs'] || '') ? [] : ['people.gs channel_: a bare subject is not refused'])
      .concat(Object.keys(s.gs).filter(f => /\b(alert_|alertOrThrow_)\((?:(?!email:)[^;])*?\b(subject|htmlBody): *(text_\(|'|"|`)/.test(s.gs[f]) && !/^(people|email)\.gs$/.test(f)).map(f => f + ': a bare subject')) },
  { id: 'admin', say: 'no admin area: the keeper\'s things are reached by the path',
    bad: s => s.actions.filter(n => /^(list(Staff|Applications|ClientErrors|Suggestions)|admin[A-Z]|payStatement)/.test(n)).concat(s.items.filter(n => /:list$/.test(n) && /^(staff|application|clienterror|suggestion|statement)/.test(n))) },
  { id: 'language', say: 'one language: emails and notices in their reader\'s words',
    bad: s => (s.files.indexOf('../js/words-lang.js') === -1 ? ['backend/files.json: the backend has no other language'] : [])
      .concat(/inLang_\(S\(p && p\.language\)/.test(s.gs['people.gs'] || '') ? [] : ['people.gs alert_: not said in the reader\'s language'],
        Object.keys(s.gs).filter(f => /\bnotify\([^,]+, text_\(|email: \{/.test(s.gs[f])).map(f => f + ': an email said before its reader is known')) },
  { id: 'spent', say: 'one time spent: minutes are one record each',
    bad: s => (/function itemSpent_[\s\S]*?kind: 'spent'/.test(s.gs['items.gs'] || '') ? [] : ['items.gs: no spent record'])
      .concat(s.actions.filter(n => /timer|spent|minutes/i.test(n))) },
  { id: 'join', say: 'one way to join: the one sign-up, then being added to a set',
    bad: s => s.actions.filter(n => /applyTeach|decideApplication|findChild|answerClaim|apply-(open|send)/.test(n))
      .concat(/inviter|referral_code/.test(s.gs['post-signin.gs'] || '') ? ['post-signin.gs: an invite or referral way in'] : []) },
  { id: 'docket', say: 'one do-later list: any thing goes on the Docket by one toggle',
    bad: s => /function itemDocket_[\s\S]*?itemWrite_\(\{ kind: 'task'/.test(s.gs['items.gs'] || '') ? [] : ['items.gs: no docket toggle'] },
  { id: 'messages', say: 'messages are shared tasks: no separate messaging',
    bad: s => s.actions.filter(n => /^(raiseHand|hands|message|chat|help-hand)/i.test(n)).concat(s.items.filter(n => /^(hand|message|chat):/.test(n))) },
];

function faults(s) { const out = []; RULES.forEach(r => r.bad(s).forEach(b => out.push(r.id + ' (' + r.say + '): ' + b))); return out; }

/* EACH RULE BROKEN ON A COPY: it must be caught, and only a broken copy may fail. */
const BREAKS = {
  share: s => { s.actions.push('card-share'); }, history: s => { s.items.push('history:read'); },
  calendar: s => { s.facets = s.facets.filter(f => f.field !== 'when'); }, email: s => { s.gs['x.gs'] = "alert_(p, 'k', { subject: 'Hi' });"; },
  admin: s => { s.actions.push('listStaff'); }, language: s => { s.gs['x.gs'] = "notify(n, text_('a'), text_('b'), 'k');"; },
  spent: s => { s.gs['items.gs'] = ''; }, join: s => { s.actions.push('applyTeach'); },
  docket: s => { s.gs['items.gs'] = ''; }, messages: s => { s.actions.push('raiseHand'); },
};
function prove(base) {
  const copy = () => JSON.parse(JSON.stringify(base)), missed = [];
  Object.keys(BREAKS).forEach(id => { const s = copy(); BREAKS[id](s); if (!faults(s).some(f => f.indexOf(id + ' ') === 0)) missed.push(id); });
  if (missed.length) throw new Error('one-way --prove: not caught: ' + missed.join(', '));
  console.log('one-way --prove: every break caught (' + Object.keys(BREAKS).length + ')');
}

if (require.main === module) {
  const s = sources();
  if (process.argv.includes('--prove')) prove(s);
  const f = faults(s);
  if (f.length) { console.error('one-way: ' + f.length + ' second way(s):\n  ' + f.join('\n  ')); process.exit(1); }
  console.log('one-way: share, history, time, email, keeper, language, time spent and joining docket and messages each done one way');
}
module.exports = { faults, RULES };
// @check --prove (tools/check.js runs it in CI)
