const seasons = ["Winter", "Spring", "Summer", "Fall"];
function migrate(entry) {
  if (entry.semesters) return entry;
  const { description, ...base } = entry;
  const high = /high school/i.test(entry.title + " " + entry.organization);
  const school = {
    ...base,
    kind: high ? "High school" : "College",
    gpa: "",
    notes: "",
    degrees: [],
    tests: [],
    semesters: [],
  };
  const notes = [];
  const program = entry.organization.match(/^(.+) · BS \/ MS$/);
  if (program)
    for (const level of ["BS", "MS"])
      school.degrees.push({ level, subject: program[1], year: "" });
  for (const block of description.trim().split(/\r?\n\s*\n/)) {
    const lines = block
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const term = lines[0]?.match(/^(Winter|Spring|Summer|Fall) (\d{4})$/);
    if (term) {
      const gpa = lines[1]?.match(/^(.+) Term GPA$/);
      const courses = lines
        .slice(gpa ? 2 : 1)
        .map((line) => ({
          title: line.replace(/\*$/, ""),
          graduate: line.endsWith("*"),
          grade: "",
        }));
      school.semesters.push({
        season: term[1],
        year: term[2],
        gpa: gpa?.[1] || "",
        courses,
      });
      continue;
    }
    for (const line of lines) {
      const degree = line.match(
        /^(Advanced Certificate|Certificate|Minor) in (.+)$/,
      );
      const gpa = line.match(/^Cumulative GPA: (.+)$|^([\d.]+) GPA$/);
      const test =
        line.match(/^((?:AP |SAT|ACT).+?):\s*(.+)$/) ||
        line.match(/^(SAT|ACT):\s*(.+)$/);
      if (degree)
        school.degrees.push({ level: degree[1], subject: degree[2], year: "" });
      else if (gpa) school.gpa = gpa[1] || gpa[2];
      else if (high && test)
        school.tests.push({ name: test[1], score: test[2] });
      else if (line !== "* Graduate course") notes.push(line);
    }
  }
  school.notes = notes.join("\n");
  return school;
}
function validSchool(s) {
  const strings = (obj, ...keys) =>
    keys.every((k) => typeof obj?.[k] === "string");
  const year = (y) => /^\d{4}$/.test(y);
  const terms = new Set();
  return (
    strings(s, "organization", "dates", "gpa", "notes") &&
    ["High school", "College"].includes(s.kind) &&
    Array.isArray(s.degrees) &&
    s.degrees.every(
      (d) =>
        strings(d, "level", "subject", "year") &&
        d.level.trim() &&
        d.subject.trim() &&
        (!d.year || year(d.year)),
    ) &&
    Array.isArray(s.tests) &&
    s.tests.every(
      (t) => strings(t, "name", "score") && t.name.trim() && t.score.trim(),
    ) &&
    Array.isArray(s.semesters) &&
    s.semesters.every((t) => {
      if (!strings(t, "season", "year", "gpa")) return false;
      const key = t.season + t.year;
      if (
        terms.has(key) ||
        (!key
          ? s.kind !== "High school"
          : !seasons.includes(t.season) || !year(t.year))
      )
        return false;
      terms.add(key);
      return (
        Array.isArray(t.courses) &&
        t.courses.every(
          (c) =>
            strings(c, "title", "grade") &&
            c.title.trim() &&
            typeof c.graduate === "boolean",
        )
      );
    })
  );
}
module.exports = { migrate, validSchool };
