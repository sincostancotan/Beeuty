"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import MagneticButton from "@/components/MagneticButton";

// Annotations sit on fractions of the photo (3:2). The ingredient list is an example, not the product in the stock photo.
type Pin = { k: "ok" | "bad"; label: string; px: number; py: number; dx: number; dy: number };
const PINS: Pin[] = [
  { k: "ok", label: "Niacinamide: lolos", px: 0.4, py: 0.43, dx: -120, dy: -74 },
  { k: "bad", label: "Parfum: alergen", px: 0.66, py: 0.5, dx: 40, dy: -96 },
  { k: "bad", label: "Linalool: alergen", px: 0.6, py: 0.68, dx: -100, dy: 78 },
];
const STAMP = { px: 0.72, py: 0.27 };
const DOCK = 0.8; // scan card scale once docked in the corner

type Geo = { pins: { x: number; y: number; len: number; ang: number; at: number }[]; stamp: { x: number; y: number } };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Scroll-driven hero. On wide screens with a mouse the section is tall and its stage sticks while the photo grows to full screen,
 *  a laser scans it, ingredient pins appear and the verdict stamps. Everywhere else (phones, reduced motion, no JS) it stays the static hero. */
export default function HeroStory({ children }: { children: ReactNode }) {
  const sec = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [geo, setGeo] = useState<Geo | null>(null);

  useEffect(() => {
    const mq = matchMedia("(min-width: 860px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const s = sec.current, st = stage.current;
    if (!on || !s || !st) return;
    let raf = 0, visible = true;

    const update = () => {
      raf = 0;
      if (!visible) return;
      const range = s.offsetHeight - st.clientHeight;
      const p = range > 0 ? clamp(-s.getBoundingClientRect().top / range) : 0;
      const e1 = ease(clamp(p / 0.45)), e2 = clamp((p - 0.42) / 0.36), e3 = ease(clamp((p - 0.74) / 0.2));
      s.style.setProperty("--e1", e1.toFixed(4));
      s.style.setProperty("--e2", e2.toFixed(4));
      s.style.setProperty("--e3", e3.toFixed(4));
      s.toggleAttribute("data-moved", e1 > 0.01);
      s.dataset.intro = e1 > 0.85 ? "off" : "on";
      s.dataset.final = e3 > 0.12 ? "1" : "0";
    };
    const request = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    // Natural (untransformed) rects are read once per layout change, never per scroll frame.
    const measure = () => {
      const photo = st.querySelector<HTMLElement>(".hero-photo");
      const card = st.querySelector<HTMLElement>(".hero-visual .scan");
      if (!photo) return;
      s.setAttribute("data-measure", "");
      const sr = st.getBoundingClientRect(), pr = photo.getBoundingClientRect(), cr = card?.getBoundingClientRect();
      s.removeAttribute("data-measure");
      const W = st.clientWidth, H = st.clientHeight;
      const x0 = pr.left - sr.left, y0 = pr.top - sr.top;
      const k = Math.max(W / pr.width, H / pr.height);
      const fw = pr.width * k, fh = pr.height * k, fl = (W - fw) / 2, ft = (H - fh) / 2;
      s.style.setProperty("--sx", (fl - x0).toFixed(1));
      s.style.setProperty("--sy", (ft - y0).toFixed(1));
      s.style.setProperty("--ss", k.toFixed(4));
      s.style.setProperty("--sh", String(H));
      if (cr) {
        s.style.setProperty("--dx", (W * 0.97 - cr.width * DOCK - (cr.left - sr.left)).toFixed(1));
        s.style.setProperty("--dy", (Math.max(H * 0.93 - cr.height * DOCK, 88) - (cr.top - sr.top)).toFixed(1));
      }
      setGeo({
        pins: PINS.map((p) => {
          const x = fl + p.px * fw, y = ft + p.py * fh;
          return { x, y, len: Math.hypot(p.dx, p.dy), ang: (Math.atan2(p.dy, p.dx) * 180) / Math.PI, at: clamp(y / H) };
        }),
        stamp: { x: fl + STAMP.px * fw, y: ft + STAMP.py * fh },
      });
      request();
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) request();
    }, { rootMargin: "200px" });
    io.observe(s);
    const ro = new ResizeObserver(measure);
    ro.observe(st);
    window.addEventListener("scroll", request, { passive: true });
    measure();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", request);
    };
  }, [on]);

  return (
    <section ref={sec} className="story" data-on={on ? "" : undefined} aria-labelledby="hero-title">
      <div ref={stage} className="stage">
        {children}
        {on && (
          <>
            <div className="story-laser" aria-hidden />
            {geo && (
              <div className="story-pins" aria-hidden>
                {PINS.map((p, i) => (
                  <div key={p.label} className={`pin ${p.k}`} style={{ left: geo.pins[i].x, top: geo.pins[i].y, ["--at" as string]: geo.pins[i].at.toFixed(3), ["--cdx" as string]: p.dx, ["--cdy" as string]: p.dy, ["--len" as string]: geo.pins[i].len.toFixed(1), ["--ang" as string]: `${geo.pins[i].ang.toFixed(1)}deg` }}>
                    <span className="line" />
                    <span className="dot" />
                    <span className="chip">{p.label}</span>
                  </div>
                ))}
                <div className="story-stamp" style={{ left: geo.stamp.x, top: geo.stamp.y }}>HINDARI</div>
                <p className="story-note">Ilustrasi: daftar bahan contoh, bukan produk di foto.</p>
              </div>
            )}
            <div className="story-final">
              <h2>Bahan bermasalah, ketahuan <span className="em">sebelum dibeli.</span></h2>
              <MagneticButton href="/profil">Mulai dari profil <span aria-hidden>→</span></MagneticButton>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
