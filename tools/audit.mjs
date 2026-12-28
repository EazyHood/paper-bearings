// Inspect what runs in a classroom, including embedded resources and exports.
import assert from 'node:assert/strict';
import {readFileSync,statSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import {setLanguage} from '../src/views.mjs';
import {exportHTML,journalPages} from '../src/teaching.mjs';
import {walkthrough,sampleFiles} from './samples.mjs';
import {entry} from './desk.mjs';
import {classReport} from '../src/reading-view.mjs';
import {blank,manual,writer,save,fromJournal} from '../src/readings.mjs';
import {parseLetter} from '../src/letters.mjs';
const sha=(raw,fmt='hex')=>createHash('sha256').update(raw).digest(fmt);
const read=x=>readFileSync(x,'utf8');
const file='docs/index.html',html=read(file),bytes=statSync(file).size;
assert(bytes<1500000,'self-contained HTML size budget');
assert.equal(statSync('docs/.nojekyll').size,0);
const scripts=[...html.matchAll(/<script>([\s\S]+?)<\/script>/gi)];
assert.equal(scripts.length,1);
const js=scripts[0][1];
new Script(js);
assert(html.includes("script-src 'sha256-"+sha(js,'base64')+"'"),'CSP exact script');
for(const directive of ["default-src 'none'","connect-src 'none'","form-action 'none'","base-uri 'none'"])assert(html.includes(directive));
const css=html.match(/<style id="bookcss">([\s\S]+?)<\/style>/)[1];
const template=name=>html.split('<template id="'+name+'">')[1].split('</template>')[0];
const credits=template('credits').replaceAll('&lt;','<').replaceAll('&amp;','&');
for(const x of ['LICENSE','node_modules/three/LICENSE',...['fraunces','hanken-grotesk'].map(k=>'node_modules/@fontsource-variable/'+k+'/LICENSE')]){
 assert(credits.includes(read(x).replace(/[ \t]+(?=\r?$)/gm,'').replace(/\r\n/g,'\n').trim()),x);
}
function local(document){
 assert.doesNotMatch(document,/<(?:iframe|form|object|embed|audio|video|base|script\s+src)\b/i);
 assert.doesNotMatch(document,/(?:C|D):[\\/]IA[\\/]|[\\/]Users[\\/]|%%[A-Z]+%%|[\w.+-]+@(?:gmail|outlook|hotmail)\.com\b/i);
 assert.equal((document.match(/data:font\/woff2;base64,/g)||[]).length,3);
 assert.doesNotMatch(document,/url\(["']?(?:https?:|\/\/)/i);
 assert(document.includes('SIL OPEN FONT LICENSE'));
}
local(html);
const shell=html.replace(scripts[0][0],'');
assert.doesNotMatch(shell,/\b(?:src|href)="(?:https?:|\/\/)/i);
for(const file of readdirSync('src').filter(x=>x.endsWith('.mjs'))){
 const app=read('src/'+file);
 assert.doesNotMatch(app,/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|serviceWorker|eval|document\.cookie)\b/,file);
}
const report={bytes,sha256:sha(html),pdf:{},examples:0,readingCopies:0,groupCopies:0,teacherPages:0};
for(const lang of ['en','es']){
 const embedded=Buffer.from(template(lang+'-files'),'base64');
 assert(embedded.equals(readFileSync('guide/paper-kit-'+lang+'.pdf')));
 assert(embedded.toString('ascii',0,5)==='%PDF-');
 const pdf=embedded.toString('latin1');
 assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length,5);
 assert.doesNotMatch(pdf,/\/(?:OpenAction|JavaScript|EmbeddedFile|Launch|AcroForm)\b/);
 report.pdf[lang]=sha(embedded);
 setLanguage(lang);
 const [pageName,page]=entry(lang);
 assert.equal(pageName,lang==='es'?'CLASE-ES.html':'CLASS-EN.html');
 assert(page.includes('href="paper-bearings.html?mode=readings&amp;lang='+lang+'"'));
 assert(page.includes('href="paper-kit-'+lang+'.pdf"'));
 report.teacherPages++;
 for(const filename of Object.values(sampleFiles(lang))){
   parseLetter(filename);
   report.examples++;
 }
 for(const log of [walkthrough(lang).marked,walkthrough(lang).finished]){
   const copy=exportHTML(journalPages(log),css,credits);
   local(copy);
   assert.doesNotMatch(copy,/<(?:script|button|input|textarea|a|form|canvas|iframe)\b|data-do=/i);
   assert(copy.includes('lang="'+lang+'"'));
   for(const {note} of log.rounds)assert(!copy.includes(note.key));
   report.readingCopies++;
 }
 // Exercise both a paired report and the no-pairs path without importing
 // sample data into a lesson. These are synthetic fixtures for the audit.
 const fixture=walkthrough(lang).finished;
 for(const [i,{note,answer}] of fixture.rounds.entries())note.key=answer.key=(i+45).toString(16).padStart(24,'0');
 const digital=fromJournal(blank(),writer(1),fixture,'boat');
 const paper={...writer(1),a1:manual('unsure','first'),a2:manual('match','first')};
 for(const row of [digital,paper]){
   const summary=classReport(save(blank(),row));
   assert.doesNotMatch(summary,/\b(?:NaN|Infinity|undefined)\b/);
   const copy=exportHTML(summary,css,credits);
   local(copy);
   assert.doesNotMatch(copy,/<(?:script|button|input|textarea|a|form|select|canvas|iframe)\b|data-do=|data-rr=|\b(?:Case|Caso) \d+/i);
   assert(copy.includes('lang="'+lang+'"'));
   for(const {note,answer} of fixture.rounds)for(const privatePart of [note.key,note.words,answer.comment])assert(!copy.includes(privatePart));
   report.groupCopies++;
 }
}
console.log(JSON.stringify(report,null,2));
