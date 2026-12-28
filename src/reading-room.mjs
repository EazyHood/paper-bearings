import { $, tr, say, b, btns, copy, download } from './views.mjs';
import { parseLetter, maxBytes } from './letters.mjs';
import {
  blank,
  writer,
  checkLedger,
  encode,
  decode,
  budget,
  maxCases,
  save,
  remove,
  fromJournal,
  resetPhase,
  setExposure,
  setTransfer,
  setMark,
  started,
  rehearsal,
} from './readings.mjs';
import { classReport, roomView, editing, evidence } from './reading-view.mjs';

const errorText = () => ({
  duplicate: tr(
    'This note already belongs to another case. Edit that case to update its readings.',
    'Esta nota ya figura en otro caso. Edita ese caso para actualizar sus lecturas.',
  ),
  sample: tr(
    'This is one of the fictional journals in the kit. Keep practice examples out of the class record.',
    'Este es un diario ficticio del kit. Los ejemplos se mantienen fuera del registro del grupo.',
  ),
  piece: tr(
    'Use a boat journal for A and a buoy journal for B.',
    'Usa el diario del barco para A y el de la boya para B.',
  ),
  journal: tr(
    'Choose the writer’s paper-PRIVATE-journal JSON file. A note or reply alone cannot establish a match.',
    'Selecciona el JSON paper-PRIVATE-journal del autor. La nota o la respuesta por sí solas no permiten comprobar el acierto.',
  ),
  class: tr(
    'Choose a paper-PRIVATE-class JSON record. To read a writer’s journal, add or edit a case.',
    'Elige un JSON paper-PRIVATE-class. Para leer el diario de un autor, añade o edita un caso.',
  ),
  size: tr(
    'The file is too large. Class records can be up to 128 KiB and journals up to 24 KiB.',
    'El archivo excede el límite de 128 KiB para registros o 24 KiB para diarios.',
  ),
  sequence: tr(
    'A2 needs a reply to A1. If removing that reply, set A2 to Not started first.',
    'A2 necesita una respuesta a A1. Para quitar esa respuesta, primero cambia A2 a Sin empezar.',
  ),
  transfer: tr('Use a different chart for the new harbour.', 'Usa un plano distinto para el nuevo puerto.'),
  full: tr(
    'This record is full. Save it and start a separate one.',
    'Se llenó el registro. Guárdalo y empieza otro.',
  ),
  empty: tr(
    'Record at least one phase. Use No reply if the note was written but not returned.',
    'Registra una fase al menos. Usa Sin respuesta si se escribió la nota y no se recibió respuesta.',
  ),
  format: tr(
    'This file could not be read. Check its type and try a fresh export.',
    'No pude leer el archivo. Comprueba su tipo y prueba con una copia recién guardada.',
  ),
});

export function readingRoom({ ask, popup, render, advance, refocus, journal, activeAtStart }) {
  let active = activeAtStart,
    book = null,
    draft = null,
    dirty = false,
    changed = false,
    detail = false,
    selected = null,
    epoch = 0,
    request = null;
  const demo = rehearsal();
  const loader = $('rr-file');
  const isNew = () => draft.n === book.next;
  function invalidate() {
    request = null;
    epoch++;
  }
  function room() {
    invalidate();
    say('');
    if (draft) return editing(draft, isNew(), journal()?.rounds[0].note.piece);
    return roomView(book || demo, !book, detail, dirty, selected);
  }
  function clean() {
    invalidate();
    say('');
    book = null;
    draft = null;
    dirty = false;
    changed = false;
    detail = false;
    selected = null;
  }
  function discard(next) {
    invalidate();
    if (!changed) return next();
    ask(
      tr('Leave this case?', '¿Salir de este caso?'),
      tr(
        'Your edits to this case will be discarded. Saved cases stay in this tab.',
        'Se descartarán las modificaciones de este caso. Los otros casos seguirán en esta pestaña.',
      ),
      tr('Discard edits', 'Descartar cambios'),
      next,
    );
  }
  function exit(next) {
    invalidate();
    const finish = () => {
      clean();
      active = false;
      next();
    };
    if (book && (book.rows.length || dirty || changed)) {
      return ask(
        tr('Close the private record?', '¿Cerrar el registro privado?'),
        dirty || changed
          ? tr(
              'Some changes are only in this tab. Cancel to save them first. If you close now the record will be cleared.',
              'Hay cambios solo en esta pestaña. Cancela para guardarlos primero. Si cierras ahora se vaciará el registro.',
            )
          : tr(
              'Check that your private JSON file is saved. This clears the record from this tab.',
              'Comprueba que tienes el archivo JSON privado. Esta acción vacía el registro de la pestaña.',
            ),
        tr('Close and clear', 'Cerrar y vaciar'),
        finish,
      );
    }
    finish();
  }
  function showBook(next, notice = '') {
    clean();
    book = checkLedger(next);
    advance();
    if (notice) say(notice);
  }
  function edit(row) {
    draft = structuredClone(row);
    changed = false;
    advance();
  }
  const problem = (error) =>
    popup(
      tr('Nothing changed', 'Sin cambios'),
      copy(errorText()[error.message] || errorText().format) +
        btns(b('dismiss', tr('Return', 'Volver'), 'back', 'secondary')),
    );
  function redraw(id) {
    render();
    const el = $(id);
    if (el && !el.disabled) el.focus({ preventScroll: true });
    else refocus(id);
  }
  function keepDraft(next, message, button) {
    draft = next;
    changed = true;
    redraw(button);
    say(message);
  }
  function applyJournal(log, piece) {
    const proposed = fromJournal(book, draft, log, piece);
    const first = piece === 'boat' ? draft.a1 : draft.b;
    const apply = () =>
      keepDraft(
        proposed,
        tr(
          'Journal read. Check prior exposure and transfer before saving.',
          'Diario leído. Comprueba la exposición previa y la consigna B antes de guardar.',
        ),
        'rr-load-' + piece,
      );
    if (started(first))
      return ask(
        tr('Replace the marks?', '¿Sustituir las marcas?'),
        tr(
          'This will replace this phase’s marks and reset its reader checks. Verify the new map again too.',
          'Se sustituirán las marcas y se reiniciarán las comprobaciones de lectura de esta fase. Vuelve a comprobar el plano nuevo.',
        ),
        tr('Replace phase', 'Sustituir fase'),
        apply,
      );
    apply();
  }
  function pick(kind) {
    request = { kind, ticket: ++epoch };
    loader.value = '';
    loader.click();
  }
  loader.addEventListener('change', async () => {
    const file = loader.files[0],
      pending = request;
    loader.value = '';
    request = null;
    if (!file || !pending || !active) return;
    const { kind, ticket } = pending;
    if (ticket !== epoch) return;
    try {
      if (file.size > (kind === 'class' ? budget : maxBytes)) throw Error('size');
      const raw = await file.arrayBuffer();
      // A late file chooser cannot replace a different case or a new tab state.
      if (ticket !== epoch || !active || $('modal').open) return;
      const text = new TextDecoder('utf-8', { fatal: true }).decode(raw);
      if (kind !== 'class') return applyJournal(parseLetter(text), kind);
      let next;
      try {
        next = decode(text);
      } catch (error) {
        if (error.message === 'format') throw Error('class');
        throw error;
      }
      const commit = () => showBook(next, tr('Private record opened.', 'Registro privado abierto.'));
      if (book && (book.rows.length || dirty))
        return ask(
          tr('Replace this record?', '¿Sustituir este registro?'),
          tr(
            'All cases in this tab will be replaced. Cancel to keep them or download a copy first.',
            'Se sustituirán todos los casos de esta pestaña. Cancela para conservarlos o descargar antes una copia.',
          ),
          tr('Replace record', 'Sustituir registro'),
          commit,
        );
      commit();
    } catch (error) {
      if (epoch === ticket && active) problem(error);
    }
  });
  function change(el) {
    if (!active || !draft || !el.dataset.rr) return;
    const { rr, slot } = el.dataset;
    try {
      if (rr === 'mark') draft = setMark(draft, slot, el.value);
      else if (rr === 'use') draft = setExposure(draft, slot, el.value);
      else if (rr === 'transfer') draft = setTransfer(draft, el.checked);
      else return;
      changed = true;
      redraw(el.id);
    } catch (error) {
      redraw(el.id);
      problem(error);
    }
  }
  function action(id) {
    if (id === 'rr-start') {
      active = true;
      clean();
      advance();
      return;
    }
    if (!active) return;
    invalidate();
    try {
      if (id === 'rr-leave')
        return exit(() => {
          advance();
          refocus('rr-start');
        });
      if (draft) {
        if (id === 'rr-commit') {
          book = save(book, draft);
          draft = null;
          selected = null;
          dirty = true;
          changed = false;
          advance();
          say(tr('Case saved in this tab.', 'Caso guardado en esta pestaña.'));
          return;
        }
        if (id === 'rr-drop-edit')
          return discard(() => {
            draft = null;
            changed = false;
            advance();
          });
        if (id === 'rr-delete' && !isNew()) {
          return ask(
            tr('Remove this case?', '¿Eliminar el caso?'),
            tr(
              'The case and all its phases will leave the record. Journal files on disk stay intact.',
              'Se quitarán del registro el caso y todas sus fases. Los diarios del disco se conservan.',
            ),
            tr('Remove case', 'Eliminar caso'),
            () => {
              book = remove(book, draft.n);
              draft = null;
              selected = null;
              dirty = true;
              changed = false;
              advance();
              say(tr('Case removed.', 'Caso eliminado.'));
            },
          );
        }
        if (id === 'rr-current') {
          const log = journal();
          if (log) return applyJournal(log, log.rounds[0].note.piece);
        }
        for (const piece of ['boat', 'buoy']) {
          if (id === 'rr-load-' + piece) return pick(piece);
          if (id === 'rr-remove-' + piece)
            return ask(
              tr('Remove these marks?', '¿Quitar estas marcas?'),
              tr(
                'The other phase stays. Recheck B if the chart changes.',
                'La otra fase se conserva. Vuelve a comprobar B si cambia el plano.',
              ),
              tr('Remove marks', 'Quitar marcas'),
              () =>
                keepDraft(
                  resetPhase(draft, piece),
                  tr('Phase cleared.', 'Fase vaciada.'),
                  'rr-load-' + piece,
                ),
            );
        }
        return;
      }
      if (id === 'rr-open') return pick('class');
      if (/^rr-look-[0-3]-[0-3]$/.test(id)) {
        const [i, j] = id.split('-').slice(-2).map(Number);
        selected = selected?.[0] === i && selected[1] === j ? null : [i, j];
        const box = $('rr-evidence');
        if (!box) return;
        // Keep the live region and keyboard focus in place. Updating the
        // inner panel also avoids replaying the entire diagram for a lookup.
        say('');
        for (const cell of document.querySelectorAll('.rr-lookup')) {
          cell.setAttribute('aria-pressed', String(Boolean(selected) && cell.dataset.do === id));
        }
        box.innerHTML = evidence({ rows: (book || demo).rows, selected, demo: !book });
        const target = document.activeElement;
        if (
          selected &&
          target &&
          box.getBoundingClientRect().bottom - target.getBoundingClientRect().top < innerHeight - 20
        )
          box.scrollIntoView({ block: 'nearest' });
        return;
      }
      if (id === 'rr-first' || id === 'rr-both') {
        detail = id === 'rr-both';
        redraw(id);
        say(document.querySelector('.rr-observe')?.innerText || '');
        return;
      }
      if (!book) {
        if (id === 'rr-begin' || id === 'rr-begin-bottom') showBook(blank());
        return;
      }
      if (id === 'rr-add' || id === 'rr-more') {
        if (book.rows.length >= maxCases || book.next >= 10000) throw Error('full');
        return edit(writer(book.next));
      }
      if (id.startsWith('rr-edit-')) {
        const row = book.rows.find((r) => id === 'rr-edit-' + r.n);
        if (row) edit(row);
        return;
      }
      if (id === 'rr-clear')
        return exit(() => {
          active = true;
          advance();
        });
      if (id === 'rr-save') {
        const name = 'paper-PRIVATE-class.json';
        download(name, encode(book), 'application/json');
        dirty = false;
        redraw('rr-save');
        say(tr('Check your downloads for ', 'Busca en tus descargas ') + name);
      }
    } catch (error) {
      problem(error);
    }
  }
  return {
    room,
    change,
    action,
    exit,
    invalidate,
    report: () => (active && !draft && book?.rows.length ? classReport(book) : ''),
    get active() {
      return active;
    },
    get dirty() {
      return dirty || changed;
    },
  };
}
