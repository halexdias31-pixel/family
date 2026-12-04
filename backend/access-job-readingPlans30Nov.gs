/* READING PLANS ARE THE PERSON'S OWN (owner, 30 Nov: "they are my own facts, not code; other people would have different plans, or none"):
   a plan is { id, name, loop, parts: [[file under data/, first chapter, last chapter]], cuts? } in that person's own `todo` cell (`plans`),
   read only by them. Unit: the chapter; pace: one chapter a reading, or `cuts` (the chapter index each reading starts at). The site's old
   generated tracks file (fetched at its last commit, so it is never in the repo again) becomes the owner's plans. Backup tab first, read back;
   the size cap; the cell read back; plans already there is "nothing to do". */
const PLANS_FROM = 'https://raw.githubusercontent.com/halexdias31-pixel/family/3834cf853be5bc76266136c63fb59f8f3b1d6f91/data/tracks.json';
function plansFromTracksPure_(T) {
  return ((T && T.tracks) || []).map(tr => { const parts = [], cuts = []; let n = 0;
    (tr.passages || []).forEach(p => { cuts.push(n); (p.parts || []).forEach(([f, c]) => { n++; const l = parts[parts.length - 1];
      if (l && l[0] === f && l[2] === c - 1) l[2] = c; else parts.push([f, c, c]); }); });
    const o = { id: S(tr.id), name: S(tr.name), loop: !!tr.loop, parts };
    if (!cuts.every((x, i) => x === i)) o.cuts = cuts;
    return o; });
}
function proofReadingPlans_() {
  const me = read(TAB.people).rows.find(r => isOwner_(r));
  let got = null; try { got = JSON.parse(S(me && me.todo)); } catch (e) { got = null; }
  const have = got && Array.isArray(got.plans) ? got.plans.map(p => S(p && p.id)) : [];
  const want = [].concat(...((got && got.lists) || []).map(L => (L && L.items) || [])).map(it => (it && it.tracks) || [])
    .reduce((a, b) => a.concat(b), []).map(t => S(t).split('=')[1]).filter(Boolean);
  const miss = want.filter(id => have.indexOf(id) < 0);
  return miss.length ? miss.length + ' reading track(s) with no plan of their own' : '';
}
const readingPlansJob_ = () => Object.assign(ownerTodoJob_(got => {
  if (!Array.isArray(got.lists) || (Array.isArray(got.plans) && got.plans.length)) return null;
  const res = UrlFetchApp.fetch(PLANS_FROM, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('the old tracks file did not load (' + res.getResponseCode() + ') - nothing changed');
  const plans = plansFromTracksPure_(JSON.parse(res.getContentText()));
  if (!plans.length || plans.some(p => !p.id || !p.parts.length)) throw new Error('the old tracks file held no plans - nothing changed');
  got.plans = plans; return got; }), { said: () => 'reading plans on the owner\'s own record' }); /* a migrate_ job. because: should.oneway */
