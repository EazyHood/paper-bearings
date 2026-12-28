import { tr, I, b, btns, primary, title, copy, fine } from './views.mjs';
import {
  stages,
  marks,
  codes,
  answered,
  started,
  distinct,
  maxCases,
  bucket,
  flows,
  results,
} from './readings.mjs';

const label = () => ({
  a1: tr('First note', 'Primera nota'),
  a2: tr('Rewrite', 'Revisión'),
  b: tr('New harbour', 'Otro puerto'),
  idle: tr('Not started', 'Sin empezar'),
  missing: tr('No reply', 'Sin respuesta'),
  match: tr('Hit, no other mark', 'Acierto sin otra marca'),
  unsure: tr('Hit plus another mark', 'Acierto con otra marca'),
  second: tr('Target marked second', 'Destino en segundo lugar'),
  apart: tr('Target not marked', 'Destino sin señalar'),
  first: tr('First encounter', 'Primera lectura'),
  practice: tr('Practice', 'Práctica'),
  unknown: tr('Exposure unknown', 'Exposición incierta'),
  unverified: tr('Task B not verified', 'Consigna B sin verificar'),
});
const compact = () =>
  tr(
    ['Hit alone', 'Hit + another', 'Second only', 'No match'],
    ['Acierto solo', 'Acierto + otra', 'En 2.º lugar', 'Sin acierto'],
  );
const code = (n) => String(n).padStart(2, '0');
const fraction = (x, y) => (y ? x + ' / ' + y : '—');
const ratio = (x, y) => `<strong>${x}</strong><span>/ ${y}</span>`;
const longCount = (n, enOne, enMany, esOne, esMany) =>
  n + ' ' + tr(n === 1 ? enOne : enMany, n === 1 ? esOne : esMany);
const writers = (n) => longCount(n, 'writer', 'writers', 'autor', 'autores');
const paperNote = (text, ico = 'info') => `<p class="rr-hint">${I(ico)}<span>${text}</span></p>`;
const listToggle = (id, text, chosen) => b(id, text, '', 'rr-toggle', 'aria-pressed="' + chosen + '"');
const rowsum = (matrix) => matrix.map((r) => r.reduce((a, b) => a + b, 0));
const flip = (m) => m.map((_, i) => m.map((row) => row[i]));
const colors = ['#99e1c6', '#ffd37f', '#ffa083', '#aecddd'];

// Ribbons use one common scale on both banks. Stack source slices by
// destination, target slices by source. A zero transition has no path.
export function channels(matrix) {
  const left = rowsum(matrix),
    right = rowsum(flip(matrix));
  const scale = 68 / Math.max(1, ...left, ...right);
  const bank = (values) => values.map((count, i) => i * 100 + 50 - (count * scale) / 2);
  const from = bank(left),
    to = bank(right);
  const ribbons = [];
  for (const [i, list] of matrix.entries())
    for (const [j, n] of list.entries()) {
      if (!n) continue;
      const depth = n * scale;
      ribbons.push({ i, j, n, depth, a: from[i], b: to[j] });
      from[i] += depth;
      to[j] += depth;
    }
  return { left, right, ribbons };
}
function tide(matrix, detail) {
  const { left, right, ribbons } = channels(matrix);
  const words = detail ? compact() : tr(['First hit', 'Other choice'], ['Acierto', 'Otro lugar']);
  const colorsFor = detail ? colors : [colors[0], colors[3]];
  const bank = (values) =>
    `<div class="rr-bank">${values.map((count, i) => `<div style="--tone:${colorsFor[i]}"><span>${words[i]}</span><b>${count}</b></div>`).join('')}</div>`;

  const blends = ribbons
    .map(({ i, j }) =>
      i === j
        ? ''
        : `<linearGradient id="rr-link-${i}-${j}" gradientUnits="userSpaceOnUse" x1="1" y1="0" x2="359" y2="0"><stop offset="10%" stop-color="${colorsFor[i]}"/><stop offset="90%" stop-color="${colorsFor[j]}"/></linearGradient>`,
    )
    .join('');
  const paths = ribbons
    .map(({ i, j, n, a, b, depth: d }) => {
      const curve = `M0 ${a} C178 ${a},182 ${b},360 ${b} L360 ${b + d} C182 ${b + d},178 ${a + d},0 ${a + d}Z`;
      const center = `M2 ${a + d / 2} C178 ${a + d / 2},182 ${b + d / 2},358 ${b + d / 2}`;
      const key = words[i] + ' → ' + words[j] + ' · ' + writers(n);
      const fill = i === j ? colorsFor[i] : `url(#rr-link-${i}-${j})`;
      // At 1 of 80, a full outline would paint over the thinnest ribbon.
      return `<g><title>${key}</title><path fill="${fill}" class="${d < 5 ? 'rr-thin' : 'rr-band'}" d="${curve}"/>${d >= 8 ? `<path class="rr-current" d="${center}"/>` : ''}</g>`;
    })
    .join('');
  return `<div class="rr-flow" data-lanes="${matrix.length}" aria-hidden="true">${bank(left)}
 <svg viewBox="0 0 360 ${matrix.length * 100}" preserveAspectRatio="none" focusable="false"><defs>${blends}</defs>${paths}</svg>
 ${bank(right)}</div>`;
}

const head = (text, n, d) => `<div><span>${text}</span><div class="rr-ratio">${ratio(n, d)}</div></div>`;
export function lines(p, detail) {
  const n = p.first.total;
  const which = detail ? 'match' : 'hit';
  const unit = detail
    ? tr('First choice matched, no alternative marked', 'Aciertos sin otra marca')
    : tr('First choice matched', 'Aciertos en primera opción');
  const matrix = flows(p.pairs, detail);
  return `<div class="rr-diagram">
  <div class="rr-fig-head">${head('A1 · ' + label().a1, p.first[which], n)}
    <div class="rr-compass">${I('boat')}<span>${unit}</span></div>
    ${head('A2 · ' + label().a2, p.second[which], n)}</div>
  ${tide(matrix, detail)}
  <p class="rr-footline">${tr('Read left to right. A wider band carries more writers.', 'Lee de izquierda a derecha. Una banda más ancha reúne a más autores.')}</p>
 </div>`;
}

function narrative(p, detail) {
  const n = p.first.total;
  const kept = p.keptHit;
  if (detail) {
    const lost = p.lostAlternative,
      added = p.addedAlternative;
    const heading =
      kept === 0
        ? tr('A different question', 'Otra pregunta')
        : lost || added
          ? tr('Look at the second mark', 'Mira la segunda marca')
          : tr('What stayed the same?', '¿Qué se mantuvo?');
    return `<h2>${heading}</h2>
    <p>${tr('Both first choices hit the target in ' + kept + ' of ', 'Ambos lectores acertaron a la primera en ' + kept + ' de ') + longCount(n, 'case', 'cases', 'caso', 'casos') + '.'}</p>
    ${
      kept
        ? `<p class="rr-scope">${tr('Among these double hits', 'Dentro de esos aciertos dobles')}</p><dl><div><dt>${tr('Alternative gone', 'Desapareció la otra marca')}</dt><dd>${lost}</dd></div>
    <div><dt>${tr('Alternative appeared', 'Apareció otra marca')}</dt><dd>${added}</dd></div></dl>`
        : ''
    }
    <p class="rr-question">${kept ? tr('Could another spot fit from either seat? Which words might rule it out?', '¿Cabe otro lugar desde alguno de los asientos? ¿Qué palabras lo descartarían?') : tr('Ask which words led each reader to the place they chose.', 'Pregunta qué palabras llevaron a cada lector al lugar que eligió.')}</p>`;
  }
  const same = p.first.hit === p.second.hit;
  return `<h2>${same ? tr('Same score. Same reading?', 'Mismo resultado. ¿Misma lectura?') : tr('The hit count changed', 'Cambió el número de aciertos')}</h2>
 <p>${tr('Compare two notes by ' + writers(n) + ' with a fresh reader for each version.', 'Compara las dos notas de ' + writers(n) + ' con una persona nueva en cada lectura.')}</p>
 <p>${tr('A reader can find the intended mooring and still see another possibility.', 'Alguien puede llegar al amarre correcto y ver otro lugar posible.')}</p>
 <p class="rr-question">${tr('What would you ask the writers to change?', '¿Qué pedirías cambiar en la nota?')}</p>`;
}

function comparison(p, detail, total) {
  if (!p.first.total)
    return `<section class="rr-nopairs">${I('boat')}<div>
 <h2>${total ? tr('Waiting for a pair of readings', 'Falta un par de lecturas') : tr('One case per writer', 'Un caso por autor')}</h2>
 <p>${total ? tr('The comparison needs A1 and A2 from one writer, both read for the first time. The phase counts below still include other replies.', 'Para comparar hacen falta A1 y A2 del mismo autor, cada una con una primera lectura. Más abajo puedes consultar las respuestas de cada fase.') : tr('Bring a private workshop journal or use the marks on paper. Leave names off the record.', 'Abre un diario privado del taller o pasa las marcas del papel. Deja los nombres fuera del registro.')}</p></div></section>`;
  return `<section class="rr-compare"><div class="rr-card">
 <div class="rr-modes" role="group" aria-label="${tr('Compare readings', 'Comparar lecturas')}">
 ${listToggle('rr-first', tr('First choice', 'Primera opción'), !detail)}
 ${listToggle('rr-both', tr('All marks', 'Todas las marcas'), detail)}</div>
 <div class="rr-observe">${narrative(p, detail)}</div>
 <p class="rr-eligible">${tr('Same writers in A1 and A2', 'Mismos autores en A1 y A2')} <b>${p.first.total} / ${total}</b></p>
 </div>${lines(p, detail)}</section>`;
}

function discussion(i, j) {
  if (i === 1 && j === 0)
    return tr(
      'Ask the second reader to underline any words that might rule out the other spot. Would those words also settle the first reader’s doubt?',
      'Pide al segundo lector que subraye las palabras que podrían descartar el otro lugar. ¿Resolverían también la duda del primero?',
    );
  if (i === 0 && j === 1)
    return tr(
      'Read the new phrase from the other seat. Which word might allow the extra spot?',
      'Lee la nueva frase desde el otro asiento. ¿Qué palabra podría admitir el lugar adicional?',
    );
  if (j === 2)
    return tr(
      'The target was a second possibility. What made the first spot sound more plausible?',
      'El destino quedó como segunda posibilidad. ¿Por qué parecía más probable la primera?',
    );
  if (j === 3)
    return tr(
      'Ask the reader to trace the rewrite one word at a time. Where could the two routes first diverge?',
      'Pide que se siga la revisión palabra por palabra. ¿En qué punto podrían separarse los caminos?',
    );
  if (i === 2)
    return tr(
      'The target moved from second to first. Which words might have tipped the balance?',
      'El destino pasó de segunda a primera opción. ¿Qué palabras podrían haber inclinado la balanza?',
    );
  if (i === 3)
    return tr(
      'Compare the landmarks each reader used. Did the rewrite single one out?',
      'Compara los puntos de referencia que usó cada lector. ¿La revisión destacó uno en particular?',
    );
  if (j === 1)
    return tr(
      'Compare the extra spots. Could the same words support both readings?',
      'Compara las marcas adicionales. ¿Podrían las mismas palabras admitir ambas interpretaciones?',
    );
  return tr(
    'Try to find a second place that fits the words. Which clue rules it out from each seat?',
    'Busca otro lugar que encaje con las palabras. ¿Qué pista lo descarta desde cada asiento?',
  );
}
function matching(rows, i, j) {
  return rows.filter((r) => bucket(r, 'a1') === codes[i] && bucket(r, 'a2') === codes[j]);
}
export function evidence(choice) {
  const { rows, selected, demo } = choice;
  if (!selected) return '';
  const [i, j] = selected;
  const found = matching(rows, i, j);
  if (!found.length) return '';
  const labels = label();
  const names = found.map((row) => caseName(row.n)).join(' · ');
  return `<div class="rr-inquiry">
 <h4>${labels[codes[i]]} → ${labels[codes[j]]}</h4>
 <p>${discussion(i, j)}</p>
 <small>${demo ? tr('Fictional cases', 'Casos ficticios') : tr('Check the original slips', 'Consulta las fichas originales')} · ${names}</small>
 </div>`;
}
function movements(p, choice) {
  const names = compact();
  const header =
    '<tr><th scope="col">A1 → A2</th>' +
    names.map((s, i) => `<th scope="col"><span>${s}</span><i aria-hidden="true">${i + 1}</i></th>`).join('') +
    '</tr>';
  const cell = (i, j, n) => {
    if (!n || !choice) return n;
    const current = choice.selected?.[0] === i && choice.selected[1] === j;
    const text = `A1 · ${names[i]}. A2 · ${names[j]}. ${writers(n)}. ${tr('Discuss this reading', 'Comentar esta lectura')}`;
    return b(
      'rr-look-' + i + '-' + j,
      String(n),
      '',
      'rr-lookup',
      `aria-label="${text}" aria-pressed="${current}" aria-controls="rr-evidence"`,
    );
  };
  const body = p.pairs
    .map(
      (r, i) =>
        `<tr><th scope="row"><i aria-hidden="true">${i + 1}. </i>${names[i]}</th>${r.map((n, j) => `<td${n && i !== j ? ' class="rr-changed"' : ''}>${cell(i, j, n)}</td>`).join('')}</tr>`,
    )
    .join('');
  const help = tr(
    'Read a row for the first note, then a column for the rewrite. The counts include only first encounters in both phases.',
    'Lee la fila de la primera nota y la columna de la revisión. Solo se incluyen primeras lecturas en ambas fases.',
  );
  const more = choice
    ? `<p class="rr-tip">${I('book')}${tr('Choose a number to see the cases and a question for the group.', 'Elige una cifra para ver los casos y una pregunta para el grupo.')}</p>
 <div id="rr-evidence" aria-live="polite" aria-atomic="true">${evidence(choice)}</div>`
    : '';
  return `<table class="rr-matrix"><caption>${tr('Paired readings', 'Lecturas emparejadas')} · ${writers(p.first.total)}</caption><thead>${header}</thead><tbody>${body}</tbody></table>${more}
 <p class="rr-key">${help}</p>`;
}
function breakdown(counts) {
  const t = label();
  const values = [
    [tr('Writers who started', 'Autores que empezaron'), 'started'],
    [tr('Replies received', 'Respuestas recibidas'), 'returned'],
    [tr('First encounters used', 'Primeras lecturas incluidas'), 'fresh', true],
    [tr('First hits / included', 'Aciertos / incluidas'), (x) => fraction(x.hit, x.fresh), true],
    [
      tr('Hits alone / included', 'Aciertos sin otra marca / incluidas'),
      (x) => fraction(x.match, x.fresh),
      true,
    ],
    ...codes.map((k) => [t[k], k]),
    [t.practice, 'practice'],
    [t.unknown, 'unknown'],
    [t.unverified, 'unverified'],
    [t.missing, 'missing'],
    [t.idle, 'idle'],
  ];
  return `<table class="rr-counts"><caption>${tr('All cases by phase', 'Todos los casos por fase')}</caption>
 <thead><tr><th scope="col">${writers(counts.a1.total)}</th><th scope="col">A1</th><th scope="col">A2</th><th scope="col">B</th></tr></thead>
 <tbody>${values.map(([text, value, hot]) => `<tr${hot ? ' class="rr-ratio-row"' : ''}><th scope="row">${text}</th>${stages.map((k) => `<td>${typeof value === 'function' ? value(counts[k]) : counts[k][value]}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
const notes = () =>
  tr(
    'A1 is the original boat note. A2 is its first rewrite. B uses the buoy on a new map without help. Keep B separate. Different readers and maps can change the outcome.',
    'A1 es la nota del barco. A2 es su primera revisión. B usa la boya en un plano nuevo sin ayuda. Analiza B por separado. Cambiar de lector o de plano puede influir en el resultado.',
  );
const limits = () =>
  tr(
    'Only first encounters count in the fractions. Practice, unknown exposure and an unverified task B are set aside in that order. A missing reply is never scored as a miss. A single mark cannot prove the wording was clear.',
    'Las fracciones solo cuentan primeras lecturas. Se separan la práctica, la exposición incierta y la consigna B sin verificar, en ese orden. Una respuesta pendiente no cuenta como error. Una sola marca no demuestra que la frase fuera clara.',
  );
function readTables(tally, choice = null) {
  return `<section class="rr-facts"><div>${breakdown(tally.counts)}</div><div class="rr-side">
 ${tally.paired.first.total ? movements(tally.paired, choice) : ''}
 <h3>${tr('What to look for in B', 'Qué observar en B')}</h3>
 <p>${notes()}</p><p>${limits()}</p></div></section>`;
}
// The static copy can be read away from the ledger. Pick a prompt from
// the group counts alone, never from the last selected writer or table cell.
function nextQuestion(tally) {
  const p = tally.paired;
  const t = label();
  const choose = (i, j) => `<strong>${t[codes[i]]} → ${t[codes[j]]}</strong><p>${discussion(i, j)}</p>`;
  let line = '';
  if (p.first.total) {
    // Start with a change hidden by two correct first choices, when present.
    let selected = p.lostAlternative ? [1, 0] : p.addedAlternative ? [0, 1] : null;
    if (!selected) {
      const changes = p.pairs.flatMap((row, i) => row.map((n, j) => ({ i, j, n }))).filter((c) => c.n);
      changes.sort((a, b) => Number(a.i === a.j) - Number(b.i === b.j) || b.n - a.n);
      selected = [changes[0].i, changes[0].j];
    }
    line = choose(...selected);
  } else if (tally.counts.b.fresh) {
    line = tr(
      'Turn the buoy map around. Which landmark still helps a reader follow the direction? Which word depends on where they sit?',
      'Gira el plano de la boya. ¿Qué punto de referencia sigue ayudando a seguir la pista? ¿Qué palabra depende del asiento?',
    );
  } else {
    line = tr(
      'Take one direction and ask someone who has never seen the task to read it. Which words led to their choice? Leave any missing reply open.',
      'Elige una nota y pide que la lea alguien que no conozca la tarea. ¿Qué palabras guiaron su elección? Deja pendiente cualquier respuesta que falte.',
    );
  }
  return `<aside class="rr-next"><h3>${tr('A question for the group', 'Una pregunta para el grupo')}</h3><div>${line}</div></aside>`;
}
export function classReport(book) {
  const stats = results(book);
  const p = stats.paired;
  return `<article class="record rr-report">
 <div class="record-top">${I('mark')}<strong>Paper Bearings</strong><span>${tr('Group summary', 'Resumen del grupo')}</span></div>
 <h2>${tr('The second mark', 'La segunda marca')}</h2>
 <p>${tr('Same writers, two first encounters', 'Mismos autores, dos primeras lecturas')} · ${p.first.total} / ${book.rows.length}</p>
 ${
   p.first.total
     ? `<p class="rr-blurb">${tr('First hits, A1 and A2', 'Aciertos, A1 y A2')} · ${fraction(p.first.hit, p.first.total)} → ${fraction(p.second.hit, p.first.total)}
 <br>${tr('Hits without another mark', 'Aciertos sin otra marca')} · ${fraction(p.first.match, p.first.total)} → ${fraction(p.second.match, p.first.total)}</p>`
     : ''
 }
 ${readTables(stats)} ${nextQuestion(stats)}
 <p class="record-foot">${tr('Use these observations to discuss wording. They cannot establish what caused a change. Check before sharing small-group counts.', 'Usa los datos para comentar las frases. No permiten determinar qué causó un cambio. Valora la privacidad antes de compartir cifras de grupos pequeños.')}</p></article>`;
}

const caseName = (n) => tr('Case ', 'Caso ') + code(n);
const fieldOptions = (entries, selected) =>
  entries
    .map(
      ([value, text]) => `<option value="${value}"${value === selected ? ' selected' : ''}>${text}</option>`,
    )
    .join('');
function phaseEditor(row, key) {
  const cell = row[key],
    t = label();
  const imported = key === 'b' ? row.buoy : row.boat;
  const stage = key.toUpperCase();
  const values = marks.map((m) => [m, t[m]]);
  const read = answered(cell);
  const held = key === 'a2' && !answered(row.a1);
  const opts = [['unknown', tr('Not verified', 'Sin confirmar')]];
  if (cell.claim === 'paper' || cell.claim === 'new')
    opts.push(['first', tr('First encounter', 'Primera lectura')]);
  opts.push(['practice', tr('Prior exposure', 'Exposición previa')]);
  const reporting = {
    seen: tr(
      'The reader already knew the spot. This counts as practice.',
      'Ya conocía el lugar. Cuenta como práctica.',
    ),
    unknown: tr(
      'The reader did not confirm the spot was new.',
      'El lector no confirmó que desconocía el lugar.',
    ),
    new: tr(
      'The reader had not seen the target. Choose First encounter only if the task was new too.',
      'No había visto el destino. Marca Primera lectura solo si tampoco conocía la tarea.',
    ),
    paper: tr(
      'Include only readers new to the activity who did not know the answer.',
      'Elige Primera lectura solo si el lector desconocía tanto la tarea como el destino.',
    ),
  };
  const context = `<span class="visually-hidden"> · ${stage} · ${t[key]}</span>`;
  return `<section class="rr-phase" aria-labelledby="rr-phase-${key}">
 <h3 id="rr-phase-${key}"><span>${stage}</span> ${t[key]}</h3>
 <label for="rr-mark-${key}">${tr('Mark on the map', 'Marca en el plano')}${context}</label>
 <select id="rr-mark-${key}" data-rr="mark" data-slot="${key}" ${imported || held ? 'disabled' : ''}>${fieldOptions(values, cell.mark)}</select>
 ${
   read
     ? `<label for="rr-use-${key}">${tr('Reader’s experience', 'Experiencia del lector')}${context}</label>
 <select id="rr-use-${key}" data-rr="use" data-slot="${key}" aria-describedby="rr-claim-${key}" ${cell.claim === 'seen' ? 'disabled' : ''}>${fieldOptions(opts, cell.use)}</select>
 <p id="rr-claim-${key}">${reporting[cell.claim]}</p>`
     : `<p>${held ? tr('A first reply comes before a rewrite.', 'La primera respuesta va antes de revisar.') : cell.mark === 'missing' ? tr('A note was written. No reply came back.', 'Se escribió una nota y no llegó respuesta.') : tr('No reading started in this phase.', 'La fase aún no empezó.')}</p>`
 }
 </section>`;
}
function origin(row, piece) {
  const source = row[piece],
    vessel = piece === 'boat';
  const group = vessel ? 'A' : 'B';
  const extra = source ? Math.max(0, source.keys.length - (vessel ? 2 : 1)) : 0;
  const first = vessel ? row.a1 : row.b;
  const load = tr('Read journal ', 'Leer diario ') + group;
  const remove = tr('Clear ', 'Quitar ') + group;
  const name = vessel ? tr('Boat', 'Barco') : tr('Buoy', 'Boya');
  return `<section class="rr-source">
 <div>${I(piece)}<div><strong>${group} · ${name}</strong>
 <span>${source ? tr('Journal applied', 'Diario aplicado') : started(first) ? tr('From paper', 'Desde el papel') : tr('Journal or paper', 'Diario o papel')}</span></div></div>
 <div>${b('rr-load-' + piece, source ? tr('Update ', 'Actualizar ') + group : load, 'open', 'link')}
 ${started(first) ? b('rr-remove-' + piece, remove, 'close', 'link rr-remove') : ''}</div>
 ${extra ? `<p>${vessel ? tr('The third note stays out of the comparison.', 'La tercera nota queda fuera de la comparación.') : tr('Only the first buoy note counts.', 'Solo cuenta la primera nota de la boya.')}</p>` : ''}</section>`;
}
export function editing(row, isNew, current) {
  const missing = !stages.some((k) => started(row[k]));
  const transfer = answered(row.b);
  return `<article class="rr rr-edit">
 <div class="rr-crumb">${b('rr-drop-edit', tr('All cases', 'Todos los casos'), 'back')}
 <span>${tr('Private entry', 'Entrada privada')} · ${caseName(row.n)}</span></div>
 <div class="rr-header"><div>
 ${title(isNew ? tr('One writer’s readings', 'Lecturas de un autor') : caseName(row.n))}
 ${copy(tr('Open a private JSON journal or enter the marks by hand. Keep the same writer for all three notes.', 'Lee un diario privado en JSON o pasa las marcas a mano. Mantén al mismo autor en las tres notas.'))}
 </div></div>
 ${current ? btns(b('rr-current', tr('Use the open journal', 'Usar el diario abierto') + ' · ' + (current === 'boat' ? 'A' : 'B'), 'book', 'secondary')) : ''}
 <div class="rr-editor">
 <div class="rr-sources">${origin(row, 'boat')}${origin(row, 'buoy')}</div>
 <div class="rr-slots">${stages.map((k) => phaseEditor(row, k)).join('')}</div>
 ${
   transfer
     ? distinct(row)
       ? `<label class="rr-check"><input type="checkbox" id="rr-transfer" data-rr="transfer"${row.transfer ? ' checked' : ''}>
 <span>${tr('B was an unaided note from the same writer, with a new target and a different map.', 'B fue una nota sin ayudas del mismo autor, con un destino nuevo y otro plano.')}
 <small>${tr('Leave this off if uncertain. B stays in the count of replies but outside the first-encounter fractions.', 'Si hay dudas, deja la casilla vacía. B contará como respuesta, pero quedará fuera de las fracciones de primera lectura.')}</small></span></label>`
       : paperNote(
           tr(
             'The two journals use the same map. B stays out of the transfer fractions.',
             'Los dos diarios usan el mismo plano. B queda fuera de las fracciones del nuevo puerto.',
           ),
         )
     : ''
 }
 <div class="rr-actions">
 ${btns(
   primary('rr-commit', tr('Keep case', 'Guardar caso'), !missing, 'check'),
   b('rr-drop-edit', tr('Cancel', 'Cancelar')),
 )}
 ${!isNew ? b('rr-delete', tr('Remove case', 'Eliminar caso'), 'close', 'link rr-remove') : ''}
 </div></div>
 ${paperNote(tr('No names. A journal contributes marks, prior exposure, a map index and random note codes to detect duplicates. No sentences, comments or chosen locations enter this record.', 'Sin nombres. Del diario se toman las marcas, la exposición previa, el índice del plano y códigos aleatorios para detectar duplicados. El registro omite frases, comentarios y lugares elegidos.'), 'lock')}
 </article>`;
}

function inventory(book) {
  const t = label();
  const cases = book.rows.length;
  if (!cases) return '';
  const header = `<div class="rr-list-head"><h2>${tr('Private cases', 'Casos privados')}</h2>
 ${cases < maxCases && book.next < 10000 ? b('rr-more', tr('Add case', 'Añadir caso'), 'plus', 'secondary') : ''}</div>`;
  return `<section class="rr-list">${header}
 <p>${tr('Keep the case numbers with the corresponding paper slips. Do not label them with names.', 'Conserva el número de caso junto a las fichas correspondientes. Evita anotar nombres.')}</p>
 <ul>${book.rows
   .map(
     (row) => `<li><button data-do="rr-edit-${row.n}" type="button">
 <strong>${caseName(row.n)}</strong>${stages
   .map((k) => {
     const type = bucket(row, k),
       cell = row[k];
     return `<span><b>${k.toUpperCase()}</b>${t[cell.mark]}${answered(cell) && !codes.includes(type) ? `<small>${t[type]}</small>` : ''}</span>`;
   })
   .join(
     '',
   )}${I('edit')}<span class="visually-hidden">${tr('Edit case', 'Editar caso')}</span></button></li>`,
   )
   .join('')}</ul>
 </section>`;
}
export function roomView(book, demo, detail, dirty, selected = null) {
  const total = book.rows.length;
  const current = results(book);
  const tools = demo
    ? btns(
        primary('rr-begin', tr('Start my record', 'Crear registro'), true, 'plus'),
        b('rr-open', tr('Open record', 'Abrir registro'), 'open', 'secondary'),
      )
    : btns(
        primary('rr-add', tr('Add case', 'Añadir caso'), total < maxCases && book.next < 10000, 'plus'),
        total || dirty
          ? b('rr-save', tr('Save record', 'Guardar registro'), 'download', 'secondary')
          : b('rr-open', tr('Open record', 'Abrir registro'), 'open', 'secondary'),
        total
          ? b('print-teacher', tr('Group summary', 'Resumen del grupo'), 'print', 'secondary rr-export')
          : '',
      );
  return `<article class="rr">
 <div class="rr-crumb">${b('rr-leave', tr('Teacher’s kit', 'Para docentes'), 'back')}
  <span class="${demo ? 'rr-sample' : 'rr-private'}">${I(demo ? 'book' : 'lock')}${
    demo
      ? tr('Fictional example · 8 writers', 'Ejemplo ficticio · 8 autores')
      : tr('Private record', 'Registro privado') + ' · ' + writers(total)
  }</span></div>
 <div class="rr-header"><div>${title(tr('The second mark', 'La segunda marca'))}
 <p>${
   demo
     ? tr(
         'Two readers found the same spot. Only one marked another possibility.',
         'Dos lectores llegaron al mismo lugar. Solo uno marcó otra posibilidad.',
       )
     : tr('Trace what changed after a rewrite.', 'Observa qué cambió al revisar la nota.')
 }</p></div>${tools}</div>
 ${
   !demo && (total || dirty)
     ? `<div class="rr-state"><span>${dirty ? tr('Changes in this tab only. Save a record to keep them.', 'Cambios solo en esta pestaña. Guarda el registro para conservarlos.') : tr('Keep the JSON file private. Check downloads before leaving.', 'Mantén el JSON en privado. Comprueba la descarga antes de salir.')}</span>
 ${b('rr-open', tr('Open another record', 'Abrir otro registro'), 'open')}</div>`
     : ''
 }
 ${comparison(current.paired, detail, total)}
 ${total ? readTables(current, { rows: book.rows, demo, selected }) : ''}
 ${
   demo
     ? `<section class="rr-intro-next">${I('light')}<div><h2>${tr('Try a real reading', 'Prueba con tus lecturas')}</h2>
 <p>${tr('The example is separate. Start an empty record, then add one case per writer using the marks on paper or a private journal from Work in pairs.', 'El ejemplo va por separado. Crea un registro vacío y añade un caso por autor con las fichas de papel o un diario privado de En pareja.')}</p></div>
 ${primary('rr-begin-bottom', tr('Start my record', 'Crear registro'))}</section>`
     : inventory(book) +
       `<div class="rr-close">${paperNote(tr('This tab keeps only the current session. Download the private JSON file to resume later. The group summary omits case numbers and note codes.', 'La mesa solo guarda la sesión actual. Descarga el JSON privado para continuar después. El resumen del grupo omite los números de caso y los códigos de las notas.'), 'lock')}
 ${b('rr-clear', tr('Close record', 'Cerrar registro'), 'close', 'link rr-remove')}</div>`
 }
 </article>`;
}
