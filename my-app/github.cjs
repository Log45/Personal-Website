const oauth = require("openid-client");
const {
  GITHUB_CLIENT_ID: client_id,
  GITHUB_CLIENT_SECRET: client_secret,
  SITE_ORIGIN: origin,
} = process.env;
const local =
  process.env.NODE_ENV !== "production" &&
  /^http:\/\/127\.0\.0\.1(:[0-9]+)?$/.test(origin);
const enabled = Boolean(
  client_id &&
  client_secret &&
  (local || origin?.startsWith("https://")) &&
  URL.canParse(origin) &&
  new URL(origin).origin === origin,
);
const redirect_uri = origin + "/api/github/callback";
const name = local ? "github-local" : "__Host-github";
const options = { secure: !local, httpOnly: true, sameSite: "lax", path: "/" };

async function json(url, init) {
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(10000),
    ...init,
  });
  if (!response.ok) throw Error("GitHub unavailable");
  return response.json();
}
function register(app, issue) {
  if (!enabled) return;
  const pending = new Map();
  app.get("/api/github", async (req, res) => {
    for (const [key, value] of pending)
      if (value.end <= Date.now()) pending.delete(key);
    if (pending.size >= 500) return res.sendStatus(429);
    const key = oauth.randomState(),
      state = oauth.randomState(),
      code_verifier = oauth.randomPKCECodeVerifier();
    const params = new URLSearchParams({
      client_id,
      redirect_uri,
      state,
      scope: "",
      code_challenge_method: "S256",
      code_challenge: await oauth.calculatePKCECodeChallenge(code_verifier),
    });
    pending.set(key, { state, code_verifier, end: Date.now() + 300000 });
    res
      .cookie(name, key, { ...options, maxAge: 300000 })
      .redirect("https://github.com/login/oauth/authorize?" + params);
  });
  app.get("/api/github/callback", async (req, res) => {
    const key = req.headers.cookie
      ?.split(/; */)
      .find((x) => x.startsWith(name + "="))
      ?.slice(name.length + 1);
    const attempt = pending.get(key);
    pending.delete(key);
    res.clearCookie(name, options);
    const { code, state } = req.query;
    if (
      !attempt ||
      attempt.end <= Date.now() ||
      attempt.state !== state ||
      typeof code !== "string" ||
      !code
    )
      return res
        .status(403)
        .send("GitHub sign-in expired or canceled. Retry from /admin.");
    const token = await json("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new URLSearchParams({
        client_id,
        client_secret,
        redirect_uri,
        code,
        code_verifier: attempt.code_verifier,
      }),
    });
    if (!token.access_token) return res.sendStatus(403);
    const user = await json("https://api.github.com/user", {
      headers: {
        Authorization: "Bearer " + token.access_token,
        Accept: "application/vnd.github+json",
        "User-Agent": "portfolio-owner",
      },
    });
    if (user.login !== "Log45" || user.id !== 82857250)
      return res.sendStatus(403);
    issue(res);
    res.redirect("/admin");
  });
}
module.exports = { enabled, register };
