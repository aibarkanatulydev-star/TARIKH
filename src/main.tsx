import {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
  type SetStateAction,
} from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { get, set as persist } from "idb-keyval";
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Layers,
  History,
  Users,
  FileX2,
  CalendarDays,
  ChartNoAxesColumn,
  Settings as Gear,
  Moon,
  Sun,
  Menu,
  X,
  CloudCheck,
  Download,
  Upload,
  Trash2,
  ArrowRight,
} from "lucide-react";
import {
  format,
  createRun,
  initial,
  statistics,
  validData,
  modes,
  iso,
  type Data,
  type Mode,
} from "./model";
import { AppContext, useApp } from "./shared";
import { Timeline, People, Topics, Lesson, Flashcards } from "./study";
import { Home, Stats, Plan } from "./dashboard";
import { Tests, Session, Exam, Results, Errors } from "./testing";
import "@fontsource-variable/noto-sans";
import "./style.css";

const pages = [
  ["/", "Басты бет", LayoutDashboard, Home],
  ["/topics", "Тақырыптар", BookOpen, Topics],
  ["/tests", "Тест тапсыру", ClipboardList, Tests],
  ["/exam", "ҰБТ симуляторы", GraduationCap, Exam],
  ["/flash", "Флешкарталар", Layers, Flashcards],
  ["/timeline", "Хронология", History, Timeline],
  ["/people", "Тарихи тұлғалар", Users, People],
  ["/errors", "Қателермен жұмыс", FileX2, Errors],
  ["/plan", "Оқу жоспары", CalendarDays, Plan],
  ["/stats", "Статистика", ChartNoAxesColumn, Stats],
  ["/settings", "Баптаулар", Gear, Settings],
] as const;
function Settings() {
  const { data, set } = useApp(),
    [draft, edit] = useState(data.profile),
    [msg, say] = useState("");
  const week = draft.week;
  const change = (v: Partial<Data["profile"]>) => {
    say("");
    edit({ ...draft, ...v });
  };
  useEffect(() => {
    edit((p) => ({ ...p, dark: data.profile.dark }));
  }, [data.profile.dark]);
  async function restore(file: File) {
    try {
      const d = JSON.parse(await file.text());
      if (!validData(d)) throw Error();
      if (confirm("Қазіргі деректерді сақтық көшірмемен ауыстырасыз ба?")) {
        set(d);
        edit(d.profile);
        say("Деректер қалпына келтірілді");
      }
    } catch {
      say("Файл жарамсыз. Tarikh сақтық көшірмесін таңдаңыз.");
    }
  }
  return (
    <>
      <section>
        <h2>Жеке баптаулар</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!week.length) return say("Кемінде бір күн таңдаңыз");
            set({ ...data, profile: { ...draft, name: draft.name.trim() } });
            say("Сақталды");
          }}
        >
          <div className="formgrid">
            <label>
              Атыңыз
              <input
                maxLength={40}
                placeholder="Оқушы"
                value={draft.name}
                onChange={(e) => change({ name: e.target.value })}
              />
            </label>
            <label>
              ҰБТ күні
              <input
                type="date"
                value={draft.date}
                onChange={(e) => change({ date: e.target.value })}
              />
            </label>
            {(
              [
                ["target", "Мақсатты балл", 20],
                ["minutes", "Күндік оқу уақыты (мин)", 360],
                ["goal", "Күндік сұрақ саны", 500],
                ["timer", "ҰБТ таймері (мин)", 180],
              ] as const
            ).map(([key, label, max]) => (
              <label key={key}>
                {label}
                <input
                  required
                  min="1"
                  max={max}
                  type="number"
                  value={draft[key] || ""}
                  onChange={(e) => change({ [key]: Number(e.target.value) })}
                />
              </label>
            ))}
          </div>
          <h3>Оқу күндері</h3>
          <div className="actions">
            {["Дс", "Сс", "Ср", "Бс", "Жм", "Сб", "Жс"].map((x, i) => {
              const n = (i + 1) % 7;
              return (
                <button
                  type="button"
                  key={x}
                  className={week.includes(n) ? "btn" : "ghost"}
                  aria-pressed={week.includes(n)}
                  onClick={() =>
                    change({
                      week: week.includes(n)
                        ? week.filter((k) => k !== n)
                        : week.concat(n),
                    })
                  }
                >
                  {x}
                </button>
              );
            })}
          </div>
          <label className="flex items-center gap-3 my-6">
            <input
              type="checkbox"
              checked={draft.dark}
              onChange={(e) => change({ dark: e.target.checked })}
            />
            Қараңғы тақырып
          </label>
          <button className="btn">Сақтау</button> <b role="status">{msg}</b>
        </form>
      </section>
      <section>
        <h2>Деректер мен сақтық көшірме</h2>
        <p>
          Оқу нәтижелері осы браузерде сақталады. Басқа құрылғыға көшіру үшін
          JSON файлын жүктеп алыңыз.
        </p>
        <div className="actions">
          <button
            className="ghost"
            onClick={() => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(
                new Blob([JSON.stringify(data)], { type: "application/json" }),
              );
              a.download = "tarikh-" + iso() + ".json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 5000);
            }}
          >
            <Download />
            Экспорт
          </button>
          <label className="ghost cursor-pointer">
            <Upload />
            Импорт
            <input
              type="file"
              className="sr-only"
              accept=".json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) restore(file);
                e.target.value = "";
              }}
            />
          </label>
          <button
            className="ghost red"
            onClick={() => {
              if (
                confirm(
                  "Барлық нәтиже, жазба және баптау біржола өшіріледі. Жалғастырасыз ба?",
                )
              ) {
                set(initial);
                edit(initial.profile);
                say("Деректер өшірілді");
              }
            }}
          >
            <Trash2 />
            Деректерді өшіру
          </button>
        </div>
      </section>
    </>
  );
}
const key = "tarikh-v1",
  pendingKey = "tarikh-pending";
let revision = 0;
function write(value: Data) {
  const id = ++revision;
  // Restore a write interrupted by a reload before IndexedDB commits.
  try {
    localStorage.setItem(pendingKey, JSON.stringify(value));
  } catch {
    /* Storage quota */
  }
  return persist(key, value).then(() => {
    if (id === revision)
      try {
        localStorage.removeItem(pendingKey);
      } catch {
        /* Storage blocked */
      }
  });
}
function App({ stored }: { stored: Data }) {
  const [data, render] = useState(stored),
    [open, toggle] = useState(false),
    [error, fail] = useState(false),
    [offline, ready] = useState(false);
  const { pathname } = useLocation(),
    navigate = useNavigate();
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia("(min-width: 1051px)");
    const dismiss = () => toggle(false);
    wide.addEventListener("change", dismiss);
    closeButton.current?.focus();
    return () => {
      wide.removeEventListener("change", dismiss);
      menuButton.current?.focus({ preventScroll: true });
    };
  }, [open]);
  const st = useMemo(() => statistics(data), [data]);
  const current = useRef(stored);
  const set = useCallback((change: SetStateAction<Data>) => {
    const value =
      typeof change === "function" ? change(current.current) : change;
    current.current = value;
    write(value)
      .then(() => fail(false))
      .catch(() => fail(true));
    render(value);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", data.profile.dark);
    try {
      localStorage.setItem(
        "tarikh-theme",
        data.profile.dark ? "dark" : "light",
      );
    } catch {
      /* IndexedDB stays authoritative. */
    }
  }, [data]);
  useEffect(() => {
    toggle(false);
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    if ("serviceWorker" in navigator && import.meta.env.PROD)
      navigator.serviceWorker.ready.then(() => ready(true));
    const keyboard = (e: KeyboardEvent) => {
      document.documentElement.classList.add("keyboard");
      if (e.key === "Escape") toggle(false);
    };
    const pointer = () => document.documentElement.classList.remove("keyboard");
    window.addEventListener("keydown", keyboard);
    window.addEventListener("pointerdown", pointer, true);
    return () => {
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("pointerdown", pointer, true);
    };
  }, []);
  useEffect(() => {
    const r = data.active;
    if (!r?.end || pathname === "/session") return;
    const handle = setTimeout(
      () =>
        set((d) =>
          d.active?.start === r.start
            ? {
                ...d,
                active: null,
                logs: [...d.logs, { ...r, finished: r.end }],
              }
            : d,
        ),
      Math.max(0, r.end - Date.now()),
    );
    return () => clearTimeout(handle);
  }, [data.active, pathname]);
  function start(mode: Mode, topic?: number, size?: number) {
    if (
      data.active &&
      !confirm("Аяқталмаған тест бар. Оны тоқтатып, жаңа тест бастайсыз ба?")
    ) {
      navigate("/session");
      return;
    }
    const active = createRun(mode, data, topic, size);
    if (!active.ids.length) {
      navigate("/errors");
      return;
    }
    set({ ...data, active });
    navigate("/session");
  }
  const name = data.profile.name || "оқушы";
  const page =
    pages.find((p) => p[0] === pathname)?.[1] ||
    (pathname.startsWith("/result")
      ? "Тест нәтижесі"
      : pathname === "/session"
        ? "Тест тапсыру"
        : "Тақырыптар");
  return (
    <AppContext.Provider value={{ data, set, st, start }}>
      <div
        className={"scrim" + (open ? " visible" : "")}
        aria-hidden="true"
        onClick={() => toggle(false)}
      />
      <aside
        id="sidebar"
        aria-label="Негізгі мәзір"
        className={open ? "open" : ""}
      >
        <Link className="brand" to="/" onClick={() => toggle(false)}>
          <img src="./mark.svg" alt="" />
          Tarikh
        </Link>
        <button
          ref={closeButton}
          aria-label="Мәзірді жабу"
          className="mobile close"
          onClick={() => toggle(false)}
        >
          <X />
        </button>
        <nav>
          {pages.map(([path, label, Icon], i) => (
            <div key={path}>
              {i === 4 && <small>Жаттығу</small>}
              {i === 8 && <small>Жеке кабинет</small>}
              <NavLink
                to={path}
                className={({ isActive }) =>
                  isActive || (i === 1 && pathname.startsWith("/topic/"))
                    ? "active"
                    : ""
                }
                onClick={() => toggle(false)}
              >
                <Icon />
                {label}
                {i === 7 && st.errors.size > 0 && <b>{st.errors.size}</b>}
              </NavLink>
            </div>
          ))}
        </nav>
        <div className="sidefoot">
          <GraduationCap />
          <div>
            Қазақстан тарихы<small>ҰБТ · 2026</small>
          </div>
        </div>
      </aside>
      <main inert={open}>
        <div className="canvas">
          <header>
            <div className="flex items-center gap-3">
              <button
                className="mobile"
                ref={menuButton}
                aria-controls="sidebar"
                aria-expanded={open}
                aria-label="Мәзір"
                onClick={() => toggle(true)}
              >
                <Menu />
              </button>
              <div>
                <h1>{pathname === "/" ? "Сәлем, " + name + "!" : page}</h1>
                {pathname === "/" && (
                  <small className="date">
                    {[
                      "Жексенбі",
                      "Дүйсенбі",
                      "Сейсенбі",
                      "Сәрсенбі",
                      "Бейсенбі",
                      "Жұма",
                      "Сенбі",
                    ][new Date().getDay()] +
                      ", " +
                      format(Date.now(), true)}
                  </small>
                )}
              </div>
            </div>
            <div className="tools">
              {offline && (
                <span className="saved" title="Офлайн оқуға дайын">
                  <CloudCheck />
                  Офлайн дайын
                </span>
              )}
              <button
                className="theme"
                aria-pressed={data.profile.dark}
                aria-label="Түсті ауыстыру"
                onClick={() =>
                  set({
                    ...data,
                    profile: { ...data.profile, dark: !data.profile.dark },
                  })
                }
              >
                <Sun aria-hidden="true" />
                <Moon aria-hidden="true" />
              </button>
              <Link to="/settings" aria-label="Профиль">
                <b>{name[0].toLocaleUpperCase("kk")}</b>
              </Link>
            </div>
          </header>
          {error && (
            <p className="red">
              Құрылғыға сақтау мүмкін болмады. JSON көшірмесін жүктеп алыңыз.
            </p>
          )}
          {data.active && pathname !== "/session" && pathname !== "/" && (
            <Link className="textlink" to="/session">
              {modes[data.active.mode]} · Жалғастыру
              <ArrowRight />
            </Link>
          )}
          <div className="page" key={pathname} data-path={pathname}>
            <Routes>
              {pages.map(([path, , , Component]) => (
                <Route path={path} element={<Component />} key={path} />
              ))}
              <Route path="/topic/:id" element={<Lesson />} />
              <Route
                path="/session"
                element={
                  data.active ? (
                    <Session r={data.active} key={data.active.start} />
                  ) : (
                    <Navigate
                      to={
                        data.logs.length
                          ? "/result/" + data.logs.at(-1)!.start
                          : "/"
                      }
                      replace
                    />
                  )
                }
              />
              <Route path="/result/:log" element={<Results />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </div>
      </main>
    </AppContext.Provider>
  );
}
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
const root = createRoot(document.getElementById("root")!);
get<Data>(key)
  .then(async (d) => {
    let journal;
    try {
      journal = localStorage.getItem(pendingKey);
    } catch {
      /* Storage blocked */
    }
    if (journal) {
      const recovered = JSON.parse(journal);
      if (validData(recovered)) {
        d = recovered;
        await write(recovered);
      }
    }
    if (d && !validData(d)) throw Error();
    root.render(
      <HashRouter>
        <App stored={d || initial} />
      </HashRouter>,
    );
  })
  .catch(() =>
    root.render(
      <p>
        Деректер ашылмады. Браузердің сақтау рұқсатын тексеріп, бетті
        жаңартыңыз.
      </p>,
    ),
  );
