"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HERO_PHOTO } from "@/lib/heroPhoto";

/** Photo frame with the scan card overlapping its lower edge. The visual tilts toward a mouse pointer and a soft glare follows it.
 *  If the photo cannot load, the frame disappears and the SVG scene in HeroArt shows instead. */
export default function HeroPhoto({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"loading" | "ok" | "fail">("loading");
  const img = useRef<HTMLImageElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // the image may finish loading before React attaches onLoad
    const el = img.current;
    if (el?.complete) setState(el.naturalWidth > 0 ? "ok" : "fail");
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el || !matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--ry", ((x - 0.5) * 12).toFixed(2));
        el.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2));
        el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
        el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
      });
    };
    const leave = () => {
      cancelAnimationFrame(raf);
      el.style.setProperty("--rx", "0");
      el.style.setProperty("--ry", "0");
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div className="hero-visual" data-state={state} ref={box}>
      <div className="tilt">
        <div className="hero-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={img}
            src={HERO_PHOTO.src}
            srcSet={HERO_PHOTO.srcSet}
            sizes="(min-width: 860px) 1800px, 90vw"
            alt={HERO_PHOTO.alt}
            width={1800}
            height={1200}
            fetchPriority="high"
            onLoad={() => setState("ok")}
            onError={() => setState("fail")}
          />
          <div className="glare" aria-hidden />
        </div>
        {children}
      </div>
    </div>
  );
}
