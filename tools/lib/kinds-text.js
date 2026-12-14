/* @family. — tools/lib/kinds-text.js THE KINDS ARE PART OF THE ONE SCHEMA (owner, 14 Dec, "One schema": kinds.json folded into
   data/settings/schema.json). The kinds' sections (hooks, shape, derive, parts, actions, details, activities, cells, stored, ledger, site,
   tagSet, qengine, posts...) are schema.json's own top-level entries, each under its own name; the schema's own vocabulary (OWN) is the rest.
   The kinds by kind that are not yet the schema's (answer, and each kind's `find`) stay in `model.kinds`, since a schema kind is one the Finder
   and the audience rules see. Every tool reads the kinds' object here: `text` (as written, each section's own layout, so a check's planted
   edit of its text still lands) and `json` (parsed). `read` is a path -> text function (default: the checkout). */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const FILE = 'data/settings/schema.json', PLANTED = 'data/settings/kinds.json';
/* THE SCHEMA'S OWN ENTRIES (tools/lib/schema.js reads them): every other top-level entry is a section of the kinds' object. */
const OWN = new Set(['_about', 'version', '_changes', 'types', 'lists', 'ids', 'kinds', 'can', 'sees', 'labels', 'extract']);
const disk = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
/* the top-level entries of a JSON object's text: [{ key, a, b }] with t.slice(a, b) its value as written */
function entries(t, from) {
  const out = []; let i = t.indexOf('{', from || 0) + 1, depth = 0, key = null, a = -1, lead = i, ks = -1;
  for (; i < t.length; i++) { const c = t[i];
    if (c === '"') { let j = i + 1; while (t[j] !== '"') j += t[j] === '\\' ? 2 : 1;
      if (depth === 0 && key === null) { ks = i; key = JSON.parse(t.slice(i, j + 1)); let k = j + 1; while (t[k] !== ':') k++; k++; while (/\s/.test(t[k])) k++; a = k; i = k - 1; } else i = j; continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { if (depth === 0) { if (key !== null) out.push({ key, a, ks, b: trimEnd(t, i), lead: t.slice(lead, ks) }); out.tail = t.slice(trimEnd(t, i), i); return out; } depth--; }
    else if (c === ',' && depth === 0 && key !== null) { out.push({ key, a, ks, b: trimEnd(t, i), lead: t.slice(lead, ks) }); key = null; lead = i + 1; }
  }
  return out;
}
const trimEnd = (t, i) => { while (/\s/.test(t[i - 1])) i--; return i; };
const text = read => { if (read) { let p = null; try { p = read(PLANTED); } catch (e) { p = null; } if (typeof p === 'string' && p) return p; }
  const t = (read || disk)(FILE), parts = [];
  entries(t).filter(e => !OWN.has(e.key)).forEach(e => { if (e.key === 'model') entries(t, e.a).forEach(m => parts.push(m.lead + t.slice(m.ks, m.b)));
    else parts.push(e.lead + t.slice(e.ks, e.b)); });
  return '{' + parts.join(',') + '\n}\n'; };
const json = read => JSON.parse(text(read));
module.exports = { FILE, PLANTED, OWN, text, json, entries };
