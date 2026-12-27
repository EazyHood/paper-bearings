import * as H from './harbour.mjs';
import * as File from './letters.mjs';
import {canWrite,readerView} from './workshop.mjs';
import {E,tr,words,I,b,primary,inactive,msg,title,copy,fine,btns,prompt,loc,phrase,commentary,field,activity} from './views.mjs';
const pieceName=k=>tr(k==='boat'?'the boat':'the buoy',k==='boat'?'el barco':'la boya');
const placeName=(k,seat)=>'<bdi>'+loc(k,seat)+'</bdi>';
const swap=()=>b('new-pair',tr('New round','Otra ronda'),'again');
export const draftHint=s=>s.step==='compose'&&s.goal===null?tr('Choose a mooring on the chart first.','Elige primero un amarre en el plano.'):
 !File.clean(s.draft)?tr('Write a direction for someone facing you.','Escribe una indicación para quien se sienta enfrente.'):
 !canWrite(s)?tr('Try different wording before sealing.','Prueba una frase diferente antes de cerrar.'):
 tr('Only the chart, the piece and your words go to the reader.','El lector solo recibe el plano, la pieza y tu texto.');
const noNames=()=>tr('Leave out names and personal details.','Omite nombres y datos personales.');
const nextNote=s=>tr('Version ','Versión ')+(s.journal?s.journal.rounds.length+1:1);
export function feeling(id){
 return {new:tr('First look at the target','Primera vez ante el destino'),
   seen:tr('Target seen before','Ya conocía el destino'),
   unknown:tr('Prior knowledge unknown','Sin datos sobre conocimiento previo')}[id];
}
export function outcome(journal,round){
 const code=H.describeResult(journal.goal,round.answer);
 return {
   match:[tr('Same spot.','El mismo lugar.'),tr('The first choice matched. Ask which words ruled out the other moorings.','La primera opción acertó. Pregunta qué palabras descartaron los demás amarres.')],
   unsure:[tr('A match with a doubt.','Un acierto con dudas.'),tr('The first choice matched, but another spot seemed possible. Which words could rule it out?','La primera opción acertó, pero otro lugar parecía posible. ¿Qué palabras lo descartarían?')],
   second:[tr('The second choice matched.','La segunda opción acertó.'),tr('The flag was also plausible. What made the reader put the piece elsewhere first?','El lector consideró el destino correcto. ¿Qué le hizo elegir otro lugar primero?')],
   apart:[tr('Two different places.','Dos lugares distintos.'),tr('Look from the reader’s seat. Which part of the note could lead to their choice?','Mira desde el lado del lector. ¿Qué parte de la nota pudo llevarle a elegir ese lugar?')]
 }[code];
}
export const outcomeShort=(journal,round)=>({
 match:tr('Matched','Acierto'),unsure:tr('Matched, also saw another','Acierto con otra opción'),second:tr('Second choice','Segunda opción'),apart:tr('Different spot','Otro lugar')
})[H.describeResult(journal.goal,round.answer)];

const privateSave=(saved=false)=>b('file-journal',tr('Save private journal','Guardar diario privado'),saved?'check':'download','secondary');
const anotherReader=()=>tr('Try the new note with someone who hasn’t seen the target. Count a repeat reading as practice.',
 'Prueba la revisión con alguien que desconozca el destino. Si la misma persona repite, cuenta esa lectura como práctica.');
function composition(s){
 const rev=s.step==='rewrite',last=rev?File.latest(s.journal):null;
 const intro=title(rev?tr('Keep the spot. Change the words.','Mismo sitio, otras palabras.'):tr('Write across the table.','Escribe para quien está enfrente.'))+
   (rev?copy(anotherReader()):copy(tr('Writer, keep the screen to yourself. Choose a piece and tap a + to set its secret spot. Your reader will see the other side.',
    'Escribe sin mostrar la pantalla. Elige una pieza y toca un + para fijar su destino secreto. Tu pareja verá el lado opuesto.')));
 const controls=rev?
   '<div class="last"><strong>'+tr('Last reading','Última lectura')+'</strong><p>“'+phrase(last.note.words,last.answer.excerpt)+'”</p>'+
    (last.answer.comment?'<p dir="auto">'+E(last.answer.comment)+'</p>':fine(outcomeShort(s.journal,last)+' · '+feeling(last.answer.familiar)))+'</div>':
   '<div class="tools-row"><div class="pieces" role="group" aria-label="'+tr('Piece','Pieza')+'">'+H.pieces.map(k=>
     b('piece-'+k,words()[k],k,'small-piece','aria-pressed="'+(k===s.piece)+'"')).join('')+'</div>'+b('shuffle',tr('Change chart','Cambiar plano'),'chart')+'</div>';
 const text=controls+(s.goal!==null?'<p class="where-at">'+I('aim')+tr('Destination','Destino')+' · '+loc(s.goal,'writer')+'</p>':'')+
   field('draft',nextNote(s)+' · '+tr('Where should '+pieceName(s.piece)+' go?','¿Dónde va '+pieceName(s.piece)+'?'),s.draft,File.maxNote,noNames())+
   btns(primary('seal',tr('Seal the note','Cerrar la nota'),canWrite(s),'mail'),rev?
      b('cancel-rewrite',tr('Back to the readings','Volver a las lecturas'),'back'):
      b('open',tr('I received a file','Recibí un archivo'),'open'))+
   '<p class="fine" id="draft-hint">'+draftHint(s)+'</p>';
 return [intro,text,s,{seat:'writer',pick:s.goal,allow:!rev},s.step];
}
const envelope=k=>'<div class="envelope '+k+'" aria-hidden="true"><div class="stamp">'+I(k==='return'?'edit':k==='download'?'check':'mark')+'</div></div>';
const card=(k,heading,detail,actions,below='')=>'<div class="handover '+k+'">'+envelope(k)+title(heading)+copy(detail)+btns(...actions)+below+'</div>';
function sealed(s){
 const n=s.journal.rounds.length;
 return '<div class="dispatch">'+envelope('sealed')+title(tr('Your note is sealed.','La nota está cerrada.'))+
 copy((n>1?tr('Version '+n+'. Find someone new to read this note.','Versión '+n+'. Busca a otra persona para leer esta nota.'):
    tr('Choose how the reader will open it.','Elige cómo la va a abrir tu pareja.')))+
 '<div class="routes"><section><h2>'+tr('One device','Un dispositivo')+'</h2>'+
 copy(tr('Cover the screen. Pass the device to the reader. The chart will open from their seat.','Primero cubre la pantalla. Pasa el dispositivo a la persona de enfrente. La app le mostrará su lado.'))+
 btns(primary('cover',tr('Cover the screen','Cubrir pantalla'),true,'lock'))+'</section>'+
 '<section><h2>'+tr('Two devices','Dos dispositivos')+'</h2>'+
 '<ol><li>'+tr('Keep the private journal. It has your answer.','Guarda el diario privado. Contiene la solución.')+
 btns(privateSave(s.saved))+'</li><li>'+tr('Give the reader only the note file.','Comparte solo el archivo de la nota.')+
 btns(b('file-note',tr('Download note only','Descargar solo nota'),s.shared?'check':'download','secondary'))+
 '</li><li>'+tr('Open their reply here or reopen your journal first.','Abre la respuesta aquí o vuelve a abrir antes el diario.')+
 btns(b('file-attach',tr('Open reply','Abrir respuesta'),'open'))+'</li></ol></section></div>'+
 fine(tr('Plain text files. Anyone with the journal can read its contents. Check that the files were saved before leaving.',
 'Son archivos de texto. Quien tenga el diario puede leerlo. Comprueba las descargas antes de salir.'))+
 btns(b('unwrite',tr('Edit before handing over','Editar antes de entregar'),'edit'),swap())+'</div>';
}
function addressed(view){
 const r=view.reader,{note,pick,other,choosing}=r;
 const intro=title(choosing?tr('What else could fit?','¿Qué otro sitio encaja?'):tr('Where would you put '+pieceName(note.piece)+'?','¿Dónde pondrías '+pieceName(note.piece)+'?'))+
  (choosing?copy(tr('Tap a different mooring for your second choice. The first one stays put.','Toca otro amarre como segunda opción. La primera se queda en su lugar.')):
    copy(tr('Read the note without asking the writer for help. Tap a + on your chart.','Lee la nota sin pedir ayuda a quien la escribió. Toca un + en tu plano.')))+
  msg(note.words,note.piece);
 const tail=(pick!==null?'<div class="answers">'+
    '<div>'+I(note.piece)+'<span>'+tr('My choice','Elijo')+' · '+placeName(pick,'reader')+'</span></div>'+
    (other!==null?'<div>'+I('other')+'<span>'+tr('Also possible','También posible')+' · '+placeName(other,'reader')+'</span></div>':'')+'</div>'+
    btns(choosing?b('alt-cancel',tr('Cancel second choice','Cancelar segunda opción'),'back','secondary'):
      b('alt',other===null?tr('I see another possible spot','Veo otro sitio posible'):tr('Change second choice','Cambiar segunda opción'),'other','secondary'),
      other!==null?b('alt-clear',tr('Remove second','Quitar segunda'),'close'):''):
     prompt(tr('Choose the mooring you think they meant.','Elige el amarre que crees que te indicaron.')))+
    '<p class="inline-error" role="alert" id="berth-error" hidden></p>'+
    btns(primary('explain',tr('Explain my reading','Explicar mi lectura'),pick!==null&&!choosing))+
    fine(tr('The writer will see your first choice and any other spot you mark.','El autor verá tu elección y cualquier otro sitio que marques.'));
 return [intro,tail,note,{pick,other,allow:true,seat:'reader'},'locate'];
}
export function wordHelp(r){
 if(r.selecting)return tr('Choose the other end, or keep one word. Use the arrows to move, Tab to continue.','Marca el otro extremo o deja una sola palabra. Usa las flechas para moverte y Tab para seguir.');
 return tr('Select one or both ends of a phrase. Use the arrow keys to move, Tab to skip.','Marca una palabra o los dos extremos de una frase. Muévete con las flechas o pulsa Tab para saltar.');
}
function reply(view){
 const r=view.reader,{note,excerpt,familiar}=r;
 const span=H.wordRanges(note.words).map(([a,d],i)=>{
   const active=!!excerpt&&i>=excerpt[0]&&i<=excerpt[1];
   return b('word-'+i,E(note.words.slice(a,d)),'','word','tabindex="'+(i===r.word?0:-1)+'" aria-pressed="'+active+'"');
 }).join(' ');
 const intro=title(tr('Which words led you there?','¿Qué palabras te guiaron?'))+
  '<div class="phrase" role="toolbar" aria-describedby="choose-words" aria-label="'+tr('Underline part of the note','Subraya una parte de la nota')+'" dir="auto">'+span+'</div>'+
  '<div class="helper"><span id="choose-words">'+wordHelp(r)+'</span>'+b('clear-words',tr('Clear','Quitar'),'close','link',inactive(excerpt))+'</div>';
 const tail=field('comment',tr('What did the words mean to you?','¿Cómo interpretaste esas palabras?'),r.comment,File.maxFeedback,tr('Optional. ','Opcional. ')+noNames(),2)+
  '<fieldset class="prior"><legend>'+tr('Had you seen the target before reading?','¿Conocías el destino antes de leer?')+'</legend><div>'+
  ['new','seen','unknown'].map((id,i)=>'<label><input type="radio" name="prior" value="'+id+'" '+(id===familiar?'checked':'')+'>'+
    tr(['No','Yes','Not sure'],['No','Sí','No lo sé'])[i]+'</label>').join('')+'</div></fieldset>'+
  btns(primary('respond',view.local?tr('Seal my reply','Cerrar respuesta'):tr('Prepare reply file','Preparar respuesta'),true,'fold'),
  b('relocate',tr('Move the piece','Mover pieza'),'back'));
 return [intro,tail,note,{seat:'reader',pick:r.pick,other:r.other},'explain'];
}
function compare(s){
 const {journal,focusRound,seat}=s,{rounds,goal}=journal;
 const current=rounds[focusRound],{note,answer}=current,n=rounds.length;
 const [heading,explain]=outcome(journal,current);
 const tabs=rounds.map((r,i)=>b('round-'+i,'<span>'+tr('Note ','Nota ')+(i+1)+'</span><span>'+outcomeShort(journal,r)+'</span>','','history','aria-pressed="'+(i===focusRound)+'"')).join('');
 const intro=title(heading)+(n>1?'<div class="history-tabs" role="group" aria-label="'+tr('Readings','Lecturas')+'">'+tabs+'</div>':'')+
   '<div class="reading"><p>“'+phrase(note.words,answer.excerpt)+'”</p>'+
    (answer.excerpt?fine(tr('The reader underlined these words.','El lector subrayó esas palabras.')):fine(tr('No words underlined.','Sin subrayado.')))+
    (answer.comment?'<div class="reader-says"><strong>'+tr('Reader','Lector')+'</strong><span dir="auto">'+E(answer.comment)+'</span></div>':'')+
   '</div>';
 const sit=answer.familiar==='new'?tr('The reader reported they had not seen this target.','El lector indicó que desconocía el destino.'):
  answer.familiar==='seen'?tr('Practice reading. The reader knew the target.','Lectura de práctica. El lector conocía el destino.'):
  tr('The reader did not confirm whether the target was new to them.','El lector no confirmó si ya conocía el destino.');
 const card='<div class="facts"><span>'+I('aim')+tr('Target · ','Destino · ')+loc(goal,seat)+'</span><span>'+I(note.piece)+tr('First · ','Primera · ')+loc(answer.pick,seat)+'</span>'+
   (answer.other!==null?'<span>'+I('other')+tr('Second · ','Segunda · ')+loc(answer.other,seat)+'</span>':'')+'</div>';
 const tail=card+copy(explain)+fine(sit)+
   btns(n<File.maxRounds?primary('rewrite',n>1?tr('Revise latest note','Revisar última nota'):tr('Rewrite for a new reader','Revisar para otro lector'),true,'edit'):
    primary('print-pair',tr('Print all three readings','Imprimir las tres lecturas'),true,'print'),privateSave(s.saved))+
   btns(n<File.maxRounds?b('print-pair',tr('Print readings','Imprimir lecturas'),'print'):'',swap())+
   (n===File.maxRounds?fine(tr('Now swap roles. Use a new harbour and write a fresh direction without looking at these notes.',
   'Ahora cambien de papel. Escriban para otro puerto sin consultar estas notas.')):'');
 return [intro,tail,note,{pick:answer.pick,other:answer.other,goal,turn:true,seat},'review'];
}
export function pairView(s){
 switch(s.step){
   case 'compose':case 'rewrite':return composition(s);
   case 'sealed':return sealed(s);
   case 'covered':return card('covered',tr('Pass the device.','Pasa el dispositivo.'),
    tr('Reader, open the envelope when you have the screen to yourself.','Lector, abre el sobre cuando tengas la pantalla para ti.'),
    [primary('read',tr('Open my note','Abrir mi nota'),true,'mail')]);
   case 'locate':return addressed(readerView(s));
   case 'explain':return reply(readerView(s));
   case 'unanswered':return card('return',tr('Pass it back.','Devuelve el dispositivo.'),
    tr('No reading was recorded. Give the device back to the writer. The sealed note is still available.',
       'No se guardó ninguna lectura. Devuelve el dispositivo al autor. La nota sigue cerrada y disponible.'),
    [primary('compare',tr('Continue as the writer','Continuar como autor'),true,'mail')]);
   case 'return':return card('return',tr('Pass it back.','Devuelve el dispositivo.'),
    tr('Writer, take the device back before you reveal the destination.','Quien escribió la nota debe recuperar el dispositivo antes de mostrar el destino.'),
    [primary('compare',tr('Compare as the writer','Comparar como autor'),true,'turn')]);
   case 'download':return card('download',tr('Return your reading.','Devuelve tu lectura.'),
    tr('Download the reply and give it to the writer. They can open it with their private journal. Only they have the target.','Descarga la respuesta y pásasela al autor. Puede abrirla junto con su diario privado. Solo el autor tiene el destino.'),
    [primary('file-reply',tr('Download reply','Descargar respuesta'),true,'download'),swap()],
    fine(s.saved?tr('Check your downloads for paper-reply before you leave.','Busca paper-reply en tus descargas antes de salir.'):tr('Nothing has been sent. Share the file yourself.','No se ha enviado nada. Comparte el archivo personalmente.')));
   case 'review':return compare(s);
   default:throw Error('step');
 }
}
