/* @family. — tools/lib/files-schema.js THE HAND-KEPT DATA FILES' SCHEMA (One schema, 12 Dec: bad data is refused when written, so no check guards
   it after; was in tools/checks/library-clean.js). Each file has one writer, tools/write-data.js, which refuses a problem the file did not
   already have:
     icons    data/icons.json: every icon's century is a century ("6th", "15th–16th"), never a year or a range of years;
     pdtexts  data/pdtexts/index.json: no title or anthology holds its maker's name (tools/lib/clean.js stripMaker).
   validate(file, data) -> ['problem', …]; refuse(file, data, before, who) throws on a fresh one; dump(file, data) is the file's own layout. */
'use strict';
const C = require('./clean.js');
const FILES = {
  icons: { path: 'data/icons.json',
    validate: rows => [].concat(rows || []).filter(r => !C.isCentury(r.century)).map(r => r.id + ': century ' + JSON.stringify(r.century) + ' is a year or a range'),
    dump: rows => { const val = v => Array.isArray(v) ? '[' + v.map(val).join(', ') + ']' : JSON.stringify(v);
      return '[\n' + rows.map(r => '{' + Object.keys(r).map(k => JSON.stringify(k) + ': ' + val(r[k])).join(', ') + '}').join(',\n') + '\n]\n'; } },
  pdtexts: { path: 'data/pdtexts/index.json',
    validate: idx => ((idx && idx.texts) || []).flatMap(t => ['title', 'anthology'].filter(k => C.stripMaker(t[k] || '', { exam_board: t.made_by }).maker).map(k => t.id + ': ' + k + ' ' + JSON.stringify(t[k]) + ' holds its maker')),
    dump: idx => JSON.stringify(idx) + '\n' }
};
const def = f => { if (!FILES[f]) throw new Error('files-schema: no file `' + f + '` (one of ' + Object.keys(FILES).join(', ') + ')'); return FILES[f]; };
const validate = (f, data) => def(f).validate(data);
function refuse(f, data, before, who) {
  const had = new Set(before ? validate(f, before) : []), fresh = validate(f, data).filter(p => !had.has(p));
  if (fresh.length) throw new Error((who || f) + ': refused, nothing written — ' + def(f).path + '\'s schema (tools/lib/files-schema.js) does not allow:\n' + fresh.slice(0, 12).map(p => '  ' + p).join('\n'));
}
module.exports = { FILES, validate, refuse, dump: (f, data) => def(f).dump(data) };
