// Only the structured observations enter the class record. A journal's
// text, target, reader choices, comment and filename are never copied here.
import { describeResult, charts, sameChart } from './harbour.mjs';
import { checkLetter } from './letters.mjs';

export const format = 'paper-bearings/readings/1';
export const maxCases = 80;
export const budget = 131072;
export const codes = Object.freeze(['match', 'unsure', 'second', 'apart']);
export const marks = Object.freeze(['idle', 'missing', ...codes]);
export const stages = Object.freeze(['a1', 'a2', 'b']);
export const use = Object.freeze(['unknown', 'first', 'practice']);
const requireThat = (value, reason = 'format') => {
  if (!value) throw Error(reason);
};
const shape = (value, keys) =>
  requireThat(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((key) => Object.hasOwn(value, key)),
  );
const knownExamples = new Set([
  'aec10f020211003304070006',
  'aec10f010111003304070006',
  'bed21f020211003304070006',
  'bed21f010111003304070006',
]);

export const blank = () => ({ format, next: 1, rows: [] });
export const manual = (mark = 'idle', exposure = 'unknown') => ({ mark, claim: 'paper', use: exposure });
export const writer = (n) => ({
  n,
  a1: manual(),
  a2: manual(),
  b: manual(),
  boat: null,
  buoy: null,
  transfer: false,
});
export const answered = (cell) => codes.includes(cell.mark);
export const started = (cell) => cell.mark !== 'idle';
export const stageFor = (slot) => (slot === 'b' ? 'buoy' : 'boat');
export const distinct = (row) => !row.boat || !row.buoy || row.boat.chart !== row.buoy.chart;

function checkCell(cell, imported) {
  shape(cell, ['mark', 'claim', 'use']);
  requireThat(marks.includes(cell.mark) && use.includes(cell.use));
  if (!answered(cell)) {
    requireThat(cell.claim === 'paper' && cell.use === 'unknown');
    return;
  }
  if (!imported) requireThat(cell.claim === 'paper');
  else {
    requireThat(['new', 'unknown', 'seen'].includes(cell.claim));
    if (cell.claim === 'seen') requireThat(cell.use === 'practice');
    if (cell.claim === 'unknown') requireThat(cell.use !== 'first');
  }
}

function checkSource(src, ids) {
  if (src === null) return;
  shape(src, ['chart', 'keys']);
  requireThat(Number.isInteger(src.chart) && src.chart >= 0 && src.chart < charts.length);
  requireThat(Array.isArray(src.keys) && src.keys.length >= 1 && src.keys.length <= 3);
  for (const id of src.keys) {
    requireThat(typeof id === 'string' && /^[a-f0-9]{24}$/.test(id));
    requireThat(!knownExamples.has(id), 'sample');
    requireThat(!ids.has(id), 'duplicate');
    ids.add(id);
  }
}

function checkWriter(row, ids) {
  shape(row, ['n', ...stages, 'boat', 'buoy', 'transfer']);
  requireThat(Number.isSafeInteger(row.n) && row.n > 0 && typeof row.transfer === 'boolean');
  checkSource(row.boat, ids);
  checkSource(row.buoy, ids);
  for (const key of stages) checkCell(row[key], row[stageFor(key)] !== null);
  requireThat(!started(row.a2) || answered(row.a1), 'sequence');
  requireThat(!row.transfer || (answered(row.b) && distinct(row)), 'transfer');
  if (row.boat) {
    requireThat(started(row.a1) && started(row.a2) === row.boat.keys.length > 1);
    if (row.boat.keys.length > 2) requireThat(answered(row.a2));
  }
  if (row.buoy) {
    requireThat(started(row.b));
    if (row.buoy.keys.length > 1) requireThat(answered(row.b));
  }
  requireThat(
    stages.some((key) => started(row[key])),
    'empty',
  );
}

export function checkLedger(book) {
  shape(book, ['format', 'next', 'rows']);
  requireThat(book.format === format && Array.isArray(book.rows) && book.rows.length <= maxCases);
  requireThat(Number.isSafeInteger(book.next) && book.next > 0 && book.next <= 10000);
  const ids = new Set();
  let last = 0;
  for (const row of book.rows) {
    checkWriter(row, ids);
    requireThat(last < row.n && row.n < book.next);
    last = row.n;
  }
  return book;
}
export function encode(book) {
  const data = JSON.stringify(checkLedger(book)) + '\n';
  requireThat(new TextEncoder().encode(data).byteLength <= budget, 'size');
  return data;
}
export function decode(text) {
  requireThat(typeof text === 'string' && new TextEncoder().encode(text).byteLength <= budget, 'size');
  let book;
  try {
    book = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw Error('format');
  }
  return checkLedger(book);
}

export function save(book, row) {
  checkLedger(book);
  const adding = row.n === book.next;
  requireThat(adding || book.rows.some((other) => row.n === other.n), 'stale');
  if (adding) requireThat(book.rows.length < maxCases && book.next < 10000, 'full');
  const copy = structuredClone(row);
  return checkLedger({
    format,
    next: book.next + Number(adding),
    rows: adding ? [...book.rows, copy] : book.rows.map((old) => (old.n === row.n ? copy : old)),
  });
}
export function remove(book, n) {
  checkLedger(book);
  requireThat(
    book.rows.some((row) => row.n === n),
    'stale',
  );
  return checkLedger({ ...book, rows: book.rows.filter((row) => row.n !== n) });
}

// Remove only the indicated phase. Recheck the transfer conditions after a
// change of map. A missing reply and an activity never started are distinct.
export function resetPhase(row, piece) {
  requireThat(piece === 'boat' || piece === 'buoy');
  return piece === 'boat'
    ? { ...row, boat: null, a1: manual(), a2: manual(), transfer: false }
    : { ...row, buoy: null, b: manual(), transfer: false };
}
function inputStage(log, index) {
  const round = log.rounds[index];
  if (!round) return manual();
  if (!round.answer) return manual('missing');
  const reader = round.answer;
  return {
    mark: describeResult(log.goal, reader),
    claim: reader.familiar,
    use: reader.familiar === 'seen' ? 'practice' : 'unknown',
  };
}

export function fromJournal(book, old, log, piece) {
  checkLetter(log);
  requireThat(log.kind === 'journal', 'journal');
  const note = log.rounds[0].note;
  requireThat(note.piece === piece, 'piece');
  const next = resetPhase(old, piece);
  next[piece] = {
    chart: charts.findIndex((chart) => sameChart(chart, note.chart)),
    keys: log.rounds.map((r) => r.note.key),
  };
  if (piece === 'boat') {
    next.a1 = inputStage(log, 0);
    next.a2 = inputStage(log, 1);
  } else next.b = inputStage(log, 0);
  // Check all keys, including revisions outside the analysis window.
  save(book, next);
  return next;
}

export function setMark(row, stage, mark) {
  requireThat(stages.includes(stage) && marks.includes(mark));
  requireThat(!row[stageFor(stage)], 'attached');
  if (stage === 'a2' && mark !== 'idle') requireThat(answered(row.a1), 'sequence');
  if (stage === 'a1' && !codes.includes(mark)) requireThat(!started(row.a2), 'sequence');
  if (mark === row[stage].mark) return row;
  const next = { ...row, [stage]: manual(mark) };
  if (stage === 'b' || (stage === 'a1' && started(row.a1) !== started(next.a1))) next.transfer = false;
  return next;
}
export function setExposure(row, stage, value) {
  requireThat(stages.includes(stage) && use.includes(value));
  const cell = { ...row[stage], use: value };
  requireThat(answered(cell));
  checkCell(cell, Boolean(row[stageFor(stage)]));
  return { ...row, [stage]: cell };
}
export function setTransfer(row, value) {
  requireThat(typeof value === 'boolean' && answered(row.b) && (!value || distinct(row)), 'transfer');
  return { ...row, transfer: value };
}

// A reader can know the task without knowing the target. A journal saying
// "new" therefore still needs the teacher's confirmation of a first encounter.
export function bucket(row, stage) {
  const cell = row[stage];
  if (!answered(cell)) return cell.mark;
  if (cell.use === 'practice') return 'practice';
  if (cell.use !== 'first') return 'unknown';
  if (stage === 'b' && !row.transfer) return 'unverified';
  return cell.mark;
}
const hit = (k) => k === 'match' || k === 'unsure';
function phase(rows, stage) {
  const t = {
    total: rows.length,
    idle: 0,
    missing: 0,
    practice: 0,
    unknown: 0,
    unverified: 0,
    match: 0,
    unsure: 0,
    second: 0,
    apart: 0,
    started: 0,
    returned: 0,
    fresh: 0,
    hit: 0,
  };
  for (const row of rows) t[bucket(row, stage)]++;
  t.started = t.total - t.idle;
  t.returned = t.started - t.missing;
  t.fresh = t.match + t.unsure + t.second + t.apart;
  t.hit = t.match + t.unsure;
  requireThat(t.returned === t.fresh + t.unknown + t.practice + t.unverified);
  return t;
}
export function results(book) {
  const { rows } = checkLedger(book);
  const counts = Object.fromEntries(stages.map((k) => [k, phase(rows, k)]));
  const both = rows.filter((r) => codes.includes(bucket(r, 'a1')) && codes.includes(bucket(r, 'a2')));
  const pairs = codes.map(() => codes.map(() => 0));
  let lostAlternative = 0,
    addedAlternative = 0,
    keptHit = 0;
  for (const r of both) {
    const x = r.a1.mark,
      y = r.a2.mark;
    pairs[codes.indexOf(x)][codes.indexOf(y)]++;
    if (hit(x) && hit(y)) keptHit++;
    if (x === 'unsure' && y === 'match') lostAlternative++;
    if (x === 'match' && y === 'unsure') addedAlternative++;
  }
  return {
    counts,
    paired: {
      first: phase(both, 'a1'),
      second: phase(both, 'a2'),
      pairs,
      keptHit,
      lostAlternative,
      addedAlternative,
    },
  };
}

export function flows(pairs, detail) {
  const count = detail ? 4 : 2;
  const matrix = Array.from({ length: count }, () => Array(count).fill(0));
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      matrix[detail ? i : Math.floor(i / 2)][detail ? j : Math.floor(j / 2)] += pairs[i][j];
  return matrix;
}

// Eight fictional writers. Practice, uncertainty and missing returns stay
// visible. These observations are never added to a teacher's own register.
export function rehearsal() {
  const demo = [
    ['unsure', 'match', 'unsure'],
    ['unsure', 'match', 'second'],
    ['match', 'match', 'match'],
    ['second', 'apart', 'match'],
    ['apart', 'second', 'missing'],
    ['match', 'unsure', 'unsure'],
    ['match', 'match', 'idle'],
    ['missing', 'idle', 'idle'],
  ];
  const rows = demo.map(([a, b, c], i) => {
    const input = (mark, exposure = 'first') => manual(mark, codes.includes(mark) ? exposure : 'unknown');
    return {
      ...writer(i + 1),
      a1: input(a, i === 6 ? 'practice' : 'first'),
      a2: input(b, i === 6 ? 'unknown' : 'first'),
      b: input(c, i === 5 ? 'unknown' : 'first'),
      transfer: codes.includes(c),
    };
  });
  return checkLedger({ format, next: rows.length + 1, rows });
}
