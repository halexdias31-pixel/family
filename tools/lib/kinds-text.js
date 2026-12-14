/* @family. — tools/lib/kinds-text.js THE KINDS ARE PART OF THE ONE SCHEMA (owner, 14 Dec, "One schema": kinds.json folded into
   data/settings/schema.json). The kinds' object is schema.json's last entry, `model`, kept exactly as it was written (its own layout, so a
   check's planted edit of its text still lands); every tool reads it here: `text` (as written), `json` (parsed), and `into` (a schema text
   with the model's text replaced: how a check plants a changed model). `read` is a path -> text function (default: the checkout). */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const FILE = 'data/settings/schema.json', HEAD = '\n "model": ';
const disk = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const span = t => { const i = t.lastIndexOf(HEAD), j = t.lastIndexOf('\n}'); if (i < 0 || j < i) throw new Error(FILE + ' has no model'); return [i + HEAD.length, j]; };
/* A CHECK PLANTS CHANGED KINDS UNDER THEIR OWN NAME (`PLANTED`, a key of its files map): a reader that holds them gives them first. */
const PLANTED = 'data/settings/kinds.json';
const text = read => { if (read) { let p = null; try { p = read(PLANTED); } catch (e) { p = null; } if (typeof p === 'string' && p) return p; }
  const t = (read || disk)(FILE), [a, b] = span(t); return t.slice(a, b) + '\n'; };
const json = read => JSON.parse(text(read));
const into = (schemaText, kindsText) => { const [a, b] = span(schemaText); return schemaText.slice(0, a) + String(kindsText).replace(/\n$/, '') + schemaText.slice(b); };
module.exports = { FILE, PLANTED, text, json, into };
