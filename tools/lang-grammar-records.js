#!/usr/bin/env node
/* @family. — tools/lang-grammar-records.js EACH READING LANGUAGE'S GRAMMAR, FROM ITS UNIVERSAL DEPENDENCIES TREEBANK (owner, 31 Dec: a
   language's grammar steps derived from its own data, never English's). For each row of settings.json readingLanguages with a `ud` source,
   reads the treebank (CoNLL-U, as it downloads) and writes the row's `grammar` file (data/grammar-pt-BR.json, data/grammar-es.json; read by
   tools/lib/english-derive.js grammarSteps) with what its labels say, counted, never typed:
   - nouns: each noun lemma's singular and plural forms (Number=Sing / Plur) and its gender (Gender), where the treebank agrees with itself;
   - articles: the definite article (PronType=Art, Definite=Def) for each gender and number, its commonest form;
   - agree: each verb with the nouns seen as its subject (nsubj, the verb in the third person of the noun's number), counted;
   - copulas, copula: ser and estar, and each adjective the treebank pairs with one of them in all uses but at most one;
   - reflexives, reflexive: each person's reflexive pronoun, and each verb with the persons it is seen reflexive in (two at least, one not the third: se alone is pronominal, passive or impersonal, "se está");
   - contractions: each word the treebank writes as one but reads as a preposition and the definite article (do = de o, al = a el), its parts and count;
   - pronouns: the subject pronoun (PronType=Prs, deprel nsubj) for each person and number, its commonest form;
   - verbs: each verb lemma's present indicative (Mood=Ind, Tense=Pres, VerbForm=Fin) form for each person and number, its commonest; a
     person the treebank lacks read from the row's recorded conjugation (UniMorph), never guessed;
   - past: each verb lemma's past perfective (Tense=Past) form for each of those persons, the same way (UniMorph PST;PFV for a missing one);
   - pairs and subjects: each adjective with the nouns it is seen modifying, each verb with the persons of the pronouns seen as its subject, counted;
   - before: the adjectives the treebank mostly puts before their noun (amod, its place against its head's);
   - adjectives: each adjective's form beside a noun for each gender and number; a noun or adjective kept only where most of its uses are so.
   - freq: each kept noun, adjective and verb lemma's uses in the treebank as that part of speech (grammarSteps' example is the commonest).
   A `keep` prefix of sentence ids keeps one variety only (Bosque's CF, Folha de S.Paulo: Brazilian). Each with its address, sha256, date.
   Run by hand: node tools/lang-grammar-records.js [code]. Never online in CI. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const feats = s => Object.fromEntries(String(s || '').split('|').filter(x => x.includes('=')).map(x => x.split('=')));
const top = m => [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
const bump = (o, k, v) => { const m = o[k] || (o[k] = new Map()); m.set(v, (m.get(v) || 0) + 1); };
/* A RECORDED CONJUGATION (UniMorph, the row's `conj`: lemma, form, features): each lemma's present indicative form for each person and
   number, as "1|Sing"; a formal form (FORM) is not the person's own. Its address and sha256 kept in the grammar file. */
/* `past`: the past perfective (PST;PFV: ele foi, él fue) in place of the present; 'imperfect', the past imperfective (PST;IPFV: ele era, él era); 'future' (FUT: ele será, él será) */
function conj(row, out, past) { if (!row.conj) return {}; const b = conj.b || (conj.b = execFileSync('curl', ['-sSfL', row.conj.url], { maxBuffer: Infinity })), C = Object.create(null);
  out.conj = Object.assign({}, row.conj, { sha256: crypto.createHash('sha256').update(b).digest('hex'), fetched: new Date().toISOString().slice(0, 10) });
  const NUM = { SG: 'Sing', PL: 'Plur' };
  b.toString('utf8').split('\n').forEach(l => { const [lemma, form, f] = l.split('\t'); if (!f) return; const F = f.split(';');
    if (F[0] !== 'V' || !F.includes('IND') || !(past === 'future' ? F.includes('FUT') : past ? F.includes('PST') && F.includes(past === 'imperfect' ? 'IPFV' : 'PFV') : F.includes('PRS')) || F.includes('FORM')) return; const p = F.find(x => /^[123]$/.test(x)), n = F.find(x => NUM[x]);
    if (p && n) { const c = C[lemma] || (C[lemma] = {}); const k = p + '|' + NUM[n]; if (!c[k]) c[k] = form; } });
  return C; }
function run(code, row) {
  /* EVERY TREEBANK OF THE ROW (owner, 31 Dec: more treebanks, so more verbs are seen in every person): `ud` one or a list, each with its
     own `keep` prefix of sentence ids, counted together; each cited with its sha256 */
  const UDS = [].concat(row.ud), got = UDS.map(u => { const b = execFileSync('curl', ['-sSfL', u.url], { maxBuffer: Infinity }); return { u, b, sha: crypto.createHash('sha256').update(b).digest('hex') }; });
  /* A SUBJECT PRONOUN'S PERSON IS ITS VERB'S (usted takes the verb of él): each nsubj pronoun counted by its head verb's person and number */
  /* AND EACH PAIR SEEN TOGETHER (owner, 31 Dec: examples and questions only from pairs the treebank holds, never "o alto lado"): an adjective
     lemma with its noun's (amod), a verb lemma with its subject pronoun's person (nsubj) */
  let MWT = null, toks = {}, subj = [], mods = [], nsub = [], cops = [], refl = [], climb = new Set(), objs = new Set(), dets = [], ocl = [], nob = [], dcl = [], dbl = [], iar = [], ca = new Set(), arts = []; const pair = () => {
    arts.forEach(([form, h]) => { const H = toks[h]; if (H && H.$pos === 'NOUN' && H.Number) { bump(NA, H.$lemma + '|' + H.Number, form);
      mods.forEach(([, mh, mg]) => { if (mh === h && mg) bump(NAG, H.$lemma + '|' + H.Number + '|' + form, mg); }); } });   /* (and the gender its adjectives agree in beside that article: "el agua fría" feminine, "el atleta ruso" masculine) */   /* (the article each noun is seen with: el agua, a feminine noun's el) */
    /* THE OBJECT PRONOUN (owner, 1 Jan: o/a/lhe; lo/la/le): a third person's accusative pronoun on a verb, its form by its gender and number
       (`objects.forms`), and each verb seen with one, with the nouns seen as its object (`objects.verbs`) */
    ocl.forEach(([form, h, g, n, pre]) => { const H = toks[h]; if (H && H.$pos === 'VERB') { if (pre) bump(OF, g + '|' + n, form); OV.add(H.$lemma); } });   /* (its form as it stands before the verb, the one asked: never -la after an infinitive) */
    /* THE INDIRECT OBJECT PRONOUN (owner, 1 Jan: lhe; le): a third person's dative pronoun on a verb (iobj, obl:arg), its form by number
       (`indirect.forms`), and each verb seen with one, with the nouns seen as its indirect object ("a" before it: "ao menino", "al niño") */
    dcl.forEach(([form, h, n, pre]) => { const H = toks[h]; if (H && H.$pos === 'VERB') { if (pre) bump(IF, n, form); IV.add(H.$lemma); } });
    /* (only a recipient: an "a"-argument the treebank gives the beneficiary's role (AnCora's ArgTem ben), or, where it gives no role, one its verb doubles with a dative pronoun in the same clause (AnCora's expl le), "le doy el libro al niño"; an "a"-argument
       alone is often a place or a goal, "a la película", 1 Jan) */
    const dh = new Set(dbl);
    iar.forEach(([w, h, id, role]) => { const H = toks[h]; if (H && H.$pos === 'VERB' && ca.has(id) && (role ? role === 'ben' : dh.has(h))) bump(IN, H.$lemma, w); });
    nob.forEach(([w, h]) => { const H = toks[h]; if (H && H.$pos === 'VERB') bump(ON, H.$lemma, w); }); dets.forEach(([kind, lemma, form, h]) => { const H = toks[h]; if (H && H.$pos === 'NOUN' && H.Gender && H.Number) { bump(DT, kind + '\t' + lemma + '\t' + H.Gender + '|' + H.Number, form); bump(DN, kind + '\t' + lemma, H.$lemma); } }); objs.forEach(h => { const H = toks[h]; if (H && H.$pos === 'VERB') TR.add(H.$lemma); }); subj.forEach(([form, h]) => { const H = toks[h]; if (H && H.Person && H.Number && H.VerbForm === 'Fin') { bump(PRO, H.Person + '|' + H.Number, form); bump(VS, H.$lemma, H.Person + '|' + H.Number); } });
    mods.forEach(([a, h]) => { const H = toks[h]; if (H && H.$pos === 'NOUN') bump(AN, a, H.$lemma); });
    nsub.forEach(([w, n, h]) => { const H = toks[h]; if (H && H.$pos === 'VERB' && H.VerbForm === 'Fin' && H.Person === '3' && H.Number === n) bump(NV, H.$lemma, w); }); 
    cops.forEach(([c, h]) => { COP.add(c); const H = toks[h]; if (H && H.$pos === 'ADJ') bump(CPL, H.$lemma, c); });
    refl.forEach(([form, h, pp, pnum]) => { const H = toks[h]; if (H && H.$pos === 'VERB' && H.Person && H.Number && H.VerbForm === 'Fin' && pp === H.Person && (!pnum || pnum === H.Number) && !climb.has(h)) {   /* (the pronoun's own person is the verb's: "me es" is an indirect object, not a reflexive, 1 Jan) */ bump(RF, H.Person + '|' + H.Number, form); bump(RV, H.$lemma, H.Person + '|' + H.Number); } });
    toks = {}; subj = []; mods = []; nsub = []; cops = []; refl = []; climb = new Set(); objs = new Set(); dets = []; ocl = []; nob = []; dcl = []; dbl = []; iar = []; ca = new Set(); arts = []; };
  const NAG = Object.create(null), NA = Object.create(null), FTV = Object.create(null), IPV = Object.create(null), AGT = Object.create(null), IF = Object.create(null), IV = new Set(), IN = Object.create(null), OF = Object.create(null), OV = new Set(), ON = Object.create(null), DT = Object.create(null), DN = Object.create(null), TR = new Set(), COP = new Set(), POS = Object.create(null), ADJ = Object.create(null), N = Object.create(null), G = Object.create(null), ART = Object.create(null), PRO = Object.create(null), V = Object.create(null), VN = Object.create(null), PV = Object.create(null), AP = Object.create(null), AN = Object.create(null), VS = Object.create(null), CT = Object.create(null), NV = Object.create(null), CPL = Object.create(null), RF = Object.create(null), RV = Object.create(null), CL = Object.create(null), LC = Object.create(null); let keep = !row.ud.keep;
  got.forEach(({ u, b }) => { keep = !u.keep; b.toString('utf8').split('\n').forEach(l => {
    if (l.startsWith('# sent_id')) { pair(); keep = !u.keep || l.replace(/^# sent_id = /, '').startsWith(u.keep); return; }
    if (!keep || !l || l[0] === '#') return; const f = l.split('\t');
    /* A CONTRACTION (owner, 31 Dec: de + o = do, a + el = al): a word the treebank writes as one but reads as a preposition and an article (its
       multiword token, "3-4 do", then "de", "o"), counted by its parts: `contractions` */
    if (/^\d+-\d+$/.test(f[0])) { const [a, z] = f[0].split('-').map(Number); MWT = { form: f[1].toLowerCase(), a, z, parts: [] }; return; }
    if (MWT && /^\d+$/.test(f[0]) && +f[0] >= MWT.a && +f[0] <= MWT.z) { MWT.parts.push([f[1].toLowerCase(), f[3], f[2].toLowerCase()]); if (+f[0] === MWT.z) { const P = MWT.parts;
      if (P.length === 2 && P[0][1] === 'ADP' && P[1][1] === 'DET' && P[1][2] !== P[1][0] + 'x' && /^\p{Ll}+$/u.test(MWT.form) && P.every(x => /^\p{Ll}+$/u.test(x[0]))) bump(CT, MWT.form, P[0][0] + ' ' + P[1][0]); MWT = null; } }
    if (f.length < 8 || /[-.]/.test(f[0])) return;
    const form = f[1].toLowerCase(), lemma = f[2].toLowerCase(), pos = f[3], F = feats(f[5]);
    if (!/^\p{Ll}+$/u.test(form) || !/^\p{Ll}+$/u.test(lemma)) return;
    bump(POS, form, pos);
    if (pos === 'PRON' && /^(Acc|Dat)$/.test(F.Case || '')) CL[form] = (CL[form] || 0) + 1;   /* an object pronoun (se, lo, me) */   /* every form's parts of speech, counted: a noun is one used mostly as a noun */
    if (pos === 'ADJ' && F.Gender && F.Number && /^amod/.test(f[7])) { bump(ADJ, lemma + '\t' + F.Gender + '|' + F.Number, form); bump(AP, lemma, +f[0] < +f[6] ? 'before' : 'after'); mods.push([lemma, f[6], F.Gender]); }   /* (and where it stands: before its noun or after) */
    if (pos === 'NOUN' || pos === 'ADJ') LC[pos + '\t' + lemma] = (LC[pos + '\t' + lemma] || 0) + 1;
    if (pos === 'NOUN' && F.Number) { bump(N, lemma + '|' + F.Number, form); if (F.Gender) bump(G, lemma, F.Gender); }
    /* A POSSESSIVE OR DEMONSTRATIVE BEFORE ITS NOUN (owner, 1 Jan: possessive, then demonstrative agreement): its form by its noun's gender and
       number (`determiners`), the third person's possessive only (seu, su: the one a noun of the text owns) */
    if (pos === 'DET' && /^det/.test(f[7]) && +f[0] < +f[6] && ((F.Poss === 'Yes' && F.Person === '3') || F.PronType === 'Dem')) dets.push([F.Poss === 'Yes' ? 'possessive' : 'demonstrative', lemma, form, f[6]]);
    if (pos === 'DET' && F.PronType === 'Art' && F.Definite === 'Def' && F.Gender && F.Number) bump(ART, F.Gender + '|' + F.Number, form);
    if (pos === 'DET' && F.PronType === 'Art' && F.Definite === 'Def' && /^det$/.test(f[7])) arts.push([form, f[6]]);
    if (/^cop$/.test(f[7]) && (pos === 'AUX' || pos === 'VERB')) cops.push([lemma, f[6]]);   /* ser or estar as the copula of an adjective (`copula`) */
    if (/^obj$/.test(f[7]) && F.Reflex !== 'Yes' && /^(NOUN|PROPN|PRON)$/.test(pos)) objs.add(f[6]);
    if (pos === 'PRON' && /^obj$/.test(f[7]) && F.Case === 'Acc' && F.Person === '3' && F.PronType === 'Prs' && F.Reflex !== 'Yes' && lemma !== 'se' && F.Gender && F.Number) ocl.push([form, f[6], F.Gender, F.Number, +f[0] < +f[6]]);
    const IOBJ = /^(iobj|obl:arg)$/.test(f[7]);   /* (an indirect object: Bosque's iobj, AnCora's obl:arg) */
    if (pos === 'PRON' && IOBJ && F.Case === 'Dat' && F.Person === '3' && F.PronType === 'Prs' && F.Reflex !== 'Yes' && lemma !== 'se' && F.Number) dcl.push([form, f[6], F.Number, +f[0] < +f[6]]);
    if (pos === 'PRON' && /^(iobj|obl:arg|expl)$/.test(f[7]) && F.Case === 'Dat' && F.Person === '3' && F.PronType === 'Prs' && lemma !== 'se') dbl.push(f[6]);   /* (the doubling pronoun: AnCora tags it expl) */
    if (pos === 'NOUN' && /ArgTem=arg0:agt/.test(f[9] || '')) AGT[lemma] = (AGT[lemma] || 0) + 1;   /* (a noun the treebank shows acting, its agent: one that can receive) */
    if (pos === 'NOUN' && IOBJ) iar.push([lemma, f[6], f[0], (/ArgTem=arg\d:(\w+)/.exec(f[9] || '') || [])[1]]);   /* (with its role where the treebank marks one: AnCora's ArgTem) */
    if (pos === 'ADP' && /^case$/.test(f[7]) && lemma === 'a') ca.add(f[6]);
    if (pos === 'NOUN' && /^obj$/.test(f[7])) nob.push([lemma, f[6]]);   /* (a verb seen with an object other than itself: transitive, so its reflexive is one, not ser's "me soy") */
    if (/^xcomp/.test(f[7]) && /^(Inf|Ger)$/.test(F.VerbForm || '')) climb.add(f[6]);   /* (a verb with an infinitive: a clitic on it may be the infinitive's, "me puedo ir") */
    if (pos === 'PRON' && !/^expl:(pass|impers)/.test(f[7]) && ((F.Reflex === 'Yes' && /^(expl|obj|iobj)/.test(f[7])) || /^expl/.test(f[7]))) refl.push([form, f[6], F.Person, F.Number]);   /* a reflexive pronoun on its verb (`reflexive`): marked Reflex, or the verb's own expl (Portuguese marks no Reflex) */
    if (pos === 'NOUN' && F.Number && /^nsubj$/.test(f[7])) nsub.push([lemma, F.Number, f[6]]);   /* a noun as a verb's subject (agreement: `agree`) */
    if (pos === 'PRON' && F.PronType === 'Prs' && F.Foreign !== 'Yes' && !/Foreign=Yes/.test(f[9] || '') && /^nsubj/.test(f[7])) { subj.push([form, f[6]]); }   /* (never a foreign word: "I", "you" in Spanish GSD) */
    toks[f[0]] = Object.assign({ $lemma: lemma, $pos: pos }, F);
    if ((pos === 'VERB' || pos === 'AUX') && F.Mood === 'Ind' && F.Tense === 'Pres' && F.VerbForm === 'Fin' && F.Person && F.Number) { bump(V, lemma + '\t' + F.Person + '|' + F.Number, form); VN[lemma] = (VN[lemma] || 0) + 1; }
    /* THE PAST (owner, 31 Dec: past tense persons): the indicative past perfective (Tense=Past; the imperfect is Tense=Imp) */
    if ((pos === 'VERB' || pos === 'AUX') && F.Mood === 'Ind' && F.Tense === 'Past' && F.VerbForm === 'Fin' && F.Person && F.Number) bump(PV, lemma + '\t' + F.Person + '|' + F.Number, form);
    /* THE FUTURE (ele será, él será): the indicative Tense=Fut */
    if ((pos === 'VERB' || pos === 'AUX') && F.Mood === 'Ind' && F.Tense === 'Fut' && F.VerbForm === 'Fin' && F.Person && F.Number) bump(FTV, lemma + '\t' + F.Person + '|' + F.Number, form);
    /* THE IMPERFECT (the past that went on: ele era, él jugaba): the indicative Tense=Imp */
    if ((pos === 'VERB' || pos === 'AUX') && F.Mood === 'Ind' && F.Tense === 'Imp' && F.VerbForm === 'Fin' && F.Person && F.Number) bump(IPV, lemma + '\t' + F.Person + '|' + F.Number, form);
  }); pair(); });
  const out = { about: 'GRAMMAR OF ' + row.name.toUpperCase() + ' FROM ITS UD TREEBANK (tools/lang-grammar-records.js): counted from the labels, never typed.',
    source: got.map(({ u, sha }) => Object.assign({}, u, { sha256: sha, fetched: new Date().toISOString().slice(0, 10) })), nouns: {}, articles: {}, pronouns: {}, verbs: {}, adjectives: {} };
  const mostly = (form, pos) => { const m = POS[form]; if (!m) return false; const n = m.get(pos) || 0; return n * 2 > [...m.values()].reduce((a, b) => a + b, 0); };
  Object.keys(G).forEach(lemma => { const g = G[lemma]; if (g.size !== 1) return; const s = N[lemma + '|Sing'], p = N[lemma + '|Plur'];
    if (s && p && top(s) === lemma && mostly(lemma, 'NOUN') && mostly(top(p), 'NOUN')) out.nouns[lemma] = { gender: [...g.keys()][0], plural: top(p) }; });
  Object.keys(ART).sort().forEach(k => { out.articles[k] = top(ART[k]); });
  /* EACH NOUN'S OWN ARTICLE (1 Jan audit: "la agua", the treebank says "el agua"; "el cantante" and "la cantante" both): where the article
     the treebank most sees with a noun is not its gender's, that one (`nounArticles`); a noun seen with both genders' articles, the other more
     than once (one sighting may be a slip) or as often, has no one right article and no gender step asks it (`bothArticles`) */
  out.nounArticles = {}; const both = new Set();
  Object.keys(out.nouns).forEach(w => ['Sing', 'Plur'].forEach(n => { const m = NA[w + '|' + n]; if (!m) return; const e = [...m.entries()].sort((a, b) => b[1] - a[1]), own = out.articles[out.nouns[w].gender + '|' + n];
    const other = Object.keys(out.articles).filter(k => k.split('|')[1] === n && k.split('|')[0] !== out.nouns[w].gender).map(k => out.articles[k]);
    const seenOther = e.filter(([f]) => other.includes(f)).reduce((a, [, c]) => a + c, 0), seenOwn = m.get(own) || 0;
    if (seenOther > 1 && seenOwn > 1 || (seenOther && seenOther === seenOwn)) { both.add(w); return; }
    const sameN = Object.keys(out.articles).filter(k => k.split('|')[1] === n).map(k => out.articles[k]);
    if (e[0][0] === own || !sameN.includes(e[0][0])) return;
    /* (another gender's article: the noun's own only where its adjectives beside that article agree with the noun's gender, el agua fría;
       agreeing with the article's, el atleta ruso, the noun is of either gender; none seen, it cannot be told) */
    const ag = NAG[w + '|' + n + '|' + e[0][0]], mine = ag ? ag.get(out.nouns[w].gender) || 0 : 0, theirs = ag ? [...ag.entries()].filter(([g]) => g !== out.nouns[w].gender).reduce((a, [, c]) => a + c, 0) : 0;
    if (mine > theirs) (out.nounArticles[w] = out.nounArticles[w] || {})[n] = e[0][0]; else both.add(w); }));
  out.nounArticles = Object.fromEntries(Object.keys(out.nounArticles).sort().filter(w => !both.has(w)).map(w => [w, out.nounArticles[w]])); out.bothArticles = [...both].sort();
  Object.keys(PRO).sort().forEach(k => { out.pronouns[k] = top(PRO[k]); });
  Object.keys(V).forEach(k => { const [lemma, pn] = k.split('\t'); (out.verbs[lemma] = out.verbs[lemma] || {})[pn] = top(V[k]); });
  /* THE PERSONS A VERB IS SAID IN: those the commonest verb is found in (Brazil says você, not tu: the treebank's own use decides); only a
     verb found in every one of them, and only those persons, is kept, and only those persons' pronouns */
  const most = Object.keys(VN).sort((a, b) => VN[b] - VN[a] || (a < b ? -1 : 1))[0], persons = Object.keys(out.verbs[most] || {}).filter(pn => out.pronouns[pn]).sort();
  /* MORE VERBS (31 Dec): a verb the treebank shows in most of those persons, its missing ones read from a recorded conjugation (UniMorph,
     the row's `conj`), never guessed; a form the treebank shows and the record contradicts drops the verb */
  conj.b = null; const C = conj(row, out), CP = conj(row, out, true);
  /* each tense's verbs: those the treebank shows in most persons, the rest from the record (`filled`, `filledPast`, said) */
  const fill = (V0, R, said) => Object.keys(V0).forEach(l => { const v = V0[l], seen = persons.filter(pn => v[pn]);
    if (seen.length * 2 <= persons.length) { delete V0[l]; return; }
    const full = {}; for (const pn of persons) { const r = (R[l] || {})[pn]; if (v[pn] && r && r !== v[pn]) { delete V0[l]; return; } full[pn] = v[pn] || r; if (!full[pn]) { delete V0[l]; return; } }
    const filled = persons.filter(pn => !v[pn]); if (filled.length) (out[said] = out[said] || {})[l] = filled;
    V0[l] = full; });
  fill(out.verbs, C, 'filled');
  out.past = {}; Object.keys(PV).forEach(k => { const [lemma, pn] = k.split('\t'); (out.past[lemma] = out.past[lemma] || {})[pn] = top(PV[k]); });
  fill(out.past, CP, 'filledPast');
  out.past = Object.fromEntries(Object.keys(out.past).sort().map(k => [k, out.past[k]]));
  const CI = conj(row, out, 'imperfect'); out.imperfect = {}; Object.keys(IPV).forEach(k => { const [lemma, pn] = k.split('\t'); (out.imperfect[lemma] = out.imperfect[lemma] || {})[pn] = top(IPV[k]); });
  fill(out.imperfect, CI, 'filledImperfect');
  out.imperfect = Object.fromEntries(Object.keys(out.imperfect).sort().map(k => [k, out.imperfect[k]]));
  const CF = conj(row, out, 'future'); out.future = {}; Object.keys(FTV).forEach(k => { const [lemma, pn] = k.split('\t'); (out.future[lemma] = out.future[lemma] || {})[pn] = top(FTV[k]); });
  fill(out.future, CF, 'filledFuture');
  out.future = Object.fromEntries(Object.keys(out.future).sort().map(k => [k, out.future[k]]));
  /* AN ADJECTIVE'S FOUR FORMS: an adjective the treebank shows beside a noun (amod) in every gender and number the articles name */
  const combos = Object.keys(out.articles), A = {}; Object.keys(ADJ).forEach(k => { const [lemma, gn] = k.split('\t'); (A[lemma] = A[lemma] || {})[gn] = top(ADJ[k]); });
  Object.keys(A).sort().forEach(l => { if (combos.every(gn => A[l][gn]) && mostly(l, 'ADJ')) out.adjectives[l] = Object.fromEntries(combos.map(gn => [gn, A[l][gn]])); });
  /* WHERE EACH ADJECTIVE STANDS (owner, 31 Dec: "a primeira empresa"): before its noun where the treebank mostly puts it there */
  out.before = Object.keys(out.adjectives).filter(a => { const m = AP[a]; return m && (m.get('before') || 0) * 2 > (m.get('before') || 0) + (m.get('after') || 0); }).sort();
  /* the pairs, counted: `pairs` adjective -> noun -> times (kept adjectives and nouns only), `subjects` verb -> person -> times */
  const cnt = m => Object.fromEntries([...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
  /* each contraction its one reading (its parts most often), seen at least twice, its article one of the language's (the article step's) */
  /* `agree`: each verb with the nouns seen as its subject, the verb agreeing in number (third person), counted; kept nouns and verbs only */
  out.agree = Object.fromEntries(Object.keys(out.verbs).filter(v => NV[v]).sort().map(v => [v, Object.fromEntries([...NV[v].entries()].filter(([w]) => out.nouns[w]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)))]).filter(([, m]) => Object.keys(m).length));
  /* `copula`: each adjective with the copulas seen with it (ser, estar), kept only where both copulas are seen in the language and one
     takes all its uses but at most one (seen at least three times), so the answer is the treebank's own; `copulas` the two */
  const CPS = [...new Set([].concat(...Object.values(CPL).map(m => [...m.keys()])))].map(c => [c, Object.values(CPL).reduce((n, m) => n + (m.get(c) || 0), 0)]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  /* `determiners`: for each kind, the commonest lemma (its uses before a noun), its form for each gender|number seen, and the nouns seen after it */
  out.determiners = {}; ['possessive', 'demonstrative'].forEach(kind => { const L = {}; Object.keys(DN).filter(k => k.split('\t')[0] === kind).forEach(k => { L[k.split('\t')[1]] = [...DN[k].values()].reduce((a, b) => a + b, 0); });
    const lem = Object.keys(L).sort((a, b) => L[b] - L[a] || (a < b ? -1 : 1))[0]; if (!lem) return;
    const forms = {}; Object.keys(DT).filter(k => k.startsWith(kind + '\t' + lem + '\t')).sort().forEach(k => { forms[k.split('\t')[2]] = top(DT[k]); });
    out.determiners[kind] = { lemma: lem, forms, nouns: Object.fromEntries([...DN[kind + '\t' + lem].entries()].filter(([w]) => out.nouns[w]).sort((a, b) => (a[0] < b[0] ? -1 : 1))) }; });
  out.copulas = CPS.length === 2 ? CPS : [];
  out.copula = out.copulas.length ? Object.fromEntries(Object.keys(out.adjectives).filter(a => CPL[a]).map(a => { const m = CPL[a], t = out.copulas.reduce((n, c) => n + (m.get(c) || 0), 0), best = out.copulas.slice().sort((x, y) => (m.get(y) || 0) - (m.get(x) || 0))[0];
    return [a, { copula: best, n: m.get(best) || 0, of: t }]; }).filter(([, v]) => v.of >= 3 && v.of - v.n <= 1)) : {};
  /* `reflexives`: each person's reflexive pronoun (the commonest form on a verb of that person); `reflexive` each kept verb with the persons seen */
  out.reflexives = Object.fromEntries(Object.keys(out.pronouns).filter(pn => RF[pn]).map(pn => [pn, top(RF[pn])]));
  out.reflexive = Object.fromEntries(Object.keys(out.verbs).filter(v => RV[v]).sort().map(v => [v, Object.fromEntries([...RV[v].entries()].filter(([pn]) => out.reflexives[pn]))]).filter(([v, m]) => TR.has(v) && !COP.has(v) && Object.keys(m).length > 1 && Object.keys(m).some(pn => !/^3/.test(pn))));   /* (seen reflexive in two persons, one of them not the third: a third-person se alone is a pronominal, passive or impersonal use, not a reflexive: "se está", "pode-se", 1 Jan) */
  /* `objects`: each gender|number's commonest form; the verbs kept (their persons read) seen with one, each with the nouns seen as its object */
  out.objects = { forms: Object.fromEntries(Object.keys(OF).sort().map(k => [k, top(OF[k])])),
    verbs: Object.fromEntries(Object.keys(out.verbs).filter(v => OV.has(v) && ON[v]).sort().map(v => [v, cnt(new Map([...ON[v].entries()].filter(([w]) => out.nouns[w])))]).filter(([, m]) => Object.keys(m).length)) };
  /* `indirect`: each number's commonest dative form; the verbs kept seen with one, each with the nouns seen as its indirect object
     that the treebank also shows acting (an agent, arg0:agt, where it marks roles: a person or a body, never "la película") */
  /* A PERSON OR A BEING, AS THE TREEBANK'S OWN GENDER SHOWS IT (1 Jan: "a la película … doy"): a noun whose gender follows the one it names
     is seen in both (el/la presidente), or has its other gender's noun beside it with the ending its articles mark (niño, niña; hijo, hija):
     the ending each gender's nouns most end in, counted */
  const END = {}; Object.keys(G).forEach(l => { const g = top(G[l]); if (g) bump(END, g, l.slice(-1)); });
  const eM = END.Masc ? top(END.Masc) : null, eF = END.Fem ? top(END.Fem) : null, isN = l => !!out.nouns[l] && (!Object.keys(AGT).length || !!AGT[l]);   /* (its partner acting too, where roles are marked: never partida for partido) */
  const ALIVE = w => (G[w] && G[w].size > 1) || (eM && eF && eM !== eF && ((w.endsWith(eM) && isN(w.slice(0, -1) + eF)) || (w.endsWith(eF) && isN(w.slice(0, -1) + eM))));
  const partner = w => (G[w] && G[w].size > 1 ? w : w.endsWith(eM) ? w.slice(0, -1) + eF : w.slice(0, -1) + eM);
  out.indirect = { forms: Object.fromEntries(Object.keys(IF).sort().map(k => [k, top(IF[k])])),
    verbs: Object.fromEntries(Object.keys(out.verbs).filter(v => IV.has(v) && IN[v]).sort().map(v => [v, cnt(new Map([...IN[v].entries()].filter(([w]) => out.nouns[w] && ALIVE(w) && (!Object.keys(AGT).length || AGT[w]))))]).filter(([, m]) => Object.keys(m).length)) };
  /* (each being kept with its evidence: itself seen in both genders, or its other gender's noun; tools/checks/lang-grammar.js reads it) */
  out.indirect.beings = Object.fromEntries([...new Set([].concat(...Object.values(out.indirect.verbs).map(Object.keys)))].sort().map(w => [w, partner(w)]));
  out.contractions = Object.fromEntries(Object.keys(CT).map(w => [w, [...CT[w].entries()].sort((a, b) => b[1] - a[1])[0]]).filter(([w, [p, n]]) => n > 1 && w !== p.replace(' ', '') && Object.values(out.articles).includes(p.split(' ')[1])).sort((a, b) => b[1][1] - a[1][1]).map(([w, [p, n]]) => [w, { parts: p, n }]));
  out.pairs = Object.fromEntries(Object.keys(out.adjectives).filter(a => AN[a]).map(a => [a, cnt(new Map([...AN[a].entries()].filter(([w]) => out.nouns[w])))]).filter(([, m]) => Object.keys(m).length));
  out.subjects = Object.fromEntries(Object.keys(out.verbs).concat(Object.keys(out.past)).filter((v, i, A) => A.indexOf(v) === i && VS[v]).sort().map(v => [v, cnt(VS[v])]));
  out.pronouns = Object.fromEntries(persons.map(pn => [pn, out.pronouns[pn]]));
  /* EVERY SUBJECT PRONOUN OF EACH PERSON (ele, ela, você for 3|Sing), commonest first: a pronoun step accepts any of them */
  /* (a form mostly of this person, and mostly no object pronoun: never "se" or "lo", nor a mislabelled one) */
  const subjN = f => persons.reduce((n, pn) => n + ((PRO[pn] && PRO[pn].get(f)) || 0), 0), prs = f => ((POS[f] && POS[f].get('PRON')) || 0);
  out.pronounForms = Object.fromEntries(persons.map(pn => [pn, [...PRO[pn].entries()].filter(([f, n]) => n * 2 > subjN(f) && (CL[f] || 0) * 2 < prs(f) && mostly(f, 'PRON')).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(e => e[0])]));
  out.nouns = Object.fromEntries(Object.keys(out.nouns).sort().map(k => [k, out.nouns[k]])); out.verbs = Object.fromEntries(Object.keys(out.verbs).sort().map(k => [k, out.verbs[k]]));
  /* EACH KEPT WORD'S USES, COUNTED (owner, 31 Dec: an example is the commonest word, by the treebank) */
  const fq = {}; Object.keys(out.nouns).forEach(l => { fq[l] = LC['NOUN\t' + l] || 0; }); Object.keys(out.adjectives).forEach(l => { fq[l] = Math.max(fq[l] || 0, LC['ADJ\t' + l] || 0); }); Object.keys(out.verbs).concat(Object.keys(out.past)).forEach(l => { fq[l] = Math.max(fq[l] || 0, VN[l] || 0); });
  out.freq = Object.fromEntries(Object.keys(fq).sort().map(k => [k, fq[k]]));
  fs.writeFileSync(path.join(ROOT, row.grammar), JSON.stringify(out) + '\n');
  console.log('lang-grammar-records: ' + code + ' ' + Object.keys(out.nouns).length + ' nouns, ' + Object.keys(out.articles).length + ' articles, ' + Object.keys(out.pronouns).length + ' pronouns, ' + Object.keys(out.verbs).length + ' verbs, ' + Object.keys(out.adjectives).length + ' adjectives');
}
if (require.main === module) { const rows = require('./lib/lang-engine.js').langs(), want = process.argv[2];
  Object.keys(rows).filter(c => rows[c].ud && (!want || c === want)).forEach(c => run(c, rows[c])); }
/* THE FORMS A GRAMMAR FILE'S STEPS ASK (owner, 31 Dec: past tense persons, pronouns): every verb form and subject pronoun, which the records
   tools (tools/portuguese-records.js, tools/spanish-records.js) keep so each answer has its recorded pronunciation */
const forms = G => { G = G || {}; return [].concat(...['verbs', 'past', 'imperfect', 'future'].map(k => [].concat(...Object.values(G[k] || {}).map(Object.values)))).concat(...Object.values(G.pronounForms || {})).concat(Object.values((G.indirect || {}).forms || {})); };   /* (and the indirect object's lhe, le) */
module.exports = { run, forms };
