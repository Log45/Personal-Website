const crypto = require("node:crypto");
const { OWNER_EMAIL: email, OWNER_PASSWORD: password } = process.env;
const enabled = Boolean(email && password?.length >= 16);
const hash = (value) => crypto.createHash("sha256").update(value).digest();
function register(app, issue) {
  if (!enabled) return;
  let failures = [];
  app.post("/api/login", (req, res) => {
    failures = failures.filter((time) => time > Date.now() - 60000);
    if (failures.length >= 10)
      return res.status(429).send("Try again in a minute.");
    if (
      typeof req.body?.password !== "string" ||
      !crypto.timingSafeEqual(hash(password), hash(req.body.password)) ||
      req.body.email !== email
    ) {
      failures.push(Date.now());
      return res.status(401).send("Incorrect email or password.");
    }
    issue(res);
    res.sendStatus(204);
  });
}
module.exports = { enabled, register };
