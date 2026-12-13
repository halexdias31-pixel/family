/* @family. — tools/lib/concept-name.js A CONCEPT'S NAME, DERIVED (owner 30 Nov): the term for what the concept is about.
   - a premise: its own name as written, the words before its colon;
   - an idea: its name as the cards give it;
   - a statement: the head noun phrase it is about, the object of its main verb, read by a part-of-speech parser (compromise): the leading
     verbs are skipped, then the noun phrase is taken; a container noun ("problems involving …", "the concepts and vocabulary of …") hands on
     to the phrase it holds. Title-cased first letter.
   `ok(name)` is the check: a noun phrase (it ends on a noun) of dictionary words (an-array-of-english-words), so no fragment passes. */
'use strict';
const NOT_WORD_CH = /[^A-Za-z0-9'-]/g, NOT_PHRASE_CH = /[^A-Za-z0-9' -]/g;
const THE_THEIR_RE = /^(the|a|an|their|its)\s+/i; /* said once (tools/ssot-audit.js) */
const nlp = require('compromise');
const DICT = new Set(require('an-array-of-english-words'));
/* nouns that only hold another phrase: "problems involving X", "the language of X" */
const HOLDER = new Set('answer answers question questions value values idea ideas problem problems concept concepts vocabulary language terms term notation notations range variety ways way kinds types type use uses context contexts situations methods method strategies knowledge understanding'.split(' '));
const LINK = new Set('of involving with including for about on'.split(' '));
const DROP = new Set('a an the their its his her simple given appropriate different suitable standard all any some each other'.split(' '));

const clean = t => String(t).replace(/\bper cent\b/gi, 'percent').replace(/(\w)\/(\w)/g, '$1 or $2').replace(/\b([1-4])-D\b/g, '$1D').replace(new RegExp(require('./site-re.js')('js/core-price.js', 'PAREN_ASIDE_RE').source, 'g'), ',').replace(/\s*\[[^\]]*\]/g, ',').replace(/,(\s*,)+/g, ',').replace(/[‘’“”]/g, "'").replace(/\s+/g, ' ').trim();

function termsOf(text) {
  const out = [];
  nlp(text).json().forEach(s => s.terms.forEach(t => out.push({ w: t.text, n: t.normal, tags: new Set(t.tags), post: t.post || '' })));
  return out;
}
const DIM = w => /^\dD$/i.test(w);
const isNounish = t => t.tags.has('Noun') || t.tags.has('Adjective') || DIM(t.w) || t.tags.has('Value') && !/\d/.test(t.w);

/* the phrase from term i: nouns and adjectives, joined by a bare 'and', up to the first other word or punctuation */
function phraseAt(T, i, COMMAND) {
  const p = [];
  for (; i < T.length; i++) {
    const t = T[i];
    if (DROP.has(t.n) && !p.length) continue;
    if (!p.length && (t.tags.has('Gerund') || t.tags.has('Verb') && /ing$/.test(t.n)) && T[i + 1] && isNounish(T[i + 1])) continue;
    if (t.tags.has('Pronoun')) break;
    if (t.n === 'and' && p.length && T[i + 1] && isNounish(T[i + 1]) && !(COMMAND && COMMAND.has(T[i + 1].n))) { p.push(t); continue; }
    if (!isNounish(t) || /\d/.test(t.w) && !DIM(t.w)) break;
    p.push(t);
    /* a list "a, b and c" runs on through its commas; any other punctuation ends the phrase */
    if (/[;:.]/.test(t.post)) break;
    if (/,/.test(t.post)) { const r = T.slice(i + 1); const j = r.findIndex(x => !isNounish(x) && x.n !== 'and' || /[;:.]/.test(x.post)); const seg = j < 0 ? r : r.slice(0, j + 1); if (!seg.some(x => x.n === 'and') || !T[i + 1] || !isNounish(T[i + 1]) || COMMAND && COMMAND.has(T[i + 1].n)) break; }
  }
  const headish = t => t.tags.has('Noun') || t.tags.has('Value') && !/\d/.test(t.w);
  while (p.length && !headish(p[p.length - 1])) p.pop();
  return { p, next: i };
}

function fromStatement(text, COMMAND) {
  let T = termsOf(clean(text));
  /* no noun anywhere: the statement is a bare phrase ("time [for example …]"), read as a noun */
  if (!T.some(t => t.tags.has('Noun'))) T = termsOf('the ' + clean(text).replace(/[:;,.]+$/, ''));
  let i = 0;
  const verbish = t => t.tags.has('Verb') || t.tags.has('Adverb') || t.tags.has('Modal') || t.n === 'and' || t.n === 'to' || (COMMAND && COMMAND.has(t.n));
  /* the main verb group: verbs, adverbs, 'and', commas, 'to' */
  while (i < T.length && verbish(T[i])) i++;
  if (!T.slice(i).some(t => t.tags.has('Noun'))) i = 0;
  for (let guard = 0; guard < 30 && i < T.length; guard++) {
    while (i < T.length && (LINK.has(T[i].n) || DROP.has(T[i].n) || T[i].tags.has('Preposition'))) i++;
    const { p, next } = phraseAt(T, i, COMMAND);
    if (!p.length) { i++; continue; }
    const head = p[p.length - 1].n;
    /* a lone word the statement uses as an adjective ("analogue and digital clocks") is no name: read on */
    if (p.length === 1 && T[next] && T[next].n === 'and' && T[next + 1] && !T[next + 1].tags.has('Noun')) {
      /* "analogue and digital … clocks": the coordinated modifiers and the noun they share */
      let j = next + 1; const mods = [p[0].w, 'and']; while (j < T.length && !T[j].tags.has('Noun')) { if (!/\d/.test(T[j].w) && isNounish(T[j])) mods.push(T[j].w); j++; }
      if (T[j]) return mods.concat(T[j].w).map(w => w.replace(/[^A-Za-z'-]/g, '')).filter(Boolean).join(' ');
    }
    if (p.every(t => HOLDER.has(t.n) || t.n === 'and' || t.tags.has('Adjective')) || HOLDER.has(head) && p.length === 1) { i = next; continue; }
    let words = p.map((t, j) => t.w.replace(NOT_WORD_CH, '') + (j < p.length - 1 && /,/.test(t.post) ? ',' : '')).filter(Boolean);
    /* "X of Y": the of-phrase belongs to the name (properties of shapes, number of seconds) */
    if (T[next] && T[next].n === 'of' && !/[,;:.]/.test(p[p.length - 1].post)) { const q = phraseAt(T, next + 1, COMMAND).p; const qw = q.map((t, j) => t.w.replace(NOT_WORD_CH, '') + (j < q.length - 1 && /,/.test(t.post) ? ',' : '')).filter(Boolean); if (qw.length) words = words.concat('of', qw); }
    /* the source's own hyphens back (one-digit, multi-step) */
    const src = clean(text).toLowerCase();
    /* a leading verb in -ing ("knowing percentage …") is the statement's action, not its object */
    while (words.length > 1 && /ing$/i.test(words[0]) && nlp(words[0]).has('#Verb')) words.shift();
    let out = words.join(' '); for (let k = 0; k < 4; k++) out = out.replace(/(\S+) (?=(\S+))/g, (m, a, b) => src.includes((a + '-' + b).toLowerCase()) ? a + '-' : m);
    return out;
  }
  return '';
}

const cap = s => s.replace(/^./, x => x.toUpperCase()).replace(/\b(\d)d\b/g, '$1D');
function nameOf(c, COMMAND) {
  if (c.from === 'premise') return cap(String(c.name).split(':')[0].trim());
  /* an idea's name without its trailing manner clause (", with worked examples") */
  const idea = String(c.name).replace(/,?\s+with (worked )?examples?$/i, '').trim();
  if (c.from === 'idea' && ok(idea, true)) return idea;
  for (const K of [COMMAND, null]) { const n = cap(fromStatement(c.name, K).toLowerCase().replace(/,\s*/g, ', ')); if (ok(n)) return n; }
  /* the object phrase failed the check (a pronoun, a misprint in the source): the statement's first noun phrase that passes */
  const alt = nlp(clean(c.name)).nouns().out('array').map(x => cap(x.replace(THE_THEIR_RE, '').replace(NOT_PHRASE_CH, ' ').replace(/(\s+\S{1,2})+\s*$/, '').replace(/\s+/g, ' ').trim().toLowerCase()).replace(/^(\w+ )*?(\w+) of /, (m, a, h) => HOLDER.has(h) ? '' : m)).find(x => ok(x) && !(COMMAND && COMMAND.has(x.toLowerCase())) && !x.toLowerCase().split(' ').every(w => HOLDER.has(w)));
  return alt || '';
}

/* THE DOCUMENTS' COMMAND WORDS: every word of the verb run that opens a statement ("recognise, find, name and write …"), read over all
   statements: a word that opens some statement is a command there, so never a name's term at the start of another. */
let CMD = new Set();
function commands(texts) {
  const C = new Set(); CMD = C;
  texts.forEach(t => {
    const w = String(t).toLowerCase().split(/\s+/);
    /* a statement that is a bare noun phrase with its examples ("time [for example …]", "time (hours …)") opens with no command */
    if (/^[\[(]/.test(w[1] || '')) return;
    /* the opening list "a, b, c and d": its words up to the one after the first 'and' */
    for (let i = 0; i < w.length; i++) {
      const x = w[i].replace(/[^a-z]/g, ''); if (!x) break;
      /* a statement that is itself a noun phrase ("time [for example …]") opens with no command */
      if (i === 0 && !/,$/.test(w[0]) && w[1] !== 'and' && !nlp(clean(t)).terms().first().has('#Verb')) break;
      if (x === 'and') { const y = (w[i + 1] || '').replace(/[^a-z]/g, ''); if (y) C.add(y); break; }
      C.add(x);
      if (!/,$/.test(w[i]) && (w[i + 1] || '') !== 'and') break;
    }
  });
  return C;
}

/* THE CHECK: a noun phrase of dictionary words. Prefixes of a hyphened word (multi-digit, non-unit) are the dictionary's bound forms. */
const PREFIX = new Set('multi non semi sub co re pre anti inter'.split(' '));
function ok(name, given) {
  if (!name) return false;
  const words = String(name).toLowerCase().replace(/[&,:;()]/g, ' ').split(/[\s/-]+/).filter(w => w && !/^\d+$/.test(w) && !/^[a-z]$/.test(w));
  const known = w => DICT.has(w) || DICT.has(w.replace(/'s?$/, '')) || /^[1-4]d$/.test(w) || PREFIX.has(w);
  const proper = new Set(nlp(String(name)).match('#ProperNoun').out('array').join(' ').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).map(w => w.replace(/'s?$/, '')));
  /* a possessive name (Pythagoras' theorem) is a proper noun */
  String(name).split(/\s+/).forEach(w => { if (/^[A-Z][a-z]+'s?$/.test(w)) proper.add(w.toLowerCase().replace(/'s?$/, '')); });
  if (!words.every(w => known(w) || proper.has(w.replace(/'s?$/, '')))) return false;
  /* no stray letters (ab, mx) and no lone function word or command (above, compare) */
  if (words.some(w => /^[a-z]{1,2}$/.test(w) && !['of', 'to', 'in', 'on', 'by', 'or', 'an', 'as'].includes(w))) return false;
  /* a derived one-word name must read as a noun on its own (not "above"), and not be a command word ("compare"); a given name (a premise's, an idea's) is exempt from the command rule */
  if (!given && words.length === 1 && (nlp(words[0]).has('#Preposition') || nlp(words[0]).has('#Adjective') || CMD.has(words[0]))) return false;
  const T = termsOf(name), last = T[T.length - 1];
  if (!last || ['Pronoun', 'Preposition', 'Determiner', 'Conjunction'].some(x => last.tags.has(x))) return false;
  if (last.tags.has('Gerund')) return true;
  /* it ends on a noun: the last word, read as the head of the phrase, is a noun */
  return nlp('the ' + last.normal).has('#Noun') || last.tags.has('Noun');
}

/* THE NEXT DISTINGUISHING NOUN: the statement's first noun phrase (after its name) that passes the check and is not in `taken`. */
function nextNoun(c, name, taken, COMMAND) {
  const have = new Set(name.toLowerCase().split(/\s+/));
  return nlp(clean(c.name)).nouns().out('array').map(x => x.replace(THE_THEIR_RE, '').replace(NOT_PHRASE_CH, ' ').replace(/\s+/g, ' ').trim().toLowerCase())
    .map(x => { const w = x.split(' '); while (w.length && COMMAND && (COMMAND.has(w[0]) || w[0] === 'and')) w.shift(); return w.join(' '); })
    .filter(x => x && ok(x) && !x.split(' ').every(w => have.has(w)) && !taken.has(x)).sort((a, b) => a.split(' ').length - b.split(' ').length)[0] || '';
}

module.exports = { nameOf, fromStatement, ok, commands, nextNoun };
