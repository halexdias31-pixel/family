/* @family. — access-job-ownRoom28Dec.gs THE OWNER'S OWN ROOM IN THE ROOM ORGANISER (owner, 28 Dec: photos of his room sent, "the room
   organiser has to be able to see all this and then try to make the optimum layout"). No AI: nothing on the site reads photos, so his room was
   written down once from them by hand, as the organiser's own plain numbers (js/view.js roomParse_ lines, cm), and set here as his Docket
   cell's `room`, the one place his room organiser card reads (roomOwn_): private to him like the rest of his Docket. Every object is one of the
   organiser's kinds (data/room.json shapes and kinds); ", now N" says where it stands now (the card draws it as it is, then the
   suggested arrangement, roomBest_); ", on N" is furniture that never moves (the mattress, the wardrobe). Only `room` is set; every task kept, through
   the one Docket write. Done once: proven when his cell's room reads these lines. because: owner */
const OWN_ROOM_ = [
  'shelves Left shelves by the window: 5 x 90 x 45, 180 tall, holds 70 kg',
  'shelves Left shelves by the door: 5 x 90 x 45, 180 tall, holds 70 kg',
  'shelves Right shelves: 5 x 90 x 45, 180 tall, holds 70 kg',
  'surface On top of the wardrobe: 140 x 60 at 200, 40 clear',
  'surface On top of the left shelves: 180 x 45 at 180, 55 clear',
  'surface On top of the right shelves: 90 x 45 at 180, 55 clear',
  'surface Windowsill: 100 x 15 at 90, 40 clear',
  'surface Bed space: 190 x 90 at 0',
  'surface Wardrobe floor: 140 x 60 at 0, 210 clear, holds 200 kg',
  'surface Middle of the floor: 100 x 60 at 0, 100 clear, holds 100 kg, walkway',
  'surface Floor by the right shelves: 160 x 50 at 0, 100 clear, holds 100 kg, walkway',
  'surface Floor beside the bed: 150 x 40 at 0, 100 clear, holds 100 kg',
  'Floor mattress: 190 x 90 x 20 heavy daily bed, on 20',
  'Wardrobe: 140 x 60 x 200 heavy daily clothes, on 21',
  'Barbell: 150 x 30 x 30 heavy weekly sport, now 22',
  'Weight bench: 110 x 45 x 45 heavy weekly sport, on 23',
  '3D printer: 50 x 45 x 50 heavy weekly 3d printing, now 2',
  'Prusa kit box: 50 x 40 x 30 heavy rarely 3d printing, now 7',
  'Boot box: 50 x 35 x 15 medium rarely clothes, now 3',
  'Boot box: 50 x 35 x 15 medium rarely clothes, now 8',
  'Lotion: 10 x 8 x 30 light daily toiletries, now 3',
  'Tablet case: 20 x 3 x 28 light weekly electronics, now 3',
  'Rice cakes: 25 x 12 x 25 light daily food, now 9',
  'Water bottles: 20 x 10 x 33 medium daily food, now 7',
  'Football: 22 x 22 x 22 light weekly sport, now 5',
  'PowerPlay box: 60 x 40 x 10 medium rarely games, now 10',
  'Delivery bag: 45 x 30 x 40 light weekly work, now 17',
  'Storage box: 40 x 40 x 30 light rarely storage, now 17',
  'Storage box: 40 x 40 x 30 light rarely storage, now 17',
  'Storage box: 40 x 40 x 30 light rarely storage, now 17',
  'Storage box: 40 x 40 x 30 light rarely storage, now 16',
  'Storage box: 40 x 40 x 30 light rarely storage, now 18',
  'Storage box: 40 x 40 x 30 medium rarely storage, now 4',
  'Storage box: 40 x 40 x 30 medium rarely storage, now 6',
  'Storage box: 40 x 40 x 30 medium rarely storage, now 12',
  'Storage box: 50 x 40 x 30 medium rarely storage, now 22',
  'Storage box: 50 x 40 x 30 medium rarely storage, now 22',
  'Storage box: 50 x 40 x 30 medium rarely storage, now 23',
  'Paper bags: 40 x 40 x 25 light rarely storage, now 13',
  'Pet carrier: 50 x 35 x 32 light rarely storage, now 12',
  'Padded envelope: 30 x 25 x 3 light rarely storage, now 22',
  'Flat panel: 60 x 5 x 50 medium rarely electronics, now 23',
  'Desk lamp: 20 x 20 x 45 light daily electronics, now 16',
  'Speaker: 18 x 7 x 7 light daily electronics, now 19',
  'Headphones: 20 x 18 x 20 light daily electronics, now 20',
  'Headphones: 20 x 18 x 20 light daily electronics, now 20'
].join('\n');
function ownRoomLeft_() {
  const me = ownerMe_(), got = me ? cellOf_(S(me.todo)) : null;
  if (!me || !got || !Array.isArray(got.lists) || got.room === OWN_ROOM_) return [];
  return [{ id: S(me.person_id), person_id: S(me.person_id), todo: S(me.todo) }];
}
function ownRoomMake_(r) {
  const was = cellOf_(r.todo); if (!was || !Array.isArray(was.lists)) return 'not a Docket';
  const want = JSON.parse(JSON.stringify(was)); want.room = OWN_ROOM_;
  withWriteLock_(() => { docketWrite_(r.person_id, JSON.stringify(want)); }, { block: true });
  clearCache();
  const b = docketAll_(docketImg_())[r.person_id], after = b && b.head ? cellOf_(docketCellOf_(b.head.d, b.rows.map(x => x.d))) : null;
  return after && after.room === OWN_ROOM_ && docketSameCell_(JSON.stringify(after), JSON.stringify(want)) ? '' : 'the Docket did not read the same after';
}
function proofOwnRoom_() { clearCache(); const me = ownerMe_(), got = me ? cellOf_(S(me.todo)) : null; return !me ? 'no owner found' : got && got.room === OWN_ROOM_ ? '' : 'his room is not in his Docket yet'; }
const ownRoomJob_ = () => ({ parts: [{ tab: 'dockets', read: () => ({ headers: ['person_id', 'todo'], rows: ownRoomLeft_() }), from: t => t.rows, make: ownRoomMake_ }],
  said: list => list.length + " Docket(s): the owner's own room set as his room organiser's room; every task kept (backup first)" });
