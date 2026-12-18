import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bank,
  byId,
  createRun,
  statistics,
  initial,
  topics,
  lessons,
  review,
  day,
  validData,
  score,
  cards,
} from "../src/model.ts";
test("55 topics in specification order, 7 sections", () => {
  assert.deepEqual(
    topics.map((t) => t.id),
    Array.from({ length: 55 }, (_, i) => i + 1),
  );
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7].map(
      (s) => topics.filter((t) => t.section === s).length,
    ),
    [2, 14, 16, 10, 5, 5, 3],
  );
  assert.equal(lessons.length, 52);
  assert.ok(
    lessons.every((d) => d.refs && d.note && d.person && d.events.length === 2),
  );
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
});
test("distinct prompts, ids, choices and source references", () => {
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length);
  assert.equal(new Set(bank.map((q) => q.prompt.trim())).size, bank.length);
  assert.ok(bank.length >= 1000);
  for (const q of bank) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(
      q.why &&
        q.options.every(Boolean) &&
        q.sources.some((i) => lessons[i - 1]?.refs),
    );
    assert.equal(topics[q.topic - 1].section, q.section);
    if (q.id.includes("link")) {
      for (const opt of q.options)
        assert.deepEqual(
          opt.split(" · ").map((x) => x[0]),
          ["1", "2", "3"],
        );
      assert.equal(
        new Set(q.options.map((opt) => opt.split(" · ").sort().join())).size,
        4,
      );
    }
  }
});
test("250 exams, ratios, blocks and scoring", () => {
  for (let i = 0; i < 250; i++) {
    const r = createRun("exam", initial);
    assert.equal(r.end - r.start, 2400000);
    assert.equal(new Set(r.ids).size, 20);
    const qs = r.ids.map((x) => byId[x]);
    assert.equal(qs.filter((q) => !q.context).length, 10);
    assert.notEqual(qs[10].context, qs[15].context);
    for (const start of [10, 15])
      assert.equal(
        new Set(qs.slice(start, start + 5).map((x) => x.context)).size,
        1,
      );
    assert.deepEqual(
      ["A", "B", "C"].map((l) => qs.filter((q) => q.level === l).length),
      [10, 6, 4],
    );
    r.ids.forEach((x, i) => {
      assert.equal([...r.order[i]].sort().join(""), "0123");
      r.answers[x] = i < 13 ? 0 : 2;
    });
    assert.equal(score(r), 13);
  }
});
test("modes and completion, weak topics and correcting errors", () => {
  const d = structuredClone(initial);
  const diag = createRun("diagnostic", d);
  assert.equal(diag.ids.length, 20);
  assert.equal(new Set(diag.ids.map((x) => byId[x].section)).size, 7);
  for (let t = 1; t <= 55; t++)
    assert.equal(createRun("topic", d, t).ids.length, 10);
  for (const mode of ["hard", "mix", "personal", "quick"])
    assert.equal(createRun(mode, d, 1, 5).ids.length, 5);
  const r = createRun("topic", d, 1, 5);
  assert.equal(statistics(d).strong.length, 0);
  for (const x of r.ids) r.answers[x] = 0;
  d.logs.push({ ...r, finished: Date.now() });
  assert.equal(statistics(d).strong.length, 1);
  const id = r.ids[0];
  d.logs.push({ ...r, ids: [id], answers: { [id]: 2 }, finished: Date.now() });
  assert.deepEqual(createRun("errors", d).ids, [id]);
  d.logs.push({ ...r, ids: [id], answers: { [id]: 0 }, finished: Date.now() });
  assert.equal(statistics(d).errors.size, 0);
  assert.equal(statistics(d).count, 7);
  assert.ok(validData(JSON.parse(JSON.stringify(d))));
  assert.ok(!validData({ ...d, logs: [{}] }));
});
test("spaced repetition", () => {
  let state;
  for (const n of [1, 3, 7, 14, 30, 30]) {
    state = review(state, 2, 0);
    assert.equal(state.due, n * day);
  }
  assert.equal(review(state, 0, 0).due, 600000);
  assert.equal(review(undefined, 3, 0).due, 3 * day);
});
