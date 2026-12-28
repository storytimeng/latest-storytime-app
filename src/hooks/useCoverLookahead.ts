import { coverWindow } from "@/lib/coverWindow";
import { useEffect, useRef, useState } from "react";

// A shelf can have hundreds of children. Measure two, then use its fixed stride.
export function useCoverLookahead(count: number, loadMore?: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const [until, setUntil] = useState(0);
  const requested = useRef(-1);
  useEffect(() => {
    const viewport = ref.current;
    if (!viewport || !count) {
      requested.current = -1;
      return;
    }
    let frame = 0,
      near = false;
    const measure = () => {
      frame = 0;
      if (!near) return;
      const row = viewport.querySelector("[data-cover-row]") ?? viewport;
      const first = row.children[0] as HTMLElement | undefined;
      const second = row.children[1] as HTMLElement | undefined;
      if (!first?.offsetWidth || !viewport.clientWidth) return;
      const stride = second
        ? second.offsetLeft - first.offsetLeft
        : first.offsetWidth;
      if (stride <= 0) return;
      const target = coverWindow(
        viewport.scrollLeft,
        viewport.clientWidth,
        stride,
      );
      setUntil(Math.min(target, count));
      if (loadMore && target >= count && requested.current !== count) {
        requested.current = count;
        loadMore();
      }
    };
    const schedule = () => {
      if (near && !frame) frame = requestAnimationFrame(measure);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        schedule();
      },
      { rootMargin: "400px 0px" },
    );
    const resize = new ResizeObserver(schedule);
    observer.observe(viewport);
    resize.observe(viewport);
    viewport.addEventListener("scroll", schedule, { passive: true });
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      viewport.removeEventListener("scroll", schedule);
    };
  }, [count, loadMore]);
  return { ref, until };
}
