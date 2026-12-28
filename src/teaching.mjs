import * as H from './harbour.mjs';
import {walkthrough} from './example.mjs';
import {tr,language,E,I,b,primary,title,copy,fine,btns,dotMap,words,seatTitle,phrase,cross,clue,repairList,loc} from './views.mjs';
import {outcome,feeling} from './pair-views.mjs';

const heading=t=>'<h2>'+t+'</h2>';
const link=(url,t)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+t+'</a>';
const C=(a,d)=>'<div><strong>'+a+'</strong><p>'+d+'</p></div>';
const side=(base,seat,opts)=>'<figure>'+dotMap(base,{...opts,seat})+'<figcaption>'+seatTitle(seat)+'</figcaption></figure>';
const demo=()=>'<div class="demo-duo">'+H.seats.map(s=>side(H.first.chart,s,{pick:H.orient(3,s)})).join(I('turn'))+'</div>';
// The same fictional exchange appears in the downloadable files. The
// illustration is kept apart from any pair activity already in the tab.
function workedExample(){
 const {finished}=walkthrough(language);
 const cards=finished.rounds.map(({note,answer},i)=>
   '<article><h3>'+tr(i?'Revised direction':'First direction',i?'Indicación revisada':'Primera indicación')+'</h3>'+
   '<p class="example-line">“'+phrase(note.words,answer.excerpt)+'”</p>'+
   side(note.chart,'reader',{pick:answer.pick,other:answer.other,goal:finished.goal,piece:note.piece})+
   '<p class="example-answer">'+I('mail')+'<span>'+tr('Reader ','Lector ')+(i+1)+'</span></p><p>“'+E(answer.comment)+'”</p></article>').join('');
 return '<details class="worked"><summary>'+I('book')+'<span>'+tr('Both readers got it right. What changed?','Los dos acertaron. ¿Qué cambió?')+'</span>'+I('arrow')+'</summary>'+
   copy(tr('A fictional exchange to discuss after the new harbour (B). The flag marks the same destination on both maps. Each reader placed a boat and underlined the words that guided them.',
      'Ejemplo ficticio para comentar al terminar el segundo puerto (B). La bandera marca el mismo destino en ambos planos. Cada lector eligió el lugar del barco y subrayó las palabras que lo orientaron.'))+
   '<div class="example-cards">'+cards+'</div>'+
   '<p class="example-question">'+I('other')+'<span>'+tr('The first reader also considered the spot marked with a question mark. Which part of the second note rules it out?',
      'El primer lector también consideró el lugar con el signo de interrogación. ¿Qué parte de la segunda nota descarta esa opción?')+'</span></p>'+
   '<details><summary>'+tr('Discuss the clue','Comentar la pista')+'</summary>'+
   copy(tr('Both spots share the row of the pines. Only the boat is in the lighthouse’s column. The second reader reported one spot. A single response cannot tell us how everyone would read the note.',
      'Ambos lugares están en la fila de los pinos. Solo el barco queda en la columna del faro. El segundo lector indicó un único sitio. Una respuesta no revela cómo leerían la frase los demás.'))+
   '</details></details>';
}
export function teaching(){
 const sources=[
   [link('https://pubmed.ncbi.nlm.nih.gov/17037450/','Sato &amp; Matsushima (2006)'),
     tr('In experiment 3, seventh graders tried to draw from ninth graders’ descriptions. Reader feedback helped the writers revise. Paper Bearings adapts that idea to a different task.',
        'En el experimento 3, estudiantes de séptimo dibujaron a partir de descripciones de noveno. La devolución del lector ayudó a revisar los textos. Paper Bearings aplica esa idea a otra tarea.')],
   [link('https://www.terc.edu/edge/wp-content/uploads/sites/30/2023/09/Barrier-Game_Educator-Guide.pdf','TERC · Barrier Game (2023)'),
     tr('Barrier games already use hidden constructions and instructions. Here, opposite seats, an alternative destination and an underlined phrase help the writer locate uncertainty.',
        'Los juegos de barrera ya emplean instrucciones y construcciones ocultas. Aquí, los asientos opuestos, una opción alternativa y la frase subrayada ayudan a detectar la duda.')]];
 const steps=[
   [tr('First note','Primera nota'),tr('In Work in pairs, choose the boat for A. The writer selects a secret spot. Save Try a note for later. No pointing or extra hints.',
      'En pareja, usa el barco para A. Quien escribe elige un destino secreto. Reserva Prueba una nota para después. Evita gestos y pistas extra.')],
   [tr('First reading','Primera lectura'),tr('Ask the reader to choose one spot, mark a second only if it fits, then underline the words that guided them. Let them explain in their own words.',
      'Pide al lector que elija un sitio y marque un segundo solo si también le parece posible. Luego puede subrayar la pista y explicar cómo la interpretó.')],
   [tr('Rewrite for someone new','Revisión para otra persona'),tr('Compare both seats. Show the lighthouse example to the writer only. Keep the destination. Revise the wording for a new reader. The table uses the first rewrite.',
      'Comparen los dos lados. Muestra el ejemplo del faro solo al autor. Conserva el destino y revisa la nota para otro lector. La mesa cuenta la primera revisión.')],
   [tr('A different harbour','Otro puerto'),tr('Save A. Start a new round with the buoy for B. The same writer chooses a new spot on a different map, without a model or hints. Bring in the third reader.',
      'Guarda A. Empieza otra ronda con la boya para B. El mismo autor elige otro destino en un plano distinto, sin ejemplos ni pistas. Llama al tercer lector.')]];
 return '<article class="teacher"><div class="lesson-start"><div>'+title(tr('Writing for the other side','Escribir para el otro lado'))+
 copy(tr('A 20-minute lesson for ages 11 to 15. Can another person find one exact spot using only your sentence?',
    'Actividad de 20 minutos para edades de 11 a 15 años. ¿Puede otra persona encontrar un sitio exacto con solo leer tu frase?'))+
 btns(primary('to-pair',tr('Start in pairs','Empezar en pareja'),true,'pair'),b('kit-pdf',tr('Download print kit','Descargar recortables'),'download','secondary'))+
 fine(tr('Five pages in English. Switch to ES for Spanish. Works without a device after printing.',
    'Cinco páginas en español. Cambia a EN para inglés. Una vez impresas, no requieren dispositivos.'))+'</div>'+
 '<figure class="preview">'+demo()+'<figcaption>'+tr('“Just left of the lighthouse.”','«Justo a la izquierda del faro».')+
 '<span>'+tr('Two readers can follow this exactly and still disagree.','Dos personas pueden seguir la pista al pie de la letra y discrepar.')+'</span></figcaption></figure></div>'+
 '<div class="rr-entry">'+I('boat')+'<div>'+heading(tr('The second mark','La segunda marca'))+
 '<p>'+tr('Compare first choices with all the marks from the same group. Start with eight fictional cases.','Compara los aciertos con todas las marcas del mismo grupo. Prueba con ocho casos ficticios.')+'</p></div>'+
 b('rr-start',tr('Open reading table','Abrir mesa de lectura'),'arrow','secondary')+'</div>'+
 '<div class="kit-body"><section>'+heading(tr('A round in four steps','Una ronda en cuatro pasos'))+
 '<ol class="lesson-steps">'+steps.map(([h,t])=>'<li>'+C(h,t)+'</li>').join('')+'</ol></section>'+
 '<aside>'+heading(tr('What to look for','Qué observar'))+
 C(tr('Did the first choice match?','¿Acertó al primer intento?'),tr('Record it separately from a second choice. A match can still leave two plausible places.','Registra la primera opción por separado. Un acierto puede ocultar dos interpretaciones.'))+
 C(tr('Which phrase mattered?','¿Qué frase fue decisiva?'),tr('Ask what the reader underlined and how the writer changed that wording. The app never grades their prose.','Pregunta qué subrayó el lector y cómo revisó esas palabras el autor. La app no califica textos.'))+
 C(tr('Was the task new?','¿Conocía la tarea?'),tr('For three first encounters, reserve one new reader each for A1, A2 and B. While waiting, give them a different activity out of sight and earshot. Anyone who already knows the task or target can practise. Keep uncertainty separate.',
 'Para comparar, reserva tres lectores por autor, uno para A1, otro para A2 y otro para B. Dales otra actividad fuera de la vista y del oído del grupo hasta su turno. Quien conozca la tarea o el destino puede practicar. Separa los casos inciertos.'))+
 '</aside></div>'+workedExample()+
 '<section class="manual">'+heading(tr('Before class','Antes de la clase'))+
 '<details open><summary>'+tr('One screen, two screens or paper','Una pantalla, dos o papel')+'</summary>'+
 C(tr('One screen','Una pantalla'),tr('Seal the note, then cover the screen and pass it across. The app shows the chart from the opposite seat. The reader seals the reply and hands the device back. Compare after the handoff.',
 'Cierra la nota y cubre la pantalla antes de pasar el dispositivo. La aplicación muestra el plano del otro lado. El lector cierra la respuesta y devuelve el dispositivo. Comparen después de la entrega.'))+
 C(tr('Two screens','Dos pantallas'),tr('The writer saves paper-PRIVATE-journal and shares only paper-note. The reader uses Open file and returns paper-reply. The writer opens the private journal and then the matching reply. Their filenames end with the same eight-character code. Save the journal again after each change. A journal with the latest reply has “reviewed” in its name.',
 'El autor guarda paper-PRIVATE-journal y pasa solo paper-note. El lector usa Abrir archivo y devuelve paper-reply. El autor abre el diario y después la respuesta. Los nombres originales terminan en el mismo código de ocho caracteres. Guarda el diario tras cada cambio. Cuando incluye la última lectura, su nombre lleva «reviewed».'))+
 C(tr('Paper','Papel'),tr('Print single-sided, fit to Letter or A4. Keep pages 1 and 5. Cut the paired maps and reply slips along the dashed lines. Keep maps upright on either side of a folder. To compare, align all three landmarks with the writer’s map. The reply text will be upside down. Keep the example on page 5 covered until after B.',
 'Imprime a una cara y ajusta a carta o A4. Reserva las páginas 1 y 5. Recorta los planos, las notas y las respuestas por las líneas discontinuas. Separen los planos con una carpeta. Para comparar, alinea los tres dibujos de la respuesta con los del autor. El texto quedará boca abajo. Tapa el ejemplo de la página 5 hasta terminar B.'))+
 '</details><details><summary>'+tr('Access and privacy','Acceso y privacidad')+'</summary>'+
 C(tr('Map and keyboard','Plano y teclado'),tr('Switch to Flat map for labelled squares. Tab into the chart and explore with arrow keys. Enter or Space selects a mooring. Row and column numbers always refer to your seat. Each square has a screen-reader label. Use the device’s reduced-motion setting to skip movement.',
 'El plano ofrece casillas con texto. Usa Tab para entrar y las flechas para recorrerlo. Intro o Espacio seleccionan un amarre. La fila y la columna corresponden al asiento actual. Las casillas tienen etiquetas para lectores de pantalla. Activa menos movimiento en el dispositivo para omitir animaciones.'))+
 C(tr('Local only','Archivos locales'),tr('Never enter real names or personal details. Notes are plain text and the journal contains the answer. A covered screen helps partners take turns, but it cannot protect against deliberate inspection. The app has no account, cloud sync or automatic saving. On a shared computer, take your files with you.',
 'Omite datos personales y nombres. Los archivos son texto sin cifrar. El diario incluye la respuesta. La pantalla cubierta sirve para respetar los turnos, pero no impide una inspección deliberada. No hay cuentas, sincronización ni guardado automático. En un equipo compartido, llévate tus archivos.'))+
 '</details><details><summary>'+tr('What the evidence can tell us','Qué nos dice la evidencia')+'</summary>'+
 C(tr('A small classroom check','Una prueba en clase'),tr('Count first-choice matches with and without a second spot on the first note, revision and new chart. Count first-time readers at each step, note missing responses and compare the actual wording. Changing readers also changes prior knowledge. These observations cannot establish a causal effect.',
 'Cuenta los aciertos con y sin alternativa en la primera nota, la revisión y el plano nuevo. Anota el total de lecturas nuevas por fase, las respuestas ausentes y los cambios en las palabras. Cambiar de lector también cambia los conocimientos previos. Esta comparación no prueba causalidad.'))+
 sources.map(([h,t])=>C(h,t)).join('')+
 fine(tr('External sources open online. This activity has not been evaluated in a classroom.','Los enlaces externos requieren conexión. Esta actividad aún no se ha evaluado en un aula.'))+
 '</details></section></article>';
}


function recordTop(name,number){
 return '<div class="record-top">'+I('mark')+'<strong>Paper Bearings</strong><span>'+name+' · '+number+'</span></div>';
}
const resultHeading=t=>'<h2>'+t+'</h2>';
const sub=(h,txt)=>'<div class="record-p"><strong>'+h+'</strong><p>'+txt+'</p></div>';
const q=t=>'<span dir="auto">“'+E(t)+'”</span>';
const reflect=txt=>sub(tr('What changed when you turned the chart?','¿Qué cambió al girar el plano?'),
  txt?'<span dir="auto">'+E(txt)+'</span>':'<span class="blank-lines"></span>');
const homeKey=()=>'<div class="record-key">'+H.landmarks.map(k=>'<span>'+I(k)+words()[k]+'</span>').join('')+'</div>';
const symbols=other=>'<div class="record-key"><span>'+I('aim')+tr('Writer’s target','Destino del autor')+'</span>'+
  (other!==null?'<span>'+I('other')+tr('Second choice','Segunda opción')+'</span>':'')+'</div>';
const pairedMaps=(chart,op)=>'<div class="maps-report">'+H.seats.map(seat=>side(chart,seat,op)).join('')+'</div>';
export function journalPages(log){
 const n=log.rounds.length;
 return log.rounds.map(({note,answer},i)=>{
   if(!answer)throw Error('incomplete');
   const [h,t]=outcome(log,{note,answer});
   return '<article class="record">'+recordTop(tr('Private journal','Diario privado'),(i+1)+' / '+n)+resultHeading(h)+
   '<p class="record-note">“'+phrase(note.words,answer.excerpt)+'”</p>'+
   '<div class="record-key"><span>'+I(note.piece)+words()[note.piece]+tr(' · First choice',' · Primera opción')+'</span>'+symbols(answer.other)+'</div>'+
   pairedMaps(note.chart,{piece:note.piece,pick:answer.pick,other:answer.other,goal:log.goal})+
   homeKey()+'<p class="record-meta">'+tr('Writer’s side','Lado del autor')+' · '+tr('Target','Destino')+' '+loc(log.goal,'writer')+' · '+tr('First choice','Elección')+' '+loc(answer.pick,'writer')+
    (answer.other===null?'':' · '+tr('Second','Segunda')+' '+loc(answer.other,'writer'))+'</p>'+
   sub(tr('Reader feedback','Devolución del lector'),(answer.comment?q(answer.comment)+'<br>':'')+
     (answer.excerpt?tr('The underline shows which words the reader marked. ','El lector marcó las palabras subrayadas. '):tr('No words were marked. ','El lector no señaló palabras. '))+
     feeling(answer.familiar)+'.')+
   sub(tr('Discuss','Para conversar'),t)+
   '<div class="record-foot">'+tr('Contains the answer. Keep this page out of sight until the next reader has replied.',
    'Contiene la solución. Guarda esta hoja hasta que haya respondido el siguiente lector.')+'</div></article>';
 }).join('');
}
export function lessonPage(a){
 if(!a.done)throw Error('incomplete');
 const chosen=repairList()[a.firstRepair];
 return '<article class="record">'+recordTop(tr('Individual practice','Práctica individual'),'1 / 1')+
 resultHeading(tr('A note for either seat','Una nota para ambos lados'))+
 '<div class="practice"><div>'+side(H.first.chart,'reader',{piece:'boat',pick:a.pick,goal:H.first.goal})+'</div><div>'+
 sub(tr('The note','La nota'),q(clue()))+
 sub(tr('My reading','Mi lectura'),loc(a.pick,'reader')+'. '+tr('The flag marks the writer’s destination.','La bandera indica el destino del autor.'))+
 sub(tr('First rewrite I tried','Primera versión que probé'),q(chosen))+'</div></div>'+
 sub(tr('One mooring from both sides','Un único amarre desde los dos lados'),q(repairList()[1]))+
 '<div class="practice"><div>'+side(a.challenge.chart,'writer',{piece:'buoy',pick:a.challenge.goal,goal:a.challenge.goal})+'</div><div>'+
 sub(tr('My note for a new harbour','Mi nota para un puerto nuevo'),q(cross(a.across,a.down)))+
 sub(tr('Attempts at this crossing','Intentos en este cruce'),a.log.length+' · '+tr('The buoy reaches the flag.','La boya llega a la bandera.'))+homeKey()+'</div></div>'+
 reflect(a.reflection)+
 '<div class="record-foot">'+tr('Try a new chart with a partner. Which words help them choose?','Prueba un plano nuevo en pareja. ¿Qué palabras ayudan a elegir?')+'</div></article>';
}
export function exportHTML(contents,css,licences){
 return '<!doctype html><html lang="'+language+'"><meta charset="utf-8"><title>Paper Bearings · '+tr('Reading record','Registro de lectura')+
 '</title><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer">'+
 '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; img-src data:; font-src data:; base-uri &#39;none&#39;; form-action &#39;none&#39;">'+
 '<style>'+css+'</style><body class="standalone"><main class="reports">'+contents+'</main><template id="credits">'+E(licences)+'</template></body></html>';
}
