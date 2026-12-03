/* @family. — tools/checks/money-agreement.js MONEY IS A PART OF AN AGREEMENT (owner, 3 Dec; fact `site`: the money agreed in an agreement is
   one of its parts; fact `keeper`: no child is in the set of money). Judges the site whole, in the backend as it runs (tools/lib/backend-vm.js):
   a new lesson's money is written on its `agreement`, never on the lesson (backend/post-booking-shape.gs); the agreement's set
   (agreementSetPure_) holds the payer and the tutor and never a child; the old form (money on the lesson) still reads (lessonFlatPure_); a
   child's copy (lessonForViewerPure_) and every reply to a child (KID_PRICE_KEYS) carry no agreement. Each break is planted and must be caught.
   Run by tools/check.js. because: site.holds+keeper */
'use strict';
let B;
const lesson = () => ({ id: 'L1', payerId: 'P1', tutorId: 'T1', learnerId: 'C1', through: '', agreement: { set: ['P1', 'T1'], totalPence: 4000, perLessonPence: 2000, tutorPayPence: 3000 } });
function faults(text, plant) {
  B = B || require('../lib/backend-vm.js').load();
  const out = [], shape = plant && plant.shape != null ? plant.shape : text('backend/post-booking-shape.gs');
  if (/\bperLessonPence: price\.perLessonPence\b/.test(shape) && !/ls\.agreement = Object\.assign\(\{ set: agreementSet_\(ls\)/.test(shape)) out.push('post-booking-shape.gs: a new lesson\'s money is not written on its agreement');
  if (/\}, ours \? \{ totalPence/.test(shape)) out.push('post-booking-shape.gs: a new lesson carries money on itself');
  const setOf = plant && plant.setOf || B.$('agreementSetPure_');
  if (setOf({ payerId: 'C1', tutorId: 'T1' }, id => id === 'C1').indexOf('C1') !== -1) out.push('agreementSetPure_: a child is in the set of money');
  const flat = plant && plant.flat || B.$('lessonFlatPure_');
  if (flat({ perLessonPence: 7 }).perLessonPence !== 7 || flat(lesson()).perLessonPence !== 2000) out.push('lessonFlatPure_: the old or the new form of money does not read');
  const view = plant && plant.view || B.$('lessonForViewerPure_'), kid = view(lesson(), 'child');
  if (kid && (kid.agreement || kid.perLessonPence !== undefined || kid.totalPence !== undefined)) out.push('lessonForViewerPure_: a child is sent money');
  if ((plant && plant.kidKeys || B.$('KID_PRICE_KEYS')).indexOf('agreement') === -1) out.push('KID_PRICE_KEYS: an agreement is not withheld from every reply to a child');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'money written on a new lesson', shape: "paid: {}, bookedAt: now }, ours ? { totalPence: price.totalPence, perLessonPence: price.perLessonPence } : {}, seat || {});" },
    { what: 'a child in the set of money', setOf: ls => [ls.payerId, ls.tutorId] },
    { what: 'the old form unread', flat: ls => ({ perLessonPence: (ls.agreement || {}).perLessonPence }) },
    { what: 'a child sent the agreement', view: ls => ls },
    { what: 'an agreement in a reply to a child', kidKeys: ['rate'] }],
  fail: 'keep money on the agreement, its set those who agreed and never a child',
  pass: 'money on the agreement, no child in its set'
};
