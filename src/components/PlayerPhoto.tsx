import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { hasPhotoPass, isProxiedPhoto, onPhotoRetry, photoRetrySrc, photoRoundSrc, withCurrentPass } from "@/lib/photo-src";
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
  const proxied = isProxiedPhoto(src);
  // A protected photo is only asked for once the viewing pass is ready;
  // without it the request is sure to be refused.
  const [current, setCurrent] = useState<string | undefined>(() =>
    proxied ? (hasPhotoPass() ? withCurrentPass(src) : undefined) : src);
  const [failed, setFailed] = useState(false);
  const [waiting, setWaiting] = useState(() => proxied && !hasPhotoPass());
  // Between a refused try and the next one the picture is hidden, so the phone
  // never draws its own "broken picture" mark on a player's card.
  const [retrying, setRetrying] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const attempts = useRef(0);
  const round = useRef(0);
  const failedRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const gone = useRef(false);
  const shown = useRef(current);
  shown.current = current;

  useEffect(() => {
    gone.current = false;
    if (!proxied) return () => { gone.current = true; clearTimeout(timer.current); };
    const freshRound = () => {
      if (gone.current || !hasPhotoPass()) return;
      // Only photos still waiting or already given up start again.
      if (!failedRef.current && shown.current !== undefined) return;
      round.current += 1;
      attempts.current = 0;
      failedRef.current = false;
      setFailed(false);
      setWaiting(false);
      setRetrying(false);
      setCurrent(photoRoundSrc(src, round.current));
    };
    const stop = onPhotoRetry(freshRound);
    if (!hasPhotoPass()) {
      void renewPhotoPass().then(() => {
        if (gone.current) return;
        if (hasPhotoPass()) { setWaiting(false); setCurrent((c) => c ?? withCurrentPass(src)); }
        else { setWaiting(false); failedRef.current = true; setFailed(true); }
      });
    }
    return () => { gone.current = true; stop(); clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, proxied]);

  const onError = () => {
    const attempt = ++attempts.current;
    const giveUp = () => { failedRef.current = true; setRetrying(false); setFailed(true); };
    if (typeof src !== "string" || !photoRetrySrc(src, attempt, round.current)) { giveUp(); return; }
    setRetrying(true);
    clearTimeout(timer.current);
    const started = Date.now();
    // A photo refused for want of a viewing pass gets a new pass before the retry.
    void renewPhotoPass().then(() => {
      if (gone.current) return;
      const retry = photoRetrySrc(src, attempt, round.current);
      if (!retry) { giveUp(); return; }
      timer.current = setTimeout(() => { setRetrying(false); setCurrent(retry); }, Math.max(0, attempt * 800 - (Date.now() - started)));
    });
  };

  // A picture that failed before the page could listen for it reports no error
  // later, so check once it is on screen.
  useEffect(() => {
    const img = imgRef.current;
    if (img && props.loading !== "lazy" && img.complete && img.naturalWidth === 0 && img.getAttribute("src")) onError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  if (waiting || retrying) {
    // Quiet blank tile of the same size while the pass or the next try arrives.
    return <span aria-hidden className={`${props.className ?? ""} block bg-[var(--ink)]/5`} />;
  }

  if (failed || !current) {
    if (fallback !== undefined) return <>{fallback}</>;
    return <CourtViewCard role="img" seed={seed ?? alt} name={alt} className={props.className ?? ""} />;
  }

  return <img {...props} ref={imgRef} src={current} alt={alt} onError={onError} />;
}
