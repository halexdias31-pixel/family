/* @family. — tools/checks/pt-no-english.js NO ENGLISH ON A pt-BR SCREEN (pt-BR walk, 26 Dec: a Finder card's chips said "of 3", Answer ›
   Edexcel offered "Reino Unido" beside "United Kingdom", and site-made cards were headed "Chess", "Calculator", "LEGO verifier"): the built
   site, on a phone whose language is pt-BR, walked through Task, Task › Any › Use, Task › Any › Answer › a maker, Task › Made by me and
   Person › Made by me; no text on screen (nor an aria-label, placeholder or title) is the English text of a word key whose pt-BR differs,
   nor an English "of N". Records' own words (a book's title, a paper's question) are theirs and not counted. The two sources fixed: a
   value the build counted in English (tools/learn-paths.js: a facet whose words change with the language moves) and a heading that is one
   of the site's words (js/view.js cardFace_ through sayWords_, which also reads the words file's whole texts). Planted: the heading said
   as stored; text_ reading English whatever the phone. because: word:reads */
'use strict';
const STEPS = [[], ['Tarefa'], ['Tarefa', 'Qualquer', 'Usar'], ['Tarefa', 'Qualquer', 'Responder', 'Edexcel'], ['Tarefa', 'Feito por mim'], ['Pessoa', 'Feito por mim']];
const PLANTS = {
  head: t => t.replace("? '' : sayWords_(x[h]))", "? '' : (x[h]))"),
  text: t => t.replace("const L = lang_() !== 'en' && WORDS_LANG[langAt_];", 'const L = false;'),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = [];
  for (const steps of STEPS) {
    const pg = await SB.open({ as: 'admin', region: 'pt-BR', ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 90000, js: PLANTS[plant] });
    try {
      for (const t of steps) { await pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(b => b.textContent.trim() === t); if (b) b.click(); }, t); await SB.settled(pg).catch(e => { throw new Error((steps.join(' › ') || 'home') + ', at ' + t + ': ' + e.message); }); }
      out.push([steps.join(' › ') || 'home', await pg.evaluate(() => { const o = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { const v = n.nodeValue.trim(); if (v && !n.parentElement.closest('script,style')) o.push(v); }
        document.querySelectorAll('[aria-label],[placeholder],[title]').forEach(e => ['aria-label', 'placeholder', 'title'].forEach(a => e.getAttribute(a) && o.push(e.getAttribute(a))));
        return [...new Set(o)]; })]);
    } finally { await pg.close(); }
  }
  SB.closeAll && SB.closeAll(); return out;
}
function faults(plant) {
  const S = require('../lib/words-file.js').of(), en = S.words || {}, pt = (S.translations || {})['pt-BR'] || {};
  const norm = s => String(s).replace(/\{[^}]*\}/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const E = new Set(Object.keys(en).filter(k => typeof en[k] === 'string' && typeof pt[k] === 'string' && norm(pt[k]) !== norm(en[k]) && /[a-z]{2}/.test(norm(en[k]))).map(k => norm(en[k])));
  const g = require('../lib/site-browser.js').pages(__filename, ['', 'head', 'text'].map(p => ({ plant: p })))[['', 'head', 'text'].indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const bad = [];
  g.forEach(([at, texts]) => texts.forEach(v => { if (E.has(norm(v)) || /(^|\s)of \d+$/.test(v)) bad.push(at + ': "' + v.slice(0, 80) + '" is English on a pt-BR screen'); }));
  return bad;
}
module.exports = { fail: 'English words on a pt-BR screen', pass: 'a pt-BR screen says no English word of the site',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a site-made heading said as stored', p: 'head' }, { what: 'text_ reading English whatever the phone', p: 'text' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
