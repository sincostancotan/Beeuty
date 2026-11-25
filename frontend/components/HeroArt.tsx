"use client";
import { useEffect, useRef } from "react";

const LEAVES = [
  { x: 392, y: 336, r: -58, s: 1.0, c: "a-leaf1" }, { x: 404, y: 280, r: 34, s: 0.9, c: "a-leaf2" },
  { x: 424, y: 232, r: -48, s: 0.8, c: "a-leaf3" }, { x: 436, y: 188, r: 28, s: 0.7, c: "a-leaf1" },
  { x: 366, y: 396, r: 46, s: 1.0, c: "a-leaf3" }, { x: 350, y: 452, r: -36, s: 0.95, c: "a-leaf2" },
];
const BLOOMS: [number, number, number][] = [[462, 222, 6], [474, 236, 4], [452, 240, 5], [488, 208, 4], [468, 198, 5], [498, 226, 3], [446, 206, 3], [480, 252, 4]];

/** Layered botanical scene. Each <g data-depth> drifts with the pointer; the page sets --px/--py on .hero. */
export default function HeroArt() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const hero = ref.current?.closest<HTMLElement>(".hero");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!hero || calm.matches) return;
    let raf = 0;
    const set = (px: number, py: number) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        hero.style.setProperty("--px", px.toFixed(3));
        hero.style.setProperty("--py", py.toFixed(3));
      });
    };
    const onMove = (e: PointerEvent) => {
      const b = hero.getBoundingClientRect();
      set(((e.clientX - b.left) / b.width - 0.5) * 2, ((e.clientY - b.top) / b.height - 0.5) * 2);
    };
    const onScroll = () => set(0, Math.max(-1, Math.min(1, (hero.getBoundingClientRect().top - 72) / 300)));
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (fine) window.addEventListener("pointermove", onMove, { passive: true });
    else window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="hero-art" ref={ref} aria-hidden>
      <svg viewBox="0 0 560 600" xmlns="http://www.w3.org/2000/svg" role="presentation">
        <defs>
          <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--art-glass-1)" /><stop offset="1" stopColor="var(--art-glass-2)" /></linearGradient>
          <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--art-stone-1)" /><stop offset="1" stopColor="var(--art-stone-2)" /></linearGradient>
        </defs>
        <g data-depth style={{ ["--d" as string]: 6 }}>
          <path className="a-blob1" d="M60 330C40 200 150 90 290 100c130 10 230 90 236 220 6 130-110 230-250 232C150 554 80 460 60 330Z" />
          <path className="a-blob2" d="M250 40c90-20 200 20 250 110 30 56 20 120-30 150-70 40-170-10-230-70S170 60 250 40Z" />
        </g>
        <g data-depth style={{ ["--d" as string]: 12 }}>
          <path className="a-stone" d="M110 560c-6-34 30-62 82-70 60-9 150-9 210 2 56 10 90 34 82 68-8 22-60 36-150 38-96 2-216-4-224-38Z" />
          <rect x="205" y="262" width="130" height="236" rx="30" fill="url(#glass)" stroke="var(--art-glass-1)" strokeOpacity=".6" />
          <path d="M213 372h114v100a26 26 0 0 1-26 26H239a26 26 0 0 1-26-26Z" fill="var(--art-liquid)" opacity=".85" />
          <rect x="222" y="284" width="11" height="190" rx="5.5" fill="#fff" opacity=".6" />
          <rect x="238" y="226" width="64" height="42" rx="6" fill="url(#glass)" />
          <rect x="228" y="196" width="84" height="38" rx="10" fill="var(--art-glass-1)" />
          <path d="M252 198v-52a18 18 0 0 1 36 0v52Z" fill="var(--art-glass-1)" />
          <path d="M258 190v-46a12 12 0 0 1 8-11" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".7" />
        </g>
        <g data-depth style={{ ["--d" as string]: 22 }}>
          <path className="a-stem" d="M340 512C352 440 384 380 410 330s40-100 62-150" />
          <path className="a-stem" d="M396 366c-18 24-30 52-36 90" />
          {LEAVES.map((l, i) => (
            <path key={i} className={l.c} transform={`translate(${l.x} ${l.y}) rotate(${l.r}) scale(${l.s})`} d="M0 0C14-34 58-40 84-6 58 30 14 34 0 0Z" />
          ))}
          {BLOOMS.map(([x, y, r], i) => <circle key={i} className="a-bloom" cx={x} cy={y} r={r} />)}
        </g>
      </svg>
    </div>
  );
}
