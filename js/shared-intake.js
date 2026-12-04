/* @family. — js/shared-intake.js THE ONE WAY IN (owner, 4 Dec: "centralise everything onto the brute facts so nothing drifts"). Every row from
   every source (a paper, a worksheet, a daily set, a spec statement, a library card, a topic) passes thingIn_ and nothing else shapes it: one id, because: site.holds
   one name said by the name rules, one kind, and each facet its own typed field, read as data/settings/settings.json `things` declares (that
   declaration is the data the fact `site` points to; this file only reads it). Code both sides run (backend/files.json takes js/shared*.js);
   the build's tools require it too. because: should (each word in one sense only; fewest things and steps)+site.form */
/* THE DECLARATION: SHARED_SETTINGS.things (written from settings.json by tools/cards-gen.js); in node, read from the file. */
const intakeForm_ = () => (typeof SHARED_SETTINGS === 'object' && SHARED_SETTINGS.things) || (typeof require === 'function' ? JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../data/settings/settings.json'), 'utf8')).things : {});
/* THE LONGEST A NAME MAY BE: settings.json limits.nameMax (a person's full name, UK Government Data Standards). */
const intakeNameMax_ = () => (typeof SHARED_SETTINGS === 'object' ? SHARED_SETTINGS.limits.nameMax : JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../data/settings/settings.json'), 'utf8')).limits.value.nameMax);
let INTAKE_RE_ = null;
const intakeRe_ = F => INTAKE_RE_ && INTAKE_RE_.F === F ? INTAKE_RE_ : (INTAKE_RE_ = { F, drop: (F.names.drop || []).map(s => new RegExp(s, 'g')),
  proper: new Set(F.names.proper || []), series: (F.series || []).map(s => ({ re: new RegExp(s.id), say: s.say })), spec: new RegExp((F.subjects || {}).spec || '$^') });
/* A NAME AS THE NAME RULES SAY IT: brackets and codes gone, each join mark a comma, `&` the word, a long one ended at its first cut, sentence
   case with proper words and words in capitals kept. Returns '' for nothing left. because: should.word (it uses each word in one sense only) */
function nameSay_(v, F) {
  F = F || intakeForm_(); const R = intakeRe_(F), N = F.names;
  let s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  R.drop.forEach(re => { s = s.replace(re, ''); });
  (N.join || []).forEach(j => { s = s.split(j).join(', '); });
  if (N.and) s = s.split(N.and).join(' and '); /* because: should.word (it uses each word in one sense only) */
  s = s.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/,(\s*,)+/g, ',').replace(/^[\s,;:.-]+|[\s,;:-]+$/g, '').trim(); /* because: should.word (it uses each word in one sense only) */
  const long = intakeNameMax_(); if (long && s.length > long) { const at = (N.cut || []).map(c => s.indexOf(c)).filter(i => i > 0).sort((a, b) => a - b)[0]; if (at) s = s.slice(0, at).trim(); } /* because: should.word (it uses each word in one sense only) */
  const w = s.split(' ').map((t, i) => { const core = t.replace(/[^A-Za-zÀ-ɏ'’]/g, '');
    if (!core || R.proper.has(core) || R.proper.has(core.replace(/['’]s?$/, '')) || /[A-Z].*[A-Z]|\d/.test(t) || (i > 0 && /^[A-Z]$/.test(core))) return t;
    return i === 0 ? t.charAt(0).toUpperCase() + t.slice(1) : t.charAt(0) + t.slice(1).toLowerCase() === t ? t.toLowerCase() : t; });
  s = w.join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
/* A COLUMN'S VALUES: a list (an array, or a cell split at commas where the facet is a list), each trimmed, none empty. */
const intakeVals_ = (v, list) => (Array.isArray(v) ? v : v == null || v === '' ? [] : list ? String(v).split(',') : [String(v)]).map(x => String(x).trim()).filter(Boolean);
/* A MONTH NUMBER AS ITS NAME (1 is January), in the site's one way of saying dates (settings.json choices.format: en-GB). */
const intakeMonth_ = v => /^\d{1,2}$/.test(v) && +v >= 1 && new Date(Date.UTC(2000, +v - 1, 1)).getUTCMonth() === +v - 1 ? new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, +v - 1, 1))) : v; /* because: should.word (it uses each word in one sense only) */
/* THE ONE WAY IN: a source row (and its kind) as a thing: the row's own fields kept, its name said once, each declared facet its own typed
   field; a facet with no value is no field. Duplicates fold here: one subject per subject, a spec letter or option its own facet. */
/* choices:things */
function thingIn_(row, kind) {
  const F = intakeForm_(); if (!F || !F.facets || !row) return row;
  const R = intakeRe_(F), x = Object.assign({}, row), id = String(x.paper_id || x.id || x.row_id || '');
  if (kind) x.kind = kind;
  ['name', 'title'].forEach(n => { if (typeof x[n] === 'string' && x[n]) { const s = nameSay_(x[n], F); if (s) x[n] = s; } }); /* because: should.word (it uses each word in one sense only) */
  F.facets.forEach(f => {
    let vs;
    if (f.by === 'id') { const m = R.series.find(s => s.re.test(id)); vs = m ? [m.say] : []; }
    else { const c = (f.from || []).find(k => intakeVals_(x[k], f.list).length); vs = c ? intakeVals_(x[c], f.list) : []; }
    if (f.field === 'subject' && vs.length) { const S = F.subjects || {}, m = R.spec.exec(vs[0]), base = m ? m[1] : vs[0], opt = m ? m[2] || m[3] : ''; /* because: should.word (it uses each word in one sense only) */
      vs = [(S.same || {})[base] || base]; x.spec = opt || ''; }
    vs = vs.map(v => (f.same && f.same[v]) || v).map(v => (f.month ? intakeMonth_(v) : v)).filter(v => !(f.say && /^[A-Z0-9\/-]*\d[A-Z0-9\/-]*$/.test(v))).map(v => (f.say || f.field === 'subject' ? nameSay_(v, F) : v)).filter(Boolean); /* a code is no name: a said facet's value that is a code alone (1MA1, 8300) is no value. because: should.word (it uses each word in one sense only) */
    if (f.only) vs = vs.filter(v => f.only.indexOf(v) !== -1);
    vs = vs.filter((v, i) => vs.indexOf(v) === i);
    if (f.field === 'spec') vs = intakeVals_(x.spec);
    if (!vs.length) { x[f.field] = f.list ? [] : ''; if (f.field === 'topic') x.topics = []; return; } /* no value is no value: never the raw cell read again. because: should.word */
    x[f.field] = f.list && f.field !== 'level' ? vs : vs.join(', ');
  });
  return x;
}
if (typeof module === 'object' && module.exports) module.exports = { thingIn_, nameSay_, intakeForm_ };
