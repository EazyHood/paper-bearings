// Local classroom exchange. This protocol separates the reader's brief from
// the writer's record, it does not authenticate the participants. Filenames
// and round IDs carry no goal. No URLs, code, analytics or network services.
import {chartOK, sameChart, sea, pieces, wordRanges} from './harbour.mjs';

export const scheme='paper-bearings/1';
export const maxRounds=3, maxNote=220, maxFeedback=160, maxBytes=24576;
const check=(v,code='format')=>{if(!v)throw new Error(code)};
const has=(val,keys)=>{
  check(val!==null&&typeof val==='object'&&!Array.isArray(val));
  check(Object.keys(val).length===keys.length&&keys.every(k=>Object.hasOwn(val,k)));
};
const cleanText=(s,limit,min=0)=>{
  check(typeof s==='string'&&s.length<=limit&&s.trim().length>=min);
  // Plain Unicode text, including legitimate RTL words, without explicit
  // direction overrides, control bytes or malformed surrogates.
  check(!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(s));
};
export const clean=s=>s.replace(/\s+/gu,' ').trim();
const header=(letter,kind,fields)=>{
  has(letter,['format','kind','key',...fields]);
  check(letter.kind===kind&&letter.format===scheme);
  check(typeof letter.key==='string'&&/^[a-f0-9]{24}$/.test(letter.key));
};
function noteOK(note) {
  header(note,'note',['chart','piece','words']);
  check(chartOK(note.chart)&&pieces.includes(note.piece));
  cleanText(note.words,maxNote,1);
  check(/[\p{L}\p{N}\p{S}]/u.test(note.words));
  check(clean(note.words)===note.words);
  return note;
}
function answerOK(reply,note=null){
  header(reply,'reply',['pick','other','excerpt','comment','familiar']);
  check(Number.isInteger(reply.pick)&&reply.pick>=0&&reply.pick<=8);
  check(reply.other===null||(Number.isInteger(reply.other)&&reply.other!==reply.pick&&reply.other>=0&&reply.other<=8));
  check(['new','seen','unknown'].includes(reply.familiar));
  const e=reply.excerpt;
  if(e!==null){
    check(Array.isArray(e)&&e.length===2&&e.every(x=>Number.isInteger(x)&&x>=0&&x<maxNote)&&e[0]<=e[1]);
  }
  cleanText(reply.comment,maxFeedback);
  check(clean(reply.comment)===reply.comment);
  if(note){
    check(reply.key===note.key,'otherNote');
    check(sea(note.chart,reply.pick)&&(reply.other===null||sea(note.chart,reply.other)));
    if(e!==null)check(e[1]<wordRanges(note.words).length);
  }
  return reply;
}
function logOK(log){
  has(log,['format','kind','goal','rounds']);
  check(log.kind==='journal'&&log.format===scheme);
  check(Array.isArray(log.rounds)&&log.rounds.length&&log.rounds.length<=maxRounds);
  const keys=new Set();
  log.rounds.forEach((r,i)=>{
    has(r,['note','answer']);
    const n=noteOK(r.note),ref=log.rounds[0].note;
    check(!keys.has(n.key)&&sameChart(n.chart,ref.chart)&&n.piece===ref.piece&&sea(n.chart,log.goal));
    keys.add(n.key);
    if(i)check(n.words!==log.rounds[i-1].note.words);
    if(r.answer===null)check(i===log.rounds.length-1);
    else answerOK(r.answer,n);
  });
  return log;
}
export function checkLetter(letter) {
  check(letter&&letter.format===scheme,'format');
  if(letter.kind==='note')return noteOK(letter);
  if(letter.kind==='reply')return answerOK(letter);
  if(letter.kind==='journal')return logOK(letter);
  throw new Error('format');
}
export function parseLetter(txt) {
  check(typeof txt==='string'&&new TextEncoder().encode(txt).byteLength<=maxBytes,'size');
  let val;
  try{val=JSON.parse(txt.replace(/^\uFEFF/,''))}catch{throw new Error('format')}
  return checkLetter(val);
}
export function ticket(){
  return Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
}
function makeNote(chart,piece,words){
  return noteOK({format:scheme,kind:'note',key:ticket(),chart:[...chart],piece,words:clean(words)});
}
export function start({chart,piece,goal,words}){
  const note=makeNote(chart,piece,words);
  return logOK({format:scheme,kind:'journal',goal,rounds:[{note,answer:null}]});
}
export function latest(log){return log.rounds.at(-1)}
export function revise(log,text){
  logOK(log);
  const {note,answer}=latest(log);
  check(answer!==null&&log.rounds.length<maxRounds,'locked');
  const next=makeNote(note.chart,note.piece,text);
  check(next.words!==note.words,'same');
  return logOK({...log,rounds:log.rounds.concat({note:next,answer:null})});
}
export function replyFor(note,{pick,other=null,excerpt=null,comment='',familiar='unknown'}){
  noteOK(note);
  return answerOK({format:scheme,kind:'reply',key:note.key,pick,other,excerpt,
    comment:clean(comment),familiar},note);
}
export function attach(log,reply){
  check(log,'needJournal');logOK(log);
  const {note,answer}=latest(log);
  check(!answer,'answered');
  answerOK(reply,note);
  return logOK({...log,rounds:[...log.rounds.slice(0,-1),{note,answer:reply}]});
}
export function exchange(log){
  logOK(log);
  // Intentionally use an allowlist. Never spread a writer's record here.
  const {key,chart,piece,words}=latest(log).note;
  return noteOK({format:scheme,kind:'note',key,chart:[...chart],piece,words});
}
export function encode(letter){
  const s=JSON.stringify(checkLetter(letter),null,2)+'\n';
  check(new TextEncoder().encode(s).byteLength<=maxBytes,'size');
  return s;
}
