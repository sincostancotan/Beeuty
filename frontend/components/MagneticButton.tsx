"use client";
import Link from "next/link";
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

const REACH = 70; // px around the button where it starts to lean toward the pointer
const MAX = 8; // px, how far it may move

/** Primary link-button that leans toward a nearby mouse pointer and shows a ripple on click. Mouse only; plain button otherwise. */
export default function MagneticButton({ href, children }: { href: string; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, tx = 0, ty = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect(); // includes the current offset, so subtract it to avoid feedback
        const dx = e.clientX - (r.left - tx + r.width / 2), dy = e.clientY - (r.top - ty + r.height / 2);
        const near = Math.abs(dx) < r.width / 2 + REACH && Math.abs(dy) < r.height / 2 + REACH;
        tx = near ? Math.max(-MAX, Math.min(MAX, dx * 0.18)) : 0;
        ty = near ? Math.max(-MAX, Math.min(MAX, dy * 0.28)) : 0;
        el.style.translate = near ? `${tx.toFixed(1)}px ${ty.toFixed(1)}px` : "";
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  function ripple(e: MouseEvent<HTMLAnchorElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2;
    const x = e.detail === 0 ? r.width / 2 : e.clientX - r.left; // keyboard activation: from the centre
    const y = e.detail === 0 ? r.height / 2 : e.clientY - r.top;
    const s = document.createElement("span");
    s.className = "ripple";
    s.style.cssText = `width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px`;
    s.addEventListener("animationend", () => s.remove());
    el.appendChild(s);
  }

  return (
    <Link ref={ref} href={href} className="btn btn-primary magnet" onClick={ripple}>
      {children}
    </Link>
  );
}
