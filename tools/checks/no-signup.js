/* @family. — tools/checks/no-signup.js NOBODY SIGNS UP (owner.json decisions, People: only the owner makes accounts): no `register` post
   in kinds.json, no postRegister_ in the backend, no Create account choice (`sign-create`) or register call in js/, and the owner's own way
   (a person saved with no row yet, backend/post-family.gs postPersonSave_, which asks ownerOnly_ first) still makes the account. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const out = [], get = f => { const t = read(f); return plant && plant.file === f ? plant.edit(t) : t; };
  const kj = get('data/settings/schema.json');
  if (/"name":\s*"(register|sign-create)"/.test(kj)) out.push('kinds.json posts a sign-up action');
  tracked.filter(f => /^backend\/[\w-]+\.gs$/.test(f)).forEach(f => { if (/function postRegister_\(/.test(get(f))) out.push(f + ': a sign-up handler'); });
  tracked.filter(f => /^js\/[\w-]+\.js$/.test(f) && !require('./card-keys-read.js').GEN.test(f)).forEach(f => { const t = get(f);
    if (/sign-create|action:\s*'register'/.test(t)) out.push(f + ': a sign-up choice or register call'); });
  const fam = get('backend/post-family.gs');
  if (!/function postPersonSave_\([\s\S]*?newId_\('P'\)[\s\S]*?came_from: 'admin'/.test(fam)) out.push('the owner can no longer make an account (postPersonSave_)');
  if (!/function postPersonSave_\(body, action, began\) \{\n  \{ const no = ownerOnly_\(body\); if \(no\) return no; \}/.test(fam)) out.push('making a person is not the owner\'s alone');
  return out;
}
module.exports = { run, fail: 'someone can sign up, or the owner cannot make an account', pass: 'nobody signs up; the owner makes accounts',
  breaks: [{ what: 'Create account back', file: 'js/sign.js', edit: t => t + "\nconst X_ = () => pill_('choice', { do: 'sign-create' });" },
    { what: 'register posted', file: 'data/settings/schema.json', edit: t => t.replace('"name": "clientError"', '"name": "register"') },
    { what: 'owner path gone', file: 'backend/post-family.gs', edit: t => t.replace("came_from: 'admin'", "came_from: 'x'") },
    { what: 'anyone makes a person', file: 'backend/post-family.gs', edit: t => t.replace(/(function postPersonSave_\(body, action, began\) \{\n)  \{ const no = ownerOnly_\(body\); if \(no\) return no; \}\n/, '$1') }] };
