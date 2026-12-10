#!/usr/bin/env node
/* @step — the profile-roles check (rule 1.75, rewritten 1 Dec against the one access rule, js/access.js `sees_`): signed in as each role, every price field is shown (owner, 9 Dec: prices are hidden from nobody), and Find holds something for each */
/* @family. — tools/profile-roles.js THE PROFILE-ROLES CHECK (rule 1.75, owner 20 Nov; root plan 1 Dec). The hand-made Settings doors it held are
   gone (docs/root-plan.md); what it guards is now the one access rule. For each role (child, family, tutor, admin) the served app (bundles,
   tools/lib/payload.json as the backend's answer, an iPhone 13) is signed in and asked, for every record Find holds and every price field its
   kind keeps (kinds.json `details.price.fields`), whether `sees_` shows it. Any role denied a price, or a role whose Find is
   empty (the app did not start) fails the build. `--prove` breaks the rule and fails unless the break is caught. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
'use strict';
const SB = require('./lib/site-browser.js');
/* NO ROLES (owner, 9 Dec: every account the same): a member's account (a made-up child's, a carer's and a teacher's alike) and the owner's. */
const ROLES = [['a member', 'child'], ['a carer', 'family'], ['a teacher', 'tutor'], ['the owner', 'admin']].map(([see, u]) => ({ see, user: SB.USERS[u] }));

const PROVE = process.argv.indexOf('--prove') !== -1;

async function run() {
  const look = async (role, brk) => {
    const pg = await SB.open({ user: role.user, words: false, ready: () => typeof DATA !== 'undefined' && DATA && (DATA.tutors || []).length && DATA.permissions && typeof sees_ === 'function' && typeof stuffItemsBuild_ === 'function' });
    try {
      if (brk) await pg.evaluate(() => { const was = sees_; sees_ = (x, f, u) => ((ITEM_KINDS.prices || []).indexOf(f) !== -1 ? false : was(x, f, u)); });
      return await pg.evaluate(() => {
        const items = stuffItemsBuild_(), shown = [], hidden = [];
        const prices = () => ITEM_KINDS.prices || []; /* the price detail's fields, every kind alike */
        items.forEach(x => prices(x.kind).forEach(f => (sees_(x, f) ? shown : hidden).push(x.kind + '.' + f)));
        /* and every kind's price fields on a stand-in record, so a role with no priced record in Find is still asked */
        Object.keys(ITEM_KINDS.kinds || {}).forEach(k => prices(k).forEach(f => (sees_({ kind: k }, f) ? shown : hidden).push(k + '.' + f)));
        /* WITHIN WHAT CARERS ALLOW, run (persons): a record whose Find kind is not among the allowed is not drawn, one whose kind is, is,
           and none allowed is no limit. because: persons */
        const allow = [], x = items.find(i => facetOwn_(facetDef_('type'), i).length), was = USER && USER.allows;
        if (USER && x) { const own = facetOwn_(facetDef_('type'), x)[0];
          [[[{ field: 'type', value: 'zz-no-kind' }], false], [[{ field: 'type', value: own }], true], [[], true]].forEach(([a, want]) => {
            USER.allows = a; if (sees_(x) !== want) allow.push((want ? 'hides' : 'shows') + ' ' + own + ' when allowed ' + JSON.stringify(a)); });
          USER.allows = was; } else allow.push('no record with a Find kind to ask');
        return { n: items.length, shown, hidden, allow };
      });
    } finally { await pg.close(); }
  };
  try {
    const judge = got => {
      const bad = [];
      ROLES.forEach((role, i) => {
        const g = got[i];
        if (!g.n) bad.push(role.see + ': Find holds nothing — the app did not start');
        if (g.allow.length) bad.push(role.see + ': not within what carers allow: ' + g.allow.join('; '));
        if (g.hidden.length) bad.push(role.see + ' denied a price: ' + [...new Set(g.hidden)].slice(0, 5).join(', '));
      });
      return bad;
    };
    const got = await Promise.all(ROLES.map(r => look(r)));
    const bad = judge(got);
    console.log('profile-roles: ' + ROLES.length + ' roles, ' + bad.length + ' wrong');
    console.log('  by role: ' + ROLES.map((r, i) => r.see + ' ' + got[i].n + ' records, ' + got[i].shown.length + ' prices shown').join(', '));
    bad.forEach(x => console.log('  ' + x));
    if (bad.length) throw new Error('profile-roles: ' + bad.length + ' wrong');
    if (PROVE) {
      const broke = judge(await Promise.all(ROLES.map(r => look(r, true))));
      if (!broke.length) throw new Error('profile-roles --prove: a rule that hides prices was not caught');
      console.log('  --prove: the break was caught (' + broke.length + ')');
    }
  } finally { await SB.done(); }
}
module.exports = { run };
if (require.main === module) run().catch(e => { console.error(e.message || e); process.exit(1); });
// @check (tools/check.js runs it in CI)
