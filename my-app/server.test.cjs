const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { once } = require("node:events");
test("owner access, upload, publish, stale writes and logout", async (t) => {
  const dir = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "portfolio-"),
  );
  Object.assign(process.env, {
    DATA_DIR: dir,
    OWNER_EMAIL: "owner@example.org",
    OWNER_PASSWORD: require("node:crypto").randomUUID(),
    NODE_ENV: "test",
  });
  const server = require("./server.cjs").listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    fs.rmSync(dir, { recursive: true });
  });
  let cookie = "";
  const call = (endpoint, method = "GET", data, type = "application/json") =>
    fetch("http://127.0.0.1:" + server.address().port + "/api/" + endpoint, {
      method,
      headers: { cookie, "X-Portfolio": "editor", "Content-Type": type },
      body: type === "application/json" ? JSON.stringify(data) : data,
    });
  const { site, owner } = await (await call("site")).json();
  assert.equal(owner, false);
  assert.equal((await call("site", "PUT", site)).status, 401);
  assert.equal((await call("upload", "POST", {})).status, 401);
  const credentials = {
    email: process.env.OWNER_EMAIL,
    password: process.env.OWNER_PASSWORD,
  };
  assert.equal(
    (await call("login", "POST", { ...credentials, password: "wrong" })).status,
    401,
  );
  const login = await call("login", "POST", credentials);
  assert.equal(login.status, 204);
  cookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal((await call("upload", "POST", "fake", "image/png")).status, 400);
  const upload = async (file, type) =>
    (await call("upload", "POST", fs.readFileSync(file), type)).json();
  site.profile.portrait = await upload(
    "src/assets/headshot.jpeg",
    "image/jpeg",
  );
  site.profile.resume = await upload("public/resume.pdf", "application/pdf");
  const photo = await (
    await call(
      "upload?gallery=1",
      "POST",
      fs.readFileSync("src/assets/headshot.jpeg"),
      "image/jpeg",
    )
  ).json();
  site.folders.push({
    title: "Test",
    photos: [
      {
        title: "Portrait",

        highlight: "yes",
        photo,
      },
    ],
  });
  const file = await (
    await call(
      "upload?attachment=1",
      "POST",
      fs.readFileSync("public/resume.pdf"),
      "application/pdf",
    )
  ).json();
  const guest = () =>
    fetch("http://127.0.0.1:" + server.address().port + "/api/files/" + file, {
      method: "HEAD",
    });
  assert.equal((await guest()).status, 404);
  site.education[0].attachments.push({ file, label: "Diploma" });
  site.experience[0].deliverables.push({ title: "Release", description: "" });
  site.projects.reverse();
  assert.equal((await call("site", "PUT", site)).status, 200);
  assert.equal((await call("site", "PUT", site)).status, 409);
  const saved = JSON.parse(fs.readFileSync(path.join(dir, "site.json")));
  assert.deepEqual(saved, { ...site, version: 1 });
  assert.equal((await guest()).status, 200);
  saved.education[0].attachments = [];
  assert.equal((await call("site", "PUT", saved)).status, 200);
  assert.equal((await guest()).status, 404);
  assert.equal((await call("logout", "POST")).status, 204);
  assert.equal((await call("site", "PUT", saved)).status, 401);
});
