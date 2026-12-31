import { useRef, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
} from "lucide-react";
import { Photo, Site } from "./model";
export default function Gallery({
  folders,
  home = false,
}: {
  folders: Site["folders"];
  home?: boolean;
}) {
  const visible = folders.filter((f) => f.photos.length);
  if (!visible.length) return home ? null : <p>No photos published yet.</p>;
  if (home) {
    const all = visible.flatMap((f) =>
      f.photos.map((p) => ({ ...p, folder: f.title })),
    );
    const featured = all.filter((p) => p.highlight === "yes");
    return <PhotoRow list={featured.length ? featured : all.slice(0, 6)} />;
  }
  return (
    <>
      <h1>
        Gallery<b>.</b>
      </h1>
      {visible.map((f) => (
        <PhotoRow key={f.title} title={f.title} list={f.photos} />
      ))}
    </>
  );
}
function PhotoRow({
  title,
  list,
}: {
  title?: string;
  list: (Photo & { folder?: string })[];
}) {
  const home = !title;
  const [expanded, expand] = useState(false);
  const [hidden, hide] = useState(false);
  const [index, select] = useState<number | null>(null);
  const [playing, play] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hover, pause] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  function scroll(direction: number) {
    const el = strip.current;
    if (!el || !el.firstElementChild) return;
    const end = el.scrollWidth - el.clientWidth;
    const step = el.firstElementChild.clientWidth + 16;
    el.scrollLeft =
      direction > 0 && el.scrollLeft >= end - 2
        ? 0
        : direction < 0 && el.scrollLeft < 2
          ? end
          : el.scrollLeft + direction * step;
  }
  useEffect(() => {
    if (!home || !playing || hover || index !== null) return;
    const timer = setInterval(() => scroll(1), 4500);
    return () => clearInterval(timer);
  }, [playing, home, hover, index]);
  const current = index === null ? null : list[index];
  function move(by: number) {
    if (index !== null) select((index + by + list.length) % list.length);
  }

  return (
    <section className={home ? "photos" : "album"} aria-label={title}>
      {home ? (
        <div className="heading">
          <h2>Photo highlights</h2>
          <Link to="/gallery">
            Full gallery <ArrowRight size={17} />
          </Link>
        </div>
      ) : (
        <div className="album-head">
          <h2>
            <button aria-expanded={!hidden} onClick={() => hide(!hidden)}>
              <ChevronRight />
              {title}
            </button>
          </h2>
          {!hidden && (
            <div className="row">
              {!expanded && list.length > 1 && (
                <>
                  <button
                    aria-label="Previous photos"
                    onClick={() => scroll(-1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button aria-label="Next photos" onClick={() => scroll(1)}>
                    <ChevronRight />
                  </button>
                </>
              )}
              <button onClick={() => expand(!expanded)}>
                {expanded ? "Show row" : "View all (" + list.length + ")"}
              </button>
              <button onClick={() => hide(true)}>Hide</button>
            </div>
          )}
        </div>
      )}
      {!hidden && (
        <div
          ref={strip}
          className={expanded ? "grid" : "strip"}
          onMouseEnter={() => pause(true)}
          onMouseLeave={() => pause(false)}
          onFocus={() => play(false)}
          onTouchStart={() => play(false)}
        >
          {list.map((p, i) => (
            <button
              key={p.photo}
              className="shot"
              onClick={() => {
                select(i);
                modal.current?.showModal();
              }}
            >
              <img
                src={p.photo.replace(".webp", "-small.webp")}
                loading="lazy"
                alt={p.title}
              />
              <span>
                {p.title}
                {p.folder && " · " + p.folder}
              </span>
            </button>
          ))}
        </div>
      )}
      {home && list.length > 1 && (
        <div className="row controls">
          <button
            aria-label="Previous highlights"
            onClick={() => {
              play(false);
              scroll(-1);
            }}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label={playing ? "Pause slideshow" : "Play slideshow"}
            onClick={() => play(!playing)}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <button
            aria-label="Next highlights"
            onClick={() => {
              play(false);
              scroll(1);
            }}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <dialog
        className="viewer"
        ref={modal}
        aria-label="Photo viewer"
        onClose={() => select(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
      >
        <button
          className="close"
          aria-label="Close photo"
          onClick={() => modal.current?.close()}
        >
          <X />
        </button>
        {current && (
          <>
            <img key={current.photo} alt={current.title} src={current.photo} />
            <div className="row">
              <button aria-label="Previous photo" onClick={() => move(-1)}>
                <ChevronLeft />
              </button>
              <button aria-label="Next photo" onClick={() => move(1)}>
                <ChevronRight />
              </button>
              <strong>{current.title}</strong>
              {current.folder || title}
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
