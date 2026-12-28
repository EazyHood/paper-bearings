import {teaching,journalPages,lessonPage,exportHTML} from './teaching.mjs';
import * as W from './workshop.mjs';
import {readingRoom} from './reading-room.mjs';
import {pairView,draftHint} from './pair-views.mjs';
import * as H from './harbour.mjs';
import * as File from './letters.mjs';
import {icon} from './icons.mjs';
import {createTable} from './table.mjs';

import {$,E,language,tr,words,say,I,b,primary,inactive,msg,title,copy,fine,btns,prompt,loc,seatTitle,setLanguage,clue,repairList,cross,dotMap,phrase,commentary,field,download,selectLand,activity} from './views.mjs';
const defaultLesson=()=>({view:'read',seat:'reader',pick:null,repair:null,firstRepair:null,challenge:H.next,across:'',down:'',tested:false,done:false,reflection:'',log:[]});
const requestedMode=new URL(location.href).searchParams.get('mode');
let lesson=defaultLesson(),tab=requestedMode==='readings'?'teacher':['pair','teacher'].includes(requestedMode)?requestedMode:'solo',
 pair=tab==='pair'?W.fresh():null,deskState=null;
// Direct links to the kit and class record do not need a WebGL context.
let stage=null;
const room=readingRoom({ask,popup,render,advance,refocus,
 journal:()=>pair?.step==='review'?W.journalLevel(pair):null,
 activeAtStart:requestedMode==='readings'});
function mapSettings(obj,opts={}){
 const names=words(),s={chart:obj.chart,piece:obj.piece,pick:null,goal:null,other:null,marked:[],seat:'reader',allow:false,turn:false,names,...opts};
 s.labels=H.cells.map(i=>[
  loc(i,s.seat),names[H.landmarks[s.chart.indexOf(i)]||(s.pick===i?s.piece:'water')],
  s.goal===i?tr('Writer’s target','Destino del autor'):'',
  s.other===i?tr('Second reading','Otra interpretación'):'',
  s.marked.includes(i)?tr('Fits the clue','Cumple la pista'):''
 ].filter(Boolean).join(' · '));
 s.description=seatTitle(s.seat)+'. '+(s.allow?tr('Use the arrow keys to explore. Press Enter on a mooring.','Usa las flechas para explorar. Pulsa Intro sobre un amarre.'):tr('Explore with arrow keys.','Recorre el plano con las flechas.'));
 return s;
}
function showMap(s,quiet=false){
 deskState=s;$('desk').hidden=false;$('alone').hidden=true;
 stage??=createTable($('map'),{onPick:movePiece,icon});
 $('under').innerHTML=(s.turn?'<span class="switch-seat">'+['writer','reader'].map(k=>b('see-'+k,seatTitle(k),'','side','aria-pressed="'+(s.seat===k)+'"')).join('')+'</span>':
   '<span class="seat">'+I('fold')+seatTitle(s.seat)+'</span>')+
   (stage.fallback?'':b('flat',stage.flat?tr('Use 3D','Ver en 3D'):tr('Flat map','Ver plano'),stage.flat?'cube':'chart'));
 $('key').innerHTML=(s.goal!==null?'<span>'+I('aim')+tr('Target','Destino')+'</span>':'')+(s.other!==null?'<span class="alt">'+I('other')+tr('Also plausible','Otra opción')+'</span>':'')+
   (s.marked.length?'<span>'+I('viable')+tr('Fits the clue','Cumple la pista')+'</span>':'')+
   (s.goal===null||s.named?H.landmarks.map(k=>'<span>'+icon(k)+s.names[k]+'</span>').join(''):'');
 stage.set(s,quiet);
}
function mast(){
 document.documentElement.lang=language;
 document.title='Paper Bearings · '+(room.active?tr('The second mark','La segunda marca'):tr('A writing workshop for two','Taller de escritura en pareja'));
 $('skip').textContent=tr('Skip to the activity','Ir a la actividad');
 const passing=W.inPass(pair);
 const page=(id,sym,name)=>b('page-'+id,name,sym,'nav',id===tab?'aria-current="page"':'');
 const tools=passing?
   (['return','unanswered'].includes(pair.step)?'<span class="pass-step">'+I('lock')+tr('Writer’s turn','Turno del autor')+'</span>':
    b('pass-back',tr('Return without a reading','Devolver sin responder'),'back','nav')):
   page('solo','turn',tr('Try a note','Prueba una nota'))+page('pair','pair',tr('Work in pairs','En pareja'))+page('teacher','book',tr('Teacher’s kit','Para docentes'));
 $('mast').innerHTML='<div class="top"><span class="signature">'+I('mark')+'Paper Bearings</span><nav aria-label="'+tr('Workshop','Taller')+'">'+tools+
 '</nav><div class="utilities">'+(passing||room.active?'':b('open',tr('Open file','Abrir archivo'),'open','openBtn'))+'<div class="lang" role="group" aria-label="'+tr('Language','Idioma')+'">'+
 ['en','es'].map(k=>b('set-'+k,k.toUpperCase(),'','','lang="'+k+'" aria-label="'+(k==='es'?'Español':'English')+'" aria-pressed="'+(k===language)+'"')).join('')+
 '</div></div></div>';
 $('foot').innerHTML='<div class="bottom"><span>'+I('lock')+tr('Your work stays on this device. Save a file to keep it.','Tu trabajo se queda en este dispositivo. Guarda un archivo para conservarlo.')+'</span>'+b('about',tr('About & credits','Información y créditos'),'info','')+'</div>';
}
const qDo=id=>document.querySelector('[data-do="'+id+'"]');
function focusOn(element,scroll=false){
 if(!element)return;
 element.focus({preventScroll:!scroll});
 if(scroll)element.scrollIntoView({block:'nearest'});
}
function refocus(id){focusOn(qDo(id))}
function advance(fn=render){
 fn();focusOn($('work').querySelector('#desk:not([hidden]) h1, #alone:not([hidden]) h1'));
 window.scrollTo({top:0,behavior:'instant'});
}
function panel(intro,tail,base,opts={},kind=''){
 $('intro').innerHTML=intro;$('sheet').innerHTML=tail;$('desk').dataset.page=kind;
 $('alone').replaceChildren();
 showMap(mapSettings(base,opts));
}
function noMap(html){
 stage?.cover();deskState=null;
 for(const id of ['under','key','intro','sheet'])$(id).replaceChildren();
 $('desk').hidden=true;$('alone').innerHTML=html;$('alone').hidden=false;
}
const again=()=>b('again',tr('Start over','Reiniciar'),'again');
function readExplanation(index){
 return [
 tr('Both moorings in that row fit. How could you rule one out?','Los dos amarres de esa fila sirven. ¿Cómo descartarías uno?'),
 tr('The two lines meet in just one spot, even after a half turn.','Las dos líneas se cruzan en un solo punto, incluso al dar media vuelta.'),
 tr('Each person can follow this exactly and still pick a different spot. Turn the chart to check.','Cada persona puede seguir la pista al pie de la letra y elegir un lugar distinto. Gira el plano para comprobarlo.')
 ][index];
}
function solo(){
 const a=lesson,ready=a.pick!==null;
 if(a.view==='read'){
   panel(title(tr('Where does the boat go?','¿Dónde va el barco?'))+
    copy(tr('Someone across the table wrote you a note.','Alguien al otro lado de la mesa te dejó una nota.'))+
    msg(clue(),'boat'),prompt(ready?loc(a.pick,a.seat)+'. '+tr('You can still move the boat.','Aún puedes mover el barco.'):tr('Choose a mooring marked with a +.','Elige un amarre marcado con un signo +.'))+
    btns(primary('reveal',tr('See the writer’s side','Ver el lado del autor'),ready,'turn'))+
    fine(tr('Use the arrow keys to explore the chart and Enter to place the boat.','Puedes recorrer el plano con las flechas y colocar el barco con Intro.')),
    H.first,{seat:a.seat,pick:a.pick,allow:true},'read');
 } else if(a.view==='compare'){
   const intended=H.first.goal,matched=a.pick===intended,mirror=a.pick===H.opposite(intended);
   panel(title(matched?tr('You found it.','Has dado con el lugar.'):mirror?tr('Two different lefts.','Dos izquierdas distintas.'):tr('Two different places.','Dos lugares distintos.'))+
     copy(tr('The flag marks the writer’s target. Your boat stays where you put it.','La bandera señala el destino del autor. El barco sigue en el sitio que elegiste.'))+msg(clue()),
     copy((matched?tr('From the writer’s seat, your boat is left of the lighthouse.','Desde el lado del autor, tu barco queda a la izquierda del faro.'):tr('What the writer calls left is on your right.','La izquierda del autor está a tu derecha.'))+
       tr(' How could you name the spot from either side?',' ¿Cómo señalar ese sitio desde ambos lados?'))+
     btns(primary('repair',tr('Rewrite the note','Reescribir la nota')),again()),
     H.first,{seat:a.seat,pick:a.pick,goal:intended,turn:true},'compare');
 } else if(a.view==='repair'){
   const r=a.repair===null?null:H.readings(H.first.chart,H.repairs[a.repair]),good=r&&H.precise(r,H.first.goal);
   const list=repairList().map((label,i)=>b('try-'+i,'<span>'+String.fromCharCode(i+65)+'</span><span>'+label+'</span>','','option','aria-pressed="'+(a.repair===i)+'"')).join('');
   const result=r?'<div class="samples">'+H.seats.map(s=>
     '<figure>'+dotMap(H.first.chart,{seat:s,goal:H.first.goal,marked:r[s]})+'<figcaption>'+seatTitle(s)+'</figcaption></figure>').join('')+
     '<p>'+readExplanation(a.repair)+'</p></div>':'';
   panel(title(tr('Which note works both ways?','¿Qué nota funciona de ambos lados?'))+copy(tr('Choose a note that points only to the flag from either seat.','Elige una nota que lleve solo a la bandera desde los dos asientos.')),
    '<div class="options" role="group" aria-label="'+tr('Possible rewrites','Nuevas versiones')+'">'+list+'</div>'+result+
    btns(primary('transfer',tr('Try a new chart','Probar otro plano'),good),b('revisit',tr('See my boat','Ver mi barco'),'back')),
    H.first,{seat:a.seat,goal:H.first.goal,turn:true,named:true,marked:r?r[a.seat]:[]},'repair');
 } else transferView(a);
}
function currentResult(a){
 const {chart,goal}=a.challenge;
 const cell=H.intersection(chart,a.across,a.down);
 return {cell,correct:cell===goal,empty:H.sea(chart,cell)};
}
function transferView(a){
 const {cell,empty,correct}=currentResult(a),{goal,chart}=a.challenge,test=a.tested;
 const hit=test&&correct,which=test&&empty?cell:null;
 let txt='',panelTop='',after='';
 if(hit){
   panelTop=title(tr('The buoy found its place.','La boya llegó a su sitio.'))+
    copy(tr('Follow your own note from the reader’s side. The row and column still meet at the flag.','Sigue tu propia nota desde el lado del lector. La fila y la columna siguen cruzándose en la bandera.'))+
    msg(cross(a.across,a.down),'buoy');
   const firstTry=a.log.length===1;
   after=fine(firstTry?tr('You found the crossing on the first try.','Diste con el cruce al primer intento.'):tr('Checks on this chart','Comprobaciones en este plano')+' · '+a.log.length)+
    field('reflection',tr('What changed when you turned the chart?','¿Qué cambió al girar el plano?'),a.reflection,220,tr('Optional. Leave names out.','Opcional. Omite los nombres.'),2)+
    btns(primary('to-pair',tr('Write with a partner','Escribir en pareja'),true,'pair'),b('print-solo',tr('Print my page','Imprimir mi hoja'),'print','secondary'))+
    btns(b('challenge',tr('Another harbour','Otro puerto'),'chart'),again());
 }else{
   panelTop=title(tr('Guide the buoy.','Guía la boya.'))+copy(tr('The islands have moved. Write a note to send the buoy to the flag from either side.','Las islas han cambiado de lugar. Escribe una nota para que la boya llegue a la bandera desde ambos lados.'));
   if(test){
     txt=!empty?tr('That crossing is on land. Pick two different landmarks.','Ese cruce está en tierra. Elige dos referencias diferentes.'):
       H.row(cell)===H.row(goal)?tr('Your row reaches the flag. Which landmark lines up with it vertically?','Tu fila pasa por la bandera. ¿Qué referencia está en su misma línea vertical?'):
       H.col(cell)===H.col(goal)?tr('Your column reaches the flag. Check the row.','Tu columna pasa por la bandera. Comprueba la fila.'):
       tr('The buoy landed at a different mooring. Trace a line across the flag, then one up and down.','La boya llegó a otro amarre. Traza una línea horizontal por la bandera y luego otra vertical.');
   }
   after='<div class="crossing">'+I('buoy')+'<div>'+selectLand('across',tr('Same row as','Misma fila que'),a.across)+selectLand('down',tr('Same column as','Misma columna que'),a.down)+'</div></div>'+
    (cell!==null?'<p class="constructed">'+cross(a.across,a.down)+'</p>':'')+
    (txt?commentary(txt,'retry'):'')+
    btns(primary('check-cross',tr('Check the crossing','Comprobar el cruce'),cell!==null&&!test,'check'),b('repair',tr('Back to the notes','Volver a las notas'),'back'))+
    fine(tr('A row runs across the chart. A column runs up and down.','Una fila va de lado a lado. Una columna va de arriba abajo.'));
 }
 panel(panelTop,after,a.challenge,{seat:a.seat,pick:which,goal,turn:true,named:true},hit?'finish':'transfer');
}
function workshop(){
 const view=pairView(pair);
 if(typeof view==='string')noMap(view);
 else panel(...view);
}
function pairAdvance(next){
 pair=next;tab='pair';say('');advance();
}
function pairMove(i){
 const choosing=!!pair.reader?.choosing;
 try{pair=W.place(pair,i)}
 catch(e){
   if(e.message==='samePoint'){
     const msg=$('berth-error');msg.hidden=false;msg.textContent=tr('Choose a different mooring for the second reading.','Elige un amarre diferente para la segunda opción.');
     say(msg.textContent);return;
   }
   return showProblem(e);
 }
 workshop();
 say((choosing?tr('Also possible. ','También posible. '):'')+loc(i,pair.seat));
}
function pairInput(id,value){
 if(id==='draft'){
   pair.draft=value;
   qDo('seal').disabled=!W.canWrite(pair);$('draft-hint').textContent=draftHint(pair);
 }else if(id==='comment')pair.reader.comment=value;
}
function pairAction(id){
 const s=pair,r=s.reader;
 if(id.startsWith('piece-')&&s.step==='compose'){
    s.piece=id.slice(6);workshop();refocus(id);return;
 }
 if(id==='shuffle'&&s.step==='compose'){
   const swap=()=>{
      s.chart=H.drawChart(s.chart).chart;s.goal=null;workshop();refocus(id);
      say(tr('New chart. Pick a spot and check your note.','Plano nuevo. Elige un sitio y revisa tu nota.'));
   };
   if(s.goal!==null||s.draft)return ask(tr('Change the chart?','¿Cambiar el plano?'),tr('The islands will move. Your words will stay, but you’ll need to choose a new destination.','Las islas se moverán. Tu texto se conserva y deberás elegir otro destino.'),tr('Move islands','Mover islas'),swap);
   return swap();
 }
 if(id==='seal')return pairAdvance(W.seal(s));
 if(id==='unwrite')return ask(tr('Open the envelope again?','¿Volver a abrir el sobre?'),
    tr('Files already downloaded will still belong to the old note. You’ll need to save the new pair of files after editing.','Las descargas anteriores seguirán vinculadas a la nota antigua. Al editar, deberás guardar los dos archivos de nuevo.'),
    tr('Edit note','Editar nota'),()=>pairAdvance(W.unsealForEdit(s)));
 if(id==='cover')return pairAdvance(W.cover(s));
 if(id==='pass-back'&&W.inPass(s))return ask(
    tr('Give the note back?','¿Devolver la nota?'),
    tr('This clears the reader’s choices and comments. The writer can offer the sealed note again.',
       'Se quitarán las elecciones y comentarios del lector. El autor podrá pasar la nota cerrada de nuevo.'),
    tr('Return without a reading','Devolver sin responder'),()=>pairAdvance(W.returnWithoutReply(s)));
 if(id==='read')return pairAdvance(W.unseal(s));
 if(['alt','alt-cancel','alt-clear'].includes(id)){
   if(id==='alt-clear')r.other=null;
   pair=W.chooseOther(s,id==='alt');workshop();
   if(id==='alt'){
     const key=$('map').querySelector('[tabindex="0"]');focusOn(key,true);
     say(tr('Choose a different mooring.','Elige otro amarre.'));
   }else refocus('alt');
   return;
 }
 if(id==='explain')return pairAdvance(W.advanceReading(s));
 if(id.startsWith('word-')||id==='clear-words'){
   if(id==='clear-words'){r.excerpt=null;r.selecting=false;r.word=0}
   else pair=W.highlight(s,Number(id.slice(5)));
   workshop();focusOn(qDo(id==='clear-words'?'word-0':id),true);
   say(pair.reader.excerpt?tr('Underlined. ','Subrayado. ')+H.excerpt(r.note.words,pair.reader.excerpt):tr('Underline cleared.','Subrayado eliminado.'));
   return;
 }
 if(id==='relocate')return pairAdvance({...s,step:'locate'});
 if(id==='respond')return pairAdvance(W.prepareReply(s));
 if(id==='compare')return pairAdvance(W.reopen(s));
 if(id.startsWith('round-')&&s.step==='review'){
   s.focusRound=Number(id.slice(6));workshop();refocus(id);say($('intro').querySelector('h1').textContent);return;
 }
 if(id==='rewrite')return pairAdvance(W.revise(s));
 if(id==='cancel-rewrite'){
   const cancel=()=>pairAdvance({...s,step:'review',draft:''});
   if(s.draft===File.latest(s.journal).note.words)return cancel();
   return ask(tr('Discard these new words?','¿Descartar el texto nuevo?'),tr('The previous readings stay in your journal.','Las lecturas anteriores se conservan en el diario.'),tr('Discard edits','Descartar cambios'),cancel);
 }
 if(id==='new-pair'){
   const swap=()=>pairAdvance(W.fresh(s.chart||s.reader?.note.chart));
   return ask(tr('Start with a new chart?','¿Empezar con otro plano?'),tr('This clears the current workshop from this tab. Keep any files you need before switching.','El taller actual se quitará de la pestaña. Guarda los archivos que necesites antes de cambiar.'),
     tr('New round','Otra ronda'),swap);
 }
}
let onAccept=null,loadMode='any',pendingReply=null,loadSession=0;
const modal=$('modal');
function closePanel(){
 loadSession++;pendingReply=null;onAccept=null;
 if(modal.open)modal.close();modal.replaceChildren();
 modal.classList.remove('proof');$('printout').replaceChildren();
}
modal.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
function popup(heading,body,action='',callback=null){
 onAccept=callback;
 modal.innerHTML='<div class="cap"><h2 id="dialog-title" tabindex="-1">'+heading+'</h2>'+
   b('dismiss',I('close'),'','x','aria-label="'+tr('Close','Cerrar')+'"')+'</div><div class="inside">'+body+'</div>'+
   (action?btns(primary('file-ok',action),b('dismiss',tr('Cancel','Cancelar'))):'');
 modal.setAttribute('aria-labelledby','dialog-title');
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;focusOn($('dialog-title'));
}
function ask(heading,details,yes,callback){popup(heading,copy(details),yes,callback)}
function showProblem(error){
 const reason={
   otherNote:tr('That reply belongs to another note. Open the journal with the same file code first.','La respuesta es de otra nota. Abre el diario que tenga el mismo código de archivo.'),
   size:tr('Choose a file no larger than 24 KiB.','Usa un archivo de hasta 24 KiB.'),
   answered:tr('This note already has a reading. Choose the journal from before that reading.','Esta nota ya tiene una lectura. Elige el diario de antes de esa lectura.'),
   locked:tr('This version is already closed. Use the journal saved just after sealing the note.','Esta versión ya está cerrada. Usa el diario guardado justo después de cerrar la nota.'),
   needJournal:tr('First open the private journal that belongs to this reply.','Abre primero el diario privado de esta respuesta.'),
   same:tr('Change the note before sealing it.','Cambia la nota antes de cerrarla.'),
   badText:tr('Use ordinary text. Remove unusual formatting and try again.','Escribe texto sin formato. Quita los caracteres especiales de formato e inténtalo otra vez.'),
   format:tr('Choose an intact Paper Bearings JSON file. Unrelated, damaged or incomplete files cannot be opened.','Elige un JSON íntegro de Paper Bearings. No se pueden abrir archivos ajenos, dañados o incompletos.')
 };
 const text=reason[error.message]||reason.format;
 const retry=loadMode==='match'?tr('Choose another journal','Elegir otro diario'):
    loadMode==='attach'?tr('Choose another reply','Elegir otra respuesta'):tr('Choose another file','Elegir otro archivo');
 popup(tr('Nothing changed.','Sin cambios.'),copy(text)+btns(b('dismiss',tr('Return','Volver'),'back','secondary'),
    modal.open?b('file-browse',retry,'open'):''));
}
function about(){
 popup(tr('About Paper Bearings','Acerca de Paper Bearings'),
  copy(tr('A writing workshop for two people facing the same harbour from opposite sides. Free to use, copy or adapt.','Un taller de escritura para dos personas que miran el mismo puerto desde lados opuestos. Uso, copia y adaptación libres.'))+
  copy(tr('A reader interprets every free-form note. The solo exercise uses three prewritten examples. No language model or account is needed.','En las notas libres, otra persona interpreta el texto. El ejercicio individual usa tres ejemplos preescritos. Funciona sin cuentas ni modelos de lenguaje.'))+
  copy(tr('Your work stays in this tab until you save or print it. Closing or reloading clears unsaved work. Files are unencrypted. Use invented examples and leave personal details out.','El trabajo se queda en esta pestaña hasta que lo guardes o imprimas. Al cerrar o recargar se pierde lo que no hayas guardado. Los archivos no están cifrados. Usa datos ficticios y omite detalles personales.'))+
  copy(tr('Created for ConstructEd by EazyHood with Codex. Codex developed the concept, software, illustrations and teaching material from the entrant’s brief.','Proyecto de EazyHood con Codex para ConstructEd. Codex desarrolló el concepto, el programa, las ilustraciones y el material didáctico a partir del encargo del participante.'))+
  '<details><summary>'+tr('Licences and credits','Licencias y créditos')+'</summary><pre>'+E($('credits').content.textContent)+'</pre></details>'+
  btns(b('dismiss',tr('Back to the harbour','Volver al puerto'),'back','secondary')));
}
function openPanel(mode='any'){
 loadMode=mode;
 if(mode!=='match')pendingReply=null;
 popup(mode==='match'?tr('Now choose the private journal','Ahora elige el diario privado'):mode==='attach'?tr('Open the reader’s reply','Abre la respuesta del lector'):tr('Open a workshop file','Abrir un archivo del taller'),
  (mode==='match'?copy(tr('The reply needs its matching private journal. The two filenames normally end with the same eight letters and numbers.','La respuesta necesita su diario privado. Los dos nombres de archivo suelen terminar con los mismos ocho caracteres.')):
   mode==='attach'?copy(tr('Choose the paper-reply file from your reader. It will be checked against this note.','Elige el archivo paper-reply de tu lector. Se comprobará que corresponda a esta nota.')):
   '<dl class="explain-files"><dt>paper-note</dt><dd>'+tr('Read a note from another writer.','Lee la nota que te enviaron.')+'</dd><dt>paper-reply</dt><dd>'+
    tr('Add one reading to your private journal.','Añade una lectura a tu diario privado.')+'</dd><dt>paper-PRIVATE-journal</dt><dd>'+
    tr('Writer only. Contains the destination and may include previous replies.','Solo para el autor. Contiene el destino y puede incluir respuestas anteriores.')+'</dd></dl>')+
  btns(primary('file-browse',tr('Choose JSON file','Elegir archivo JSON'),true,'open'))+fine(tr('Local files only. Limit 24 KiB.','Solo archivos locales de hasta 24 KiB.')));
}
function acceptFile(next,attach=false){
 const ok=()=>{closePanel();pairAdvance(next)};
 if(!attach&&(next.journal||W.unsaved(pair))){
    return ask(next.journal?tr('Open a private journal?','¿Abrir un diario privado?'):tr('Open another note?','¿Abrir otra nota?'),
      (next.journal?tr('Only the writer should continue. The destination is in this file. ','Solo debe continuar el autor. El archivo incluye el destino. '):'')+
       tr('It will replace your pair activity in this tab. Unsaved changes will be lost.','Se sustituirá la actividad en pareja de esta pestaña. Se perderán los cambios sin guardar.'),
       tr('Open file','Abrir archivo'),ok);
 }
 ok();
}
$('load').addEventListener('change',async e=>{
 const file=e.target.files[0];e.target.value='';
 if(!file||!modal.open||room.active)return;
 const active=++loadSession;
 const stillReading=()=>active===loadSession&&modal.open&&!room.active;
 try{
   if(file.size>File.maxBytes)throw Error('size');
   const buffer=await file.arrayBuffer();
   if(!stillReading())return;
   const data=File.parseLetter(new TextDecoder('utf-8',{fatal:true}).decode(buffer));
   if(loadMode==='match'){
      if(data.kind!=='journal'||!pendingReply)throw Error('needJournal');
      return acceptFile({...W.resume(File.attach(data,pendingReply)),saved:false});
   }
   if(loadMode==='attach'&&data.kind!=='reply')throw Error('format');
   if(data.kind==='reply'){
      if(pair?.step==='sealed'&&tab==='pair'&&File.latest(pair.journal).note.key===data.key)return acceptFile(W.merge(pair,data),true);
      if(loadMode==='attach')throw Error('otherNote');
      pendingReply=data;return openPanel('match');
   }
   acceptFile(W.resume(data));
 }catch(error){if(stillReading())showProblem(error)}
});
function fileAction(id){
 if(id==='file-ok'){
   const proceed=onAccept;
   closePanel();
   if(proceed)proceed();return;
 }
 if(id==='file-browse'){
   $('load').value='';$('load').click();return;
 }
 if(id==='file-attach')return openPanel('attach');
 if(tab!=='pair'||!pair)return;
 let data;
 if(id==='file-reply'&&pair.step==='download')data=pair.reply;
 if(id==='file-journal')data=W.journalLevel(pair);
 if(id==='file-note'&&pair.step==='sealed')data=File.exchange(W.journalLevel(pair));
 if(!data)return;
 download(W.filename(data),File.encode(data),'application/json');
 if(data.kind==='note')pair.shared=true;
 else pair.saved=true;
 workshop();refocus(id);say(tr('Check your downloads for ','Busca en tus descargas ')+W.filename(data));
}
function showKit(){noMap(room.active?room.room():teaching())}
function kitAction(id){
 if(id.startsWith('rr-'))return room.action(id);
 if(id!=='kit-pdf')return;
 const raw=atob($(language+'-files').content.textContent);
 const name='paper-kit-'+language+'.pdf';
 download(name,Uint8Array.from(raw,k=>k.charCodeAt(0)),'application/pdf');
 say(tr('Check your downloads for ','Busca en tus descargas ')+name);
}
function finishedPages(which){
 if(tab==='teacher'&&which==='teacher')return room.report();
 if(tab==='pair'&&pair?.step==='review'&&which==='pair')return journalPages(W.journalLevel(pair));
 if(tab==='solo'&&lesson.view==='transfer'&&lesson.done&&which==='solo')return lessonPage(lesson);
 return '';
}
// A browser print shortcut must never reveal another tab's journal or a
// sealed destination. Only a finished, currently visible review can print.
window.addEventListener('beforeprint',()=>{
 if(modal.open&&modal.classList.contains('proof'))return;
 $('printout').innerHTML=(!modal.open&&finishedPages(tab))||
   '<article class="record"><h2>Paper Bearings</h2>'+copy(tr(
     'Finish a reading to print it. For the classroom maps and slips, open Teacher’s kit and select Download print kit.',
     'Termina una lectura para imprimirla. Para los planos y fichas de clase, abre Para docentes y selecciona Descargar recortables.'))+'</article>';
});
window.addEventListener('afterprint',()=>{
 if(!modal.open||!modal.classList.contains('proof'))$('printout').replaceChildren();
});
function printPage(which){
 if(which==='now'){
    if(!modal.open||!modal.classList.contains('proof'))return;
    window.print();return;
 }
 if(which==='html'){
    if(!modal.open||!modal.classList.contains('proof'))return;
    const raw=exportHTML($('printout').innerHTML,$('bookcss').textContent,$('credits').content.textContent);
    const name='paper-'+(tab==='pair'?'PRIVATE-journal':tab==='teacher'?'group':'practice')+'-'+language+'.html';
    download(name,raw,'text/html;charset=utf-8');
    if(tab==='solo')lesson.kept=true;
    say(tr('Check your downloads for ','Busca en tus descargas ')+name);return;
 }
 const html=finishedPages(which);
 if(!html)return;
 $('printout').innerHTML=html;
 modal.classList.add('proof');
 popup(tr('Print preview','Vista de impresión'),
    btns(primary('print-now',tr('Print','Imprimir'),true,'print'),b('print-html',tr('Save a reading copy','Guardar copia de lectura'),'download','secondary'))+
    (tab==='teacher'?fine(tr('This summary contains group counts only. To resume, save the private record as JSON.','El resumen contiene solo cifras del grupo. Para continuar, guarda el registro privado en JSON.')):
    fine(tr('The copy contains the answers. Open it in a browser to read or print it. To resume a workshop, save the private journal as JSON.',
            'La copia contiene las respuestas. Ábrela en el navegador para leerla o imprimirla. Para continuar un taller, guarda el diario privado en JSON.')))+
    '<div class="reports">'+html+'</div>'+btns(b('dismiss',tr('Return','Volver'),'back','secondary')));
}
function render(){
 mast();
 if(tab==='solo')solo();
 else if(tab==='pair')workshop();
 else showKit();
}
function movePiece(i){
 if(tab==='pair')return pairMove(i);
 if(tab!=='solo'||lesson.view!=='read')return;
 lesson.pick=i;solo();say(loc(i,lesson.seat));
}
function setTab(key){
 if(room.active)return room.exit(()=>setTab(key));
 say('');
 tab=key;
 if(key==='pair'&&!pair)pair=W.fresh();
 advance();
}
function act(id){
 if(room.active&&!id.startsWith('rr-'))room.invalidate();
 if(W.inPass(pair)&&(id.startsWith('page-')||id==='open'||id==='to-pair'))return;
 if(id.startsWith('set-')){
   say('');setLanguage(id.slice(4));render();refocus(id);return;
 }
 if(id.startsWith('page-'))return setTab(id.slice(5));
 if(id==='flat'){stage.switchMap(!stage.flat);showMap(deskState,true);refocus(id);return}
 if(id.startsWith('see-')){
   const seat=id.slice(4);
   if(tab==='solo'){lesson.seat=seat;solo()}
   if(tab==='pair'){pair.seat=seat;workshop()}
   refocus(id);say(seatTitle(seat));return;
 }
 if(id==='to-pair')return setTab('pair');
 if(id==='about')return about();
 if(id==='dismiss')return closePanel();
 if(id==='open'&&!room.active)return openPanel();
 if(id.startsWith('print-'))return printPage(id.slice(6));
 if(id.startsWith('file-'))return fileAction(id);
 if(tab==='solo')soloAction(id);
 else if(tab==='pair')pairAction(id);
 else kitAction(id);
}
function soloAction(id){
 const a=lesson;
 if(id==='again'){
   const restart=()=>{lesson=defaultLesson();advance()};
   if(a.reflection&&!a.kept)return ask(tr('Leave this practice sheet?','¿Cerrar la hoja de práctica?'),tr('Your reflection will be cleared.','Se borrará tu reflexión.'),tr('Start over','Reiniciar'),restart);
   return restart();
 }
 if((id==='reveal'||id==='revisit')&&a.pick!==null){
   a.view='compare';a.seat='writer';advance(solo);return;
 }
 if(id==='repair'){
   a.view='repair';a.seat='writer';advance(solo);return;
 }
 if(id.startsWith('try-')){
   a.repair=Number(id.slice(4));a.firstRepair??=a.repair;
   solo();refocus(id);say(readExplanation(a.repair));return;
 }
 if(id==='transfer'||id==='challenge'){
   if(id==='challenge'){
      if(a.reflection&&!a.kept)return ask(tr('Try another chart?','¿Probar otro plano?'),tr('The new chart will replace this exercise and its reflection.','El plano nuevo sustituirá este ejercicio y su reflexión.'),tr('Try another chart','Cambiar de plano'),()=>{a.reflection='';soloAction(id)});
      a.challenge={...H.drawChart(a.challenge.chart),piece:'buoy'};
      Object.assign(a,{across:'',down:'',log:[],reflection:'',kept:false,done:false,tested:false});
   }
   a.view='transfer';a.seat='writer';advance(solo);return;
 }
 if(id==='check-cross'&&currentResult(a).cell!==null&&!a.tested){
   a.tested=true;
   a.log.push([a.across,a.down]);
   const hit=currentResult(a).correct;
   if(hit){a.seat='reader';a.done=true;advance(solo)}
   else {
     solo();const alert=$('sheet').querySelector('.comment');
     alert.tabIndex=-1;focusOn(alert,true);
   }
 }
}
$('map').addEventListener('mapfallback',()=>{if(deskState)showMap(deskState,true)});
document.addEventListener('click',e=>{const t=e.target.closest('[data-do]');if(t&&!t.disabled){try{act(t.dataset.do)}catch(err){if(['seal','respond'].includes(t.dataset.do)&&err.message==='format')return showProblem(Error('badText'));throw err}}});
// One tab stop for an entire note, including a long list of short words.
document.addEventListener('keydown',e=>{
 const here=e.target.closest('.phrase .word');
 if(!here||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||pair?.step!=='explain')return;
 const keys=['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'];
 if(!keys.includes(e.key))return;
 e.preventDefault();
 const group=here.parentElement,items=[...group.querySelectorAll('.word')];
 const dir=group.matches(':dir(rtl)')?-1:1;
 const move={ArrowRight:dir,ArrowLeft:-dir,ArrowDown:1,ArrowUp:-1};
 const pos=e.key==='Home'?0:e.key==='End'?items.length-1:
   Math.max(0,Math.min(items.length-1,items.indexOf(here)+move[e.key]));
 here.tabIndex=-1;items[pos].tabIndex=0;
 pair.reader.word=pos;
 focusOn(items[pos],true);
});
document.addEventListener('input',e=>{
 const {id,value}=e.target;
 if(e.target.matches('textarea')&&$(id+'-length'))$(id+'-length').textContent=value.length+' / '+e.target.maxLength;
 if(id==='reflection'){lesson.reflection=value;lesson.kept=false}
 if(tab==='pair'&&pair){
   if(e.target.name==='prior'&&e.target.checked)pair.reader.familiar=value;
   pairInput(id,value);
 }
});
document.addEventListener('change',e=>{
 if(e.target.dataset.rr)return room.change(e.target);
 const {id,value}=e.target;
 if(['across','down'].includes(id)&&tab==='solo'){
   lesson[id]=value;lesson.tested=false;
   solo();focusOn($(id));
 }
});
render();

// Keep drafts in memory. A native warning, where supported, gives a
// writer one chance to stop an accidental reload on a shared device.
function warnBeforeLeaving(event){
 if(!room.dirty&&!W.unsaved(pair)&&(!lesson.reflection.trim()||lesson.kept))return;
 event.preventDefault();
 event.returnValue=true;
}
window.addEventListener('beforeunload',warnBeforeLeaving);
