import { Attachment, Entry, request } from "./model";
import { FileText, ArrowUpRight } from "lucide-react";

function Controls<T>({
  items,
  index,
  change,
}: {
  items: T[];
  index: number;
  change: () => void;
}) {
  function move(to: number) {
    [items[to], items[index]] = [items[index], items[to]];
    change();
  }
  return (
    <div className="row">
      <button disabled={!index} onClick={() => move(index - 1)}>
        ↑ Up
      </button>
      <button
        disabled={index === items.length - 1}
        onClick={() => move(index + 1)}
      >
        ↓ Down
      </button>
      <button
        onClick={() => {
          if (window.confirm("Remove this item?")) {
            items.splice(index, 1);
            change();
          }
        }}
      >
        Remove
      </button>
    </div>
  );
}
export function DeliverableEditor({
  job,
  change,
}: {
  job: Entry;
  change: () => void;
}) {
  return (
    <section className="school-edit">
      {(["title", "organization", "dates", "description"] as const).map(
        (key) => (
          <label key={key}>
            {key}
            {key === "description" ? (
              <textarea
                rows={5}
                value={job[key]}
                onChange={(e) => {
                  job[key] = e.target.value;
                  change();
                }}
              />
            ) : (
              <input
                value={job[key]}
                onChange={(e) => {
                  job[key] = e.target.value;
                  change();
                }}
              />
            )}
          </label>
        ),
      )}
      <h3>Deliverables</h3>
      {job.deliverables.map((d, i) => (
        <div key={i} className="study-card">
          <label>
            Deliverable title
            <input
              value={d.title}
              onChange={(e) => {
                d.title = e.target.value;
                change();
              }}
            />
          </label>
          <label>
            Details (optional)
            <textarea
              rows={3}
              value={d.description}
              onChange={(e) => {
                d.description = e.target.value;
                change();
              }}
            />
          </label>
          <Controls items={job.deliverables} index={i} change={change} />
        </div>
      ))}
      <button
        onClick={() => {
          job.deliverables.push({ title: "", description: "" });
          change();
        }}
      >
        + Add deliverable
      </button>
    </section>
  );
}
export function AttachmentEditor({
  items,
  change,
  run,
}: {
  items: Attachment[];
  change: () => void;
  run: (fn: () => Promise<void>) => Promise<void>;
}) {
  return (
    <section className="school-edit">
      <h3>Attachments</h3>
      <p>
        Anyone can view or save published files. Redact student IDs, addresses
        and other private details before uploading.
      </p>
      <label>
        Attach PDFs, images or videos · 64 MiB each
        <input
          type="file"
          multiple
          accept="application/pdf,image/jpeg,image/png,image/webp,video/mp4,video/webm"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            run(async () => {
              for (const file of files) {
                const name = await request("upload?attachment=1", file);
                items.push({
                  file: name,
                  label: file.name.replace(/\.[^.]+$/, "") || "Document",
                });
                change();
              }
            });
          }}
        />
      </label>
      {items.map((a, i) => (
        <div key={a.file} className="study-card">
          <label>
            Attachment label
            <input
              value={a.label}
              onChange={(e) => {
                a.label = e.target.value;
                change();
              }}
            />
          </label>
          <a href={"/api/files/" + a.file} target="_blank" rel="noreferrer">
            Preview {a.file.split(".").pop()?.toUpperCase()} ↗
          </a>
          <Controls items={items} index={i} change={change} />
        </div>
      ))}
    </section>
  );
}
export function Attachments({ items }: { items: Attachment[] }) {
  if (!items.length) return null;
  return (
    <section className="attachments">
      <h3>Attachments</h3>
      <div className="study-grid">
        {items.map((a) => {
          const url = "/api/files/" + a.file;
          const video = /\.(mp4|webm)$/.test(url);
          const pdf = url.endsWith(".pdf");
          return (
            <div key={a.file} className="study-card">
              {video && (
                <video
                  aria-label={a.label}
                  controls
                  playsInline
                  preload="metadata"
                  src={url}
                />
              )}
              <a href={url} target="_blank" rel="noreferrer">
                {pdf ? (
                  <FileText />
                ) : (
                  !video && <img loading="lazy" src={url} alt="" />
                )}
                <span>
                  {a.label}
                  {pdf && " (PDF)"}
                </span>
                <ArrowUpRight size={18} />
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
