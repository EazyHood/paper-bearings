import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/letters.mjs';
import * as H from '../src/harbour.mjs';
import * as W from '../src/workshop.mjs';
import {pairView} from '../src/pair-views.mjs';
import {setLanguage,dotMap,phrase,loc,repairList} from '../src/views.mjs';
import {journalPages,lessonPage,exportHTML,teaching} from '../src/teaching.mjs';
import {sampleFiles,walkthrough} from '../tools/samples.mjs';

test('each worked example reopens from the seven exact files in the kit',()=>{
 for(const language of ['en','es']){
   setLanguage(language);
   const {one,note,reply,marked,two,revision,second,finished}=walkthrough(language);
   const files=sampleFiles(language);
   assert.deepEqual(files,sampleFiles(language));
   assert.equal(Object.keys(files).length,7);
   const read=(record,prefix='')=>F.parseLetter(files[prefix+W.filename(record)]);
   assert.deepEqual(F.attach(read(one),read(reply)),marked);
   assert.deepEqual(F.attach(read(two),read(second)),read(finished,'worked-example-'));
   assert.deepEqual(F.exchange(read(two)),read(revision));
   assert.equal(W.resume(read(note)).step,'locate');
   assert.equal(H.describeResult(one.goal,reply),'unsure');
   assert.equal(H.describeResult(one.goal,second),'match');
   assert.equal(H.excerpt(note.words,reply.excerpt),language==='en'?'Next to':'Al lado de');
   assert.equal(H.excerpt(revision.words,second.excerpt),language==='en'?'column of the lighthouse.':'la columna del faro.');
   assert.equal(H.intersection(note.chart,'pines','light'),one.goal);
   assert.equal(H.col(reply.other),H.col(note.chart[0]));
   assert.throws(()=>F.attach(read(two),read(reply)),/otherNote/);
   const teacher=teaching(),pages=journalPages(finished);
   for(const item of finished.rounds){
     for(const output of [teacher,pages]){
       assert(output.includes(phrase(item.note.words,item.answer.excerpt)));
       assert(output.includes(item.answer.comment));
     }
   }
   assert.equal(pages.match(/<article class="record">/g).length,2);
   assert.equal(pages.match(/role="img"/g).length,4);
   assert.throws(()=>journalPages(two),/incomplete/);
 }
});

test('the rendered reader task is invariant to the private destination in every harbour',()=>{
 for(const language of ['en','es']){
  setLanguage(language);
  for(const chart of H.charts){
    const water=H.berths(chart);
    const base=F.start({chart,piece:'buoy',goal:water[0],words:'Between two landmarks.'});
    const observations=water.map(goal=>{
      const s=W.cover(W.resume({...base,goal}));
      const r=W.unseal(s),p=W.advanceReading(W.place(r,water[2]));
      return JSON.stringify([pairView(s),pairView(r),pairView(p),pairView(W.prepareReply(p))]);
    });
    assert.equal(new Set(observations).size,1);
    assert.doesNotMatch(observations[0],/journal|PRIVATE|"goal"|Writer’s target|Destino del autor/);
  }
 }
});

test('printed and spoken coordinates agree for every mooring, side and piece',()=>{
 for(const lang of ['en','es']){
  setLanguage(lang);
  for(const chart of H.charts)for(const seat of H.seats)for(const cell of H.berths(chart))for(const piece of H.pieces){
    const map=dotMap(chart,{seat,piece,pick:cell,goal:cell});
    const data=map.match(/aria-label="([^"]+)"/)[1].replace(/\.$/,'').split('. ').slice(1);
    const index=seat==='reader'?8-cell:cell;
    assert.equal(data.length,9);
    assert(data[index].startsWith(loc(cell,seat)));
    assert(data[index].endsWith(lang==='en'?'target':'destino'));
    assert.equal(map.match(/class="tile /g).length,9);
    assert.equal(map.match(/class="on-top aim"/g).length,1);
  }
 }
});

test('the reading copy is a static document even when the note contains markup',()=>{
 const text='<em>Lighthouse & pines</em> "sea" <a href="example">boat</a>';
 const before=F.start({...H.first,words:text});
 const log=F.attach(before,F.replyFor(F.exchange(before),{pick:3,excerpt:[0,2],comment:'</p><strong>Literal</strong>'}));
 for(const lang of ['en','es']){
   setLanguage(lang);
   const body=exportHTML(journalPages(log),'','Font example <test>');
   assert(body.includes('&lt;em&gt;Lighthouse &amp; pines&lt;/em&gt;'));
   assert(body.includes('&lt;/p&gt;&lt;strong&gt;Literal&lt;/strong&gt;'));
   assert(body.includes('Font example &lt;test&gt;'));
   assert.doesNotMatch(body,/<(?:em|a|script|form|input|iframe|button|canvas)\b|<strong>Literal/);
   assert(!body.includes(F.exchange(before).key));
 }
});

test('a practice sheet retains the very first rewrite and the independent reflection',()=>{
 for(const lang of ['en','es']){
  setLanguage(lang);
  for(const [firstRepair,text] of repairList().entries()){
   const page=lessonPage({done:true,pick:5,firstRepair,challenge:H.next,across:'pines',down:'light',
     log:[['pines','pines'],['pines','light']],reflection:'Me & you <strong>look</strong>.'});
   assert(page.includes(text));
   assert(page.includes('2 · '));
   assert(page.includes('Me &amp; you &lt;strong&gt;look&lt;/strong&gt;.'));
   assert.equal(page.match(/role="img"/g).length,2);
  }
 }
 assert.throws(()=>lessonPage({done:false}),/incomplete/);
});

test('opening the wrong journal first does not mutate a pending reply',()=>{
 const {one,reply,two,second,finished}=walkthrough();
 const copy=F.encode(second);
 assert.throws(()=>F.attach(one,second),/otherNote/);
 assert.equal(copy,F.encode(second));
 assert.deepEqual(F.attach(two,F.parseLetter(copy)),finished);
 assert.throws(()=>F.attach(one,{...reply,comment:' \u2002'}),/format/);
 assert.throws(()=>F.attach(one,{...reply,comment:'one\u2028two'}),/format/);
});

test('one tab stop per note and an audible range in both readings and reports',()=>{
 for(const lang of ['en','es']){
   setLanguage(lang);
   const text='a '.repeat(109)+'b',log=F.start({...H.first,words:text});
   const r=W.advanceReading(W.place(W.read(F.exchange(log)),3));
   const s=W.highlight(W.highlight(r,109),108);
   const ui=JSON.stringify(pairView(s)).replaceAll('\\\"','"');
   assert.equal(ui.match(/class="word"/g)?.length,110);
   assert.equal(ui.match(/class="word" data-do="word-\d+" tabindex="0"/g)?.length,1);
   assert(ui.includes('data-do="word-108" tabindex="0"'));
   assert(ui.includes('role="toolbar"'));
   const finished=F.attach(log,W.prepareReply(s).reply);
   const range=phrase(text,[108,109]);
   assert(range.includes('<mark>a b</mark>'));
   for(const out of [pairView(W.resume(finished))[0],journalPages(finished)]){
     assert(out.includes(range));
     assert(out.includes(lang==='en'?'[Start of underline]':'[Inicio del subrayado]'));
     assert(out.includes(lang==='en'?'[End of underline]':'[Fin del subrayado]'));
   }
 }
});
