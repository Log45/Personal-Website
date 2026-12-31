import { useState, useEffect, useRef } from "react";
import Cropper from "react-easy-crop";
import fallback from "./assets/headshot.jpeg";
import { request } from "./model";

export default function PortraitEditor({
  value,
  update,
}: {
  value: string;
  update: (url: string) => void;
}) {
  const [source, show] = useState("");
  const [crop, move] = useState({ x: 0, y: 0 });
  const [zoom, scale] = useState(1);
  const [ready, setReady] = useState(false);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const [error, warn] = useState("");
  const [saving, lock] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!source) return;
    dialog.current?.showModal();
    return () => {
      if (source.startsWith("blob:")) URL.revokeObjectURL(source);
    };
  }, [source]);
  function reset() {
    move({ x: 0, y: 0 });
    scale(1);
  }
  function open(url: string) {
    reset();
    warn("");
    setReady(false);
    show(url);
  }
  function prepareBackdrop() {
    const image = frame.current?.querySelector("img");
    const canvas = backdrop.current;
    const ctx = canvas?.getContext("2d");
    if (!image || !canvas || !ctx) return;
    const edge = Math.min(image.naturalWidth, image.naturalHeight);
    // Overscan keeps the blurred edges opaque.
    ctx.filter = "blur(14px)";
    ctx.drawImage(
      image,
      (image.naturalWidth - edge) / 2,
      (image.naturalHeight - edge) / 2,
      edge,
      edge,
      -48,
      -48,
      352,
      352,
    );
    setReady(true);
  }
  async function save() {
    const image = frame.current?.querySelector("img");
    const background = backdrop.current;
    const circle = frame.current
      ?.querySelector(".portrait-circle")
      ?.getBoundingClientRect();
    if (!image || !circle?.width || !background || !ready) return;
    const bounds = image.getBoundingClientRect();
    const frameBounds = background.getBoundingClientRect();
    lock(true);
    try {
      const canvas = document.createElement("canvas");
      const size = 1024;
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw Error();
      ctx.imageSmoothingQuality = "high";
      // Map the preview layers into the visible circle, including negative offsets.
      const ratio = size / circle.width;
      const draw = (
        layer: HTMLCanvasElement | HTMLImageElement,
        rect: DOMRect,
      ) => {
        ctx.drawImage(
          layer,
          (rect.left - circle.left) * ratio,
          (rect.top - circle.top) * ratio,
          rect.width * ratio,
          rect.height * ratio,
        );
      };
      draw(background, frameBounds);
      draw(image, bounds);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.94),
      );
      if (!blob) throw Error();
      update(
        await request(
          "upload",
          new File([blob], "portrait", { type: blob.type }),
        ),
      );
      dialog.current?.close();
    } catch {
      warn("Could not save this crop. Check your connection and try again.");
    } finally {
      lock(false);
    }
  }
  return (
    <section>
      <label>
        Portrait
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) open(URL.createObjectURL(file));
          }}
        />
      </label>
      <div className="row">
        <img
          className="avatar"
          src={value || fallback}
          alt="Portrait preview"
        />
        <button onClick={() => open(value || fallback)}>Adjust portrait</button>
      </div>
      <dialog
        className="cropper"
        ref={dialog}
        aria-label="Adjust portrait"
        onCancel={(e) => {
          if (saving) e.preventDefault();
        }}
        onClose={() => show("")}
      >
        <h2>Adjust portrait</h2>
        <p>
          Drag freely to center your face. Zoom out for more space around your
          hair and collar.
        </p>
        <div ref={frame} className="crop-frame">
          <canvas ref={backdrop} width={256} height={256} aria-hidden="true" />
          {source && (
            <Cropper
              image={source}
              crop={crop}
              zoom={zoom}
              minZoom={0.4}
              maxZoom={5}
              classes={{ cropAreaClassName: "portrait-circle" }}
              restrictPosition={false}
              onMediaLoaded={prepareBackdrop}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={move}
              onZoomChange={scale}

              mediaProps={{
                onError: () => warn("Choose a valid JPEG, PNG or WebP image."),
              }}
            />
          )}
        </div>
        <label>
          Zoom · {Math.round(zoom * 100)}%
          <input
            type="range"
            min={0.4}
            max={5}
            step={0.01}
            value={zoom}
            onChange={(e) => scale(Number(e.target.value))}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button disabled={saving} onClick={reset}>
            Reset
          </button>
          <button disabled={saving} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            className="primary"
            disabled={saving || !ready}
            onClick={save}
          >
            {saving ? "Saving…" : "Use photo"}
          </button>
        </div>
      </dialog>
    </section>
  );
}
