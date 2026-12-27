import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/letters.mjs';
import * as H from '../src/harbour.mjs';
import * as W from '../src/workshop.mjs';

const copy=t=>F.parseLetter(F.encode(t));
const start=(layout=H.first,words='Place the boat to the left of the lighthouse.')=>W.seal({...W.fresh(),...layout,draft:words});
const read=s=>W.unseal(W.cover(s));
function choice(reader,goal,alt=null){
 const s=W.place(reader,goal);
 return W.advanceReading(alt===null?s:W.place(W.chooseOther(s),alt));
}
const answer=(s,i,j=null)=>W.reopen(W.prepareReply(choice(read(s),i,j)));

test('same-device pass never formats the answer or an earlier reading',()=>{
 let s=start();
 for(let z=0;z<3;z++){
   const r=read(s), publicView=W.readerView(r);
   assert.deepEqual(Object.keys(publicView).sort(),['local','reader','step']);
   assert(!JSON.stringify(publicView).match(/"goal"|history|journal|first comment|SECRET/));
   for(const p of [W.cover(s),r,choice(r,5,3)])assert.throws(()=>W.journalLevel(p),/private/);
   let seen=choice(r,3,5);
   seen.reader.comment='SECRET first comment';
   seen.reader.familiar=z===0?'new':'seen';
   const returned=W.prepareReply(seen);
   assert.throws(()=>W.journalLevel(returned),/private/);
   const back=W.reopen(returned);
   assert.equal(back.focusRound,z);
   assert.equal(F.latest(back.journal).answer.comment,'SECRET first comment');
   assert.equal(H.describeResult(3,F.latest(back.journal).answer),'unsure');
   if(z<2)s=W.seal({...W.revise(back),draft:'Revised note '+z});
   else assert.throws(()=>W.revise(back),/locked/);
 }
});
test('opening only the note cannot reveal the answer. A journal and reply restore the same reading',()=>{
 const author=start(),file=copy(F.exchange(author.journal)),log=copy(author.journal);
 const remote=W.prepareReply(choice(W.resume(file),5,3));
 assert.equal(remote.step,'download');
 assert.equal(remote.journal,undefined);
 assert.throws(()=>W.journalLevel(remote),/private/);
 assert.deepEqual(W.merge(W.resume(log),copy(remote.reply)).journal,answer(author,5,3).journal);
 const prefix=file.key.slice(0,8);
 for(const data of [file,log,remote.reply])assert.ok(W.filename(data).endsWith(prefix+'.json'));
 const sameChartDifferentNote=start();
 assert.throws(()=>W.merge(sameChartDifferentNote,remote.reply),/otherNote/);
 assert.equal(F.latest(sameChartDifferentNote.journal).answer,null);
 const closed=answer(author,5,3);
 assert.throws(()=>W.merge(closed,remote.reply),/locked/);
 const revised=W.seal({...W.revise(closed),draft:'Use the house and the light.'});
 assert.throws(()=>W.merge(revised,remote.reply),/otherNote/);
 assert.throws(()=>W.merge(null,remote.reply),/needJournal/);
 assert.throws(()=>W.read(file,revised.journal),/otherNote/);
});
test('every harbour, every berth, both pieces and all plausible alternate placements',()=>{
 let checks=0;
 for(const chart of H.charts)for(const goal of H.berths(chart))for(const piece of H.pieces){
   const sealed=start({chart,goal,piece}),original=F.encode(sealed.journal);
   const r=read(sealed);
   assert.throws(()=>W.chooseOther(r),/incomplete/);
   assert.throws(()=>W.advanceReading(r),/incomplete/);
   for(const land of chart)assert.throws(()=>W.place(r,land),/land/);
   for(const pick of H.berths(chart)){
     const commit=W.chooseOther(W.place(r,pick));
     assert.throws(()=>W.place(commit,pick),/samePoint/);
     assert.throws(()=>W.advanceReading(commit),/incomplete/);
     for(const second of [null,...H.berths(chart).filter(i=>i!==pick)]){
        const newVersion=answer(sealed,pick,second),record=F.latest(newVersion.journal).answer;
        assert.equal(record.pick,pick);assert.equal(record.other,second);
        assert.equal(H.describeResult(goal,record),pick===goal?(second===null?'match':'unsure'):(second===goal?'second':'apart'));
        checks++;
     }
   }
   assert.equal(F.encode(sealed.journal),original);
 }
 assert.equal(checks,15552);
});
test('editing before handoff detaches outstanding replies without rewriting finished rounds',()=>{
 let s=start();
 const old=W.prepareReply(choice(W.resume(F.exchange(s.journal)),3)).reply;
 const open=W.unsealForEdit(s);
 assert.equal(open.journal,null);assert(W.canWrite(open));
 const next=W.seal(open);
 assert.throws(()=>W.merge(next,old),/otherNote/);
 const reviewed=answer(next,5,3),draft=W.revise(reviewed);
 assert(!W.canWrite(draft));
 assert.throws(()=>W.seal({...draft,draft:'  '+draft.draft+'  '}),/same/);
 const edited=W.seal({...draft,draft:'Use the light’s row.'});
 const third=W.seal({...W.unsealForEdit(edited),draft:'Use the row with the lighthouse.'});
 assert.equal(third.journal.rounds.length,2);assert.deepEqual(third.journal.rounds[0],reviewed.journal.rounds[0]);
 assert.equal(H.excerpt(F.latest(third.journal).note.words,[4,5]),'the lighthouse.');
});
test('underlining in either direction, a single word, a revised choice and discard checks',()=>{
 const empty=W.fresh();assert(!W.unsaved(empty));assert(!W.canWrite(empty));
 const s=start(),r=read(s);
 assert(W.unsaved(s));assert(W.unsaved(r));
 assert(!W.unsaved(W.resume(s.journal)));
 const pl=W.place(W.place(W.chooseOther(W.place(r,3)),5),5);
 assert.equal(pl.reader.other,null);
 const view=W.advanceReading(pl);
 assert.deepEqual(W.highlight(view,0).reader.excerpt,[0,0]);
 assert.equal(H.excerpt(view.reader.note.words,W.highlight(W.highlight(view,5),2).reader.excerpt),'boat to the left');
 assert.throws(()=>W.highlight(view,18),/outOfRange/);
 assert.throws(()=>W.highlight(view,-1),/outOfRange/);
 assert.throws(()=>W.place(view,1),/wrongStep/);
 assert.equal(W.highlight(W.highlight(W.highlight(view,2),5),0).reader.selecting,true);
});

test('a reader can return a sealed note without a forced guess or losing earlier feedback',()=>{
 const first=answer(start(),3,5);
 const second=W.seal({...W.revise(first),draft:'Look just below the boathouse from my side.'});
 for(const initial of [second,W.resume(copy(second.journal))]){
   const closed=W.cover(initial),open=W.unseal(closed),located=W.place(open,3);
   const explaining=W.advanceReading(located);
   explaining.reader.comment='unfinished comment';
   for(const r of [closed,open,located,explaining]){
     assert(W.inPass(r));
     const back=W.returnWithoutReply(r);
     assert.equal(back.step,'unanswered');
     assert(W.inPass(back));
     assert.throws(()=>W.journalLevel(back),/private/);
     assert(!JSON.stringify(back).includes('unfinished comment'));
     const owner=W.reopen(back);
     assert.equal(owner.step,'sealed');
     assert.equal(owner.saved,initial.saved);
     assert(!W.inPass(owner));
     assert.deepEqual(owner.journal,initial.journal);
     assert.equal(F.latest(owner.journal).answer,null);
     assert.deepEqual(F.exchange(owner.journal),F.exchange(initial.journal));
   }
 }
 const remote=W.read(F.exchange(second.journal));
 assert(!W.inPass(remote));
 assert.throws(()=>W.returnWithoutReply(remote),/needJournal/);
 const completed=answer(second,3);
 assert.match(W.filename(completed.journal),/^paper-PRIVATE-journal-reviewed-/);
 assert.notEqual(W.filename(completed.journal),W.filename(second.journal));
 assert.equal(W.filename(completed.journal).slice(-13),W.filename(second.journal).slice(-13));
});

test('after a reply file, the next round moves all landmarks without sharing the map in the reply',()=>{
 for(const chart of H.charts){
   const [goal]=H.berths(chart),note=F.exchange(start({chart,goal,piece:'boat'}).journal);
   const state=W.prepareReply(choice(W.resume(copy(note)),goal));
   assert.deepEqual(state.chart,chart);
   assert.equal(copy(state.reply).chart,undefined);
   const following=W.fresh(state.chart);
   assert(following.chart.every((id,i)=>id!==chart[i]));
 }
});
