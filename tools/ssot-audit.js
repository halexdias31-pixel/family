#!/usr/bin/env node
/* @family. — tools/ssot-audit.js ONE FACT, ONE PLACE (standing orders: refactoring = organise + fewer sources of truth; track the count).
   Finds facts written in more than one place across data/settings/*.json, js/, backend/*.gs and tools/:
     list     — the same list of 3+ words (same set, any order) written twice;
     url      — the same address written twice;
     pattern  — the same regular expression written twice;
     text     — the same sentence (a string of 3+ words) written twice, or a words.json text written again in code;
     setting  — a value settings.json already holds, written again as a literal in code;
     logic    — one function written twice: two functions (js/, backend/, tools/ less its checks) whose bodies are the same once their own
                parameters and locals are renamed in order and every string and number is one mark (30 tokens or more); make it one shared
                function (js/shared-*.js for site and backend, tools/lib/ for the tools);
     word     — one text under two keys of data/settings/words.json, case, spacing and a closing stop aside (wordSame), or one key written
                twice in the file (JSON keeps the last silently); the second key belongs in `aliases`;
     data     — a value stated in two data files (data/settings/*.json): a name or sentence (12+ characters with a space), an address, or a
                list of 3+ words; one file is its source and the others name it by its id (owner, 9 Dec). Generated files (a top-level
                `generated`) and the big content banks (DATA_SKIP) are not sources.
   Generated regions (X:BEGIN … X:END) and one-off migrations (backend/access-job-*.gs) are not sources, so they are skipped.
   The count is the number of distinct duplicated facts; tools/checks/ssot-ratchet.js fails when it goes up past tools/ssot-ratchet.json.
   `node tools/ssot-audit.js` prints the count; `--write` also writes docs/ssot-report.md (build output, gitignored). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
/* Areas other agents are changing: their duplicates are reported, marked "held", and left for them. */
const HELD = [/^js\/store\.js$/, /^js\/sign\.js$/, /^backend\/(event|log|globals)/];
const SOURCE = f => (/^js\/[^/]+\.js$/.test(f) || /^backend\/[^/]+\.gs$/.test(f) && !/^backend\/access-job-/.test(f) || /^tools\/.+\.js$/.test(f) && !/^tools\/(fixtures|ssot-audit)/.test(f));
const DATA = f => /^data\/settings\/[^/]+\.json$/.test(f) && !DATA_SKIP.test(f);
const DATA_SKIP = /concepts|taxonomy|definitions|facts|qgen|english-words|question-|idea-places|laws|premises|oldest/;
/* A FUNCTION'S BODY, NORMALISED (logic): its own parameters and locals renamed V0, V1… in order of first naming, strings S, numbers N, no
   spaces; a body of 30 tokens or more counts. Returns [{ name, line, key }] for one file's text (comments and generated blocks already out). */
function bodies(t) {
  const out = [], re = /(?:function\s+([\w$]+)\s*\(([^)]*)\)\s*\{|(?:const|let|var)\s+([\w$]+)\s*=\s*(?:\(([^)]*)\)|([\w$]+))\s*=>\s*)/g; let m;
  while ((m = re.exec(t))) { const i = re.lastIndex; let body;
    if (t[i - 1] === '{' || t[i] === '{') { const s0 = t[i - 1] === '{' ? i - 1 : i; let d = 0, j = s0; for (; j < t.length; j++) { if (t[j] === '{') d++; else if (t[j] === '}') { d--; if (!d) break; } } body = t.slice(s0, j + 1); }
    else { let d = 0, j = i; for (; j < t.length; j++) { const c = t[j]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if ((c === ';' || c === ',' || c === '\n') && !d) break; } body = t.slice(i, j); }
    const params = (m[2] || m[4] || m[5] || '').split(',').map(x => x.trim().replace(/=.*$/, '')).filter(Boolean);
    let b = body.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g, 'S').replace(/\b\d+(\.\d+)?\b/g, 'N');
    const names = [...new Set(params.concat([...b.matchAll(/(?:const|let|var)\s+([\w$]+)/g)].map(x => x[1])))].filter(n => /^[\w$]+$/.test(n));
    names.forEach((n, k) => { b = b.replace(new RegExp('(?<![\\w$.])' + n.replace(/\$/g, '\\$') + '(?![\\w$])', 'g'), 'V' + k); });
    b = b.replace(/\s+/g, ''); if ((b.match(/[\w$]+|[^\w$]/g) || []).length >= 30) out.push({ name: m[1] || m[3], line: t.slice(0, m.index).split('\n').length, key: b }); }
  return out;
}
/* TWO WORDS.JSON TEXTS ARE ONE where only case, spacing or a closing full stop differs ("Answer" and "answer", "Title" and "title") */
const wordSame = v => String(v).toLowerCase().replace(/\s+/g, ' ').replace(/[\s.]+$/, '').trim();
const stripGen = t => t.replace(/([A-Z_]+):(BEGIN|start)[\s\S]*?\1:(END|end)/g, m => m.replace(/[^\n]/g, ''));
const stripComments = t => t.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
/* A SETTING'S KEY NAME (snake_case or camelCase, e.g. travel_fee, tutorPending) written in code is a lookup BY that key, a reference, not a
   second copy of a value; only values (an id, an address, a zone) count. */
const KEY_NAME = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$|^[a-z]+(?:[A-Z][a-z0-9]*)+$/;
const lineOf = (t, i) => t.slice(0, i).split('\n').length;
const STR = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\$]|\\.)*)`/g;

function audit(files) {
  const facts = new Map(); /* key -> {kind, show, at: Set('file:line')} */
  const add = (kind, key, show, f, line) => { const k = kind + '\u0000' + key; let x = facts.get(k);
    if (!x) facts.set(k, x = { kind, show, at: new Set(), files: new Set() }); x.at.add(f + ':' + line); x.files.add(f); };
  /* THE WORDS: settings.json `words` (tools/lib/words-file.js), or a planted text under their old path */
  const wordsText = files['data/settings/words.json'] || (() => { try { return JSON.stringify(JSON.parse(files['data/settings/settings.json']).words.value); } catch (e) { return null; } })();
  const words = (() => { try { return JSON.parse(wordsText || '{}').words || {}; } catch (e) { return {}; } })();
  const wordTexts = new Set(Object.values(words).filter(s => typeof s === 'string' && s.split(' ').length >= 3 && !/\{/.test(s)));
  const settings = (() => { try { return JSON.parse(files['data/settings/settings.json'] || '{}'); } catch (e) { return {}; } })();
  /* settings' own leaves: strings of 8+ characters that are not prose (an id, a URL, a pattern), and numbers that are not small or round. */
  const setVals = new Map();
  const walk = (v, p) => { if (/(^|\.)(_about|_[a-z]+|because|uses|unit|limits)$/.test(p) || /^settings\.(sources|choices|factWords|words)\b/.test(p)) return;
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, p + '.' + i));
    else if (v && typeof v === 'object') Object.keys(v).forEach(k => walk(v[k], p + '.' + k));
    else if (typeof v === 'string' && v.length >= 8 && !/\s/.test(v) && !/^[\w-]+(\/[\w.*-]+)+\.\w+$/.test(v) && !/^[a-z]+$/.test(v) && !KEY_NAME.test(v)) setVals.set('s:' + v, p);
    else if (typeof v === 'number' && Math.abs(v) >= 100 && !/^(?:[1-9]0+|1[05]0*|2[05]0*|360|365|1024|3600|86400)$/.test(String(Math.abs(v)))) setVals.set('n:' + v, p); };
  /* an entry gen fills from a fetched card (tools/lib/one-settings.js genFilled) is a copy of the world's data, never a source; every other entry is */
  const filled = require('./lib/one-settings.js').genFilled(settings);
  /* and a BUILD-ONLY entry (site: false, tools/checks/build-only.js: no page or backend reads it) is data for the build, never a setting the code could read instead */
  Object.keys(settings).filter(k => !filled.has(k) && !(settings[k] && settings[k].site === false)).forEach(k => walk(settings[k], 'settings.' + k));
  Object.keys(files).filter(SOURCE).sort().forEach(f => {
    const raw = stripComments(stripGen(files[f]));
    let m; STR.lastIndex = 0;
    while ((m = STR.exec(raw))) { const s = m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]; if (s == null) continue; const ln = lineOf(raw, m.index);
      if (/^https?:\/\/[\w.-]+\.[a-z]{2,}\/?[^\s{}$]*$/.test(s) && !/example\.(com|org)|localhost/.test(s)) add('url', s.replace(/\/$/, ''), s, f, ln);
      else if (wordTexts.has(s)) add('text', s, s, f, ln), add('text', s, s, 'data/settings/words.json', 0);
      else if (s.length >= 20 && s.split(' ').length >= 4 && /^[A-Z][a-z]/.test(s) && !/[{}<>=;()]/.test(s)) add('text', s, s, f, ln);
      if (setVals.has('s:' + s)) add('setting', 's:' + s, s + '  (' + setVals.get('s:' + s) + ')', f, ln); }
    /* lists: [ 'a', 'b', 'c' ] of plain words */
    const LIST = /\[\s*((?:(['"])[\w .-]{1,30}\2\s*,\s*){2,}(['"])[\w .-]{1,30}\3)\s*,?\s*\]/g;
    while ((m = LIST.exec(raw))) { const items = m[1].split(',').map(x => x.trim().slice(1, -1)); if (new Set(items).size < 3) continue;
      add('list', items.slice().sort().join('|'), '[' + items.join(', ') + ']', f, lineOf(raw, m.index)); }
    /* patterns: /…/ literals of 12+ characters after ( , = : ! & | ? return */
    const RE = /(?:^|[(,=:!&|?;{]|return)\s*\/((?![*/])(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+)\/[gimsuy]*/gm;
    while ((m = RE.exec(raw))) if (m[1].length >= 12) add('pattern', m[1], '/' + m[1] + '/', f, lineOf(raw, m.index));
    /* numbers settings hold */
    const NUM = /(?<![\w.$'"-])(\d+(?:\.\d+)?)(?![\w.'"])/g;
    while ((m = NUM.exec(raw))) if (setVals.has('n:' + m[1])) add('setting', 'n:' + m[1], m[1] + '  (' + setVals.get('n:' + m[1]) + ')', f, lineOf(raw, m.index));
  });
  /* logic: one function body in two places */
  Object.keys(files).filter(f => SOURCE(f) && !/^tools\/checks\//.test(f)).sort().forEach(f => bodies(stripComments(stripGen(files[f]))).forEach(x => add('logic', x.key, x.name + '()', f, x.line)));
  /* word: words.json's texts, and its keys, each once */
  { const W = wordsText; if (W) { let j = {}; try { j = JSON.parse(W); } catch (e) { j = {}; }
    Object.entries(j.words || {}).forEach(([k, v]) => { if (typeof v === 'string' && v.trim()) add('word', 'T:' + wordSame(v), v + '  (' + k + ')', 'data/settings/words.json', k); });
    const keys = {}; (W.match(/^  "[^"]+":/gm) || []).forEach(m => { keys[m] = (keys[m] || 0) + 1; });
    Object.keys(keys).filter(k => keys[k] > 1).forEach(k => { for (let i = 0; i < keys[k]; i++) add('word', 'K:' + k, 'key written twice ' + k.trim(), 'data/settings/words.json', 'twice' + i); }); } }
  /* data: each data file's leaves; a fact is one stated in two files */
  Object.keys(files).filter(DATA).sort().forEach(f => { let j; try { j = JSON.parse(files[f]); } catch (e) { return; } if (!j || j.generated || /^GENERATED\b/.test(j._about || '')) return; /* a generated file (its _about says so) is a copy, never a source */
    /* an entry's own `_generated` (the parts of its value a tool writes from outside) are copies, as a file's are */
    const own = f === 'data/settings/settings.json' ? [].concat(...Object.keys(j).map(k => ((j[k] || {})._generated === true ? [k + '.value'] : [].concat((j[k] || {})._generated || []).map(g => k + '.value.' + g)))) : [];
    const gen = [].concat(j._generated || [], own, f === 'data/settings/settings.json' ? [...require('./lib/one-settings.js').genFilled(j)] : []).map(k => '.' + k); /* a file's parts a tool writes from outside (its `_generated`) are copies, never sources */
    /* the one settings file is many entries, each once a file of its own: a fact stated in two entries is stated twice */
    const at = p => (f === 'data/settings/settings.json' ? f + '#' + p.split('.')[1] : f);
    /* a rule's `any` / `none` are patterns that match a text (curriculumRules), never the text stated again */
    const walk = (v, p) => { if (/(^|\.)(_about|because|_[a-z]+)$/.test(p) || /\.(any|none)$/.test(p) || gen.some(g => p === g || p.startsWith(g + '.'))) return;
      if (Array.isArray(v)) { if (v.length >= 3 && v.every(x => typeof x === 'string' && x.length <= 40) && new Set(v).size >= 3) add('data', 'L:' + [...new Set(v)].sort().join('|'), '[' + v.join(', ') + ']', at(p), p); v.forEach((x, i) => walk(x, p + '.' + i)); }
      else if (v && typeof v === 'object') Object.keys(v).forEach(k => walk(v[k], p + '.' + k));
      else if (typeof v === 'string' && v.length >= 12 && (/ /.test(v) || /^https?:/.test(v))) add('data', 'S:' + v, v, at(p), p); };
    walk(j, ''); });
  const out = [];
  facts.forEach(x => { if (x.kind === 'data' && x.files.size < 2) return; if ((x.kind === 'word' || x.kind === 'logic') && x.at.size < 2) return; const n = x.at.size, need = x.kind === 'setting' || x.kind === 'text' && x.files.has('data/settings/words.json') ? 1 : 2;
    if (n < need) return; if (x.kind === 'setting' && n < 1) return;
    const held = [...x.files].some(f => HELD.some(r => r.test(f)));
    out.push({ kind: x.kind, show: x.show, at: [...x.at], held, score: n * Math.min(80, x.show.length) }); });
  out.sort((a, b) => b.score - a.score || (a.show < b.show ? -1 : 1));
  return out;
}

function trackedFiles() {
  const list = require('child_process').execSync('git ls-files js backend tools data/settings', { cwd: ROOT }).toString().split('\n')
    .filter(f => f && (SOURCE(f) || DATA(f)) && fs.existsSync(path.join(ROOT, f)));
  const o = {}; list.forEach(f => { o[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
  return o;
}

function report(found) {
  const by = k => found.filter(x => x.kind === k).length;
  const L = ['# One fact, one place — duplicate facts', '', 'Generated by `node tools/ssot-audit.js --write`; never edit. The ratchet is tools/ssot-ratchet.json.', '',
    '**' + found.length + ' duplicate facts** — ' + ['list', 'url', 'pattern', 'text', 'setting', 'data', 'word', 'logic'].map(k => by(k) + ' ' + k).join(', ') + '. Held (another agent\'s area): ' + found.filter(x => x.held).length + '.', '',
    '| # | kind | fact | places |', '|---|---|---|---|'];
  found.forEach((x, i) => L.push('| ' + (i + 1) + ' | ' + x.kind + (x.held ? ' (held)' : '') + ' | `' + x.show.slice(0, 90).replace(/\|/g, '\\|').replace(/`/g, "'") + '` | ' + x.at.slice(0, 6).join(', ') + (x.at.length > 6 ? ' +' + (x.at.length - 6) : '') + ' |'));
  return L.join('\n') + '\n';
}

module.exports = { audit, trackedFiles, stripGen, stripComments, wordSame };
if (require.main === module) {
  const found = audit(trackedFiles());
  if (process.argv.includes('--write')) fs.writeFileSync(path.join(ROOT, 'docs/ssot-report.md'), report(found));
  if (process.argv.includes('--list')) found.slice(0, +process.argv[process.argv.indexOf('--list') + 1] || 40).forEach((x, i) => console.log((i + 1) + '. ' + x.kind + (x.held ? '*' : '') + ' ' + x.show.slice(0, 100) + '  @ ' + x.at.join(' ')));
  console.log('ssot: ' + found.length + ' duplicate facts');
}
