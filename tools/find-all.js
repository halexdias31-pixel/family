/* FIND KNOWS EVERY NEXT CHOICE (shell.js oneFacet_ offers only the first facet of them, owner 4 Dec) (because: site.form+should.still): js/view.js nextFacets returns every value of every unchosen facet that
   splits what is in view, each in the group of its own end (the first, in should's order, of the cards it keeps: ITEM_KINDS.ends), the
   groups in that order, and no score picks one facet for the person; js/shell.js nextRows_ draws every group, a row each. The check runs nextFacets itself on a small made-up list. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
function faults(view, shell) {
  const out = [];
  if (/Math\.log2|entropy/i.test(view)) out.push('view.js picks a facet by a score (entropy): the site chooses for the person');
  if (!/next\.forEach\(g => g\.forEach\(\(\{ facet, values \}\)/.test(shell)) out.push('shell.js no longer draws every group nextFacets gives');
  const facets = [{ field: 'level', sort_order: 2 }, { field: 'topic', sort_order: 1 }, { field: 'kindLabel', sort_order: 0 }, { field: 'same', sort_order: 3 }];
  const items = [{ kind: 'q', level: 'a', topic: 't1', kindLabel: 'Q', same: 's' }, { kind: 'q', level: 'b', topic: 't2', kindLabel: 'Q', same: 's' },
    { kind: 'm', level: 'a', topic: 't1', kindLabel: 'M', same: 's' }];
  const ctx = { STUFF: { filters: [] }, ITEM_KINDS: { ends: ['learn', 'teach'], endOf: { m: 'learn', q: 'teach' } },
    facetOrder_: () => facets.slice().sort((a, b) => a.sort_order - b.sort_order), facetOwn_: (f, x) => (x[f.field] ? [x[f.field]] : []),
    spellKey_: v => String(v), facetWhy_: () => '', facetValues: (l, f) => [...new Set(l.map(x => x[f.field]).filter(Boolean))] };
  try {
    vm.createContext(ctx); vm.runInContext(view.slice(view.indexOf('const endAt_'), view.indexOf('/* ANY OTHER PART IS A FIELD')), ctx);
    const got = vm.runInContext('nextFacets', ctx)(items).map(g => g.map(c => c.facet.field + '=' + c.values.join('/')).join(',')).join(' | ');
    if (got !== 'kindLabel=M,topic=t1,level=a | kindLabel=Q,topic=t2,level=b') out.push('nextFacets gave "' + got + '", not every splitting answer in its own end\'s row, in the door order');
  } catch (e) { out.push('nextFacets did not run: ' + e.message); }
  return out;
}
function prove() {
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), v = rd('js/view.js'), s = rd('js/shell.js');
  if (faults(v, s).length) throw new Error('find-all --prove: the real code was flagged before the test');
  if (!faults(v.replace('function nextFacets', 'const h = Math.log2(2);\nfunction nextFacets'), s).length) throw new Error('find-all --prove: an entropy pick was not caught');
  if (!faults(v.replace("if (!at.has(k) || e < at.get(k)) at.set(k, e);", "if (!at.has(k)) at.set(k, 0);"), s).length) throw new Error('find-all --prove: a pill out of its end\'s row was not caught');
  if (!faults(v.replace("map(k => Object.assign(rows.get(k), { end: k }))", "map(k => Object.assign(rows.get(k), { end: k })).reverse()"), s).length) throw new Error('find-all --prove: rows out of should\'s order were not caught');
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(rd('js/view.js'), rd('js/shell.js'));
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  console.log('find-all: every next choice shows at once, in one row, in should\'s order of their ends');
}
module.exports = { faults };
// @check --prove (tools/check.js runs it in CI)
