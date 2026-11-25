"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HERO_PHOTO } from "@/lib/heroPhoto";

/** Photo frame with the scan card overlapping its lower edge. If the photo cannot load, the frame disappears and the SVG scene in HeroArt shows instead. */
export default function HeroPhoto({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"loading" | "ok" | "fail">("loading");
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // the image may finish loading before React attaches onLoad
    const el = img.current;
    if (el?.complete) setState(el.naturalWidth > 0 ? "ok" : "fail");
  }, []);
  return (
    <div className="hero-visual" data-state={state}>
      <div className="hero-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={img}
          src={HERO_PHOTO.src}
          srcSet={HERO_PHOTO.srcSet}
          sizes="(min-width: 860px) 28rem, 90vw"
          alt={HERO_PHOTO.alt}
          width={1000}
          height={667}
          fetchPriority="high"
          onLoad={() => setState("ok")}
          onError={() => setState("fail")}
        />
      </div>
      {children}
    </div>
  );
}
