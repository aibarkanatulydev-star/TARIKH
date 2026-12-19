import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Star,
  ChevronRight,
  ArrowRight,
  RotateCw,
  Bookmark,
  BookOpen,
  CopyCheck,
} from "lucide-react";
import {
  bank,
  cards,
  iso,
  lesson,
  lessons,
  review,
  sections,
  shuffle,
  timeline,
  title,
  topics,
} from "./model";
import {
  Bar,
  Empty,
  Filters,
  match,
  Sources,
  TopicLink,
  useApp,
  useFilters,
} from "./shared";
export function Topics() {
  const { data, st } = useApp(),
    f = useFilters(),
    [only, toggle] = useState(false);
  const filtered = topics.filter(
    (t) =>
      (!only || data.stars.includes(t.id)) &&
      match(f.search, t.name + " " + t.id) &&
      (!f.section || t.section === f.section),
  );
  return (
    <>
      <Filters {...f}>
        <button
          className={"ghost " + (only ? "marked" : "")}
          aria-pressed={only}
          onClick={() => toggle(!only)}
        >
          <Star />
          Таңдаулы
        </button>
      </Filters>
      {!filtered.length && <Empty>Тақырып табылмады</Empty>}
      {sections.map(
        (s, i) =>
          filtered.some((t) => t.section === i) && (
            <section className="topics" key={s}>
              <h2>
                {i}. {s}
              </h2>
              {filtered
                .filter((t) => t.section === i)
                .map((t) => (
                  <Link className="row" key={t.id} to={"/topic/" + t.id}>
                    <b className="num">{String(t.id).padStart(2, "0")}</b>
                    <span>
                      {t.name.slice(0, title(t.id).length + 1)}
                      {data.stars.includes(t.id) && (
                        <Star size={16} fill="currentColor" />
                      )}
                      {t.name.length > title(t.id).length && (
                        <small>{t.name.slice(title(t.id).length + 2)}</small>
                      )}
                    </span>
                    <small className="mastery">
                      <Bar n={st.stats[t.id - 1].mastery} />
                      {st.stats[t.id - 1].mastery}%
                    </small>
                    <ChevronRight />
                  </Link>
                ))}
            </section>
          ),
      )}
    </>
  );
}
export function Lesson() {
  const i = Number(useParams().id),
    d = lesson(i),
    { data, set, start, st } = useApp(),
    [short, toggle] = useState(false);
  useEffect(() => {
    if (topics[i - 1]) set((x) => ({ ...x, last: i }));
  }, [i, set]);
  if (!topics[i - 1]) return <Link to="/topics">Тақырыптар</Link>;
  const star = data.stars.includes(i),
    s = st.stats[i - 1];
  return (
    <>
      <section>
        <div className="spread">
          <Link to="/topics" className="green">
            ← Тақырыптар
          </Link>
          <button
            className="ghost"
            onClick={() =>
              set({
                ...data,
                stars: star
                  ? data.stars.filter((x) => x !== i)
                  : data.stars.concat(i),
              })
            }
          >
            <Star fill={star ? "currentColor" : "none"} />
            {star ? "Таңдаулыда" : "Таңдаулыға қосу"}
          </button>
        </div>
        <h2 className="prompt">
          {i}. {title(i)}
        </h2>
        <details>
          <summary>ҰБТ бағдарламасындағы толық атауы</summary>
          <p>{topics[i - 1].name}</p>
        </details>
        <div className="spread mt-5 mb-2">
          <small>Меңгеру деңгейі</small>
          <b>{s.mastery}%</b>
        </div>
        <Bar n={s.mastery} />
        <div className="actions">
          <button className="btn" onClick={() => start("topic", i)}>
            Тест тапсыру
            <ArrowRight />
          </button>
          {d && (
            <button className="ghost" onClick={() => toggle(!short)}>
              {short ? "Толық конспект" : "Қысқаша нұсқа"}
            </button>
          )}
        </div>
      </section>
      {d ? (
        <>
          <section className="reading">
            <h2>{short ? "Түйін" : "Конспект"}</h2>
            <p>{d.note}</p>
            <div className="passage">
              <b>{d.term}</b> — {d.definition}.
            </div>
            <h3>
              {d.person} {d.life}
            </h3>
            <p>{d.bio}.</p>
            {!short && (
              <>
                <h3>Оқиғалар реті</h3>
                {timeline
                  .filter((e) => e.id === d.id)
                  .map((e) => (
                    <p key={e.date}>
                      <b className="green">{e.date}</b> — {e.event}.
                    </p>
                  ))}
                <h3>{d.comparison[0]}</h3>
                <table>
                  <thead>
                    <tr>
                      <th>{d.comparison[1]}</th>
                      <th>{d.comparison[3]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{d.comparison[2]}</td>
                      <td>{d.comparison[4]}</td>
                    </tr>
                  </tbody>
                </table>
                <h3>Себеп пен салдар</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Себеп</th>
                      <th>Салдар</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{d.cause}.</td>
                      <td>{d.result}.</td>
                    </tr>
                  </tbody>
                </table>
                <details>
                  <summary>Есте сақтаңыз · {d.quiz[0]}</summary>
                  <p>{d.quiz[1]}</p>
                </details>
                <details>
                  <summary>Өзіңізді тексеріңіз · {d.events[0].date}</summary>
                  <p>{d.events[0].event}</p>
                </details>
              </>
            )}
            <h3>Дереккөздер</h3>
            <Sources ids={[i]} />
          </section>
        </>
      ) : (
        <section>
          <h2>Контекспен жұмыс</h2>
          <p>
            {
              [
                "Құжаттағы билік атаулары мен мерзімге сүйеніп, қабылдану мақсаты мен салдарын ажыратыңыз.",
                "Тұлғаның өмір сүрген дәуірін, қызметін және атымен байланысты оқиғаларды анықтаңыз.",
                "Сызбаның бастапқы нүктесі мен бағытын табыңыз. Жер атауларын жылдармен салыстырыңыз.",
              ][i - 53]
            }
          </p>
          {bank
            .filter((q) => q.topic === i && q.id.endsWith("-0"))
            .map((q) => (
              <details key={q.id}>
                <summary>{q.context.split("\n")[0]}</summary>
                <p>{q.context.split("\n")[1]}</p>
                <Sources ids={q.sources} />
                <TopicLink id={q.sources[1]} />
              </details>
            ))}
        </section>
      )}
      <section>
        <h2>
          <Bookmark />
          Жеке жазбалар
        </h2>
        <textarea
          value={data.notes[i] || ""}
          onChange={(e) =>
            set({ ...data, notes: { ...data.notes, [i]: e.target.value } })
          }
          placeholder="Маңызды ойларды жазып қойыңыз…"
        />
        <small>Автоматты түрде сақталады</small>
      </section>
      <div className="spread">
        <button className="btn" onClick={() => start("topic", i)}>
          Білімді тексеру
        </button>
        {i < 55 && (
          <Link className="ghost" to={"/topic/" + (i + 1)}>
            Келесі тақырып
            <ChevronRight />
          </Link>
        )}
      </div>
    </>
  );
}
export function People() {
  const f = useFilters();
  const list = lessons.filter(
    (d) =>
      (!f.section || topics[d.id - 1].section === f.section) &&
      match(f.search, d.person + " " + d.bio),
  );
  return (
    <>
      <Filters {...f} max={6} />
      {!list.length && <Empty>Тұлға табылмады</Empty>}
      {list.map((d) => (
        <details key={d.id}>
          <summary>
            {d.person} {d.life && " · " + d.life}
          </summary>
          <small>
            {sections[topics[d.id - 1].section]} ·{" "}
            {d.events.map((e) => e.date).join(" / ")}
          </small>
          <p>
            <b>{d.bio}.</b>
          </p>
          <p>{d.note}</p>
          <h3>Тарихи маңызы</h3>
          <p>
            {d.cause}. {d.result}.
          </p>
          <h3>Тақырыпқа қатысты оқиғалар</h3>
          {timeline
            .filter((e) => e.id === d.id)
            .map((e) => (
              <p key={e.date}>
                {e.date} — {e.event}
              </p>
            ))}
          <Sources ids={[d.id]} />
          <TopicLink id={d.id} />
        </details>
      ))}
    </>
  );
}
function task() {
  const es = shuffle(timeline),
    out = [es[0]];
  for (const e of es)
    if (out.length < 4 && out.every((x) => x.end < e.start || x.start > e.end))
      out.push(e);
  return out;
}
function Trainer({ mode }: { mode: number }) {
  const [items, newItems] = useState(task),
    [picked, pick] = useState<number[]>([]),
    [which] = useState(() => Math.floor(Math.random() * 4));
  const answer = items[which],
    finished = picked.length === (mode === 1 ? 4 : 1),
    sorted = [...items].sort((a, b) => a.start - b.start);
  const ok =
    mode === 1
      ? picked.every((v, i) => items[v] === sorted[i])
      : picked[0] === which;
  return (
    <section>
      <h2>
        {mode === 1
          ? "Ең ерте оқиғадан бастаңыз"
          : mode === 2
            ? answer.event
            : answer.date}
      </h2>
      {items.map((x, i) => (
        <button
          key={i}
          disabled={finished || picked.includes(i)}
          className={"answer " + (picked.includes(i) ? "selected" : "")}
          onClick={() => pick(picked.concat(i))}
        >
          {mode === 1 && (
            <b>{picked.includes(i) ? picked.indexOf(i) + 1 : "·"}</b>
          )}
          {mode === 2 ? x.date : x.event}
        </button>
      ))}
      {finished && (
        <div className="passage">
          <b>{ok ? "Дұрыс!" : "Дұрыс жауап"}</b>
          {(mode === 1 ? sorted : [answer]).map((e) => (
            <p key={e.date}>
              {e.date} — {e.event}
            </p>
          ))}
          <Sources ids={items.map((e) => e.id)} />
        </div>
      )}
      <button
        className="ghost mt-4"
        onClick={() => {
          if (finished) newItems(task());
          pick([]);
        }}
      >
        {finished ? "Келесі" : "Қайта таңдау"}
      </button>
    </section>
  );
}
export function Timeline() {
  const f = useFilters(),
    [mode, change] = useState(0);
  const list = timeline.filter(
    (e) =>
      (!f.section || topics[e.id - 1].section === f.section) &&
      match(f.search, e.date + " " + e.event + " " + lesson(e.id).person),
  );
  return (
    <>
      <div className="actions">
        {["Уақыт сызығы", "Ретін анықтау", "Жылын табу", "Оқиғаны табу"].map(
          (t, i) => (
            <button
              key={i}
              className={i === mode ? "btn" : "ghost"}
              onClick={() => change(i)}
            >
              {t}
            </button>
          ),
        )}
      </div>
      {mode ? (
        <Trainer mode={mode} key={mode} />
      ) : (
        <>
          <Filters {...f} max={6} />
          {!list.length && <Empty>Оқиға табылмады</Empty>}
          <div className="timeline">
            {list.map((e) => (
              <details key={e.event}>
                <summary>
                  <b className="green">{e.date}</b> · {e.event}
                </summary>
                <p>{lesson(e.id).note}</p>
                <p>Тақырыптағы тұлға — {lesson(e.id).person}</p>
                <Sources ids={[e.id]} />
                <TopicLink id={e.id} />
              </details>
            ))}
          </div>
        </>
      )}
    </>
  );
}
export function Flashcards() {
  const { data, set } = useApp(),
    [type, choose] = useState(""),
    [flipped, flip] = useState(false),
    [now, tick] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const list = cards
    .filter((c) => !type || type === c.type)
    .filter((c) => !data.cards[c.id] || data.cards[c.id].due <= now)
    .sort(
      (a, b) =>
        (data.cards[a.id]?.due || Infinity) -
        (data.cards[b.id]?.due || Infinity),
    );
  const c = list[0];
  return (
    <>
      <div className="spread deck">
        <select
          aria-label="Санат"
          value={type}
          onChange={(e) => {
            choose(e.target.value);
            flip(false);
          }}
        >
          <option value="">Барлық санат</option>
          {[...new Set(cards.map((x) => x.type))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <small>{list.length} карточка</small>
      </div>
      {c ? (
        <section className="study">
          <button
            key={c.id}
            className={"flash " + (flipped ? "back" : "")}
            aria-pressed={flipped}
            onClick={() => flip(!flipped)}
          >
            {[c.front, c.back].map((text, side) => (
              <span
                className="face"
                key={side}
                aria-hidden={flipped !== Boolean(side)}
              >
                <small>{side ? "Жауап" : c.type}</small>
                <strong>{text}</strong>
                <span className="turn">
                  <RotateCw size={18} />
                  {side ? "Сұраққа оралу" : "Жауабын көру"}
                </span>
              </span>
            ))}
          </button>
          {flipped && (
            <>
              <div className="ratings">
                {["Қайта оқу", "Қиын", "Жақсы", "Оңай"].map((x, i) => {
                  const next = review(data.cards[c.id], i);
                  return (
                    <button
                      className="ghost"
                      key={i}
                      onClick={() => {
                        set({
                          ...data,
                          cards: { ...data.cards, [c.id]: next },
                          activity: {
                            ...data.activity,
                            [iso()]: (data.activity[iso()] || 0) + 1,
                          },
                        });
                        flip(false);
                        tick(Date.now());
                      }}
                    >
                      {x}
                      <small>
                        {i ? [1, 3, 7, 14, 30][next.step] + " күн" : "10 мин"}
                      </small>
                    </button>
                  );
                })}
              </div>
              <Sources ids={[c.topic]} />
              <Link className="ghost mt-3" to={"/topic/" + c.topic}>
                <BookOpen />
                Конспект
              </Link>
            </>
          )}
        </section>
      ) : (
        <Empty>
          <CopyCheck />
          Бүгінге арналған карточкалар аяқталды.
        </Empty>
      )}
    </>
  );
}
