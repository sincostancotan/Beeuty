"use client";
import { useEffect, useRef } from "react";

type Dot = { hx: number; hy: number; r: number; dx: number; dy: number; vx: number; vy: number; s: number };

const hex = (c: string) => {
  const m = c.trim().replace("#", "");
  const n = parseInt(m.length === 3 ? m.replace(/./g, "$&$&") : m.slice(0, 6), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;

/** Footer wordmark as a field of shaded dots: big spheres inside the letters, tiny ones around them.
 *  A mouse pushes the dots aside like a lens; a click or tap bursts them and they spring back. Drawn once and left still under reduced motion. */
export default function DotWordmark({ text = "Beeuty" }: { text?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots: Dot[] = [], W = 0, H = 0, gap = 8, raf = 0, seen = false, px = -1e5, py = -1e5;
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const K = 32 / 24; // sprite radius to sphere radius

    const paintSprite = () => {
      const cs = getComputedStyle(document.documentElement);
      const base = hex(cs.getPropertyValue("--accent"));
      const s = sprite.getContext("2d")!;
      s.clearRect(0, 0, 64, 64);
      const sh = s.createRadialGradient(35, 38, 4, 35, 38, 30); // soft contact shadow, down and right
      sh.addColorStop(0, "rgba(30,36,24,0.28)");
      sh.addColorStop(1, "rgba(30,36,24,0)");
      s.fillStyle = sh;
      s.beginPath();
      s.arc(35, 38, 30, 0, Math.PI * 2);
      s.fill();
      const g = s.createRadialGradient(24, 22, 2, 32, 32, 25);
      g.addColorStop(0, mix(base, [255, 255, 255], 0.62));
      g.addColorStop(0.45, mix(base, [255, 255, 255], 0.08));
      g.addColorStop(1, mix(base, [0, 0, 0], 0.38));
      s.fillStyle = g;
      s.beginPath();
      s.arc(32, 32, 24, 0, Math.PI * 2);
      s.fill();
    };

    const layout = async () => {
      await document.fonts.ready;
      W = cv.clientWidth;
      H = cv.clientHeight;
      if (!W || !H) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Sample the word from an offscreen canvas at one grid point per cell.
      const off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-display") || "sans-serif";
      let size = H * 1.18;
      o.font = `700 ${size}px ${fam}`;
      size *= Math.min(1, (W * 0.94) / o.measureText(text).width);
      o.font = `700 ${size}px ${fam}`;
      o.textAlign = "center";
      o.textBaseline = "alphabetic";
      o.fillText(text, W / 2, H * 0.86);
      const px_ = o.getImageData(0, 0, W, H).data;
      gap = Math.max(7, W / 104);
      dots = [];
      for (let y = gap / 2; y < H; y += gap) {
        for (let x = gap / 2; x < W; x += gap) {
          const a = px_[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] / 255;
          dots.push({ hx: x, hy: y, r: gap * (0.07 + 0.4 * a), dx: 0, dy: 0, vx: 0, vy: 0, s: 1 });
        }
      }
      paintSprite();
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (const d of dots) {
        const r = d.r * d.s;
        if (r < 0.35) continue;
        ctx.drawImage(sprite, d.hx + d.dx - r * K, d.hy + d.dy - r * K, 2 * r * K, 2 * r * K);
      }
    };

    const tick = () => {
      raf = 0;
      const R = gap * 9;
      let moving = false;
      for (const d of dots) {
        const ex = d.hx - px, ey = d.hy - py, dist = Math.hypot(ex, ey);
        let tx = 0, ty = 0, ts = 1;
        if (dist < R) {
          const f = (1 - dist / R) ** 2;
          tx = (ex / (dist || 1)) * f * gap * 2.4;
          ty = (ey / (dist || 1)) * f * gap * 2.4;
          ts = 1 + f * 0.7;
        }
        d.vx = (d.vx + (tx - d.dx) * 0.14) * 0.8;
        d.vy = (d.vy + (ty - d.dy) * 0.14) * 0.8;
        d.dx += d.vx;
        d.dy += d.vy;
        d.s += (ts - d.s) * 0.2;
        if (Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(d.dx - tx) + Math.abs(d.s - ts) > 0.03) moving = true;
      }
      draw();
      if (moving && seen) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf && seen && !still) raf = requestAnimationFrame(tick);
    };

    const local = (e: PointerEvent) => {
      const b = cv.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      [px, py] = local(e);
      wake();
    };
    const leave = () => {
      px = py = -1e5;
      wake();
    };
    const burst = (e: PointerEvent) => {
      const [cx, cy] = local(e);
      const R = gap * 16;
      for (const d of dots) {
        const ex = d.hx - cx, ey = d.hy - cy, dist = Math.hypot(ex, ey) || 1;
        if (dist < R) {
          const f = (1 - dist / R) * gap * 2.2;
          d.vx += (ex / dist) * f;
          d.vy += (ey / dist) * f;
        }
      }
      wake();
    };

    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) wake();
    });
    const ro = new ResizeObserver(() => void layout());
    const mo = new MutationObserver(() => {
      paintSprite();
      draw();
    });
    io.observe(cv);
    ro.observe(cv);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    if (!still) {
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerleave", leave);
      cv.addEventListener("pointerdown", burst);
    }
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerleave", leave);
      cv.removeEventListener("pointerdown", burst);
    };
  }, [text]);
  return <canvas ref={ref} className="dotmark" aria-hidden />;
}
