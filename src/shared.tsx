import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import { Link } from "react-router-dom";
import { ChevronRight, BookOpen, Search } from "lucide-react";
import {
  lesson,
  sections,
  statistics,
  title,
  type Data,
  type Mode,
} from "./model";
export const AppContext = createContext<{
  data: Data;
  set: Dispatch<SetStateAction<Data>>;
  st: ReturnType<typeof statistics>;
  start: (mode: Mode, topic?: number, size?: number) => void;
}>(null!);
export function useApp() {
  return useContext(AppContext);
}
export function Bar({ n }: { n: number }) {
  return (
    <div className="bar">
      <span style={{ transform: `scaleX(${Math.min(100, n) / 100})` }} />
    </div>
  );
}
export function Ring({ n, label }: { n: number; label?: string }) {
  return (
    <div className="goal-ring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" />
        <circle
          className="arc"
          cx="50"
          cy="50"
          r="44"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - Math.min(n, 100)}
          strokeLinecap={n ? "round" : "butt"}
        />
      </svg>
      <strong>{label || n + "%"}</strong>
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function TopicLink({ id }: { id: number }) {
  return (
    <Link className="row" to={"/topic/" + id}>
      <BookOpen />
      <span>{title(id)}</span>
      <ChevronRight />
    </Link>
  );
}
const books: Record<string, string> = {
  "186": "Н. Бакина, Н. Жанақова · 6-сынып",
  "250": "Н. Бакина, Н. Жанақова · 7(6)-сынып",
  "317": "З. Қабылдинов және т.б. · 8(7)-сынып",
  "318": "Т. Омарбеков және т.б. · 8-сынып",
  "409": "Қ. Өскембаев және т.б. · 8–9, I бөлім",
  "410": "Қ. Өскембаев және т.б. · 8–9, II бөлім",
  "411": "З. Қабылдинов және т.б. · 9(8)-сынып",
  "1182": "Б. Аяған және т.б. · 9-сынып",
  "1410": "З. Джандосова · 10-сынып",
  "818": "З. Қабылдинов және т.б. · 11, I бөлім",
  "819": "З. Қабылдинов және т.б. · 11, II бөлім",
};
export function Sources({ ids }: { ids: number[] }) {
  const refs = [
    ...new Set(ids.flatMap((i) => lesson(i)?.refs.split(";") || [])),
  ];
  return (
    <div className="source">
      {refs.map((s) => {
        const [b, p] = s.split(":");
        return (
          <div key={s}>
            {books[b]} · {b}.pdf · {p.replaceAll("-", "–")} б.
          </div>
        );
      })}
    </div>
  );
}
export function Filters({
  search,
  setSearch,
  section,
  setSection,
  max = 7,
  children,
}: {
  search: string;
  setSearch: (v: string) => void;
  section: number;
  setSection: (v: number) => void;
  max?: number;
  children?: ReactNode;
}) {
  return (
    <div className="filters">
      <label className="search">
        <Search />
        <input
          type="search"
          placeholder="Іздеу"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <select
        aria-label="Бөлім"
        value={section}
        onChange={(e) => setSection(+e.target.value)}
      >
        {sections.slice(0, max + 1).map((s, i) => (
          <option key={i} value={i}>
            {s}
          </option>
        ))}
      </select>
      {children}
    </div>
  );
}
export function useFilters() {
  const [search, setSearch] = useState(""),
    [section, setSection] = useState(0);
  return { search, setSearch, section, setSection };
}
export function match(query: string, value: string) {
  return value
    .toLocaleLowerCase("kk")
    .includes(query.trim().toLocaleLowerCase("kk"));
}
