import { AttachmentEditor, DeliverableEditor } from "./Attachments";
import { SchoolEditor, blankSchool } from "./Education";
import PortraitEditor from "./PortraitEditor";
import { useState, useEffect } from "react";
import { Session, request, Project, Photo, Entry, School } from "./model";
const blank = { title: "", description: "", dates: "", organization: "" };
const templates = {
  projects: {
    title: "",
    category: "",
    description: "",
    repo: "",
    embed: "",
    demo: "",
    media: [],
  },
  education: blankSchool,
  experience: { ...blank, attachments: [], deliverables: [] },
  gallery: { title: "", photo: "", highlight: "" },
};
type Tab = keyof typeof templates;
const images = "image/png,image/jpeg,image/webp";
export default function Admin({
  session,
  published,
}: {
  session: Session;
  published: (s: Session) => void;
}) {
  const [site, set] = useState<Session["site"]>(() =>
    structuredClone(session.site),
  );
  const [tab, select] = useState<Tab | "profile">("profile");
  const [message, say] = useState("");
  const [busy, lock] = useState(false);
  const [page, go] = useState(0);
  const [name, rename] = useState("");
  const [active, choose] = useState(0);
  const [dirty, mark] = useState(false);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    if (dirty) window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  async function run(fn: () => Promise<void>) {
    lock(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say((e as Error).message);
    } finally {
      lock(false);
    }
  }
  if (!session.owner)
    return (
      <section className="login">
        <small>Owner access</small>
        <h1>Sign in</h1>
        {session.github && (
          <p>
            <a className="primary" href="/api/github">
              Continue with GitHub
            </a>
          </p>
        )}
        {session.sso && (
          <a className="primary" href="/api/sso">
            Continue with CSH
          </a>
        )}
        {session.password && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              run(async () => {
                await request("login", Object.fromEntries(form));
                window.location.reload();
              });
            }}
          >
            <label>
              Email
              <input
                type="email"
                required
                name="email"
                autoComplete="username"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                required
                autoComplete="current-password"
              />
            </label>
            <button disabled={busy}>Sign in</button>
          </form>
        )}
        {!session.github && !session.sso && !session.password && (
          <p>
            Owner access is disabled. Configure GitHub, CSH or owner credentials
            on the server.
          </p>
        )}
        <p role="alert">{message}</p>
      </section>
    );
  function change() {
    set({ ...site });
    mark(true);
    say("");
  }
  function edit(
    obj: Record<string, string | string[]>,
    key: string,
    value: string | string[],
  ) {
    obj[key] = value;
    change();
  }
  function fields(obj: Record<string, string | string[]>) {
    return Object.entries(obj).map(([k, v]) => {
      const update = (value: string | string[]) => edit(obj, k, value);
      const upload = (accept: string) => (
        <input
          type="file"
          accept={accept}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file)
              run(async () => {
                const url = await request(
                  k === "photo" ? "upload?gallery=1" : "upload",
                  file,
                );
                update(Array.isArray(v) ? [...v, url] : url);
              });
          }}
        />
      );
      if (k === "highlight")
        return (
          <label key={k}>
            <input
              type="checkbox"
              checked={v === "yes"}
              onChange={(e) => update(e.target.checked ? "yes" : "")}
            />{" "}
            Highlight on Home
          </label>
        );
      if (Array.isArray(v))
        return (
          <div key={k}>
            <label>
              Images and videos · 64 MB each
              {upload(images + ",video/mp4,video/webm")}
            </label>
            {v.map((m, i) => (
              <div key={m}>
                <a href={m} target="_blank" rel="noreferrer">
                  Preview {i + 1}
                </a>{" "}
                <button onClick={() => update(v.filter((x) => x !== m))}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        );
      if (k === "portrait")
        return <PortraitEditor key={k} value={v} update={update} />;
      if (["photo", "resume"].includes(k))
        return (
          <div key={k}>
            <label>
              {k}
              {upload(k === "resume" ? "application/pdf" : images)}
            </label>
            {v && (
              <a href={v} target="_blank" rel="noreferrer">
                Preview {k}
              </a>
            )}
          </div>
        );
      return (
        <label key={k}>
          {(
            {
              embed: "Hosted demo URL (HTTPS)",
              repo: "Source URL (HTTPS)",
              skills: "Skills (comma separated)",
              organization: "Organization or program",
            } as Record<string, string>
          )[k] || k}
          {k === "demo" ? (
            <select value={v} onChange={(e) => update(e.target.value)}>
              <option value="">None</option>
              <option value="mol">Mol Scale</option>
              <option value="interest">Interest calculator</option>
              <option value="memory">Memory game</option>
            </select>
          ) : ["description", "bio", "skills"].includes(k) ? (
            <textarea
              rows={5}
              value={v}
              onChange={(e) => update(e.target.value)}
            />
          ) : (
            <input value={v} onChange={(e) => update(e.target.value)} />
          )}
        </label>
      );
    });
  }
  const folder = site.folders[active];
  const items: (Project | Photo | Entry | School)[] =
    tab === "profile"
      ? []
      : tab === "gallery"
        ? folder?.photos || []
        : site[tab];
  function selectFolder(i: number) {
    choose(i);
    go(0);
  }
  function available(title: string, except = -1) {
    if (
      !title ||
      site.folders.some(
        (f, i) => i !== except && f.title.toLowerCase() === title.toLowerCase(),
      )
    ) {
      say("Choose a unique folder name.");
      return false;
    }
    return true;
  }
  function move(i: number, j: number) {
    [items[i], items[j]] = [items[j], items[i]];
    change();
  }
  return (
    <section className="editor">
      <datalist id="levels">
        {[
          "AS",
          "BA",
          "BS",
          "MA",
          "MS",
          "PhD",
          "Certificate",
          "Minor",
          "Certificate/Minor",
          "Advanced Certificate",
        ].map((level) => (
          <option key={level} value={level} />
        ))}
      </datalist>
      <div className="bar">
        <strong>Site editor</strong>
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              await request("logout");
              window.location.reload();
            })
          }
        >
          Sign out
        </button>
        <button
          className="primary"
          disabled={busy || !dirty}
          onClick={() =>
            run(async () => {
              const saved = await request("site", site);
              set(structuredClone(saved));
              published({ ...session, site: saved });
              mark(false);
              say("Published");
            })
          }
        >
          Publish changes
        </button>
        <span role="status">
          {busy
            ? message || "Working…"
            : message || (dirty ? "Unpublished changes" : "")}
        </span>
      </div>
      <fieldset disabled={busy}>
        <div className="row">
          {(["profile", ...Object.keys(templates)] as (Tab | "profile")[]).map(
            (t) => (
              <button
                className={tab === t ? "primary" : ""}
                onClick={() => select(t)}
                key={t}
              >
                {t}
              </button>
            ),
          )}
        </div>
        <p>
          Education and experience attachments become public when published.
          Other uploads get public URLs immediately.
        </p>
        {tab === "profile" ? (
          fields(site.profile)
        ) : (
          <>
            {tab !== "gallery" && (
              <button
                onClick={() => {
                  go(0);
                  items.unshift(structuredClone(templates[tab]));
                  change();
                }}
              >
                + Add item
              </button>
            )}
            {tab === "gallery" && (
              <section>
                <form
                  className="row folder-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const title = name.trim();
                    if (!available(title)) return;
                    site.folders.push({ title, photos: [] });
                    selectFolder(site.folders.length - 1);
                    rename("");
                    change();
                  }}
                >
                  <input
                    aria-label="New folder name"
                    placeholder="New folder name"
                    value={name}
                    onChange={(e) => rename(e.target.value)}
                  />
                  <button>Create folder</button>
                </form>
                {folder && (
                  <>
                    <div className="row folder-form">
                      <select
                        aria-label="Current folder"
                        value={active}
                        onChange={(e) => selectFolder(Number(e.target.value))}
                      >
                        {site.folders.map((f, i) => (
                          <option key={i} value={i}>
                            {f.title} ({f.photos.length})
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => {
                          const title = window
                            .prompt("Folder name", folder.title)
                            ?.trim();
                          if (title && available(title, active)) {
                            folder.title = title;
                            change();
                          }
                        }}
                      >
                        Rename
                      </button>
                      {!items.length && (
                        <button
                          onClick={() => {
                            site.folders.splice(active, 1);
                            selectFolder(0);
                            change();
                          }}
                        >
                          Remove empty folder
                        </button>
                      )}
                    </div>
                    <label>
                      Upload photos to {folder.title}
                      <input
                        type="file"
                        multiple
                        accept={images}
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          e.target.value = "";
                          run(async () => {
                            for (let i = 0; i < files.length; i++) {
                              const file = files[i];
                              say(
                                "Uploading " + (i + 1) + " / " + files.length,
                              );
                              const photo = await request(
                                "upload?gallery=1",
                                file,
                              );
                              folder.photos.push({
                                title: file.name.replace(/\.[^.]+$/, ""),

                                highlight: "",
                                photo,
                              });
                              change();
                            }
                          });
                        }}
                      />
                    </label>
                  </>
                )}
              </section>
            )}
            {tab === "gallery" && items.length > 24 && (
              <div className="row">
                <button disabled={!page} onClick={() => go(page - 1)}>
                  Previous
                </button>
                {page + 1} / {Math.ceil(items.length / 24)}
                <button
                  disabled={(page + 1) * 24 >= items.length}
                  onClick={() => go(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
            {items.map((item, i) =>
              tab === "gallery" && Math.floor(i / 24) !== page ? null : (
                <article key={tab + i}>
                  <div className="row">
                    {"photo" in item && item.photo && (
                      <>
                        <img
                          alt=""
                          loading="lazy"
                          width="84"
                          src={item.photo.replace(".webp", "-small.webp")}
                        />
                        {site.folders.length > 1 && (
                          <select
                            aria-label="Move photo to folder"
                            value={active}
                            onChange={(e) => {
                              site.folders[Number(e.target.value)].photos.push(
                                item,
                              );
                              items.splice(i, 1);
                              if (page && page * 24 >= items.length)
                                go(page - 1);
                              change();
                            }}
                          >
                            {site.folders.map((f, j) => (
                              <option key={j} value={j}>
                                {j === active ? f.title : "Move to " + f.title}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          aria-pressed={item.highlight === "yes"}
                          onClick={() =>
                            edit(item, "highlight", item.highlight ? "" : "yes")
                          }
                        >
                          {item.highlight ? "★ Featured" : "☆ Feature"}
                        </button>
                      </>
                    )}
                    <button
                      aria-label="Move up"
                      disabled={!i}
                      onClick={() => move(i, i - 1)}
                    >
                      ↑
                    </button>
                    <button
                      aria-label="Move down"
                      disabled={i === items.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      ↓
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm("Remove this item?")) {
                          items.splice(i, 1);
                          if (
                            tab === "gallery" &&
                            page &&
                            page * 24 >= items.length
                          )
                            go(page - 1);
                          change();
                        }
                      }}
                    >
                      Remove
                    </button>
                  </div>
                  <details>
                    <summary>{item.title || "New item"}</summary>
                    {"semesters" in item ? (
                      <SchoolEditor school={item} change={change} />
                    ) : "deliverables" in item ? (
                      <DeliverableEditor job={item} change={change} />
                    ) : (
                      fields(item)
                    )}
                    {"attachments" in item && (
                      <AttachmentEditor
                        items={item.attachments}
                        run={run}
                        change={change}
                      />
                    )}
                  </details>
                </article>
              ),
            )}
          </>
        )}
      </fieldset>
    </section>
  );
}
