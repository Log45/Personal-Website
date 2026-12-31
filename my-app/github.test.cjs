const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
test("GitHub requires a matching browser, state, login and numeric owner ID", async (t) => {
  Object.assign(process.env, {
    SITE_ORIGIN: "https://portfolio.example",
    GITHUB_CLIENT_ID: "test",
    GITHUB_CLIENT_SECRET: "secret",
  });
  const app = require("express")();
  let issued = 0;
  require("./github.cjs").register(app, () => issued++);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const http = global.fetch;
  const url = "http://127.0.0.1:" + server.address().port + "/api/github";
  let user, challenge;
  t.mock.method(global, "fetch", async (endpoint, init) => {
    if (endpoint === "https://api.github.com/user") return Response.json(user);
    assert.equal(endpoint, "https://github.com/login/oauth/access_token");
    assert.equal(
      await require("openid-client").calculatePKCECodeChallenge(
        init.body.get("code_verifier"),
      ),
      challenge,
    );
    return Response.json({ access_token: "mock" });
  });
  async function attempt(login, id, status, bad = false) {
    user = { login, id };
    const start = await http(url, { redirect: "manual" });
    const params = new URL(start.headers.get("location")).searchParams;
    challenge = params.get("code_challenge");
    const cookie = start.headers.get("set-cookie").split(";")[0];
    const target =
      url +
      "/callback?code=test&state=" +
      (bad ? "invalid" : params.get("state"));
    const finish = (value) =>
      http(target, { redirect: "manual", headers: { cookie: value } });
    assert.equal((await finish("")).status, 403);
    assert.equal((await finish(cookie)).status, status);
    assert.equal((await finish(cookie)).status, 403);
  }
  await attempt("Log45", 82857250, 403, true);
  await attempt("Log45", 100, 403);
  await attempt("Other", 82857250, 403);
  await attempt("Log45", 82857250, 302);
  assert.equal(issued, 1);
});

test("HTTP GitHub callback is restricted to development loopback", async (t) => {
  const load = (origin, mode) => {
    Object.assign(process.env, {
      SITE_ORIGIN: origin,
      NODE_ENV: mode,
      GITHUB_CLIENT_ID: "test",
      GITHUB_CLIENT_SECRET: "test",
    });
    delete require.cache[require.resolve("./github.cjs")];
    return require("./github.cjs");
  };
  const origin = "http://127.0.0.1:8080";
  assert.equal(load(origin, "production").enabled, false);
  assert.equal(
    load("http://127.0.0.1.example.org", "development").enabled,
    false,
  );
  const app = require("express")();
  load(origin, "development").register(app, () => {});
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const res = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/github",
    { redirect: "manual" },
  );
  assert.equal(
    new URL(res.headers.get("location")).searchParams.get("redirect_uri"),
    origin + "/api/github/callback",
  );
  assert.doesNotMatch(res.headers.get("set-cookie"), /Secure|__Host-/);
});
