#!/usr/bin/env node
/* @step — each LEGO set's parts list (data/lego-sets.json set_number -> data/lego/<set>.json), from Rebrickable's free public downloads */
/* @family. — tools/lego-inventories.js THE LEGO VERIFIER'S CHECKLISTS (owner, 13 Dec / 21 Dec): every set held in data/lego-sets.json gets its
   inventory, made mechanically from Rebrickable's public CSV downloads (cdn.rebrickable.com/media/downloads, no key): the set's first
   inventory version, its parts with their minifigures' parts folded in, spares left out, merged by part and colour. A set whose file already
   exists is left as it is (GEN_KEEP=1 or no network: nothing fetched); `--all` remakes every one. js/view.js legoList_ reads them;
   tools/checks/lego-inventories.js fails a set with no file. No AI: a lookup. because: word:derive */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), https = require('https');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data/lego');
const URL_ = n => 'https://cdn.rebrickable.com/media/downloads/' + n + '.csv.gz';
const get = u => new Promise((ok, no) => https.get(u, r => { if (r.statusCode !== 200) { r.resume(); return no(new Error(u + ' ' + r.statusCode)); }
  const b = []; r.on('data', c => b.push(c)).on('end', () => ok(zlib.gunzipSync(Buffer.concat(b)).toString('utf8'))).on('error', no); }).on('error', no));
/* one CSV line's fields (a field may be quoted, with "" for a quote) */
const fields = l => { const o = []; let i = 0; while (i <= l.length) { if (l[i] === '"') { let s = ''; i++; for (;;) { const j = l.indexOf('"', i); if (j < 0) { s += l.slice(i); i = l.length; break; } s += l.slice(i, j); if (l[j + 1] === '"') { s += '"'; i = j + 2; } else { i = j + 1; break; } } o.push(s); i++; }
  else { const j = l.indexOf(',', i); const e = j < 0 ? l.length : j; o.push(l.slice(i, e)); i = e + 1; } } return o; };
const rows = t => t.split(/\r?\n/).slice(1).filter(Boolean).map(fields);
/* pure: the downloads' rows in, one set's parts out */
function inventory(set, D) {
  const first = num => D.inv.filter(r => r[2] === num).sort((a, b) => Number(a[1]) - Number(b[1]))[0];
  const top = first(set + '-1'); if (!top) return null;
  const want = new Map([[top[0], 1]]);
  D.figs.filter(r => r[0] === top[0]).forEach(r => { const f = first(r[1]); if (f) want.set(f[0], (want.get(f[0]) || 0) + Number(r[2])); });
  const by = new Map();
  D.ip.filter(r => want.has(r[0]) && r[4] !== 'True').forEach(r => { const k = r[1] + '/' + r[2], x = by.get(k) || { part: r[1], name: D.part.get(r[1]) || r[1], colour: D.colour.get(r[2]) || r[2], qty: 0, weight_g: '' };
    x.qty += Number(r[3]) * want.get(r[0]); by.set(k, x); });
  return { set_number: set, source: 'Rebrickable inventory (cdn.rebrickable.com downloads), spares left out, minifigures\' parts included; weight_g empty until a source gives it',
    parts: [...by.values()].sort((a, b) => a.part.localeCompare(b.part, 'en', { numeric: true }) || a.colour.localeCompare(b.colour)) };
}
/* one file's words: the header, then one part a line (a diff shows the part that changed) */
const text = I => '{"set_number": ' + JSON.stringify(I.set_number) + ', "source": ' + JSON.stringify(I.source) + ', "parts": [\n' + I.parts.map(p => JSON.stringify(p).replace(/","/g, '", "').replace(/":/g, '": ').replace(/,"/g, ', "')).join(',\n') + '\n]}\n';
async function build(all) {
  const sets = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/lego-sets.json'), 'utf8')).map(s => String(s.set_number || '').trim()).filter(Boolean);
  const need = sets.filter(s => all || !fs.existsSync(path.join(OUT, s + '.json')));
  if (!need.length || process.env.GEN_KEEP === '1') { console.log('lego-inventories: ' + (need.length ? 'GEN_KEEP, ' + need.length + ' missing' : 'every set has its parts list')); return; }
  let t; try { t = await Promise.all(['inventories', 'inventory_minifigs', 'inventory_parts', 'parts', 'colors'].map(n => get(URL_(n)))); }
  catch (e) { console.log('lego-inventories: not fetched (' + e.message + '), the committed files stand'); return; }
  const D = { inv: rows(t[0]), figs: rows(t[1]), ip: rows(t[2]), part: new Map(rows(t[3]).map(r => [r[0], r[1]])), colour: new Map(rows(t[4]).map(r => [r[0], r[1]])) };
  fs.mkdirSync(OUT, { recursive: true });
  need.forEach(s => { const I = inventory(s, D); if (!I) { console.log('lego-inventories: ' + s + ' not in Rebrickable'); return; }
    fs.writeFileSync(path.join(OUT, s + ".json"), text(I)); console.log('lego-inventories: ' + s + ' ' + I.parts.length + ' lines'); });
}
module.exports = { inventory, fields, text, io: { reads: ['data/lego-sets.json'], writes: ['data/lego/*.json'] } };
if (require.main === module) build(process.argv.includes('--all')).catch(e => { console.error(e); process.exit(1); });
