import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { photoRetrySrc } from "@/lib/photo-src";
import { renewPhotoPass } from "@/lib/photo-pass";
import { CourtViewCard } from "@/components/CourtViewCard";

type Props = Omit<ComponentProps<"img">, "onError"> & {
  /** Player id; picks the fixed court drawing if the photo cannot load. */
  seed?: string | null;
  /** Shown instead of the court drawing when the photo cannot load (small avatars). */
  fallback?: ReactNode;
};

// Each new source gets its own bounded retry lifecycle, including cleanup
// when a card closes or the player changes their photo.
export function PlayerPhoto(props: Props) {
  return <RetryingPhoto key={props.src} {...props} />;
}

function RetryingPhoto({ src, alt, seed, fallback, ...props }: Props) {
  const [current, setCurrent] = useState(src);
  const [failed, setFailed] = useState(false);
  const attempts = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; clearTimeout(timer.current); };
  }, []);

  if (failed || !current) {
    if (fallback !== undefined) return <>{fallback}</>;
    return <CourtViewCard role="img" seed={seed ?? alt} name={alt} className={props.className ?? ""} />;
  }

  return <img {...props} src={current} alt={alt} onError={() => {
    const attempt = ++attempts.current;
    if (typeof src !== "string" || !photoRetrySrc(src, attempt)) { setFailed(true); return; }
    clearTimeout(timer.current);
    const started = Date.now();
    // A photo refused for want of a viewing pass gets a new pass before the retry.
    void renewPhotoPass().then(() => {
      if (gone.current) return;
      const retry = photoRetrySrc(src, attempt);
      if (!retry) { setFailed(true); return; }
      timer.current = setTimeout(() => setCurrent(retry), Math.max(0, attempt * 500 - (Date.now() - started)));
    });
  }} />;
}