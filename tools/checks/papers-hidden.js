/* @family. — tools/checks/papers-hidden.js A PAPER THE WALK FAILED IS NOT OFFERED UNTIL ITS WORDS CHANGE (owner, 25 Dec: nothing half-made
   shows; tools/lib/paper-hidden.js): failing and unchanged, hidden; failing but re-read since (a row's checksum moved), shown again for the
   next walk; passing, shown. A paper the last walk hid is not offered, so the next walk cannot see it: it stays hidden (carried), unless
   that walk walked it and it passed. Planted: the last walk's hidden papers dropped. because: owner */
'use strict';
const H = require('../lib/paper-hidden.js');
module.exports = { fail: 'a paper the walk failed must be hidden until its words change, and shown again once they do',
  pass: 'failing papers hidden while unchanged; a re-read paper shown again; passing papers shown',
  breaks: [{ what: 'the last walk\'s hidden papers dropped', p: 'drop' }, { what: 'the walk kept once, at its end', p: 'once' }, { what: 'the hidden papers walked last', p: 'last' }, { what: 'the file written only at the end', p: 'kept' }, { what: 'the slices routed', p: 'routed' }, { what: 'the parts joined by union', p: 'join' }],
  run: (t, tr, plant) => { const carried = plant && plant.p === 'drop' ? (file => file) : H.carried;
    const rows = [{ row_id: 'Q-A-1', paper_id: 'P-A' }, { row_id: 'Q-A-2', paper_id: 'P-A' }, { row_id: 'Q-B-1', paper_id: 'P-B' }, { row_id: 'D-P-A', paper_id: 'P-A' }];
    const sums = { 'Q-A-1': 'x', 'Q-A-2': 'y', 'Q-B-1': 'z' }, f = JSON.parse(JSON.stringify(H.made({ 'P-A': ['junk:copyright'] }, rows, sums))), bad = [];
    if (![...H.hiddenNow(f, rows, sums)].includes('P-A')) bad.push('a failing paper, unchanged, was offered');
    if (H.hiddenNow(f, rows, sums).has('P-B')) bad.push('a paper that passed was hidden');
    if (H.hiddenNow(f, rows, Object.assign({}, sums, { 'Q-A-2': 'new' })).size) bad.push('a failing paper re-read since stayed hidden');
    /* the next walk sees only P-B (P-A is no longer offered): P-A stays hidden; a walk that walked P-A and passed it shows it */
    const next = carried(H.made({}, rows, sums), f, ['P-B']);
    if (!H.hiddenNow(next, rows, sums).has('P-A')) bad.push('a paper the last walk hid, not walked now, was offered again');
    if (carried(H.made({}, rows, sums), f, ['P-A', 'P-B']).failed['P-A']) bad.push('a hidden paper walked again and passed stayed hidden');
    /* (30 Dec: the walk killed at 45 minutes, run after run, its one file never kept, 1,989 papers hidden by a 26 Dec walk) the walk goes in
       parts, the hidden papers first, each part's file kept at once */
    const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
    let wf = R('.github/workflows/paper-walk.yml'), pc = R('tools/paper-cards.js');
    if (plant && plant.p === 'once') wf = wf.replace(/ --hidden papers-hidden-\$\{\{ matrix\.part \}\}\.json/g, '');
    if (plant && plant.p === 'last') pc = pc.replace('const o = l.filter(p => FIRST.has(p.id)).concat(l.filter(p => !FIRST.has(p.id)))', 'const o = l');
    const parts = /--part \$\{\{ matrix\.part \}\}\/\d [^\n]*--hidden papers-hidden-\$\{\{ matrix\.part \}\}\.json[^\n]*\n(?:[^\n]*\n){0,3}?\s*name: paper-walk-part-\$\{\{ matrix\.part \}\}\n\s*path: \|\n(?:\s+[^\n]+\n)*?\s+papers-hidden-\$\{\{ matrix\.part \}\}\.json/.test(wf) ? 2 : 0;
    /* each paper's entry from the part that walked it (parts side by side, each carrying the last walk's entries for the rest) */
    const joined = plant && plant.p === 'join' ? ((pr, ps) => ({ failed: Object.assign({}, ...ps.map(x => x.failed)) })) : H.joined;
    const j = joined(f, [{ walked: ['P-A'], failed: {} }, { walked: ['P-B'], failed: Object.assign({}, f.failed, { 'P-B': { classes: ['no-cards'], sum: 's' } }) }]);
    if (j.failed['P-A'] || !j.failed['P-B']) bad.push('the parts\' hidden files are not joined by the part that walked each paper: ' + JSON.stringify(Object.keys(j.failed)));
    if (/^\s*\[ -f [^\]]+\] && /m.test(wf)) bad.push('a part starts with `[ -f FILE ] && …`: under bash -e it fails the part when the file is not there yet (30 Dec: part 1 failed at once)');
    if (plant && plant.p === 'kept') pc = pc.replace('res[p.id] = { F, C }; KEEP.write(walk);', 'res[p.id] = { F, C };');
    if ((wf.match(/timeout -k \d+ \d+m node tools\/paper-cards\.js/g) || []).length < 1) bad.push('a walk part runs with no timeout of its own: a starved runner never stops it (30 Dec: 48 minutes past its step\'s 32)');
    if (!/res\[p\.id\] = \{ F, C \}; KEEP\.write\(walk\);/.test(pc) || !/process\.once\('SIGTERM'/.test(pc)) bad.push('the walk writes its hidden file only at its end: a part stopped by its time keeps nothing');
    if (plant && plant.p === 'routed') pc = pc.replace('if (UNHIDE.size) await c.addInitScript(', "if (UNHIDE.size) await c.route('**/data/q/**/*.json*', ");
    if (/c\.route\('\*\*\/data\/q\//.test(pc) || !/if \(UNHIDE\.size\) await c\.addInitScript\(/.test(pc)) bad.push('the hidden papers are shown by routing every slice through the walk (30 Dec: 250-275 s a paper, 23 papers a part), not in the page');
    if (parts < 2) bad.push('the walk keeps its hidden file once, at its end: a walk killed part-way keeps nothing (' + parts + ' part(s) kept)');
    if (!/const o = l\.filter\(p => FIRST\.has\(p\.id\)\)\.concat\(l\.filter\(p => !FIRST\.has\(p\.id\)\)\)/.test(pc)) bad.push('the papers hidden as the walk began are not walked first');
    return bad; } };
