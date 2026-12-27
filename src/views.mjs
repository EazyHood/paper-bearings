import * as H from './harbour.mjs';
import {icon} from './icons.mjs';
const $=id=>document.getElementById(id);
const E=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const choice=new URL(globalThis.location?.href||'https://paper.invalid/').searchParams.get('lang');
let language=choice==='es'?'es':'en';
const tr=(en,es)=>language==='es'?es:en;
const words=()=>tr(
  {light:'Lighthouse',house:'Boathouse',pines:'Pines',water:'Mooring',boat:'Boat',buoy:'Buoy',writer:'Writer',reader:'Reader'},
  {light:'Faro',house:'Cobertizo',pines:'Pinos',water:'Amarre',boat:'Barco',buoy:'Boya',writer:'Autor',reader:'Lector'});
const say=text=>{$('voice').textContent=text};
const I=(name,cls='')=>icon(name).replace('<svg ','<svg class="'+cls+'" ');
const b=(action,label,ico='',style='link',attrs='')=>'<button type="button" class="'+style+'" data-do="'+action+'" '+attrs+'>'+(ico?I(ico):'')+label+'</button>';
const primary=(action,label,active=true,ico='arrow')=>b(action,label+(ico?I(ico):''),'','primary',active?'':'disabled');
const inactive=v=>v?'':' disabled';
const msg=(s,pic='')=>'<blockquote class="message'+(pic?' starter':'')+'"><p dir="auto">“'+E(s)+'”</p>'+(pic?I(pic,'signature-boat'):'')+'</blockquote>';
const title=t=>'<h1 tabindex="-1">'+t+'</h1>';
const copy=t=>'<p class="copy">'+t+'</p>';
const fine=t=>'<p class="fine">'+t+'</p>';
const btns=(...els)=>'<div class="buttons">'+els.join('')+'</div>';
const prompt=t=>'<p class="prompt">'+t+'</p>';
const loc=(cell,seat)=>{const k=H.orient(cell,seat);return tr('Row '+(1+H.row(k))+', column '+(1+H.col(k)),'Fila '+(1+H.row(k))+', columna '+(1+H.col(k)))};
const seatTitle=seat=>seat==='reader'?tr('Reader’s side','Lado del lector'):tr('Writer’s side','Lado del autor');
export function setLanguage(key){language=key==='es'?'es':'en'}
export {$,E,choice,language,tr,words,say,I,b,primary,inactive,msg,title,copy,fine,btns,prompt,loc,seatTitle};

export const clue=()=>tr('Put the boat just to the left of the lighthouse.','Pon el barco justo a la izquierda del faro.');
const anchor=k=>tr({light:'the lighthouse',house:'the boathouse',pines:'the pines'},
                    {light:'el faro',house:'el cobertizo',pines:'los pinos'})[k];
export const cross=(a,d)=>tr('Use the same row as '+anchor(a)+' and the same column as '+anchor(d)+'.',
   'Usa la misma fila que '+anchor(a)+' y la misma columna que '+anchor(d)+'.');
export const repairList=()=>[
  tr('Use the same row as the lighthouse.','Usa la misma fila que el faro.'),
  cross('light','house'),
  tr('Use the next spot to the left of the lighthouse.','Usa el sitio que está justo a la izquierda del faro.')
];
export function selectLand(key,label,value){
 return '<label class="which" for="'+key+'"><span>'+label+'</span><select id="'+key+'"><option value="">'+tr('Choose…','Elige…')+'</option>'+
  H.landmarks.map(h=>'<option value="'+h+'"'+(value===h?' selected':'')+'>'+words()[h]+'</option>').join('')+'</select></label>';
}
export function phrase(note,range){
 if(!range)return '<span dir="auto">'+E(note)+'</span>';
 const spans=H.wordRanges(note),a=spans[range[0]][0],d=spans[range[1]][1];
 const cue=text=>'<span class="visually-hidden"> ['+text+'] </span>';
 return '<span dir="auto">'+E(note.slice(0,a))+cue(tr('Start of underline','Inicio del subrayado'))+
   '<mark>'+E(note.slice(a,d))+'</mark>'+cue(tr('End of underline','Fin del subrayado'))+E(note.slice(d))+'</span>';
}
export function commentary(text,kind='note',tag=''){
 return '<div class="comment '+kind+'">'+I(kind==='yes'?'check':kind==='retry'?'again':'info')+'<div>'+(tag?'<strong>'+tag+'</strong>':'')+text+'</div></div>';
}
export function field(id,label,txt,max,hint='',rows=3){
 return '<div class="field"><label for="'+id+'">'+label+'</label>'+
 '<textarea spellcheck="false" autocomplete="off" autocorrect="off" id="'+id+'" dir="auto" rows="'+rows+'" maxlength="'+max+'" aria-describedby="'+id+'-help">'+E(txt)+'</textarea>'+
 '<div id="'+id+'-help" class="field-help"><span>'+hint+'</span><span id="'+id+'-length">'+txt.length+' / '+max+'</span></div></div>';
}
// A compact companion for print and for comparing the two interpretations.
// Include a complete text equivalent for its destination, choices and clues.
export function dotMap(chart,{seat='writer',goal=null,pick=null,piece='boat',other=null,marked=[],cut=false}={}){
 const labels=[],names=words();
 const layout=H.fromSeat(chart,seat).map(({cell:i,landmark})=>{
   const keys=[landmark||((i===pick)?piece:'water')];
   if(i===goal)keys.push('aim');
   if(i===other)keys.push('other');
   if(marked.includes(i))keys.push('viable');
   const meaning={...names,aim:tr('target','destino'),other:tr('second choice','otra opción'),viable:tr('fits','coincide')};
   labels.push(loc(i,seat)+' · '+keys.map(k=>meaning[k]).join(', '));
   return '<span class="tile '+keys.join(' ')+'">'+keys.map((k,n)=>I(k,n?'on-top '+k:'symbol')).join('')+'</span>';
 }).join('');
 return '<div role="img" class="inset-map'+(cut?' cut':'')+'" aria-label="'+E(seatTitle(seat)+'. '+labels.join('. '))+'">'+layout+'</div>';
}
export function download(filename,data,type){
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));
 link.href=url;link.download=filename;
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export function activity(label,position,n){
 const progress=Array.from({length:n},(_,i)=>'<span class="'+(i+1===position?'here':i+1<position?'past':'')+'"></span>').join('');
 return '<div class="progress"><span>'+label+' '+position+' '+tr('of','de')+' '+n+'</span><span class="steps" aria-hidden="true">'+progress+'</span></div>';
}
