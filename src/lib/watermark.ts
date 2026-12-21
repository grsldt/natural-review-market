// Derived images are generated in the browser. Shared source files are never overwritten.
export const WATERMARK_TEXT = "Onikaze";
const cache = new Map<string, Promise<string>>();
const CACHE_LIMIT = 48;

export function watermarkDimensions(width: number, height: number, maxSide = 1600) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error("Invalid photo dimensions");
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function drawWatermark(context: CanvasRenderingContext2D, width: number, height: number) {
  const fontSize = Math.max(12, Math.min(width * 0.14, height * 0.19));
  context.save();
  context.translate(width / 2, height / 2);
  context.rotate(-Math.PI / 10);
  context.font = `700 ${fontSize}px Arial, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.globalAlpha = 0.32;
  context.lineWidth = Math.max(1, fontSize / 36);
  context.strokeStyle = "#000000";
  context.fillStyle = "#ffffff";
  context.strokeText(WATERMARK_TEXT, 0, 0, width * 0.8);
  context.fillText(WATERMARK_TEXT, 0, 0, width * 0.8);
  context.restore();
}

function loadPhoto(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timeout = setTimeout(() => { image.src = ""; reject(new Error("Photo loading timed out")); }, 30_000);
    image.crossOrigin = "anonymous";
    image.onload = () => { clearTimeout(timeout); resolve(image); };
    image.onerror = () => { clearTimeout(timeout); reject(new Error("Could not load photo for watermark")); };
    image.src = src;
  });
}

export function watermarkedPhoto(src: string, loaded?: HTMLImageElement, maxSide = 1600): Promise<string> {
  const key = `${maxSide}:${src}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const job = (async () => {
    const image = loaded?.naturalWidth ? loaded : await loadPhoto(src);
    const canvas = document.createElement("canvas");
    const dimensions = watermarkDimensions(image.naturalWidth, image.naturalHeight, maxSide);
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Photo processing is unavailable");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    drawWatermark(context, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.92);
  })();
  cache.set(key, job);
  if (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  void job.catch(() => { cache.delete(key); });
  return job;
}

export function photoBytes(dataUrl: string): Uint8Array {
  const encoded = dataUrl.split(",")[1];
  if (!encoded) throw new Error("Invalid watermarked photo");
  return Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
}