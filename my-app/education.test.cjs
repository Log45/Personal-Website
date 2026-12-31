const test = require("node:test");
const assert = require("node:assert/strict");
const { migrate, validSchool } = require("./education.cjs");
test("education migration retains terms, GPAs, credentials, test scores and graduate flags", () => {
  const [rit, rowan, high] = require("./seed.json").education.map(migrate);
  assert.equal(rit.degrees.length, 4);
  assert.equal(rit.semesters.length, 7);
  assert.equal(rowan.semesters.length, 2);
  assert.equal(rit.semesters[0].gpa, "3.65");
  assert.equal(
    rit.semesters.flatMap((s) => s.courses).filter((c) => c.graduate).length,
    8,
  );
  assert.equal(high.tests.length, 11);
  assert.deepEqual(high.tests[0], { name: "SAT", score: "1520/1600" });
  assert.ok([rit, rowan, high].every(validSchool));
  assert.deepEqual(migrate(rit), rit);
  const undated = {
    season: "",
    year: "",
    courses: [{ title: "English", grade: "A", graduate: false }],
    gpa: "",
  };
  high.semesters.push(undated);
  assert.ok(validSchool(high));
  rowan.semesters.push(undated);
  assert.equal(validSchool(rowan), false);
  rit.semesters.push(rit.semesters[0]);
  assert.equal(validSchool(rit), false);
});
