/**
 * Client-side downscale + re-encode for user-provided piece images before they
 * are sent inline (as a data URL) to the generation API. Camera photos are large
 * (5–12MB → ~7–16MB base64) and would exceed the serverless request-body limit;
 * this shrinks them to a small JPEG and normalizes the format (e.g. iOS HEIC,
 * odd camera mime types the browser can still decode). Falls back to the raw
 * data URL if the browser can't decode/encode, so it never regresses.
 */

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/** Decode a file to a drawable bitmap; prefers createImageBitmap, falls back to <img>. */
async function decode(file: File): Promise<ImageBitmap | HTMLImageElement | null> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file);
    } catch {
      /* fall through to <img> */
    }
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export interface DownscaleOptions {
  /** Longest side, in px, after scaling. */
  maxDim?: number;
  /** JPEG quality 0–1. */
  quality?: number;
}

/**
 * Return a downscaled JPEG data URL for `file`. Scales so the longest side is
 * ≤ maxDim (never upscales). Fills white first so transparent PNGs don't go
 * black. On any failure, returns the untouched original as a data URL.
 */
export async function downscaleToDataUrl(
  file: File,
  { maxDim = 1600, quality = 0.85 }: DownscaleOptions = {},
): Promise<string> {
  try {
    const src = await decode(file);
    if (!src) return readAsDataURL(file);

    const w = "naturalWidth" in src ? src.naturalWidth : src.width;
    const h = "naturalHeight" in src ? src.naturalHeight : src.height;
    if (!w || !h) return readAsDataURL(file);

    const scale = Math.min(1, maxDim / Math.max(w, h));
    const tw = Math.max(1, Math.round(w * scale));
    const th = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement("canvas");
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext("2d");
    if (!ctx) return readAsDataURL(file);
    ctx.fillStyle = "#ffffff"; // transparent → white, not black
    ctx.fillRect(0, 0, tw, th);
    ctx.drawImage(src as CanvasImageSource, 0, 0, tw, th);
    if ("close" in src && typeof src.close === "function") src.close();

    const out = canvas.toDataURL("image/jpeg", quality);
    // Guard against a degenerate encode (some browsers return "data:," on failure).
    return out && out.length > 32 ? out : readAsDataURL(file);
  } catch {
    return readAsDataURL(file);
  }
}
