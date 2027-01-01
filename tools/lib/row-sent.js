/* @family. — tools/lib/row-sent.js EACH ROW SENT ONCE PER TEXT (1 Jan, papers run 53161524171: 243 papers to send, 31 calls in the send step's
   40 minutes, 94 packs left; half of each pack's rows came back "same", the Ledger reading, comparing and storing the figures of rows it
   already held): a row's text hash, and the record of the rows the Ledger holds as sent (.cache/papers/sent-rows.json), written by
   tools/send-packs.js as each part lands and read by tools/gen/paper-pdfs.js, which packs only a changed paper's changed rows. A row left
   out is never deleted by the Ledger (backend/library-drive.gs libPackApply_ writes the rows it is given). tools/checks/row-sent.js */
'use strict';
const fs = require('fs'), path = require('path');
const hash = r => require('crypto').createHash('sha256').update(JSON.stringify(r)).digest('hex');
const FILE = dir => path.join(dir || '.cache/papers', 'sent-rows.json');
const read = dir => { try { return JSON.parse(fs.readFileSync(FILE(dir), 'utf8')); } catch (e) { return {}; } };
/* the rows landed, recorded at once (a file written whole, so a cut run leaves the last good record) */
function landed(rows, dir) { const s = read(dir); rows.forEach(r => { s[String(r.id)] = hash(r); }); fs.mkdirSync(path.dirname(FILE(dir)), { recursive: true });
  fs.writeFileSync(FILE(dir) + '.part', JSON.stringify(s)); fs.renameSync(FILE(dir) + '.part', FILE(dir)); }
/* a paper's rows the Ledger does not hold as they are now */
const changed = (rows, sent) => rows.filter(r => sent[String(r.id)] !== hash(r));
module.exports = { hash, read, landed, changed, FILE };
