// All views live in memory. A same-device pass holds the author's journal
// aside while the reading screen gets only the exchange note. Files use
// exactly the same transitions as a single device.
import * as H from './harbour.mjs';
import * as File from './letters.mjs';

function requireStep(s,...allowed){
 if(!allowed.includes(s.step))throw Error('wrongStep');
}
const blank=()=>({pick:null,other:null,excerpt:null,comment:'',familiar:'unknown'});
export function fresh(last=H.first.chart){
 return {step:'compose',seat:'writer',chart:H.drawChart(last).chart,piece:'boat',goal:null,
   draft:'',journal:null,reader:null,saved:false,shared:false,focusRound:0};
}
export function resume(data){
 File.checkLetter(data);
 if(data.kind==='note')return read(data);
 if(data.kind!=='journal')throw Error('needJournal');
 const {note,answer}=File.latest(data);
 return {step:answer?'review':'sealed',seat:'writer',chart:note.chart,piece:note.piece,goal:data.goal,
   draft:'',journal:data,reader:null,saved:true,shared:false,focusRound:data.rounds.length-1};
}
export function read(note,journal=null){
 File.checkLetter(note);
 if(note.kind!=='note')throw Error('format');
 if(journal&&File.encode(File.exchange(journal))!==File.encode(note))throw Error('otherNote');
 return {step:'locate',seat:'reader',journal,reader:{note,...blank(),selecting:false,choosing:false,word:0},saved:false};
}
export function seal(s){
 requireStep(s,'compose','rewrite');
 const journal=s.step==='rewrite'?File.revise(s.journal,s.draft):
   File.start({chart:s.chart,goal:s.goal,piece:s.piece,words:s.draft});
 return {...resume(journal),saved:false};
}
export function cover(s){
 requireStep(s,'sealed');
 return {step:'covered',journal:s.journal,saved:s.saved};
}
export function unseal(s){
 requireStep(s,'covered');
 return {...read(File.exchange(s.journal),s.journal),wasSaved:s.saved};
}
export function inPass(s){
 return Boolean(s?.journal)&&['covered','locate','explain','return','unanswered'].includes(s.step);
}
export function returnWithoutReply(s){
 requireStep(s,'covered','locate','explain');
 if(!s.journal)throw Error('needJournal');
 return {step:'unanswered',journal:s.journal,saved:s.step==='covered'?s.saved:!!s.wasSaved};
}
export function revise(s){
 requireStep(s,'review');
 const {note}=File.latest(s.journal);
 if(s.journal.rounds.length>=File.maxRounds)throw Error('locked');
 return {...s,step:'rewrite',seat:'writer',draft:note.words,focusRound:s.journal.rounds.length-1};
}
export function place(s,i){
 requireStep(s,'compose','locate');
 if(s.step==='compose'){
   if(!H.sea(s.chart,i))throw Error('land');
   return {...s,goal:i};
 }
 const r=s.reader;
 if(!H.sea(r.note.chart,i))throw Error('land');
 if(r.choosing&&r.pick===i)throw Error('samePoint');
 const patch=r.choosing?{other:i,choosing:false}:
   {pick:i,other:r.other===i?null:r.other};
 return {...s,reader:{...r,...patch}};
}
export function highlight(s,i){
 requireStep(s,'explain');
 const r=s.reader;
 if(!Number.isInteger(i)||!H.wordRanges(r.note.words)[i])throw Error('outOfRange');
 const a=r.selecting?r.excerpt[0]:i;
 return {...s,reader:{...r,word:i,excerpt:[Math.min(a,i),Math.max(a,i)],selecting:!r.selecting}};
}
export function prepareReply(s){
 requireStep(s,'explain');
 const reply=File.replyFor(s.reader.note,s.reader);
 if(s.journal){
   const journal=File.attach(s.journal,reply);
   return {step:'return',journal,saved:false};
 }
 // Remember which chart to avoid on the next turn. The reply file stays minimal.
 return {step:'download',chart:[...s.reader.note.chart],reply,saved:false};
}
export function merge(s,reply){
 if(!s||!s.journal)throw Error('needJournal');
 if(s.step!=='sealed')throw Error('locked');
 return {...resume(File.attach(s.journal,reply)),saved:false};
}
export function unsaved(s){
 if(!s)return false;
 if(s.step==='compose')return s.goal!==null||!!s.draft;
 if(s.step==='rewrite')return !s.saved||File.latest(s.journal).note.words!==s.draft;
 if(s.step==='locate'||s.step==='explain')return s.reader.pick!==null||!!s.journal;
 return !s.saved;
}
export function canWrite(s){
 const text=File.clean(s.draft);
 if(!/[\p{L}\p{N}\p{S}]/u.test(text)||s.goal===null)return false;
 return s.step==='compose'||text!==File.latest(s.journal).note.words;
}
export function readerView(s){
 // No writer fields reach the formatter or table.
 requireStep(s,'locate','explain');
 return {step:s.step,local:!!s.journal,reader:s.reader};
}
export function journalLevel(s){
 if(!s.journal||!['sealed','review','rewrite'].includes(s.step))throw Error('private');
 return s.journal;
}
export function filename(letter){
 File.checkLetter(letter);
 const k=letter.kind==='journal'?File.latest(letter).note.key:letter.key;
 const kind=letter.kind==='journal'?'PRIVATE-journal'+(File.latest(letter).answer?'-reviewed':''):letter.kind;
 return 'paper-'+kind+'-'+k.slice(0,8)+'.json';
}

export function unsealForEdit(s){
 requireStep(s,'sealed');
 const {rounds}=s.journal,active=rounds.at(-1);
 const previous=rounds.length>1?{...s.journal,rounds:rounds.slice(0,-1)}:null;
 return {...s,step:previous?'rewrite':'compose',journal:previous,draft:active.note.words,
   saved:false,shared:false,focusRound:Math.max(0,rounds.length-2)};
}
export function advanceReading(s){
 requireStep(s,'locate');
 if(s.reader.pick===null||s.reader.choosing)throw Error('incomplete');
 return {...s,step:'explain'};
}
export function chooseOther(s,on=true){
 requireStep(s,'locate');
 if(s.reader.pick===null)throw Error('incomplete');
 return {...s,reader:{...s.reader,choosing:on}};
}
export function reopen(s){
 requireStep(s,'return','unanswered');
 return {...resume(s.journal),saved:s.step==='unanswered'&&s.saved};
}
