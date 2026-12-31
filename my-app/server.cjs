const login = require("./login.cjs");
const express = require("express");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const github = require("./github.cjs");
const sso = require("./sso.cjs");
const seed = require("./seed.json");
const app = express();
const dir = path.resolve(process.env.DATA_DIR || "data");
const media = path.join(dir, "media");
const file = path.join(dir, "site.json");
fs.mkdirSync(media, { recursive: true });
let site = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : seed;

const { migrate, validSchool } = require("./education.cjs");
site.education = site.education.map(migrate);
for (const entry of [...site.education, ...site.experience])
  entry.attachments ??= [];
for (const job of site.experience) job.deliverables ??= [];
const files = path.join(dir, "attachments");
fs.mkdirSync(files, { recursive: true });
const filePattern = /^[a-f0-9-]{36}\.(pdf|jpg|png|webp|mp4|webm)$/;

// Migrate the flat gallery in memory. Persist only on the next publish.
if (!site.folders) {
  const grouped = new Map();
  for (const { trip, ...photo } of site.gallery) {
    const title = trip?.trim() || "Unfiled";
    const key = title.toLowerCase();
    if (!grouped.has(key)) grouped.set(key, { title, photos: [] });
    grouped.get(key).photos.push(photo);
  }
  site.folders = Array.from(grouped.values());
  delete site.gallery;
}

const secure = process.env.NODE_ENV === "production";
const cookie = secure ? "__Host-owner" : "owner";
const sessions = new Map();

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-src https:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
  });
  next();
});
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    req.method !== "GET" &&
    req.method !== "HEAD" &&
    req.get("X-Portfolio") !== "editor"
  )
    return res.sendStatus(403);
  const key = req.headers.cookie
    ?.split(/; */)
    .find((x) => x.startsWith(cookie + "="))
    ?.slice(cookie.length + 1);
  for (const [id, end] of sessions) if (end <= Date.now()) sessions.delete(id);
  res.locals.key = key;
  res.locals.owner = sessions.has(key);
  next();
});
app.get("/api/site", (req, res) =>
  res.json({
    site,
    owner: res.locals.owner,
    github: github.enabled,
    sso: sso.enabled,
    password: login.enabled,
  }),
);
app.use("/api", express.json({ limit: "512kb" }));
const options = { httpOnly: true, sameSite: "lax", secure, path: "/" };
github.register(app, issue);
app.get("/api/files/:name", (req, res) => {
  const { name } = req.params;
  if (!filePattern.test(name)) return res.sendStatus(404);
  const published = [...site.education, ...site.experience].some((entry) =>
    entry.attachments.some((a) => a.file === name),
  );
  if (!published && !res.locals.owner) return res.sendStatus(404);
  res.sendFile(name, { root: files, cacheControl: false });
});
sso.register(app, issue);
login.register(app, issue);
function issue(res) {
  const key = crypto.randomBytes(32).toString("hex");
  const maxAge = 8 * 3600000;
  sessions.delete(res.locals.key);
  sessions.set(key, Date.now() + maxAge);
  res.cookie(cookie, key, { ...options, maxAge });
}
app.use("/api", (req, res, next) =>
  res.locals.owner ? next() : res.status(401).send("Please sign in again."),
);
app.post("/api/logout", (req, res) => {
  sessions.delete(res.locals.key);
  res.clearCookie(cookie, options).sendStatus(204);
});
const formats = {
  "image/jpeg": ["jpg", "ffd8ff"],
  "image/png": ["png", "89504e470d0a1a0a"],
  "application/pdf": ["pdf", "255044462d"],
  "video/mp4": ["mp4", "66747970", 4],
  "video/webm": ["webm", "1a45dfa3"],
  "image/webp": ["webp", "57454250", 8],
};
app.post(
  "/api/upload",
  express.raw({ type: Object.keys(formats), limit: "64mb" }),
  async (req, res) => {
    const [ext, magic, start = 0] = formats[req.get("content-type")] || [];
    const buf = req.body;
    if (
      !ext ||
      !Buffer.isBuffer(buf) ||
      buf.subarray(start, start + magic.length / 2).toString("hex") !== magic
    )
      return res.status(400).send("Unsupported file or invalid signature.");

    if (req.query.gallery === "1") {
      if (!images.includes(ext))
        return res.status(400).send("Choose a JPEG, PNG or WebP image.");
      const id = crypto.randomUUID();
      const source = require("sharp")(buf, {
        limitInputPixels: 80000000,
      }).rotate();
      try {
        for (const [suffix, size, quality] of [
          [".webp", 2400, 87],
          ["-small.webp", 720, 80],
        ]) {
          await source
            .clone()
            .resize(size, size, { fit: "inside", withoutEnlargement: true })
            .webp({ quality })
            .toFile(path.join(media, id + suffix));
        }
      } catch (error) {
        return res
          .status(422)
          .send(
            "Unable to save photo. Check image format, 80 MP limit and available disk space.",
          );
      }
      return res.json("/media/" + id + ".webp");
    }
    const name = crypto.randomUUID() + "." + ext;
    if (req.query.attachment === "1") {
      fs.writeFileSync(path.join(files, name), buf);
      return res.json(name);
    }
    fs.writeFileSync(path.join(media, name), buf);
    res.json("/media/" + name);
  },
);
function asset(url, types) {
  return (
    /^\/media\/[a-f0-9-]{36}\.\w+$/.test(url) &&
    types.includes(path.extname(url).slice(1)) &&
    fs.existsSync(path.join(dir, url))
  );
}
const images = ["jpg", "png", "webp"];
function valid(s) {
  const fields = (obj, keys) =>
    keys.split(" ").every((k) => typeof obj?.[k] === "string");
  const link = (url) => !url || (/^https:\/\//.test(url) && URL.canParse(url));
  const list = (key, test) =>
    Array.isArray(s[key]) &&
    s[key].every((x) => fields(x, "title") && x.title.trim() && test(x));
  const attachments = (x) =>
    Array.isArray(x.attachments) &&
    x.attachments.every(
      (a) =>
        fields(a, "label file") &&
        a.label.trim() &&
        filePattern.test(a.file) &&
        fs.existsSync(path.join(files, a.file)),
    );
  const p = s.profile;
  return (
    fields(p, "name role bio skills github linkedin email portrait resume") &&
    p.name.trim() &&
    link(p.github) &&
    link(p.linkedin) &&
    (!p.portrait || asset(p.portrait, images)) &&
    (p.resume === "/resume.pdf" || asset(p.resume, ["pdf"])) &&
    list(
      "experience",
      (x) =>
        fields(x, "organization dates description") &&
        attachments(x) &&
        Array.isArray(x.deliverables) &&
        x.deliverables.every(
          (d) => fields(d, "title description") && d.title.trim(),
        ),
    ) &&
    list("education", (x) => validSchool(x) && attachments(x)) &&
    list(
      "folders",
      (folder) =>
        Array.isArray(folder.photos) &&
        folder.photos.every(
          (x) =>
            fields(x, "title photo highlight") &&
            x.title.trim() &&
            asset(x.photo, ["webp"]) &&
            fs.existsSync(
              path.join(dir, x.photo.replace(".webp", "-small.webp")),
            ),
        ),
    ) &&
    new Set(s.folders.map((f) => f.title.trim().toLowerCase())).size ===
      s.folders.length &&
    list(
      "projects",
      (x) =>
        fields(x, "category description repo embed demo") &&
        link(x.repo) &&
        link(x.embed) &&
        ["", "interest", "mol", "memory"].includes(x.demo) &&
        Array.isArray(x.media) &&
        x.media.every(
          (m) => typeof m === "string" && asset(m, [...images, "mp4", "webm"]),
        ),
    )
  );
}
app.put("/api/site", (req, res) => {
  if (req.body?.version !== site.version)
    return res
      .status(409)
      .send("Another editor published changes. Reload before editing.");
  if (
    Array.isArray(req.body.education) &&
    !req.body.education.every(validSchool)
  )
    return res
      .status(400)
      .send(
        "Check education entries for missing names, levels, test scores, duplicate semesters or invalid years.",
      );
  if (!valid(req.body))
    return res
      .status(400)
      .send(
        "Check titles, deliverables, attachment labels, HTTPS links and photos.",
      );
  const updated = { ...req.body, version: site.version + 1 };
  fs.writeFileSync(file + ".tmp", JSON.stringify(updated));
  fs.renameSync(file + ".tmp", file);
  site = updated;
  res.json(site);
});
app.use("/api", (req, res) => res.sendStatus(404));
app.use(
  "/media",
  express.static(media, { fallthrough: false, immutable: true, maxAge: "30d" }),
);
app.get("/resume.pdf", (req, res, next) =>
  site.profile.resume === "/resume.pdf"
    ? next()
    : res.redirect(site.profile.resume),
);
app.use(express.static("build"));
app.get("/{*rest}", (req, res) =>
  res.sendFile(path.resolve("build/index.html")),
);
app.use((err, req, res, next) =>
  res
    .status(err.status || 500)
    .send(
      err.status === 413 ? "Upload or document too large." : "Request failed.",
    ),
);
if (require.main === module)
  app.listen(process.env.PORT || 8080, process.env.HOST || "127.0.0.1");
module.exports = app;
