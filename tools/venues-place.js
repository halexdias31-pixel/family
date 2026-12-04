#!/usr/bin/env node
/* @family. — tools/venues-place.js VENUES ARE OF THE ONE PLACE KIND (owner, 4 Dec; docs/owner-queue.md "Patches to unify"): a venues row
   is a place thing (store-lessons.gs venuePlacePure_: town the address, a Meet link `meet`, every other cell under its own name) that reads
   back exactly; the move venues-places-4dec has a backup and a proof and deletes nothing; allPlaces_ reads things alone once it is proven.
   `--prove` breaks each rule on a copy and fails unless caught; every place one thing. because: site.holds+should.once */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function sources() { return { st: rd('backend/store-lessons.gs'), jobs: rd('backend/access-jobs.gs'), job: rd('backend/access-job-venuesPlaces4Dec.gs'), sh: rd('js/shared-things.js') }; }
const fn = (src, name) => (new RegExp('function ' + name + '\\([\\s\\S]*?\\n\\}').exec(src) || [''])[0];
function pure(s) {
  const p = s.st.slice(s.st.indexOf('/* ---------- PURE'), s.st.indexOf('/* ---------- WHERE THEY ARE READ'));
  try { return new Function('S', s.sh + '\nconst jsonOr_ = (v, d) => { const x = thingJson_(v); return x === undefined ? d : x; };\nconst agreementIdOf_ = l => "A-" + S(l);\n' + p +
    '; return { venuePlacePure_, placeThingPure_, placeJoinPure_, sameDeepPure_ };')(v => (v === undefined || v === null ? '' : String(v))); } catch (e) { return null; }
}
const MEET = 'https://meet.google.com/abc-defg-hij', meetOf = v => (/^https:\/\/meet\.google\.com\//.test(String(v || '')) ? v : '');
const RULES = [
  { id: 'shape', say: 'a venues row is a place thing that reads back exactly',
    bad: s => { const P = pure(s); if (!P || !P.venuePlacePure_) return ['store-lessons.gs: no venuePlacePure_ that runs'];
      const out = [], a = P.venuePlacePure_({ venue_id: 'V1', name: 'Hall', town: 'Town', postcode: 'AB1 2CD', cost_per_hour: '20', focus: '', _row: 3 }, meetOf),
        b = P.venuePlacePure_({ venue_id: 'V2', name: 'Online', link: MEET }, meetOf);
      if (a.id !== 'V1' || a.address !== 'Town' || 'town' in a || 'focus' in a || '_row' in a || a.cost_per_hour !== '20' || !a.venue) out.push('a venue is not said in the place words: ' + JSON.stringify(a));
      if (b.meet !== MEET || 'link' in b) out.push('a venue with a Meet link is not online by its link');
      [a, b].forEach(p => { if (!P.sameDeepPure_(P.placeJoinPure_(P.placeThingPure_(p, 'K')), p)) out.push(p.id + ' does not read back'); });
      return out; } },
  { id: 'job', say: 'the move has a backup and a proof, and deletes nothing',
    bad: s => (/id: 'venues-places-4dec', proof: \(\) => proofVenuesPlaces_\(\), backups: \['backup_venues_places_4dec'\]/.test(s.jobs) ? [] : ['access-jobs.gs: no venues-places-4dec with its proof and backup'])
      .concat(/\bdrop\b|deleteRow|clearContent|\.clear\(/.test(s.job) ? ['the move deletes'] : []) },
  { id: 'read', say: 'allPlaces_ reads things alone once the move is proven',
    bad: s => (/PROVEN_venues-places-4dec[\s\S]*?if \(VENUES_MOVED_\) return kept;/.test(fn(s.st, 'allPlaces_')) ? [] : ['allPlaces_ reads venues after the move'])
      .concat(/venuePlacePure_\(v, lessonMeet_\)/.test(fn(s.st, 'allPlaces_')) ? [] : ['allPlaces_ shapes a venue its own way']) },
];
function faults(s) { const out = []; RULES.forEach(r => r.bad(s).forEach(b => out.push(r.id + ' (' + r.say + '): ' + b))); return out; }
const BREAKS = {
  shape: s => { s.st = s.st.replace("town: 'address'", "town: 'town'"); },
  job: s => { s.job += '\nfunction x_() { sh.deleteRow(2); }'; },
  read: s => { s.st = s.st.replace('if (VENUES_MOVED_) return kept;', ''); },
};
function prove(base) {
  const missed = [];
  Object.keys(BREAKS).forEach(id => { const s = JSON.parse(JSON.stringify(base)); BREAKS[id](s); if (!faults(s).some(f => f.indexOf(id + ' ') === 0)) missed.push(id); });
  if (missed.length) throw new Error('venues-place --prove: not caught: ' + missed.join(', '));
  console.log('venues-place --prove: every break caught (' + Object.keys(BREAKS).length + ')');
}
if (require.main === module) {
  const s = sources();
  if (process.argv.includes('--prove')) prove(s);
  const f = faults(s);
  if (f.length) { console.error('venues-place: ' + f.length + ' fault(s):\n  ' + f.join('\n  ')); process.exit(1); }
  console.log('venues-place: a venue is a place thing, moved with a backup and a proof, read from things alone once proven');
}
module.exports = { faults, RULES };
// @check --prove (tools/check.js runs it in CI)
