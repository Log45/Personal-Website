const oidc = require("openid-client");
const {
  OIDC_CLIENT_ID: id,
  OIDC_CLIENT_SECRET: secret,
  SITE_ORIGIN: origin,
} = process.env;
const issuer = new URL("https://sso.csh.rit.edu/auth/realms/csh");
const enabled = Boolean(
  id && secret && origin && origin.startsWith("https://"),
);
const callback = origin + "/api/callback";
let config;
async function provider() {
  return (config ??= await oidc.discovery(issuer, id, secret));
}
function register(app, issue) {
  if (!enabled) return;
  const pending = new Map();
  const options = { secure: true, httpOnly: true, sameSite: "lax", path: "/" };
  const name = "__Host-login";
  app.get("/api/sso", async (req, res) => {
    const client = await provider();
    for (const [key, p] of pending) if (p.end < Date.now()) pending.delete(key);
    if (pending.size >= 500) return res.sendStatus(429);
    const verifier = oidc.randomPKCECodeVerifier();
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    const key = oidc.randomState();
    const url = oidc.buildAuthorizationUrl(client, {
      redirect_uri: callback,
      scope: "openid profile",
      state,
      nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
      code_challenge_method: "S256",
    });
    pending.set(key, { state, nonce, verifier, end: Date.now() + 300000 });
    res.cookie(name, key, { ...options, maxAge: 300000 }).redirect(url.href);
  });
  app.get("/api/callback", async (req, res) => {
    const key = req.headers.cookie
      ?.split(/; */)
      .find((x) => x.startsWith(name + "="))
      ?.slice(name.length + 1);
    const login = pending.get(key);
    pending.delete(key);
    res.clearCookie(name, options);
    if (!login || login.end < Date.now()) return res.sendStatus(403);
    const url = new URL(callback);
    url.search = new URL(req.originalUrl, "https://localhost").search;
    const tokens = await oidc.authorizationCodeGrant(await provider(), url, {
      expectedState: login.state,
      expectedNonce: login.nonce,
      pkceCodeVerifier: login.verifier,
      idTokenExpected: true,
    });
    if (tokens.claims()?.preferred_username !== "log")
      return res.sendStatus(403);
    issue(res);
    res.redirect("/admin");
  });
}
module.exports = { enabled, register };
