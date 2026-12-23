"use client";
import { type RefObject, useEffect, useState } from "react";

const WIDE = "(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

/** Sticky scroll stage. On wide screens with a mouse and motion allowed, writes the scroll progress through the section (0..1) to --p.
 *  Returns whether the stage is on, so phones and reduced motion get the plain, static layout. */
export function useStage(ref: RefObject<HTMLElement | null>, query = WIDE) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const mq = matchMedia(query);
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [query]);
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    let raf = 0;
    const frame = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--p", Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))).toFixed(4));
    };
    const req = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    frame();
    addEventListener("scroll", req, { passive: true });
    addEventListener("resize", req);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", req);
      removeEventListener("resize", req);
      el.style.removeProperty("--p");
    };
  }, [on, ref]);
  return on;
}
