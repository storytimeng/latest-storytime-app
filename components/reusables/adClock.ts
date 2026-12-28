// Rotation accumulates visible time. A view requires one uninterrupted second.
export function observeAd(
  el: HTMLElement,
  seconds: number | undefined,
  endsAt: number,
  onView: () => void,
  next: () => void,
) {
  let measured = false,
    inView = false,
    elapsed = 0,
    started: number | undefined;
  let rotation: number | undefined, measurement: number | undefined;
  const pause = () => {
    clearTimeout(measurement);
    clearTimeout(rotation);
    if (started !== undefined) elapsed += performance.now() - started;
    started = undefined;
  };
  const update = () => {
    pause();
    if (!inView || document.hidden) return;
    if (!measured) {
      measurement = window.setTimeout(() => {
        if (document.hidden || !inView || measured || Date.now() >= endsAt)
          return;
        measured = true;
        onView();
      }, 1000);
    }
    if (!seconds || elapsed >= seconds * 1000) return;
    started = performance.now();
    rotation = window.setTimeout(
      () => {
        pause();
        elapsed = seconds * 1000;
        next();
      },
      seconds * 1000 - elapsed,
    );
  };
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.5;
      update();
    },
    { threshold: 0.5 },
  );
  observer.observe(el);
  const expiry = endsAt - Date.now();
  const end =
    expiry < 2147483647
      ? window.setTimeout(next, Math.max(0, expiry))
      : undefined;
  document.addEventListener("visibilitychange", update);
  return () => {
    pause();
    observer.disconnect();
    clearTimeout(end);
    document.removeEventListener("visibilitychange", update);
  };
}
