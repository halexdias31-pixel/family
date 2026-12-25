#!/usr/bin/env node
/* @family. — tools/room-icons.js THE ROOM'S PICTURES, FROM ONE SOURCE (owner, 25 Dec: "use pictures: a standard printer for a printer, a standard
   computer for a computer"). Run by hand, once per source version: node tools/room-icons.js <openmoji package dir> <emojibase-data package dir>
   (npm pack openmoji@17.0.0 emojibase-data@18.0.0). Writes data/room-icons/: index.json (each OpenMoji picture of a thing: its hexcode, the
   source's own English annotation and tags, and Unicode CLDR's Portuguese label and tags from emojibase-data, joined by hexcode) and one
   black-and-white picture per picture, <hexcode>.json: the inside of OpenMoji's black SVG (72 x 72) as one JSON string (read through
   the one loader get_), colour made currentColor, whitespace and ids removed. Only the groups of things
   (objects, activities, travel and places, animals and nature, food and drink, OpenMoji's extras): no faces, people, symbols or flags. No
   hand-typed name→picture table: js/view.js roomIconFind_ picks from these words. Licences: OpenMoji CC BY-SA 4.0; CLDR data Unicode licence
   (data/room-icons/LICENSE.md). */
'use strict';
const fs = require('fs'), path = require('path');
const [om, eb] = process.argv.slice(2);
if (!om || !eb) { console.error('usage: node tools/room-icons.js <openmoji dir> <emojibase-data dir>'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'data', 'room-icons'), GROUPS = ['objects', 'activities', 'travel-places', 'animals-nature', 'food-drink', 'extras-openmoji', 'extras-unicode'];
const key = h => h.toUpperCase().replace(/-FE0F/g, '');
const pt = {}; JSON.parse(fs.readFileSync(path.join(eb, 'pt', 'data.json'), 'utf8')).forEach(e => { pt[key(e.hexcode)] = e; });
const omv = JSON.parse(fs.readFileSync(path.join(om, 'package.json'), 'utf8')).version, ebv = JSON.parse(fs.readFileSync(path.join(eb, 'package.json'), 'utf8')).version;
const rows = JSON.parse(fs.readFileSync(path.join(om, 'data', 'openmoji.json'), 'utf8')).filter(e => GROUPS.includes(e.group) && !e.skintone && !/flag/i.test(e.subgroups || ''));
fs.readdirSync(OUT).filter(f => /\.(svg|json)$/.test(f) && f !== 'index.json').forEach(f => fs.unlinkSync(path.join(OUT, f)));
const icons = []; let viewBox = '';
rows.forEach(e => { const f = path.join(om, 'black', 'svg', e.hexcode + '.svg'); if (!fs.existsSync(f)) return;
  const raw = fs.readFileSync(f, 'utf8'), vb = (/viewBox="([^"]+)"/.exec(raw) || [])[1]; if (viewBox && vb !== viewBox) throw new Error(e.hexcode + ': another viewBox ' + vb); viewBox = vb;
  const svg = raw.replace(/<\?xml[^>]*>/, '').replace(/\s+id="[^"]*"/g, '').replace(/#000000|#000\b/gi, 'currentColor').replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  fs.writeFileSync(path.join(OUT, e.hexcode + '.json'), JSON.stringify(svg));
  const p = pt[key(e.hexcode)] || {};
  icons.push([e.hexcode, e.annotation, String(e.tags || ''), p.label || '', (p.tags || []).join(', ')]); });
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ say: 'THE ROOM\'S PICTURES (tools/room-icons.js): [hexcode, OpenMoji annotation, OpenMoji tags, CLDR pt label, CLDR pt tags]; each picture is data/room-icons/<hexcode>.json (the inside of a 72 x 72 SVG)', source: 'OpenMoji ' + omv + ' (CC BY-SA 4.0); emojibase-data ' + ebv + ' pt (Unicode CLDR)', viewBox, icons }).replace(/\],\[/g, '],\n['));
console.log('room-icons: ' + icons.length + ' pictures');
