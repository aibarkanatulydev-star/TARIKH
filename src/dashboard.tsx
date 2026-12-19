import { Link } from "react-router-dom";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  Flame,
  Layers,
  Target,
  SlidersHorizontal,
  Trophy,
  Clock3,
  CalendarPlus,
  Check,
  Compass,
} from "lucide-react";
import {
  days,
  format,
  modes,
  pct,
  score,
  title,
  iso,
  cards,
  sections,
  topics,
} from "./model";
import { Bar, Empty, Ring, TopicLink, useApp } from "./shared";

function Metrics() {
  const { st, data } = useApp();
  return (
    <section className="metrics" aria-label="Оқу көрсеткіштері">
      {(
        [
          ["Меңгерілген тақырып", BookOpen, st.strong.length, "/ 55", "mint"],
          [
            "Орташа нәтиже",
            ChartNoAxesCombined,
            data.logs.length ? st.average + "%" : "—",
            "",
            "blue",
          ],
          ["Шешілген сұрақтар", CircleCheck, st.total, "", "ocean"],
          ["Қатарынан оқыған", Flame, st.streak, "күн", "orange"],
        ] as const
      ).map(([name, Icon, n, label, color]) => (
        <div className="metric" key={name}>
          <i className={color}>
            <Icon />
          </i>
          <div>
            <small>{name}</small>
            <strong>
              {n} <span>{label}</span>
            </strong>
          </div>
        </div>
      ))}
    </section>
  );
}
function Week() {
  const { st } = useApp();
  const today = new Date();
  const current = (today.getDay() + 6) % 7;
  return (
    <ol className="week" aria-label="Осы аптадағы оқу күндері">
      {["Дс", "Сс", "Ср", "Бс", "Жм", "Сб", "Жс"].map((day, i) => {
        const date = new Date(today);
        date.setDate(today.getDate() - current + i);
        const key = iso(date.getTime());
        const active = !!st.activity[key];
        const label =
          format(date.getTime()) + (active ? " · Сабақ оқылды" : "");
        return (
          <li
            key={key}
            aria-current={i === current ? "date" : undefined}
            title={label}
          >
            <small>{day}</small>
            <time dateTime={key} aria-label={label}>
              {date.getDate()}
              {active && <Check aria-hidden="true" />}
            </time>
          </li>
        );
      })}
    </ol>
  );
}

function Analysis() {
  const { data, st } = useApp();
  const points = data.logs.slice(-20).map((r, i) => ({
    name: String(i + 1),
    value: pct(score(r), r.ids.length),
  }));
  return (
    <div className="columns">
      <section>
        <div className="spread">
          <h2>Нәтижелер динамикасы</h2>
          <small>
            <Trophy size={16} />
            Үздік нәтиже · {points.length ? st.best + "%" : "—"}
          </small>
        </div>
        {points.length ? (
          <ResponsiveContainer width="100%" height={190}>
            <AreaChart data={points} margin={{ left: -25, right: 10, top: 20 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="name" />
              <YAxis domain={[0, 100]} />
              <Tooltip
                labelFormatter={(n) => "Тест " + n}
                contentStyle={{ background: "var(--paper)" }}
              />
              <Area
                isAnimationActive={false}
                dataKey="value"
                name="Нәтиже"
                unit="%"
                stroke="var(--green)"
                strokeWidth={3}
                fill="#16aa851a"
                dot
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <Empty>
            Алғашқы тесттен кейін нәтижелер графигі осында көрінеді.
            <Link to="/tests">Тест таңдау</Link>
          </Empty>
        )}
      </section>
      <section>
        <h2>Тақырыптар деңгейі</h2>
        {[st.weak, st.strong].map((list, i) => (
          <div key={i}>
            <h3>{i ? "Жақсы меңгерілген" : "Қайталау қажет"}</h3>
            {list.length ? (
              list.slice(0, 3).map((t) => <TopicLink key={t.id} id={t.id} />)
            ) : (
              <small>Әзірге дерек жоқ</small>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
export function Home() {
  const { data, st, start } = useApp(),
    p = data.profile;
  const diag = !data.logs.length,
    goal = pct(st.count, p.goal),
    left = days(p.date);
  const next =
    data.last && st.stats[data.last - 1].mastery < 80 ? data.last : st.next.id;
  const cardCount = cards.filter(
    (c) => data.cards[c.id]?.due <= Date.now(),
  ).length;
  const rows = [
    {
      to: "/topic/" + st.next.id,
      icon: BookOpen,
      name: st.weak.length ? "Әлсіз тақырыпты қайталау" : "Тақырыпты оқу",
      desc: title(st.next.id),
      color: "mint",
    },
    {
      to: "/flash",
      icon: Layers,
      name: "Флешкарталарды қайталау",
      desc: cardCount
        ? cardCount + " карточканың уақыты келді"
        : "Күндер, тұлғалар мен терминдер",
      color: "ocean",
    },
    {
      to: "/tests",
      icon: ClipboardCheck,
      name: "Жылдам тест",
      desc: "5 сұрақ",
      color: "blue",
    },
  ];
  return (
    <>
      <div className="hero">
        <div>
          <div className="caption">
            <Compass aria-hidden="true" />
            {data.active
              ? modes[data.active.mode]
              : diag
                ? modes.diagnostic
                : sections[topics[next - 1].section]}
          </div>
          <h2>
            {data.active
              ? "Тестті жалғастырыңыз"
              : diag
                ? "Деңгейіңізді анықтаңыз"
                : "Оқуды жалғастырыңыз"}
          </h2>
          <p>
            {data.active
              ? `Жауап берілген сұрақтар — ${Object.keys(data.active.answers).length} / ${data.active.ids.length}`
              : diag
                ? "7 бөлімнен 20 сұраққа жауап беріп, қай тақырыптарды қайталау керегін біліңіз."
                : title(next)}
          </p>
          {diag && !data.active ? (
            <button className="btn" onClick={() => start("diagnostic")}>
              Тестті бастау
              <ArrowRight />
            </button>
          ) : (
            <Link
              className="btn"
              to={data.active ? "/session" : "/topic/" + next}
            >
              {data.active ? "Тестке оралу" : "Оқуды жалғастыру"}
              <ArrowRight />
            </Link>
          )}
        </div>
      </div>
      <Metrics />
      <div className="columns">
        <section className="today">
          <div className="spread">
            <h2>Бүгінгі тапсырмалар</h2>
            <Link className="textlink" to="/plan">
              Оқу жоспары
              <ChevronRight />
            </Link>
          </div>
          <Week />
          {rows.map(({ to, icon: Icon, name, desc, color }, i) => {
            const content = (
              <>
                <i className={color}>
                  <Icon />
                </i>
                <span>
                  <b>{name}</b>
                  <small>{desc}</small>
                </span>
                <ChevronRight />
              </>
            );
            return i === 2 ? (
              <button
                className="row"
                key={i}
                onClick={() => start("quick", 1, 5)}
              >
                {content}
              </button>
            ) : (
              <Link to={to} className="row" key={i}>
                {content}
              </Link>
            );
          })}
        </section>
        <section className="goals">
          <div className="spread">
            <h2>Күндік мақсат</h2>
            <Link aria-label="Мақсатты баптау" to="/settings">
              <SlidersHorizontal />
            </Link>
          </div>
          <div className="flex items-center gap-5">
            <Ring n={goal} label={Math.min(100, goal) + "%"} />
            <div>
              <h2>
                {st.count} / {p.goal} сұрақ
              </h2>
              <p>
                {goal >= 100
                  ? "Мақсат орындалды!"
                  : p.goal - st.count + " сұрақ қалды"}
              </p>
            </div>
          </div>
          <div className="spread">
            <b>Жалпы прогресс</b>
            <b className="green">{pct(st.strong.length, 55)}%</b>
          </div>
          <Bar n={pct(st.strong.length, 55)} />
          <Link to={p.date ? "/plan" : "/settings"} className="countdown">
            {p.date ? (
              <>
                <CalendarDays />
                {left === 0
                  ? "Бүгін ҰБТ"
                  : left > 0
                    ? "ҰБТ-ға " + left + " күн қалды"
                    : "ҰБТ күні өтті"}
              </>
            ) : (
              <>
                <CalendarPlus />
                ҰБТ күнін белгілеу
              </>
            )}
            <ChevronRight />
          </Link>
        </section>
      </div>
      {!diag && <Analysis />}
    </>
  );
}
export function Stats() {
  const { data, st } = useApp();
  return (
    <>
      <Metrics />
      <Analysis />
      <section>
        <h2>Тест тарихы</h2>
        {data.logs.length ? (
          [...data.logs].reverse().map((r) => (
            <Link className="row" to={"/result/" + r.start} key={r.start}>
              <ClipboardCheck />
              <span>
                {modes[r.mode]}
                <small>{format(r.finished, true)}</small>
              </span>
              <b>
                {score(r)}/{r.ids.length}
              </b>
              <ChevronRight />
            </Link>
          ))
        ) : (
          <Empty>Әлі тест тапсырмадыңыз.</Empty>
        )}
      </section>
      <section>
        <h2>Тақырыптар бойынша прогресс</h2>
        <p>
          Меңгеру үшін кемінде 5 түрлі сұраққа дұрыс жауап беріп, дәлдікті
          80%-ға жеткізіңіз.
        </p>
        {st.stats.map((s) => (
          <Link to={"/topic/" + s.id} className="row" key={s.id}>
            <span>
              {title(s.id)}
              <small>
                {s.n
                  ? s.right + "/" + s.n + " дұрыс · Қайталау " + format(s.due)
                  : "Басталмады"}
              </small>
            </span>
            <b>{s.mastery}%</b>
          </Link>
        ))}
      </section>
    </>
  );
}
export function Plan() {
  const { data, st, start } = useApp(),
    p = data.profile;
  const n = p.date ? days(p.date) - 1 : 29;
  const order = [
    ...new Set(
      [
        ...st.weak,
        ...st.due,
        ...st.stats.filter((t) => t.mastery < 80),
        ...st.stats,
      ].map((t) => t.id),
    ),
  ];
  const dates: number[] = [];
  for (let i = 0; i <= n && i < 366; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    if (p.week.includes(d.getDay())) dates.push(d.getTime());
  }
  const slots = Math.max(1, Math.floor(p.minutes / 25));
  const frequency = p.target >= 18 && st.average < p.target * 5 ? 5 : 7;
  let cursor = 0;
  return (
    <>
      <section>
        <div className="spread">
          <h2>Дайындық кестесі</h2>
          <Link to="/settings" className="textlink">
            Өзгерту
            <ChevronRight />
          </Link>
        </div>
        <div className="actions">
          <b>
            <Target />
            {p.target}/20 балл
          </b>
          <b>
            <Clock3 />
            {p.minutes} мин
          </b>
          <b>
            <CalendarDays />
            {p.date || "30 күндік жоспар"}
          </b>
        </div>
        <p>
          {p.date
            ? "Емтиханға дейінгі оқу күндері көрсетілген."
            : "Емтихан күнін және оқу күндерін баптаулардан таңдаңыз."}{" "}
          Нәтижелерге қарай жоспар жаңарады.
        </p>
        {dates.length * slots < 55 - st.strong.length && (
          <p className="red">
            Барлық тақырыпқа уақыт жетпеуі мүмкін. Алдымен әлсіз тақырыптар
            ұсынылды.
          </p>
        )}
      </section>
      {!dates.length && (
        <Empty>
          <Link to="/settings">Оқу күндерін өзгерту</Link>
        </Empty>
      )}
      {dates.map((date, i) => {
        const exam =
          (i + 1) % frequency === 0 || (i === dates.length - 1 && i > 1);
        const review = st.stats.filter(
          (t) => t.due && iso(t.due) === iso(date),
        );
        const plan = Array.from({ length: slots }, () => order[cursor++ % 55]);
        if (exam) cursor -= slots;
        return (
          <section key={date}>
            <h2>
              {iso(date) === iso() ? "Бүгін · " : ""}
              {format(date, true)}
            </h2>
            {exam ? (
              <Link className="row" to="/exam">
                <ClipboardCheck />
                <span>
                  Сынақ ҰБТ · {p.timer} мин{" "}
                  {p.timer > p.minutes && " · Қосымша уақыт қажет"}
                </span>
                <ChevronRight />
              </Link>
            ) : (
              <>
                {[...new Set([...review.map((t) => t.id), ...plan])]
                  .slice(0, slots)
                  .map((id) => (
                    <Link className="row" key={id} to={"/topic/" + id}>
                      <BookOpen />
                      <span>
                        {st.stats[id - 1].n ? "Қайталау" : "Оқу"} · {title(id)}
                      </span>
                      {st.stats[id - 1].mastery >= 80 ? (
                        <Check />
                      ) : (
                        <ChevronRight />
                      )}
                    </Link>
                  ))}
                <button
                  className="textlink mt-3"
                  onClick={() =>
                    start(
                      "topic",
                      review[0]?.id || plan[0],
                      Math.min(10, Math.max(1, Math.floor(p.minutes / 4))),
                    )
                  }
                >
                  Тақырыптық тест
                  <ArrowRight />
                </button>
              </>
            )}
          </section>
        );
      })}
    </>
  );
}
