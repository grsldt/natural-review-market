import { useCallback, useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { watermarkedPhoto } from "@/lib/watermark";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "crossOrigin"> & { src: string };

export function WatermarkedImage({ src, onLoad, onError, style, ...props }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [marked, setMarked] = useState<{ source: string; url: string } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const sourceRef = useRef(src);
  const mounted = useRef(false);
  const output = marked?.source === src ? marked.url : null;
  const process = useCallback((image: HTMLImageElement) => {
    if (image.getAttribute("data-watermarked") === "true" || !image.naturalWidth) return;
    void watermarkedPhoto(src, image).then((url) => {
      if (mounted.current && sourceRef.current === src) setMarked({ source: src, url });
    }).catch(() => { if (mounted.current && sourceRef.current === src) setFailed(src); });
  }, [src]);
  useEffect(() => {
    mounted.current = true;
    sourceRef.current = src;
    if (ref.current?.complete) process(ref.current);
    return () => { mounted.current = false; };
  }, [src, process]);
  // Show only the rasterised copy, so "Save image" saves the watermark too.
  // The original URL remains in SSR for discovery; no shared storage writes occur.
  return <img {...props} ref={ref} src={output ?? src} crossOrigin="anonymous" data-watermarked={output ? "true" : "false"} data-watermark-error={failed === src ? "true" : undefined} style={{ ...style, opacity: output ? style?.opacity ?? 1 : 0 }} onLoad={(event) => { process(event.currentTarget); onLoad?.(event); }} onError={(event) => { setFailed(src); onError?.(event); }} />;
}