#!/usr/bin/env node
/* @family. — tools/business-profile.js THE BUSINESS PROFILE CHECK (rule 1.75, owner 28 Nov: the business is an account like any other). Three things a
   parent would notice: (1) Find › Profiles has the business's profile card, and it shows the contact email, phone, ICO number, insurer and safeguarding
   lead from the settings rows (made-up values here), with its policies linked; (2) no house number or street ever reaches a phone: the payload's policy
   and config carry only the town and area (`policyArea_`, core.gs), the policy pages' [address] fills with the same area; (3) only an admin may edit
   it (`business:save`, the item table and the handler both), and only an admin's card offers Edit. --prove breaks each and fails if a break is missed. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, report, main } = require('./lib/gen.js');
const { load } = require('./lib/backend-vm.js');
const { app } = require('./lib/jsdom-app.js');

/* MADE-UP DETAILS ONLY (never a real one in the repo). */
const CFG = { policy_email: 'hello@example.org', policy_phone: '+44 7700 900000', policy_address: '12 Example Road, Sampleton, Testford, ZZ1 1ZZ',
  policy_ico: 'ZA000000', policy_insurer: 'Example Mutual', policy_dsl_name: 'Ann Example', policy_deputy_dsl: 'Bob Example', films_folder: 'x' };
const AREA = 'Sampleton, Testford';
const STREETISH = ['12', 'Example Road', 'ZZ1'];
/* MORE SHAPES OF ADDRESS: each one's area, and what may never be left of it. */
const SHAPES = [['Flat 3, 7 Mill Lane, Old Town, Exampleton, EX1 2AB', 'Old Town, Exampleton', ['Mill Lane', '7', 'Flat']],
  ['21 High Street\nSampleton\nZZ9 9ZZ', 'Sampleton', ['High Street', '21']], ['Rose Cottage, Church Lane, Littleby, Exshire', 'Littleby, Exshire', ['Church Lane', 'Rose Cottage']],
  ['', '', []]];

function backendFaults(B) {
  const bad = [];
  const pol = B.policyContacts_(CFG), pub = JSON.stringify({ policy: pol, vars: B.configPublic_(CFG) });
  if (pol.address !== AREA) bad.push('the area of the made-up address is "' + pol.address + '", not "' + AREA + '"');
  STREETISH.forEach(w => { if (pub.indexOf(w) !== -1) bad.push('the public payload carries "' + w + '" of the home address'); });
  SHAPES.forEach(([a, want, never]) => {
    const got = B.policyArea_(a);
    if (got !== want) bad.push('policyArea_(' + JSON.stringify(a) + ') is "' + got + '", not "' + want + '"');
    never.forEach(w => { if (got.indexOf(w) !== -1) bad.push('policyArea_ keeps "' + w + '"'); });
  });
  ['anyone', 'member', 'child'].forEach(r => { if (B.itemMay_('business', 'save', r)) bad.push('a ' + r + ' may save the business profile'); });
  if (!B.itemMay_('business', 'save', 'admin')) bad.push('an admin may not save the business profile');
  /* THE HANDLER REFUSES A NON-ADMIN TOO, whatever the gate said. */
  B.$('findPerson = (a, id) => id === "P-ADMIN" ? { personId: id, role: "Admin" } : id ? { personId: id, role: "Client" } : null;'
    + 'read = () => { throw new Error("read the sheet for a non-admin"); }; jsonOut = o => o; refuse_ = () => ({ refused: true });');
  let r;
  try { r = B.postBusinessSave_({ personId: 'P-PARENT', set: { policy_email: 'x@example.org' } }); } catch (e) { r = { threw: String(e.message) }; }
  if (!r || !r.refused) bad.push('postBusinessSave_ did not refuse a parent: ' + JSON.stringify(r));
  return bad;
}

async function siteFaults(A, mutate) {
  const bad = [], ev = s => A.w.__ev(s);
  ev('DATA.policy = ' + JSON.stringify(A.policy) + '; BUSINESS_ED_ = null;');
  if (mutate) ev(mutate);
  const items = ev('profileDoorItems_()'), biz = items.find(x => x.row && x.row.business);
  if (!biz) return ['Find › Profiles has no business profile'];
  if (biz.kind !== 'person') bad.push('the business profile is a ' + biz.kind + ' card, not a person card');
  if ((biz.profileType || []).indexOf('Business') < 0) bad.push('the business profile is not under Profiles › Business');
  if (biz.name !== '@family.') bad.push('the business profile is named "' + biz.name + '"');
  const body = JSON.stringify(ev('personDoorBody_(' + JSON.stringify(biz.row) + ')'));
  [CFG.policy_email, CFG.policy_phone, CFG.policy_ico, CFG.policy_insurer, CFG.policy_dsl_name, AREA].forEach(v => {
    if (body.indexOf(v) === -1) bad.push('the business profile does not show "' + v + '"');
  });
  if (!/privacy-notice\.md/.test(body) || !/safeguarding-policy\.md/.test(body)) bad.push('the business profile does not link the policies');
  STREETISH.forEach(w => { if (body.indexOf(w) !== -1) bad.push('the business profile shows "' + w + '" of the home address'); });
  const filled = ev('policyFill_("Contact: [address].")');
  if (filled !== 'Contact: ' + AREA + '.') bad.push('a policy page\'s [address] reads "' + filled + '"');
  const tiles = JSON.stringify(ev('peopleOpts_(' + JSON.stringify(biz.row) + ')') || []);
  if (!/business-edit/.test(tiles)) bad.push('an admin\'s business profile offers no Edit');
  ev('window.__keepUser = USER; USER = Object.assign({}, USER, { role: "Client", roles: ["client"] });');
  const theirs = JSON.stringify(ev('peopleOpts_(' + JSON.stringify(biz.row) + ')') || []);
  ev('USER = window.__keepUser;');
  if (/business-edit/.test(theirs)) bad.push('a parent\'s business profile offers Edit');
  return bad;
}

async function run() {
  const prove = process.argv.includes('--prove');
  const B = load({ at: true });
  const bad = backendFaults(B);
  const payload = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'lib', 'payload.json'), 'utf8'));
  const A = await app(payload);
  A.policy = B.policyContacts_(CFG);
  try {
    bad.push(...await siteFaults(A));
    if (prove) {
      /* EACH BREAK MUST BE CAUGHT. */
      const missed = [];
      const backBreaks = [['the whole address public', 'policyArea_ = a => String(a)'], ['the address row sent', 'CONFIG_PRIVATE.splice(CONFIG_PRIVATE.indexOf(POLICY_ADDRESS_KEY), 1)'],
        ['a parent may save', 'ITEM_PERMISSIONS["business:save"] = ["member", "admin"]']];
      backBreaks.forEach(([what, code]) => { const C = load({ at: true }); C.$(code); if (!backendFaults(C).length) missed.push(what); });
      const siteBreaks = [['no email shown', 'const __r = businessRow_; businessRow_ = () => Object.assign(__r(), { email: "" });'],
        ['Edit for everybody', 'businessEdMay_ = () => true;'], ['no business profile', 'businessRow_ = () => ({ personId: "business" });']];
      for (const [what, code] of siteBreaks) {
        const A2 = await app(payload); A2.policy = A.policy;
        try { if (!(await siteFaults(A2, code)).length) missed.push(what); } finally { A2.close(); }
      }
      if (missed.length) bad.push('proved by mutation: missed ' + missed.join(', '));
      console.log('  --prove: ' + (missed.length ? 'break(s) missed: ' + missed.join(', ') : 'every break caught (' + backBreaks.concat(siteBreaks).map(b => b[0]).join(', ') + ')'));
    }
  } finally { A.close(); }
  console.log('business-profile: the profile, ' + SHAPES.length + ' more addresses, the payload, the policy fill and four tiers asked; ' + bad.length + ' wrong');
  report('business-profile', bad, 'business profile fault(s)');
}
module.exports = { run };
main(module, run);
