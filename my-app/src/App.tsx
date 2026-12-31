import { Attachments } from "./Attachments";
import { Education } from "./Education";
import Gallery from "./Gallery";
import { useState, useEffect, useRef } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import {
  Moon,
  Sun,
  Mail,
  Github,
  Linkedin,
  ArrowUpRight,
  ArrowRight,
  ArrowDownToLine,
  Menu,
  X,
  Play,
  ChevronRight,
} from "lucide-react";
import portrait from "./assets/headshot.jpeg";
import { Session, Site, Entry, Project, Profile, request } from "./model";
import Admin from "./Admin";
import Demo from "./Demo";
import Art from "./Art";
function Social({ p }: { p: Profile }) {
  return (
    <div className="row socials">
      {p.github && (
        <a aria-label="GitHub" href={p.github}>
          <Github />
        </a>
      )}
      {p.linkedin && (
        <a aria-label="LinkedIn" href={p.linkedin}>
          <Linkedin />
        </a>
      )}
      {p.email && (
        <a aria-label="Email" href={"mailto:" + p.email}>
          <Mail />
        </a>
      )}
    </div>
  );
}
function Header({ site }: { site: Site }) {
  const p = site.profile;
  const [dark, theme] = useState(
    document.documentElement.dataset.theme === "dark",
  );
  function switchMode() {
    const value = dark ? "light" : "dark";
    document.documentElement.dataset.theme = value;
    theme(!dark);
    try {
      localStorage.setItem("theme", value);
    } catch {}
  }
  const [open, toggle] = useState(false);
  const location = useLocation();
  useEffect(() => {
    toggle(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <header>
      <Link
        reloadDocument={location.pathname === "/admin"}
        className="brand"
        to="/"
      >
        <img
          src="/android-chrome-192x192.png"
          alt={p.name + " home"}
          width="44"
          height="44"
        />
      </Link>
      <nav className={open ? "open" : ""}>
        {[
          "Home",
          "Projects",
          "Experience",
          "Education",
          ...(site.folders.some((f) => f.photos.length) ? ["Gallery"] : []),
        ].map((n) => (
          <NavLink
            reloadDocument={location.pathname === "/admin"}
            key={n}
            onClick={() => toggle(false)}
            to={n === "Home" ? "/" : "/" + n.toLowerCase()}
          >
            {n}
          </NavLink>
        ))}
      </nav>
      <div className="tools">
        <button
          className="theme"
          aria-label={dark ? "Use light mode" : "Use dark mode"}
          onClick={switchMode}
        >
          {dark ? <Sun size={21} /> : <Moon size={21} />}
        </button>
        <a className="resume" href={p.resume} target="_blank" rel="noreferrer">
          Résumé <ArrowDownToLine size={17} />
        </a>
        <button
          className="menu"
          aria-label="Navigation"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
function Cards({ items }: { items: Project[] }) {
  return (
    <div className="cards">
      {items.map((p, i) => (
        <Link
          key={i}
          className="card"
          to={"/projects?show=" + encodeURIComponent(p.title) + "&id=" + i}
        >
          {p.media[0] && !/\.(mp4|webm)$/.test(p.media[0]) ? (
            <img className="art" alt="" src={p.media[0]} />
          ) : (
            <Art {...p} />
          )}
          <div className="caption">
            <small>{p.category}</small>
            <h3>
              {p.title} <ArrowUpRight />
            </h3>
            <p>{p.description}</p>
            {(p.demo || p.embed) && (
              <strong>
                <Play size={14} /> Try demo
              </strong>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
function Home({ site }: { site: Site }) {
  const p = site.profile;
  return (
    <>
      <section className="hero">
        <div>
          <small>
            <i />
            {p.role}
          </small>
          <h1>
            Hi, I’m{" "}
            <span>
              {p.name.split(" ")[0]}
              <b>.</b>
            </span>
          </h1>
          <p>{p.bio}</p>
          <div className="row actions">
            <Link className="primary" to="/projects">
              Explore projects <ArrowRight size={18} />
            </Link>
            <Social p={p} />
          </div>
        </div>
        <div className="portrait">
          <img src={p.portrait || portrait} alt={p.name} />
          <svg viewBox="0 0 80 80" aria-hidden>
            <path
              d="M12 42L22 7M30 50L61 17M41 65L75 54"
              stroke="currentColor"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>
      {site.projects.length > 0 && (
        <>
          <div className="heading">
            <h2>Selected projects</h2>
            <Link to="/projects">
              View all <ArrowRight size={17} />
            </Link>
          </div>
          <Cards items={site.projects.slice(0, 3)} />
        </>
      )}
      <Gallery folders={site.folders} home />
      <h2>Skills & tools</h2>
      <div className="row">
        {p.skills
          .split(",")
          .filter(Boolean)
          .map((s, i) => (
            <span className="tag" key={i}>
              {s.trim()}
            </span>
          ))}
      </div>
    </>
  );
}
function ProjectView({ p, close }: { p: Project; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [load, set] = useState(false);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={p.title}>
      <button className="close" onClick={close} aria-label="Close">
        <X />
      </button>
      <small>{p.category}</small>
      <h2>{p.title}</h2>
      <p>{p.description}</p>
      <div className="row">
        {p.repo && (
          <a href={p.repo} target="_blank" rel="noreferrer">
            View source <ArrowUpRight />
          </a>
        )}
        {p.embed && (
          <>
            <button onClick={() => set(!load)}>
              {load ? "Unload" : "Launch"} demo
            </button>
            <a href={p.embed} target="_blank" rel="noreferrer">
              Open separately ↗
            </a>
          </>
        )}
      </div>
      {load && (
        <iframe
          title={p.title}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          src={p.embed}
        />
      )}
      {p.demo && <Demo type={p.demo} />}
      {p.media.map((m) =>
        /\.(mp4|webm)$/.test(m) ? (
          <video controls playsInline key={m} src={m} />
        ) : (
          <img key={m} src={m} alt={p.title} />
        ),
      )}
    </dialog>
  );
}
function Projects({ items }: { items: Project[] }) {
  const [params, set] = useSearchParams();
  const [only, filter] = useState(false);
  const [q, search] = useState("");
  const title = params.get("show");
  const selected = items[Number(params.get("id"))];
  const p =
    selected?.title === title ? selected : items.find((x) => x.title === title);
  const results = items.filter(
    (x) =>
      (!only || x.demo || x.embed) &&
      (x.title + " " + x.category + " " + x.description)
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <h1>
        Projects<b>.</b>
      </h1>
      <div className="filters row">
        <input
          type="search"
          placeholder="Search projects"
          aria-label="Search projects"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <button
          aria-pressed={only}
          className={only ? "primary" : ""}
          onClick={() => filter(!only)}
        >
          <Play size={16} /> Interactive only
        </button>
      </div>
      <Cards items={results} />
      {!results.length && <p>No matching projects.</p>}
      {p && <ProjectView p={p} close={() => set({}, { replace: true })} />}
    </>
  );
}
function Timeline({ title, items }: { title: string; items: Entry[] }) {
  const [q, set] = useState("");
  const matches = items.filter((x) =>
    [
      x.title,
      x.description,
      x.dates,
      x.organization,
      ...x.deliverables.map((d) => d.title + " " + d.description),
      ...x.attachments.map((a) => a.label),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <section className="timeline">
      <h1>
        {title}
        <b>.</b>
      </h1>
      <input
        type="search"
        placeholder={"Search " + title.toLowerCase()}
        aria-label={"Search " + title}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {!matches.length && <p>No matching entries.</p>}
      {matches.map((x, i) => (
        <details key={x.title + i} open={!!q || i === 0}>
          <summary>
            <small>{x.dates}</small>
            <div>
              <h3>{x.title}</h3>
              {x.organization}
            </div>
            <ChevronRight />
          </summary>
          {x.description.split("\n\n").map((block, j) => (
            <p key={j}>{block}</p>
          ))}
          {!!x.deliverables.length && (
            <section className="outputs">
              <h3>Deliverables</h3>
              {x.deliverables.map((d, j) => (
                <div key={j} className="study-card">
                  <strong>{d.title}</strong>
                  {d.description && <div>{d.description}</div>}
                </div>
              ))}
            </section>
          )}
          <Attachments items={x.attachments} />
        </details>
      ))}
    </section>
  );
}
function App() {
  const [session, set] = useState<Session>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    request("site")
      .then(set)
      .catch(() => fail(true));
  }, []);
  if (!session)
    return (
      <main>
        {failed ? "Unable to load the site. Please try again." : "Loading…"}
      </main>
    );
  const s = session.site;
  return (
    <BrowserRouter>
      <Header site={s} />
      <main>
        <Routes>
          <Route path="/" element={<Home site={s} />} />
          <Route path="/projects" element={<Projects items={s.projects} />} />
          <Route
            path="/experience"
            element={
              <Timeline key="work" title="Experience" items={s.experience} />
            }
          />
          <Route
            path="/education"
            element={<Education schools={s.education} />}
          />
          <Route path="/gallery" element={<Gallery folders={s.folders} />} />
          <Route
            path="/contact"
            element={
              <>
                <h1>
                  Get in touch<b>.</b>
                </h1>
                <Social p={s.profile} />
              </>
            }
          />
          <Route
            path="/admin"
            element={<Admin published={set} session={session} />}
          />
          <Route path="*" element={<Link to="/">Return home</Link>} />
        </Routes>
      </main>
      <footer>
        {s.profile.name}
        <Social p={s.profile} />
      </footer>
    </BrowserRouter>
  );
}
export default App;
