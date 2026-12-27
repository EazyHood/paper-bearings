import test from 'node:test';
import assert from 'node:assert/strict';
import * as h from '../src/harbour.mjs';
import * as l from '../src/letters.mjs';
const {first,next}=h;

test('first scene admits two readings and the repair leaves one berth',()=>{
  assert.deepEqual(h.readings(first.chart,{kind:'left'}),{writer:[3],reader:[5]});
  assert.deepEqual(h.readings(first.chart,{kind:'row'}),{writer:[3,5],reader:[3,5]});
  assert.deepEqual(h.repairs.map(r=>h.precise(h.readings(first.chart,r),3)),[false,true,false]);
  assert.deepEqual(h.bearing(next.chart,0),{across:'pines',down:'light'});
  assert.deepEqual(h.fromSeat(first.chart,'reader').map(d=>d.cell),[8,7,6,5,4,3,2,1,0]);
});
test('exhaust all layouts, seat mappings, bearings and empty outcomes',()=>{
  const all=new Set(),rotated=[8,7,6,5,4,3,2,1,0];
  for(let h1=0;h1<9;h1++)for(let l1=0;l1<9;l1++)for(let p1=0;p1<9;p1++){
    const a=[h1,l1,p1],xy=a.map(n=>[Math.trunc(n/3),n%3]);
    const yes=[0,1].every(k=>xy.map(t=>t[k]).sort().join('')==='012');
    assert.equal(h.chartOK(a),yes);if(yes)all.add(a.join());
  }
  assert.equal(all.size,36);assert.deepEqual(new Set(h.charts.map(a=>a.join())),all);
  let n=0;
  for(const board of h.charts){
    const bins=h.berths(board);
    assert.equal(bins.length,6);
    for(const i of bins){
      const spec=h.bearing(board,i);
      let a=board[h.landmarks.indexOf(spec.across)],b=board[h.landmarks.indexOf(spec.down)];
      for(const reverse of [false,true]){
        let map=x=>reverse?rotated[x]:x;
        let seen=h.fromSeat(board,reverse?'reader':'writer');
        assert.equal(seen[map(i)].cell,i);
        assert.equal(seen[map(i)].landmark,null);
        assert.equal(Math.floor(map(i)/3),Math.floor(map(a)/3));
        assert.equal(map(i)%3,map(b)%3);
        n++;
      }
      const s=h.readings(board,{kind:'cross',...spec});
      assert.equal(h.precise(s,i),true);assert.deepEqual(s.reader,[i]);
    }
    for(const landmark of h.landmarks)assert.deepEqual(
      h.readings(board,{kind:'cross',across:landmark,down:landmark}),{reader:[],writer:[]}
    );
    for(const rnd of [0,.01,.5,.99999]){
      const d=h.drawChart(board,()=>rnd);
      assert.ok(d.chart.every((v,i)=>v!==board[i]));
      assert.ok(h.sea(d.chart,d.goal));
    }
  }
  assert.equal(n,432);
});
test('arrows move one local step and never wrap or invert',()=>{
  for(const seat of h.seats) for(const cell of h.cells){
    let l=h.orient(cell,seat);
    for(let [d,dx,dy] of [['Left',-1,0],['Right',1,0],['Up',0,-1],['Down',0,1]]){
      let r=Math.floor(l/3),c=l%3,g=h.step(cell,'Arrow'+d,seat);
      let inside=c+dx>=0&&c+dx<=2&&r+dy>=0&&r+dy<=2;
      assert.equal(h.orient(g,seat),inside?l+dy*3+dx:l);
    }
  }
});
test('a match and an ambiguous match are distinct evidence',()=>{
 for(const [a,b,result] of [[3,null,'match'],[3,5,'unsure'],[5,3,'second'],[1,null,'apart'],[5,6,'apart']])
   assert.equal(h.describeResult(3,{pick:a,other:b}),result);
});
const newBook=(txt='Use the left end.')=>l.start({...first,words:txt});
const bounce=k=>l.parseLetter(l.encode(k));

test('private answer never appears in the shared file, even after revision',()=>{
  for(const chart of h.charts){
    const seen=new Set(),res=new Set();
    for(const goal of h.berths(chart)){
      let a=l.start({chart,piece:'boat',goal,words:'The same note.'});
      let note=bounce(l.exchange(a));
      assert.deepEqual(Object.keys(note).sort(),['chart','format','key','kind','piece','words']);
      assert.ok(!seen.has(note.key));seen.add(note.key);
      res.add(JSON.stringify({...note,key:null}));
      let reply=l.replyFor(note,{pick:goal,comment:'previous feedback',excerpt:[0,1]});
      a=l.revise(l.attach(a,bounce(reply)),'Try the corner.');
      assert.ok(!/feedback|same note|answer|round|revision|goal/.test(l.encode(l.exchange(a))));
    }
    assert.equal(res.size,1);
  }
});
test('reply for another note or an answered round never changes the journal',()=>{
  const a=newBook(),b=newBook();
  const reply=l.replyFor(l.exchange(a),{pick:1,other:3,comment:'By the rocks?'});
  assert.throws(()=>l.attach(b,reply),/otherNote/);
  const complete=bounce(l.attach(a,reply));
  assert.equal(l.latest(a).answer,null);
  assert.throws(()=>l.attach(complete,reply),/answered/);
  assert.throws(()=>l.revise(complete,'   Use   the left end.  '),/same/);
  const revised=l.revise(complete,'Share a row.');
  assert.throws(()=>l.attach(revised,reply),/otherNote/);
  assert.throws(()=>l.revise(revised,'More'),/locked/);
  assert.throws(()=>l.attach(null,reply),/needJournal/);
});
test('full three-reader exchange, feedback and Unicode survive round trips',()=>{
  let j=newBook('   Café  ⚓\n 森と 🐚  côte!  ');
  assert.equal(l.exchange(j).words,'Café ⚓ 森と 🐚 côte!');
  assert.equal(h.excerpt(l.exchange(j).words,[1,3]),'⚓ 森と 🐚');
  for(let i=0;i<3;i++){
    const n=bounce(l.exchange(j));
    let r=bounce(l.replyFor(n,{pick:3,comment:'Sí •  漢字',familiar:i?'seen':'new',excerpt:[1,2]}));
    j=bounce(l.attach(j,r));
    if(i<2)j=l.revise(j,'Another note '+(i+1));
  }
  assert.equal(j.rounds[1].answer.comment,'Sí • 漢字');
  assert.equal(j.rounds[0].answer.familiar,'new');
  assert.equal(j.rounds.length,3);
  assert.throws(()=>l.revise(j,'Four.'),/locked/);
});
test('invalid, stale and unrelated data are declined before changing a lesson',()=>{
  const j=newBook(),n=l.exchange(j),r=l.replyFor(n,{pick:1});
  for(let v of [false,null,[],{},1,{...n,goal:3},{...n,chart:[0,4,7]},{...n,key:'0'},{...n,piece:'plane'},
    {...n,words:'\u202eA'},{...n,words:'x'.repeat(221)},{...n,words:'\udabc'},{...n,words:' '},
    {...n,words:'\u200b'},{...r,other:1},{...r,pick:9},{...r,excerpt:[3,1]},
    {...r,comment:'x'.repeat(l.maxFeedback+1)},{...r,familiar:'yes'},{...j,goal:4},
    {...j,rounds:[]},{...j,rounds:[...j.rounds,...j.rounds]}]) assert.throws(()=>l.parseLetter(JSON.stringify(v)));
  for(let a of [{...r,pick:0},{...r,other:4},{...r,excerpt:[20,22]}])assert.throws(()=>l.attach(j,a));
  assert.throws(()=>l.parseLetter(' '.repeat(l.maxBytes+1)),/size/);
  assert.throws(()=>l.parseLetter('no'),/format/);
  assert.deepEqual(l.parseLetter('\uFEFF'+l.encode(n)),n);
});
