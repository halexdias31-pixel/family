/* @family. — tools/checks/card-derived.js ONE CARD RULE, NO KIND'S OWN (owner approved, 13 Dec; owner.json decisions "Cards" v4: everything derived):
   kinds.json keeps no per-kind card settings for person, task or answer and no `cardFields` anywhere; details.card says the picture, words,
   hidden details and ids for every kind; a person's name is said as schema.json says (`name`: first name only, a place whole), run on
   made-up rows (js/shell.js cardName_). Who sees what is held unchanged by tools/checks/sees-matrix.js. Planted: a kind's card back; the
   whole name said; the site-wide rule dropped. because: should.once+should.private */
'use strict';
const ST = require('../lib/schema-text.js');
const vm = require('vm');
/* card_ READS THE ONE RULE, RUN ON THE PAGE (15 Dec; tools/fixtures/rich-cards.js): a video task's description is drawn as its body (details.card body) */
const PLANTS_PAGE = { norule: t => t.replace('const cardRule_ = x => Object.assign({}, TASK_KINDS.card || {}, ', 'const cardRule_ = x => Object.assign({}, ') };
const PAGE_LIST = ['', 'norule'];
const EXTRA_ = () => null;
async function page(plant) {
  const SB = require('../lib/site-browser.js'), F = require('../fixtures/rich-cards.js');
  const pg = await SB.open({ as: 'family', js: PLANTS_PAGE[plant], ready: () => typeof card_ === 'function' && typeof DATA === 'object', timeout: 120000 });
  const cards = await F.draw(pg), extra = await pg.evaluate(EXTRA_);
  await pg.close(); SB.closeAll && SB.closeAll(); return { cards, extra };
}
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_LIST.map(q => ({ plant: q })))[Math.max(0, PAGE_LIST.indexOf(plant || ''))];
function run(read, tracked, plant) {
  const p = plant && plant.p; let kinds = require('../lib/kinds-text.js').text(read), schema = read('data/settings/schema.json'), sh = read('js/shell.js');
  if (p === 'kindcard') kinds = ST.edit(kinds, j => ST.first(j.kinds.person, 'card', { hide: ['at'] }));
  if (p === 'whole') schema = ST.edit(schema, j => { j.kinds.person.name.show = 'whole'; });
  if (p === 'nophoto') kinds = ST.edit(kinds, j => { (function walk(o) { if (!o || typeof o !== 'object') return false; for (const k of Object.keys(o)) { if (k === 'photo' && Array.isArray(o[k]) && o[k][0] === 'photo' && o[k].length > 1) { o[k].shift(); return true; } if (walk(o[k])) return true; } return false; })(j); });
  if (p === 'drivelink') sh = sh.replace('(?:file\\/d\\/|open\\?id=)', '(?:open\\?id=)');
  if (p === 'nonotes') kinds = ST.edit(kinds, j => { (function walk(o) { if (!o || typeof o !== 'object') return false; for (const k of Object.keys(o)) { if (k === 'body' && JSON.stringify(o[k]) === '["description","notes"]') { o[k] = ['description']; return true; } if (walk(o[k])) return true; } return false; })(j); });
  if (p === 'nohide') sh = sh.replace('(TASK_KINDS.card || {}).hide || [], ', '');
  if (p === 'norule') sh = sh.replace('const cardRule_ = x => Object.assign({}, TASK_KINDS.card || {}, ', 'const cardRule_ = x => Object.assign({}, ');
  const out = []; let K, S; try { K = JSON.parse(kinds); S = JSON.parse(schema); } catch (e) { return ['kinds.json or schema.json does not parse']; }
  ['person', 'task', 'answer'].forEach(k => { if ((K.kinds[k] || {}).card) out.push('kinds.json ' + k + ' keeps a card setting of its own'); });
  if (/"cardFields"/.test(kinds)) out.push('kinds.json still says cardFields');
  const D = (K.details || {}).card || {};
  if ((D.body || []).indexOf('notes') === -1) out.push('kinds.json details.card.body: a task\'s notes are not shown on every card (owner, 13 Dec)');
  if (!Array.isArray(D.photo) || !Array.isArray(D.hide) || !Array.isArray(D.id)) out.push('kinds.json details.card does not say the picture, hidden and id details for every kind');
  /* THE ONE RULE, RUN (js/shell.js cardRule_, cardHides_): details.card is every kind's rule, a kind's own only on top; its hidden details hidden */
  { const ln = n => (new RegExp('^const ' + n + ' = [^\\n]*', 'm').exec(sh) || [''])[0], R = { TASK_KINDS: { card: { photo: ['photo'], hide: ['secret'] } }, defOf_: () => ({}), learnAsk_: () => null };
    try { vm.runInNewContext(ln('cardRule_') + '\n' + ln('cardHides_') + '; this.r = [JSON.stringify(cardRule_({ kind: "task" }).photo), cardHides_({ kind: "task" }).indexOf("secret") !== -1].join("|");', R); } catch (e) { R.r = 'throws ' + e.message; }
    if (R.r !== '["photo"]|true') out.push('js/shell.js cardRule_ / cardHides_ do not read the one card rule (details.card) and hide its hidden details: ' + R.r); }
  { const g = got(PLANTS_PAGE[p] ? p : ''); if (!g || g.error || !g.cards) out.push('the rich cards did not draw: ' + ((g && g.error) || ''));
    else { const vd = g.cards.find(c => c.id === 'rc-video'); if (!vd || vd.text.indexOf('A short film about rivers.') === -1) out.push('js/shell.js card_ does not read the one card rule (details.card): a description is not drawn as its body'); } }
  const src = (/^const cardNameRule_ = [^\n]*\nconst cardName_ = [^\n]*/m.exec(sh) || [''])[0], person = (S.kinds || {}).person || {};
  const C = { TASK_KINDS: { schema: { kinds: { person: { name: person.name } } } }, sees_: () => true, nameOf_: x => x.title || '' };
  try { vm.runInNewContext(src + '; this.r = [cardName_({ kind: "person", title: "Ada Lovelace" }), cardName_({ kind: "person", title: "Hall Green Hall", bestRate: 9 }), cardName_({ kind: "task", title: "Pay rent" })].join("|");', C); } catch (e) { C.r = 'throws ' + e.message; }
  if (C.r !== 'Ada|Hall Green Hall|') out.push('a person\'s name is not said as the schema says (first name only, a place whole, a task by no rule): ' + C.r);
  /* A PERSON'S PHOTO DETAIL IS ITS PICTURE TAG (owner, 13 Dec: a person's Drive /view photo shown no picture): schema.json person `photo` is
     among details.card's picture details, and any Drive link form is read as Drive's own thumbnail (js/shell.js photoUrl_, cardPhoto_). */
  if ((D.photo || []).indexOf('photo') === -1) out.push('kinds.json details.card.photo does not read a person\'s `photo` detail');
  const ph = (/^const photoUrl_ = [^\n]*/m.exec(sh) || [''])[0] + '\n' + (/^const cardPhoto_ = [^\n]*/m.exec(sh) || [''])[0], P = { sees_: () => true };
  try { vm.runInNewContext(ph + '; this.r = cardPhoto_({ photo: "https://drive.google.com/file/d/AbC_1-x/view?usp=drive_link" }, ["photo"]);', P); } catch (e) { P.r = 'throws ' + e.message; }
  if (P.r !== 'https://drive.google.com/thumbnail?id=AbC_1-x&sz=w400') out.push('a Drive /view photo link is not read as its picture: ' + P.r);
  /* A DRIVE FILE LINK IS ITS PICTURE; any other link none (cardFilePic_) */
  const line = n => (new RegExp('^const ' + n + ' = [^\\n]*', 'm').exec(sh) || [''])[0], fp = line('photoUrl_') + '\n' + line('playHref_') + '\n' + (/^const cardFilePic_ = [^\n]*/m.exec(p === 'nofile' ? sh.replace("? photoUrl_(playHref_(l)) : ''", "? '' : ''") : sh) || [''])[0], F = { sees_: () => true };
  try { vm.runInNewContext(fp + '; this.r = [cardFilePic_({ link: "https://drive.google.com/file/d/AbC/view" }), cardFilePic_({ link: "https://meet.google.com/abc-defg-hij" }), cardFilePic_({})].join("|");', F); } catch (e) { F.r = 'throws ' + e.message; }
  if (F.r !== 'https://drive.google.com/thumbnail?id=AbC&sz=w400||') out.push('js/shell.js cardFilePic_: a Drive file link is not its picture, or another link is: ' + F.r);
  return out;
}
module.exports = { run, fail: 'a card reads a kind\'s own card settings, or a name is said more fully than the schema says', pass: 'one card rule for every kind (details.card), no per-kind card settings or cardFields; a person\'s first name only, from the schema',
  breaks: [{ what: 'a kind\'s own card back', p: 'kindcard' }, { what: 'the rule\'s hidden details shown', p: 'nohide' }, { what: 'the whole name said', p: 'whole' }, { what: 'the one rule dropped', p: 'norule' }, { what: 'notes not on every card', p: 'nonotes' }, { what: 'a Drive file not its picture', p: 'nofile' }, { what: 'a person\'s photo detail not read', p: 'nophoto' }, { what: 'a Drive /view link not read', p: 'drivelink' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('card-derived: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('card-derived: planted break not caught: ' + missed.join(', '));
  console.log('card-derived: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
