/* @family. — tools/checks/lang-grammar.js A LANGUAGE'S GRAMMAR STEPS ARE ITS OWN (owner, 31 Dec: no claim carried over from English — a silent
   final e, an -ing ending — into Portuguese or Spanish). For every row of settings.json readingLanguages, every grammar step (a `concept` node)
   its web holds is born only where that language's own questions ask its kinds, and every word its claim gives as an example (in brackets)
   is a word of that language's records; and the row's own words hold no English grammar claim (rd-c-*: those are English's, shown in
   another language only as a translation of the English web). Another language's grammar steps are its own (tools/lib/english-derive.js grammarSteps:
   the article, the plural, the person, from its UD treebank); each must pass this. Planted: English's split-vowel step put into a language's web; an English
   grammar claim put into a row's words. because: owner */
'use strict';
function run(read, tracked, plant) {
  const S = JSON.parse(read('data/settings/settings.json')), rows = S.readingLanguages.value, out = [], LE = require('../lib/lang-engine.js');
  const EN = require('../lib/english-derive.js'), CON = EN.CONCEPTS;
  /* A STEP OFF THE SITE STILL CHECKED (1 Jan: the indirect object step waits for texts that bring its recipients): for a language whose
     grammar file holds a step its web does not yet ask, the same engine over a fixture of that file, its pairs every verb and noun the reader
     can read (the commonest few), so the step is born here and its rules and breaks still run */
  const fs = require('fs'), path = require('path'), os = require('os'), ROOT = path.join(__dirname, '..', '..');
  /* (built once per grammar file as it reads: every plant's run reuses the fixture's web) */
  const FK = Object.keys(rows).map(c => rows[c].grammar && tracked.includes(rows[c].grammar) ? read(rows[c].grammar).length + ':' + require('crypto').createHash('sha256').update(read(rows[c].grammar)).digest('hex') : '').join('|');
  if (!run.fix || run.fix.key !== FK) { const FIX = []; run.fix = { key: FK, FIX };
  Object.entries(rows).filter(([, r]) => r.grammar && tracked.includes(r.grammar)).forEach(([c, r]) => { const G = JSON.parse(read(r.grammar)), D = LE.engine(c), W = D.web();
    if (!G.indirect || W.nodes.some(n => /\.g-indirect$/.test(n.id))) return;
    const L = W.wordLevels || {}, rd = w => L[w] != null, FQ = G.freq || {}, few = Object.keys(G.indirect.forms || {}).length + 1;   /* (one more pair than there are numbers: each number asked, and a pair beside) */
    const vs = Object.keys(G.verbs || {}).filter(v => Object.keys(G.pronouns || {}).some(p => rd(G.verbs[v][p]) && rd(G.pronouns[p]))).sort((a, b) => (FQ[b] || 0) - (FQ[a] || 0)).slice(0, few);
    const ns = Object.keys(G.nouns || {}).filter(w => rd(w) && rd(G.nouns[w].plural) && (D.rec(w) || {}).noun).sort((a, b) => (FQ[b] || 0) - (FQ[a] || 0)).slice(0, few);
    const F = Object.assign({}, G, { indirect: { forms: G.indirect.forms, verbs: Object.fromEntries(vs.map(v => [v, Object.fromEntries(ns.map(w => [w, 1]))])), beings: Object.fromEntries(ns.map(w => [w, w])) } });
    const file = path.join(os.tmpdir(), 'lang-grammar-fixture-' + c + '-' + process.pid + '.json'); fs.writeFileSync(file, JSON.stringify(F));
    const FD = LE.engine(c, path.relative(ROOT, file)); FD.web(); fs.unlinkSync(file);
    FIX.push([c + ' (fixture)', Object.assign({}, r, { $G: F, $D: FD })]); }); }
  const FIX = run.fix.FIX;
  Object.entries(rows).concat(FIX).forEach(([c, r], idx) => {
    const words = Object.assign({}, r.words || {}); if (plant && plant.p === 'word' && idx === 0) words['rd-c-split-claim'] = 'A vowel, a consonant and a final e (cake).';
    Object.keys(words).filter(k => /^rd-c-/.test(k)).forEach(k => out.push(c + ': its row\'s words hold the English grammar claim ' + k));
    const D = r.$D || LE.engine(c), W = D.web(), nodes = W.nodes.slice(), T = Object.assign({}, W.templates), kinds = new Set(W.questions.map(q => q.kind));
    if (plant && plant.p === 'split' && idx === 0) { nodes.push({ id: r.stem + 'c-split', rule: 'concept', def: S.words.value.words['rd-c-split-claim'] }); T[r.stem + 'c-split'] = []; }
    /* a word of the language: its dictionary records, or a form its own treebank counts (the row's grammar file) */
    /* A VERB IS THE TREEBANK'S: the persons read from the recorded conjugation (grammar `filled`) are fewer than half of its persons, and only
       where the record is cited with its sha256 */
    const G0 = r.$G || (r.grammar && tracked.includes(r.grammar) ? JSON.parse(read(r.grammar)) : {}), filled = Object.assign({}, G0.filled || {}), np = Object.keys(G0.pronouns || {}).length;
    /* A REFLEXIVE STEP WHEREVER ITS WORDS CAN BE READ (owner, 1 Jan: Portuguese reflexives, "eu me sinto"): a verb the treebanks show reflexive
       in two persons of different pronouns, each form and pronoun with its pronunciation, and the language has no reflexive step: a fault */
    { const Gr = D.grammarData() || {}, RXp = Gr.reflexives || {}, sd = w => !!(w && (D.rec(w) || {}).sounds);
      const can = Object.keys(Gr.reflexive || {}).some(v => new Set(Object.keys(Gr.reflexive[v]).filter(pn => sd(((Gr.verbs || {})[v] || {})[pn]) && sd(RXp[pn]) && sd((Gr.pronouns || {})[pn])).map(pn => RXp[pn])).size > 1);
      const has = nodes.some(n => /\.g-reflexive$/.test(n.id) && !(plant && plant.p === 'noreflstep'));
      if (can && !has) out.push(c + ': a reflexive verb whose forms and pronouns are all read (grammar `reflexive`), yet no reflexive step'); }
    if (plant && plant.p === 'guess' && idx === 0) { const v = Object.keys(G0.verbs || {})[0]; if (v) filled[v] = Object.keys(G0.pronouns); }
    Object.entries(G0.filledPast || {}).forEach(([v, ps]) => { if (ps.length * 2 >= np) out.push(c + ': the past of ' + v + ' is mostly read from the record (' + ps.join(', ') + '), not seen in the treebank'); });
    Object.entries(G0.filledImperfect || {}).forEach(([v, ps]) => { if (ps.length * 2 >= np) out.push(c + ': the imperfect of ' + v + ' is mostly read from the record (' + ps.join(', ') + '), not seen in the treebank'); });
    Object.entries(G0.filledFuture || {}).forEach(([v, ps]) => { if (ps.length * 2 >= np) out.push(c + ': the future of ' + v + ' is mostly read from the record (' + ps.join(', ') + '), not seen in the treebank'); });
    Object.entries(filled).forEach(([v, ps]) => { if (ps.length * 2 >= np) out.push(c + ': the verb ' + v + ' is mostly read from the record (' + ps.join(', ') + '), not seen in the treebank');
      if (!(G0.conj && String(G0.conj.sha256 || '').length === 64)) out.push(c + ': the verb ' + v + ' has persons from a record not cited'); });
    const RC = Object.assign({}, JSON.parse(read(r.records)).words || {}), G = r.$G || (r.grammar && tracked.includes(r.grammar) ? JSON.parse(read(r.grammar)) : {});
    [].concat(...Object.entries(G.nouns || {}).map(([w, x]) => [w, x.plural]), Object.values(G.articles || {}), Object.values(G.pronouns || {}), ...Object.entries(G.adjectives || {}).map(([a, x]) => [a].concat(Object.values(x))), ...Object.entries(G.verbs || {}).map(([v, x]) => [v].concat(Object.values(x)))).forEach(w => { RC[w] = RC[w] || {}; });
    /* AN INDIRECT OBJECT IS A BEING (1 Jan: "a la película … doy"): every noun of every verb's pairs in the grammar file's `indirect` is one
       its `beings` hold, with the evidence a noun of the file (its other gender, niño for niña) or itself seen in both; sampled whole */
    { const IB = JSON.parse(JSON.stringify(G.indirect || { verbs: {}, beings: {} }));
      if (plant && plant.p === 'thingind') { const v = Object.keys(IB.verbs)[0] || 'dar'; IB.verbs[v] = Object.assign({}, IB.verbs[v], { 'película': 1 }); }
      if (plant && plant.p === 'nobeing') { const w = Object.keys(IB.beings || {})[0]; if (w) IB.beings[w] = w + 'x'; else IB.beings = { hijo: 'hijx' }, IB.verbs = { dar: { hijo: 1 } }; }
      const BE = IB.beings || {};
      Object.keys(IB.verbs || {}).forEach(v => Object.keys(IB.verbs[v]).forEach(w => { const p = BE[w];
        if (!p) out.push(c + ': "' + w + '" is asked as the indirect object of "' + v + '", and the treebank shows it no being');
        else if (p !== w && !(G.nouns || {})[p] ) out.push(c + ': "' + w + '" a being by its other gender "' + p + '", no noun of the file'); })); }
    /* EVERY PAIR, EVERY KEY, THE COMMONEST EXAMPLE (owner, 31 Dec): a grammar step asks every known noun with every article key, every known
       adjective with every known noun, every known verb in every person of the grammar file; and each example noun or verb its claim shows is
       the treebank's commonest (freq) of those it asks, never the earliest learned */
    const QS = new Map(W.questions.map(q => [q.id, q])), FQ = G.freq || {}, ADJ = w => { const P = (D.rec(w) || {}).pos || []; return P.includes('a') && !P.includes('n'); };
    /* AN ADJECTIVE USED AS A NOUN (the dictionary: an adjective, never a noun; "alta") is asked or shown by no grammar step */
    W.questions.filter(q => q.derived && q.derived.grammar).forEach(q => { const w = q.derived.noun || (['person', 'adjective', 'copula'].includes(q.derived.grammar) ? null : q.derived.word);
      if (w && (ADJ(w) || (plant && plant.p === 'adjnoun' && idx === 0 && w === 'sala'))) out.push(c + ': ' + q.id + ' asks the adjective "' + w + '" as a noun'); });
    nodes.filter(n => /\.g-/.test(n.id)).forEach(n => ((String(n.def).match(/\(([^)]*)\)/) || ['', ''])[1].split(/[^\p{L}]+/u)).forEach(w => { if (w && (G.nouns || {})[w] && ADJ(w)) out.push(c + ': grammar step ' + n.id + ' shows the adjective "' + w + '" as a noun'); }));
    nodes.filter(n => /\.g-(article|possessive|demonstrative|adjective|person|past|pronoun|contraction|agreement|copula|reflexive|object|indirect|imperfect|future)$/.test(n.id)).forEach(n => { let qs = (T[n.id] || []).map(id => QS.get(id)).filter(Boolean); if (plant && plant.p === 'frozenall' && idx === 0) qs = qs.filter(q => !(q.depth > n.steps));   /* (every step's list frozen at its birth) */
      qs.forEach(q => { if (q.depth < n.steps) out.push(c + ': ' + q.id + ' is asked before its step is born'); }); const g = n.id.split('.g-').pop(), at = c + ': grammar step ' + g;
      /* A NOUN WHOSE ARTICLE IS NOT ITS GENDER'S (el agua) OR OF EITHER GENDER (el/la cantante) IS ASKED BY NO GENDER STEP (1 Jan audit: more
         than one right answer, or the gender table's answer wrong) */
      { const odd = new Set((G.bothArticles || []).concat(Object.keys(G.nounArticles || {})));
        let gq = qs; if (plant && plant.p === 'bothart' && idx === 0 && g === 'article' && qs[0] && odd.size) { const w = [...odd][0]; gq = qs.concat([Object.assign({}, qs[0], { id: qs[0].id + '-planted', derived: Object.assign({}, qs[0].derived, { word: w }) })]); }
        if (/^(article|possessive|demonstrative|adjective|object|indirect|agreement)$/.test(g)) gq.forEach(q => { const w = /^(adjective|agreement)$/.test(g) ? q.derived.noun : q.derived.word; if (odd.has(w)) out.push(at + ': "' + w + '" asked, a noun the treebank shows with another gender\'s article'); }); }
      if (plant && plant.p === 'onekey' && idx === 0 && g === 'article') qs = qs.filter(q => (q.derived.number || 'Sing') === 'Sing');
      if (plant && plant.p === 'onepair' && idx === 0 && g === 'adjective') { const w0 = qs[0] && qs[0].derived.noun; qs = qs.filter(q => q.derived.noun !== w0); }
      const has = (k, v) => new Set(qs.map(q => q.derived[k] || v));
      /* the nouns known by the step's level: those the grammar file and the dictionary both call nouns (grammarSteps' own) */
      const LV = W.wordLevels || {}, KN = Object.keys(G.nouns || {}).filter(w => !(G.bothArticles || []).includes(w) && !(G.nounArticles || {})[w] && w.length > 1 && LV[w] != null &&   /* (every noun the texts teach, at any level: a step's list never frozen at its birth, 1 Jan) */ (D.rec(w) || {}).sounds && (D.rec(w) || {}).noun && !ADJ(w));
      if (g === 'article') { const ns = has('number', 'Sing'), want = new Set(Object.keys(G.articles || {}).map(k => k.split('|')[1])); want.forEach(x => { if (!ns.has(x)) out.push(at + ' asks no ' + x + ' article'); });
        KN.filter(w => (G.articles || {})[G.nouns[w].gender + '|Sing']).forEach(w => { if (!qs.some(q => q.derived.word === w)) out.push(at + ': the known noun ' + w + ' is not asked'); }); }
      /* A CONTRACTION ONLY AS THE TREEBANKS WRITE IT (grammar `contractions`): each asked word with the parts it is seen as; every one whose
         words are read by the step asked */
      /* SER OR ESTAR AS THE TREEBANKS PAIR THEM (grammar `copula`, all uses but at most one); A REFLEXIVE ONLY WHERE SEEN (grammar `reflexive`) */
      if (g === 'copula') { const CPA = G.copula || {};
        if (plant && plant.p === 'flipcop' && qs[0]) qs = [Object.assign({}, qs[0], { key: qs[0].wrong })].concat(qs.slice(1));
        qs.forEach(q => { const c = CPA[q.derived.word]; if (!c || q.key !== c.copula) out.push(at + ': "' + q.derived.word + '" asked with "' + q.key + '", not the copula the treebank pairs it with'); });
        (G.copulas || []).forEach(c => { if (!qs.some(q => q.key === c)) out.push(at + ' asks no adjective that takes ' + c); }); return; }
      /* A POSSESSIVE OR DEMONSTRATIVE ONLY AS THE TREEBANKS HOLD IT (grammar `determiners`): its form for its noun's gender and number, the noun
         one seen after it; every form asked */
      /* AN OBJECT PRONOUN ONLY AS THE TREEBANKS HOLD IT (grammar `objects`): its form for its noun's gender and number, the noun one seen as
         its verb's object; every form asked; every verb and noun pair the treebank holds among the known words asked */
      /* AN INDIRECT OBJECT PRONOUN ONLY AS THE TREEBANKS HOLD IT (grammar `indirect`): its form for its noun's number, the noun one seen with
         "a" on its verb; both numbers asked; every verb and noun pair the treebank holds among the known words asked */
      if (g === 'indirect') { const IB = G.indirect || { forms: {}, verbs: {} };
        if (plant && plant.p === 'flipind' && qs[0]) qs = [Object.assign({}, qs[0], { key: qs[0].wrong })].concat(qs.slice(1));
        if (plant && plant.p === 'unseenind' && qs[0]) { const v = qs[0].derived.verb, w = Object.keys(G.nouns || {}).find(x => !(IB.verbs[v] || {})[x]); if (w) qs = qs.concat([Object.assign({}, qs[0], { derived: Object.assign({}, qs[0].derived, { word: w }) })]); }
        if (plant && plant.p === 'onepairind' && qs.length > 1) qs = qs.slice(1);
        qs.forEach(q => { if (!G.nouns[q.derived.word] || !(IB.verbs[q.derived.verb] || {})[q.derived.word]) out.push(at + ': "' + q.derived.word + '" asked as the indirect object of "' + q.derived.verb + '", never seen so in the treebank');
          else if (q.key !== IB.forms[q.derived.number || 'Sing']) out.push(at + ': "' + q.derived.word + '" asked with "' + q.key + '", not the indirect object pronoun for ' + (q.derived.number || 'Sing')); });
        const keys = new Set(qs.map(q => q.key)); Object.values(IB.forms).filter(f => (D.rec(f) || {}).sounds || (W.wordLevels || {})[f] <= n.steps).forEach(f => { if (!keys.has(f)) out.push(at + ' never asks "' + f + '"'); });
        const vs = new Set(qs.map(q => q.derived.verb)), kw = new Set(KN);
        vs.forEach(v => Object.keys(IB.verbs[v] || {}).filter(w => kw.has(w)).forEach(w => { if (!qs.some(q => q.derived.verb === v && q.derived.word === w && (q.derived.number || 'Sing') === 'Sing')) out.push(at + ': the known pair ' + v + ' + ' + w + ' is not asked'); }));
        return; }
      if (g === 'object') { const OB = G.objects || { forms: {}, verbs: {} };
        if (plant && plant.p === 'flipobj' && qs[0]) qs = [Object.assign({}, qs[0], { key: qs[0].wrong })].concat(qs.slice(1));
        if (plant && plant.p === 'unseenobj' && qs[0]) { const v = qs[0].derived.verb, w = Object.keys(G.nouns || {}).find(x => !(OB.verbs[v] || {})[x]); if (w) qs = qs.concat([Object.assign({}, qs[0], { derived: Object.assign({}, qs[0].derived, { word: w }) })]); }
        if (plant && plant.p === 'onepairobj' && qs.length > 1) qs = qs.slice(1);
        if (plant && plant.p === 'noobjform' && idx === 0) { const k0 = qs[0] && qs[0].key; qs = qs.filter(q => q.key !== k0); }
        qs.forEach(q => { const N = G.nouns[q.derived.word]; if (!N || !(OB.verbs[q.derived.verb] || {})[q.derived.word]) out.push(at + ': "' + q.derived.word + '" asked as the object of "' + q.derived.verb + '", never seen so in the treebank');
          else if (q.key !== OB.forms[N.gender + '|' + (q.derived.number || 'Sing')]) out.push(at + ': "' + q.derived.word + '" asked with "' + q.key + '", not the object pronoun for ' + N.gender + '|' + (q.derived.number || 'Sing')); });
        const keys = new Set(qs.map(q => q.key)); Object.values(OB.forms).filter(f => (D.rec(f) || {}).sounds || (W.wordLevels || {})[f] <= n.steps).forEach(f => { if (!keys.has(f)) out.push(at + ' never asks "' + f + '"'); });
        const vs = new Set(qs.map(q => q.derived.verb)), kw = new Set(KN);
        vs.forEach(v => Object.keys(OB.verbs[v] || {}).filter(w => kw.has(w) && (f => (D.rec(f) || {}).sounds || (W.wordLevels || {})[f] <= n.steps)(OB.forms[G.nouns[w].gender + '|Sing'] || '')).forEach(w => { if (!qs.some(q => q.derived.verb === v && q.derived.word === w && (q.derived.number || 'Sing') === 'Sing')) out.push(at + ': the known pair ' + v + ' + ' + w + ' is not asked'); }));
        return; }
      if (g === 'possessive' || g === 'demonstrative') { const T = (G.determiners || {})[g] || { forms: {}, nouns: {} };
        if (plant && plant.p === 'flipdet' && qs[0]) qs = [Object.assign({}, qs[0], { key: qs[0].wrong })].concat(qs.slice(1));
        if (plant && plant.p === 'unseendet' && qs[0]) { const w = Object.keys(G.nouns || {}).find(x => !T.nouns[x] && G.nouns[x].gender === G.nouns[qs[0].derived.word].gender); if (w) qs = qs.concat([Object.assign({}, qs[0], { derived: Object.assign({}, qs[0].derived, { word: w }) })]); }
        qs.forEach(q => { const N = G.nouns[q.derived.word]; if (!N || !T.nouns[q.derived.word]) out.push(at + ': "' + q.derived.word + '" asked after the ' + g + ', never seen so in the treebank');
          else if (q.key !== T.forms[N.gender + '|' + (q.derived.number || 'Sing')]) out.push(at + ': "' + q.derived.word + '" asked with "' + q.key + '", not its ' + g + ' for ' + N.gender + '|' + (q.derived.number || 'Sing')); });
        new Set(Object.values(T.forms)).forEach(f => { if (!qs.some(q => q.key === f)) out.push(at + ' never asks "' + f + '"'); }); return; }
      if (g === 'reflexive') { let RV = G.reflexive || {};
        /* (a reflexive verb is seen so in two persons, one not the third: a third-person se alone is pronominal, passive or impersonal, "él se está", 1 Jan) */
        if (plant && plant.p === 'pronominal' && qs[0]) { const v = Object.keys(G.verbs || {}).find(x => !RV[x] && G.verbs[x]['3|Sing']); if (v) { RV = Object.assign({}, RV, { [v]: { '3|Sing': 2 } }); qs = qs.concat([Object.assign({}, qs[0], { key: G.reflexives['3|Sing'], derived: Object.assign({}, qs[0].derived, { word: v, person: '3|Sing' }) })]); } }
        if (plant && plant.p === 'copreflex' && qs[0] && (G.copulas || [])[0]) qs = qs.concat([Object.assign({}, qs[0], { derived: Object.assign({}, qs[0].derived, { word: G.copulas[0] }) })]);
        qs.forEach(q => { if ((G.copulas || []).includes(q.derived.word)) out.push(at + ': the copula "' + q.derived.word + '" asked reflexive (its "me", "se" belong to another verb or are indirect objects: "ellos se son")'); });
        qs.forEach(q => { const m = Object.keys(RV[q.derived.word] || {}); if (m.length && !(m.length > 1 && m.some(pn => !/^3/.test(pn)))) out.push(at + ': "' + q.derived.word + '" asked reflexive, seen so only in ' + m.join(', ') + ' (a pronominal use, not a reflexive)'); });
        if (plant && plant.p === 'unrefl' && qs[0]) { const v = Object.keys(G.verbs || {}).find(x => !RV[x]); if (v) qs = qs.concat([Object.assign({}, qs[0], { derived: Object.assign({}, qs[0].derived, { word: v }) })]); }
        qs.forEach(q => { if (!(RV[q.derived.word] || {})[q.derived.person] || q.key !== G.reflexives[q.derived.person]) out.push(at + ': "' + q.derived.word + '" asked reflexive in ' + q.derived.person + ', never seen so (or the wrong pronoun)'); }); return; }
      /* A SUBJECT ONLY AS THE TREEBANKS HOLD IT (grammar `agree`): each asked verb with a noun seen as its subject; both numbers asked */
      if (g === 'agreement') { const AG = G.agree || {};
        if (plant && plant.p === 'unsubj' && idx === 0 && qs[0]) { const w = KN.find(x => !(AG[qs[0].derived.word] || {})[x]); if (w) qs = qs.concat([Object.assign({}, qs[0], { derived: Object.assign({}, qs[0].derived, { noun: w }) })]); }
        if (plant && plant.p === 'onenum' && idx === 0) qs = qs.filter(q => q.derived.number === 'Sing');
        qs.forEach(q => { if (!(AG[q.derived.word] || {})[q.derived.noun]) out.push(at + ': "' + q.derived.word + '" is asked after "' + q.derived.noun + '", a subject the treebank never gives it'); });
        ['Sing', 'Plur'].forEach(x => { if (!qs.some(q => q.derived.number === x)) out.push(at + ' asks no ' + x + ' subject'); }); return; }
      if (g === 'contraction') { const CT = G.contractions || {};
        if (plant && plant.p === 'madeup' && idx === 0 && qs[0]) qs = qs.concat([Object.assign({}, qs[0], { derived: Object.assign({}, qs[0].derived, { parts: 'em ' + qs[0].derived.parts.split(' ')[1] + 'x' }) })]);
        if (plant && plant.p === 'onect' && idx === 0) qs = qs.slice(1);
        qs.forEach(q => { if (!CT[q.derived.word] || CT[q.derived.word].parts !== q.derived.parts) out.push(at + ': "' + q.derived.parts + '" joined as "' + q.derived.word + '", a contraction the treebank never holds'); });
        Object.keys(CT).filter(w => (D.rec(w) || {}).sounds && [w].concat(CT[w].parts.split(' ')).every(x => LV[x] != null))   /* (as the step: the word read, its parts taught) */.forEach(w => { if (!qs.some(q => q.derived.word === w)) out.push(at + ': the contraction ' + w + ' (' + CT[w].parts + '), its words read, is not asked'); }); }
      /* THE IMPERFECT AS THE TREEBANK HOLDS IT (grammar `imperfect`): every person of every verb asked, each key the verb's own imperfect form */
      if (g === 'imperfect' || g === 'future') { const IP = G[g] || {};
        if (plant && (plant.p === 'flipimp' && g === 'imperfect' || plant.p === 'flipfut' && g === 'future') && qs[0]) qs = [Object.assign({}, qs[0], { key: qs[0].wrong })].concat(qs.slice(1));
        if (plant && (plant.p === 'oneimp' && g === 'imperfect' || plant.p === 'onefut' && g === 'future')) qs = qs.filter(q => q.derived.person !== qs[0].derived.person);
        qs.forEach(q => { if (q.key !== (IP[q.derived.word] || {})[q.derived.person]) out.push(at + ': ' + q.derived.word + ' in ' + q.derived.person + ' asked as "' + q.key + '", not its ' + g); });
        has('word').forEach(v => Object.keys(G.pronouns || {}).forEach(pn => { if (!qs.some(q => q.derived.word === v && q.derived.person === pn)) out.push(at + ': ' + v + ' is not asked in ' + pn); })); }
      /* EVERY VERB THE READER COMES TO KNOW, NOT ONLY THOSE KNOWN AT THE STEP'S BIRTH (1 Jan: the imperfect asked dar, ser, ter alone): a person,
         past or imperfect step asks each verb of its table whose every form has its pronunciation and whose infinitive the texts teach, from the
         level it is taught */
      if (/^(person|past|imperfect|future)$/.test(g)) { const TB = g === 'person' ? G.verbs || {} : G[g] || {}, LV0 = W.wordLevels || {}, snd = f => !!(f && (D.rec(f) || {}).sounds);
        if (plant && plant.p === 'frozen' && idx === 0) qs = qs.filter(q => !(q.depth > n.steps));
        Object.keys(TB).filter(v => (G.verbs || {})[v] && LV0[v] != null && Object.keys(G.pronouns || {}).every(pn => snd(TB[v][pn]))).forEach(v => {
          const mine = qs.filter(q => q.derived.word === v); if (!mine.length) out.push(at + ': ' + v + ', taught at level ' + LV0[v] + ' with every form read, is never asked');
          else if (mine.some(q => q.depth !== Math.max(n.steps, LV0[v]))) out.push(at + ': ' + v + ' is asked before the level it is taught (' + LV0[v] + ')'); }); }
      if (plant && plant.p === 'onepast' && g === 'past') qs = qs.filter(q => q.derived.person !== qs[0].derived.person);
      if (g === 'pronoun' || g === 'past') { const ps = has('person'); Object.keys(G.pronouns || {}).forEach(pn => { if (!ps.has(pn)) out.push(at + ' asks no ' + pn + ' person'); }); }
      if (g === 'past') has('word').forEach(v => Object.keys(G.pronouns || {}).forEach(pn => { if (!qs.some(q => q.derived.word === v && q.derived.person === pn) && G.past[v][pn] !== G.verbs[v][pn]) out.push(at + ': ' + v + ' is not asked in ' + pn); }));
      if (g === 'person') { const ps = has('person'); Object.keys(G.pronouns || {}).forEach(pn => { if (!ps.has(pn)) out.push(at + ' asks no ' + pn + ' person'); });
        has('word').forEach(v => Object.keys(G.pronouns || {}).forEach(pn => { if (!qs.some(q => q.derived.word === v && q.derived.person === pn)) out.push(at + ': ' + v + ' is not asked in ' + pn); })); }
      /* an adjective asked is whole: each gender's plural its singular and a nouns' plural ending (never "el presidente buen") */
      if (g === 'adjective') { const EN_ = [...new Set(Object.keys(G.nouns || {}).filter(w => G.nouns[w].plural.startsWith(w)).map(w => G.nouns[w].plural.slice(w.length)).filter(Boolean))];
        has('word').forEach(a => { const F = Object.assign({}, G.adjectives[a]); if (plant && plant.p === 'short' && a === qs[0].derived.word) Object.keys(F).filter(k => /Sing$/.test(k)).slice(0, 1).forEach(k => { F[k] = F[k].slice(0, -1); });
          Object.keys(F).filter(k => /Sing$/.test(k)).forEach(k => { if (!EN_.some(e => F[k] + e === F[k.replace('Sing', 'Plur')])) out.push(at + ': ' + a + ' is asked in a shortened form (' + F[k] + ')'); }); }); }
      /* the example's adjective stands where the treebank mostly puts it (before its noun or after: grammar `before`) */
      if (g === 'adjective') { const A0 = [...has('word')].find(a => Object.values(G.adjectives[a]).every(f => new RegExp('(^|[^\\p{L}])' + f + '([^\\p{L}]|$)', 'u').test(String(n.def))));
        const pre = A0 && (G.before || []).includes(A0) !== (plant && plant.p === 'place' && idx === 0), arts = Object.keys(G.articles || {});
        if (A0) arts.forEach(k => { const f = G.adjectives[A0][k], m = new RegExp(G.articles[k] + ' (\\p{L}+) (\\p{L}+)', 'u').exec(String(n.def).split(', ').find(p => p.split(' ').includes(f)) || '');
          if (m && (pre ? m[1] !== f : m[2] !== f)) out.push(at + ': its example puts "' + f + '" ' + (pre ? 'after' : 'before') + ' its noun, against the treebank'); }); }
      /* ONLY PAIRS THE TREEBANK HOLDS (grammar `pairs`): every question's adjective and noun, and the example's, seen together; every seen pair of known words asked */
      let A0x = null; const PR = G.pairs || {}, isPair = (a, w) => !!(PR[a] || {})[w];
      if (g === 'adjective') { if (plant && plant.p === 'unseen' && idx === 0 && qs[0]) { const w = KN.find(x => !isPair(qs[0].derived.word, x)); if (w) qs = qs.concat([Object.assign({}, qs[0], { derived: Object.assign({}, qs[0].derived, { noun: w }) })]); }
        qs.forEach(q => { if (!isPair(q.derived.word, q.derived.noun)) out.push(at + ': "' + q.derived.word + '" is asked with "' + q.derived.noun + '", a pair the treebank never holds'); });
        const ex = (String(n.def).match(/\(([^)]*)\)/) || ['', ''])[1].split(', ').map(p => p.split(' ').slice(1)), A1 = [...has('word')].find(a => ex.every(p => p.includes(G.adjectives[a][Object.keys(G.adjectives[a]).find(k => p.includes(G.adjectives[a][k]))])));
        if (A1) ex.forEach(p => { const ws = Object.keys(G.nouns).filter(x => p.includes(x) || p.includes(G.nouns[x].plural)); if (ws.length && !ws.some(w => isPair(A1, w))) out.push(at + ': its example pairs "' + A1 + '" with "' + w + '", a pair the treebank never holds'); }); A0x = A1; }
      if (g === 'adjective') { const ns = new Set(KN); has('word').forEach(a => ns.forEach(w => { if (isPair(a, w) && !qs.some(q => q.derived.word === a && q.derived.noun === w && (q.derived.number || 'Sing') === 'Sing')) out.push(at + ': ' + a + ' is not asked with ' + w); })); }
      /* the claim's example: the commonest of the words it asks, for each gender (article, adjective's nouns) or the verb (person) */
      /* (of the words asked by the step's own level: a word taught later is asked later, never its example) */
      const qsNow = qs.filter(q => !(q.depth > n.steps));
      if (g === 'contraction') { const CT = G.contractions || {}, top = qsNow.map(q => q.derived.word).sort((a, b) => CT[b].n - CT[a].n).slice(0, 2);
        if (!top.every(w => String(n.def).includes(' = ' + w))) out.push(at + ': its example is not the treebank\'s commonest (' + top.join(', ') + ')'); return; }
      const pool = g === 'person' || g === 'past' || g === 'imperfect' || g === 'future' || g === 'pronoun' ? [[...new Set(qsNow.map(q => q.derived.word))]] : Object.values(qsNow.reduce((m, q) => { const w = g === 'article' ? q.derived.word : q.derived.noun, gd = ((G.nouns || {})[w] || {}).gender; (m[gd] = m[gd] || new Set()).add(w); return m; }, {})).map(x => [...x]);
      let def = String(n.def); if (plant && plant.p === 'earliest' && idx === 0 && g === 'article') { const ws = pool[0] || [], best = ws.slice().sort((a, b) => (FQ[b] || 0) - (FQ[a] || 0))[0], worst = ws.slice().sort((a, b) => (FQ[a] || 0) - (FQ[b] || 0))[0]; if (best && worst && best !== worst) def = def.split(best).join(worst); }
      const inDef = new Set((def.match(/\(([^)]*)\)/) || ['', ''])[1].split(/[^\p{L}]+/u));
      /* (its rank: an article's noun by its uses; an adjective's noun by the times it is seen with the example's adjective; a verb by the persons
         it is seen with as their pronoun's verb, then the times, then its uses: grammar `subjects`) */
      const SB = G.subjects || {}, PN = Object.keys(G.pronouns || {});
      const rank = w => g === 'adjective' ? [isPair(A0x, w) ? PR[A0x][w] : -1] : /^(person|past|imperfect|future|pronoun)$/.test(g) ? [PN.filter(p => (SB[w] || {})[p]).length, PN.reduce((t, p) => t + ((SB[w] || {})[p] || 0), 0), FQ[w] || 0] : [FQ[w] || 0];
      const cmp = (a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };
      pool.forEach(ws => { const best = ws.slice().sort(cmp)[0], shown = ws.filter(w => (g === 'person' || g === 'pronoun' ? Object.values((G.verbs || {})[w] || { x: '' }) : g === 'past' || g === 'imperfect' || g === 'future' ? Object.values((G[g] || {})[w] || { x: '' }) : [w]).every(f => inDef.has(f)));
        if (!shown.length || shown.some(w => cmp(w, best) > 0)) out.push(at + ': its example is not the treebank\'s commonest of ' + ws.length + ' (' + best + ')'); }); });
    nodes.filter(n => n.rule === 'concept').forEach(n => { const id = String(n.id).split('.').pop().replace(/^c-/, ''), C = /^g-/.test(id) ? EN.GRAMMAR.find(x => 'g-' + x.id === id) : CON.find(x => x.id === id), at = c + ': grammar step ' + JSON.stringify(String(n.def).slice(0, 50));
      if (!C || !C.kinds.some(k => kinds.has(k)) || !(T[n.id] || []).length) out.push(at + ' is born where none of its own questions ask it');
      (String(n.def).match(/\(([^)]*)\)/g) || []).forEach(m => m.slice(1, -1).split(/[^\p{L}]+/u).filter(w => w.length > 1).forEach(w => { if (!RC[w.toLowerCase()]) out.push(at + ': its example "' + w + '" is no word of ' + r.records); })); });
  });
  return out;
}
module.exports = { run, fail: 'a language holds a grammar step that is not its own', pass: 'each language\'s grammar steps are its own (none carried over from English)',
  breaks: [{ what: 'a noun of either gender asked its article (la cantante)', p: 'bothart' }, { what: 'a future asked with its present', p: 'flipfut' }, { what: 'a person left out of the future', p: 'onefut' }, { what: 'every step asking only the words known at its birth', p: 'frozenall' }, { what: 'a step asking only the verbs known at its birth', p: 'frozen' }, { what: 'an imperfect asked with its past perfective', p: 'flipimp' }, { what: 'a person left out of the imperfect', p: 'oneimp' }, { what: 'an indirect object pronoun of the wrong number', p: 'flipind' }, { what: 'an indirect object pronoun on a noun never seen with that verb', p: 'unseenind' }, { what: 'a known verb and noun pair left out of the indirect step', p: 'onepairind' }, { what: 'a thing asked as an indirect object (la película)', p: 'thingind' }, { what: 'a being whose evidence is no noun', p: 'nobeing' }, { what: 'an object pronoun of the wrong gender', p: 'flipobj' }, { what: 'an object pronoun on a noun never seen as that verb\'s object', p: 'unseenobj' }, { what: 'a known verb and noun pair left out of the object step', p: 'onepairobj' }, { what: 'a learned form never asked (o, unread)', p: 'noobjform' }, { what: 'ser asked where the treebank says estar', p: 'flipcop' }, { what: 'a verb asked reflexive that the treebank never shows so', p: 'unrefl' }, { what: 'a pronominal verb (third-person se only) asked reflexive', p: 'pronominal' }, { what: 'a copula asked reflexive', p: 'copreflex' }, { what: 'no reflexive step where its words are read', p: 'noreflstep' }, { what: 'a possessive or demonstrative of the wrong gender or number', p: 'flipdet' }, { what: 'a noun asked after a possessive or demonstrative the treebank never puts before it', p: 'unseendet' }, { what: 'a verb asked after a noun the treebank never gives it as subject', p: 'unsubj' }, { what: 'agreement asked in one number only', p: 'onenum' }, { what: 'a contraction the treebank never holds', p: 'madeup' }, { what: 'a contraction whose words are read left unasked', p: 'onect' }, { what: 'an adjective asked with a noun the treebank never pairs it with', p: 'unseen' }, { what: 'the adjective put on the other side of its noun', p: 'place' }, { what: 'an adjective asked in a shortened form', p: 'short' }, { what: 'the past asked in one person fewer', p: 'onepast' }, { what: 'a noun taken for an adjective used as one', p: 'adjnoun' }, { what: 'the article asked in the singular only', p: 'onekey' }, { what: 'an adjective not asked with a known noun', p: 'onepair' }, { what: 'the article\'s example the rarest noun, not the commonest', p: 'earliest' }, { what: 'a verb wholly guessed from the record', p: 'guess' }, { what: 'English\'s split-vowel step in a language\'s web', p: 'split' }, { what: 'an English grammar claim in a row\'s words', p: 'word' }] };
