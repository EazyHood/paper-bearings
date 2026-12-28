import test from 'node:test';
import assert from 'node:assert/strict';
import { charts, berths } from '../src/harbour.mjs';
import * as F from '../src/letters.mjs';
import * as R from '../src/readings.mjs';
import { channels, classReport, roomView, editing } from '../src/reading-view.mjs';
import { walkthrough } from '../src/example.mjs';
import { setLanguage } from '../src/views.mjs';

// Deterministic IDs stand in for the workshop's random note keys.
const id = (i) => i.toString(16).padStart(24, '0');
const make = (index = 0, piece = 'boat', states = ['new', 'new'], serial = 20) => {
  const chart = charts[index];
  const [goal, other] = berths(chart);
  let log = F.start({ chart, piece, goal, words: 'Quiet <span> PRIVATEWORDS' });
  for (const [i, familiar] of states.entries()) {
    if (i) log = F.revise(log, 'Quiet <script> PRIVATEWORDS ' + i);
    F.latest(log).note.key = id(serial + i);
    if (familiar !== null) {
      const answer = F.replyFor(F.exchange(log), {
        pick: goal,
        other: i === 0 ? other : null,
        comment: 'PRIVATEFEEDBACK',
        familiar,
        excerpt: [0, 1],
      });
      log = F.attach(log, answer);
    }
  }
  return F.parseLetter(F.encode(log));
};
const mark = (name, use = 'first') => R.manual(name, ['idle', 'missing'].includes(name) ? 'unknown' : use);
const put = (a1, a2 = 'idle', b = 'idle', n = 1) => ({
  ...R.writer(n),
  a1: mark(a1),
  a2: mark(a2),
  b: mark(b),
  transfer: R.codes.includes(b),
});
const one = (row) => R.save(R.blank(), row);
const read = (log, old = R.writer(1), book = R.blank()) =>
  R.fromJournal(book, old, log, log.rounds[0].note.piece);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const total = (m) => sum(m.map(sum));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, [a, b].join(' / '));

test('a fresh teacher record cannot leak fictional results or kit journals', () => {
  const demo = R.rehearsal();
  const { counts, paired: p } = R.results(demo);
  assert.deepEqual([counts.a1.total, counts.a2.total, counts.b.total], [8, 8, 8]);
  assert.deepEqual(
    R.stages.map((s) => counts[s].started),
    [8, 7, 6],
  );
  assert.deepEqual(
    R.stages.map((s) => counts[s].returned),
    [7, 7, 5],
  );
  assert.deepEqual(
    R.stages.map((s) => counts[s].fresh),
    [6, 6, 4],
  );
  assert.deepEqual(
    R.stages.map((s) => counts[s].hit),
    [4, 4, 3],
  );
  assert.deepEqual(
    R.stages.map((s) => counts[s].match),
    [2, 3, 2],
  );
  assert.deepEqual(
    [counts.a1.practice, counts.a1.missing, counts.a2.unknown, counts.b.unknown, counts.b.missing],
    [1, 1, 1, 1, 1],
  );
  assert.deepEqual([p.keptHit, p.lostAlternative, p.addedAlternative], [4, 2, 1]);
  assert.deepEqual(p.pairs, [
    [1, 1, 0, 0],
    [2, 0, 0, 0],
    [0, 0, 0, 1],
    [0, 0, 1, 0],
  ]);
  assert.deepEqual(R.flows(p.pairs, false), [
    [4, 0],
    [0, 2],
  ]);
  assert.doesNotMatch(roomView(demo, true, true, false), /print-teacher|rr-save|rr-edit-|rr-add/);
  assert.equal(R.results(R.blank()).paired.first.total, 0);
  for (const lang of ['en', 'es']) {
    const x = walkthrough(lang);
    for (const log of [x.one, x.marked, x.two, x.finished]) assert.throws(() => read(log), /sample/);
    // The worked-example key cannot be hidden among later, unused notes.
    const colliding = make(10, 'boat', ['new', 'new', 'new']);
    const r = F.latest(colliding);
    r.note.key = r.answer.key = x.second.key;
    assert.throws(() => read(colliding), /sample/);
  }
});

test('every first and optional second choice yields the same evidence from paper and from a journal', () => {
  let tested = 0;
  for (const [i, chart] of charts.entries()) {
    const water = berths(chart);
    for (const piece of ['boat', 'buoy'])
      for (const goal of water) {
        const log = F.start({ chart, piece, goal, words: 'At the crossing' });
        F.latest(log).note.key = id(3000 + tested);
        const n = F.exchange(log);
        for (const pick of water)
          for (const other of [null, ...water.filter((p) => p !== pick)]) {
            const expected =
              goal === pick ? (other === null ? 'match' : 'unsure') : goal === other ? 'second' : 'apart';
            const a = F.replyFor(n, { pick, other, familiar: 'new' });
            const imported = read(F.attach(log, a));
            const stage = piece === 'boat' ? 'a1' : 'b';
            assert.equal(imported[piece].chart, i);
            assert.equal(imported[stage].mark, expected);
            assert.equal(R.bucket(imported, stage), 'unknown');
            const fresh = R.setExposure(imported, stage, 'first');
            const verified = piece === 'boat' ? fresh : R.setTransfer(fresh, true);
            const paper = piece === 'boat' ? put(expected) : put('idle', 'idle', expected);
            assert.equal(R.bucket(verified, stage), expected);
            assert.deepEqual(R.results(one(verified)), R.results(one(paper)));
            tested++;
          }
      }
  }
  assert.equal(tested, 15552);
});

test('exposure claims are limits, not automatic confirmation of a new reader', () => {
  const cases = [
    ['new', 'unknown'],
    ['unknown', 'unknown'],
    ['seen', 'practice'],
  ];
  for (const [claim, initial] of cases) {
    const r = read(make(0, 'boat', [claim]));
    assert.equal(R.bucket(r, 'a1'), initial);
    assert.throws(() => R.setMark(r, 'a1', 'match'), /attached/);
    if (claim === 'new') assert.equal(R.bucket(R.setExposure(r, 'a1', 'first'), 'a1'), 'unsure');
    else assert.throws(() => R.setExposure(r, 'a1', 'first'));
    if (claim === 'seen') assert.throws(() => R.setExposure(r, 'a1', 'unknown'));
    const practice = R.setExposure(r, 'a1', 'practice');
    assert.equal(R.results(one(practice)).counts.a1.fresh, 0);
  }
  const r = read(make(1, 'boat', ['new', null]));
  assert.equal(R.bucket(r, 'a2'), 'missing');
  assert.throws(() => R.setExposure(r, 'a2', 'first'));
  assert.throws(() => R.setMark(put('missing'), 'a2', 'match'), /sequence/);
  assert.throws(() => R.setMark(put('match', 'missing'), 'a1', 'idle'), /sequence/);
  const only = read(make(2, 'boat', [null]));
  assert.equal(only.a1.mark, 'missing');
  assert.equal(only.a2.mark, 'idle');
  const t = R.results(one(only));
  assert.equal(t.counts.a1.returned, 0);
  assert.equal(t.counts.a1.apart, 0);
  assert.equal(t.counts.a2.idle, 1);
});

test('a transfer claim needs affirmative evidence and a visibly different map', () => {
  const no = () => R.writer(1);
  assert.throws(() => R.setTransfer(no(), true), /transfer/);
  const a = read(make());
  const b = read(make(0, 'buoy', ['new'], 38), a);
  assert.equal(R.distinct(b), false);
  assert.throws(() => R.setTransfer(b, true), /transfer/);
  assert.throws(() => one({ ...b, transfer: true }), /transfer/);
  const shifted = read(make(2, 'buoy', ['new', 'seen', null], 50), a);
  assert.equal(shifted.b.mark, 'unsure'); // Only the initial buoy note.
  const fresh = R.setExposure(shifted, 'b', 'first');
  assert.equal(R.bucket(fresh, 'b'), 'unverified');
  const confirmed = R.setTransfer(fresh, true);
  assert.equal(R.bucket(confirmed, 'b'), 'unsure');
  assert.equal(R.bucket(R.setExposure(confirmed, 'b', 'practice'), 'b'), 'practice');
  assert.equal(R.bucket(R.setExposure(confirmed, 'b', 'unknown'), 'b'), 'unknown');
  assert.equal(R.bucket(R.resetPhase(confirmed, 'boat'), 'b'), 'unverified');
  assert.equal(R.resetPhase(confirmed, 'buoy').a2.mark, 'match');
  assert.equal(read(make(1, 'boat', ['new'], 65), confirmed).transfer, false);
  assert.equal(read(make(3, 'buoy', ['new'], 73), confirmed).b.use, 'unknown');
  assert.equal(R.results(one(confirmed)).paired.first.total, 0);
});

test('duplicate checks cross pieces, cases and unused revisions while updates replace only their own phase', () => {
  const a = make(4, 'boat', ['new', 'new', null], 123);
  const row = read(a);
  const full = read(make(8, 'buoy', ['seen', 'seen', 'unknown'], 440), row);
  const b = one(full);
  for (const k of [123, 124, 125, 440, 441, 442]) {
    for (const piece of ['boat', 'buoy'])
      assert.throws(() => read(make(11, piece, ['new'], k), R.writer(2), b), /duplicate/);
  }
  assert.throws(() => read(make(4, 'buoy', ['new'], 124), full, b), /duplicate/);
  const repl = read(a, full, b);
  assert.deepEqual(repl, full);
  assert.deepEqual(R.save(b, repl), b);
  assert.throws(() => R.fromJournal(b, R.writer(2), a, 'buoy'), /piece/);
  for (const x of [a.rounds[0].note, a.rounds[0].answer])
    assert.throws(() => R.fromJournal(b, R.writer(2), x, 'boat'), /journal/);
  const bad = structuredClone(a);
  bad.rounds[0].answer.pick = bad.rounds[0].note.chart[0];
  assert.throws(() => read(bad));
  assert.deepEqual(full, one(full).rows[0]);
});

test('the denominator depends on eligibility in each phase and separately on the paired intersection', () => {
  const marks = ['match', 'unsure', 'second', 'apart'];
  const as = ['idle', 'missing', ...marks];
  const exposures = ['unknown', 'first', 'practice'];
  let seen = 0,
    eligible = 0;
  for (const a1 of as)
    for (const a2 of as)
      for (const b of as) {
        if (!marks.includes(a1) && a2 !== 'idle') continue;
        if ([a1, a2, b].every((m) => m === 'idle')) continue;
        for (const u of exposures)
          for (const v of exposures)
            for (const w of exposures)
              for (const task of [true, false]) {
                if (task && !marks.includes(b)) continue;
                const r = { ...R.writer(1), a1: mark(a1, u), a2: mark(a2, v), b: mark(b, w), transfer: task };
                const x = R.results(one(r));
                const pair = [a1, a2].every((m) => marks.includes(m)) && u === 'first' && v === 'first';
                assert.equal(total(x.paired.pairs), Number(pair));
                if (pair) {
                  assert.equal(x.paired.pairs[marks.indexOf(a1)][marks.indexOf(a2)], 1);
                  assert.equal(x.paired.keptHit, Number(marks.indexOf(a1) < 2 && marks.indexOf(a2) < 2));
                  assert.equal(x.paired.lostAlternative, Number(a1 === 'unsure' && a2 === 'match'));
                  assert.equal(x.paired.addedAlternative, Number(a1 === 'match' && a2 === 'unsure'));
                  eligible++;
                }
                for (const [phase, m, exposure] of [
                  ['a1', a1, u],
                  ['a2', a2, v],
                  ['b', b, w],
                ]) {
                  const c = x.counts[phase];
                  const fresh = marks.includes(m) && exposure === 'first' && (phase !== 'b' || task);
                  assert.equal(c.started, Number(m !== 'idle'));
                  assert.equal(c.returned, Number(marks.includes(m)));
                  assert.equal(c.fresh, Number(fresh));
                  assert.equal(c.hit, Number(fresh && ['match', 'unsure'].includes(m)));
                  assert.equal(c.match, Number(fresh && m === 'match'));
                  assert.equal(c.total, c.idle + c.missing + c.practice + c.unknown + c.unverified + c.fresh);
                }
                seen++;
              }
      }
  assert.equal(eligible, 480);
  assert.equal(seen, 6993);
});

test('a class file is a strictly bounded set of observations, not an open-ended metadata container', () => {
  const a = read(make(0, 'boat', ['new', 'new', null], 21));
  const row = read(make(11, 'buoy', ['new', 'new', 'seen'], 60), a);
  const b = one(row);
  const json = R.encode(b);
  assert.equal(json.at(-1), '\n');
  assert.deepEqual(R.decode('\ufeff' + json), b);
  assert.doesNotMatch(
    json,
    /PRIVATEWORDS|PRIVATEFEEDBACK|pick|other|excerpt|comment|goal|words|answer|"key"|<|>/,
  );
  assert.equal(Object.hasOwn(b.rows[0].a1, 'name'), false);
  assert.throws(() => R.decode('🚤'.repeat(R.budget / 4 + 1)), /size/);
  for (const text of [
    'not JSON',
    '',
    'true',
    '"x"',
    '[]',
    '{}',
    'null',
    F.encode(make()),
    JSON.stringify({ ...b, ['__proto__']: { name: 'no' } }),
  ])
    assert.throws(() => R.decode(text));
  for (const mutate of [
    (x) => (x.format = 'paper-bearings/readings/2'),
    (x) => (x.next = 1),
    (x) => (x.next = 1.1),
    (x) => (x.next = 10001),
    (x) => (x.name = 'may not be saved'),
    (x, r) => (r.n = 0),
    (x, r) => (r.n = 2),
    (x, r) => (r.n = -3),
    (x, r) => (r.n = 0.25),
    (x, r) => (r.comment = 'hi'),
    (x, r) => (r.transfer = 1),
    (x, r) => (r.a1.mark = '<img>'),
    (x, r) => (r.a1.claim = 'paper'),
    (x, r) => (r.a1.use = 'unseen'),
    (x, r) => (r.a2 = { mark: 'missing', use: 'unknown', claim: 'paper' }),
    (x, r) => (r.a2.claim = 'seen'),
    (x, r) => (r.b = { mark: 'match', use: 'first', claim: 'unknown' }),
    (x, r) => (r.boat.chart = 36),
    (x, r) => (r.buoy.chart = -1),
    (x, r) => (r.boat.chart = 0.1),
    (x, r) => (r.boat.keys = ['Z'.repeat(24)]),
    (x, r) => (r.boat.keys = []),
    (x, r) => r.boat.keys.push(id(41)),
    (x, r) => (r.buoy.keys[2] = r.boat.keys[2]),
    (x, r) => (r.boat.keys[2] = r.boat.keys[1]),
    (x, r) => (r.boat = null),
    (x, r) => (r.buoy.keys[0] = 'aec10f010111003304070006'),
    (x, r) => (r.boat.keys = [id(89)]),
    (x, r) => (r.buoy.key = 'secret'),
    (x, r) => delete r.a2.use,
    (x, r) => delete r.a2,
    (x, r) => delete r.transfer,
  ]) {
    const fresh = structuredClone(b);
    mutate(fresh, fresh.rows[0]);
    assert.throws(() => R.decode(JSON.stringify(fresh)), String(mutate));
  }
  assert.equal(R.encode(b), json);
});

test('missing responses, fills and deletion remain distinct after resuming', () => {
  let b = R.blank();
  const row = R.setMark(R.writer(1), 'a1', 'missing');
  b = R.save(b, row);
  row.a1.mark = 'match';
  assert.equal(b.rows[0].a1.mark, 'missing');
  const r = R.setExposure(R.setMark(b.rows[0], 'a1', 'match'), 'a1', 'first');
  const filled = R.save(b, r);
  assert.equal(filled.next, 2);
  assert.equal(R.results(filled).counts.a1.hit, 1);
  assert.equal(R.results(b).counts.a1.missing, 1);
  const without = R.decode(R.encode(R.remove(filled, 1)));
  assert.equal(without.rows.length, 0);
  assert.equal(without.next, 2);
  assert.throws(() => R.save(without, r), /stale/);
  assert.throws(() => R.remove(without, 1), /stale/);
  assert.throws(() => R.save(without, R.writer(2)), /empty/);
  assert.throws(() => R.save({ ...R.blank(), next: 10000 }, put('missing', 'idle', 'idle', 10000)), /full/);
  const a = R.save(without, put('match', 'second', 'missing', 2));
  assert.deepEqual(
    a.rows.map((r) => r.n),
    [2],
  );
  const second = R.save(a, put('match', 'match', 'idle', 3));
  assert.throws(() => R.checkLedger({ ...second, rows: [...second.rows].reverse() }));
});

test('eighty writers can keep all six note keys, with a hard cap on the next writer', () => {
  let book = R.blank();
  for (let i = 1; i <= 80; i++) {
    const a = read(make(0, 'boat', ['new', 'new', 'seen'], 10 * i), R.writer(i), book);
    const b = read(make(35, 'buoy', ['new', 'new', 'unknown'], 10 * i + 5), a, book);
    book = R.save(book, b);
  }
  assert.equal(book.rows.length, 80);
  assert.equal(book.rows.flatMap((x) => x.boat.keys.concat(x.buoy.keys)).length, 480);
  const bytes = R.encode(book);
  assert.ok(Buffer.byteLength(bytes) < R.budget);
  assert.deepEqual(R.decode(bytes), book);
  assert.throws(() => R.save(book, put('match', 'idle', 'idle', 81)), /full/);
  assert.throws(() =>
    R.decode(JSON.stringify({ ...book, next: 82, rows: [...book.rows, put('missing', 'idle', 'idle', 81)] })),
  );
  assert.equal(R.save(book, R.setExposure(book.rows.at(-1), 'a1', 'first')).rows.length, 80);
});

test('both diagrams preserve source and destination totals and proportional widths for every class size', () => {
  const m = () => Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  const check = (matrix) => {
    const { left, right, ribbons } = channels(matrix);
    const top = Math.max(1, ...left, ...right);
    assert.deepEqual(
      left,
      matrix.map((row) => sum(row)),
    );
    assert.deepEqual(
      right,
      matrix.map((_, col) => sum(matrix.map((row) => row[col]))),
    );
    assert.equal(sum(ribbons.map((r) => r.n)), total(matrix));
    assert.equal(ribbons.length, matrix.flat().filter(Boolean).length);
    for (const r of ribbons) {
      assert.ok(r.n > 0 && r.depth > 0);
      near(r.depth, (68 * r.n) / top);
      assert.equal(r.n, matrix[r.i][r.j]);
    }
    for (const [bank, axis, start] of [
      [left, 'i', 'a'],
      [right, 'j', 'b'],
    ]) {
      bank.forEach((n, k) => {
        let edge = k * 100 + 50 - (n * 34) / top;
        for (const band of ribbons.filter((r) => r[axis] === k)) {
          near(edge, band[start]);
          edge += band.depth;
        }
        near(edge, k * 100 + 50 + (n * 34) / top);
      });
    }
  };
  for (let n = 0; n <= 80; n++) {
    const spread = m(),
      rare = m();
    for (let k = 0; k < n; k++) {
      spread[k % 4][(k * 5 + Math.floor(k / 4)) % 4]++;
      rare[k === 0 ? 1 : 0][k === 0 ? 2 : 0]++;
    }
    for (const x of [spread, rare]) {
      const first = R.flows(x, false),
        all = R.flows(x, true);
      check(first);
      check(all);
      assert.deepEqual(x, all);
      assert.equal(total(first), n);
      assert.equal(first[0][0], x[0][0] + x[0][1] + x[1][0] + x[1][1]);
    }
  }
});

test('the discussion lookup returns only the corresponding paired cases for all 16 changes', () => {
  const b = R.blank();
  for (const m of R.codes) for (const n of R.codes) b.rows.push(put(m, n, 'idle', b.next++));
  const repeat = put('unsure', 'match', 'idle', b.next++);
  repeat.a2.use = 'practice';
  b.rows.push(repeat);
  for (const lang of ['en', 'es']) {
    setLanguage(lang);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const page = roomView(b, false, true, false, [i, j]);
        assert.equal((page.match(/class="rr-lookup"/g) || []).length, 16);
        const names = page.match(/class="rr-inquiry".*?<small>(.*?)<\/small>/s)[1];
        assert.deepEqual(names.match(/\d+/g), [String(i * 4 + j + 1).padStart(2, '0')]);
        assert.match(names, lang === 'en' ? /Case / : /Caso /);
      }
    const html = classReport(b);
    assert.doesNotMatch(
      html,
      /rr-(?:look|inquiry|evidence)|\b(Case|Caso) \d+|<button|data-do|data-rr|<input/,
    );
    assert.match(html, lang === 'en' ? /A question for the group/ : /Una pregunta para el grupo/);
    assert.match(html, /4 \/ 16/);
  }
});

test('group copies depend only on aggregates, even with one reader and no complete pair', () => {
  const a = read(make(3, 'boat', ['new', 'new'], 300));
  const j = R.setExposure(R.setExposure(a, 'a1', 'first'), 'a2', 'first');
  const paper = put('unsure', 'match', 'idle', 88);
  for (const lang of ['en', 'es']) {
    setLanguage(lang);
    const view = classReport(one(j));
    assert.equal(view, classReport({ format: R.format, next: 89, rows: [paper] }));
    for (const raw of [view, editing(j, false, 'boat'), roomView(one(j), false, true, true, [1, 0])]) {
      assert.doesNotMatch(raw, /PRIVATEWORDS|PRIVATEFEEDBACK|<script|<img/i);
      for (const key of j.boat.keys) assert.ok(!raw.includes(key));
    }
    for (const row of [put('missing'), put('idle', 'idle', 'match'), put('match', 'missing', 'missing')]) {
      const raw = classReport(one(row));
      assert.doesNotMatch(raw, /rr-matrix|rr-blurb|NaN|undefined|Infinity|0 \/ 0/);
      assert.match(raw, /—/);
    }
  }
});

test('six teacher fields distinguish their phases and a previous task counts as practice', () => {
  for (const language of ['en', 'es']) {
    setLanguage(language);
    const page = editing(put('match', 'unsure', 'apart'), true, null);
    const fields = [...page.matchAll(/<label for="rr-(?:mark|use)-(a1|a2|b)">([\s\S]*?)<\/label>/g)];
    assert.equal(fields.length, 6);
    assert.equal(new Set(fields.map((match) => match[2])).size, 6);
    for (const [, stage, caption] of fields) assert.ok(caption.includes(stage.toUpperCase()));
    const known = {
      ...put('unsure', 'match', 'match'),
      a2: mark('match', 'practice'),
      b: mark('match', 'practice'),
    };
    const trend = R.results(one(known));
    assert.equal(trend.paired.first.total, 0);
    assert.equal(trend.counts.b.fresh, 0);
    const text = roomView(one(put('match', 'match')), false, true, false);
    assert.match(text, language === 'es' ? /¿Cabe otro lugar/ : /Could another spot fit/);
  }
});
