import { Attachments } from "./Attachments";
import { useState } from "react";
import { School, Semester } from "./model";
const seasons = ["Winter", "Spring", "Summer", "Fall"];
export const blankSchool: School = {
  title: "",
  organization: "",
  dates: "",
  kind: "College",
  gpa: "",
  notes: "",
  attachments: [],
  degrees: [],
  tests: [],
  semesters: [],
};
const order = (s: Semester) =>
  s.year ? Number(s.year) * 4 + seasons.indexOf(s.season) : Infinity;
const chronological = (a: Semester, b: Semester) => order(a) - order(b);
const term = (s: Semester) =>
  s.season ? s.season + " " + s.year : "Courses without a semester";

export function SchoolEditor({
  school: s,
  change,
}: {
  school: School;
  change: () => void;
}) {
  function field(
    label: string,
    value: string,
    write: (v: string) => void,
    options?: string[],
  ) {
    const set = (v: string) => {
      write(v);
      change();
    };
    return (
      <label>
        {label}
        {options ? (
          <select value={value} onChange={(e) => set(e.target.value)}>
            {options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input
            list={label === "Degree level" ? "levels" : undefined}
            inputMode={label.endsWith("year") ? "numeric" : undefined}
            value={value}
            onChange={(e) => set(e.target.value)}
          />
        )}
      </label>
    );
  }
  function remove<T>(list: T[], i: number, label: string) {
    return (
      <button
        onClick={() => {
          if (window.confirm("Remove " + label + "?")) {
            list.splice(i, 1);
            change();
          }
        }}
      >
        Remove {label}
      </button>
    );
  }
  function moveDegree(from: number, to: number) {
    const degrees = s.degrees;
    [degrees[from], degrees[to]] = [degrees[to], degrees[from]];
    change();
  }
  const high = s.kind === "High school";
  const tests = (
    <section>
      <h3>Test scores</h3>
      {s.tests.map((t, i) => (
        <div key={i} className="study-card study-fields">
          {field("Test name", t.name, (v) => (t.name = v))}
          {field("Score", t.score, (v) => (t.score = v))}
          {remove(s.tests, i, "test")}
        </div>
      ))}
      <button
        onClick={() => {
          s.tests.push({ name: "", score: "" });
          change();
        }}
      >
        + Add test
      </button>
    </section>
  );
  function addSemester(undated = false) {
    const last = s.semesters
      .filter((t) => t.year)
      .sort(chronological)
      .pop();
    const season = last?.season === "Fall" ? "Spring" : "Fall";
    const year = last
      ? Number(last.year) + Number(last.season === "Fall")
      : new Date().getFullYear();
    s.semesters.push({
      season: undated ? "" : season,
      year: undated ? "" : String(year),
      gpa: "",
      courses: undated ? [{ title: "", grade: "", graduate: false }] : [],
    });
    change();
  }
  return (
    <div className="school-edit">
      <div className="study-fields">
        {field("School name", s.title, (v) => (s.title = v))}
        {field("School type", s.kind, (v) => (s.kind = v), [
          "College",
          "High school",
        ])}
        {field("Dates", s.dates, (v) => (s.dates = v))}
        {field("Subtitle", s.organization, (v) => (s.organization = v))}
        {field("Cumulative GPA", s.gpa, (v) => (s.gpa = v))}
      </div>
      {s.notes && (
        <label>
          Additional notes
          <textarea
            value={s.notes}
            onChange={(e) => {
              s.notes = e.target.value;
              change();
            }}
          />
        </label>
      )}
      {high && tests}
      <section>
        <h3>Degrees & certificates</h3>
        {s.degrees.map((d, i) => (
          <div className="study-card study-fields" key={i}>
            {field("Degree level", d.level, (v) => (d.level = v))}
            {field("Subject", d.subject, (v) => (d.subject = v))}
            {field("Graduation year", d.year, (v) => (d.year = v))}
            <div className="row">
              <button
                disabled={i === 0}
                aria-label="Move credential up"
                onClick={() => moveDegree(i, i - 1)}
              >
                ↑ Up
              </button>
              <button
                disabled={i === s.degrees.length - 1}
                aria-label="Move credential down"
                onClick={() => moveDegree(i, i + 1)}
              >
                ↓ Down
              </button>
              {remove(s.degrees, i, "credential")}
            </div>
          </div>
        ))}
        <button
          onClick={() => {
            s.degrees.push({ level: "", subject: "", year: "" });
            change();
          }}
        >
          + Add degree or certificate
        </button>
      </section>
      <section>
        <h3>Courses by semester</h3>
        {s.semesters
          .slice()
          .sort(chronological)
          .map((t) => {
            const i = s.semesters.indexOf(t);
            return (
              <details className="study-card" key={i}>
                <summary>
                  {term(t)} · {t.courses.length} courses
                </summary>
                <div className="study-fields">
                  {(t.season || !high) && (
                    <>
                      {field(
                        "Semester",
                        t.season,
                        (v) => (t.season = v),
                        t.season ? seasons : ["", ...seasons],
                      )}
                      {field("Academic year", t.year, (v) => (t.year = v))}
                      {field("Term GPA", t.gpa, (v) => (t.gpa = v))}
                    </>
                  )}
                </div>
                {t.courses.map((c, j) => (
                  <div key={j} className="study-card study-fields">
                    {field("Course title", c.title, (v) => (c.title = v))}
                    {field("Grade", c.grade, (v) => (c.grade = v))}
                    <label>
                      <input
                        type="checkbox"
                        checked={c.graduate}
                        onChange={(e) => {
                          c.graduate = e.target.checked;
                          change();
                        }}
                      />{" "}
                      Graduate course
                    </label>
                    {s.semesters.length > 1 && (
                      <label>
                        Semester
                        <select
                          value={i}
                          onChange={(e) => {
                            s.semesters[Number(e.target.value)].courses.push(c);
                            t.courses.splice(j, 1);
                            change();
                          }}
                        >
                          {s.semesters.map((dest, n) => (
                            <option key={n} value={n}>
                              {term(dest)}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {remove(t.courses, j, "course")}
                  </div>
                ))}
                <div className="row">
                  <button
                    onClick={() => {
                      t.courses.push({ title: "", grade: "", graduate: false });
                      change();
                    }}
                  >
                    + Add course
                  </button>
                  {remove(
                    s.semesters,
                    i,
                    t.season ? "semester and its courses" : "ungrouped courses",
                  )}
                </div>
              </details>
            );
          })}
        <div className="row">
          <button onClick={() => addSemester()}>+ Add semester</button>
          {high && !s.semesters.some((t) => !t.season) && (
            <button onClick={() => addSemester(true)}>
              + Add course without semester
            </button>
          )}
        </div>
      </section>
      {!high && tests}
    </div>
  );
}

export function Education({ schools }: { schools: School[] }) {
  const [query, set] = useState("");
  const q = query.trim().toLowerCase();
  const matches = schools.filter((s) =>
    [
      s.title,
      s.organization,
      s.dates,
      s.kind,
      s.notes,
      s.gpa,
      ...s.attachments.map((a) => a.label),
      ...s.degrees.map((d) => [d.level, d.subject, d.year].join(" ")),
      ...s.tests.map((t) => t.name + " " + t.score),
      ...s.semesters.map(
        (t) =>
          term(t) +
          " " +
          t.courses
            .map((c) => c.title + (c.graduate ? " graduate" : ""))
            .join(" "),
      ),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
  return (
    <section className="schools">
      <h1>
        Education<b>.</b>
      </h1>
      <input
        type="search"
        aria-label="Search education"
        placeholder="Search schools, courses or tests"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      {!matches.length && <p>No matching entries.</p>}
      {matches.map((s, i) => (
        <article key={i}>
          <small>{s.dates}</small>
          <h2>{s.title}</h2>
          <p>
            {[s.organization, s.gpa && "GPA " + s.gpa, s.notes]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {!!s.degrees.length && (
            <>
              <h3>Degrees & certificates</h3>
              <div className="study-grid">
                {s.degrees.map((d, j) => (
                  <div className="study-card" key={j}>
                    <small>
                      {d.level}
                      {d.year && " · " + d.year}
                    </small>
                    <strong>{d.subject}</strong>
                  </div>
                ))}
              </div>
            </>
          )}
          {!!s.tests.length && (
            <>
              <h3>Test scores</h3>
              <div className="study-grid">
                {s.tests.map((t, j) => (
                  <div className="study-card result" key={j}>
                    {t.name}
                    <strong>{t.score}</strong>
                  </div>
                ))}
              </div>
            </>
          )}
          {s.semesters
            .slice()
            .sort(chronological)
            .map((t, j) => (
              <details
                className="study-card semester"
                key={s.title + term(t)}
                open={!!q || j === 0}
              >
                <summary>
                  {t.season ? term(t) : "Courses"}
                  {t.gpa && <small>{t.gpa} term GPA</small>}
                </summary>
                <div className="study-grid">
                  {t.courses.map((c, k) => (
                    <div className="study-card result" key={k}>
                      <div>
                        {c.title}
                        {c.graduate && <small>Graduate</small>}
                      </div>
                      <strong>{c.grade}</strong>
                    </div>
                  ))}
                </div>
              </details>
            ))}
          <Attachments items={s.attachments} />{" "}
        </article>
      ))}
    </section>
  );
}
