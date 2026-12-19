import milestones from "./milestones.json" with { type: "json" };
import topics from "./topics.json" with { type: "json" };
import lessons from "./lessons.json" with { type: "json" };
import bank from "./questions.json" with { type: "json" };
export { topics, lessons, bank };
export const sections = [
  "Барлық бөлім",
  "Ежелгі кезең",
  "Орта ғасыр кезеңі",
  "Жаңа заман",
  "Қазақстан ХХ ғасырдың бірінші жартысында",
  "XX ғасырдың екінші жартысы - XXI ғасырдың басындағы Қазақстан",
  "Мәдениеттің дамуы",
  "Контекстік тапсырмалар",
];
export const modes = {
  exam: "ҰБТ симуляторы",
  topic: "Тақырыптық тест",
  mix: "Аралас тест",
  diagnostic: "Диагностикалық тест",
  errors: "Қателермен жұмыс",
  hard: "Қиын сұрақтар",
  quick: "Жылдам тест",
  personal: "Жеке тест",
};
export type Mode = keyof typeof modes;
export type Question = (typeof bank)[number];
export const byId = Object.fromEntries(bank.map((q) => [q.id, q]));
export const title = (i: number) => topics[i - 1].name.split(/\. |: /)[0];
export const lesson = (i: number) => lessons[i - 1];
export const timeline = lessons
  .flatMap((x) => x.events)
  .concat(milestones)
  .sort((a, b) => a.start - b.start);
export const iso = (now = Date.now()) => {
  const d = new Date(now);
  return new Date(now - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
export const day = 86400000;
export const format = (date: number, year = false) => {
  const d = new Date(date);
  return (
    d.getDate() +
    " " +
    [
      "қаңтар",
      "ақпан",
      "наурыз",
      "сәуір",
      "мамыр",
      "маусым",
      "шілде",
      "тамыз",
      "қыркүйек",
      "қазан",
      "қараша",
      "желтоқсан",
    ][d.getMonth()] +
    (year ? " " + d.getFullYear() : "")
  );
};
export const days = (date: string) =>
  Math.round((Date.parse(date) - Date.parse(iso())) / day);
export const time = (s: number) =>
  String(Math.floor(s / 60)).padStart(2, "0") +
  ":" +
  String(s % 60).padStart(2, "0");
export const pct = (n: number, m: number) =>
  m ? Math.round((n * 100) / m) : 0;
export function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
export type Review = { step: number; due: number };
export function review(
  prev: Review | undefined,
  rating: number,
  now = Date.now(),
) {
  const step =
    rating === 0
      ? -1
      : Math.min(4, Math.max(0, (prev?.step ?? -1) + rating - 1));
  return {
    step,
    due: now + (step < 0 ? 600000 : [1, 3, 7, 14, 30][step] * day),
  };
}
export interface Run {
  mode: Mode;
  ids: string[];
  order: number[][];
  answers: Record<string, number>;
  flags: string[];
  start: number;
  end: number;
  index: number;
}
export type Result = Run & { finished: number };
export type Profile = {
  name: string;
  date: string;
  target: number;
  goal: number;
  minutes: number;
  timer: number;
  week: number[];
  dark: boolean;
};
export type Data = {
  version: number;
  profile: Profile;
  logs: Result[];
  cards: Record<string, Review>;
  activity: Record<string, number>;
  notes: Record<number, string>;
  stars: number[];
  last: number;
  active: Run | null;
};
export const initial: Data = {
  version: 1,
  profile: {
    name: "",
    date: "",
    target: 20,
    goal: 20,
    minutes: 30,
    timer: 40,
    week: [1, 2, 3, 4, 5, 6],
    dark: false,
  },
  logs: [],
  cards: {},
  activity: {},
  notes: {},
  stars: [],
  last: 0,
  active: null,
};
export function score(run: Run) {
  return run.ids.filter((id) => run.answers[id] === 0).length;
}
export function statistics(data: Data) {
  const errors = new Set<string>(),
    hits: Record<string, number> = {},
    activity = { ...data.activity };
  const stats = topics.map((t) => ({
    ...t,
    right: 0,
    n: 0,
    wrong: 0,
    last: 0,
    due: 0,
    step: -1,
    accuracy: 0,
    mastery: 0,
    distinct: new Set<string>(),
  }));
  let total = 0,
    right = 0;
  const today = iso();
  let count = 0;
  for (const r of data.logs) {
    const date = iso(r.finished),
      seen = new Map<number, number[]>();
    for (const id of r.ids) {
      const ok = r.answers[id] === 0,
        t = byId[id].topic,
        s = stats[t - 1];
      if (r.answers[id] !== undefined) {
        total++;
        if (date === today) count++;
        activity[date] = (activity[date] || 0) + 1;
      }
      s.last = r.finished;
      s.n++;
      if (ok) {
        right++;
        s.right++;
        errors.delete(id);
        s.distinct.add(id);
      } else {
        errors.add(id);
        s.distinct.delete(id);
        hits[id] = (hits[id] || 0) + 1;
      }
      seen.set(t, [...(seen.get(t) || []), Number(ok)]);
    }
    seen.forEach((a, t) => {
      const s = stats[t - 1],
        p = a.reduce((x, y) => x + y, 0) / a.length;
      Object.assign(s, review(s, p >= 0.8 ? 2 : p >= 0.5 ? 1 : 0, r.finished));
    });
  }
  for (const id of errors) stats[byId[id].topic - 1].wrong++;
  for (const s of stats) {
    s.accuracy = pct(s.right, s.n);
    s.mastery = Math.min(
      s.distinct.size < 5 ? 79 : 100,
      Math.round(s.accuracy * Math.min(1, s.distinct.size / 5)),
    );
  }
  let streak = 0;
  for (
    let n = activity[today] ? 0 : 1;
    activity[iso(Date.now() - day * n)];
    n++
  )
    streak++;
  const weak = stats
    .filter((s) => s.n && (s.accuracy < 80 || s.wrong))
    .sort((a, b) => b.wrong - a.wrong || a.accuracy - b.accuracy);
  const strong = stats.filter((s) => s.mastery >= 80);
  const due = stats
    .filter((s) => s.last && s.due <= Date.now())
    .sort((a, b) => a.due - b.due);
  const next =
    weak[0] || due[0] || stats.find((s) => s.mastery < 80) || stats[0];
  return {
    stats,
    errors,
    hits,
    total,
    count,
    activity,
    right,
    streak,
    weak,
    strong,
    due,
    next,
    average: pct(
      right,
      stats.reduce((n, t) => n + t.n, 0),
    ),
    best: Math.max(0, ...data.logs.map((l) => pct(score(l), l.ids.length))),
  };
}
export function createRun(mode: Mode, data: Data, topic = 1, size = 10): Run {
  const st = statistics(data);
  const normal = bank.filter((q) => !q.context);
  let selected: Question[] = [];
  if (mode === "exam") {
    const contexts = shuffle([
      ...new Set(bank.map((q) => q.context).filter(Boolean)),
    ]).slice(0, 2);
    const blocks = contexts.flatMap((c) => bank.filter((q) => q.context === c));
    const exclude = new Set(blocks.flatMap((q) => q.sources));
    const base: Question[] = [];
    for (const [level, n] of [
      ["A", 4],
      ["B", 4],
      ["C", 2],
    ] as const) {
      for (const q of shuffle(normal.filter((q) => q.level === level))) {
        if (exclude.has(q.topic)) continue;
        base.push(q);
        exclude.add(q.topic);
        if (base.filter((q) => q.level === level).length === n) break;
      }
    }
    selected = shuffle(base).concat(blocks);
  } else if (mode === "diagnostic") {
    const all = shuffle(topics.slice(0, 52));
    const plan = [1, 2, 3, 4, 5, 6, 7, 2, 3, 4, 5, 6, 2, 3, 4, 5, 2, 3, 4, 7];
    const used = new Set<number>();
    for (const s of plan) {
      const t =
        s === 7
          ? shuffle(topics.slice(52)).find((x) => !used.has(x.id))
          : all.find((x) => x.section === s && !used.has(x.id));
      if (t) {
        used.add(t.id);
        selected.push(shuffle(bank.filter((q) => q.topic === t.id))[0]);
      }
    }
  } else {
    const pool = bank.filter((q) =>
      mode === "errors"
        ? st.errors.has(q.id)
        : mode === "topic"
          ? q.topic === topic
          : mode === "hard"
            ? q.level === "C"
            : true,
    );
    const ranked = pool
      .map((q) => {
        const s = st.stats[q.topic - 1];
        const w =
          1 +
          Number(st.errors.has(q.id)) * (5 + (st.hits[q.id] || 0)) +
          Number(s.n > 0 && s.accuracy < 80) * 3 +
          Number(s.last > 0 && s.due < Date.now()) * 2;
        return {
          q,
          key:
            Math.random() **
            (1 / (mode === "personal" ? w * w : mode === "mix" ? w : 1)),
        };
      })
      .sort((a, b) => b.key - a.key)
      .map((x) => x.q);
    const used = new Set<string>();
    for (const q of ranked) {
      const key = q.id
        .replace(/-(date|event)/, "-time")
        .replace(/-(bio|person)$/, "-p")
        .replace(/-(definition|term)$/, "-t")
        .replace(/-(cause|result)$/, "-c");
      if (!used.has(key) || mode === "errors") {
        selected.push(q);
        used.add(key);
      }
      if (selected.length >= size) break;
    }
  }
  const start = Date.now();
  return {
    mode,
    ids: selected.map((q) => q.id),
    order: selected.map(() => shuffle([0, 1, 2, 3])),
    answers: {},
    flags: [],
    start,
    end: mode === "exam" ? start + data.profile.timer * 60000 : 0,
    index: 0,
  };
}
export const cards = lessons.flatMap((d) =>
  [
    ...timeline
      .filter((e) => e.id === d.id)
      .flatMap((e) => [
        ["Күндер", e.event, e.date],
        ["Оқиғалар", e.date + " · " + d.term, e.event],
      ]),
    ["Тұлғалар", d.bio, d.person],
    ["Терминдер", d.term, d.definition],
    ["Себеп пен салдар", d.cause, d.result],
    ...([3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17].includes(d.id)
      ? [
          [
            "Мемлекеттер",
            d.events[0].date + " · " + d.person,
            d.events[0].event + ". " + d.note,
          ],
        ]
      : []),
  ].map(([type, front, back], i) => ({
    type,
    front,
    back,
    id: d.id + "-" + type + "-" + i,
    topic: d.id,
  })),
);
export function validData(d: Data) {
  try {
    const p = d.profile;
    const validRun = (l: Run) =>
      Object.hasOwn(modes, l.mode) &&
      Number.isFinite(l.start) &&
      Number.isFinite(l.end) &&
      l.ids.length > 0 &&
      new Set(l.ids).size === l.ids.length &&
      Number.isInteger(l.index) &&
      l.index >= 0 &&
      l.index < l.ids.length &&
      l.ids.every(
        (id, i) =>
          Object.hasOwn(byId, id) && [...l.order[i]].sort().join("") === "0123",
      ) &&
      Array.isArray(l.flags) &&
      Object.values(l.answers).every((v) => [0, 1, 2, 3].includes(v));
    return (
      d.version === 1 &&
      typeof p.name === "string" &&
      typeof p.dark === "boolean" &&
      typeof p.date === "string" &&
      (!p.date || Number.isFinite(Date.parse(p.date))) &&
      [p.target, p.goal, p.minutes, p.timer].every(
        (x) => Number.isInteger(x) && x > 0,
      ) &&
      p.target <= 20 &&
      p.week.length > 0 &&
      p.week.every((n) => Number.isInteger(n) && n >= 0 && n <= 6) &&
      Array.isArray(d.logs) &&
      d.logs.every((l) => validRun(l) && Number.isFinite(l.finished)) &&
      (!d.active || validRun(d.active)) &&
      Array.isArray(d.stars) &&
      Number.isInteger(d.last) &&
      d.last >= 0 &&
      d.last <= 55 &&
      Object.values(d.notes).every((n) => typeof n === "string") &&
      Object.values(d.cards).every(
        (c) => Number.isFinite(c.due) && Number.isInteger(c.step),
      ) &&
      Object.values(d.activity).every(Number.isFinite)
    );
  } catch {
    return false;
  }
}
