import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Flag,
  Timer,
  ChevronRight,
  ChevronLeft,
  Check,
  ArrowRight,
  Shuffle,
  Target,
  Brain,
  BookOpen,
  Zap,
  ListRestart,
  SlidersHorizontal,
  X,
  Pause,
  GraduationCap,
} from "lucide-react";
import {
  byId,
  topics,
  modes,
  score,
  time,
  pct,
  title,
  type Run,
  type Question,
  type Mode,
} from "./model";
import { useApp, Empty, TopicLink, Sources, Ring, Bar } from "./shared";
const configs = [
  ["topic", BookOpen, "Бір тақырыпты бекітіңіз"],
  ["mix", Shuffle, "Әртүрлі бөлімнен сұрақтар"],
  ["diagnostic", Target, "7 бөлім бойынша 20 сұрақ"],
  ["personal", SlidersHorizontal, "Нәтижеңізге сай сұрақтар"],
  ["hard", Brain, "C деңгейіндегі тапсырмалар"],
  ["quick", Zap, "5 немесе 10 сұрақ"],
  ["errors", ListRestart, "Қате кеткен сұрақтарды қайталаңыз"],
] as const;
export function Tests() {
  const { start, st } = useApp(),
    [topic, choose] = useState(1),
    [size, resize] = useState(5);
  return (
    <div className="tiles">
      {configs.map(([key, Icon, desc]) => (
        <section
          key={key}
          className={
            key === "diagnostic" ? "featured" : key === "errors" ? "retry" : ""
          }
        >
          <div className="mode">
            <i className="mint">
              <Icon />
            </i>
            <div>
              <h2>{modes[key]}</h2>
              <p>{desc}</p>
            </div>
          </div>
          {key === "topic" && (
            <select
              aria-label="Тақырып"
              value={topic}
              onChange={(e) => choose(+e.target.value)}
            >
              {topics.map((t) => (
                <option value={t.id} key={t.id}>
                  {t.id}. {title(t.id)}
                </option>
              ))}
            </select>
          )}
          {key === "quick" && (
            <select
              aria-label="Сұрақ саны"
              value={size}
              onChange={(e) => resize(+e.target.value)}
            >
              <option value="5">5 сұрақ</option>
              <option value="10">10 сұрақ</option>
            </select>
          )}
          <button
            className="btn"
            disabled={key === "errors" && !st.errors.size}
            onClick={() =>
              start(
                key,
                topic,
                key === "quick" ? size : key === "errors" ? st.errors.size : 10,
              )
            }
          >
            {key === "errors" && !st.errors.size ? (
              "Қате жоқ"
            ) : (
              <>
                Бастау
                <ArrowRight />
              </>
            )}
          </button>
        </section>
      ))}
    </div>
  );
}
export function Exam() {
  const { data, start } = useApp();
  return (
    <section className="intro">
      <GraduationCap size={48} className="green" />
      <h2>Қазақстан тарихы · 20 балл</h2>
      <p>
        10 жеке тапсырма және әрқайсысы 5 сұрақтан тұратын 2 контекст. Әр
        сұрақта бір ғана дұрыс жауап бар.
      </p>
      <div className="levels">
        {["A · 10 сұрақ", "B · 6 сұрақ", "C · 4 сұрақ"].map((x) => (
          <b key={x}>{x}</b>
        ))}
      </div>
      <p>
        Жауаптарды уақыт біткенше өзгертуге болады. Уақыт аяқталғанда тест
        автоматты түрде тапсырылады. Үзіліс кезінде де уақыт жүре береді.
      </p>
      <div className="actions">
        <button className="btn" onClick={() => start("exam")}>
          Емтиханды бастау
          <ArrowRight />
        </button>
        <Link to="/settings" className="ghost">
          <Timer />
          {data.profile.timer} минут
        </Link>
      </div>
      <small>ҰБТ спецификациясы, 2026 · 4-бет</small>
    </section>
  );
}
function Context({ q }: { q: Question }) {
  if (!q.context) return null;
  const [head, text] = q.context.split("\n");
  return (
    <div className="passage">
      <b>{head}</b>
      <p>{text}</p>
    </div>
  );
}
function Explanation({ id, answer }: { id: string; answer?: number }) {
  const q = byId[id];
  return (
    <div className={"explain " + (answer === 0 ? "" : "miss")}>
      <b>
        {answer === 0
          ? "Дұрыс!"
          : answer === undefined
            ? "Жауап берілмеді"
            : "Қате жауап"}
      </b>
      {answer !== 0 && answer !== undefined && (
        <p>Сіздің жауабыңыз — {q.options[answer]}</p>
      )}
      <p>
        Дұрыс жауап — <strong>{q.options[0]}</strong>
      </p>
      <p>{q.why}</p>
      <Sources ids={q.sources} />
    </div>
  );
}
export function Errors() {
  const { st, start } = useApp();
  return st.errors.size ? (
    <>
      <button
        className="btn"
        onClick={() => start("errors", 1, st.errors.size)}
      >
        Қайталау ({st.errors.size})<ArrowRight />
      </button>
      {[...st.errors].map((id) => (
        <details key={id}>
          <summary>
            {byId[id].prompt} · {st.hits[id]} қате
          </summary>
          <Context q={byId[id]} />
          <Explanation id={id} />
          <TopicLink id={byId[id].topic} />
        </details>
      ))}
    </>
  ) : (
    <Empty>
      Әзірге қате жоқ. <Link to="/tests">Тест тапсыру</Link>
    </Empty>
  );
}
export function Session({ r }: { r: Run }) {
  const { set } = useApp(),
    nav = useNavigate();
  const [now, tick] = useState(Date.now());
  const { ids, index, answers, flags, mode } = r,
    id = ids[index],
    q = byId[id],
    exam = mode === "exam";
  const done = answers[id] !== undefined,
    locked = done && !exam,
    flagged = flags.includes(id);
  const update = (changes: Partial<Run>) =>
    set((d) => ({ ...d, active: { ...r, ...changes } }));
  const finish = useCallback(() => {
    set((d) =>
      d.active?.start === r.start
        ? {
            ...d,
            active: null,
            logs: [
              ...d.logs,
              {
                ...r,
                finished: r.end ? Math.min(r.end, Date.now()) : Date.now(),
              },
            ],
          }
        : d,
    );
    nav("/result/" + r.start, { replace: true });
  }, [r, set, nav]);
  useEffect(() => {
    const h = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(h);
  }, []);
  useEffect(() => {
    if (exam && now >= r.end) finish();
  }, [exam, now, r.end, finish]);
  const go = (i: number) => {
    update({ index: i });
    window.scrollTo(0, 0);
  };
  const unanswered = ids.filter((x) => answers[x] === undefined);
  function submit() {
    if (unanswered.length || exam) {
      if (
        !confirm(
          (unanswered.length
            ? "Жауапсыз қалған сұрақ саны — " + unanswered.length + ". "
            : "") +
            (flags.length ? "Белгіленгені — " + flags.length + ". " : "") +
            "Тестті аяқтайсыз ба?",
        )
      )
        return;
    }
    finish();
  }
  return (
    <>
      <div className="spread">
        <h2>{modes[mode]}</h2>
        <b className="flex items-center gap-2">
          <Timer />
          {time(
            Math.max(0, Math.ceil((exam ? r.end - now : now - r.start) / 1000)),
          )}
        </b>
      </div>
      <div className="quiz">
        <section>
          <div className="spread">
            <small>
              {index + 1} / {ids.length} сұрақ · {q.level} деңгейі
            </small>
            <button
              aria-label="Белгілеу"
              aria-pressed={flagged}
              className={"ghost " + (flagged ? "marked" : "")}
              onClick={() =>
                update({
                  flags: flagged
                    ? flags.filter((x) => x !== id)
                    : flags.concat(id),
                })
              }
            >
              <Flag fill={flagged ? "currentColor" : "none"} />
              {flagged ? "Белгіленді" : "Белгілеу"}
            </button>
          </div>
          <Bar n={pct(ids.length - unanswered.length, ids.length)} />
          <div key={id} className="question">
            <Context q={q} />
            <h2 className="prompt">{q.prompt}</h2>
            {r.order[index].map((v, j) => (
              <button
                className={
                  "answer " +
                  (locked && v === 0
                    ? "correct"
                    : answers[id] === v
                      ? locked
                        ? "incorrect"
                        : "selected"
                      : "")
                }
                aria-pressed={answers[id] === v}
                disabled={locked}
                key={v}
                onClick={() => {
                  if (exam && Date.now() >= r.end) return finish();
                  update({ answers: { ...answers, [id]: v } });
                }}
              >
                <b>{"ABCD"[j]}</b>
                <span>{q.options[v]}</span>
                {locked && v === 0 && <Check />}
                {locked && v !== 0 && answers[id] === v && <X />}
              </button>
            ))}
            {locked && <Explanation id={id} answer={answers[id]} />}
          </div>
          <div className="spread mt-6">
            <button
              className="ghost"
              disabled={!index}
              onClick={() => go(index - 1)}
            >
              <ChevronLeft />
              Артқа
            </button>
            {index < ids.length - 1 ? (
              <button className="btn" onClick={() => go(index + 1)}>
                {done ? "Келесі" : "Өткізу"}
                <ChevronRight />
              </button>
            ) : unanswered.length && done ? (
              <button
                className="btn"
                onClick={() => go(ids.indexOf(unanswered[0]))}
              >
                Жауапсыз сұрақ
              </button>
            ) : (
              <button className="btn" onClick={submit}>
                Аяқтау
              </button>
            )}
          </div>
        </section>
        <section>
          <h3>Сұрақтар</h3>
          <div className="numbers">
            {ids.map((x, i) => (
              <button
                className={
                  (i === index ? "current " : "") +
                  (answers[x] !== undefined ? "filled " : "") +
                  (flags.includes(x) ? "flagged" : "")
                }
                key={x}
                aria-current={i === index ? "step" : undefined}
                onClick={() => go(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <p>
            Жауап берілді — {ids.length - unanswered.length}/{ids.length}
          </p>
          <button className="btn w-full" onClick={submit}>
            Тестті аяқтау
          </button>
          <Link className="ghost mt-3" to="/">
            <Pause />
            Кейін жалғастыру
          </Link>
        </section>
      </div>
    </>
  );
}
export function Results() {
  const { data, start } = useApp(),
    { log } = useParams();
  const r = data.logs.find((x) => x.start === Number(log));
  if (!r) return <Empty>Нәтиже табылмады</Empty>;
  const n = score(r),
    ids = r.ids,
    wrong = ids.filter((x) => r.answers[x] !== 0);
  const byTopic = [...new Set(ids.map((x) => byId[x].topic))];
  return (
    <>
      <section>
        <div className="flex items-center gap-5">
          <Ring n={pct(n, ids.length)} />
          <div>
            <h2>
              {modes[r.mode]} · {n}/{ids.length}
            </h2>
            <p>
              Жұмсалған уақыт —{" "}
              {time(Math.floor((r.finished - r.start) / 1000))}
            </p>
          </div>
        </div>
        <div className="actions">
          <button
            className="btn"
            onClick={() =>
              start(r.mode as Mode, byId[ids[0]].topic, ids.length)
            }
          >
            Қайта тапсыру
          </button>
          <Link to="/stats" className="ghost">
            Статистика
          </Link>
        </div>
      </section>
      <section>
        <h2>{wrong.length ? "Қайталау ұсынылады" : "Барлық жауап дұрыс!"}</h2>
        {[...new Set(wrong.map((x) => byId[x].topic))].map((i) => (
          <TopicLink id={i} key={i} />
        ))}
        <details>
          <summary>Тақырыптар бойынша нәтиже</summary>
          {byTopic.map((t) => {
            const qs = ids.filter((x) => byId[x].topic === t);
            return (
              <p key={t}>
                {title(t)} — {qs.filter((x) => r.answers[x] === 0).length}/
                {qs.length}
              </p>
            );
          })}
        </details>
      </section>
      <h2>Жауаптарды талдау</h2>
      {[...wrong, ...ids.filter((x) => !wrong.includes(x))].map((x) => (
        <details key={x}>
          <summary className={wrong.includes(x) ? "red" : "green"}>
            {ids.indexOf(x) + 1}. {byId[x].prompt}
          </summary>
          <Context q={byId[x]} />
          <Explanation id={x} answer={r.answers[x]} />
        </details>
      ))}
    </>
  );
}
